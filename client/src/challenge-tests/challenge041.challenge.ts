// Meet the Tribe 6/7, "Think Carefully": a warrior, an axe thrower, a
// chieftain and two crystals, with a meat, a typhoon and a weapon on the
// dock, against an archer and a cleric at 15%, a wizard at half health and
// an archer at full, with two crystals; knock out all four within 5 AP.
// See harness.ts for how the board is played and what each Step records,
// and expected.ts for what every challenge shares.
//
// Every win is the same five actions. The axe takes archer@6,2 to half
// (re/README.md "The axe thrower's cut-down bonus"). The typhoon, cast left
// of them all, sweeps the humans right (re/README.md "The typhoon: a
// cast's push, and its sweep"): the archer up against the warrior, who
// executes it (re/README.md "The warrior's execute"), and the wizard four
// squares along row 3 from the chieftain, who lunges at it (re/README.md
// "The chieftain's lunge") and then spins (re/README.md "The chieftain's
// spin"), taking the wizard and the two weak ones now beside him.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  TEAM_KILL,
  TRIBE,
  WHEEL,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const AXE = "axethrower@5,1";
const WARRIOR = "warrior@8,2";
const CHIEFTAIN = "chieftain@1,3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const ARCHER_DEATH = "sound/Civ_Death_Archer_Element.mp3";

/** The ending sends the crystals Cheer and Defeated, clips their puppet doesn't have - expected.ts's CRYSTALS_CANT_CELEBRATE, for this board's four. */
const CRYSTALS_CANT_CELEBRATE = [
  "Crystal@2,0 showed Cheer, which it has no clip for",
  "Crystal@2,4 showed Cheer, which it has no clip for",
  "Crystal@6,0 showed Defeated, which it has no clip for",
  "Crystal@6,4 showed Defeated, which it has no clip for",
];

/** Where the typhoon can go: any square left of the three it has to sweep right. */
const TYPHOON_SQUARES = [0, 1, 2].flatMap((x) =>
  [0, 1, 2, 3, 4].map((y) => `${x},${y}`),
);

/**
 * The axe at archer@6,2: the axe thrower's 200 Power and its cut-down
 * bonus of 200, the archer being above half health, and no Defense against
 * it - 400, exactly half. With the bonus it throws with its Ability clip.
 */
const AXE_THROW: Step = step(4, {
  units: { "archer@6,2": { hp: [800, 400] } },
  clips: {
    [AXE]: ["IdleActive", "Ability", "IdleFull"],
    "archer@6,2": ["Damaged", "IdleWeak"],
  },
  sounds: [
    SELECT,
    PONDER,
    "sound/ORC_AxeThrower_Attack.mp3",
    "sound/ORC_AxeThrower_Axe_Thrown.mp3",
    DAMAGE,
  ],
  flyouts: ["400 over archer@6,2"],
});

/**
 * The typhoon: no damage, but the three humans it can move slide right,
 * each flinching with plain Damaged as it goes: archer@6,2 one square, up
 * against the warrior; the wizard two, to 5,3; and archer@2,2 two, onto the
 * Power square at 4,2, which rings as it lands. The cleric has a crystal
 * beside it, and the crystals never move. Each flinch has its own damage
 * sound, but from column 2, `square`'s, two come close enough together
 * for the set's 0.05s minimum gap to hold one back.
 */
function sweep(square: string): Step {
  return step(3, {
    units: {
      "archer@2,2": { at: ["2,2", "4,2"] },
      "wizard@3,3": { at: ["3,3", "5,3"] },
      "archer@6,2": { at: ["6,2", "7,2"] },
    },
    clips: {
      "archer@2,2": ["Damaged", "IdleWeak"],
      "wizard@3,3": ["Damaged", "IdleWeak"],
      "archer@6,2": ["Damaged", "IdleWeak"],
    },
    sounds: [
      "sound/ORC_Horn_Pickup.mp3",
      "sound/ORC_Horn_Deploy.mp3",
      DAMAGE,
      "sound/Game_Land_Sword.mp3",
      DAMAGE,
      ...(square.startsWith("2,") ? [] : [DAMAGE]),
    ],
  });
}

