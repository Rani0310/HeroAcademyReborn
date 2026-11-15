// Super Challenge Pack 27/30, "Special Surprise": four clerics, six wizards
// and a ninja, against a knight on 960 at 7,0 behind a row of the enemy's
// small crystals; knock him out within 5 AP. See harness.ts for how the board
// is played and what each Step records, and expected.ts for what every
// challenge shares.
//
// The wizard at 2,4 stands on a teleporter (re/README.md "Teleporter
// squares"), and another is at 7,2, beside the Power square at 7,1 next to the
// knight. The ninja hits him for 480 from there, twice. Either the ninja
// trades places with the wizard and goes through, or the wizard goes through
// first and the ninja trades places with it at 7,2 or 7,1.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  FIELD_LOOP,
  KNIGHT_KILL,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  STEPS,
  SUPER_PACK,
  cantCelebrate,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const CLERIC_02 = "cleric@0,2";
const CLERIC_13 = "cleric@1,3";
const CLERIC_14 = "cleric@1,4";
const CLERIC_01 = "cleric@0,1";
const WIZARD_23 = "wizard@2,3";
const WIZARD_34 = "wizard@3,4";
const NINJA = "ninja@0,4";
const WIZARD_24 = "wizard@2,4";
const WIZARD_12 = "wizard@1,2";
const WIZARD_10 = "wizard@1,0";
const WIZARD_00 = "wizard@0,0";
const KNIGHT = "knight@7,0";
const SMALL_CRYSTAL_20 = "SmallCrystal@2,0";
const SMALL_CRYSTAL_30 = "SmallCrystal@3,0";
const SMALL_CRYSTAL_40 = "SmallCrystal@4,0";
const SMALL_CRYSTAL_50 = "SmallCrystal@5,0";
const SMALL_CRYSTAL_60 = "SmallCrystal@6,0";

const NINJA_DEPLOY_SMOKE_BOMB_VANISH =
  "sound/Civ_Ninja_Deploy_SmokeBomb_Vanish.mp3";
const NINJA_DEPLOY_SMOKE_BOMB_OPTION2 =
  "sound/Civ_Ninja_Deploy_SmokeBomb_Option2.mp3";
const TELEPORT_CORE = "sound/DWF_Teleport_Core.mp3";
const LAND_SWORD = "sound/Game_Land_Sword.mp3";
const NINJA_ATTACK_CLOSE_RANGE = "sound/Civ_Human_Ninja_Attack_CloseRange.mp3";
const DEATH_KNIGHT_ELEMENT = "sound/Civ_Death_Knight_Element.mp3";

/** Who cheers when the board is won. */
const TEAM = [
  CLERIC_02,
  CLERIC_13,
  CLERIC_14,
  CLERIC_01,
  WIZARD_23,
  WIZARD_34,
  NINJA,
  WIZARD_24,
  WIZARD_12,
  WIZARD_10,
  WIZARD_00,
];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [
  SMALL_CRYSTAL_20,
  SMALL_CRYSTAL_30,
  SMALL_CRYSTAL_40,
  SMALL_CRYSTAL_50,
  SMALL_CRYSTAL_60,
];

/** `won` as the action that wins: `team` cheers and `losers` lose, as expected.ts's winning() has it. */
function wins(
  won: Step,
  stingHeard = false,
  losers = LOSERS,
  team = TEAM,
): Step {
  const clips = { ...won.clips };
  for (const unit of losers)
    clips[unit] = [...(clips[unit] ?? []), "Defeated" as AnimName];
  return winning({ ...won, clips }, team, stingHeard);
}

/** ninja@0,4 swaps with wizard@2,4: wizard@2,4 to 0,4. */
function ninjaSwapsWithWizard1(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { at: [from, "2,4"] },
        [WIZARD_24]: { at: ["2,4", "0,4"] },
      },
      clips: { [NINJA]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
      sounds: [
        SELECT,
        PONDER,
        NINJA_DEPLOY_SMOKE_BOMB_VANISH,
        NINJA_DEPLOY_SMOKE_BOMB_OPTION2,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 moves to 7,2. */
function ninjaMovesTo72(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [NINJA]: { at: [from, "7,2"] } },
      clips: { [NINJA]: ["IdleActive", "IdleFull", "Deploy", "IdleFull"] },
      sounds: [SELECT, PONDER, TELEPORT_CORE, TELEPORT_CORE],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 moves to 7,1. */
function ninjaMovesTo71(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [NINJA]: { at: [from, "7,1"] } },
      clips: { [NINJA]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, LAND_SWORD],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 attacks knight@7,0: knight@7,0 960 -> 480. */
function ninjaAttacksKnightFrom960(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT]: { hp: [960, 480] } },
      clips: {
        [NINJA]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT]: ["DamagedUpgrade", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, NINJA_ATTACK_CLOSE_RANGE, DAMAGE],
      flyouts: [`480 over ${KNIGHT}`],
    }),
    koCount: [ko, ko],
  };
}

