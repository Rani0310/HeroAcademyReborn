// Meet the Council 2/7, "Knight Fight": an archer, two wizards and two
// knights, with a weapon on the dock, against three wounded enemy knights;
// knock out all three within 5 AP. See harness.ts for how the board is
// played and what each Step records, and expected.ts for what every
// Council challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import {
  DAMAGE,
  KO_PUNCH,
  NEXT_OR_BACK,
  SELECT,
  TEAM_KILL,
  WIN_THEME,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winsBy,
} from "./expected.js";

const WIZARD_ATTACK = "sound/Civ_Wizard_Attack.mp3";
const KNIGHT_DEATH = "sound/Civ_Death_Knight_Element.mp3";

/**
 * Every other way to win the search found (25, beyond the win test's;
 * see winsBy in expected.ts), each played in full by a test of its own.
 */
const OTHER_WINS: string[][] = [
  // The win test's five actions with the archer shooting last, or the
  // wizard stepping to 4,3 or 6,4 instead, or both.
  [
    "archer@2,2 attacks knight@5,2",
    "weapon on wizard@4,4",
    "wizard@4,4 moves to 4,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
  ],
  [
    "archer@2,2 attacks knight@5,2",
    "weapon on wizard@4,4",
    "wizard@4,4 moves to 6,4",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
  ],
  [
    "weapon on wizard@4,4",
    "wizard@4,4 moves to 4,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "archer@2,2 attacks knight@5,2",
  ],
  [
    "weapon on wizard@4,4",
    "wizard@4,4 moves to 5,4",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "archer@2,2 attacks knight@5,2",
  ],
  [
    "weapon on wizard@4,4",
    "wizard@4,4 moves to 6,4",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "archer@2,2 attacks knight@5,2",
  ],
  // No weapon: the archer, and three chain lightnings.
  [
    "archer@2,2 attacks knight@5,2",
    "wizard@4,4 moves to 4,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
  ],
  [
    "archer@2,2 attacks knight@5,2",
    "wizard@4,4 moves to 5,4",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
  ],
  [
    "archer@2,2 attacks knight@5,2",
    "wizard@4,4 moves to 6,4",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
  ],
  [
    "wizard@4,4 moves to 4,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "archer@2,2 attacks knight@5,2",
  ],
  [
    "wizard@4,4 moves to 5,4",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "archer@2,2 attacks knight@5,2",
  ],
  [
    "wizard@4,4 moves to 6,4",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "archer@2,2 attacks knight@5,2",
  ],
  // No archer: the armed wizard hits knight@5,2 itself once.
  [
    "weapon on wizard@4,4",
    "wizard@4,4 moves to 4,3",
    "wizard@4,4 attacks knight@5,2",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
  ],
  [
    "weapon on wizard@4,4",
    "wizard@4,4 moves to 4,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@5,2",
  ],
  [
    "weapon on wizard@4,4",
    "wizard@4,4 moves to 5,4",
    "wizard@4,4 attacks knight@5,2",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
  ],
  [
    "weapon on wizard@4,4",
    "wizard@4,4 moves to 5,4",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@5,2",
  ],
  [
    "wizard@4,4 moves to 4,3",
    "wizard@4,4 attacks knight@5,2",
    "weapon on wizard@4,4",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
  ],
  [
    "wizard@4,4 moves to 5,4",
    "wizard@4,4 attacks knight@5,2",
    "weapon on wizard@4,4",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
  ],
  // Neither: the wizard alone, four attacks.
  [
    "wizard@4,4 moves to 4,3",
    "wizard@4,4 attacks knight@5,2",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
  ],
  [
    "wizard@4,4 moves to 4,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@5,2",
  ],
  [
    "wizard@4,4 moves to 5,4",
    "wizard@4,4 attacks knight@5,2",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
  ],
  [
    "wizard@4,4 moves to 5,4",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@6,3",
    "wizard@4,4 attacks knight@5,2",
  ],
  // The other wizard, armed, alone.
  [
    "weapon on wizard@4,0",
    "wizard@4,0 moves to 4,1",
    "wizard@4,0 attacks knight@5,2",
    "wizard@4,0 attacks knight@5,2",
    "wizard@4,0 attacks knight@6,1",
  ],
  [
    "weapon on wizard@4,0",
    "wizard@4,0 moves to 4,1",
    "wizard@4,0 attacks knight@5,2",
    "wizard@4,0 attacks knight@6,1",
    "wizard@4,0 attacks knight@5,2",
  ],
  [
    "weapon on wizard@4,0",
    "wizard@4,0 moves to 5,0",
    "wizard@4,0 attacks knight@5,2",
    "wizard@4,0 attacks knight@5,2",
    "wizard@4,0 attacks knight@6,1",
  ],
  [
    "weapon on wizard@4,0",
    "wizard@4,0 moves to 5,0",
    "wizard@4,0 attacks knight@5,2",
    "wizard@4,0 attacks knight@6,1",
    "wizard@4,0 attacks knight@5,2",
  ],
];

