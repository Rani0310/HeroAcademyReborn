// Super Challenge Pack 3/30, "Open Field": two engineers, an archer, a
// grenadier and a ninja against the enemy's crystal at 8,2 on 2475; destroy
// it within 5 AP. See harness.ts for how the board is played and what each
// Step records, and expected.ts for what every challenge shares.
//
// The teleporters at 2,2 and 7,2 (re/README.md "Teleporter squares") are the
// way across: whoever steps onto 2,2 can go straight to 7,2, beside the
// crystal. The engineer at 0,0 and the ninja at 0,4 start on two of the
// crystal squares, and the bonus they give every crystal hit (re/README.md
// "Crystal squares and the engineer's PremiumBonus") is what makes the
// numbers: the engineer from 0,2 hits it for 920 a time, three hits; the
// ninja, swapped onto 0,2 so the engineer takes his square, for 1240, two.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import {
  CRYSTAL_KILL,
  FIELD_LOOP,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  SUPER_PACK,
  cantCelebrate,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const ENGINEER = "engineer@0,2";
const ENGINEER_00 = "engineer@0,0";
const ARCHER = "archer@1,0";
const GRENADIER = "grenadier@1,4";
const NINJA = "ninja@0,4";
const OWN_CRYSTAL = "Crystal@1,2";
const CRYSTAL = "Crystal@8,2";
const TEAM = [ENGINEER_00, ENGINEER, ARCHER, GRENADIER, NINJA, OWN_CRYSTAL];
const TELEPORT = "sound/DWF_Teleport_Core.mp3";
const CRYSTAL_HIT = "sound/Game_Crystal_Damage_1.mp3";
const ENGINEER_HITS = "sound/DWF_Engineer_Attack_Melee.mp3";
const NINJA_HITS = "sound/Civ_Human_Ninja_Attack_CloseRange.mp3";
/** The ending has the player's own crystal cheer, which its puppet has no clip for - see expected.ts's CRYSTALS_CANT_CELEBRATE. */
const GAPS = cantCelebrate([OWN_CRYSTAL], "Cheer");

/** `unit` steps from 2,2 through to 7,2: it vanishes and comes up there in its Deploy clip. */
function teleports(unit: string, ap: number): Step {
  return step(ap, {
    units: { [unit]: { at: ["2,2", "7,2"] } },
    clips: { [unit]: ["IdleActive", "IdleFull", "Deploy", "IdleFull"] },
    sounds: [SELECT, PONDER, TELEPORT, TELEPORT],
  });
}

/** The ninja trades places with the engineer, wherever it is: the engineer lands on the ninja's 0,4. */
function swaps(ap: number, engineerAt: string, ninjaFrom = "0,4"): Step {
  return step(ap, {
    units: {
      [ENGINEER]: { at: [engineerAt, ninjaFrom] },
      [NINJA]: { at: [ninjaFrom, engineerAt] },
    },
    clips: { [NINJA]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
    sounds: [
      SELECT,
      PONDER,
      "sound/Civ_Ninja_Deploy_SmokeBomb_Vanish.mp3",
      "sound/Civ_Ninja_Deploy_SmokeBomb_Option2.mp3",
      "sound/Game_Land_X.mp3",
    ],
  });
}

/** A hit on the crystal from 7,2 that doesn't destroy it. */
function hits(
  unit: string,
  sound: string,
  ap: number,
  from: number,
  to: number,
): Step {
  return step(ap, {
    units: { [CRYSTAL]: { hp: [from, to] } },
    clips: {
      [unit]: ["IdleActive", "Attack", "IdleFull"],
      [CRYSTAL]: ["Damaged", "IdleWeak"],
    },
    sounds: [SELECT, PONDER, sound, CRYSTAL_HIT],
    flyouts: [`${from - to} over ${CRYSTAL}`],
  });
}

/** The hit that destroys it, on the last action point. The ending is late enough to hear the sting. */
function destroys(unit: string, sound: string, hp: number): Step {
  return winning(
    {
      ...step(0, {
        units: { [CRYSTAL]: { hp: [hp, 0], knockedOut: true } },
        clips: {
          [unit]: ["IdleActive", "Attack", "IdleFull"],
          [CRYSTAL]: ["KnockedOut", "KnockedOutIdle"],
        },
        sounds: [SELECT, PONDER, sound, "sound/Game_Crystal_Destroy.mp3"],
        flyouts: [`${hp} over ${CRYSTAL}`],
      }),
      koCount: [0, 1],
    },
    TEAM,
    true,
  );
}

/** The ninja's two hits from 7,2: 1240, then the last 1235. */
async function ninjaFinishes(board: Board): Promise<void> {
  deepEqual(
    await board.act(`${NINJA} attacks ${CRYSTAL}`),
    hits(NINJA, NINJA_HITS, 1, 2475, 1235),
  );
  deepEqual(
    await board.act(`${NINJA} attacks ${CRYSTAL}`),
    destroys(NINJA, NINJA_HITS, 1235),
  );
}

async function endsInWin(board: Board): Promise<void> {
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge506",
    {
      ...Object.fromEntries(TEAM.map((u) => [u, "Cheer"])),
      [CRYSTAL]: "KnockedOut",
    },
    NEXT_OR_BACK,
    nextBoard("challenge500", SUPER_PACK),
  );
}

