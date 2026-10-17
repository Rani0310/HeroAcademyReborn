// Meet the Tribe 3/7, "Dwarf Go Boom": a witch and two crystals, with a
// typhoon on the dock, against six engineers at 12.5% and 25% and two
// crystals; knock out all six within 5 AP. See harness.ts for how the
// board is played and what each Step records, and expected.ts for what
// every challenge shares.
//
// Every win is the same: the typhoon, cast to the right of them all,
// sweeps the four engineers in columns 5 and 6 two squares left
// (re/README.md "The typhoon: a cast's push, and its sweep"), into the
// witch's reach and up against the two on column 3. In each of rows 1 and
// 3 the witch then knocks out the engineer now on column 3 and explodes its
// body (re/README.md "The witch's corpse explosion"), which takes the two
// beside it. The rows can come in any order, and both knockouts can come
// before either explosion.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  TEAM_KILL,
  TRIBE,
  WHEEL,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const WITCH = "witch@1,2";
// The DWF_Damage set's first variant (see DAMAGE in expected.ts).
const DWARF_DAMAGE = "sound/DWF_Damaged_01.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/** The two rows the typhoon brings into the witch's reach: the engineer she aims at in each, and the two its body's blast takes. */
const ROWS = {
  1: { aimed: "engineer@5,1", near: ["engineer@3,0", "engineer@6,1"] },
  3: { aimed: "engineer@5,3", near: ["engineer@3,4", "engineer@6,3"] },
};
type Row = keyof typeof ROWS;

/** The ending sends the crystals Cheer and Defeated, clips their puppet doesn't have - expected.ts's CRYSTALS_CANT_CELEBRATE, for this board's four. */
const CRYSTALS_CANT_CELEBRATE = [
  "Crystal@2,0 showed Cheer, which it has no clip for",
  "Crystal@2,4 showed Cheer, which it has no clip for",
  "Crystal@6,0 showed Defeated, which it has no clip for",
  "Crystal@6,4 showed Defeated, which it has no clip for",
];

/** Where the typhoon can go: any square right of the four it has to sweep left. */
const TYPHOON_SQUARES = [7, 8].flatMap((x) =>
  [0, 1, 2, 3, 4].map((y) => `${x},${y}`),
);

/**
 * The typhoon: no damage, but the four engineers in columns 5 and 6 slide
 * two squares left, each flinching with plain Damaged as it goes. The two
 * on column 3 have a crystal behind them, and the crystals never move. The
 * flinches' damage sound plays twice, the set holding the others off.
 */
const SWEEP: Step = step(4, {
  units: {
    "engineer@5,1": { at: ["5,1", "3,1"] },
    "engineer@5,3": { at: ["5,3", "3,3"] },
    "engineer@6,1": { at: ["6,1", "4,1"] },
    "engineer@6,3": { at: ["6,3", "4,3"] },
  },
  clips: {
    "engineer@5,1": ["Damaged", "IdleWeak"],
    "engineer@5,3": ["Damaged", "IdleWeak"],
    "engineer@6,1": ["Damaged", "IdleWeak"],
    "engineer@6,3": ["Damaged", "IdleWeak"],
  },
  sounds: [
    "sound/ORC_Horn_Pickup.mp3",
    "sound/ORC_Horn_Deploy.mp3",
    DWARF_DAMAGE,
    DWARF_DAMAGE,
  ],
});

