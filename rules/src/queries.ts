import type { GridPos } from "./types.js";
import type { GameState, Unit } from "./state.js";
import { inBounds, unitAt, enemyUnitsOf } from "./state.js";
import { effectiveStat } from "./buffs.js";

// Movement/targeting rules ported from the decompiled original engine -
// see ../../src/rules.js and re/README.md ("Combat/targeting system") for
// the reverse-engineering behind these.

export function manhattanDistance(a: GridPos, b: GridPos): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/**
 * `unit`'s move range this turn: its base MoveRange plus `<amount>` (2) if
 * it's standing on a Speed premium square - "Increases the movement range
 * of any unit standing on this square by 2" (the original's own tooltip,
 * re/findings/Localizable_en.strings.txt). Speed isn't a combat StatKey so
 * it lives here rather than in effectiveStat().
 */
export function effectiveMoveRange(state: GameState, unit: Unit): number {
  const onSpeedTile = state.premiumTiles.some(
    (t) => t.x === unit.x && t.y === unit.y && t.type.toLowerCase() === "speed",
  );
  const bonus = onSpeedTile
    ? (state.settings.premiumTileAmounts.speed ?? 0)
    : 0;
  return unit.stats.moveRange + bonus;
}

/**
 * Every tile `unit` could move to this turn: a breadth-first search
 * outward from its position, up to its MoveRange in steps. Occupied
 * tiles can be passed through (they don't block traversal) but can't
 * be the tile the unit ends its move on.
 * @returns "x,y" keys
 */
export function computeMoveRange(state: GameState, unit: Unit): Set<string> {
  const { board } = state;
  const range = effectiveMoveRange(state, unit);
  const stepsToReach = new Map<string, number>([[`${unit.x},${unit.y}`, 0]]);
  const reachable = new Set<string>();
  const queue: GridPos[] = [{ x: unit.x, y: unit.y }];

  while (queue.length > 0) {
    const current = queue.shift() as GridPos;
    const steps = stepsToReach.get(`${current.x},${current.y}`) as number;
    if (steps >= range) continue;

    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const next = { x: current.x + dx, y: current.y + dy };
      const key = `${next.x},${next.y}`;
      if (!inBounds(board, next.x, next.y)) continue;
      if (stepsToReach.has(key)) continue;

      stepsToReach.set(key, steps + 1);
      queue.push(next);
      if (!unitAt(state, next.x, next.y)) reachable.add(key); // can pass through but not stop on an occupied tile
    }
  }
  return reachable;
}

/**
 * The grid cells a straight line from `from` to `to` passes through,
 * excluding both endpoints. Used for line-of-sight: any occupied cell in
 * this list blocks the shot.
 */
function cellsBetween(from: GridPos, to: GridPos): GridPos[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  if (steps <= 1) return []; // adjacent or same cell - nothing in between

  const cells: GridPos[] = [];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    cells.push({
      x: Math.round(from.x + dx * t),
      y: Math.round(from.y + dy * t),
    });
  }
  return cells;
}

export function hasLineOfSight(
  state: GameState,
  from: GridPos,
  to: GridPos,
): boolean {
  return cellsBetween(from, to).every((cell) => !unitAt(state, cell.x, cell.y));
}

/**
 * Every enemy unit `unit` could attack right now: within its
 * MinRange..MaxRange (Manhattan distance) and with a clear line of sight.
 */
export function computeAttackTargets(state: GameState, unit: Unit): Unit[] {
  return enemyUnitsOf(state, unit.player).filter((enemy) => {
    const distance = manhattanDistance(unit, enemy);
    if (distance < unit.stats.minRange || distance > unit.stats.maxRange)
      return false;
    return hasLineOfSight(state, unit, enemy);
  });
}

/** The original's per-point mitigation constant: `0.01f` widened to a double (0x52c1a8 in the unpacked Steam build). */
const MITIGATION_PER_POINT = Math.fround(0.01);

/**
 * How much of an `incoming` hit on `defender` gets through: Defense
 * (physical) or Resist (magic) is the percent it blocks, capped at 100%
 * and not floored - a negative stat lets extra damage through. Recovered
 * from the Steam build's raw x87 (FUN_00448a70 -> FUN_0044d5d0 /
 * FUN_0044d7c0, see re/README.md "Damage formula"):
 * `trunc(incoming * (1 - min(1, stat * 0.01)))`, the blocked fraction held
 * as a float32 as the original stores it. That detail matters because the
 * result truncates - exact arithmetic is a point off for some inputs (10
 * into -30% defense is 12, not 13). A hit below 1 does nothing. The stat
 * is post-buff, post-premium-square (see effectiveStat).
 */
export function mitigate(
  state: GameState,
  incoming: number,
  defender: Unit,
  damageType: string,
): number {
  if (incoming < 1) return 0;
  const stat =
    damageType.toLowerCase() === "magic"
      ? effectiveStat(state, defender, "resist")
      : effectiveStat(state, defender, "defense");
  const blocked = Math.fround(Math.min(1, stat * MITIGATION_PER_POINT));
  return Math.trunc((1 - blocked) * incoming);
}

/** Base attack damage of `attacker` against `defender`, no on-hit effects. */
export function resolveDamage(
  state: GameState,
  attacker: Unit,
  defender: Unit,
): number {
  return mitigate(
    state,
    effectiveStat(state, attacker, "power"),
    defender,
    attacker.stats.damageType,
  );
}
