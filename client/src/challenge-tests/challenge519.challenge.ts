// Super Challenge Pack 9/30, "Make Some Room!": a wizard, a knight and an
// impaler on 480, with a ninja in a weapon and a scroll, a void monk and
// another knight knocked out, and an inferno, a Soul Harvest and a scroll on
// the dock, against four priestesses round the enemy's crystal at 6,2, on
// 2700; destroy it within 5 AP. See harness.ts for how the board is played and
// what each Step records, and expected.ts for what every challenge shares.
//
// The ninja, in his weapon and scroll, takes all 2700 in one big blow from the
// Power square at 7,2 beside the crystal - but he's knocked out, and a
// priestess stands on the square. The impaler spears her and pulls her off it,
// to 7,1. Soul Harvest, cast almost anywhere among the priestesses, revives
// the ninja on its share (re/README.md "Soul Harvest"). Then he gets onto the
// square: by trading places with the impaler once it has walked onto it, or
// with the knight at 8,4 and walking on from there. The lines differ in where
// the Soul Harvest goes and in what order; they were picked from a fast replay
// of all 168 winning orders (see challenge508) and then played in full.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CRYSTAL_KILL,
  DAMAGE,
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

const NINJA = "ninja@0,4";
const WIZARD = "wizard@1,3";
const VOIDMONK = "voidmonk@4,3";
const KNIGHT_31 = "knight@3,1";
const KNIGHT_84 = "knight@8,4";
const IMPALER = "impaler@7,0";
const PRIESTESS_52 = "priestess@5,2";
const PRIESTESS_61 = "priestess@6,1";
const PRIESTESS_63 = "priestess@6,3";
const PRIESTESS_72 = "priestess@7,2";
const CRYSTAL_22 = "Crystal@2,2";
const CRYSTAL_62 = "Crystal@6,2";

const IMPALER_ATTACK_THROW_SPEAR = "sound/DE-Impaler_Attack_Throw_Spear.mp3";
const LAND_SWORD = "sound/Game_Land_Sword.mp3";
const PICKUP_CHARACTER_TILE_GENERIC =
  "sound/Game_Pickup_CharacterTile_Generic.mp3";
const DARK_ELF_INFERNO_EXPLOSION = "sound/Civ_DarkElf_Inferno_Explosion.mp3";
const REVIVE = "sound/Game_Revive.mp3";
const NINJA_DEPLOY_SMOKE_BOMB_VANISH =
  "sound/Civ_Ninja_Deploy_SmokeBomb_Vanish.mp3";
const NINJA_DEPLOY_SMOKE_BOMB_OPTION2 =
  "sound/Civ_Ninja_Deploy_SmokeBomb_Option2.mp3";
const NINJA_ATTACK_CLOSE_RANGE = "sound/Civ_Human_Ninja_Attack_CloseRange.mp3";
const CRYSTAL_DESTROY = "sound/Game_Crystal_Destroy.mp3";
const CRYSTAL_DAMAGE_1 = "sound/Game_Crystal_Damage_1.mp3";

