import type { GameState } from "@heroacademy/rules";
import { lookupString } from "./strings.js";
import type { PuzzleData, ScriptNode } from "./types.js";

/**
 * What the puzzle engine needs from the page to show its results -
 * dialogs, hints, log lines. dom-ui.ts provides the real DOM-backed
 * version; anything implementing these five methods works.
 */
export interface PuzzleUI {
  showDialog(text: string, onClose: () => void): void;
  hideDialogs(): void;
  log(message: string): void;
  showArrow?(attrs: Record<string, string>): void;
  hideArrow?(): void;
}

/**
 * Interprets the Puzzle*Trigger / Puzzle*Result DSL found in the
 * original challenge XML files (see re/README.md for where this
 * vocabulary comes from). Only the tags challenge000.xml actually uses
 * are handled below; `runNode`'s default case logs anything else
 * instead of crashing, so porting another puzzle mostly means adding a
 * case here rather than rewriting this file.
 */
export class PuzzleEngine {
  game: GameState;
  data: PuzzleData;
  ui: PuzzleUI;
  /** tags sent so far via <sendTag>, e.g. "Winning" */
  sentTags = new Set<string>();
  /** dedupe key for one-shot triggers (onKO, onAPRemaining) so they don't refire every check */
  oneShotTriggersFired = new Set<string>();
  /** name of the currently active `<section>` - only this engine reads/writes it */
  activeSection: string | null = null;
  /**
   * UI chrome this puzzle has hidden by name, via `<hideUI name="..."/>`.
   * The shipped puzzles name "SubmitButton", "SettingsButton",
   * "PlayerBanner" (none of which this prototype draws), "TileChest" (the
   * academy door) and "ResetButton" (the action-point wheel) - see
   * game-controller.ts, which checks this before drawing those two.
   */
  hiddenUi = new Set<string>();

  constructor(game: GameState, puzzleData: PuzzleData, ui: PuzzleUI) {
    this.game = game;
    this.data = puzzleData;
    this.ui = ui;
  }

  /** Runs the puzzle's `<onStart>` body. Call this once, right after construction. */
  start(): void {
    this.runNodes(this.data.script.onStart);
  }

  /**
   * Re-evaluates the active section's conditions. Call this after
   * anything that could satisfy one: a move, an attack, or an undo.
   * @param justUndid true if this check is happening right after an undo
   */
  checkSectionTriggers(justUndid = false): void {
    if (this.game.gameOver) return;
    const sectionName = this.activeSection;
    if (!sectionName) return;
    const nodes = this.data.script.sections?.[sectionName];
    if (!nodes) return;

    for (const node of nodes) {
      this.#evaluateSectionNode(sectionName, node, justUndid);
    }
  }

  sendTag(tagName: string): void {
    this.sentTags.add(tagName);
    for (const handler of this.data.script.namedTagHandlers ?? []) {
      if (handler.tagName === tagName) this.runNodes(handler.body);
    }
  }

  enterSection(name: string): void {
    this.activeSection = name;
    this.checkSectionTriggers();
  }

  runNodes(nodes: ScriptNode[]): void {
    for (const node of nodes) this.runNode(node);
  }

  runNode(node: ScriptNode): void {
    switch (node.tag) {
      case "hideUI":
        if (node.attrs.name) this.hiddenUi.add(node.attrs.name);
        break;
      case "showDialog":
        this.ui.showDialog(lookupString(node.text), () => {
          this.ui.hideDialogs();
          if (node.attrs.closeTag) this.sendTag(node.attrs.closeTag);
        });
        break;
      case "hideAllDialogs":
        this.ui.hideDialogs();
        break;
      case "setSection":
        this.enterSection(node.attrs.name);
        break;
      case "sendTag":
        this.sendTag(node.attrs.tagName);
        break;
      case "victory":
        this.game.gameOver = "victory";
        this.ui.log("Victory!");
        break;
      case "defeat":
        this.game.gameOver = "defeat";
        this.ui.log("Defeat.");
        break;
      case "showArrow":
        this.ui.showArrow?.(node.attrs);
        break;
      case "hideArrow":
        this.ui.hideArrow?.();
        break;
      default:
        this.ui.log(`(puzzle engine: unhandled tag <${node.tag}>)`);
    }
  }

  #evaluateSectionNode(
    sectionName: string,
    node: ScriptNode,
    justUndid: boolean,
  ): void {
    if (node.tag === "onKO") {
      this.#runOnce(
        `${sectionName}:onKO`,
        this.game.koCount >= Number(node.attrs.count),
        node.body,
      );
    } else if (node.tag === "untilTag") {
      if (this.sentTags.has(node.attrs.tagName)) return; // condition retired
      for (const child of node.body) {
        this.#evaluateUntilTagChild(
          sectionName,
          node.attrs.tagName,
          child,
          justUndid,
        );
      }
    }
  }

  #evaluateUntilTagChild(
    sectionName: string,
    untilTagName: string,
    node: ScriptNode,
    justUndid: boolean,
  ): void {
    if (node.tag === "onAPRemaining") {
      const key = `${sectionName}:${untilTagName}:onAPRemaining`;
      this.#runOnce(key, this.game.ap <= Number(node.attrs.count), node.body);
    } else if (node.tag === "onUndo" && justUndid) {
      this.runNodes(node.body);
    }
  }

  /** Runs `body` at most once per unique `key`, the first time `condition` is true. */
  #runOnce(key: string, condition: boolean, body: ScriptNode[]): void {
    if (condition && !this.oneShotTriggersFired.has(key)) {
      this.oneShotTriggersFired.add(key);
      this.runNodes(body);
    }
  }
}
