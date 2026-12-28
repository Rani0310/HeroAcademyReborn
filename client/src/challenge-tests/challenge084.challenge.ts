// Meet the Council 4/7, "Firestorm": one archer on a Power square, with
// five infernos on the dock, against eleven wounded dark elves - impalers
// and void monks; knock out all eleven within 5 AP. See harness.ts for how
// the board is played and what each Step records, and expected.ts for what
// every Council challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  FIELD_LOOP,
  INFERNO_CAST,
  INFERNO_PICKED_UP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  TEAM_KILL,
  downed,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const IMPALER_DEATH = "sound/DE-Impaler_Death.mp3";
const VOIDMONK_DEATH = "sound/DE-VoidMonk_Death.mp3";
const STOMP = "sound/KO_Player_Stomp.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const SINGED: AnimName[] = ["DamagedMagic", "IdleWeak"];
const PLAYERS = ["archer@4,2"];

/**
 * An inferno going off: the same 350 of magic to everything in the 3x3
 * around `tile` that isn't the player's - 280 to a void monk, through its
 * Resist. They're all hit on the same frame, so the damage set plays once
 * (its minTimeBetweenPlays); then a punch for each knockout, and each
 * fallen unit's own death sound. A body an earlier one left in its 3x3
 * is `vaporized` (the inferno's <Vaporize/>): off the board, with the
 * stomp's thud as the hit lands.
 */
function inferno(
  ap: number,
  koCount: [number, number],
  units: Step["units"],
  clips: Step["clips"],
  deaths: string[],
  flyouts: string[],
  vaporized: string[] = [],
): Step {
  return {
    ...step(ap, {
      units: {
        ...units,
        ...Object.fromEntries(vaporized.map((u) => [u, { removed: true }])),
      },
      clips,
      sounds: [
        INFERNO_PICKED_UP,
        INFERNO_CAST,
        DAMAGE,
        ...deaths.map(() => KO_PUNCH),
        ...vaporized.map(() => STOMP),
        ...deaths,
      ],
      flyouts,
    }),
    koCount,
  };
}

/**
 * The archer's arrow at the void monk, from `hp[0]` to `hp[1]`: its 300
 * Power and the Power square's 100, through the void monk's 20% Defense -
 * 320.
 */