describe("challenge506 Open Field", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge506", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(CRYSTAL_KILL));
      deepEqual(board.units(), [
        standing(ENGINEER_00, 800, 800, "IdleFull"),
        standing(ENGINEER, 800, 800, "IdleFull"),
        standing(ARCHER, 800, 800, "IdleFull"),
        standing(GRENADIER, 800, 800, "IdleFull"),
        standing(NINJA, 800, 800, "IdleFull"),
        standing(OWN_CRYSTAL, 9000, 9000, "IdleFull"),
        standing(CRYSTAL, 2475, 9000, "Idle"),
      ]);
      deepEqual(board.game.rack, [null, null, null, null, null, null]);
      equal(board.game.game.ap, 5);
      equal(board.arrow(), null);
      deepEqual(
        board.sounds().map((s) => s.file),
        [FIELD_LOOP],
      );
      equal(board.game.engine.activeSection, null);

      const tapped = await board.tapNote();
      equal(tapped.note, null);
      deepEqual(tapped.sounds, []);
      equal(board.game.engine.activeSection, "GoWin");
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge506", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          [ARCHER, "2,1"],
          [GRENADIER, "2,3"],
          [ENGINEER, "1,1"],
          [ARCHER, "3,0"],
          [GRENADIER, "3,4"],
        ],
        "2,4",
      );
    }));

  it("wins: the engineer walks onto the teleporter, goes through to 7,2, and hits the crystal three times", () =>
    withBoard(
      "challenge506",
      async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act(`${ENGINEER} moves to 2,2`),
          moved(ENGINEER, "2,2", 4),
        );
        deepEqual(
          await board.act(`${ENGINEER} moves to 7,2`),
          teleports(ENGINEER, 3),
        );
        deepEqual(
          await board.act(`${ENGINEER} attacks ${CRYSTAL}`),
          hits(ENGINEER, ENGINEER_HITS, 2, 2475, 1555),
        );
        deepEqual(
          await board.act(`${ENGINEER} attacks ${CRYSTAL}`),
          hits(ENGINEER, ENGINEER_HITS, 1, 1555, 635),
        );
        deepEqual(
          await board.act(`${ENGINEER} attacks ${CRYSTAL}`),
          destroys(ENGINEER, ENGINEER_HITS, 635),
        );
        await endsInWin(board);
      },
      GAPS,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the ninja swaps onto 0,2, walks onto the teleporter, goes through, and hits the crystal twice", () =>
      withBoard(
        "challenge506",
        async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`${NINJA} swaps with ${ENGINEER}`),
            swaps(4, "0,2"),
          );
          deepEqual(
            await board.act(`${NINJA} moves to 2,2`),
            moved(NINJA, "2,2", 3, "0,2"),
          );
          deepEqual(
            await board.act(`${NINJA} moves to 7,2`),
            teleports(NINJA, 2),
          );
          await ninjaFinishes(board);
          await endsInWin(board);
        },
        GAPS,
      ));

    it("the engineer walks onto the teleporter, and the ninja swaps onto it from there", () =>
      withBoard(
        "challenge506",
        async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`${ENGINEER} moves to 2,2`),
            moved(ENGINEER, "2,2", 4),
          );
          deepEqual(
            await board.act(`${NINJA} swaps with ${ENGINEER}`),
            swaps(3, "2,2"),
          );
          deepEqual(
            await board.act(`${NINJA} moves to 7,2`),
            teleports(NINJA, 2),
          );
          await ninjaFinishes(board);
          await endsInWin(board);
        },
        GAPS,
      ));

    it("the engineer goes through to 7,2, and the ninja swaps onto it there", () =>
      withBoard(
        "challenge506",
        async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`${ENGINEER} moves to 2,2`),
            moved(ENGINEER, "2,2", 4),
          );
          deepEqual(
            await board.act(`${ENGINEER} moves to 7,2`),
            teleports(ENGINEER, 3),
          );
          deepEqual(
            await board.act(`${NINJA} swaps with ${ENGINEER}`),
            swaps(2, "7,2"),
          );
          await ninjaFinishes(board);
          await endsInWin(board);
        },
        GAPS,
      ));
  });
});
