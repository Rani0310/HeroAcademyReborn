// Super Challenge Pack 20/30, "Hit Me, Heal Me": a paladin and four teammates
// on 40 - two grenadiers, an engineer and a gunner - with a bazooka, a paladin
// and a weapon on the dock, against three warriors, one of them in spike
// armor; heal two heroes to full within 5 AP. See harness.ts for how the board
// is played and what each Step records, and expected.ts for what every
// challenge shares.
//
// The paladin starts full, so he has to be hurt first: hitting the warrior in
// spike armor costs him 45 of his own (re/README.md "Spike armor"). Then his
// heal on one of the four teammates brings him back to full as well, and a
// second heal brings the teammate the rest of the way, 40 to 440 to 800. One
// or both of them walk into reach first. The lines differ in which teammate he
// heals, where they meet and in what order; they were picked from a fast
// replay of all 300 winning orders (see challenge508) and then played in full.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  FIELD_LOOP,
  HEAL_TWO,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  STEPS,
  SUPER_PACK,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const PALADIN = "paladin@6,2";
const GRENADIER_30 = "grenadier@3,0";
const ENGINEER = "engineer@3,4";
const GRENADIER_00 = "grenadier@0,0";
const GUNNER = "gunner@0,4";
const WARRIOR_61 = "warrior@6,1";
const WARRIOR_72 = "warrior@7,2";
const WARRIOR_63 = "warrior@6,3";

const PALADIN_MELEE = "sound/DWF_Paladin_Melee.mp3";
const DAMAGED_01 = "sound/ORC_Damaged_01.mp3";
const TELEPORT_CORE = "sound/DWF_Teleport_Core.mp3";
const PALADIN_DEPLOY = "sound/DWF_Paladin_Deploy.mp3";
const CLERIC_HEAL = "sound/Civ_Cleric_Heal.mp3";
const HEAL = "sound/Game_Heal.mp3";

/** Who cheers when the board is won. */
const TEAM = [PALADIN, GRENADIER_30, ENGINEER, GRENADIER_00, GUNNER];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [WARRIOR_61, WARRIOR_72, WARRIOR_63];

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

/** engineer@3,4 moves to 2,3. */
function engineerMovesTo23(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "2,3"] } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 attacks warrior@6,3: paladin@6,2 900 -> 855; warrior@6,3 880 -> 720. */
function paladinAttacksWarrior(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [PALADIN]: { hp: [900, 855] },
        [WARRIOR_63]: { hp: [880, 720] },
      },
      clips: {
        [PALADIN]: ["IdleActive", "Attack", "Idle"],
        [WARRIOR_63]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, PALADIN_MELEE, DAMAGED_01],
      flyouts: [`160 over ${WARRIOR_63}`, `45 over ${PALADIN}`],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 2,2. */
function paladinMovesTo22(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "2,2"] } },
      clips: { [PALADIN]: ["IdleActive", "Idle", "Deploy", "Idle"] },
      sounds: [SELECT, PONDER, TELEPORT_CORE, TELEPORT_CORE, PALADIN_DEPLOY],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals engineer@3,4: paladin@6,2 855 -> 900; engineer@3,4 40 -> 440. */
function paladinHealsEngineerFrom401(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { hp: [855, 900] }, [ENGINEER]: { hp: [40, 440] } },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [ENGINEER]: ["Idle"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+400 over ${ENGINEER}`, `+45 over ${PALADIN}`],
    }),
    koCount: [ko, ko],
  };
}

/** engineer@3,4 moves to 3,3. */
function engineerMovesTo33(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "3,3"] } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** engineer@3,4 moves to 4,2. */
function engineerMovesTo42(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "4,2"] } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals engineer@3,4: engineer@3,4 40 -> 440. */
function paladinHealsEngineerFrom402(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { hp: [40, 440] } },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [ENGINEER]: ["Idle"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+400 over ${ENGINEER}`],
    }),
    koCount: [ko, ko],
  };
}