/** wizard@2,4 moves to 7,2. */
function wizardMovesTo72(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [WIZARD_24]: { at: [from, "7,2"] } },
      clips: { [WIZARD_24]: ["IdleActive", "IdleFull", "Deploy", "IdleFull"] },
      sounds: [SELECT, PONDER, TELEPORT_CORE, TELEPORT_CORE],
    }),
    koCount: [ko, ko],
  };
}

/** wizard@2,4 moves to 7,1. */
function wizardMovesTo71(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [WIZARD_24]: { at: [from, "7,1"] } },
      clips: { [WIZARD_24]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, LAND_SWORD],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 swaps with wizard@2,4: wizard@2,4 to 0,4. */
function ninjaSwapsWithWizard2(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { at: [from, "7,1"] },
        [WIZARD_24]: { at: ["7,1", "0,4"] },
      },
      clips: { [NINJA]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
      sounds: [
        SELECT,
        PONDER,
        NINJA_DEPLOY_SMOKE_BOMB_VANISH,
        NINJA_DEPLOY_SMOKE_BOMB_OPTION2,
        LAND_SWORD,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 swaps with wizard@2,4: wizard@2,4 to 0,4. */
function ninjaSwapsWithWizard3(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { at: [from, "7,2"] },
        [WIZARD_24]: { at: ["7,2", "0,4"] },
      },
      clips: { [NINJA]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
      sounds: [
        SELECT,
        PONDER,
        NINJA_DEPLOY_SMOKE_BOMB_VANISH,
        NINJA_DEPLOY_SMOKE_BOMB_OPTION2,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 attacks knight@7,0: knight@7,0 480 -> 0, knocked out. */
function ninjaAttacksKnightFrom480(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT]: { hp: [480, 0], knockedOut: true } },
      clips: {
        [NINJA]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        NINJA_ATTACK_CLOSE_RANGE,
        DAMAGE,
        KO_PUNCH,
        DEATH_KNIGHT_ELEMENT,
      ],
      flyouts: [`480 over ${KNIGHT}`],
    }),
    koCount: [ko, ko + 1],
  };
}

const ENDING_1: Record<string, string> = {
  [CLERIC_02]: "Cheer",
  [CLERIC_13]: "Cheer",
  [CLERIC_14]: "Cheer",
  [CLERIC_01]: "Cheer",
  [WIZARD_23]: "Cheer",
  [WIZARD_34]: "Cheer",
  [NINJA]: "Cheer",
  [WIZARD_24]: "Cheer",
  [WIZARD_12]: "Cheer",
  [WIZARD_10]: "Cheer",
  [WIZARD_00]: "Cheer",
  [KNIGHT]: "KnockedOut",
  [SMALL_CRYSTAL_20]: "Defeated",
  [SMALL_CRYSTAL_30]: "Defeated",
  [SMALL_CRYSTAL_40]: "Defeated",
  [SMALL_CRYSTAL_50]: "Defeated",
  [SMALL_CRYSTAL_60]: "Defeated",
};

/** However it was won: what the dock has left, and the ending. */
async function endsInWin(
  board: Board,
  ending: Record<string, string>,
  rack: (string | null)[],
): Promise<void> {
  deepEqual(board.game.rack, rack);
  await endsInVictory(
    board,
    "challenge501",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge525", SUPER_PACK),
  );
}

/** One way to win, its actions in the order they're played. */
interface Line {
  name: string;
  acts: [action: string, step: Step][];
  ending: Record<string, string>;
  rack: (string | null)[];
  gaps: string[];
}

async function plays(board: Board, line: Line): Promise<void> {
  await board.tapNote();
  for (const [action, expected] of line.acts) {
    deepEqual(await board.act(action), expected, action);
  }
  await endsInWin(board, line.ending, line.rack);
}

