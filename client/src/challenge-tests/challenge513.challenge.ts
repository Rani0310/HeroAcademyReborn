// Super Challenge Pack 29/30, "Mind = Blown": a TF2 medic, scout, spy,
// soldier, engineer and demoman, with two heavies and a paladin of yours
// knocked out and a sandvich on the dock, and no enemy at all; heal a hero to
// full within 5 AP. See harness.ts for how the board is played and what each
// Step records, and expected.ts for what every challenge shares.
//
// Nobody is hurt, so first someone has to be. The squares at 8,0 and 8,4 are
// switches: a unit walking onto 8,0 sends a train down column 5, onto 8,4 down
// column 3 (re/README.md "The TF2 train"), and it hits whoever stands there
// for 400, knocking them a square aside. So one of the team steps into column
// 3 or 5 - a heavy's body there vanishes underfoot, without the action point
// an enemy's would give (re/README.md "The TF2 stomp's action point") - the
// scout runs to the switch for that column, and the sandvich or the medic's
// heal brings the one the train hit back to full. The script would take a
// knockout too, but none of these lines makes one.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  FIELD_LOOP,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  SINGLE_HEAL,
  STEPS,
  SUPER_PACK,
  TF2_SOUNDS_MISSING,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const HEAVY_51 = "tf2a-heavy@5,1";
const HEAVY_53 = "tf2a-heavy@5,3";
const MEDIC = "tf2a-medic@1,2";
const SCOUT = "tf2a-scout@0,0";
const SPY = "tf2a-spy@0,4";
const SOLDIER = "tf2a-soldier@1,1";
const ENGINEER = "tf2a-engineer@0,2";
const DEMOMAN = "tf2a-demoman@1,3";
const PALADIN = "paladin@7,2";

const KO_PLAYER_VANISH = "sound/KO_Player_Vanish.mp3";
const KO_PLAYER_STOMP = "sound/KO_Player_Stomp.mp3";
const TRAIN_PASS = "sound/TF2_TrainPass.mp3";
const DAMAGE_1 = "sound/TF2_Damage_1.mp3";
const SANDVICH_PICKUP = "sound/TF2_Sandvich_Pickup.mp3";
const SANDVICH_DEPLOY = "sound/TF2_Sandvich_Deploy.mp3";
const MEDIC_HEAL = "sound/TF2_Medic_Heal.mp3";

/** Who cheers when the board is won. */
const TEAM = [MEDIC, SCOUT, SPY, SOLDIER, ENGINEER, DEMOMAN];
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

/** tf2a-demoman@1,3 moves to 3,3. */
function demomanMovesTo33(ap: number, ko: number, from: string): Step {
  return { ...moved(DEMOMAN, "3,3", ap, from), koCount: [ko, ko] };
}

/** tf2a-demoman@1,3 moves to 5,3: tf2a-heavy@5,3 gone. */
function demomanMovesTo53(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [DEMOMAN]: { at: [from, "5,3"] },
        [HEAVY_53]: { removed: true },
      },
      clips: {
        [HEAVY_53]: ["Death"],
        [DEMOMAN]: ["IdleActive", "Move", "IdleFull"],
      },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_VANISH, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-scout@0,0 moves to 4,0. */
function scoutMovesTo40(ap: number, ko: number, from: string): Step {
  return { ...moved(SCOUT, "4,0", ap, from), koCount: [ko, ko] };
}

