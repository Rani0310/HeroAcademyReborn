export type {
  UnitStats,
  AttackSpec,
  ChainSpec,
  GameSettings,
  GridPos,
  StatKey,
  BuffEffect,
  BuffConsume,
  BuffSpec,
} from "./types.js";
export type {
  Board,
  PremiumTile,
  Unit,
  ActiveBuff,
  GameState,
} from "./state.js";
export {
  inBounds,
  createUnit,
  unitAt,
  enemyUnitsOf,
  cloneState,
} from "./state.js";
export { effectiveStat, barrierCharges, consumeBuffs } from "./buffs.js";
export {
  manhattanDistance,
  computeMoveRange,
  effectiveMoveRange,
  hasLineOfSight,
  computeAttackTargets,
  mitigate,
  resolveDamage,
} from "./queries.js";
export type {
  GameEvent,
  Hit,
  BuffAttachment,
  BuffRemoval,
  AttackResult,
} from "./combat.js";
export { resolveAttack, applyAttackResult } from "./combat.js";
export type { Move } from "./moves.js";
export { generateMoves, applyMove, applyMoveVerbose } from "./moves.js";
