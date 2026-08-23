// @ts-check

/** @typedef {import('./model.js').GameState} GameState */
/** @typedef {import('./model.js').Unit} Unit */
/** @typedef {import('./types.js').GridPos} GridPos */

// Movement/targeting rules ported from the decompiled original engine.
// See re/README.md ("Combat/targeting system") for the reverse-engineering
// behind these:
//   - move range is a BFS/flood-fill over unoccupied tiles (the original
//     precomputes and caches this; here we just recompute on selection,
//     which is cheap at this board size)
//   - attack range is Manhattan distance between MinRange/MaxRange, gated
//     by a real line-of-sight check that's blocked by occupied tiles
//   - the exact damage formula was NOT recovered - resolveDamage() below
//     is a clearly-marked placeholder, not a reverse-engineered value

/** @param {GridPos} a @param {GridPos} b @returns {number} */
export function manhattanDistance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/**
 * Every tile `unit` could move to this turn: a breadth-first search
 * outward from its position, through empty tiles only, up to its
 * MoveRange in steps.
 * @param {GameState} state @param {Unit} unit
 * @returns {Set<string>} "x,y" keys
 */
export function computeMoveRange(state, unit) {
  const { board } = state;
  /** @type {Map<string, number>} tile key -> steps taken to reach it */
  const stepsToReach = new Map([[`${unit.x},${unit.y}`, 0]]);
  /** @type {Set<string>} */
  const reachable = new Set();
  /** @type {GridPos[]} */
  const queue = [{ x: unit.x, y: unit.y }];

  while (queue.length > 0) {
    // queue.length > 0 guarantees shift() returns a value, but TypeScript
    // can't infer that from the loop condition alone.
    const current = /** @type {GridPos} */ (queue.shift());
    const steps = /** @type {number} */ (stepsToReach.get(`${current.x},${current.y}`));
    if (steps >= unit.stats.moveRange) continue;

    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = { x: current.x + dx, y: current.y + dy };
      const key = `${next.x},${next.y}`;
      if (!board.inBounds(next.x, next.y)) continue;
      if (stepsToReach.has(key)) continue;
      if (state.unitAt(next.x, next.y)) continue; // blocked by any unit, ally or enemy

      stepsToReach.set(key, steps + 1);
      reachable.add(key);
      queue.push(next);
    }
  }
  return reachable;
}

/**
 * The grid cells a straight line from `from` to `to` passes through,
 * excluding both endpoints. Used for line-of-sight: any occupied cell
 * in this list blocks the shot.
 * @param {GridPos} from @param {GridPos} to @returns {GridPos[]}
 */
function cellsBetween(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  if (steps <= 1) return []; // adjacent or same cell - nothing in between

  const cells = [];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    cells.push({ x: Math.round(from.x + dx * t), y: Math.round(from.y + dy * t) });
  }
  return cells;
}

/** @param {GameState} state @param {GridPos} from @param {GridPos} to @returns {boolean} */
export function hasLineOfSight(state, from, to) {
  return cellsBetween(from, to).every((cell) => !state.unitAt(cell.x, cell.y));
}

/**
 * Every enemy unit `unit` could attack right now: within its
 * MinRange..MaxRange (Manhattan distance) and with a clear line of sight.
 * @param {GameState} state @param {Unit} unit @returns {Unit[]}
 */
export function computeAttackTargets(state, unit) {
  return state.enemyUnitsOf(unit.player).filter((enemy) => {
    const distance = manhattanDistance(unit, enemy);
    if (distance < unit.stats.minRange || distance > unit.stats.maxRange) return false;
    return hasLineOfSight(state, unit, enemy);
  });
}

/**
 * PLACEHOLDER damage formula. The original's exact arithmetic was not
 * recovered (see re/README.md, "Damage formula" under the Steam build
 * section, and "Open questions" #1) - reverse engineering got much
 * further than just identifying the inputs: the real engine dispatches
 * on `damageType` to one of two parallel mitigation paths (`defense` for
 * physical, `resist` for magic - both real stats on UnitStats already,
 * just unused here), gates the whole result behind named buff checks
 * (e.g. a "shield" buff zeroes it outright), and applies it through a
 * shared clamped-pool mutator also used for healing. What's missing is
 * specifically how `power` gets folded in numerically - that step is
 * obscured by x87 floating-point decompiler noise on both recovered
 * binaries and would need a dynamic trace (debugger + real game data) to
 * resolve, not more static reading. This function deliberately ignores
 * damageType/resist for now rather than guess; swap it out if/when the
 * real formula is found.
 * @param {Unit} attacker @param {Unit} defender @returns {number}
 */
export function resolveDamage(attacker, defender) {
  return Math.max(1, Math.round(attacker.stats.power - defender.stats.defense));
}
