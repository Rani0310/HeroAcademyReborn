// Super Challenge Pack 25/30, "Path Well Traveled": a TF2 demoman knocked out
// at 0,2, with a TF2 soldier, heavy, pyro and medic and two sandviches on the
// dock, against three grenadiers on 300 at the far end, a trail of their
// team's bodies, and twenty-two of their small crystals; knock out the three
// grenadiers within 5 AP. See harness.ts for how the board is played and what
// each Step records, and expected.ts for what every challenge shares.
//
// The pyro comes on at 0,0 and walks the trail - the paladin's body at 2,0,
// the grenadier's at 3,1, the bazooka's at 4,2 - stomping each for its action
// point back (re/README.md "The TF2 stomp's action point"). From there it
// walks on, with a sandvich for a longer walk in some lines (re/README.md "The
// sandvich"), up beside the grenadiers, and its flames, which pierce
// (re/README.md "The TF2 pyro's pierce"), knock them out, a body of theirs
// another stomp on the way. The lines differ in the route and the order.
//
// The data places two of the crystals on 5,2; both take the label
// SmallCrystal@5,2, so the harness only tells one of them apart.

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
  moved,
  nextBoard,
  standing,
  step,
  winning,
  OUT_OF_AP,
  AT_THE_WHEEL,
  WHEEL,
} from "./expected.js";

const DEMOMAN = "tf2a-demoman@0,2";
const PALADIN = "paladin@2,0";
const ENGINEER = "engineer@1,3";
const GRENADIER_31 = "grenadier@3,1";
const BAZOOKA = "bazooka@4,2";
const GUNNER = "gunner@3,4";
const GRENADIER_83 = "grenadier@8,3";
const GRENADIER_82 = "grenadier@8,2";
const GRENADIER_81 = "grenadier@8,1";
const SMALL_CRYSTAL_10 = "SmallCrystal@1,0";
const SMALL_CRYSTAL_30 = "SmallCrystal@3,0";
const SMALL_CRYSTAL_50 = "SmallCrystal@5,0";
const SMALL_CRYSTAL_01 = "SmallCrystal@0,1";
const SMALL_CRYSTAL_21 = "SmallCrystal@2,1";
const SMALL_CRYSTAL_41 = "SmallCrystal@4,1";
const SMALL_CRYSTAL_61 = "SmallCrystal@6,1";
const SMALL_CRYSTAL_12 = "SmallCrystal@1,2";
const SMALL_CRYSTAL_32 = "SmallCrystal@3,2";
const SMALL_CRYSTAL_52 = "SmallCrystal@5,2";
const SMALL_CRYSTAL_03 = "SmallCrystal@0,3";
const SMALL_CRYSTAL_23 = "SmallCrystal@2,3";
const SMALL_CRYSTAL_33 = "SmallCrystal@3,3";
const SMALL_CRYSTAL_43 = "SmallCrystal@4,3";
const SMALL_CRYSTAL_63 = "SmallCrystal@6,3";
const SMALL_CRYSTAL_14 = "SmallCrystal@1,4";
const SMALL_CRYSTAL_24 = "SmallCrystal@2,4";
const SMALL_CRYSTAL_44 = "SmallCrystal@4,4";
const SMALL_CRYSTAL_54 = "SmallCrystal@5,4";
const SMALL_CRYSTAL_60 = "SmallCrystal@6,0";
const SMALL_CRYSTAL_72 = "SmallCrystal@7,2";
const PYRO = "tf2a-pyro@0,0";

const PICKUP_CHARACTER_TILE_GENERIC =
  "sound/Game_Pickup_CharacterTile_Generic.mp3";
const DEPLOY_PYRO = "sound/TF2_Deploy_Pyro.mp3";
const WARRIOR_DEPLOY = "sound/ORC_Warrior_Deploy.mp3";
const KO_PLAYER_STOMP = "sound/KO_Player_Stomp.mp3";
const PYRO_MAIN_ATTACK = "sound/TF2_Pyro_MainAttack.mp3";
const DAMAGED_01 = "sound/DWF_Damaged_01.mp3";
const CRYSTAL_DAMAGE_1 = "sound/Game_Crystal_Damage_1.mp3";
const SANDVICH_PICKUP = "sound/TF2_Sandvich_Pickup.mp3";
const SANDVICH_DEPLOY = "sound/TF2_Sandvich_Deploy.mp3";