function arrow(
  ap: number,
  koCount: [number, number],
  hp: [number, number],
): Step {
  const falls = hp[1] === 0;
  return {
    ...step(ap, {
      units: {
        "voidmonk@7,2": falls ? { hp, knockedOut: true } : { hp },
      },
      clips: {
        "archer@4,2": ["IdleActive", "Attack", "IdleFull"],
        "voidmonk@7,2": falls ? FALLS : ["DamagedUpgrade", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/Civ_Archer_Attack_Arrow.mp3",
        DAMAGE,
        ...(falls ? [KO_PUNCH, VOIDMONK_DEATH] : []),
      ],
      flyouts: ["320 over voidmonk@7,2"],
    }),
    koCount,
  };
}

// --- Steps more than one winning line plays, from the same position

/** The first inferno, at 2,2: two at 200 fall, two at 400 are left on 50 and 120. */
const WEST_FIRST = inferno(
  4,
  [0, 2],
  {
    "impaler@1,1": { hp: [200, 0], knockedOut: true },
    "voidmonk@2,3": { hp: [200, 0], knockedOut: true },
    "impaler@3,1": { hp: [400, 50] },
    "voidmonk@3,2": { hp: [400, 120] },
  },
  {
    "impaler@1,1": FALLS,
    "voidmonk@2,3": FALLS,
    "impaler@3,1": SINGED,
    "voidmonk@3,2": SINGED,
  },
  [IMPALER_DEATH, VOIDMONK_DEATH],
  [
    "200 over impaler@1,1",
    "200 over voidmonk@2,3",
    "350 over impaler@3,1",
    "280 over voidmonk@3,2",
  ],
);

/**
 * The second, on the archer's own square at 4,2, which it doesn't touch:
 * it finishes the two the first left and singes three more.
 */
const MIDDLE_SECOND = inferno(
  3,
  [2, 4],
  {
    "impaler@3,1": { hp: [50, 0], knockedOut: true },
    "voidmonk@3,2": { hp: [120, 0], knockedOut: true },
    "impaler@4,3": { hp: [400, 50] },
    "impaler@5,2": { hp: [400, 50] },
    "voidmonk@5,3": { hp: [400, 120] },
  },
  {
    "impaler@3,1": FALLS,
    "voidmonk@3,2": FALLS,
    "impaler@4,3": SINGED,
    "impaler@5,2": SINGED,
    "voidmonk@5,3": SINGED,
  },
  [IMPALER_DEATH, VOIDMONK_DEATH],
  [
    "50 over impaler@3,1",
    "120 over voidmonk@3,2",
    "350 over impaler@4,3",
    "350 over impaler@5,2",
    "280 over voidmonk@5,3",
  ],
);

/** An inferno at 4,2 first: five singed, nobody down yet. */
const MIDDLE_FIRST = inferno(
  4,
  [0, 0],
  {
    "impaler@3,1": { hp: [400, 50] },
    "voidmonk@3,2": { hp: [400, 120] },
    "impaler@4,3": { hp: [400, 50] },
    "impaler@5,2": { hp: [400, 50] },
    "voidmonk@5,3": { hp: [400, 120] },
  },
  {
    "impaler@3,1": SINGED,
    "voidmonk@3,2": SINGED,
    "impaler@4,3": SINGED,
    "impaler@5,2": SINGED,
    "voidmonk@5,3": SINGED,
  },
  [],
  [
    "350 over impaler@3,1",
    "280 over voidmonk@3,2",
    "350 over impaler@4,3",
    "350 over impaler@5,2",
    "280 over voidmonk@5,3",
  ],
);

/**
 * At 4,3 after infernos at 2,2 and 4,2: the four the second singed fall,
 * and the void monk's body it left at 3,2 is vaporized.
 */
const AT_4_3 = inferno(
  2,
  [4, 8],
  {
    "impaler@4,3": { hp: [50, 0], knockedOut: true },
    "voidmonk@4,4": { hp: [200, 0], knockedOut: true },
    "impaler@5,2": { hp: [50, 0], knockedOut: true },
    "voidmonk@5,3": { hp: [120, 0], knockedOut: true },
  },
  {
    "impaler@4,3": FALLS,
    "voidmonk@4,4": FALLS,
    "impaler@5,2": FALLS,
    "voidmonk@5,3": FALLS,
  },
  [IMPALER_DEATH, IMPALER_DEATH, VOIDMONK_DEATH, VOIDMONK_DEATH],
  [
    "50 over impaler@4,3",
    "200 over voidmonk@4,4",
    "50 over impaler@5,2",
    "120 over voidmonk@5,3",
  ],
  ["voidmonk@3,2"],
);

/**
 * At 5,3 instead of 4,3, once the 4,2 inferno has singed the middle: the
 * same four fall, and impaler@6,3 with them.
 */
function atFiveThree(ap: number, koCount: [number, number]): Step {
  return inferno(
    ap,
    koCount,
    {
      "impaler@4,3": { hp: [50, 0], knockedOut: true },
      "voidmonk@4,4": { hp: [200, 0], knockedOut: true },
      "impaler@5,2": { hp: [50, 0], knockedOut: true },
      "voidmonk@5,3": { hp: [120, 0], knockedOut: true },
      "impaler@6,3": { hp: [200, 0], knockedOut: true },
    },
    {
      "impaler@4,3": FALLS,
      "voidmonk@4,4": FALLS,
      "impaler@5,2": FALLS,
      "voidmonk@5,3": FALLS,
      "impaler@6,3": FALLS,
    },
    [
      IMPALER_DEATH,
      IMPALER_DEATH,
      IMPALER_DEATH,
      VOIDMONK_DEATH,
      VOIDMONK_DEATH,
    ],
    [
      "50 over impaler@4,3",
      "200 over voidmonk@4,4",
      "50 over impaler@5,2",
      "120 over voidmonk@5,3",
      "200 over impaler@6,3",
    ],
  );
}

/**
 * At 7,3 with the east untouched: the two impalers at 200 fall, and the
 * void monk at 600 is left on 320.
 */
function eastBurns(ap: number, koCount: [number, number]): Step {
  return inferno(
    ap,
    koCount,
    {
      "impaler@6,3": { hp: [200, 0], knockedOut: true },
      "voidmonk@7,2": { hp: [600, 320] },
      "impaler@8,4": { hp: [200, 0], knockedOut: true },
    },
    {
      "impaler@6,3": FALLS,
      "voidmonk@7,2": SINGED,
      "impaler@8,4": FALLS,
    },
    [IMPALER_DEATH, IMPALER_DEATH],
    ["200 over impaler@6,3", "280 over voidmonk@7,2", "200 over impaler@8,4"],
  );
}

/**
 * The last inferno, at 7,3 or 8,3, after one at 5,3 took impaler@6,3 and
 * the arrow left the void monk on 280: both in the blast fall. At 7,3 the
 * impaler's body at 6,3 is in it too, and `vaporized`.
 */
function eastLastTwo(vaporized: string[]): Step {
  return winning(
    inferno(
      0,
      [9, 11],
      {
        "voidmonk@7,2": { hp: [280, 0], knockedOut: true },
        "impaler@8,4": { hp: [200, 0], knockedOut: true },
      },
      { "voidmonk@7,2": FALLS, "impaler@8,4": FALLS },
      [IMPALER_DEATH, VOIDMONK_DEATH],
      ["280 over voidmonk@7,2", "200 over impaler@8,4"],
      vaporized,
    ),
    PLAYERS,
  );
}

/**
 * However the board was won: one inferno is left on the dock, unused, and
 * the archer cheers over all eleven but the `vaporized`, the `falling` ones
 * still going down when it starts (see downed()); the card goes on to
 * Switcheroo (085).
 */
async function endsInWin(
  board: Board,
  vaporized: string[],
  falling: string[] = [],
): Promise<void> {
  deepEqual(board.game.rack, [null, null, null, null, "inferno", null]);
  await endsInVictory(
    board,
    "challenge084",
    {
      "archer@4,2": "Cheer",
      ...downed(
        [
          "impaler@1,1",
          "voidmonk@2,3",
          "impaler@3,1",
          "voidmonk@3,2",
          "impaler@4,3",
          "voidmonk@4,4",
          "impaler@5,2",
          "voidmonk@5,3",
          "impaler@6,3",
          "voidmonk@7,2",
          "impaler@8,4",
        ].filter((u) => !vaporized.includes(u)),
        falling,
      ),
    },
    NEXT_OR_BACK,
    nextBoard("challenge085"),
  );
}

describe("challenge084 Firestorm", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge084", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("archer@4,2", 800, 800, "IdleFull"),
        standing("impaler@1,1", 200, 800, "IdleWeak"),
        standing("voidmonk@2,3", 200, 800, "IdleWeak"),
        standing("impaler@3,1", 400, 800, "IdleWeak"),
        standing("voidmonk@3,2", 400, 800, "IdleWeak"),
        standing("impaler@4,3", 400, 800, "IdleWeak"),
        standing("voidmonk@4,4", 200, 800, "IdleWeak"),
        standing("impaler@5,2", 400, 800, "IdleWeak"),
        standing("voidmonk@5,3", 400, 800, "IdleWeak"),
        standing("impaler@6,3", 200, 800, "IdleWeak"),
        standing("voidmonk@7,2", 600, 800, "Idle"),
        standing("impaler@8,4", 200, 800, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "inferno",
        "inferno",
        "inferno",
        "inferno",
        "inferno",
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
    withBoard("challenge084", async (board) => {
      await board.tapNote();
      // The archer is the only one to move: off its Power square and
      // along the top edge.
      await runsOutOfActionPoints(
        board,
        [
          ["archer@4,2", "4,1"],
          ["archer@4,2", "4,0"],
          ["archer@4,2", "5,0"],
          ["archer@4,2", "6,0"],
          ["archer@4,2", "7,0"],
        ],
        "6,1",
      );
    }));

  it("wins: four infernos burn through ten of them, and the archer finishes the last", () =>
    withBoard("challenge084", async (board) => {
      await board.tapNote();
      deepEqual(await board.act("inferno at 2,2"), WEST_FIRST);
      deepEqual(await board.act("inferno at 4,2"), MIDDLE_SECOND);
      deepEqual(await board.act("inferno at 4,3"), AT_4_3);
      deepEqual(await board.act("inferno at 7,3"), eastBurns(1, [8, 10]));
      deepEqual(
        await board.act("archer@4,2 attacks voidmonk@7,2"),
        winning(arrow(0, [10, 11], [320, 0]), PLAYERS),
      );
      await endsInWin(board, ["voidmonk@3,2"], ["voidmonk@7,2"]);
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the archer before the last inferno: the arrow softens the void monk, and the inferno at 7,3 takes all three", () =>
      withBoard("challenge084", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("inferno at 2,2"), WEST_FIRST);
        deepEqual(await board.act("inferno at 4,2"), MIDDLE_SECOND);
        deepEqual(await board.act("inferno at 4,3"), AT_4_3);
        deepEqual(
          await board.act("archer@4,2 attacks voidmonk@7,2"),
          arrow(1, [8, 8], [600, 280]),
        );
        deepEqual(
          await board.act("inferno at 7,3"),
          winning(
            inferno(
              0,
              [8, 11],
              {
                "impaler@6,3": { hp: [200, 0], knockedOut: true },
                "voidmonk@7,2": { hp: [280, 0], knockedOut: true },
                "impaler@8,4": { hp: [200, 0], knockedOut: true },
              },
              {
                "impaler@6,3": FALLS,
                "voidmonk@7,2": FALLS,
                "impaler@8,4": FALLS,
              },
              [IMPALER_DEATH, IMPALER_DEATH, VOIDMONK_DEATH],
              [
                "200 over impaler@6,3",
                "280 over voidmonk@7,2",
                "200 over impaler@8,4",
              ],
            ),
            PLAYERS,
          ),
        );
        await endsInWin(board, ["voidmonk@3,2"]);
      }));

    it("the third inferno at 5,3, taking impaler@6,3 too, then the arrow and an inferno at 7,3", () =>
      withBoard("challenge084", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("inferno at 2,2"), WEST_FIRST);
        deepEqual(await board.act("inferno at 4,2"), MIDDLE_SECOND);
        deepEqual(await board.act("inferno at 5,3"), atFiveThree(2, [4, 9]));
        deepEqual(
          await board.act("archer@4,2 attacks voidmonk@7,2"),
          arrow(1, [9, 9], [600, 280]),
        );
        deepEqual(
          await board.act("inferno at 7,3"),
          eastLastTwo(["impaler@6,3"]),
        );
        await endsInWin(board, ["impaler@6,3"]);
      }));

    it("the same, the last inferno at 8,3: the void monk and impaler@8,4 are still both in the blast", () =>
      withBoard("challenge084", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("inferno at 2,2"), WEST_FIRST);
        deepEqual(await board.act("inferno at 4,2"), MIDDLE_SECOND);
        deepEqual(await board.act("inferno at 5,3"), atFiveThree(2, [4, 9]));
        deepEqual(
          await board.act("archer@4,2 attacks voidmonk@7,2"),
          arrow(1, [9, 9], [600, 280]),
        );
        // 8,3's 3x3 stops short of impaler@6,3's body.
        deepEqual(await board.act("inferno at 8,3"), eastLastTwo([]));
        await endsInWin(board, []);
      }));

    it("the inferno at 2,2 last: the middle and east burn first, and the arrow finishes the void monk on the way", () =>
      withBoard("challenge084", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("inferno at 4,2"), MIDDLE_FIRST);
        // voidmonk@3,2 is in this one's 3x3 too; impaler@3,1 isn't.
        deepEqual(
          await board.act("inferno at 4,3"),
          inferno(
            3,
            [0, 5],
            {
              "voidmonk@3,2": { hp: [120, 0], knockedOut: true },
              "impaler@4,3": { hp: [50, 0], knockedOut: true },
              "voidmonk@4,4": { hp: [200, 0], knockedOut: true },
              "impaler@5,2": { hp: [50, 0], knockedOut: true },
              "voidmonk@5,3": { hp: [120, 0], knockedOut: true },
            },
            {
              "voidmonk@3,2": FALLS,
              "impaler@4,3": FALLS,
              "voidmonk@4,4": FALLS,
              "impaler@5,2": FALLS,
              "voidmonk@5,3": FALLS,
            },
            [
              IMPALER_DEATH,
              IMPALER_DEATH,
              VOIDMONK_DEATH,
              VOIDMONK_DEATH,
              VOIDMONK_DEATH,
            ],
            [
              "120 over voidmonk@3,2",
              "50 over impaler@4,3",
              "200 over voidmonk@4,4",
              "50 over impaler@5,2",
              "120 over voidmonk@5,3",
            ],
          ),
        );
        deepEqual(await board.act("inferno at 7,3"), eastBurns(2, [5, 7]));
        deepEqual(
          await board.act("archer@4,2 attacks voidmonk@7,2"),
          arrow(1, [7, 8], [320, 0]),
        );
        deepEqual(
          await board.act("inferno at 2,2"),
          winning(
            inferno(
              0,
              [8, 11],
              {
                "impaler@1,1": { hp: [200, 0], knockedOut: true },
                "voidmonk@2,3": { hp: [200, 0], knockedOut: true },
                "impaler@3,1": { hp: [50, 0], knockedOut: true },
              },
              {
                "impaler@1,1": FALLS,
                "voidmonk@2,3": FALLS,
                "impaler@3,1": FALLS,
              },
              [IMPALER_DEATH, IMPALER_DEATH, VOIDMONK_DEATH],
              [
                "200 over impaler@1,1",
                "200 over voidmonk@2,3",
                "50 over impaler@3,1",
              ],
              // The void monk the inferno at 4,3 left at 3,2.
              ["voidmonk@3,2"],
            ),
            PLAYERS,
          ),
        );
        await endsInWin(board, ["voidmonk@3,2"]);
      }));

    it("the inferno at 2,2 last, after one at 5,3: the inferno at 7,3 only has the void monk and impaler@8,4 left", () =>
      withBoard("challenge084", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("inferno at 4,2"), MIDDLE_FIRST);
        deepEqual(await board.act("inferno at 5,3"), atFiveThree(3, [0, 5]));
        deepEqual(
          await board.act("inferno at 7,3"),
          inferno(
            2,
            [5, 6],
            {
              "voidmonk@7,2": { hp: [600, 320] },
              "impaler@8,4": { hp: [200, 0], knockedOut: true },
            },
            { "voidmonk@7,2": SINGED, "impaler@8,4": FALLS },
            [IMPALER_DEATH],
            ["280 over voidmonk@7,2", "200 over impaler@8,4"],
            // The impaler the inferno at 5,3 left at 6,3.
            ["impaler@6,3"],
          ),
        );
        deepEqual(
          await board.act("archer@4,2 attacks voidmonk@7,2"),
          arrow(1, [6, 7], [320, 0]),
        );
        // This time voidmonk@3,2 is still standing, on 120, for it.
        deepEqual(
          await board.act("inferno at 2,2"),
          winning(
            inferno(
              0,
              [7, 11],
              {
                "impaler@1,1": { hp: [200, 0], knockedOut: true },
                "voidmonk@2,3": { hp: [200, 0], knockedOut: true },
                "impaler@3,1": { hp: [50, 0], knockedOut: true },
                "voidmonk@3,2": { hp: [120, 0], knockedOut: true },
              },
              {
                "impaler@1,1": FALLS,
                "voidmonk@2,3": FALLS,
                "impaler@3,1": FALLS,
                "voidmonk@3,2": FALLS,
              },
              [IMPALER_DEATH, IMPALER_DEATH, VOIDMONK_DEATH, VOIDMONK_DEATH],
              [
                "200 over impaler@1,1",
                "200 over voidmonk@2,3",
                "50 over impaler@3,1",
                "120 over voidmonk@3,2",
              ],
            ),
            PLAYERS,
          ),
        );
        await endsInWin(board, ["impaler@6,3"]);
      }));
  });
});
