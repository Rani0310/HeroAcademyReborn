// Super Challenge Pack 26/30, "Whirlybird": a chieftain at 4,2 ringed by eight
// of the enemy's small crystals, and four axe throwers, with five meats and a
// weapon on the dock; destroy all eight crystals within 5 AP. See harness.ts
// for how the board is played and what each Step records, and expected.ts for
// what every challenge shares.
//
// The chieftain's spin hits all eight at once (re/README.md "The chieftain's
// spin"), but not hard enough until two of the axe throwers step onto two of
// the crystal squares in the corners (re/README.md "Crystal squares and the
// engineer's PremiumBonus"). Then each spin takes 800 off the crystal it's
// aimed at and 535 off the rest, and three of them, aimed at the three on
// 1860, break all eight. The lines differ in which two axe throwers step back
// and in which order he aims at the three; the meat and the weapon are never
// needed.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CRYSTALS_KILL,
  FIELD_LOOP,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  STEPS,
  SUPER_PACK,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const CHIEFTAIN = "chieftain@4,2";
const AXETHROWER_10 = "axethrower@1,0";
const AXETHROWER_70 = "axethrower@7,0";
const AXETHROWER_14 = "axethrower@1,4";
const AXETHROWER_74 = "axethrower@7,4";
const SMALL_CRYSTAL_33 = "SmallCrystal@3,3";
const SMALL_CRYSTAL_43 = "SmallCrystal@4,3";
const SMALL_CRYSTAL_53 = "SmallCrystal@5,3";
const SMALL_CRYSTAL_32 = "SmallCrystal@3,2";
const SMALL_CRYSTAL_52 = "SmallCrystal@5,2";
const SMALL_CRYSTAL_31 = "SmallCrystal@3,1";
const SMALL_CRYSTAL_41 = "SmallCrystal@4,1";
const SMALL_CRYSTAL_51 = "SmallCrystal@5,1";

const LAND_X = "sound/Game_Land_X.mp3";
const ORC_CHEIFTAIN_WHIRLWIND_2 = "sound/Orc_Cheiftain_Whirlwind_2.mp3";
const CRYSTAL_DAMAGE_1 = "sound/Game_Crystal_Damage_1.mp3";
const CRYSTAL_DESTROY = "sound/Game_Crystal_Destroy.mp3";

/** Who cheers when the board is won. */
const TEAM = [
  CHIEFTAIN,
  AXETHROWER_10,
  AXETHROWER_70,
  AXETHROWER_14,
  AXETHROWER_74,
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

/** axethrower@1,0 moves to 0,0. */
function axethrowerMovesTo00(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [AXETHROWER_10]: { at: [from, "0,0"] } },
      clips: { [AXETHROWER_10]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, LAND_X],
    }),
    koCount: [ko, ko],
  };
}

/** axethrower@1,4 moves to 0,4. */
function axethrowerMovesTo04(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [AXETHROWER_14]: { at: [from, "0,4"] } },
      clips: { [AXETHROWER_14]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, LAND_X],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@4,2 attacks SmallCrystal@4,3: SmallCrystal@3,3 1605 -> 1070; SmallCrystal@4,3 1860 -> 1060; SmallCrystal@5,3 1605 -> 1070; SmallCrystal@3,2 1860 -> 1325; SmallCrystal@5,2 1605 -> 1070; SmallCrystal@3,1 1605 -> 1070; SmallCrystal@4,1 1860 -> 1325; SmallCrystal@5,1 1605 -> 1070. */
