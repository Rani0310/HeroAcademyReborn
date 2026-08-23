// @ts-check
import { lookupString } from "./strings.js";

/** @typedef {import('./types.js').PuzzleData} PuzzleData */
/** @typedef {import('./types.js').ScriptNode} ScriptNode */
/** @typedef {import('./model.js').GameState} GameState */

/**
 * What the puzzle engine needs from the page to show its results -
 * dialogs, hints, log lines. main.js provides the real DOM-backed
 * version; anything implementing these five methods works.
 * @typedef {Object} PuzzleUI
 * @property {(text: string, onClose: () => void) => void} showDialog
 * @property {() => void} hideDialogs
 * @property {(message: string) => void} log
 * @property {(attrs: Object<string, string>) => void} [showArrow]
 * @property {() => void} [hideArrow]
 */

/**
 * Interprets the Puzzle*Trigger / Puzzle*Result DSL found in the
 * original challenge XML files (see re/README.md for where this
 * vocabulary comes from). Only the tags challenge000.xml actually uses
 * are handled below; `runNode`'s default case logs anything else
 * instead of crashing, so porting another puzzle mostly means adding a
 * case here rather than rewriting this file.
 */
export class PuzzleEngine {
  /**
   * @param {GameState} state
   * @param {PuzzleData} puzzleData
   * @param {PuzzleUI} ui
   */
  constructor(state, puzzleData, ui) {
    this.state = state;
    this.data = puzzleData;
    this.ui = ui;
    /** @type {Set<string>} tags sent so far via <sendTag>, e.g. "Winning" */
    this.sentTags = new Set();
    /** @type {Set<string>} dedupe key for one-shot triggers (onKO, onAPRemaining) so they don't refire every check */
    this.oneShotTriggersFired = new Set();
  }

  /** Runs the puzzle's `<onStart>` body. Call this once, right after construction. */
  start() {
    this.runNodes(this.data.script.onStart);
  }

  /**
   * Re-evaluates the active section's conditions. Call this after
   * anything that could satisfy one: a move, an attack, or an undo.
   * @param {boolean} justUndid true if this check is happening right after an undo
   */
  checkSectionTriggers(justUndid = false) {
    if (this.state.gameOver) return;
    const sectionName = this.state.activeSection;
    if (!sectionName) return;
    const nodes = this.data.script.sections?.[sectionName];
    if (!nodes) return;

    for (const node of nodes) {
      this.#evaluateSectionNode(sectionName, node, justUndid);
    }
  }

  /** @param {string} tagName */
  sendTag(tagName) {
    this.sentTags.add(tagName);
    for (const handler of this.data.script.namedTagHandlers ?? []) {
      if (handler.tagName === tagName) this.runNodes(handler.body);
    }
  }

  /** @param {string} name */
  enterSection(name) {
    this.state.activeSection = name;
    this.checkSectionTriggers();
  }

  /** @param {ScriptNode[]} nodes */
  runNodes(nodes) {
    for (const node of nodes) this.runNode(node);
  }

  /** @param {ScriptNode} node */
  runNode(node) {
    switch (node.tag) {
      case "hideUI":
        break; // no named UI chrome (SubmitButton etc.) to hide in this prototype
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
        this.state.gameOver = "victory";
        this.ui.log("Victory!");
        break;
      case "defeat":
        this.state.gameOver = "defeat";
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

  /**
   * @param {string} sectionName
   * @param {ScriptNode} node
   * @param {boolean} justUndid
   */
  #evaluateSectionNode(sectionName, node, justUndid) {
    if (node.tag === "onKO") {
      this.#runOnce(`${sectionName}:onKO`, this.state.koCount >= Number(node.attrs.count), node.body);
    } else if (node.tag === "untilTag") {
      if (this.sentTags.has(node.attrs.tagName)) return; // condition retired
      for (const child of node.body) {
        this.#evaluateUntilTagChild(sectionName, node.attrs.tagName, child, justUndid);
      }
    }
  }

  /**
   * @param {string} sectionName
   * @param {string} untilTagName
   * @param {ScriptNode} node
   * @param {boolean} justUndid
   */
  #evaluateUntilTagChild(sectionName, untilTagName, node, justUndid) {
    if (node.tag === "onAPRemaining") {
      const key = `${sectionName}:${untilTagName}:onAPRemaining`;
      this.#runOnce(key, this.state.ap <= Number(node.attrs.count), node.body);
    } else if (node.tag === "onUndo" && justUndid) {
      this.runNodes(node.body);
    }
  }

  /**
   * Runs `body` at most once per unique `key`, the first time `condition` is true.
   * @param {string} key
   * @param {boolean} condition
   * @param {ScriptNode[]} body
   */
  #runOnce(key, condition, body) {
    if (condition && !this.oneShotTriggersFired.has(key)) {
      this.oneShotTriggersFired.add(key);
      this.runNodes(body);
    }
  }
}
