// Meet the Dark Elves 4/7, "Hard Target": a necromancer, two void monks and
// a crystal, with a Soul Harvest and a weapon on the dock, against twelve
// knights - seven of them at 10% - guarding their crystal at 5%; destroy it
// within 5 AP. See harness.ts for how the board is played and what each
// Step records, and expected.ts for what every challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  DARK_ELVES,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  downed,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const SPELL = "sound/Civ_DarkElf_Attack_Spell_1.mp3";
const NECRO_ATTACK = "sound/DE-Necro_Attack.mp3";
const KNIGHT_DEATH = "sound/Civ_Death_Knight_Element.mp3";
const CRYSTAL_DAMAGE = "sound/Game_Crystal_Damage_1.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];

/** The ending sends the player's crystal Cheer, a clip its puppet doesn't have - the gap expected.ts's CRYSTALS_CANT_CELEBRATE lists for the Council's crystals. */
const CRYSTAL_CANT_CHEER = [
  "Crystal@0,2 showed Cheer, which it has no clip for",
];

/** The twelve knights, in the board's order, and which of them start at 10% - 100 of their 1000. */
const KNIGHTS = [
  "knight@6,1",
  "knight@6,2",
  "knight@6,3",
  "knight@7,0",
  "knight@7,1",
  "knight@7,2",
  "knight@7,3",
  "knight@7,4",
  "knight@8,0",
  "knight@8,1",
  "knight@8,3",
  "knight@8,4",
];
const AT_TEN_PERCENT = new Set([
  "knight@6,1",
  "knight@6,2",
  "knight@6,3",
  "knight@7,0",
  "knight@7,2",
  "knight@7,4",
]);

/** The knights each Soul Harvest catches, by where it's cast: those in the 3x3 square around it. Their crystal at 8,2 is in every one. */
const BLASTS: Record<string, string[]> = {
  "7,2": KNIGHTS.filter((k) => /@[678],[123]$/.test(k)),
  "7,1": KNIGHTS.filter((k) => /@[678],[012]$/.test(k)),
  "7,3": KNIGHTS.filter((k) => /@[678],[234]$/.test(k)),
};

/** The knights a Soul Harvest at `at` knocks out: those at 10% it catches. */
const knockedBy = (at: string) =>
  BLASTS[at]!.filter((k) => AT_TEN_PERCENT.has(k));

/**
 * The Soul Harvest at `at`: 100 of magic to everything around it. The
 * knights at 100 go down, those at 1000 drop to 900, and the crystal to
 * 350. What it took from the knights, not the crystal, is shared among the
 * necromancer and the void monks as if there were three more of them,
 * rounded to 5 - onto their max HP and their health alike (re/README.md
 * "Soul Harvest"): 800 / 6 = 133, +135, when it catches eight knights;
 * 700 / 6 = 116, +115, when it catches seven.
 */
function harvest(at: string): Step {
  const caught = BLASTS[at]!;
  const knocked = knockedBy(at);
  const share = caught.length === 8 ? 135 : 115;
  const ours = ["necromancer@2,2", "voidmonk@2,0", "voidmonk@2,4"];
  return {
    ...step(4, {
      units: {
        ...Object.fromEntries(
          ours.map((u) => [u, { hp: [800, 800 + share] as [number, number] }]),
        ),
        ...Object.fromEntries(
          caught.map((k) => [
            k,
            knocked.includes(k)
              ? { hp: [100, 0] as [number, number], knockedOut: true }
              : { hp: [1000, 900] as [number, number] },
          ]),
        ),
        "Crystal@8,2": { hp: [450, 350] },
      },
      clips: {
        ...Object.fromEntries(
          caught.map((k) => [
            k,
            knocked.includes(k) ? FALLS : ["DamagedMagic", "Idle"],
          ]),
        ),
        "Crystal@8,2": ["Damaged", "IdleWeak"],
      },
      sounds: [
        "sound/Game_Pickup_CharacterTile_Generic.mp3",
        "sound/Civ_DarkElf_Inferno_Explosion.mp3",
        DAMAGE,
        ...knocked.map(() => KO_PUNCH),
        CRYSTAL_DAMAGE,
        ...knocked.map(() => KNIGHT_DEATH),
      ],
      flyouts: [
        ...caught.map((k) => `100 over ${k}`),
        "100 over Crystal@8,2",
        ...ours.map((u) => `+${share} over ${u}`),
      ],
    }),
    koCount: [0, knocked.length],
  };
}

/**
 * Still held from its move, so no pick-up: the necromancer's Ability
 * raises a phantom from the knight's body on the Power square at 7,2. The
 * phantom stands unseen in its rest pose until it rises.
 */
const RAISE: Step = {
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
};

/** A hit on the crystal at 350 that leaves it 150: the phantom's 100 Power, +100 for its Power square, or the necromancer's 200 - held from its move, without the pick-up. */
function crystalHit(by: "phantom" | "necromancer"): Step {
  return {
    ...step(1, {
      units: { "Crystal@8,2": { hp: [350, 150] } },
      clips: {
        ...(by === "phantom"
          ? { "phantom@7,2": ATTACKS }
          : { "necromancer@2,2": ["Attack", "IdleFull"] as AnimName[] }),
        "Crystal@8,2": ["Damaged", "IdleWeak"],
      },
      sounds: [
        ...(by === "phantom" ? [SELECT, PONDER, SPELL] : [NECRO_ATTACK]),
        CRYSTAL_DAMAGE,
      ],
      flyouts: ["200 over Crystal@8,2"],
    }),
    koCount: [4, 4],
  };
}

/**
 * The win: the phantom's or the necromancer's 200 on the crystal's last
 * 150, after a Soul Harvest at `at`. Every knight still standing takes
 * its Defeated pose. The board is still busy 1.5s into the ending - the
 * crystal coming apart - so the step runs on past the celebration's
 * sting.
 */
