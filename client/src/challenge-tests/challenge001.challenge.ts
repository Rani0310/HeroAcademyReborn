// Meet the Dark Elves 3/7, "Knight Crossing": a necromancer, an impaler, a
// void monk and a wraith against one knight standing on a Resist square,
// ringed by Defense squares; knock it out within 5 AP. See harness.ts for
// how the board is played and what each Step records, and expected.ts for
// what every challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  DARK_ELVES,
  KO_PUNCH,
  NEXT_OR_BACK,
  SELECT,
  WIN_STING,
  WIN_THEME,
  downed,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
} from "./expected.js";

const NECRO_ATTACK = "sound/DE-Necro_Attack.mp3";
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];

/**
 * The necromancer's bolt on the knight, pulled off its Resist square onto
 * a Defense one: 200 of magic, which Defense doesn't stop. It rests Idle
 * above half health, IdleWeak at or below it.
 */
function bolt(
  hp: [number, number],
  ap: number,
  rest: "Idle" | "IdleWeak",
): Step {
  return step(ap, {
    units: { "knight@4,2": { hp } },
    clips: {
      "necromancer@6,2": ATTACKS,
      "knight@4,2": ["DamagedMagic", rest],
    },
    sounds: [SELECT, NECRO_ATTACK, DAMAGE],
    flyouts: ["200 over knight@4,2"],
  });
}

describe("challenge001 Knight Crossing", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge001", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote("Knock out the enemy knight to win!"));
      deepEqual(board.units(), [
        standing("necromancer@6,2", 800, 800, "IdleFull"),
        standing("impaler@4,0", 800, 800, "IdleFull"),
        standing("voidmonk@2,2", 800, 800, "IdleFull"),
        standing("wraith@4,4", 800, 800, "IdleFull"),
        standing("knight@4,2", 1000, 1000, "IdleFull"),
      ]);
      deepEqual(board.game.rack, [null, null, null, null, null, null]);
      equal(board.game.game.ap, 5);
      equal(board.arrow(), null);
      deepEqual(board.sounds(), []);
      // The script's win condition isn't armed until the note goes.
      equal(board.game.engine.activeSection, null);

      const tapped = await board.tapNote();
      equal(tapped.note, null);
      deepEqual(tapped.sounds, []);
      equal(board.game.engine.activeSection, "GoWin");
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge001", async (board) => {
      await board.tapNote();
      // Clear of the premium squares, which would ring as a unit lands.
      await runsOutOfActionPoints(
        board,
        [
          ["voidmonk@2,2", "1,2"],
          ["impaler@4,0", "5,0"],
          ["wraith@4,4", "5,4"],
          ["necromancer@6,2", "7,2"],
          ["voidmonk@2,2", "1,1"],
        ],
        "0,2",
      );
    }));

  it("wins: the impaler pulls the knight off its Resist square, and the necromancer's bolts finish it", () =>
    withBoard("challenge001", async (board) => {
      await board.tapNote();
      // 300 through its 20% Defense, and her rope pulls it a tile toward
      // her, onto the Defense square at 4,1, which rings as it lands.
      deepEqual(
        await board.act("impaler@4,0 attacks knight@4,2"),
        step(4, {
          units: { "knight@4,2": { hp: [1000, 760], at: ["4,2", "4,1"] } },
          clips: {
            "impaler@4,0": ATTACKS,
            "knight@4,2": ["DamagedUpgrade", "Idle"],
          },
          sounds: [
            SELECT,
            "sound/DE-Impaler_Attack_Throw_Spear.mp3",
            "sound/Game_Land_Shield.mp3",
            DAMAGE,
          ],
          flyouts: ["240 over knight@4,2"],
        }),
      );
      deepEqual(
        await board.act("necromancer@6,2 attacks knight@4,2"),
        bolt([760, 560], 3, "Idle"),
      );
      deepEqual(
        await board.act("necromancer@6,2 attacks knight@4,2"),
        bolt([560, 360], 2, "IdleWeak"),
      );
      deepEqual(
        await board.act("necromancer@6,2 attacks knight@4,2"),
        bolt([360, 160], 1, "IdleWeak"),
      );
      // The board is still busy 1.5s into the ending - the knight's fall,
      // slowed for its knockout - so the step runs on past the
      // celebration's sting.
      deepEqual(await board.act("necromancer@6,2 attacks knight@4,2"), {
        ...step(0, {
          units: { "knight@4,2": { hp: [160, 0], knockedOut: true } },
          clips: {
            "necromancer@6,2": [...ATTACKS, "Cheer"],
            "impaler@4,0": ["Cheer"],
            "voidmonk@2,2": ["Cheer"],
            "wraith@4,4": ["Cheer"],
            "knight@4,2": ["KnockedOut", "KnockedOutIdle"],
          },
          sounds: [
            SELECT,
            NECRO_ATTACK,
            DAMAGE,
            KO_PUNCH,
            "sound/Civ_Death_Knight_Element.mp3",
            WIN_THEME,
            WIN_STING,
          ],
          flyouts: ["160 over knight@4,2"],
        }),
        koCount: [0, 1],
        gameOver: "victory",
      });
      await endsInVictory(
        board,
        "challenge001",
        {
          // The ending starts the moment its swing is over, with the knight
          // still going down.
          "necromancer@6,2": "Cheer",
          "impaler@4,0": "Cheer",
          "voidmonk@2,2": "Cheer",
          "wraith@4,4": "Cheer",
          ...downed(["knight@4,2"], ["knight@4,2"]),
        },
        NEXT_OR_BACK,
        nextBoard("challenge003", DARK_ELVES),
      );
    }));
});
