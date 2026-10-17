// Meet the Dwarves 4/7, "Outnumbered": a lone annihilator (the bazooka)
// and a crystal, with a shatter on the dock, against five knights packed
// in front of their crystal at 15%; destroy it within 5 AP. See harness.ts
// for how the board is played and what each Step records, and expected.ts
// for what every challenge shares.
//
// The bazooka's rocket blasts every unit around what it hits for a fifth
// of its 300, and shoves them a tile straight away from it; the unit hit
// stays put, and so does a crystal, which can't be shoved (re/README.md
// "On-hit debuffs and who can be shoved"). It also leaves what it hit with
// physicalWeaknessDebuff, -50 Defense, which is what makes the shatter's
// 600 worth 900 on the crystal.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CRYSTAL_KILL,
  DAMAGE,
  DWARVES,
  FIELD_LOOP,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const FIRE = "sound/DWF_Bazooka_Fire.mp3";
const EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
const CRYSTAL_DAMAGE = "sound/Game_Crystal_Damage_1.mp3";
const CRYSTAL_DESTROY = "sound/Game_Crystal_Destroy.mp3";
/** Tapping the shatter on the dock, and it drilling into the crystal. */
const SHATTER_PICKED_UP = "sound/DWF_Item_Pickup_Drill.mp3";
const SHATTER_USED = "sound/DWF_Item_Drill.mp3";
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];

/** The ending sends the player's crystal Cheer, a clip its puppet doesn't have - the gap expected.ts's CRYSTALS_CANT_CELEBRATE lists for the Council's crystals. */
const CRYSTAL_CANT_CHEER = [
  "Crystal@1,2 showed Cheer, which it has no clip for",
];

const KNIGHTS = [
  "knight@6,1",
  "knight@6,2",
  "knight@6,3",
  "knight@5,1",
  "knight@5,3",
];

/**
 * The first rocket, on one of the two knights in front, 300 of magic,
 * which the knights don't resist, and 60 on the two behind it beside the
 * crystal, which it shoves aside - clearing knight@6,2 out of the line
 * from the bazooka to the crystal.
 */
const OPENING_ROCKET: Record<string, Step> = {
  "knight@5,1": step(4, {
    units: {
      "knight@6,1": { hp: [1000, 940], at: ["6,1", "7,1"] },
      "knight@6,2": { hp: [1000, 940], at: ["6,2", "7,3"] },
      "knight@5,1": { hp: [1000, 700] },
    },
    clips: {
      "bazooka@3,2": ATTACKS,
      "knight@6,1": ["DamagedMagic", "Idle"],
      "knight@6,2": ["DamagedMagic", "Idle"],
      "knight@5,1": ["DamagedMagic", "Idle"],
    },
    sounds: [SELECT, PONDER, FIRE, DAMAGE, EXPLOSION],
    flyouts: [
      "300 over knight@5,1",
      "60 over knight@6,1",
      "60 over knight@6,2",
    ],
  }),
  "knight@5,3": step(4, {
    units: {
      "knight@6,2": { hp: [1000, 940], at: ["6,2", "7,1"] },
      "knight@6,3": { hp: [1000, 940], at: ["6,3", "7,3"] },
      "knight@5,3": { hp: [1000, 700] },
    },
    clips: {
      "bazooka@3,2": ATTACKS,
      "knight@6,2": ["DamagedMagic", "Idle"],
      "knight@6,3": ["DamagedMagic", "Idle"],
      "knight@5,3": ["DamagedMagic", "Idle"],
    },
    sounds: [SELECT, PONDER, FIRE, DAMAGE, EXPLOSION],
    flyouts: [
      "300 over knight@5,3",
      "60 over knight@6,2",
      "60 over knight@6,3",
    ],
  }),
};

/**
 * Picked up again after its move: the rocket on the crystal, 300
 * of its 1350, and 60 on the three knights now around it, shoved clear of
 * it - so the next blast there finds nobody. Which knights stood where
 * depends on which the opening rocket hit.
 */
