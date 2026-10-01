// What every Meet the Council challenge shares: the sounds and notes they
// all use, Step builders for the ordinary cases, and the two stretches
// every one of them plays the same way - running out of action points,
// and the ending after a win. Each challenge's own file has the rest.

import { deepEqual, equal, ok } from "node:assert/strict";
import { isCompleted } from "../progress.js";
import type { Route } from "../routes.js";
import type { Board, EndChoice, Step, UnitView } from "./harness.js";

export const SELECT = "sound/Game_Select_Character.mp3";
export const STEPS = "sound/Character_Movement_Steps.mp3";
export const WHEEL = "sound/Generic_Push_Button.mp3";
// The Game_Damage_Opponent set's first variant - the harness pins
// Math.random, so a set always plays the same one.
export const DAMAGE = "sound/Game_Damage_Opponent_1.mp3";
export const KO_PUNCH = "sound/KO_Slow_Mo_Punch.mp3";
export const WIN_THEME = "sound/Mx_Win_Theme_v3.mp3";
export const CARD_PRESS = "sound/UI_Front_End_Select.mp3";
/** Tapping an inferno on the dock, and it going off. */
export const INFERNO_PICKED_UP = "sound/Game_FireBomb_Grab_Tile.mp3";
export const INFERNO_CAST = "sound/Game_FireBomb_Activate.mp3";
/** Tapping a scroll on the dock, and it being read onto a unit. */
export const SCROLL_PICKED_UP = "sound/Game_Touch_Scroll.mp3";
export const SCROLL_USED = "sound/Game_Use_Scroll.mp3";

/** A knockout goal: "Challenge_Goal_TeamKill", which all but the first show. */
export const TEAM_KILL = "Knock out all the enemy heroes to win!";

/** The note a challenge opens on: centred, tapped away. */
export function goalNote(text: string) {
  return { text, top: false, tappable: true, bubble: "" };
}

const OUT_OF_AP = {
  text: "You've run out of action points! Try again!",
  top: true,
  tappable: false,
  bubble: "bubble-TutorialBubble02",
};
const AT_THE_WHEEL = { target: { kind: "apWheel" }, orientation: "Down" };

/** The card after any win but the division's last. */
export const NEXT_OR_BACK: EndChoice[] = [
  { label: "Next Challenge", size: "large" },
  { label: "Back", size: "small" },
];

/** The card after the division's last win: nowhere further to go. */
export const CONTINUE_ONLY: EndChoice[] = [
  { label: "Continue", size: "small" },
];

/**
 * The ending has every unit celebrate - the winner's Cheer, the loser's
 * Defeated - but a crystal's puppet has neither clip (only its Idles,
 * Damaged and the knockout pair), so poseAt() quietly draws its plain
 * Idle. A known gap on the two boards with a crystal each side.
 */
export const CRYSTALS_CANT_CELEBRATE = [
  "Crystal@1,2 showed Cheer, which it has no clip for",
  "Crystal@7,2 showed Defeated, which it has no clip for",
];

/** Where "Next Challenge" goes: `puzzle`'s board, in the same division. */
export function nextBoard(puzzle: string): Route {
  return { screen: "board", pack: "meet-the-council", puzzle };
}

/** A unit as the opening shows it. */
export function standing(
  unit: string,
  hp: number,
  maxHp: number,
  clip: string,
): UnitView {
  return { unit, hp, maxHp, knockedOut: false, clip } as UnitView;
}

/**
 * A Step that spent one action point and left `ap`, with nothing else
 * happening but `changes`: no knockout, no ending, no numbers or names,
 * no note, no arrow.
 */
export function step(ap: number, changes: Partial<Step>): Step {
  return {
    ap: [ap + 1, ap],
    koCount: [0, 0],
    gameOver: null,
    units: {},
    clips: {},
    sounds: [],
    flyouts: [],
    banners: [],
    note: null,
    arrow: null,
    ...changes,
  };
}

/** Where `unit` (a label, "type@x,y") started. */
function startOf(unit: string): string {
  return unit.split("@")[1];
}

/**
 * A plain move: picked up, walks, back to rest. `from` defaults to where
 * the unit started. A unit stays picked up after it acts, so one that
 * `wasHeld` (it made the last move too) goes without the pick-up.
 */
export function moved(
  unit: string,
  to: string,
  ap: number,
  from = startOf(unit),
  wasHeld = false,
): Step {
  return step(ap, {
    units: { [unit]: { at: [from, to] } },
    clips: {
      [unit]: wasHeld
        ? ["Move", "IdleFull"]
        : ["IdleActive", "Move", "IdleFull"],
    },
    sounds: wasHeld ? [STEPS] : [SELECT, STEPS],
  });
}

