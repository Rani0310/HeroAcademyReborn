// Shared type definitions for the rules engine. Mirrors the JSDoc types in
// ../../src/types.js, narrowed to what combat/turn logic actually needs -
// puzzle-script types (ScriptNode, PuzzleData, etc.) stay in src/ since
// they're puzzle-content concerns, not core rules.

/** One `<entity>` block from database.xml - a unit type's base stats. */
export interface UnitStats {
  name: string;
  type: string;
  cls: string;
  hitpoints: number;
  defense: number;
  resist: number;
  power: number;
  moveRange: number;
  minRange: number;
  maxRange: number;
  aoeRadius: number;
  roleBonus: number;
  damageType: string;
  actionCost: number;
  canHeal: boolean;
  canRevive: boolean;
  diesOnKnockOut: boolean;
}

export interface GameSettings {
  boardWidth: number;
  boardHeight: number;
  actionPointsPerTurn: number;
  /** Keyed by action type, e.g. actionCosts.Move, actionCosts.Attack. */
  actionCosts: Record<string, number>;
  knockoutDeathThreshold: number;
}

/** A grid coordinate - used for board tiles and as a lightweight (x,y) pair elsewhere. */
export interface GridPos {
  x: number;
  y: number;
}
