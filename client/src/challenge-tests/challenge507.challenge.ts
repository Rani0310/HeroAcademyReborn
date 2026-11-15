// Super Challenge Pack 11/30, "Gather Around": an archer and an axe thrower,
// with a wizard, a chieftain, a knight, a witch, an inferno and a typhoon on
// the dock, against three clerics, a wizard and a knight, all wounded; knock
// out all five within 5 AP. See harness.ts for how the board is played and
// what each Step records, and expected.ts for what every challenge shares.
//
// The archer shoots the wizard out, first or last. The rest is the chieftain,
// deployed at 2,1: his first blow lunges him in to 5,1 beside the cleric at
// 6,1 (re/README.md "The chieftain's lunge"), and his second spins
// (re/README.md "The chieftain's spin"), pulling the cleric at 4,3 in to 5,2
// and hitting the two at 6,0 and 6,1. That gathers the three clerics and the
// knight round 6,1, and an inferno there knocks all four out (re/README.md
// "Cast powers: who they hit, and when").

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
  SUPER_PACK,
  TEAM_KILL,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const ARCHER = "archer@2,4";
const AXETHROWER = "axethrower@2,0";
const CLERIC_43 = "cleric@4,3";
const WIZARD = "wizard@4,4";
const CLERIC_60 = "cleric@6,0";
const CLERIC_61 = "cleric@6,1";
const KNIGHT = "knight@7,1";
const CHIEFTAIN = "chieftain@2,1";

const DEATH_CLERIC_ELEMENT = "sound/Civ_Death_Cleric_Element.mp3";

/** Who cheers when the board is won. */
const TEAM = [ARCHER, AXETHROWER, CHIEFTAIN];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [];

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

