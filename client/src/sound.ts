// Plays a sound by name, the way the original's player does (FUN_004aae40,
// and FUN_004aaf20 for a positional one - no shipped tag asks for that):
// a name sound/SoundSets.xml defines as a <SoundSet> plays one of that
// set's variants, anything else plays as a file of that name. Puppet
// clips' <Tag Type="PlaySound"> cues use both - "sound/Attack.mp3", and
// "Game_Damage_Opponent", whose set picks one of four grunts - see
// game-controller.ts's #triggerSounds and puppet-loader.ts's
// crossedSoundTags. Filenames are asset-root-relative, same ASSET_ROOT as
// puppet-loader.ts's textures/clips.
//
// Sounds are decoded ahead of time (preloadSounds) and played from memory
// through Web Audio, so one starts the instant it's asked for - the
// original's engine preloads its sounds too, unless a "disable preloading
// sounds" preference says not to (setDoNotPreloadSounds, 0x4d80ed). A
// fresh <audio> element per play instead had to fetch and decode each time,
// which could leave a hit's grunt well behind the hit.
import { children, fetchXML } from "./xml-utils.js";

const ASSET_ROOT = "HeroAcademySteam/data";

/** One `<Sound>` of a set: a file, how often it's picked, and the range its volume and pitch are rolled from. */
export interface SoundVariant {
  filename: string;
  weight: number;
  volumeMin: number;
  volumeMax: number;
  pitchMin: number;
  pitchMax: number;
}

/** One `<SoundSet>`: its variants, and the shortest gap (seconds) allowed between two plays of it. */
export interface SoundSet {
  minTimeBetweenPlays: number;
  variants: SoundVariant[];
}

const soundSets = new Map<string, SoundSet>();
/** When each set last played, in real time (performance.now() ms). */
const lastPlayedMs = new Map<string, number>();

function floatAttr(el: Element, name: string, fallback: number): number {
  const v = el.getAttribute(name);
  return v === null ? fallback : parseFloat(v);
}

/**
 * Reads SoundSets.xml, with the original's defaults (FUN_004ab450, and the
 * variant it's handed, 0x4ab7c6): weight 1, volume and pitch 1. `volume`
 * sets both ends of the volume range and `volumeMin`/`volumeMax` then
 * override either end; `pitch` likewise. A set's minTimeBetweenPlays
 * defaults to 0 (0x4abb36).
 */
export function parseSoundSets(root: Element): Map<string, SoundSet> {
  const sets = new Map<string, SoundSet>();
  for (const setEl of children(root, "SoundSet")) {
    const variants = children(setEl, "Sound").map((el) => {
      const volume = floatAttr(el, "volume", 1);
      const pitch = floatAttr(el, "pitch", 1);
      return {
        filename: el.getAttribute("filename") ?? "",
        // An int attribute in the original - its pick is over whole shares.
        weight: parseInt(el.getAttribute("weight") ?? "1", 10),
        volumeMin: floatAttr(el, "volumeMin", volume),
        volumeMax: floatAttr(el, "volumeMax", volume),
        pitchMin: floatAttr(el, "pitchMin", pitch),
        pitchMax: floatAttr(el, "pitchMax", pitch),
      };
    });
    sets.set(setEl.getAttribute("name") ?? "", {
      minTimeBetweenPlays: floatAttr(setEl, "minTimeBetweenPlays", 0),
      variants,
    });
  }
  return sets;
}

/**
 * Loads the sets {@link playSound} looks names up in. Called once during
 * page start-up (bootstrap.ts), alongside the string table.
 */
export async function loadSoundSets(url: string): Promise<void> {
  const doc = await fetchXML(url);
  soundSets.clear();
  lastPlayedMs.clear();
  for (const [name, set] of parseSoundSets(doc.documentElement)) {
    soundSets.set(name, set);
  }
}

/**
 * The variant a set plays this time (FUN_004ab8f0): none if it last played
 * less than minTimeBetweenPlays ago in real time, otherwise one picked at
 * random in proportion to its weight.
 */
function chooseVariant(name: string, set: SoundSet): SoundVariant | null {
  const now = performance.now();
  const last = lastPlayedMs.get(name);
  if (last !== undefined && (now - last) / 1000 < set.minTimeBetweenPlays) {
    return null;
  }
  lastPlayedMs.set(name, now);
  const total = set.variants.reduce((sum, v) => sum + v.weight, 0);
  let roll = Math.random() * total;
  for (const variant of set.variants) {
    roll -= variant.weight;
    if (roll < 0) return variant;
  }
  return null;
}

