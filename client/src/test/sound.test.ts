import { test, afterEach, mock } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import {
  loadSoundSets,
  parseSoundSets,
  playPressSound,
  playSound,
  preloadSounds,
  setSoundOn,
  soundOn,
  type SoundSet,
} from "../sound.js";
import { mockFetch, xmlDoc } from "./test-utils.js";

/** A volume the fake context made: where it is, and every change scheduled on it, in order. */
interface FakeParam {
  value: number;
  events: (string | number)[][];
  setValueAtTime(value: number, at: number): void;
  linearRampToValueAtTime(value: number, at: number): void;
  cancelScheduledValues(from: number): void;
}

/** A source the fake context made: what it was set up to play, and how. */
interface FakeSource {
  buffer: { decodedFrom: string } | null;
  playbackRate: { value: number };
  loop: boolean;
  gain: { gain: FakeParam } | null;
  stopped: boolean;
  /** When stop() asked it to stop: undefined for "now". */
  stopAt: number | undefined;
  connect(node: FakeSource["gain"]): FakeSource["gain"];
  start(): void;
  stop(at?: number): void;
  /** What sound.ts set to hear of it finishing. */
  onended?: () => void;
}

/** Every source started, in order. */
const started: FakeSource[] = [];
let contextState: "running" | "suspended" = "running";
let resumes = 0;
/** The fake context's clock, in seconds. */
let audioClock = 0;

// jsdom has no Web Audio. sound.ts makes its one AudioContext on first
// use, so this is in place before it's ever asked for; the fake "decodes"
// a file to the text it was served as, and refuses one served as garbage.
class FakeAudioContext {
  destination = {};
  get state(): string {
    return contextState;
  }
  get currentTime(): number {
    return audioClock;
  }
  resume(): Promise<void> {
    resumes++;
    return Promise.resolve();
  }
  async decodeAudioData(bytes: ArrayBuffer): Promise<{ decodedFrom: string }> {
    const text = new TextDecoder().decode(bytes);
    if (text === "garbage") throw new Error("EncodingError");
    return { decodedFrom: text };
  }
  createGain() {
    const gain: FakeParam = {
      value: 1,
      events: [],
      setValueAtTime(value, at) {
        gain.events.push(["set", value, at]);
        gain.value = value;
      },
      linearRampToValueAtTime(value, at) {
        gain.events.push(["ramp", value, at]);
      },
      cancelScheduledValues(from) {
        gain.events.push(["cancel", from]);
      },
    };
    return { gain, connect: (node: unknown) => node };
  }
  createBufferSource(): FakeSource {
    const source: FakeSource = {
      buffer: null,
      playbackRate: { value: 1 },
      loop: false,
      gain: null,
      stopped: false,
      stopAt: undefined,
      connect(node) {
        source.gain = node;
        return node;
      },
      start() {
        started.push(source);
      },
      stop(at) {
        source.stopped = true;
        source.stopAt = at;
      },
    };
    return source;
  }
}
Object.defineProperty(globalThis, "AudioContext", {
  configurable: true,
  writable: true,
  value: FakeAudioContext,
});

let restoreFetch: (() => void) | null = null;
afterEach(() => {
  mock.restoreAll();
  restoreFetch?.();
  restoreFetch = null;
  started.length = 0;
});

/**
 * Serves `sets` as the sound set file and loads it, and serves every sound
 * as its own url (what the fake decoder "decodes" it to) - except
 * "missing.mp3", which 404s, and "garbage.mp3", which won't decode.
 * Returns the sound urls fetched, in order.
 */
async function useSets(sets = "<SoundSets/>"): Promise<string[]> {
  const fetched: string[] = [];
  restoreFetch?.();
  restoreFetch = mockFetch((url) => {
    if (url === "sets.xml") return sets;
    fetched.push(url);
    if (url.endsWith("missing.mp3")) return { status: 404 };
    return url.endsWith("garbage.mp3") ? "garbage" : url;
  });
  await loadSoundSets("sets.xml");
  return fetched;
}

