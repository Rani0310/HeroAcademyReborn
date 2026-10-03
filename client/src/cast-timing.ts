// When a cast power's hit lands on each unit it reaches. Split out of
// game-controller.ts, whose #castPower times every unit's reaction by it.

/**
 * Seconds after a power is cast that its hit lands on a unit standing in
 * column `unitX` - when that unit's health bar drains, its number pops and
 * it reacts. The original's CastPower visuals (FUN_0042d720's action type 8,
 * 004302a0-004303ae) time each hit by the power's name: the typhoon's
 * sweep reaches a unit 0.3s in plus 0.06s per column from the cast tile;
 * the dragon's breath 0.9s in less 0.25s per column (never below 0), plus
 * 0.3s in the cast's own column; every other power - inferno, shatter, ... -
 * 0.7s in, as its effect's burst goes off (inferno's switches on at 0.75s).
 * Not needed here: the train hazard's own row-based timing, and 1.0s for a
 * hit that heals rather than damages - no cast in the remake does either.
 */
export function castHitDelay(
  powerName: string,
  castX: number,
  unitX: number,
): number {
  const dx = Math.abs(unitX - castX);
  if (powerName === "typhoon") return 0.3 + 0.06 * dx;
  if (powerName === "dragon") {
    return Math.max(0, 0.9 - 0.25 * dx) + (dx === 0 ? 0.3 : 0);
  }
  return 0.7;
}
