export type { UnitStats, AttackSpec, GameSettings, GridPos } from "./types.js";
export type { Board, Unit, GameState } from "./state.js";
export {
  inBounds,
  createUnit,
  unitAt,
  enemyUnitsOf,
  cloneState,
} from "./state.js";
export {
  manhattanDistance,
  computeMoveRange,
  hasLineOfSight,
  computeAttackTargets,
  mitigate,
  resolveDamage,
} from "./queries.js";
export type { GameEvent, Hit, AttackResult } from "./combat.js";
export { resolveAttack, applyAttackResult } from "./combat.js";
export type { Move } from "./moves.js";
export { generateMoves, applyMove, applyMoveVerbose } from "./moves.js";
