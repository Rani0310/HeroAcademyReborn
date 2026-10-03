// Moving across the board: where a walking unit is partway through its walk,
// how far apart two tiles are, and how long a walk takes. Split out of
// game-controller.ts, which uses all three.

import type { GridPos } from "@heroacademy/rules";

export function lerpPos(from: GridPos, to: GridPos, f: number): GridPos {
  const t = Math.min(1, Math.max(0, f));
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

/** Straight-line distance between two tiles, in tiles - see MOVE_SECONDS_PER_TILE. */
export function tileDistance(from: GridPos, to: GridPos): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

/**
 * How long a Move takes to cross one tile of straight-line distance, in
 * seconds - independent of Move01.PuppetAnim's own authored length
 * (~2.67s). That clip has no root-motion translation in it (see
 * README.md) - it's a walk-*in-place* loop, meant to be sampled for as
 * long as the actual travel takes, not played once at a fixed length. So
 * the walk-cycle itself still plays at its normal, unaltered pace
 * (looping via modulo for however long that takes - see game-controller.ts's
 * #currentAnim); this constant only controls travel pacing, i.e. how long
 * the player waits between actions - scaled by distance (tileDistance()) so
 * a 1-tile hop and a 4-tile move feel like the same walking speed rather
 * than both taking the same flat time. Distance is straight-line between
 * the start/end tile, matching how the walk is already drawn (a direct
 * interpolation, not the actual BFS move-range path, which can bend
 * around obstacles - computing that path isn't tracked anywhere today).
 * Picked visually, not reverse-engineered - tune to taste.
 */
export const MOVE_SECONDS_PER_TILE = 0.3;
