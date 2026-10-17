// Meet the Council 3/7, "Warrior Bash": two archers, two wizards and two
// knights, with a weapon and an inferno on the dock, against three orc
// warriors at 80%; knock out all three within 5 AP. See harness.ts for
// how the board is played and what each Step records, and expected.ts for
// what every Council challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  FIELD_LOOP,
  INFERNO_CAST,
  INFERNO_PICKED_UP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  TEAM_KILL,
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

// The ORC_Damage set's first variant (see DAMAGE in expected.ts).
const ORC_DAMAGE = "sound/ORC_Damaged_01.mp3";
const ARCHER_ATTACK = "sound/Civ_Archer_Attack_Arrow.mp3";
const KNIGHT_ATTACK = "sound/Civ_Knight_Attack.mp3";
const WIZARD_ATTACK = "sound/Civ_Wizard_Attack.mp3";
const WARRIOR_KO = "sound/ORC_Warrior_KO.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];

// --- Steps more than one winning line plays, from the same position

/** The archer's opening arrow: 300 Power through the warrior's 20% Defense. */
const ARCHER_OPENS = step(4, {
  units: { "warrior@2,1": { hp: [640, 400] } },
  clips: {
    "archer@0,1": ATTACKS,
    "warrior@2,1": ["DamagedUpgrade", "IdleWeak"],
  },
  sounds: [SELECT, PONDER, ARCHER_ATTACK, ORC_DAMAGE],
  flyouts: ["240 over warrior@2,1"],
});

/**
 * knight@6,2's bash on the untouched warrior@5,2, whenever it comes: 200
 * Power through 20% Defense, knocking it back onto the Power square at
 * 4,2, which rings as the hit lands and it slides on: its chime 0.05s
 * after the warrior's grunt.
 */
function bashOntoPowerSquare(ap: number): Step {
  return step(ap, {
    units: { "warrior@5,2": { hp: [640, 480], at: ["5,2", "4,2"] } },
    clips: {
      "knight@6,2": ATTACKS,
      "warrior@5,2": ["DamagedUpgrade", "Idle"],
    },
    sounds: [
      SELECT,
      PONDER,
      KNIGHT_ATTACK,
      ORC_DAMAGE,
      "sound/Game_Land_Sword.mp3",
    ],
    flyouts: ["160 over warrior@5,2"],
  });
}

/** knight@3,4's bash on the untouched warrior@3,3, knocking it back to 3,2. */
const SECOND_BASH = step(2, {
  units: { "warrior@3,3": { hp: [640, 480], at: ["3,3", "3,2"] } },
  clips: {
    "knight@3,4": ATTACKS,
    "warrior@3,3": ["DamagedUpgrade", "Idle"],
  },
  sounds: [SELECT, PONDER, KNIGHT_ATTACK, ORC_DAMAGE],
  flyouts: ["160 over warrior@3,3"],
});

/**
 * The wizard's chain after the arrow and both bashes: the chain
 * re/README.md's damage notes saw in the original, 200, then 150 and 110
 * as it hops.
 */
const CHAIN = step(1, {
  units: {
    "warrior@3,3": { hp: [480, 330] },
    "warrior@5,2": { hp: [480, 280] },
    "warrior@2,1": { hp: [400, 290] },
  },
  clips: {
    "wizard@4,0": ATTACKS,
    "warrior@3,3": ["DamagedMagic", "IdleWeak"],
    "warrior@5,2": ["DamagedMagic", "IdleWeak"],
    "warrior@2,1": ["DamagedMagic", "IdleWeak"],
  },
  sounds: [SELECT, PONDER, WIZARD_ATTACK, ORC_DAMAGE, ORC_DAMAGE, ORC_DAMAGE],
  flyouts: [
    "200 over warrior@5,2",
    "150 over warrior@3,3",
    "110 over warrior@2,1",
  ],
});

/** Every one of the player's units, cheering the win. */
const CHEERS: Step["clips"] = {
  "archer@0,1": ["Cheer"],
  "archer@6,4": ["Cheer"],
  "wizard@1,3": ["Cheer"],
  "wizard@4,0": ["Cheer"],
  "knight@6,2": ["Cheer"],
  "knight@3,4": ["Cheer"],
};

/**
 * The inferno after the chain: all three stand in the blast, whether it
 * lands at 3,1 or on warrior@3,3's square at 3,2. Its 350 Power is more
 * than any of them has left. They're hit on the same frame, so the damage
 * set plays once (its minTimeBetweenPlays).
 */
