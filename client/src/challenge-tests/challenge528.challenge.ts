// Super Challenge Pack 16/30, "Order Matters": a TF2 heavy on 550 of 1100,
// with a priestess, an impaler, a necromancer and a TF2 medic knocked out, and
// a Soul Harvest and a respawn token on the dock, against nine void monks;
// heal the heavy to full within 5 AP. See harness.ts for how the board is
// played and what each Step records, and expected.ts for what every challenge
// shares.
//
// Only the priestess can heal him the 550 he's missing, and only from the
// Power square at 4,2, under a void monk; a heal needs no clear line to its
// target (re/README.md "A heal's reach"). The respawn token, for nothing,
// brings her back to the dock (re/README.md "The TF2 respawn token"). Soul
// Harvest cast among the void monks revives the impaler, the necromancer and
// the medic where they lie, and adds its share to every ally's max HP and HP
// (re/README.md "Soul Harvest"), the heavy's too, so he's still 550 short. The
// revived impaler spears the void monk on the Power square, pulling it off to
// 4,1, and the priestess, back on at 2,2, walks onto it and heals him to full.
// The lines differ in where the Soul Harvest goes - which void monks it
// catches, and so how much it shares out - and in whether the priestess is
// back on the board in time to share it too.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  FIELD_LOOP,
  HEAL_HEAVY,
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

const PRIESTESS_04 = "priestess@0,4";
const IMPALER = "impaler@4,0";
const NECROMANCER = "necromancer@4,4";
const MEDIC = "tf2a-medic@0,0";
const HEAVY = "tf2a-heavy@7,2";
const VOIDMONK_42 = "voidmonk@4,2";
const VOIDMONK_52 = "voidmonk@5,2";
const VOIDMONK_51 = "voidmonk@5,1";
const VOIDMONK_53 = "voidmonk@5,3";
const VOIDMONK_62 = "voidmonk@6,2";
const VOIDMONK_61 = "voidmonk@6,1";
const VOIDMONK_63 = "voidmonk@6,3";
const VOIDMONK_71 = "voidmonk@7,1";
const VOIDMONK_73 = "voidmonk@7,3";
const PRIESTESS_22 = "priestess@2,2";

const RESPAWN_PICKUP = "sound/TF2_Respawn_Pickup.mp3";
const RESPAWN_DEPLOY = "sound/TF2_Respawn_Deploy.mp3";
const REVIVE = "sound/Game_Revive.mp3";
const PICKUP_CHARACTER_TILE_GENERIC =
  "sound/Game_Pickup_CharacterTile_Generic.mp3";
const DARK_ELF_INFERNO_EXPLOSION = "sound/Civ_DarkElf_Inferno_Explosion.mp3";
const IMPALER_ATTACK_THROW_SPEAR = "sound/DE-Impaler_Attack_Throw_Spear.mp3";
const PLACE_CHARACTER_TILE = "sound/Game_Place_CharacterTile.mp3";
const LAND_SWORD = "sound/Game_Land_Sword.mp3";
const CLERIC_HEAL = "sound/Civ_Cleric_Heal.mp3";
const HEAL = "sound/Game_Heal.mp3";

/** Who cheers when the board is won. */
const TEAM = [IMPALER, NECROMANCER, MEDIC, HEAVY, PRIESTESS_22];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [
  VOIDMONK_42,
  VOIDMONK_52,
  VOIDMONK_51,
  VOIDMONK_53,
  VOIDMONK_62,
  VOIDMONK_61,
  VOIDMONK_63,
  VOIDMONK_71,
  VOIDMONK_73,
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

/** tf2-RespawnToken at 0,4: priestess@0,4 gone. */
function tf2RespawnTokenAt04(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS_04]: { removed: true } },
      sounds: [RESPAWN_PICKUP, RESPAWN_DEPLOY, REVIVE],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** arealeech at 3,1: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@4,2 800 -> 720. */
function arealeechAt31From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_42]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 10 -> 90; voidmonk@4,2 720 -> 480, to 4,1. */
function impalerAttacksVoidmonkFrom7201(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [10, 90] },
        [VOIDMONK_42]: { hp: [720, 480], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** priestess at 2,2: priestess@2,2 to 2,2. */
function priestessAt22(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS_22]: { at: ["", "2,2"] } },
      clips: { [PRIESTESS_22]: ["Deploy", "IdleFull"] },
      sounds: [PICKUP_CHARACTER_TILE_GENERIC, PLACE_CHARACTER_TILE],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 moves to 4,2. */
function priestessMovesTo42(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS_22]: { at: [from, "4,2"] } },
      clips: { [PRIESTESS_22]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, LAND_SWORD],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,0: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@5,1 800 -> 720. */
function arealeechAt40From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_51]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_51}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 10 -> 90; voidmonk@4,2 800 -> 560, to 4,1. */
function impalerAttacksVoidmonkFrom8001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [10, 90] },
        [VOIDMONK_42]: { hp: [800, 560], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,1: impaler@4,0 0 -> 35; necromancer@4,4 0 -> 35; tf2a-medic@0,0 0 -> 35; tf2a-heavy@7,2 550 -> 585; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720. */
function arealeechAt41From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 35], knockedOut: false },
        [NECROMANCER]: { hp: [0, 35], knockedOut: false },
        [MEDIC]: { hp: [0, 35], knockedOut: false },
        [HEAVY]: { hp: [550, 585] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `+35 over ${IMPALER}`,
        `+35 over ${NECROMANCER}`,
        `+35 over ${MEDIC}`,
        `+35 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 35 -> 115; voidmonk@4,2 720 -> 480, to 4,1. */
function impalerAttacksVoidmonkFrom7202(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [35, 115] },
        [VOIDMONK_42]: { hp: [720, 480], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,3: impaler@4,0 0 -> 35; necromancer@4,4 0 -> 35; tf2a-medic@0,0 0 -> 35; tf2a-heavy@7,2 550 -> 585; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,3 800 -> 720. */
function arealeechAt43From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 35], knockedOut: false },
        [NECROMANCER]: { hp: [0, 35], knockedOut: false },
        [MEDIC]: { hp: [0, 35], knockedOut: false },
        [HEAVY]: { hp: [550, 585] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_53}`,
        `+35 over ${IMPALER}`,
        `+35 over ${NECROMANCER}`,
        `+35 over ${MEDIC}`,
        `+35 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,4: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@5,3 800 -> 720. */
function arealeechAt44From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_53]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_53}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,1: impaler@4,0 0 -> 55; necromancer@4,4 0 -> 55; tf2a-medic@0,0 0 -> 55; tf2a-heavy@7,2 550 -> 605; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720. */
function arealeechAt51From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 55], knockedOut: false },
        [NECROMANCER]: { hp: [0, 55], knockedOut: false },
        [MEDIC]: { hp: [0, 55], knockedOut: false },
        [HEAVY]: { hp: [550, 605] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `+55 over ${IMPALER}`,
        `+55 over ${NECROMANCER}`,
        `+55 over ${MEDIC}`,
        `+55 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 55 -> 135; voidmonk@4,2 720 -> 480, to 4,1. */
function impalerAttacksVoidmonkFrom7203(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [55, 135] },
        [VOIDMONK_42]: { hp: [720, 480], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,2: impaler@4,0 0 -> 80; necromancer@4,4 0 -> 80; tf2a-medic@0,0 0 -> 80; tf2a-heavy@7,2 550 -> 630; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720; voidmonk@5,3 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@6,3 800 -> 720. */
function arealeechAt52From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 80], knockedOut: false },
        [NECROMANCER]: { hp: [0, 80], knockedOut: false },
        [MEDIC]: { hp: [0, 80], knockedOut: false },
        [HEAVY]: { hp: [550, 630] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_63}`,
        `+80 over ${IMPALER}`,
        `+80 over ${NECROMANCER}`,
        `+80 over ${MEDIC}`,
        `+80 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 80 -> 160; voidmonk@4,2 720 -> 480, to 4,1. */