/**
 * The warrior executes archer@6,2, now beside it and Wounded at exactly
 * 400/800: the execute's flat 1,000,000 takes the 400 it has left. Its
 * three hits make the archer flinch twice - plain Damaged, ahead of a fall
 * - rest, and fall at the third.
 */
function executes(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { "archer@6,2": { hp: [400, 0], knockedOut: true } },
      clips: {
        [WARRIOR]: ["IdleActive", "Ability", "IdleFull"],
        "archer@6,2": ["Damaged", "Damaged", "IdleWeak", ...FALLS],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Warrior_Attack.mp3",
        DAMAGE,
        DAMAGE,
        DAMAGE,
        KO_PUNCH,
        ARCHER_DEATH,
      ],
      flyouts: ["400 over archer@6,2"],
    }),
    koCount: [ko, ko + 1],
  };
}

/** The chieftain lunges along row 3 at the wizard, four squares off, landing on 4,3 beside it: his 200 Power, which it has no Defense against. */
function lunge(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [CHIEFTAIN]: { at: ["1,3", "4,3"] },
        "wizard@3,3": { hp: [400, 200] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "AttackMove", "IdleFull"],
        "wizard@3,3": ["Damaged", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Chieftain_Dash.mp3",
        "sound/ORC_Cheiftain_CloseAttack.mp3",
        DAMAGE,
      ],
      flyouts: ["200 over wizard@3,3"],
    }),
    koCount: [ko, ko],
  };
}

/**
 * The chieftain's spin at the wizard: his 200 on it, and two-thirds of it
 * on the two now beside him, archer@2,2 at 4,2 and the cleric at 5,4 -
 * more than the 120 either has left. Three hurt plays his Ability clip.
 */
