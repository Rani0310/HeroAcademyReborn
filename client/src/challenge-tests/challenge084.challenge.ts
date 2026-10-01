// Meet the Council 4/7, "Firestorm": one archer on a Power square, with
// five infernos on the dock, against eleven wounded dark elves - impalers
// and void monks; knock out all eleven within 5 AP. See harness.ts for how
// the board is played and what each Step records, and expected.ts for what
// every Council challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  INFERNO_CAST,
  INFERNO_PICKED_UP,
  KO_PUNCH,
  NEXT_OR_BACK,
  SELECT,
  TEAM_KILL,
  WIN_THEME,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winsBy,
} from "./expected.js";

const IMPALER_DEATH = "sound/DE-Impaler_Death.mp3";
const VOIDMONK_DEATH = "sound/DE-VoidMonk_Death.mp3";

/**
 * An inferno going off: the same 350 of magic to everything in the 3x3
 * around `tile` that isn't the player's - 280 to a void monk, through its
 * Resist. They're all hit on the same frame, so the damage set plays once
 * (its minTimeBetweenPlays); then a punch for each knockout, and each
 * fallen unit's own death sound.
 */
function inferno(
  ap: number,
  koCount: [number, number],
  units: Step["units"],
  clips: Step["clips"],
  deaths: string[],
  flyouts: string[],
): Step {
  return {
    ...step(ap, {
      units,
      clips,
      sounds: [
        INFERNO_PICKED_UP,
        INFERNO_CAST,
        DAMAGE,
        ...deaths.map(() => KO_PUNCH),
        ...deaths,
      ],
      flyouts,
    }),
    koCount,
  };
}

const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const SINGED: AnimName[] = ["DamagedMagic", "IdleWeak"];

/**
 * Every other way to win the search found (5, beyond the win test's;
 * see winsBy in expected.ts), each played in full by a test of its own.
 */
const OTHER_WINS: string[][] = [
  // The win test's five actions, the archer shooting before the last
  // inferno, or the inferno at 2,2 going last.
  [
    "inferno at 2,2",
    "inferno at 4,2",
    "inferno at 4,3",
    "archer@4,2 attacks voidmonk@7,2",
    "inferno at 7,3",
  ],
  [
    "inferno at 4,2",
    "inferno at 4,3",
    "inferno at 7,3",
    "archer@4,2 attacks voidmonk@7,2",
    "inferno at 2,2",
  ],
  // An inferno at 5,3 rather than 4,3.
  [
    "inferno at 2,2",
    "inferno at 4,2",
    "inferno at 5,3",
    "archer@4,2 attacks voidmonk@7,2",
    "inferno at 7,3",
  ],
  [
    "inferno at 4,2",
    "inferno at 5,3",
    "inferno at 7,3",
    "archer@4,2 attacks voidmonk@7,2",
    "inferno at 2,2",
  ],
  // Infernos at 5,3 and 8,3 rather than 4,3 and 7,3.
  [
    "inferno at 2,2",
    "inferno at 4,2",
    "inferno at 5,3",
    "archer@4,2 attacks voidmonk@7,2",
    "inferno at 8,3",
  ],
];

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
      deepEqual(board.sounds(), []);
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
      deepEqual(
        await board.act("inferno at 2,2"),
        inferno(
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
        ),
      );
      // On the archer's own square, which it doesn't touch.
      deepEqual(
        await board.act("inferno at 4,2"),
        inferno(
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
        ),
      );
      deepEqual(
        await board.act("inferno at 4,3"),
        inferno(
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
        ),
      );
      deepEqual(
        await board.act("inferno at 7,3"),
        inferno(
          1,
          [8, 10],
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
          [
            "200 over impaler@6,3",
            "280 over voidmonk@7,2",
            "200 over impaler@8,4",
          ],
        ),
      );
      // One inferno left on the dock, unused.
      deepEqual(board.game.rack, [null, null, null, null, "inferno", null]);
      deepEqual(await board.act("archer@4,2 attacks voidmonk@7,2"), {
        ...step(0, {
          units: { "voidmonk@7,2": { hp: [320, 0], knockedOut: true } },
          clips: {
            "archer@4,2": ["IdleActive", "Attack", "IdleFull", "Cheer"],
            "voidmonk@7,2": FALLS,
          },
          sounds: [
            SELECT,
            "sound/Civ_Archer_Attack_Arrow.mp3",
            DAMAGE,
            KO_PUNCH,
            VOIDMONK_DEATH,
            WIN_THEME,
          ],
          flyouts: ["320 over voidmonk@7,2"],
        }),
        koCount: [10, 11],
        gameOver: "victory",
      });
      await endsInVictory(
        board,
        "challenge084",
        {
          "archer@4,2": "Cheer",
          "impaler@1,1": "KnockedOutIdle",
          "voidmonk@2,3": "KnockedOutIdle",
          "impaler@3,1": "KnockedOutIdle",
          "voidmonk@3,2": "KnockedOutIdle",
          "impaler@4,3": "KnockedOutIdle",
          "voidmonk@4,4": "KnockedOutIdle",
          "impaler@5,2": "KnockedOutIdle",
          "voidmonk@5,3": "KnockedOutIdle",
          "impaler@6,3": "KnockedOutIdle",
          "voidmonk@7,2": "KnockedOutIdle",
          "impaler@8,4": "KnockedOutIdle",
        },
        NEXT_OR_BACK,
        nextBoard("challenge085"),
      );
    }));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.join(" → "), () =>
        withBoard("challenge084", (board) =>
          winsBy(board, "challenge084", line),
        ),
      );
    }
  });
});
