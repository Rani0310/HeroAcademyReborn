// Meet the Council 5/7, "Switcheroo": an archer, a wizard, a ninja and a
// knight - the last two on Power squares - against two necromancers at
// 60% and a phantom; knock out all three within 5 AP. See harness.ts for
// how the board is played and what each Step records, and expected.ts for
// what every Council challenge shares.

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

const NECROMANCER_DEATH = "sound/DE-Heretic_Death.mp3";
const PHANTOM_DEATH = "sound/DE-Phantom_Death.mp3";
const SMOKE = [
  "sound/Civ_Ninja_Deploy_SmokeBomb_Vanish.mp3",
  "sound/Civ_Ninja_Deploy_SmokeBomb_Option2.mp3",
];
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const PLAYERS = ["archer@4,4", "wizard@4,0", "ninja@2,2", "knight@6,2"];
const ATTACK_SOUNDS: Record<string, string> = {
  archer: "sound/Civ_Archer_Attack_Arrow.mp3",
  wizard: "sound/Civ_Wizard_Attack.mp3",
  ninja: "sound/Civ_Human_Ninja_Attack_CloseRange.mp3",
  knight: "sound/Civ_Knight_Attack.mp3",
};

/** A unit struck, with its HP before and after - and where it was knocked back to, if it was. */
type Hit = [unit: string, from: number, to: number, knockedTo?: string];

/**
 * `attacker` striking `hits`, in the order they're struck, each one's
 * number floating up as what it lost; then `impacts`, the sounds the hits
 * make. The necromancers have no Defense, so a physical hit is a plain
 * Damaged flinch; the wizard's lightning is magic. Every one hit here is
 * left at or under half, so it settles into IdleWeak. The phantom dies
 * outright and leaves the board. A wizard `held` from the move just
 * before is still picked up: no pick-up clip or sound.
 */
function strike(
  attacker: string,
  ap: number,
  koCount: [number, number],
  hits: Hit[],
  impacts: string[],
  held = false,
): Step {
  const type = attacker.split("@")[0];
  const units: Step["units"] = {};
  const clips: Step["clips"] = {
    [attacker]: held
      ? ["Attack", "IdleFull"]
      : ["IdleActive", "Attack", "IdleFull"],
  };
  for (const [unit, from, to, knockedTo] of hits) {
    if (unit.startsWith("phantom")) {
      units[unit] = { removed: true };
      clips[unit] = ["Death"];
      continue;
    }
    units[unit] = {
      hp: [from, to],
      ...(to === 0 ? { knockedOut: true } : {}),
      ...(knockedTo ? { at: [unit.split("@")[1], knockedTo] } : {}),
    };
    clips[unit] =
      to === 0
        ? FALLS
        : [type === "wizard" ? "DamagedMagic" : "Damaged", "IdleWeak"];
  }
  return {
    ...step(ap, {
      units,
      clips,
      sounds: [
        ...(held ? [] : [SELECT, PONDER]),
        ATTACK_SOUNDS[type],
        ...impacts,
      ],
      flyouts: hits.map(([unit, from, to]) => `${from - to} over ${unit}`),
    }),
    koCount,
  };
}

/**
 * The ninja and the archer trade places in a puff of smoke; the archer
 * lands on the Power square at 2,2, which rings - its arrows are 400
 * from there.
 */
function swapsWithArcher(
  ap: number,
  koCount: [number, number],
  /** The wizard still picked up from its walk - see moved(). */
  anotherHeld = false,
): Step {
  return {
    ...step(ap, {
      units: {
        "archer@4,4": { at: ["4,4", "2,2"] },
        "ninja@2,2": { at: ["2,2", "4,4"] },
      },
      clips: {
        "ninja@2,2": ["IdleActive", "IdleFull", "Ability", "IdleFull"],
      },
      sounds: [
        SELECT,
        ...(anotherHeld ? [] : [PONDER]),
        ...SMOKE,
        "sound/Game_Land_Sword.mp3",
      ],
    }),
    koCount,
  };
}

// --- Steps more than one winning line plays, from the same position

/** The archer's arrow from where it starts: 300 Power, which no Defense blocks. */
const ARROW_OPENS = strike(
  "archer@4,4",
  4,
  [0, 0],
  [["necromancer@5,2", 480, 180]],
  [DAMAGE],
);

