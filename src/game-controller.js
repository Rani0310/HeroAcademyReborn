// @ts-check
import { Board, GameState } from "./model.js";
import { computeMoveRange, computeAttackTargets, resolveDamage } from "./rules.js";
import { Renderer } from "./render.js";
import { PuzzleEngine } from "./puzzle-engine.js";
import { HUMAN_PLAYER } from "./config.js";
import { markCompleted } from "./progress.js";

/** @typedef {import('./types.js').UnitStats} UnitStats */
/** @typedef {import('./types.js').GameSettings} GameSettings */
/** @typedef {import('./types.js').PuzzleData} PuzzleData */
/** @typedef {import('./types.js').HistorySnapshot} HistorySnapshot */
/** @typedef {import('./model.js').Unit} Unit */
/** @typedef {import('./dom-ui.js').DomUI} DomUI */

/**
 * Owns the running game: state, rendering, and the puzzle script engine.
 * Every player-visible action (clicking a tile, hitting undo) is one
 * named method here, so main.js only has to wire DOM events to these -
 * it doesn't need to know how moving or attacking actually works.
 */
export class GameController {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {GameSettings} settings
   * @param {Map<string, UnitStats>} database
   * @param {PuzzleData} puzzle
   * @param {DomUI} ui
   * @param {string} challengeId used to remember completion - see progress.js
   */
  constructor(canvas, settings, database, puzzle, ui, challengeId) {
    this.state = new GameState(new Board(settings.boardWidth, settings.boardHeight), settings);
    this.renderer = new Renderer(canvas, this.state);
    this.ui = ui;
    this.challengeId = challengeId;
    this.engine = new PuzzleEngine(this.state, puzzle, ui);

    for (const placement of puzzle.preplace) {
      const stats = database.get(placement.name);
      if (!stats) {
        ui.log(`(warning: no database entry for "${placement.name}")`);
        continue;
      }
      this.state.addUnit(placement.name, stats, placement.player, placement.x, placement.y, placement.healthFraction);
    }
  }

  /** Runs the puzzle's opening script and does the first render. Call once, after construction. */
  start() {
    this.engine.start();
    this.#refresh();
  }

  /**
   * Handles a click on board tile (x, y): select a unit, move the
   * selected unit there, attack an enemy there, or deselect - whichever
   * applies.
   * @param {number} x @param {number} y
   */
  handleTileClick(x, y) {
    if (this.state.gameOver || !this.state.board.inBounds(x, y)) return;

    const clickedUnit = this.state.unitAt(x, y);
    const selected = this.state.selectedUnit;

    const target = this.state.attackTargets.find((u) => u === clickedUnit);

    if (!selected) {
      if (clickedUnit?.player === HUMAN_PLAYER) this.#select(clickedUnit);
    } else if (clickedUnit === selected) {
      this.#deselect();
    } else if (target) {
      this.#attack(selected, target);
    } else if (this.state.moveRange.has(`${x},${y}`)) {
      this.#move(selected, x, y);
    } else if (clickedUnit?.player === HUMAN_PLAYER) {
      this.#select(clickedUnit);
    } else {
      this.#deselect();
    }
    this.#refresh();
  }

  /** Reverts to the state before the last move/attack, if there is one. */
  undo() {
    const snapshot = this.state.history.pop();
    if (!snapshot) return;
    this.#restore(snapshot);
    this.#deselect();
    this.engine.checkSectionTriggers(/* justUndid */ true);
    this.#refresh();
  }

  /** @returns {boolean} whether there's a move/attack to undo */
  canUndo() {
    return this.state.history.length > 0;
  }

  /** @param {Unit} unit */
  #select(unit) {
    this.state.selectedUnit = unit;
    this.state.moveRange = computeMoveRange(this.state, unit);
    this.state.attackTargets = computeAttackTargets(this.state, unit);
  }

  #deselect() {
    this.state.selectedUnit = null;
    this.state.moveRange = new Set();
    this.state.attackTargets = [];
  }

  /** @param {Unit} unit @param {number} x @param {number} y */
  #move(unit, x, y) {
    this.#pushHistory();
    unit.x = x;
    unit.y = y;
    this.state.ap -= this.state.settings.actionCosts.Move ?? 1;
    this.ui.log(`${unit.typeName} moves to (${x},${y}). AP: ${this.state.ap}`);
    // Re-select at the new position so the player can immediately follow
    // up with an attack - matches the original's AP-pool design, where
    // moving and attacking are independent 1-AP actions, not a single
    // per-unit turn (see re/README.md).
    this.#select(unit);
    this.engine.checkSectionTriggers();
  }

  /** @param {Unit} attacker @param {Unit} defender */
  #attack(attacker, defender) {
    this.#pushHistory();
    const damage = resolveDamage(attacker, defender);
    defender.hp = Math.max(0, defender.hp - damage);
    this.state.ap -= this.state.settings.actionCosts.Attack ?? 1;
    this.ui.log(`${attacker.typeName} attacks ${defender.typeName} for ${damage} (placeholder formula). AP: ${this.state.ap}`);

    if (defender.hp <= 0 && !defender.knockedOut) {
      defender.knockedOut = true;
      this.state.koCount++;
      this.ui.log(`${defender.typeName} is knocked out! (${this.state.koCount} KOs)`);
    }
    this.#deselect();
    this.engine.checkSectionTriggers();
  }

  #pushHistory() {
    this.state.history.push({
      ap: this.state.ap,
      koCount: this.state.koCount,
      units: this.state.units.map((u) => ({ id: u.id, x: u.x, y: u.y, hp: u.hp, knockedOut: u.knockedOut })),
    });
  }

  /** @param {HistorySnapshot} snapshot */
  #restore(snapshot) {
    this.state.ap = snapshot.ap;
    this.state.koCount = snapshot.koCount;
    for (const savedUnit of snapshot.units) {
      const unit = this.state.units.find((u) => u.id === savedUnit.id);
      if (unit) Object.assign(unit, savedUnit);
    }
  }

  #refresh() {
    if (this.state.gameOver === "victory") markCompleted(this.challengeId);
    this.ui.syncHud(this.state, this.canUndo());
    this.renderer.draw();
  }
}
