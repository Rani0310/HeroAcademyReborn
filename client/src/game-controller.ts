import type { GameState, GameSettings, Unit, UnitStats } from "@heroacademy/rules";
import { createUnit, unitAt, inBounds, cloneState, computeMoveRange, computeAttackTargets, resolveDamage } from "@heroacademy/rules";
import { Renderer } from "./render.js";
import { PuzzleEngine } from "./puzzle-engine.js";
import { HUMAN_PLAYER } from "./config.js";
import { markCompleted } from "./progress.js";
import type { PuzzleData } from "./types.js";
import type { DomUI } from "./dom-ui.js";
import { loadAnimatedPuppet, poseAt } from "./puppet-loader.js";
import type { AnimatedPuppet, PuppetPose } from "./puppet-loader.js";

/**
 * Owns the running game: state, rendering, and the puzzle script engine.
 * Every player-visible action (clicking a tile, hitting undo) is one
 * named method here, so main.ts only has to wire DOM events to these -
 * it doesn't need to know how moving or attacking actually works.
 *
 * `this.game` is a plain @heroacademy/rules GameState - the same shape
 * `ai/`/`server/` will use once they exist. Deliberately NOT used here:
 * rules/moves.ts's generateMoves/applyMove, which model a symmetric
 * two-player turn (AP hits 0 -> switch active player). This prototype has
 * no opponent that acts - the "enemy" units are static puzzle obstacles -
 * so running out of AP should trigger the puzzle's onAPRemaining hint, not
 * silently hand a turn to a player who never moves. Selection, move-range/
 * attack-target highlighting, and undo history are UI-only concerns and
 * stay client-side fields, same as before this file used the rules engine.
 */
export class GameController {
  game: GameState;
  renderer: Renderer;
  ui: DomUI;
  challengeId: string;
  engine: PuzzleEngine;
  selectedUnit: Unit | null = null;
  /** "x,y" keys the selected unit can move to */
  moveRange: Set<string> = new Set();
  attackTargets: Unit[] = [];
  /** full GameState snapshots for undo */
  history: GameState[] = [];
  /** Puppet + Idle clip per unit type name, populated asynchronously by start(). */
  #animatedPuppets: Map<string, AnimatedPuppet> = new Map();
  #puppetPaths: Map<string, string>;

  constructor(
    canvas: HTMLCanvasElement,
    settings: GameSettings,
    database: Map<string, UnitStats>,
    puppetPaths: Map<string, string>,
    puzzle: PuzzleData,
    ui: DomUI,
    /** used to remember completion - see progress.ts */
    challengeId: string,
  ) {
    this.game = {
      board: { width: settings.boardWidth, height: settings.boardHeight },
      settings,
      units: [],
      activePlayer: HUMAN_PLAYER,
      ap: settings.actionPointsPerTurn,
      koCount: 0,
      gameOver: null,
    };
    this.renderer = new Renderer(canvas, this.game.board);
    this.ui = ui;
    this.challengeId = challengeId;
    this.engine = new PuzzleEngine(this.game, puzzle, ui);
    this.#puppetPaths = puppetPaths;

    for (const placement of puzzle.preplace) {
      const stats = database.get(placement.name);
      if (!stats) {
        ui.log(`(warning: no database entry for "${placement.name}")`);
        continue;
      }
      this.game.units.push(createUnit(placement.name, stats, placement.player, placement.x, placement.y, placement.healthFraction));
    }
  }

  /**
   * Runs the puzzle's opening script and does the first render. Call once,
   * after construction. Loads each on-board unit type's puppet + Idle clip
   * first (network fetches) - a type whose art fails to load just renders
   * with the placeholder circle (see render.ts), it doesn't block the rest.
   * Doesn't start the animation loop itself - see main.ts's
   * requestAnimationFrame loop, which calls render() every frame.
   */
  async start(): Promise<void> {
    await this.#loadPuppets();
    this.engine.start();
    this.#refresh();
  }