/**
 * The wizard's chain after the arrow, straight after its move: 200 - more
 * than necromancer@5,2's 180 - then hops of 150 (the phantom has only
 * 100) and 110 on to necromancer@5,4.
 */
const CHAIN_AFTER_ARROW = strike(
  "wizard@4,0",
  2,
  [0, 2],
  [
    ["necromancer@5,2", 180, 0],
    ["phantom@6,3", 100, 0],
    ["necromancer@5,4", 480, 370],
  ],
  [
    DAMAGE,
    KO_PUNCH,
    DAMAGE,
    KO_PUNCH,
    DAMAGE,
    NECROMANCER_DEATH,
    PHANTOM_DEATH,
  ],
  true,
);

/** The wizard's chain with no arrow first: 200 leaves necromancer@5,2 on 280. */
const FIRST_CHAIN = strike(
  "wizard@4,0",
  3,
  [0, 1],
  [
    ["necromancer@5,2", 480, 280],
    ["phantom@6,3", 100, 0],
    ["necromancer@5,4", 480, 370],
  ],
  [DAMAGE, DAMAGE, KO_PUNCH, DAMAGE, PHANTOM_DEATH],
  true,
);

/**
 * The ninja, swapped in next to necromancer@5,4: its 200 Power, doubled
 * for a melee hit, is 400 - leaving an untouched one on 80.
 */
function ninjaOpens(ap: number): Step {
  return strike(
    "ninja@2,2",
    ap,
    [0, 0],
    [["necromancer@5,4", 480, 80]],
    [DAMAGE],
  );
}

/** The ninja's 400 finishing necromancer@5,4 on 370, after the chain. */
const NINJA_TAKES_5_4 = strike(
  "ninja@2,2",
  1,
  [1, 2],
  [["necromancer@5,4", 370, 0]],
  [DAMAGE, KO_PUNCH, NECROMANCER_DEATH],
);

/** The same, as the last of three. */
const NINJA_FINISHES = winning(
  strike(
    "ninja@2,2",
    0,
    [2, 3],
    [["necromancer@5,4", 370, 0]],
    [DAMAGE, KO_PUNCH, NECROMANCER_DEATH],
  ),
  PLAYERS,
);

/** The archer's arrow from the Power square at 2,2, after the swap: 400. */
function arrowFromPowerSquare(ap: number): Step {
  return strike(
    "archer@4,4",
    ap,
    [0, 0],
    [["necromancer@5,2", 480, 80]],
    [DAMAGE],
  );
}

/**
 * The wizard's chain as the last action, through necromancer@5,2 on
 * `fiveTwo`, the phantom, and necromancer@5,4 on 80: every hop is more
 * than enough. Three going down keep the board busy long enough for the
 * win sting to be heard.
 */
function chainFinishes(fiveTwo: number): Step {
  return winning(
    strike(
      "wizard@4,0",
      0,
      [0, 3],
      [
        ["necromancer@5,2", fiveTwo, 0],
        ["phantom@6,3", 100, 0],
        ["necromancer@5,4", 80, 0],
      ],
      [
        DAMAGE,
        KO_PUNCH,
        DAMAGE,
        KO_PUNCH,
        DAMAGE,
        KO_PUNCH,
        NECROMANCER_DEATH,
        PHANTOM_DEATH,
        NECROMANCER_DEATH,
      ],
    ),
    PLAYERS,
    true,
  );
}

/**
 * The ninja, at 4,4 after its first swap, trades places with the wizard:
 * the wizard comes to 4,4, in reach of both necromancers, and lands on no
 * Power square this time.
 */
function swapsWithWizard(ap: number): Step {
  return step(ap, {
    units: {
      "ninja@2,2": { at: ["4,4", "4,0"] },
      "wizard@4,0": { at: ["4,0", "4,4"] },
    },
    clips: {
      "ninja@2,2": ["IdleActive", "IdleFull", "Ability", "IdleFull"],
    },
    sounds: [SELECT, PONDER, ...SMOKE],
  });
}

/**
 * However the board was won: every unit of the player's cheers over both
 * fallen necromancers, the `falling` ones still going down when it starts
 * (see downed()); the card goes on to Wizard Dance (083).
 */
