// What every challenge shares, Meet the Council's, Meet the Dark Elves',
// Meet the Dwarves' and Meet the Tribe's: the sounds and notes they all
// use, Step builders
// for the ordinary cases, and the two stretches every one of them plays
// the same way - running out of action points, and the ending after a
// win. Each challenge's own file has the rest.
//
// Each file tests every way to win its board that a search through the
// real controller found: every line of up to five actions, except that it
// only tried a move that gave the unit a new target or put it on a
// premium square, a board-wide cast only next to a standing enemy, and
// nothing but attacks and dock items with one action point left. Lines
// that only reorder actions and pass through the same positions count
// once.
//
// Meet the Dwarves' boards were searched without the first two of those
// shortcuts - every move, every tile - and it found no more. There, a line
// stands for every order of actions that reaches the same position before
// its last one; where such an order shows numbers on the way that no line
// does (another unit hit first, so other damage), it's tested as well.
//
// Meet the Tribe's boards were searched with nothing pruned at all: every
// action any unit or dock item was offered, at every action point. Lines
// and the orders to test are picked as for the Dwarves, comparing
// everything each step shows - clips, sounds, numbers - not just HP. A
// typhoon can be cast on any of several squares to the same effect, so
// rather than a line per square, a board with one casts it on each of them
// in turn and takes it back with the wheel.

import { deepEqual, equal, ok } from "node:assert/strict";
import { isCompleted } from "../progress.js";
import type { Route } from "../routes.js";
import type { Board, EndChoice, Step, UnitView } from "./harness.js";

export const SELECT = "sound/Game_Select_Character.mp3";
/** The board's background loop, playing from its first frame - the one sound a board has made by the time it's up. */
export const FIELD_LOOP = "sound/Amb_Field_LP.mp3";
/** The loop picking a unit starts, when none was picked already - picking another keeps it going. */
export const PONDER = "sound/Game_Ponder_LP.mp3";
export const STEPS = "sound/Character_Movement_Steps.mp3";
export const WHEEL = "sound/Generic_Push_Button.mp3";
// The Game_Damage_Opponent set's first variant - the harness pins
// Math.random, so a set always plays the same one.
export const DAMAGE = "sound/Game_Damage_Opponent_1.mp3";
export const KO_PUNCH = "sound/KO_Slow_Mo_Punch.mp3";
export const WIN_THEME = "sound/Mx_Win_Theme_v3.mp3";
/** The celebration's one-off sting, 2.5s after its theme starts. */
export const WIN_STING = "sound/Game_Win_SFX_01.mp3";
/** The end card's presses, by button: Next Challenge's, and Back's or Continue's. */
export const CARD_PRESS = {
  large: "sound/Game_Submit_Round.mp3",
  small: "sound/UI_Front_End_Select.mp3",
};
/** Tapping an inferno on the dock, and it going off. */
export const INFERNO_PICKED_UP = "sound/Game_FireBomb_Grab_Tile.mp3";
export const INFERNO_CAST = "sound/Game_FireBomb_Activate.mp3";
/** Tapping a scroll on the dock, and it being read onto a unit. */
export const SCROLL_PICKED_UP = "sound/Game_Touch_Scroll.mp3";
export const SCROLL_USED = "sound/Game_Use_Scroll.mp3";

/** A knockout goal: "Challenge_Goal_TeamKill", which all but the first show. */
export const TEAM_KILL = "Knock out all the enemy heroes to win!";
/** A crystal goal: "Challenge_Goal_CrystalKill". */
export const CRYSTAL_KILL = "Destroy the enemy crystal to win!";

/** The note a challenge opens on: centred, tapped away. */
export function goalNote(text: string) {
  return { text, top: false, tappable: true, bubble: "" };
}

/** The note running out of action points brings up, and the arrow it points at the wheel with. */
export const OUT_OF_AP = {
  text: "You've run out of action points! Try again!",
  top: true,
  tappable: false,
  bubble: "bubble-TutorialBubble02",
};
export const AT_THE_WHEEL = {
  target: { kind: "apWheel" },
  orientation: "Down",
};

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

/** The Dark Elves' division, for nextBoard(). */
export const DARK_ELVES = "meet-the-dark-elves";
/** The Dwarves' division, for nextBoard(). */
export const DWARVES = "meet-the-dwarves";
/** The Tribe's division, for nextBoard(). */
export const TRIBE = "meet-the-tribe";