/**
 * Spends all five action points on `moves` (unit, where to - a unit can
 * move more than once), which must not win: the fifth brings up the
 * out-of-AP note and an arrow at the wheel. A tap on the wheel takes the
 * last move back, and them with it; the last unit moving again (to
 * `again`) brings them back; a hold takes back the whole turn.
 */
export async function runsOutOfActionPoints(
  board: Board,
  moves: [string, string][],
  again: string,
): Promise<void> {
  const at = new Map<string, string>();
  const tileOf = (unit: string) => at.get(unit) ?? startOf(unit);
  let last = { unit: "", from: "", to: "" };
  for (const [i, [unit, to]] of moves.entries()) {
    const from = tileOf(unit);
    const expected = moved(unit, to, 4 - i, from, unit === last.unit);
    deepEqual(
      await board.act(`${unit} moves to ${to}`),
      i < 4 ? expected : { ...expected, note: OUT_OF_AP, arrow: AT_THE_WHEEL },
    );
    at.set(unit, to);
    last = { unit, from, to };
  }
  deepEqual(await board.wheel(), {
    ...step(0, {
      units: { [last.unit]: { at: [last.to, last.from] } },
      sounds: [WHEEL],
    }),
    ap: [0, 1],
  });
  deepEqual(await board.act(`${last.unit} moves to ${again}`), {
    ...moved(last.unit, again, 0, last.from),
    note: OUT_OF_AP,
    arrow: AT_THE_WHEEL,
  });
  at.set(last.unit, again);
  const allBack: Step["units"] = {};
  for (const [unit, now] of at) {
    if (now !== startOf(unit)) allBack[unit] = { at: [now, startOf(unit)] };
  }
  deepEqual(await board.wheel(true), {
    ...step(0, { units: allBack, sounds: [WHEEL] }),
    ap: [0, 5],
  });
}

/**
 * After the winning blow has settled: the ending waited for the fallen to
 * land (`clips`, what each unit showed in the frame it began), the
 * challenge is marked beaten, the win theme loops, and the card offers
 * `card` - whose first button plays its sound and goes to `exit`. The win
 * can't be taken back: the wheel shows no undo arrow, and neither a tap
 * nor a hold on it does anything, not even its press sound. Leaving the
 * board stops the theme.
 */
export async function endsInVictory(
  board: Board,
  puzzleId: string,
  clips: Record<string, string>,
  card: EndChoice[],
  exit: Route | "leave",
): Promise<void> {
  deepEqual(board.gameOvers, [{ outcome: "victory", clips }]);
  ok(isCompleted(puzzleId));
  const theme = board.sounds().find((s) => s.file === WIN_THEME);
  ok(theme?.loop);
  deepEqual(await board.endCard(), card);
  const { ap, koCount } = board.game.game;
  ok(!board.wheelCanUndo());
  for (const hold of [false, true]) {
    deepEqual(await board.wheel(hold), {
      ...step(ap, {}),
      ap: [ap, ap],
      koCount: [koCount, koCount],
      gameOver: "victory",
    });
  }
  equal(board.gameOvers.length, 1);
  deepEqual(await board.endCard(), card);
  deepEqual(await board.pressEndChoice(card[0].label), [CARD_PRESS]);
  deepEqual(board.exits, [exit]);
  board.stop();
  ok(theme!.stopped);
}

/**
 * Plays `line` from the opening, each action as board.act takes it, and
 * checks it wins on its last action and not before: the ending comes once,
 * a victory, and the challenge is marked beaten. For the other ways a
 * board can be won - each challenge's win test checks one line's every
 * number and its ending in full.
 *
 * Those other ways are what a search through the real controller found:
 * every line of up to five actions, except that it only tried a move that
 * gave the unit a new target or put it on a premium square, a board-wide
 * cast only next to a standing enemy, and nothing but attacks and dock
 * items with one action point left. Lines that only reorder actions and
 * pass through the same positions count once.
 */
export async function winsBy(
  board: Board,
  puzzleId: string,
  line: string[],
): Promise<void> {
  await board.tapNote();
  for (const [i, action] of line.entries()) {
    const { gameOver } = await board.act(action);
    equal(gameOver, i === line.length - 1 ? "victory" : null, action);
  }
  deepEqual(
    board.gameOvers.map((seen) => seen.outcome),
    ["victory"],
  );
  ok(isCompleted(puzzleId));
}
