// Meet the Tribe 1/7, "He Stands Alone": an axe thrower, with a chieftain
// and a warrior on the dock, against one knight at 98% on a Defense
// square; knock it out within 5 AP. See harness.ts for how the board is
// played and what each Step records, and expected.ts for what every
// challenge shares.
//
// Every win is the same idea: two axes take the knight to exactly half
// (re/README.md "The axe thrower's cut-down bonus"), which is Wounded, and
// the warrior, deployed and walked up beside it, executes it (re/README.md
// "The warrior's execute").

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  TRIBE,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const AXE = "axethrower@2,2";
const KNIGHT = "knight@4,2";

/**
 * A throw at the knight, from `hp`. The axe thrower's 200 Power and its
 * cut-down bonus of 200, the knight being above half health, make 400; the
 * knight's 20 Defense and the Defense square's 20 take 40% off it: 240.
 * With the bonus it throws with its Ability clip, and the knight, having
 * Defense, flinches with DamagedUpgrade, then rests Idle above half health
 * and IdleWeak at or below it. An attack puts the thrower down, so it's
 * picked up again each time.
 */
function throws(hp: number, ap: number, anotherHeld = false): Step {
  const left = hp - 240;
  return step(ap, {
    units: { [KNIGHT]: { hp: [hp, left] } },
    clips: {
      [AXE]: ["IdleActive", "Ability", "IdleFull"],
      [KNIGHT]: ["DamagedUpgrade", left * 2 > 1000 ? "Idle" : "IdleWeak"],
    },
    sounds: [
      SELECT,
      ...(anotherHeld ? [] : [PONDER]),
      "sound/ORC_AxeThrower_Attack.mp3",
      "sound/ORC_AxeThrower_Axe_Thrown.mp3",
      DAMAGE,
    ],
    flyouts: [`240 over ${KNIGHT}`],
  });
}

/** The warrior off the dock onto the deploy square `at`. */
function deploysWarrior(at: string, ap: number): Step {
  return step(ap, {
    units: { [`warrior@${at}`]: { at: ["", at] } },
    clips: { [`warrior@${at}`]: ["Deploy", "IdleFull"] },
    sounds: [
      "sound/Game_Pickup_CharacterTile_Generic.mp3",
      "sound/Game_Place_CharacterTile.mp3",
      "sound/ORC_Warrior_Deploy.mp3",
    ],
  });
}

/**
 * The warrior executes the knight, Wounded at exactly 500/1000: the
 * execute's flat 1,000,000 goes through any Defense, and the number shows
 * the 500 it had left. Its Ability clip (Execution01) lands three hits, so
 * the knight flinches twice - plain Damaged, ahead of a fall - rests, and
 * falls at the third, before the ending starts. Still `held` from its
 * walk, the warrior goes without the pick-up.
 */
function executes(warrior: string, held: boolean): Step {
  return winning(
    {
      ...step(0, {
        units: { [KNIGHT]: { hp: [500, 0], knockedOut: true } },
        clips: {
          [warrior]: [
            ...(held ? [] : ["IdleActive" as AnimName]),
            "Ability",
            "IdleFull",
          ],
          [KNIGHT]: [
            "Damaged",
            "Damaged",
            "IdleWeak",
            "KnockedOut",
            "KnockedOutIdle",
          ],
        },
        sounds: [
          ...(held ? [] : [SELECT, PONDER]),
          "sound/ORC_Warrior_Attack.mp3",
          DAMAGE,
          DAMAGE,
          DAMAGE,
          KO_PUNCH,
          "sound/Civ_Death_Knight_Element.mp3",
        ],
        flyouts: [`500 over ${KNIGHT}`],
      }),
      koCount: [0, 1],
    },
    [AXE, warrior],
  );
}

