// Plays a sound by name, the way the original's player does (FUN_004aae40,
// and FUN_004aaf20 for a positional one - no shipped tag asks for that):
// a name sound/SoundSets.xml defines as a <SoundSet> plays one of that
// set's variants, anything else plays as a file of that name. Puppet
// clips' <Tag Type="PlaySound"> cues use both - "sound/Attack.mp3", and
// "Game_Damage_Opponent", whose set picks one of four grunts - see
// game-controller.ts's #triggerSounds and puppet-loader.ts's
// crossedSoundTags. Filenames are asset-root-relative, same ASSET_ROOT as
// puppet-loader.ts's textures/clips.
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

export interface PlaySoundOptions {
  /** Repeat until paused - a tag's `loop="true"`. */
  loop?: boolean;
  /** Replaces the pitch a set would roll, the way the original re-pitches a sound after starting it (the tile throw's rising `1 + 0.1n`). */
  pitch?: number;
}

/**
 * Plays `name` - a SoundSets.xml set, else a file - and returns the playing
 * element (for a loop to be stopped later), or null when the set was asked
 * for again too soon. A set's variant plays at a volume and pitch rolled
 * from its ranges; pitch is playback rate, as it is for the original's
 * OpenAL source, so a higher pitch also plays faster.
 *
 * Fire-and-forget: a fresh Audio() per call rather than a pool or a single
 * reused element (home.ts's menu-select pattern), so two units' sounds
 * overlapping on the same frame - or the same unit's clip crossing the same
 * tag twice in a row - don't cut each other off. Playback failure (autoplay
 * policy, a name that's neither a set nor a shipped file, a decode error)
 * is swallowed rather than surfaced - these are cosmetic sound effects,
 * never worth erroring the game over.
 */
export function playSound(
  name: string,
  options: PlaySoundOptions = {},
): HTMLAudioElement | null {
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
  const audio = new Audio(`${ASSET_ROOT}/${filename}`);
  // An element can't go louder than 1; no shipped set asks it to.
  audio.volume = Math.min(1, Math.max(0, volume));
  audio.playbackRate = options.pitch ?? pitch;
  audio.preservesPitch = false;
  audio.loop = options.loop ?? false;
  audio.play().catch(() => {});
  return audio;
}