function impalerAttacksVoidmonkFrom7204(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [80, 160] },
        [VOIDMONK_42]: { hp: [720, 480], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,4: impaler@4,0 0 -> 20; necromancer@4,4 0 -> 20; tf2a-medic@0,0 0 -> 20; tf2a-heavy@7,2 550 -> 570; voidmonk@5,3 800 -> 720; voidmonk@6,3 800 -> 720. */
function arealeechAt54From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 20], knockedOut: false },
        [NECROMANCER]: { hp: [0, 20], knockedOut: false },
        [MEDIC]: { hp: [0, 20], knockedOut: false },
        [HEAVY]: { hp: [550, 570] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_63}`,
        `+20 over ${IMPALER}`,
        `+20 over ${NECROMANCER}`,
        `+20 over ${MEDIC}`,
        `+20 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 20 -> 100; voidmonk@4,2 800 -> 560, to 4,1. */
function impalerAttacksVoidmonkFrom8002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [20, 100] },
        [VOIDMONK_42]: { hp: [800, 560], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,0: impaler@4,0 0 -> 35; necromancer@4,4 0 -> 35; tf2a-medic@0,0 0 -> 35; tf2a-heavy@7,2 550 -> 585; voidmonk@5,1 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@7,1 800 -> 720. */
function arealeechAt60From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 35], knockedOut: false },
        [NECROMANCER]: { hp: [0, 35], knockedOut: false },
        [MEDIC]: { hp: [0, 35], knockedOut: false },
        [HEAVY]: { hp: [550, 585] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_71}`,
        `+35 over ${IMPALER}`,
        `+35 over ${NECROMANCER}`,
        `+35 over ${MEDIC}`,
        `+35 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 35 -> 115; voidmonk@4,2 800 -> 560, to 4,1. */
function impalerAttacksVoidmonkFrom8003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [35, 115] },
        [VOIDMONK_42]: { hp: [800, 560], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,2: impaler@4,0 0 -> 90; necromancer@4,4 0 -> 90; tf2a-medic@0,0 0 -> 90; tf2a-heavy@7,2 550 -> 640; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720; voidmonk@5,3 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@6,3 800 -> 720; voidmonk@7,1 800 -> 720; voidmonk@7,3 800 -> 720. */
function arealeechAt62From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 90], knockedOut: false },
        [NECROMANCER]: { hp: [0, 90], knockedOut: false },
        [MEDIC]: { hp: [0, 90], knockedOut: false },
        [HEAVY]: { hp: [550, 640] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_71}`,
        `80 over ${VOIDMONK_73}`,
        `+90 over ${IMPALER}`,
        `+90 over ${NECROMANCER}`,
        `+90 over ${MEDIC}`,
        `+90 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 90 -> 170; voidmonk@4,2 800 -> 560, to 4,1. */
function impalerAttacksVoidmonkFrom8004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [90, 170] },
        [VOIDMONK_42]: { hp: [800, 560], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,3: impaler@4,0 0 -> 55; necromancer@4,4 0 -> 55; tf2a-medic@0,0 0 -> 55; tf2a-heavy@7,2 550 -> 605; voidmonk@5,2 800 -> 720; voidmonk@5,3 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,3 800 -> 720; voidmonk@7,3 800 -> 720. */
function arealeechAt63From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 55], knockedOut: false },
        [NECROMANCER]: { hp: [0, 55], knockedOut: false },
        [MEDIC]: { hp: [0, 55], knockedOut: false },
        [HEAVY]: { hp: [550, 605] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_73}`,
        `+55 over ${IMPALER}`,
        `+55 over ${NECROMANCER}`,
        `+55 over ${MEDIC}`,
        `+55 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 55 -> 135; voidmonk@4,2 800 -> 560, to 4,1. */
function impalerAttacksVoidmonkFrom8005(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [55, 135] },
        [VOIDMONK_42]: { hp: [800, 560], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,0: impaler@4,0 0 -> 20; necromancer@4,4 0 -> 20; tf2a-medic@0,0 0 -> 20; tf2a-heavy@7,2 550 -> 570; voidmonk@6,1 800 -> 720; voidmonk@7,1 800 -> 720. */
function arealeechAt70From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 20], knockedOut: false },
        [NECROMANCER]: { hp: [0, 20], knockedOut: false },
        [MEDIC]: { hp: [0, 20], knockedOut: false },
        [HEAVY]: { hp: [550, 570] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_71}`,
        `+20 over ${IMPALER}`,
        `+20 over ${NECROMANCER}`,
        `+20 over ${MEDIC}`,
        `+20 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,1: impaler@4,0 0 -> 35; necromancer@4,4 0 -> 35; tf2a-medic@0,0 0 -> 35; tf2a-heavy@7,2 550 -> 585; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@7,1 800 -> 720. */
