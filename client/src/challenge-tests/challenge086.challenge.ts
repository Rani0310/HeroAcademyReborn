// Meet the Council 1/7, "Ladder Climb": four knights and a cleric against
// one enemy knight at 90%; knock it out within 5 AP. See harness.ts for
// how the board is played and what each Step records, and expected.ts for
// what every Council challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Step } from "./harness.js";
import {
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  WIN_THEME,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
} from "./expected.js";

/**
 * One of the knights hitting the enemy knight: 160 through its 20%
 * Defense, which also makes it flinch with DamagedUpgrade, and a push one
 * tile further along. It rests Idle above half health, IdleWeak at or
 * below it.
 */
function knightHit(
  knight: string,
  hp: [number, number],
  at: [string, string],
  ap: number,
  rest: "Idle" | "IdleWeak",
): Step {
  return step(ap, {
    units: { "knight@2,1": { hp, at } },
    clips: {
      [knight]: ["IdleActive", "Attack", "IdleFull"],
      "knight@2,1": ["DamagedUpgrade", rest],
    },
    sounds: [SELECT, PONDER, "sound/Civ_Knight_Attack.mp3", DAMAGE],
    flyouts: ["160 over knight@2,1"],
  });
}

describe("challenge086 Ladder Climb", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge086", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote("Knock out the enemy knight to win!"));
      deepEqual(board.units(), [
        standing("knight@1,1", 1000, 1000, "IdleFull"),
        standing("knight@3,0", 1000, 1000, "IdleFull"),
        standing("knight@2,2", 1000, 1000, "IdleFull"),
        standing("knight@4,1", 1000, 1000, "IdleFull"),
        standing("cleric@6,3", 800, 800, "IdleFull"),
        // healthFraction="0.9": between half and full health, so plain Idle.
        standing("knight@2,1", 900, 1000, "Idle"),
      ]);
      deepEqual(board.game.rack, [null, null, null, null, null, null]);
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
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge086", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["knight@4,1", "5,1"],
          ["knight@3,0", "4,0"],
          ["knight@2,2", "2,3"],
          ["knight@1,1", "1,2"],
          ["cleric@6,3", "6,4"],
        ],
        "7,3",
      );
    }));

  // The only way to win the search found (see the top of expected.ts).
  it("wins: each knight knocks it a rung along the ladder, and the cleric finishes it", () =>
    withBoard("challenge086", async (board) => {
      await board.tapNote();
      deepEqual(
        await board.act("knight@1,1 attacks knight@2,1"),
        knightHit("knight@1,1", [900, 740], ["2,1", "3,1"], 4, "Idle"),
      );
      deepEqual(
        await board.act("knight@3,0 attacks knight@2,1"),
        knightHit("knight@3,0", [740, 580], ["3,1", "3,2"], 3, "Idle"),
      );
      deepEqual(
        await board.act("knight@2,2 attacks knight@2,1"),
        knightHit("knight@2,2", [580, 420], ["3,2", "4,2"], 2, "IdleWeak"),
      );
      deepEqual(
        await board.act("knight@4,1 attacks knight@2,1"),
        knightHit("knight@4,1", [420, 260], ["4,2", "4,3"], 1, "IdleWeak"),
      );
      // From its Power square, two tiles off, the cleric takes the last
      // 260.
      deepEqual(await board.act("cleric@6,3 attacks knight@2,1"), {
        ...step(0, {
          units: { "knight@2,1": { hp: [260, 0], knockedOut: true } },
          clips: {
            "knight@1,1": ["Cheer"],
            "knight@3,0": ["Cheer"],
            "knight@2,2": ["Cheer"],
            "knight@4,1": ["Cheer"],
            "cleric@6,3": ["IdleActive", "Attack", "IdleFull", "Cheer"],
            "knight@2,1": ["KnockedOut", "KnockedOutIdle"],
          },
          sounds: [
            SELECT,
            PONDER,
            "sound/Civ_Human_Cleric_Attack_CloseRange.mp3",
            DAMAGE,
            KO_PUNCH,
            "sound/Civ_Death_Knight_Element.mp3",
            WIN_THEME,
          ],
          flyouts: ["260 over knight@2,1"],
        }),
        koCount: [0, 1],
        gameOver: "victory",
      });
      await endsInVictory(
        board,
        "challenge086",
        {
          "knight@1,1": "Cheer",
          "knight@3,0": "Cheer",
          "knight@2,2": "Cheer",
          "knight@4,1": "Cheer",
          // The ending starts the moment its swing is over.
          "cleric@6,3": "Cheer",
          "knight@2,1": "KnockedOutIdle",
        },
        NEXT_OR_BACK,
        nextBoard("challenge081"),
      );
    }));
});