/** Lets pending loads settle. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

/** Pins performance.now() to `ms` - the clock a set's minTimeBetweenPlays is measured on. */
function atMs(ms: number): void {
  mock.method(performance, "now", () => ms);
}

/** What each started source plays, at what volume and pitch, looping or not. */
const playing = () =>
  started.map((s) => [
    s.buffer?.decodedFrom,
    s.gain?.gain.value,
    s.playbackRate.value,
    s.loop,
  ]);

// --- parseSoundSets ---------------------------------------------------------

test("parseSoundSets: reads each set's variants and minimum gap", () => {
  const sets = parseSoundSets(
    xmlDoc(`<SoundSets>
      <SoundSet name="Game_Damage_Opponent" minTimeBetweenPlays="0.05">
        <Sound filename="sound/a.mp3" weight="2" pitchMin="0.8" pitchMax="1.2" volumeMin="0.9" volumeMax="1.0"/>
      </SoundSet>
    </SoundSets>`).documentElement,
  );
  deepEqual(sets.get("Game_Damage_Opponent"), {
    minTimeBetweenPlays: 0.05,
    variants: [
      {
        filename: "sound/a.mp3",
        weight: 2,
        volumeMin: 0.9,
        volumeMax: 1,
        pitchMin: 0.8,
        pitchMax: 1.2,
      },
    ],
  } satisfies SoundSet);
});

test("parseSoundSets: the original's defaults - weight 1, volume and pitch 1, no minimum gap", () => {
  const sets = parseSoundSets(
    xmlDoc(`<SoundSets><SoundSet><Sound/></SoundSet></SoundSets>`)
      .documentElement,
  );
  deepEqual(sets.get(""), {
    minTimeBetweenPlays: 0,
    variants: [
      {
        filename: "",
        weight: 1,
        volumeMin: 1,
        volumeMax: 1,
        pitchMin: 1,
        pitchMax: 1,
      },
    ],
  });
});

test("parseSoundSets: volume/pitch set both ends of a range, and Min/Max override either end", () => {
  const sets = parseSoundSets(
    xmlDoc(`<SoundSets><SoundSet name="s">
      <Sound filename="sound/a.mp3" volume="0.5" pitch="5"/>
      <Sound filename="sound/b.mp3" volume="0.5" volumeMax="0.8" pitch="1" pitchMin="0.7"/>
    </SoundSet></SoundSets>`).documentElement,
  );
  const [a, b] = sets.get("s")!.variants;
  deepEqual(
    [a.volumeMin, a.volumeMax, a.pitchMin, a.pitchMax],
    [0.5, 0.5, 5, 5],
  );
  deepEqual(
    [b.volumeMin, b.volumeMax, b.pitchMin, b.pitchMax],
    [0.5, 0.8, 0.7, 1],
  );
});

// --- playSound: before and after the first press ------------------------------
// These two run first: the unlock they test lasts for the rest of the file.

test("playSound: before any press, nothing plays - a browser holds audio until then", async () => {
  await useSets();
  contextState = "suspended";
  equal(playSound("sound/early.mp3"), null);
  await settle();
  equal(started.length, 0);
  ok(resumes > 0); // asked to resume anyway
});

test("playSound: the first press lets audio start, even before the context says it's running", async () => {
  await useSets();
  window.dispatchEvent(new Event("pointerdown"));
  ok(playSound("sound/first-press.mp3"));
  await settle();
  deepEqual(playing(), [
    ["HeroAcademySteam/data/sound/first-press.mp3", 1, 1, false],
  ]);
  contextState = "running";
});

// --- playSound: files ---------------------------------------------------------

test("playSound: a preloaded file starts at once, at full volume and normal pitch", async () => {
  await useSets();
  await preloadSounds(["sound/ready.mp3"]);
  playSound("sound/ready.mp3");
  deepEqual(playing(), [
    ["HeroAcademySteam/data/sound/ready.mp3", 1, 1, false],
  ]);
});

test("playSound: a file that wasn't preloaded plays as soon as it has loaded", async () => {
  await useSets();
  playSound("sound/late.mp3");
  equal(started.length, 0);
  await settle();
  equal(started.length, 1);
});