async function endsInWin(board: Board, falling: string[]): Promise<void> {
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge085",
    {
      "archer@4,4": "Cheer",
      "wizard@4,0": "Cheer",
      "ninja@2,2": "Cheer",
      "knight@6,2": "Cheer",
      ...downed(["necromancer@5,4", "necromancer@5,2"], falling),
    },
    NEXT_OR_BACK,
    nextBoard("challenge083"),
  );
}

describe("challenge085 Switcheroo", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge085", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("archer@4,4", 800, 800, "IdleFull"),
        standing("wizard@4,0", 800, 800, "IdleFull"),
        standing("ninja@2,2", 800, 800, "IdleFull"),
        standing("knight@6,2", 1000, 1000, "IdleFull"),
        standing("necromancer@5,4", 480, 800, "Idle"),
        standing("necromancer@5,2", 480, 800, "Idle"),
        standing("phantom@6,3", 100, 100, "IdleFull"),
      ]);
      deepEqual(board.game.rack, [null, null, null, null, null, null]);
      equal(board.game.game.ap, 5);
      equal(board.arrow(), null);
      deepEqual(
        board.sounds().map((s) => s.file),
        [FIELD_LOOP],
      );
      equal(board.game.engine.activeSection, null);

      const tapped = await board.tapNote();
      equal(tapped.note, null);
      deepEqual(tapped.sounds, []);
      equal(board.game.engine.activeSection, "GoWin");
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge085", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["archer@4,4", "3,4"],
          ["wizard@4,0", "3,0"],
          ["ninja@2,2", "1,2"],
          ["knight@6,2", "7,2"],
          ["archer@4,4", "3,3"],
        ],
        "2,4",
      );
    }));

  it("wins: arrow and chain lightning take a necromancer and the phantom, and the ninja swaps in for the last", () =>
    withBoard("challenge085", async (board) => {
      await board.tapNote();
      deepEqual(
        await board.act("archer@4,4 attacks necromancer@5,2"),
        ARROW_OPENS,
      );
      deepEqual(
        await board.act("wizard@4,0 moves to 5,0"),
        moved("wizard@4,0", "5,0", 3),
      );
      deepEqual(
        await board.act("wizard@4,0 attacks necromancer@5,2"),
        CHAIN_AFTER_ARROW,
      );
      deepEqual(
        await board.act("ninja@2,2 swaps with archer@4,4"),
        swapsWithArcher(1, [2, 2]),
      );
      deepEqual(
        await board.act("ninja@2,2 attacks necromancer@5,4"),
        NINJA_FINISHES,
      );
      await endsInWin(board, ["necromancer@5,4"]);
    }));

  // Every other way to win the search found (see the top of expected.ts).
  // Where the wizard steps to doesn't change what its chain does, so lines
  // that differ only in that are one test each.
  describe("other ways to win", () => {
    // The win test's five actions in other orders, and with the wizard
    // stepping elsewhere.
    for (const square of ["4,1", "5,1", "4,2"]) {
      it(`the win test's line with the wizard stepping to ${square}`, () =>
        withBoard("challenge085", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act("archer@4,4 attacks necromancer@5,2"),
            ARROW_OPENS,
          );
          deepEqual(
            await board.act(`wizard@4,0 moves to ${square}`),
            moved("wizard@4,0", square, 3),
          );
          deepEqual(
            await board.act("wizard@4,0 attacks necromancer@5,2"),
            CHAIN_AFTER_ARROW,
          );
          deepEqual(
            await board.act("ninja@2,2 swaps with archer@4,4"),
            swapsWithArcher(1, [2, 2]),
          );
          deepEqual(
            await board.act("ninja@2,2 attacks necromancer@5,4"),
            NINJA_FINISHES,
          );
          await endsInWin(board, ["necromancer@5,4"]);
        }));
    }

    for (const square of ["5,0", "4,1", "5,1", "4,2"]) {
      it(`the arrow, the wizard to ${square}, the swap and the ninja, and the chain last`, () =>
        withBoard("challenge085", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act("archer@4,4 attacks necromancer@5,2"),
            ARROW_OPENS,
          );
          deepEqual(
            await board.act(`wizard@4,0 moves to ${square}`),
            moved("wizard@4,0", square, 3),
          );
          deepEqual(
            await board.act("ninja@2,2 swaps with archer@4,4"),
            swapsWithArcher(2, [0, 0], true),
          );
          deepEqual(
            await board.act("ninja@2,2 attacks necromancer@5,4"),
            ninjaOpens(1),
          );
          deepEqual(
            await board.act("wizard@4,0 attacks necromancer@5,2"),
            chainFinishes(180),
          );
          await endsInWin(board, ["necromancer@5,2", "necromancer@5,4"]);
        }));
    }

    for (const square of ["5,0", "4,1", "5,1", "4,2"]) {
      it(`the wizard to ${square} and its chain, the swap and the ninja, and the arrow last, from the Power square`, () =>
        withBoard("challenge085", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`wizard@4,0 moves to ${square}`),
            moved("wizard@4,0", square, 4),
          );
          deepEqual(
            await board.act("wizard@4,0 attacks necromancer@5,2"),
            FIRST_CHAIN,
          );
          deepEqual(
            await board.act("ninja@2,2 swaps with archer@4,4"),
            swapsWithArcher(2, [1, 1]),
          );
          deepEqual(
            await board.act("ninja@2,2 attacks necromancer@5,4"),
            NINJA_TAKES_5_4,
          );
          // The 400 from 2,2 is more than the 280 left.
          deepEqual(
            await board.act("archer@4,4 attacks necromancer@5,2"),
            winning(
              strike(
                "archer@4,4",
                0,
                [2, 3],
                [["necromancer@5,2", 280, 0]],
                [DAMAGE, KO_PUNCH, NECROMANCER_DEATH],
              ),
              PLAYERS,
            ),
          );
          await endsInWin(board, ["necromancer@5,2"]);
        }));
    }

    for (const square of ["5,0", "4,1", "5,1", "4,2"]) {
      it(`the wizard to ${square}, the swap, the arrow from the Power square and the ninja, and the chain last`, () =>
        withBoard("challenge085", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`wizard@4,0 moves to ${square}`),
            moved("wizard@4,0", square, 4),
          );
          deepEqual(
            await board.act("ninja@2,2 swaps with archer@4,4"),
            swapsWithArcher(3, [0, 0], true),
          );
          deepEqual(
            await board.act("archer@4,4 attacks necromancer@5,2"),
            arrowFromPowerSquare(2),
          );
          deepEqual(
            await board.act("ninja@2,2 attacks necromancer@5,4"),
            ninjaOpens(1),
          );
          deepEqual(
            await board.act("wizard@4,0 attacks necromancer@5,2"),
            chainFinishes(80),
          );
          await endsInWin(board, ["necromancer@5,2", "necromancer@5,4"]);
        }));
    }

    // knight@6,2 hits necromancer@5,2 instead of the archer: 300, from its
    // Power square, more than the 280 left. It knocks it back to 4,2 -
    // unless the wizard is standing there.
    for (const square of ["5,0", "4,1", "5,1", "4,2"]) {
      it(`the wizard to ${square} and its chain, the swap and the ninja, and the knight last`, () =>
        withBoard("challenge085", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`wizard@4,0 moves to ${square}`),
            moved("wizard@4,0", square, 4),
          );
          deepEqual(
            await board.act("wizard@4,0 attacks necromancer@5,2"),
            FIRST_CHAIN,
          );
          deepEqual(
            await board.act("ninja@2,2 swaps with archer@4,4"),
            swapsWithArcher(2, [1, 1]),
          );
          deepEqual(
            await board.act("ninja@2,2 attacks necromancer@5,4"),
            NINJA_TAKES_5_4,
          );
          deepEqual(
            await board.act("knight@6,2 attacks necromancer@5,2"),
            winning(
              strike(
                "knight@6,2",
                0,
                [2, 3],
                [
                  [
                    "necromancer@5,2",
                    280,
                    0,
                    square === "4,2" ? undefined : "4,2",
                  ],
                ],
                [DAMAGE, KO_PUNCH, NECROMANCER_DEATH],
              ),
              PLAYERS,
            ),
          );
          await endsInWin(board, ["necromancer@5,2"]);
        }));
    }

    for (const square of ["5,0", "4,1", "5,1"]) {
      it(`the wizard to ${square} and its chain, the swap, the knight, and the ninja last`, () =>
        withBoard("challenge085", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`wizard@4,0 moves to ${square}`),
            moved("wizard@4,0", square, 4),
          );
          deepEqual(
            await board.act("wizard@4,0 attacks necromancer@5,2"),
            FIRST_CHAIN,
          );
          deepEqual(
            await board.act("ninja@2,2 swaps with archer@4,4"),
            swapsWithArcher(2, [1, 1]),
          );
          deepEqual(
            await board.act("knight@6,2 attacks necromancer@5,2"),
            strike(
              "knight@6,2",
              1,
              [1, 2],
              [["necromancer@5,2", 280, 0, "4,2"]],
              [DAMAGE, KO_PUNCH, NECROMANCER_DEATH],
            ),
          );
          deepEqual(
            await board.act("ninja@2,2 attacks necromancer@5,4"),
            NINJA_FINISHES,
          );
          await endsInWin(board, ["necromancer@5,4"]);
        }));
    }

    // The ninja swaps twice, with the archer and then the wizard, and
    // nobody walks anywhere.
    it("the swap, the arrow from the Power square, the ninja, a second swap, and the wizard's chain from 4,4", () =>
      withBoard("challenge085", async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("ninja@2,2 swaps with archer@4,4"),
          swapsWithArcher(4, [0, 0]),
        );
        deepEqual(
          await board.act("archer@4,4 attacks necromancer@5,2"),
          arrowFromPowerSquare(3),
        );
        deepEqual(
          await board.act("ninja@2,2 attacks necromancer@5,4"),
          ninjaOpens(2),
        );
        deepEqual(
          await board.act("ninja@2,2 swaps with wizard@4,0"),
          swapsWithWizard(1),
        );
        // Aimed at necromancer@5,4 this time, so the chain runs the
        // other way round.
        deepEqual(
          await board.act("wizard@4,0 attacks necromancer@5,4"),
          winning(
            strike(
              "wizard@4,0",
              0,
              [0, 3],
              [
                ["necromancer@5,4", 80, 0],
                ["phantom@6,3", 100, 0],
                ["necromancer@5,2", 80, 0],
              ],
              [
                DAMAGE,
                KO_PUNCH,
                DAMAGE,
                KO_PUNCH,
                DAMAGE,
                KO_PUNCH,
                NECROMANCER_DEATH,
                PHANTOM_DEATH,
                NECROMANCER_DEATH,
              ],
            ),
            PLAYERS,
            true,
          ),
        );
        await endsInWin(board, ["necromancer@5,2", "necromancer@5,4"]);
      }));

    it("the swap, the ninja, a second swap, the wizard's chain from 4,4, and the arrow last, from the Power square", () =>
      withBoard("challenge085", async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("ninja@2,2 swaps with archer@4,4"),
          swapsWithArcher(4, [0, 0]),
        );
        deepEqual(
          await board.act("ninja@2,2 attacks necromancer@5,4"),
          ninjaOpens(3),
        );
        deepEqual(
          await board.act("ninja@2,2 swaps with wizard@4,0"),
          swapsWithWizard(2),
        );
        deepEqual(
          await board.act("wizard@4,0 attacks necromancer@5,4"),
          strike(
            "wizard@4,0",
            1,
            [0, 2],
            [
              ["necromancer@5,4", 80, 0],
              ["phantom@6,3", 100, 0],
              ["necromancer@5,2", 480, 370],
            ],
            [
              DAMAGE,
              KO_PUNCH,
              DAMAGE,
              KO_PUNCH,
              DAMAGE,
              NECROMANCER_DEATH,
              PHANTOM_DEATH,
            ],
          ),
        );
        deepEqual(
          await board.act("archer@4,4 attacks necromancer@5,2"),
          winning(
            strike(
              "archer@4,4",
              0,
              [2, 3],
              [["necromancer@5,2", 370, 0]],
              [DAMAGE, KO_PUNCH, NECROMANCER_DEATH],
            ),
            PLAYERS,
          ),
        );
        await endsInWin(board, ["necromancer@5,2"]);
      }));
  });
});
