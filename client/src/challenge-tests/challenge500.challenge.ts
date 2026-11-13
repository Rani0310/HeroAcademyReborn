// Super Challenge Pack 4/30, "Archer Toss": a bazooka on a Power square,
// with two shatters on the dock, against six wounded archers ringed around
// the enemy's crystal; knock out all six within 5 AP. See harness.ts for how
// the board is played and what each Step records, and expected.ts for what
// every challenge shares.
//
// There's only the one line (its first two shots either way round). The
// bazooka knocks out the archers at 3,1 and 3,3, its blasts tossing the two
// behind them back to 5,1 and 5,3 - a ring round the crystal. A shatter only
// has a blast when it's cast on a crystal (re/README.md "Where dock items can
// be played"), and then it hits the units round it for a third of its 600:
// two of them knock out the archer at 7,2 and leave the other three on 75, 75
// and 240. The bazooka's shot at 5,2 knocks that one out, and its blast the
// two at 5,1 and 5,3.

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
  SUPER_PACK,
  TEAM_KILL,
  cantCelebrate,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const BAZOOKA = "bazooka@2,2";
const CRYSTAL = "Crystal@6,2";
const ARCHER_31 = "archer@3,1";
const ARCHER_41 = "archer@4,1";
const ARCHER_33 = "archer@3,3";
const ARCHER_43 = "archer@4,3";
const ARCHER_52 = "archer@5,2";
const ARCHER_72 = "archer@7,2";
const FIRE = "sound/DWF_Bazooka_Fire.mp3";
const EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
const ARCHER_DIES = "sound/Civ_Death_Archer_Element.mp3";
const CRYSTAL_HIT = "sound/Game_Crystal_Damage_1.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
/** The ending sends the enemy's crystal Defeated, which its puppet has no clip for - see expected.ts's CRYSTALS_CANT_CELEBRATE. */
const GAPS = cantCelebrate([CRYSTAL], "Defeated");

/**
 * The bazooka's shot at an archer on 400 in the front row (`front`): it's
 * knocked out, and the blast hits the one behind it (`behind`) for 85 and
 * tosses it a square further back, to `to`.
 */