test("playSound: every call is its own source, so overlapping plays don't cut each other off", async () => {
  const fetched = await useSets();
  await preloadSounds(["sound/twice.mp3"]);
  playSound("sound/twice.mp3");
  playSound("sound/twice.mp3");
  equal(started.length, 2);
  equal(fetched.length, 1); // loaded once
});

test("playSound: loop and a pitch override are applied to the source", async () => {
  await useSets();
  await preloadSounds(["sound/theme.mp3", "sound/tile.mp3"]);
  playSound("sound/theme.mp3", { loop: true });
  playSound("sound/tile.mp3", { pitch: 1.3 });
  deepEqual(
    started.map((s) => [s.loop, s.playbackRate.value]),
    [
      [true, 1],
      [false, 1.3],
    ],
  );
});

test("playSound: stop() stops a playing sound, and keeps one still loading from ever starting", async () => {
  await useSets();
  await preloadSounds(["sound/loop.mp3"]);
  const now = playSound("sound/loop.mp3", { loop: true })!;
  now.stop();
  now.stop(); // stopping again is harmless
  equal(started[0]!.stopped, true);

  const pending = playSound("sound/pending.mp3")!;
  pending.stop();
  await settle();
  equal(started.length, 1);
});

test("playSound: a fade-in rises from silence to the sound's volume, in a straight line over its seconds", async () => {
  await useSets(
    `<SoundSets><SoundSet name="Soft"><Sound filename="sound/soft.mp3" volume="0.5"/></SoundSet></SoundSets>`,
  );
  await preloadSounds(["Soft", "sound/plain.mp3"]);
  audioClock = 3;
  playSound("Soft", { fadeIn: 1 });
  playSound("sound/plain.mp3");
  deepEqual(started[0]!.gain!.gain.events, [
    ["set", 0, 3],
    ["ramp", 0.5, 4],
  ]);
  deepEqual(started[1]!.gain!.gain.events, []); // straight in at full
});

test("fadeOut: from wherever the volume is, down to silence in a straight line, then it stops", async () => {
  await useSets();
  await preloadSounds(["sound/loop.mp3"]);
  audioClock = 10;
  const loop = playSound("sound/loop.mp3", { loop: true, fadeIn: 1 })!;
  const gain = started[0]!.gain!.gain;
  audioClock = 10.4; // partway into its fade-in
  gain.value = 0.4;
  loop.fadeOut(0.5);
  deepEqual(gain.events.slice(2), [
    ["cancel", 10.4],
    ["set", 0.4, 10.4],
    ["ramp", 0, 10.9],
  ]);
  equal(started[0]!.stopAt, 10.9);

  loop.stop(); // still cuts it short
  equal(started[0]!.stopAt, undefined);
});

test("fadeOut: a sound still loading never starts", async () => {
  await useSets();
  const pending = playSound("sound/still-loading.mp3")!;
  pending.fadeOut(0.5);
  await settle();
  equal(started.length, 0);
});

test("playPressSound: each press cuts off the last press's sound, and nothing else", async () => {
  await useSets();
  await preloadSounds([
    "sound/theme.mp3",
    "sound/select.mp3",
    "sound/back.mp3",
  ]);
  playSound("sound/theme.mp3", { loop: true });
  playPressSound("sound/select.mp3");
  playPressSound("sound/back.mp3"); // pressed before the first has finished
  playPressSound("sound/back.mp3"); // and the same button again
  deepEqual(
    started.map((s) => [s.buffer?.decodedFrom, s.stopped]),
    [
      ["HeroAcademySteam/data/sound/theme.mp3", false],
      ["HeroAcademySteam/data/sound/select.mp3", true],
      ["HeroAcademySteam/data/sound/back.mp3", true],
      ["HeroAcademySteam/data/sound/back.mp3", false],
    ],
  );
});

