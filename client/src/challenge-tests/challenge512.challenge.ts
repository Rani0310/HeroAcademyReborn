// Super Challenge Pack 2/30, "Unlikely Allies": a cleric with a weapon, a
// knocked-out priestess, an archer on 80 and an impaler on 720, with a weapon
// and a potion on the dock, against three knights; heal all three hurt
// heroes to full within 5 AP. See harness.ts for how the board is played and
// what each Step records, and expected.ts for what every challenge shares.
//
// The script counts heroes healed to full (re/README.md, `onUnitHealed`
// under "Architecture map"), three of them. The cleric heals the archer to
// full at once. The priestess takes two heals: the cleric revives her to 600
// (or the potion does, to 100) and heals her the rest of the way - from
// nearer, so first he walks one of four squares towards her, or she, once up,
// walks towards him. The impaler gets its last 80 back leeching off the
// knight at 6,1. The potion can stand in for any one heal, and the weapon on
// the dock is never needed. The lines are every order the search found that
// plays out differently (see the top of expected.ts).

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  FIELD_LOOP,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  STEPS,
  SUPER_PACK,
  TEAM_HEAL,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const CLERIC = "cleric@2,2";
const PRIESTESS = "priestess@0,3";
const ARCHER = "archer@3,3";
const IMPALER = "impaler@5,0";
const KNIGHT_61 = "knight@6,1";
const KNIGHT_63 = "knight@6,3";
const KNIGHT_72 = "knight@7,2";

const CLERIC_HEAL = "sound/Civ_Cleric_Heal.mp3";
const HEAL = "sound/Game_Heal.mp3";
const REVIVE = "sound/Game_Revive.mp3";
const IMPALER_ATTACK_THROW_SPEAR = "sound/DE-Impaler_Attack_Throw_Spear.mp3";
const TOUCH_POTION = "sound/Touch_Potion.mp3";
const DEPLOY_POTION = "sound/Deploy_Potion.mp3";

/** Who cheers when the board is won. */
const TEAM = [CLERIC, PRIESTESS, ARCHER, IMPALER];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [KNIGHT_61, KNIGHT_63, KNIGHT_72];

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

/** cleric@2,2 heals archer@3,3: archer@3,3 80 -> 800. */
function clericHealsArcher(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [ARCHER]: { hp: [80, 800] } },
      clips: {
        [CLERIC]: ["IdleActive", "Ability", "IdleFull"],
        [ARCHER]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+720 over ${ARCHER}`],
    }),
    koCount: [ko, ko],
  };
}

/** cleric@2,2 moves to 0,2. */
function clericMovesTo02(ap: number, ko: number, from: string): Step {
  return { ...moved(CLERIC, "0,2", ap, from), koCount: [ko, ko] };
}

/** cleric@2,2 heals priestess@0,3: priestess@0,3 0 -> 600. */
function clericRevivesPriestess(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS]: { hp: [0, 600], knockedOut: false } },
      clips: {
        [CLERIC]: ["IdleActive", "Ability", "IdleFull"],
        [PRIESTESS]: ["Revived", "Idle"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL, REVIVE],
      flyouts: [`+600 over ${PRIESTESS}`],
    }),
    koCount: [ko, ko],
  };
}

/** cleric@2,2 heals priestess@0,3: priestess@0,3 600 -> 800. */
function clericHealsPriestessFrom600(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS]: { hp: [600, 800] } },
      clips: {
        [CLERIC]: ["IdleActive", "Ability", "IdleFull"],
        [PRIESTESS]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+200 over ${PRIESTESS}`],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@5,0 attacks knight@6,1: impaler@5,0 720 -> 800; knight@6,1 1000 -> 760. */
function impalerLeeches(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [720, 800] },
        [KNIGHT_61]: { hp: [1000, 760] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT_61]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${KNIGHT_61}`],
    }),
    koCount: [ko, ko],
  };
}

/** potion on priestess@0,3: priestess@0,3 0 -> 100. */
function potionRevivesPriestess(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS]: { hp: [0, 100], knockedOut: false } },
      clips: { [PRIESTESS]: ["Revived", "IdleWeak"] },
      sounds: [TOUCH_POTION, DEPLOY_POTION, REVIVE],
      flyouts: [`+100 over ${PRIESTESS}`],
    }),
    koCount: [ko, ko],
  };
}

/** cleric@2,2 heals priestess@0,3: priestess@0,3 100 -> 800. */
function clericHealsPriestessFrom100(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS]: { hp: [100, 800] } },
      clips: {
        [CLERIC]: ["IdleActive", "Ability", "IdleFull"],
        [PRIESTESS]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+700 over ${PRIESTESS}`],
    }),
    koCount: [ko, ko],
  };
}