/** Who cheers when the board is won. */
const TEAM = [PYRO];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [
  SMALL_CRYSTAL_10,
  SMALL_CRYSTAL_30,
  SMALL_CRYSTAL_50,
  SMALL_CRYSTAL_01,
  SMALL_CRYSTAL_21,
  SMALL_CRYSTAL_41,
  SMALL_CRYSTAL_61,
  SMALL_CRYSTAL_12,
  SMALL_CRYSTAL_32,
  SMALL_CRYSTAL_52,
  SMALL_CRYSTAL_03,
  SMALL_CRYSTAL_23,
  SMALL_CRYSTAL_33,
  SMALL_CRYSTAL_43,
  SMALL_CRYSTAL_63,
  SMALL_CRYSTAL_14,
  SMALL_CRYSTAL_24,
  SMALL_CRYSTAL_44,
  SMALL_CRYSTAL_54,
  SMALL_CRYSTAL_60,
  SMALL_CRYSTAL_72,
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

/** tf2a-pyro at 0,0: tf2a-pyro@0,0 to 0,0. */
function tf2apyroAt00(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [PYRO]: { at: ["", "0,0"] } },
      clips: { [PYRO]: ["Deploy", "IdleFull"] },
      sounds: [PICKUP_CHARACTER_TILE_GENERIC, DEPLOY_PYRO, WARRIOR_DEPLOY],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-pyro@0,0 moves to 2,0: paladin@2,0 gone. */
function pyroMovesTo20(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PYRO]: { at: [from, "2,0"] }, [PALADIN]: { removed: true } },
      clips: { [PYRO]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-pyro@0,0 moves to 3,1: grenadier@3,1 gone. */
function pyroMovesTo31(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [PYRO]: { at: [from, "3,1"] },
        [GRENADIER_31]: { removed: true },
      },
      clips: { [PYRO]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-pyro@0,0 moves to 4,2: bazooka@4,2 gone. */
function pyroMovesTo42(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [PYRO]: { at: [from, "4,2"] }, [BAZOOKA]: { removed: true } },
      clips: { [PYRO]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-pyro@0,0 moves to 5,1. */
function pyroMovesTo51(ap: number, ko: number, from: string): Step {
  return { ...moved(PYRO, "5,1", ap, from), koCount: [ko, ko] };
}

/** tf2a-pyro@0,0 moves to 7,1. */
function pyroMovesTo71(ap: number, ko: number, from: string): Step {
  return { ...moved(PYRO, "7,1", ap, from), koCount: [ko, ko] };
}

/** tf2a-pyro@0,0 attacks grenadier@8,1: grenadier@8,1 300 -> 0, knocked out. */
function pyroAttacksGrenadierFrom3001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_81]: { hp: [300, 0], knockedOut: true } },
      clips: {
        [GRENADIER_81]: ["KnockedOut", "KnockedOutIdle"],
        [PYRO]: ["IdleActive", "Attack", "IdleFull"],
      },
      sounds: [SELECT, PONDER, PYRO_MAIN_ATTACK, DAMAGED_01, KO_PUNCH],
      flyouts: [`300 over ${GRENADIER_81}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-pyro@0,0 moves to 8,1: grenadier@8,1 gone. */
function pyroMovesTo81(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [PYRO]: { at: [from, "8,1"] },
        [GRENADIER_81]: { removed: true },
      },
      clips: { [PYRO]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-pyro@0,0 moves to 5,3. */
function pyroMovesTo53(ap: number, ko: number, from: string): Step {
  return { ...moved(PYRO, "5,3", ap, from), koCount: [ko, ko] };
}

/** tf2a-pyro@0,0 moves to 7,3. */
function pyroMovesTo73(ap: number, ko: number, from: string): Step {
  return { ...moved(PYRO, "7,3", ap, from), koCount: [ko, ko] };
}

/** tf2a-pyro@0,0 attacks grenadier@8,3: grenadier@8,3 300 -> 0, knocked out. */
function pyroAttacksGrenadierFrom3002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER_83]: { hp: [300, 0], knockedOut: true } },
      clips: {
        [GRENADIER_83]: ["KnockedOut", "KnockedOutIdle"],
        [PYRO]: ["IdleActive", "Attack", "IdleFull"],
      },
      sounds: [SELECT, PONDER, PYRO_MAIN_ATTACK, DAMAGED_01, KO_PUNCH],
      flyouts: [`300 over ${GRENADIER_83}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-pyro@0,0 moves to 8,3: grenadier@8,3 gone. */
function pyroMovesTo83(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [PYRO]: { at: [from, "8,3"] },
        [GRENADIER_83]: { removed: true },
      },
      clips: { [PYRO]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-pyro@0,0 moves to 6,2. */
function pyroMovesTo62(ap: number, ko: number, from: string): Step {
  return { ...moved(PYRO, "6,2", ap, from), koCount: [ko, ko] };
}

/** tf2a-pyro@0,0 attacks grenadier@8,2: grenadier@8,2 300 -> 0, knocked out; SmallCrystal@7,2 3000 -> 2700. */
function pyroAttacksGrenadierFrom3003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GRENADIER_82]: { hp: [300, 0], knockedOut: true },
        [SMALL_CRYSTAL_72]: { hp: [3000, 2700] },
      },
      clips: {
        [GRENADIER_82]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_72]: ["Damaged", "Idle"],
        [PYRO]: ["IdleActive", "Attack", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        PYRO_MAIN_ATTACK,
        DAMAGED_01,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [`300 over ${GRENADIER_82}`, `300 over ${SMALL_CRYSTAL_72}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-pyro@0,0 moves to 8,2: grenadier@8,2 gone. */
function pyroMovesTo82(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [PYRO]: { at: [from, "8,2"] },
        [GRENADIER_82]: { removed: true },
      },
      clips: { [PYRO]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-pyro@0,0 attacks SmallCrystal@7,2: grenadier@8,2 300 -> 0, knocked out; SmallCrystal@7,2 3000 -> 2700. */
function pyroAttacksSmallCrystal(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GRENADIER_82]: { hp: [300, 0], knockedOut: true },
        [SMALL_CRYSTAL_72]: { hp: [3000, 2700] },
      },
      clips: {
        [GRENADIER_82]: ["KnockedOut", "KnockedOutIdle"],
        [SMALL_CRYSTAL_72]: ["Damaged", "Idle"],
        [PYRO]: ["IdleActive", "Attack", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        PYRO_MAIN_ATTACK,
        DAMAGED_01,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [`300 over ${SMALL_CRYSTAL_72}`, `300 over ${GRENADIER_82}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2-sandwich on tf2a-pyro@0,0. */
function tf2sandwichOnPyro(ap: number, ko: number): Step {
  return {
    ...step(ap, { sounds: [SANDVICH_PICKUP, SANDVICH_DEPLOY] }),
    koCount: [ko, ko],
  };
}

/** tf2a-pyro@0,0 attacks grenadier@8,3: grenadier@8,3 300 -> 0, knocked out; grenadier@8,2 300 -> 0, knocked out. */
function pyroAttacksGrenadierFrom3004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GRENADIER_83]: { hp: [300, 0], knockedOut: true },
        [GRENADIER_82]: { hp: [300, 0], knockedOut: true },
      },
      clips: {
        [GRENADIER_83]: ["KnockedOut", "KnockedOutIdle"],
        [GRENADIER_82]: ["KnockedOut", "KnockedOutIdle"],
        [PYRO]: ["IdleActive", "Attack", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        PYRO_MAIN_ATTACK,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
      ],
      flyouts: [`300 over ${GRENADIER_83}`, `300 over ${GRENADIER_82}`],
    }),
    koCount: [ko, ko + 2],
  };
}