const INFERNO_FINISHES: Step = {
  ...step(0, {
    units: {
      "warrior@3,3": { hp: [330, 0], knockedOut: true },
      "warrior@5,2": { hp: [280, 0], knockedOut: true },
      "warrior@2,1": { hp: [290, 0], knockedOut: true },
    },
    clips: {
      ...CHEERS,
      "warrior@3,3": FALLS,
      "warrior@5,2": FALLS,
      "warrior@2,1": FALLS,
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
};

/**
 * However the board was won: the inferno's gone from the dock, the weapon
 * never used, and the ending is the same - every unit of the player's
 * cheering over three fallen warriors, the `falling` ones still going
 * down when it starts (see downed()), and a card on to Firestorm (084).
 */
async function endsInWin(board: Board, falling: string[] = []): Promise<void> {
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
      ...downed(["warrior@3,3", "warrior@5,2", "warrior@2,1"], falling),
    },
    NEXT_OR_BACK,
    nextBoard("challenge084"),
  );
}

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
      deepEqual(
        await board.act("archer@0,1 attacks warrior@2,1"),
        ARCHER_OPENS,
      );
      deepEqual(
        await board.act("knight@6,2 attacks warrior@5,2"),
        bashOntoPowerSquare(3),
      );
      deepEqual(await board.act("knight@3,4 attacks warrior@3,3"), SECOND_BASH);
      deepEqual(await board.act("wizard@4,0 attacks warrior@5,2"), CHAIN);
      deepEqual(await board.act("inferno at 3,1"), INFERNO_FINISHES);
      await endsInWin(board);
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the inferno before the chain: it leaves all three low enough for the chain to finish", () =>
      withBoard("challenge080", async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("archer@0,1 attacks warrior@2,1"),
          ARCHER_OPENS,
        );
        deepEqual(
          await board.act("knight@6,2 attacks warrior@5,2"),
          bashOntoPowerSquare(3),
        );
        deepEqual(
          await board.act("knight@3,4 attacks warrior@3,3"),
          SECOND_BASH,
        );
        // The inferno's 350 Power is magic, which the warriors have no
        // Resist against, and a radius of 1 takes in the diagonals: all
        // three get the full 350.
        deepEqual(
          await board.act("inferno at 3,1"),
          step(1, {
            units: {
              "warrior@3,3": { hp: [480, 130] },
              "warrior@5,2": { hp: [480, 130] },
              "warrior@2,1": { hp: [400, 50] },
            },
            clips: {
              "warrior@3,3": ["DamagedMagic", "IdleWeak"],
              "warrior@5,2": ["DamagedMagic", "IdleWeak"],
              "warrior@2,1": ["DamagedMagic", "IdleWeak"],
            },
            sounds: [INFERNO_PICKED_UP, INFERNO_CAST, ORC_DAMAGE],
            flyouts: [
              "350 over warrior@3,3",
              "350 over warrior@5,2",
              "350 over warrior@2,1",
            ],
          }),
        );
        // The chain's 200, 150 and 110 are each more than its warrior has
        // left. Its hops land one after another, so each plays its damage
        // sound and its punch, and each warrior's KO cry comes a quarter
        // of a second into its fall (the KnockedOut clip's sound tag).
        deepEqual(await board.act("wizard@4,0 attacks warrior@5,2"), {
          ...step(0, {
            units: {
              "warrior@3,3": { hp: [130, 0], knockedOut: true },
              "warrior@5,2": { hp: [130, 0], knockedOut: true },
              "warrior@2,1": { hp: [50, 0], knockedOut: true },
            },
            clips: {
              ...CHEERS,
              "wizard@4,0": [...ATTACKS, "Cheer"],
              "warrior@3,3": FALLS,
              "warrior@5,2": FALLS,
              "warrior@2,1": FALLS,
            },
            sounds: [
              SELECT,
              PONDER,
              WIZARD_ATTACK,
              ORC_DAMAGE,
              KO_PUNCH,
              ORC_DAMAGE,
              KO_PUNCH,
              WARRIOR_KO,
              ORC_DAMAGE,
              KO_PUNCH,
              WARRIOR_KO,
              WARRIOR_KO,
              WIN_THEME,
              WIN_STING,
            ],
            flyouts: [
              "130 over warrior@5,2",
              "130 over warrior@3,3",
              "50 over warrior@2,1",
            ],
          }),
          koCount: [0, 3],
          gameOver: "victory",
        });
        await endsInWin(board, ["warrior@3,3", "warrior@5,2", "warrior@2,1"]);
      }));

    it("the inferno at 3,2 instead, on warrior@3,3's square: the same blast", () =>
      withBoard("challenge080", async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("archer@0,1 attacks warrior@2,1"),
          ARCHER_OPENS,
        );
        deepEqual(
          await board.act("knight@6,2 attacks warrior@5,2"),
          bashOntoPowerSquare(3),
        );
        deepEqual(
          await board.act("knight@3,4 attacks warrior@3,3"),
          SECOND_BASH,
        );
        deepEqual(await board.act("wizard@4,0 attacks warrior@5,2"), CHAIN);
        deepEqual(await board.act("inferno at 3,2"), INFERNO_FINISHES);
        await endsInWin(board);
      }));

    it("the inferno second, at 3,2 before warrior@3,3 is knocked there, and the archer last", () =>
      withBoard("challenge080", async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("knight@6,2 attacks warrior@5,2"),
          bashOntoPowerSquare(4),
        );
        // On an empty square this time, but 3,3, 4,2 and 2,1 are all
        // within a square of it: 350 each.
        deepEqual(
          await board.act("inferno at 3,2"),
          step(3, {
            units: {
              "warrior@3,3": { hp: [640, 290] },
              "warrior@5,2": { hp: [480, 130] },
              "warrior@2,1": { hp: [640, 290] },
            },
            clips: {
              "warrior@3,3": ["DamagedMagic", "IdleWeak"],
              "warrior@5,2": ["DamagedMagic", "IdleWeak"],
              "warrior@2,1": ["DamagedMagic", "IdleWeak"],
            },
            sounds: [INFERNO_PICKED_UP, INFERNO_CAST, ORC_DAMAGE],
            flyouts: [
              "350 over warrior@3,3",
              "350 over warrior@5,2",
              "350 over warrior@2,1",
            ],
          }),
        );
        // The same 160 and knockback as ever, from 290 now: it settles
        // into IdleWeak rather than Idle.
        deepEqual(
          await board.act("knight@3,4 attacks warrior@3,3"),
          step(2, {
            units: { "warrior@3,3": { hp: [290, 130], at: ["3,3", "3,2"] } },
            clips: {
              "knight@3,4": ATTACKS,
              "warrior@3,3": ["DamagedUpgrade", "IdleWeak"],
            },
            sounds: [SELECT, PONDER, KNIGHT_ATTACK, ORC_DAMAGE],
            flyouts: ["160 over warrior@3,3"],
          }),
        );
        // The first two hops are more than their warriors have left, but
        // the third still hits warrior@2,1 for the full 110: a hop's
        // damage comes from the one before's, not from what it did.
        deepEqual(
          await board.act("wizard@4,0 attacks warrior@5,2"),
          step(1, {
            units: {
              "warrior@3,3": { hp: [130, 0], knockedOut: true },
              "warrior@5,2": { hp: [130, 0], knockedOut: true },
              "warrior@2,1": { hp: [290, 180] },
            },
            koCount: [0, 2],
            clips: {
              "wizard@4,0": ATTACKS,
              "warrior@3,3": FALLS,
              "warrior@5,2": FALLS,
              "warrior@2,1": ["DamagedMagic", "IdleWeak"],
            },
            sounds: [
              SELECT,
              PONDER,
              WIZARD_ATTACK,
              ORC_DAMAGE,
              KO_PUNCH,
              ORC_DAMAGE,
              KO_PUNCH,
              WARRIOR_KO,
              ORC_DAMAGE,
              WARRIOR_KO,
            ],
            flyouts: [
              "130 over warrior@5,2",
              "130 over warrior@3,3",
              "110 over warrior@2,1",
            ],
          }),
        );
        // The arrow's 240 is more than the last warrior's 180.
        deepEqual(await board.act("archer@0,1 attacks warrior@2,1"), {
          ...step(0, {
            units: { "warrior@2,1": { hp: [180, 0], knockedOut: true } },
            clips: {
              ...CHEERS,
              "archer@0,1": [...ATTACKS, "Cheer"],
              "warrior@2,1": FALLS,
            },
            sounds: [
              SELECT,
              PONDER,
              ARCHER_ATTACK,
              ORC_DAMAGE,
              KO_PUNCH,
              WARRIOR_KO,
              WIN_THEME,
            ],
            flyouts: ["180 over warrior@2,1"],
          }),
          koCount: [2, 3],
          gameOver: "victory",
        });
        await endsInWin(board, ["warrior@2,1"]);
      }));
  });
});
