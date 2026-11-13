// Super Challenge Pack 13/30, "Traitors": two TF2 scouts with sandviches and a
// grenadier, with a shatter, a bazooka, an engineer, a TF2 engineer, a paladin
// and a gunner on the dock, against a gunner in a resist helm, two TF2 spies
// and the enemy's medium crystal, with their TF2 engineer and heavy knocked
// out at 0,2 and 2,2; knock out the gunner and both spies within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every challenge shares.
//
// The grenadier's grenades at the gunner splash onto the two spies and the
// crystal behind him. The shatter on the crystal hits all three, and its whole
// blast takes the crystal squares' bonus (re/README.md "Crystal squares and
// the engineer's PremiumBonus"). The TF2 engineer, deployed onto the body at
// 0,2 and walked on onto the heavy's at 2,2, one of those squares, wins back
// the action point for each (re/README.md "The TF2 stomp's action point"); his
// upgrade on the grenadier (re/README.md "The TF2 engineer's upgrade") saves a
// grenade, and the scouts can run onto the other two squares, at 2,0 and 2,4.
// Three grenades or four, and the shatter, knock all three out. The lines are
// those orders in every arrangement that plays out differently, picked from a
// fast replay of all 706 winning orders (see challenge508) and then played in
// full.
//
// The engineer deployed at 0,2 takes the body's label there,
// tf2a-engineer@0,2, so the Step that deploys him only shows the body going.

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
  STEPS,
  SUPER_PACK,
  TEAM_KILL,
  TF2_SOUNDS_MISSING,
  cantCelebrate,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  spyDeathsUnheard,
  standing,
  step,
  winning,
} from "./expected.js";

const SCOUT_84 = "tf2a-scout@8,4";
const SCOUT_80 = "tf2a-scout@8,0";
const GRENADIER = "grenadier@4,2";
const GUNNER = "gunner@6,2";
const SPY_71 = "tf2a-spy@7,1";
const SPY_73 = "tf2a-spy@7,3";
const ENGINEER = "tf2a-engineer@0,2";
const HEAVY = "tf2a-heavy@2,2";
const MEDIUM_CRYSTAL = "MediumCrystal@7,2";

const GRENADIER_ATTACK_THROW_REV1 = "sound/DWF_Grenadier_Attack_Throw_rev1.mp3";
const DAMAGED_01 = "sound/DWF_Damaged_01.mp3";
const DAMAGE_1 = "sound/TF2_Damage_1.mp3";
const CRYSTAL_DAMAGE_1 = "sound/Game_Crystal_Damage_1.mp3";
const BAZOOKA_EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
const PICKUP_CHARACTER_TILE_GENERIC =
  "sound/Game_Pickup_CharacterTile_Generic.mp3";
const DEPLOY_ENGINEER = "sound/TF2_Deploy_Engineer.mp3";
const KO_PLAYER_STOMP = "sound/KO_Player_Stomp.mp3";
const LAND_X = "sound/Game_Land_X.mp3";
const KO_PLAYER_VANISH = "sound/KO_Player_Vanish.mp3";
const ITEM_PICKUP_DRILL = "sound/DWF_Item_Pickup_Drill.mp3";
const ITEM_DRILL = "sound/DWF_Item_Drill.mp3";
const GUNNER_KO = "sound/DWF_Gunner_KO.mp3";
const ENGINEER_BUILD = "sound/TF2_Engineer_Build.mp3";

/** Who cheers when the board is won. */
const TEAM = [SCOUT_84, SCOUT_80, GRENADIER, ENGINEER];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [MEDIUM_CRYSTAL];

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

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 820 -> 660; tf2a-spy@7,1 650 -> 550; tf2a-spy@7,3 650 -> 550; MediumCrystal@7,2 4500 -> 4400. */
function grenadierAttacksGunnerFrom8201(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 660] },
        [SPY_71]: { hp: [650, 550] },
        [SPY_73]: { hp: [650, 550] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 4400] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `100 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 500; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4400 -> 4300. */
function grenadierAttacksGunnerFrom6601(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 500] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4400, 4300] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `100 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 500 -> 340; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4300 -> 4200. */
function grenadierAttacksGunnerFrom5001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 340] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4300, 4200] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `100 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 340 -> 180; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 4200 -> 4100. */
function grenadierAttacksGunnerFrom3401(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 180] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4200, 4100] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `100 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-engineer at 0,2: tf2a-engineer@0,2 gone. */
function tf2aengineerAt02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { removed: true } },
      clips: { [ENGINEER]: ["Deploy", "IdleFull"] },
      sounds: [PICKUP_CHARACTER_TILE_GENERIC, DEPLOY_ENGINEER, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-engineer@0,2 moves to 2,2: tf2a-heavy@2,2 gone. */
function engineerMovesTo22(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "2,2"] }, [HEAVY]: { removed: true } },
      clips: {
        [HEAVY]: ["Death"],
        [ENGINEER]: ["IdleActive", "Move", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        STEPS,
        LAND_X,
        KO_PLAYER_VANISH,
        KO_PLAYER_STOMP,
      ],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-scout@8,4 moves to 2,4. */
function scoutMovesTo24(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [SCOUT_84]: { at: [from, "2,4"] } },
      clips: { [SCOUT_84]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, STEPS, LAND_X],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 340 -> 40; tf2a-spy@7,1 350 -> 50; tf2a-spy@7,3 350 -> 50; MediumCrystal@7,2 4200 -> 3300. */
function shatterOnMediumCrystalFrom42001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 40] },
        [SPY_71]: { hp: [350, 50] },
        [SPY_73]: { hp: [350, 50] },
        [MEDIUM_CRYSTAL]: { hp: [4200, 3300] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 660 -> 580; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4400 -> 4200. */
function grenadierAttacksMediumCrystalFrom44001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 580] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4400, 4200] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `200 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 580 -> 420; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4200 -> 4100. */
function grenadierAttacksGunnerFrom5801(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [580, 420] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4200, 4100] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `100 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 420 -> 120; tf2a-spy@7,1 350 -> 50; tf2a-spy@7,3 350 -> 50; MediumCrystal@7,2 4100 -> 3200. */
function shatterOnMediumCrystalFrom41001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 120] },
        [SPY_71]: { hp: [350, 50] },
        [SPY_73]: { hp: [350, 50] },
        [MEDIUM_CRYSTAL]: { hp: [4100, 3200] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-scout@8,0 moves to 2,0. */
function scoutMovesTo20(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [SCOUT_80]: { at: [from, "2,0"] } },
      clips: { [SCOUT_80]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, STEPS, LAND_X],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 500; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4400 -> 4150. */
function grenadierAttacksGunnerFrom6602(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 500] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4400, 4150] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 500 -> 340; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4150 -> 3900. */
function grenadierAttacksGunnerFrom5002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 340] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4150, 3900] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 500 -> 340; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4300 -> 3900. */
function grenadierAttacksGunnerFrom5003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 340] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4300, 3900] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 820 -> 740; tf2a-spy@7,1 650 -> 550; tf2a-spy@7,3 650 -> 550; MediumCrystal@7,2 4500 -> 4300. */
function grenadierAttacksMediumCrystalFrom45001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 740] },
        [SPY_71]: { hp: [650, 550] },
        [SPY_73]: { hp: [650, 550] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 4300] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `200 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 740 -> 580; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4300 -> 4050. */
function grenadierAttacksGunnerFrom7401(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [740, 580] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4300, 4050] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 580 -> 420; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4050 -> 3800. */
function grenadierAttacksGunnerFrom5802(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [580, 420] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4050, 3800] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 420 -> 260; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 3800 -> 3550. */
function grenadierAttacksGunnerFrom4201(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 260] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [3800, 3550] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 740 -> 440; tf2a-spy@7,1 550 -> 250; tf2a-spy@7,3 550 -> 250; MediumCrystal@7,2 4300 -> 3400. */
function shatterOnMediumCrystalFrom43001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [740, 440] },
        [SPY_71]: { hp: [550, 250] },
        [SPY_73]: { hp: [550, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4300, 3400] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 440 -> 280; tf2a-spy@7,1 250 -> 150; tf2a-spy@7,3 250 -> 150; MediumCrystal@7,2 3400 -> 3150. */
function grenadierAttacksGunnerFrom4401(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [440, 280] },
        [SPY_71]: { hp: [250, 150] },
        [SPY_73]: { hp: [250, 150] },
        [MEDIUM_CRYSTAL]: { hp: [3400, 3150] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 280 -> 120; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3150 -> 2900. */
function grenadierAttacksGunnerFrom2801(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [280, 120] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3150, 2900] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 580 -> 280; tf2a-spy@7,1 450 -> 150; tf2a-spy@7,3 450 -> 150; MediumCrystal@7,2 4200 -> 3300. */
function shatterOnMediumCrystalFrom42002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [580, 280] },
        [SPY_71]: { hp: [450, 150] },
        [SPY_73]: { hp: [450, 150] },
        [MEDIUM_CRYSTAL]: { hp: [4200, 3300] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 280 -> 120; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3300 -> 3050. */
function grenadierAttacksGunnerFrom2802(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [280, 120] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3300, 3050] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 820 -> 660; tf2a-spy@7,1 650 -> 550; tf2a-spy@7,3 650 -> 550; MediumCrystal@7,2 4500 -> 4250. */
function grenadierAttacksGunnerFrom8202(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 660] },
        [SPY_71]: { hp: [650, 550] },
        [SPY_73]: { hp: [650, 550] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 4250] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 500; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4250 -> 4000. */
function grenadierAttacksGunnerFrom6603(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 500] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4250, 4000] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 500 -> 340; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4000 -> 3750. */
function grenadierAttacksGunnerFrom5004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 340] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4000, 3750] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 500; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4400 -> 3850. */
function grenadierAttacksGunnerFrom6604(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 500] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4400, 3850] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `550 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 500; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4400 -> 4000. */
function grenadierAttacksGunnerFrom6605(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 500] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4400, 4000] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 100; tf2a-spy@7,1 450 -> 50; tf2a-spy@7,3 450 -> 50; MediumCrystal@7,2 4000 -> 2800. */
function shatterOnMediumCrystalFrom40001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 100] },
        [SPY_71]: { hp: [450, 50] },
        [SPY_73]: { hp: [450, 50] },
        [MEDIUM_CRYSTAL]: { hp: [4000, 2800] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `400 over ${SPY_71}`,
        `400 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 500 -> 340; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4150 -> 3750. */
function grenadierAttacksGunnerFrom5005(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 340] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4150, 3750] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 660 -> 260; tf2a-spy@7,1 550 -> 150; tf2a-spy@7,3 550 -> 150; MediumCrystal@7,2 4400 -> 3200. */
function shatterOnMediumCrystalFrom44001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 260] },
        [SPY_71]: { hp: [550, 150] },
        [SPY_73]: { hp: [550, 150] },
        [MEDIUM_CRYSTAL]: { hp: [4400, 3200] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `400 over ${SPY_71}`,
        `400 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 260 -> 100; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3200 -> 2800. */
function grenadierAttacksGunnerFrom2601(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [260, 100] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3200, 2800] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 660 -> 580; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4400 -> 3900. */
function grenadierAttacksMediumCrystalFrom44002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 580] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4400, 3900] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 580 -> 420; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 3900 -> 3650. */
function grenadierAttacksGunnerFrom5803(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [580, 420] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [3900, 3650] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 420 -> 260; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 3650 -> 3400. */
function grenadierAttacksGunnerFrom4202(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 260] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [3650, 3400] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 660 -> 360; tf2a-spy@7,1 550 -> 250; tf2a-spy@7,3 550 -> 250; MediumCrystal@7,2 4400 -> 3500. */
function shatterOnMediumCrystalFrom44002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 360] },
        [SPY_71]: { hp: [550, 250] },
        [SPY_73]: { hp: [550, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4400, 3500] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 360 -> 200; tf2a-spy@7,1 250 -> 150; tf2a-spy@7,3 250 -> 150; MediumCrystal@7,2 3500 -> 3250. */
function grenadierAttacksGunnerFrom3601(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [360, 200] },
        [SPY_71]: { hp: [250, 150] },
        [SPY_73]: { hp: [250, 150] },
        [MEDIUM_CRYSTAL]: { hp: [3500, 3250] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 200 -> 120; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3250 -> 2750. */
function grenadierAttacksMediumCrystalFrom3250(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [200, 120] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3250, 2750] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-engineer@0,2 heals grenadier@4,2. */
function engineerHealsGrenadier(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      clips: {
        [GRENADIER]: ["UpgradeWeapon", "IdleFull"],
        [ENGINEER]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, ENGINEER_BUILD],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 450; tf2a-spy@7,1 550 -> 420; tf2a-spy@7,3 550 -> 420; MediumCrystal@7,2 4400 -> 4120. */
function grenadierAttacksGunnerFrom6606(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 450] },
        [SPY_71]: { hp: [550, 420] },
        [SPY_73]: { hp: [550, 420] },
        [MEDIUM_CRYSTAL]: { hp: [4400, 4120] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 450 -> 150; tf2a-spy@7,1 420 -> 120; tf2a-spy@7,3 420 -> 120; MediumCrystal@7,2 4120 -> 3220. */
function shatterOnMediumCrystalFrom4120(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [450, 150] },
        [SPY_71]: { hp: [420, 120] },
        [SPY_73]: { hp: [420, 120] },
        [MEDIUM_CRYSTAL]: { hp: [4120, 3220] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 820 -> 660; tf2a-spy@7,1 650 -> 550; tf2a-spy@7,3 650 -> 550; MediumCrystal@7,2 4500 -> 4100. */
function grenadierAttacksGunnerFrom8203(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 660] },
        [SPY_71]: { hp: [650, 550] },
        [SPY_73]: { hp: [650, 550] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 4100] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 500; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4100 -> 3700. */
function grenadierAttacksGunnerFrom6607(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 500] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4100, 3700] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 500; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4250 -> 3850. */
function grenadierAttacksGunnerFrom6608(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 500] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4250, 3850] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 100; tf2a-spy@7,1 450 -> 50; tf2a-spy@7,3 450 -> 50; MediumCrystal@7,2 3850 -> 2650. */
function shatterOnMediumCrystalFrom38501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 100] },
        [SPY_71]: { hp: [450, 50] },
        [SPY_73]: { hp: [450, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3850, 2650] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `400 over ${SPY_71}`,
        `400 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 500; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4100 -> 3550. */
function grenadierAttacksGunnerFrom6609(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 500] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4100, 3550] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `550 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 820 -> 660; tf2a-spy@7,1 650 -> 550; tf2a-spy@7,3 650 -> 550; MediumCrystal@7,2 4500 -> 3950. */
function grenadierAttacksGunnerFrom8204(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 660] },
        [SPY_71]: { hp: [650, 550] },
        [SPY_73]: { hp: [650, 550] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 3950] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `550 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 660 -> 160; tf2a-spy@7,1 550 -> 50; tf2a-spy@7,3 550 -> 50; MediumCrystal@7,2 3950 -> 2450. */
function shatterOnMediumCrystalFrom39501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 160] },
        [SPY_71]: { hp: [550, 50] },
        [SPY_73]: { hp: [550, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3950, 2450] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `500 over ${SPY_71}`,
        `500 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 820 -> 420; tf2a-spy@7,1 650 -> 250; tf2a-spy@7,3 650 -> 250; MediumCrystal@7,2 4500 -> 3300. */