/** tf2a-pyro@0,0 attacks grenadier@8,1: grenadier@8,2 300 -> 0, knocked out; grenadier@8,1 300 -> 0, knocked out. */
function pyroAttacksGrenadierFrom3005(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GRENADIER_82]: { hp: [300, 0], knockedOut: true },
        [GRENADIER_81]: { hp: [300, 0], knockedOut: true },
      },
      clips: {
        [GRENADIER_82]: ["KnockedOut", "KnockedOutIdle"],
        [GRENADIER_81]: ["KnockedOut", "KnockedOutIdle"],
        [PYRO]: ["IdleActive", "Attack", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        PYRO_MAIN_ATTACK,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
      ],
      flyouts: [`300 over ${GRENADIER_81}`, `300 over ${GRENADIER_82}`],
    }),
    koCount: [ko, ko + 2],
  };
}

/** tf2a-pyro@0,0 attacks grenadier@8,2: grenadier@8,2 300 -> 0, knocked out; grenadier@8,1 300 -> 0, knocked out. */
function pyroAttacksGrenadierFrom3006(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GRENADIER_82]: { hp: [300, 0], knockedOut: true },
        [GRENADIER_81]: { hp: [300, 0], knockedOut: true },
      },
      clips: {
        [GRENADIER_82]: ["KnockedOut", "KnockedOutIdle"],
        [GRENADIER_81]: ["KnockedOut", "KnockedOutIdle"],
        [PYRO]: ["IdleActive", "Attack", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        PYRO_MAIN_ATTACK,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
      ],
      flyouts: [`300 over ${GRENADIER_82}`, `300 over ${GRENADIER_81}`],
    }),
    koCount: [ko, ko + 2],
  };
}

/** tf2a-pyro@0,0 attacks grenadier@8,2: grenadier@8,3 300 -> 0, knocked out; grenadier@8,2 300 -> 0, knocked out. */
function pyroAttacksGrenadierFrom3007(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [GRENADIER_83]: { hp: [300, 0], knockedOut: true },
        [GRENADIER_82]: { hp: [300, 0], knockedOut: true },
      },
      clips: {
        [GRENADIER_83]: ["KnockedOut", "KnockedOutIdle"],
        [GRENADIER_82]: ["KnockedOut", "KnockedOutIdle"],
        [PYRO]: ["IdleActive", "Attack", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        PYRO_MAIN_ATTACK,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
      ],
      flyouts: [`300 over ${GRENADIER_82}`, `300 over ${GRENADIER_83}`],
    }),
    koCount: [ko, ko + 2],
  };
}