function tosses(
  front: string,
  behind: string,
  to: string,
  ap: number,
  ko: number,
): Step {
  return {
    ...step(ap, {
      units: {
        [front]: { hp: [400, 0], knockedOut: true },
        [behind]: { hp: [560, 475], at: [behind.split("@")[1], to] },
      },
      clips: {
        [BAZOOKA]: ["IdleActive", "Attack", "IdleFull"],
        [front]: FALLS,
        [behind]: ["DamagedMagic", "Idle"],
      },
      sounds: [SELECT, PONDER, FIRE, DAMAGE, KO_PUNCH, EXPLOSION, ARCHER_DIES],
      flyouts: [`400 over ${front}`, `85 over ${behind}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** The first shatter on the crystal: 600 to it, and 200 to each of the four archers round it. */
const FIRST_SHATTER: Step = {
  ...step(2, {
    units: {
      [CRYSTAL]: { hp: [9000, 8400] },
      [ARCHER_41]: { hp: [475, 275] },
      [ARCHER_43]: { hp: [475, 275] },
      [ARCHER_52]: { hp: [640, 440] },
      [ARCHER_72]: { hp: [400, 200] },
    },
    clips: {
      [CRYSTAL]: ["Damaged", "Idle"],
      [ARCHER_41]: ["Damaged", "IdleWeak"],
      [ARCHER_43]: ["Damaged", "IdleWeak"],
      [ARCHER_52]: ["Damaged", "Idle"],
      [ARCHER_72]: ["Damaged", "IdleWeak"],
    },
    sounds: [
      "sound/DWF_Item_Pickup_Drill.mp3",
      "sound/DWF_Item_Drill.mp3",
      CRYSTAL_HIT,
      DAMAGE,
    ],
    flyouts: [
      `600 over ${CRYSTAL}`,
      `200 over ${ARCHER_41}`,
      `200 over ${ARCHER_43}`,
      `200 over ${ARCHER_52}`,
      `200 over ${ARCHER_72}`,
    ],
  }),
  koCount: [2, 2],
};

/** The second: the same again, which knocks out the archer at 7,2. */
const SECOND_SHATTER: Step = {
  ...step(1, {
    units: {
      [CRYSTAL]: { hp: [8400, 7800] },
      [ARCHER_41]: { hp: [275, 75] },
      [ARCHER_43]: { hp: [275, 75] },
      [ARCHER_52]: { hp: [440, 240] },
      [ARCHER_72]: { hp: [200, 0], knockedOut: true },
    },
    clips: {
      [CRYSTAL]: ["Damaged", "Idle"],
      [ARCHER_41]: ["Damaged", "IdleWeak"],
      [ARCHER_43]: ["Damaged", "IdleWeak"],
      [ARCHER_52]: ["Damaged", "IdleWeak"],
      [ARCHER_72]: FALLS,
    },
    sounds: [
      "sound/DWF_Item_Pickup_Drill.mp3",
      "sound/DWF_Item_Drill.mp3",
      CRYSTAL_HIT,
      DAMAGE,
      KO_PUNCH,
      ARCHER_DIES,
    ],
    flyouts: [
      `600 over ${CRYSTAL}`,
      `200 over ${ARCHER_41}`,
      `200 over ${ARCHER_43}`,
      `200 over ${ARCHER_52}`,
      `200 over ${ARCHER_72}`,
    ],
  }),
  koCount: [2, 3],
};

/**
 * The shot at the archer at 5,2, the win on the last action point: it's
 * knocked out, and the blast takes 85 off the crystal and knocks out the
 * two tossed archers, pushing them on to 5,0 and 5,4.
 */
const BLAST_WINS: Step = winning(
  {
    ...step(0, {
      units: {
        [CRYSTAL]: { hp: [7800, 7715] },
        [ARCHER_41]: { hp: [75, 0], knockedOut: true, at: ["5,1", "5,0"] },
        [ARCHER_43]: { hp: [75, 0], knockedOut: true, at: ["5,3", "5,4"] },
        [ARCHER_52]: { hp: [240, 0], knockedOut: true },
      },
      clips: {
        [BAZOOKA]: ["IdleActive", "Attack", "IdleFull"],
        [CRYSTAL]: ["Damaged", "Idle", "Defeated"],
        [ARCHER_41]: FALLS,
        [ARCHER_43]: FALLS,
        [ARCHER_52]: FALLS,
      },
      sounds: [
        SELECT,
        PONDER,
        FIRE,
        CRYSTAL_HIT,
        DAMAGE,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        EXPLOSION,
        ARCHER_DIES,
        ARCHER_DIES,
        ARCHER_DIES,
      ],
      flyouts: [
        `240 over ${ARCHER_52}`,
        `85 over ${CRYSTAL}`,
        `75 over ${ARCHER_41}`,
        `75 over ${ARCHER_43}`,
      ],
    }),
    koCount: [3, 6],
  },
  [BAZOOKA],
);

async function endsInWin(board: Board): Promise<void> {
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge500",
    {
      [BAZOOKA]: "Cheer",
      [CRYSTAL]: "Defeated",
      [ARCHER_31]: "KnockedOutIdle",
      [ARCHER_41]: "KnockedOutIdle",
      [ARCHER_33]: "KnockedOutIdle",
      [ARCHER_43]: "KnockedOutIdle",
      [ARCHER_52]: "KnockedOutIdle",
      [ARCHER_72]: "KnockedOutIdle",
    },
    NEXT_OR_BACK,
    nextBoard("challenge502", SUPER_PACK),
  );
}

describe("challenge500 Archer Toss", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge500", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing(BAZOOKA, 650, 650, "IdleFull"),
        standing(CRYSTAL, 9000, 9000, "IdleFull"),
        standing(ARCHER_31, 400, 800, "IdleWeak"),
        standing(ARCHER_41, 560, 800, "Idle"),
        standing(ARCHER_33, 400, 800, "IdleWeak"),
        standing(ARCHER_43, 560, 800, "Idle"),
        standing(ARCHER_52, 640, 800, "Idle"),
        standing(ARCHER_72, 400, 800, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "shatter",
        "shatter",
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
      equal(board.game.engine.activeSection, null);

      const tapped = await board.tapNote();
      equal(tapped.note, null);
      deepEqual(tapped.sounds, []);
      equal(board.game.engine.activeSection, "GoWin");
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge500", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          [BAZOOKA, "2,1"],
          [BAZOOKA, "2,0"],
          [BAZOOKA, "1,1"],
          [BAZOOKA, "1,2"],
          [BAZOOKA, "1,3"],
        ],
        "0,2",
      );
    }));

  it("wins: the bazooka tosses two archers back, two shatters on the crystal, and the bazooka's blast takes the last three", () =>
    withBoard(
      "challenge500",
      async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act(`${BAZOOKA} attacks ${ARCHER_31}`),
          tosses(ARCHER_31, ARCHER_41, "5,1", 4, 0),
        );
        deepEqual(
          await board.act(`${BAZOOKA} attacks ${ARCHER_33}`),
          tosses(ARCHER_33, ARCHER_43, "5,3", 3, 1),
        );
        deepEqual(await board.act(`shatter on ${CRYSTAL}`), FIRST_SHATTER);
        deepEqual(await board.act(`shatter on ${CRYSTAL}`), SECOND_SHATTER);
        deepEqual(
          await board.act(`${BAZOOKA} attacks ${ARCHER_52}`),
          BLAST_WINS,
        );
        await endsInWin(board);
      },
      GAPS,
    ));

  // The search found no other way to win but taking the first two shots
  // the other way round (see the top of expected.ts): those show nothing
  // the win doesn't.
});
