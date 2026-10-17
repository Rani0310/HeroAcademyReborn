// Meet the Tribe 7/7 - the division's last - "Warrior Time": a chieftain
// and two warriors, with two meats, a typhoon and a weapon on the dock,
// against a gunner at 90%, a grenadier at 65% and an engineer at 45%;
// knock out all three within 5 AP. See harness.ts for how the board is
// played and what each Step records, and expected.ts for what every
// challenge shares.
//
// Every win is the chieftain's. He lunges at the gunner (re/README.md "The
// chieftain's lunge"), landing on 4,2. His next blow at it, from beside
// it, pulls the other two in beside him (re/README.md "The chieftain's
// spin") - from 6,2 after a walk, or from 4,2 once the typhoon has swept
// them left. Then a meat, and his spin, aimed at the grenadier, takes all
// three.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CONTINUE_ONLY,
  FIELD_LOOP,
  KO_PUNCH,
  PONDER,
  SELECT,
  TEAM_KILL,
  WHEEL,
  endsInVictory,
  goalNote,
  moved,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const CHIEFTAIN = "chieftain@1,2";
const GUNNER = "gunner@5,2";
const GRENADIER = "grenadier@6,0";
const ENGINEER = "engineer@6,4";
// The DWF_Damage set's first variant (see DAMAGE in expected.ts).
const DWARF_DAMAGE = "sound/DWF_Damaged_01.mp3";
const WHIRLWIND = "sound/ORC_Cheiftain_Whirlwind.mp3";

/** Where the typhoon can go: any square right of the two it has to sweep left. */
const TYPHOON_SQUARES = [7, 8].flatMap((x) =>
  [0, 1, 2, 3, 4].map((y) => `${x},${y}`),
);

/**
 * The chieftain lunges along row 2 at the gunner, four squares off, landing
 * on 4,2 beside it: his 200 Power, which it has no Defense against. It
 * flinches with plain Damaged and rests Idle, still above half health.
 */
const LUNGE: Step = step(4, {
  units: {
    [CHIEFTAIN]: { at: ["1,2", "4,2"] },
    [GUNNER]: { hp: [720, 520] },
  },
  clips: {
    [CHIEFTAIN]: ["IdleActive", "AttackMove", "IdleFull"],
    [GUNNER]: ["Damaged", "Idle"],
  },
  sounds: [
    SELECT,
    PONDER,
    "sound/ORC_Chieftain_Dash.mp3",
    "sound/ORC_Cheiftain_CloseAttack.mp3",
    DWARF_DAMAGE,
  ],
  flyouts: [`200 over ${GUNNER}`],
});

/**
 * The typhoon, cast right of them all: the grenadier and the engineer slide
 * two squares left, to 4,0 and 4,4, flinching as they go - both at once, so
 * their damage sound plays once. The gunner would go left too, but the
 * chieftain stands there.
 */
const SWEEP: Step = step(3, {
  units: {
    [GRENADIER]: { at: ["6,0", "4,0"] },
    [ENGINEER]: { at: ["6,4", "4,4"] },
  },
  clips: {
    [GRENADIER]: ["Damaged", "Idle"],
    [ENGINEER]: ["Damaged", "IdleWeak"],
  },
  sounds: [
    "sound/ORC_Horn_Pickup.mp3",
    "sound/ORC_Horn_Deploy.mp3",
    DWARF_DAMAGE,
  ],
});

/**
 * The chieftain's blow at the gunner from beside it: 200 more, and the
 * grenadier and the engineer, two squares off, are pulled a square toward
 * him (`pulls`, from and to), each flinching with plain Damaged - which
 * sounds before the blow lands. It plays his Ability clip. Still `held`
 * from his walk, he goes without the pick-up.
 */
function pullsIn(
  pulls: { grenadier: [string, string]; engineer: [string, string] },
  held: boolean,
): Step {
  return step(2, {
    units: {
      [GUNNER]: { hp: [520, 320] },
      [GRENADIER]: { at: pulls.grenadier },
      [ENGINEER]: { at: pulls.engineer },
    },
    clips: {
      [CHIEFTAIN]: [
        ...(held ? [] : ["IdleActive" as AnimName]),
        "Ability",
        "IdleFull",
      ],
      [GUNNER]: ["Damaged", "IdleWeak"],
      [GRENADIER]: ["Damaged", "Idle"],
      [ENGINEER]: ["Damaged", "IdleWeak"],
    },
    sounds: [
      ...(held ? [] : [SELECT, PONDER]),
      WHIRLWIND,
      DWARF_DAMAGE,
      DWARF_DAMAGE,
    ],
    flyouts: [`200 over ${GUNNER}`],
  });
}

/** A meat on the chieftain: his Power x2.75 for his next attack. He's at full health, so its heal does nothing. */
const MEAT: Step = step(1, {
  clips: { [CHIEFTAIN]: ["UpgradeScroll", "IdleFull"] },
  sounds: ["sound/ORC_Meat_Pickup.mp3", "sound/ORC_Meat_Deploy.mp3"],
});

/**
 * The meat-fed spin at the grenadier, all three now beside him: 550 Power,
 * a big attack (AbilityBig, and the Windstorm! banner), all of it on the
 * grenadier and two-thirds, 365, on each of the others - more than any of
 * them has left. Its three hits make each flinch twice - plain Damaged,
 * ahead of a fall - before falling at the third. The warriors cheer too.
 */