function chieftainAttacksSmallCrystalFrom18601(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_43]: { hp: [1860, 1060] },
        [SMALL_CRYSTAL_53]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_32]: { hp: [1860, 1325] },
        [SMALL_CRYSTAL_52]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_31]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_41]: { hp: [1860, 1325] },
        [SMALL_CRYSTAL_51]: { hp: [1605, 1070] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_43]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_53]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_32]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_52]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_31]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_41]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_51]: ["Damaged", "Idle"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DAMAGE_1],
      flyouts: [
        `800 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `535 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `535 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@4,2 attacks SmallCrystal@3,2: SmallCrystal@3,3 1070 -> 535; SmallCrystal@4,3 1060 -> 525; SmallCrystal@5,3 1070 -> 535; SmallCrystal@3,2 1325 -> 525; SmallCrystal@5,2 1070 -> 535; SmallCrystal@3,1 1070 -> 535; SmallCrystal@4,1 1325 -> 790; SmallCrystal@5,1 1070 -> 535. */
function chieftainAttacksSmallCrystalFrom13251(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_43]: { hp: [1060, 525] },
        [SMALL_CRYSTAL_53]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_32]: { hp: [1325, 525] },
        [SMALL_CRYSTAL_52]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_31]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_41]: { hp: [1325, 790] },
        [SMALL_CRYSTAL_51]: { hp: [1070, 535] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_43]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_53]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_32]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_52]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_31]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_41]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_51]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DAMAGE_1],
      flyouts: [
        `800 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `535 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `535 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@4,2 attacks SmallCrystal@3,2: SmallCrystal@3,3 1605 -> 1070; SmallCrystal@4,3 1860 -> 1325; SmallCrystal@5,3 1605 -> 1070; SmallCrystal@3,2 1860 -> 1060; SmallCrystal@5,2 1605 -> 1070; SmallCrystal@3,1 1605 -> 1070; SmallCrystal@4,1 1860 -> 1325; SmallCrystal@5,1 1605 -> 1070. */
function chieftainAttacksSmallCrystalFrom18602(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_43]: { hp: [1860, 1325] },
        [SMALL_CRYSTAL_53]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_32]: { hp: [1860, 1060] },
        [SMALL_CRYSTAL_52]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_31]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_41]: { hp: [1860, 1325] },
        [SMALL_CRYSTAL_51]: { hp: [1605, 1070] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_43]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_53]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_32]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_52]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_31]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_41]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_51]: ["Damaged", "Idle"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DAMAGE_1],
      flyouts: [
        `800 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `535 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `535 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@4,2 attacks SmallCrystal@4,1: SmallCrystal@3,3 1070 -> 535; SmallCrystal@4,3 1325 -> 790; SmallCrystal@5,3 1070 -> 535; SmallCrystal@3,2 1060 -> 525; SmallCrystal@5,2 1070 -> 535; SmallCrystal@3,1 1070 -> 535; SmallCrystal@4,1 1325 -> 525; SmallCrystal@5,1 1070 -> 535. */
function chieftainAttacksSmallCrystalFrom13252(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_43]: { hp: [1325, 790] },
        [SMALL_CRYSTAL_53]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_32]: { hp: [1060, 525] },
        [SMALL_CRYSTAL_52]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_31]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_41]: { hp: [1325, 525] },
        [SMALL_CRYSTAL_51]: { hp: [1070, 535] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_43]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_53]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_32]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_52]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_31]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_41]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_51]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DAMAGE_1],
      flyouts: [
        `800 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `535 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `535 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** axethrower@7,0 moves to 8,0. */
function axethrowerMovesTo80(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [AXETHROWER_70]: { at: [from, "8,0"] } },
      clips: { [AXETHROWER_70]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, LAND_X],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@4,2 attacks SmallCrystal@4,1: SmallCrystal@3,3 1070 -> 535; SmallCrystal@4,3 1060 -> 525; SmallCrystal@5,3 1070 -> 535; SmallCrystal@3,2 1325 -> 790; SmallCrystal@5,2 1070 -> 535; SmallCrystal@3,1 1070 -> 535; SmallCrystal@4,1 1325 -> 525; SmallCrystal@5,1 1070 -> 535. */
function chieftainAttacksSmallCrystalFrom13253(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_43]: { hp: [1060, 525] },
        [SMALL_CRYSTAL_53]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_32]: { hp: [1325, 790] },
        [SMALL_CRYSTAL_52]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_31]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_41]: { hp: [1325, 525] },
        [SMALL_CRYSTAL_51]: { hp: [1070, 535] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_43]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_53]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_32]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_52]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_31]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_41]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_51]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DAMAGE_1],
      flyouts: [
        `800 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `535 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `535 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** axethrower@7,4 moves to 8,4. */
function axethrowerMovesTo84(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [AXETHROWER_74]: { at: [from, "8,4"] } },
      clips: { [AXETHROWER_74]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, LAND_X],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@4,2 attacks SmallCrystal@4,1: SmallCrystal@3,3 1605 -> 1070; SmallCrystal@4,3 1860 -> 1325; SmallCrystal@5,3 1605 -> 1070; SmallCrystal@3,2 1860 -> 1325; SmallCrystal@5,2 1605 -> 1070; SmallCrystal@3,1 1605 -> 1070; SmallCrystal@4,1 1860 -> 1060; SmallCrystal@5,1 1605 -> 1070. */
function chieftainAttacksSmallCrystalFrom18603(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_43]: { hp: [1860, 1325] },
        [SMALL_CRYSTAL_53]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_32]: { hp: [1860, 1325] },
        [SMALL_CRYSTAL_52]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_31]: { hp: [1605, 1070] },
        [SMALL_CRYSTAL_41]: { hp: [1860, 1060] },
        [SMALL_CRYSTAL_51]: { hp: [1605, 1070] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_43]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_53]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_32]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_52]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_31]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_41]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_51]: ["Damaged", "Idle"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DAMAGE_1],
      flyouts: [
        `800 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `535 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `535 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@4,2 attacks SmallCrystal@4,3: SmallCrystal@3,3 1070 -> 535; SmallCrystal@4,3 1325 -> 525; SmallCrystal@5,3 1070 -> 535; SmallCrystal@3,2 1325 -> 790; SmallCrystal@5,2 1070 -> 535; SmallCrystal@3,1 1070 -> 535; SmallCrystal@4,1 1060 -> 525; SmallCrystal@5,1 1070 -> 535. */
function chieftainAttacksSmallCrystalFrom13254(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_43]: { hp: [1325, 525] },
        [SMALL_CRYSTAL_53]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_32]: { hp: [1325, 790] },
        [SMALL_CRYSTAL_52]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_31]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_41]: { hp: [1060, 525] },
        [SMALL_CRYSTAL_51]: { hp: [1070, 535] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_43]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_53]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_32]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_52]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_31]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_41]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_51]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DAMAGE_1],
      flyouts: [
        `800 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `535 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `535 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@4,2 attacks SmallCrystal@4,3: SmallCrystal@3,3 1070 -> 535; SmallCrystal@4,3 1325 -> 525; SmallCrystal@5,3 1070 -> 535; SmallCrystal@3,2 1060 -> 525; SmallCrystal@5,2 1070 -> 535; SmallCrystal@3,1 1070 -> 535; SmallCrystal@4,1 1325 -> 790; SmallCrystal@5,1 1070 -> 535. */
function chieftainAttacksSmallCrystalFrom13255(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_43]: { hp: [1325, 525] },
        [SMALL_CRYSTAL_53]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_32]: { hp: [1060, 525] },
        [SMALL_CRYSTAL_52]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_31]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_41]: { hp: [1325, 790] },
        [SMALL_CRYSTAL_51]: { hp: [1070, 535] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_43]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_53]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_32]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_52]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_31]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_41]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_51]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DAMAGE_1],
      flyouts: [
        `800 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `535 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `535 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@4,2 attacks SmallCrystal@3,2: SmallCrystal@3,3 1070 -> 535; SmallCrystal@4,3 1325 -> 790; SmallCrystal@5,3 1070 -> 535; SmallCrystal@3,2 1325 -> 525; SmallCrystal@5,2 1070 -> 535; SmallCrystal@3,1 1070 -> 535; SmallCrystal@4,1 1060 -> 525; SmallCrystal@5,1 1070 -> 535. */
function chieftainAttacksSmallCrystalFrom13256(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_43]: { hp: [1325, 790] },
        [SMALL_CRYSTAL_53]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_32]: { hp: [1325, 525] },
        [SMALL_CRYSTAL_52]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_31]: { hp: [1070, 535] },
        [SMALL_CRYSTAL_41]: { hp: [1060, 525] },
        [SMALL_CRYSTAL_51]: { hp: [1070, 535] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_43]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_53]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_32]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_52]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_31]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_41]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_51]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DAMAGE_1],
      flyouts: [
        `800 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `535 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `535 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@4,2 attacks SmallCrystal@4,1: SmallCrystal@3,3 535 -> 0, knocked out; SmallCrystal@4,3 525 -> 0, knocked out; SmallCrystal@5,3 535 -> 0, knocked out; SmallCrystal@3,2 525 -> 0, knocked out; SmallCrystal@5,2 535 -> 0, knocked out; SmallCrystal@3,1 535 -> 0, knocked out; SmallCrystal@4,1 790 -> 0, knocked out; SmallCrystal@5,1 535 -> 0, knocked out. */
function chieftainAttacksSmallCrystalFrom7901(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_43]: { hp: [525, 0], knockedOut: true },
        [SMALL_CRYSTAL_53]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_32]: { hp: [525, 0], knockedOut: true },
        [SMALL_CRYSTAL_52]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_31]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_41]: { hp: [790, 0], knockedOut: true },
        [SMALL_CRYSTAL_51]: { hp: [535, 0], knockedOut: true },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_43]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_53]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_32]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_52]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_31]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_41]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_51]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DESTROY],
      flyouts: [
        `790 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `525 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `525 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko + 8],
  };
}

