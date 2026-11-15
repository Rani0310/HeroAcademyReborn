// Super Challenge Pack 17/30, "Rocket's Red Glare": five bazookas between your
// two crystals, with two typhoons, a weapon, two shatters and meat on the
// dock, against seven wounded warriors in front of the enemy's two crystals;
// knock out all seven within 5 AP. See harness.ts for how the board is played
// and what each Step records, and expected.ts for what every challenge shares.
//
// Two bazooka shots knock out the warriors at 2,2 and 3,4, their blasts
// wearing down the ones beside them. The typhoon sweeps the rest - and the two
// bodies - towards the enemy's crystals at 7,1 and 7,3 (re/README.md "The
// typhoon: a cast's push, and its sweep"), and a shatter on each crystal hits
// everything beside it for a third of its 600 (re/README.md "Where dock items
// can be played"), knocking out the five left. Any of the five bazookas can
// fire the first shot; the typhoon can come after both shots, cast anywhere in
// columns 0 to 4, or between them, cast in column 4. Two tests cast it from
// every one of those squares in turn. The lines were picked from a fast replay
// of all 550 winning orders (see challenge508) and then played in full; a
// typhoon, the weapon and the meat are never needed.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  SUPER_PACK,
  TEAM_KILL,
  WHEEL,
  cantCelebrate,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const BAZOOKA_10 = "bazooka@1,0";
const BAZOOKA_01 = "bazooka@0,1";
const BAZOOKA_02 = "bazooka@0,2";
const BAZOOKA_03 = "bazooka@0,3";
const BAZOOKA_14 = "bazooka@1,4";
const WARRIOR_22 = "warrior@2,2";
const WARRIOR_31 = "warrior@3,1";
const WARRIOR_33 = "warrior@3,3";
const WARRIOR_34 = "warrior@3,4";
const WARRIOR_42 = "warrior@4,2";
const WARRIOR_50 = "warrior@5,0";
const WARRIOR_53 = "warrior@5,3";
const CRYSTAL_11 = "Crystal@1,1";
const CRYSTAL_13 = "Crystal@1,3";
const CRYSTAL_71 = "Crystal@7,1";
const CRYSTAL_73 = "Crystal@7,3";

const BAZOOKA_FIRE = "sound/DWF_Bazooka_Fire.mp3";
const DAMAGED_01 = "sound/ORC_Damaged_01.mp3";
const BAZOOKA_EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
const WARRIOR_KO = "sound/ORC_Warrior_KO.mp3";
const HORN_PICKUP = "sound/ORC_Horn_Pickup.mp3";
const HORN_DEPLOY = "sound/ORC_Horn_Deploy.mp3";
const ITEM_PICKUP_DRILL = "sound/DWF_Item_Pickup_Drill.mp3";
const ITEM_DRILL = "sound/DWF_Item_Drill.mp3";
const CRYSTAL_DAMAGE_1 = "sound/Game_Crystal_Damage_1.mp3";

/** The dock as the board starts. */
const RACK = ["typhoon", "typhoon", "weapon", "shatter", "shatter", "meat"];

/** Who cheers when the board is won. */
const TEAM = [
  BAZOOKA_10,
  BAZOOKA_01,
  BAZOOKA_02,
  BAZOOKA_03,
  BAZOOKA_14,
  CRYSTAL_11,
  CRYSTAL_13,
];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [CRYSTAL_71, CRYSTAL_73];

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

/** bazooka@0,1 attacks warrior@2,2: warrior@2,2 200 -> 0, knocked out; warrior@3,1 200 -> 140, to 4,0; warrior@3,3 200 -> 140, to 4,4. */
function bazookaAttacksWarriorFrom2001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_22]: { hp: [200, 0], knockedOut: true },
        [WARRIOR_31]: { hp: [200, 140], at: ["3,1", "4,0"] },
        [WARRIOR_33]: { hp: [200, 140], at: ["3,3", "4,4"] },
      },
      clips: {
        [BAZOOKA_01]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_22]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_31]: ["DamagedMagic", "IdleWeak"],
        [WARRIOR_33]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        WARRIOR_KO,
      ],
      flyouts: [
        `200 over ${WARRIOR_22}`,
        `60 over ${WARRIOR_31}`,
        `60 over ${WARRIOR_33}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** bazooka@1,4 attacks warrior@3,4: warrior@3,3 140 -> 80, to 5,4; warrior@3,4 200 -> 0, knocked out. */
function bazookaAttacksWarriorFrom2002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_33]: { hp: [140, 80], at: ["4,4", "5,4"] },
        [WARRIOR_34]: { hp: [200, 0], knockedOut: true },
      },
      clips: {
        [BAZOOKA_14]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_33]: ["DamagedMagic", "IdleWeak"],
        [WARRIOR_34]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        WARRIOR_KO,
      ],
      flyouts: [`200 over ${WARRIOR_34}`, `60 over ${WARRIOR_33}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** typhoon at 0,0: warrior@2,2 to 4,2; warrior@3,1 to 6,0; warrior@3,3 to 7,4; warrior@3,4 to 5,4; warrior@4,2 to 6,2; warrior@5,0 to 7,0; warrior@5,3 to 6,3. */
function typhoonAtAny1(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_22]: { at: ["2,2", "4,2"] },
        [WARRIOR_31]: { at: ["4,0", "6,0"] },
        [WARRIOR_33]: { at: ["5,4", "7,4"] },
        [WARRIOR_34]: { at: ["3,4", "5,4"] },
        [WARRIOR_42]: { at: ["4,2", "6,2"] },
        [WARRIOR_50]: { at: ["5,0", "7,0"] },
        [WARRIOR_53]: { at: ["5,3", "6,3"] },
      },
      clips: {
        [WARRIOR_22]: ["KnockedOutIdle", "KnockedOutIdle"],
        [WARRIOR_31]: ["Damaged", "IdleWeak"],
        [WARRIOR_33]: ["Damaged", "IdleWeak"],
        [WARRIOR_34]: ["KnockedOutIdle", "KnockedOutIdle"],
        [WARRIOR_42]: ["Damaged", "IdleWeak"],
        [WARRIOR_50]: ["Damaged", "IdleWeak"],
        [WARRIOR_53]: ["Damaged", "IdleWeak"],
      },
      sounds: [HORN_PICKUP, HORN_DEPLOY, DAMAGED_01],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on Crystal@7,1: warrior@3,1 140 -> 0, knocked out; warrior@4,2 320 -> 160; warrior@5,0 160 -> 0, knocked out; Crystal@7,1 9000 -> 8400. */