/** engineer@3,4 moves to 3,2. */
function engineerMovesTo32(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "3,2"] } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** engineer@3,4 moves to 4,4. */
function engineerMovesTo44(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "4,4"] } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** engineer@3,4 moves to 5,3. */
function engineerMovesTo53(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "5,3"] } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 4,2. */
function paladinMovesTo42(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "4,2"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** engineer@3,4 moves to 4,3. */
function engineerMovesTo43(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "4,3"] } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 5,3. */
function paladinMovesTo531(ap: number, ko: number, from: string): Step {
  return { ...moved(PALADIN, "5,3", ap, from), koCount: [ko, ko] };
}

/** engineer@3,4 moves to 5,4. */
function engineerMovesTo54(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "5,4"] } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 5,3. */
function paladinMovesTo532(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "5,3"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 6,4. */
function paladinMovesTo641(ap: number, ko: number, from: string): Step {
  return { ...moved(PALADIN, "6,4", ap, from), koCount: [ko, ko] };
}

/** grenadier@0,0 moves to 2,0. */
function grenadierMovesTo201(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_00]: { at: [from, "2,0"] } },
      clips: { [GRENADIER_00]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals grenadier@0,0: paladin@6,2 855 -> 900; grenadier@0,0 40 -> 440. */
function paladinHealsGrenadierFrom401(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [PALADIN]: { hp: [855, 900] },
        [GRENADIER_00]: { hp: [40, 440] },
      },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [GRENADIER_00]: ["Idle"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+400 over ${GRENADIER_00}`, `+45 over ${PALADIN}`],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@3,0 moves to 3,1. */
function grenadierMovesTo31(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { at: [from, "3,1"] } },
      clips: { [GRENADIER_30]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@3,0 moves to 4,2. */
function grenadierMovesTo42(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { at: [from, "4,2"] } },
      clips: { [GRENADIER_30]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals grenadier@3,0: paladin@6,2 855 -> 900; grenadier@3,0 40 -> 440. */
function paladinHealsGrenadierFrom402(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [PALADIN]: { hp: [855, 900] },
        [GRENADIER_30]: { hp: [40, 440] },
      },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [GRENADIER_30]: ["Idle"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+400 over ${GRENADIER_30}`, `+45 over ${PALADIN}`],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@3,0 moves to 4,1. */
function grenadierMovesTo41(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { at: [from, "4,1"] } },
      clips: { [GRENADIER_30]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@3,0 moves to 5,1. */
function grenadierMovesTo51(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { at: [from, "5,1"] } },
      clips: { [GRENADIER_30]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals grenadier@3,0: grenadier@3,0 40 -> 440. */
function paladinHealsGrenadierFrom403(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { hp: [40, 440] } },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [GRENADIER_30]: ["Idle"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+400 over ${GRENADIER_30}`],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 5,1. */
function paladinMovesTo51(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "5,1"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@3,0 moves to 3,2. */
function grenadierMovesTo32(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { at: [from, "3,2"] } },
      clips: { [GRENADIER_30]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@3,0 moves to 4,0. */
function grenadierMovesTo40(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { at: [from, "4,0"] } },
      clips: { [GRENADIER_30]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@3,0 moves to 6,0. */
function grenadierMovesTo60(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { at: [from, "6,0"] } },
      clips: { [GRENADIER_30]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@3,0 moves to 5,0. */
function grenadierMovesTo50(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { at: [from, "5,0"] } },
      clips: { [GRENADIER_30]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 5,2. */
function paladinMovesTo52(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "5,2"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** gunner@0,4 moves to 1,3. */
function gunnerMovesTo13(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GUNNER]: { at: [from, "1,3"] } },
      clips: { [GUNNER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals gunner@0,4: paladin@6,2 855 -> 900; gunner@0,4 40 -> 440. */
function paladinHealsGunnerFrom40(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { hp: [855, 900] }, [GUNNER]: { hp: [40, 440] } },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [GUNNER]: ["Idle"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+400 over ${GUNNER}`, `+45 over ${PALADIN}`],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 0,2. */
function paladinMovesTo02(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "0,2"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 2,0. */
function paladinMovesTo20(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "2,0"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 2,3. */
function paladinMovesTo23(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "2,3"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 3,1. */
function paladinMovesTo31(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "3,1"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 3,3. */
function paladinMovesTo33(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "3,3"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 4,3. */
function paladinMovesTo43(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "4,3"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 6,4. */
function paladinMovesTo642(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "6,4"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 5,4. */
function paladinMovesTo54(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "5,4"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@3,0 moves to 5,2. */
function grenadierMovesTo52(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { at: [from, "5,2"] } },
      clips: { [GRENADIER_30]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 4,1. */
function paladinMovesTo41(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "4,1"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 6,0. */
function paladinMovesTo60(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "6,0"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 4,0. */
function paladinMovesTo40(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "4,0"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** engineer@3,4 moves to 2,4. */
function engineerMovesTo24(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "2,4"] } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** engineer@3,4 moves to 5,2. */
function engineerMovesTo52(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "5,2"] } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** engineer@3,4 moves to 6,4. */
function engineerMovesTo64(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "6,4"] } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@0,0 moves to 0,2. */
function grenadierMovesTo02(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_00]: { at: [from, "0,2"] } },
      clips: { [GRENADIER_00]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@3,0 moves to 2,0. */
function grenadierMovesTo202(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { at: [from, "2,0"] } },
      clips: { [GRENADIER_30]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** gunner@0,4 moves to 2,4. */
function gunnerMovesTo24(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GUNNER]: { at: [from, "2,4"] } },
      clips: { [GUNNER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 1,1. */
function paladinMovesTo11(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "1,1"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 2,4. */
function paladinMovesTo24(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "2,4"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 3,2. */
function paladinMovesTo32(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "3,2"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 4,4. */
function paladinMovesTo44(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "4,4"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 5,0. */
function paladinMovesTo50(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "5,0"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@0,0 moves to 1,1. */
function grenadierMovesTo11(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_00]: { at: [from, "1,1"] } },
      clips: { [GRENADIER_00]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@3,0 moves to 2,1. */
function grenadierMovesTo21(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { at: [from, "2,1"] } },
      clips: { [GRENADIER_30]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** gunner@0,4 moves to 0,2. */
function gunnerMovesTo02(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [GUNNER]: { at: [from, "0,2"] } },
      clips: { [GUNNER]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 1,3. */
function paladinMovesTo13(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "1,3"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 moves to 2,1. */
function paladinMovesTo21(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { at: [from, "2,1"] } },
      clips: { [PALADIN]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals engineer@3,4: engineer@3,4 440 -> 800. */
function paladinHealsEngineerFrom4401(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { hp: [440, 800] } },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [ENGINEER]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+360 over ${ENGINEER}`],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals engineer@3,4: paladin@6,2 855 -> 900; engineer@3,4 440 -> 800. */
function paladinHealsEngineerFrom4402(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PALADIN]: { hp: [855, 900] }, [ENGINEER]: { hp: [440, 800] } },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [ENGINEER]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+360 over ${ENGINEER}`, `+45 over ${PALADIN}`],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals grenadier@0,0: grenadier@0,0 440 -> 800. */
function paladinHealsGrenadierFrom4401(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_00]: { hp: [440, 800] } },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [GRENADIER_00]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+360 over ${GRENADIER_00}`],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals grenadier@3,0: grenadier@3,0 440 -> 800. */
function paladinHealsGrenadierFrom4402(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_30]: { hp: [440, 800] } },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [GRENADIER_30]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+360 over ${GRENADIER_30}`],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals grenadier@3,0: paladin@6,2 855 -> 900; grenadier@3,0 440 -> 800. */
function paladinHealsGrenadierFrom4403(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [PALADIN]: { hp: [855, 900] },
        [GRENADIER_30]: { hp: [440, 800] },
      },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [GRENADIER_30]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+360 over ${GRENADIER_30}`, `+45 over ${PALADIN}`],
    }),
    koCount: [ko, ko],
  };
}

/** paladin@6,2 heals gunner@0,4: gunner@0,4 440 -> 800. */
function paladinHealsGunnerFrom440(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [GUNNER]: { hp: [440, 800] } },
      clips: {
        [PALADIN]: ["IdleActive", "Ability", "IdleFull"],
        [GUNNER]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+360 over ${GUNNER}`],
    }),
    koCount: [ko, ko],
  };
}

const ENDING_1: Record<string, string> = {
  [PALADIN]: "Cheer",
  [GRENADIER_30]: "Cheer",
  [ENGINEER]: "Cheer",
  [GRENADIER_00]: "Cheer",
  [GUNNER]: "Cheer",
  [WARRIOR_61]: "Defeated",
  [WARRIOR_72]: "Defeated",
  [WARRIOR_63]: "Defeated",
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
    "challenge517",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge522", SUPER_PACK),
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
  name: "engineer@3,4 moves to 2,3, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
  acts: [
    [`${ENGINEER} moves to 2,3`, engineerMovesTo23(4, 0, "3,4")],
    [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
    [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
    [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
    [`${PALADIN} heals ${ENGINEER}`, wins(paladinHealsEngineerFrom4401(0, 0))],
  ],
  ending: ENDING_1,
  rack: ["bazooka", "paladin", "weapon", null, null, null],
  gaps: [],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "engineer@3,4 moves to 3,3, engineer@3,4 moves to 4,2, paladin@6,2 heals engineer@3,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 3,3`, engineerMovesTo33(4, 0, "3,4")],
      [`${ENGINEER} moves to 4,2`, engineerMovesTo42(3, 0, "3,3")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom402(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 3,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 3,2`, engineerMovesTo32(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,4, engineer@3,4 moves to 5,3, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,4`, engineerMovesTo44(4, 0, "3,4")],
      [`${ENGINEER} moves to 5,3`, engineerMovesTo53(3, 0, "4,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(2, 0)],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 3,3, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 4,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 3,3`, engineerMovesTo33(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 4,2`, paladinMovesTo42(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,3, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 4,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,3`, engineerMovesTo43(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 4,2`, paladinMovesTo42(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,3, paladin@6,2 moves to 5,3, paladin@6,2 heals engineer@3,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,3`, engineerMovesTo43(4, 0, "3,4")],
      [`${PALADIN} moves to 5,3`, paladinMovesTo531(3, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom402(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 4,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,4`, engineerMovesTo44(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 4,2`, paladinMovesTo42(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,4, paladin@6,2 moves to 5,3, paladin@6,2 heals engineer@3,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,4`, engineerMovesTo44(4, 0, "3,4")],
      [`${PALADIN} moves to 5,3`, paladinMovesTo531(3, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom402(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 5,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 5,4`, engineerMovesTo54(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,3`, paladinMovesTo532(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 5,4, paladin@6,2 moves to 6,4, paladin@6,2 heals engineer@3,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 5,4`, engineerMovesTo54(4, 0, "3,4")],
      [`${PALADIN} moves to 6,4`, paladinMovesTo641(3, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom402(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@0,0 moves to 2,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals grenadier@0,0, paladin@6,2 heals grenadier@0,0",
    acts: [
      [`${GRENADIER_00} moves to 2,0`, grenadierMovesTo201(4, 0, "0,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_00}`, paladinHealsGrenadierFrom401(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_00}`,
        wins(paladinHealsGrenadierFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 3,1, grenadier@3,0 moves to 4,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 3,1`, grenadierMovesTo31(4, 0, "3,0")],
      [`${GRENADIER_30} moves to 4,2`, grenadierMovesTo42(3, 0, "3,1")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(2, 0)],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 4,1, grenadier@3,0 moves to 5,1, paladin@6,2 heals grenadier@3,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 4,1`, grenadierMovesTo41(4, 0, "3,0")],
      [`${GRENADIER_30} moves to 5,1`, grenadierMovesTo51(3, 0, "4,1")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom403(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4403(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 3,1, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,1, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 3,1`, grenadierMovesTo31(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,1`, paladinMovesTo51(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 3,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 3,2`, grenadierMovesTo32(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 4,0, grenadier@3,0 moves to 6,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 4,0`, grenadierMovesTo40(4, 0, "3,0")],
      [`${GRENADIER_30} moves to 6,0`, grenadierMovesTo60(3, 0, "4,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(2, 0)],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 4,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,1, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 4,0`, grenadierMovesTo40(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,1`, paladinMovesTo51(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 4,1, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,1, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 4,1`, grenadierMovesTo41(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,1`, paladinMovesTo51(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 5,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 5,0`, grenadierMovesTo50(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,2`, paladinMovesTo52(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "gunner@0,4 moves to 1,3, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals gunner@0,4, paladin@6,2 heals gunner@0,4",
    acts: [
      [`${GUNNER} moves to 1,3`, gunnerMovesTo13(4, 0, "0,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${GUNNER}`, paladinHealsGunnerFrom40(1, 0)],
      [`${PALADIN} heals ${GUNNER}`, wins(paladinHealsGunnerFrom440(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 0,2, paladin@6,2 heals gunner@0,4, paladin@6,2 heals gunner@0,4",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 0,2`, paladinMovesTo02(2, 0, "2,2")],
      [`${PALADIN} heals ${GUNNER}`, paladinHealsGunnerFrom40(1, 0)],
      [`${PALADIN} heals ${GUNNER}`, wins(paladinHealsGunnerFrom440(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 2,0, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 2,0`, paladinMovesTo20(2, 0, "2,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 2,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 2,3`, paladinMovesTo23(2, 0, "2,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 3,1, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 3,1`, paladinMovesTo31(2, 0, "2,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 3,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 3,3`, paladinMovesTo33(2, 0, "2,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 4,2, paladin@6,2 moves to 4,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 4,2`, paladinMovesTo42(3, 0, "6,2")],
      [`${PALADIN} moves to 4,3`, paladinMovesTo43(2, 0, "4,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 6,4, paladin@6,2 moves to 5,4, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 6,4`, paladinMovesTo642(3, 0, "6,2")],
      [`${PALADIN} moves to 5,4`, paladinMovesTo54(2, 0, "6,4")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 3,1, grenadier@3,0 moves to 5,1, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 3,1`, grenadierMovesTo31(4, 0, "3,0")],
      [`${GRENADIER_30} moves to 5,1`, grenadierMovesTo51(3, 0, "3,1")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(2, 0)],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 4,1, grenadier@3,0 moves to 5,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 4,1`, grenadierMovesTo41(4, 0, "3,0")],
      [`${GRENADIER_30} moves to 5,2`, grenadierMovesTo52(3, 0, "4,1")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(2, 0)],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,1, paladin@6,2 moves to 4,1, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 5,1`, paladinMovesTo51(3, 0, "6,2")],
      [`${PALADIN} moves to 4,1`, paladinMovesTo41(2, 0, "5,1")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 6,0, paladin@6,2 moves to 4,0, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 6,0`, paladinMovesTo60(3, 0, "6,2")],
      [`${PALADIN} moves to 4,0`, paladinMovesTo40(2, 0, "6,0")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 2,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 2,4`, engineerMovesTo24(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,3, engineer@3,4 moves to 5,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,3`, engineerMovesTo43(4, 0, "3,4")],
      [`${ENGINEER} moves to 5,2`, engineerMovesTo52(3, 0, "4,3")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(2, 0)],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 3,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 4,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 3,2`, engineerMovesTo32(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 4,2`, paladinMovesTo42(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 3,3, engineer@3,4 moves to 5,3, paladin@6,2 heals engineer@3,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 3,3`, engineerMovesTo33(4, 0, "3,4")],
      [`${ENGINEER} moves to 5,3`, engineerMovesTo53(3, 0, "3,3")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom402(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 3,3, paladin@6,2 moves to 5,3, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 3,3`, engineerMovesTo33(4, 0, "3,4")],
      [`${PALADIN} moves to 5,3`, paladinMovesTo531(3, 0, "6,2")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(2, 0)],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,3, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,3`, engineerMovesTo43(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,2`, paladinMovesTo52(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,4, engineer@3,4 moves to 6,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,4`, engineerMovesTo44(4, 0, "3,4")],
      [`${ENGINEER} moves to 6,4`, engineerMovesTo64(3, 0, "4,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(2, 0)],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,4`, engineerMovesTo44(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,3`, paladinMovesTo532(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,4, paladin@6,2 moves to 6,4, paladin@6,2 heals engineer@3,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,4`, engineerMovesTo44(4, 0, "3,4")],
      [`${PALADIN} moves to 6,4`, paladinMovesTo641(3, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom402(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 5,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 6,4, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 5,4`, engineerMovesTo54(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 6,4`, paladinMovesTo642(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@0,0 moves to 0,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals grenadier@0,0, paladin@6,2 heals grenadier@0,0",
    acts: [
      [`${GRENADIER_00} moves to 0,2`, grenadierMovesTo02(4, 0, "0,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_00}`, paladinHealsGrenadierFrom401(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_00}`,
        wins(paladinHealsGrenadierFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 2,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 2,0`, grenadierMovesTo202(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 3,2, grenadier@3,0 moves to 4,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 3,2`, grenadierMovesTo32(4, 0, "3,0")],
      [`${GRENADIER_30} moves to 4,2`, grenadierMovesTo42(3, 0, "3,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom403(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4403(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 3,1, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 3,1`, grenadierMovesTo31(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 3,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 4,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 3,2`, grenadierMovesTo32(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 4,2`, paladinMovesTo42(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 5,0, grenadier@3,0 moves to 6,0, paladin@6,2 heals grenadier@3,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 5,0`, grenadierMovesTo50(4, 0, "3,0")],
      [`${GRENADIER_30} moves to 6,0`, grenadierMovesTo60(3, 0, "5,0")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom403(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4403(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 4,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 6,0, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 4,0`, grenadierMovesTo40(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 6,0`, paladinMovesTo60(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 4,1, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 4,1`, grenadierMovesTo41(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,2`, paladinMovesTo52(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 5,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 6,0, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 5,0`, grenadierMovesTo50(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 6,0`, paladinMovesTo60(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "gunner@0,4 moves to 2,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals gunner@0,4, paladin@6,2 heals gunner@0,4",
    acts: [
      [`${GUNNER} moves to 2,4`, gunnerMovesTo24(4, 0, "0,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${GUNNER}`, paladinHealsGunnerFrom40(1, 0)],
      [`${PALADIN} heals ${GUNNER}`, wins(paladinHealsGunnerFrom440(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 1,1, paladin@6,2 heals grenadier@0,0, paladin@6,2 heals grenadier@0,0",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 1,1`, paladinMovesTo11(2, 0, "2,2")],
      [`${PALADIN} heals ${GRENADIER_00}`, paladinHealsGrenadierFrom401(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_00}`,
        wins(paladinHealsGrenadierFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 2,0, paladin@6,2 heals grenadier@0,0, paladin@6,2 heals grenadier@0,0",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 2,0`, paladinMovesTo20(2, 0, "2,2")],
      [`${PALADIN} heals ${GRENADIER_00}`, paladinHealsGrenadierFrom401(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_00}`,
        wins(paladinHealsGrenadierFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 2,4, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 2,4`, paladinMovesTo24(2, 0, "2,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 3,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 3,2`, paladinMovesTo32(2, 0, "2,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 4,2, paladin@6,2 moves to 4,4, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 4,2`, paladinMovesTo42(3, 0, "6,2")],
      [`${PALADIN} moves to 4,4`, paladinMovesTo44(2, 0, "4,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,4, engineer@3,4 moves to 4,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,4`, engineerMovesTo44(4, 0, "3,4")],
      [`${ENGINEER} moves to 4,2`, engineerMovesTo42(3, 0, "4,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(2, 0)],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,2, paladin@6,2 moves to 5,0, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 5,2`, paladinMovesTo52(3, 0, "6,2")],
      [`${PALADIN} moves to 5,0`, paladinMovesTo50(2, 0, "5,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 5,4, engineer@3,4 moves to 5,2, paladin@6,2 heals engineer@3,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 5,4`, engineerMovesTo54(4, 0, "3,4")],
      [`${ENGINEER} moves to 5,2`, engineerMovesTo52(3, 0, "5,4")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom402(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 3,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 3,2`, engineerMovesTo32(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,2`, paladinMovesTo52(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 3,3, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 3,3`, engineerMovesTo33(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 3,3, paladin@6,2 moves to 5,3, paladin@6,2 heals engineer@3,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 3,3`, engineerMovesTo33(4, 0, "3,4")],
      [`${PALADIN} moves to 5,3`, paladinMovesTo531(3, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom402(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,3, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,3`, engineerMovesTo43(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,3`, paladinMovesTo532(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 5,4, engineer@3,4 moves to 6,4, paladin@6,2 heals engineer@3,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 5,4`, engineerMovesTo54(4, 0, "3,4")],
      [`${ENGINEER} moves to 6,4`, engineerMovesTo64(3, 0, "5,4")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom402(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 4,4, paladin@6,2 moves to 6,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 4,4`, engineerMovesTo44(4, 0, "3,4")],
      [`${PALADIN} moves to 6,4`, paladinMovesTo641(3, 0, "6,2")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(2, 0)],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 5,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 5,4`, engineerMovesTo54(4, 0, "3,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,2`, paladinMovesTo52(2, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "engineer@3,4 moves to 5,4, paladin@6,2 moves to 5,3, paladin@6,2 heals engineer@3,4, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${ENGINEER} moves to 5,4`, engineerMovesTo54(4, 0, "3,4")],
      [`${PALADIN} moves to 5,3`, paladinMovesTo531(3, 0, "6,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom402(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@0,0 moves to 1,1, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals grenadier@0,0, paladin@6,2 heals grenadier@0,0",
    acts: [
      [`${GRENADIER_00} moves to 1,1`, grenadierMovesTo11(4, 0, "0,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_00}`, paladinHealsGrenadierFrom401(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_00}`,
        wins(paladinHealsGrenadierFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 2,1, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 2,1`, grenadierMovesTo21(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 3,1, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 4,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 3,1`, grenadierMovesTo31(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 4,2`, paladinMovesTo42(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 3,2, grenadier@3,0 moves to 5,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 3,2`, grenadierMovesTo32(4, 0, "3,0")],
      [`${GRENADIER_30} moves to 5,2`, grenadierMovesTo52(3, 0, "3,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom403(2, 0)],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4403(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 3,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 3,2`, grenadierMovesTo32(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,2`, paladinMovesTo52(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 4,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 4,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 4,0`, grenadierMovesTo40(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 4,2`, paladinMovesTo42(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 4,1, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 4,2, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 4,1`, grenadierMovesTo41(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 4,2`, paladinMovesTo42(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "grenadier@3,0 moves to 5,0, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 5,1, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${GRENADIER_30} moves to 5,0`, grenadierMovesTo50(4, 0, "3,0")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 5,1`, paladinMovesTo51(2, 0, "6,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "gunner@0,4 moves to 0,2, paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 heals gunner@0,4, paladin@6,2 heals gunner@0,4",
    acts: [
      [`${GUNNER} moves to 0,2`, gunnerMovesTo02(4, 0, "0,4")],
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(3, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(2, 0, "6,2")],
      [`${PALADIN} heals ${GUNNER}`, paladinHealsGunnerFrom40(1, 0)],
      [`${PALADIN} heals ${GUNNER}`, wins(paladinHealsGunnerFrom440(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 0,2, paladin@6,2 heals grenadier@0,0, paladin@6,2 heals grenadier@0,0",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 0,2`, paladinMovesTo02(2, 0, "2,2")],
      [`${PALADIN} heals ${GRENADIER_00}`, paladinHealsGrenadierFrom401(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_00}`,
        wins(paladinHealsGrenadierFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 1,3, paladin@6,2 heals gunner@0,4, paladin@6,2 heals gunner@0,4",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 1,3`, paladinMovesTo13(2, 0, "2,2")],
      [`${PALADIN} heals ${GUNNER}`, paladinHealsGunnerFrom40(1, 0)],
      [`${PALADIN} heals ${GUNNER}`, wins(paladinHealsGunnerFrom440(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 2,1, paladin@6,2 heals grenadier@3,0, paladin@6,2 heals grenadier@3,0",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 2,1`, paladinMovesTo21(2, 0, "2,2")],
      [`${PALADIN} heals ${GRENADIER_30}`, paladinHealsGrenadierFrom402(1, 0)],
      [
        `${PALADIN} heals ${GRENADIER_30}`,
        wins(paladinHealsGrenadierFrom4402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 2,2, paladin@6,2 moves to 2,4, paladin@6,2 heals gunner@0,4, paladin@6,2 heals gunner@0,4",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 2,2`, paladinMovesTo22(3, 0, "6,2")],
      [`${PALADIN} moves to 2,4`, paladinMovesTo24(2, 0, "2,2")],
      [`${PALADIN} heals ${GUNNER}`, paladinHealsGunnerFrom40(1, 0)],
      [`${PALADIN} heals ${GUNNER}`, wins(paladinHealsGunnerFrom440(0, 0))],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
  {
    name: "paladin@6,2 attacks warrior@6,3, paladin@6,2 moves to 4,2, paladin@6,2 moves to 3,2, paladin@6,2 heals engineer@3,4, paladin@6,2 heals engineer@3,4",
    acts: [
      [`${PALADIN} attacks ${WARRIOR_63}`, paladinAttacksWarrior(4, 0)],
      [`${PALADIN} moves to 4,2`, paladinMovesTo42(3, 0, "6,2")],
      [`${PALADIN} moves to 3,2`, paladinMovesTo32(2, 0, "4,2")],
      [`${PALADIN} heals ${ENGINEER}`, paladinHealsEngineerFrom401(1, 0)],
      [
        `${PALADIN} heals ${ENGINEER}`,
        wins(paladinHealsEngineerFrom4401(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["bazooka", "paladin", "weapon", null, null, null],
    gaps: [],
  },
];

describe("challenge517 Hit Me, Heal Me", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge517",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(HEAL_TWO));
        deepEqual(board.units(), [
          standing(PALADIN, 900, 900, "IdleFull"),
          standing(GRENADIER_30, 40, 800, "IdleWeak"),
          standing(ENGINEER, 40, 800, "IdleWeak"),
          standing(GRENADIER_00, 40, 800, "IdleWeak"),
          standing(GUNNER, 40, 800, "IdleWeak"),
          standing(WARRIOR_61, 800, 800, "IdleFull"),
          standing(WARRIOR_72, 800, 800, "IdleFull"),
          standing(WARRIOR_63, 880, 880, "IdleFull"),
        ]);
        deepEqual(board.game.rack, [
          "bazooka",
          "paladin",
          "weapon",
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
      "challenge517",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [GRENADIER_30, "1,0"],
            [GRENADIER_30, "3,0"],
            [GRENADIER_30, "1,0"],
            [GRENADIER_30, "3,0"],
            [GRENADIER_30, "1,0"],
          ],
          "2,0",
          { [GRENADIER_30]: "IdleWeak" },
        );
      },
      [],
    ));

  it("wins: the engineer steps up, the paladin hits the spiked warrior, walks over and heals the engineer twice", () =>
    withBoard("challenge517", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge517", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
