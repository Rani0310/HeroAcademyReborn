// Super Challenge Pack 18/30, "Break Free": a shaman, six warriors on 560 and
// a chieftain on 850, boxed in at 8,2 by eight of the enemy's small crystals,
// with a weapon on the dock; heal the chieftain to full within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every challenge shares.
//
// The shaman's heal chains from one hurt unit to the next (re/README.md "Chain
// lightning targeting"), but the chieftain is out of its reach behind the
// crystals. The warrior at 6,1 executes the crystal at 7,1, down to a quarter
// of its health (re/README.md "The warrior's execute"), the chieftain walks
// over its remains and out to 5,1 or 6,0, and the shaman, stepped onto the
// Power square at 2,2, heals the warrior at 2,0: the chain runs on through the
// warrior at 4,0 to the chieftain, the last 150 he needs. The weapon is never
// needed. The lines are every order the search found that plays out
// differently (see the top of expected.ts).

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CHIEFTAIN_HEAL,
  FIELD_LOOP,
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

const CHIEFTAIN = "chieftain@8,2";
const SHAMAN = "shaman@0,2";
const WARRIOR_20 = "warrior@2,0";
const WARRIOR_40 = "warrior@4,0";
const WARRIOR_61 = "warrior@6,1";
const WARRIOR_24 = "warrior@2,4";
const WARRIOR_44 = "warrior@4,4";
const WARRIOR_63 = "warrior@6,3";
const SMALL_CRYSTAL_71 = "SmallCrystal@7,1";
const SMALL_CRYSTAL_72 = "SmallCrystal@7,2";
const SMALL_CRYSTAL_73 = "SmallCrystal@7,3";
const SMALL_CRYSTAL_81 = "SmallCrystal@8,1";
const SMALL_CRYSTAL_83 = "SmallCrystal@8,3";
const SMALL_CRYSTAL_62 = "SmallCrystal@6,2";
const SMALL_CRYSTAL_80 = "SmallCrystal@8,0";
const SMALL_CRYSTAL_84 = "SmallCrystal@8,4";

const CRYSTAL_DAMAGE_1 = "sound/Game_Crystal_Damage_1.mp3";

/** Who cheers when the board is won. */
const TEAM = [
  CHIEFTAIN,
  SHAMAN,
  WARRIOR_20,
  WARRIOR_40,
  WARRIOR_61,
  WARRIOR_24,
  WARRIOR_44,
  WARRIOR_63,
];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [
  SMALL_CRYSTAL_72,
  SMALL_CRYSTAL_73,
  SMALL_CRYSTAL_81,
  SMALL_CRYSTAL_83,
  SMALL_CRYSTAL_62,
  SMALL_CRYSTAL_80,
  SMALL_CRYSTAL_84,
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

/** shaman@0,2 moves to 2,2. */
function shamanMovesTo22(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [SHAMAN]: { at: [from, "2,2"] } },
      clips: { [SHAMAN]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, "sound/Game_Land_Sword.mp3"],
    }),
    koCount: [ko, ko],
  };
}