function arealeechAt71From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 35], knockedOut: false },
        [NECROMANCER]: { hp: [0, 35], knockedOut: false },
        [MEDIC]: { hp: [0, 35], knockedOut: false },
        [HEAVY]: { hp: [550, 585] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_71}`,
        `+35 over ${IMPALER}`,
        `+35 over ${NECROMANCER}`,
        `+35 over ${MEDIC}`,
        `+35 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,3: impaler@4,0 0 -> 35; necromancer@4,4 0 -> 35; tf2a-medic@0,0 0 -> 35; tf2a-heavy@7,2 550 -> 585; voidmonk@6,2 800 -> 720; voidmonk@6,3 800 -> 720; voidmonk@7,3 800 -> 720. */
function arealeechAt73From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 35], knockedOut: false },
        [NECROMANCER]: { hp: [0, 35], knockedOut: false },
        [MEDIC]: { hp: [0, 35], knockedOut: false },
        [HEAVY]: { hp: [550, 585] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_73}`,
        `+35 over ${IMPALER}`,
        `+35 over ${NECROMANCER}`,
        `+35 over ${MEDIC}`,
        `+35 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,4: impaler@4,0 0 -> 20; necromancer@4,4 0 -> 20; tf2a-medic@0,0 0 -> 20; tf2a-heavy@7,2 550 -> 570; voidmonk@6,3 800 -> 720; voidmonk@7,3 800 -> 720. */
function arealeechAt74From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 20], knockedOut: false },
        [NECROMANCER]: { hp: [0, 20], knockedOut: false },
        [MEDIC]: { hp: [0, 20], knockedOut: false },
        [HEAVY]: { hp: [550, 570] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_73}`,
        `+20 over ${IMPALER}`,
        `+20 over ${NECROMANCER}`,
        `+20 over ${MEDIC}`,
        `+20 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,1: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@7,1 800 -> 720. */
function arealeechAt81From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_71]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_71}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,2: impaler@4,0 0 -> 20; necromancer@4,4 0 -> 20; tf2a-medic@0,0 0 -> 20; tf2a-heavy@7,2 550 -> 570; voidmonk@7,1 800 -> 720; voidmonk@7,3 800 -> 720. */
function arealeechAt82From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 20], knockedOut: false },
        [NECROMANCER]: { hp: [0, 20], knockedOut: false },
        [MEDIC]: { hp: [0, 20], knockedOut: false },
        [HEAVY]: { hp: [550, 570] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_71}`,
        `80 over ${VOIDMONK_73}`,
        `+20 over ${IMPALER}`,
        `+20 over ${NECROMANCER}`,
        `+20 over ${MEDIC}`,
        `+20 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,4: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@7,3 800 -> 720. */
function arealeechAt84From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_73]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_73}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 3,2: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@4,2 800 -> 720; priestess@2,2 800 -> 810. */
function arealeechAt32From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 810] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
        `+10 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,1: impaler@4,0 0 -> 30; necromancer@4,4 0 -> 30; tf2a-medic@0,0 0 -> 30; tf2a-heavy@7,2 550 -> 580; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720; priestess@2,2 800 -> 830. */
function arealeechAt41From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 30], knockedOut: false },
        [NECROMANCER]: { hp: [0, 30], knockedOut: false },
        [MEDIC]: { hp: [0, 30], knockedOut: false },
        [HEAVY]: { hp: [550, 580] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 830] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `+30 over ${IMPALER}`,
        `+30 over ${NECROMANCER}`,
        `+30 over ${MEDIC}`,
        `+30 over ${HEAVY}`,
        `+30 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 30 -> 110; voidmonk@4,2 720 -> 480, to 4,1. */