/** Who cheers when the board is won. */
const TEAM = [
  NINJA,
  WIZARD,
  VOIDMONK,
  KNIGHT_31,
  KNIGHT_84,
  IMPALER,
  CRYSTAL_22,
];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [
  PRIESTESS_52,
  PRIESTESS_61,
  PRIESTESS_63,
  PRIESTESS_72,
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

/** impaler@7,0 attacks priestess@7,2: impaler@7,0 480 -> 580; priestess@7,2 720 -> 420, to 7,1. */
function impalerAttacksPriestessFrom7201(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [480, 580] },
        [PRIESTESS_72]: { hp: [720, 420], at: ["7,2", "7,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "Idle"],
        [PRIESTESS_72]: ["Damaged", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+100 over ${IMPALER}`, `300 over ${PRIESTESS_72}`],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@7,0 moves to 7,2. */
function impalerMovesTo72(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [IMPALER]: { at: [from, "7,2"] } },
      clips: { [IMPALER]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS, LAND_SWORD],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,1: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 580 -> 590; priestess@5,2 520 -> 420. */
function arealeechAt41From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [580, 590] },
        [PRIESTESS_52]: { hp: [520, 420] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 swaps with impaler@7,0: impaler@7,0 to 0,4. */
function ninjaSwapsWithImpaler1(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { at: [from, "7,2"] },
        [IMPALER]: { at: ["7,2", "0,4"] },
      },
      clips: { [NINJA]: ["IdleActive", "IdleWeak", "Ability", "IdleWeak"] },
      sounds: [
        SELECT,
        PONDER,
        NINJA_DEPLOY_SMOKE_BOMB_VANISH,
        NINJA_DEPLOY_SMOKE_BOMB_OPTION2,
        LAND_SWORD,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,2: ninja@0,4 0 -> 35; wizard@1,3 800 -> 835; voidmonk@4,3 0 -> 35; knight@3,1 0 -> 35; knight@8,4 1000 -> 1035; impaler@7,0 480 -> 515; priestess@5,2 520 -> 420; priestess@6,1 280 -> 180; priestess@6,3 200 -> 100; Crystal@6,2 2700 -> 2600. */
function arealeechAt52From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 35], knockedOut: false },
        [WIZARD]: { hp: [800, 835] },
        [VOIDMONK]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1035] },
        [IMPALER]: { hp: [480, 515] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_63}`,
        `100 over ${CRYSTAL_62}`,
        `+35 over ${NINJA}`,
        `+35 over ${WIZARD}`,
        `+35 over ${VOIDMONK}`,
        `+35 over ${KNIGHT_31}`,
        `+35 over ${KNIGHT_84}`,
        `+35 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@7,0 attacks priestess@7,2: impaler@7,0 515 -> 615; priestess@7,2 720 -> 420, to 7,1. */
function impalerAttacksPriestessFrom7202(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [515, 615] },
        [PRIESTESS_72]: { hp: [720, 420], at: ["7,2", "7,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "Idle"],
        [PRIESTESS_72]: ["Damaged", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+100 over ${IMPALER}`, `300 over ${PRIESTESS_72}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,0: ninja@0,4 0 -> 20; wizard@1,3 800 -> 820; voidmonk@4,3 0 -> 20; knight@3,1 0 -> 20; knight@8,4 1000 -> 1020; impaler@7,0 580 -> 600; priestess@6,1 280 -> 180; priestess@7,2 420 -> 320. */
function arealeechAt60From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 20], knockedOut: false },
        [WIZARD]: { hp: [800, 820] },
        [VOIDMONK]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1020] },
        [IMPALER]: { hp: [580, 600] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_72]: { hp: [420, 320] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_72}`,
        `+20 over ${NINJA}`,
        `+20 over ${WIZARD}`,
        `+20 over ${VOIDMONK}`,
        `+20 over ${KNIGHT_31}`,
        `+20 over ${KNIGHT_84}`,
        `+20 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,1: ninja@0,4 0 -> 20; wizard@1,3 800 -> 820; voidmonk@4,3 0 -> 20; knight@3,1 0 -> 20; knight@8,4 1000 -> 1020; impaler@7,0 480 -> 500; priestess@6,1 280 -> 180; priestess@7,2 720 -> 620; Crystal@6,2 2700 -> 2600. */
function arealeechAt71From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 20], knockedOut: false },
        [WIZARD]: { hp: [800, 820] },
        [VOIDMONK]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1020] },
        [IMPALER]: { hp: [480, 500] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_72]: { hp: [720, 620] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "Idle"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_72}`,
        `100 over ${CRYSTAL_62}`,
        `+20 over ${NINJA}`,
        `+20 over ${WIZARD}`,
        `+20 over ${VOIDMONK}`,
        `+20 over ${KNIGHT_31}`,
        `+20 over ${KNIGHT_84}`,
        `+20 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@7,0 attacks priestess@7,2: impaler@7,0 500 -> 600; priestess@7,2 620 -> 320, to 7,1. */
function impalerAttacksPriestessFrom6201(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [500, 600] },
        [PRIESTESS_72]: { hp: [620, 320], at: ["7,2", "7,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "Idle"],
        [PRIESTESS_72]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+100 over ${IMPALER}`, `300 over ${PRIESTESS_72}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,1: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@7,2 720 -> 620. */
function arealeechAt81From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_72]: { hp: [720, 620] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_72}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@7,0 attacks priestess@7,2: impaler@7,0 490 -> 590; priestess@7,2 620 -> 320, to 7,1. */
function impalerAttacksPriestessFrom6202(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [490, 590] },
        [PRIESTESS_72]: { hp: [620, 320], at: ["7,2", "7,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "Idle"],
        [PRIESTESS_72]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+100 over ${IMPALER}`, `300 over ${PRIESTESS_72}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,1: ninja@0,4 0 -> 20; wizard@1,3 800 -> 820; voidmonk@4,3 0 -> 20; knight@3,1 0 -> 20; knight@8,4 1000 -> 1020; impaler@7,0 580 -> 600; priestess@5,2 520 -> 420; priestess@6,1 280 -> 180; Crystal@6,2 2700 -> 2600. */
function arealeechAt51From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 20], knockedOut: false },
        [WIZARD]: { hp: [800, 820] },
        [VOIDMONK]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1020] },
        [IMPALER]: { hp: [580, 600] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_61}`,
        `100 over ${CRYSTAL_62}`,
        `+20 over ${NINJA}`,
        `+20 over ${WIZARD}`,
        `+20 over ${VOIDMONK}`,
        `+20 over ${KNIGHT_31}`,
        `+20 over ${KNIGHT_84}`,
        `+20 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 swaps with knight@8,4: knight@8,4 to 0,4. */
function ninjaSwapsWithKnight(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { at: [from, "8,4"] },
        [KNIGHT_84]: { at: ["8,4", "0,4"] },
      },
      clips: { [NINJA]: ["IdleActive", "IdleWeak", "Ability", "IdleWeak"] },
      sounds: [
        SELECT,
        PONDER,
        NINJA_DEPLOY_SMOKE_BOMB_VANISH,
        NINJA_DEPLOY_SMOKE_BOMB_OPTION2,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 moves to 7,2. */
function ninjaMovesTo72(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [NINJA]: { at: [from, "7,2"] } },
      clips: { [NINJA]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS, LAND_SWORD],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,4: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 580 -> 590; priestess@6,3 200 -> 100. */
function arealeechAt64From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [580, 590] },
        [PRIESTESS_63]: { hp: [200, 100] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_63}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,2: ninja@0,4 0 -> 45; wizard@1,3 800 -> 845; voidmonk@4,3 0 -> 45; knight@3,1 0 -> 45; knight@8,4 1000 -> 1045; impaler@7,0 580 -> 625; priestess@5,2 520 -> 420; priestess@6,1 280 -> 180; priestess@6,3 200 -> 100; priestess@7,2 420 -> 320; Crystal@6,2 2700 -> 2600. */
function arealeechAt62From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 45], knockedOut: false },
        [WIZARD]: { hp: [800, 845] },
        [VOIDMONK]: { hp: [0, 45], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 45], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1045] },
        [IMPALER]: { hp: [580, 625] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [PRIESTESS_72]: { hp: [420, 320] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_63}`,
        `100 over ${PRIESTESS_72}`,
        `100 over ${CRYSTAL_62}`,
        `+45 over ${NINJA}`,
        `+45 over ${WIZARD}`,
        `+45 over ${VOIDMONK}`,
        `+45 over ${KNIGHT_31}`,
        `+45 over ${KNIGHT_84}`,
        `+45 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,3: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 580 -> 590; priestess@6,3 200 -> 100; Crystal@6,2 2700 -> 2600. */
function arealeechAt73From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [580, 590] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_63}`,
        `100 over ${CRYSTAL_62}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,3: ninja@0,4 0 -> 35; wizard@1,3 800 -> 835; voidmonk@4,3 0 -> 35; knight@3,1 0 -> 35; knight@8,4 1000 -> 1035; impaler@7,0 480 -> 515; priestess@5,2 520 -> 420; priestess@6,3 200 -> 100; priestess@7,2 720 -> 620; Crystal@6,2 2700 -> 2600. */
function arealeechAt63From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 35], knockedOut: false },
        [WIZARD]: { hp: [800, 835] },
        [VOIDMONK]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1035] },
        [IMPALER]: { hp: [480, 515] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [PRIESTESS_72]: { hp: [720, 620] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "Idle"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_63}`,
        `100 over ${PRIESTESS_72}`,
        `100 over ${CRYSTAL_62}`,
        `+35 over ${NINJA}`,
        `+35 over ${WIZARD}`,
        `+35 over ${VOIDMONK}`,
        `+35 over ${KNIGHT_31}`,
        `+35 over ${KNIGHT_84}`,
        `+35 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@7,0 attacks priestess@7,2: impaler@7,0 515 -> 615; priestess@7,2 620 -> 320, to 7,1. */
function impalerAttacksPriestessFrom6203(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [515, 615] },
        [PRIESTESS_72]: { hp: [620, 320], at: ["7,2", "7,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "Idle"],
        [PRIESTESS_72]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+100 over ${IMPALER}`, `300 over ${PRIESTESS_72}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,2: ninja@0,4 0 -> 45; wizard@1,3 800 -> 845; voidmonk@4,3 0 -> 45; knight@3,1 0 -> 45; knight@8,4 1000 -> 1045; impaler@7,0 480 -> 525; priestess@5,2 520 -> 420; priestess@6,1 280 -> 180; priestess@6,3 200 -> 100; priestess@7,2 720 -> 620; Crystal@6,2 2700 -> 2600. */
function arealeechAt62From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 45], knockedOut: false },
        [WIZARD]: { hp: [800, 845] },
        [VOIDMONK]: { hp: [0, 45], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 45], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1045] },
        [IMPALER]: { hp: [480, 525] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [PRIESTESS_72]: { hp: [720, 620] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "Idle"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_63}`,
        `100 over ${PRIESTESS_72}`,
        `100 over ${CRYSTAL_62}`,
        `+45 over ${NINJA}`,
        `+45 over ${WIZARD}`,
        `+45 over ${VOIDMONK}`,
        `+45 over ${KNIGHT_31}`,
        `+45 over ${KNIGHT_84}`,
        `+45 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@7,0 attacks priestess@7,2: impaler@7,0 525 -> 625; priestess@7,2 620 -> 320, to 7,1. */
function impalerAttacksPriestessFrom6204(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [525, 625] },
        [PRIESTESS_72]: { hp: [620, 320], at: ["7,2", "7,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "Idle"],
        [PRIESTESS_72]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+100 over ${IMPALER}`, `300 over ${PRIESTESS_72}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,0: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@6,1 280 -> 180. */
function arealeechAt50From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_61]: { hp: [280, 180] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_61}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@7,0 attacks priestess@7,2: impaler@7,0 490 -> 590; priestess@7,2 720 -> 420, to 7,1. */
function impalerAttacksPriestessFrom7203(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [490, 590] },
        [PRIESTESS_72]: { hp: [720, 420], at: ["7,2", "7,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "Idle"],
        [PRIESTESS_72]: ["Damaged", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+100 over ${IMPALER}`, `300 over ${PRIESTESS_72}`],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 swaps with impaler@7,0: impaler@7,0 to 0,4. */
function ninjaSwapsWithImpaler2(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { at: [from, "7,0"] },
        [IMPALER]: { at: ["7,0", "0,4"] },
      },
      clips: { [NINJA]: ["IdleActive", "IdleWeak", "Ability", "IdleWeak"] },
      sounds: [
        SELECT,
        PONDER,
        NINJA_DEPLOY_SMOKE_BOMB_VANISH,
        NINJA_DEPLOY_SMOKE_BOMB_OPTION2,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,3: ninja@0,4 0 -> 20; wizard@1,3 800 -> 820; voidmonk@4,3 0 -> 20; knight@3,1 0 -> 20; knight@8,4 1000 -> 1020; impaler@7,0 480 -> 500; priestess@5,2 520 -> 420; priestess@6,3 200 -> 100; Crystal@6,2 2700 -> 2600. */
function arealeechAt53From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 20], knockedOut: false },
        [WIZARD]: { hp: [800, 820] },
        [VOIDMONK]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1020] },
        [IMPALER]: { hp: [480, 500] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_63}`,
        `100 over ${CRYSTAL_62}`,
        `+20 over ${NINJA}`,
        `+20 over ${WIZARD}`,
        `+20 over ${VOIDMONK}`,
        `+20 over ${KNIGHT_31}`,
        `+20 over ${KNIGHT_84}`,
        `+20 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@7,0 attacks priestess@7,2: impaler@7,0 500 -> 600; priestess@7,2 720 -> 420, to 7,1. */