const ENDING_1: Record<string, string> = {
  [DEMOMAN]: "KnockedOutIdle",
  [ENGINEER]: "KnockedOutIdle",
  [GUNNER]: "KnockedOutIdle",
  [GRENADIER_83]: "KnockedOutIdle",
  [GRENADIER_82]: "KnockedOutIdle",
  [SMALL_CRYSTAL_10]: "Defeated",
  [SMALL_CRYSTAL_30]: "Defeated",
  [SMALL_CRYSTAL_50]: "Defeated",
  [SMALL_CRYSTAL_01]: "Defeated",
  [SMALL_CRYSTAL_21]: "Defeated",
  [SMALL_CRYSTAL_41]: "Defeated",
  [SMALL_CRYSTAL_61]: "Defeated",
  [SMALL_CRYSTAL_12]: "Defeated",
  [SMALL_CRYSTAL_32]: "Defeated",
  [SMALL_CRYSTAL_52]: "Defeated",
  [SMALL_CRYSTAL_03]: "Defeated",
  [SMALL_CRYSTAL_23]: "Defeated",
  [SMALL_CRYSTAL_33]: "Defeated",
  [SMALL_CRYSTAL_43]: "Defeated",
  [SMALL_CRYSTAL_63]: "Defeated",
  [SMALL_CRYSTAL_14]: "Defeated",
  [SMALL_CRYSTAL_24]: "Defeated",
  [SMALL_CRYSTAL_44]: "Defeated",
  [SMALL_CRYSTAL_54]: "Defeated",
  [SMALL_CRYSTAL_60]: "Defeated",
  [SMALL_CRYSTAL_72]: "Defeated",
  [PYRO]: "Cheer",
};
const ENDING_2: Record<string, string> = {
  [DEMOMAN]: "KnockedOutIdle",
  [ENGINEER]: "KnockedOutIdle",
  [GUNNER]: "KnockedOutIdle",
  [GRENADIER_82]: "KnockedOutIdle",
  [GRENADIER_81]: "KnockedOutIdle",
  [SMALL_CRYSTAL_10]: "Defeated",
  [SMALL_CRYSTAL_30]: "Defeated",
  [SMALL_CRYSTAL_50]: "Defeated",
  [SMALL_CRYSTAL_01]: "Defeated",
  [SMALL_CRYSTAL_21]: "Defeated",
  [SMALL_CRYSTAL_41]: "Defeated",
  [SMALL_CRYSTAL_61]: "Defeated",
  [SMALL_CRYSTAL_12]: "Defeated",
  [SMALL_CRYSTAL_32]: "Defeated",
  [SMALL_CRYSTAL_52]: "Defeated",
  [SMALL_CRYSTAL_03]: "Defeated",
  [SMALL_CRYSTAL_23]: "Defeated",
  [SMALL_CRYSTAL_33]: "Defeated",
  [SMALL_CRYSTAL_43]: "Defeated",
  [SMALL_CRYSTAL_63]: "Defeated",
  [SMALL_CRYSTAL_14]: "Defeated",
  [SMALL_CRYSTAL_24]: "Defeated",
  [SMALL_CRYSTAL_44]: "Defeated",
  [SMALL_CRYSTAL_54]: "Defeated",
  [SMALL_CRYSTAL_60]: "Defeated",
  [SMALL_CRYSTAL_72]: "Defeated",
  [PYRO]: "Cheer",
};
const ENDING_3: Record<string, string> = {
  [DEMOMAN]: "KnockedOutIdle",
  [ENGINEER]: "KnockedOutIdle",
  [GUNNER]: "KnockedOutIdle",
  [GRENADIER_83]: "KnockedOutIdle",
  [GRENADIER_81]: "KnockedOutIdle",
  [SMALL_CRYSTAL_10]: "Defeated",
  [SMALL_CRYSTAL_30]: "Defeated",
  [SMALL_CRYSTAL_50]: "Defeated",
  [SMALL_CRYSTAL_01]: "Defeated",
  [SMALL_CRYSTAL_21]: "Defeated",
  [SMALL_CRYSTAL_41]: "Defeated",
  [SMALL_CRYSTAL_61]: "Defeated",
  [SMALL_CRYSTAL_12]: "Defeated",
  [SMALL_CRYSTAL_32]: "Defeated",
  [SMALL_CRYSTAL_52]: "Defeated",
  [SMALL_CRYSTAL_03]: "Defeated",
  [SMALL_CRYSTAL_23]: "Defeated",
  [SMALL_CRYSTAL_33]: "Defeated",
  [SMALL_CRYSTAL_43]: "Defeated",
  [SMALL_CRYSTAL_63]: "Defeated",
  [SMALL_CRYSTAL_14]: "Defeated",
  [SMALL_CRYSTAL_24]: "Defeated",
  [SMALL_CRYSTAL_44]: "Defeated",
  [SMALL_CRYSTAL_54]: "Defeated",
  [SMALL_CRYSTAL_60]: "Defeated",
  [SMALL_CRYSTAL_72]: "Defeated",
  [PYRO]: "Cheer",
};
const ENDING_4: Record<string, string> = {
  [DEMOMAN]: "KnockedOutIdle",
  [ENGINEER]: "KnockedOutIdle",
  [GUNNER]: "KnockedOutIdle",
  [GRENADIER_81]: "KnockedOutIdle",
  [SMALL_CRYSTAL_10]: "Defeated",
  [SMALL_CRYSTAL_30]: "Defeated",
  [SMALL_CRYSTAL_50]: "Defeated",
  [SMALL_CRYSTAL_01]: "Defeated",
  [SMALL_CRYSTAL_21]: "Defeated",
  [SMALL_CRYSTAL_41]: "Defeated",
  [SMALL_CRYSTAL_61]: "Defeated",
  [SMALL_CRYSTAL_12]: "Defeated",
  [SMALL_CRYSTAL_32]: "Defeated",
  [SMALL_CRYSTAL_52]: "Defeated",
  [SMALL_CRYSTAL_03]: "Defeated",
  [SMALL_CRYSTAL_23]: "Defeated",
  [SMALL_CRYSTAL_33]: "Defeated",
  [SMALL_CRYSTAL_43]: "Defeated",
  [SMALL_CRYSTAL_63]: "Defeated",
  [SMALL_CRYSTAL_14]: "Defeated",
  [SMALL_CRYSTAL_24]: "Defeated",
  [SMALL_CRYSTAL_44]: "Defeated",
  [SMALL_CRYSTAL_54]: "Defeated",
  [SMALL_CRYSTAL_60]: "Defeated",
  [SMALL_CRYSTAL_72]: "Defeated",
  [PYRO]: "Cheer",
};
const ENDING_5: Record<string, string> = {
  [DEMOMAN]: "KnockedOutIdle",
  [ENGINEER]: "KnockedOutIdle",
  [BAZOOKA]: "KnockedOutIdle",
  [GUNNER]: "KnockedOutIdle",
  [GRENADIER_83]: "KnockedOutIdle",
  [GRENADIER_82]: "KnockedOutIdle",
  [SMALL_CRYSTAL_10]: "Defeated",
  [SMALL_CRYSTAL_30]: "Defeated",
  [SMALL_CRYSTAL_50]: "Defeated",
  [SMALL_CRYSTAL_01]: "Defeated",
  [SMALL_CRYSTAL_21]: "Defeated",
  [SMALL_CRYSTAL_41]: "Defeated",
  [SMALL_CRYSTAL_61]: "Defeated",
  [SMALL_CRYSTAL_12]: "Defeated",
  [SMALL_CRYSTAL_32]: "Defeated",
  [SMALL_CRYSTAL_52]: "Defeated",
  [SMALL_CRYSTAL_03]: "Defeated",
  [SMALL_CRYSTAL_23]: "Defeated",
  [SMALL_CRYSTAL_33]: "Defeated",
  [SMALL_CRYSTAL_43]: "Defeated",
  [SMALL_CRYSTAL_63]: "Defeated",
  [SMALL_CRYSTAL_14]: "Defeated",
  [SMALL_CRYSTAL_24]: "Defeated",
  [SMALL_CRYSTAL_44]: "Defeated",
  [SMALL_CRYSTAL_54]: "Defeated",
  [SMALL_CRYSTAL_60]: "Defeated",
  [SMALL_CRYSTAL_72]: "Defeated",
  [PYRO]: "Cheer",
};
const ENDING_6: Record<string, string> = {
  [DEMOMAN]: "KnockedOutIdle",
  [ENGINEER]: "KnockedOutIdle",
  [GUNNER]: "KnockedOutIdle",
  [GRENADIER_83]: "KnockedOutIdle",
  [SMALL_CRYSTAL_10]: "Defeated",
  [SMALL_CRYSTAL_30]: "Defeated",
  [SMALL_CRYSTAL_50]: "Defeated",
  [SMALL_CRYSTAL_01]: "Defeated",
  [SMALL_CRYSTAL_21]: "Defeated",
  [SMALL_CRYSTAL_41]: "Defeated",
  [SMALL_CRYSTAL_61]: "Defeated",
  [SMALL_CRYSTAL_12]: "Defeated",
  [SMALL_CRYSTAL_32]: "Defeated",
  [SMALL_CRYSTAL_52]: "Defeated",
  [SMALL_CRYSTAL_03]: "Defeated",
  [SMALL_CRYSTAL_23]: "Defeated",
  [SMALL_CRYSTAL_33]: "Defeated",
  [SMALL_CRYSTAL_43]: "Defeated",
  [SMALL_CRYSTAL_63]: "Defeated",
  [SMALL_CRYSTAL_14]: "Defeated",
  [SMALL_CRYSTAL_24]: "Defeated",
  [SMALL_CRYSTAL_44]: "Defeated",
  [SMALL_CRYSTAL_54]: "Defeated",
  [SMALL_CRYSTAL_60]: "Defeated",
  [SMALL_CRYSTAL_72]: "Defeated",
  [PYRO]: "Cheer",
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
    "challenge526",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge505", SUPER_PACK),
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
  name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2a-pyro@0,0 moves to 5,1, tf2a-pyro@0,0 moves to 7,1, tf2a-pyro@0,0 attacks grenadier@8,1, tf2a-pyro@0,0 moves to 8,1, tf2a-pyro@0,0 attacks grenadier@8,3",
  acts: [
    [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
    [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
    [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
    [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
    [`${PYRO} moves to 5,1`, pyroMovesTo51(3, 0, "4,2")],
    [`${PYRO} moves to 7,1`, pyroMovesTo71(2, 0, "5,1")],
    [`${PYRO} attacks ${GRENADIER_81}`, pyroAttacksGrenadierFrom3001(1, 0)],
    [`${PYRO} moves to 8,1`, pyroMovesTo81(1, 1, "7,1")],
    [
      `${PYRO} attacks ${GRENADIER_83}`,
      wins(pyroAttacksGrenadierFrom3004(0, 1)),
    ],
  ],
  ending: ENDING_1,
  rack: [
    "tf2a-soldier",
    "tf2a-heavy",
    null,
    "tf2a-medic",
    "tf2-sandwich",
    "tf2-sandwich",
  ],
  gaps: [
    ...TF2_SOUNDS_MISSING,
    ...cantCelebrate(
      [
        SMALL_CRYSTAL_10,
        SMALL_CRYSTAL_30,
        SMALL_CRYSTAL_50,
        SMALL_CRYSTAL_01,
        SMALL_CRYSTAL_21,
        SMALL_CRYSTAL_41,
        SMALL_CRYSTAL_61,
        SMALL_CRYSTAL_12,
        SMALL_CRYSTAL_32,
        SMALL_CRYSTAL_52,
        SMALL_CRYSTAL_03,
        SMALL_CRYSTAL_23,
        SMALL_CRYSTAL_33,
        SMALL_CRYSTAL_43,
        SMALL_CRYSTAL_63,
        SMALL_CRYSTAL_14,
        SMALL_CRYSTAL_24,
        SMALL_CRYSTAL_44,
        SMALL_CRYSTAL_54,
        SMALL_CRYSTAL_60,
        SMALL_CRYSTAL_72,
      ],
      "Defeated",
    ),
  ],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2a-pyro@0,0 moves to 5,3, tf2a-pyro@0,0 moves to 7,3, tf2a-pyro@0,0 attacks grenadier@8,3, tf2a-pyro@0,0 moves to 8,3, tf2a-pyro@0,0 attacks grenadier@8,1",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
      [`${PYRO} moves to 5,3`, pyroMovesTo53(3, 0, "4,2")],
      [`${PYRO} moves to 7,3`, pyroMovesTo73(2, 0, "5,3")],
      [`${PYRO} attacks ${GRENADIER_83}`, pyroAttacksGrenadierFrom3002(1, 0)],
      [`${PYRO} moves to 8,3`, pyroMovesTo83(1, 1, "7,3")],
      [
        `${PYRO} attacks ${GRENADIER_81}`,
        wins(pyroAttacksGrenadierFrom3005(0, 1)),
      ],
    ],
    ending: ENDING_2,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      "tf2-sandwich",
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2a-pyro@0,0 moves to 6,2, tf2a-pyro@0,0 attacks grenadier@8,2, tf2a-pyro@0,0 moves to 8,2, tf2a-pyro@0,0 attacks grenadier@8,1, tf2a-pyro@0,0 attacks grenadier@8,3",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
      [`${PYRO} moves to 6,2`, pyroMovesTo62(3, 0, "4,2")],
      [`${PYRO} attacks ${GRENADIER_82}`, pyroAttacksGrenadierFrom3003(2, 0)],
      [`${PYRO} moves to 8,2`, pyroMovesTo82(2, 1, "6,2")],
      [`${PYRO} attacks ${GRENADIER_81}`, pyroAttacksGrenadierFrom3001(1, 1)],
      [
        `${PYRO} attacks ${GRENADIER_83}`,
        wins(pyroAttacksGrenadierFrom3002(0, 2)),
      ],
    ],
    ending: ENDING_3,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      "tf2-sandwich",
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2a-pyro@0,0 moves to 6,2, tf2a-pyro@0,0 attacks SmallCrystal@7,2, tf2a-pyro@0,0 moves to 8,2, tf2a-pyro@0,0 attacks grenadier@8,3, tf2a-pyro@0,0 moves to 8,3, tf2a-pyro@0,0 attacks grenadier@8,1",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
      [`${PYRO} moves to 6,2`, pyroMovesTo62(3, 0, "4,2")],
      [`${PYRO} attacks ${SMALL_CRYSTAL_72}`, pyroAttacksSmallCrystal(2, 0)],
      [`${PYRO} moves to 8,2`, pyroMovesTo82(2, 1, "6,2")],
      [`${PYRO} attacks ${GRENADIER_83}`, pyroAttacksGrenadierFrom3002(1, 1)],
      [`${PYRO} moves to 8,3`, pyroMovesTo83(1, 2, "8,2")],
      [
        `${PYRO} attacks ${GRENADIER_81}`,
        wins(pyroAttacksGrenadierFrom3001(0, 2)),
      ],
    ],
    ending: ENDING_4,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      "tf2-sandwich",
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2-sandwich on tf2a-pyro@0,0, tf2a-pyro@0,0 moves to 7,3, tf2a-pyro@0,0 attacks grenadier@8,3, tf2a-pyro@0,0 moves to 8,3, tf2a-pyro@0,0 attacks grenadier@8,2",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
      [`tf2-sandwich on ${PYRO}`, tf2sandwichOnPyro(3, 0)],
      [`${PYRO} moves to 7,3`, pyroMovesTo73(2, 0, "4,2")],
      [`${PYRO} attacks ${GRENADIER_83}`, pyroAttacksGrenadierFrom3002(1, 0)],
      [`${PYRO} moves to 8,3`, pyroMovesTo83(1, 1, "7,3")],
      [
        `${PYRO} attacks ${GRENADIER_82}`,
        wins(pyroAttacksGrenadierFrom3006(0, 1)),
      ],
    ],
    ending: ENDING_2,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      null,
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 5,1, tf2a-pyro@0,0 moves to 7,1, tf2a-pyro@0,0 attacks grenadier@8,1, tf2a-pyro@0,0 moves to 8,1, tf2a-pyro@0,0 attacks grenadier@8,2",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 5,1`, pyroMovesTo51(3, 0, "3,1")],
      [`${PYRO} moves to 7,1`, pyroMovesTo71(2, 0, "5,1")],
      [`${PYRO} attacks ${GRENADIER_81}`, pyroAttacksGrenadierFrom3001(1, 0)],
      [`${PYRO} moves to 8,1`, pyroMovesTo81(1, 1, "7,1")],
      [
        `${PYRO} attacks ${GRENADIER_82}`,
        wins(pyroAttacksGrenadierFrom3007(0, 1)),
      ],
    ],
    ending: ENDING_5,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      "tf2-sandwich",
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2a-pyro@0,0 moves to 5,1, tf2a-pyro@0,0 moves to 7,1, tf2a-pyro@0,0 attacks grenadier@8,1, tf2a-pyro@0,0 moves to 8,1, tf2a-pyro@0,0 attacks grenadier@8,2",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
      [`${PYRO} moves to 5,1`, pyroMovesTo51(3, 0, "4,2")],
      [`${PYRO} moves to 7,1`, pyroMovesTo71(2, 0, "5,1")],
      [`${PYRO} attacks ${GRENADIER_81}`, pyroAttacksGrenadierFrom3001(1, 0)],
      [`${PYRO} moves to 8,1`, pyroMovesTo81(1, 1, "7,1")],
      [
        `${PYRO} attacks ${GRENADIER_82}`,
        wins(pyroAttacksGrenadierFrom3007(0, 1)),
      ],
    ],
    ending: ENDING_1,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      "tf2-sandwich",
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2a-pyro@0,0 moves to 6,2, tf2a-pyro@0,0 attacks grenadier@8,2, tf2a-pyro@0,0 moves to 8,2, tf2a-pyro@0,0 attacks grenadier@8,3, tf2a-pyro@0,0 attacks grenadier@8,1",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
      [`${PYRO} moves to 6,2`, pyroMovesTo62(3, 0, "4,2")],
      [`${PYRO} attacks ${GRENADIER_82}`, pyroAttacksGrenadierFrom3003(2, 0)],
      [`${PYRO} moves to 8,2`, pyroMovesTo82(2, 1, "6,2")],
      [`${PYRO} attacks ${GRENADIER_83}`, pyroAttacksGrenadierFrom3002(1, 1)],
      [
        `${PYRO} attacks ${GRENADIER_81}`,
        wins(pyroAttacksGrenadierFrom3001(0, 2)),
      ],
    ],
    ending: ENDING_3,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      "tf2-sandwich",
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2a-pyro@0,0 moves to 6,2, tf2a-pyro@0,0 attacks grenadier@8,2, tf2a-pyro@0,0 moves to 8,2, tf2a-pyro@0,0 attacks grenadier@8,1, tf2a-pyro@0,0 moves to 8,1, tf2a-pyro@0,0 attacks grenadier@8,3",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
      [`${PYRO} moves to 6,2`, pyroMovesTo62(3, 0, "4,2")],
      [`${PYRO} attacks ${GRENADIER_82}`, pyroAttacksGrenadierFrom3003(2, 0)],
      [`${PYRO} moves to 8,2`, pyroMovesTo82(2, 1, "6,2")],
      [`${PYRO} attacks ${GRENADIER_81}`, pyroAttacksGrenadierFrom3001(1, 1)],
      [`${PYRO} moves to 8,1`, pyroMovesTo81(1, 2, "8,2")],
      [
        `${PYRO} attacks ${GRENADIER_83}`,
        wins(pyroAttacksGrenadierFrom3002(0, 2)),
      ],
    ],
    ending: ENDING_6,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      "tf2-sandwich",
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2-sandwich on tf2a-pyro@0,0, tf2a-pyro@0,0 moves to 7,1, tf2a-pyro@0,0 attacks grenadier@8,1, tf2a-pyro@0,0 moves to 8,1, tf2a-pyro@0,0 attacks grenadier@8,3",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
      [`tf2-sandwich on ${PYRO}`, tf2sandwichOnPyro(3, 0)],
      [`${PYRO} moves to 7,1`, pyroMovesTo71(2, 0, "4,2")],
      [`${PYRO} attacks ${GRENADIER_81}`, pyroAttacksGrenadierFrom3001(1, 0)],
      [`${PYRO} moves to 8,1`, pyroMovesTo81(1, 1, "7,1")],
      [
        `${PYRO} attacks ${GRENADIER_83}`,
        wins(pyroAttacksGrenadierFrom3004(0, 1)),
      ],
    ],
    ending: ENDING_1,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      null,
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2-sandwich on tf2a-pyro@0,0, tf2a-pyro@0,0 moves to 7,3, tf2a-pyro@0,0 attacks grenadier@8,3, tf2a-pyro@0,0 moves to 8,3, tf2a-pyro@0,0 attacks grenadier@8,1",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
      [`tf2-sandwich on ${PYRO}`, tf2sandwichOnPyro(3, 0)],
      [`${PYRO} moves to 7,3`, pyroMovesTo73(2, 0, "4,2")],
      [`${PYRO} attacks ${GRENADIER_83}`, pyroAttacksGrenadierFrom3002(1, 0)],
      [`${PYRO} moves to 8,3`, pyroMovesTo83(1, 1, "7,3")],
      [
        `${PYRO} attacks ${GRENADIER_81}`,
        wins(pyroAttacksGrenadierFrom3005(0, 1)),
      ],
    ],
    ending: ENDING_2,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      null,
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2-sandwich on tf2a-pyro@0,0, tf2a-pyro@0,0 moves to 7,1, tf2a-pyro@0,0 attacks grenadier@8,1, tf2a-pyro@0,0 moves to 8,1, tf2a-pyro@0,0 attacks grenadier@8,3",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`tf2-sandwich on ${PYRO}`, tf2sandwichOnPyro(3, 0)],
      [`${PYRO} moves to 7,1`, pyroMovesTo71(2, 0, "3,1")],
      [`${PYRO} attacks ${GRENADIER_81}`, pyroAttacksGrenadierFrom3001(1, 0)],
      [`${PYRO} moves to 8,1`, pyroMovesTo81(1, 1, "7,1")],
      [
        `${PYRO} attacks ${GRENADIER_83}`,
        wins(pyroAttacksGrenadierFrom3004(0, 1)),
      ],
    ],
    ending: ENDING_5,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      null,
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2a-pyro@0,0 moves to 5,3, tf2a-pyro@0,0 moves to 7,3, tf2a-pyro@0,0 attacks grenadier@8,3, tf2a-pyro@0,0 moves to 8,3, tf2a-pyro@0,0 attacks grenadier@8,2",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
      [`${PYRO} moves to 5,3`, pyroMovesTo53(3, 0, "4,2")],
      [`${PYRO} moves to 7,3`, pyroMovesTo73(2, 0, "5,3")],
      [`${PYRO} attacks ${GRENADIER_83}`, pyroAttacksGrenadierFrom3002(1, 0)],
      [`${PYRO} moves to 8,3`, pyroMovesTo83(1, 1, "7,3")],
      [
        `${PYRO} attacks ${GRENADIER_82}`,
        wins(pyroAttacksGrenadierFrom3006(0, 1)),
      ],
    ],
    ending: ENDING_2,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      "tf2-sandwich",
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 4,2, tf2-sandwich on tf2a-pyro@0,0, tf2a-pyro@0,0 moves to 7,1, tf2a-pyro@0,0 attacks grenadier@8,1, tf2a-pyro@0,0 moves to 8,1, tf2a-pyro@0,0 attacks grenadier@8,2",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 4,2`, pyroMovesTo42(4, 0, "3,1")],
      [`tf2-sandwich on ${PYRO}`, tf2sandwichOnPyro(3, 0)],
      [`${PYRO} moves to 7,1`, pyroMovesTo71(2, 0, "4,2")],
      [`${PYRO} attacks ${GRENADIER_81}`, pyroAttacksGrenadierFrom3001(1, 0)],
      [`${PYRO} moves to 8,1`, pyroMovesTo81(1, 1, "7,1")],
      [
        `${PYRO} attacks ${GRENADIER_82}`,
        wins(pyroAttacksGrenadierFrom3007(0, 1)),
      ],
    ],
    ending: ENDING_1,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      null,
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2a-pyro@0,0 moves to 5,1, tf2a-pyro@0,0 moves to 7,1, tf2a-pyro@0,0 attacks grenadier@8,1, tf2a-pyro@0,0 moves to 8,1, tf2a-pyro@0,0 attacks grenadier@8,3",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`${PYRO} moves to 5,1`, pyroMovesTo51(3, 0, "3,1")],
      [`${PYRO} moves to 7,1`, pyroMovesTo71(2, 0, "5,1")],
      [`${PYRO} attacks ${GRENADIER_81}`, pyroAttacksGrenadierFrom3001(1, 0)],
      [`${PYRO} moves to 8,1`, pyroMovesTo81(1, 1, "7,1")],
      [
        `${PYRO} attacks ${GRENADIER_83}`,
        wins(pyroAttacksGrenadierFrom3004(0, 1)),
      ],
    ],
    ending: ENDING_5,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      "tf2-sandwich",
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "tf2a-pyro at 0,0, tf2a-pyro@0,0 moves to 2,0, tf2a-pyro@0,0 moves to 3,1, tf2-sandwich on tf2a-pyro@0,0, tf2a-pyro@0,0 moves to 7,1, tf2a-pyro@0,0 attacks grenadier@8,1, tf2a-pyro@0,0 moves to 8,1, tf2a-pyro@0,0 attacks grenadier@8,2",
    acts: [
      [`tf2a-pyro at 0,0`, tf2apyroAt00(4, 0)],
      [`${PYRO} moves to 2,0`, pyroMovesTo20(4, 0, "0,0")],
      [`${PYRO} moves to 3,1`, pyroMovesTo31(4, 0, "2,0")],
      [`tf2-sandwich on ${PYRO}`, tf2sandwichOnPyro(3, 0)],
      [`${PYRO} moves to 7,1`, pyroMovesTo71(2, 0, "3,1")],
      [`${PYRO} attacks ${GRENADIER_81}`, pyroAttacksGrenadierFrom3001(1, 0)],
      [`${PYRO} moves to 8,1`, pyroMovesTo81(1, 1, "7,1")],
      [
        `${PYRO} attacks ${GRENADIER_82}`,
        wins(pyroAttacksGrenadierFrom3007(0, 1)),
      ],
    ],
    ending: ENDING_5,
    rack: [
      "tf2a-soldier",
      "tf2a-heavy",
      null,
      "tf2a-medic",
      null,
      "tf2-sandwich",
    ],
    gaps: [
      ...TF2_SOUNDS_MISSING,
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_10,
          SMALL_CRYSTAL_30,
          SMALL_CRYSTAL_50,
          SMALL_CRYSTAL_01,
          SMALL_CRYSTAL_21,
          SMALL_CRYSTAL_41,
          SMALL_CRYSTAL_61,
          SMALL_CRYSTAL_12,
          SMALL_CRYSTAL_32,
          SMALL_CRYSTAL_52,
          SMALL_CRYSTAL_03,
          SMALL_CRYSTAL_23,
          SMALL_CRYSTAL_33,
          SMALL_CRYSTAL_43,
          SMALL_CRYSTAL_63,
          SMALL_CRYSTAL_14,
          SMALL_CRYSTAL_24,
          SMALL_CRYSTAL_44,
          SMALL_CRYSTAL_54,
          SMALL_CRYSTAL_60,
          SMALL_CRYSTAL_72,
        ],
        "Defeated",
      ),
    ],
  },
];

