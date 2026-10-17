// Meet the Dwarves 5/7, "Team Effort": two engineers, two gunners, two
// paladins and an annihilator (the bazooka) behind the enemy, against an
// impaler at 40%, a void monk at 75% and a priestess at 25%; knock out all
// three within 5 AP. Four Power squares and two Resist squares sit between
// them. See harness.ts for how the board is played and what each Step
// records, and expected.ts for what every challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  DWARVES,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  TEAM_KILL,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const ENGINEER_ATTACK = "sound/DWF_Engineer_Attack_Melee.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/** The player's seven, all cheering the win. */
const TEAM = [
  "engineer@1,3",
  "engineer@1,1",
  "gunner@2,0",
  "gunner@1,4",
  "paladin@3,1",
  "paladin@4,4",
  "bazooka@8,1",
];

/**
 * The bazooka's rocket from behind on the priestess, 300 of magic for her
 * 200, and a fifth of it on the two beside her: 60 on the impaler, 50 on
 * the void monk through its 20% Resist. The blast shoves both a tile away
 * from her, onto the Resist squares at 4,1 and 4,3, which ring as they
 * land - into reach of the paladin on the Power square at 3,1 and of 3,3.
 */
function rocket(ap: number, anotherHeld = false): Step {
  return {
    ...step(ap, {
      units: {
        "impaler@5,1": { hp: [320, 260], at: ["5,1", "4,1"] },
        "voidmonk@5,2": { hp: [600, 550], at: ["5,2", "4,3"] },
        "priestess@6,1": { hp: [200, 0], knockedOut: true },
      },
      clips: {
        "bazooka@8,1": ["IdleActive", "Attack", "IdleFull"],
        "impaler@5,1": ["DamagedMagic", "IdleWeak"],
        "voidmonk@5,2": ["DamagedMagic", "Idle"],
        "priestess@6,1": FALLS,
      },
      sounds: [
        SELECT,
        ...(anotherHeld ? [] : [PONDER]),
        "sound/DWF_Bazooka_Fire.mp3",
        DAMAGE,
        "sound/Tile_Resist_Magic.mp3",
        "sound/Tile_Resist_Magic.mp3",
        KO_PUNCH,
        "sound/DWF_Bazooka_Explosion.mp3",
        "sound/DE-Heretic_Death.mp3",
      ],
      flyouts: [
        "200 over priestess@6,1",
        "60 over impaler@5,1",
        "50 over voidmonk@5,2",
      ],
    }),
    koCount: [0, 1],
  };
}

/** engineer@1,3 onto the Power square at 3,3, which rings as it lands - beside paladin@4,4. */
function engineerUp(ap: number, ko: number): Step {
  const walk = moved("engineer@1,3", "3,3", ap);
  return {
    ...walk,
    sounds: [...walk.sounds, "sound/Game_Land_Sword.mp3"],
    koCount: [ko, ko],
  };
}

/**
 * engineer@1,3's blow on the void monk: 200 Power, +140 on the Power
 * square (100 x its PremiumBonus of 1.4), x1.05 for paladin@4,4's aura
 * beside it - 357, shown to the nearest 5 as 355 - through 20% Defense:
 * 285. Its Resist square doesn't stop a physical blow. Still held from its
 * move, it goes without the pick-up.
 */
function engineerHits(ap: number, ko: number, held: boolean): Step {
  return {
    ...step(ap, {
      units: { "voidmonk@5,2": { hp: [550, 265] } },
      clips: {
        "engineer@1,3": [
          ...(held ? [] : ["IdleActive" as AnimName]),
          "Attack",
          "IdleFull",
        ],
        "voidmonk@5,2": ["DamagedUpgrade", "IdleWeak"],
      },
      sounds: [...(held ? [] : [SELECT, PONDER]), ENGINEER_ATTACK, DAMAGE],
      flyouts: ["285 over voidmonk@5,2"],
    }),
    koCount: [ko, ko],
  };
}

/** The engineer's second blow, more than the void monk's last 265. */
function engineerFinishes(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { "voidmonk@5,2": { hp: [265, 0], knockedOut: true } },
      clips: {
        "engineer@1,3": ["IdleActive", "Attack", "IdleFull"],
        "voidmonk@5,2": FALLS,
      },
      sounds: [
        SELECT,
        PONDER,
        ENGINEER_ATTACK,
        DAMAGE,
        KO_PUNCH,
        "sound/DE-VoidMonk_Death.mp3",
      ],
      flyouts: ["265 over voidmonk@5,2"],
    }),
    koCount: [ko, ko + 1],
  };
}

