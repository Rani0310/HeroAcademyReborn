import type { GameState } from "@heroacademy/rules";
import { lookupString } from "./strings.js";
import type { PuzzleData, ScriptNode } from "./types.js";

/**
 * How a `<showDialog>` wants to be shown, read off its own attributes so
 * the UI never has to parse the DSL itself. The shipped puzzles use two
 * shapes: a centred note with no attributes at all (the challenge's goal,
 * which the player taps away), and `vAlign="Top"` +
 * `background="TutorialBubble02.png"` for the short "you've run out of
 * action points" banner that sits above the board while the player looks
 * for the reset button.
 */
export interface DialogOptions {
  /** "Top" pins it to the top of the screen; "Center" is the default. */
  vAlign: "Top" | "Center";
  /** The bubble art to draw it in, as named by the script (e.g. "TutorialBubble02.png"), or null for the page's default. */
  background: string | null;
  /**
   * Whether tapping dismisses it. False is not "modal" but the opposite:
   * a note with no way to close it is one the script will take down
   * itself (`<hideAllDialogs/>` on undo), and it must not eat the taps
   * meant for the board underneath - that banner's whole point is to get
   * the player to press the action-point wheel.
   */
  tapToClose: boolean;
}

/**
 * A `<showArrow>` hint: what to point at, and from which side. The shipped
 * puzzles point at a named button (`uiElement`, nearly always the
 * "ResetButton" - the action-point wheel) or at a square of the board /
 * slot of the tile rack (`grid` + `slotX`/`slotY`).
 */
export interface ArrowHint {
  /** "ResetButton", "SubmitButton", "HelpButton" - see game-controller.ts, which only knows where some of those are. */
  uiElement: string | null;
  /** "GameBoard" or "TileRack", when the arrow points at a square/slot rather than a button. */
  grid: string | null;
  slotX: number | null;
  slotY: number | null;
  /** Which way the arrow points; "Down" (i.e. sitting above its target) in almost every puzzle. */
  orientation: "Up" | "Down" | "Left" | "Right";
}

/**
 * What the puzzle engine needs from the page to show its results -
 * dialogs and log lines. dom-ui.ts provides the real DOM-backed version;
 * anything implementing these three methods works. The arrow is not here:
 * it points at things drawn on the board canvas (the action-point wheel, a
 * square, a rack slot), so it is engine state the renderer reads - same as
 * `hiddenUi` - rather than something the DOM can show.
 */
export interface PuzzleUI {
  showDialog(text: string, options: DialogOptions, onClose: () => void): void;
  hideDialogs(): void;
  log(message: string): void;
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
  /**
   * Which edge-triggered conditions (onKO, onStomp, onAPRemaining) are currently
   * satisfied, so they fire on the way in and not on every check after.
   * A key is dropped again once its condition goes back to false, which is
   * what lets a condition re-fire later: reset the turn after running out
   * of action points and the "out of action points" banner is gone, and
   * running out again brings it back, exactly as the puzzles' own
   * `<onUndo><hideAllDialogs/></onUndo>` assumes.
   */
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
  /** The hint arrow the script is currently showing, or null - see ArrowHint and game-controller.ts's #arrowDraw(). */
  arrow: ArrowHint | null = null;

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

  /**
   * Fires every `<onNamedTag tagName="...">` handler for `tagName`: the
   * script's own top-level ones, plus any inside the section that is
   * active right now. Puzzles use both - the one that ends with "tap the
   * congratulations note to win" hangs its `<victory/>` on a handler
   * inside the section it enters on the kill.
   */
  sendTag(tagName: string): void {
    this.sentTags.add(tagName);
    const bodies = [
      ...(this.data.script.namedTagHandlers ?? [])
        .filter((handler) => handler.tagName === tagName)
        .map((handler) => handler.body),
      ...this.#activeSectionHandlers(tagName),
    ];
    for (const body of bodies) this.runNodes(body);
  }

  /**
   * The active section's own `<onNamedTag>` bodies for `tagName`, including
   * the ones nested in an `<untilTag>` - skipping any whose `untilTag` has
   * already been retired, the same as a condition inside it (the "you
   * lost" handler under `untilTag tagName="Winning"` must not fire once
   * the player has, in fact, won).
   */
  #activeSectionHandlers(tagName: string): ScriptNode[][] {
    const section = this.activeSection;
    const nodes = section ? this.data.script.sections?.[section] : undefined;
    if (!nodes) return [];
    const bodies: ScriptNode[][] = [];
    const scan = (list: ScriptNode[]) => {
      for (const node of list) {
        if (node.tag === "onNamedTag" && node.attrs.tagName === tagName) {
          bodies.push(node.body);
        } else if (
          node.tag === "untilTag" &&
          !this.sentTags.has(node.attrs.tagName)
        ) {
          scan(node.body);
        }
      }
    };
    scan(nodes);
    return bodies;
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
        this.ui.showDialog(lookupString(node.text), dialogOptions(node), () => {
          this.ui.hideDialogs();
          if (node.attrs.closeTag) this.sendTag(node.attrs.closeTag);
        });
        break;
      case "hideAllDialogs":
      // `<hideDialog name="welcome"/>` takes down one note by name. Only
      // one is ever on screen here (showDialog replaces whatever was up),
      // so by-name and all-of-them are the same act.
      case "hideDialog":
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
        this.arrow = arrowHint(node);
        break;
      case "hideArrow":
        this.arrow = null;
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
      // The original's PuzzleKOTrigger (parse 0x4a4010, count 0x4a4190):
      // with a protoName it counts only knockouts of units of that type -
      // "knight", "Crystal" - and without a count it fires on the first
      // one (it leaves count at -1 and fires on every such knockout; each
      // shipped one ends the challenge, so the first is the one that
      // matters).
      const { protoName, count } = node.attrs;
      const knockouts =
        protoName === undefined
          ? this.game.koCount
          : (this.game.koCountByType[protoName] ?? 0);
      this.#runOnce(
        `${sectionName}:onKO`,
        knockouts >= Number(count ?? 1),
        node.body,
      );
    } else if (node.tag === "onStomp") {
      // puzzle005's tutorial stomp leaves `count` off: the first one does it.
      this.#runOnce(
        `${sectionName}:onStomp`,
        this.game.stompCount >= Number(node.attrs.count ?? 1),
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

  /** Runs `body` on the false -> true edge of `condition`, once per crossing - see oneShotTriggersFired. */
  #runOnce(key: string, condition: boolean, body: ScriptNode[]): void {
    if (!condition) {
      this.oneShotTriggersFired.delete(key);
      return;
    }
    if (this.oneShotTriggersFired.has(key)) return;
    this.oneShotTriggersFired.add(key);
    this.runNodes(body);
  }
}

/** How a `<showDialog>` node wants to be shown - see DialogOptions. */
function dialogOptions(node: ScriptNode): DialogOptions {
  return {
    vAlign: node.attrs.vAlign === "Top" ? "Top" : "Center",
    background: node.attrs.background ?? null,
    tapToClose: node.attrs.tapToClose === "true",
  };
}

/** What a `<showArrow>` node points at - see ArrowHint. */
function arrowHint(node: ScriptNode): ArrowHint {
  const slot = (name: string): number | null => {
    const raw = node.attrs[name];
    if (raw === undefined) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  };
  const orientation = node.attrs.orientation;
  return {
    uiElement: node.attrs.uiElement ?? null,
    grid: node.attrs.grid ?? null,
    slotX: slot("slotX"),
    slotY: slot("slotY"),
    orientation:
      orientation === "Up" || orientation === "Left" || orientation === "Right"
        ? orientation
        : "Down",
  };
}