function shatterOnCrystalFrom90001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_31]: { hp: [140, 0], knockedOut: true },
        [WARRIOR_42]: { hp: [320, 160] },
        [WARRIOR_50]: { hp: [160, 0], knockedOut: true },
        [CRYSTAL_71]: { hp: [9000, 8400] },
      },
      clips: {
        [WARRIOR_31]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_42]: ["DamagedUpgrade", "IdleWeak"],
        [WARRIOR_50]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_71]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        WARRIOR_KO,
        WARRIOR_KO,
      ],
      flyouts: [
        `140 over ${WARRIOR_31}`,
        `160 over ${WARRIOR_42}`,
        `160 over ${WARRIOR_50}`,
        `600 over ${CRYSTAL_71}`,
      ],
    }),
    koCount: [ko, ko + 2],
  };
}

/** bazooka@1,0 attacks warrior@2,2: warrior@2,2 200 -> 0, knocked out; warrior@3,1 200 -> 140, to 4,0; warrior@3,3 200 -> 140, to 4,4. */
function bazookaAttacksWarriorFrom2003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_22]: { hp: [200, 0], knockedOut: true },
        [WARRIOR_31]: { hp: [200, 140], at: ["3,1", "4,0"] },
        [WARRIOR_33]: { hp: [200, 140], at: ["3,3", "4,4"] },
      },
      clips: {
        [BAZOOKA_10]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_22]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_31]: ["DamagedMagic", "IdleWeak"],
        [WARRIOR_33]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        WARRIOR_KO,
      ],
      flyouts: [
        `200 over ${WARRIOR_22}`,
        `60 over ${WARRIOR_31}`,
        `60 over ${WARRIOR_33}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** typhoon at 3,1: warrior@2,2 to 1,2; warrior@3,1 to 6,0; warrior@3,3 to 7,4; warrior@3,4 to 5,4; warrior@4,2 to 6,2; warrior@5,0 to 7,0; warrior@5,3 to 6,3. */
function typhoonAtAny2(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_22]: { at: ["2,2", "1,2"] },
        [WARRIOR_31]: { at: ["4,0", "6,0"] },
        [WARRIOR_33]: { at: ["5,4", "7,4"] },
        [WARRIOR_34]: { at: ["3,4", "5,4"] },
        [WARRIOR_42]: { at: ["4,2", "6,2"] },
        [WARRIOR_50]: { at: ["5,0", "7,0"] },
        [WARRIOR_53]: { at: ["5,3", "6,3"] },
      },
      clips: {
        [WARRIOR_22]: ["KnockedOutIdle", "KnockedOutIdle"],
        [WARRIOR_31]: ["Damaged", "IdleWeak"],
        [WARRIOR_33]: ["Damaged", "IdleWeak"],
        [WARRIOR_34]: ["KnockedOutIdle", "KnockedOutIdle"],
        [WARRIOR_42]: ["Damaged", "IdleWeak"],
        [WARRIOR_50]: ["Damaged", "IdleWeak"],
        [WARRIOR_53]: ["Damaged", "IdleWeak"],
      },
      sounds: [HORN_PICKUP, HORN_DEPLOY, DAMAGED_01, DAMAGED_01],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on Crystal@7,3: warrior@3,3 80 -> 0, knocked out; warrior@4,2 320 -> 160; warrior@5,3 160 -> 0, knocked out; Crystal@7,3 9000 -> 8400. */
function shatterOnCrystalFrom90002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_33]: { hp: [80, 0], knockedOut: true },
        [WARRIOR_42]: { hp: [320, 160] },
        [WARRIOR_53]: { hp: [160, 0], knockedOut: true },
        [CRYSTAL_73]: { hp: [9000, 8400] },
      },
      clips: {
        [WARRIOR_33]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_42]: ["DamagedUpgrade", "IdleWeak"],
        [WARRIOR_53]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_73]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        WARRIOR_KO,
        WARRIOR_KO,
      ],
      flyouts: [
        `80 over ${WARRIOR_33}`,
        `160 over ${WARRIOR_42}`,
        `160 over ${WARRIOR_53}`,
        `600 over ${CRYSTAL_73}`,
      ],
    }),
    koCount: [ko, ko + 2],
  };
}

/** typhoon at 4,0: warrior@2,2 to 1,2; warrior@3,1 to 6,0; warrior@3,3 to 6,4; warrior@3,4 to 2,4; warrior@4,2 to 6,2; warrior@5,0 to 7,0; warrior@5,3 to 6,3. */
function typhoonAtAny3(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_22]: { at: ["2,2", "1,2"] },
        [WARRIOR_31]: { at: ["4,0", "6,0"] },
        [WARRIOR_33]: { at: ["4,4", "6,4"] },
        [WARRIOR_34]: { at: ["3,4", "2,4"] },
        [WARRIOR_42]: { at: ["4,2", "6,2"] },
        [WARRIOR_50]: { at: ["5,0", "7,0"] },
        [WARRIOR_53]: { at: ["5,3", "6,3"] },
      },
      clips: {
        [WARRIOR_22]: ["KnockedOutIdle", "KnockedOutIdle"],
        [WARRIOR_31]: ["Damaged", "IdleWeak"],
        [WARRIOR_33]: ["Damaged", "IdleWeak"],
        [WARRIOR_34]: ["Damaged", "IdleWeak"],
        [WARRIOR_42]: ["Damaged", "IdleWeak"],
        [WARRIOR_50]: ["Damaged", "IdleWeak"],
        [WARRIOR_53]: ["Damaged", "IdleWeak"],
      },
      sounds: [HORN_PICKUP, HORN_DEPLOY, DAMAGED_01],
    }),
    koCount: [ko, ko],
  };
}

/** bazooka@0,3 attacks warrior@3,4: warrior@3,4 200 -> 0, knocked out. */
function bazookaAttacksWarriorFrom2004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [WARRIOR_34]: { hp: [200, 0], knockedOut: true } },
      clips: {
        [BAZOOKA_03]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_34]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        WARRIOR_KO,
      ],
      flyouts: [`200 over ${WARRIOR_34}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** bazooka@1,4 attacks warrior@3,4: warrior@3,4 200 -> 0, knocked out. */
function bazookaAttacksWarriorFrom2005(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [WARRIOR_34]: { hp: [200, 0], knockedOut: true } },
      clips: {
        [BAZOOKA_14]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_34]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        WARRIOR_KO,
      ],
      flyouts: [`200 over ${WARRIOR_34}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** shatter on Crystal@7,3: warrior@3,3 140 -> 0, knocked out; warrior@4,2 320 -> 160; warrior@5,3 160 -> 0, knocked out; Crystal@7,3 9000 -> 8400. */
function shatterOnCrystalFrom90003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_33]: { hp: [140, 0], knockedOut: true },
        [WARRIOR_42]: { hp: [320, 160] },
        [WARRIOR_53]: { hp: [160, 0], knockedOut: true },
        [CRYSTAL_73]: { hp: [9000, 8400] },
      },
      clips: {
        [WARRIOR_33]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_42]: ["DamagedUpgrade", "IdleWeak"],
        [WARRIOR_53]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_73]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        WARRIOR_KO,
        WARRIOR_KO,
      ],
      flyouts: [
        `140 over ${WARRIOR_33}`,
        `160 over ${WARRIOR_42}`,
        `160 over ${WARRIOR_53}`,
        `600 over ${CRYSTAL_73}`,
      ],
    }),
    koCount: [ko, ko + 2],
  };
}

/** bazooka@0,3 attacks warrior@2,2: warrior@2,2 200 -> 0, knocked out; warrior@3,1 200 -> 140, to 4,0; warrior@3,3 200 -> 140, to 4,4. */
function bazookaAttacksWarriorFrom2006(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_22]: { hp: [200, 0], knockedOut: true },
        [WARRIOR_31]: { hp: [200, 140], at: ["3,1", "4,0"] },
        [WARRIOR_33]: { hp: [200, 140], at: ["3,3", "4,4"] },
      },
      clips: {
        [BAZOOKA_03]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_22]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_31]: ["DamagedMagic", "IdleWeak"],
        [WARRIOR_33]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        WARRIOR_KO,
      ],
      flyouts: [
        `200 over ${WARRIOR_22}`,
        `60 over ${WARRIOR_31}`,
        `60 over ${WARRIOR_33}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** bazooka@1,4 attacks warrior@2,2: warrior@2,2 200 -> 0, knocked out; warrior@3,1 200 -> 140, to 4,0; warrior@3,3 200 -> 140, to 4,4. */
function bazookaAttacksWarriorFrom2007(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_22]: { hp: [200, 0], knockedOut: true },
        [WARRIOR_31]: { hp: [200, 140], at: ["3,1", "4,0"] },
        [WARRIOR_33]: { hp: [200, 140], at: ["3,3", "4,4"] },
      },
      clips: {
        [BAZOOKA_14]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_22]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_31]: ["DamagedMagic", "IdleWeak"],
        [WARRIOR_33]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        WARRIOR_KO,
      ],
      flyouts: [
        `200 over ${WARRIOR_22}`,
        `60 over ${WARRIOR_31}`,
        `60 over ${WARRIOR_33}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** typhoon at 4,0: warrior@2,2 to 1,2; warrior@3,1 to 6,0; warrior@3,3 to 7,4; warrior@3,4 to 2,4; warrior@4,2 to 6,2; warrior@5,0 to 7,0; warrior@5,3 to 6,3. */
function typhoonAtAny4(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_22]: { at: ["2,2", "1,2"] },
        [WARRIOR_31]: { at: ["4,0", "6,0"] },
        [WARRIOR_33]: { at: ["5,4", "7,4"] },
        [WARRIOR_34]: { at: ["3,4", "2,4"] },
        [WARRIOR_42]: { at: ["4,2", "6,2"] },
        [WARRIOR_50]: { at: ["5,0", "7,0"] },
        [WARRIOR_53]: { at: ["5,3", "6,3"] },
      },
      clips: {
        [WARRIOR_22]: ["KnockedOutIdle", "KnockedOutIdle"],
        [WARRIOR_31]: ["Damaged", "IdleWeak"],
        [WARRIOR_33]: ["Damaged", "IdleWeak"],
        [WARRIOR_34]: ["KnockedOutIdle", "KnockedOutIdle"],
        [WARRIOR_42]: ["Damaged", "IdleWeak"],
        [WARRIOR_50]: ["Damaged", "IdleWeak"],
        [WARRIOR_53]: ["Damaged", "IdleWeak"],
      },
      sounds: [HORN_PICKUP, HORN_DEPLOY, DAMAGED_01],
    }),
    koCount: [ko, ko],
  };
}

/** bazooka@0,2 attacks warrior@2,2: warrior@2,2 200 -> 0, knocked out; warrior@3,1 200 -> 140, to 4,0; warrior@3,3 200 -> 140, to 4,4. */
function bazookaAttacksWarriorFrom2008(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_22]: { hp: [200, 0], knockedOut: true },
        [WARRIOR_31]: { hp: [200, 140], at: ["3,1", "4,0"] },
        [WARRIOR_33]: { hp: [200, 140], at: ["3,3", "4,4"] },
      },
      clips: {
        [BAZOOKA_02]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_22]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_31]: ["DamagedMagic", "IdleWeak"],
        [WARRIOR_33]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        WARRIOR_KO,
      ],
      flyouts: [
        `200 over ${WARRIOR_22}`,
        `60 over ${WARRIOR_31}`,
        `60 over ${WARRIOR_33}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** shatter on Crystal@7,3: warrior@3,3 140 -> 0, knocked out; warrior@4,2 160 -> 0, knocked out; warrior@5,3 160 -> 0, knocked out; Crystal@7,3 9000 -> 8400. */
function shatterOnCrystalFrom90004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_33]: { hp: [140, 0], knockedOut: true },
        [WARRIOR_42]: { hp: [160, 0], knockedOut: true },
        [WARRIOR_53]: { hp: [160, 0], knockedOut: true },
        [CRYSTAL_73]: { hp: [9000, 8400] },
      },
      clips: {
        [WARRIOR_33]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_42]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_53]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_73]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        WARRIOR_KO,
        WARRIOR_KO,
        WARRIOR_KO,
      ],
      flyouts: [
        `140 over ${WARRIOR_33}`,
        `160 over ${WARRIOR_42}`,
        `160 over ${WARRIOR_53}`,
        `600 over ${CRYSTAL_73}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on Crystal@7,1: warrior@3,1 140 -> 0, knocked out; warrior@4,2 160 -> 0, knocked out; warrior@5,0 160 -> 0, knocked out; Crystal@7,1 9000 -> 8400. */
function shatterOnCrystalFrom90005(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_31]: { hp: [140, 0], knockedOut: true },
        [WARRIOR_42]: { hp: [160, 0], knockedOut: true },
        [WARRIOR_50]: { hp: [160, 0], knockedOut: true },
        [CRYSTAL_71]: { hp: [9000, 8400] },
      },
      clips: {
        [WARRIOR_31]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_42]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_50]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_71]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        WARRIOR_KO,
        WARRIOR_KO,
        WARRIOR_KO,
      ],
      flyouts: [
        `140 over ${WARRIOR_31}`,
        `160 over ${WARRIOR_42}`,
        `160 over ${WARRIOR_50}`,
        `600 over ${CRYSTAL_71}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** typhoon at 1,1: warrior@2,2 to 4,2; warrior@3,1 to 6,0; warrior@3,3 to 7,4; warrior@3,4 to 5,4; warrior@4,2 to 6,2; warrior@5,0 to 7,0; warrior@5,3 to 6,3. */
function typhoonAtAny5(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_22]: { at: ["2,2", "4,2"] },
        [WARRIOR_31]: { at: ["4,0", "6,0"] },
        [WARRIOR_33]: { at: ["5,4", "7,4"] },
        [WARRIOR_34]: { at: ["3,4", "5,4"] },
        [WARRIOR_42]: { at: ["4,2", "6,2"] },
        [WARRIOR_50]: { at: ["5,0", "7,0"] },
        [WARRIOR_53]: { at: ["5,3", "6,3"] },
      },
      clips: {
        [WARRIOR_22]: ["KnockedOutIdle", "KnockedOutIdle"],
        [WARRIOR_31]: ["Damaged", "IdleWeak"],
        [WARRIOR_33]: ["Damaged", "IdleWeak"],
        [WARRIOR_34]: ["KnockedOutIdle", "KnockedOutIdle"],
        [WARRIOR_42]: ["Damaged", "IdleWeak"],
        [WARRIOR_50]: ["Damaged", "IdleWeak"],
        [WARRIOR_53]: ["Damaged", "IdleWeak"],
      },
      sounds: [HORN_PICKUP, HORN_DEPLOY, DAMAGED_01, DAMAGED_01],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on Crystal@7,3: warrior@3,3 80 -> 0, knocked out; warrior@4,2 160 -> 0, knocked out; warrior@5,3 160 -> 0, knocked out; Crystal@7,3 9000 -> 8400. */
