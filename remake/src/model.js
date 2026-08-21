// @ts-check

/** @typedef {import('./types.js').UnitStats} UnitStats */
/** @typedef {import('./types.js').GameSettings} GameSettings */
/** @typedef {import('./types.js').HistorySnapshot} HistorySnapshot */

let nextUnitId = 1;

/** A single unit on the board - a unit *type*'s stats plus this instance's state (HP, position). */
export class Unit {
  /**
   * @param {string} typeName
   * @param {UnitStats} stats
   * @param {number} player
   * @param {number} x
   * @param {number} y
   * @param {number} healthFraction 1.0 = full health
   */
  constructor(typeName, stats, player, x, y, healthFraction = 1.0) {
    this.id = nextUnitId++;
    this.typeName = typeName;
    this.stats = stats;
    this.player = player;
    this.x = x;
    this.y = y;
    this.maxHp = stats.hitpoints;
    this.hp = Math.max(1, Math.round(stats.hitpoints * healthFraction));
    this.knockedOut = false;
  }
}

export class Board {
  /** @param {number} width @param {number} height */
  constructor(width, height) {
    this.width = width;
    this.height = height;
  }

  /** @param {number} x @param {number} y @returns {boolean} */
  inBounds(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }
}

/**
 * The single source of truth for "what's happening right now": every
 * unit's state, whose turn's resources are being spent, and where the
 * active puzzle script is in its own flow. Rendering and the puzzle
 * engine both just read from this - see game-controller.js for the
 * only code that's meant to mutate it.
 */
export class GameState {
  /** @param {Board} board @param {GameSettings} settings */
  constructor(board, settings) {
    this.board = board;
    this.settings = settings;
    /** @type {Unit[]} */
    this.units = [];
    this.ap = settings.actionPointsPerTurn;
    this.koCount = 0;
    /** @type {Unit | null} */
    this.selectedUnit = null;
    /** @type {Set<string>} "x,y" keys the selected unit can move to */
    this.moveRange = new Set();
    /** @type {Unit[]} */
    this.attackTargets = [];
    /** @type {HistorySnapshot[]} snapshots for undo - see game-controller.js */
    this.history = [];
    /** @type {"victory" | "defeat" | null} */
    this.gameOver = null;
    /** @type {string | null} name of the puzzle script's currently active `<section>` */
    this.activeSection = null;
  }

  /**
   * The unit standing on (x,y), or null if the tile is empty.
   * Knocked-out units don't occupy tiles.
   * @param {number} x @param {number} y @returns {Unit | null}
   */
  unitAt(x, y) {
    return this.units.find((u) => !u.knockedOut && u.x === x && u.y === y) ?? null;
  }

  /**
   * @param {string} typeName @param {UnitStats} stats @param {number} player
   * @param {number} x @param {number} y @param {number} [healthFraction]
   * @returns {Unit}
   */
  addUnit(typeName, stats, player, x, y, healthFraction) {
    const unit = new Unit(typeName, stats, player, x, y, healthFraction);
    this.units.push(unit);
    return unit;
  }

  /** @param {number} player @returns {Unit[]} */
  enemyUnitsOf(player) {
    return this.units.filter((u) => !u.knockedOut && u.player !== player);
  }
}