/** warrior@6,1 attacks SmallCrystal@7,1: SmallCrystal@7,1 750 -> 0, knocked out. */
function warriorAttacksSmallCrystal(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [SMALL_CRYSTAL_71]: { hp: [750, 0], knockedOut: true } },
      clips: {
        [WARRIOR_61]: ["IdleActive", "Ability", "Idle"],
        [SMALL_CRYSTAL_71]: [
          "Damaged",
          "Damaged",
          "IdleWeak",
          "KnockedOut",
          "KnockedOutIdle",
        ],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Warrior_Attack.mp3",
        CRYSTAL_DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        "sound/Game_Crystal_Destroy.mp3",
      ],
      flyouts: [`750 over ${SMALL_CRYSTAL_71}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** chieftain@8,2 moves to 7,1: SmallCrystal@7,1 gone. */
function chieftainMovesTo71(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [CHIEFTAIN]: { at: [from, "7,1"] },
        [SMALL_CRYSTAL_71]: { removed: true },
      },
      clips: { [CHIEFTAIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS, "sound/KO_Player_Stomp.mp3"],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@8,2 moves to 5,1. */
function chieftainMovesTo51(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [CHIEFTAIN]: { at: [from, "5,1"] } },
      clips: { [CHIEFTAIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@8,2 moves to 6,0. */
function chieftainMovesTo60(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [CHIEFTAIN]: { at: [from, "6,0"] } },
      clips: { [CHIEFTAIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** shaman@0,2 heals warrior@2,0: chieftain@8,2 850 -> 1000; warrior@2,0 560 -> 800; warrior@4,0 560 -> 800. */
function shamanHealsWarrior(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [CHIEFTAIN]: { hp: [850, 1000] },
        [WARRIOR_20]: { hp: [560, 800] },
        [WARRIOR_40]: { hp: [560, 800] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleFull"],
        [SHAMAN]: ["IdleActive", "Ability", "IdleFull"],
        [WARRIOR_20]: ["IdleFull"],
        [WARRIOR_40]: ["IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Shaman_Heal.mp3",
        "sound/Game_Heal.mp3",
      ],
      flyouts: [
        `+240 over ${WARRIOR_20}`,
        `+240 over ${WARRIOR_40}`,
        `+150 over ${CHIEFTAIN}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

const ENDING_1: Record<string, string> = {
  [CHIEFTAIN]: "Cheer",
  [SHAMAN]: "Cheer",
  [WARRIOR_20]: "Cheer",
  [WARRIOR_40]: "Cheer",
  [WARRIOR_61]: "Cheer",
  [WARRIOR_24]: "Cheer",
  [WARRIOR_44]: "Cheer",
  [WARRIOR_63]: "Cheer",
  [SMALL_CRYSTAL_72]: "Defeated",
  [SMALL_CRYSTAL_73]: "Defeated",
  [SMALL_CRYSTAL_81]: "Defeated",
  [SMALL_CRYSTAL_83]: "Defeated",
  [SMALL_CRYSTAL_62]: "Defeated",
  [SMALL_CRYSTAL_80]: "Defeated",
  [SMALL_CRYSTAL_84]: "Defeated",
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
    "challenge504",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge515", SUPER_PACK),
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
  name: "shaman@0,2 moves to 2,2, warrior@6,1 attacks SmallCrystal@7,1, chieftain@8,2 moves to 7,1, chieftain@8,2 moves to 5,1, shaman@0,2 heals warrior@2,0",
  acts: [
    [`${SHAMAN} moves to 2,2`, shamanMovesTo22(4, 0, "0,2")],
    [
      `${WARRIOR_61} attacks ${SMALL_CRYSTAL_71}`,
      warriorAttacksSmallCrystal(3, 0),
    ],
    [`${CHIEFTAIN} moves to 7,1`, chieftainMovesTo71(2, 1, "8,2")],
    [`${CHIEFTAIN} moves to 5,1`, chieftainMovesTo51(1, 1, "7,1")],
    [`${SHAMAN} heals ${WARRIOR_20}`, wins(shamanHealsWarrior(0, 1))],
  ],
  ending: ENDING_1,
  rack: ["weapon", null, null, null, null, null],
  gaps: [
    ...cantCelebrate(
      [
        SMALL_CRYSTAL_72,
        SMALL_CRYSTAL_73,
        SMALL_CRYSTAL_81,
        SMALL_CRYSTAL_83,
        SMALL_CRYSTAL_62,
        SMALL_CRYSTAL_80,
        SMALL_CRYSTAL_84,
      ],
      "Defeated",
    ),
  ],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "shaman@0,2 moves to 2,2, warrior@6,1 attacks SmallCrystal@7,1, chieftain@8,2 moves to 7,1, chieftain@8,2 moves to 6,0, shaman@0,2 heals warrior@2,0",
    acts: [
      [`${SHAMAN} moves to 2,2`, shamanMovesTo22(4, 0, "0,2")],
      [
        `${WARRIOR_61} attacks ${SMALL_CRYSTAL_71}`,
        warriorAttacksSmallCrystal(3, 0),
      ],
      [`${CHIEFTAIN} moves to 7,1`, chieftainMovesTo71(2, 1, "8,2")],
      [`${CHIEFTAIN} moves to 6,0`, chieftainMovesTo60(1, 1, "7,1")],
      [`${SHAMAN} heals ${WARRIOR_20}`, wins(shamanHealsWarrior(0, 1))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_73,
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_62,
          SMALL_CRYSTAL_80,
          SMALL_CRYSTAL_84,
        ],
        "Defeated",
      ),
    ],
  },
];

describe("challenge504 Break Free", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge504",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(CHIEFTAIN_HEAL));
        deepEqual(board.units(), [
          standing(CHIEFTAIN, 850, 1000, "Idle"),
          standing(SHAMAN, 800, 800, "IdleFull"),
          standing(WARRIOR_20, 560, 800, "Idle"),
          standing(WARRIOR_40, 560, 800, "Idle"),
          standing(WARRIOR_61, 560, 800, "Idle"),
          standing(WARRIOR_24, 560, 800, "Idle"),
          standing(WARRIOR_44, 560, 800, "Idle"),
          standing(WARRIOR_63, 560, 800, "Idle"),
          standing(SMALL_CRYSTAL_71, 750, 3000, "IdleWeak"),
          standing(SMALL_CRYSTAL_72, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_73, 780, 3000, "Idle"),
          standing(SMALL_CRYSTAL_81, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_83, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_62, 780, 3000, "Idle"),
          standing(SMALL_CRYSTAL_80, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_84, 3000, 3000, "IdleFull"),
        ]);
        deepEqual(board.game.rack, ["weapon", null, null, null, null, null]);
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
      "challenge504",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [SHAMAN, "0,0"],
            [SHAMAN, "0,2"],
            [SHAMAN, "0,0"],
            [SHAMAN, "0,2"],
            [SHAMAN, "0,0"],
          ],
          "0,1",
        );
      },
      [],
    ));

  it("wins: the warrior executes the crystal at 7,1, the chieftain walks out to 5,1, and the shaman's chain heals him to full", () =>
    withBoard("challenge504", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge504", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