/** The witch's bolt on `row`'s aimed-at engineer, swept to column 3: her 200 Power, as magic it doesn't resist, for its 200. */
function knocksOut(row: Row, ap: number, ko: number): Step {
  const { aimed } = ROWS[row];
  return {
    ...step(ap, {
      units: { [aimed]: { hp: [200, 0], knockedOut: true } },
      clips: {
        [WITCH]: ["IdleActive", "Attack", "IdleFull"],
        [aimed]: FALLS,
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/Orc_Witch_Attack.mp3",
        DWARF_DAMAGE,
        KO_PUNCH,
      ],
      flyouts: [`200 over ${aimed}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/**
 * The witch explodes `row`'s aimed-at engineer's body: it's stomped off the
 * board, and the blast - half her 200 Power off a body of ordinary max HP,
 * as magic - takes the 100 each of the two beside it has left. Her Ability
 * clip throws nothing.
 */
function explodes(row: Row, ap: number, ko: number): Step {
  const { aimed, near } = ROWS[row];
  return {
    ...step(ap, {
      units: {
        ...Object.fromEntries(
          near.map((u) => [u, { hp: [100, 0], knockedOut: true }]),
        ),
        [aimed]: { removed: true },
      },
      clips: {
        [WITCH]: ["IdleActive", "Ability", "IdleFull"],
        ...Object.fromEntries(near.map((u) => [u, FALLS])),
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/Orc_Witch_Corpse.mp3",
        DWARF_DAMAGE,
        KO_PUNCH,
        KO_PUNCH,
        "sound/KO_Player_Stomp.mp3",
      ],
      flyouts: near.map((u) => `100 over ${u}`),
    }),
    koCount: [ko, ko + 2],
  };
}

/** The last explosion, on `row`: the witch and her crystals cheer, the enemy's are beaten. */
function explodesLast(row: Row): Step {
  const last = explodes(row, 0, 4);
  return winning(
    {
      ...last,
      clips: {
        ...last.clips,
        "Crystal@6,0": ["Defeated"],
        "Crystal@6,4": ["Defeated"],
      },
    },
    [WITCH, "Crystal@2,0", "Crystal@2,4"],
  );
}

/**
 * However the board was won: the dock empty, the witch and her crystals
 * cheering, the enemy's crystals beaten, the two the first explosion took
 * down and the two the last one took still falling, and a card on to Clear
 * a Path (042).
 */
async function endsInWin(board: Board, last: Row): Promise<void> {
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  const first: Row = last === 1 ? 3 : 1;
  await endsInVictory(
    board,
    "challenge045",
    {
      [WITCH]: "Cheer",
      ...Object.fromEntries(ROWS[first].near.map((u) => [u, "KnockedOutIdle"])),
      ...Object.fromEntries(ROWS[last].near.map((u) => [u, "KnockedOut"])),
      "Crystal@2,0": "Cheer",
      "Crystal@2,4": "Cheer",
      "Crystal@6,0": "Defeated",
      "Crystal@6,4": "Defeated",
    },
    NEXT_OR_BACK,
    nextBoard("challenge042", TRIBE),
  );
}

describe("challenge045 Dwarf Go Boom", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge045", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing(WITCH, 800, 800, "IdleFull"),
        // healthFraction 0.125 and 0.25: IdleWeak.
        standing("engineer@3,0", 100, 800, "IdleWeak"),
        standing("engineer@3,4", 100, 800, "IdleWeak"),
        standing("engineer@5,1", 200, 800, "IdleWeak"),
        standing("engineer@5,3", 200, 800, "IdleWeak"),
        standing("engineer@6,1", 100, 800, "IdleWeak"),
        standing("engineer@6,3", 100, 800, "IdleWeak"),
        standing("Crystal@2,0", 9000, 9000, "IdleFull"),
        standing("Crystal@2,4", 9000, 9000, "IdleFull"),
        standing("Crystal@6,0", 9000, 9000, "IdleFull"),
        standing("Crystal@6,4", 9000, 9000, "IdleFull"),
      ]);
      deepEqual(board.game.rack, ["typhoon", null, null, null, null, null]);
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
    withBoard("challenge045", async (board) => {
      await board.tapNote();
      // Clear of the Power squares, which would ring as she lands.
      await runsOutOfActionPoints(
        board,
        [
          [WITCH, "1,1"],
          [WITCH, "0,1"],
          [WITCH, "0,0"],
          [WITCH, "1,0"],
          [WITCH, "1,1"],
        ],
        "2,1",
      );
    }));

  it("wins: the typhoon sweeps the engineers left, and in each row the witch knocks one out and explodes its body", () =>
    withBoard(
      "challenge045",
      async (board) => {
        await board.tapNote();
        deepEqual(await board.act("typhoon at 7,0"), SWEEP);
        deepEqual(
          await board.act(`${WITCH} attacks engineer@5,1`),
          knocksOut(1, 3, 0),
        );
        deepEqual(
          await board.act(`${WITCH} attacks engineer@5,1`),
          explodes(1, 2, 1),
        );
        deepEqual(
          await board.act(`${WITCH} attacks engineer@5,3`),
          knocksOut(3, 1, 3),
        );
        deepEqual(
          await board.act(`${WITCH} attacks engineer@5,3`),
          explodesLast(3),
        );
        await endsInWin(board, 3);
      },
      CRYSTALS_CANT_CELEBRATE,
    ));

  it("the typhoon sweeps the same from any square in columns 7 and 8, and the wheel takes it back", () =>
    withBoard("challenge045", async (board) => {
      await board.tapNote();
      for (const square of TYPHOON_SQUARES) {
        deepEqual(await board.act(`typhoon at ${square}`), SWEEP);
        deepEqual(await board.wheel(), {
          ...step(4, {
            units: {
              "engineer@5,1": { at: ["3,1", "5,1"] },
              "engineer@5,3": { at: ["3,3", "5,3"] },
              "engineer@6,1": { at: ["4,1", "6,1"] },
              "engineer@6,3": { at: ["4,3", "6,3"] },
            },
            sounds: [WHEEL],
          }),
          ap: [4, 5],
        });
        deepEqual(board.game.rack, ["typhoon", null, null, null, null, null]);
      }
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the same, row 3 first, with both knockouts before either explosion", () =>
      withBoard(
        "challenge045",
        async (board) => {
          await board.tapNote();
          deepEqual(await board.act("typhoon at 8,4"), SWEEP);
          deepEqual(
            await board.act(`${WITCH} attacks engineer@5,3`),
            knocksOut(3, 3, 0),
          );
          deepEqual(
            await board.act(`${WITCH} attacks engineer@5,1`),
            knocksOut(1, 2, 1),
          );
          deepEqual(
            await board.act(`${WITCH} attacks engineer@5,3`),
            explodes(3, 1, 2),
          );
          deepEqual(
            await board.act(`${WITCH} attacks engineer@5,1`),
            explodesLast(1),
          );
          await endsInWin(board, 1);
        },
        CRYSTALS_CANT_CELEBRATE,
      ));
  });
});