function crystalRocket(first: string): Step {
  const fromFiveOne = first === "knight@5,1";
  return step(2, {
    units: {
      "Crystal@7,2": { hp: [1350, 1050] },
      "knight@6,1": fromFiveOne
        ? { hp: [940, 880], at: ["7,1", "7,0"] }
        : { hp: [1000, 940], at: ["6,1", "5,0"] },
      "knight@6,2": fromFiveOne
        ? { hp: [940, 880], at: ["7,3", "7,4"] }
        : { hp: [940, 880], at: ["7,1", "7,0"] },
      "knight@6,3": fromFiveOne
        ? { hp: [1000, 940], at: ["6,3", "5,4"] }
        : { hp: [940, 880], at: ["7,3", "7,4"] },
    },
    clips: {
      "bazooka@3,2": ["IdleActive", "Attack", "IdleFull"],
      "Crystal@7,2": ["Damaged", "IdleWeak"],
      "knight@6,1": ["DamagedMagic", "Idle"],
      "knight@6,2": ["DamagedMagic", "Idle"],
      "knight@6,3": ["DamagedMagic", "Idle"],
    },
    sounds: [SELECT, PONDER, FIRE, CRYSTAL_DAMAGE, DAMAGE, EXPLOSION],
    flyouts: [
      "300 over Crystal@7,2",
      "60 over knight@6,1",
      "60 over knight@6,2",
      "60 over knight@6,3",
    ],
  });
}

/** Every knight still standing takes its Defeated pose as the ending starts. */
const KNIGHTS_DEFEATED = Object.fromEntries(
  KNIGHTS.map((k) => [k, ["Defeated"] as AnimName[]]),
);

/**
 * The shatter on the crystal: 600 Power, physical, through the -50 Defense
 * the rocket left it with - 900 - and nothing else, its splash reaching
 * only crystals. From 1050 that leaves 150; after a second rocket, 750 is
 * all there is, and it breaks.
 */
const SHATTER = step(1, {
  units: { "Crystal@7,2": { hp: [1050, 150] } },
  clips: { "Crystal@7,2": ["Damaged", "IdleWeak"] },
  sounds: [SHATTER_PICKED_UP, SHATTER_USED, CRYSTAL_DAMAGE],
  flyouts: ["900 over Crystal@7,2"],
});
const SHATTER_BREAKS = winning(
  {
    ...step(0, {
      units: { "Crystal@7,2": { hp: [750, 0], knockedOut: true } },
      clips: {
        "Crystal@7,2": ["KnockedOut", "KnockedOutIdle"],
        ...KNIGHTS_DEFEATED,
      },
      sounds: [SHATTER_PICKED_UP, SHATTER_USED, CRYSTAL_DESTROY],
      flyouts: ["750 over Crystal@7,2"],
    }),
    koCount: [0, 1],
  },
  ["bazooka@3,2", "Crystal@1,2"],
);

/** A second rocket on the crystal from 1050, with nobody left around it. */
const SECOND_ROCKET = step(1, {
  units: { "Crystal@7,2": { hp: [1050, 750] } },
  clips: {
    "bazooka@3,2": ATTACKS,
    "Crystal@7,2": ["Damaged", "IdleWeak"],
  },
  sounds: [SELECT, PONDER, FIRE, CRYSTAL_DAMAGE, EXPLOSION],
  flyouts: ["300 over Crystal@7,2"],
});
/** The rocket that breaks the crystal's last 150, after the shatter. */
const ROCKET_BREAKS = winning(
  {
    ...step(0, {
      units: { "Crystal@7,2": { hp: [150, 0], knockedOut: true } },
      clips: {
        "bazooka@3,2": ATTACKS,
        "Crystal@7,2": ["KnockedOut", "KnockedOutIdle"],
        ...KNIGHTS_DEFEATED,
      },
      sounds: [SELECT, PONDER, FIRE, CRYSTAL_DESTROY, EXPLOSION],
      flyouts: ["150 over Crystal@7,2"],
    }),
    koCount: [0, 1],
  },
  ["bazooka@3,2", "Crystal@1,2"],
);

