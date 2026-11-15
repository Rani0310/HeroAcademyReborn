import { maxHpOf } from "@heroacademy/rules";
import type { GameState, Unit } from "@heroacademy/rules";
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
 * What every `<onKO>` and `<onUnitHealed>` has counted, by node - see
 * PuzzleEngine.saveCounts.
 */
export interface TriggerCounts {
  ko: ReadonlyMap<ScriptNode, number>;
  heal: ReadonlyMap<ScriptNode, number>;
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
   * Which edge-triggered conditions (onStomp, onAPRemaining) are currently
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
  /** Every unit's HP fraction, by id, as the last check found it - see #healedSinceLastCheck. */
  #hpFractions = new Map<number, number>();
  /**
   * How many heals each `<onUnitHealed>` has counted so far, by its node:
   * the original's PuzzleHealTrigger counter (`+0x34`). Its reset (vtable
   * slot 2, 0x4a3c40) zeroes it as its section is set (FUN_0049d360 calls
   * PuzzleSectionTrigger's 0x4a2d50). The original zeroes it on any undo
   * too (the trigger's onUndo, 0x4a4210); the remake puts back what it was
   * before the undone action instead - see restoreCounts.
   */
  #healCounts = new Map<ScriptNode, number>();
  /** The rules' knockout tallies as the last check found them - see #knockoutsSinceLastCheck. */
  #koTallies: KoTallies;
  /**
   * How many knockouts each `<onKO>` has counted so far, by its node: the
   * original's PuzzleKOTrigger counter (`+0x30`). Its reset (slot 2,
   * 0x4a4200) zeroes it as its section is set, as for #healCounts, and on
   * any undo or reset of the turn (the undo buttons' 0x47ebe3 ->
   * FUN_0049fac0 -> the active section's slot 12, 0x4a3060 -> the
   * trigger's, 0x4a4210) - which the remake doesn't copy (see
   * restoreCounts).
   */
  #koCounts = new Map<ScriptNode, number>();

  constructor(game: GameState, puzzleData: PuzzleData, ui: PuzzleUI) {
    this.game = game;
    this.data = puzzleData;
    this.ui = ui;
    this.#koTallies = koTallies(game);
  }

  /**
   * Runs the puzzle's `<onStart>` body. Call this once, right after
   * construction, once the board is set up: a body it starts on is no
   * knockout any trigger sees.
   */
  start(): void {
    this.#koTallies = koTallies(this.game);
    this.runNodes(this.data.script.onStart);
  }

