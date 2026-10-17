// Meet the Tribe 5/7, "Options Galore": two Barbed Crystals a side, and a
// dock of an axe thrower, a warrior, a witch and a shaman, against a wizard
// at half health and five more at 10-12.5% around it; knock out all six
// within 5 AP. See harness.ts for how the board is played and what each
// Step records, and expected.ts for what every challenge shares.
//
// The only win: the warrior, deployed beside the wizard, executes it
// (re/README.md "The warrior's execute"), and the witch, deployed on the
// other side, explodes its body and then an archer's (re/README.md "The
// witch's corpse explosion"). Each blast is 100, half the witch's 200
// Power off a body of ordinary max HP, as magic none of them resists - just
// what each of the five has left.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  AT_THE_WHEEL,
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  OUT_OF_AP,
  PONDER,
  SELECT,
  TEAM_KILL,
  TRIBE,
  WHEEL,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  standing,
  step,
  winning,
} from "./expected.js";

const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const STOMP = "sound/KO_Player_Stomp.mp3";
const CORPSE = "sound/Orc_Witch_Corpse.mp3";
const CLERIC_DEATH = "sound/Civ_Death_Cleric_Element.mp3";
const ARCHER_DEATH = "sound/Civ_Death_Archer_Element.mp3";

const WARRIOR = "warrior@3,2";
const WITCH = "witch@2,3";
/** The Barbed Crystals, the player's two then the enemy's. */
const CRYSTALS = [
  "SpikyMediumCrystal@2,0",
  "SpikyMediumCrystal@2,4",
  "SpikyMediumCrystal@6,0",
  "SpikyMediumCrystal@6,4",
];

/**
 * The ending sends the Barbed Crystals Cheer and Defeated, clips their
 * puppet doesn't have - the same gap expected.ts's CRYSTALS_CANT_CELEBRATE
 * lists for the Council's crystals.
 */
const BARBED_CRYSTALS_CANT_CELEBRATE = [
  "SpikyMediumCrystal@2,0 showed Cheer, which it has no clip for",
  "SpikyMediumCrystal@2,4 showed Cheer, which it has no clip for",
  "SpikyMediumCrystal@6,0 showed Defeated, which it has no clip for",
  "SpikyMediumCrystal@6,4 showed Defeated, which it has no clip for",
];

/** `unit` off the dock onto the deploy square `at`, with its own deploy cry. */
function deploys(
  unit: "warrior" | "witch",
  at: string,
  ap: number,
  ko: number,
): Step {
  return {
    ...step(ap, {
      units: { [`${unit}@${at}`]: { at: ["", at] } },
      clips: { [`${unit}@${at}`]: ["Deploy", "IdleFull"] },
      sounds: [
        "sound/Game_Pickup_CharacterTile_Generic.mp3",
        "sound/Game_Place_CharacterTile.mp3",
        unit === "warrior"
          ? "sound/ORC_Warrior_Deploy.mp3"
          : "sound/Orc_Witch_Deploy.mp3",
      ],
    }),
    koCount: [ko, ko],
  };
}

/**
 * The warrior executes the wizard, Wounded at exactly 400/800: the
 * execute's flat 1,000,000 takes the 400 it has left. Its three hits make
 * the wizard flinch twice - plain Damaged, ahead of a fall - rest, and fall
 * at the third.
 */
function executesWizard(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { "wizard@4,2": { hp: [400, 0], knockedOut: true } },
      clips: {
        [WARRIOR]: ["IdleActive", "Ability", "IdleFull"],
        "wizard@4,2": ["Damaged", "Damaged", "IdleWeak", ...FALLS],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Warrior_Attack.mp3",
        DAMAGE,
        DAMAGE,
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Wizard_Element.mp3",
      ],
      flyouts: ["400 over wizard@4,2"],
    }),
    koCount: [ko, ko + 1],
  };
}

/**
 * The witch explodes the wizard's body: it's stomped off the board, and the
 * blast takes the knight, the cleric and the archer around it, 100 each.
 * The witch's Ability clip throws nothing.
 */
const EXPLODES_WIZARD: Step = {
  ...step(1, {
    units: {
      "archer@5,3": { hp: [100, 0], knockedOut: true },
      "cleric@5,1": { hp: [100, 0], knockedOut: true },
      "knight@4,1": { hp: [100, 0], knockedOut: true },
      "wizard@4,2": { removed: true },
    },
    clips: {
      "archer@5,3": FALLS,
      "cleric@5,1": FALLS,
      "knight@4,1": FALLS,
      [WITCH]: ["IdleActive", "Ability", "IdleFull"],
    },
    sounds: [
      SELECT,
      PONDER,
      CORPSE,
      DAMAGE,
      KO_PUNCH,
      KO_PUNCH,
      KO_PUNCH,
      STOMP,
      CLERIC_DEATH,
      ARCHER_DEATH,
      "sound/Civ_Death_Knight_Element.mp3",
    ],
    flyouts: [
      "100 over archer@5,3",
      "100 over cleric@5,1",
      "100 over knight@4,1",
    ],
  }),
  koCount: [1, 4],
};

/**
 * The witch explodes archer@5,3's body: it's stomped, and the blast takes
 * the last two, and 100 off the enemy's Barbed Crystal beside it, still
 * flinching as the ending starts. Every crystal is sent its side's ending
 * clip all the same (see BARBED_CRYSTALS_CANT_CELEBRATE).
 */