describe("challenge081 Knight Fight", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge081", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("archer@2,2", 800, 800, "IdleFull"),
        standing("wizard@4,4", 800, 800, "IdleFull"),
        standing("wizard@4,0", 800, 800, "IdleFull"),
        standing("knight@5,1", 1000, 1000, "IdleFull"),
        standing("knight@5,3", 1000, 1000, "IdleFull"),
        // healthFraction 0.65, 0.3 and 0.6: IdleWeak at or below half.
        standing("knight@5,2", 650, 1000, "Idle"),
        standing("knight@6,1", 300, 1000, "IdleWeak"),
        standing("knight@6,3", 600, 1000, "Idle"),
      ]);
      deepEqual(board.game.rack, ["weapon", null, null, null, null, null]);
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
    withBoard("challenge081", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["archer@2,2", "2,1"],
          ["wizard@4,0", "3,0"],
          ["knight@5,1", "4,1"],
          ["wizard@4,4", "3,4"],
          ["knight@5,3", "4,3"],
        ],
        "5,4",
      );
    }));

  it("wins: the archer softens one up, then an armed wizard's chain lightning takes all three", () =>
    withBoard("challenge081", async (board) => {
      await board.tapNote();
      // 300 Power through the knight's 20% Defense.
      deepEqual(
        await board.act("archer@2,2 attacks knight@5,2"),
        step(4, {
          units: { "knight@5,2": { hp: [650, 410] } },
          clips: {
            "archer@2,2": ["IdleActive", "Attack", "IdleFull"],
            "knight@5,2": ["DamagedUpgrade", "IdleWeak"],
          },
          sounds: [SELECT, "sound/Civ_Archer_Attack_Arrow.mp3", DAMAGE],
          flyouts: ["240 over knight@5,2"],
        }),
      );
      deepEqual(
        await board.act("wizard@4,4 moves to 5,4"),
        moved("wizard@4,4", "5,4", 3),
      );
      // Tapping the weapon picks it up with its own sound; dropping it on
      // the wizard plays the equip clip and sound.
      deepEqual(
        await board.act("weapon on wizard@4,4"),
        step(2, {
          clips: { "wizard@4,4": ["UpgradeWeapon", "IdleFull"] },
          sounds: ["sound/Touch_Sword.mp3", "sound/Game_Equip_Sword.mp3"],
        }),
      );
      deepEqual(board.game.rack, [null, null, null, null, null, null]);
      // The weapon's 1.5x makes it 300 of magic, which the knights have
      // no Resist against, then 3/4 of the last at each hop, rounded to 5.
      deepEqual(
        await board.act("wizard@4,4 attacks knight@6,3"),
        step(1, {
          units: {
            "knight@5,2": { hp: [410, 185] },
            "knight@6,1": { hp: [300, 130] },
            "knight@6,3": { hp: [600, 300] },
          },
          clips: {
            "wizard@4,4": ["IdleActive", "Attack", "IdleFull"],
            "knight@5,2": ["DamagedMagic", "IdleWeak"],
            "knight@6,1": ["DamagedMagic", "IdleWeak"],
            "knight@6,3": ["DamagedMagic", "IdleWeak"],
          },
          sounds: [SELECT, WIZARD_ATTACK, DAMAGE, DAMAGE, DAMAGE],
          flyouts: [
            "300 over knight@6,3",
            "225 over knight@5,2",
            "170 over knight@6,1",
          ],
        }),
      );
      deepEqual(await board.act("wizard@4,4 attacks knight@6,3"), {
        ...step(0, {
          units: {
            "knight@5,2": { hp: [185, 0], knockedOut: true },
            "knight@6,1": { hp: [130, 0], knockedOut: true },
            "knight@6,3": { hp: [300, 0], knockedOut: true },
          },
          clips: {
            "archer@2,2": ["Cheer"],
            "wizard@4,4": ["IdleActive", "Attack", "IdleFull", "Cheer"],
            "wizard@4,0": ["Cheer"],
            "knight@5,1": ["Cheer"],
            "knight@5,3": ["Cheer"],
            "knight@5,2": ["KnockedOut", "KnockedOutIdle"],
            "knight@6,1": ["KnockedOut", "KnockedOutIdle"],
            "knight@6,3": ["KnockedOut", "KnockedOutIdle"],
          },
          sounds: [
            SELECT,
            WIZARD_ATTACK,
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            KNIGHT_DEATH,
            KNIGHT_DEATH,
            KNIGHT_DEATH,
            WIN_THEME,
          ],
          flyouts: [
            "300 over knight@6,3",
            "185 over knight@5,2",
            "130 over knight@6,1",
          ],
        }),
        koCount: [0, 3],
        gameOver: "victory",
      });
      await endsInVictory(
        board,
        "challenge081",
        {
          "archer@2,2": "Cheer",
          "wizard@4,4": "Cheer",
          "wizard@4,0": "Cheer",
          "knight@5,1": "Cheer",
          "knight@5,3": "Cheer",
          "knight@5,2": "KnockedOutIdle",
          "knight@6,1": "KnockedOutIdle",
          "knight@6,3": "KnockedOutIdle",
        },
        NEXT_OR_BACK,
        nextBoard("challenge080"),
      );
    }));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.join(" → "), () =>
        withBoard("challenge081", (board) =>
          winsBy(board, "challenge081", line),
        ),
      );
    }
  });
});
