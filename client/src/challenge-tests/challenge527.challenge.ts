// Super Challenge Pack 30/30, "Stomping Savior": three TF2 soldiers, three TF2
// engineers (two of them on the same square, 8,0), a TF2 medic, three
// necromancers, an impaler and a small crystal of yours, with a weapon, a
// scroll, jarate, two Soul Harvests and a sandvich on the dock, against eleven
// of the enemy's, six of them on 300 or 400; stomp three of them within 5 AP.
// See harness.ts for how the board is played and what each Step records, and
// expected.ts for what every challenge shares.
//
// A TF2 unit's stomp wins its action point back (re/README.md "The TF2 stomp's
// action point"), so knocking out and stomping three bodies fits in 5. The win
// is the user's line: the soldier at 3,4 rockets the impaler at 3,2 out,
// throwing the body back to 3,1 (re/README.md "The TF2 soldier's ranged-only
// knockback"); the sandvich (re/README.md "The sandvich") takes the soldier at
// 1,0 onto it, and from there he shoots the priestess at 4,0 out and stomps
// her too. The impaler at 8,1 knocks out the priestess at 6,1 and pulls her
// body in to 7,1, and the engineer at 8,0 walks onto it - or the impaler does,
// without the action point back.
//
// Every way to win stomps three of the four enemies on 300 - the impalers at
// 3,2 and 6,3 and the priestesses at 4,0 and 6,1 - their bodies thrown by a
// soldier's rocket or pulled in by the impaler. A TF2 unit or the impaler
// walks on, a necromancer raises a phantom on one (re/README.md "Raising the
// dead"), or that phantom flies onto another, and some lines give the sandvich
// to a soldier or an engineer for the longer walk. The lines are those orders
// in every arrangement that plays out differently, picked from a fast replay
// of all of them (see challenge508) and then played in full.
//
// The search of this board, every action at every action point as for the
// rest of the pack, only finished with one cut: with one action point left and
// fewer bodies on the board than stomps still to make, a position is lost,
// since only a TF2 unit's stomp gives the action point back, and it uses a
// body up. It found 1503 winning orders, 43 ways to win once the orders that
// come to the same are put together.
//
// The two engineers on 8,0 share the label tf2a-engineer@8,0, so the harness
// only tells one of them apart and always picks the first. That leaves two of
// the 43 untested, the two where both walk onto bodies: one onto the
// priestess's at 7,1 and the other, with the sandvich or by way of 7,0, onto
// the one at 5,0 that the soldier at 1,0 shoots out. It is also why a line
// that ends with the engineer's walk shows no clips for him in its last Step:
// the other engineer's Cheer takes the label's place.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CONTINUE_ONLY,
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  PONDER,
  SELECT,
  STEPS,
  STOMP_THREE,
  cantCelebrate,
  endsInVictory,
  goalNote,
  moved,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const SMALL_CRYSTAL = "SmallCrystal@3,0";
const SOLDIER_02 = "tf2a-soldier@0,2";
const SOLDIER_34 = "tf2a-soldier@3,4";
const SOLDIER_10 = "tf2a-soldier@1,0";
const ENGINEER_80 = "tf2a-engineer@8,0";
const ENGINEER_84 = "tf2a-engineer@8,4";
const MEDIC = "tf2a-medic@0,0";
const NECROMANCER_01 = "necromancer@0,1";
const NECROMANCER_03 = "necromancer@0,3";
const IMPALER_81 = "impaler@8,1";
const NECROMANCER_83 = "necromancer@8,3";
const IMPALER_32 = "impaler@3,2";
const VOIDMONK_23 = "voidmonk@2,3";
const PRIESTESS_40 = "priestess@4,0";
const NECROMANCER_43 = "necromancer@4,3";
const PRIESTESS_61 = "priestess@6,1";
const IMPALER_63 = "impaler@6,3";
const VOIDMONK_04 = "voidmonk@0,4";
const VOIDMONK_54 = "voidmonk@5,4";
const VOIDMONK_82 = "voidmonk@8,2";
const VOIDMONK_60 = "voidmonk@6,0";
const NECROMANCER_41 = "necromancer@4,1";
const PHANTOM_74 = "phantom@7,4";
const PHANTOM_31 = "phantom@3,1";

const BAZOOKA_FIRE = "sound/DWF_Bazooka_Fire.mp3";
const SOLDIER_FIRE_MAIN = "sound/TF2_Soldier_Fire_Main.mp3";
const BAZOOKA_EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
const IMPALER_DEATH = "sound/DE-Impaler_Death.mp3";
const SANDVICH_PICKUP = "sound/TF2_Sandvich_Pickup.mp3";
const SANDVICH_DEPLOY = "sound/TF2_Sandvich_Deploy.mp3";
const KO_PLAYER_STOMP = "sound/KO_Player_Stomp.mp3";
const HERETIC_DEATH = "sound/DE-Heretic_Death.mp3";
const IMPALER_ATTACK_THROW_SPEAR = "sound/DE-Impaler_Attack_Throw_Spear.mp3";
const PHANTOM_SPAWN = "sound/DE-Phantom_Spawn.mp3";

