import { test, afterEach, mock } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import {
  loadSoundSets,
  parseSoundSets,
  playSound,
  type SoundSet,
} from "../sound.js";
import { mockFetch, xmlDoc } from "./test-utils.js";

const realAudio = globalThis.Audio;
// jsdom's globals land on globalThis as getters, so they're replaced the
// same way test-setup.ts installs them rather than by plain assignment.
function setAudio(value: unknown): void {
  Object.defineProperty(globalThis, "Audio", {
    configurable: true,
    writable: true,
    value,
  });
}
let restoreFetch: (() => void) | null = null;
afterEach(async () => {
  setAudio(realAudio);
  mock.restoreAll();
  restoreFetch?.();
  restoreFetch = null;
});

/** What a fake Audio element was set up to play. */
interface Played {
  src: string;
  volume: number;
  playbackRate: number;
  preservesPitch: boolean;
  loop: boolean;
}

/** Swaps in a fake Audio, returning the elements it made. */
function captureAudio(play: () => Promise<void>): Played[] {
  const played: Played[] = [];
  setAudio(
    class {
      src: string;
      volume = 1;
      playbackRate = 1;
      preservesPitch = true;
      loop = false;
      constructor(src?: string) {
        this.src = src ?? "";
        played.push(this);
      }
      play = play;
    },
  );
  return played;
}

/** Serves `xml` as the sound set file and loads it. */
async function useSets(xml: string): Promise<void> {
  restoreFetch = mockFetch({ "sets.xml": xml });
  await loadSoundSets("sets.xml");
}

/** Pins performance.now() to `ms` - the clock a set's minTimeBetweenPlays is measured on. */
function atMs(ms: number): void {
  mock.method(performance, "now", () => ms);
}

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

// --- playSound: plain files ---------------------------------------------------

test("playSound: a name that isn't a set plays as the file under the asset root", async () => {
  await useSets("<SoundSets/>");
  const played = captureAudio(() => Promise.resolve());
  const audio = playSound("sound/Game_Tile_Land_InRack.mp3");
  equal(audio, played[0]);
  deepEqual(
    played.map((p) => [
      p.src,
      p.volume,
      p.playbackRate,
      p.preservesPitch,
      p.loop,
    ]),
    [
      [
        "HeroAcademySteam/data/sound/Game_Tile_Land_InRack.mp3",
        1,
        1,
        false,
        false,
      ],
    ],
  );
});

test("playSound: a fresh element per call, so overlapping cues don't cut each other off", () => {
  const played = captureAudio(() => Promise.resolve());
  playSound("sound/a.mp3");
  playSound("sound/a.mp3");
  deepEqual(
    played.map((p) => p.src),
    ["HeroAcademySteam/data/sound/a.mp3", "HeroAcademySteam/data/sound/a.mp3"],
  );
});

test("playSound: loop and a pitch override are applied to the element", () => {
  const played = captureAudio(() => Promise.resolve());
  playSound("sound/Mx_Win_Theme_v3.mp3", { loop: true });
  playSound("sound/b.mp3", { pitch: 1.3 });
  deepEqual(
    played.map((p) => [p.loop, p.playbackRate]),
    [
      [true, 1],
      [false, 1.3],
    ],
  );
});

test("playSound: swallows a refused playback (autoplay policy, missing file)", async () => {
  captureAudio(() => Promise.reject(new Error("NotAllowedError")));
  playSound("sound/nope.mp3"); // throwing here would fail the test outright
  // The rejection is handled, not left dangling as an unhandled rejection -
  // node --test fails the run if one escapes, so reaching the next tick
  // cleanly is the assertion.
  await new Promise((resolve) => setImmediate(resolve));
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

test("playSound: a set plays a variant picked by weight, at a rolled volume and pitch", async () => {
  await useSets(DAMAGE_SETS);
  const played = captureAudio(() => Promise.resolve());
  // Rolls, in order: the pick (over 4 shares), the volume, the pitch.
  const rolls = [0.2, 0, 1, 0.3, 0.5, 0.5];
  mock.method(Math, "random", () => rolls.shift()!);
  atMs(1000);
  playSound("Game_Damage_Opponent"); // 0.8 of 4 shares: within "one"'s 1
  atMs(2000);
  playSound("Game_Damage_Opponent"); // 1.2 of 4: past "one", into "three"
  deepEqual(
    played.map((p) => [p.src, p.volume, p.playbackRate, p.preservesPitch]),
    [
      ["HeroAcademySteam/data/sound/one.mp3", 0.5, 1.5, false],
      ["HeroAcademySteam/data/sound/three.mp3", 0.75, 1, false],
    ],
  );
});

test("playSound: a set asked for again inside its minimum gap plays nothing", async () => {
  await useSets(DAMAGE_SETS);
  const played = captureAudio(() => Promise.resolve());
  atMs(1000);
  playSound("Game_Damage_Opponent");
  atMs(1040); // 0.04s later: too soon
  equal(playSound("Game_Damage_Opponent"), null);
  atMs(1050); // 0.05s after the last one that played: allowed
  playSound("Game_Damage_Opponent");
  equal(played.length, 2);
});

test("playSound: a pitch override replaces the set's rolled pitch", async () => {
  await useSets(DAMAGE_SETS);
  const played = captureAudio(() => Promise.resolve());
  playSound("Game_Damage_Opponent", { pitch: 1.4 });
  equal(played[0]!.playbackRate, 1.4);
});

test("playSound: a set with nothing to pick plays nothing", async () => {
  await useSets(DAMAGE_SETS);
  const played = captureAudio(() => Promise.resolve());
  equal(playSound("Empty"), null);
  equal(played.length, 0);
});

test("playSound: a volume above what an element can take is held at 1", async () => {
  await useSets(DAMAGE_SETS);
  const played = captureAudio(() => Promise.resolve());
  playSound("Loud");
  equal(played[0]!.volume, 1);
});

test("loadSoundSets: a reload forgets the previous file's sets and when they last played", async () => {
  await useSets(DAMAGE_SETS);
  const played = captureAudio(() => Promise.resolve());
  mock.method(Math, "random", () => 0);
  atMs(1000);
  playSound("Game_Damage_Opponent");
  restoreFetch?.();
  await useSets(DAMAGE_SETS);
  playSound("Game_Damage_Opponent"); // same instant, but the gap was reset
  restoreFetch?.();
  await useSets("<SoundSets/>");
  playSound("Game_Damage_Opponent"); // no longer a set: a file of that name
  deepEqual(
    played.map((p) => p.src),
    [
      "HeroAcademySteam/data/sound/one.mp3",
      "HeroAcademySteam/data/sound/one.mp3",
      "HeroAcademySteam/data/Game_Damage_Opponent",
    ],
  );
});
