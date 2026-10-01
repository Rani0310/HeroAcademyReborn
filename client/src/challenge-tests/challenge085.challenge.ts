// Meet the Council 5/7, "Switcheroo": an archer, a wizard, a ninja and a
// knight - the last two on Power squares - against two necromancers at
// 60% and a phantom; knock out all three within 5 AP. See harness.ts for
// how the board is played and what each Step records, and expected.ts for
// what every Council challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import {
  DAMAGE,
  KO_PUNCH,
  LATE_CARD_PRESS,
  NEXT_OR_BACK,
  SELECT,
  TEAM_KILL,
  WIN_THEME,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
} from "./expected.js";

const NECROMANCER_DEATH = "sound/DE-Heretic_Death.mp3";

describe("challenge085 Switcheroo", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge085", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("archer@4,4", 800, 800, "IdleFull"),
        standing("wizard@4,0", 800, 800, "IdleFull"),
        standing("ninja@2,2", 800, 800, "IdleFull"),
        standing("knight@6,2", 1000, 1000, "IdleFull"),
        standing("necromancer@5,4", 480, 800, "Idle"),
        standing("necromancer@5,2", 480, 800, "Idle"),
        standing("phantom@6,3", 100, 100, "IdleFull"),
      ]);
      deepEqual(board.game.rack, [null, null, null, null, null, null]);
      equal(board.game.game.ap, 5);
      equal(board.arrow(), null);
      deepEqual(board.sounds(), []);
      equal(board.game.engine.activeSection, null);

      const tapped = await board.tapNote();
      equal(tapped.note, null);
      deepEqual(tapped.sounds, []);
      equal(board.game.engine.activeSection, "GoWin");
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge085", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["archer@4,4", "3,4"],
          ["wizard@4,0", "3,0"],
          ["ninja@2,2", "1,2"],
          ["knight@6,2", "7,2"],
          ["archer@4,4", "3,3"],
        ],
        "2,4",
      );
    }));

  it("wins: arrow and chain lightning take a necromancer and the phantom, and the ninja swaps in for the last", () =>
    withBoard(
      "challenge085",
      async (board) => {
        await board.tapNote();
        // No Defense, so a plain Damaged flinch.
        deepEqual(
          await board.act("archer@4,4 attacks necromancer@5,2"),
          step(4, {
            units: { "necromancer@5,2": { hp: [480, 180] } },
            clips: {
              "archer@4,4": ["IdleActive", "Attack", "IdleFull"],
              "necromancer@5,2": ["Damaged", "IdleWeak"],
            },
            sounds: [SELECT, "sound/Civ_Archer_Attack_Arrow.mp3", DAMAGE],
            flyouts: ["300 over necromancer@5,2"],
          }),
        );
        deepEqual(
          await board.act("wizard@4,0 moves to 5,0"),
          moved("wizard@4,0", "5,0", 3),
        );
        // Still picked up from its move, so no second pick-up. The chain
        // hops 200, 150 (the phantom has only 100) and 110; the phantom
        // dies outright and leaves the board.
        deepEqual(await board.act("wizard@4,0 attacks necromancer@5,2"), {
          ...step(2, {
            units: {
              "necromancer@5,4": { hp: [480, 370] },
              "necromancer@5,2": { hp: [180, 0], knockedOut: true },
              "phantom@6,3": { removed: true },
            },
            clips: {
              "wizard@4,0": ["Attack", "IdleFull"],
              "necromancer@5,4": ["DamagedMagic", "IdleWeak"],
              "necromancer@5,2": ["KnockedOut", "KnockedOutIdle"],
              "phantom@6,3": ["Death"],
            },
            sounds: [
              "sound/Civ_Wizard_Attack.mp3",
              DAMAGE,
              KO_PUNCH,
              DAMAGE,
              KO_PUNCH,
              DAMAGE,
              NECROMANCER_DEATH,
              "sound/DE-Phantom_Death.mp3",
            ],
            flyouts: [
              "180 over necromancer@5,2",
              "100 over phantom@6,3",
              "110 over necromancer@5,4",
            ],
          }),
          koCount: [0, 2],
        });
        // The ninja and the archer trade places in a puff of smoke; the
        // archer lands on the Power square, which rings.
        deepEqual(await board.act("ninja@2,2 swaps with archer@4,4"), {
          ...step(1, {
            units: {
              "archer@4,4": { at: ["4,4", "2,2"] },
              "ninja@2,2": { at: ["2,2", "4,4"] },
            },
            clips: {
              "ninja@2,2": ["IdleActive", "IdleFull", "Ability", "IdleFull"],
            },
            sounds: [
              SELECT,
              "sound/Civ_Ninja_Deploy_SmokeBomb_Vanish.mp3",
              "sound/Civ_Ninja_Deploy_SmokeBomb_Option2.mp3",
              "sound/Game_Land_Sword.mp3",
            ],
          }),
          koCount: [2, 2],
        });
        deepEqual(await board.act("ninja@2,2 attacks necromancer@5,4"), {
          ...step(0, {
            units: { "necromancer@5,4": { hp: [370, 0], knockedOut: true } },
            clips: {
              "archer@4,4": ["Cheer"],
              "wizard@4,0": ["Cheer"],
              "ninja@2,2": ["IdleActive", "Attack", "IdleFull", "Cheer"],
              "knight@6,2": ["Cheer"],
              "necromancer@5,4": ["KnockedOut", "KnockedOutIdle"],
            },
            sounds: [
              SELECT,
              "sound/Civ_Human_Ninja_Attack_CloseRange.mp3",
              DAMAGE,
              KO_PUNCH,
              NECROMANCER_DEATH,
              WIN_THEME,
            ],
            flyouts: ["370 over necromancer@5,4"],
          }),
          koCount: [2, 3],
          gameOver: "victory",
        });
        await endsInVictory(
          board,
          "challenge085",
          {
            "archer@4,4": "Cheer",
            "wizard@4,0": "Cheer",
            "ninja@2,2": "Cheer",
            "knight@6,2": "Cheer",
            "necromancer@5,4": "KnockedOutIdle",
            "necromancer@5,2": "KnockedOutIdle",
          },
          NEXT_OR_BACK,
          nextBoard("challenge083"),
        );
      },
      [LATE_CARD_PRESS],
    ));
});
