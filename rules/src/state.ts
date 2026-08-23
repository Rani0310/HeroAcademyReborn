import type { UnitStats, GameSettings } from "./types.js";

export interface Board {
  width: number;
  height: number;
}

export function inBounds(board: Board, x: number, y: number): boolean {
  return x >= 0 && x < board.width && y >= 0 && y < board.height;
}

/** A unit type's stats plus this instance's state (HP, position). */
export interface Unit {
  id: number;
  typeName: string;
  stats: UnitStats;
  player: number;
  x: number;
  y: number;
  maxHp: number;
  hp: number;
  knockedOut: boolean;
}

/**
 * The single source of truth for one match: every unit, whose turn's AP
 * is being spent, and the outcome once there is one. Unlike src/model.js's
 * GameState, this carries no UI-selection state (selectedUnit, moveRange,
 * undo history) and no puzzle-script state (activeSection) - those are
 * client/puzzle-engine concerns that sit on top of this, not inside it.
 */
export interface GameState {
  board: Board;
  settings: GameSettings;
  units: Unit[];
  activePlayer: number;
  /** AP remaining for activePlayer this turn. */
  ap: number;
  koCount: number;
  // Real match win conditions (as opposed to a puzzle's scripted victory/
  // defeat triggers) haven't been reverse-engineered yet - see
  // re/README.md. Nothing sets this today; it's here so callers don't have
  // to special-case its absence once a real win condition is known.
  gameOver: "victory" | "defeat" | null;
}

let nextUnitId = 1;

export function createUnit(
  typeName: string,
  stats: UnitStats,
  player: number,
  x: number,
  y: number,
  healthFraction = 1.0,
): Unit {
  return {
    id: nextUnitId++,
    typeName,
    stats,
    player,
    x,
    y,
    maxHp: stats.hitpoints,
    hp: Math.max(1, Math.round(stats.hitpoints * healthFraction)),
    knockedOut: false,
  };
}

export function unitAt(state: GameState, x: number, y: number): Unit | null {
  return state.units.find((u) => !u.knockedOut && u.x === x && u.y === y) ?? null;
}

export function enemyUnitsOf(state: GameState, player: number): Unit[] {
  return state.units.filter((u) => !u.knockedOut && u.player !== player);
}

/**
 * A cheap clone for search: AI move generation will call this thousands of
 * times per turn, so this copies plain fields directly instead of using
 * structuredClone, which is correct but measurably slower at that scale.
 */
export function cloneState(state: GameState): GameState {
  return {
    board: state.board,
    settings: state.settings,
    units: state.units.map((u) => ({ ...u })),
    activePlayer: state.activePlayer,
    ap: state.ap,
    koCount: state.koCount,
    gameOver: state.gameOver,
  };
}
