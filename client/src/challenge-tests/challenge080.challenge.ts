// Meet the Council 3/7, "Warrior Bash": two archers, two wizards and two
// knights, with a weapon and an inferno on the dock, against three orc
// warriors at 80%; knock out all three within 5 AP. See harness.ts for
// how the board is played and what each Step records, and expected.ts for
// what every Council challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import {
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

// The ORC_Damage set's first variant (see DAMAGE in expected.ts).
const ORC_DAMAGE = "sound/ORC_Damaged_01.mp3";
const KNIGHT_ATTACK = "sound/Civ_Knight_Attack.mp3";
const WARRIOR_KO = "sound/ORC_Warrior_KO.mp3";

/**
 * Every other way to win the search found (3, beyond the win test's;
 * see winsBy in expected.ts), each played in full by a test of its own.
 */
const OTHER_WINS: string[][] = [
  // The win test's five actions, the inferno going off before the
  // wizard's attack.
  [
    "archer@0,1 attacks warrior@2,1",
    "knight@6,2 attacks warrior@5,2",
    "knight@3,4 attacks warrior@3,3",
    "inferno at 3,1",
    "wizard@4,0 attacks warrior@5,2",
  ],
  // The inferno at 3,2 instead: last, or second with the archer
  // shooting last.
  [
    "archer@0,1 attacks warrior@2,1",
    "knight@6,2 attacks warrior@5,2",
    "knight@3,4 attacks warrior@3,3",
    "wizard@4,0 attacks warrior@5,2",
    "inferno at 3,2",
  ],
  [
    "knight@6,2 attacks warrior@5,2",
    "inferno at 3,2",
    "knight@3,4 attacks warrior@3,3",
    "wizard@4,0 attacks warrior@5,2",
    "archer@0,1 attacks warrior@2,1",
  ],
];

