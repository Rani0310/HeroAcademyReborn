import type { Unit } from "./state.js";

// The wraith's Consume ("A terror who gains max health and power by
// draining K.O.'d units"). Its `<SoulLeech/>` (EntityTypeInfo `+0x199 &
// 0x8`) lets it aim an ordinary attack at a knocked-out body, its own
// side's or the enemy's (the targeting check FUN_00444aa0 at 0x444b97).
// The attack resolver FUN_004460d0 stomps that body rather than hitting it
// and counts it, then hands the count to FUN_00450d40 inside its leech
// step, which grows the wraith: +100 max HP (entity `+0x60`, added in the
// max-HP getter FUN_0044dbf0), +100 onto the leech heal, and one more on
// its consume counter (`+0x64`), which the Power getter FUN_0044d140 turns
// into +50 base Power each. The counter stops at 3. See re/README.md
// "Wraith consume".

/** The most bodies one unit can consume for a gain (FUN_00450d40's `cmp 3`). A wraith past it can still consume, for nothing. */
export const SOUL_LEECH_MAX_CONSUMES = 3;
/** Max HP each consumed body adds, and heals on top of the attack's leech. */
export const SOUL_LEECH_MAX_HP = 100;
/** Base Power each consumed body adds (FUN_0044d140 at 0x44d1aa). */
export const SOUL_LEECH_POWER = 50;

/**
 * How many of the `bodies` an attack by `unit` just stomped count as
 * consumed: none without `<SoulLeech/>`, and never past
 * SOUL_LEECH_MAX_CONSUMES in all.
 */
export function soulsGained(unit: Unit, bodies: number): number {
  if (!unit.stats.soulLeech) return 0;
  return Math.min(bodies, SOUL_LEECH_MAX_CONSUMES - unit.soulsConsumed);
}