test("playSound: a file that can't be had - missing or undecodable - warns once and plays nothing", async () => {
  await useSets();
  const warn = mock.fn();
  mock.method(console, "warn", warn);
  await preloadSounds(["sound/missing.mp3", "sound/garbage.mp3"]);
  playSound("sound/missing.mp3");
  playSound("sound/garbage.mp3");
  await settle();
  equal(started.length, 0);
  equal(warn.mock.callCount(), 2);
});

// --- playSound: sets ----------------------------------------------------------

const DAMAGE_SETS = `<SoundSets>
  <SoundSet name="Game_Damage_Opponent" minTimeBetweenPlays="0.05">
    <Sound filename="sound/one.mp3" weight="1" pitchMin="0.5" pitchMax="1.5" volumeMin="0.5" volumeMax="1.0"/>
    <Sound filename="sound/three.mp3" weight="3" pitchMin="0.5" pitchMax="1.5" volumeMin="0.5" volumeMax="1.0"/>
  </SoundSet>
  <SoundSet name="Empty"/>
  <SoundSet name="Loud"><Sound filename="sound/loud.mp3" volume="2"/></SoundSet>
</SoundSets>`;

test("preloadSounds: a set's name loads every file it can play", async () => {
  const fetched = await useSets(DAMAGE_SETS);
  await preloadSounds(["Game_Damage_Opponent", "Game_Damage_Opponent"]);
  deepEqual(fetched, [
    "HeroAcademySteam/data/sound/one.mp3",
    "HeroAcademySteam/data/sound/three.mp3",
  ]);
});

test("playSound: a set plays a variant picked by weight, at a rolled volume and pitch", async () => {
  await useSets(DAMAGE_SETS);
  await preloadSounds(["Game_Damage_Opponent"]);
  // Rolls, in order: the pick (over 4 shares), the volume, the pitch.
  const rolls = [0.2, 0, 1, 0.3, 0.5, 0.5];
  mock.method(Math, "random", () => rolls.shift()!);
  atMs(1000);
  playSound("Game_Damage_Opponent"); // 0.8 of 4 shares: within "one"'s 1
  atMs(2000);
  playSound("Game_Damage_Opponent"); // 1.2 of 4: past "one", into "three"
  deepEqual(playing(), [
    ["HeroAcademySteam/data/sound/one.mp3", 0.5, 1.5, false],
    ["HeroAcademySteam/data/sound/three.mp3", 0.75, 1, false],
  ]);
});

test("playSound: a set asked for again inside its minimum gap plays nothing", async () => {
  await useSets(DAMAGE_SETS);
  await preloadSounds(["Game_Damage_Opponent"]);
  atMs(1000);
  playSound("Game_Damage_Opponent");
  atMs(1040); // 0.04s later: too soon
  equal(playSound("Game_Damage_Opponent"), null);
  atMs(1050); // 0.05s after the last one that played: allowed
  playSound("Game_Damage_Opponent");
  equal(started.length, 2);
});

test("playSound: a pitch override replaces the set's rolled pitch", async () => {
  await useSets(DAMAGE_SETS);
  await preloadSounds(["Game_Damage_Opponent"]);
  playSound("Game_Damage_Opponent", { pitch: 1.4 });
  equal(started[0]!.playbackRate.value, 1.4);
});

test("playSound: a set with nothing to pick plays nothing", async () => {
  await useSets(DAMAGE_SETS);
  equal(playSound("Empty"), null);
  await settle();
  equal(started.length, 0);
});

test("playSound: a volume above what the original's source takes is held at 1", async () => {
  await useSets(DAMAGE_SETS);
  await preloadSounds(["Loud"]);
  playSound("Loud");
  equal(started[0]!.gain!.gain.value, 1);
});

test("loadSoundSets: a reload forgets the previous file's sets and when they last played", async () => {
  await useSets(DAMAGE_SETS);
  await preloadSounds(["Game_Damage_Opponent"]);
  mock.method(Math, "random", () => 0);
  atMs(1000);
  playSound("Game_Damage_Opponent");
  await useSets(DAMAGE_SETS);
  playSound("Game_Damage_Opponent"); // same instant, but the gap was reset
  await useSets("<SoundSets/>");
  playSound("Game_Damage_Opponent"); // no longer a set: a file of that name
  await settle();
  deepEqual(
    started.map((s) => s.buffer?.decodedFrom),
    [
      "HeroAcademySteam/data/sound/one.mp3",
      "HeroAcademySteam/data/sound/one.mp3",
      "HeroAcademySteam/data/Game_Damage_Opponent",
    ],
  );
});