function impalerAttacksVoidmonkFrom7205(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [30, 110] },
        [VOIDMONK_42]: { hp: [720, 480], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,4: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@5,3 800 -> 720; priestess@2,2 800 -> 810. */
function arealeechAt44From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 810] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_53}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
        `+10 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,2: impaler@4,0 0 -> 70; necromancer@4,4 0 -> 70; tf2a-medic@0,0 0 -> 70; tf2a-heavy@7,2 550 -> 620; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720; voidmonk@5,3 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@6,3 800 -> 720; priestess@2,2 800 -> 870. */
function arealeechAt52From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 70], knockedOut: false },
        [NECROMANCER]: { hp: [0, 70], knockedOut: false },
        [MEDIC]: { hp: [0, 70], knockedOut: false },
        [HEAVY]: { hp: [550, 620] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 870] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_63}`,
        `+70 over ${IMPALER}`,
        `+70 over ${NECROMANCER}`,
        `+70 over ${MEDIC}`,
        `+70 over ${HEAVY}`,
        `+70 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 70 -> 150; voidmonk@4,2 720 -> 480, to 4,1. */
function impalerAttacksVoidmonkFrom7206(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [70, 150] },
        [VOIDMONK_42]: { hp: [720, 480], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,0: impaler@4,0 0 -> 30; necromancer@4,4 0 -> 30; tf2a-medic@0,0 0 -> 30; tf2a-heavy@7,2 550 -> 580; voidmonk@5,1 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@7,1 800 -> 720; priestess@2,2 800 -> 830. */
function arealeechAt60From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 30], knockedOut: false },
        [NECROMANCER]: { hp: [0, 30], knockedOut: false },
        [MEDIC]: { hp: [0, 30], knockedOut: false },
        [HEAVY]: { hp: [550, 580] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 830] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_71}`,
        `+30 over ${IMPALER}`,
        `+30 over ${NECROMANCER}`,
        `+30 over ${MEDIC}`,
        `+30 over ${HEAVY}`,
        `+30 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 30 -> 110; voidmonk@4,2 800 -> 560, to 4,1. */
function impalerAttacksVoidmonkFrom8006(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [30, 110] },
        [VOIDMONK_42]: { hp: [800, 560], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,3: impaler@4,0 0 -> 50; necromancer@4,4 0 -> 50; tf2a-medic@0,0 0 -> 50; tf2a-heavy@7,2 550 -> 600; voidmonk@5,2 800 -> 720; voidmonk@5,3 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,3 800 -> 720; voidmonk@7,3 800 -> 720; priestess@2,2 800 -> 850. */
function arealeechAt63From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 50], knockedOut: false },
        [NECROMANCER]: { hp: [0, 50], knockedOut: false },
        [MEDIC]: { hp: [0, 50], knockedOut: false },
        [HEAVY]: { hp: [550, 600] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 850] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_73}`,
        `+50 over ${IMPALER}`,
        `+50 over ${NECROMANCER}`,
        `+50 over ${MEDIC}`,
        `+50 over ${HEAVY}`,
        `+50 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 50 -> 130; voidmonk@4,2 800 -> 560, to 4,1. */
function impalerAttacksVoidmonkFrom8007(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [50, 130] },
        [VOIDMONK_42]: { hp: [800, 560], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,1: impaler@4,0 0 -> 30; necromancer@4,4 0 -> 30; tf2a-medic@0,0 0 -> 30; tf2a-heavy@7,2 550 -> 580; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@7,1 800 -> 720; priestess@2,2 800 -> 830. */
function arealeechAt71From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 30], knockedOut: false },
        [NECROMANCER]: { hp: [0, 30], knockedOut: false },
        [MEDIC]: { hp: [0, 30], knockedOut: false },
        [HEAVY]: { hp: [550, 580] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 830] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_71}`,
        `+30 over ${IMPALER}`,
        `+30 over ${NECROMANCER}`,
        `+30 over ${MEDIC}`,
        `+30 over ${HEAVY}`,
        `+30 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,4: impaler@4,0 0 -> 20; necromancer@4,4 0 -> 20; tf2a-medic@0,0 0 -> 20; tf2a-heavy@7,2 550 -> 570; voidmonk@6,3 800 -> 720; voidmonk@7,3 800 -> 720; priestess@2,2 800 -> 820. */
function arealeechAt74From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 20], knockedOut: false },
        [NECROMANCER]: { hp: [0, 20], knockedOut: false },
        [MEDIC]: { hp: [0, 20], knockedOut: false },
        [HEAVY]: { hp: [550, 570] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 820] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_73}`,
        `+20 over ${IMPALER}`,
        `+20 over ${NECROMANCER}`,
        `+20 over ${MEDIC}`,
        `+20 over ${HEAVY}`,
        `+20 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,2: impaler@4,0 0 -> 20; necromancer@4,4 0 -> 20; tf2a-medic@0,0 0 -> 20; tf2a-heavy@7,2 550 -> 570; voidmonk@7,1 800 -> 720; voidmonk@7,3 800 -> 720; priestess@2,2 800 -> 820. */
function arealeechAt82From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 20], knockedOut: false },
        [NECROMANCER]: { hp: [0, 20], knockedOut: false },
        [MEDIC]: { hp: [0, 20], knockedOut: false },
        [HEAVY]: { hp: [550, 570] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 820] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_71}`,
        `80 over ${VOIDMONK_73}`,
        `+20 over ${IMPALER}`,
        `+20 over ${NECROMANCER}`,
        `+20 over ${MEDIC}`,
        `+20 over ${HEAVY}`,
        `+20 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,2: impaler@4,0 0 -> 45; necromancer@4,4 0 -> 45; tf2a-medic@0,0 0 -> 45; tf2a-heavy@7,2 550 -> 595; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720; voidmonk@5,3 800 -> 720. */
function arealeechAt42From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 45], knockedOut: false },
        [NECROMANCER]: { hp: [0, 45], knockedOut: false },
        [MEDIC]: { hp: [0, 45], knockedOut: false },
        [HEAVY]: { hp: [550, 595] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_53}`,
        `+45 over ${IMPALER}`,
        `+45 over ${NECROMANCER}`,
        `+45 over ${MEDIC}`,
        `+45 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 45 -> 125; voidmonk@4,2 720 -> 480, to 4,1. */
function impalerAttacksVoidmonkFrom7207(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [45, 125] },
        [VOIDMONK_42]: { hp: [720, 480], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,0: impaler@4,0 0 -> 20; necromancer@4,4 0 -> 20; tf2a-medic@0,0 0 -> 20; tf2a-heavy@7,2 550 -> 570; voidmonk@5,1 800 -> 720; voidmonk@6,1 800 -> 720. */
function arealeechAt50From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 20], knockedOut: false },
        [NECROMANCER]: { hp: [0, 20], knockedOut: false },
        [MEDIC]: { hp: [0, 20], knockedOut: false },
        [HEAVY]: { hp: [550, 570] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_61}`,
        `+20 over ${IMPALER}`,
        `+20 over ${NECROMANCER}`,
        `+20 over ${MEDIC}`,
        `+20 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,3: impaler@4,0 0 -> 55; necromancer@4,4 0 -> 55; tf2a-medic@0,0 0 -> 55; tf2a-heavy@7,2 550 -> 605; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,3 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,3 800 -> 720. */
function arealeechAt53From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 55], knockedOut: false },
        [NECROMANCER]: { hp: [0, 55], knockedOut: false },
        [MEDIC]: { hp: [0, 55], knockedOut: false },
        [HEAVY]: { hp: [550, 605] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_63}`,
        `+55 over ${IMPALER}`,
        `+55 over ${NECROMANCER}`,
        `+55 over ${MEDIC}`,
        `+55 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,1: impaler@4,0 0 -> 55; necromancer@4,4 0 -> 55; tf2a-medic@0,0 0 -> 55; tf2a-heavy@7,2 550 -> 605; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@7,1 800 -> 720. */
function arealeechAt61From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 55], knockedOut: false },
        [NECROMANCER]: { hp: [0, 55], knockedOut: false },
        [MEDIC]: { hp: [0, 55], knockedOut: false },
        [HEAVY]: { hp: [550, 605] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_71}`,
        `+55 over ${IMPALER}`,
        `+55 over ${NECROMANCER}`,
        `+55 over ${MEDIC}`,
        `+55 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,4: impaler@4,0 0 -> 35; necromancer@4,4 0 -> 35; tf2a-medic@0,0 0 -> 35; tf2a-heavy@7,2 550 -> 585; voidmonk@5,3 800 -> 720; voidmonk@6,3 800 -> 720; voidmonk@7,3 800 -> 720. */
function arealeechAt64From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 35], knockedOut: false },
        [NECROMANCER]: { hp: [0, 35], knockedOut: false },
        [MEDIC]: { hp: [0, 35], knockedOut: false },
        [HEAVY]: { hp: [550, 585] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_73}`,
        `+35 over ${IMPALER}`,
        `+35 over ${NECROMANCER}`,
        `+35 over ${MEDIC}`,
        `+35 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,2: impaler@4,0 0 -> 55; necromancer@4,4 0 -> 55; tf2a-medic@0,0 0 -> 55; tf2a-heavy@7,2 550 -> 605; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@6,3 800 -> 720; voidmonk@7,1 800 -> 720; voidmonk@7,3 800 -> 720. */
function arealeechAt72From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 55], knockedOut: false },
        [NECROMANCER]: { hp: [0, 55], knockedOut: false },
        [MEDIC]: { hp: [0, 55], knockedOut: false },
        [HEAVY]: { hp: [550, 605] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_71}`,
        `80 over ${VOIDMONK_73}`,
        `+55 over ${IMPALER}`,
        `+55 over ${NECROMANCER}`,
        `+55 over ${MEDIC}`,
        `+55 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,2: impaler@4,0 0 -> 40; necromancer@4,4 0 -> 40; tf2a-medic@0,0 0 -> 40; tf2a-heavy@7,2 550 -> 590; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720; voidmonk@5,3 800 -> 720; priestess@2,2 800 -> 840. */
function arealeechAt42From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 40], knockedOut: false },
        [NECROMANCER]: { hp: [0, 40], knockedOut: false },
        [MEDIC]: { hp: [0, 40], knockedOut: false },
        [HEAVY]: { hp: [550, 590] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 840] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_53}`,
        `+40 over ${IMPALER}`,
        `+40 over ${NECROMANCER}`,
        `+40 over ${MEDIC}`,
        `+40 over ${HEAVY}`,
        `+40 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 40 -> 120; voidmonk@4,2 720 -> 480, to 4,1. */
function impalerAttacksVoidmonkFrom7208(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [40, 120] },
        [VOIDMONK_42]: { hp: [720, 480], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,0: impaler@4,0 0 -> 20; necromancer@4,4 0 -> 20; tf2a-medic@0,0 0 -> 20; tf2a-heavy@7,2 550 -> 570; voidmonk@5,1 800 -> 720; voidmonk@6,1 800 -> 720; priestess@2,2 800 -> 820. */
function arealeechAt50From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 20], knockedOut: false },
        [NECROMANCER]: { hp: [0, 20], knockedOut: false },
        [MEDIC]: { hp: [0, 20], knockedOut: false },
        [HEAVY]: { hp: [550, 570] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 820] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_61}`,
        `+20 over ${IMPALER}`,
        `+20 over ${NECROMANCER}`,
        `+20 over ${MEDIC}`,
        `+20 over ${HEAVY}`,
        `+20 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,3: impaler@4,0 0 -> 50; necromancer@4,4 0 -> 50; tf2a-medic@0,0 0 -> 50; tf2a-heavy@7,2 550 -> 600; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,3 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,3 800 -> 720; priestess@2,2 800 -> 850. */
function arealeechAt53From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 50], knockedOut: false },
        [NECROMANCER]: { hp: [0, 50], knockedOut: false },
        [MEDIC]: { hp: [0, 50], knockedOut: false },
        [HEAVY]: { hp: [550, 600] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 850] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_63}`,
        `+50 over ${IMPALER}`,
        `+50 over ${NECROMANCER}`,
        `+50 over ${MEDIC}`,
        `+50 over ${HEAVY}`,
        `+50 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 50 -> 130; voidmonk@4,2 720 -> 480, to 4,1. */
function impalerAttacksVoidmonkFrom7209(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [50, 130] },
        [VOIDMONK_42]: { hp: [720, 480], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,1: impaler@4,0 0 -> 50; necromancer@4,4 0 -> 50; tf2a-medic@0,0 0 -> 50; tf2a-heavy@7,2 550 -> 600; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@7,1 800 -> 720; priestess@2,2 800 -> 850. */
function arealeechAt61From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 50], knockedOut: false },
        [NECROMANCER]: { hp: [0, 50], knockedOut: false },
        [MEDIC]: { hp: [0, 50], knockedOut: false },
        [HEAVY]: { hp: [550, 600] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 850] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_71}`,
        `+50 over ${IMPALER}`,
        `+50 over ${NECROMANCER}`,
        `+50 over ${MEDIC}`,
        `+50 over ${HEAVY}`,
        `+50 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,4: impaler@4,0 0 -> 30; necromancer@4,4 0 -> 30; tf2a-medic@0,0 0 -> 30; tf2a-heavy@7,2 550 -> 580; voidmonk@5,3 800 -> 720; voidmonk@6,3 800 -> 720; voidmonk@7,3 800 -> 720; priestess@2,2 800 -> 830. */
function arealeechAt64From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 30], knockedOut: false },
        [NECROMANCER]: { hp: [0, 30], knockedOut: false },
        [MEDIC]: { hp: [0, 30], knockedOut: false },
        [HEAVY]: { hp: [550, 580] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 830] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_73}`,
        `+30 over ${IMPALER}`,
        `+30 over ${NECROMANCER}`,
        `+30 over ${MEDIC}`,
        `+30 over ${HEAVY}`,
        `+30 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,2: impaler@4,0 0 -> 50; necromancer@4,4 0 -> 50; tf2a-medic@0,0 0 -> 50; tf2a-heavy@7,2 550 -> 600; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@6,3 800 -> 720; voidmonk@7,1 800 -> 720; voidmonk@7,3 800 -> 720; priestess@2,2 800 -> 850. */
function arealeechAt72From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 50], knockedOut: false },
        [NECROMANCER]: { hp: [0, 50], knockedOut: false },
        [MEDIC]: { hp: [0, 50], knockedOut: false },
        [HEAVY]: { hp: [550, 600] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 850] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_71}`,
        `80 over ${VOIDMONK_73}`,
        `+50 over ${IMPALER}`,
        `+50 over ${NECROMANCER}`,
        `+50 over ${MEDIC}`,
        `+50 over ${HEAVY}`,
        `+50 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,0: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@7,1 800 -> 720; priestess@2,2 800 -> 810. */
function arealeechAt80From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 810] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_71}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
        `+10 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,3: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@7,3 800 -> 720; priestess@2,2 800 -> 810. */