function impalerAttacksPriestessFrom7204(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [500, 600] },
        [PRIESTESS_72]: { hp: [720, 420], at: ["7,2", "7,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "Idle"],
        [PRIESTESS_72]: ["Damaged", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+100 over ${IMPALER}`, `300 over ${PRIESTESS_72}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,4: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 580 -> 590; priestess@6,3 200 -> 100. */
function arealeechAt74From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [580, 590] },
        [PRIESTESS_63]: { hp: [200, 100] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_63}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,1: ninja@0,4 0 -> 35; wizard@1,3 800 -> 835; voidmonk@4,3 0 -> 35; knight@3,1 0 -> 35; knight@8,4 1000 -> 1035; impaler@7,0 480 -> 515; priestess@5,2 520 -> 420; priestess@6,1 280 -> 180; priestess@7,2 720 -> 620; Crystal@6,2 2700 -> 2600. */
function arealeechAt61From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 35], knockedOut: false },
        [WIZARD]: { hp: [800, 835] },
        [VOIDMONK]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1035] },
        [IMPALER]: { hp: [480, 515] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_72]: { hp: [720, 620] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "Idle"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_72}`,
        `100 over ${CRYSTAL_62}`,
        `+35 over ${NINJA}`,
        `+35 over ${WIZARD}`,
        `+35 over ${VOIDMONK}`,
        `+35 over ${KNIGHT_31}`,
        `+35 over ${KNIGHT_84}`,
        `+35 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,2: ninja@0,4 0 -> 35; wizard@1,3 800 -> 835; voidmonk@4,3 0 -> 35; knight@3,1 0 -> 35; knight@8,4 1000 -> 1035; impaler@7,0 580 -> 615; priestess@6,1 280 -> 180; priestess@6,3 200 -> 100; priestess@7,2 420 -> 320; Crystal@6,2 2700 -> 2600. */