function breaksCrystal(by: "phantom" | "necromancer", at: string): Step {
  const attacker = by === "phantom" ? "phantom@7,2" : "necromancer@2,2";
  const knocked = knockedBy(at);
  return winning(
    {
      ...step(0, {
        units: { "Crystal@8,2": { hp: [150, 0], knockedOut: true } },
        clips: {
          [attacker]: ATTACKS,
          ...Object.fromEntries(
            KNIGHTS.filter((k) => !knocked.includes(k)).map((k) => [
              k,
              ["Defeated"],
            ]),
          ),
          "Crystal@8,2": FALLS,
        },
        sounds: [
          SELECT,
          PONDER,
          by === "phantom" ? SPELL : NECRO_ATTACK,
          "sound/Game_Crystal_Destroy.mp3",
        ],
        flyouts: ["150 over Crystal@8,2"],
      }),
      koCount: [4, 5],
    },
    [
      "necromancer@2,2",
      "voidmonk@2,0",
      "voidmonk@2,4",
      "Crystal@0,2",
      ...(by === "phantom" ? ["phantom@7,2"] : []),
    ],
    true,
  );
}

/**
 * However the board was won: the Soul Harvest gone from the dock and the
 * weapon never used, the player's side cheering - the phantom too, if it
 * was raised - every knight still standing Defeated, and the crystal still
 * coming apart as the ending starts. A raised phantom's knight is gone,
 * stomped. A card on to Choices, Choices (000).
 */
async function endsInWin(
  board: Board,
  at: string,
  raised: boolean,
): Promise<void> {
  deepEqual(board.game.rack, [null, "weapon", null, null, null, null]);
  const lying = knockedBy(at).filter((k) => !raised || k !== "knight@7,2");
  await endsInVictory(
    board,
    "challenge003",
    {
      "necromancer@2,2": "Cheer",
      "voidmonk@2,0": "Cheer",
      "voidmonk@2,4": "Cheer",
      "Crystal@0,2": "Cheer",
      ...(raised ? { "phantom@7,2": "Cheer" } : {}),
      ...Object.fromEntries(
        KNIGHTS.filter((k) => !knockedBy(at).includes(k)).map((k) => [
          k,
          "Defeated",
        ]),
      ),
      ...downed([...lying, "Crystal@8,2"], ["Crystal@8,2"]),
    },
    NEXT_OR_BACK,
    nextBoard("challenge000", DARK_ELVES),
  );
}

/** Plays the Soul Harvest at `at`, then the necromancer to 4,2 and the phantom it raises at 7,2 breaking the crystal. */
async function raisesPhantom(board: Board, at: string): Promise<void> {
  await board.tapNote();
  deepEqual(await board.act(`arealeech at ${at}`), harvest(at));
  deepEqual(await board.act("necromancer@2,2 moves to 4,2"), {
    ...moved("necromancer@2,2", "4,2", 3),
    koCount: [4, 4],
  });
  deepEqual(await board.act("necromancer@2,2 attacks knight@7,2"), RAISE);
  // A phantom raised comes up with 100 HP, all a phantom has.
  deepEqual(
    board.units().find((u) => u.unit === "phantom@7,2"),
    standing("phantom@7,2", 100, 100, "IdleFull"),
  );
  deepEqual(
    await board.act("phantom@7,2 attacks Crystal@8,2"),
    crystalHit("phantom"),
  );
  deepEqual(
    await board.act("phantom@7,2 attacks Crystal@8,2"),
    breaksCrystal("phantom", at),
  );
  await endsInWin(board, at, true);
}

/** Plays the Soul Harvest at `at`, then the necromancer walking up to 5,2 by way of `via` and breaking the crystal itself. */
async function walksUp(board: Board, at: string, via: string): Promise<void> {
  await board.tapNote();
  deepEqual(await board.act(`arealeech at ${at}`), harvest(at));
  deepEqual(await board.act(`necromancer@2,2 moves to ${via}`), {
    ...moved("necromancer@2,2", via, 3),
    koCount: [4, 4],
  });
  deepEqual(await board.act("necromancer@2,2 moves to 5,2"), {
    ...moved("necromancer@2,2", "5,2", 2, via, true),
    koCount: [4, 4],
  });
  deepEqual(
    await board.act("necromancer@2,2 attacks Crystal@8,2"),
    crystalHit("necromancer"),
  );
  deepEqual(
    await board.act("necromancer@2,2 attacks Crystal@8,2"),
    breaksCrystal("necromancer", at),
  );
  await endsInWin(board, at, false);
}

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
      (board) => raisesPhantom(board, "7,2"),
      CRYSTAL_CANT_CHEER,
    ));

  // Every other way to win the search found (see the top of expected.ts):
  // the Soul Harvest at 7,1 or 7,3 instead - seven knights caught, not
  // eight - and the necromancer walking up to break the crystal itself.
  describe("other ways to win", () => {
    for (const at of ["7,1", "7,3"]) {
      it(`the Soul Harvest at ${at}, and the phantom breaks the crystal`, () =>
        withBoard(
          "challenge003",
          (board) => raisesPhantom(board, at),
          CRYSTAL_CANT_CHEER,
        ));
    }
    for (const [at, via] of [
      ["7,2", "4,2"],
      ["7,1", "3,2"],
      ["7,3", "3,2"],
    ]) {
      it(`the Soul Harvest at ${at}, and the necromancer walks to 5,2 by ${via} and breaks the crystal itself`, () =>
        withBoard(
          "challenge003",
          (board) => walksUp(board, at!, via!),
          CRYSTAL_CANT_CHEER,
        ));
    }
  });
});
