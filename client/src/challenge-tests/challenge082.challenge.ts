// Meet the Council 7/7 - the division's last - "Cluster Bomb": an archer,
// a wizard, three knights and a crystal, with an inferno, a scroll and a
// weapon on the dock, against a void monk, two phantoms, an impaler, a
// necromancer and their crystal; knock out all five within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every Council challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CONTINUE_ONLY,
  CRYSTALS_CANT_CELEBRATE,
  DAMAGE,
  INFERNO_CAST,
  INFERNO_PICKED_UP,
  KO_PUNCH,
  SCROLL_PICKED_UP,
  SCROLL_USED,
  SELECT,
  TEAM_KILL,
  WIN_THEME,
  endsInVictory,
  goalNote,
  runsOutOfActionPoints,
  standing,
  step,
  winsBy,
} from "./expected.js";

const PHANTOM_DEATH = "sound/DE-Phantom_Death.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/**
 * Every other way to win the search found (3, beyond the win test's;
 * see winsBy in expected.ts), each played in full by a test of its own.
 */
const OTHER_WINS: string[][] = [
  // The win test's five actions, the archer shooting last.
  [
    "scroll on knight@3,1",
    "wizard@2,1 attacks voidmonk@4,1",
    "knight@3,1 attacks voidmonk@4,1",
    "inferno at 6,2",
    "archer@2,3 attacks impaler@5,3",
  ],
  // knight@5,4 hits the impaler instead of the archer.
  [
    "scroll on knight@3,1",
    "knight@5,4 attacks impaler@5,3",
    "wizard@2,1 attacks voidmonk@4,1",
    "knight@3,1 attacks voidmonk@4,1",
    "inferno at 6,2",
  ],
  // knight@5,4 hits the impaler, and the scroll goes on the wizard.
  [
    "scroll on wizard@2,1",
    "knight@5,4 attacks impaler@5,3",
    "wizard@2,1 attacks voidmonk@4,1",
    "knight@3,1 attacks voidmonk@4,1",
    "inferno at 6,2",
  ],
];

