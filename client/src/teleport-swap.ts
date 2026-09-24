// How the ninja's TeleportSwap plays out on screen, read off the Steam
// build rather than invented: case 9 of its action player FUN_0042d720
// (the raw x87 is in re/findings/steam_action_visuals_0042d720.asm - the
// decompiled C drops the float delays) and its smoke-puff helper
// FUN_00432250 (re/findings/steam_ally_ability_extras.c).
//
//  - the caster's node runs a CCScaleTo(0.05) first, then its Ability clip
//    alongside CCDelayTime(impact) -> the vanish sound, CCFadeOut(0.1), off
//    the board -> [CCDelayTime(0.2) -> the second smoke sound] alongside
//    CCDelayTime(0.4) -> onto its new tile at once
//  - the ally waits CCDelayTime(impact + 0.05), then 0.5 more, blinks off,
//    and 0.1 later is on the caster's old tile
//  - a smoke puff on the caster's tile at `impact`, then one on each
//    destination tile at impact + 0.05 + 0.5
//
// `impact` is the time of the first Attack tag in the caster's Ability
// clip - the ninja's Empower01 has one at 0.4. The 0.001s CCMoveTo/
// CCFadeIn/CCFadeOut steps that relocate a hidden unit are taken as
// instant.

/** The swap's timing when the caster's Ability clip has no Attack tag - the original's own default (_DAT_0052c680). */
export const DEFAULT_IMPACT_SECONDS = 0.52;

/** What the original plays as the caster vanishes, and then as it's about to reappear. */
export const VANISH_SOUND = "sound/Civ_Ninja_Deploy_SmokeBomb_Vanish.mp3";
export const REAPPEAR_SOUND = "sound/Civ_Ninja_Deploy_SmokeBomb_Option2.mp3";

/**
 * One side of a swap, in seconds from the cast: when the unit starts
 * leaving its old tile, how long it takes to fade out there, and when it's
 * standing on its new one.
 */
export interface TeleportSchedule {
  vanish: number;
  fade: number;
  arrive: number;
}

/** A swap's full script, in seconds from the moment it's cast. */
export interface SwapTimeline {
  /** When the caster's Ability clip starts. */
  clipStart: number;
  caster: TeleportSchedule;
  ally: TeleportSchedule;
  /** Smoke puffs, by whose starting tile they go up on. */
  smoke: { at: number; tile: "caster" | "ally" }[];
  sounds: { at: number; filename: string }[];
}

/** The swap's script for a caster whose Ability clip lands at `impact` seconds. */
export function swapTimeline(impact: number): SwapTimeline {
  const clipStart = 0.05;
  const casterVanish = clipStart + impact;
  const casterFade = 0.1;
  const hidden = casterVanish + casterFade;
  // Both destination tiles go up in smoke as the caster lands - which is
  // also when the ally (after its impact + 0.05 + 0.5 wait) blinks off.
  const swapped = impact + 0.05 + 0.5;
  return {
    clipStart,
    caster: { vanish: casterVanish, fade: casterFade, arrive: hidden + 0.4 },
    ally: { vanish: swapped, fade: 0, arrive: swapped + 0.1 },
    smoke: [
      { at: impact, tile: "caster" },
      { at: swapped, tile: "ally" },
      { at: swapped, tile: "caster" },
    ],
    sounds: [
      { at: casterVanish, filename: VANISH_SOUND },
      { at: hidden + 0.2, filename: REAPPEAR_SOUND },
    ],
  };
}

/**
 * How visible a unit following `schedule` is `t` seconds into the swap:
 * fully until it starts vanishing, fading out over `fade`, gone until it
 * arrives, then fully again on its new tile.
 */
export function teleportOpacity(t: number, schedule: TeleportSchedule): number {
  if (t < schedule.vanish || t >= schedule.arrive) return 1;
  const faded = schedule.fade > 0 ? (t - schedule.vanish) / schedule.fade : 1;
  return Math.max(0, 1 - faded);
}

/** How long one smoke puff lasts: it grows for 0.5s, fading over the last 0.2 of it. */
export const SMOKE_PUFF_SECONDS = 0.5;
/** CCDelayTime(0.3) before its CCFadeOut(0.2). */
const SMOKE_FADE_START_SECONDS = 0.3;
/** CCScaleTo(0.5, 1.2) inside a CCEaseOut of rate 2. */
const SMOKE_END_SCALE = 1.2;

/**
 * Samples a smoke puff `elapsed` seconds after it went up, or null outside
 * its lifetime. It shows at full opacity at once (a 0.001s CCFadeIn from
 * the 0 it's created at) while swelling from its art's own size to 1.2x.
 */
export function sampleSmokePuff(
  elapsed: number,
): { scale: number; opacity: number } | null {
  if (elapsed < 0 || elapsed >= SMOKE_PUFF_SECONDS) return null;
  // CCEaseOut, rate 2: fast at first, easing into the full size.
  const grown = Math.sqrt(elapsed / SMOKE_PUFF_SECONDS);
  const fading =
    (elapsed - SMOKE_FADE_START_SECONDS) /
    (SMOKE_PUFF_SECONDS - SMOKE_FADE_START_SECONDS);
  return {
    scale: 1 + (SMOKE_END_SCALE - 1) * grown,
    opacity: fading > 0 ? 1 - fading : 1,
  };
}