/** cleric@2,2 moves to 1,2. */
function clericMovesTo12(ap: number, ko: number, from: string): Step {
  return { ...moved(CLERIC, "1,2", ap, from), koCount: [ko, ko] };
}

/** potion on priestess@0,3: priestess@0,3 600 -> 800. */
function potionOnPriestessFrom600(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS]: { hp: [600, 800] } },
      clips: { [PRIESTESS]: ["IdleFull"] },
      sounds: [TOUCH_POTION, DEPLOY_POTION],
      flyouts: [`+200 over ${PRIESTESS}`],
    }),
    koCount: [ko, ko],
  };
}

/** cleric@2,2 moves to 1,3. */
function clericMovesTo13(ap: number, ko: number, from: string): Step {
  return { ...moved(CLERIC, "1,3", ap, from), koCount: [ko, ko] };
}

/** potion on archer@3,3: archer@3,3 80 -> 800. */
function potionOnArcher(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [ARCHER]: { hp: [80, 800] } },
      clips: { [ARCHER]: ["IdleFull"] },
      sounds: [TOUCH_POTION, DEPLOY_POTION],
      flyouts: [`+720 over ${ARCHER}`],
    }),
    koCount: [ko, ko],
  };
}

/** cleric@2,2 moves to 2,3. */
function clericMovesTo23(ap: number, ko: number, from: string): Step {
  return { ...moved(CLERIC, "2,3", ap, from), koCount: [ko, ko] };
}

/** priestess@0,3 moves to 0,2. */
function priestessMovesTo02(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS]: { at: [from, "0,2"] } },
      clips: { [PRIESTESS]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@0,3 moves to 1,3. */
function priestessMovesTo13(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS]: { at: [from, "1,3"] } },
      clips: { [PRIESTESS]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@0,3 moves to 1,2. */
function priestessMovesTo12(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS]: { at: [from, "1,2"] } },
      clips: { [PRIESTESS]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@0,3 moves to 2,3. */
function priestessMovesTo23(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS]: { at: [from, "2,3"] } },
      clips: { [PRIESTESS]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** potion on impaler@5,0: impaler@5,0 720 -> 800. */
function potionOnImpaler(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [IMPALER]: { hp: [720, 800] } },
      clips: { [IMPALER]: ["IdleFull"] },
      sounds: [TOUCH_POTION, DEPLOY_POTION],
      flyouts: [`+80 over ${IMPALER}`],
    }),
    koCount: [ko, ko],
  };
}

