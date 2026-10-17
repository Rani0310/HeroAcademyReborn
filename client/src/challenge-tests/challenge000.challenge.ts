// Meet the Dark Elves 5/7, "Choices, Choices": a void monk, a wraith, an
// impaler, a necromancer, a priestess and a phantom against a wizard, a
// knight and an archer in a line, with a cleric at 25% behind them on a
// Power square; knock out all four within 5 AP. See harness.ts for how
// the board is played and what each Step records, and expected.ts for what
// every challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  DARK_ELVES,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  STEPS,
  TEAM_KILL,
  WIN_THEME,
  downed,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
} from "./expected.js";

const VOIDMONK_PUNCH = "sound/DE-VoidMonk_Attack_Punch.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/**
 * The void monk's punch on the knight from the Power square: 200 Power,
 * +100 for the square, 300 through the knight's 20% Defense; the wizard
 * and the archer beside it take two-thirds, 200, through their 0. `held`
 * when it's still picked up from its move.
 */
function punch(
  hp: {
    wizard: [number, number];
    knight: [number, number];
    archer: [number, number];
  },
  ap: number,
  held: boolean,
): Step {
  return step(ap, {
    units: {
      "wizard@5,1": { hp: hp.wizard },
      "knight@5,2": { hp: hp.knight },
      "archer@5,3": { hp: hp.archer },
    },
    clips: {
      "voidmonk@3,2": held
        ? ["Attack", "IdleFull"]
        : ["IdleActive", "Attack", "IdleFull"],
      "wizard@5,1": ["Damaged", "IdleWeak"],
      "knight@5,2": ["DamagedUpgrade", "IdleWeak"],
      "archer@5,3": ["Damaged", "IdleWeak"],
    },
    sounds: [...(held ? [] : [SELECT, PONDER]), VOIDMONK_PUNCH, DAMAGE],
    flyouts: [
      `${hp.knight[0] - hp.knight[1]} over knight@5,2`,
      "200 over wizard@5,1",
      "200 over archer@5,3",
    ],
  });
}

describe("challenge000 Choices, Choices", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge000", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("voidmonk@3,2", 800, 800, "IdleFull"),
        standing("wraith@3,1", 800, 800, "IdleFull"),
        standing("impaler@3,3", 800, 800, "IdleFull"),
        standing("necromancer@8,1", 800, 800, "IdleFull"),
        standing("priestess@8,3", 800, 800, "IdleFull"),
        standing("phantom@8,2", 100, 100, "IdleFull"),
        // healthFraction 0.75, 0.65 and 0.75: between half and full
        // health, plain Idle; the cleric's 0.25 is IdleWeak.
        standing("wizard@5,1", 600, 800, "Idle"),
        standing("knight@5,2", 650, 1000, "Idle"),
        standing("archer@5,3", 600, 800, "Idle"),
        standing("cleric@6,2", 200, 800, "IdleWeak"),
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
    withBoard("challenge000", async (board) => {
      await board.tapNote();
      // Clear of the Power squares, which would ring as a unit lands. The
      // wraith moves without a sound, and the phantom flies (see
      // expected.ts's MOVE_SOUNDS).
      await runsOutOfActionPoints(
        board,
        [
          ["wraith@3,1", "2,1"],
          ["impaler@3,3", "2,3"],
          ["necromancer@8,1", "8,0"],
          ["priestess@8,3", "8,4"],
          ["phantom@8,2", "7,2"],
        ],
        "7,3",
      );
    }));

  // The only way to win the search found (see the top of expected.ts).
  it("wins: the necromancer knocks out the cleric, the void monk takes its Power square, and three punches take the line", () =>
    withBoard("challenge000", async (board) => {
      await board.tapNote();
      // 200 of magic, all the cleric had left.
      deepEqual(await board.act("necromancer@8,1 attacks cleric@6,2"), {
        ...step(4, {
          units: { "cleric@6,2": { hp: [200, 0], knockedOut: true } },
          clips: {
            "necromancer@8,1": ["IdleActive", "Attack", "IdleFull"],
            "cleric@6,2": FALLS,
          },
          sounds: [
            SELECT,
            PONDER,
            "sound/DE-Necro_Attack.mp3",
            DAMAGE,
            KO_PUNCH,
            "sound/Civ_Death_Cleric_Element.mp3",
          ],
          flyouts: ["200 over cleric@6,2"],
        }),
        koCount: [0, 1],
      });
      // Onto the cleric's body, stomping it, on the Power square, which
      // rings as it lands.
      deepEqual(await board.act("voidmonk@3,2 moves to 6,2"), {
        ...step(3, {
          units: {
            "voidmonk@3,2": { at: ["3,2", "6,2"] },
            "cleric@6,2": { removed: true },
          },
          clips: { "voidmonk@3,2": ["IdleActive", "Move", "IdleFull"] },
          sounds: [
            SELECT,
            PONDER,
            STEPS,
            "sound/Game_Land_Sword.mp3",
            "sound/KO_Player_Stomp.mp3",
          ],
        }),
        koCount: [1, 1],
      });
      deepEqual(await board.act("voidmonk@3,2 attacks knight@5,2"), {
        ...punch(
          { wizard: [600, 400], knight: [650, 410], archer: [600, 400] },
          2,
          true,
        ),
        koCount: [1, 1],
      });
      deepEqual(await board.act("voidmonk@3,2 attacks knight@5,2"), {
        ...punch(
          { wizard: [400, 200], knight: [410, 170], archer: [400, 200] },
          1,
          false,
        ),
        koCount: [1, 1],
      });
      deepEqual(await board.act("voidmonk@3,2 attacks knight@5,2"), {
        ...step(0, {
          units: {
            "wizard@5,1": { hp: [200, 0], knockedOut: true },
            "knight@5,2": { hp: [170, 0], knockedOut: true },
            "archer@5,3": { hp: [200, 0], knockedOut: true },
          },
          clips: {
            "voidmonk@3,2": ["IdleActive", "Attack", "IdleFull", "Cheer"],
            "wraith@3,1": ["Cheer"],
            "impaler@3,3": ["Cheer"],
            "necromancer@8,1": ["Cheer"],
            "priestess@8,3": ["Cheer"],
            "phantom@8,2": ["Cheer"],
            "wizard@5,1": FALLS,
            "knight@5,2": FALLS,
            "archer@5,3": FALLS,
          },
          sounds: [
            SELECT,
            PONDER,
            VOIDMONK_PUNCH,
            DAMAGE,
            KO_PUNCH,
            KO_PUNCH,
            KO_PUNCH,
            "sound/Civ_Death_Wizard_Element.mp3",
            "sound/Civ_Death_Archer_Element.mp3",
            "sound/Civ_Death_Knight_Element.mp3",
            WIN_THEME,
          ],
          flyouts: [
            "170 over knight@5,2",
            "200 over wizard@5,1",
            "200 over archer@5,3",
          ],
        }),
        koCount: [1, 4],
        gameOver: "victory",
      });
      await endsInVictory(
        board,
        "challenge000",
        {
          // The ending starts the moment its swing is over, with all three
          // still going down.
          "voidmonk@3,2": "Cheer",
          "wraith@3,1": "Cheer",
          "impaler@3,3": "Cheer",
          "necromancer@8,1": "Cheer",
          "priestess@8,3": "Cheer",
          "phantom@8,2": "Cheer",
          ...downed(
            ["wizard@5,1", "knight@5,2", "archer@5,3"],
            ["wizard@5,1", "knight@5,2", "archer@5,3"],
          ),
        },
        NEXT_OR_BACK,
        nextBoard("challenge002", DARK_ELVES),
      );
    }));
});