describe("challenge526 Path Well Traveled", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge526",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          { ...standing(DEMOMAN, 0, 800, "KnockedOutIdle"), knockedOut: true },
          { ...standing(PALADIN, 0, 900, "KnockedOutIdle"), knockedOut: true },
          { ...standing(ENGINEER, 0, 800, "KnockedOutIdle"), knockedOut: true },
          {
            ...standing(GRENADIER_31, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          { ...standing(BAZOOKA, 0, 650, "KnockedOutIdle"), knockedOut: true },
          { ...standing(GUNNER, 0, 800, "KnockedOutIdle"), knockedOut: true },
          standing(GRENADIER_83, 300, 800, "IdleWeak"),
          standing(GRENADIER_82, 300, 800, "IdleWeak"),
          standing(GRENADIER_81, 300, 800, "IdleWeak"),
          standing(SMALL_CRYSTAL_10, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_30, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_50, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_01, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_21, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_41, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_61, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_12, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_32, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_52, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_52, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_03, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_23, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_33, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_43, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_63, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_14, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_24, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_44, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_54, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_60, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_72, 3000, 3000, "IdleFull"),
        ]);
        deepEqual(board.game.rack, [
          "tf2a-soldier",
          "tf2a-heavy",
          "tf2a-pyro",
          "tf2a-medic",
          "tf2-sandwich",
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
      [...TF2_SOUNDS_MISSING],
    ));

  // Nothing of yours stands on the board, so this deploys a soldier first
  // and walks it to and fro (rather than expected.ts's runsOutOfActionPoints,
  // which only moves); from 0,0 only 1,1 isn't a body to stomp.
  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge526",
      async (board) => {
        const SOLDIER = "tf2a-soldier@0,0";
        await board.tapNote();
        deepEqual(
          await board.act("tf2a-soldier at 0,0"),
          step(4, {
            units: { [SOLDIER]: { at: ["", "0,0"] } },
            clips: { [SOLDIER]: ["Deploy", "IdleFull"] },
            sounds: [
              "sound/Game_Pickup_CharacterTile_Generic.mp3",
              "sound/TF2_Deploy_Soldier.mp3",
            ],
          }),
        );
        deepEqual(
          await board.act(`${SOLDIER} moves to 1,1`),
          moved(SOLDIER, "1,1", 3),
        );
        deepEqual(
          await board.act(`${SOLDIER} moves to 0,0`),
          moved(SOLDIER, "0,0", 2, "1,1"),
        );
        deepEqual(
          await board.act(`${SOLDIER} moves to 1,1`),
          moved(SOLDIER, "1,1", 1),
        );
        deepEqual(await board.act(`${SOLDIER} moves to 0,0`), {
          ...moved(SOLDIER, "0,0", 0, "1,1"),
          note: OUT_OF_AP,
          arrow: AT_THE_WHEEL,
        });
        // A tap takes the last move back, and the note and arrow with it.
        deepEqual(await board.wheel(), {
          ...step(0, {
            units: { [SOLDIER]: { at: ["0,0", "1,1"] } },
            sounds: [WHEEL],
          }),
          ap: [0, 1],
        });
        deepEqual(await board.act(`${SOLDIER} moves to 0,0`), {
          ...moved(SOLDIER, "0,0", 0, "1,1"),
          note: OUT_OF_AP,
          arrow: AT_THE_WHEEL,
        });
        // A hold takes back the whole turn: the soldier goes back to the dock.
        deepEqual(await board.wheel(true), {
          ...step(0, {
            units: { [SOLDIER]: { removed: true } },
            sounds: [WHEEL],
          }),
          ap: [0, 5],
        });
        deepEqual(board.game.rack, [
          "tf2a-soldier",
          "tf2a-heavy",
          "tf2a-pyro",
          "tf2a-medic",
          "tf2-sandwich",
          "tf2-sandwich",
        ]);
      },
      [...TF2_SOUNDS_MISSING],
    ));

  it("wins: the pyro walks the trail of bodies, walks on beside the grenadiers and burns them out, stomping one on the way", () =>
    withBoard("challenge526", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge526", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
