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

/**
 * PLACEHOLDER damage arithmetic, one target. The original's exact formula
 * was not recovered (see re/README.md, "Damage formula" under the Steam
 * build section, and "Open questions" #1): reverse engineering got the
 * shape - `damageType` picks one of two parallel mitigation paths
 * (`defense` for physical, `resist` for magic), the result is gated
 * behind named buff checks (e.g. a "shield" buff zeroes it), and it's
 * applied through a shared clamped-pool mutator also used for healing -
 * but not how `power` folds in numerically (x87 decompiler noise; needs a
 * dynamic trace). This subtracts the mitigation stat flat and clamps to
 * 1; swap the arithmetic when the real formula turns up. The
 * damageType->stat dispatch, at least, is real. Both the incoming `power`
 * and the defender's mitigation stat are post-buff, post-premium-square
 * values (see effectiveStat) - beer raises defense, physicalWeaknessDebuff
 * lowers it, a Defense/Resist square adds +20%.
 */
export function mitigate(
  state: GameState,
  rawPower: number,
  defender: Unit,
  damageType: string,
): number {
  const mitigation =
    damageType.toLowerCase() === "magic"
      ? effectiveStat(state, defender, "resist")
      : effectiveStat(state, defender, "defense");
  return Math.max(1, Math.round(rawPower - mitigation));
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
