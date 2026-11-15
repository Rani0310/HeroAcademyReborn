// Super Challenge Pack 15/30, "Get Up!": a wizard on 600 and seven of your
// heroes knocked out - a shaman, an archer, a chieftain, two clerics, another
// wizard and an axe thrower - with a potion on the dock, against a wizard on
// 120, a knight on 250 and a cleric on 400; knock out all three within 5 AP.
// See harness.ts for how the board is played and what each Step records, and
// expected.ts for what every challenge shares.
//
// There's only the one way. The potion gets the shaman up, on 100. Her heal on
// the wizard chains on to the archer and the chieftain where they lie and
// revives them, on 50 and 25 (re/README.md "Chain lightning targeting"). The
// chieftain's first blow lunges him in to 4,1 beside the knight (re/README.md
// "The chieftain's lunge"), and his second spins (re/README.md "The
// chieftain's spin"), knocking out the knight and the wizard and pulling the
// cleric in to 5,2, where the archer can reach her for the last 400.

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

const SHAMAN = "shaman@4,4";
const WIZARD_24 = "wizard@2,4";
const ARCHER = "archer@2,2";
const CLERIC_64 = "cleric@6,4";
const WIZARD_84 = "wizard@8,4";
const CLERIC_40 = "cleric@4,0";
const AXETHROWER = "axethrower@8,2";
const CHIEFTAIN = "chieftain@1,1";
const WIZARD_50 = "wizard@5,0";
const KNIGHT = "knight@5,1";
const CLERIC_63 = "cleric@6,3";

const REVIVE = "sound/Game_Revive.mp3";

/** Who cheers when the board is won. */
const TEAM = [SHAMAN, WIZARD_24, ARCHER, CHIEFTAIN];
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

/** potion on shaman@4,4: shaman@4,4 0 -> 100. */
function potionOnShaman(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [SHAMAN]: { hp: [0, 100], knockedOut: false } },
      clips: { [SHAMAN]: ["Revived", "IdleWeak"] },
      sounds: ["sound/Touch_Potion.mp3", "sound/Deploy_Potion.mp3", REVIVE],
      flyouts: [`+100 over ${SHAMAN}`],
    }),
    koCount: [ko, ko],
  };
}