function arealeechAt72From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 35], knockedOut: false },
        [WIZARD]: { hp: [800, 835] },
        [VOIDMONK]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1035] },
        [IMPALER]: { hp: [580, 615] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [PRIESTESS_72]: { hp: [420, 320] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_63}`,
        `100 over ${PRIESTESS_72}`,
        `100 over ${CRYSTAL_62}`,
        `+35 over ${NINJA}`,
        `+35 over ${WIZARD}`,
        `+35 over ${VOIDMONK}`,
        `+35 over ${KNIGHT_31}`,
        `+35 over ${KNIGHT_84}`,
        `+35 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,2: ninja@0,4 0 -> 35; wizard@1,3 800 -> 835; voidmonk@4,3 0 -> 35; knight@3,1 0 -> 35; knight@8,4 1000 -> 1035; impaler@7,0 580 -> 615; priestess@5,2 520 -> 420; priestess@6,1 280 -> 180; priestess@6,3 200 -> 100; Crystal@6,2 2700 -> 2600. */
function arealeechAt52From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 35], knockedOut: false },
        [WIZARD]: { hp: [800, 835] },
        [VOIDMONK]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1035] },
        [IMPALER]: { hp: [580, 615] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_63}`,
        `100 over ${CRYSTAL_62}`,
        `+35 over ${NINJA}`,
        `+35 over ${WIZARD}`,
        `+35 over ${VOIDMONK}`,
        `+35 over ${KNIGHT_31}`,
        `+35 over ${KNIGHT_84}`,
        `+35 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,1: ninja@0,4 0 -> 20; wizard@1,3 800 -> 820; voidmonk@4,3 0 -> 20; knight@3,1 0 -> 20; knight@8,4 1000 -> 1020; impaler@7,0 580 -> 600; priestess@6,1 280 -> 180; priestess@7,2 420 -> 320; Crystal@6,2 2700 -> 2600. */