function shatterOnCrystalFrom90006(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_33]: { hp: [80, 0], knockedOut: true },
        [WARRIOR_42]: { hp: [160, 0], knockedOut: true },
        [WARRIOR_53]: { hp: [160, 0], knockedOut: true },
        [CRYSTAL_73]: { hp: [9000, 8400] },
      },
      clips: {
        [WARRIOR_33]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_42]: ["KnockedOut", "KnockedOutIdle"],
        [WARRIOR_53]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_73]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        WARRIOR_KO,
        WARRIOR_KO,
        WARRIOR_KO,
      ],
      flyouts: [
        `80 over ${WARRIOR_33}`,
        `160 over ${WARRIOR_42}`,
        `160 over ${WARRIOR_53}`,
        `600 over ${CRYSTAL_73}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

const ENDING_1: Record<string, string> = {
  [BAZOOKA_10]: "Cheer",
  [BAZOOKA_01]: "Cheer",
  [BAZOOKA_02]: "Cheer",
  [BAZOOKA_03]: "Cheer",
  [BAZOOKA_14]: "Cheer",
  [WARRIOR_22]: "KnockedOutIdle",
  [WARRIOR_31]: "KnockedOutIdle",
  [WARRIOR_33]: "KnockedOutIdle",
  [WARRIOR_34]: "KnockedOutIdle",
  [WARRIOR_42]: "KnockedOutIdle",
  [WARRIOR_50]: "KnockedOutIdle",
  [WARRIOR_53]: "KnockedOutIdle",
  [CRYSTAL_11]: "Cheer",
  [CRYSTAL_13]: "Cheer",
  [CRYSTAL_71]: "Defeated",
  [CRYSTAL_73]: "Defeated",
};

/**
 * The typhoon after both bazookas' shots, by the column it's cast in - any
 * square of a column does the same. Columns 1 and 2 push as column 0 does,
 * but play one more of the flinches' damage sounds (the sound set's minimum
 * gap holds off any that land too close together, and how close they land
 * goes by the column). Further right it wins nothing.
 */
const SWEEPS_AFTER_BOTH: [column: number, swept: Step][] = [
  [0, typhoonAtAny1(2, 2)],
  [1, typhoonAtAny5(2, 2)],
  [2, typhoonAtAny5(2, 2)],
  [3, typhoonAtAny2(2, 2)],
  [4, typhoonAtAny4(2, 2)],
];

/** The wheel taking a typhoon back: everything it pushed goes back where it was. */
function typhoonTakenBack(swept: Step): Step {
  return {
    ...step(swept.ap[1], {
      units: Object.fromEntries(
        Object.entries(swept.units).map(([unit, { at }]) => [
          unit,
          { at: [at![1], at![0]] as [string, string] },
        ]),
      ),
      sounds: [WHEEL],
    }),
    ap: [swept.ap[1], swept.ap[0]],
    koCount: swept.koCount,
  };
}

/** Casts the typhoon on each square of `column`, checks it, and takes it back with the wheel. */
async function sweepsFromColumn(
  board: Board,
  column: number,
  swept: Step,
): Promise<void> {
  for (const row of [0, 1, 2, 3, 4]) {
    deepEqual(await board.act(`typhoon at ${column},${row}`), swept);
    deepEqual(await board.wheel(), typhoonTakenBack(swept));
    deepEqual(board.game.rack, RACK);
  }
}

/** However it was won: what the dock has left, and the ending. */
async function endsInWin(
  board: Board,
  ending: Record<string, string>,
  rack: (string | null)[],
): Promise<void> {
  deepEqual(board.game.rack, rack);
  await endsInVictory(
    board,
    "challenge520",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge504", SUPER_PACK),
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
  name: "bazooka@0,1 attacks warrior@2,2, bazooka@1,4 attacks warrior@3,4, typhoon at 0,0, shatter on Crystal@7,1, shatter on Crystal@7,3",
  acts: [
    [
      `${BAZOOKA_01} attacks ${WARRIOR_22}`,
      bazookaAttacksWarriorFrom2001(4, 0),
    ],
    [
      `${BAZOOKA_14} attacks ${WARRIOR_34}`,
      bazookaAttacksWarriorFrom2002(3, 1),
    ],
    [`typhoon at 0,0`, typhoonAtAny1(2, 2)],
    [`shatter on ${CRYSTAL_71}`, shatterOnCrystalFrom90001(1, 2)],
    [`shatter on ${CRYSTAL_73}`, wins(shatterOnCrystalFrom90006(0, 4))],
  ],
  ending: ENDING_1,
  rack: [null, "typhoon", "weapon", null, null, "meat"],
  gaps: [
    ...cantCelebrate([CRYSTAL_11, CRYSTAL_13], "Cheer"),
    ...cantCelebrate([CRYSTAL_71, CRYSTAL_73], "Defeated"),
  ],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "bazooka@1,0 attacks warrior@2,2, bazooka@1,4 attacks warrior@3,4, typhoon at 3,1, shatter on Crystal@7,3, shatter on Crystal@7,1",
    acts: [
      [
        `${BAZOOKA_10} attacks ${WARRIOR_22}`,
        bazookaAttacksWarriorFrom2003(4, 0),
      ],
      [
        `${BAZOOKA_14} attacks ${WARRIOR_34}`,
        bazookaAttacksWarriorFrom2002(3, 1),
      ],
      [`typhoon at 3,1`, typhoonAtAny2(2, 2)],
      [`shatter on ${CRYSTAL_73}`, shatterOnCrystalFrom90002(1, 2)],
      [`shatter on ${CRYSTAL_71}`, wins(shatterOnCrystalFrom90005(0, 4))],
    ],
    ending: ENDING_1,
    rack: [null, "typhoon", "weapon", null, null, "meat"],
    gaps: [
      ...cantCelebrate([CRYSTAL_11, CRYSTAL_13], "Cheer"),
      ...cantCelebrate([CRYSTAL_71, CRYSTAL_73], "Defeated"),
    ],
  },
  {
    name: "bazooka@0,1 attacks warrior@2,2, typhoon at 4,0, bazooka@0,3 attacks warrior@3,4, shatter on Crystal@7,1, shatter on Crystal@7,3",
    acts: [
      [
        `${BAZOOKA_01} attacks ${WARRIOR_22}`,
        bazookaAttacksWarriorFrom2001(4, 0),
      ],
      [`typhoon at 4,0`, typhoonAtAny3(3, 1)],
      [
        `${BAZOOKA_03} attacks ${WARRIOR_34}`,
        bazookaAttacksWarriorFrom2004(2, 1),
      ],
      [`shatter on ${CRYSTAL_71}`, shatterOnCrystalFrom90001(1, 2)],
      [`shatter on ${CRYSTAL_73}`, wins(shatterOnCrystalFrom90004(0, 4))],
    ],
    ending: ENDING_1,
    rack: [null, "typhoon", "weapon", null, null, "meat"],
    gaps: [
      ...cantCelebrate([CRYSTAL_11, CRYSTAL_13], "Cheer"),
      ...cantCelebrate([CRYSTAL_71, CRYSTAL_73], "Defeated"),
    ],
  },
  {
    name: "bazooka@0,1 attacks warrior@2,2, typhoon at 4,1, bazooka@1,4 attacks warrior@3,4, shatter on Crystal@7,3, shatter on Crystal@7,1",
    acts: [
      [
        `${BAZOOKA_01} attacks ${WARRIOR_22}`,
        bazookaAttacksWarriorFrom2001(4, 0),
      ],
      [`typhoon at 4,1`, typhoonAtAny3(3, 1)],
      [
        `${BAZOOKA_14} attacks ${WARRIOR_34}`,
        bazookaAttacksWarriorFrom2005(2, 1),
      ],
      [`shatter on ${CRYSTAL_73}`, shatterOnCrystalFrom90003(1, 2)],
      [`shatter on ${CRYSTAL_71}`, wins(shatterOnCrystalFrom90005(0, 4))],
    ],
    ending: ENDING_1,
    rack: [null, "typhoon", "weapon", null, null, "meat"],
    gaps: [
      ...cantCelebrate([CRYSTAL_11, CRYSTAL_13], "Cheer"),
      ...cantCelebrate([CRYSTAL_71, CRYSTAL_73], "Defeated"),
    ],
  },
  {
    name: "bazooka@0,3 attacks warrior@2,2, bazooka@1,4 attacks warrior@3,4, typhoon at 3,0, shatter on Crystal@7,1, shatter on Crystal@7,3",
    acts: [
      [
        `${BAZOOKA_03} attacks ${WARRIOR_22}`,
        bazookaAttacksWarriorFrom2006(4, 0),
      ],
      [
        `${BAZOOKA_14} attacks ${WARRIOR_34}`,
        bazookaAttacksWarriorFrom2002(3, 1),
      ],
      [`typhoon at 3,0`, typhoonAtAny2(2, 2)],
      [`shatter on ${CRYSTAL_71}`, shatterOnCrystalFrom90001(1, 2)],
      [`shatter on ${CRYSTAL_73}`, wins(shatterOnCrystalFrom90006(0, 4))],
    ],
    ending: ENDING_1,
    rack: [null, "typhoon", "weapon", null, null, "meat"],
    gaps: [
      ...cantCelebrate([CRYSTAL_11, CRYSTAL_13], "Cheer"),
      ...cantCelebrate([CRYSTAL_71, CRYSTAL_73], "Defeated"),
    ],
  },
  {
    name: "bazooka@1,4 attacks warrior@2,2, bazooka@1,4 attacks warrior@3,4, typhoon at 4,0, shatter on Crystal@7,1, shatter on Crystal@7,3",
    acts: [
      [
        `${BAZOOKA_14} attacks ${WARRIOR_22}`,
        bazookaAttacksWarriorFrom2007(4, 0),
      ],
      [
        `${BAZOOKA_14} attacks ${WARRIOR_34}`,
        bazookaAttacksWarriorFrom2002(3, 1),
      ],
      [`typhoon at 4,0`, typhoonAtAny4(2, 2)],
      [`shatter on ${CRYSTAL_71}`, shatterOnCrystalFrom90001(1, 2)],
      [`shatter on ${CRYSTAL_73}`, wins(shatterOnCrystalFrom90006(0, 4))],
    ],
    ending: ENDING_1,
    rack: [null, "typhoon", "weapon", null, null, "meat"],
    gaps: [
      ...cantCelebrate([CRYSTAL_11, CRYSTAL_13], "Cheer"),
      ...cantCelebrate([CRYSTAL_71, CRYSTAL_73], "Defeated"),
    ],
  },
  {
    name: "bazooka@0,2 attacks warrior@2,2, bazooka@1,4 attacks warrior@3,4, typhoon at 0,1, shatter on Crystal@7,3, shatter on Crystal@7,1",
    acts: [
      [
        `${BAZOOKA_02} attacks ${WARRIOR_22}`,
        bazookaAttacksWarriorFrom2008(4, 0),
      ],
      [
        `${BAZOOKA_14} attacks ${WARRIOR_34}`,
        bazookaAttacksWarriorFrom2002(3, 1),
      ],
      [`typhoon at 0,1`, typhoonAtAny1(2, 2)],
      [`shatter on ${CRYSTAL_73}`, shatterOnCrystalFrom90002(1, 2)],
      [`shatter on ${CRYSTAL_71}`, wins(shatterOnCrystalFrom90005(0, 4))],
    ],
    ending: ENDING_1,
    rack: [null, "typhoon", "weapon", null, null, "meat"],
    gaps: [
      ...cantCelebrate([CRYSTAL_11, CRYSTAL_13], "Cheer"),
      ...cantCelebrate([CRYSTAL_71, CRYSTAL_73], "Defeated"),
    ],
  },
  {
    name: "bazooka@0,1 attacks warrior@2,2, typhoon at 4,4, shatter on Crystal@7,1, shatter on Crystal@7,3, bazooka@0,3 attacks warrior@3,4",
    acts: [
      [
        `${BAZOOKA_01} attacks ${WARRIOR_22}`,
        bazookaAttacksWarriorFrom2001(4, 0),
      ],
      [`typhoon at 4,4`, typhoonAtAny3(3, 1)],
      [`shatter on ${CRYSTAL_71}`, shatterOnCrystalFrom90001(2, 1)],
      [`shatter on ${CRYSTAL_73}`, shatterOnCrystalFrom90004(1, 3)],
      [
        `${BAZOOKA_03} attacks ${WARRIOR_34}`,
        wins(bazookaAttacksWarriorFrom2004(0, 6)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "typhoon", "weapon", null, null, "meat"],
    gaps: [
      ...cantCelebrate([CRYSTAL_11, CRYSTAL_13], "Cheer"),
      ...cantCelebrate([CRYSTAL_71, CRYSTAL_73], "Defeated"),
    ],
  },
  {
    name: "bazooka@0,1 attacks warrior@2,2, bazooka@1,4 attacks warrior@3,4, typhoon at 4,1, shatter on Crystal@7,3, shatter on Crystal@7,1",
    acts: [
      [
        `${BAZOOKA_01} attacks ${WARRIOR_22}`,
        bazookaAttacksWarriorFrom2001(4, 0),
      ],
      [
        `${BAZOOKA_14} attacks ${WARRIOR_34}`,
        bazookaAttacksWarriorFrom2002(3, 1),
      ],
      [`typhoon at 4,1`, typhoonAtAny4(2, 2)],
      [`shatter on ${CRYSTAL_73}`, shatterOnCrystalFrom90002(1, 2)],
      [`shatter on ${CRYSTAL_71}`, wins(shatterOnCrystalFrom90005(0, 4))],
    ],
    ending: ENDING_1,
    rack: [null, "typhoon", "weapon", null, null, "meat"],
    gaps: [
      ...cantCelebrate([CRYSTAL_11, CRYSTAL_13], "Cheer"),
      ...cantCelebrate([CRYSTAL_71, CRYSTAL_73], "Defeated"),
    ],
  },
  {
    name: "bazooka@0,1 attacks warrior@2,2, typhoon at 4,0, shatter on Crystal@7,3, shatter on Crystal@7,1, bazooka@1,4 attacks warrior@3,4",
    acts: [
      [
        `${BAZOOKA_01} attacks ${WARRIOR_22}`,
        bazookaAttacksWarriorFrom2001(4, 0),
      ],
      [`typhoon at 4,0`, typhoonAtAny3(3, 1)],
      [`shatter on ${CRYSTAL_73}`, shatterOnCrystalFrom90003(2, 1)],
      [`shatter on ${CRYSTAL_71}`, shatterOnCrystalFrom90005(1, 3)],
      [
        `${BAZOOKA_14} attacks ${WARRIOR_34}`,
        wins(bazookaAttacksWarriorFrom2005(0, 6)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "typhoon", "weapon", null, null, "meat"],
    gaps: [
      ...cantCelebrate([CRYSTAL_11, CRYSTAL_13], "Cheer"),
      ...cantCelebrate([CRYSTAL_71, CRYSTAL_73], "Defeated"),
    ],
  },
  {
    name: "bazooka@0,1 attacks warrior@2,2, bazooka@1,4 attacks warrior@3,4, typhoon at 1,1, shatter on Crystal@7,1, shatter on Crystal@7,3",
    acts: [
      [
        `${BAZOOKA_01} attacks ${WARRIOR_22}`,
        bazookaAttacksWarriorFrom2001(4, 0),
      ],
      [
        `${BAZOOKA_14} attacks ${WARRIOR_34}`,
        bazookaAttacksWarriorFrom2002(3, 1),
      ],
      [`typhoon at 1,1`, typhoonAtAny5(2, 2)],
      [`shatter on ${CRYSTAL_71}`, shatterOnCrystalFrom90001(1, 2)],
      [`shatter on ${CRYSTAL_73}`, wins(shatterOnCrystalFrom90006(0, 4))],
    ],
    ending: ENDING_1,
    rack: [null, "typhoon", "weapon", null, null, "meat"],
    gaps: [
      ...cantCelebrate([CRYSTAL_11, CRYSTAL_13], "Cheer"),
      ...cantCelebrate([CRYSTAL_71, CRYSTAL_73], "Defeated"),
    ],
  },
];

describe("challenge520 Rocket's Red Glare", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge520",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(BAZOOKA_10, 650, 650, "IdleFull"),
          standing(BAZOOKA_01, 650, 650, "IdleFull"),
          standing(BAZOOKA_02, 650, 650, "IdleFull"),
          standing(BAZOOKA_03, 650, 650, "IdleFull"),
          standing(BAZOOKA_14, 650, 650, "IdleFull"),
          standing(WARRIOR_22, 200, 800, "IdleWeak"),
          standing(WARRIOR_31, 200, 800, "IdleWeak"),
          standing(WARRIOR_33, 200, 800, "IdleWeak"),
          standing(WARRIOR_34, 200, 800, "IdleWeak"),
          standing(WARRIOR_42, 320, 800, "IdleWeak"),
          standing(WARRIOR_50, 160, 800, "IdleWeak"),
          standing(WARRIOR_53, 160, 800, "IdleWeak"),
          standing(CRYSTAL_11, 9000, 9000, "IdleFull"),
          standing(CRYSTAL_13, 9000, 9000, "IdleFull"),
          standing(CRYSTAL_71, 9000, 9000, "IdleFull"),
          standing(CRYSTAL_73, 9000, 9000, "IdleFull"),
        ]);
        deepEqual(board.game.rack, [
          "typhoon",
          "typhoon",
          "weapon",
          "shatter",
          "shatter",
          "meat",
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
      "challenge520",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [BAZOOKA_10, "0,0"],
            [BAZOOKA_10, "1,0"],
            [BAZOOKA_10, "0,0"],
            [BAZOOKA_10, "1,0"],
            [BAZOOKA_10, "0,0"],
          ],
          "1,2",
        );
      },
      [],
    ));

  it("wins: the bazookas knock out two warriors, the typhoon sweeps the rest up to the enemy's crystals, and a shatter on each finishes them", () =>
    withBoard("challenge520", (board) => plays(board, MAIN), MAIN.gaps));

  it("after both bazookas' shots, the typhoon does the same from every square of a column, and the wheel takes it back", () =>
    withBoard("challenge520", async (board) => {
      await board.tapNote();
      for (const [action, expected] of MAIN.acts.slice(0, 2)) {
        deepEqual(await board.act(action), expected, action);
      }
      for (const [column, swept] of SWEEPS_AFTER_BOTH) {
        await sweepsFromColumn(board, column, swept);
      }
    }));

  it("after the first shot alone, the typhoon does the same from every square of column 4, and the wheel takes it back", () =>
    withBoard("challenge520", async (board) => {
      await board.tapNote();
      const [action, expected] = MAIN.acts[0];
      deepEqual(await board.act(action), expected, action);
      await sweepsFromColumn(board, 4, typhoonAtAny3(3, 1));
    }));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge520", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