const ENDING_1: Record<string, string> = {
  [CLERIC]: "Cheer",
  [PRIESTESS]: "Cheer",
  [ARCHER]: "Cheer",
  [IMPALER]: "Cheer",
  [KNIGHT_61]: "Defeated",
  [KNIGHT_63]: "Defeated",
  [KNIGHT_72]: "Defeated",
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
    "challenge512",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge506", SUPER_PACK),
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
  name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 1,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1",
  acts: [
    [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
    [`${CLERIC} moves to 1,3`, clericMovesTo13(3, 0, "2,2")],
    [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
    [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(1, 0)],
    [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
  ],
  ending: ENDING_1,
  rack: ["weapon", "potion", null, null, null, null],
  gaps: [],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 0,2, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 0,2`, clericMovesTo02(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(1, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "potion", null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 0,2, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 0,2`, clericMovesTo02(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "potion", null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, potion on priestess@0,3, cleric@2,2 moves to 0,2, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(3, 0)],
      [`${CLERIC} moves to 0,2`, clericMovesTo02(2, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom100(1, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 0,2, impaler@5,0 attacks knight@6,1, potion on priestess@0,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 0,2`, clericMovesTo02(3, 0, "2,2")],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(2, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom100(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 1,2, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 1,2`, clericMovesTo12(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(1, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "potion", null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 1,2, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 1,2`, clericMovesTo12(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "potion", null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 1,2, cleric@2,2 heals priestess@0,3, potion on priestess@0,3, impaler@5,0 attacks knight@6,1",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 1,2`, clericMovesTo12(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`potion on ${PRIESTESS}`, potionOnPriestessFrom600(1, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 1,2, impaler@5,0 attacks knight@6,1, potion on priestess@0,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 1,2`, clericMovesTo12(3, 0, "2,2")],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(2, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom100(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 1,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 1,3`, clericMovesTo13(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "potion", null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 1,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, potion on archer@3,3, impaler@5,0 attacks knight@6,1",
    acts: [
      [`${CLERIC} moves to 1,3`, clericMovesTo13(4, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(3, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(2, 0)],
      [`potion on ${ARCHER}`, potionOnArcher(1, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 1,3, impaler@5,0 attacks knight@6,1, potion on priestess@0,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 1,3`, clericMovesTo13(3, 0, "2,2")],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(2, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom100(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 2,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 2,3`, clericMovesTo23(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(1, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "potion", null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 2,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 2,3`, clericMovesTo23(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "potion", null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 2,3, cleric@2,2 heals priestess@0,3, potion on priestess@0,3, impaler@5,0 attacks knight@6,1",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 2,3`, clericMovesTo23(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`potion on ${PRIESTESS}`, potionOnPriestessFrom600(1, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 2,3, impaler@5,0 attacks knight@6,1, potion on priestess@0,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 2,3`, clericMovesTo23(3, 0, "2,2")],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(2, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom100(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, impaler@5,0 attacks knight@6,1, cleric@2,2 moves to 1,2, cleric@2,2 heals priestess@0,3, potion on priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(3, 0)],
      [`${CLERIC} moves to 1,2`, clericMovesTo12(2, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(1, 0)],
      [`potion on ${PRIESTESS}`, wins(potionOnPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, impaler@5,0 attacks knight@6,1, cleric@2,2 moves to 2,3, cleric@2,2 heals priestess@0,3, potion on priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(3, 0)],
      [`${CLERIC} moves to 2,3`, clericMovesTo23(2, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(1, 0)],
      [`potion on ${PRIESTESS}`, wins(potionOnPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, impaler@5,0 attacks knight@6,1, potion on priestess@0,3, priestess@0,3 moves to 0,2, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(3, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(2, 0)],
      [`${PRIESTESS} moves to 0,2`, priestessMovesTo02(1, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom100(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, impaler@5,0 attacks knight@6,1, potion on priestess@0,3, priestess@0,3 moves to 1,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(3, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(2, 0)],
      [`${PRIESTESS} moves to 1,3`, priestessMovesTo13(1, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom100(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, potion on priestess@0,3, priestess@0,3 moves to 0,2, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(3, 0)],
      [`${PRIESTESS} moves to 0,2`, priestessMovesTo02(2, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom100(1, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, potion on priestess@0,3, priestess@0,3 moves to 1,2, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(3, 0)],
      [`${PRIESTESS} moves to 1,2`, priestessMovesTo12(2, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom100(1, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, potion on priestess@0,3, priestess@0,3 moves to 1,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(3, 0)],
      [`${PRIESTESS} moves to 1,3`, priestessMovesTo13(2, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom100(1, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, potion on priestess@0,3, priestess@0,3 moves to 2,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(3, 0)],
      [`${PRIESTESS} moves to 2,3`, priestessMovesTo23(2, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom100(1, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, wins(impalerLeeches(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, potion on impaler@5,0, cleric@2,2 moves to 0,2, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`potion on ${IMPALER}`, potionOnImpaler(3, 0)],
      [`${CLERIC} moves to 0,2`, clericMovesTo02(2, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, potion on impaler@5,0, cleric@2,2 moves to 1,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`potion on ${IMPALER}`, potionOnImpaler(3, 0)],
      [`${CLERIC} moves to 1,3`, clericMovesTo13(2, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 0,2, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, potion on archer@3,3",
    acts: [
      [`${CLERIC} moves to 0,2`, clericMovesTo02(4, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(3, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`potion on ${ARCHER}`, wins(potionOnArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 0,2, impaler@5,0 attacks knight@6,1, potion on archer@3,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} moves to 0,2`, clericMovesTo02(4, 0, "2,2")],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(3, 0)],
      [`potion on ${ARCHER}`, potionOnArcher(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 1,2, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, potion on archer@3,3",
    acts: [
      [`${CLERIC} moves to 1,2`, clericMovesTo12(4, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(3, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`potion on ${ARCHER}`, wins(potionOnArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 1,2, impaler@5,0 attacks knight@6,1, potion on archer@3,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} moves to 1,2`, clericMovesTo12(4, 0, "2,2")],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(3, 0)],
      [`potion on ${ARCHER}`, potionOnArcher(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 1,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, cleric@2,2 heals archer@3,3",
    acts: [
      [`${CLERIC} moves to 1,3`, clericMovesTo13(4, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(3, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`${CLERIC} heals ${ARCHER}`, wins(clericHealsArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "potion", null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 1,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, potion on priestess@0,3, cleric@2,2 heals archer@3,3",
    acts: [
      [`${CLERIC} moves to 1,3`, clericMovesTo13(4, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(3, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(2, 0)],
      [`potion on ${PRIESTESS}`, potionOnPriestessFrom600(1, 0)],
      [`${CLERIC} heals ${ARCHER}`, wins(clericHealsArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 1,3, cleric@2,2 heals priestess@0,3, potion on impaler@5,0, cleric@2,2 heals priestess@0,3, cleric@2,2 heals archer@3,3",
    acts: [
      [`${CLERIC} moves to 1,3`, clericMovesTo13(4, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(3, 0)],
      [`potion on ${IMPALER}`, potionOnImpaler(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(1, 0)],
      [`${CLERIC} heals ${ARCHER}`, wins(clericHealsArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 1,3, potion on archer@3,3, impaler@5,0 attacks knight@6,1, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} moves to 1,3`, clericMovesTo13(4, 0, "2,2")],
      [`potion on ${ARCHER}`, potionOnArcher(3, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 2,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, cleric@2,2 heals archer@3,3",
    acts: [
      [`${CLERIC} moves to 2,3`, clericMovesTo23(4, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(3, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`${CLERIC} heals ${ARCHER}`, wins(clericHealsArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "potion", null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 2,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, potion on priestess@0,3, cleric@2,2 heals archer@3,3",
    acts: [
      [`${CLERIC} moves to 2,3`, clericMovesTo23(4, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(3, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(2, 0)],
      [`potion on ${PRIESTESS}`, potionOnPriestessFrom600(1, 0)],
      [`${CLERIC} heals ${ARCHER}`, wins(clericHealsArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 2,3, cleric@2,2 heals priestess@0,3, potion on impaler@5,0, cleric@2,2 heals priestess@0,3, cleric@2,2 heals archer@3,3",
    acts: [
      [`${CLERIC} moves to 2,3`, clericMovesTo23(4, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(3, 0)],
      [`potion on ${IMPALER}`, potionOnImpaler(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(1, 0)],
      [`${CLERIC} heals ${ARCHER}`, wins(clericHealsArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 2,3, potion on archer@3,3, impaler@5,0 attacks knight@6,1, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} moves to 2,3`, clericMovesTo23(4, 0, "2,2")],
      [`potion on ${ARCHER}`, potionOnArcher(3, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 2,3, potion on impaler@5,0, cleric@2,2 heals priestess@0,3, cleric@2,2 heals archer@3,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} moves to 2,3`, clericMovesTo23(4, 0, "2,2")],
      [`potion on ${IMPALER}`, potionOnImpaler(3, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "impaler@5,0 attacks knight@6,1, potion on priestess@0,3, priestess@0,3 moves to 0,2, cleric@2,2 heals priestess@0,3, cleric@2,2 heals archer@3,3",
    acts: [
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(4, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(3, 0)],
      [`${PRIESTESS} moves to 0,2`, priestessMovesTo02(2, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom100(1, 0)],
      [`${CLERIC} heals ${ARCHER}`, wins(clericHealsArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "impaler@5,0 attacks knight@6,1, potion on priestess@0,3, priestess@0,3 moves to 1,2, cleric@2,2 heals priestess@0,3, cleric@2,2 heals archer@3,3",
    acts: [
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(4, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(3, 0)],
      [`${PRIESTESS} moves to 1,2`, priestessMovesTo12(2, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom100(1, 0)],
      [`${CLERIC} heals ${ARCHER}`, wins(clericHealsArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "impaler@5,0 attacks knight@6,1, potion on priestess@0,3, priestess@0,3 moves to 1,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals archer@3,3",
    acts: [
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(4, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(3, 0)],
      [`${PRIESTESS} moves to 1,3`, priestessMovesTo13(2, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom100(1, 0)],
      [`${CLERIC} heals ${ARCHER}`, wins(clericHealsArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "impaler@5,0 attacks knight@6,1, potion on priestess@0,3, priestess@0,3 moves to 2,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals archer@3,3",
    acts: [
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(4, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(3, 0)],
      [`${PRIESTESS} moves to 2,3`, priestessMovesTo23(2, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom100(1, 0)],
      [`${CLERIC} heals ${ARCHER}`, wins(clericHealsArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 0,2, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, potion on impaler@5,0",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 0,2`, clericMovesTo02(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(1, 0)],
      [`potion on ${IMPALER}`, wins(potionOnImpaler(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 0,2, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, potion on priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 0,2`, clericMovesTo02(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`potion on ${PRIESTESS}`, wins(potionOnPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 1,2, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, potion on impaler@5,0",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 1,2`, clericMovesTo12(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(1, 0)],
      [`potion on ${IMPALER}`, wins(potionOnImpaler(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 1,2, cleric@2,2 heals priestess@0,3, potion on impaler@5,0, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 1,2`, clericMovesTo12(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`potion on ${IMPALER}`, potionOnImpaler(1, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 1,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, potion on impaler@5,0",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 1,3`, clericMovesTo13(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(1, 0)],
      [`potion on ${IMPALER}`, wins(potionOnImpaler(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 1,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, potion on priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 1,3`, clericMovesTo13(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`potion on ${PRIESTESS}`, wins(potionOnPriestessFrom600(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, cleric@2,2 moves to 2,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, potion on impaler@5,0",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${CLERIC} moves to 2,3`, clericMovesTo23(3, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(2, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(1, 0)],
      [`potion on ${IMPALER}`, wins(potionOnImpaler(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, impaler@5,0 attacks knight@6,1, potion on priestess@0,3, priestess@0,3 moves to 1,2, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(3, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(2, 0)],
      [`${PRIESTESS} moves to 1,2`, priestessMovesTo12(1, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom100(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 heals archer@3,3, impaler@5,0 attacks knight@6,1, potion on priestess@0,3, priestess@0,3 moves to 2,3, cleric@2,2 heals priestess@0,3",
    acts: [
      [`${CLERIC} heals ${ARCHER}`, clericHealsArcher(4, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(3, 0)],
      [`potion on ${PRIESTESS}`, potionRevivesPriestess(2, 0)],
      [`${PRIESTESS} moves to 2,3`, priestessMovesTo23(1, 0, "0,3")],
      [`${CLERIC} heals ${PRIESTESS}`, wins(clericHealsPriestessFrom100(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 1,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, potion on archer@3,3",
    acts: [
      [`${CLERIC} moves to 1,3`, clericMovesTo13(4, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(3, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`potion on ${ARCHER}`, wins(potionOnArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
  {
    name: "cleric@2,2 moves to 2,3, cleric@2,2 heals priestess@0,3, cleric@2,2 heals priestess@0,3, impaler@5,0 attacks knight@6,1, potion on archer@3,3",
    acts: [
      [`${CLERIC} moves to 2,3`, clericMovesTo23(4, 0, "2,2")],
      [`${CLERIC} heals ${PRIESTESS}`, clericRevivesPriestess(3, 0)],
      [`${CLERIC} heals ${PRIESTESS}`, clericHealsPriestessFrom600(2, 0)],
      [`${IMPALER} attacks ${KNIGHT_61}`, impalerLeeches(1, 0)],
      [`potion on ${ARCHER}`, wins(potionOnArcher(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["weapon", null, null, null, null, null],
    gaps: [],
  },
];

describe("challenge512 Unlikely Allies", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge512",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_HEAL));
        deepEqual(board.units(), [
          standing(CLERIC, 800, 800, "IdleFull"),
          {
            ...standing(PRIESTESS, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          standing(ARCHER, 80, 800, "IdleWeak"),
          standing(IMPALER, 720, 800, "Idle"),
          standing(KNIGHT_61, 1000, 1000, "IdleFull"),
          standing(KNIGHT_63, 1000, 1000, "IdleFull"),
          standing(KNIGHT_72, 1000, 1000, "IdleFull"),
        ]);
        deepEqual(board.game.rack, [
          "weapon",
          "potion",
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
      "challenge512",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [CLERIC, "0,2"],
            [CLERIC, "2,2"],
            [CLERIC, "0,2"],
            [CLERIC, "2,2"],
            [CLERIC, "0,2"],
          ],
          "1,1",
        );
      },
      [],
    ));

  it("wins: the cleric heals the archer, walks to 1,3, revives the priestess and heals her to full, and the impaler leeches off a knight", () =>
    withBoard("challenge512", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge512", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
