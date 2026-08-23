export type { UnitStats, GameSettings, GridPos } from "./types.js";
export type { Board, Unit, GameState } from "./state.js";
export { inBounds, createUnit, unitAt, enemyUnitsOf, cloneState } from "./state.js";
export {
  manhattanDistance,
  computeMoveRange,
  hasLineOfSight,
  computeAttackTargets,
  resolveDamage,
} from "./queries.js";
export type { Move } from "./moves.js";
export { generateMoves, applyMove } from "./moves.js";