/** shaman@4,4 heals wizard@2,4: wizard@2,4 600 -> 800; archer@2,2 0 -> 50; chieftain@1,1 0 -> 25. */
function shamanHealsWizard(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WIZARD_24]: { hp: [600, 800] },
        [ARCHER]: { hp: [0, 50], knockedOut: false },
        [CHIEFTAIN]: { hp: [0, 25], knockedOut: false },
      },
      clips: {
        [SHAMAN]: ["IdleActive", "Ability", "IdleWeak"],
        [WIZARD_24]: ["IdleFull"],
        [ARCHER]: ["Revived", "IdleWeak"],
        [CHIEFTAIN]: ["Revived", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Shaman_Heal.mp3",
        "sound/Game_Land_Sword.mp3",
        REVIVE,
        REVIVE,
        "sound/Game_Heal.mp3",
      ],
      flyouts: [
        `+200 over ${WIZARD_24}`,
        `+50 over ${ARCHER}`,
        `+25 over ${CHIEFTAIN}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@1,1 attacks knight@5,1: knight@5,1 250 -> 90. */
function chieftainAttacksKnightFrom250(
  ap: number,
  ko: number,
  from: string,
): Step {
  return {
    ...step(ap, {
      units: {
        [CHIEFTAIN]: { at: [from, "4,1"] },
        [KNIGHT]: { hp: [250, 90] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "AttackMove", "IdleWeak"],
        [KNIGHT]: ["DamagedUpgrade", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Chieftain_Dash.mp3",
        "sound/ORC_Cheiftain_CloseAttack.mp3",
        DAMAGE,
      ],
      flyouts: [`160 over ${KNIGHT}`],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@1,1 attacks knight@5,1: wizard@5,0 120 -> 0, knocked out; knight@5,1 90 -> 0, knocked out; cleric@6,3 to 5,2. */
function chieftainAttacksKnightFrom90(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WIZARD_50]: { hp: [120, 0], knockedOut: true },
        [KNIGHT]: { hp: [90, 0], knockedOut: true },
        [CLERIC_63]: { at: ["6,3", "5,2"] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability", "IdleWeak"],
        [WIZARD_50]: ["KnockedOut", "KnockedOutIdle"],
        [KNIGHT]: ["KnockedOut", "KnockedOutIdle"],
        [CLERIC_63]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Cheiftain_Whirlwind.mp3",
        DAMAGE,
        DAMAGE,
        KO_PUNCH,
        KO_PUNCH,
        "sound/Civ_Death_Wizard_Element.mp3",
        "sound/Civ_Death_Knight_Element.mp3",
      ],
      flyouts: [`90 over ${KNIGHT}`, `120 over ${WIZARD_50}`],
    }),
    koCount: [ko, ko + 2],
  };
}

/** archer@2,2 attacks cleric@6,3: cleric@6,3 400 -> 0, knocked out. */
function archerAttacksCleric(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CLERIC_63]: { hp: [400, 0], knockedOut: true } },
      clips: {
        [ARCHER]: ["IdleActive", "Attack", "IdleWeak"],
        [CLERIC_63]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/Civ_Archer_Attack_Arrow.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Cleric_Element.mp3",
      ],
      flyouts: [`400 over ${CLERIC_63}`],
    }),
    koCount: [ko, ko + 1],
  };
}

const ENDING_1: Record<string, string> = {
  [SHAMAN]: "Cheer",
  [WIZARD_24]: "Cheer",
  [ARCHER]: "Cheer",
  [CLERIC_64]: "KnockedOutIdle",
  [WIZARD_84]: "KnockedOutIdle",
  [CLERIC_40]: "KnockedOutIdle",
  [AXETHROWER]: "KnockedOutIdle",
  [CHIEFTAIN]: "Cheer",
  [WIZARD_50]: "KnockedOutIdle",
  [KNIGHT]: "KnockedOutIdle",
  [CLERIC_63]: "KnockedOut",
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
    "challenge521",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge528", SUPER_PACK),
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
  name: "potion on shaman@4,4, shaman@4,4 heals wizard@2,4, chieftain@1,1 attacks knight@5,1, chieftain@1,1 attacks knight@5,1, archer@2,2 attacks cleric@6,3",
  acts: [
    [`potion on ${SHAMAN}`, potionOnShaman(4, 0)],
    [`${SHAMAN} heals ${WIZARD_24}`, shamanHealsWizard(3, 0)],
    [
      `${CHIEFTAIN} attacks ${KNIGHT}`,
      chieftainAttacksKnightFrom250(2, 0, "1,1"),
    ],
    [`${CHIEFTAIN} attacks ${KNIGHT}`, chieftainAttacksKnightFrom90(1, 0)],
    [`${ARCHER} attacks ${CLERIC_63}`, wins(archerAttacksCleric(0, 2))],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [],
};

describe("challenge521 Get Up!", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge521",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          { ...standing(SHAMAN, 0, 800, "KnockedOutIdle"), knockedOut: true },
          standing(WIZARD_24, 600, 800, "Idle"),
          { ...standing(ARCHER, 0, 800, "KnockedOutIdle"), knockedOut: true },
          {
            ...standing(CLERIC_64, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          {
            ...standing(WIZARD_84, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          {
            ...standing(CLERIC_40, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          {
            ...standing(AXETHROWER, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          {
            ...standing(CHIEFTAIN, 0, 1000, "KnockedOutIdle"),
            knockedOut: true,
          },
          standing(WIZARD_50, 120, 800, "IdleWeak"),
          standing(KNIGHT, 250, 1000, "IdleWeak"),
          standing(CLERIC_63, 400, 800, "IdleWeak"),
        ]);
        deepEqual(board.game.rack, ["potion", null, null, null, null, null]);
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
      "challenge521",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [WIZARD_24, "0,4"],
            [WIZARD_24, "2,4"],
            [WIZARD_24, "0,4"],
            [WIZARD_24, "2,4"],
            [WIZARD_24, "0,4"],
          ],
          "1,3",
          { [WIZARD_24]: "Idle" },
        );
      },
      [],
    ));

  it("wins: the potion gets the shaman up, her heal revives the archer and the chieftain, he lunges and spins, and the archer finishes the cleric", () =>
    withBoard("challenge521", (board) => plays(board, MAIN), MAIN.gaps));

  // The search found no other way to win (see the top of expected.ts).
});