/** paladin@3,1's blow on the impaler: 200 Power, +120 on her Power square (100 x 1.2), which its 0 Defense lets through - more than its 260. */
function paladinFinishes(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { "impaler@5,1": { hp: [260, 0], knockedOut: true } },
      clips: {
        "paladin@3,1": ["IdleActive", "Attack", "IdleFull"],
        "impaler@5,1": FALLS,
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/DWF_Paladin_Melee.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/DE-Impaler_Death.mp3",
      ],
      flyouts: ["260 over impaler@5,1"],
    }),
    koCount: [ko, ko + 1],
  };
}

/** However the board was won: all seven cheering, the last one knocked out, `last`, still going down as the ending starts, and a card on to Shotgun Fun (026). */
async function endsInWin(board: Board, last: string): Promise<void> {
  const beaten = ["impaler@5,1", "voidmonk@5,2", "priestess@6,1"];
  await endsInVictory(
    board,
    "challenge024",
    {
      ...Object.fromEntries(TEAM.map((unit) => [unit, "Cheer"])),
      ...Object.fromEntries(
        beaten.map((unit) => [
          unit,
          unit === last ? "KnockedOut" : "KnockedOutIdle",
        ]),
      ),
    },
    NEXT_OR_BACK,
    nextBoard("challenge026", DWARVES),
  );
}

describe("challenge024 Team Effort", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge024", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("engineer@1,3", 800, 800, "IdleFull"),
        standing("engineer@1,1", 800, 800, "IdleFull"),
        standing("gunner@2,0", 800, 800, "IdleFull"),
        standing("gunner@1,4", 800, 800, "IdleFull"),
        standing("paladin@3,1", 900, 900, "IdleFull"),
        standing("paladin@4,4", 900, 900, "IdleFull"),
        standing("bazooka@8,1", 650, 650, "IdleFull"),
        // healthFraction 0.4, 0.75 and 0.25: Idle above half health,
        // IdleWeak at or below it.
        standing("impaler@5,1", 320, 800, "IdleWeak"),
        standing("voidmonk@5,2", 600, 800, "Idle"),
        standing("priestess@6,1", 200, 800, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [null, null, null, null, null, null]);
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
    withBoard("challenge024", async (board) => {
      await board.tapNote();
      // Clear of the premium squares, which would ring as a unit lands.
      await runsOutOfActionPoints(
        board,
        [
          ["engineer@1,3", "0,3"],
          ["engineer@1,1", "0,1"],
          ["gunner@2,0", "1,0"],
          ["gunner@1,4", "0,4"],
          ["bazooka@8,1", "8,2"],
        ],
        "8,3",
      );
    }));

  it("wins: the bazooka's rocket knocks out the priestess and blasts the other two back, the engineer on a Power square takes the void monk, and the paladin the impaler", () =>
    withBoard("challenge024", async (board) => {
      await board.tapNote();
      deepEqual(
        await board.act("bazooka@8,1 attacks priestess@6,1"),
        rocket(4),
      );
      deepEqual(await board.act("engineer@1,3 moves to 3,3"), engineerUp(3, 1));
      deepEqual(
        await board.act("engineer@1,3 attacks voidmonk@5,2"),
        engineerHits(2, 1, true),
      );
      deepEqual(
        await board.act("engineer@1,3 attacks voidmonk@5,2"),
        engineerFinishes(1, 1),
      );
      deepEqual(
        await board.act("paladin@3,1 attacks impaler@5,1"),
        winning(paladinFinishes(0, 2), TEAM),
      );
      await endsInWin(board, "impaler@5,1");
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the engineer up first, and the paladin takes the impaler before the void monk falls", () =>
      withBoard("challenge024", async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("engineer@1,3 moves to 3,3"),
          engineerUp(4, 0),
        );
        deepEqual(
          await board.act("bazooka@8,1 attacks priestess@6,1"),
          rocket(3, true), // the engineer still picked up
        );
        deepEqual(
          await board.act("engineer@1,3 attacks voidmonk@5,2"),
          engineerHits(2, 1, false),
        );
        deepEqual(
          await board.act("paladin@3,1 attacks impaler@5,1"),
          paladinFinishes(1, 1),
        );
        deepEqual(
          await board.act("engineer@1,3 attacks voidmonk@5,2"),
          winning(engineerFinishes(0, 2), TEAM),
        );
        await endsInWin(board, "voidmonk@5,2");
      }));
  });
});