function arealeechAt71From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 20], knockedOut: false },
        [WIZARD]: { hp: [800, 820] },
        [VOIDMONK]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1020] },
        [IMPALER]: { hp: [580, 600] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_72]: { hp: [420, 320] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_72}`,
        `100 over ${CRYSTAL_62}`,
        `+20 over ${NINJA}`,
        `+20 over ${WIZARD}`,
        `+20 over ${VOIDMONK}`,
        `+20 over ${KNIGHT_31}`,
        `+20 over ${KNIGHT_84}`,
        `+20 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,0: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 580 -> 590; priestess@7,2 420 -> 320. */
function arealeechAt80(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [580, 590] },
        [PRIESTESS_72]: { hp: [420, 320] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_72}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,3: ninja@0,4 0 -> 20; wizard@1,3 800 -> 820; voidmonk@4,3 0 -> 20; knight@3,1 0 -> 20; knight@8,4 1000 -> 1020; impaler@7,0 480 -> 500; priestess@6,3 200 -> 100; priestess@7,2 720 -> 620; Crystal@6,2 2700 -> 2600. */
function arealeechAt73From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 20], knockedOut: false },
        [WIZARD]: { hp: [800, 820] },
        [VOIDMONK]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1020] },
        [IMPALER]: { hp: [480, 500] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [PRIESTESS_72]: { hp: [720, 620] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "Idle"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_63}`,
        `100 over ${PRIESTESS_72}`,
        `100 over ${CRYSTAL_62}`,
        `+20 over ${NINJA}`,
        `+20 over ${WIZARD}`,
        `+20 over ${VOIDMONK}`,
        `+20 over ${KNIGHT_31}`,
        `+20 over ${KNIGHT_84}`,
        `+20 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,1: ninja@0,4 0 -> 20; wizard@1,3 800 -> 820; voidmonk@4,3 0 -> 20; knight@3,1 0 -> 20; knight@8,4 1000 -> 1020; impaler@7,0 480 -> 500; priestess@5,2 520 -> 420; priestess@6,1 280 -> 180; Crystal@6,2 2700 -> 2600. */
function arealeechAt51From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 20], knockedOut: false },
        [WIZARD]: { hp: [800, 820] },
        [VOIDMONK]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1020] },
        [IMPALER]: { hp: [480, 500] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_61}`,
        `100 over ${CRYSTAL_62}`,
        `+20 over ${NINJA}`,
        `+20 over ${WIZARD}`,
        `+20 over ${VOIDMONK}`,
        `+20 over ${KNIGHT_31}`,
        `+20 over ${KNIGHT_84}`,
        `+20 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,0: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 580 -> 590; priestess@6,1 280 -> 180. */
function arealeechAt50From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [580, 590] },
        [PRIESTESS_61]: { hp: [280, 180] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_61}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,3: ninja@0,4 0 -> 20; wizard@1,3 800 -> 820; voidmonk@4,3 0 -> 20; knight@3,1 0 -> 20; knight@8,4 1000 -> 1020; impaler@7,0 580 -> 600; priestess@5,2 520 -> 420; priestess@6,3 200 -> 100; Crystal@6,2 2700 -> 2600. */
function arealeechAt63From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 20], knockedOut: false },
        [WIZARD]: { hp: [800, 820] },
        [VOIDMONK]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1020] },
        [IMPALER]: { hp: [580, 600] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_63}`,
        `100 over ${CRYSTAL_62}`,
        `+20 over ${NINJA}`,
        `+20 over ${WIZARD}`,
        `+20 over ${VOIDMONK}`,
        `+20 over ${KNIGHT_31}`,
        `+20 over ${KNIGHT_84}`,
        `+20 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,1: ninja@0,4 0 -> 35; wizard@1,3 800 -> 835; voidmonk@4,3 0 -> 35; knight@3,1 0 -> 35; knight@8,4 1000 -> 1035; impaler@7,0 580 -> 615; priestess@5,2 520 -> 420; priestess@6,1 280 -> 180; priestess@7,2 420 -> 320; Crystal@6,2 2700 -> 2600. */
function arealeechAt61From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 35], knockedOut: false },
        [WIZARD]: { hp: [800, 835] },
        [VOIDMONK]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1035] },
        [IMPALER]: { hp: [580, 615] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_72]: { hp: [420, 320] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_72}`,
        `100 over ${CRYSTAL_62}`,
        `+35 over ${NINJA}`,
        `+35 over ${WIZARD}`,
        `+35 over ${VOIDMONK}`,
        `+35 over ${KNIGHT_31}`,
        `+35 over ${KNIGHT_84}`,
        `+35 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,3: ninja@0,4 0 -> 20; wizard@1,3 800 -> 820; voidmonk@4,3 0 -> 20; knight@3,1 0 -> 20; knight@8,4 1000 -> 1020; impaler@7,0 580 -> 600; priestess@5,2 520 -> 420; priestess@6,3 200 -> 100; Crystal@6,2 2700 -> 2600. */
