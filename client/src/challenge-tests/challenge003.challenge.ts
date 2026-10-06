// Meet the Dark Elves 4/7, "Hard Target": a necromancer, two void monks and
// a crystal, with a Soul Harvest and a weapon on the dock, against twelve
// knights - seven of them at 10% - guarding their crystal at 5%; destroy it
// within 5 AP. See harness.ts for how the board is played and what each
// Step records, and expected.ts for what every challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  DARK_ELVES,
  KO_PUNCH,
  NEXT_OR_BACK,
  SELECT,
  WIN_STING,
  WIN_THEME,
  downed,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
} from "./expected.js";

const SPELL = "sound/Civ_DarkElf_Attack_Spell_1.mp3";
const KNIGHT_DEATH = "sound/Civ_Death_Knight_Element.mp3";
const CRYSTAL_DAMAGE = "sound/Game_Crystal_Damage_1.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];

/** The ending sends the player's crystal Cheer, a clip its puppet doesn't have - the gap expected.ts's CRYSTALS_CANT_CELEBRATE lists for the Council's crystals. */
const CRYSTAL_CANT_CHEER = [
  "Crystal@0,2 showed Cheer, which it has no clip for",
];

describe("challenge003 Hard Target", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge003", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote("Destroy the enemy crystal to win!"));
      deepEqual(board.units(), [
        standing("necromancer@2,2", 800, 800, "IdleFull"),
        standing("voidmonk@2,0", 800, 800, "IdleFull"),
        standing("voidmonk@2,4", 800, 800, "IdleFull"),
        standing("Crystal@0,2", 9000, 9000, "IdleFull"),
        standing("knight@6,1", 100, 1000, "IdleWeak"),
        standing("knight@6,2", 100, 1000, "IdleWeak"),
        standing("knight@6,3", 100, 1000, "IdleWeak"),
        standing("knight@7,0", 100, 1000, "IdleWeak"),
        standing("knight@7,1", 1000, 1000, "IdleFull"),
        standing("knight@7,2", 100, 1000, "IdleWeak"),
        standing("knight@7,3", 1000, 1000, "IdleFull"),
        standing("knight@7,4", 100, 1000, "IdleWeak"),
        standing("knight@8,0", 1000, 1000, "IdleFull"),
        standing("knight@8,1", 1000, 1000, "IdleFull"),
        standing("knight@8,3", 1000, 1000, "IdleFull"),
        standing("knight@8,4", 1000, 1000, "IdleFull"),
        // healthFraction="0.05" of its 9000.
        standing("Crystal@8,2", 450, 9000, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "arealeech",
        "weapon",
        null,
        null,
        null,
        null,
      ]);
      equal(board.game.game.ap, 5);
      equal(board.arrow(), null);
      deepEqual(board.sounds(), []);
      // The script's win condition isn't armed until the note goes.
      equal(board.game.engine.activeSection, null);

      const tapped = await board.tapNote();
      equal(tapped.note, null);
      deepEqual(tapped.sounds, []);
      equal(board.game.engine.activeSection, "GoWin");
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge003", async (board) => {
      await board.tapNote();
      // Clear of the Power squares, which would ring as a unit lands.
      await runsOutOfActionPoints(
        board,
        [
          ["voidmonk@2,0", "3,0"],
          ["voidmonk@2,4", "3,4"],
          ["necromancer@2,2", "3,2"],
          ["voidmonk@2,0", "4,0"],
          ["necromancer@2,2", "3,1"],
        ],
        "3,3",
      );
    }));

  it("wins: a Soul Harvest clears the way and feeds the team, the necromancer raises a phantom on the Power square, and it breaks the crystal", () =>
    withBoard(
      "challenge003",
      async (board) => {
        await board.tapNote();
        // 100 of magic to all nine around 7,2: four knights at 100 go
        // down, four more drop to 900, and their crystal to 350. The
        // crystal's 100 doesn't count toward the harvest, so 800 is shared
        // among the necromancer and the void monks as if there were three
        // more: 800 / 6 = 133, rounded to 135 - onto their max HP and
        // their health alike (re/README.md "Soul Harvest").
        deepEqual(await board.act("arealeech at 7,2"), {
          ...step(4, {
            units: {
              "necromancer@2,2": { hp: [800, 935] },
              "voidmonk@2,0": { hp: [800, 935] },
              "voidmonk@2,4": { hp: [800, 935] },
              "knight@6,1": { hp: [100, 0], knockedOut: true },
              "knight@6,2": { hp: [100, 0], knockedOut: true },
              "knight@6,3": { hp: [100, 0], knockedOut: true },
              "knight@7,1": { hp: [1000, 900] },
              "knight@7,2": { hp: [100, 0], knockedOut: true },
              "knight@7,3": { hp: [1000, 900] },
              "knight@8,1": { hp: [1000, 900] },
              "knight@8,3": { hp: [1000, 900] },
              "Crystal@8,2": { hp: [450, 350] },
            },
            clips: {
              "knight@6,1": FALLS,
              "knight@6,2": FALLS,
              "knight@6,3": FALLS,
              "knight@7,1": ["DamagedMagic", "Idle"],
              "knight@7,2": FALLS,
              "knight@7,3": ["DamagedMagic", "Idle"],
              "knight@8,1": ["DamagedMagic", "Idle"],
              "knight@8,3": ["DamagedMagic", "Idle"],
              "Crystal@8,2": ["Damaged", "IdleWeak"],
            },
            sounds: [
              "sound/Game_Pickup_CharacterTile_Generic.mp3",
              "sound/Civ_DarkElf_Inferno_Explosion.mp3",
              DAMAGE,
              KO_PUNCH,
              KO_PUNCH,
              KO_PUNCH,
              KO_PUNCH,
              CRYSTAL_DAMAGE,
              KNIGHT_DEATH,
              KNIGHT_DEATH,
              KNIGHT_DEATH,
              KNIGHT_DEATH,
            ],
            flyouts: [
              "100 over knight@6,1",
              "100 over knight@6,2",
              "100 over knight@6,3",
              "100 over knight@7,1",
              "100 over knight@7,2",
              "100 over knight@7,3",
              "100 over knight@8,1",
              "100 over knight@8,3",
              "100 over Crystal@8,2",
              "+135 over necromancer@2,2",
              "+135 over voidmonk@2,0",
              "+135 over voidmonk@2,4",
            ],
          }),
          koCount: [0, 4],
        });
        deepEqual(await board.act("necromancer@2,2 moves to 4,2"), {
          ...moved("necromancer@2,2", "4,2", 3),
          koCount: [4, 4],
        });
        // Still held from its move, so no pick-up: its Ability raises a
        // phantom from the knight's body on the Power square. The phantom
        // stands unseen in its rest pose until it rises.
        deepEqual(await board.act("necromancer@2,2 attacks knight@7,2"), {
          ...step(2, {
            units: {
              "phantom@7,2": { at: ["", "7,2"] },
              "knight@7,2": { removed: true },
            },
            clips: {
              "necromancer@2,2": ["Ability", "IdleFull"],
              "phantom@7,2": ["IdleFull", "Revived", "IdleFull"],
            },
            sounds: ["sound/DE-Phantom_Spawn.mp3", "sound/KO_Player_Stomp.mp3"],
          }),
          koCount: [4, 4],
        });
        // A phantom raised comes up with 100 HP, all a phantom has.
        deepEqual(
          board.units().find((u) => u.unit === "phantom@7,2"),
          standing("phantom@7,2", 100, 100, "IdleFull"),
        );
        // The phantom's 100 Power, +100 for the Power square it stands on.
        deepEqual(await board.act("phantom@7,2 attacks Crystal@8,2"), {
          ...step(1, {
            units: { "Crystal@8,2": { hp: [350, 150] } },
            clips: {
              "phantom@7,2": ATTACKS,
              "Crystal@8,2": ["Damaged", "IdleWeak"],
            },
            sounds: [SELECT, SPELL, CRYSTAL_DAMAGE],
            flyouts: ["200 over Crystal@8,2"],
          }),
          koCount: [4, 4],
        });
        // The board is still busy 1.5s into the ending - the crystal
        // coming apart - so the step runs on past the celebration's sting.
        deepEqual(await board.act("phantom@7,2 attacks Crystal@8,2"), {
          ...step(0, {
            units: { "Crystal@8,2": { hp: [150, 0], knockedOut: true } },
            clips: {
              "necromancer@2,2": ["Cheer"],
              "voidmonk@2,0": ["Cheer"],
              "voidmonk@2,4": ["Cheer"],
              "phantom@7,2": [...ATTACKS, "Cheer"],
              "Crystal@0,2": ["Cheer"],
              "knight@7,0": ["Defeated"],
              "knight@7,1": ["Defeated"],
              "knight@7,3": ["Defeated"],
              "knight@7,4": ["Defeated"],
              "knight@8,0": ["Defeated"],
              "knight@8,1": ["Defeated"],
              "knight@8,3": ["Defeated"],
              "knight@8,4": ["Defeated"],
              "Crystal@8,2": FALLS,
            },
            sounds: [
              SELECT,
              SPELL,
              "sound/Game_Crystal_Destroy.mp3",
              WIN_THEME,
              WIN_STING,
            ],
            flyouts: ["150 over Crystal@8,2"],
          }),
          koCount: [4, 5],
          gameOver: "victory",
        });
        await endsInVictory(
          board,
          "challenge003",
          {
            // The ending starts the moment its swing is over, with the
            // crystal still going down.
            "necromancer@2,2": "Cheer",
            "voidmonk@2,0": "Cheer",
            "voidmonk@2,4": "Cheer",
            "phantom@7,2": "Cheer",
            "Crystal@0,2": "Cheer",
            "knight@7,0": "Defeated",
            "knight@7,1": "Defeated",
            "knight@7,3": "Defeated",
            "knight@7,4": "Defeated",
            "knight@8,0": "Defeated",
            "knight@8,1": "Defeated",
            "knight@8,3": "Defeated",
            "knight@8,4": "Defeated",
            ...downed(
              ["knight@6,1", "knight@6,2", "knight@6,3", "Crystal@8,2"],
              ["Crystal@8,2"],
            ),
          },
          NEXT_OR_BACK,
          nextBoard("challenge000", DARK_ELVES),
        );
      },
      CRYSTAL_CANT_CHEER,
    ));
});