describe("challenge082 Cluster Bomb", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge082", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("archer@2,3", 800, 800, "IdleFull"),
        standing("knight@3,1", 1000, 1000, "IdleFull"),
        standing("wizard@2,1", 800, 800, "IdleFull"),
        standing("knight@5,0", 1000, 1000, "IdleFull"),
        standing("knight@5,4", 1000, 1000, "IdleFull"),
        standing("Crystal@1,2", 9000, 9000, "IdleFull"),
        standing("Crystal@7,2", 9000, 9000, "IdleFull"),
        standing("voidmonk@4,1", 800, 800, "IdleFull"),
        standing("phantom@5,1", 100, 100, "IdleFull"),
        standing("phantom@7,3", 100, 100, "IdleFull"),
        standing("impaler@5,3", 600, 800, "Idle"),
        standing("necromancer@6,3", 320, 800, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "inferno",
        "scroll",
        "weapon",
        null,
        null,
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
    withBoard("challenge082", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["archer@2,3", "2,4"],
          ["knight@5,0", "6,0"],
          ["knight@5,4", "6,4"],
          ["wizard@2,1", "2,0"],
          ["knight@3,1", "3,0"],
        ],
        "3,2",
      );
    }));

  it("wins: a scrolled knight's slam and a closing inferno clear them out, and the card has only Continue", () =>
    withBoard(
      "challenge082",
      async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("scroll on knight@3,1"),
          step(4, {
            clips: { "knight@3,1": ["UpgradeScroll", "IdleFull"] },
            sounds: [SCROLL_PICKED_UP, SCROLL_USED],
          }),
        );
        deepEqual(
          await board.act("archer@2,3 attacks impaler@5,3"),
          step(3, {
            units: { "impaler@5,3": { hp: [600, 300] } },
            clips: {
              "archer@2,3": ["IdleActive", "Attack", "IdleFull"],
              "impaler@5,3": ["Damaged", "IdleWeak"],
            },
            sounds: [SELECT, "sound/Civ_Archer_Attack_Arrow.mp3", DAMAGE],
            flyouts: ["300 over impaler@5,3"],
          }),
        );
        // Past its own knight at 3,1 to the void monk behind it
        // (re/README.md "Ranged attack blocking"), the chain hopping on to
        // the phantom, which dies outright.
        deepEqual(await board.act("wizard@2,1 attacks voidmonk@4,1"), {
          ...step(2, {
            units: {
              "voidmonk@4,1": { hp: [800, 640] },
              "phantom@5,1": { removed: true },
            },
            clips: {
              "wizard@2,1": ["IdleActive", "Attack", "IdleFull"],
              "voidmonk@4,1": ["DamagedMagic", "Idle"],
              "phantom@5,1": ["Death"],
            },
            sounds: [
              SELECT,
              "sound/Civ_Wizard_Attack.mp3",
              DAMAGE,
              DAMAGE,
              KO_PUNCH,
              PHANTOM_DEATH,
            ],
            flyouts: ["160 over voidmonk@4,1", "100 over phantom@5,1"],
          }),
          koCount: [0, 1],
        });
        // The scroll makes it a big attack, under its name, knocking the
        // void monk into the phantom's empty square.
        deepEqual(await board.act("knight@3,1 attacks voidmonk@4,1"), {
          ...step(1, {
            units: { "voidmonk@4,1": { hp: [640, 160], at: ["4,1", "5,1"] } },
            clips: {
              "knight@3,1": ["IdleActive", "AttackBig", "IdleFull"],
              "voidmonk@4,1": ["DamagedUpgrade", "IdleWeak"],
            },
            sounds: [SELECT, "sound/Civ_Human_Fighter_BigAttack.mp3", DAMAGE],
            flyouts: ["480 over voidmonk@4,1"],
            banners: ["Heavy Slam! over knight@3,1"],
          }),
          koCount: [1, 1],
        });
        // Everything left stands around 6,2, their crystal included, which
        // takes its 350 with its own damage sound.
        deepEqual(await board.act("inferno at 6,2"), {
          ...step(0, {
            units: {
              "Crystal@7,2": { hp: [9000, 8650] },
              "voidmonk@4,1": { hp: [160, 0], knockedOut: true },
              "impaler@5,3": { hp: [300, 0], knockedOut: true },
              "necromancer@6,3": { hp: [320, 0], knockedOut: true },
              "phantom@7,3": { removed: true },
            },
            clips: {
              "archer@2,3": ["Cheer"],
              "knight@3,1": ["Cheer"],
              "wizard@2,1": ["Cheer"],
              "knight@5,0": ["Cheer"],
              "knight@5,4": ["Cheer"],
              "Crystal@1,2": ["Cheer"],
              "Crystal@7,2": ["Damaged", "Defeated"],
              "voidmonk@4,1": FALLS,
              "phantom@7,3": ["Death"],
              "impaler@5,3": FALLS,
              "necromancer@6,3": FALLS,
            },
            sounds: [
              INFERNO_PICKED_UP,
              INFERNO_CAST,
              "sound/Game_Crystal_Damage_1.mp3",
              DAMAGE,
              KO_PUNCH,
              KO_PUNCH,
              KO_PUNCH,
              KO_PUNCH,
              PHANTOM_DEATH,
              "sound/DE-Impaler_Death.mp3",
              "sound/DE-VoidMonk_Death.mp3",
              "sound/DE-Heretic_Death.mp3",
              WIN_THEME,
            ],
            flyouts: [
              "350 over Crystal@7,2",
              "160 over voidmonk@4,1",
              "100 over phantom@7,3",
              "300 over impaler@5,3",
              "320 over necromancer@6,3",
            ],
          }),
          koCount: [1, 5],
          gameOver: "victory",
        });
        deepEqual(board.game.rack, [null, null, "weapon", null, null, null]);
        await endsInVictory(
          board,
          "challenge082",
          {
            "archer@2,3": "Cheer",
            "knight@3,1": "Cheer",
            "wizard@2,1": "Cheer",
            "knight@5,0": "Cheer",
            "knight@5,4": "Cheer",
            "Crystal@1,2": "Cheer",
            // Still flinching from the blast.
            "Crystal@7,2": "Damaged",
            "voidmonk@4,1": "KnockedOutIdle",
            "impaler@5,3": "KnockedOutIdle",
            "necromancer@6,3": "KnockedOutIdle",
          },
          CONTINUE_ONLY,
          "leave",
        );
      },
      CRYSTALS_CANT_CELEBRATE,
    ));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.join(" → "), () =>
        withBoard(
          "challenge082",
          (board) => winsBy(board, "challenge082", line),
          CRYSTALS_CANT_CELEBRATE,
        ),
      );
    }
  });
});