/** chieftain@4,2 attacks SmallCrystal@4,3: SmallCrystal@3,3 535 -> 0, knocked out; SmallCrystal@4,3 790 -> 0, knocked out; SmallCrystal@5,3 535 -> 0, knocked out; SmallCrystal@3,2 525 -> 0, knocked out; SmallCrystal@5,2 535 -> 0, knocked out; SmallCrystal@3,1 535 -> 0, knocked out; SmallCrystal@4,1 525 -> 0, knocked out; SmallCrystal@5,1 535 -> 0, knocked out. */
function chieftainAttacksSmallCrystalFrom7902(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_43]: { hp: [790, 0], knockedOut: true },
        [SMALL_CRYSTAL_53]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_32]: { hp: [525, 0], knockedOut: true },
        [SMALL_CRYSTAL_52]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_31]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_41]: { hp: [525, 0], knockedOut: true },
        [SMALL_CRYSTAL_51]: { hp: [535, 0], knockedOut: true },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_43]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_53]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_32]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_52]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_31]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_41]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_51]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DESTROY],
      flyouts: [
        `790 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `525 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `525 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko + 8],
  };
}

/** chieftain@4,2 attacks SmallCrystal@3,2: SmallCrystal@3,3 535 -> 0, knocked out; SmallCrystal@4,3 525 -> 0, knocked out; SmallCrystal@5,3 535 -> 0, knocked out; SmallCrystal@3,2 790 -> 0, knocked out; SmallCrystal@5,2 535 -> 0, knocked out; SmallCrystal@3,1 535 -> 0, knocked out; SmallCrystal@4,1 525 -> 0, knocked out; SmallCrystal@5,1 535 -> 0, knocked out. */
function chieftainAttacksSmallCrystalFrom7903(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_33]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_43]: { hp: [525, 0], knockedOut: true },
        [SMALL_CRYSTAL_53]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_32]: { hp: [790, 0], knockedOut: true },
        [SMALL_CRYSTAL_52]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_31]: { hp: [535, 0], knockedOut: true },
        [SMALL_CRYSTAL_41]: { hp: [525, 0], knockedOut: true },
        [SMALL_CRYSTAL_51]: { hp: [535, 0], knockedOut: true },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "Ability2", "IdleFull"],
        [SMALL_CRYSTAL_33]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_43]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_53]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_32]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_52]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_31]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_41]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_51]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [SELECT, PONDER, ORC_CHEIFTAIN_WHIRLWIND_2, CRYSTAL_DESTROY],
      flyouts: [
        `790 over ${SMALL_CRYSTAL_32}`,
        `535 over ${SMALL_CRYSTAL_33}`,
        `525 over ${SMALL_CRYSTAL_43}`,
        `535 over ${SMALL_CRYSTAL_53}`,
        `535 over ${SMALL_CRYSTAL_52}`,
        `535 over ${SMALL_CRYSTAL_31}`,
        `525 over ${SMALL_CRYSTAL_41}`,
        `535 over ${SMALL_CRYSTAL_51}`,
      ],
    }),
    koCount: [ko, ko + 8],
  };
}

const ENDING_1: Record<string, string> = {
  [CHIEFTAIN]: "Cheer",
  [AXETHROWER_10]: "Cheer",
  [AXETHROWER_70]: "Cheer",
  [AXETHROWER_14]: "Cheer",
  [AXETHROWER_74]: "Cheer",
  [SMALL_CRYSTAL_33]: "KnockedOut",
  [SMALL_CRYSTAL_43]: "KnockedOut",
  [SMALL_CRYSTAL_53]: "KnockedOut",
  [SMALL_CRYSTAL_32]: "KnockedOut",
  [SMALL_CRYSTAL_52]: "KnockedOut",
  [SMALL_CRYSTAL_31]: "KnockedOut",
  [SMALL_CRYSTAL_41]: "KnockedOut",
  [SMALL_CRYSTAL_51]: "KnockedOut",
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
    "challenge505",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge501", SUPER_PACK),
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
  name: "axethrower@1,0 moves to 0,0, axethrower@1,4 moves to 0,4, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,1",
  acts: [
    [`${AXETHROWER_10} moves to 0,0`, axethrowerMovesTo00(4, 0, "1,0")],
    [`${AXETHROWER_14} moves to 0,4`, axethrowerMovesTo04(3, 0, "1,4")],
    [
      `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
      chieftainAttacksSmallCrystalFrom18601(2, 0),
    ],
    [
      `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
      chieftainAttacksSmallCrystalFrom13251(1, 0),
    ],
    [
      `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
      wins(chieftainAttacksSmallCrystalFrom7901(0, 0), true),
    ],
  ],
  ending: ENDING_1,
  rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
  gaps: [],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "axethrower@1,0 moves to 0,0, axethrower@1,4 moves to 0,4, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@4,3",
    acts: [
      [`${AXETHROWER_10} moves to 0,0`, axethrowerMovesTo00(4, 0, "1,0")],
      [`${AXETHROWER_14} moves to 0,4`, axethrowerMovesTo04(3, 0, "1,4")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        chieftainAttacksSmallCrystalFrom18602(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom13252(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        wins(chieftainAttacksSmallCrystalFrom7902(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,0 moves to 0,0, axethrower@7,0 moves to 8,0, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@3,2",
    acts: [
      [`${AXETHROWER_10} moves to 0,0`, axethrowerMovesTo00(4, 0, "1,0")],
      [`${AXETHROWER_70} moves to 8,0`, axethrowerMovesTo80(3, 0, "7,0")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        chieftainAttacksSmallCrystalFrom18601(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom13253(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        wins(chieftainAttacksSmallCrystalFrom7903(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,0 moves to 0,0, axethrower@7,4 moves to 8,4, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,1",
    acts: [
      [`${AXETHROWER_10} moves to 0,0`, axethrowerMovesTo00(4, 0, "1,0")],
      [`${AXETHROWER_74} moves to 8,4`, axethrowerMovesTo84(3, 0, "7,4")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        chieftainAttacksSmallCrystalFrom18601(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        chieftainAttacksSmallCrystalFrom13251(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        wins(chieftainAttacksSmallCrystalFrom7901(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,0 moves to 0,0, axethrower@7,4 moves to 8,4, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@4,3",
    acts: [
      [`${AXETHROWER_10} moves to 0,0`, axethrowerMovesTo00(4, 0, "1,0")],
      [`${AXETHROWER_74} moves to 8,4`, axethrowerMovesTo84(3, 0, "7,4")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        chieftainAttacksSmallCrystalFrom18602(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom13252(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        wins(chieftainAttacksSmallCrystalFrom7902(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,4 moves to 0,4, axethrower@7,0 moves to 8,0, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@3,2",
    acts: [
      [`${AXETHROWER_14} moves to 0,4`, axethrowerMovesTo04(4, 0, "1,4")],
      [`${AXETHROWER_70} moves to 8,0`, axethrowerMovesTo80(3, 0, "7,0")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        chieftainAttacksSmallCrystalFrom18601(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom13253(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        wins(chieftainAttacksSmallCrystalFrom7903(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,4 moves to 0,4, axethrower@7,4 moves to 8,4, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,1",
    acts: [
      [`${AXETHROWER_14} moves to 0,4`, axethrowerMovesTo04(4, 0, "1,4")],
      [`${AXETHROWER_74} moves to 8,4`, axethrowerMovesTo84(3, 0, "7,4")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        chieftainAttacksSmallCrystalFrom18601(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        chieftainAttacksSmallCrystalFrom13251(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        wins(chieftainAttacksSmallCrystalFrom7901(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,4 moves to 0,4, axethrower@7,4 moves to 8,4, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@4,3",
    acts: [
      [`${AXETHROWER_14} moves to 0,4`, axethrowerMovesTo04(4, 0, "1,4")],
      [`${AXETHROWER_74} moves to 8,4`, axethrowerMovesTo84(3, 0, "7,4")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        chieftainAttacksSmallCrystalFrom18602(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom13252(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        wins(chieftainAttacksSmallCrystalFrom7902(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@7,0 moves to 8,0, axethrower@7,4 moves to 8,4, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@3,2",
    acts: [
      [`${AXETHROWER_70} moves to 8,0`, axethrowerMovesTo80(4, 0, "7,0")],
      [`${AXETHROWER_74} moves to 8,4`, axethrowerMovesTo84(3, 0, "7,4")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        chieftainAttacksSmallCrystalFrom18601(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom13253(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        wins(chieftainAttacksSmallCrystalFrom7903(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,0 moves to 0,0, axethrower@1,4 moves to 0,4, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@3,2",
    acts: [
      [`${AXETHROWER_10} moves to 0,0`, axethrowerMovesTo00(4, 0, "1,0")],
      [`${AXETHROWER_14} moves to 0,4`, axethrowerMovesTo04(3, 0, "1,4")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom18603(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        chieftainAttacksSmallCrystalFrom13254(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        wins(chieftainAttacksSmallCrystalFrom7903(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,0 moves to 0,0, axethrower@7,0 moves to 8,0, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@4,1",
    acts: [
      [`${AXETHROWER_10} moves to 0,0`, axethrowerMovesTo00(4, 0, "1,0")],
      [`${AXETHROWER_70} moves to 8,0`, axethrowerMovesTo80(3, 0, "7,0")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        chieftainAttacksSmallCrystalFrom18602(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        chieftainAttacksSmallCrystalFrom13255(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        wins(chieftainAttacksSmallCrystalFrom7901(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,0 moves to 0,0, axethrower@7,0 moves to 8,0, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,3",
    acts: [
      [`${AXETHROWER_10} moves to 0,0`, axethrowerMovesTo00(4, 0, "1,0")],
      [`${AXETHROWER_70} moves to 8,0`, axethrowerMovesTo80(3, 0, "7,0")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom18603(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        chieftainAttacksSmallCrystalFrom13256(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        wins(chieftainAttacksSmallCrystalFrom7902(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,0 moves to 0,0, axethrower@7,4 moves to 8,4, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@3,2",
    acts: [
      [`${AXETHROWER_10} moves to 0,0`, axethrowerMovesTo00(4, 0, "1,0")],
      [`${AXETHROWER_74} moves to 8,4`, axethrowerMovesTo84(3, 0, "7,4")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        chieftainAttacksSmallCrystalFrom18601(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom13253(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        wins(chieftainAttacksSmallCrystalFrom7903(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,4 moves to 0,4, axethrower@7,0 moves to 8,0, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,1",
    acts: [
      [`${AXETHROWER_14} moves to 0,4`, axethrowerMovesTo04(4, 0, "1,4")],
      [`${AXETHROWER_70} moves to 8,0`, axethrowerMovesTo80(3, 0, "7,0")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        chieftainAttacksSmallCrystalFrom18601(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        chieftainAttacksSmallCrystalFrom13251(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        wins(chieftainAttacksSmallCrystalFrom7901(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,4 moves to 0,4, axethrower@7,0 moves to 8,0, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@4,3",
    acts: [
      [`${AXETHROWER_14} moves to 0,4`, axethrowerMovesTo04(4, 0, "1,4")],
      [`${AXETHROWER_70} moves to 8,0`, axethrowerMovesTo80(3, 0, "7,0")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        chieftainAttacksSmallCrystalFrom18602(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom13252(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        wins(chieftainAttacksSmallCrystalFrom7902(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@1,4 moves to 0,4, axethrower@7,4 moves to 8,4, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@3,2",
    acts: [
      [`${AXETHROWER_14} moves to 0,4`, axethrowerMovesTo04(4, 0, "1,4")],
      [`${AXETHROWER_74} moves to 8,4`, axethrowerMovesTo84(3, 0, "7,4")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        chieftainAttacksSmallCrystalFrom18601(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom13253(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        wins(chieftainAttacksSmallCrystalFrom7903(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@7,0 moves to 8,0, axethrower@7,4 moves to 8,4, chieftain@4,2 attacks SmallCrystal@4,3, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,1",
    acts: [
      [`${AXETHROWER_70} moves to 8,0`, axethrowerMovesTo80(4, 0, "7,0")],
      [`${AXETHROWER_74} moves to 8,4`, axethrowerMovesTo84(3, 0, "7,4")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        chieftainAttacksSmallCrystalFrom18601(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        chieftainAttacksSmallCrystalFrom13251(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        wins(chieftainAttacksSmallCrystalFrom7901(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
  {
    name: "axethrower@7,0 moves to 8,0, axethrower@7,4 moves to 8,4, chieftain@4,2 attacks SmallCrystal@3,2, chieftain@4,2 attacks SmallCrystal@4,1, chieftain@4,2 attacks SmallCrystal@4,3",
    acts: [
      [`${AXETHROWER_70} moves to 8,0`, axethrowerMovesTo80(4, 0, "7,0")],
      [`${AXETHROWER_74} moves to 8,4`, axethrowerMovesTo84(3, 0, "7,4")],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_32}`,
        chieftainAttacksSmallCrystalFrom18602(2, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_41}`,
        chieftainAttacksSmallCrystalFrom13252(1, 0),
      ],
      [
        `${CHIEFTAIN} attacks ${SMALL_CRYSTAL_43}`,
        wins(chieftainAttacksSmallCrystalFrom7902(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["meat", "meat", "meat", "meat", "meat", "weapon"],
    gaps: [],
  },
];

describe("challenge505 Whirlybird", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge505",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(CRYSTALS_KILL));
        deepEqual(board.units(), [
          standing(CHIEFTAIN, 1000, 1000, "IdleFull"),
          standing(AXETHROWER_10, 800, 800, "IdleFull"),
          standing(AXETHROWER_70, 800, 800, "IdleFull"),
          standing(AXETHROWER_14, 800, 800, "IdleFull"),
          standing(AXETHROWER_74, 800, 800, "IdleFull"),
          standing(SMALL_CRYSTAL_33, 1605, 3000, "Idle"),
          standing(SMALL_CRYSTAL_43, 1860, 3000, "Idle"),
          standing(SMALL_CRYSTAL_53, 1605, 3000, "Idle"),
          standing(SMALL_CRYSTAL_32, 1860, 3000, "Idle"),
          standing(SMALL_CRYSTAL_52, 1605, 3000, "Idle"),
          standing(SMALL_CRYSTAL_31, 1605, 3000, "Idle"),
          standing(SMALL_CRYSTAL_41, 1860, 3000, "Idle"),
          standing(SMALL_CRYSTAL_51, 1605, 3000, "Idle"),
        ]);
        deepEqual(board.game.rack, [
          "meat",
          "meat",
          "meat",
          "meat",
          "meat",
          "weapon",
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
      "challenge505",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [CHIEFTAIN, "2,2"],
            [CHIEFTAIN, "4,2"],
            [CHIEFTAIN, "2,2"],
            [CHIEFTAIN, "4,2"],
            [CHIEFTAIN, "2,2"],
          ],
          "4,0",
        );
      },
      [],
    ));

  it("wins: two axe throwers step onto crystal squares and the chieftain's three spins break all eight", () =>
    withBoard("challenge505", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge505", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