function arealeechAt53From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 20], knockedOut: false },
        [WIZARD]: { hp: [800, 820] },
        [VOIDMONK]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1020] },
        [IMPALER]: { hp: [580, 600] },
        [PRIESTESS_52]: { hp: [520, 420] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `100 over ${PRIESTESS_63}`,
        `100 over ${CRYSTAL_62}`,
        `+20 over ${NINJA}`,
        `+20 over ${WIZARD}`,
        `+20 over ${VOIDMONK}`,
        `+20 over ${KNIGHT_31}`,
        `+20 over ${KNIGHT_84}`,
        `+20 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,0: ninja@0,4 0 -> 20; wizard@1,3 800 -> 820; voidmonk@4,3 0 -> 20; knight@3,1 0 -> 20; knight@8,4 1000 -> 1020; impaler@7,0 580 -> 600; priestess@6,1 280 -> 180; priestess@7,2 420 -> 320. */
function arealeechAt70From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 20], knockedOut: false },
        [WIZARD]: { hp: [800, 820] },
        [VOIDMONK]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 20], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1020] },
        [IMPALER]: { hp: [580, 600] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_72]: { hp: [420, 320] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_72}`,
        `+20 over ${NINJA}`,
        `+20 over ${WIZARD}`,
        `+20 over ${VOIDMONK}`,
        `+20 over ${KNIGHT_31}`,
        `+20 over ${KNIGHT_84}`,
        `+20 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,2: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 580 -> 590; priestess@5,2 520 -> 420. */
function arealeechAt42From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [580, 590] },
        [PRIESTESS_52]: { hp: [520, 420] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,1: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@5,2 520 -> 420. */
function arealeechAt41From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_52]: { hp: [520, 420] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,4: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@6,3 200 -> 100. */
function arealeechAt64From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_63]: { hp: [200, 100] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_63}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,4: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@6,3 200 -> 100. */
function arealeechAt74From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_63]: { hp: [200, 100] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_63}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,4: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 580 -> 590; priestess@6,3 200 -> 100. */
function arealeechAt54From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [580, 590] },
        [PRIESTESS_63]: { hp: [200, 100] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_63}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,1: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 580 -> 590; priestess@7,2 420 -> 320. */
function arealeechAt81From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [580, 590] },
        [PRIESTESS_72]: { hp: [420, 320] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_72}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,3: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 580 -> 590; priestess@5,2 520 -> 420. */
function arealeechAt43From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [580, 590] },
        [PRIESTESS_52]: { hp: [520, 420] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,2: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@5,2 520 -> 420. */
function arealeechAt42From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_52]: { hp: [520, 420] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,4: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@6,3 200 -> 100. */
function arealeechAt54From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_63]: { hp: [200, 100] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_63}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,0: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@6,1 280 -> 180. */
function arealeechAt70From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_61]: { hp: [280, 180] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_61}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,2: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@7,2 720 -> 620. */
function arealeechAt82From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_72]: { hp: [720, 620] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_72}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,2: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 580 -> 590; priestess@7,2 420 -> 320. */
function arealeechAt82From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [580, 590] },
        [PRIESTESS_72]: { hp: [420, 320] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_72}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,3: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@5,2 520 -> 420. */
function arealeechAt43From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_52]: { hp: [520, 420] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_52]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_52}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,0: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@6,1 280 -> 180. */
function arealeechAt60From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_61]: { hp: [280, 180] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_61}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,2: ninja@0,4 0 -> 35; wizard@1,3 800 -> 835; voidmonk@4,3 0 -> 35; knight@3,1 0 -> 35; knight@8,4 1000 -> 1035; impaler@7,0 480 -> 515; priestess@6,1 280 -> 180; priestess@6,3 200 -> 100; priestess@7,2 720 -> 620; Crystal@6,2 2700 -> 2600. */
function arealeechAt72From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 35], knockedOut: false },
        [WIZARD]: { hp: [800, 835] },
        [VOIDMONK]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 35], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1035] },
        [IMPALER]: { hp: [480, 515] },
        [PRIESTESS_61]: { hp: [280, 180] },
        [PRIESTESS_63]: { hp: [200, 100] },
        [PRIESTESS_72]: { hp: [720, 620] },
        [CRYSTAL_62]: { hp: [2700, 2600] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_61]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_63]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "Idle"],
        [CRYSTAL_62]: ["Damaged", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_61}`,
        `100 over ${PRIESTESS_63}`,
        `100 over ${PRIESTESS_72}`,
        `100 over ${CRYSTAL_62}`,
        `+35 over ${NINJA}`,
        `+35 over ${WIZARD}`,
        `+35 over ${VOIDMONK}`,
        `+35 over ${KNIGHT_31}`,
        `+35 over ${KNIGHT_84}`,
        `+35 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,3: ninja@0,4 0 -> 10; wizard@1,3 800 -> 810; voidmonk@4,3 0 -> 10; knight@3,1 0 -> 10; knight@8,4 1000 -> 1010; impaler@7,0 480 -> 490; priestess@7,2 720 -> 620. */
function arealeechAt83(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA]: { hp: [0, 10], knockedOut: false },
        [WIZARD]: { hp: [800, 810] },
        [VOIDMONK]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_31]: { hp: [0, 10], knockedOut: false },
        [KNIGHT_84]: { hp: [1000, 1010] },
        [IMPALER]: { hp: [480, 490] },
        [PRIESTESS_72]: { hp: [720, 620] },
      },
      clips: {
        [NINJA]: ["Revived", "IdleWeak"],
        [VOIDMONK]: ["Revived", "IdleWeak"],
        [KNIGHT_31]: ["Revived", "IdleWeak"],
        [PRIESTESS_72]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${PRIESTESS_72}`,
        `+10 over ${NINJA}`,
        `+10 over ${WIZARD}`,
        `+10 over ${VOIDMONK}`,
        `+10 over ${KNIGHT_31}`,
        `+10 over ${KNIGHT_84}`,
        `+10 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 attacks Crystal@6,2: Crystal@6,2 2700 -> 0, knocked out (Spinning Heaven!). */
function ninjaAttacksCrystalFrom2700(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CRYSTAL_62]: { hp: [2700, 0], knockedOut: true } },
      clips: {
        [NINJA]: ["IdleActive", "AttackBig", "IdleWeak"],
        [CRYSTAL_62]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [SELECT, PONDER, NINJA_ATTACK_CLOSE_RANGE, CRYSTAL_DESTROY],
      flyouts: [`2700 over ${CRYSTAL_62}`],
      banners: [`Spinning Heaven! over ${NINJA}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** ninja@0,4 attacks Crystal@6,2: Crystal@6,2 2600 -> 0, knocked out (Spinning Heaven!). */
function ninjaAttacksCrystalFrom2600(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CRYSTAL_62]: { hp: [2600, 0], knockedOut: true } },
      clips: {
        [NINJA]: ["IdleActive", "AttackBig", "IdleWeak"],
        [CRYSTAL_62]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [SELECT, PONDER, NINJA_ATTACK_CLOSE_RANGE, CRYSTAL_DESTROY],
      flyouts: [`2600 over ${CRYSTAL_62}`],
      banners: [`Spinning Heaven! over ${NINJA}`],
    }),
    koCount: [ko, ko + 1],
  };
}

