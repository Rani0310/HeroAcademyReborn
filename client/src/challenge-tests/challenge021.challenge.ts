// Meet the Dwarves 2/7, "Pick Me, Pick Me!": nothing on the board but the
// two crystals, both at 15%, and a dock of a grenadier, a gunner, an
// annihilator (the bazooka), an engineer, a paladin and a weapon, to be
// played one at a time onto the deploy square at 3,2; destroy the enemy
// crystal within 5 AP. Four Assault Boost squares (VictoryDamageAdd) add
// to every hit the player's side lands on a crystal: 420 with the
// engineer on one (re/README.md "Crystal squares and the engineer's
// PremiumBonus"). See harness.ts for how the board is played and what each
// Step records, and expected.ts for what every challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import {
  AT_THE_WHEEL,
  CRYSTAL_KILL,
  DWARVES,
  FIELD_LOOP,
  NEXT_OR_BACK,
  OUT_OF_AP,
  PONDER,
  SELECT,
  WHEEL,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  standing,
  step,
  winning,
} from "./expected.js";

const FIRE = "sound/DWF_Bazooka_Fire.mp3";
const EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
const CRYSTAL_DAMAGE = "sound/Game_Crystal_Damage_1.mp3";
const CRYSTAL_DESTROY = "sound/Game_Crystal_Destroy.mp3";

/** The ending sends the player's crystal Cheer, a clip its puppet doesn't have - the gap expected.ts's CRYSTALS_CANT_CELEBRATE lists for the Council's crystals. */
const CRYSTAL_CANT_CHEER = [
  "Crystal@2,2 showed Cheer, which it has no clip for",
];

/** A unit off the dock onto the deploy square at 3,2. */
function deploys(unit: "bazooka" | "engineer", ap: number): Step {
  return step(ap, {
    units: { [`${unit}@3,2`]: { at: ["", "3,2"] } },
    clips: { [`${unit}@3,2`]: ["Deploy", "IdleFull"] },
    sounds: [
      "sound/Game_Pickup_CharacterTile_Generic.mp3",
      "sound/Game_Place_CharacterTile.mp3",
    ],
  });
}

/**
 * The bazooka's rocket on the crystal at `crystal`, three tiles off, for
 * `hit`. The blast's splash finds nobody around the crystal, and a
 * crystal can't be knocked back.
 */
function rocket(crystal: number, hit: number, ap: number): Step {
  return step(ap, {
    units: { "Crystal@6,2": { hp: [crystal, crystal - hit] } },
    clips: {
      "bazooka@3,2": ["IdleActive", "Attack", "IdleFull"],
      "Crystal@6,2": ["Damaged", "IdleWeak"],
    },
    sounds: [SELECT, PONDER, FIRE, CRYSTAL_DAMAGE, EXPLOSION],
    flyouts: [`${hit} over Crystal@6,2`],
  });
}

/** The rocket that breaks the crystal's last `crystal`, with everyone of the player's on the board, `team`, cheering. */
function breaksCrystal(crystal: number, team: string[]): Step {
  return winning(
    {
      ...step(0, {
        units: { "Crystal@6,2": { hp: [crystal, 0], knockedOut: true } },
        clips: {
          "bazooka@3,2": ["IdleActive", "Attack", "IdleFull"],
          "Crystal@6,2": ["KnockedOut", "KnockedOutIdle"],
        },
        sounds: [SELECT, PONDER, FIRE, CRYSTAL_DESTROY, EXPLOSION],
        flyouts: [`${crystal} over Crystal@6,2`],
      }),
      koCount: [0, 1],
    },
    ["Crystal@2,2", ...team],
  );
}

/** However the board was won: the dock less what was played, the player's side cheering over the crystal still coming apart, and a card on to Weakened Foes (020). */
async function endsInWin(
  board: Board,
  rack: (string | null)[],
  team: string[],
): Promise<void> {
  deepEqual(board.game.rack, rack);
  await endsInVictory(
    board,
    "challenge021",
    {
      "Crystal@2,2": "Cheer",
      ...Object.fromEntries(team.map((unit) => [unit, "Cheer"])),
      "Crystal@6,2": "KnockedOut",
    },
    NEXT_OR_BACK,
    nextBoard("challenge020", DWARVES),
  );
}

/** The engineer onto the Assault Boost square at `to`, and the bazooka's two rockets of 720: its 300 Power and the engineer's 420. */
async function engineerOnSquare(board: Board, to: string): Promise<void> {
  await board.tapNote();
  deepEqual(await board.act("engineer at 3,2"), deploys("engineer", 4));
  const walk = moved("engineer@3,2", to, 3);
  deepEqual(await board.act(`engineer@3,2 moves to ${to}`), {
    ...walk,
    sounds: [...walk.sounds, "sound/Game_Land_X.mp3"],
  });
  deepEqual(await board.act("bazooka at 3,2"), deploys("bazooka", 2));
  deepEqual(
    await board.act("bazooka@3,2 attacks Crystal@6,2"),
    rocket(1350, 720, 1),
  );
  deepEqual(
    await board.act("bazooka@3,2 attacks Crystal@6,2"),
    breaksCrystal(630, ["engineer@3,2", "bazooka@3,2"]),
  );
  await endsInWin(
    board,
    ["grenadier", "gunner", null, null, "paladin", "weapon"],
    ["engineer@3,2", "bazooka@3,2"],
  );
}