function arealeechAt83From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_73]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 810] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_73}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
        `+10 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,0: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@5,1 800 -> 720; priestess@2,2 800 -> 810. */
function arealeechAt40From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 810] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_51}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
        `+10 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 4,3: impaler@4,0 0 -> 30; necromancer@4,4 0 -> 30; tf2a-medic@0,0 0 -> 30; tf2a-heavy@7,2 550 -> 580; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,3 800 -> 720; priestess@2,2 800 -> 830. */
function arealeechAt43From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 30], knockedOut: false },
        [NECROMANCER]: { hp: [0, 30], knockedOut: false },
        [MEDIC]: { hp: [0, 30], knockedOut: false },
        [HEAVY]: { hp: [550, 580] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 830] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_53}`,
        `+30 over ${IMPALER}`,
        `+30 over ${NECROMANCER}`,
        `+30 over ${MEDIC}`,
        `+30 over ${HEAVY}`,
        `+30 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,1: impaler@4,0 0 -> 50; necromancer@4,4 0 -> 50; tf2a-medic@0,0 0 -> 50; tf2a-heavy@7,2 550 -> 600; voidmonk@4,2 800 -> 720; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720; priestess@2,2 800 -> 850. */
function arealeechAt51From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 50], knockedOut: false },
        [NECROMANCER]: { hp: [0, 50], knockedOut: false },
        [MEDIC]: { hp: [0, 50], knockedOut: false },
        [HEAVY]: { hp: [550, 600] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 850] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `+50 over ${IMPALER}`,
        `+50 over ${NECROMANCER}`,
        `+50 over ${MEDIC}`,
        `+50 over ${HEAVY}`,
        `+50 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,4: impaler@4,0 0 -> 20; necromancer@4,4 0 -> 20; tf2a-medic@0,0 0 -> 20; tf2a-heavy@7,2 550 -> 570; voidmonk@5,3 800 -> 720; voidmonk@6,3 800 -> 720; priestess@2,2 800 -> 820. */
function arealeechAt54From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 20], knockedOut: false },
        [NECROMANCER]: { hp: [0, 20], knockedOut: false },
        [MEDIC]: { hp: [0, 20], knockedOut: false },
        [HEAVY]: { hp: [550, 570] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 820] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_63}`,
        `+20 over ${IMPALER}`,
        `+20 over ${NECROMANCER}`,
        `+20 over ${MEDIC}`,
        `+20 over ${HEAVY}`,
        `+20 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,2: impaler@4,0 0 -> 80; necromancer@4,4 0 -> 80; tf2a-medic@0,0 0 -> 80; tf2a-heavy@7,2 550 -> 630; voidmonk@5,2 800 -> 720; voidmonk@5,1 800 -> 720; voidmonk@5,3 800 -> 720; voidmonk@6,2 800 -> 720; voidmonk@6,1 800 -> 720; voidmonk@6,3 800 -> 720; voidmonk@7,1 800 -> 720; voidmonk@7,3 800 -> 720; priestess@2,2 800 -> 880. */
function arealeechAt62From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 80], knockedOut: false },
        [NECROMANCER]: { hp: [0, 80], knockedOut: false },
        [MEDIC]: { hp: [0, 80], knockedOut: false },
        [HEAVY]: { hp: [550, 630] },
        [VOIDMONK_52]: { hp: [800, 720] },
        [VOIDMONK_51]: { hp: [800, 720] },
        [VOIDMONK_53]: { hp: [800, 720] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 880] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_52]: ["DamagedMagic", "Idle"],
        [VOIDMONK_51]: ["DamagedMagic", "Idle"],
        [VOIDMONK_53]: ["DamagedMagic", "Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_52}`,
        `80 over ${VOIDMONK_51}`,
        `80 over ${VOIDMONK_53}`,
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_71}`,
        `80 over ${VOIDMONK_73}`,
        `+80 over ${IMPALER}`,
        `+80 over ${NECROMANCER}`,
        `+80 over ${MEDIC}`,
        `+80 over ${HEAVY}`,
        `+80 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@4,0 attacks voidmonk@4,2: impaler@4,0 80 -> 160; voidmonk@4,2 800 -> 560, to 4,1. */