const EXPLODES_ARCHER: Step = winning(
  {
    ...step(0, {
      units: {
        "SpikyMediumCrystal@6,4": { hp: [4500, 4400] },
        "cleric@5,4": { hp: [100, 0], knockedOut: true },
        "archer@6,3": { hp: [100, 0], knockedOut: true },
        "archer@5,3": { removed: true },
      },
      clips: {
        "SpikyMediumCrystal@6,0": ["Defeated"],
        "SpikyMediumCrystal@6,4": ["Damaged", "Defeated"],
        "cleric@5,4": FALLS,
        "archer@6,3": FALLS,
        [WITCH]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        CORPSE,
        "sound/Game_Crystal_Damage_1.mp3",
        DAMAGE,
        KO_PUNCH,
        KO_PUNCH,
        STOMP,
        CLERIC_DEATH,
        ARCHER_DEATH,
      ],
      flyouts: [
        "100 over SpikyMediumCrystal@6,4",
        "100 over cleric@5,4",
        "100 over archer@6,3",
      ],
    }),
    koCount: [4, 6],
  },
  ["SpikyMediumCrystal@2,0", "SpikyMediumCrystal@2,4", WARRIOR, WITCH],
);

/**
 * How the board is won: the axe thrower and the shaman left on the dock,
 * the player's side cheering, the enemy crystals beaten - the one the last
 * blast caught still flinching - and the last two still going down, and a
 * card on to Think Carefully (041).
 */
async function endsInWin(board: Board): Promise<void> {
  deepEqual(board.game.rack, ["axethrower", null, null, "shaman", null, null]);
  await endsInVictory(
    board,
    "challenge040",
    {
      "SpikyMediumCrystal@2,0": "Cheer",
      "SpikyMediumCrystal@2,4": "Cheer",
      "SpikyMediumCrystal@6,0": "Defeated",
      "SpikyMediumCrystal@6,4": "Damaged",
      "cleric@5,4": "KnockedOut",
      "cleric@5,1": "KnockedOutIdle",
      "archer@6,3": "KnockedOut",
      "knight@4,1": "KnockedOutIdle",
      [WARRIOR]: "Cheer",
      [WITCH]: "Cheer",
    },
    NEXT_OR_BACK,
    nextBoard("challenge041", TRIBE),
  );
}

describe("challenge040 Options Galore", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge040", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        ...CRYSTALS.map((c) => standing(c, 4500, 4500, "IdleFull")),
        // healthFraction 0.5, 0.125 and 0.1: all at or below half health,
        // IdleWeak.
        standing("wizard@4,2", 400, 800, "IdleWeak"),
        standing("cleric@5,4", 100, 800, "IdleWeak"),
        standing("archer@5,3", 100, 800, "IdleWeak"),
        standing("cleric@5,1", 100, 800, "IdleWeak"),
        standing("archer@6,3", 100, 800, "IdleWeak"),
        standing("knight@4,1", 100, 1000, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "axethrower",
        "warrior",
        "witch",
        "shaman",
        null,
        null,
      ]);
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

  // Only the crystals start on the player's side, and they can't move, so
  // expected.ts's runsOutOfActionPoints doesn't fit: the warrior is played
  // first, and walks the other four.
  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge040", async (board) => {
      await board.tapNote();
      deepEqual(
        await board.act("warrior at 2,1"),
        deploys("warrior", "2,1", 4, 0),
      );
      deepEqual(
        await board.act("warrior@2,1 moves to 1,1"),
        moved("warrior@2,1", "1,1", 3),
      );
      deepEqual(
        await board.act("warrior@2,1 moves to 0,1"),
        moved("warrior@2,1", "0,1", 2, "1,1", true),
      );
      deepEqual(
        await board.act("warrior@2,1 moves to 0,2"),
        moved("warrior@2,1", "0,2", 1, "0,1", true),
      );
      deepEqual(await board.act("warrior@2,1 moves to 0,3"), {
        ...moved("warrior@2,1", "0,3", 0, "0,2", true),
        note: OUT_OF_AP,
        arrow: AT_THE_WHEEL,
      });
      // A tap takes the last move back, and the note and arrow with it.
      deepEqual(await board.wheel(), {
        ...step(0, {
          units: { "warrior@2,1": { at: ["0,3", "0,2"] } },
          sounds: [WHEEL],
        }),
        ap: [0, 1],
      });
      deepEqual(await board.act("warrior@2,1 moves to 1,2"), {
        ...moved("warrior@2,1", "1,2", 0, "0,2"),
        note: OUT_OF_AP,
        arrow: AT_THE_WHEEL,
      });
      // A hold takes back the whole turn: the warrior goes back to the dock.
      deepEqual(await board.wheel(true), {
        ...step(0, {
          units: { "warrior@2,1": { removed: true } },
          sounds: [WHEEL],
        }),
        ap: [0, 5],
      });
      deepEqual(board.game.rack, [
        "axethrower",
        "warrior",
        "witch",
        "shaman",
        null,
        null,
      ]);
    }));

  // The only way to win the search found (see the top of expected.ts),
  // in any of the three orders the two deploys allow.
  it("wins: the warrior, deployed at 3,2, executes the wizard, and the witch, deployed at 2,3, explodes its body and then an archer's", () =>
    withBoard(
      "challenge040",
      async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("warrior at 3,2"),
          deploys("warrior", "3,2", 4, 0),
        );
        deepEqual(
          await board.act(`${WARRIOR} attacks wizard@4,2`),
          executesWizard(3, 0),
        );
        deepEqual(
          await board.act("witch at 2,3"),
          deploys("witch", "2,3", 2, 1),
        );
        deepEqual(
          await board.act(`${WITCH} attacks wizard@4,2`),
          EXPLODES_WIZARD,
        );
        deepEqual(
          await board.act(`${WITCH} attacks archer@5,3`),
          EXPLODES_ARCHER,
        );
        await endsInWin(board);
      },
      BARBED_CRYSTALS_CANT_CELEBRATE,
    ));
});