/** Who cheers when the board is won. */
const TEAM = [
  SMALL_CRYSTAL,
  SOLDIER_02,
  SOLDIER_34,
  SOLDIER_10,
  ENGINEER_80,
  ENGINEER_84,
  MEDIC,
  NECROMANCER_01,
  NECROMANCER_03,
  IMPALER_81,
  NECROMANCER_83,
];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [
  VOIDMONK_23,
  NECROMANCER_43,
  IMPALER_63,
  VOIDMONK_04,
  VOIDMONK_54,
  VOIDMONK_82,
  VOIDMONK_60,
  NECROMANCER_41,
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

/** tf2a-soldier@3,4 attacks impaler@3,2: impaler@3,2 300 -> 0, knocked out, to 3,1. */
function soldierAttacksImpalerFrom3001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER_32]: { hp: [300, 0], knockedOut: true, at: ["3,2", "3,1"] },
      },
      clips: {
        [SOLDIER_34]: ["IdleActive", "Attack", "IdleFull"],
        [IMPALER_32]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGE,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        IMPALER_DEATH,
      ],
      flyouts: [`300 over ${IMPALER_32}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2-sandwich on tf2a-soldier@1,0. */
function tf2sandwichOnSoldier1(ap: number, ko: number): Step {
  return {
    ...step(ap, { sounds: [SANDVICH_PICKUP, SANDVICH_DEPLOY] }),
    koCount: [ko, ko],
  };
}

/** tf2a-soldier@1,0 moves to 3,1: impaler@3,2 gone. */
function soldierMovesTo311(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER_10]: { at: [from, "3,1"] },
        [IMPALER_32]: { removed: true },
      },
      clips: { [SOLDIER_10]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-soldier@1,0 attacks priestess@4,0: priestess@4,0 300 -> 0, knocked out. */
function soldierAttacksPriestessFrom3001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS_40]: { hp: [300, 0], knockedOut: true } },
      clips: {
        [SOLDIER_10]: ["IdleActive", "Attack", "IdleFull"],
        [PRIESTESS_40]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGE,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        HERETIC_DEATH,
      ],
      flyouts: [`300 over ${PRIESTESS_40}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-soldier@1,0 moves to 4,0: priestess@4,0 gone. */
function soldierMovesTo401(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER_10]: { at: [from, "4,0"] },
        [PRIESTESS_40]: { removed: true },
      },
      clips: { [SOLDIER_10]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** impaler@8,1 attacks priestess@6,1: priestess@6,1 300 -> 0, knocked out, to 7,1. */
function impalerAttacksPriestessFrom3001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [PRIESTESS_61]: { hp: [300, 0], knockedOut: true, at: ["6,1", "7,1"] },
      },
      clips: {
        [IMPALER_81]: ["IdleActive", "Attack", "IdleFull"],
        [PRIESTESS_61]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        IMPALER_ATTACK_THROW_SPEAR,
        DAMAGE,
        KO_PUNCH,
        HERETIC_DEATH,
      ],
      flyouts: [`300 over ${PRIESTESS_61}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-engineer@8,0 moves to 7,1: priestess@6,1 gone. */
function engineerMovesTo711(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [ENGINEER_80]: { at: [from, "7,1"] },
        [PRIESTESS_61]: { removed: true },
      },
      clips: { [ENGINEER_80]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-soldier@0,2 attacks impaler@3,2: impaler@3,2 300 -> 0, knocked out, to 4,2. */
function soldierAttacksImpalerFrom3002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER_32]: { hp: [300, 0], knockedOut: true, at: ["3,2", "4,2"] },
      },
      clips: {
        [SOLDIER_02]: ["IdleActive", "Attack", "IdleFull"],
        [IMPALER_32]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGE,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        IMPALER_DEATH,
      ],
      flyouts: [`300 over ${IMPALER_32}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-soldier@0,2 moves to 2,2. */
function soldierMovesTo22(ap: number, ko: number, from: string): Step {
  return { ...moved(SOLDIER_02, "2,2", ap, from), koCount: [ko, ko] };
}

/** tf2a-soldier@0,2 moves to 4,2: impaler@3,2 gone. */
function soldierMovesTo421(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER_02]: { at: [from, "4,2"] },
        [IMPALER_32]: { removed: true },
      },
      clips: { [SOLDIER_02]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-soldier@0,2 attacks impaler@6,3: impaler@6,3 300 -> 0, knocked out, to 7,4. */
function soldierAttacksImpalerFrom3003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER_63]: { hp: [300, 0], knockedOut: true, at: ["6,3", "7,4"] },
      },
      clips: {
        [SOLDIER_02]: ["IdleActive", "Attack", "IdleFull"],
        [IMPALER_63]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGE,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        IMPALER_DEATH,
      ],
      flyouts: [`300 over ${IMPALER_63}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** impaler@8,1 moves to 6,1. */
function impalerMovesTo61(ap: number, ko: number, from: string): Step {
  return { ...moved(IMPALER_81, "6,1", ap, from), koCount: [ko, ko] };
}

/** impaler@8,1 attacks impaler@6,3: impaler@6,3 300 -> 0, knocked out, to 6,2. */
function impalerAttacksImpaler(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER_63]: { hp: [300, 0], knockedOut: true, at: ["6,3", "6,2"] },
      },
      clips: {
        [IMPALER_81]: ["IdleActive", "Attack", "IdleFull"],
        [IMPALER_63]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        IMPALER_ATTACK_THROW_SPEAR,
        DAMAGE,
        KO_PUNCH,
        IMPALER_DEATH,
      ],
      flyouts: [`300 over ${IMPALER_63}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-engineer@8,0 moves to 6,2: impaler@6,3 gone. */
function engineerMovesTo62(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [ENGINEER_80]: { at: [from, "6,2"] },
        [IMPALER_63]: { removed: true },
      },
      clips: { [ENGINEER_80]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-soldier@1,0 attacks priestess@4,0: priestess@4,0 300 -> 0, knocked out, to 5,0. */
function soldierAttacksPriestessFrom3002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [PRIESTESS_40]: { hp: [300, 0], knockedOut: true, at: ["4,0", "5,0"] },
      },
      clips: {
        [SOLDIER_10]: ["IdleActive", "Attack", "IdleFull"],
        [PRIESTESS_40]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGE,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        HERETIC_DEATH,
      ],
      flyouts: [`300 over ${PRIESTESS_40}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-engineer@8,0 moves to 7,1. */
function engineerMovesTo712(ap: number, ko: number, from: string): Step {
  return { ...moved(ENGINEER_80, "7,1", ap, from), koCount: [ko, ko] };
}

/** impaler@8,1 attacks priestess@6,1: priestess@6,1 300 -> 0, knocked out. */
function impalerAttacksPriestessFrom3002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS_61]: { hp: [300, 0], knockedOut: true } },
      clips: {
        [IMPALER_81]: ["IdleActive", "Attack", "IdleFull"],
        [PRIESTESS_61]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        IMPALER_ATTACK_THROW_SPEAR,
        DAMAGE,
        KO_PUNCH,
        HERETIC_DEATH,
      ],
      flyouts: [`300 over ${PRIESTESS_61}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-engineer@8,0 moves to 6,1: priestess@6,1 gone. */
function engineerMovesTo611(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [ENGINEER_80]: { at: [from, "6,1"] },
        [PRIESTESS_61]: { removed: true },
      },
      clips: { [ENGINEER_80]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-engineer@8,0 moves to 5,0: priestess@4,0 gone. */
function engineerMovesTo50(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [ENGINEER_80]: { at: [from, "5,0"] },
        [PRIESTESS_40]: { removed: true },
      },
      clips: { [ENGINEER_80]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-soldier@3,4 moves to 3,2. */
function soldierMovesTo32(ap: number, ko: number, from: string): Step {
  return { ...moved(SOLDIER_34, "3,2", ap, from), koCount: [ko, ko] };
}

/** tf2a-soldier@3,4 moves to 4,2: impaler@3,2 gone. */
function soldierMovesTo422(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER_34]: { at: [from, "4,2"] },
        [IMPALER_32]: { removed: true },
      },
      clips: { [SOLDIER_34]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-soldier@3,4 attacks impaler@6,3: impaler@6,3 300 -> 0, knocked out, to 7,4. */
function soldierAttacksImpalerFrom3004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER_63]: { hp: [300, 0], knockedOut: true, at: ["6,3", "7,4"] },
      },
      clips: {
        [SOLDIER_34]: ["IdleActive", "Attack", "IdleFull"],
        [IMPALER_63]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGE,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        IMPALER_DEATH,
      ],
      flyouts: [`300 over ${IMPALER_63}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-soldier@3,4 moves to 3,3. */
function soldierMovesTo33(ap: number, ko: number, from: string): Step {
  return { ...moved(SOLDIER_34, "3,3", ap, from), koCount: [ko, ko] };
}

/** tf2-sandwich on tf2a-soldier@0,2. */
function tf2sandwichOnSoldier2(ap: number, ko: number): Step {
  return {
    ...step(ap, { sounds: [SANDVICH_PICKUP, SANDVICH_DEPLOY] }),
    koCount: [ko, ko],
  };
}

/** tf2-sandwich on tf2a-soldier@3,4. */
function tf2sandwichOnSoldier3(ap: number, ko: number): Step {
  return {
    ...step(ap, { sounds: [SANDVICH_PICKUP, SANDVICH_DEPLOY] }),
    koCount: [ko, ko],
  };
}

/** tf2a-soldier@0,2 moves to 1,1. */
function soldierMovesTo111(ap: number, ko: number, from: string): Step {
  return { ...moved(SOLDIER_02, "1,1", ap, from), koCount: [ko, ko] };
}

/** tf2a-soldier@0,2 moves to 3,1: impaler@3,2 gone. */
function soldierMovesTo312(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER_02]: { at: [from, "3,1"] },
        [IMPALER_32]: { removed: true },
      },
      clips: { [SOLDIER_02]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-soldier@0,2 attacks priestess@4,0: priestess@4,0 300 -> 0, knocked out. */
function soldierAttacksPriestessFrom3003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS_40]: { hp: [300, 0], knockedOut: true } },
      clips: {
        [SOLDIER_02]: ["IdleActive", "Attack", "IdleFull"],
        [PRIESTESS_40]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGE,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        HERETIC_DEATH,
      ],
      flyouts: [`300 over ${PRIESTESS_40}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** necromancer@0,1 attacks impaler@3,2: phantom@3,1 to 3,1; impaler@3,2 gone. */
function necromancerAttacksImpaler1(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [PHANTOM_31]: { at: ["", "3,1"] },
        [IMPALER_32]: { removed: true },
      },
      clips: {
        [NECROMANCER_01]: ["IdleActive", "Ability", "IdleFull"],
        [PHANTOM_31]: ["IdleFull", "Revived", "IdleFull"],
      },
      sounds: [SELECT, PONDER, PHANTOM_SPAWN, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-soldier@1,0 moves to 5,0: priestess@4,0 gone. */
function soldierMovesTo50(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER_10]: { at: [from, "5,0"] },
        [PRIESTESS_40]: { removed: true },
      },
      clips: { [SOLDIER_10]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2-sandwich on tf2a-engineer@8,0. */
function tf2sandwichOnEngineer(ap: number, ko: number): Step {
  return {
    ...step(ap, { sounds: [SANDVICH_PICKUP, SANDVICH_DEPLOY] }),
    koCount: [ko, ko],
  };
}

/** tf2a-soldier@1,0 moves to 1,1. */
function soldierMovesTo112(ap: number, ko: number, from: string): Step {
  return { ...moved(SOLDIER_10, "1,1", ap, from), koCount: [ko, ko] };
}

/** tf2a-soldier@3,4 moves to 3,1: impaler@3,2 gone. */
function soldierMovesTo313(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER_34]: { at: [from, "3,1"] },
        [IMPALER_32]: { removed: true },
      },
      clips: { [SOLDIER_34]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-soldier@3,4 attacks priestess@4,0: priestess@4,0 300 -> 0, knocked out. */
function soldierAttacksPriestessFrom3004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PRIESTESS_40]: { hp: [300, 0], knockedOut: true } },
      clips: {
        [SOLDIER_34]: ["IdleActive", "Attack", "IdleFull"],
        [PRIESTESS_40]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGE,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        HERETIC_DEATH,
      ],
      flyouts: [`300 over ${PRIESTESS_40}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-engineer@8,4 moves to 7,4: impaler@6,3 gone. */
function engineerMovesTo74(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [ENGINEER_84]: { at: [from, "7,4"] },
        [IMPALER_63]: { removed: true },
      },
      clips: { [ENGINEER_84]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-soldier@0,2 moves to 4,0: priestess@4,0 gone. */
function soldierMovesTo402(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER_02]: { at: [from, "4,0"] },
        [PRIESTESS_40]: { removed: true },
      },
      clips: { [SOLDIER_02]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-soldier@1,0 moves to 2,0. */
function soldierMovesTo20(ap: number, ko: number, from: string): Step {
  return { ...moved(SOLDIER_10, "2,0", ap, from), koCount: [ko, ko] };
}

/** tf2a-soldier@3,4 moves to 4,0: priestess@4,0 gone. */
function soldierMovesTo403(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [SOLDIER_34]: { at: [from, "4,0"] },
        [PRIESTESS_40]: { removed: true },
      },
      clips: { [SOLDIER_34]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-engineer@8,0 moves to 5,1. */
function engineerMovesTo51(ap: number, ko: number, from: string): Step {
  return { ...moved(ENGINEER_80, "5,1", ap, from), koCount: [ko, ko] };
}

/** tf2a-soldier@1,0 moves to 2,1. */
function soldierMovesTo21(ap: number, ko: number, from: string): Step {
  return { ...moved(SOLDIER_10, "2,1", ap, from), koCount: [ko, ko] };
}

/** tf2a-soldier@3,4 moves to 4,4. */
function soldierMovesTo44(ap: number, ko: number, from: string): Step {
  return { ...moved(SOLDIER_34, "4,4", ap, from), koCount: [ko, ko] };
}

/** tf2a-engineer@8,0 moves to 7,0. */
function engineerMovesTo70(ap: number, ko: number, from: string): Step {
  return { ...moved(ENGINEER_80, "7,0", ap, from), koCount: [ko, ko] };
}

/** tf2a-engineer@8,0 moves to 6,1. */
function engineerMovesTo612(ap: number, ko: number, from: string): Step {
  return { ...moved(ENGINEER_80, "6,1", ap, from), koCount: [ko, ko] };
}

/** tf2a-engineer@8,0 moves to 7,1: priestess@6,1 gone. */
function engineerMovesTo713(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [ENGINEER_80]: { at: [from, "7,1"] },
        [PRIESTESS_61]: { removed: true },
      },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** impaler@8,1 moves to 7,1: priestess@6,1 gone. */
function impalerMovesTo71(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER_81]: { at: [from, "7,1"] },
        [PRIESTESS_61]: { removed: true },
      },
      clips: { [IMPALER_81]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
  };
}

/** necromancer@8,3 attacks impaler@6,3: phantom@7,4 to 7,4; impaler@6,3 gone. */
function necromancerAttacksImpaler2(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [PHANTOM_74]: { at: ["", "7,4"] },
        [IMPALER_63]: { removed: true },
      },
      clips: {
        [NECROMANCER_83]: ["IdleActive", "Ability", "IdleFull"],
        [PHANTOM_74]: ["IdleFull", "Revived"],
      },
      sounds: [SELECT, PONDER, PHANTOM_SPAWN, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-engineer@8,0 moves to 4,2: impaler@3,2 gone. */
function engineerMovesTo42(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [ENGINEER_80]: { at: [from, "4,2"] },
        [IMPALER_32]: { removed: true },
      },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** impaler@8,1 moves to 5,0: priestess@4,0 gone. */
function impalerMovesTo50(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [IMPALER_81]: { at: [from, "5,0"] },
        [PRIESTESS_40]: { removed: true },
      },
      clips: { [IMPALER_81]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
  };
}

/** necromancer@0,1 attacks impaler@3,2: phantom@3,1 to 3,1; impaler@3,2 gone. */
function necromancerAttacksImpaler3(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [PHANTOM_31]: { at: ["", "3,1"] },
        [IMPALER_32]: { removed: true },
      },
      clips: {
        [NECROMANCER_01]: ["IdleActive", "Ability", "IdleFull"],
        [PHANTOM_31]: ["IdleFull", "Revived"],
      },
      sounds: [SELECT, PONDER, PHANTOM_SPAWN, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
  };
}

/** phantom@3,1 moves to 5,0: priestess@4,0 gone. */
function phantomMovesTo50(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [PHANTOM_31]: { at: [from, "5,0"] },
        [PRIESTESS_40]: { removed: true },
      },
      clips: { [PHANTOM_31]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [
        SELECT,
        PONDER,
        "sound/Character_Movement_Flying.mp3",
        KO_PLAYER_STOMP,
      ],
    }),
    koCount: [ko, ko],
  };
}

const ENDING_1: Record<string, string> = {
  [SMALL_CRYSTAL]: "Cheer",
  [SOLDIER_02]: "Cheer",
  [SOLDIER_34]: "Cheer",
  [SOLDIER_10]: "Cheer",
  [ENGINEER_80]: "Cheer",
  [ENGINEER_84]: "Cheer",
  [MEDIC]: "Cheer",
  [NECROMANCER_01]: "Cheer",
  [NECROMANCER_03]: "Cheer",
  [IMPALER_81]: "Cheer",
  [NECROMANCER_83]: "Cheer",
  [VOIDMONK_23]: "Defeated",
  [NECROMANCER_43]: "Defeated",
  [IMPALER_63]: "Defeated",
  [VOIDMONK_04]: "Defeated",
  [VOIDMONK_54]: "Defeated",
  [VOIDMONK_82]: "Defeated",
  [VOIDMONK_60]: "Defeated",
  [NECROMANCER_41]: "Defeated",
};
const ENDING_2: Record<string, string> = {
  [SMALL_CRYSTAL]: "Cheer",
  [SOLDIER_02]: "Cheer",
  [SOLDIER_34]: "Cheer",
  [SOLDIER_10]: "Cheer",
  [ENGINEER_80]: "Cheer",
  [ENGINEER_84]: "Cheer",
  [MEDIC]: "Cheer",
  [NECROMANCER_01]: "Cheer",
  [NECROMANCER_03]: "Cheer",
  [IMPALER_81]: "Cheer",
  [NECROMANCER_83]: "Cheer",
  [VOIDMONK_23]: "Defeated",
  [PRIESTESS_40]: "Defeated",
  [NECROMANCER_43]: "Defeated",
  [VOIDMONK_04]: "Defeated",
  [VOIDMONK_54]: "Defeated",
  [VOIDMONK_82]: "Defeated",
  [VOIDMONK_60]: "Defeated",
  [NECROMANCER_41]: "Defeated",
};
const ENDING_3: Record<string, string> = {
  [SMALL_CRYSTAL]: "Cheer",
  [SOLDIER_02]: "Cheer",
  [SOLDIER_34]: "Cheer",
  [SOLDIER_10]: "Cheer",
  [ENGINEER_80]: "Cheer",
  [ENGINEER_84]: "Cheer",
  [MEDIC]: "Cheer",
  [NECROMANCER_01]: "Cheer",
  [NECROMANCER_03]: "Cheer",
  [IMPALER_81]: "Cheer",
  [NECROMANCER_83]: "Cheer",
  [IMPALER_32]: "Defeated",
  [VOIDMONK_23]: "Defeated",
  [NECROMANCER_43]: "Defeated",
  [VOIDMONK_04]: "Defeated",
  [VOIDMONK_54]: "Defeated",
  [VOIDMONK_82]: "Defeated",
  [VOIDMONK_60]: "Defeated",
  [NECROMANCER_41]: "Defeated",
};
const ENDING_4: Record<string, string> = {
  [SMALL_CRYSTAL]: "Cheer",
  [SOLDIER_02]: "Cheer",
  [SOLDIER_34]: "Cheer",
  [SOLDIER_10]: "Cheer",
  [ENGINEER_80]: "Cheer",
  [ENGINEER_84]: "Cheer",
  [MEDIC]: "Cheer",
  [NECROMANCER_01]: "Cheer",
  [NECROMANCER_03]: "Cheer",
  [IMPALER_81]: "Cheer",
  [NECROMANCER_83]: "Cheer",
  [VOIDMONK_23]: "Defeated",
  [NECROMANCER_43]: "Defeated",
  [IMPALER_63]: "Defeated",
  [VOIDMONK_04]: "Defeated",
  [VOIDMONK_54]: "Defeated",
  [VOIDMONK_82]: "Defeated",
  [VOIDMONK_60]: "Defeated",
  [NECROMANCER_41]: "Defeated",
  [PHANTOM_31]: "Cheer",
};

/** One way to win, its actions in the order they're played. */
interface Line {
  name: string;
  acts: [action: string, step: Step][];
  ending: Record<string, string>;
  /** The winning action raises a phantom, which shows in the ending too. */
  winRaises?: true;
  rack: (string | null)[];
  gaps: string[];
}

/** However it was won: what the dock has left, and the ending. */
async function endsInWin(board: Board, line: Line): Promise<void> {
  deepEqual(board.game.rack, line.rack);
  // A phantom the winning action raises starts its part in the ending before
  // the harness has given it a name, so it's there by its id. It's the newest
  // unit on the board.
  let ending = line.ending;
  if (line.winRaises) {
    const phantom = board.game.game.units.at(-1)!;
    equal(phantom.typeName, "phantom");
    ending = { ...ending, [`phantom#${phantom.id}`]: "Revived" };
  }
  await endsInVictory(board, "challenge527", ending, CONTINUE_ONLY, "leave");
}

async function plays(board: Board, line: Line): Promise<void> {
  await board.tapNote();
  for (const [action, expected] of line.acts) {
    deepEqual(await board.act(action), expected, action);
  }
  await endsInWin(board, line);
}

/** The line the "wins:" test plays. */
const MAIN: Line = {
  name: "tf2a-soldier@3,4 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@1,0, tf2a-soldier@1,0 moves to 3,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-soldier@1,0 moves to 4,0, impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1",
  acts: [
    [
      `${SOLDIER_34} attacks ${IMPALER_32}`,
      soldierAttacksImpalerFrom3001(4, 0),
    ],
    [`tf2-sandwich on ${SOLDIER_10}`, tf2sandwichOnSoldier1(3, 1)],
    [`${SOLDIER_10} moves to 3,1`, soldierMovesTo311(3, 1, "1,0")],
    [
      `${SOLDIER_10} attacks ${PRIESTESS_40}`,
      soldierAttacksPriestessFrom3001(2, 1),
    ],
    [`${SOLDIER_10} moves to 4,0`, soldierMovesTo401(2, 2, "3,1")],
    [
      `${IMPALER_81} attacks ${PRIESTESS_61}`,
      impalerAttacksPriestessFrom3001(1, 2),
    ],
    [`${ENGINEER_80} moves to 7,1`, wins(engineerMovesTo713(1, 3, "8,0"))],
  ],
  ending: ENDING_1,
  rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
  gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "tf2a-soldier@3,4 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@1,0, tf2a-soldier@1,0 moves to 3,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-soldier@1,0 moves to 4,0, impaler@8,1 attacks priestess@6,1, impaler@8,1 moves to 7,1",
    acts: [
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(4, 0),
      ],
      [`tf2-sandwich on ${SOLDIER_10}`, tf2sandwichOnSoldier1(3, 1)],
      [`${SOLDIER_10} moves to 3,1`, soldierMovesTo311(3, 1, "1,0")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3001(2, 1),
      ],
      [`${SOLDIER_10} moves to 4,0`, soldierMovesTo401(2, 2, "3,1")],
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(1, 2),
      ],
      [`${IMPALER_81} moves to 7,1`, wins(impalerMovesTo71(0, 3, "8,1"))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2a-soldier@0,2 moves to 2,2, tf2a-soldier@0,2 moves to 4,2, tf2a-soldier@0,2 attacks impaler@6,3, necromancer@8,3 attacks impaler@6,3",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`${SOLDIER_02} moves to 2,2`, soldierMovesTo22(2, 2, "0,2")],
      [`${SOLDIER_02} moves to 4,2`, soldierMovesTo421(2, 2, "2,2")],
      [
        `${SOLDIER_02} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3003(1, 2),
      ],
      [
        `${NECROMANCER_83} attacks ${IMPALER_63}`,
        wins(
          necromancerAttacksImpaler2(0, 3),
          false,
          [
            VOIDMONK_23,
            PRIESTESS_40,
            NECROMANCER_43,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_74,
          ],
        ),
      ],
    ],
    ending: ENDING_2,
    winRaises: true,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, impaler@8,1 moves to 6,1, impaler@8,1 attacks impaler@6,3, tf2a-engineer@8,0 moves to 7,1, tf2a-engineer@8,0 moves to 6,2, tf2a-soldier@0,2 attacks impaler@3,2, tf2a-engineer@8,0 moves to 4,2",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${IMPALER_81} moves to 6,1`, impalerMovesTo61(3, 1, "8,1")],
      [`${IMPALER_81} attacks ${IMPALER_63}`, impalerAttacksImpaler(2, 1)],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(2, 2, "8,0")],
      [`${ENGINEER_80} moves to 6,2`, engineerMovesTo62(2, 2, "7,1")],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(1, 2),
      ],
      [
        `${ENGINEER_80} moves to 4,2`,
        wins(engineerMovesTo42(1, 3, "6,2"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, impaler@8,1 moves to 6,1, impaler@8,1 attacks impaler@6,3, tf2a-engineer@8,0 moves to 7,1, tf2a-engineer@8,0 moves to 6,2, tf2a-soldier@1,0 attacks priestess@4,0, impaler@8,1 moves to 5,0",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${IMPALER_81} moves to 6,1`, impalerMovesTo61(3, 1, "8,1")],
      [`${IMPALER_81} attacks ${IMPALER_63}`, impalerAttacksImpaler(2, 1)],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(2, 2, "8,0")],
      [`${ENGINEER_80} moves to 6,2`, engineerMovesTo62(2, 2, "7,1")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3002(1, 2),
      ],
      [
        `${IMPALER_81} moves to 5,0`,
        wins(impalerMovesTo50(0, 3, "6,1"), false, [
          IMPALER_32,
          VOIDMONK_23,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_3,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, impaler@8,1 moves to 6,1, impaler@8,1 attacks impaler@6,3, tf2a-engineer@8,0 moves to 7,1, tf2a-engineer@8,0 moves to 6,2, tf2a-soldier@3,4 attacks impaler@3,2, necromancer@0,1 attacks impaler@3,2",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${IMPALER_81} moves to 6,1`, impalerMovesTo61(3, 1, "8,1")],
      [`${IMPALER_81} attacks ${IMPALER_63}`, impalerAttacksImpaler(2, 1)],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(2, 2, "8,0")],
      [`${ENGINEER_80} moves to 6,2`, engineerMovesTo62(2, 2, "7,1")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(1, 2),
      ],
      [
        `${NECROMANCER_01} attacks ${IMPALER_32}`,
        wins(
          necromancerAttacksImpaler3(0, 3),
          false,
          [
            VOIDMONK_23,
            PRIESTESS_40,
            NECROMANCER_43,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_31,
          ],
        ),
      ],
    ],
    ending: ENDING_2,
    winRaises: true,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "tf2a-engineer@8,0 moves to 7,1, impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 6,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-engineer@8,0 moves to 5,0, tf2a-soldier@3,4 attacks impaler@3,2, necromancer@0,1 attacks impaler@3,2",
    acts: [
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo712(4, 0, "8,0")],
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3002(3, 0),
      ],
      [`${ENGINEER_80} moves to 6,1`, engineerMovesTo611(3, 1, "7,1")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3002(2, 1),
      ],
      [`${ENGINEER_80} moves to 5,0`, engineerMovesTo50(2, 2, "6,1")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(1, 2),
      ],
      [
        `${NECROMANCER_01} attacks ${IMPALER_32}`,
        wins(
          necromancerAttacksImpaler3(0, 3),
          false,
          [
            VOIDMONK_23,
            NECROMANCER_43,
            IMPALER_63,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_31,
          ],
        ),
      ],
    ],
    ending: ENDING_1,
    winRaises: true,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2a-soldier@0,2 moves to 2,2, tf2a-soldier@0,2 moves to 4,2, tf2a-soldier@0,2 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`${SOLDIER_02} moves to 2,2`, soldierMovesTo22(2, 2, "0,2")],
      [`${SOLDIER_02} moves to 4,2`, soldierMovesTo421(2, 2, "2,2")],
      [
        `${SOLDIER_02} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3003(1, 2),
      ],
      [
        `${ENGINEER_84} moves to 7,4`,
        wins(engineerMovesTo74(1, 3, "8,4"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2a-soldier@3,4 moves to 3,2, tf2a-soldier@3,4 moves to 4,2, tf2a-soldier@3,4 attacks impaler@6,3, necromancer@8,3 attacks impaler@6,3",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`${SOLDIER_34} moves to 3,2`, soldierMovesTo32(2, 2, "3,4")],
      [`${SOLDIER_34} moves to 4,2`, soldierMovesTo422(2, 2, "3,2")],
      [
        `${SOLDIER_34} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3004(1, 2),
      ],
      [
        `${NECROMANCER_83} attacks ${IMPALER_63}`,
        wins(
          necromancerAttacksImpaler2(0, 3),
          false,
          [
            VOIDMONK_23,
            PRIESTESS_40,
            NECROMANCER_43,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_74,
          ],
        ),
      ],
    ],
    ending: ENDING_2,
    winRaises: true,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2a-soldier@3,4 moves to 3,3, tf2a-soldier@3,4 moves to 4,2, tf2a-soldier@3,4 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`${SOLDIER_34} moves to 3,3`, soldierMovesTo33(2, 2, "3,4")],
      [`${SOLDIER_34} moves to 4,2`, soldierMovesTo422(2, 2, "3,3")],
      [
        `${SOLDIER_34} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3004(1, 2),
      ],
      [
        `${ENGINEER_84} moves to 7,4`,
        wins(engineerMovesTo74(1, 3, "8,4"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@0,2, tf2a-soldier@0,2 moves to 4,2, tf2a-soldier@0,2 attacks impaler@6,3, necromancer@8,3 attacks impaler@6,3",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_02}`, tf2sandwichOnSoldier2(2, 2)],
      [`${SOLDIER_02} moves to 4,2`, soldierMovesTo421(2, 2, "0,2")],
      [
        `${SOLDIER_02} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3003(1, 2),
      ],
      [
        `${NECROMANCER_83} attacks ${IMPALER_63}`,
        wins(
          necromancerAttacksImpaler2(0, 3),
          false,
          [
            VOIDMONK_23,
            PRIESTESS_40,
            NECROMANCER_43,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_74,
          ],
        ),
      ],
    ],
    ending: ENDING_2,
    winRaises: true,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@0,2, tf2a-soldier@0,2 moves to 4,2, tf2a-soldier@0,2 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_02}`, tf2sandwichOnSoldier2(2, 2)],
      [`${SOLDIER_02} moves to 4,2`, soldierMovesTo421(2, 2, "0,2")],
      [
        `${SOLDIER_02} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3003(1, 2),
      ],
      [
        `${ENGINEER_84} moves to 7,4`,
        wins(engineerMovesTo74(1, 3, "8,4"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@3,4, tf2a-soldier@3,4 moves to 4,2, tf2a-soldier@3,4 attacks impaler@6,3, necromancer@8,3 attacks impaler@6,3",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_34}`, tf2sandwichOnSoldier3(2, 2)],
      [`${SOLDIER_34} moves to 4,2`, soldierMovesTo422(2, 2, "3,4")],
      [
        `${SOLDIER_34} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3004(1, 2),
      ],
      [
        `${NECROMANCER_83} attacks ${IMPALER_63}`,
        wins(
          necromancerAttacksImpaler2(0, 3),
          false,
          [
            VOIDMONK_23,
            PRIESTESS_40,
            NECROMANCER_43,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_74,
          ],
        ),
      ],
    ],
    ending: ENDING_2,
    winRaises: true,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@3,4, tf2a-soldier@3,4 moves to 4,2, tf2a-soldier@3,4 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_34}`, tf2sandwichOnSoldier3(2, 2)],
      [`${SOLDIER_34} moves to 4,2`, soldierMovesTo422(2, 2, "3,4")],
      [
        `${SOLDIER_34} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3004(1, 2),
      ],
      [
        `${ENGINEER_84} moves to 7,4`,
        wins(engineerMovesTo74(1, 3, "8,4"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@0,2 moves to 1,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2a-soldier@0,2 moves to 3,1, tf2a-soldier@0,2 attacks priestess@4,0, tf2a-soldier@0,2 moves to 4,0",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [`${SOLDIER_02} moves to 1,1`, soldierMovesTo111(3, 1, "0,2")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(2, 1),
      ],
      [`${SOLDIER_02} moves to 3,1`, soldierMovesTo312(2, 2, "1,1")],
      [
        `${SOLDIER_02} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3003(1, 2),
      ],
      [`${SOLDIER_02} moves to 4,0`, wins(soldierMovesTo402(1, 3, "3,1"))],
    ],
    ending: ENDING_1,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-soldier@3,4 attacks impaler@3,2, necromancer@0,1 attacks impaler@3,2, phantom@3,1 moves to 5,0",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3002(3, 1),
      ],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(2, 2),
      ],
      [
        `${NECROMANCER_01} attacks ${IMPALER_32}`,
        necromancerAttacksImpaler1(1, 3),
      ],
      [
        `${PHANTOM_31} moves to 5,0`,
        wins(
          phantomMovesTo50(0, 3, "3,1"),
          false,
          [
            VOIDMONK_23,
            NECROMANCER_43,
            IMPALER_63,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_31,
          ],
        ),
      ],
    ],
    ending: ENDING_4,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-soldier@3,4 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@1,0, tf2a-soldier@1,0 moves to 5,0, necromancer@0,1 attacks impaler@3,2",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3002(3, 1),
      ],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(2, 2),
      ],
      [`tf2-sandwich on ${SOLDIER_10}`, tf2sandwichOnSoldier1(1, 3)],
      [`${SOLDIER_10} moves to 5,0`, soldierMovesTo50(1, 3, "1,0")],
      [
        `${NECROMANCER_01} attacks ${IMPALER_32}`,
        wins(
          necromancerAttacksImpaler3(0, 3),
          false,
          [
            VOIDMONK_23,
            NECROMANCER_43,
            IMPALER_63,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_31,
          ],
        ),
      ],
    ],
    ending: ENDING_1,
    winRaises: true,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-soldier@3,4 attacks impaler@3,2, tf2-sandwich on tf2a-engineer@8,0, tf2a-engineer@8,0 moves to 5,0, necromancer@0,1 attacks impaler@3,2",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3002(3, 1),
      ],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(2, 2),
      ],
      [`tf2-sandwich on ${ENGINEER_80}`, tf2sandwichOnEngineer(1, 3)],
      [`${ENGINEER_80} moves to 5,0`, engineerMovesTo50(1, 3, "7,1")],
      [
        `${NECROMANCER_01} attacks ${IMPALER_32}`,
        wins(
          necromancerAttacksImpaler3(0, 3),
          false,
          [
            VOIDMONK_23,
            NECROMANCER_43,
            IMPALER_63,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_31,
          ],
        ),
      ],
    ],
    ending: ENDING_1,
    winRaises: true,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@1,0 moves to 1,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2a-soldier@1,0 moves to 3,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-soldier@1,0 moves to 4,0",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [`${SOLDIER_10} moves to 1,1`, soldierMovesTo112(3, 1, "1,0")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(2, 1),
      ],
      [`${SOLDIER_10} moves to 3,1`, soldierMovesTo311(2, 2, "1,1")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3001(1, 2),
      ],
      [`${SOLDIER_10} moves to 4,0`, wins(soldierMovesTo401(1, 3, "3,1"))],
    ],
    ending: ENDING_1,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2a-soldier@3,4 moves to 3,2, tf2a-soldier@3,4 moves to 3,1, tf2a-soldier@3,4 attacks priestess@4,0, tf2a-soldier@3,4 moves to 4,0",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(3, 1),
      ],
      [`${SOLDIER_34} moves to 3,2`, soldierMovesTo32(2, 2, "3,4")],
      [`${SOLDIER_34} moves to 3,1`, soldierMovesTo313(2, 2, "3,2")],
      [
        `${SOLDIER_34} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3004(1, 2),
      ],
      [`${SOLDIER_34} moves to 4,0`, wins(soldierMovesTo403(1, 3, "3,1"))],
    ],
    ending: ENDING_1,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@0,2, tf2a-soldier@0,2 moves to 3,1, tf2a-soldier@0,2 attacks priestess@4,0, tf2a-soldier@0,2 moves to 4,0",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_02}`, tf2sandwichOnSoldier2(2, 2)],
      [`${SOLDIER_02} moves to 3,1`, soldierMovesTo312(2, 2, "0,2")],
      [
        `${SOLDIER_02} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3003(1, 2),
      ],
      [`${SOLDIER_02} moves to 4,0`, wins(soldierMovesTo402(1, 3, "3,1"))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@1,0, tf2a-soldier@1,0 moves to 3,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-soldier@1,0 moves to 4,0",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_10}`, tf2sandwichOnSoldier1(2, 2)],
      [`${SOLDIER_10} moves to 3,1`, soldierMovesTo311(2, 2, "1,0")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3001(1, 2),
      ],
      [`${SOLDIER_10} moves to 4,0`, wins(soldierMovesTo401(1, 3, "3,1"))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@3,4, tf2a-soldier@3,4 moves to 3,1, tf2a-soldier@3,4 attacks priestess@4,0, tf2a-soldier@3,4 moves to 4,0",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_34}`, tf2sandwichOnSoldier3(2, 2)],
      [`${SOLDIER_34} moves to 3,1`, soldierMovesTo313(2, 2, "3,4")],
      [
        `${SOLDIER_34} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3004(1, 2),
      ],
      [`${SOLDIER_34} moves to 4,0`, wins(soldierMovesTo403(1, 3, "3,1"))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2a-soldier@0,2 moves to 2,2, tf2a-soldier@0,2 moves to 4,2, tf2a-soldier@0,2 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4, impaler@8,1 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`${SOLDIER_02} moves to 2,2`, soldierMovesTo22(2, 2, "0,2")],
      [`${SOLDIER_02} moves to 4,2`, soldierMovesTo421(2, 2, "2,2")],
      [
        `${SOLDIER_02} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3003(1, 2),
      ],
      [`${ENGINEER_84} moves to 7,4`, engineerMovesTo74(1, 3, "8,4")],
      [
        `${IMPALER_81} moves to 7,1`,
        wins(impalerMovesTo71(0, 3, "8,1"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2a-soldier@0,2 moves to 2,2, tf2a-soldier@0,2 moves to 4,2, tf2a-soldier@0,2 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4, tf2a-engineer@8,0 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`${SOLDIER_02} moves to 2,2`, soldierMovesTo22(2, 2, "0,2")],
      [`${SOLDIER_02} moves to 4,2`, soldierMovesTo421(2, 2, "2,2")],
      [
        `${SOLDIER_02} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3003(1, 2),
      ],
      [`${ENGINEER_84} moves to 7,4`, engineerMovesTo74(1, 3, "8,4")],
      [
        `${ENGINEER_80} moves to 7,1`,
        wins(engineerMovesTo713(1, 3, "8,0"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2a-soldier@3,4 moves to 3,2, tf2a-soldier@3,4 moves to 4,2, tf2a-soldier@3,4 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4, impaler@8,1 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`${SOLDIER_34} moves to 3,2`, soldierMovesTo32(2, 2, "3,4")],
      [`${SOLDIER_34} moves to 4,2`, soldierMovesTo422(2, 2, "3,2")],
      [
        `${SOLDIER_34} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3004(1, 2),
      ],
      [`${ENGINEER_84} moves to 7,4`, engineerMovesTo74(1, 3, "8,4")],
      [
        `${IMPALER_81} moves to 7,1`,
        wins(impalerMovesTo71(0, 3, "8,1"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2a-soldier@3,4 moves to 3,2, tf2a-soldier@3,4 moves to 4,2, tf2a-soldier@3,4 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4, tf2a-engineer@8,0 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`${SOLDIER_34} moves to 3,2`, soldierMovesTo32(2, 2, "3,4")],
      [`${SOLDIER_34} moves to 4,2`, soldierMovesTo422(2, 2, "3,2")],
      [
        `${SOLDIER_34} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3004(1, 2),
      ],
      [`${ENGINEER_84} moves to 7,4`, engineerMovesTo74(1, 3, "8,4")],
      [
        `${ENGINEER_80} moves to 7,1`,
        wins(engineerMovesTo713(1, 3, "8,0"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@0,2, tf2a-soldier@0,2 moves to 4,2, tf2a-soldier@0,2 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4, impaler@8,1 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_02}`, tf2sandwichOnSoldier2(2, 2)],
      [`${SOLDIER_02} moves to 4,2`, soldierMovesTo421(2, 2, "0,2")],
      [
        `${SOLDIER_02} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3003(1, 2),
      ],
      [`${ENGINEER_84} moves to 7,4`, engineerMovesTo74(1, 3, "8,4")],
      [
        `${IMPALER_81} moves to 7,1`,
        wins(impalerMovesTo71(0, 3, "8,1"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@0,2, tf2a-soldier@0,2 moves to 4,2, tf2a-soldier@0,2 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4, tf2a-engineer@8,0 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_02}`, tf2sandwichOnSoldier2(2, 2)],
      [`${SOLDIER_02} moves to 4,2`, soldierMovesTo421(2, 2, "0,2")],
      [
        `${SOLDIER_02} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3003(1, 2),
      ],
      [`${ENGINEER_84} moves to 7,4`, engineerMovesTo74(1, 3, "8,4")],
      [
        `${ENGINEER_80} moves to 7,1`,
        wins(engineerMovesTo713(1, 3, "8,0"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@3,4, tf2a-soldier@3,4 moves to 4,2, tf2a-soldier@3,4 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4, impaler@8,1 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_34}`, tf2sandwichOnSoldier3(2, 2)],
      [`${SOLDIER_34} moves to 4,2`, soldierMovesTo422(2, 2, "3,4")],
      [
        `${SOLDIER_34} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3004(1, 2),
      ],
      [`${ENGINEER_84} moves to 7,4`, engineerMovesTo74(1, 3, "8,4")],
      [
        `${IMPALER_81} moves to 7,1`,
        wins(impalerMovesTo71(0, 3, "8,1"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@3,4, tf2a-soldier@3,4 moves to 4,2, tf2a-soldier@3,4 attacks impaler@6,3, tf2a-engineer@8,4 moves to 7,4, tf2a-engineer@8,0 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_34}`, tf2sandwichOnSoldier3(2, 2)],
      [`${SOLDIER_34} moves to 4,2`, soldierMovesTo422(2, 2, "3,4")],
      [
        `${SOLDIER_34} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3004(1, 2),
      ],
      [`${ENGINEER_84} moves to 7,4`, engineerMovesTo74(1, 3, "8,4")],
      [
        `${ENGINEER_80} moves to 7,1`,
        wins(engineerMovesTo713(1, 3, "8,0"), false, [
          VOIDMONK_23,
          PRIESTESS_40,
          NECROMANCER_43,
          VOIDMONK_04,
          VOIDMONK_54,
          VOIDMONK_82,
          VOIDMONK_60,
          NECROMANCER_41,
        ]),
      ],
    ],
    ending: ENDING_2,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@0,2 moves to 1,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2a-soldier@0,2 moves to 3,1, tf2a-soldier@0,2 attacks priestess@4,0, tf2a-soldier@0,2 moves to 4,0, impaler@8,1 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${SOLDIER_02} moves to 1,1`, soldierMovesTo111(3, 1, "0,2")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(2, 1),
      ],
      [`${SOLDIER_02} moves to 3,1`, soldierMovesTo312(2, 2, "1,1")],
      [
        `${SOLDIER_02} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3003(1, 2),
      ],
      [`${SOLDIER_02} moves to 4,0`, soldierMovesTo402(1, 3, "3,1")],
      [`${IMPALER_81} moves to 7,1`, wins(impalerMovesTo71(0, 3, "8,1"))],
    ],
    ending: ENDING_1,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@0,2 moves to 1,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2a-soldier@0,2 moves to 3,1, tf2a-soldier@0,2 attacks priestess@4,0, tf2a-soldier@0,2 moves to 4,0, tf2a-engineer@8,0 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${SOLDIER_02} moves to 1,1`, soldierMovesTo111(3, 1, "0,2")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(2, 1),
      ],
      [`${SOLDIER_02} moves to 3,1`, soldierMovesTo312(2, 2, "1,1")],
      [
        `${SOLDIER_02} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3003(1, 2),
      ],
      [`${SOLDIER_02} moves to 4,0`, soldierMovesTo402(1, 3, "3,1")],
      [`${ENGINEER_80} moves to 7,1`, wins(engineerMovesTo713(1, 3, "8,0"))],
    ],
    ending: ENDING_1,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@1,0 moves to 2,0, tf2a-soldier@3,4 attacks impaler@3,2, tf2a-soldier@1,0 moves to 3,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-soldier@1,0 moves to 4,0, impaler@8,1 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${SOLDIER_10} moves to 2,0`, soldierMovesTo20(3, 1, "1,0")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(2, 1),
      ],
      [`${SOLDIER_10} moves to 3,1`, soldierMovesTo311(2, 2, "2,0")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3001(1, 2),
      ],
      [`${SOLDIER_10} moves to 4,0`, soldierMovesTo401(1, 3, "3,1")],
      [`${IMPALER_81} moves to 7,1`, wins(impalerMovesTo71(0, 3, "8,1"))],
    ],
    ending: ENDING_1,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@1,0 moves to 1,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2a-soldier@1,0 moves to 3,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-soldier@1,0 moves to 4,0, tf2a-engineer@8,0 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${SOLDIER_10} moves to 1,1`, soldierMovesTo112(3, 1, "1,0")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(2, 1),
      ],
      [`${SOLDIER_10} moves to 3,1`, soldierMovesTo311(2, 2, "1,1")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3001(1, 2),
      ],
      [`${SOLDIER_10} moves to 4,0`, soldierMovesTo401(1, 3, "3,1")],
      [`${ENGINEER_80} moves to 7,1`, wins(engineerMovesTo713(1, 3, "8,0"))],
    ],
    ending: ENDING_1,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2a-soldier@3,4 moves to 3,2, tf2a-soldier@3,4 moves to 3,1, tf2a-soldier@3,4 attacks priestess@4,0, tf2a-soldier@3,4 moves to 4,0, impaler@8,1 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(3, 1),
      ],
      [`${SOLDIER_34} moves to 3,2`, soldierMovesTo32(2, 2, "3,4")],
      [`${SOLDIER_34} moves to 3,1`, soldierMovesTo313(2, 2, "3,2")],
      [
        `${SOLDIER_34} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3004(1, 2),
      ],
      [`${SOLDIER_34} moves to 4,0`, soldierMovesTo403(1, 3, "3,1")],
      [`${IMPALER_81} moves to 7,1`, wins(impalerMovesTo71(0, 3, "8,1"))],
    ],
    ending: ENDING_1,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2a-soldier@3,4 moves to 3,2, tf2a-soldier@3,4 moves to 3,1, tf2a-soldier@3,4 attacks priestess@4,0, tf2a-soldier@3,4 moves to 4,0, tf2a-engineer@8,0 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(3, 1),
      ],
      [`${SOLDIER_34} moves to 3,2`, soldierMovesTo32(2, 2, "3,4")],
      [`${SOLDIER_34} moves to 3,1`, soldierMovesTo313(2, 2, "3,2")],
      [
        `${SOLDIER_34} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3004(1, 2),
      ],
      [`${SOLDIER_34} moves to 4,0`, soldierMovesTo403(1, 3, "3,1")],
      [`${ENGINEER_80} moves to 7,1`, wins(engineerMovesTo713(1, 3, "8,0"))],
    ],
    ending: ENDING_1,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@0,2, tf2a-soldier@0,2 moves to 3,1, tf2a-soldier@0,2 attacks priestess@4,0, tf2a-soldier@0,2 moves to 4,0, impaler@8,1 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_02}`, tf2sandwichOnSoldier2(2, 2)],
      [`${SOLDIER_02} moves to 3,1`, soldierMovesTo312(2, 2, "0,2")],
      [
        `${SOLDIER_02} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3003(1, 2),
      ],
      [`${SOLDIER_02} moves to 4,0`, soldierMovesTo402(1, 3, "3,1")],
      [`${IMPALER_81} moves to 7,1`, wins(impalerMovesTo71(0, 3, "8,1"))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@0,2, tf2a-soldier@0,2 moves to 3,1, tf2a-soldier@0,2 attacks priestess@4,0, tf2a-soldier@0,2 moves to 4,0, tf2a-engineer@8,0 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_02}`, tf2sandwichOnSoldier2(2, 2)],
      [`${SOLDIER_02} moves to 3,1`, soldierMovesTo312(2, 2, "0,2")],
      [
        `${SOLDIER_02} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3003(1, 2),
      ],
      [`${SOLDIER_02} moves to 4,0`, soldierMovesTo402(1, 3, "3,1")],
      [`${ENGINEER_80} moves to 7,1`, wins(engineerMovesTo713(1, 3, "8,0"))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@3,4, tf2a-soldier@3,4 moves to 3,1, tf2a-soldier@3,4 attacks priestess@4,0, tf2a-soldier@3,4 moves to 4,0, impaler@8,1 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_34}`, tf2sandwichOnSoldier3(2, 2)],
      [`${SOLDIER_34} moves to 3,1`, soldierMovesTo313(2, 2, "3,4")],
      [
        `${SOLDIER_34} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3004(1, 2),
      ],
      [`${SOLDIER_34} moves to 4,0`, soldierMovesTo403(1, 3, "3,1")],
      [`${IMPALER_81} moves to 7,1`, wins(impalerMovesTo71(0, 3, "8,1"))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@3,4 attacks impaler@3,2, tf2-sandwich on tf2a-soldier@3,4, tf2a-soldier@3,4 moves to 3,1, tf2a-soldier@3,4 attacks priestess@4,0, tf2a-soldier@3,4 moves to 4,0, tf2a-engineer@8,0 moves to 7,1",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(3, 1),
      ],
      [`tf2-sandwich on ${SOLDIER_34}`, tf2sandwichOnSoldier3(2, 2)],
      [`${SOLDIER_34} moves to 3,1`, soldierMovesTo313(2, 2, "3,4")],
      [
        `${SOLDIER_34} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3004(1, 2),
      ],
      [`${SOLDIER_34} moves to 4,0`, soldierMovesTo403(1, 3, "3,1")],
      [`${ENGINEER_80} moves to 7,1`, wins(engineerMovesTo713(1, 3, "8,0"))],
    ],
    ending: ENDING_1,
    rack: ["weapon", "scroll", "tf2-jarate", "arealeech", "arealeech", null],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-engineer@8,0 moves to 5,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-soldier@3,4 attacks impaler@3,2, tf2a-engineer@8,0 moves to 5,0, necromancer@0,1 attacks impaler@3,2",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [`${ENGINEER_80} moves to 5,1`, engineerMovesTo51(3, 1, "7,1")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3002(2, 1),
      ],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(1, 2),
      ],
      [`${ENGINEER_80} moves to 5,0`, engineerMovesTo50(1, 3, "5,1")],
      [
        `${NECROMANCER_01} attacks ${IMPALER_32}`,
        wins(
          necromancerAttacksImpaler3(0, 3),
          false,
          [
            VOIDMONK_23,
            NECROMANCER_43,
            IMPALER_63,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_31,
          ],
        ),
      ],
    ],
    ending: ENDING_1,
    winRaises: true,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-soldier@1,0 moves to 2,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-soldier@3,4 attacks impaler@3,2, tf2a-soldier@1,0 moves to 3,1, tf2a-soldier@1,0 moves to 4,0",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [`${SOLDIER_10} moves to 2,1`, soldierMovesTo21(3, 1, "1,0")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3001(2, 1),
      ],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(1, 2),
      ],
      [`${SOLDIER_10} moves to 3,1`, soldierMovesTo311(1, 3, "2,1")],
      [`${SOLDIER_10} moves to 4,0`, wins(soldierMovesTo401(1, 3, "3,1"))],
    ],
    ending: ENDING_1,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-soldier@0,2 attacks impaler@3,2, tf2a-soldier@3,4 moves to 4,4, tf2a-soldier@3,4 moves to 4,2, tf2a-soldier@3,4 attacks impaler@6,3, tf2a-engineer@8,0 moves to 7,1, necromancer@8,3 attacks impaler@6,3",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [
        `${SOLDIER_02} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3002(3, 1),
      ],
      [`${SOLDIER_34} moves to 4,4`, soldierMovesTo44(2, 2, "3,4")],
      [`${SOLDIER_34} moves to 4,2`, soldierMovesTo422(2, 2, "4,4")],
      [
        `${SOLDIER_34} attacks ${IMPALER_63}`,
        soldierAttacksImpalerFrom3004(1, 2),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(1, 3, "8,0")],
      [
        `${NECROMANCER_83} attacks ${IMPALER_63}`,
        wins(
          necromancerAttacksImpaler2(0, 3),
          false,
          [
            VOIDMONK_23,
            PRIESTESS_40,
            NECROMANCER_43,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_74,
          ],
        ),
      ],
    ],
    ending: ENDING_2,
    winRaises: true,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-engineer@8,0 moves to 7,0, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-engineer@8,0 moves to 5,0, tf2a-soldier@3,4 attacks impaler@3,2, necromancer@0,1 attacks impaler@3,2",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [`${ENGINEER_80} moves to 7,0`, engineerMovesTo70(3, 1, "7,1")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3002(2, 1),
      ],
      [`${ENGINEER_80} moves to 5,0`, engineerMovesTo50(2, 2, "7,0")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(1, 2),
      ],
      [
        `${NECROMANCER_01} attacks ${IMPALER_32}`,
        wins(
          necromancerAttacksImpaler3(0, 3),
          false,
          [
            VOIDMONK_23,
            NECROMANCER_43,
            IMPALER_63,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_31,
          ],
        ),
      ],
    ],
    ending: ENDING_1,
    winRaises: true,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
  {
    name: "impaler@8,1 attacks priestess@6,1, tf2a-engineer@8,0 moves to 7,1, tf2a-engineer@8,0 moves to 6,1, tf2a-soldier@1,0 attacks priestess@4,0, tf2a-engineer@8,0 moves to 5,0, tf2a-soldier@3,4 attacks impaler@3,2, necromancer@0,1 attacks impaler@3,2",
    acts: [
      [
        `${IMPALER_81} attacks ${PRIESTESS_61}`,
        impalerAttacksPriestessFrom3001(4, 0),
      ],
      [`${ENGINEER_80} moves to 7,1`, engineerMovesTo711(4, 1, "8,0")],
      [`${ENGINEER_80} moves to 6,1`, engineerMovesTo612(3, 1, "7,1")],
      [
        `${SOLDIER_10} attacks ${PRIESTESS_40}`,
        soldierAttacksPriestessFrom3002(2, 1),
      ],
      [`${ENGINEER_80} moves to 5,0`, engineerMovesTo50(2, 2, "6,1")],
      [
        `${SOLDIER_34} attacks ${IMPALER_32}`,
        soldierAttacksImpalerFrom3001(1, 2),
      ],
      [
        `${NECROMANCER_01} attacks ${IMPALER_32}`,
        wins(
          necromancerAttacksImpaler3(0, 3),
          false,
          [
            VOIDMONK_23,
            NECROMANCER_43,
            IMPALER_63,
            VOIDMONK_04,
            VOIDMONK_54,
            VOIDMONK_82,
            VOIDMONK_60,
            NECROMANCER_41,
          ],
          [
            SMALL_CRYSTAL,
            SOLDIER_02,
            SOLDIER_34,
            SOLDIER_10,
            ENGINEER_80,
            ENGINEER_84,
            MEDIC,
            NECROMANCER_01,
            NECROMANCER_03,
            IMPALER_81,
            NECROMANCER_83,
            PHANTOM_31,
          ],
        ),
      ],
    ],
    ending: ENDING_1,
    winRaises: true,
    rack: [
      "weapon",
      "scroll",
      "tf2-jarate",
      "arealeech",
      "arealeech",
      "tf2-sandwich",
    ],
    gaps: [...cantCelebrate([SMALL_CRYSTAL], "Cheer")],
  },
];

describe("challenge527 Stomping Savior", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge527",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(STOMP_THREE));
        deepEqual(board.units(), [
          standing(SMALL_CRYSTAL, 3000, 3000, "IdleFull"),
          standing(SOLDIER_02, 800, 800, "IdleFull"),
          standing(SOLDIER_34, 800, 800, "IdleFull"),
          standing(SOLDIER_10, 800, 800, "IdleFull"),
          standing(ENGINEER_80, 800, 800, "IdleFull"),
          standing(ENGINEER_84, 800, 800, "IdleFull"),
          standing(ENGINEER_80, 800, 800, "IdleFull"),
          standing(MEDIC, 800, 800, "IdleFull"),
          standing(NECROMANCER_01, 800, 800, "IdleFull"),
          standing(NECROMANCER_03, 800, 800, "IdleFull"),
          standing(IMPALER_81, 800, 800, "IdleFull"),
          standing(NECROMANCER_83, 800, 800, "IdleFull"),
          standing(IMPALER_32, 300, 800, "IdleWeak"),
          standing(VOIDMONK_23, 800, 800, "IdleFull"),
          standing(PRIESTESS_40, 300, 800, "IdleWeak"),
          standing(NECROMANCER_43, 400, 800, "IdleWeak"),
          standing(PRIESTESS_61, 300, 880, "IdleWeak"),
          standing(IMPALER_63, 300, 800, "IdleWeak"),
          standing(VOIDMONK_04, 800, 800, "IdleFull"),
          standing(VOIDMONK_54, 800, 800, "IdleFull"),
          standing(VOIDMONK_82, 800, 800, "IdleFull"),
          standing(VOIDMONK_60, 800, 800, "IdleFull"),
          standing(NECROMANCER_41, 400, 800, "IdleWeak"),
        ]);
        deepEqual(board.game.rack, [
          "weapon",
          "scroll",
          "tf2-jarate",
          "arealeech",
          "arealeech",
          "tf2-sandwich",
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
      "challenge527",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [SOLDIER_02, "1,1"],
            [SOLDIER_02, "0,2"],
            [SOLDIER_02, "1,1"],
            [SOLDIER_02, "0,2"],
            [SOLDIER_02, "1,1"],
          ],
          "1,2",
        );
      },
      [],
    ));

  it("wins: the soldier rockets the impaler out, the sandvich takes the other soldier onto it, he shoots out and stomps a priestess, and the engineer stomps the one the impaler pulls in", () =>
    withBoard("challenge527", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge527", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