function impalerAttacksVoidmonkFrom8008(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [80, 160] },
        [VOIDMONK_42]: { hp: [800, 560], at: ["4,2", "4,1"] },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleWeak"],
        [VOIDMONK_42]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`+80 over ${IMPALER}`, `240 over ${VOIDMONK_42}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,0: impaler@4,0 0 -> 20; necromancer@4,4 0 -> 20; tf2a-medic@0,0 0 -> 20; tf2a-heavy@7,2 550 -> 570; voidmonk@6,1 800 -> 720; voidmonk@7,1 800 -> 720; priestess@2,2 800 -> 820. */
function arealeechAt70From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 20], knockedOut: false },
        [NECROMANCER]: { hp: [0, 20], knockedOut: false },
        [MEDIC]: { hp: [0, 20], knockedOut: false },
        [HEAVY]: { hp: [550, 570] },
        [VOIDMONK_61]: { hp: [800, 720] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 820] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_61]: ["DamagedMagic", "Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_61}`,
        `80 over ${VOIDMONK_71}`,
        `+20 over ${IMPALER}`,
        `+20 over ${NECROMANCER}`,
        `+20 over ${MEDIC}`,
        `+20 over ${HEAVY}`,
        `+20 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,3: impaler@4,0 0 -> 30; necromancer@4,4 0 -> 30; tf2a-medic@0,0 0 -> 30; tf2a-heavy@7,2 550 -> 580; voidmonk@6,2 800 -> 720; voidmonk@6,3 800 -> 720; voidmonk@7,3 800 -> 720; priestess@2,2 800 -> 830. */
function arealeechAt73From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 30], knockedOut: false },
        [NECROMANCER]: { hp: [0, 30], knockedOut: false },
        [MEDIC]: { hp: [0, 30], knockedOut: false },
        [HEAVY]: { hp: [550, 580] },
        [VOIDMONK_62]: { hp: [800, 720] },
        [VOIDMONK_63]: { hp: [800, 720] },
        [VOIDMONK_73]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 830] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_62]: ["DamagedMagic", "Idle"],
        [VOIDMONK_63]: ["DamagedMagic", "Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_62}`,
        `80 over ${VOIDMONK_63}`,
        `80 over ${VOIDMONK_73}`,
        `+30 over ${IMPALER}`,
        `+30 over ${NECROMANCER}`,
        `+30 over ${MEDIC}`,
        `+30 over ${HEAVY}`,
        `+30 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 3,2: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@4,2 800 -> 720. */
function arealeechAt32From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_42]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 3,3: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@4,2 800 -> 720. */
function arealeechAt33From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_42]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,0: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@7,1 800 -> 720. */
function arealeechAt80From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_71]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_71}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,3: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@7,3 800 -> 720. */
function arealeechAt83From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_73]: { hp: [800, 720] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_73}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 3,3: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@4,2 800 -> 720; priestess@2,2 800 -> 810. */
function arealeechAt33From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 810] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
        `+10 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 3,1: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@4,2 800 -> 720; priestess@2,2 800 -> 810. */
function arealeechAt31From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_42]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 810] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_42]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_42}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
        `+10 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,1: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@7,1 800 -> 720; priestess@2,2 800 -> 810. */
function arealeechAt81From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_71]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 810] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_71]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_71}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
        `+10 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 8,4: impaler@4,0 0 -> 10; necromancer@4,4 0 -> 10; tf2a-medic@0,0 0 -> 10; tf2a-heavy@7,2 550 -> 560; voidmonk@7,3 800 -> 720; priestess@2,2 800 -> 810. */
