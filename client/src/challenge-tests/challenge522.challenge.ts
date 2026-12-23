// Super Challenge Pack 21/30, "Game Over, Man!": a TF2 soldier, demoman, heavy
// and scout, all knocked out, the last three in sandviches and the demoman and
// scout upgraded, with two respawn tokens and a Soul Harvest on the dock,
// against a void monk, an impaler, a priestess on 95 and two necromancers, and
// the enemy's two crystals on 340 and 520; destroy both within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every challenge shares.
//
// Soul Harvest cast at 7,0 or 7,1 knocks out the priestess at 6,0, chips the
// crystal at 8,1, and revives all four on its share (re/README.md "Soul
// Harvest"). The scout's sandvich (re/README.md "The sandvich") takes him to
// 6,0, onto the priestess's body for his action point back (re/README.md "The
// TF2 stomp's action point"), and on to the Power square at 8,2, between the
// two crystals, and his three big shots break both. The respawn tokens, free,
// can first take the bodies at 2,1, 2,4 or 3,2 off the board (re/README.md
// "The TF2 respawn token"), leaving fewer to share the harvest; the lines
// differ in those, in the harvest's square, and in the order of the shots.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CRYSTALS_KILL,
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  STEPS,
  SUPER_PACK,
  TF2_SOUNDS_MISSING,
  cantCelebrate,
  endsInVictory,
  goalNote,
  nextBoard,
  standing,
  step,
  winning,
  OUT_OF_AP,
  AT_THE_WHEEL,
  WHEEL,
  moved,
} from "./expected.js";

const SOLDIER = "tf2a-soldier@3,2";
const DEMOMAN = "tf2a-demoman@2,4";
const HEAVY = "tf2a-heavy@2,1";
const SCOUT = "tf2a-scout@0,0";
const VOIDMONK = "voidmonk@4,4";
const IMPALER = "impaler@6,2";
const PRIESTESS = "priestess@6,0";
const NECROMANCER_53 = "necromancer@5,3";
const NECROMANCER_41 = "necromancer@4,1";
const CRYSTAL_01 = "Crystal@0,1";
const CRYSTAL_03 = "Crystal@0,3";
const CRYSTAL_81 = "Crystal@8,1";
const CRYSTAL_83 = "Crystal@8,3";

const PICKUP_CHARACTER_TILE_GENERIC =
  "sound/Game_Pickup_CharacterTile_Generic.mp3";
const DARK_ELF_INFERNO_EXPLOSION = "sound/Civ_DarkElf_Inferno_Explosion.mp3";
const CRYSTAL_DAMAGE_1 = "sound/Game_Crystal_Damage_1.mp3";
const HERETIC_DEATH = "sound/DE-Heretic_Death.mp3";
const REVIVE = "sound/Game_Revive.mp3";
const KO_PLAYER_STOMP = "sound/KO_Player_Stomp.mp3";
const LAND_SWORD = "sound/Game_Land_Sword.mp3";
const SCOUT_ATTACK_MAIN = "sound/TF2_Scout_Attack_Main.mp3";
const CRYSTAL_DESTROY = "sound/Game_Crystal_Destroy.mp3";
const RESPAWN_PICKUP = "sound/TF2_Respawn_Pickup.mp3";
const RESPAWN_DEPLOY = "sound/TF2_Respawn_Deploy.mp3";

/** Who cheers when the board is won. */
const TEAM = [SOLDIER, DEMOMAN, HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41];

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

/** arealeech at 7,0: tf2a-soldier@3,2 0 -> 15; tf2a-demoman@2,4 0 -> 15; tf2a-heavy@2,1 0 -> 15; tf2a-scout@0,0 0 -> 15; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt70From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER]: { hp: [0, 15], knockedOut: false },
        [DEMOMAN]: { hp: [0, 15], knockedOut: false },
        [HEAVY]: { hp: [0, 15], knockedOut: false },
        [SCOUT]: { hp: [0, 15], knockedOut: false },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [SOLDIER]: ["Revived", "IdleWeak"],
        [DEMOMAN]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+15 over ${SOLDIER}`,
        `+15 over ${DEMOMAN}`,
        `+15 over ${HEAVY}`,
        `+15 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-scout@0,0 moves to 6,0: priestess@6,0 gone. */
