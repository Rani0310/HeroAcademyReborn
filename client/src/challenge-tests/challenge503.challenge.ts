// Super Challenge Pack 6/30, "Crystal Maze": an archer against a ninja at
// 8,2 on 300 HP, behind fifteen of the enemy's small crystals; knock the
// ninja out within 5 AP. See harness.ts for how the board is played and what
// each Step records, and expected.ts for what every challenge shares.
//
// There's only the one way: the archer threads the maze along row 3 - to
// 0,3, 2,3, 4,3 and 6,3 - and shoots the ninja from there with her last
// action point. The teleporters at 0,0, 3,0 and 2,4 lead nowhere useful.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import {
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  NINJA_KILL,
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

const ARCHER = "archer@0,2";
const NINJA = "ninja@8,2";
/** The maze, in the order the board lists them. */
const CRYSTALS = [
  "SmallCrystal@0,4",
  "SmallCrystal@1,3",
  "SmallCrystal@1,2",
  "SmallCrystal@1,0",
  "SmallCrystal@2,2",
  "SmallCrystal@2,1",
  "SmallCrystal@2,0",
  "SmallCrystal@3,3",
  "SmallCrystal@4,2",
  "SmallCrystal@4,0",
  "SmallCrystal@5,2",
  "SmallCrystal@5,1",
  "SmallCrystal@6,1",
  "SmallCrystal@7,0",
  "SmallCrystal@7,4",
];
/** The ending sends the maze's crystals Defeated, which their puppet has no clip for - see expected.ts's CRYSTALS_CANT_CELEBRATE. */
const GAPS = cantCelebrate(CRYSTALS, "Defeated");

/** The shot from 6,3: the ninja's last 300, the win on the last action point. She's still falling as the ending starts. */
const SHOOTS_NINJA: Step = winning(
  {
    ...step(0, {
      units: { [NINJA]: { hp: [300, 0], knockedOut: true } },
      clips: {
        [NINJA]: ["KnockedOut", "KnockedOutIdle"],
        [ARCHER]: ["IdleActive", "Attack", "IdleFull"],
        ...Object.fromEntries(CRYSTALS.map((c) => [c, ["Defeated"]])),
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/Civ_Archer_Attack_Arrow.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Ninja_Element.mp3",
      ],
      flyouts: [`300 over ${NINJA}`],
    }),
    koCount: [0, 1],
  },
  [ARCHER],
);

async function endsInWin(board: Board): Promise<void> {
  await endsInVictory(
    board,
    "challenge503",
    {
      [NINJA]: "KnockedOut",
      [ARCHER]: "Cheer",
      ...Object.fromEntries(CRYSTALS.map((c) => [c, "Defeated"])),
    },
    NEXT_OR_BACK,
    nextBoard("challenge523", SUPER_PACK),
  );
}

describe("challenge503 Crystal Maze", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge503", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(NINJA_KILL));
      deepEqual(board.units(), [
        standing(NINJA, 300, 800, "IdleWeak"),
        standing(ARCHER, 800, 800, "IdleFull"),
        ...CRYSTALS.map((c) => standing(c, 3000, 3000, "IdleFull")),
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
    withBoard("challenge503", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          [ARCHER, "0,1"],
          [ARCHER, "1,1"],
          [ARCHER, "0,1"],
          [ARCHER, "0,2"],
          [ARCHER, "0,3"],
        ],
        "0,1",
      );
    }));

  it("wins: the archer walks row 3 to 6,3 and shoots the ninja", () =>
    withBoard(
      "challenge503",
      async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act(`${ARCHER} moves to 0,3`),
          moved(ARCHER, "0,3", 4),
        );
        deepEqual(
          await board.act(`${ARCHER} moves to 2,3`),
          moved(ARCHER, "2,3", 3, "0,3"),
        );
        deepEqual(
          await board.act(`${ARCHER} moves to 4,3`),
          moved(ARCHER, "4,3", 2, "2,3"),
        );
        deepEqual(
          await board.act(`${ARCHER} moves to 6,3`),
          moved(ARCHER, "6,3", 1, "4,3"),
        );
        deepEqual(await board.act(`${ARCHER} attacks ${NINJA}`), SHOOTS_NINJA);
        await endsInWin(board);
      },
      GAPS,
    ));

  // The search found no other way to win (see the top of expected.ts).
});