function arealeechAt84From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER]: { hp: [0, 10], knockedOut: false },
        [NECROMANCER]: { hp: [0, 10], knockedOut: false },
        [MEDIC]: { hp: [0, 10], knockedOut: false },
        [HEAVY]: { hp: [550, 560] },
        [VOIDMONK_73]: { hp: [800, 720] },
        [PRIESTESS_22]: { hp: [800, 810] },
      },
      clips: {
        [IMPALER]: ["Revived", "IdleWeak"],
        [NECROMANCER]: ["Revived", "IdleWeak"],
        [MEDIC]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Idle"],
        [VOIDMONK_73]: ["DamagedMagic", "Idle"],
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
        `80 over ${VOIDMONK_73}`,
        `+10 over ${IMPALER}`,
        `+10 over ${NECROMANCER}`,
        `+10 over ${MEDIC}`,
        `+10 over ${HEAVY}`,
        `+10 over ${PRIESTESS_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 heals tf2a-heavy@7,2: tf2a-heavy@7,2 560 -> 1110. */
function priestessHealsHeavyFrom560(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { hp: [560, 1110] } },
      clips: {
        [HEAVY]: ["IdleFull"],
        [PRIESTESS_22]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+550 over ${HEAVY}`],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 heals tf2a-heavy@7,2: tf2a-heavy@7,2 585 -> 1135. */
function priestessHealsHeavyFrom585(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { hp: [585, 1135] } },
      clips: {
        [HEAVY]: ["IdleFull"],
        [PRIESTESS_22]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+550 over ${HEAVY}`],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 heals tf2a-heavy@7,2: tf2a-heavy@7,2 605 -> 1155. */
function priestessHealsHeavyFrom605(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { hp: [605, 1155] } },
      clips: {
        [HEAVY]: ["IdleFull"],
        [PRIESTESS_22]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+550 over ${HEAVY}`],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 heals tf2a-heavy@7,2: tf2a-heavy@7,2 630 -> 1180. */
function priestessHealsHeavyFrom630(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { hp: [630, 1180] } },
      clips: {
        [HEAVY]: ["IdleFull"],
        [PRIESTESS_22]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+550 over ${HEAVY}`],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 heals tf2a-heavy@7,2: tf2a-heavy@7,2 570 -> 1120. */
function priestessHealsHeavyFrom570(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { hp: [570, 1120] } },
      clips: {
        [HEAVY]: ["IdleFull"],
        [PRIESTESS_22]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+550 over ${HEAVY}`],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 heals tf2a-heavy@7,2: tf2a-heavy@7,2 640 -> 1190. */
function priestessHealsHeavyFrom640(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { hp: [640, 1190] } },
      clips: {
        [HEAVY]: ["IdleFull"],
        [PRIESTESS_22]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+550 over ${HEAVY}`],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 heals tf2a-heavy@7,2: tf2a-heavy@7,2 580 -> 1130. */
function priestessHealsHeavyFrom580(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { hp: [580, 1130] } },
      clips: {
        [HEAVY]: ["IdleFull"],
        [PRIESTESS_22]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+550 over ${HEAVY}`],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 heals tf2a-heavy@7,2: tf2a-heavy@7,2 620 -> 1170. */
function priestessHealsHeavyFrom620(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { hp: [620, 1170] } },
      clips: {
        [HEAVY]: ["IdleFull"],
        [PRIESTESS_22]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+550 over ${HEAVY}`],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 heals tf2a-heavy@7,2: tf2a-heavy@7,2 600 -> 1150. */
function priestessHealsHeavyFrom600(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { hp: [600, 1150] } },
      clips: {
        [HEAVY]: ["IdleFull"],
        [PRIESTESS_22]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+550 over ${HEAVY}`],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 heals tf2a-heavy@7,2: tf2a-heavy@7,2 595 -> 1145. */
