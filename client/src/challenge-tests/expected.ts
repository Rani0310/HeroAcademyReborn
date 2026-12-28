// What every challenge shares, Meet the Council's, Meet the Dark Elves',
// Meet the Dwarves', Meet the Tribe's, Meet Team Fortress's, Meet the
// Shaolin's and the Super Challenge Pack's: the sounds and notes they all
// use, Step builders for the ordinary cases, and the two stretches every
// one of them plays the same way - running out of action points, and the
// ending after a win. Each challenge's own file has the rest.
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
//
// Meet Team Fortress's boards were searched the Tribe's way, but for as
// long as there was anything left to do rather than for five actions: a
// TF2 unit wins an action point back for every body it stomps, and the
// scout deploys for nothing, so a line can run to ten. On the bigger
// boards, with one action point left, the search only tried what could
// still win: an attack, a dock item, or a walk onto a body or a train's
// switch.
//
// Meet the Shaolin's boards were searched the same way, through the real
// controller, trying everything offered at every action point except a
// plain walk to an empty square on the last one (it can't knock out or
// stomp anything, and every win needs one or the other). Lines and the
// orders to test are picked as for the Tribe. Lines that use the dock's
// scroll on Teamwork Counts (challenge120) aren't tested: the puzzle deals
// none (see that file).
//
// The Super Challenge Pack's boards were searched the same way, for as long
// as there were action points: everything offered at every one, except a
// plain walk to an empty square on the last (it can't knock out, heal or
// stomp anything, and every win here needs one of those - a walk onto a
// train's switch is still tried). Lines and the orders to test are picked as
// for the Tribe, and where a typhoon does the same from any of several
// squares, a test casts it on each in turn rather than a line per square.

import { deepEqual, equal, ok } from "node:assert/strict";
import { isCompleted } from "../progress.js";
import type { Route } from "../routes.js";
import type { Board, EndChoice, Step, UnitView } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";

export const SELECT = "sound/Game_Select_Character.mp3";
/** The board's background loop, playing from its first frame - the one sound a board has made by the time it's up. */
export const FIELD_LOOP = "sound/Amb_Field_LP.mp3";
/** The loop picking a unit starts - see moved(). */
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
// The Super Challenge Pack's other goals, each its own Challenge_Goal_ line.
/** "Challenge_Goal_CrystalKill_Multi". */
export const CRYSTALS_KILL = "Destroy all enemy crystals to win!";
/** "Challenge_Goal_KnightKill". */
export const KNIGHT_KILL = "Knock out the enemy knight to win!";
/** "Challenge_Goal_WizardKill". */
export const WIZARD_KILL = "Knock out the enemy wizard to win!";
/** "Challenge_Goal_NinjaKill". */
export const NINJA_KILL = "Knock out the enemy ninja to win!";
/** "Challenge_Goal_TeamHeal". */
export const TEAM_HEAL = "Fully heal all your heroes to win!";
/** "Challenge_Goal_SingleHeal". */
export const SINGLE_HEAL = "Fully heal a single hero to win!";
/** "Challenge_Goal_HealTwo". */
export const HEAL_TWO = "Fully heal two heroes to win!";
/** "Challenge_Goal_HealHeavy". */
export const HEAL_HEAVY = "Fully heal the heavy to win!";
/** "Challenge_Goal_ChieftainHeal". */
export const CHIEFTAIN_HEAL = "Fully heal the chieftain to win!";
/** "Challenge_Goal_StompAll". */
export const STOMP_ALL = "Stomp all enemy heroes to win!";
/** "Challenge_Goal_StompThree". */
export const STOMP_THREE = "Stomp three enemy heroes to win!";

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

/** The same gap as CRYSTALS_CANT_CELEBRATE, for any `crystals` the ending sends `clip`. */
export function cantCelebrate(
  crystals: string[],
  clip: "Cheer" | "Defeated",
): string[] {
  return crystals.map(
    (crystal) => `${crystal} showed ${clip}, which it has no clip for`,
  );
}

/** The Dark Elves' division, for nextBoard(). */
export const DARK_ELVES = "meet-the-dark-elves";
/** The Dwarves' division, for nextBoard(). */
export const DWARVES = "meet-the-dwarves";
/** The Tribe's division, for nextBoard(). */
export const TRIBE = "meet-the-tribe";
/** Team Fortress's division, for nextBoard(). */
export const TF2 = "meet-team-fortress";
/** The Shaolin's division, for nextBoard(). */
export const SHAOLIN = "meet-the-shaolin";
/** The Super Challenge Pack, for nextBoard(). */
export const SUPER_PACK = "super-challenge-pack";

/**
 * Three sounds TF2 puppets name that the shipped data doesn't have: the
 * spy's AttackBig and KnockedOut clips' (TF2-Spy.Puppet) and the scout's
 * KnockedOut clip's (TF2-Scout.Puppet). A board loads its side's whole
 * deck, which has both of them in it, so every TF2 board misses all three -
 * a known gap on each of their tests.
 */
export const TF2_SOUNDS_MISSING = [
  "sound/TF2-Scout_Death.mp3",
  "sound/TF2-Spy_Attack_Throw_Spear.mp3",
  "sound/TF2-Spy_Death.mp3",
].flatMap((file) => [
  `missing: HeroAcademySteam/data/${file}`,
  `console.warn: Sound "${file}" can't be played: 404`,
]);