/**
 * However the board was won: the shatter gone from the dock, the bazooka
 * and the player's crystal cheering, every knight Defeated, and the
 * crystal still coming apart as the ending starts. A card on to Team
 * Effort (024).
 */
async function endsInWin(board: Board): Promise<void> {
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge022",
    {
      "bazooka@3,2": "Cheer",
      "Crystal@1,2": "Cheer",
      "Crystal@7,2": "KnockedOut",
      ...Object.fromEntries(KNIGHTS.map((k) => [k, "Defeated"])),
    },
    NEXT_OR_BACK,
    nextBoard("challenge024", DWARVES),
  );
}

/**
 * A rocket on `first`, the bazooka up to `to`, three tiles or two from
 * the crystal, a rocket on the crystal, and the shatter and a last rocket
 * in either order.
 */
async function plays(
  board: Board,
  first: string,
  to: string,
  shatterLast: boolean,
): Promise<void> {
  await board.tapNote();
  deepEqual(
    await board.act(`bazooka@3,2 attacks ${first}`),
    OPENING_ROCKET[first],
  );
  deepEqual(
    await board.act(`bazooka@3,2 moves to ${to}`),
    moved("bazooka@3,2", to, 3),
  );
  deepEqual(
    await board.act("bazooka@3,2 attacks Crystal@7,2"),
    crystalRocket(first),
  );
  if (shatterLast) {
    deepEqual(
      await board.act("bazooka@3,2 attacks Crystal@7,2"),
      SECOND_ROCKET,
    );
    deepEqual(await board.act("shatter on Crystal@7,2"), SHATTER_BREAKS);
  } else {
    deepEqual(await board.act("shatter on Crystal@7,2"), SHATTER);
    deepEqual(
      await board.act("bazooka@3,2 attacks Crystal@7,2"),
      ROCKET_BREAKS,
    );
  }
  await endsInWin(board);
}

describe("challenge022 Outnumbered", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge022", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(CRYSTAL_KILL));
      deepEqual(board.units(), [
        standing("bazooka@3,2", 650, 650, "IdleFull"),
        standing("Crystal@1,2", 9000, 9000, "IdleFull"),
        // healthFraction="0.15" of its 9000.
        standing("Crystal@7,2", 1350, 9000, "IdleWeak"),
        ...KNIGHTS.map((k) => standing(k, 1000, 1000, "IdleFull")),
      ]);
      deepEqual(board.game.rack, ["shatter", null, null, null, null, null]);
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
    withBoard("challenge022", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["bazooka@3,2", "2,2"],
          ["bazooka@3,2", "2,1"],
          ["bazooka@3,2", "2,0"],
          ["bazooka@3,2", "3,0"],
          ["bazooka@3,2", "3,1"],
        ],
        "4,0",
      );
    }));

  it("wins: a rocket clears a knight out of the way, the bazooka steps up to rocket the crystal, and the shatter and one more rocket break it", () =>
    withBoard(
      "challenge022",
      (board) => plays(board, "knight@5,1", "4,2", false),
      CRYSTAL_CANT_CHEER,
    ));

  // Every other way to win the search found (see the top of expected.ts):
  // the opening rocket on either knight in front, the bazooka to 4,2 or
  // 5,2 - its rockets are the same from either - and the shatter before
  // the last rocket or after it.
  describe("other ways to win", () => {
    for (const first of ["knight@5,1", "knight@5,3"]) {
      for (const to of ["4,2", "5,2"]) {
        for (const shatterLast of [false, true]) {
          if (first === "knight@5,1" && to === "4,2" && !shatterLast) continue;
          it(`the opening rocket on ${first}, the bazooka to ${to}, and ${shatterLast ? "a second rocket, then the shatter" : "the shatter, then a second rocket"}`, () =>
            withBoard(
              "challenge022",
              (board) => plays(board, first, to, shatterLast),
              CRYSTAL_CANT_CHEER,
            ));
        }
      }
    }
  });
});