/** However the board was won: the chieftain left on the dock, both orcs cheering over the knight, and a card on to Pain Train (046). */
async function endsInWin(board: Board, warrior: string): Promise<void> {
  deepEqual(board.game.rack, ["chieftain", null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge043",
    { [AXE]: "Cheer", [KNIGHT]: "KnockedOutIdle", [warrior]: "Cheer" },
    NEXT_OR_BACK,
    nextBoard("challenge046", TRIBE),
  );
}

describe("challenge043 He Stands Alone", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge043", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote("Knock out the enemy knight to win!"));
      deepEqual(board.units(), [
        standing(AXE, 800, 800, "IdleFull"),
        // healthFraction="0.98": between half and full health, so plain Idle.
        standing(KNIGHT, 980, 1000, "Idle"),
      ]);
      deepEqual(board.game.rack, [
        "chieftain",
        "warrior",
        null,
        null,
        null,
        null,
      ]);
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
    withBoard("challenge043", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          [AXE, "1,2"],
          [AXE, "1,1"],
          [AXE, "0,1"],
          [AXE, "0,2"],
          [AXE, "0,3"],
        ],
        "1,3",
      );
    }));

  it("wins: two axes take the knight to half, and the warrior, deployed at 2,1 and walked to 4,1, executes it", () =>
    withBoard("challenge043", async (board) => {
      await board.tapNote();
      deepEqual(await board.act(`${AXE} attacks ${KNIGHT}`), throws(980, 4));
      deepEqual(await board.act(`${AXE} attacks ${KNIGHT}`), throws(740, 3));
      deepEqual(await board.act("warrior at 2,1"), deploysWarrior("2,1", 2));
      deepEqual(
        await board.act("warrior@2,1 moves to 4,1"),
        moved("warrior@2,1", "4,1", 1),
      );
      deepEqual(
        await board.act(`warrior@2,1 attacks ${KNIGHT}`),
        executes("warrior@2,1", true),
      );
      await endsInWin(board, "warrior@2,1");
    }));

  // Every other way to win the search found (see the top of expected.ts):
  // the warrior from either deploy square to any square beside the knight
  // it can reach, the throws and its two steps in any order.
  describe("other ways to win", () => {
    for (const [at, to] of [
      ["2,1", "3,2"],
      ["2,3", "4,3"],
    ]) {
      it(`two axes, and the warrior, deployed at ${at} and walked to ${to}, executes the knight`, () =>
        withBoard("challenge043", async (board) => {
          const warrior = `warrior@${at}`;
          await board.tapNote();
          deepEqual(
            await board.act(`${AXE} attacks ${KNIGHT}`),
            throws(980, 4),
          );
          deepEqual(
            await board.act(`${AXE} attacks ${KNIGHT}`),
            throws(740, 3),
          );
          deepEqual(await board.act(`warrior at ${at}`), deploysWarrior(at, 2));
          deepEqual(
            await board.act(`${warrior} moves to ${to}`),
            moved(warrior, to, 1),
          );
          deepEqual(
            await board.act(`${warrior} attacks ${KNIGHT}`),
            executes(warrior, true),
          );
          await endsInWin(board, warrior);
        }));
    }

    it("the warrior deployed at 2,3 and walked to 3,2 first, then two axes, and it executes the knight", () =>
      withBoard("challenge043", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("warrior at 2,3"), deploysWarrior("2,3", 4));
        deepEqual(
          await board.act("warrior@2,3 moves to 3,2"),
          moved("warrior@2,3", "3,2", 3),
        );
        // The warrior is still picked up from its walk.
        deepEqual(
          await board.act(`${AXE} attacks ${KNIGHT}`),
          throws(980, 2, true),
        );
        deepEqual(await board.act(`${AXE} attacks ${KNIGHT}`), throws(740, 1));
        // The throws put the warrior down: it's picked up again.
        deepEqual(
          await board.act(`warrior@2,3 attacks ${KNIGHT}`),
          executes("warrior@2,3", false),
        );
        await endsInWin(board, "warrior@2,3");
      }));
  });
});