const WINDSTORM: Step = winning(
  {
    ...step(0, {
      units: {
        [GUNNER]: { hp: [320, 0], knockedOut: true },
        [GRENADIER]: { hp: [520, 0], knockedOut: true },
        [ENGINEER]: { hp: [360, 0], knockedOut: true },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "AbilityBig", "IdleFull"],
        ...Object.fromEntries(
          [GUNNER, GRENADIER, ENGINEER].map((u) => [
            u,
            ["Damaged", "Damaged", "KnockedOut", "KnockedOutIdle"],
          ]),
        ),
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/Orc_Cheiftain_Whirlwind_2.mp3",
        DWARF_DAMAGE,
        DWARF_DAMAGE,
        DWARF_DAMAGE,
        KO_PUNCH,
        "sound/DWF_Gunner_KO.mp3",
        KO_PUNCH,
        KO_PUNCH,
      ],
      flyouts: [
        `520 over ${GRENADIER}`,
        `320 over ${GUNNER}`,
        `360 over ${ENGINEER}`,
      ],
      banners: [`Windstorm! over ${CHIEFTAIN}`],
    }),
    koCount: [0, 3],
  },
  [CHIEFTAIN, "warrior@5,1", "warrior@5,3"],
);

/**
 * However the board was won - the division's last challenge, so the card
 * has nowhere further to go: the dock less a meat and whatever else was
 * played, the three orcs cheering, and all three dwarves down.
 */
async function endsInWin(board: Board, rack: (string | null)[]): Promise<void> {
  deepEqual(board.game.rack, rack);
  await endsInVictory(
    board,
    "challenge044",
    {
      [CHIEFTAIN]: "Cheer",
      "warrior@5,1": "Cheer",
      "warrior@5,3": "Cheer",
      [GUNNER]: "KnockedOutIdle",
      [GRENADIER]: "KnockedOutIdle",
      [ENGINEER]: "KnockedOutIdle",
    },
    CONTINUE_ONLY,
    "leave",
  );
}

describe("challenge044 Warrior Time", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge044", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing(CHIEFTAIN, 1000, 1000, "IdleFull"),
        standing("warrior@5,1", 800, 800, "IdleFull"),
        standing("warrior@5,3", 800, 800, "IdleFull"),
        // healthFraction 0.9 and 0.65: Idle, above half health; 0.45:
        // IdleWeak.
        standing(GUNNER, 720, 800, "Idle"),
        standing(GRENADIER, 520, 800, "Idle"),
        standing(ENGINEER, 360, 800, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "meat",
        "meat",
        "typhoon",
        "weapon",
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
    withBoard("challenge044", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          [CHIEFTAIN, "1,1"],
          [CHIEFTAIN, "0,1"],
          ["warrior@5,1", "4,1"],
          ["warrior@5,3", "4,3"],
          ["warrior@5,3", "4,4"],
        ],
        "3,3",
      );
    }));

  it("wins: the chieftain lunges at the gunner, walks past it to 6,2 to pull the others in, and, fed a meat, spins through all three", () =>
    withBoard("challenge044", async (board) => {
      await board.tapNote();
      deepEqual(await board.act(`${CHIEFTAIN} attacks ${GUNNER}`), LUNGE);
      // The lunge put him down: he's picked up again.
      deepEqual(
        await board.act(`${CHIEFTAIN} moves to 6,2`),
        moved(CHIEFTAIN, "6,2", 3, "4,2"),
      );
      deepEqual(
        await board.act(`${CHIEFTAIN} attacks ${GUNNER}`),
        pullsIn({ grenadier: ["6,0", "6,1"], engineer: ["6,4", "6,3"] }, true),
      );
      deepEqual(await board.act(`meat on ${CHIEFTAIN}`), MEAT);
      deepEqual(
        await board.act(`${CHIEFTAIN} attacks ${GRENADIER}`),
        WINDSTORM,
      );
      await endsInWin(board, [null, "meat", "typhoon", "weapon", null, null]);
    }));

  it("the typhoon sweeps the same from any square in columns 7 and 8, and the wheel takes it back", () =>
    withBoard("challenge044", async (board) => {
      await board.tapNote();
      deepEqual(await board.act(`${CHIEFTAIN} attacks ${GUNNER}`), LUNGE);
      for (const square of TYPHOON_SQUARES) {
        deepEqual(await board.act(`typhoon at ${square}`), SWEEP);
        deepEqual(await board.wheel(), {
          ...step(3, {
            units: {
              [GRENADIER]: { at: ["4,0", "6,0"] },
              [ENGINEER]: { at: ["4,4", "6,4"] },
            },
            sounds: [WHEEL],
          }),
          ap: [3, 4],
        });
        deepEqual(board.game.rack, [
          "meat",
          "meat",
          "typhoon",
          "weapon",
          null,
          null,
        ]);
      }
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the chieftain lunges at the gunner, the typhoon sweeps the others to his column for him to pull in, and, fed a meat, he spins through all three", () =>
      withBoard("challenge044", async (board) => {
        await board.tapNote();
        deepEqual(await board.act(`${CHIEFTAIN} attacks ${GUNNER}`), LUNGE);
        deepEqual(await board.act("typhoon at 7,0"), SWEEP);
        deepEqual(
          await board.act(`${CHIEFTAIN} attacks ${GUNNER}`),
          pullsIn(
            { grenadier: ["4,0", "4,1"], engineer: ["4,4", "4,3"] },
            false,
          ),
        );
        deepEqual(await board.act(`meat on ${CHIEFTAIN}`), MEAT);
        deepEqual(
          await board.act(`${CHIEFTAIN} attacks ${GRENADIER}`),
          WINDSTORM,
        );
        await endsInWin(board, [null, "meat", null, "weapon", null, null]);
      }));
  });
});