/** tf2a-scout@0,0 moves to 8,0: tf2a-demoman@1,3 800 -> 400, to 4,3; tf2a-heavy@5,1 gone. */
function scoutMovesTo80From8001(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SCOUT]: { at: [from, "8,0"] },
        [DEMOMAN]: { hp: [800, 400], at: ["5,3", "4,3"] },
        [HEAVY_51]: { removed: true },
      },
      clips: {
        [SCOUT]: ["IdleActive", "Move", "IdleFull"],
        [DEMOMAN]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, STEPS, TRAIN_PASS, DAMAGE_1],
      flyouts: [`400 over ${DEMOMAN}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-scout@0,0 moves to 1,3. */
function scoutMovesTo13(ap: number, ko: number, from: string): Step {
  return { ...moved(SCOUT, "1,3", ap, from), koCount: [ko, ko] };
}

/** tf2a-scout@0,0 moves to 5,3: tf2a-heavy@5,3 gone. */
function scoutMovesTo53(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [SCOUT]: { at: [from, "5,3"] }, [HEAVY_53]: { removed: true } },
      clips: {
        [HEAVY_53]: ["Death"],
        [SCOUT]: ["IdleActive", "Move", "IdleFull"],
      },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_VANISH, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-scout@0,0 moves to 8,4: tf2a-demoman@1,3 800 -> 400, to 2,3. */
function scoutMovesTo84From8001(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SCOUT]: { at: [from, "8,4"] },
        [DEMOMAN]: { hp: [800, 400], at: ["3,3", "2,3"] },
      },
      clips: {
        [SCOUT]: ["IdleActive", "Move", "IdleFull"],
        [DEMOMAN]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, STEPS, TRAIN_PASS, DAMAGE_1],
      flyouts: [`400 over ${DEMOMAN}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-scout@0,0 moves to 2,0. */
function scoutMovesTo20(ap: number, ko: number, from: string): Step {
  return { ...moved(SCOUT, "2,0", ap, from), koCount: [ko, ko] };
}

/** tf2a-scout@0,0 moves to 6,2. */
function scoutMovesTo621(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [SCOUT]: { at: [from, "6,2"] } },
      clips: { [SCOUT]: ["IdleActive", "IdleFull", "Deploy", "IdleFull"] },
      sounds: [
        SELECT,
        PONDER,
        "sound/DWF_Teleport_Core.mp3",
        "sound/DWF_Teleport_Core.mp3",
      ],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-scout@0,0 moves to 8,0: tf2a-heavy@5,1 gone; tf2a-heavy@5,3 gone. */
function scoutMovesTo80(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SCOUT]: { at: [from, "8,0"] },
        [HEAVY_51]: { removed: true },
        [HEAVY_53]: { removed: true },
      },
      clips: { [SCOUT]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, TRAIN_PASS],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-medic@1,2 moves to 3,2. */
function medicMovesTo32(ap: number, ko: number, from: string): Step {
  return { ...moved(MEDIC, "3,2", ap, from), koCount: [ko, ko] };
}

/** tf2a-scout@0,0 moves to 2,2. */
function scoutMovesTo22(ap: number, ko: number, from: string): Step {
  return { ...moved(SCOUT, "2,2", ap, from), koCount: [ko, ko] };
}

/** tf2a-scout@0,0 moves to 6,2. */
function scoutMovesTo622(ap: number, ko: number, from: string): Step {
  return { ...moved(SCOUT, "6,2", ap, from), koCount: [ko, ko] };
}

/** tf2a-scout@0,0 moves to 8,4: tf2a-medic@1,2 800 -> 400, to 2,2. */
function scoutMovesTo84From8002(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [MEDIC]: { hp: [800, 400], at: ["3,2", "2,2"] },
        [SCOUT]: { at: [from, "8,4"] },
      },
      clips: {
        [MEDIC]: ["Damaged", "IdleWeak"],
        [SCOUT]: ["IdleActive", "Move", "IdleFull"],
      },
      sounds: [SELECT, PONDER, STEPS, TRAIN_PASS, DAMAGE_1],
      flyouts: [`400 over ${MEDIC}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-scout@0,0 moves to 3,1. */
function scoutMovesTo31(ap: number, ko: number, from: string): Step {
  return { ...moved(SCOUT, "3,1", ap, from), koCount: [ko, ko] };
}

/** tf2a-scout@0,0 moves to 4,4. */
function scoutMovesTo44(ap: number, ko: number, from: string): Step {
  return { ...moved(SCOUT, "4,4", ap, from), koCount: [ko, ko] };
}

/** tf2a-soldier@1,1 moves to 3,1. */
function soldierMovesTo31(ap: number, ko: number, from: string): Step {
  return { ...moved(SOLDIER, "3,1", ap, from), koCount: [ko, ko] };
}

/** tf2a-scout@0,0 moves to 8,4: tf2a-soldier@1,1 800 -> 400, to 2,1. */
function scoutMovesTo84From8003(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SCOUT]: { at: [from, "8,4"] },
        [SOLDIER]: { hp: [800, 400], at: ["3,1", "2,1"] },
      },
      clips: {
        [SCOUT]: ["IdleActive", "Move", "IdleFull"],
        [SOLDIER]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, STEPS, TRAIN_PASS, DAMAGE_1],
      flyouts: [`400 over ${SOLDIER}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-scout@0,0 moves to 7,1. */
function scoutMovesTo71(ap: number, ko: number, from: string): Step {
  return { ...moved(SCOUT, "7,1", ap, from), koCount: [ko, ko] };
}

/** tf2a-soldier@1,1 moves to 5,1: tf2a-heavy@5,1 gone. */
function soldierMovesTo51(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER]: { at: [from, "5,1"] },
        [HEAVY_51]: { removed: true },
      },
      clips: {
        [HEAVY_51]: ["Death"],
        [SOLDIER]: ["IdleActive", "Move", "IdleFull"],
      },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_VANISH, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-scout@0,0 moves to 8,0: tf2a-soldier@1,1 800 -> 400, to 4,1; tf2a-heavy@5,3 gone. */