function priestessHealsHeavyFrom595(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { hp: [595, 1145] } },
      clips: {
        [HEAVY]: ["IdleFull"],
        [PRIESTESS_22]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+550 over ${HEAVY}`],
    }),
    koCount: [ko, ko],
  };
}

/** priestess@2,2 heals tf2a-heavy@7,2: tf2a-heavy@7,2 590 -> 1140. */
function priestessHealsHeavyFrom590(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { hp: [590, 1140] } },
      clips: {
        [HEAVY]: ["IdleFull"],
        [PRIESTESS_22]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, CLERIC_HEAL, HEAL],
      flyouts: [`+550 over ${HEAVY}`],
    }),
    koCount: [ko, ko],
  };
}

const ENDING_1: Record<string, string> = {
  [IMPALER]: "Cheer",
  [NECROMANCER]: "Cheer",
  [MEDIC]: "Cheer",
  [HEAVY]: "Cheer",
  [VOIDMONK_42]: "Defeated",
  [VOIDMONK_52]: "Defeated",
  [VOIDMONK_51]: "Defeated",
  [VOIDMONK_53]: "Defeated",
  [VOIDMONK_62]: "Defeated",
  [VOIDMONK_61]: "Defeated",
  [VOIDMONK_63]: "Defeated",
  [VOIDMONK_71]: "Defeated",
  [VOIDMONK_73]: "Defeated",
  [PRIESTESS_22]: "Cheer",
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
    "challenge528",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge520", SUPER_PACK),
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
  name: "tf2-RespawnToken at 0,4, arealeech at 3,1, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
  acts: [
    [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
    [`arealeech at 3,1`, arealeechAt31From01(4, 0)],
    [`${IMPALER} attacks ${VOIDMONK_42}`, impalerAttacksVoidmonkFrom7201(3, 0)],
    [`priestess at 2,2`, priestessAt22(2, 0)],
    [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
    [`${PRIESTESS_22} heals ${HEAVY}`, wins(priestessHealsHeavyFrom560(0, 0))],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 4,0, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 4,0`, arealeechAt40From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 4,1, priestess at 2,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 4,1`, arealeechAt41From01(4, 0)],
      [`priestess at 2,2`, priestessAt22(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7202(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom585(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 4,3, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 4,3`, arealeechAt43From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7202(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom585(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 4,4, priestess at 2,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 4,4`, arealeechAt44From01(4, 0)],
      [`priestess at 2,2`, priestessAt22(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 5,1, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 5,1`, arealeechAt51From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7203(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom605(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 5,2, priestess at 2,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 5,2`, arealeechAt52From01(4, 0)],
      [`priestess at 2,2`, priestessAt22(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7204(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom630(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 5,4, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 5,4`, arealeechAt54From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8002(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom570(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 6,0, priestess at 2,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 6,0`, arealeechAt60From01(4, 0)],
      [`priestess at 2,2`, priestessAt22(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8003(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom585(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 6,2, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 6,2`, arealeechAt62From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8004(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom640(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 6,3, priestess at 2,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 6,3`, arealeechAt63From01(4, 0)],
      [`priestess at 2,2`, priestessAt22(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8005(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom605(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 7,0, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8002(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom570(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 7,1, priestess at 2,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From01(4, 0)],
      [`priestess at 2,2`, priestessAt22(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8003(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom585(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 7,3, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 7,3`, arealeechAt73From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8003(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom585(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 7,4, priestess at 2,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 7,4`, arealeechAt74From01(4, 0)],
      [`priestess at 2,2`, priestessAt22(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8002(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom570(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 8,1, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 8,1`, arealeechAt81From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 8,2, priestess at 2,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 8,2`, arealeechAt82From01(4, 0)],
      [`priestess at 2,2`, priestessAt22(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8002(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom570(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 8,4, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 8,4`, arealeechAt84From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 3,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 3,2`, arealeechAt32From01(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7201(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 4,1, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 4,1`, arealeechAt41From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7205(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom580(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 4,4, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 4,4`, arealeechAt44From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 5,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 5,2`, arealeechAt52From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7206(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom620(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 6,0, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 6,0`, arealeechAt60From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8006(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom580(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 6,3, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 6,3`, arealeechAt63From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8007(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 7,1, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 7,1`, arealeechAt71From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8006(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom580(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 7,4, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 7,4`, arealeechAt74From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8002(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom570(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 8,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 8,2`, arealeechAt82From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8002(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom570(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 4,2, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 4,2`, arealeechAt42From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7207(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom595(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 5,0, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 5,0`, arealeechAt50From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8002(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom570(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 5,3, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 5,3`, arealeechAt53From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7203(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom605(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 6,1, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 6,1`, arealeechAt61From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8005(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom605(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 6,4, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 6,4`, arealeechAt64From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8003(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom585(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 7,2, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 7,2`, arealeechAt72From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8005(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom605(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 4,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 4,2`, arealeechAt42From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7208(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom590(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 5,0, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 5,0`, arealeechAt50From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8002(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom570(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 5,3, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 5,3`, arealeechAt53From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7209(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 6,1, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 6,1`, arealeechAt61From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8007(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 6,4, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 6,4`, arealeechAt64From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8006(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom580(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 7,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 7,2`, arealeechAt72From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8007(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 8,0, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 8,0`, arealeechAt80From01(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 8,3, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 8,3`, arealeechAt83From01(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 4,0, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 4,0`, arealeechAt40From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 4,3, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 4,3`, arealeechAt43From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7205(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom580(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 5,1, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 5,1`, arealeechAt51From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7209(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom600(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 5,4, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 5,4`, arealeechAt54From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8002(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom570(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 6,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 6,2`, arealeechAt62From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8008(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom630(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 7,0, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 7,0`, arealeechAt70From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8002(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom570(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 7,3, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 7,3`, arealeechAt73From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8006(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom580(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 3,2, priestess at 2,2, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 3,2`, arealeechAt32From02(4, 0)],
      [`priestess at 2,2`, priestessAt22(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7201(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 3,3, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 3,3`, arealeechAt33From01(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7201(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 8,0, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 8,0`, arealeechAt80From02(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, arealeech at 8,3, impaler@4,0 attacks voidmonk@4,2, priestess at 2,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`arealeech at 8,3`, arealeechAt83From02(4, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(3, 0),
      ],
      [`priestess at 2,2`, priestessAt22(2, 0)],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 3,3, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 3,3`, arealeechAt33From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7201(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 3,1, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 3,1`, arealeechAt31From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom7201(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 8,1, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 8,1`, arealeechAt81From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2-RespawnToken at 0,4, priestess at 2,2, arealeech at 8,4, impaler@4,0 attacks voidmonk@4,2, priestess@2,2 moves to 4,2, priestess@2,2 heals tf2a-heavy@7,2",
    acts: [
      [`tf2-RespawnToken at 0,4`, tf2RespawnTokenAt04(5, 0)],
      [`priestess at 2,2`, priestessAt22(4, 0)],
      [`arealeech at 8,4`, arealeechAt84From02(3, 0)],
      [
        `${IMPALER} attacks ${VOIDMONK_42}`,
        impalerAttacksVoidmonkFrom8001(2, 0),
      ],
      [`${PRIESTESS_22} moves to 4,2`, priestessMovesTo42(1, 0, "2,2")],
      [
        `${PRIESTESS_22} heals ${HEAVY}`,
        wins(priestessHealsHeavyFrom560(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
];

describe("challenge528 Order Matters", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge528",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(HEAL_HEAVY));
        deepEqual(board.units(), [
          {
            ...standing(PRIESTESS_04, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          { ...standing(IMPALER, 0, 800, "KnockedOutIdle"), knockedOut: true },
          {
            ...standing(NECROMANCER, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          { ...standing(MEDIC, 0, 800, "KnockedOutIdle"), knockedOut: true },
          standing(HEAVY, 550, 1100, "IdleWeak"),
          standing(VOIDMONK_42, 800, 800, "IdleFull"),
          standing(VOIDMONK_52, 800, 800, "IdleFull"),
          standing(VOIDMONK_51, 800, 800, "IdleFull"),
          standing(VOIDMONK_53, 800, 800, "IdleFull"),
          standing(VOIDMONK_62, 800, 800, "IdleFull"),
          standing(VOIDMONK_61, 800, 800, "IdleFull"),
          standing(VOIDMONK_63, 800, 800, "IdleFull"),
          standing(VOIDMONK_71, 800, 800, "IdleFull"),
          standing(VOIDMONK_73, 800, 800, "IdleFull"),
        ]);
        deepEqual(board.game.rack, [
          "arealeech",
          "tf2-RespawnToken",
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
      "challenge528",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [HEAVY, "7,0"],
            [HEAVY, "7,2"],
            [HEAVY, "7,0"],
            [HEAVY, "7,2"],
            [HEAVY, "7,0"],
          ],
          "7,4",
          { [HEAVY]: "IdleWeak" },
        );
      },
      [],
    ));

  it("wins: the respawn token brings the priestess back, Soul Harvest revives the impaler, who pulls the void monk off the Power square, and the priestess heals the heavy from it", () =>
    withBoard("challenge528", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge528", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