/** archer@2,4 attacks wizard@4,4: wizard@4,4 240 -> 0, knocked out. */
function archerAttacksWizard(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [WIZARD]: { hp: [240, 0], knockedOut: true } },
      clips: {
        [ARCHER]: ["IdleActive", "Attack", "IdleFull"],
        [WIZARD]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/Civ_Archer_Attack_Arrow.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Wizard_Element.mp3",
      ],
      flyouts: [`240 over ${WIZARD}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** chieftain at 2,1: chieftain@2,1 to 2,1. */
function chieftainAt21(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CHIEFTAIN]: { at: ["", "2,1"] } },
      clips: { [CHIEFTAIN]: ["Deploy", "IdleFull"] },
      sounds: [
        "sound/Game_Pickup_CharacterTile_Generic.mp3",
        "sound/Game_Place_CharacterTile.mp3",
        "sound/ORC_Chieftain_Deploy.mp3",
      ],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@2,1 attacks cleric@6,1: cleric@6,1 560 -> 360. */
function chieftainAttacksClericFrom560(
  ap: number,
  ko: number,
  from: string,
): Step {
  return {
    ...step(ap, {
      units: {
        [CLERIC_61]: { hp: [560, 360] },
        [CHIEFTAIN]: { at: [from, "5,1"] },
      },
      clips: {
        [CLERIC_61]: ["Damaged", "IdleWeak"],
        [CHIEFTAIN]: ["IdleActive", "AttackMove", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Chieftain_Dash.mp3",
        "sound/ORC_Cheiftain_CloseAttack.mp3",
        DAMAGE,
      ],
      flyouts: [`200 over ${CLERIC_61}`],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@2,1 attacks cleric@6,1: cleric@4,3 to 5,2; cleric@6,0 480 -> 345; cleric@6,1 360 -> 160. */
function chieftainAttacksClericFrom360(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [CLERIC_43]: { at: ["4,3", "5,2"] },
        [CLERIC_60]: { hp: [480, 345] },
        [CLERIC_61]: { hp: [360, 160] },
      },
      clips: {
        [CLERIC_43]: ["Damaged", "IdleWeak"],
        [CLERIC_60]: ["Damaged", "IdleWeak"],
        [CLERIC_61]: ["Damaged", "IdleWeak"],
        [CHIEFTAIN]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Cheiftain_Whirlwind.mp3",
        DAMAGE,
        DAMAGE,
      ],
      flyouts: [`200 over ${CLERIC_61}`, `135 over ${CLERIC_60}`],
    }),
    koCount: [ko, ko],
  };
}

/** inferno at 6,1: cleric@4,3 320 -> 0, knocked out; cleric@6,0 345 -> 0, knocked out; cleric@6,1 160 -> 0, knocked out; knight@7,1 300 -> 0, knocked out. */
function infernoAt61(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [CLERIC_43]: { hp: [320, 0], knockedOut: true },
        [CLERIC_60]: { hp: [345, 0], knockedOut: true },
        [CLERIC_61]: { hp: [160, 0], knockedOut: true },
        [KNIGHT]: { hp: [300, 0], knockedOut: true },
      },
      clips: {
        [CLERIC_43]: ["KnockedOut", "KnockedOutIdle"],
        [CLERIC_60]: ["KnockedOut", "KnockedOutIdle"],
        [CLERIC_61]: ["KnockedOut", "KnockedOutIdle"],
        [KNIGHT]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        "sound/Game_FireBomb_Grab_Tile.mp3",
        "sound/Game_FireBomb_Activate.mp3",
        DAMAGE,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        DEATH_CLERIC_ELEMENT,
        DEATH_CLERIC_ELEMENT,
        DEATH_CLERIC_ELEMENT,
        "sound/Civ_Death_Knight_Element.mp3",
      ],
      flyouts: [
        `320 over ${CLERIC_43}`,
        `345 over ${CLERIC_60}`,
        `160 over ${CLERIC_61}`,
        `300 over ${KNIGHT}`,
      ],
    }),
    koCount: [ko, ko + 4],
  };
}

const ENDING_1: Record<string, string> = {
  [ARCHER]: "Cheer",
  [AXETHROWER]: "Cheer",
  [CLERIC_43]: "KnockedOutIdle",
  [WIZARD]: "KnockedOutIdle",
  [CLERIC_60]: "KnockedOutIdle",
  [CLERIC_61]: "KnockedOutIdle",
  [KNIGHT]: "KnockedOutIdle",
  [CHIEFTAIN]: "Cheer",
};
const ENDING_2: Record<string, string> = {
  [ARCHER]: "Cheer",
  [AXETHROWER]: "Cheer",
  [CLERIC_43]: "KnockedOutIdle",
  [WIZARD]: "KnockedOut",
  [CLERIC_60]: "KnockedOutIdle",
  [CLERIC_61]: "KnockedOutIdle",
  [KNIGHT]: "KnockedOutIdle",
  [CHIEFTAIN]: "Cheer",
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
    "challenge507",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge511", SUPER_PACK),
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
  name: "archer@2,4 attacks wizard@4,4, chieftain at 2,1, chieftain@2,1 attacks cleric@6,1, chieftain@2,1 attacks cleric@6,1, inferno at 6,1",
  acts: [
    [`${ARCHER} attacks ${WIZARD}`, archerAttacksWizard(4, 0)],
    [`chieftain at 2,1`, chieftainAt21(3, 1)],
    [
      `${CHIEFTAIN} attacks ${CLERIC_61}`,
      chieftainAttacksClericFrom560(2, 1, "2,1"),
    ],
    [`${CHIEFTAIN} attacks ${CLERIC_61}`, chieftainAttacksClericFrom360(1, 1)],
    [`inferno at 6,1`, wins(infernoAt61(0, 1))],
  ],
  ending: ENDING_1,
  rack: ["wizard", null, "knight", "witch", null, "typhoon"],
  gaps: [],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "chieftain at 2,1, chieftain@2,1 attacks cleric@6,1, chieftain@2,1 attacks cleric@6,1, inferno at 6,1, archer@2,4 attacks wizard@4,4",
    acts: [
      [`chieftain at 2,1`, chieftainAt21(4, 0)],
      [
        `${CHIEFTAIN} attacks ${CLERIC_61}`,
        chieftainAttacksClericFrom560(3, 0, "2,1"),
      ],
      [
        `${CHIEFTAIN} attacks ${CLERIC_61}`,
        chieftainAttacksClericFrom360(2, 0),
      ],
      [`inferno at 6,1`, infernoAt61(1, 0)],
      [`${ARCHER} attacks ${WIZARD}`, wins(archerAttacksWizard(0, 4))],
    ],
    ending: ENDING_2,
    rack: ["wizard", null, "knight", "witch", null, "typhoon"],
    gaps: [],
  },
];

describe("challenge507 Gather Around", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge507",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(ARCHER, 800, 800, "IdleFull"),
          standing(AXETHROWER, 800, 800, "IdleFull"),
          standing(CLERIC_43, 320, 800, "IdleWeak"),
          standing(WIZARD, 240, 800, "IdleWeak"),
          standing(CLERIC_60, 480, 800, "Idle"),
          standing(CLERIC_61, 560, 800, "Idle"),
          standing(KNIGHT, 300, 1000, "IdleWeak"),
        ]);
        deepEqual(board.game.rack, [
          "wizard",
          "chieftain",
          "knight",
          "witch",
          "inferno",
          "typhoon",
        ]);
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
      "challenge507",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [ARCHER, "0,4"],
            [ARCHER, "2,4"],
            [ARCHER, "0,4"],
            [ARCHER, "2,4"],
            [ARCHER, "0,4"],
          ],
          "1,3",
        );
      },
      [],
    ));

  it("wins: the archer shoots the wizard, the chieftain lunges and spins to gather the rest round 6,1, and an inferno takes all four", () =>
    withBoard("challenge507", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge507", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