function between(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** The AudioContext sounds play through, made on first use or first press - see audioContext() and listenForPresses(). */
let context: AudioContext | null = null;
/** Whether `context` was made inside a press - the only kind Safari will start. */
let madeInPress = false;
/** Whether the player has pressed anything since listenForPresses: a browser won't start audio before that. */
let unlocked = false;
/** Whether listenForPresses has put its listeners on the page. */
let listening = false;
/** Each file's decoded audio, once it's in. */
const decoded = new Map<string, AudioBuffer>();
/** Each file's fetch-and-decode, started once; null when it can't be had. */
const loading = new Map<string, Promise<AudioBuffer | null>>();

/**
 * Lets audio start on the page's next press. A browser keeps an
 * AudioContext suspended until the page gets a press, and Safari only
 * lets one start from inside the press itself, so a press anywhere (in
 * the capture phase, ahead of whatever it presses) makes the context if
 * there isn't one Safari will start yet, and resumes it. Every kind of
 * press is listened for, and for good: which of them may start audio
 * differs between browsers (iOS Safari holds out for the end of a touch).
 *
 * The app calls this as the page opens (app.ts), so the press that opens a
 * board counts: the board's sounds load long after it. Calling it again
 * does nothing.
 */
export function listenForPresses(): void {
  if (listening) return;
  listening = true;
  const unlock = (): void => {
    unlocked = true;
    // A context made outside a press (a page opened straight onto a board
    // makes one as its sounds load) that isn't running is one Safari won't
    // start, press or no press. Leave it be - what it has decoded plays
    // through any context - and make another, inside this press.
    if (!context || (!madeInPress && context.state !== "running")) {
      context = new AudioContext();
      madeInPress = true;
    }
    void context.resume();
  };
  for (const type of [
    "pointerdown",
    "pointerup",
    "touchend",
    "click",
    "keydown",
  ]) {
    window.addEventListener(type, unlock, { capture: true });
  }
}

/**
 * The AudioContext every sound plays through, made the first time it's
 * needed - for a page that never called listenForPresses (the dev rigs),
 * that's also when it starts listening. Made before any press, it's one
 * Safari won't start, so the first press swaps it for one made then.
 */
function audioContext(): AudioContext {
  if (!context) {
    context = new AudioContext();
    listenForPresses();
  }
  return context;
}

/** Fetches and decodes `filename` once, however many times it's asked for. A file that can't be had warns and resolves null. */
function loadBuffer(filename: string): Promise<AudioBuffer | null> {
  let pending = loading.get(filename);
  if (!pending) {
    pending = fetch(`${ASSET_ROOT}/${filename}`)
      .then((response) => {
        if (!response.ok) throw new Error(`${response.status}`);
        return response.arrayBuffer();
      })
      .then((bytes) => audioContext().decodeAudioData(bytes))
      .then((buffer) => {
        decoded.set(filename, buffer);
        return buffer;
      })
      .catch((error: unknown) => {
        console.warn(`Sound "${filename}" can't be played:`, error);
        return null;
      });
    loading.set(filename, pending);
  }
  return pending;
}

/** The files `name` can play: every variant of a set, else the name itself. */
function filesOf(name: string): string[] {
  const set = soundSets.get(name);
  return set ? set.variants.map((v) => v.filename) : [name];
}

/**
 * Fetches and decodes everything `names` (sets or files) can play, so none
 * of it has to load when it's played. Resolves once all of it is in, or
 * has failed - a missing file doesn't hold the rest up.
 */
export async function preloadSounds(names: Iterable<string>): Promise<void> {
  const files = new Set([...names].flatMap(filesOf));
  await Promise.all([...files].map(loadBuffer));
}

export interface PlaySoundOptions {
  /** Repeat until stopped - a tag's `loop="true"`. */
  loop?: boolean;
  /** Replaces the pitch a set would roll, the way the original re-pitches a sound after starting it (the tile throw's rising `1 + 0.1n`). */
  pitch?: number;
  /**
   * Seconds to rise from silence to its volume as it starts, in a straight
   * line, as the original's sound manager fades one (its fades step the
   * volume by a fixed amount per second, worked out from where it starts -
   * see re/README.md "iOS board music").
   */
  fadeIn?: number;
}

/**
 * Where the Sound button's choice is kept on this browser: under the name
 * the original keeps it by in its own settings ("SoundsEnabled", read at
 * 0x19d6b8 and written at 0x19d508), as "false" while sound is off.
 */
const SOUND_SETTING_KEY = "SoundsEnabled";

/** Whether sound is on, for a browser that won't keep it: until the page closes. */
let unstoredSoundOn = true;

/**
 * Whether sound is on - the Settings screen's Sound button, ON unless it
 * has been turned off on this browser. Read afresh each time, so turning
 * it off in another tab counts here too.
 */
export function soundOn(): boolean {
  try {
    return localStorage.getItem(SOUND_SETTING_KEY) !== "false";
  } catch {
    return unstoredSoundOn;
  }
}

/** Every sound that has been asked to play and hasn't finished or been stopped. */
const live = new Set<SoundHandle>();

/**
 * Turns sound on or off, and keeps the choice on this browser if it can.
 * Off, as the original's (0x19d610): every sound playing stops - its
 * music too - and nothing plays until it's back on (playSound). Back on,
 * nothing that was stopped comes back: the original resumes its
 * background music (0x19d598), but the remake's only music is the title
 * theme and the board's loops, which start again as their screens next
 * ask for them.
 */
export function setSoundOn(on: boolean): void {
  unstoredSoundOn = on;
  try {
    localStorage.setItem(SOUND_SETTING_KEY, String(on));
  } catch {
    // No storage: the page's own copy will do.
  }
  if (!on) for (const handle of [...live]) handle.stop();
}

/** A sound that has been asked to play, for a loop to be stopped later. */
export interface SoundHandle {
  stop(): void;
  /** Fades it to silence over `seconds`, in a straight line, then stops it; one that hasn't started yet never will. */
  fadeOut(seconds: number): void;
}

/**
 * Plays `name` - a SoundSets.xml set, else a file - and returns a handle to
 * stop it with, or null when nothing will play: sound turned off (see
 * setSoundOn), a set asked for again too soon, or no press on the page yet
 * to let audio start (see listenForPresses). A set's variant
 * plays at a volume and pitch rolled from its ranges; pitch is playback
 * rate, as it is for the original's OpenAL source, so a higher pitch also
 * plays faster. Volume is held to 1 at most, OpenAL's default ceiling.
 *
 * Each call is its own source, so two units' sounds on the same frame, or
 * the same tag crossed twice in a row, don't cut each other off. A file
 * that wasn't preloaded still plays, as soon as it has loaded. One that
 * can't be had (a name that's neither a set nor a shipped file) plays
 * nothing - these are cosmetic, never worth erroring the game over.
 */
export function playSound(
  name: string,
  options: PlaySoundOptions = {},
): SoundHandle | null {
  // Before anything else, as the original's players check its flag first.
  if (!soundOn()) return null;
  const set = soundSets.get(name);
  let filename = name;
  let volume = 1;
  let pitch = 1;
  if (set) {
    const variant = chooseVariant(name, set);
    if (!variant) return null;
    filename = variant.filename;
    volume = between(variant.volumeMin, variant.volumeMax);
    pitch = between(variant.pitchMin, variant.pitchMax);
  }
  const ctx = audioContext();
  if (ctx.state !== "running") {
    void ctx.resume();
    // Before any press it would only start later, out of place - drop it.
    if (!unlocked) return null;
  }
  /** The source once it has started, and the volume it plays at. */
  let playing: { source: AudioBufferSourceNode; level: AudioParam } | null =
    null;
  let stopped = false;
  const start = (buffer: AudioBuffer | null): void => {
    if (!buffer || stopped) {
      live.delete(handle); // never to start
      return;
    }
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.playbackRate.value = options.pitch ?? pitch;
    node.loop = options.loop ?? false;
    const gain = ctx.createGain();
    const full = Math.min(1, Math.max(0, volume));
    if (options.fadeIn) {
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(full, ctx.currentTime + options.fadeIn);
    } else {
      gain.gain.value = full;
    }
    node.connect(gain).connect(ctx.destination);
    node.onended = () => live.delete(handle);
    node.start();
    playing = { source: node, level: gain.gain };
  };
  const handle: SoundHandle = {
    stop() {
      stopped = true;
      live.delete(handle);
      playing?.source.stop();
      playing = null;
    },
    fadeOut(seconds) {
      stopped = true;
      if (!playing) {
        live.delete(handle);
        return;
      }
      // From wherever it is now - partway through its fade-in, say.
      const { source, level } = playing;
      const now = ctx.currentTime;
      level.cancelScheduledValues(now);
      level.setValueAtTime(level.value, now);
      level.linearRampToValueAtTime(0, now + seconds);
      // Still kept, so stop() can cut the fade short.
      source.stop(now + seconds);
    },
  };
  live.add(handle);
  const ready = decoded.get(filename);
  if (ready) start(ready);
  else void loadBuffer(filename).then(start);
  return handle;
}

/** The last menu press's sound, for the next press to cut off. */
let lastPress: SoundHandle | null = null;

/**
 * Plays a menu button's press sound (`name` as for {@link playSound}),
 * cutting off the last press's if it's still sounding, so pressing quickly
 * through the menus sounds every press, each in place of the one before.
 * Only press sounds cut each other off - nothing else playSound plays is
 * touched.
 */
export function playPressSound(name: string): void {
  lastPress?.stop();
  lastPress = playSound(name);
}