function shatterOnMediumCrystalFrom45001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 420] },
        [SPY_71]: { hp: [650, 250] },
        [SPY_73]: { hp: [650, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 3300] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `400 over ${SPY_71}`,
        `400 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 420 -> 260; tf2a-spy@7,1 250 -> 150; tf2a-spy@7,3 250 -> 150; MediumCrystal@7,2 3300 -> 2900. */
function grenadierAttacksGunnerFrom4203(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 260] },
        [SPY_71]: { hp: [250, 150] },
        [SPY_73]: { hp: [250, 150] },
        [MEDIUM_CRYSTAL]: { hp: [3300, 2900] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 260 -> 100; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 2900 -> 2500. */
function grenadierAttacksGunnerFrom2602(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [260, 100] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [2900, 2500] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 820 -> 610; tf2a-spy@7,1 650 -> 520; tf2a-spy@7,3 650 -> 520; MediumCrystal@7,2 4500 -> 4070. */
function grenadierAttacksGunnerFrom8205(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 610] },
        [SPY_71]: { hp: [650, 520] },
        [SPY_73]: { hp: [650, 520] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 4070] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `430 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 610 -> 210; tf2a-spy@7,1 520 -> 120; tf2a-spy@7,3 520 -> 120; MediumCrystal@7,2 4070 -> 2870. */
function shatterOnMediumCrystalFrom4070(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [610, 210] },
        [SPY_71]: { hp: [520, 120] },
        [SPY_73]: { hp: [520, 120] },
        [MEDIUM_CRYSTAL]: { hp: [4070, 2870] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `400 over ${SPY_71}`,
        `400 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 660 -> 260; tf2a-spy@7,1 550 -> 150; tf2a-spy@7,3 550 -> 150; MediumCrystal@7,2 4250 -> 3050. */
function shatterOnMediumCrystalFrom42501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 260] },
        [SPY_71]: { hp: [550, 150] },
        [SPY_73]: { hp: [550, 150] },
        [MEDIUM_CRYSTAL]: { hp: [4250, 3050] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `400 over ${SPY_71}`,
        `400 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 260 -> 100; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3050 -> 2650. */
function grenadierAttacksGunnerFrom2603(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [260, 100] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3050, 2650] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 100; tf2a-spy@7,1 450 -> 50; tf2a-spy@7,3 450 -> 50; MediumCrystal@7,2 3700 -> 2500. */
function shatterOnMediumCrystalFrom37001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 100] },
        [SPY_71]: { hp: [450, 50] },
        [SPY_73]: { hp: [450, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3700, 2500] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `400 over ${SPY_71}`,
        `400 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 420 -> 210; tf2a-spy@7,1 250 -> 120; tf2a-spy@7,3 250 -> 120; MediumCrystal@7,2 3300 -> 2870. */
function grenadierAttacksGunnerFrom4204(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 210] },
        [SPY_71]: { hp: [250, 120] },
        [SPY_73]: { hp: [250, 120] },
        [MEDIUM_CRYSTAL]: { hp: [3300, 2870] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `430 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 340 -> 180; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 3750 -> 3500. */
function grenadierAttacksGunnerFrom3402(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 180] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [3750, 3500] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 820 -> 520; tf2a-spy@7,1 650 -> 350; tf2a-spy@7,3 650 -> 350; MediumCrystal@7,2 4500 -> 3600. */
function shatterOnMediumCrystalFrom45002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 520] },
        [SPY_71]: { hp: [650, 350] },
        [SPY_73]: { hp: [650, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 3600] },
      },
      clips: {
        [GUNNER]: ["Damaged", "Idle"],
        [SPY_71]: ["Damaged", "Idle"],
        [SPY_73]: ["Damaged", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 520 -> 360; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 3600 -> 3350. */
function grenadierAttacksGunnerFrom5201(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [520, 360] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [3600, 3350] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 360 -> 200; tf2a-spy@7,1 250 -> 150; tf2a-spy@7,3 250 -> 150; MediumCrystal@7,2 3350 -> 3100. */
function grenadierAttacksGunnerFrom3602(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [360, 200] },
        [SPY_71]: { hp: [250, 150] },
        [SPY_73]: { hp: [250, 150] },
        [MEDIUM_CRYSTAL]: { hp: [3350, 3100] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 200 -> 40; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3100 -> 2850. */
function grenadierAttacksGunnerFrom2001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [200, 40] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3100, 2850] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 450; tf2a-spy@7,1 550 -> 420; tf2a-spy@7,3 550 -> 420; MediumCrystal@7,2 4250 -> 3970. */
function grenadierAttacksGunnerFrom66010(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 450] },
        [SPY_71]: { hp: [550, 420] },
        [SPY_73]: { hp: [550, 420] },
        [MEDIUM_CRYSTAL]: { hp: [4250, 3970] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 450 -> 150; tf2a-spy@7,1 420 -> 120; tf2a-spy@7,3 420 -> 120; MediumCrystal@7,2 3970 -> 3070. */
function shatterOnMediumCrystalFrom3970(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [450, 150] },
        [SPY_71]: { hp: [420, 120] },
        [SPY_73]: { hp: [420, 120] },
        [MEDIUM_CRYSTAL]: { hp: [3970, 3070] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 820 -> 715; tf2a-spy@7,1 650 -> 520; tf2a-spy@7,3 650 -> 520; MediumCrystal@7,2 4500 -> 3940. */
function grenadierAttacksMediumCrystalFrom45002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 715] },
        [SPY_71]: { hp: [650, 520] },
        [SPY_73]: { hp: [650, 520] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 3940] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `560 over ${MEDIUM_CRYSTAL}`,
        `105 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 715 -> 505; tf2a-spy@7,1 520 -> 390; tf2a-spy@7,3 520 -> 390; MediumCrystal@7,2 3940 -> 3660. */
function grenadierAttacksGunnerFrom715(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [715, 505] },
        [SPY_71]: { hp: [520, 390] },
        [SPY_73]: { hp: [520, 390] },
        [MEDIUM_CRYSTAL]: { hp: [3940, 3660] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 505 -> 295; tf2a-spy@7,1 390 -> 260; tf2a-spy@7,3 390 -> 260; MediumCrystal@7,2 3660 -> 3380. */
function grenadierAttacksGunnerFrom505(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [505, 295] },
        [SPY_71]: { hp: [390, 260] },
        [SPY_73]: { hp: [390, 260] },
        [MEDIUM_CRYSTAL]: { hp: [3660, 3380] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 820 -> 610; tf2a-spy@7,1 650 -> 520; tf2a-spy@7,3 650 -> 520; MediumCrystal@7,2 4500 -> 4220. */
function grenadierAttacksGunnerFrom8206(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 610] },
        [SPY_71]: { hp: [650, 520] },
        [SPY_73]: { hp: [650, 520] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 4220] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 610 -> 400; tf2a-spy@7,1 520 -> 390; tf2a-spy@7,3 520 -> 390; MediumCrystal@7,2 4220 -> 3940. */
function grenadierAttacksGunnerFrom6101(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [610, 400] },
        [SPY_71]: { hp: [520, 390] },
        [SPY_73]: { hp: [520, 390] },
        [MEDIUM_CRYSTAL]: { hp: [4220, 3940] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 400 -> 100; tf2a-spy@7,1 390 -> 90; tf2a-spy@7,3 390 -> 90; MediumCrystal@7,2 3940 -> 3040. */
function shatterOnMediumCrystalFrom39401(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [400, 100] },
        [SPY_71]: { hp: [390, 90] },
        [SPY_73]: { hp: [390, 90] },
        [MEDIUM_CRYSTAL]: { hp: [3940, 3040] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 610 -> 400; tf2a-spy@7,1 520 -> 390; tf2a-spy@7,3 520 -> 390; MediumCrystal@7,2 4220 -> 3790. */
function grenadierAttacksGunnerFrom6102(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [610, 400] },
        [SPY_71]: { hp: [520, 390] },
        [SPY_73]: { hp: [520, 390] },
        [MEDIUM_CRYSTAL]: { hp: [4220, 3790] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `430 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 610 -> 210; tf2a-spy@7,1 520 -> 120; tf2a-spy@7,3 520 -> 120; MediumCrystal@7,2 4220 -> 3020. */
function shatterOnMediumCrystalFrom42201(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [610, 210] },
        [SPY_71]: { hp: [520, 120] },
        [SPY_73]: { hp: [520, 120] },
        [MEDIUM_CRYSTAL]: { hp: [4220, 3020] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `400 over ${SPY_71}`,
        `400 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 715 -> 415; tf2a-spy@7,1 520 -> 220; tf2a-spy@7,3 520 -> 220; MediumCrystal@7,2 3940 -> 3040. */
function shatterOnMediumCrystalFrom39402(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [715, 415] },
        [SPY_71]: { hp: [520, 220] },
        [SPY_73]: { hp: [520, 220] },
        [MEDIUM_CRYSTAL]: { hp: [3940, 3040] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 415 -> 205; tf2a-spy@7,1 220 -> 90; tf2a-spy@7,3 220 -> 90; MediumCrystal@7,2 3040 -> 2760. */
function grenadierAttacksGunnerFrom415(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [415, 205] },
        [SPY_71]: { hp: [220, 90] },
        [SPY_73]: { hp: [220, 90] },
        [MEDIUM_CRYSTAL]: { hp: [3040, 2760] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 820 -> 740; tf2a-spy@7,1 650 -> 550; tf2a-spy@7,3 650 -> 550; MediumCrystal@7,2 4500 -> 4000. */
function grenadierAttacksMediumCrystalFrom45003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 740] },
        [SPY_71]: { hp: [650, 550] },
        [SPY_73]: { hp: [650, 550] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 4000] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 740 -> 440; tf2a-spy@7,1 550 -> 250; tf2a-spy@7,3 550 -> 250; MediumCrystal@7,2 4000 -> 3100. */
function shatterOnMediumCrystalFrom40002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [740, 440] },
        [SPY_71]: { hp: [550, 250] },
        [SPY_73]: { hp: [550, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4000, 3100] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 440 -> 280; tf2a-spy@7,1 250 -> 150; tf2a-spy@7,3 250 -> 150; MediumCrystal@7,2 3100 -> 2850. */
function grenadierAttacksGunnerFrom4402(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [440, 280] },
        [SPY_71]: { hp: [250, 150] },
        [SPY_73]: { hp: [250, 150] },
        [MEDIUM_CRYSTAL]: { hp: [3100, 2850] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 280 -> 120; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 2850 -> 2600. */
function grenadierAttacksGunnerFrom2803(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [280, 120] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [2850, 2600] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 740 -> 580; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4000 -> 3750. */
function grenadierAttacksGunnerFrom7402(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [740, 580] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4000, 3750] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 580 -> 420; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 3750 -> 3500. */
function grenadierAttacksGunnerFrom5804(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [580, 420] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [3750, 3500] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 420 -> 260; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 3500 -> 3250. */
function grenadierAttacksGunnerFrom4205(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 260] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [3500, 3250] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 740 -> 580; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4300 -> 4200. */
function grenadierAttacksGunnerFrom7403(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [740, 580] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4300, 4200] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `100 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 420 -> 260; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 4100 -> 4000. */
function grenadierAttacksGunnerFrom4206(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 260] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4100, 4000] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `100 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 340 -> 180; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 4200 -> 3950. */
function grenadierAttacksGunnerFrom3403(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 180] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4200, 3950] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 500 -> 340; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4300 -> 4050. */
function grenadierAttacksGunnerFrom5006(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 340] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4300, 4050] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 100; tf2a-spy@7,1 450 -> 50; tf2a-spy@7,3 450 -> 50; MediumCrystal@7,2 4300 -> 3100. */
function shatterOnMediumCrystalFrom43002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 100] },
        [SPY_71]: { hp: [450, 50] },
        [SPY_73]: { hp: [450, 50] },
        [MEDIUM_CRYSTAL]: { hp: [4300, 3100] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `400 over ${SPY_71}`,
        `400 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 200; tf2a-spy@7,1 450 -> 150; tf2a-spy@7,3 450 -> 150; MediumCrystal@7,2 4300 -> 3400. */
function shatterOnMediumCrystalFrom43003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 200] },
        [SPY_71]: { hp: [450, 150] },
        [SPY_73]: { hp: [450, 150] },
        [MEDIUM_CRYSTAL]: { hp: [4300, 3400] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 200 -> 40; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3400 -> 3150. */
function grenadierAttacksGunnerFrom2002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [200, 40] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3400, 3150] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 580 -> 420; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4200 -> 3950. */
function grenadierAttacksGunnerFrom5805(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [580, 420] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4200, 3950] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 420 -> 260; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 3950 -> 3700. */
function grenadierAttacksGunnerFrom4207(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 260] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [3950, 3700] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 100; tf2a-spy@7,1 450 -> 50; tf2a-spy@7,3 450 -> 50; MediumCrystal@7,2 4150 -> 2950. */
function shatterOnMediumCrystalFrom41501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 100] },
        [SPY_71]: { hp: [450, 50] },
        [SPY_73]: { hp: [450, 50] },
        [MEDIUM_CRYSTAL]: { hp: [4150, 2950] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `400 over ${SPY_71}`,
        `400 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 660 -> 160; tf2a-spy@7,1 550 -> 50; tf2a-spy@7,3 550 -> 50; MediumCrystal@7,2 4400 -> 2900. */
function shatterOnMediumCrystalFrom44003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 160] },
        [SPY_71]: { hp: [550, 50] },
        [SPY_73]: { hp: [550, 50] },
        [MEDIUM_CRYSTAL]: { hp: [4400, 2900] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `500 over ${SPY_71}`,
        `500 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 200; tf2a-spy@7,1 450 -> 150; tf2a-spy@7,3 450 -> 150; MediumCrystal@7,2 4150 -> 3250. */
function shatterOnMediumCrystalFrom41502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 200] },
        [SPY_71]: { hp: [450, 150] },
        [SPY_73]: { hp: [450, 150] },
        [MEDIUM_CRYSTAL]: { hp: [4150, 3250] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 200 -> 40; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3250 -> 3000. */
function grenadierAttacksGunnerFrom2003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [200, 40] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3250, 3000] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 450 -> 240; tf2a-spy@7,1 420 -> 290; tf2a-spy@7,3 420 -> 290; MediumCrystal@7,2 4120 -> 3840. */
function grenadierAttacksGunnerFrom4501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [450, 240] },
        [SPY_71]: { hp: [420, 290] },
        [SPY_73]: { hp: [420, 290] },
        [MEDIUM_CRYSTAL]: { hp: [4120, 3840] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 500 -> 340; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4000 -> 3600. */
function grenadierAttacksGunnerFrom5007(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 340] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4000, 3600] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 660 -> 160; tf2a-spy@7,1 550 -> 50; tf2a-spy@7,3 550 -> 50; MediumCrystal@7,2 4250 -> 2750. */
function shatterOnMediumCrystalFrom42502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 160] },
        [SPY_71]: { hp: [550, 50] },
        [SPY_73]: { hp: [550, 50] },
        [MEDIUM_CRYSTAL]: { hp: [4250, 2750] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `500 over ${SPY_71}`,
        `500 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 660 -> 160; tf2a-spy@7,1 550 -> 50; tf2a-spy@7,3 550 -> 50; MediumCrystal@7,2 4100 -> 2600. */
function shatterOnMediumCrystalFrom41002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 160] },
        [SPY_71]: { hp: [550, 50] },
        [SPY_73]: { hp: [550, 50] },
        [MEDIUM_CRYSTAL]: { hp: [4100, 2600] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `500 over ${SPY_71}`,
        `500 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 610 -> 310; tf2a-spy@7,1 520 -> 220; tf2a-spy@7,3 520 -> 220; MediumCrystal@7,2 4220 -> 3320. */
function shatterOnMediumCrystalFrom42202(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [610, 310] },
        [SPY_71]: { hp: [520, 220] },
        [SPY_73]: { hp: [520, 220] },
        [MEDIUM_CRYSTAL]: { hp: [4220, 3320] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 310 -> 100; tf2a-spy@7,1 220 -> 90; tf2a-spy@7,3 220 -> 90; MediumCrystal@7,2 3320 -> 3040. */
function grenadierAttacksGunnerFrom310(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [310, 100] },
        [SPY_71]: { hp: [220, 90] },
        [SPY_73]: { hp: [220, 90] },
        [MEDIUM_CRYSTAL]: { hp: [3320, 3040] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 340 -> 40; tf2a-spy@7,1 350 -> 50; tf2a-spy@7,3 350 -> 50; MediumCrystal@7,2 3750 -> 2850. */
function shatterOnMediumCrystalFrom37501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 40] },
        [SPY_71]: { hp: [350, 50] },
        [SPY_73]: { hp: [350, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3750, 2850] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 500 -> 420; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4300 -> 4100. */
function grenadierAttacksMediumCrystalFrom43001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 420] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4300, 4100] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `200 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 420 -> 260; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 4100 -> 3850. */
function grenadierAttacksGunnerFrom4208(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 260] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4100, 3850] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 340 -> 180; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 4050 -> 3800. */
function grenadierAttacksGunnerFrom3404(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 180] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4050, 3800] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 340 -> 40; tf2a-spy@7,1 350 -> 50; tf2a-spy@7,3 350 -> 50; MediumCrystal@7,2 4050 -> 3150. */
function shatterOnMediumCrystalFrom40501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 40] },
        [SPY_71]: { hp: [350, 50] },
        [SPY_73]: { hp: [350, 50] },
        [MEDIUM_CRYSTAL]: { hp: [4050, 3150] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 340 -> 180; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 3900 -> 3650. */
function grenadierAttacksGunnerFrom3405(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 180] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [3900, 3650] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 340 -> 40; tf2a-spy@7,1 350 -> 50; tf2a-spy@7,3 350 -> 50; MediumCrystal@7,2 3900 -> 3000. */
function shatterOnMediumCrystalFrom39001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 40] },
        [SPY_71]: { hp: [350, 50] },
        [SPY_73]: { hp: [350, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3900, 3000] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 500 -> 340; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 3850 -> 3450. */
function grenadierAttacksGunnerFrom5008(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 340] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [3850, 3450] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 500; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 3950 -> 3400. */
function grenadierAttacksGunnerFrom66011(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 500] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [3950, 3400] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `550 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 500 -> 340; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 3700 -> 3300. */
function grenadierAttacksGunnerFrom5009(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 340] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [3700, 3300] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 610 -> 400; tf2a-spy@7,1 520 -> 390; tf2a-spy@7,3 520 -> 390; MediumCrystal@7,2 4070 -> 3640. */
function grenadierAttacksGunnerFrom6103(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [610, 400] },
        [SPY_71]: { hp: [520, 390] },
        [SPY_73]: { hp: [520, 390] },
        [MEDIUM_CRYSTAL]: { hp: [4070, 3640] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `430 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 450 -> 240; tf2a-spy@7,1 420 -> 290; tf2a-spy@7,3 420 -> 290; MediumCrystal@7,2 3970 -> 3690. */
function grenadierAttacksGunnerFrom4502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [450, 240] },
        [SPY_71]: { hp: [420, 290] },
        [SPY_73]: { hp: [420, 290] },
        [MEDIUM_CRYSTAL]: { hp: [3970, 3690] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 400 -> 190; tf2a-spy@7,1 390 -> 260; tf2a-spy@7,3 390 -> 260; MediumCrystal@7,2 3940 -> 3660. */
function grenadierAttacksGunnerFrom400(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [400, 190] },
        [SPY_71]: { hp: [390, 260] },
        [SPY_73]: { hp: [390, 260] },
        [MEDIUM_CRYSTAL]: { hp: [3940, 3660] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 500 -> 420; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4150 -> 3650. */
function grenadierAttacksMediumCrystalFrom4150(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 420] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4150, 3650] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 420 -> 120; tf2a-spy@7,1 350 -> 50; tf2a-spy@7,3 350 -> 50; MediumCrystal@7,2 3650 -> 2750. */
function shatterOnMediumCrystalFrom36501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 120] },
        [SPY_71]: { hp: [350, 50] },
        [SPY_73]: { hp: [350, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3650, 2750] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 580 -> 280; tf2a-spy@7,1 450 -> 150; tf2a-spy@7,3 450 -> 150; MediumCrystal@7,2 3900 -> 3000. */
function shatterOnMediumCrystalFrom39002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [580, 280] },
        [SPY_71]: { hp: [450, 150] },
        [SPY_73]: { hp: [450, 150] },
        [MEDIUM_CRYSTAL]: { hp: [3900, 3000] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 280 -> 120; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3000 -> 2750. */
function grenadierAttacksGunnerFrom2804(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [280, 120] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3000, 2750] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 520 -> 310; tf2a-spy@7,1 350 -> 220; tf2a-spy@7,3 350 -> 220; MediumCrystal@7,2 3600 -> 3320. */
function grenadierAttacksGunnerFrom5202(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [520, 310] },
        [SPY_71]: { hp: [350, 220] },
        [SPY_73]: { hp: [350, 220] },
        [MEDIUM_CRYSTAL]: { hp: [3600, 3320] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 310 -> 205; tf2a-spy@7,1 220 -> 90; tf2a-spy@7,3 220 -> 90; MediumCrystal@7,2 3320 -> 2760. */
function grenadierAttacksMediumCrystalFrom3320(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [310, 205] },
        [SPY_71]: { hp: [220, 90] },
        [SPY_73]: { hp: [220, 90] },
        [MEDIUM_CRYSTAL]: { hp: [3320, 2760] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `560 over ${MEDIUM_CRYSTAL}`,
        `105 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 820 -> 320; tf2a-spy@7,1 650 -> 150; tf2a-spy@7,3 650 -> 150; MediumCrystal@7,2 4500 -> 3000. */
function shatterOnMediumCrystalFrom45003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [820, 320] },
        [SPY_71]: { hp: [650, 150] },
        [SPY_73]: { hp: [650, 150] },
        [MEDIUM_CRYSTAL]: { hp: [4500, 3000] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `500 over ${SPY_71}`,
        `500 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 320 -> 160; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3000 -> 2450. */
function grenadierAttacksGunnerFrom320(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [320, 160] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3000, 2450] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `550 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 500 -> 420; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4000 -> 3500. */
function grenadierAttacksMediumCrystalFrom4000(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 420] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4000, 3500] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 420 -> 120; tf2a-spy@7,1 350 -> 50; tf2a-spy@7,3 350 -> 50; MediumCrystal@7,2 3500 -> 2600. */
function shatterOnMediumCrystalFrom35001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 120] },
        [SPY_71]: { hp: [350, 50] },
        [SPY_73]: { hp: [350, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3500, 2600] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 660 -> 580; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4250 -> 3750. */
function grenadierAttacksMediumCrystalFrom4250(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 580] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4250, 3750] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 580 -> 280; tf2a-spy@7,1 450 -> 150; tf2a-spy@7,3 450 -> 150; MediumCrystal@7,2 3750 -> 2850. */
function shatterOnMediumCrystalFrom37502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [580, 280] },
        [SPY_71]: { hp: [450, 150] },
        [SPY_73]: { hp: [450, 150] },
        [MEDIUM_CRYSTAL]: { hp: [3750, 2850] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 660 -> 360; tf2a-spy@7,1 550 -> 250; tf2a-spy@7,3 550 -> 250; MediumCrystal@7,2 4250 -> 3350. */
function shatterOnMediumCrystalFrom42503(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 360] },
        [SPY_71]: { hp: [550, 250] },
        [SPY_73]: { hp: [550, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4250, 3350] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 360 -> 280; tf2a-spy@7,1 250 -> 150; tf2a-spy@7,3 250 -> 150; MediumCrystal@7,2 3350 -> 2850. */
function grenadierAttacksMediumCrystalFrom3350(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [360, 280] },
        [SPY_71]: { hp: [250, 150] },
        [SPY_73]: { hp: [250, 150] },
        [MEDIUM_CRYSTAL]: { hp: [3350, 2850] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 610 -> 505; tf2a-spy@7,1 520 -> 390; tf2a-spy@7,3 520 -> 390; MediumCrystal@7,2 4220 -> 3660. */
function grenadierAttacksMediumCrystalFrom4220(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [610, 505] },
        [SPY_71]: { hp: [520, 390] },
        [SPY_73]: { hp: [520, 390] },
        [MEDIUM_CRYSTAL]: { hp: [4220, 3660] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `560 over ${MEDIUM_CRYSTAL}`,
        `105 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 505 -> 205; tf2a-spy@7,1 390 -> 90; tf2a-spy@7,3 390 -> 90; MediumCrystal@7,2 3660 -> 2760. */
function shatterOnMediumCrystalFrom36601(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [505, 205] },
        [SPY_71]: { hp: [390, 90] },
        [SPY_73]: { hp: [390, 90] },
        [MEDIUM_CRYSTAL]: { hp: [3660, 2760] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 500 -> 420; tf2a-spy@7,1 450 -> 350; tf2a-spy@7,3 450 -> 350; MediumCrystal@7,2 4300 -> 3800. */
function grenadierAttacksMediumCrystalFrom43002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 420] },
        [SPY_71]: { hp: [450, 350] },
        [SPY_73]: { hp: [450, 350] },
        [MEDIUM_CRYSTAL]: { hp: [4300, 3800] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 420 -> 120; tf2a-spy@7,1 350 -> 50; tf2a-spy@7,3 350 -> 50; MediumCrystal@7,2 3800 -> 2900. */
function shatterOnMediumCrystalFrom38001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 120] },
        [SPY_71]: { hp: [350, 50] },
        [SPY_73]: { hp: [350, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3800, 2900] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 580 -> 280; tf2a-spy@7,1 450 -> 150; tf2a-spy@7,3 450 -> 150; MediumCrystal@7,2 4050 -> 3150. */
function shatterOnMediumCrystalFrom40502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [580, 280] },
        [SPY_71]: { hp: [450, 150] },
        [SPY_73]: { hp: [450, 150] },
        [MEDIUM_CRYSTAL]: { hp: [4050, 3150] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 360 -> 150; tf2a-spy@7,1 250 -> 120; tf2a-spy@7,3 250 -> 120; MediumCrystal@7,2 3500 -> 3220. */
function grenadierAttacksGunnerFrom3603(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [360, 150] },
        [SPY_71]: { hp: [250, 120] },
        [SPY_73]: { hp: [250, 120] },
        [MEDIUM_CRYSTAL]: { hp: [3500, 3220] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 660 -> 500; tf2a-spy@7,1 550 -> 450; tf2a-spy@7,3 550 -> 450; MediumCrystal@7,2 4250 -> 3700. */
function grenadierAttacksGunnerFrom66012(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 500] },
        [SPY_71]: { hp: [550, 450] },
        [SPY_73]: { hp: [550, 450] },
        [MEDIUM_CRYSTAL]: { hp: [4250, 3700] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "Idle"],
        [SPY_71]: ["DamagedMagic", "Idle"],
        [SPY_73]: ["DamagedMagic", "Idle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
        `550 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 200; tf2a-spy@7,1 450 -> 150; tf2a-spy@7,3 450 -> 150; MediumCrystal@7,2 4000 -> 3100. */
function shatterOnMediumCrystalFrom40003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 200] },
        [SPY_71]: { hp: [450, 150] },
        [SPY_73]: { hp: [450, 150] },
        [MEDIUM_CRYSTAL]: { hp: [4000, 3100] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 200 -> 120; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3100 -> 2600. */
function grenadierAttacksMediumCrystalFrom3100(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [200, 120] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3100, 2600] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 200 -> 120; tf2a-spy@7,1 150 -> 50; tf2a-spy@7,3 150 -> 50; MediumCrystal@7,2 3400 -> 2900. */
function grenadierAttacksMediumCrystalFrom3400(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [200, 120] },
        [SPY_71]: { hp: [150, 50] },
        [SPY_73]: { hp: [150, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3400, 2900] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 340 -> 260; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 3750 -> 3250. */
function grenadierAttacksMediumCrystalFrom3750(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 260] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [3750, 3250] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 520 -> 415; tf2a-spy@7,1 350 -> 220; tf2a-spy@7,3 350 -> 220; MediumCrystal@7,2 3600 -> 3040. */
function grenadierAttacksMediumCrystalFrom36001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [520, 415] },
        [SPY_71]: { hp: [350, 220] },
        [SPY_73]: { hp: [350, 220] },
        [MEDIUM_CRYSTAL]: { hp: [3600, 3040] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `560 over ${MEDIUM_CRYSTAL}`,
        `105 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 660 -> 260; tf2a-spy@7,1 550 -> 150; tf2a-spy@7,3 550 -> 150; MediumCrystal@7,2 4100 -> 2900. */
function shatterOnMediumCrystalFrom41003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [660, 260] },
        [SPY_71]: { hp: [550, 150] },
        [SPY_73]: { hp: [550, 150] },
        [MEDIUM_CRYSTAL]: { hp: [4100, 2900] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `400 over ${SPY_71}`,
        `400 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 360 -> 150; tf2a-spy@7,1 250 -> 120; tf2a-spy@7,3 250 -> 120; MediumCrystal@7,2 3350 -> 3070. */
function grenadierAttacksGunnerFrom3604(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [360, 150] },
        [SPY_71]: { hp: [250, 120] },
        [SPY_73]: { hp: [250, 120] },
        [MEDIUM_CRYSTAL]: { hp: [3350, 3070] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 340 -> 260; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 4200 -> 4000. */
function grenadierAttacksMediumCrystalFrom42001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 260] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4200, 4000] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `200 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 340 -> 260; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 3900 -> 3400. */
function grenadierAttacksMediumCrystalFrom3900(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 260] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [3900, 3400] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 520 -> 440; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 3600 -> 3100. */
function grenadierAttacksMediumCrystalFrom36002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [520, 440] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [3600, 3100] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 340 -> 260; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 4200 -> 3700. */
function grenadierAttacksMediumCrystalFrom42002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 260] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4200, 3700] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 420 -> 120; tf2a-spy@7,1 350 -> 50; tf2a-spy@7,3 350 -> 50; MediumCrystal@7,2 3950 -> 3050. */
function shatterOnMediumCrystalFrom39502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [420, 120] },
        [SPY_71]: { hp: [350, 50] },
        [SPY_73]: { hp: [350, 50] },
        [MEDIUM_CRYSTAL]: { hp: [3950, 3050] },
      },
      clips: {
        [GUNNER]: ["Damaged", "IdleWeak"],
        [SPY_71]: ["Damaged", "IdleWeak"],
        [SPY_73]: ["Damaged", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `300 over ${GUNNER}`,
        `300 over ${SPY_71}`,
        `300 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 340 -> 260; tf2a-spy@7,1 350 -> 250; tf2a-spy@7,3 350 -> 250; MediumCrystal@7,2 4050 -> 3550. */
function grenadierAttacksMediumCrystalFrom4050(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 260] },
        [SPY_71]: { hp: [350, 250] },
        [SPY_73]: { hp: [350, 250] },
        [MEDIUM_CRYSTAL]: { hp: [4050, 3550] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 360 -> 280; tf2a-spy@7,1 250 -> 150; tf2a-spy@7,3 250 -> 150; MediumCrystal@7,2 3500 -> 3000. */
function grenadierAttacksMediumCrystalFrom3500(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [360, 280] },
        [SPY_71]: { hp: [250, 150] },
        [SPY_73]: { hp: [250, 150] },
        [MEDIUM_CRYSTAL]: { hp: [3500, 3000] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `80 over ${GUNNER}`,
        `100 over ${SPY_71}`,
        `100 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 400 -> 295; tf2a-spy@7,1 390 -> 260; tf2a-spy@7,3 390 -> 260; MediumCrystal@7,2 3940 -> 3380. */
function grenadierAttacksMediumCrystalFrom3940(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [400, 295] },
        [SPY_71]: { hp: [390, 260] },
        [SPY_73]: { hp: [390, 260] },
        [MEDIUM_CRYSTAL]: { hp: [3940, 3380] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["DamagedMagic", "IdleWeak"],
        [SPY_71]: ["DamagedMagic", "IdleWeak"],
        [SPY_73]: ["DamagedMagic", "IdleWeak"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        DAMAGE_1,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `560 over ${MEDIUM_CRYSTAL}`,
        `105 over ${GUNNER}`,
        `130 over ${SPY_71}`,
        `130 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 180 -> 0, knocked out; tf2a-spy@7,1 250 -> 0, knocked out; tf2a-spy@7,3 250 -> 0, knocked out; MediumCrystal@7,2 4100 -> 3200. */
function shatterOnMediumCrystalFrom41004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [180, 0], knockedOut: true },
        [SPY_71]: { hp: [250, 0], knockedOut: true },
        [SPY_73]: { hp: [250, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [4100, 3200] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `180 over ${GUNNER}`,
        `250 over ${SPY_71}`,
        `250 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 340 -> 0, knocked out; tf2a-spy@7,1 350 -> 0, knocked out; tf2a-spy@7,3 350 -> 0, knocked out; MediumCrystal@7,2 4200 -> 3000. */
function shatterOnMediumCrystalFrom42003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 0], knockedOut: true },
        [SPY_71]: { hp: [350, 0], knockedOut: true },
        [SPY_73]: { hp: [350, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [4200, 3000] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `340 over ${GUNNER}`,
        `350 over ${SPY_71}`,
        `350 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 40 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 3300 -> 3050. */
function grenadierAttacksGunnerFrom401(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [40, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3300, 3050] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `40 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 120 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 3200 -> 2950. */
function grenadierAttacksGunnerFrom1201(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [120, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3200, 2950] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `120 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 340 -> 0, knocked out; tf2a-spy@7,1 350 -> 0, knocked out; tf2a-spy@7,3 350 -> 0, knocked out; MediumCrystal@7,2 3900 -> 2700. */
function shatterOnMediumCrystalFrom39003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 0], knockedOut: true },
        [SPY_71]: { hp: [350, 0], knockedOut: true },
        [SPY_73]: { hp: [350, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3900, 2700] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `340 over ${GUNNER}`,
        `350 over ${SPY_71}`,
        `350 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 260 -> 0, knocked out; tf2a-spy@7,1 250 -> 0, knocked out; tf2a-spy@7,3 250 -> 0, knocked out; MediumCrystal@7,2 3550 -> 2650. */
function shatterOnMediumCrystalFrom35501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [260, 0], knockedOut: true },
        [SPY_71]: { hp: [250, 0], knockedOut: true },
        [SPY_73]: { hp: [250, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3550, 2650] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `260 over ${GUNNER}`,
        `250 over ${SPY_71}`,
        `250 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 120 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2900 -> 2650. */
function grenadierAttacksGunnerFrom1202(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [120, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2900, 2650] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `120 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 120 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 3050 -> 2800. */
function grenadierAttacksGunnerFrom1203(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [120, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3050, 2800] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `120 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 340 -> 0, knocked out; tf2a-spy@7,1 350 -> 0, knocked out; tf2a-spy@7,3 350 -> 0, knocked out; MediumCrystal@7,2 3750 -> 2550. */
function shatterOnMediumCrystalFrom37503(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 0], knockedOut: true },
        [SPY_71]: { hp: [350, 0], knockedOut: true },
        [SPY_73]: { hp: [350, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3750, 2550] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `340 over ${GUNNER}`,
        `350 over ${SPY_71}`,
        `350 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 0, knocked out; tf2a-spy@7,1 450 -> 0, knocked out; tf2a-spy@7,3 450 -> 0, knocked out; MediumCrystal@7,2 3850 -> 2350. */
function shatterOnMediumCrystalFrom38502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 0], knockedOut: true },
        [SPY_71]: { hp: [450, 0], knockedOut: true },
        [SPY_73]: { hp: [450, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3850, 2350] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `450 over ${SPY_71}`,
        `450 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 100 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2800 -> 2400. */
function grenadierAttacksGunnerFrom1001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [100, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2800, 2400] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `100 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 260 -> 0, knocked out; tf2a-spy@7,1 250 -> 0, knocked out; tf2a-spy@7,3 250 -> 0, knocked out; MediumCrystal@7,2 3400 -> 2500. */
function shatterOnMediumCrystalFrom34001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [260, 0], knockedOut: true },
        [SPY_71]: { hp: [250, 0], knockedOut: true },
        [SPY_73]: { hp: [250, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3400, 2500] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `260 over ${GUNNER}`,
        `250 over ${SPY_71}`,
        `250 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 120 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2750 -> 2500. */
function grenadierAttacksGunnerFrom1204(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [120, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2750, 2500] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `120 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 150 -> 0, knocked out; tf2a-spy@7,1 120 -> 0, knocked out; tf2a-spy@7,3 120 -> 0, knocked out; MediumCrystal@7,2 3220 -> 2940. */
function grenadierAttacksGunnerFrom1501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [150, 0], knockedOut: true },
        [SPY_71]: { hp: [120, 0], knockedOut: true },
        [SPY_73]: { hp: [120, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3220, 2940] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `150 over ${GUNNER}`,
        `120 over ${SPY_71}`,
        `120 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 0, knocked out; tf2a-spy@7,1 450 -> 0, knocked out; tf2a-spy@7,3 450 -> 0, knocked out; MediumCrystal@7,2 3700 -> 2200. */
function shatterOnMediumCrystalFrom37002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 0], knockedOut: true },
        [SPY_71]: { hp: [450, 0], knockedOut: true },
        [SPY_73]: { hp: [450, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3700, 2200] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `450 over ${SPY_71}`,
        `450 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 100 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2650 -> 2250. */
function grenadierAttacksGunnerFrom1002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [100, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2650, 2250] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `100 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 0, knocked out; tf2a-spy@7,1 450 -> 0, knocked out; tf2a-spy@7,3 450 -> 0, knocked out; MediumCrystal@7,2 3550 -> 2050. */
function shatterOnMediumCrystalFrom35502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 0], knockedOut: true },
        [SPY_71]: { hp: [450, 0], knockedOut: true },
        [SPY_73]: { hp: [450, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3550, 2050] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `450 over ${SPY_71}`,
        `450 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 160 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2450 -> 1900. */
function grenadierAttacksGunnerFrom1601(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [160, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2450, 1900] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `550 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 100 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2500 -> 2100. */
function grenadierAttacksGunnerFrom1003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [100, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2500, 2100] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `100 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 210 -> 0, knocked out; tf2a-spy@7,1 120 -> 0, knocked out; tf2a-spy@7,3 120 -> 0, knocked out; MediumCrystal@7,2 2870 -> 2440. */
function grenadierAttacksGunnerFrom2101(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [210, 0], knockedOut: true },
        [SPY_71]: { hp: [120, 0], knockedOut: true },
        [SPY_73]: { hp: [120, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2870, 2440] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `120 over ${SPY_71}`,
        `120 over ${SPY_73}`,
        `430 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 180 -> 0, knocked out; tf2a-spy@7,1 250 -> 0, knocked out; tf2a-spy@7,3 250 -> 0, knocked out; MediumCrystal@7,2 3500 -> 2600. */
function shatterOnMediumCrystalFrom35002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [180, 0], knockedOut: true },
        [SPY_71]: { hp: [250, 0], knockedOut: true },
        [SPY_73]: { hp: [250, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3500, 2600] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `180 over ${GUNNER}`,
        `250 over ${SPY_71}`,
        `250 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 40 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2850 -> 2350. */
function grenadierAttacksMediumCrystalFrom2850(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [40, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2850, 2350] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `40 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 150 -> 0, knocked out; tf2a-spy@7,1 120 -> 0, knocked out; tf2a-spy@7,3 120 -> 0, knocked out; MediumCrystal@7,2 3070 -> 2790. */
function grenadierAttacksGunnerFrom1502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [150, 0], knockedOut: true },
        [SPY_71]: { hp: [120, 0], knockedOut: true },
        [SPY_73]: { hp: [120, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3070, 2790] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `150 over ${GUNNER}`,
        `120 over ${SPY_71}`,
        `120 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 295 -> 0, knocked out; tf2a-spy@7,1 260 -> 0, knocked out; tf2a-spy@7,3 260 -> 0, knocked out; MediumCrystal@7,2 3380 -> 2480. */
function shatterOnMediumCrystalFrom3380(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [295, 0], knockedOut: true },
        [SPY_71]: { hp: [260, 0], knockedOut: true },
        [SPY_73]: { hp: [260, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3380, 2480] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `295 over ${GUNNER}`,
        `260 over ${SPY_71}`,
        `260 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 100 -> 0, knocked out; tf2a-spy@7,1 90 -> 0, knocked out; tf2a-spy@7,3 90 -> 0, knocked out; MediumCrystal@7,2 3040 -> 2760. */
function grenadierAttacksGunnerFrom1004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [100, 0], knockedOut: true },
        [SPY_71]: { hp: [90, 0], knockedOut: true },
        [SPY_73]: { hp: [90, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3040, 2760] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `100 over ${GUNNER}`,
        `90 over ${SPY_71}`,
        `90 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 400 -> 0, knocked out; tf2a-spy@7,1 390 -> 0, knocked out; tf2a-spy@7,3 390 -> 0, knocked out; MediumCrystal@7,2 3790 -> 2590. */
function shatterOnMediumCrystalFrom3790(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [400, 0], knockedOut: true },
        [SPY_71]: { hp: [390, 0], knockedOut: true },
        [SPY_73]: { hp: [390, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3790, 2590] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `390 over ${SPY_71}`,
        `390 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 210 -> 0, knocked out; tf2a-spy@7,1 120 -> 0, knocked out; tf2a-spy@7,3 120 -> 0, knocked out; MediumCrystal@7,2 3020 -> 2590. */
function grenadierAttacksGunnerFrom2102(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [210, 0], knockedOut: true },
        [SPY_71]: { hp: [120, 0], knockedOut: true },
        [SPY_73]: { hp: [120, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3020, 2590] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `210 over ${GUNNER}`,
        `120 over ${SPY_71}`,
        `120 over ${SPY_73}`,
        `430 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 205 -> 0, knocked out; tf2a-spy@7,1 90 -> 0, knocked out; tf2a-spy@7,3 90 -> 0, knocked out; MediumCrystal@7,2 2760 -> 2480. */
function grenadierAttacksGunnerFrom205(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [205, 0], knockedOut: true },
        [SPY_71]: { hp: [90, 0], knockedOut: true },
        [SPY_73]: { hp: [90, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2760, 2480] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `205 over ${GUNNER}`,
        `90 over ${SPY_71}`,
        `90 over ${SPY_73}`,
        `280 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 120 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2600 -> 2350. */
function grenadierAttacksGunnerFrom1205(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [120, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2600, 2350] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `120 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 260 -> 0, knocked out; tf2a-spy@7,1 250 -> 0, knocked out; tf2a-spy@7,3 250 -> 0, knocked out; MediumCrystal@7,2 3250 -> 2350. */
function shatterOnMediumCrystalFrom3250(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [260, 0], knockedOut: true },
        [SPY_71]: { hp: [250, 0], knockedOut: true },
        [SPY_73]: { hp: [250, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3250, 2350] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `260 over ${GUNNER}`,
        `250 over ${SPY_71}`,
        `250 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 260 -> 0, knocked out; tf2a-spy@7,1 250 -> 0, knocked out; tf2a-spy@7,3 250 -> 0, knocked out; MediumCrystal@7,2 4000 -> 3100. */
function shatterOnMediumCrystalFrom40004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [260, 0], knockedOut: true },
        [SPY_71]: { hp: [250, 0], knockedOut: true },
        [SPY_73]: { hp: [250, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [4000, 3100] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `260 over ${GUNNER}`,
        `250 over ${SPY_71}`,
        `250 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 180 -> 0, knocked out; tf2a-spy@7,1 250 -> 0, knocked out; tf2a-spy@7,3 250 -> 0, knocked out; MediumCrystal@7,2 3950 -> 3050. */
function shatterOnMediumCrystalFrom39503(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [180, 0], knockedOut: true },
        [SPY_71]: { hp: [250, 0], knockedOut: true },
        [SPY_73]: { hp: [250, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3950, 3050] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `180 over ${GUNNER}`,
        `250 over ${SPY_71}`,
        `250 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 40 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 3300 -> 2800. */
function grenadierAttacksMediumCrystalFrom3300(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [40, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3300, 2800] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `40 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 340 -> 0, knocked out; tf2a-spy@7,1 350 -> 0, knocked out; tf2a-spy@7,3 350 -> 0, knocked out; MediumCrystal@7,2 4050 -> 2850. */
function shatterOnMediumCrystalFrom40503(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 0], knockedOut: true },
        [SPY_71]: { hp: [350, 0], knockedOut: true },
        [SPY_73]: { hp: [350, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [4050, 2850] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `340 over ${GUNNER}`,
        `350 over ${SPY_71}`,
        `350 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 100 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 3100 -> 2700. */
function grenadierAttacksGunnerFrom1005(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [100, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3100, 2700] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `100 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 40 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 3150 -> 2900. */
function grenadierAttacksGunnerFrom402(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [40, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3150, 2900] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `40 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 260 -> 0, knocked out; tf2a-spy@7,1 250 -> 0, knocked out; tf2a-spy@7,3 250 -> 0, knocked out; MediumCrystal@7,2 3700 -> 2800. */
function shatterOnMediumCrystalFrom37003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [260, 0], knockedOut: true },
        [SPY_71]: { hp: [250, 0], knockedOut: true },
        [SPY_73]: { hp: [250, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3700, 2800] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `260 over ${GUNNER}`,
        `250 over ${SPY_71}`,
        `250 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 100 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2950 -> 2550. */
function grenadierAttacksGunnerFrom1006(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [100, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2950, 2550] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `100 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `400 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 160 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2900 -> 2350. */
function grenadierAttacksGunnerFrom1602(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [160, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2900, 2350] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `550 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 40 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 3000 -> 2750. */
function grenadierAttacksGunnerFrom403(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [40, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3000, 2750] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `40 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 240 -> 0, knocked out; tf2a-spy@7,1 290 -> 0, knocked out; tf2a-spy@7,3 290 -> 0, knocked out; MediumCrystal@7,2 3840 -> 2940. */
function shatterOnMediumCrystalFrom3840(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [240, 0], knockedOut: true },
        [SPY_71]: { hp: [290, 0], knockedOut: true },
        [SPY_73]: { hp: [290, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3840, 2940] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `240 over ${GUNNER}`,
        `290 over ${SPY_71}`,
        `290 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 340 -> 0, knocked out; tf2a-spy@7,1 350 -> 0, knocked out; tf2a-spy@7,3 350 -> 0, knocked out; MediumCrystal@7,2 3600 -> 2400. */
function shatterOnMediumCrystalFrom3600(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 0], knockedOut: true },
        [SPY_71]: { hp: [350, 0], knockedOut: true },
        [SPY_73]: { hp: [350, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3600, 2400] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `340 over ${GUNNER}`,
        `350 over ${SPY_71}`,
        `350 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 160 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2750 -> 2200. */
function grenadierAttacksGunnerFrom1603(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [160, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2750, 2200] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `550 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 160 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2600 -> 2050. */
function grenadierAttacksGunnerFrom1604(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [160, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2600, 2050] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `160 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `550 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 400 -> 0, knocked out; tf2a-spy@7,1 390 -> 0, knocked out; tf2a-spy@7,3 390 -> 0, knocked out; MediumCrystal@7,2 3940 -> 2740. */
function shatterOnMediumCrystalFrom39403(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [400, 0], knockedOut: true },
        [SPY_71]: { hp: [390, 0], knockedOut: true },
        [SPY_73]: { hp: [390, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3940, 2740] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `390 over ${SPY_71}`,
        `390 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 100 -> 0, knocked out; tf2a-spy@7,1 90 -> 0, knocked out; tf2a-spy@7,3 90 -> 0, knocked out; MediumCrystal@7,2 3040 -> 2480. */
function grenadierAttacksMediumCrystalFrom3040(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [100, 0], knockedOut: true },
        [SPY_71]: { hp: [90, 0], knockedOut: true },
        [SPY_73]: { hp: [90, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3040, 2480] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `560 over ${MEDIUM_CRYSTAL}`,
        `100 over ${GUNNER}`,
        `90 over ${SPY_71}`,
        `90 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks gunner@6,2: gunner@6,2 40 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 2850 -> 2600. */
function grenadierAttacksGunnerFrom404(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [40, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [2850, 2600] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `40 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
        `250 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 260 -> 0, knocked out; tf2a-spy@7,1 250 -> 0, knocked out; tf2a-spy@7,3 250 -> 0, knocked out; MediumCrystal@7,2 3850 -> 2950. */
function shatterOnMediumCrystalFrom38503(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [260, 0], knockedOut: true },
        [SPY_71]: { hp: [250, 0], knockedOut: true },
        [SPY_73]: { hp: [250, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3850, 2950] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `260 over ${GUNNER}`,
        `250 over ${SPY_71}`,
        `250 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 0, knocked out; tf2a-spy@7,1 450 -> 0, knocked out; tf2a-spy@7,3 450 -> 0, knocked out; MediumCrystal@7,2 4300 -> 2800. */
function shatterOnMediumCrystalFrom43004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 0], knockedOut: true },
        [SPY_71]: { hp: [450, 0], knockedOut: true },
        [SPY_73]: { hp: [450, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [4300, 2800] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `450 over ${SPY_71}`,
        `450 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 180 -> 0, knocked out; tf2a-spy@7,1 250 -> 0, knocked out; tf2a-spy@7,3 250 -> 0, knocked out; MediumCrystal@7,2 3800 -> 2900. */
function shatterOnMediumCrystalFrom38002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [180, 0], knockedOut: true },
        [SPY_71]: { hp: [250, 0], knockedOut: true },
        [SPY_73]: { hp: [250, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3800, 2900] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `180 over ${GUNNER}`,
        `250 over ${SPY_71}`,
        `250 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 40 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 3150 -> 2650. */
function grenadierAttacksMediumCrystalFrom3150(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [40, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3150, 2650] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `40 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 0, knocked out; tf2a-spy@7,1 450 -> 0, knocked out; tf2a-spy@7,3 450 -> 0, knocked out; MediumCrystal@7,2 4150 -> 2650. */
function shatterOnMediumCrystalFrom41503(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 0], knockedOut: true },
        [SPY_71]: { hp: [450, 0], knockedOut: true },
        [SPY_73]: { hp: [450, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [4150, 2650] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `450 over ${SPY_71}`,
        `450 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 0, knocked out; tf2a-spy@7,1 450 -> 0, knocked out; tf2a-spy@7,3 450 -> 0, knocked out; MediumCrystal@7,2 4000 -> 2500. */
function shatterOnMediumCrystalFrom40005(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 0], knockedOut: true },
        [SPY_71]: { hp: [450, 0], knockedOut: true },
        [SPY_73]: { hp: [450, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [4000, 2500] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `450 over ${SPY_71}`,
        `450 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 180 -> 0, knocked out; tf2a-spy@7,1 250 -> 0, knocked out; tf2a-spy@7,3 250 -> 0, knocked out; MediumCrystal@7,2 3650 -> 2750. */
function shatterOnMediumCrystalFrom36502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [180, 0], knockedOut: true },
        [SPY_71]: { hp: [250, 0], knockedOut: true },
        [SPY_73]: { hp: [250, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3650, 2750] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `180 over ${GUNNER}`,
        `250 over ${SPY_71}`,
        `250 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** grenadier@4,2 attacks MediumCrystal@7,2: gunner@6,2 40 -> 0, knocked out; tf2a-spy@7,1 50 -> 0, knocked out; tf2a-spy@7,3 50 -> 0, knocked out; MediumCrystal@7,2 3000 -> 2500. */
function grenadierAttacksMediumCrystalFrom3000(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [40, 0], knockedOut: true },
        [SPY_71]: { hp: [50, 0], knockedOut: true },
        [SPY_73]: { hp: [50, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3000, 2500] },
      },
      clips: {
        [GRENADIER]: ["IdleActive", "Attack", "IdleFull"],
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        GRENADIER_ATTACK_THROW_REV1,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [
        `500 over ${MEDIUM_CRYSTAL}`,
        `40 over ${GUNNER}`,
        `50 over ${SPY_71}`,
        `50 over ${SPY_73}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 340 -> 0, knocked out; tf2a-spy@7,1 350 -> 0, knocked out; tf2a-spy@7,3 350 -> 0, knocked out; MediumCrystal@7,2 3450 -> 2250. */
function shatterOnMediumCrystalFrom3450(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 0], knockedOut: true },
        [SPY_71]: { hp: [350, 0], knockedOut: true },
        [SPY_73]: { hp: [350, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3450, 2250] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `340 over ${GUNNER}`,
        `350 over ${SPY_71}`,
        `350 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 500 -> 0, knocked out; tf2a-spy@7,1 450 -> 0, knocked out; tf2a-spy@7,3 450 -> 0, knocked out; MediumCrystal@7,2 3400 -> 1900. */
function shatterOnMediumCrystalFrom34002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [500, 0], knockedOut: true },
        [SPY_71]: { hp: [450, 0], knockedOut: true },
        [SPY_73]: { hp: [450, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3400, 1900] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `500 over ${GUNNER}`,
        `450 over ${SPY_71}`,
        `450 over ${SPY_73}`,
        `1500 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 340 -> 0, knocked out; tf2a-spy@7,1 350 -> 0, knocked out; tf2a-spy@7,3 350 -> 0, knocked out; MediumCrystal@7,2 3300 -> 2100. */
function shatterOnMediumCrystalFrom3300(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [340, 0], knockedOut: true },
        [SPY_71]: { hp: [350, 0], knockedOut: true },
        [SPY_73]: { hp: [350, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3300, 2100] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `340 over ${GUNNER}`,
        `350 over ${SPY_71}`,
        `350 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 400 -> 0, knocked out; tf2a-spy@7,1 390 -> 0, knocked out; tf2a-spy@7,3 390 -> 0, knocked out; MediumCrystal@7,2 3640 -> 2440. */
function shatterOnMediumCrystalFrom3640(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [400, 0], knockedOut: true },
        [SPY_71]: { hp: [390, 0], knockedOut: true },
        [SPY_73]: { hp: [390, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3640, 2440] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `400 over ${GUNNER}`,
        `390 over ${SPY_71}`,
        `390 over ${SPY_73}`,
        `1200 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 240 -> 0, knocked out; tf2a-spy@7,1 290 -> 0, knocked out; tf2a-spy@7,3 290 -> 0, knocked out; MediumCrystal@7,2 3690 -> 2790. */
function shatterOnMediumCrystalFrom3690(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [240, 0], knockedOut: true },
        [SPY_71]: { hp: [290, 0], knockedOut: true },
        [SPY_73]: { hp: [290, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3690, 2790] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `240 over ${GUNNER}`,
        `290 over ${SPY_71}`,
        `290 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** shatter on MediumCrystal@7,2: gunner@6,2 190 -> 0, knocked out; tf2a-spy@7,1 260 -> 0, knocked out; tf2a-spy@7,3 260 -> 0, knocked out; MediumCrystal@7,2 3660 -> 2760. */
function shatterOnMediumCrystalFrom36602(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GUNNER]: { hp: [190, 0], knockedOut: true },
        [SPY_71]: { hp: [260, 0], knockedOut: true },
        [SPY_73]: { hp: [260, 0], knockedOut: true },
        [MEDIUM_CRYSTAL]: { hp: [3660, 2760] },
      },
      clips: {
        [GUNNER]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_71]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_73]: ["KnockedOut", "KnockedOutIdle"],
        [MEDIUM_CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        ITEM_PICKUP_DRILL,
        ITEM_DRILL,
        DAMAGED_01,
        KO_PUNCH,
        GUNNER_KO,
        DAMAGE_1,
        KO_PUNCH,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `190 over ${GUNNER}`,
        `260 over ${SPY_71}`,
        `260 over ${SPY_73}`,
        `900 over ${MEDIUM_CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

const ENDING_1: Record<string, string> = {
  [SCOUT_84]: "Cheer",
  [SCOUT_80]: "Cheer",
  [GRENADIER]: "Cheer",
  [GUNNER]: "KnockedOutIdle",
  [SPY_71]: "KnockedOutIdle",
  [SPY_73]: "KnockedOutIdle",
  [MEDIUM_CRYSTAL]: "Defeated",
  [ENGINEER]: "Cheer",
};
const ENDING_2: Record<string, string> = {
  [SCOUT_84]: "Cheer",
  [SCOUT_80]: "Cheer",
  [GRENADIER]: "Cheer",
  [GUNNER]: "KnockedOut",
  [SPY_71]: "KnockedOut",
  [SPY_73]: "KnockedOut",
  [MEDIUM_CRYSTAL]: "Damaged",
  [ENGINEER]: "Cheer",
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
    "challenge529",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge516", SUPER_PACK),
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
  name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
  acts: [
    [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
    [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
    [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
    [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8206(3, 0)],
    [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6101(2, 0)],
    [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom400(1, 0)],
    [
      `shatter on ${MEDIUM_CRYSTAL}`,
      wins(shatterOnMediumCrystalFrom36602(0, 0)),
    ],
  ],
  ending: ENDING_1,
  rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
  gaps: [
    ...TF2_SOUNDS_MISSING,
    ...spyDeathsUnheard([SPY_71, SPY_73]),
    ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
  ],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5001(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom3401(1, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom41004(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5001(2, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(1, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom42003(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5001(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom42001(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom401(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom44001(3, 0),
      ],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5801(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom41001(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1201(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(3, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6602(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5002(1, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom39003(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(2, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5003(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom39003(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks MediumCrystal@7,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom45001(4, 0),
      ],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom7401(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5802(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4201(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom35501(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks MediumCrystal@7,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom45001(4, 0),
      ],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom43001(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4401(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2801(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1202(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom44001(3, 0),
      ],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom42002(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2802(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1203(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6603(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5004(1, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom37503(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(3, 0, "8,0")],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(2, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6604(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom38502(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(3, 0, "8,0")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6605(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom40001(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1001(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(3, 0, "8,4")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6602(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5005(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom37503(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(3, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom44001(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2601(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1001(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom44002(3, 0),
      ],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5803(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4202(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom34001(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom44002(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom3601(2, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom3250(1, 0),
      ],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1204(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6606(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom4120(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1501(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, tf2a-scout@8,4 moves to 2,4, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(3, 0, "8,4")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8203(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6607(1, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom37002(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(3, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6608(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom38501(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1002(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, tf2a-scout@8,4 moves to 2,4, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(3, 0, "8,4")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8203(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6609(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom35502(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(3, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8204(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom39501(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1601(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom45001(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4203(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2602(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1003(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8205(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom4070(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom2101(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,4 moves to 2,4, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(4, 0, "8,4")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(3, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom42501(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2603(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1002(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(4, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8203(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6607(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom37001(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1003(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(4, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(3, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom45001(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4204(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom2101(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6603(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5004(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom3402(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom35002(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom45002(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5201(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom3602(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2001(1, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        wins(grenadierAttacksMediumCrystalFrom2850(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(4, 0)],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom66010(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom3970(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1502(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom45002(3, 0),
      ],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom715(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom505(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3380(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8206(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6101(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom39401(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1004(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8206(3, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(2, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6102(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3790(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8206(3, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(2, 0, "8,4")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom42201(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom2102(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom45002(3, 0),
      ],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom39402(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom415(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom205(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom45003(4, 0),
      ],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom40002(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4402(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2803(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1205(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom45003(4, 0),
      ],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom7402(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5804(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4205(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3250(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom45001(4, 0),
      ],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom7403(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5801(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4206(1, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom40004(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5001(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom3403(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom39503(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5001(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom42001(1, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        wins(grenadierAttacksMediumCrystalFrom3300(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(2, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5006(1, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom40503(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(2, 0, "8,0")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom43002(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1005(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(2, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom43002(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1005(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom43003(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2002(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom402(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom44001(3, 0),
      ],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5805(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4207(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom37003(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(3, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6602(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom41501(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1006(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(3, 0, "8,0")],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(2, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom44003(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1602(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(3, 0, "8,4")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6602(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom41501(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1006(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6602(3, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom41502(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2003(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom403(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6606(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4501(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3840(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6603(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5007(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(3, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(2, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom42502(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1603(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, tf2a-scout@8,4 moves to 2,4, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(3, 0, "8,4")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8203(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom41002(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1604(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,4 moves to 2,4, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(4, 0, "8,4")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6603(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5007(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, shatter on MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8206(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6101(2, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(1, 0, "8,0")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom39403(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8206(3, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom42202(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom310(1, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        wins(grenadierAttacksMediumCrystalFrom3040(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8206(3, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(2, 0, "8,0")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom42201(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom2102(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6603(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5004(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom37501(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom404(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5001(2, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(1, 0, "8,0")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom42003(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom43001(2, 0),
      ],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4208(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom38503(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(2, 0, "8,0")],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(1, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom43004(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(2, 0, "8,4")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5006(1, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom40503(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5006(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom3404(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom38002(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5006(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom40501(1, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        wins(grenadierAttacksMediumCrystalFrom3150(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(3, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6602(2, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(1, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom41503(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6603(2, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(1, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom40005(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6602(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5002(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom3405(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom36502(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6602(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5002(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom39001(1, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        wins(grenadierAttacksMediumCrystalFrom3000(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(3, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6608(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5008(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3450(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(3, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8204(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom66011(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom34002(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8203(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6607(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5009(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3300(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8205(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6103(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3640(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,4 moves to 2,4, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(4, 0, "8,4")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(3, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6608(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5008(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3450(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(4, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8203(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6607(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5009(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3300(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(4, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8205(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6103(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3640(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(4, 0)],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom66010(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4502(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3690(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, shatter on MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8206(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6101(2, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(1, 0, "8,4")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom39403(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8206(3, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(2, 0, "8,4")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6102(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3790(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6602(3, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom4150(2, 0),
      ],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom36501(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1204(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom44002(3, 0),
      ],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom39002(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2804(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1204(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom45002(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5202(2, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom3320(1, 0),
      ],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom205(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(3, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom45003(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom320(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1601(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6603(3, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom4000(2, 0),
      ],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom35001(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1205(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(4, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom4250(3, 0),
      ],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom37502(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2803(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1205(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(4, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom42503(3, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom3350(2, 0),
      ],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2803(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1205(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8206(3, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom4220(2, 0),
      ],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom36601(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom205(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom43002(2, 0),
      ],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4201(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom35501(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks MediumCrystal@7,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom45001(4, 0),
      ],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom7401(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5802(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom38001(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1202(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks MediumCrystal@7,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom45001(4, 0),
      ],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom7401(3, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom40502(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2801(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1202(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(3, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom44002(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom3603(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1501(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, grenadier@4,2 attacks gunner@6,2, tf2a-scout@8,4 moves to 2,4, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(3, 0)],
      [`${SCOUT_84} moves to 2,4`, scoutMovesTo24(2, 0, "8,4")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom66012(1, 0)],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom37002(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6603(3, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom40003(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2001(1, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        wins(grenadierAttacksMediumCrystalFrom2850(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom45002(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5201(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom3602(2, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom3100(1, 0),
      ],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1205(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom43003(2, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom3400(1, 0),
      ],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1202(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8202(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6603(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5004(2, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom3750(1, 0),
      ],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3250(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom45002(3, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom36001(2, 0),
      ],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom415(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom205(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-scout@8,0 moves to 2,0, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${SCOUT_80} moves to 2,0`, scoutMovesTo20(4, 0, "8,0")],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8203(3, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom41003(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2602(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1003(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom45002(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5201(3, 0)],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom3604(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1502(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5001(2, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom42001(1, 0),
      ],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(1, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(1, 0, "0,2")],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom40004(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6602(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5002(2, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom3900(1, 0),
      ],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom34001(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom45002(4, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom36002(3, 0),
      ],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom4402(2, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2803(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1205(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5001(2, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(2, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(2, 0, "0,2")],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom42002(1, 0),
      ],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom37003(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom44001(3, 0),
      ],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5805(2, 0)],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom39502(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1203(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6601(3, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(3, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(3, 0, "0,2")],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom5006(2, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom4050(1, 0),
      ],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom35501(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "grenadier@4,2 attacks gunner@6,2, tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, shatter on MediumCrystal@7,2, grenadier@4,2 attacks MediumCrystal@7,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2",
    acts: [
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8201(4, 0)],
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(4, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(4, 0, "0,2")],
      [`shatter on ${MEDIUM_CRYSTAL}`, shatterOnMediumCrystalFrom44002(3, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom3500(2, 0),
      ],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom2804(1, 0)],
      [
        `${GRENADIER} attacks ${GUNNER}`,
        wins(grenadierAttacksGunnerFrom1204(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
  {
    name: "tf2a-engineer at 0,2, tf2a-engineer@0,2 moves to 2,2, tf2a-engineer@0,2 heals grenadier@4,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks gunner@6,2, grenadier@4,2 attacks MediumCrystal@7,2, shatter on MediumCrystal@7,2",
    acts: [
      [`tf2a-engineer at 0,2`, tf2aengineerAt02(5, 0)],
      [`${ENGINEER} moves to 2,2`, engineerMovesTo22(5, 0, "0,2")],
      [`${ENGINEER} heals ${GRENADIER}`, engineerHealsGrenadier(4, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom8206(3, 0)],
      [`${GRENADIER} attacks ${GUNNER}`, grenadierAttacksGunnerFrom6101(2, 0)],
      [
        `${GRENADIER} attacks ${MEDIUM_CRYSTAL}`,
        grenadierAttacksMediumCrystalFrom3940(1, 0),
      ],
      [
        `shatter on ${MEDIUM_CRYSTAL}`,
        wins(shatterOnMediumCrystalFrom3380(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, "bazooka", "engineer", null, "paladin", "gunner"],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...spyDeathsUnheard([SPY_71, SPY_73]),
      ...cantCelebrate([MEDIUM_CRYSTAL], "Defeated"),
    ],
  },
];

describe("challenge529 Traitors", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge529",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(SCOUT_84, 650, 650, "IdleFull"),
          standing(SCOUT_80, 650, 650, "IdleFull"),
          standing(GRENADIER, 800, 800, "IdleFull"),
          standing(GUNNER, 820, 880, "Idle"),
          standing(SPY_71, 650, 650, "IdleFull"),
          standing(SPY_73, 650, 650, "IdleFull"),
          { ...standing(ENGINEER, 0, 800, "KnockedOutIdle"), knockedOut: true },
          { ...standing(HEAVY, 0, 1100, "KnockedOutIdle"), knockedOut: true },
          standing(MEDIUM_CRYSTAL, 4500, 4500, "IdleFull"),
        ]);
        deepEqual(board.game.rack, [
          "shatter",
          "bazooka",
          "engineer",
          "tf2a-engineer",
          "paladin",
          "gunner",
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
      "challenge529",
      async (board) => {
        await board.tapNote();
        // The grenadier walks: a scout's sandvich would be used up by its first walk.
        await runsOutOfActionPoints(
          board,
          [
            [GRENADIER, "4,1"],
            [GRENADIER, "4,2"],
            [GRENADIER, "4,3"],
            [GRENADIER, "4,2"],
            [GRENADIER, "4,1"],
          ],
          "3,2",
        );
      },
      [...TF2_SOUNDS_MISSING],
    ));

  it("wins: the TF2 engineer comes on and stomps both bodies, upgrades the grenadier, three grenades at the gunner, and the shatter on the crystal takes all three", () =>
    withBoard("challenge529", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge529", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
