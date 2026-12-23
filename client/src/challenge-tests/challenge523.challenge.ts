// Super Challenge Pack 7/30, "Ladies' Night": a priestess and a paladin, each
// with a weapon and a scroll, another priestess and two engineers, against
// the enemy's crystal at 6,2 on 2880; destroy it within 5 AP. See harness.ts
// for how the board is played and what each Step records, and expected.ts
// for what every challenge shares.
//
// The squares at 2,1 and 2,3 are crystal squares (re/README.md "Crystal
// squares and the engineer's PremiumBonus"), and the engineers get onto them
// the hard way: each steps into column 3, and the priestess walks onto the
// switch at 4,2, which sends the train down column 3 (re/README.md "The TF2
// train"). It hits both engineers for 400 and knocks them back onto the two
// squares. With their bonus, her scrolled big attack takes 1740 off the
// crystal, and her next the last 1140. The engineers can step in either way
// round, the only other order the search found (see the top of expected.ts);
// it shows nothing this one doesn't.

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
  STEPS,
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

const PRIESTESS = "priestess@3,2";
const PALADIN = "paladin@1,2";
const PRIESTESS_82 = "priestess@8,2";
const ENGINEER_40 = "engineer@4,0";
const ENGINEER_44 = "engineer@4,4";
const OWN_CRYSTAL = "Crystal@2,2";
const CRYSTAL = "Crystal@6,2";
const TEAM = [
  PRIESTESS,
  PALADIN,
  PRIESTESS_82,
  ENGINEER_40,
  ENGINEER_44,
  OWN_CRYSTAL,
];
/** The Dwarves' hit sound: their DWF damage set. */
const DWARF_DAMAGE = "sound/DWF_Damaged_01.mp3";
const LANDS = "sound/Game_Land_X.mp3";
/** The ending has the player's own crystal cheer, which its puppet has no clip for - see expected.ts's CRYSTALS_CANT_CELEBRATE. */
const GAPS = cantCelebrate([OWN_CRYSTAL], "Cheer");

/** She walks onto the switch: the train runs down column 3, hitting both engineers and knocking them back onto the crystal squares. */
const SENDS_TRAIN: Step = step(2, {
  units: {
    [PRIESTESS]: { at: ["3,2", "4,2"] },
    [ENGINEER_40]: { hp: [800, 400], at: ["3,1", "2,1"] },
    [ENGINEER_44]: { hp: [800, 400], at: ["3,3", "2,3"] },
  },
  clips: {
    [PRIESTESS]: ["IdleActive", "Move", "IdleFull"],
    [ENGINEER_40]: ["DamagedUpgrade", "IdleWeak"],
    [ENGINEER_44]: ["DamagedUpgrade", "IdleWeak"],
  },
  sounds: [
    SELECT,
    PONDER,
    STEPS,
    "sound/TF2_TrainPass.mp3",
    DWARF_DAMAGE,
    LANDS,
    DWARF_DAMAGE,
    LANDS,
  ],
  flyouts: [`400 over ${ENGINEER_44}`, `400 over ${ENGINEER_40}`],
});

/** Her scroll makes her first attack a big one: 1740 off the crystal. */
const FACE_MELTER: Step = step(1, {
  units: { [CRYSTAL]: { hp: [2880, 1140] } },
  clips: {
    [PRIESTESS]: ["IdleActive", "AttackBig", "IdleFull"],
    [CRYSTAL]: ["Damaged", "IdleWeak"],
  },
  sounds: [
    SELECT,
    PONDER,
    "sound/Civ_Human_Cleric_AttackBig.mp3",
    "sound/Game_Crystal_Damage_1.mp3",
  ],
  flyouts: [`1740 over ${CRYSTAL}`],
  banners: [`Face Melter! over ${PRIESTESS}`],
});

/** Her ordinary attack takes the last 1140, on the last action point. The ending is late enough to hear the sting. */
const DESTROYS: Step = winning(
  {
    ...step(0, {
      units: { [CRYSTAL]: { hp: [1140, 0], knockedOut: true } },
      clips: {
        [PRIESTESS]: ["IdleActive", "Attack", "IdleFull"],
        [CRYSTAL]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/DE-Heretic_Attack_Curse.mp3",
        "sound/Game_Crystal_Destroy.mp3",
      ],
      flyouts: [`1140 over ${CRYSTAL}`],
    }),
    koCount: [0, 1],
  },
  TEAM,
  true,
);

async function endsInWin(board: Board): Promise<void> {
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge523",
    {
      ...Object.fromEntries(TEAM.map((u) => [u, "Cheer"])),
      [CRYSTAL]: "KnockedOut",
    },
    NEXT_OR_BACK,
    nextBoard("challenge510", SUPER_PACK),
  );
}

describe("challenge523 Ladies' Night", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge523", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(CRYSTAL_KILL));
      deepEqual(board.units(), [
        standing(PRIESTESS, 800, 800, "IdleFull"),
        standing(PALADIN, 900, 900, "IdleFull"),
        standing(PRIESTESS_82, 800, 800, "IdleFull"),
        standing(ENGINEER_40, 800, 800, "IdleFull"),
        standing(ENGINEER_44, 800, 800, "IdleFull"),
        standing(OWN_CRYSTAL, 9000, 9000, "IdleFull"),
        standing(CRYSTAL, 2880, 9000, "Idle"),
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
    withBoard("challenge523", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          [PRIESTESS_82, "7,2"],
          [ENGINEER_40, "5,0"],
          [ENGINEER_44, "5,4"],
          [PRIESTESS_82, "8,1"],
          [ENGINEER_40, "6,0"],
        ],
        "5,1",
      );
    }));

  it("wins: the engineers step into column 3, the priestess sends the train to knock them onto the crystal squares, and breaks the crystal", () =>
    withBoard(
      "challenge523",
      async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act(`${ENGINEER_40} moves to 3,1`),
          moved(ENGINEER_40, "3,1", 4),
        );
        deepEqual(
          await board.act(`${ENGINEER_44} moves to 3,3`),
          moved(ENGINEER_44, "3,3", 3),
        );
        deepEqual(await board.act(`${PRIESTESS} moves to 4,2`), SENDS_TRAIN);
        deepEqual(
          await board.act(`${PRIESTESS} attacks ${CRYSTAL}`),
          FACE_MELTER,
        );
        deepEqual(await board.act(`${PRIESTESS} attacks ${CRYSTAL}`), DESTROYS);
        await endsInWin(board);
      },
      GAPS,
    ));
});