/** Where "Next Challenge" goes: `puzzle`'s board, in the same division, `pack`. */
export function nextBoard(puzzle: string, pack = "meet-the-council"): Route {
  return { screen: "board", pack, puzzle };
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

/**
 * `won` as the action that wins: each of `players` cheers, and the win
 * theme starts. The ending only starts once the action has finished, a
 * moment after an attacker's swing, by which time it has settled back
 * into its rest clip, so it cheers from there. When something is still
 * moving 1.5s into the ending (`stingHeard`), the harness's second of
 * stillness runs past the celebration's sting at 2.5s, so the action's
 * sounds include that too.
 */
export function winning(
  won: Step,
  players: string[],
  stingHeard = false,
): Step {
  const clips = { ...won.clips };
  for (const unit of players) clips[unit] = [...(clips[unit] ?? []), "Cheer"];
  return {
    ...won,
    gameOver: "victory",
    clips,
    sounds: [...won.sounds, WIN_THEME, ...(stingHeard ? [WIN_STING] : [])],
  };
}

/** Where `unit` (a label, "type@x,y") started. */
function startOf(unit: string): string {
  return unit.split("@")[1];
}

/**
 * A unit's Move clip plays footsteps, but for these: the phantom flies
 * (DE-Phantom.Puppet's Character_Movement_Flying), and the wraith's tier
 * puppets (DE-Wraith1-4.Puppet, the ones database.xml names) carry no
 * movement sound at all - only the unused DE-Wraith.Puppet has one.
 */
const MOVE_SOUNDS: Record<string, string[]> = {
  phantom: ["sound/Character_Movement_Flying.mp3"],
  wraith: [],
};

/**
 * A plain move: picked up, walks (see MOVE_SOUNDS), back to rest. `from`
 * defaults to where the unit started. A unit stays picked up after it
 * acts, so one that `wasHeld` (it made the last move too) goes without the
 * pick-up. Picking it up starts the ponder loop - unless `anotherHeld`,
 * another unit still picked up from moving last, which keeps it going.
 */
export function moved(
  unit: string,
  to: string,
  ap: number,
  from = startOf(unit),
  wasHeld = false,
  anotherHeld = false,
): Step {
  return step(ap, {
    units: { [unit]: { at: [from, to] } },
    clips: {
      [unit]: wasHeld
        ? ["Move", "IdleFull"]
        : ["IdleActive", "Move", "IdleFull"],
    },
    sounds: [
      ...(wasHeld ? [] : anotherHeld ? [SELECT] : [SELECT, PONDER]),
      ...(MOVE_SOUNDS[unit.split("@")[0]] ?? [STEPS]),
    ],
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
  /**
   * Whether picking `unit` up keeps the ponder loop going: another unit is
   * still picked up from its move, and a tap on this one just picks it up.
   * Where the tap would act on it instead (an ally ability, a heal, an
   * attack), the player puts the held one down first, letting the loop go.
   */
  const anotherHeld = (unit: string): boolean => {
    const { selectedUnit: held, attackTargets, healTargets } = board.game;
    if (!held || board.label(held) === unit) return false;
    const next = board.game.game.units.find((u) => board.label(u) === unit)!;
    const onIt = (u: { x: number; y: number }) =>
      u.x === next.x && u.y === next.y;
    return !(
      attackTargets.some(onIt) ||
      healTargets.some(onIt) ||
      board.game.allyAbilityTargets.includes(next)
    );
  };
  let last = { unit: "", from: "", to: "" };
  for (const [i, [unit, to]] of moves.entries()) {
    const from = tileOf(unit);
    const expected = moved(
      unit,
      to,
      4 - i,
      from,
      unit === last.unit,
      anotherHeld(unit),
    );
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
 * How each of `beaten` looks in the frame the ending starts: still in its
 * fall if it's one of `falling`, else landed. After an attack the ending
 * starts as the attacker's swing ends, which can be before the ones it
 * knocked out have gone all the way down; after a spell it waits for them.
 */
export function downed(
  beaten: string[],
  falling: string[],
): Record<string, string> {
  return Object.fromEntries(
    beaten.map((unit) => [
      unit,
      falling.includes(unit) ? "KnockedOut" : "KnockedOutIdle",
    ]),
  );
}

/**
 * After the winning blow has settled: the ending started (`clips`, what
 * each unit showed in the frame it began - see downed()), the challenge
 * is marked beaten, the win theme loops, the sting plays, and the card
 * offers `card` - whose first button plays its sound and goes to `exit`.
 * The win can't be taken back: the wheel shows no undo arrow, and neither
 * a tap nor a hold on it does anything, not even its press sound. Leaving
 * the board stops the theme.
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
  // The card comes with the celebration's sting, both 2.5s in. (The card
  // goes by the wall clock and the sting by the game's, so a knockout's
  // slow motion still on as the ending started would hold the sting back.
  // None of these lines does that.)
  equal(board.sounds().filter((s) => s.file === WIN_STING).length, 1);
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
  deepEqual(await board.pressEndChoice(card[0].label), [
    CARD_PRESS[card[0].size],
  ]);
  deepEqual(board.exits, [exit]);
  board.stop();
  ok(theme!.stopped);
}