function scoutMovesTo60(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [SCOUT]: { at: [from, "6,0"] }, [PRIESTESS]: { removed: true } },
      clips: { [SCOUT]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-scout@0,0 moves to 8,2. */
function scoutMovesTo82(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [SCOUT]: { at: [from, "8,2"] } },
      clips: { [SCOUT]: ["IdleActive", "Move", "IdleWeak"] },
      sounds: [SELECT, PONDER, STEPS, LAND_SWORD],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-scout@0,0 attacks Crystal@8,1: Crystal@8,1 240 -> 0, knocked out (Play Ball!!). */
function scoutAttacksCrystalFrom240(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CRYSTAL_81]: { hp: [240, 0], knockedOut: true } },
      clips: {
        [SCOUT]: ["IdleActive", "AttackBig", "IdleWeak"],
        [CRYSTAL_81]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [SELECT, PONDER, SCOUT_ATTACK_MAIN, CRYSTAL_DESTROY],
      flyouts: [`240 over ${CRYSTAL_81}`],
      banners: [`Play Ball!! over ${SCOUT}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-scout@0,0 attacks Crystal@8,3: Crystal@8,3 520 -> 260 (Play Ball!!). */
function scoutAttacksCrystalFrom520(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CRYSTAL_83]: { hp: [520, 260] } },
      clips: {
        [SCOUT]: ["IdleActive", "AttackBig", "IdleWeak"],
        [CRYSTAL_83]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, SCOUT_ATTACK_MAIN, CRYSTAL_DAMAGE_1],
      flyouts: [`260 over ${CRYSTAL_83}`],
      banners: [`Play Ball!! over ${SCOUT}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 7,1: tf2a-soldier@3,2 0 -> 25; tf2a-demoman@2,4 0 -> 25; tf2a-heavy@2,1 0 -> 25; tf2a-scout@0,0 0 -> 25; impaler@6,2 400 -> 300; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt71From01(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER]: { hp: [0, 25], knockedOut: false },
        [DEMOMAN]: { hp: [0, 25], knockedOut: false },
        [HEAVY]: { hp: [0, 25], knockedOut: false },
        [SCOUT]: { hp: [0, 25], knockedOut: false },
        [IMPALER]: { hp: [400, 300] },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [SOLDIER]: ["Revived", "IdleWeak"],
        [DEMOMAN]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [IMPALER]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${IMPALER}`,
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+25 over ${SOLDIER}`,
        `+25 over ${DEMOMAN}`,
        `+25 over ${HEAVY}`,
        `+25 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2-RespawnToken at 2,1: tf2a-heavy@2,1 gone. */
function tf2RespawnTokenAt21(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [HEAVY]: { removed: true } },
      sounds: [RESPAWN_PICKUP, RESPAWN_DEPLOY, REVIVE],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** arealeech at 7,0: tf2a-soldier@3,2 0 -> 15; tf2a-demoman@2,4 0 -> 15; tf2a-scout@0,0 0 -> 15; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt70From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER]: { hp: [0, 15], knockedOut: false },
        [DEMOMAN]: { hp: [0, 15], knockedOut: false },
        [SCOUT]: { hp: [0, 15], knockedOut: false },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [SOLDIER]: ["Revived", "IdleWeak"],
        [DEMOMAN]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+15 over ${SOLDIER}`,
        `+15 over ${DEMOMAN}`,
        `+15 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-scout@0,0 attacks Crystal@8,3: Crystal@8,3 260 -> 0, knocked out (Play Ball!!). */
function scoutAttacksCrystalFrom260(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CRYSTAL_83]: { hp: [260, 0], knockedOut: true } },
      clips: {
        [SCOUT]: ["IdleActive", "AttackBig", "IdleWeak"],
        [CRYSTAL_83]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [SELECT, PONDER, SCOUT_ATTACK_MAIN, CRYSTAL_DESTROY],
      flyouts: [`260 over ${CRYSTAL_83}`],
      banners: [`Play Ball!! over ${SCOUT}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2-RespawnToken at 2,4: tf2a-demoman@2,4 gone. */
function tf2RespawnTokenAt24(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [DEMOMAN]: { removed: true } },
      sounds: [RESPAWN_PICKUP, RESPAWN_DEPLOY, REVIVE],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** arealeech at 7,0: tf2a-soldier@3,2 0 -> 20; tf2a-scout@0,0 0 -> 20; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt70From03(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER]: { hp: [0, 20], knockedOut: false },
        [SCOUT]: { hp: [0, 20], knockedOut: false },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [SOLDIER]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+20 over ${SOLDIER}`,
        `+20 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** arealeech at 7,1: tf2a-soldier@3,2 0 -> 40; tf2a-scout@0,0 0 -> 40; impaler@6,2 400 -> 300; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt71From02(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER]: { hp: [0, 40], knockedOut: false },
        [SCOUT]: { hp: [0, 40], knockedOut: false },
        [IMPALER]: { hp: [400, 300] },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [SOLDIER]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [IMPALER]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${IMPALER}`,
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+40 over ${SOLDIER}`,
        `+40 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2-RespawnToken at 3,2: tf2a-soldier@3,2 gone. */
function tf2RespawnTokenAt32(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [SOLDIER]: { removed: true } },
      sounds: [RESPAWN_PICKUP, RESPAWN_DEPLOY, REVIVE],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** arealeech at 7,0: tf2a-demoman@2,4 0 -> 20; tf2a-scout@0,0 0 -> 20; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt70From04(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [DEMOMAN]: { hp: [0, 20], knockedOut: false },
        [SCOUT]: { hp: [0, 20], knockedOut: false },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [DEMOMAN]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+20 over ${DEMOMAN}`,
        `+20 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** arealeech at 7,0: tf2a-soldier@3,2 0 -> 15; tf2a-heavy@2,1 0 -> 15; tf2a-scout@0,0 0 -> 15; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt70From05(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER]: { hp: [0, 15], knockedOut: false },
        [HEAVY]: { hp: [0, 15], knockedOut: false },
        [SCOUT]: { hp: [0, 15], knockedOut: false },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [SOLDIER]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+15 over ${SOLDIER}`,
        `+15 over ${HEAVY}`,
        `+15 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** arealeech at 7,1: tf2a-soldier@3,2 0 -> 30; tf2a-heavy@2,1 0 -> 30; tf2a-scout@0,0 0 -> 30; impaler@6,2 400 -> 300; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt71From03(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER]: { hp: [0, 30], knockedOut: false },
        [HEAVY]: { hp: [0, 30], knockedOut: false },
        [SCOUT]: { hp: [0, 30], knockedOut: false },
        [IMPALER]: { hp: [400, 300] },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [SOLDIER]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [IMPALER]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${IMPALER}`,
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+30 over ${SOLDIER}`,
        `+30 over ${HEAVY}`,
        `+30 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** arealeech at 7,0: tf2a-heavy@2,1 0 -> 20; tf2a-scout@0,0 0 -> 20; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt70From06(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [HEAVY]: { hp: [0, 20], knockedOut: false },
        [SCOUT]: { hp: [0, 20], knockedOut: false },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [HEAVY]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+20 over ${HEAVY}`,
        `+20 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** arealeech at 7,1: tf2a-heavy@2,1 0 -> 40; tf2a-scout@0,0 0 -> 40; impaler@6,2 400 -> 300; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt71From04(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [HEAVY]: { hp: [0, 40], knockedOut: false },
        [SCOUT]: { hp: [0, 40], knockedOut: false },
        [IMPALER]: { hp: [400, 300] },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [HEAVY]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [IMPALER]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${IMPALER}`,
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+40 over ${HEAVY}`,
        `+40 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** arealeech at 7,0: tf2a-demoman@2,4 0 -> 15; tf2a-heavy@2,1 0 -> 15; tf2a-scout@0,0 0 -> 15; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt70From07(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [DEMOMAN]: { hp: [0, 15], knockedOut: false },
        [HEAVY]: { hp: [0, 15], knockedOut: false },
        [SCOUT]: { hp: [0, 15], knockedOut: false },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [DEMOMAN]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+15 over ${DEMOMAN}`,
        `+15 over ${HEAVY}`,
        `+15 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** arealeech at 7,1: tf2a-demoman@2,4 0 -> 40; tf2a-scout@0,0 0 -> 40; impaler@6,2 400 -> 300; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt71From05(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [DEMOMAN]: { hp: [0, 40], knockedOut: false },
        [SCOUT]: { hp: [0, 40], knockedOut: false },
        [IMPALER]: { hp: [400, 300] },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [DEMOMAN]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [IMPALER]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${IMPALER}`,
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+40 over ${DEMOMAN}`,
        `+40 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** arealeech at 7,1: tf2a-soldier@3,2 0 -> 30; tf2a-demoman@2,4 0 -> 30; tf2a-scout@0,0 0 -> 30; impaler@6,2 400 -> 300; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt71From06(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER]: { hp: [0, 30], knockedOut: false },
        [DEMOMAN]: { hp: [0, 30], knockedOut: false },
        [SCOUT]: { hp: [0, 30], knockedOut: false },
        [IMPALER]: { hp: [400, 300] },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [SOLDIER]: ["Revived", "IdleWeak"],
        [DEMOMAN]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [IMPALER]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${IMPALER}`,
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+30 over ${SOLDIER}`,
        `+30 over ${DEMOMAN}`,
        `+30 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** arealeech at 7,1: tf2a-demoman@2,4 0 -> 30; tf2a-heavy@2,1 0 -> 30; tf2a-scout@0,0 0 -> 30; impaler@6,2 400 -> 300; priestess@6,0 95 -> 0, knocked out; Crystal@8,1 340 -> 240. */
function arealeechAt71From07(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [DEMOMAN]: { hp: [0, 30], knockedOut: false },
        [HEAVY]: { hp: [0, 30], knockedOut: false },
        [SCOUT]: { hp: [0, 30], knockedOut: false },
        [IMPALER]: { hp: [400, 300] },
        [PRIESTESS]: { hp: [95, 0], knockedOut: true },
        [CRYSTAL_81]: { hp: [340, 240] },
      },
      clips: {
        [DEMOMAN]: ["Revived", "IdleWeak"],
        [HEAVY]: ["Revived", "IdleWeak"],
        [SCOUT]: ["Revived", "IdleWeak"],
        [IMPALER]: ["DamagedMagic", "IdleWeak"],
        [PRIESTESS]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL_81]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        HERETIC_DEATH,
        REVIVE,
        REVIVE,
        REVIVE,
      ],
      flyouts: [
        `100 over ${IMPALER}`,
        `95 over ${PRIESTESS}`,
        `100 over ${CRYSTAL_81}`,
        `+30 over ${DEMOMAN}`,
        `+30 over ${HEAVY}`,
        `+30 over ${SCOUT}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

const ENDING_1: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [DEMOMAN]: "Cheer",
  [HEAVY]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOutIdle",
  [CRYSTAL_83]: "KnockedOut",
};
const ENDING_2: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [DEMOMAN]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOut",
  [CRYSTAL_83]: "KnockedOutIdle",
};
const ENDING_3: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOutIdle",
  [CRYSTAL_83]: "KnockedOut",
};
const ENDING_4: Record<string, string> = {
  [DEMOMAN]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOut",
  [CRYSTAL_83]: "KnockedOutIdle",
};
const ENDING_5: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [HEAVY]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOutIdle",
  [CRYSTAL_83]: "KnockedOut",
};
const ENDING_6: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOut",
  [CRYSTAL_83]: "KnockedOutIdle",
};
const ENDING_7: Record<string, string> = {
  [HEAVY]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOutIdle",
  [CRYSTAL_83]: "KnockedOut",
};
const ENDING_8: Record<string, string> = {
  [DEMOMAN]: "Cheer",
  [HEAVY]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOut",
  [CRYSTAL_83]: "KnockedOutIdle",
};
const ENDING_9: Record<string, string> = {
  [DEMOMAN]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOutIdle",
  [CRYSTAL_83]: "KnockedOut",
};
const ENDING_10: Record<string, string> = {
  [HEAVY]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOut",
  [CRYSTAL_83]: "KnockedOutIdle",
};
const ENDING_11: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [DEMOMAN]: "Cheer",
  [HEAVY]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOut",
  [CRYSTAL_83]: "KnockedOutIdle",
};
const ENDING_12: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [DEMOMAN]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOutIdle",
  [CRYSTAL_83]: "KnockedOut",
};
const ENDING_13: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [HEAVY]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOut",
  [CRYSTAL_83]: "KnockedOutIdle",
};
const ENDING_14: Record<string, string> = {
  [DEMOMAN]: "Cheer",
  [HEAVY]: "Cheer",
  [SCOUT]: "Cheer",
  [VOIDMONK]: "Defeated",
  [IMPALER]: "Defeated",
  [NECROMANCER_53]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [CRYSTAL_01]: "Cheer",
  [CRYSTAL_03]: "Cheer",
  [CRYSTAL_81]: "KnockedOutIdle",
  [CRYSTAL_83]: "KnockedOut",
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
    "challenge522",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge508", SUPER_PACK),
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
  name: "arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
  acts: [
    [`arealeech at 7,0`, arealeechAt70From01(4, 0)],
    [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
    [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
    [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
    [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
    [
      `${SCOUT} attacks ${CRYSTAL_83}`,
      wins(scoutAttacksCrystalFrom260(0, 2), true),
    ],
  ],
  ending: ENDING_1,
  rack: ["tf2-RespawnToken", "tf2-RespawnToken", null, null, null, null],
  gaps: [
    ...TF2_SOUNDS_MISSING,
    ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
  ],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`arealeech at 7,1`, arealeechAt71From01(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(scoutAttacksCrystalFrom260(0, 2), true),
      ],
    ],
    ending: ENDING_1,
    rack: ["tf2-RespawnToken", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From02(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_2,
    rack: ["tf2a-heavy", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, tf2-RespawnToken at 2,4, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From03(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_3,
    rack: ["tf2a-heavy", "tf2a-demoman", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, tf2-RespawnToken at 2,4, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From02(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_3,
    rack: ["tf2a-heavy", "tf2a-demoman", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, tf2-RespawnToken at 3,2, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From04(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_4,
    rack: ["tf2a-heavy", "tf2a-soldier", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From05(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_5,
    rack: ["tf2a-demoman", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From03(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_5,
    rack: ["tf2a-demoman", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, tf2-RespawnToken at 2,1, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From03(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_6,
    rack: ["tf2a-demoman", "tf2a-heavy", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, tf2-RespawnToken at 3,2, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From06(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_7,
    rack: ["tf2a-demoman", "tf2a-soldier", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, tf2-RespawnToken at 3,2, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From04(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_7,
    rack: ["tf2a-demoman", "tf2a-soldier", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From07(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_8,
    rack: ["tf2a-soldier", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, tf2-RespawnToken at 2,1, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From04(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_9,
    rack: ["tf2a-soldier", "tf2a-heavy", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, tf2-RespawnToken at 2,1, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From05(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_9,
    rack: ["tf2a-soldier", "tf2a-heavy", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, tf2-RespawnToken at 2,4, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From06(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_10,
    rack: ["tf2a-soldier", "tf2a-demoman", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`arealeech at 7,1`, arealeechAt71From01(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(scoutAttacksCrystalFrom240(0, 2), true),
      ],
    ],
    ending: ENDING_11,
    rack: ["tf2-RespawnToken", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From06(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_12,
    rack: ["tf2a-heavy", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, tf2-RespawnToken at 2,4, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From02(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_6,
    rack: ["tf2a-heavy", "tf2a-demoman", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, tf2-RespawnToken at 3,2, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From05(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_9,
    rack: ["tf2a-heavy", "tf2a-soldier", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From03(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_13,
    rack: ["tf2a-demoman", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, tf2-RespawnToken at 2,1, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From02(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_3,
    rack: ["tf2a-demoman", "tf2a-heavy", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, tf2-RespawnToken at 3,2, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From04(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_10,
    rack: ["tf2a-demoman", "tf2a-soldier", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From07(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_14,
    rack: ["tf2a-soldier", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, tf2-RespawnToken at 2,1, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From05(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_4,
    rack: ["tf2a-soldier", "tf2a-heavy", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, tf2-RespawnToken at 2,4, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From04(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_7,
    rack: ["tf2a-soldier", "tf2a-demoman", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`arealeech at 7,0`, arealeechAt70From01(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(scoutAttacksCrystalFrom240(0, 2), true),
      ],
    ],
    ending: ENDING_11,
    rack: ["tf2-RespawnToken", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From02(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_12,
    rack: ["tf2a-heavy", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, tf2-RespawnToken at 2,4, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From03(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_6,
    rack: ["tf2a-heavy", "tf2a-demoman", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, tf2-RespawnToken at 3,2, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From04(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_9,
    rack: ["tf2a-heavy", "tf2a-soldier", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From05(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_13,
    rack: ["tf2a-demoman", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, tf2-RespawnToken at 2,1, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From03(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_3,
    rack: ["tf2a-demoman", "tf2a-heavy", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, tf2-RespawnToken at 3,2, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From06(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_10,
    rack: ["tf2a-demoman", "tf2a-soldier", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From07(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_14,
    rack: ["tf2a-soldier", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, tf2-RespawnToken at 2,1, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From04(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_4,
    rack: ["tf2a-soldier", "tf2a-heavy", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, tf2-RespawnToken at 2,4, arealeech at 7,0, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,1, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,0`, arealeechAt70From06(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_81}`, scoutAttacksCrystalFrom240(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(1, 2)],
      [
        `${SCOUT} attacks ${CRYSTAL_83}`,
        wins(
          scoutAttacksCrystalFrom260(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_7,
    rack: ["tf2a-soldier", "tf2a-demoman", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From06(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_2,
    rack: ["tf2a-heavy", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,1, tf2-RespawnToken at 3,2, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From05(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_4,
    rack: ["tf2a-heavy", "tf2a-soldier", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 2,4, tf2-RespawnToken at 2,1, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`tf2-RespawnToken at 2,1`, tf2RespawnTokenAt21(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From02(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [SOLDIER, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_6,
    rack: ["tf2a-demoman", "tf2a-heavy", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From07(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [DEMOMAN, HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_8,
    rack: ["tf2a-soldier", "tf2-RespawnToken", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
  {
    name: "tf2-RespawnToken at 3,2, tf2-RespawnToken at 2,4, arealeech at 7,1, tf2a-scout@0,0 moves to 6,0, tf2a-scout@0,0 moves to 8,2, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,3, tf2a-scout@0,0 attacks Crystal@8,1",
    acts: [
      [`tf2-RespawnToken at 3,2`, tf2RespawnTokenAt32(5, 0)],
      [`tf2-RespawnToken at 2,4`, tf2RespawnTokenAt24(5, 0)],
      [`arealeech at 7,1`, arealeechAt71From04(4, 0)],
      [`${SCOUT} moves to 6,0`, scoutMovesTo60(4, 1, "0,0")],
      [`${SCOUT} moves to 8,2`, scoutMovesTo82(3, 1, "6,0")],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom520(2, 1)],
      [`${SCOUT} attacks ${CRYSTAL_83}`, scoutAttacksCrystalFrom260(1, 1)],
      [
        `${SCOUT} attacks ${CRYSTAL_81}`,
        wins(
          scoutAttacksCrystalFrom240(0, 2),
          true,
          [VOIDMONK, IMPALER, NECROMANCER_53, NECROMANCER_41],
          [HEAVY, SCOUT, CRYSTAL_01, CRYSTAL_03],
        ),
      ],
    ],
    ending: ENDING_10,
    rack: ["tf2a-soldier", "tf2a-demoman", null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate([CRYSTAL_01, CRYSTAL_03], "Cheer"),
    ],
  },
];

describe("challenge522 Game Over, Man!", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge522",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(CRYSTALS_KILL));
        deepEqual(board.units(), [
          { ...standing(SOLDIER, 0, 800, "KnockedOutIdle"), knockedOut: true },
          { ...standing(DEMOMAN, 0, 800, "KnockedOutIdle"), knockedOut: true },
          { ...standing(HEAVY, 0, 1100, "KnockedOutIdle"), knockedOut: true },
          { ...standing(SCOUT, 0, 650, "KnockedOutIdle"), knockedOut: true },
          standing(VOIDMONK, 800, 800, "IdleFull"),
          standing(IMPALER, 400, 800, "IdleWeak"),
          standing(PRIESTESS, 95, 800, "IdleWeak"),
          standing(NECROMANCER_53, 600, 800, "Idle"),
          standing(NECROMANCER_41, 600, 800, "Idle"),
          standing(CRYSTAL_01, 9000, 9000, "IdleFull"),
          standing(CRYSTAL_03, 9000, 9000, "IdleFull"),
          standing(CRYSTAL_81, 340, 9000, "IdleWeak"),
          standing(CRYSTAL_83, 520, 9000, "IdleWeak"),
        ]);
        deepEqual(board.game.rack, [
          "tf2-RespawnToken",
          "tf2-RespawnToken",
          "arealeech",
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

  // Nothing of yours stands on the board, so this casts the Soul Harvest
  // first, getting the four TF2 units up, and walks the soldier to and fro
  // (rather than expected.ts's runsOutOfActionPoints, which only moves).
  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge522",
      async (board) => {
        // The soldier, revived on 15, rests weak, and the priestess the
        // harvest knocked out is still down.
        const walks = (to: string, ap: number, from: string): Step => ({
          ...moved(SOLDIER, to, ap, from, "IdleWeak"),
          koCount: [1, 1],
        });
        await board.tapNote();
        const [harvest, harvested] = MAIN.acts[0];
        deepEqual(await board.act(harvest), harvested, harvest);
        deepEqual(
          await board.act(`${SOLDIER} moves to 3,1`),
          walks("3,1", 3, "3,2"),
        );
        deepEqual(
          await board.act(`${SOLDIER} moves to 3,2`),
          walks("3,2", 2, "3,1"),
        );
        deepEqual(
          await board.act(`${SOLDIER} moves to 3,1`),
          walks("3,1", 1, "3,2"),
        );
        deepEqual(await board.act(`${SOLDIER} moves to 3,2`), {
          ...walks("3,2", 0, "3,1"),
          note: OUT_OF_AP,
          arrow: AT_THE_WHEEL,
        });
        // A tap takes the last move back, and the note and arrow with it.
        deepEqual(await board.wheel(), {
          ...step(0, {
            units: { [SOLDIER]: { at: ["3,2", "3,1"] } },
            sounds: [WHEEL],
          }),
          ap: [0, 1],
          koCount: [1, 1],
        });
        deepEqual(await board.act(`${SOLDIER} moves to 3,0`), {
          ...walks("3,0", 0, "3,1"),
          note: OUT_OF_AP,
          arrow: AT_THE_WHEEL,
        });
        // A hold takes back the whole turn: the four are bodies again, and
        // the priestess and the crystal are as they were.
        deepEqual(await board.wheel(true), {
          ...step(0, {
            units: {
              [SOLDIER]: { hp: [15, 0], knockedOut: true, at: ["3,0", "3,2"] },
              [DEMOMAN]: { hp: [15, 0], knockedOut: true },
              [HEAVY]: { hp: [15, 0], knockedOut: true },
              [SCOUT]: { hp: [15, 0], knockedOut: true },
              [PRIESTESS]: { hp: [0, 95], knockedOut: false },
              [CRYSTAL_81]: { hp: [240, 340] },
            },
            clips: {
              [SOLDIER]: ["KnockedOutIdle"],
              [DEMOMAN]: ["KnockedOutIdle"],
              [HEAVY]: ["KnockedOutIdle"],
              [SCOUT]: ["KnockedOutIdle"],
              [PRIESTESS]: ["IdleWeak"],
            },
            sounds: [WHEEL],
          }),
          ap: [0, 5],
          koCount: [1, 0],
        });
      },
      [...TF2_SOUNDS_MISSING],
    ));

  it("wins: Soul Harvest knocks out the priestess and revives the four, and the scout runs over her body to the Power square and breaks both crystals", () =>
    withBoard("challenge522", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge522", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