  /**
   * The counts every `<onKO>` and `<onUnitHealed>` has reached, for the
   * caller to keep with each step of its undo history (taken before the
   * action) and hand back to restoreCounts.
   */
  saveCounts(): TriggerCounts {
    return { ko: new Map(this.#koCounts), heal: new Map(this.#healCounts) };
  }

  /**
   * Puts back counts saveCounts took: an undo's, before the check it makes
   * (`checkSectionTriggers(true)`). The original zeroes every count on any
   * undo instead (see #koCounts), so the knockouts and heals still on the
   * board after one never count again: a board that needs three knockouts
   * can't be won after taking back a stray move, short of resetting the
   * whole turn. The remake puts back what they were before the undone
   * action, a deliberate difference from the original (the user's call,
   * 2026-11-12). A reset of the turn puts back the turn's first.
   */
  restoreCounts(counts: TriggerCounts): void {
    this.#koCounts = new Map(counts.ko);
    this.#healCounts = new Map(counts.heal);
  }

  /**
   * Re-evaluates the active section's conditions. Call this after
   * anything that could satisfy one - a move, an attack, a heal, a tile
   * from the dock - or an undo, once for each.
   * @param justUndid true if this check is happening right after an undo
   */
  checkSectionTriggers(justUndid = false): void {
    // Before anything else, so an action no section sees (the game already
    // over, no section set yet, or one the script doesn't have - the
    // tutorials' "none") is never counted later.
    const healed = this.#healedSinceLastCheck(justUndid);
    const knocked = this.#knockoutsSinceLastCheck(justUndid);
    if (this.game.gameOver) return;
    const sectionName = this.activeSection;
    if (!sectionName) return;
    const nodes = this.data.script.sections?.[sectionName];
    if (!nodes) return;

    for (const node of nodes) {
      this.#evaluateSectionNode(sectionName, node, justUndid, healed, knocked);
    }
  }

  /**
   * The knockouts since the last check: in all, and by the knocked-out
   * unit's type. The original raises its KO triggers once for each record
   * an action leaves on 0 HP (FUN_0049f7b0), and the rules count each of
   * those in `koCount`/`koCountByType`, which only go up - so the rise
   * since the last check is that action's knockouts. An undo takes them
   * back down; after one there's nothing new (its counts are put back -
   * see restoreCounts).
   */
  #knockoutsSinceLastCheck(justUndid: boolean): KoTallies {
    const before = this.#koTallies;
    this.#koTallies = koTallies(this.game);
    if (justUndid) return { total: 0, byType: {} };
    const byType: Record<string, number> = {};
    for (const [type, now] of Object.entries(this.#koTallies.byType)) {
      byType[type] = now - (before.byType[type] ?? 0);
    }
    return { total: this.#koTallies.total - before.total, byType };
  }

  /**
   * The units whose HP fraction rose since the last check, each with the
   * fraction it's on now. That's what the original's heal trigger reads off
   * an action's records after it (FUN_0049f7b0 hands each action to every
   * section, 0x49f8e5): a record notes its unit's fraction as the action
   * first touches it (`+0x10`, the record constructor's FUN_0042a050) and
   * again once it's done (`+0x14`, FUN_0042d270). One check follows every
   * action, so two checks apart is one action apart - and a section is
   * only ever entered through a check, so the first count is from there. A
   * unit that wasn't there last time is a deploy, which the original sees
   * going from full to full (a unit starts on its Hitpoints, FUN_00443300
   * at 0x443354): unchanged. After an undo nothing has risen - it put HP
   * back, it healed no one (its counts are put back - see restoreCounts).
   */
  #healedSinceLastCheck(
    justUndid: boolean,
  ): { unit: Unit; fraction: number }[] {
    const before = this.#hpFractions;
    this.#hpFractions = hpFractions(this.game);
    if (justUndid) return [];
    return this.game.units.flatMap((unit) => {
      const now = this.#hpFractions.get(unit.id)!;
      return now > (before.get(unit.id) ?? now)
        ? [{ unit, fraction: now }]
        : [];
    });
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
    // Its heal and knockout counts start again (see #healCounts and
    // #koCounts). The original skips that for a section that's already
    // active (0x49d3b9), which only the tutorials ever set again, and none
    // of them counts heals or knockouts there.
    this.#healCounts.clear();
    this.#koCounts.clear();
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
    healed: { unit: Unit; fraction: number }[],
    knocked: KoTallies,
  ): void {
    if (node.tag === "onKO") {
      // The original's PuzzleKOTrigger (parse 0x4a4010, count 0x4a4190):
      // each knockout - of a unit of type `protoName`, if it names one
      // ("knight", "Crystal") - adds one to its count, and it fires when
      // the count reaches `count`, or on every one without a count (-1).
      const { protoName, count } = node.attrs;
      const wanted = count === undefined ? -1 : Number(count);
      const fresh =
        protoName === undefined
          ? knocked.total
          : (knocked.byType[protoName] ?? 0);
      for (let i = 0; i < fresh; i++) {
        const counted = (this.#koCounts.get(node) ?? 0) + 1;
        this.#koCounts.set(node, counted);
        if (wanted === -1 || counted === wanted) this.runNodes(node.body);
        if (this.game.gameOver) return;
      }
    } else if (node.tag === "onUnitHealed") {
      // The original's PuzzleHealTrigger (parse 0x4a3a30, count 0x4a3c50):
      // each unit an action heals to at least `threshold` of its max HP
      // (0 if absent; 1.0, full health, in every shipped script), of type
      // `protoName` if it names one, adds one to its count. It fires when
      // the count reaches `count`, or on every one without a count (-1).
      // Either side's units count.
      const { protoName, threshold, count } = node.attrs;
      const wanted = count === undefined ? -1 : Number(count);
      for (const { unit, fraction } of healed) {
        if (fraction < Number(threshold ?? 0)) continue;
        if (protoName !== undefined && unit.typeName !== protoName) continue;
        const counted = (this.#healCounts.get(node) ?? 0) + 1;
        this.#healCounts.set(node, counted);
        if (wanted === -1 || counted === wanted) this.runNodes(node.body);
        if (this.game.gameOver) return;
      }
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

/**
 * Every unit's HP as a share of its max HP with what it carries, by id -
 * what the original's records note (FUN_0042a050, FUN_0042d270: HP over
 * FUN_0044dbf0's max). A knocked-out body is on 0.
 */
function hpFractions(game: GameState): Map<number, number> {
  return new Map(game.units.map((unit) => [unit.id, unit.hp / maxHpOf(unit)]));
}

/** Knockouts: in all, and by the knocked-out unit's type name. */
interface KoTallies {
  total: number;
  byType: Record<string, number>;
}

/** The rules' knockout tallies now (`koCount`, `koCountByType`), copied. */
function koTallies(game: GameState): KoTallies {
  return { total: game.koCount, byType: { ...game.koCountByType } };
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
