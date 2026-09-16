// Kinematics for a flying attack projectile (arrow/bullet/grenade - see
// database.xml's <ProjectileInfo>, game-controller.ts's #spawnProjectile/
// #advanceProjectiles). Reverse-engineered from the original Steam binary,
// not guessed - see re/README.md's "Projectile motion" section for the
// full writeup (FUN_00433680, the actual distance-and-ProjectileInfo->
// duration function, decompiled directly via Ghidra headless):
//
// - Base case (no AccelerationRate): `duration = distance / Speed` -
//   plain constant velocity. `travelSeconds`/`travelFraction` below with
//   `accelerationRate=0` implement this exactly.
// - `MoveType=Arc` + `OrientType=Spin` (a tumbling lobbed object - the only
//   three units that combine both in the shipped data are axethrower,
//   grenadier, and tf2a-demoman): the real attacker-target distance is
//   discarded entirely and replaced with `2 x ArcHeight` before the
//   division above - i.e. these always take the same fixed time to land
//   regardless of range (axethrower: always ~0.22s; grenadier/tf2a-demoman:
//   always 0.5s). Reads as real lobbed-object physics, not a bug: time-of-
//   flight for something thrown under gravity depends on how high it's
//   thrown, not how far. See `timingDistance` below.
// - `AccelerationRate > 0` (bazooka, tf2a-soldier - both `MoveType=Direct`,
//   so the Arc+Spin override above never applies to them): the original
//   takes an x87 `sqrt()` path whose exact argument isn't visible in the
//   decompile (`_CIsqrt` reads the already-loaded FPU stack, which the
//   decompiler doesn't reconstruct as a C expression) - **still not fully
//   confirmed**. `travelSeconds`'s `accelerationRate != 0` branch is this
//   project's own inference (nonzero-initial-velocity kinematics,
//   `distance = speed*t + 0.5*a*t^2`), not a read value; the real formula
//   may instead be from-rest (`t = sqrt(2*distance/a)`, ignoring `Speed`
//   once accelerating). Left as the inference until a dynamic trace
//   confirms or corrects it.
//
// Every distance/speed/acceleration here is in whatever single unit the
// caller uses consistently - game-controller.ts converts database.xml's
// puppet-units/second into board tiles/second (dividing by its own
// PROJECTILE_UNITS_PER_TILE) before calling in, so a "distance" of 3 means
// 3 tiles, not 300 puppet-units. `timingDistance`'s `2 x arcHeight`
// override is unit-conversion-invariant either way (the same divisor
// applied to both `arcHeight` and `speed` cancels out of their ratio), so
// it doesn't matter which consistent scale the caller picks.

/**
 * How far a projectile has traveled after `t` seconds, given its initial
 * `speed` and constant `accelerationRate` (0 for a non-accelerating one) -
 * plain constant-acceleration kinematics: `speed*t + 0.5*accel*t^2`.
 */
export function distanceTraveled(
  t: number,
  speed: number,
  accelerationRate: number,
): number {
  return speed * t + 0.5 * accelerationRate * t * t;
}

/**
 * How long (seconds) a projectile takes to cover `distance`, starting at
 * `speed` and accelerating at `accelerationRate` (0 for constant speed) -
 * the positive root of `distanceTraveled(t, speed, accelerationRate) ===
 * distance` solved for `t`. Returns 0 for a non-positive distance, a
 * projectile that never actually moves (`speed` and `accelerationRate` both
 * <= 0), or a deceleration (`accelerationRate < 0`) too strong to ever
 * cover `distance` at all - rather than dividing by zero or returning NaN -
 * none of the shipped data hits that last case (only two units define
 * `accelerationRate` at all, both positive), but a distance of 0 is a real
 * input (a hit at the same tile the attacker started on never happens in
 * practice, but this stays well-defined for it regardless).
 */
export function travelSeconds(
  distance: number,
  speed: number,
  accelerationRate: number,
): number {
  if (distance <= 0) return 0;
  if (accelerationRate === 0) return speed > 0 ? distance / speed : 0;
  // 0.5*a*t^2 + speed*t - distance = 0
  const discriminant = speed * speed + 2 * accelerationRate * distance;
  if (discriminant < 0) return 0;
  const t = (-speed + Math.sqrt(discriminant)) / accelerationRate;
  return t > 0 ? t : 0;
}

/**
 * Fraction (0..1) of `distance` covered after `t` seconds - what
 * game-controller.ts's #advanceProjectiles interpolates a projectile's
 * position by (see rules/src's own lerpPos-style usage elsewhere for units).
 * Clamped so a frame landing slightly past the exact arrival instant (real
 * time is sampled per animation frame, never exactly on the boundary)
 * doesn't overshoot past the target tile.
 */
export function travelFraction(
  t: number,
  distance: number,
  speed: number,
  accelerationRate: number,
): number {
  if (distance <= 0) return 1;
  return Math.max(
    0,
    Math.min(1, distanceTraveled(t, speed, accelerationRate) / distance),
  );
}

/**
 * Vertical lift (same unit as `arcHeight`) above a straight line at travel
 * fraction `f` (0..1) - a simple symmetric parabola peaking at `arcHeight`
 * when `f=0.5`, zero at both ends. Not reverse-engineered (see
 * `travelSeconds`) - tuned so a bigger `arcHeight` just lobs higher,
 * matching the shipped data's own relative values.
 */
export function arcLift(f: number, arcHeight: number): number {
  return arcHeight * 4 * f * (1 - f);
}

/**
 * The distance to actually feed `travelSeconds`/`travelFraction` for a
 * projectile with the given `moveType`/`orient`/`arcHeight` - the real
 * attacker-target `distance`, unless `moveType==="arc" && orient==="spin"`
 * (a tumbling lob - axethrower/grenadier/tf2a-demoman), in which case the
 * confirmed original override (see this file's header) replaces it with
 * `2 * arcHeight` regardless of how far the target actually is. `distance`
 * and `arcHeight` must already be in the same unit as each other (and as
 * whatever `speed` the result gets divided by) - the override's ratio is
 * unit-conversion-invariant, but the two inputs can't be in different
 * units from one another.
 */
export function timingDistance(
  distance: number,
  moveType: "direct" | "arc" | "chain",
  orient: "direction" | "spin",
  arcHeight: number,
): number {
  return moveType === "arc" && orient === "spin" ? 2 * arcHeight : distance;
}