/** The line the "wins:" test plays. */
const MAIN: Line = {
  name: "ninja@0,4 swaps with wizard@2,4, ninja@0,4 moves to 7,2, ninja@0,4 moves to 7,1, ninja@0,4 attacks knight@7,0, ninja@0,4 attacks knight@7,0",
  acts: [
    [`${NINJA} swaps with ${WIZARD_24}`, ninjaSwapsWithWizard1(4, 0, "0,4")],
    [`${NINJA} moves to 7,2`, ninjaMovesTo72(3, 0, "2,4")],
    [`${NINJA} moves to 7,1`, ninjaMovesTo71(2, 0, "7,2")],
    [`${NINJA} attacks ${KNIGHT}`, ninjaAttacksKnightFrom960(1, 0)],
    [`${NINJA} attacks ${KNIGHT}`, wins(ninjaAttacksKnightFrom480(0, 0))],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [
    ...cantCelebrate(
      [
        SMALL_CRYSTAL_20,
        SMALL_CRYSTAL_30,
        SMALL_CRYSTAL_40,
        SMALL_CRYSTAL_50,
        SMALL_CRYSTAL_60,
      ],
      "Defeated",
    ),
  ],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "wizard@2,4 moves to 7,2, wizard@2,4 moves to 7,1, ninja@0,4 swaps with wizard@2,4, ninja@0,4 attacks knight@7,0, ninja@0,4 attacks knight@7,0",
    acts: [
      [`${WIZARD_24} moves to 7,2`, wizardMovesTo72(4, 0, "2,4")],
      [`${WIZARD_24} moves to 7,1`, wizardMovesTo71(3, 0, "7,2")],
      [`${NINJA} swaps with ${WIZARD_24}`, ninjaSwapsWithWizard2(2, 0, "0,4")],
      [`${NINJA} attacks ${KNIGHT}`, ninjaAttacksKnightFrom960(1, 0)],
      [`${NINJA} attacks ${KNIGHT}`, wins(ninjaAttacksKnightFrom480(0, 0))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_20,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_40,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_60,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "wizard@2,4 moves to 7,2, ninja@0,4 swaps with wizard@2,4, ninja@0,4 moves to 7,1, ninja@0,4 attacks knight@7,0, ninja@0,4 attacks knight@7,0",
    acts: [
      [`${WIZARD_24} moves to 7,2`, wizardMovesTo72(4, 0, "2,4")],
      [`${NINJA} swaps with ${WIZARD_24}`, ninjaSwapsWithWizard3(3, 0, "0,4")],
      [`${NINJA} moves to 7,1`, ninjaMovesTo71(2, 0, "7,2")],
      [`${NINJA} attacks ${KNIGHT}`, ninjaAttacksKnightFrom960(1, 0)],
      [`${NINJA} attacks ${KNIGHT}`, wins(ninjaAttacksKnightFrom480(0, 0))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_20,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_40,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_60,
        ],
        "Defeated",
      ),
    ],
  },
];

describe("challenge501 Special Surprise", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge501",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(KNIGHT_KILL));
        deepEqual(board.units(), [
          standing(CLERIC_02, 800, 800, "IdleFull"),
          standing(CLERIC_13, 800, 800, "IdleFull"),
          standing(CLERIC_14, 800, 800, "IdleFull"),
          standing(CLERIC_01, 800, 800, "IdleFull"),
          standing(WIZARD_23, 800, 800, "IdleFull"),
          standing(WIZARD_34, 800, 800, "IdleFull"),
          standing(NINJA, 800, 800, "IdleFull"),
          standing(WIZARD_24, 800, 800, "IdleFull"),
          standing(WIZARD_12, 800, 800, "IdleFull"),
          standing(WIZARD_10, 800, 800, "IdleFull"),
          standing(WIZARD_00, 800, 800, "IdleFull"),
          standing(KNIGHT, 960, 1000, "Idle"),
          standing(SMALL_CRYSTAL_20, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_30, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_40, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_50, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_60, 3000, 3000, "IdleFull"),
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
      },
      [],
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge501",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [CLERIC_02, "0,3"],
            [CLERIC_02, "0,2"],
            [CLERIC_02, "0,3"],
            [CLERIC_02, "0,2"],
            [CLERIC_02, "0,3"],
          ],
          "2,2",
        );
      },
      [],
    ));

  it("wins: the ninja trades places with the wizard on the teleporter, goes through, steps onto the Power square and hits the knight twice", () =>
    withBoard("challenge501", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge501", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