const ENDING_1: Record<string, string> = {
  [NINJA]: "Cheer",
  [WIZARD]: "Cheer",
  [VOIDMONK]: "Cheer",
  [KNIGHT_31]: "Cheer",
  [KNIGHT_84]: "Cheer",
  [IMPALER]: "Cheer",
  [PRIESTESS_52]: "Defeated",
  [PRIESTESS_61]: "Defeated",
  [PRIESTESS_63]: "Defeated",
  [PRIESTESS_72]: "Defeated",
  [CRYSTAL_22]: "Cheer",
  [CRYSTAL_62]: "KnockedOut",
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
    "challenge519",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge514", SUPER_PACK),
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
  name: "impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, arealeech at 4,1, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
  acts: [
    [
      `${IMPALER} attacks ${PRIESTESS_72}`,
      impalerAttacksPriestessFrom7201(4, 0),
    ],
    [`${IMPALER} moves to 7,2`, impalerMovesTo72(3, 0, "7,0")],
    [`arealeech at 4,1`, arealeechAt41From01(2, 0)],
    [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
    [`${NINJA} attacks ${CRYSTAL_62}`, wins(ninjaAttacksCrystalFrom2700(0, 0))],
  ],
  ending: ENDING_1,
  rack: ["inferno", null, "scroll", null, null, null],
  gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "arealeech at 5,2, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 5,2`, arealeechAt52From01(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7202(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, arealeech at 6,0, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(3, 0, "7,0")],
      [`arealeech at 6,0`, arealeechAt60From01(2, 0)],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 7,1, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 7,1`, arealeechAt71From01(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom6201(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 8,1, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 8,1`, arealeechAt81From01(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom6202(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 5,1, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 5,1`, arealeechAt51From01(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 6,4, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 6,4`, arealeechAt64From01(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 6,2, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 6,2`, arealeechAt62From01(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 7,3, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 7,3`, arealeechAt73From01(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 6,3, impaler@7,0 attacks priestess@7,2, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 6,3`, arealeechAt63From01(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom6203(3, 0),
      ],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 6,2, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 6,2`, arealeechAt62From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom6204(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 5,0, impaler@7,0 attacks priestess@7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 5,0`, arealeechAt50From01(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7203(3, 0),
      ],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler2(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "7,0")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 5,3, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 5,3`, arealeechAt53From01(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7204(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 7,4, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 7,4`, arealeechAt74From01(3, 0)],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 6,1, impaler@7,0 attacks priestess@7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 6,1`, arealeechAt61From01(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom6203(3, 0),
      ],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler2(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "7,0")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, arealeech at 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(3, 0, "7,0")],
      [`arealeech at 7,2`, arealeechAt72From01(2, 0)],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 4,1, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 4,1`, arealeechAt41From01(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 5,2, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 5,2`, arealeechAt52From02(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 6,0, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 6,0`, arealeechAt60From01(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 7,1, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 7,1`, arealeechAt71From02(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 8,0, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 8,0`, arealeechAt80(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 7,3, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 7,3`, arealeechAt73From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom6201(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 5,1, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 5,1`, arealeechAt51From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7204(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, arealeech at 7,3, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(3, 0, "7,0")],
      [`arealeech at 7,3`, arealeechAt73From01(2, 0)],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 5,0, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 5,0`, arealeechAt50From02(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 6,3, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 6,3`, arealeechAt63From02(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 6,1, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 6,1`, arealeechAt61From02(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 7,2, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 7,2`, arealeechAt72From01(3, 0)],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 6,3, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 6,3`, arealeechAt63From01(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom6203(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 7,3, impaler@7,0 attacks priestess@7,2, ninja@0,4 swaps with knight@8,4, ninja@0,4 moves to 7,2, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 7,3`, arealeechAt73From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom6201(3, 0),
      ],
      [`${NINJA} swaps with ${KNIGHT_84}`, ninjaSwapsWithKnight(2, 0, "0,4")],
      [`${NINJA} moves to 7,2`, ninjaMovesTo72(1, 0, "8,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, arealeech at 5,3, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(3, 0, "7,0")],
      [`arealeech at 5,3`, arealeechAt53From02(2, 0)],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, arealeech at 7,0, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(3, 0, "7,0")],
      [`arealeech at 7,0`, arealeechAt70From01(2, 0)],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 4,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 4,2`, arealeechAt42From01(3, 0)],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 4,1, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 4,1`, arealeechAt41From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7203(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 6,4, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 6,4`, arealeechAt64From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7203(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 7,4, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 7,4`, arealeechAt74From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7203(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, arealeech at 5,4, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(3, 0, "7,0")],
      [`arealeech at 5,4`, arealeechAt54From01(2, 0)],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, arealeech at 8,1, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(3, 0, "7,0")],
      [`arealeech at 8,1`, arealeechAt81From02(2, 0)],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, arealeech at 4,3, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`arealeech at 4,3`, arealeechAt43From01(3, 0)],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 4,2, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 4,2`, arealeechAt42From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7203(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 5,4, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 5,4`, arealeechAt54From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7203(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 7,0, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 7,0`, arealeechAt70From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7203(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 8,2, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 8,2`, arealeechAt82From01(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom6202(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, arealeech at 8,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7201(4, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(3, 0, "7,0")],
      [`arealeech at 8,2`, arealeechAt82From02(2, 0)],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 4,3, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 4,3`, arealeechAt43From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7203(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 6,0, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 6,0`, arealeechAt60From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom7203(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 7,2, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 7,2`, arealeechAt72From02(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom6203(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
  {
    name: "arealeech at 8,3, impaler@7,0 attacks priestess@7,2, impaler@7,0 moves to 7,2, ninja@0,4 swaps with impaler@7,0, ninja@0,4 attacks Crystal@6,2",
    acts: [
      [`arealeech at 8,3`, arealeechAt83(4, 0)],
      [
        `${IMPALER} attacks ${PRIESTESS_72}`,
        impalerAttacksPriestessFrom6202(3, 0),
      ],
      [`${IMPALER} moves to 7,2`, impalerMovesTo72(2, 0, "7,0")],
      [`${NINJA} swaps with ${IMPALER}`, ninjaSwapsWithImpaler1(1, 0, "0,4")],
      [
        `${NINJA} attacks ${CRYSTAL_62}`,
        wins(ninjaAttacksCrystalFrom2700(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: ["inferno", null, "scroll", null, null, null],
    gaps: [...cantCelebrate([CRYSTAL_22], "Cheer")],
  },
];

describe("challenge519 Make Some Room!", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge519",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(CRYSTAL_KILL));
        deepEqual(board.units(), [
          { ...standing(NINJA, 0, 800, "KnockedOutIdle"), knockedOut: true },
          standing(WIZARD, 800, 800, "IdleFull"),
          { ...standing(VOIDMONK, 0, 800, "KnockedOutIdle"), knockedOut: true },
          {
            ...standing(KNIGHT_31, 0, 1000, "KnockedOutIdle"),
            knockedOut: true,
          },
          standing(KNIGHT_84, 1000, 1000, "IdleFull"),
          standing(IMPALER, 480, 800, "Idle"),
          standing(PRIESTESS_52, 520, 800, "Idle"),
          standing(PRIESTESS_61, 280, 800, "IdleWeak"),
          standing(PRIESTESS_63, 200, 800, "IdleWeak"),
          standing(PRIESTESS_72, 720, 800, "Idle"),
          standing(CRYSTAL_22, 7200, 9000, "Idle"),
          standing(CRYSTAL_62, 2700, 9000, "Idle"),
        ]);
        deepEqual(board.game.rack, [
          "inferno",
          "arealeech",
          "scroll",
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
      "challenge519",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [WIZARD, "0,2"],
            [WIZARD, "1,3"],
            [WIZARD, "0,2"],
            [WIZARD, "1,3"],
            [WIZARD, "0,2"],
          ],
          "0,3",
        );
      },
      [],
    ));

  it("wins: the impaler pulls the priestess off the Power square and walks onto it, Soul Harvest revives the ninja, and he swaps in and breaks the crystal", () =>
    withBoard("challenge519", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge519", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