  async #loadPuppets(): Promise<void> {
    const typeNames = new Set(this.game.units.map((u) => u.typeName));
    await Promise.all(
      Array.from(typeNames).map(async (typeName) => {
        const puppetPath = this.#puppetPaths.get(typeName);
        if (!puppetPath) return;
        try {
          this.#animatedPuppets.set(typeName, await loadAnimatedPuppet(puppetPath));
        } catch (error) {
          console.warn(`Failed to load puppet art for "${typeName}":`, error);
        }
      }),
    );
  }

  /**
   * Redraws with freshly-sampled animation poses - doesn't touch game
   * state, safe to call every animation frame. `nowMs` is a
   * DOMHighResTimeStamp (e.g. from requestAnimationFrame or
   * performance.now()); each unit type's clip loops independently on its
   * own duration, not synced to a shared clock, so units don't all
   * "breathe" in lockstep.
   */
  render(nowMs: number): void {
    const t = nowMs / 1000;
    const poses = new Map<string, PuppetPose>();
    for (const [typeName, puppet] of this.#animatedPuppets) {
      const localT = puppet.clip.duration > 0 ? t % puppet.clip.duration : 0;
      poses.set(typeName, poseAt(puppet, localT));
    }
    this.renderer.draw({
      units: this.game.units,
      moveRange: this.moveRange,
      attackTargets: this.attackTargets,
      selectedUnit: this.selectedUnit,
      poses,
    });
  }

  /**
   * Handles a click on board tile (x, y): select a unit, move the
   * selected unit there, attack an enemy there, or deselect - whichever
   * applies.
   */
  handleTileClick(x: number, y: number): void {
    if (this.game.gameOver || !inBounds(this.game.board, x, y)) return;

    const clickedUnit = unitAt(this.game, x, y);
    const selected = this.selectedUnit;
    const target = this.attackTargets.find((u) => u === clickedUnit);

    if (!selected) {
      if (clickedUnit?.player === HUMAN_PLAYER) this.#select(clickedUnit);
    } else if (clickedUnit === selected) {
      this.#deselect();
    } else if (target) {
      this.#attack(selected, target);
    } else if (this.moveRange.has(`${x},${y}`)) {
      this.#move(selected, x, y);
    } else if (clickedUnit?.player === HUMAN_PLAYER) {
      this.#select(clickedUnit);
    } else {
      this.#deselect();
    }
    this.#refresh();
  }

  /** Reverts to the state before the last move/attack, if there is one. */
  undo(): void {
    const snapshot = this.history.pop();
    if (!snapshot) return;
    // Mutate the existing `game` object in place rather than reassigning
    // `this.game` - PuzzleEngine was constructed with a reference to this
    // exact object, and swapping it out from under that reference would
    // leave the engine reading stale state.
    this.game.units = snapshot.units;
    this.game.ap = snapshot.ap;
    this.game.koCount = snapshot.koCount;
    this.game.gameOver = snapshot.gameOver;
    this.game.activePlayer = snapshot.activePlayer;
    this.#deselect();
    this.engine.checkSectionTriggers(/* justUndid */ true);
    this.#refresh();
  }

  /** @returns whether there's a move/attack to undo */
  canUndo(): boolean {
    return this.history.length > 0;
  }

  #select(unit: Unit): void {
    this.selectedUnit = unit;
    this.moveRange = computeMoveRange(this.game, unit);
    this.attackTargets = computeAttackTargets(this.game, unit);
  }

  #deselect(): void {
    this.selectedUnit = null;
    this.moveRange = new Set();
    this.attackTargets = [];
  }

  #move(unit: Unit, x: number, y: number): void {
    this.#pushHistory();
    unit.x = x;
    unit.y = y;
    this.game.ap -= this.game.settings.actionCosts.Move ?? 1;
    this.ui.log(`${unit.typeName} moves to (${x},${y}). AP: ${this.game.ap}`);
    // Re-select at the new position so the player can immediately follow
    // up with an attack - matches the original's AP-pool design, where
    // moving and attacking are independent 1-AP actions, not a single
    // per-unit turn (see re/README.md).
    this.#select(unit);
    this.engine.checkSectionTriggers();
  }

  #attack(attacker: Unit, defender: Unit): void {
    this.#pushHistory();
    const damage = resolveDamage(attacker, defender);
    defender.hp = Math.max(0, defender.hp - damage);
    this.game.ap -= this.game.settings.actionCosts.Attack ?? 1;
    this.ui.log(`${attacker.typeName} attacks ${defender.typeName} for ${damage} (placeholder formula). AP: ${this.game.ap}`);

    if (defender.hp <= 0 && !defender.knockedOut) {
      defender.knockedOut = true;
      this.game.koCount++;
      this.ui.log(`${defender.typeName} is knocked out! (${this.game.koCount} KOs)`);
    }
    this.#deselect();
    this.engine.checkSectionTriggers();
  }

  #pushHistory(): void {
    this.history.push(cloneState(this.game));
  }

  #refresh(): void {
    if (this.game.gameOver === "victory") markCompleted(this.challengeId);
    this.ui.syncHud(this.game, this.canUndo());
    // Redraw immediately rather than waiting for the next animation frame,
    // so state changes (move/attack/undo) feel instant.
    this.render(performance.now());
  }
}
