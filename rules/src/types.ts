// Shared type definitions for the rules engine. Mirrors the JSDoc types in
// ../../src/types.js, narrowed to what combat/turn logic actually needs -
// puzzle-script types (ScriptNode, PuzzleData, etc.) stay in src/ since
// they're puzzle-content concerns, not core rules.

/**
 * The ability-carrying half of an `<entity>`'s `<AttackInfo>` block in
 * database.xml. Every unit has one of these; a plain melee attacker's is
 * all zeros. Only the mechanics wired into the combat pipeline so far are
 * modeled here - `re/README.md` has the full attribute vocabulary still
 * to be ported (chain*, AOE*, BackstabMultiplier, execute, ...).
 */
export interface AttackSpec {
  /**
   * Tiles the target is shoved along the attacker->target line on hit:
   * `+n` pushes it away, `-n` pulls it toward the attacker, `0` leaves it
   * put. From `<AttackInfo knockback="1">` (knight, spider, bazooka) and
   * `knockback="-1"` (impaler, a pull).
   */
  knockback: number;
  /**
   * Fraction of damage dealt that heals the attacker back, `0..1`. From
   * `<AttackInfo leechPercentage="0.333">` - every Dark Elf unit.
   */
  leechPct: number;
}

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
  attack: AttackSpec;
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