describe("challenge080 Warrior Bash", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge080", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("archer@0,1", 800, 800, "IdleFull"),
        standing("archer@6,4", 800, 800, "IdleFull"),
        standing("wizard@1,3", 800, 800, "IdleFull"),
        standing("wizard@4,0", 800, 800, "IdleFull"),
        standing("knight@6,2", 1000, 1000, "IdleFull"),
        standing("knight@3,4", 1000, 1000, "IdleFull"),
        standing("warrior@3,3", 640, 800, "Idle"),
        standing("warrior@5,2", 640, 800, "Idle"),
        standing("warrior@2,1", 640, 800, "Idle"),
      ]);
      deepEqual(board.game.rack, ["weapon", "inferno", null, null, null, null]);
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
    withBoard("challenge080", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["archer@0,1", "0,0"],
          ["archer@6,4", "7,4"],
          ["wizard@1,3", "1,4"],
          ["wizard@4,0", "5,0"],
          ["knight@3,4", "2,4"],
        ],
        "4,4",
      );
    }));

  it("wins: arrow, two knight bashes and a chain soften them up, and an inferno takes all three", () =>
    withBoard("challenge080", async (board) => {
      await board.tapNote();
      // 300 Power through the warrior's 20% Defense.
      deepEqual(
        await board.act("archer@0,1 attacks warrior@2,1"),
        step(4, {
          units: { "warrior@2,1": { hp: [640, 400] } },
          clips: {
            "archer@0,1": ["IdleActive", "Attack", "IdleFull"],
            "warrior@2,1": ["DamagedUpgrade", "IdleWeak"],
          },
          sounds: [SELECT, "sound/Civ_Archer_Attack_Arrow.mp3", ORC_DAMAGE],
          flyouts: ["240 over warrior@2,1"],
        }),
      );
      // Knocked back onto the Power square at 4,2, which rings as it
      // lands.
      deepEqual(
        await board.act("knight@6,2 attacks warrior@5,2"),
        step(3, {
          units: { "warrior@5,2": { hp: [640, 480], at: ["5,2", "4,2"] } },
          clips: {
            "knight@6,2": ["IdleActive", "Attack", "IdleFull"],
            "warrior@5,2": ["DamagedUpgrade", "Idle"],
          },
          sounds: [
            SELECT,
            KNIGHT_ATTACK,
            "sound/Game_Land_Sword.mp3",
            ORC_DAMAGE,
          ],
          flyouts: ["160 over warrior@5,2"],
        }),
      );
      deepEqual(
        await board.act("knight@3,4 attacks warrior@3,3"),
        step(2, {
          units: { "warrior@3,3": { hp: [640, 480], at: ["3,3", "3,2"] } },
          clips: {
            "knight@3,4": ["IdleActive", "Attack", "IdleFull"],
            "warrior@3,3": ["DamagedUpgrade", "Idle"],
          },
          sounds: [SELECT, KNIGHT_ATTACK, ORC_DAMAGE],
          flyouts: ["160 over warrior@3,3"],
        }),
      );
      // The chain re/README.md's damage notes saw in the original: 200,
      // then 150 and 110 as it hops.
      deepEqual(
        await board.act("wizard@4,0 attacks warrior@5,2"),
        step(1, {
          units: {
            "warrior@3,3": { hp: [480, 330] },
            "warrior@5,2": { hp: [480, 280] },
            "warrior@2,1": { hp: [400, 290] },
          },
          clips: {
            "wizard@4,0": ["IdleActive", "Attack", "IdleFull"],
            "warrior@3,3": ["DamagedMagic", "IdleWeak"],
            "warrior@5,2": ["DamagedMagic", "IdleWeak"],
            "warrior@2,1": ["DamagedMagic", "IdleWeak"],
          },
          sounds: [
            SELECT,
            "sound/Civ_Wizard_Attack.mp3",
            ORC_DAMAGE,
            ORC_DAMAGE,
            ORC_DAMAGE,
          ],
          flyouts: [
            "200 over warrior@5,2",
            "150 over warrior@3,3",
            "110 over warrior@2,1",
          ],
        }),
      );
      // All three stand in the blast now. They're hit on the same frame,
      // so the damage set plays once (its minTimeBetweenPlays).
      deepEqual(await board.act("inferno at 3,1"), {
        ...step(0, {
          units: {
            "warrior@3,3": { hp: [330, 0], knockedOut: true },
            "warrior@5,2": { hp: [280, 0], knockedOut: true },
            "warrior@2,1": { hp: [290, 0], knockedOut: true },
          },
          clips: {
            "archer@0,1": ["Cheer"],
            "archer@6,4": ["Cheer"],
            "wizard@1,3": ["Cheer"],
            "wizard@4,0": ["Cheer"],
            "knight@6,2": ["Cheer"],
            "knight@3,4": ["Cheer"],
            "warrior@3,3": ["KnockedOut", "KnockedOutIdle"],
            "warrior@5,2": ["KnockedOut", "KnockedOutIdle"],
            "warrior@2,1": ["KnockedOut", "KnockedOutIdle"],
          },
          sounds: [
            INFERNO_PICKED_UP,
            INFERNO_CAST,
            ORC_DAMAGE,
            KO_PUNCH,
            KO_PUNCH,
            KO_PUNCH,
            WARRIOR_KO,
            WARRIOR_KO,
            WARRIOR_KO,
            WIN_THEME,
          ],
          flyouts: [
            "330 over warrior@3,3",
            "280 over warrior@5,2",
            "290 over warrior@2,1",
          ],
        }),
        koCount: [0, 3],
        gameOver: "victory",
      });
      deepEqual(board.game.rack, ["weapon", null, null, null, null, null]);
      await endsInVictory(
        board,
        "challenge080",
        {
          "archer@0,1": "Cheer",
          "archer@6,4": "Cheer",
          "wizard@1,3": "Cheer",
          "wizard@4,0": "Cheer",
          "knight@6,2": "Cheer",
          "knight@3,4": "Cheer",
          "warrior@3,3": "KnockedOutIdle",
          "warrior@5,2": "KnockedOutIdle",
          "warrior@2,1": "KnockedOutIdle",
        },
        NEXT_OR_BACK,
        nextBoard("challenge084"),
      );
    }));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.join(" → "), () =>
        withBoard("challenge080", (board) =>
          winsBy(board, "challenge080", line),
        ),
      );
    }
  });
});