// --- the Sound button: soundOn / setSoundOn -----------------------------------

test("soundOn: on until it's turned off, and kept on this browser under the original's name for it", () => {
  localStorage.removeItem("SoundsEnabled");
  equal(soundOn(), true);
  setSoundOn(false);
  equal(localStorage.getItem("SoundsEnabled"), "false");
  equal(soundOn(), false);
  setSoundOn(true);
  equal(localStorage.getItem("SoundsEnabled"), "true");
  equal(soundOn(), true);
});

test("soundOn: turned off in another tab, it's off here too", () => {
  localStorage.setItem("SoundsEnabled", "false");
  equal(soundOn(), false);
  localStorage.removeItem("SoundsEnabled");
  equal(soundOn(), true);
});

test("soundOn: a browser that won't keep it remembers it until the page closes", () => {
  const storage = Object.getPrototypeOf(localStorage) as Storage;
  mock.method(storage, "getItem", () => {
    throw new Error("SecurityError");
  });
  mock.method(storage, "setItem", () => {
    throw new Error("SecurityError");
  });
  equal(soundOn(), true);
  setSoundOn(false);
  equal(soundOn(), false);
  setSoundOn(true);
  equal(soundOn(), true);
});

test("setSoundOn: off stops every sound playing - loops too - and one still loading never starts", async () => {
  await useSets();
  await preloadSounds(["sound/loop.mp3", "sound/once.mp3"]);
  playSound("sound/loop.mp3", { loop: true });
  playSound("sound/once.mp3");
  playSound("sound/loading.mp3");
  setSoundOn(false);
  await settle();
  deepEqual(
    started.map((source) => [source.buffer?.decodedFrom, source.stopped]),
    [
      ["HeroAcademySteam/data/sound/loop.mp3", true],
      ["HeroAcademySteam/data/sound/once.mp3", true],
    ],
  );
  setSoundOn(true);
});

test("setSoundOn: while off nothing plays, and back on, sounds play again", async () => {
  await useSets(DAMAGE_SETS);
  await preloadSounds(["sound/again.mp3", "Game_Damage_Opponent"]);
  setSoundOn(false);
  equal(playSound("sound/again.mp3"), null);
  playPressSound("sound/again.mp3");
  atMs(5000);
  equal(playSound("Game_Damage_Opponent"), null);
  equal(started.length, 0);
  setSoundOn(true);
  ok(playSound("sound/again.mp3"));
  // A set asked for while off didn't count as played: no gap to wait out.
  ok(playSound("Game_Damage_Opponent"));
  equal(started.length, 2);
});

test("setSoundOn: a sound that has finished, been stopped or faded out, or never loaded, isn't stopped again", async () => {
  await useSets();
  await preloadSounds([
    "sound/done.mp3",
    "sound/stopped.mp3",
    "sound/faded.mp3",
  ]);
  mock.method(console, "warn", () => {}); // missing.mp3 can't be had
  playSound("sound/done.mp3");
  playSound("sound/stopped.mp3")!.stop();
  playSound("sound/faded.mp3")!.fadeOut(1);
  playSound("sound/missing.mp3");
  playSound("sound/faded-while-loading.mp3")!.fadeOut(1);
  await settle();
  const [done, stopped, faded] = started;
  done!.onended!();
  // Cleared, to see what turning sound off does to each.
  stopped!.stopped = false;
  faded!.stopped = false;
  faded!.stopAt = undefined;
  setSoundOn(false);
  // Only the fade is still sounding, and turning sound off cuts it short.
  deepEqual(
    started.map((source) => [source.stopped, source.stopAt]),
    [
      [false, undefined],
      [false, undefined],
      [true, undefined],
    ],
  );
  setSoundOn(true);
});