describe("challenge021 Pick Me, Pick Me!", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge021", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(CRYSTAL_KILL));
      // healthFraction="0.15" of their 9000.
      deepEqual(board.units(), [
        standing("Crystal@2,2", 1350, 9000, "IdleWeak"),
        standing("Crystal@6,2", 1350, 9000, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "grenadier",
        "gunner",
        "bazooka",
        "engineer",
        "paladin",
        "weapon",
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

  // Nothing starts on the board to move, so expected.ts's
  // runsOutOfActionPoints doesn't fit: the engineer is played first, and
  // walks the other four - clear of the premium squares, which would ring
  // as it lands.
  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge021", async (board) => {
      await board.tapNote();
      deepEqual(await board.act("engineer at 3,2"), deploys("engineer", 4));
      deepEqual(
        await board.act("engineer@3,2 moves to 3,1"),
        moved("engineer@3,2", "3,1", 3),
      );
      deepEqual(
        await board.act("engineer@3,2 moves to 2,1"),
        moved("engineer@3,2", "2,1", 2, "3,1", true),
      );
      deepEqual(
        await board.act("engineer@3,2 moves to 2,0"),
        moved("engineer@3,2", "2,0", 1, "2,1", true),
      );
      deepEqual(await board.act("engineer@3,2 moves to 1,1"), {
        ...moved("engineer@3,2", "1,1", 0, "2,0", true),
        note: OUT_OF_AP,
        arrow: AT_THE_WHEEL,
      });
      // A tap takes the last move back, and the note and arrow with it.
      deepEqual(await board.wheel(), {
        ...step(0, {
          units: { "engineer@3,2": { at: ["1,1", "2,0"] } },
          sounds: [WHEEL],
        }),
        ap: [0, 1],
      });
      deepEqual(await board.act("engineer@3,2 moves to 0,0"), {
        ...moved("engineer@3,2", "0,0", 0, "2,0"),
        note: OUT_OF_AP,
        arrow: AT_THE_WHEEL,
      });
      // A hold takes back the whole turn: the engineer goes back to the dock.
      deepEqual(await board.wheel(true), {
        ...step(0, {
          units: { "engineer@3,2": { removed: true } },
          sounds: [WHEEL],
        }),
        ap: [0, 5],
      });
      deepEqual(board.game.rack, [
        "grenadier",
        "gunner",
        "bazooka",
        "engineer",
        "paladin",
        "weapon",
      ]);
    }));

  it("wins: the bazooka, armed with the weapon, breaks the crystal in three rockets", () =>
    withBoard(
      "challenge021",
      async (board) => {
        await board.tapNote();
        deepEqual(await board.act("bazooka at 3,2"), deploys("bazooka", 4));
        deepEqual(
          await board.act("weapon on bazooka@3,2"),
          step(3, {
            clips: { "bazooka@3,2": ["UpgradeWeapon", "IdleFull"] },
            sounds: ["sound/Touch_Sword.mp3", "sound/Game_Equip_Sword.mp3"],
          }),
        );
        // 300 Power, x1.5 for the weapon: 450, a third of the crystal's
        // 1350. Unarmed, four rockets would leave it 150.
        deepEqual(
          await board.act("bazooka@3,2 attacks Crystal@6,2"),
          rocket(1350, 450, 2),
        );
        deepEqual(
          await board.act("bazooka@3,2 attacks Crystal@6,2"),
          rocket(900, 450, 1),
        );
        deepEqual(
          await board.act("bazooka@3,2 attacks Crystal@6,2"),
          breaksCrystal(450, ["bazooka@3,2"]),
        );
        await endsInWin(
          board,
          ["grenadier", "gunner", null, "engineer", "paladin", null],
          ["bazooka@3,2"],
        );
      },
      CRYSTAL_CANT_CHEER,
    ));

  // Every other way to win the search found (see the top of expected.ts):
  // the engineer first, onto either Assault Boost square in front of the
  // deploy square, then the bazooka.
  describe("other ways to win", () => {
    for (const to of ["3,4", "3,0"]) {
      it(`the engineer onto the Assault Boost square at ${to}, and the bazooka's two rockets break the crystal`, () =>
        withBoard(
          "challenge021",
          (board) => engineerOnSquare(board, to),
          CRYSTAL_CANT_CHEER,
        ));
    }
  });
});