function scoutMovesTo80From8002(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SCOUT]: { at: [from, "8,0"] },
        [SOLDIER]: { hp: [800, 400], at: ["5,1", "4,1"] },
        [HEAVY_53]: { removed: true },
      },
      clips: {
        [SCOUT]: ["IdleActive", "Move", "IdleFull"],
        [SOLDIER]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, STEPS, TRAIN_PASS, DAMAGE_1],
      flyouts: [`400 over ${SOLDIER}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-medic@1,2 moves to 5,2. */
function medicMovesTo52(ap: number, ko: number, from: string): Step {
  return { ...moved(MEDIC, "5,2", ap, from), koCount: [ko, ko] };
}

/** tf2a-scout@0,0 moves to 8,0: tf2a-medic@1,2 800 -> 400, to 4,2; tf2a-heavy@5,1 gone; tf2a-heavy@5,3 gone. */
function scoutMovesTo80From8003(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [MEDIC]: { hp: [800, 400], at: ["5,2", "4,2"] },
        [SCOUT]: { at: [from, "8,0"] },
        [HEAVY_51]: { removed: true },
        [HEAVY_53]: { removed: true },
      },
      clips: {
        [MEDIC]: ["Damaged", "IdleWeak"],
        [SCOUT]: ["IdleActive", "Move", "IdleFull"],
      },
      sounds: [SELECT, PONDER, STEPS, TRAIN_PASS, DAMAGE_1],
      flyouts: [`400 over ${MEDIC}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2-sandwich on tf2a-demoman@1,3: tf2a-demoman@1,3 400 -> 800. */
function tf2sandwichOnDemoman(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [DEMOMAN]: { hp: [400, 800] } },
      clips: { [DEMOMAN]: ["IdleFull"] },
      sounds: [SANDVICH_PICKUP, SANDVICH_DEPLOY],
      flyouts: [`+400 over ${DEMOMAN}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-medic@1,2 heals tf2a-demoman@1,3: tf2a-demoman@1,3 400 -> 800. */
function medicHealsDemoman(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [DEMOMAN]: { hp: [400, 800] } },
      clips: {
        [MEDIC]: ["IdleActive", "Ability", "IdleFull"],
        [DEMOMAN]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, MEDIC_HEAL],
      flyouts: [`+400 over ${DEMOMAN}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2-sandwich on tf2a-medic@1,2: tf2a-medic@1,2 400 -> 800. */
function tf2sandwichOnMedic(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [MEDIC]: { hp: [400, 800] } },
      clips: { [MEDIC]: ["IdleFull"] },
      sounds: [SANDVICH_PICKUP, SANDVICH_DEPLOY],
      flyouts: [`+400 over ${MEDIC}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2-sandwich on tf2a-soldier@1,1: tf2a-soldier@1,1 400 -> 800. */
function tf2sandwichOnSoldier(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [SOLDIER]: { hp: [400, 800] } },
      clips: { [SOLDIER]: ["IdleFull"] },
      sounds: [SANDVICH_PICKUP, SANDVICH_DEPLOY],
      flyouts: [`+400 over ${SOLDIER}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-medic@1,2 heals tf2a-soldier@1,1: tf2a-soldier@1,1 400 -> 800. */
function medicHealsSoldier(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [SOLDIER]: { hp: [400, 800] } },
      clips: {
        [MEDIC]: ["IdleActive", "Ability", "IdleFull"],
        [SOLDIER]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, MEDIC_HEAL],
      flyouts: [`+400 over ${SOLDIER}`],
    }),
    koCount: [ko, ko],
  };
}

