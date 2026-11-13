// Super Challenge Pack 1/30, "Elevator to Hell": six knights, three impalers
// and a necromancer in a weapon on the Power square at 8,2, against one knight
// in armor, on 1045; knock him out within 5 AP. See harness.ts for how the
// board is played and what each Step records, and expected.ts for what every
// challenge shares.
//
// There's only the one way, every action a blow at him that passes him along
// the board to the necromancer: the knight at 1,3 knocks him back to 3,3, the
// impaler at 5,3 pulls him in to 4,3, the impaler at 4,1 to 4,2, and the
// knight at 3,2 knocks him on to 5,2, where the necromancer's bolt takes the
// last 445.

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
  SUPER_PACK,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const KNIGHT_13 = "knight@1,3";
const KNIGHT_24 = "knight@2,4";
const KNIGHT_32 = "knight@3,2";
const IMPALER_20 = "impaler@2,0";
const IMPALER_41 = "impaler@4,1";
const IMPALER_53 = "impaler@5,3";
const KNIGHT_61 = "knight@6,1";
const KNIGHT_62 = "knight@6,2";
const KNIGHT_63 = "knight@6,3";
const NECROMANCER = "necromancer@8,2";
const KNIGHT_23 = "knight@2,3";

/** Who cheers when the board is won. */
const TEAM = [
  KNIGHT_13,
  KNIGHT_24,
  KNIGHT_32,
  IMPALER_20,
  IMPALER_41,
  IMPALER_53,
  KNIGHT_61,
  KNIGHT_62,
  KNIGHT_63,
  NECROMANCER,
];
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

/** knight@1,3 attacks knight@2,3: knight@2,3 1045 -> 925, to 3,3. */
function knightAttacksKnightFrom1045(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT_23]: { hp: [1045, 925], at: ["2,3", "3,3"] } },
      clips: {
        [KNIGHT_13]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT_23]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, "sound/Civ_Knight_Attack.mp3", DAMAGE],
      flyouts: [`120 over ${KNIGHT_23}`],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@5,3 attacks knight@2,3: knight@2,3 925 -> 745, to 4,3. */
function impalerAttacksKnightFrom925(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT_23]: { hp: [925, 745], at: ["3,3", "4,3"] } },
      clips: {
        [IMPALER_53]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT_23]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/DE-Impaler_Attack_Throw_Spear.mp3",
        DAMAGE,
      ],
      flyouts: [`180 over ${KNIGHT_23}`],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,1 attacks knight@2,3: knight@2,3 745 -> 565, to 4,2. */
function impalerAttacksKnightFrom745(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT_23]: { hp: [745, 565], at: ["4,3", "4,2"] } },
      clips: {
        [IMPALER_41]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT_23]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/DE-Impaler_Attack_Throw_Spear.mp3",
        DAMAGE,
      ],
      flyouts: [`180 over ${KNIGHT_23}`],
    }),
    koCount: [ko, ko],
  };
}

/** knight@3,2 attacks knight@2,3: knight@2,3 565 -> 445, to 5,2. */
function knightAttacksKnightFrom565(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT_23]: { hp: [565, 445], at: ["4,2", "5,2"] } },
      clips: {
        [KNIGHT_32]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT_23]: ["DamagedUpgrade", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, "sound/Civ_Knight_Attack.mp3", DAMAGE],
      flyouts: [`120 over ${KNIGHT_23}`],
    }),
    koCount: [ko, ko],
  };
}

/** necromancer@8,2 attacks knight@2,3: knight@2,3 445 -> 0, knocked out. */
function necromancerAttacksKnight(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT_23]: { hp: [445, 0], knockedOut: true } },
      clips: {
        [NECROMANCER]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT_23]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/DE-Necro_Attack.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Knight_Element.mp3",
      ],
      flyouts: [`445 over ${KNIGHT_23}`],
    }),
    koCount: [ko, ko + 1],
  };
}

const ENDING_1: Record<string, string> = {
  [KNIGHT_13]: "Cheer",
  [KNIGHT_24]: "Cheer",
  [KNIGHT_32]: "Cheer",
  [IMPALER_20]: "Cheer",
  [IMPALER_41]: "Cheer",
  [IMPALER_53]: "Cheer",
  [KNIGHT_61]: "Cheer",
  [KNIGHT_62]: "Cheer",
  [KNIGHT_63]: "Cheer",
  [NECROMANCER]: "Cheer",
  [KNIGHT_23]: "KnockedOut",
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
    "challenge524",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge512", SUPER_PACK),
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
  name: "knight@1,3 attacks knight@2,3, impaler@5,3 attacks knight@2,3, impaler@4,1 attacks knight@2,3, knight@3,2 attacks knight@2,3, necromancer@8,2 attacks knight@2,3",
  acts: [
    [`${KNIGHT_13} attacks ${KNIGHT_23}`, knightAttacksKnightFrom1045(4, 0)],
    [`${IMPALER_53} attacks ${KNIGHT_23}`, impalerAttacksKnightFrom925(3, 0)],
    [`${IMPALER_41} attacks ${KNIGHT_23}`, impalerAttacksKnightFrom745(2, 0)],
    [`${KNIGHT_32} attacks ${KNIGHT_23}`, knightAttacksKnightFrom565(1, 0)],
    [
      `${NECROMANCER} attacks ${KNIGHT_23}`,
      wins(necromancerAttacksKnight(0, 0), true),
    ],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [],
};

describe("challenge524 Elevator to Hell", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge524",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(KNIGHT_KILL));
        deepEqual(board.units(), [
          standing(KNIGHT_13, 1000, 1000, "IdleFull"),
          standing(KNIGHT_24, 1000, 1000, "IdleFull"),
          standing(KNIGHT_32, 1000, 1000, "IdleFull"),
          standing(IMPALER_20, 800, 800, "IdleFull"),
          standing(IMPALER_41, 800, 800, "IdleFull"),
          standing(IMPALER_53, 800, 800, "IdleFull"),
          standing(KNIGHT_61, 1000, 1000, "IdleFull"),
          standing(KNIGHT_62, 1000, 1000, "IdleFull"),
          standing(KNIGHT_63, 1000, 1000, "IdleFull"),
          standing(NECROMANCER, 800, 800, "IdleFull"),
          standing(KNIGHT_23, 1045, 1100, "Idle"),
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
      "challenge524",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [KNIGHT_13, "0,3"],
            [KNIGHT_13, "1,3"],
            [KNIGHT_13, "0,3"],
            [KNIGHT_13, "1,3"],
            [KNIGHT_13, "0,3"],
          ],
          "0,4",
        );
      },
      [],
    ));

  it("wins: two knights and two impalers pass the knight along to the necromancer, whose bolt finishes him", () =>
    withBoard("challenge524", (board) => plays(board, MAIN), MAIN.gaps));

  // The search found no other way to win (see the top of expected.ts).
});
