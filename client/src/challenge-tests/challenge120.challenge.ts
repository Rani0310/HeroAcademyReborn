// Meet the Shaolin 1/7, "Teamwork Counts": a Monk, a Windblade and a
// Poisoner against one knight in armor, a weapon and a resist helm (Defense
// 40, Resist 20, 1200/1200 HP - re/README.md "A puzzle's preplaced gear",
// "Gear's max HP"); knock it out within 5 AP. See harness.ts for how the
// board is played and what each Step records, and expected.ts for what every
// challenge shares.
//
// Every win is the same three blows in the same order, each one a step up
// the Combination Strike (re/README.md "The Shaolin's Combination Strike"):
// the Monk walks next to the knight and hits it, his debuff taking a quarter
// off its max HP (re/README.md "The Monk's debuff"); the Poisoner walks into
// range and darts it for +200 (combo 2), weakening it; the Windblade, who can
// already reach it from 4,0, finishes it for +400 (combo 3). Only where the
// Monk stands (four squares beside the knight) and where the Poisoner stands
// (two squares in range) differ, and neither changes a number.
//
// The dock holds a scroll, but the puzzle deals `<tile name="scroll">0</tile>`:
// a count of none, so the original has no scroll here. The remake deals one
// regardless (a known bug, not fixed here), and the search's wins that read
// it aren't tested.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import {
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  SHAOLIN,
  SHAOLIN_SOUNDS_MISSING,
  TEAM_KILL,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const KNIGHT = "knight@4,2";
const MONK = "sh-monk@4,4";
const SWORD = "sh-sword@4,0";
const POISONER = "sh-poisoner@0,2";

/**
 * The Monk's punch: his 200 Power, physical, less the knight's 40 Defense:
 * 120, taking it to 1080. His debuff then takes a quarter off its 1000 base
 * HP, so its max falls to 950 and its HP with it: 250 in all, the number
 * that comes up. The knight's still at full health on its bar, in IdleFull.
 */
const MONK_PUNCHES = step(3, {
  units: { [KNIGHT]: { hp: [1200, 950] } },
  clips: {
    [MONK]: ["IdleActive", "Attack", "IdleFull"],
    [KNIGHT]: ["DamagedUpgrade", "IdleFull"],
  },
  sounds: [SELECT, PONDER, "sound/JiangHu_Monk_StandardAttack.mp3", DAMAGE],
  flyouts: [`250 over ${KNIGHT}`],
});

/**
 * The Poisoner's dart: combo 2, 200 Power +200, magic, less the knight's 20
 * Resist: 320. A combo always forces a big attack - Plague Dart! - and the
 * poison takes 50 off the knight's Defense and Resist.
 */
const POISONER_DARTS = step(1, {
  units: { [KNIGHT]: { hp: [950, 630] } },
  clips: {
    [POISONER]: ["IdleActive", "AttackBig", "IdleFull"],
    [KNIGHT]: ["DamagedMagicBig", "Idle"],
  },
  sounds: [SELECT, PONDER, "sound/JiangHu_Poisoner_CloseAttack.mp3", DAMAGE],
  flyouts: [`320 over ${KNIGHT}`],
  banners: [`Plague Dart! over ${POISONER}`],
});

/**
 * The Windblade's slash from 4,0: combo 3, her 200 Power +400, physical,
 * against a Defense that the poison has taken below nothing: 660, past the
 * 630 the knight has left. Crescent Slash!
 */
const SWORD_FINISHES = winning(
  {
    ...step(0, {
      units: { [KNIGHT]: { hp: [630, 0], knockedOut: true } },
      clips: {
        [SWORD]: ["IdleActive", "AttackBig", "IdleFull"],
        [KNIGHT]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/JiangHu_SwordGirl_BigAttack.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Knight_Element.mp3",
      ],
      flyouts: [`630 over ${KNIGHT}`],
      banners: [`Crescent Slash! over ${SWORD}`],
    }),
    koCount: [0, 1],
  },
  [MONK, POISONER, SWORD],
);

/** However the board was won: the knight down, the team cheering, and a card on to the next challenge. */
async function endsInWin(board: Board): Promise<void> {
  await endsInVictory(
    board,
    "challenge120",
    {
      [KNIGHT]: "KnockedOutIdle",
      [MONK]: "Cheer",
      [SWORD]: "Cheer",
      [POISONER]: "Cheer",
    },
    NEXT_OR_BACK,
    nextBoard("challenge121", SHAOLIN),
  );
}

/** Plays a whole win, with the Monk stepping to `monkTo` and the Poisoner to `poisonerTo`. */
async function playsWin(
  board: Board,
  monkTo: string,
  poisonerTo: string,
): Promise<void> {
  await board.tapNote();
  deepEqual(
    await board.act(`${MONK} moves to ${monkTo}`),
    moved(MONK, monkTo, 4),
  );
  deepEqual(await board.act(`${MONK} attacks ${KNIGHT}`), MONK_PUNCHES);
  deepEqual(
    await board.act(`${POISONER} moves to ${poisonerTo}`),
    moved(POISONER, poisonerTo, 2),
  );
  deepEqual(await board.act(`${POISONER} attacks ${KNIGHT}`), POISONER_DARTS);
  deepEqual(await board.act(`${SWORD} attacks ${KNIGHT}`), SWORD_FINISHES);
  await endsInWin(board);
}

describe("challenge120 Teamwork Counts", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge120",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(KNIGHT, 1200, 1200, "IdleFull"),
          standing(MONK, 1000, 1000, "IdleFull"),
          standing(SWORD, 800, 800, "IdleFull"),
          standing(POISONER, 650, 650, "IdleFull"),
        ]);
        // The scroll here is the known bug the top of this file describes.
        deepEqual(board.game.rack, ["scroll", null, null, null, null, null]);
        equal(board.game.game.ap, 5);
        equal(board.arrow(), null);
        deepEqual(
          board.sounds().map((s) => s.file),
          [FIELD_LOOP],
        );
        // The script's win condition isn't armed until the note goes.
        equal(board.game.engine.activeSection, null);

        const tapped = await board.tapNote();
        equal(tapped.note, null);
        deepEqual(tapped.sounds, []);
        equal(board.game.engine.activeSection, "GoWin");
      },
      SHAOLIN_SOUNDS_MISSING,
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge120",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [SWORD, "3,0"],
            [MONK, "3,4"],
            [POISONER, "1,2"],
            [SWORD, "2,0"],
            [POISONER, "1,1"],
          ],
          "1,3",
        );
      },
      SHAOLIN_SOUNDS_MISSING,
    ));

  it("wins: the Monk steps to 3,2 and hits, the Poisoner walks to 1,2 and darts, the Windblade slashes from 4,0", () =>
    withBoard(
      "challenge120",
      (board) => playsWin(board, "3,2", "1,2"),
      SHAOLIN_SOUNDS_MISSING,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  // Where each one stands is all that differs.
  describe("other ways to win", () => {
    for (const monkTo of ["3,2", "4,1", "4,3", "5,2"]) {
      for (const poisonerTo of ["1,2", "2,2"]) {
        if (monkTo === "3,2" && poisonerTo === "1,2") continue;
        it(`the Monk steps to ${monkTo}, the Poisoner walks to ${poisonerTo}`, () =>
          withBoard(
            "challenge120",
            (board) => playsWin(board, monkTo, poisonerTo),
            SHAOLIN_SOUNDS_MISSING,
          ));
      }
    }
  });
});