const ENDING_1: Record<string, string> = {
  [MEDIC]: "Cheer",
  [SCOUT]: "Cheer",
  [SPY]: "Cheer",
  [SOLDIER]: "Cheer",
  [ENGINEER]: "Cheer",
  [DEMOMAN]: "Cheer",
  [PALADIN]: "KnockedOutIdle",
};
const ENDING_2: Record<string, string> = {
  [HEAVY_51]: "KnockedOutIdle",
  [MEDIC]: "Cheer",
  [SCOUT]: "Cheer",
  [SPY]: "Cheer",
  [SOLDIER]: "Cheer",
  [ENGINEER]: "Cheer",
  [DEMOMAN]: "Cheer",
  [PALADIN]: "KnockedOutIdle",
};
const ENDING_3: Record<string, string> = {
  [HEAVY_51]: "KnockedOutIdle",
  [HEAVY_53]: "KnockedOutIdle",
  [MEDIC]: "Cheer",
  [SCOUT]: "Cheer",
  [SPY]: "Cheer",
  [SOLDIER]: "Cheer",
  [ENGINEER]: "Cheer",
  [DEMOMAN]: "Cheer",
  [PALADIN]: "KnockedOutIdle",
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
    "challenge513",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge527", SUPER_PACK),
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
  name: "tf2a-demoman@1,3 moves to 3,3, tf2a-demoman@1,3 moves to 5,3, tf2a-scout@0,0 moves to 4,0, tf2a-scout@0,0 moves to 8,0, tf2-sandwich on tf2a-demoman@1,3",
  acts: [
    [`${DEMOMAN} moves to 3,3`, demomanMovesTo33(4, 0, "1,3")],
    [`${DEMOMAN} moves to 5,3`, demomanMovesTo53(3, 0, "3,3")],
    [`${SCOUT} moves to 4,0`, scoutMovesTo40(2, 0, "0,0")],
    [`${SCOUT} moves to 8,0`, scoutMovesTo80From8001(1, 0, "4,0")],
    [`tf2-sandwich on ${DEMOMAN}`, wins(tf2sandwichOnDemoman(0, 0))],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [...TF2_SOUNDS_MISSING],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "tf2a-demoman@1,3 moves to 3,3, tf2a-scout@0,0 moves to 1,3, tf2a-scout@0,0 moves to 5,3, tf2a-scout@0,0 moves to 8,4, tf2a-medic@1,2 heals tf2a-demoman@1,3",
    acts: [
      [`${DEMOMAN} moves to 3,3`, demomanMovesTo33(4, 0, "1,3")],
      [`${SCOUT} moves to 1,3`, scoutMovesTo13(3, 0, "0,0")],
      [`${SCOUT} moves to 5,3`, scoutMovesTo53(2, 0, "1,3")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8001(1, 0, "5,3")],
      [`${MEDIC} heals ${DEMOMAN}`, wins(medicHealsDemoman(0, 0))],
    ],
    ending: ENDING_2,
    rack: ["tf2-sandwich", null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-demoman@1,3 moves to 3,3, tf2a-scout@0,0 moves to 2,0, tf2a-scout@0,0 moves to 6,2, tf2a-scout@0,0 moves to 8,4, tf2-sandwich on tf2a-demoman@1,3",
    acts: [
      [`${DEMOMAN} moves to 3,3`, demomanMovesTo33(4, 0, "1,3")],
      [`${SCOUT} moves to 2,0`, scoutMovesTo20(3, 0, "0,0")],
      [`${SCOUT} moves to 6,2`, scoutMovesTo621(2, 0, "2,0")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8001(1, 0, "6,2")],
      [`tf2-sandwich on ${DEMOMAN}`, wins(tf2sandwichOnDemoman(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-demoman@1,3 moves to 3,3, tf2a-scout@0,0 moves to 4,0, tf2a-scout@0,0 moves to 8,0, tf2a-scout@0,0 moves to 8,4, tf2a-medic@1,2 heals tf2a-demoman@1,3",
    acts: [
      [`${DEMOMAN} moves to 3,3`, demomanMovesTo33(4, 0, "1,3")],
      [`${SCOUT} moves to 4,0`, scoutMovesTo40(3, 0, "0,0")],
      [`${SCOUT} moves to 8,0`, scoutMovesTo80(2, 0, "4,0")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8001(1, 0, "8,0")],
      [`${MEDIC} heals ${DEMOMAN}`, wins(medicHealsDemoman(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["tf2-sandwich", null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-medic@1,2 moves to 3,2, tf2a-scout@0,0 moves to 2,2, tf2a-scout@0,0 moves to 6,2, tf2a-scout@0,0 moves to 8,4, tf2-sandwich on tf2a-medic@1,2",
    acts: [
      [`${MEDIC} moves to 3,2`, medicMovesTo32(4, 0, "1,2")],
      [`${SCOUT} moves to 2,2`, scoutMovesTo22(3, 0, "0,0")],
      [`${SCOUT} moves to 6,2`, scoutMovesTo622(2, 0, "2,2")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8002(1, 0, "6,2")],
      [`tf2-sandwich on ${MEDIC}`, wins(tf2sandwichOnMedic(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 3,1, tf2a-scout@0,0 moves to 4,4, tf2a-soldier@1,1 moves to 3,1, tf2a-scout@0,0 moves to 8,4, tf2-sandwich on tf2a-soldier@1,1",
    acts: [
      [`${SCOUT} moves to 3,1`, scoutMovesTo31(4, 0, "0,0")],
      [`${SCOUT} moves to 4,4`, scoutMovesTo44(3, 0, "3,1")],
      [`${SOLDIER} moves to 3,1`, soldierMovesTo31(2, 0, "1,1")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8003(1, 0, "4,4")],
      [`tf2-sandwich on ${SOLDIER}`, wins(tf2sandwichOnSoldier(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 3,1, tf2a-demoman@1,3 moves to 3,3, tf2a-scout@0,0 moves to 7,1, tf2a-scout@0,0 moves to 8,4, tf2a-medic@1,2 heals tf2a-demoman@1,3",
    acts: [
      [`${SCOUT} moves to 3,1`, scoutMovesTo31(4, 0, "0,0")],
      [`${DEMOMAN} moves to 3,3`, demomanMovesTo33(3, 0, "1,3")],
      [`${SCOUT} moves to 7,1`, scoutMovesTo71(2, 0, "3,1")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8001(1, 0, "7,1")],
      [`${MEDIC} heals ${DEMOMAN}`, wins(medicHealsDemoman(0, 0))],
    ],
    ending: ENDING_3,
    rack: ["tf2-sandwich", null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 2,2, tf2a-demoman@1,3 moves to 3,3, tf2a-scout@0,0 moves to 5,3, tf2a-scout@0,0 moves to 8,4, tf2-sandwich on tf2a-demoman@1,3",
    acts: [
      [`${SCOUT} moves to 2,2`, scoutMovesTo22(4, 0, "0,0")],
      [`${DEMOMAN} moves to 3,3`, demomanMovesTo33(3, 0, "1,3")],
      [`${SCOUT} moves to 5,3`, scoutMovesTo53(2, 0, "2,2")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8001(1, 0, "5,3")],
      [`tf2-sandwich on ${DEMOMAN}`, wins(tf2sandwichOnDemoman(0, 0))],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 2,2, tf2a-scout@0,0 moves to 4,4, tf2a-soldier@1,1 moves to 3,1, tf2a-scout@0,0 moves to 8,4, tf2a-medic@1,2 heals tf2a-soldier@1,1",
    acts: [
      [`${SCOUT} moves to 2,2`, scoutMovesTo22(4, 0, "0,0")],
      [`${SCOUT} moves to 4,4`, scoutMovesTo44(3, 0, "2,2")],
      [`${SOLDIER} moves to 3,1`, soldierMovesTo31(2, 0, "1,1")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8003(1, 0, "4,4")],
      [`${MEDIC} heals ${SOLDIER}`, wins(medicHealsSoldier(0, 0))],
    ],
    ending: ENDING_3,
    rack: ["tf2-sandwich", null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 2,2, tf2a-scout@0,0 moves to 5,3, tf2a-soldier@1,1 moves to 3,1, tf2a-scout@0,0 moves to 8,4, tf2-sandwich on tf2a-soldier@1,1",
    acts: [
      [`${SCOUT} moves to 2,2`, scoutMovesTo22(4, 0, "0,0")],
      [`${SCOUT} moves to 5,3`, scoutMovesTo53(3, 0, "2,2")],
      [`${SOLDIER} moves to 3,1`, soldierMovesTo31(2, 0, "1,1")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8003(1, 0, "5,3")],
      [`tf2-sandwich on ${SOLDIER}`, wins(tf2sandwichOnSoldier(0, 0))],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 3,1, tf2a-medic@1,2 moves to 3,2, tf2a-scout@0,0 moves to 5,3, tf2a-scout@0,0 moves to 8,4, tf2-sandwich on tf2a-medic@1,2",
    acts: [
      [`${SCOUT} moves to 3,1`, scoutMovesTo31(4, 0, "0,0")],
      [`${MEDIC} moves to 3,2`, medicMovesTo32(3, 0, "1,2")],
      [`${SCOUT} moves to 5,3`, scoutMovesTo53(2, 0, "3,1")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8002(1, 0, "5,3")],
      [`tf2-sandwich on ${MEDIC}`, wins(tf2sandwichOnMedic(0, 0))],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 4,0, tf2a-demoman@1,3 moves to 3,3, tf2a-scout@0,0 moves to 8,0, tf2a-scout@0,0 moves to 8,4, tf2-sandwich on tf2a-demoman@1,3",
    acts: [
      [`${SCOUT} moves to 4,0`, scoutMovesTo40(4, 0, "0,0")],
      [`${DEMOMAN} moves to 3,3`, demomanMovesTo33(3, 0, "1,3")],
      [`${SCOUT} moves to 8,0`, scoutMovesTo80(2, 0, "4,0")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8001(1, 0, "8,0")],
      [`tf2-sandwich on ${DEMOMAN}`, wins(tf2sandwichOnDemoman(0, 0))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 4,0, tf2a-medic@1,2 moves to 3,2, tf2a-scout@0,0 moves to 8,0, tf2a-scout@0,0 moves to 8,4, tf2-sandwich on tf2a-medic@1,2",
    acts: [
      [`${SCOUT} moves to 4,0`, scoutMovesTo40(4, 0, "0,0")],
      [`${MEDIC} moves to 3,2`, medicMovesTo32(3, 0, "1,2")],
      [`${SCOUT} moves to 8,0`, scoutMovesTo80(2, 0, "4,0")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8002(1, 0, "8,0")],
      [`tf2-sandwich on ${MEDIC}`, wins(tf2sandwichOnMedic(0, 0))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 4,0, tf2a-scout@0,0 moves to 5,3, tf2a-soldier@1,1 moves to 3,1, tf2a-scout@0,0 moves to 8,4, tf2a-medic@1,2 heals tf2a-soldier@1,1",
    acts: [
      [`${SCOUT} moves to 4,0`, scoutMovesTo40(4, 0, "0,0")],
      [`${SCOUT} moves to 5,3`, scoutMovesTo53(3, 0, "4,0")],
      [`${SOLDIER} moves to 3,1`, soldierMovesTo31(2, 0, "1,1")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8003(1, 0, "5,3")],
      [`${MEDIC} heals ${SOLDIER}`, wins(medicHealsSoldier(0, 0))],
    ],
    ending: ENDING_2,
    rack: ["tf2-sandwich", null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 4,0, tf2a-scout@0,0 moves to 8,0, tf2a-soldier@1,1 moves to 3,1, tf2a-scout@0,0 moves to 8,4, tf2a-medic@1,2 heals tf2a-soldier@1,1",
    acts: [
      [`${SCOUT} moves to 4,0`, scoutMovesTo40(4, 0, "0,0")],
      [`${SCOUT} moves to 8,0`, scoutMovesTo80(3, 0, "4,0")],
      [`${SOLDIER} moves to 3,1`, soldierMovesTo31(2, 0, "1,1")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8003(1, 0, "8,0")],
      [`${MEDIC} heals ${SOLDIER}`, wins(medicHealsSoldier(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["tf2-sandwich", null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 4,0, tf2a-soldier@1,1 moves to 3,1, tf2a-soldier@1,1 moves to 5,1, tf2a-scout@0,0 moves to 8,0, tf2-sandwich on tf2a-soldier@1,1",
    acts: [
      [`${SCOUT} moves to 4,0`, scoutMovesTo40(4, 0, "0,0")],
      [`${SOLDIER} moves to 3,1`, soldierMovesTo31(3, 0, "1,1")],
      [`${SOLDIER} moves to 5,1`, soldierMovesTo51(2, 0, "3,1")],
      [`${SCOUT} moves to 8,0`, scoutMovesTo80From8002(1, 0, "4,0")],
      [`tf2-sandwich on ${SOLDIER}`, wins(tf2sandwichOnSoldier(0, 0))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-soldier@1,1 moves to 3,1, tf2a-scout@0,0 moves to 4,0, tf2a-scout@0,0 moves to 8,0, tf2a-scout@0,0 moves to 8,4, tf2-sandwich on tf2a-soldier@1,1",
    acts: [
      [`${SOLDIER} moves to 3,1`, soldierMovesTo31(4, 0, "1,1")],
      [`${SCOUT} moves to 4,0`, scoutMovesTo40(3, 0, "0,0")],
      [`${SCOUT} moves to 8,0`, scoutMovesTo80(2, 0, "4,0")],
      [`${SCOUT} moves to 8,4`, scoutMovesTo84From8003(1, 0, "8,0")],
      [`tf2-sandwich on ${SOLDIER}`, wins(tf2sandwichOnSoldier(0, 0))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-scout@0,0 moves to 4,0, tf2a-medic@1,2 moves to 3,2, tf2a-medic@1,2 moves to 5,2, tf2a-scout@0,0 moves to 8,0, tf2-sandwich on tf2a-medic@1,2",
    acts: [
      [`${SCOUT} moves to 4,0`, scoutMovesTo40(4, 0, "0,0")],
      [`${MEDIC} moves to 3,2`, medicMovesTo32(3, 0, "1,2")],
      [`${MEDIC} moves to 5,2`, medicMovesTo52(2, 0, "3,2")],
      [`${SCOUT} moves to 8,0`, scoutMovesTo80From8003(1, 0, "4,0")],
      [`tf2-sandwich on ${MEDIC}`, wins(tf2sandwichOnMedic(0, 0))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
];

describe("challenge513 Mind = Blown", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge513",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(SINGLE_HEAL));
        deepEqual(board.units(), [
          {
            ...standing(HEAVY_51, 0, 1100, "KnockedOutIdle"),
            knockedOut: true,
          },
          {
            ...standing(HEAVY_53, 0, 1100, "KnockedOutIdle"),
            knockedOut: true,
          },
          standing(MEDIC, 800, 800, "IdleFull"),
          standing(SCOUT, 650, 650, "IdleFull"),
          standing(SPY, 650, 650, "IdleFull"),
          standing(SOLDIER, 800, 800, "IdleFull"),
          standing(ENGINEER, 800, 800, "IdleFull"),
          standing(DEMOMAN, 800, 800, "IdleFull"),
          { ...standing(PALADIN, 0, 1080, "KnockedOutIdle"), knockedOut: true },
        ]);
        deepEqual(board.game.rack, [
          "tf2-sandwich",
          null,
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
      [...TF2_SOUNDS_MISSING],
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge513",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [MEDIC, "0,1"],
            [MEDIC, "1,2"],
            [MEDIC, "0,1"],
            [MEDIC, "1,2"],
            [MEDIC, "0,1"],
          ],
          "0,3",
        );
      },
      [...TF2_SOUNDS_MISSING],
    ));

  it("wins: the demoman walks onto the heavy's body in column 5, the scout runs onto the switch at 8,0, and the sandvich heals the train's damage", () =>
    withBoard("challenge513", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge513", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