function spin(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        "archer@2,2": { hp: [120, 0], knockedOut: true },
        "wizard@3,3": { hp: [200, 0], knockedOut: true },
        "cleric@5,4": { hp: [120, 0], knockedOut: true },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability", "IdleFull"],
        "archer@2,2": FALLS,
        "wizard@3,3": FALLS,
        "cleric@5,4": FALLS,
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Cheiftain_Whirlwind.mp3",
        DAMAGE,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        "sound/Civ_Death_Wizard_Element.mp3",
        "sound/Civ_Death_Cleric_Element.mp3",
        ARCHER_DEATH,
      ],
      flyouts: [
        "200 over wizard@3,3",
        "120 over archer@2,2",
        "120 over cleric@5,4",
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** `won` as the last action: the player's side cheers, the enemy's crystals are beaten. */
function wins(won: Step): Step {
  return winning(
    {
      ...won,
      clips: {
        ...won.clips,
        "Crystal@6,0": ["Defeated"],
        "Crystal@6,4": ["Defeated"],
      },
    },
    ["Crystal@2,0", "Crystal@2,4", WARRIOR, AXE, CHIEFTAIN],
  );
}

/**
 * However the board was won: the meat and the weapon never played, the
 * player's side cheering, the enemy's crystals beaten, the humans down -
 * those the last action took still falling - and a card on to Warrior Time
 * (044).
 */
async function endsInWin(board: Board, spinLast: boolean): Promise<void> {
  deepEqual(board.game.rack, ["meat", null, "weapon", null, null, null]);
  const spun = spinLast ? "KnockedOut" : "KnockedOutIdle";
  await endsInVictory(
    board,
    "challenge041",
    {
      "Crystal@2,0": "Cheer",
      "Crystal@2,4": "Cheer",
      "Crystal@6,0": "Defeated",
      "Crystal@6,4": "Defeated",
      [WARRIOR]: "Cheer",
      [AXE]: "Cheer",
      [CHIEFTAIN]: "Cheer",
      "archer@2,2": spun,
      "wizard@3,3": spun,
      "cleric@5,4": spun,
      "archer@6,2": spinLast ? "KnockedOutIdle" : "KnockedOut",
    },
    NEXT_OR_BACK,
    nextBoard("challenge044", TRIBE),
  );
}

describe("challenge041 Think Carefully", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge041", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("Crystal@2,0", 9000, 9000, "IdleFull"),
        standing("Crystal@2,4", 9000, 9000, "IdleFull"),
        standing("Crystal@6,0", 9000, 9000, "IdleFull"),
        standing("Crystal@6,4", 9000, 9000, "IdleFull"),
        standing(WARRIOR, 800, 800, "IdleFull"),
        standing(AXE, 800, 800, "IdleFull"),
        standing(CHIEFTAIN, 1000, 1000, "IdleFull"),
        // healthFraction 0.15 and 0.5: IdleWeak.
        standing("archer@2,2", 120, 800, "IdleWeak"),
        standing("wizard@3,3", 400, 800, "IdleWeak"),
        standing("cleric@5,4", 120, 800, "IdleWeak"),
        standing("archer@6,2", 800, 800, "IdleFull"),
      ]);
      deepEqual(board.game.rack, [
        "meat",
        "typhoon",
        "weapon",
        null,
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

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge041", async (board) => {
      await board.tapNote();
      // Clear of the Power square, which would ring as a unit lands, and
      // of 8,1 and 8,3, the other side's deploy zone, where no unit may
      // step (re/README.md "The board's 0xd8 check").
      await runsOutOfActionPoints(
        board,
        [
          [CHIEFTAIN, "0,3"],
          [CHIEFTAIN, "0,2"],
          [AXE, "4,0"],
          [WARRIOR, "7,3"],
          [WARRIOR, "7,4"],
        ],
        "7,2",
      );
    }));

  it("wins: the axe, the typhoon, the warrior's execute, and the chieftain's lunge and spin", () =>
    withBoard(
      "challenge041",
      async (board) => {
        await board.tapNote();
        deepEqual(await board.act(`${AXE} attacks archer@6,2`), AXE_THROW);
        deepEqual(await board.act("typhoon at 0,0"), sweep("0,0"));
        deepEqual(
          await board.act(`${WARRIOR} attacks archer@6,2`),
          executes(2, 0),
        );
        deepEqual(
          await board.act(`${CHIEFTAIN} attacks wizard@3,3`),
          lunge(1, 1),
        );
        deepEqual(
          await board.act(`${CHIEFTAIN} attacks wizard@3,3`),
          wins(spin(0, 1)),
        );
        await endsInWin(board, true);
      },
      CRYSTALS_CANT_CELEBRATE,
    ));

  // The axe can't reach the archer once it's swept to 7,2, so the throw
  // always comes first.
  it("after the axe, the typhoon sweeps them right from any square in columns 0 to 2, and the wheel takes it back", () =>
    withBoard("challenge041", async (board) => {
      await board.tapNote();
      deepEqual(await board.act(`${AXE} attacks archer@6,2`), AXE_THROW);
      for (const square of TYPHOON_SQUARES) {
        deepEqual(await board.act(`typhoon at ${square}`), sweep(square));
        deepEqual(await board.wheel(), {
          ...step(3, {
            units: {
              "archer@2,2": { at: ["4,2", "2,2"] },
              "wizard@3,3": { at: ["5,3", "3,3"] },
              "archer@6,2": { at: ["7,2", "6,2"] },
            },
            sounds: [WHEEL],
          }),
          ap: [3, 4],
        });
        deepEqual(board.game.rack, [
          "meat",
          "typhoon",
          "weapon",
          null,
          null,
          null,
        ]);
      }
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the same, with the chieftain's lunge and spin before the warrior's execute", () =>
      withBoard(
        "challenge041",
        async (board) => {
          await board.tapNote();
          deepEqual(await board.act(`${AXE} attacks archer@6,2`), AXE_THROW);
          deepEqual(await board.act("typhoon at 2,4"), sweep("2,4"));
          deepEqual(
            await board.act(`${CHIEFTAIN} attacks wizard@3,3`),
            lunge(2, 0),
          );
          deepEqual(
            await board.act(`${CHIEFTAIN} attacks wizard@3,3`),
            spin(1, 0),
          );
          deepEqual(
            await board.act(`${WARRIOR} attacks archer@6,2`),
            wins(executes(0, 3)),
          );
          await endsInWin(board, false);
        },
        CRYSTALS_CANT_CELEBRATE,
      ));
  });
});