/**
 * What a knocked-out TF2 spy adds to TF2_SOUNDS_MISSING: her KnockedOut
 * clip's death sound is one of the files the data doesn't have, so it never
 * plays when her fall gets to it.
 */
export function spyDeathsUnheard(spies: string[]): string[] {
  return spies.map(
    (spy) =>
      `${spy}'s KnockedOut reached its sound/TF2-Spy_Death.mp3 tag (0.27s) but it didn't play`,
  );
}

/**
 * Four sounds Shaolin puppets name that can't be had: the Shadow's two
 * have no file, and two more are named without the folder or the right
 * spelling (SHL_Death.mp3 outside sound/, which serve.py won't serve
 * either). A board loads its side's whole deck, so every Shaolin board
 * misses all four - a known gap on each of their tests.
 */
export const SHAOLIN_SOUNDS_MISSING = [
  "sound/Chn-Shadow_Consume.mp3",
  "sound/Chn-Shadow_Birth.mp3",
  "sound/Shl_Damage.mp3",
  "SHL_Death.mp3",
]
  .flatMap((file) => [
    `missing: HeroAcademySteam/data/${file}`,
    `console.warn: Sound "${file}" can't be played: 404`,
  ])
  .concat("serve.py wouldn't serve it: HeroAcademySteam/data/SHL_Death.mp3");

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
 * movement sound at all - only the unused DE-Wraith.Puppet has one. The
 * Shaolin's own walk their own steps, except the Shadow, which floats
 * in silence.
 */
const MOVE_SOUNDS: Record<string, string[]> = {
  phantom: ["sound/Character_Movement_Flying.mp3"],
  wraith: [],
  "sh-monk": ["sound/JiangHu_mvmt_steps.mp3"],
  "sh-poisoner": ["sound/JiangHu_mvmt_steps.mp3"],
  "sh-sword": ["sound/JiangHu_mvmt_steps.mp3"],
  "sh-taoist": ["sound/JiangHu_mvmt_steps.mp3"],
  "sh-shadow": [],
};

/**
 * A plain move: picked up (starting the ponder loop), walks (see
 * MOVE_SOUNDS), back to rest - in `rest`, IdleFull unless it's hurt. `from`
 * defaults to where the unit started. Every move is picked up afresh: a
 * move puts its unit down.
 */
export function moved(
  unit: string,
  to: string,
  ap: number,
  from = startOf(unit),
  rest: AnimName = "IdleFull",
): Step {
  return step(ap, {
    units: { [unit]: { at: [from, to] } },
    clips: { [unit]: ["IdleActive", "Move", rest] },
    sounds: [SELECT, PONDER, ...(MOVE_SOUNDS[unit.split("@")[0]] ?? [STEPS])],
  });
}

/**
 * Spends all five action points on `moves` (unit, where to - a unit can
 * move more than once), which must not win: the fifth brings up the
 * out-of-AP note and an arrow at the wheel. A tap on the wheel takes the
 * last move back, and them with it; the last unit moving again (to
 * `again`) brings them back; a hold takes back the whole turn. A hurt unit
 * rests in the clip `rests` gives it (see moved()). The TF2 snipers in
 * `crouching` kneel once a move has spent the last point.
 */
export async function runsOutOfActionPoints(
  board: Board,
  moves: [string, string][],
  again: string,
  rests: Record<string, AnimName> = {},
  crouching: string[] = [],
): Promise<void> {
  /** The move that spends the last point: the snipers kneel (Ability) after it, the mover itself between its walk and its rest. */
  const spent = (expected: Step) => {
    const clips = { ...expected.clips };
    for (const sniper of crouching) {
      clips[sniper] = [
        ...(clips[sniper] ?? []).slice(0, -1),
        "Ability",
        "IdleFull",
      ];
    }
    return { ...expected, clips, note: OUT_OF_AP, arrow: AT_THE_WHEEL };
  };
  /** Taking that move back stands them up again: at rest, in their other look. */
  const upAgain = Object.fromEntries(
    crouching.map((sniper): [string, AnimName[]] => [sniper, ["IdleFull"]]),
  );
  const at = new Map<string, string>();
  const tileOf = (unit: string) => at.get(unit) ?? startOf(unit);
  let last = { unit: "", from: "", to: "" };
  for (const [i, [unit, to]] of moves.entries()) {
    const from = tileOf(unit);
    const expected = moved(unit, to, 4 - i, from, rests[unit]);
    deepEqual(
      await board.act(`${unit} moves to ${to}`),
      i < 4 ? expected : spent(expected),
    );
    at.set(unit, to);
    last = { unit, from, to };
  }
  deepEqual(await board.wheel(), {
    ...step(0, {
      units: { [last.unit]: { at: [last.to, last.from] } },
      clips: upAgain,
      sounds: [WHEEL],
    }),
    ap: [0, 1],
  });
  deepEqual(
    await board.act(`${last.unit} moves to ${again}`),
    spent(moved(last.unit, again, 0, last.from, rests[last.unit])),
  );
  at.set(last.unit, again);
  const allBack: Step["units"] = {};
  for (const [unit, now] of at) {
    if (now !== startOf(unit)) allBack[unit] = { at: [now, startOf(unit)] };
  }
  deepEqual(await board.wheel(true), {
    ...step(0, { units: allBack, clips: upAgain, sounds: [WHEEL] }),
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
