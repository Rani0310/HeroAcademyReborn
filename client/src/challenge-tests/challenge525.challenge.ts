// Super Challenge Pack 28/30, "Placement is Key": your chieftain knocked out
// at 2,2, in a weapon and spike armor, and two impalers, with a typhoon, meat,
// a Soul Harvest and a weapon on the dock, against seven shamans, five of them
// on 80, and a chieftain; knock out all eight within 5 AP. See harness.ts for
// how the board is played and what each Step records, and expected.ts for what
// every challenge shares.
//
// Soul Harvest cast at 4,3, 5,3 or 6,3 knocks out two or three of the weak
// shamans and revives the chieftain with its share, on 40, 70 or 60
// (re/README.md "Soul Harvest"). His first blow at the enemy chieftain lunges
// him to 5,2 beside it, onto a shaman's body (re/README.md "The chieftain's
// lunge"); his second spins (re/README.md "The chieftain's spin"), knocking
// out the weak shamans left and pulling the other two in beside him. The meat
// heals him 700 and multiplies his Power by 2.75 for his next blow, a big spin
// that knocks out the last three. The lines differ only in the Soul Harvest's
// square, and so in what it hits.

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
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const CHIEFTAIN_22 = "chieftain@2,2";
const IMPALER_34 = "impaler@3,4";
const IMPALER_30 = "impaler@3,0";
const SHAMAN_50 = "shaman@5,0";
const SHAMAN_41 = "shaman@4,1";
const SHAMAN_43 = "shaman@4,3";
const SHAMAN_63 = "shaman@6,3";
const SHAMAN_52 = "shaman@5,2";
const SHAMAN_61 = "shaman@6,1";
const SHAMAN_54 = "shaman@5,4";
const CHIEFTAIN_62 = "chieftain@6,2";

const PICKUP_CHARACTER_TILE_GENERIC =
  "sound/Game_Pickup_CharacterTile_Generic.mp3";
const DARK_ELF_INFERNO_EXPLOSION = "sound/Civ_DarkElf_Inferno_Explosion.mp3";
const DAMAGED_01 = "sound/ORC_Damaged_01.mp3";
const SHAMAN_KO = "sound/ORC_Shaman_KO.mp3";
const REVIVE = "sound/Game_Revive.mp3";
const CHIEFTAIN_DASH = "sound/ORC_Chieftain_Dash.mp3";
const CHEIFTAIN_CLOSE_ATTACK = "sound/ORC_Cheiftain_CloseAttack.mp3";
const RAGE_1 = "sound/ORC_Rage_1.mp3";
const KO_PLAYER_STOMP = "sound/KO_Player_Stomp.mp3";
const ORC_CHEIFTAIN_WHIRLWIND_2 = "sound/Orc_Cheiftain_Whirlwind_2.mp3";
const MEAT_PICKUP = "sound/ORC_Meat_Pickup.mp3";
const MEAT_DEPLOY = "sound/ORC_Meat_Deploy.mp3";
const CHIEFTAIN_KO = "sound/ORC_Chieftain_KO.mp3";

/** Who cheers when the board is won. */
const TEAM = [CHIEFTAIN_22, IMPALER_34, IMPALER_30];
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

/** arealeech at 4,3: chieftain@2,2 0 -> 40; impaler@3,4 800 -> 840; impaler@3,0 800 -> 840; shaman@4,3 80 -> 0, knocked out; shaman@5,2 80 -> 0, knocked out; shaman@5,4 640 -> 550. */
function arealeechAt43(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [CHIEFTAIN_22]: { hp: [0, 40], knockedOut: false },
        [IMPALER_34]: { hp: [800, 840] },
        [IMPALER_30]: { hp: [800, 840] },
        [SHAMAN_43]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_52]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_54]: { hp: [640, 550] },
      },
      clips: {
        [CHIEFTAIN_22]: ["Revived", "IdleWeak"],
        [SHAMAN_43]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_52]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_54]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        SHAMAN_KO,
        SHAMAN_KO,
        REVIVE,
      ],
      flyouts: [
        `80 over ${SHAMAN_43}`,
        `80 over ${SHAMAN_52}`,
        `90 over ${SHAMAN_54}`,
        `+40 over ${CHIEFTAIN_22}`,
        `+40 over ${IMPALER_34}`,
        `+40 over ${IMPALER_30}`,
      ],
    }),
    koCount: [ko, ko + 2],
  };
}

/** chieftain@2,2 attacks chieftain@6,2: chieftain@6,2 1000 -> 700; shaman@5,2 gone. */
function chieftainAttacksChieftainFrom1000(
  ap: number,
  ko: number,
  from: string,
): Step {
  return {
    ...step(ap, {
      units: {
        [CHIEFTAIN_22]: { at: [from, "5,2"] },
        [CHIEFTAIN_62]: { hp: [1000, 700] },
        [SHAMAN_52]: { removed: true },
      },
      clips: {
        [CHIEFTAIN_22]: ["IdleActive", "AttackMove", "IdleWeak"],
        [SHAMAN_50]: ["GainBloodRage", "Idle"],
        [SHAMAN_41]: ["GainBloodRage", "IdleWeak"],
        [SHAMAN_63]: ["GainBloodRage", "IdleWeak"],
        [SHAMAN_61]: ["GainBloodRage", "IdleWeak"],
        [SHAMAN_54]: ["GainBloodRage", "Idle"],
        [CHIEFTAIN_62]: ["GainBloodRage", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        CHIEFTAIN_DASH,
        CHEIFTAIN_CLOSE_ATTACK,
        RAGE_1,
        KO_PLAYER_STOMP,
      ],
      flyouts: [`300 over ${CHIEFTAIN_62}`],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@2,2 attacks chieftain@6,2: shaman@5,0 to 5,1; shaman@4,1 80 -> 0, knocked out; shaman@6,3 80 -> 0, knocked out; shaman@6,1 80 -> 0, knocked out; shaman@5,4 to 5,3; chieftain@6,2 700 -> 400. */
function chieftainAttacksChieftainFrom700(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SHAMAN_50]: { at: ["5,0", "5,1"] },
        [SHAMAN_41]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_63]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_61]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_54]: { at: ["5,4", "5,3"] },
        [CHIEFTAIN_62]: { hp: [700, 400] },
      },
      clips: {
        [CHIEFTAIN_22]: ["IdleActive", "Ability2", "IdleWeak"],
        [SHAMAN_50]: ["Damaged", "Idle"],
        [SHAMAN_41]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_63]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_61]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_54]: ["Damaged", "Idle"],
        [CHIEFTAIN_62]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        ORC_CHEIFTAIN_WHIRLWIND_2,
        DAMAGED_01,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        SHAMAN_KO,
        SHAMAN_KO,
        SHAMAN_KO,
      ],
      flyouts: [
        `300 over ${CHIEFTAIN_62}`,
        `80 over ${SHAMAN_41}`,
        `80 over ${SHAMAN_63}`,
        `80 over ${SHAMAN_61}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** meat on chieftain@2,2: chieftain@2,2 40 -> 740. */
function meatOnChieftainFrom40(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CHIEFTAIN_22]: { hp: [40, 740] } },
      clips: { [CHIEFTAIN_22]: ["UpgradeScroll", "Idle"] },
      sounds: [MEAT_PICKUP, MEAT_DEPLOY],
      flyouts: [`+700 over ${CHIEFTAIN_22}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 5,3: chieftain@2,2 0 -> 70; impaler@3,4 800 -> 870; impaler@3,0 800 -> 870; shaman@4,3 80 -> 0, knocked out; shaman@6,3 80 -> 0, knocked out; shaman@5,2 80 -> 0, knocked out; shaman@5,4 640 -> 550; chieftain@6,2 1000 -> 900. */
function arealeechAt53(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [CHIEFTAIN_22]: { hp: [0, 70], knockedOut: false },
        [IMPALER_34]: { hp: [800, 870] },
        [IMPALER_30]: { hp: [800, 870] },
        [SHAMAN_43]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_63]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_52]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_54]: { hp: [640, 550] },
        [CHIEFTAIN_62]: { hp: [1000, 900] },
      },
      clips: {
        [CHIEFTAIN_22]: ["Revived", "IdleWeak"],
        [SHAMAN_43]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_63]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_52]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_54]: ["DamagedMagic", "Idle"],
        [CHIEFTAIN_62]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        SHAMAN_KO,
        SHAMAN_KO,
        SHAMAN_KO,
        REVIVE,
      ],
      flyouts: [
        `80 over ${SHAMAN_43}`,
        `80 over ${SHAMAN_63}`,
        `80 over ${SHAMAN_52}`,
        `90 over ${SHAMAN_54}`,
        `100 over ${CHIEFTAIN_62}`,
        `+70 over ${CHIEFTAIN_22}`,
        `+70 over ${IMPALER_34}`,
        `+70 over ${IMPALER_30}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** chieftain@2,2 attacks chieftain@6,2: chieftain@6,2 900 -> 600; shaman@5,2 gone. */
function chieftainAttacksChieftainFrom9001(
  ap: number,
  ko: number,
  from: string,
): Step {
  return {
    ...step(ap, {
      units: {
        [CHIEFTAIN_22]: { at: [from, "5,2"] },
        [CHIEFTAIN_62]: { hp: [900, 600] },
        [SHAMAN_52]: { removed: true },
      },
      clips: {
        [CHIEFTAIN_22]: ["IdleActive", "AttackMove", "IdleWeak"],
        [SHAMAN_50]: ["GainBloodRage", "Idle"],
        [SHAMAN_41]: ["GainBloodRage", "IdleWeak"],
        [SHAMAN_61]: ["GainBloodRage", "IdleWeak"],
        [SHAMAN_54]: ["GainBloodRage", "Idle"],
        [CHIEFTAIN_62]: ["GainBloodRage", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        CHIEFTAIN_DASH,
        CHEIFTAIN_CLOSE_ATTACK,
        RAGE_1,
        KO_PLAYER_STOMP,
      ],
      flyouts: [`300 over ${CHIEFTAIN_62}`],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@2,2 attacks chieftain@6,2: shaman@5,0 to 5,1; shaman@4,1 80 -> 0, knocked out; shaman@6,1 80 -> 0, knocked out; shaman@5,4 to 5,3; chieftain@6,2 600 -> 300. */
function chieftainAttacksChieftainFrom6001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SHAMAN_50]: { at: ["5,0", "5,1"] },
        [SHAMAN_41]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_61]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_54]: { at: ["5,4", "5,3"] },
        [CHIEFTAIN_62]: { hp: [600, 300] },
      },
      clips: {
        [CHIEFTAIN_22]: ["IdleActive", "Ability", "IdleWeak"],
        [SHAMAN_50]: ["Damaged", "Idle"],
        [SHAMAN_41]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_61]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_54]: ["Damaged", "Idle"],
        [CHIEFTAIN_62]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Cheiftain_Whirlwind.mp3",
        DAMAGED_01,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        SHAMAN_KO,
        SHAMAN_KO,
      ],
      flyouts: [
        `300 over ${CHIEFTAIN_62}`,
        `80 over ${SHAMAN_41}`,
        `80 over ${SHAMAN_61}`,
      ],
    }),
    koCount: [ko, ko + 2],
  };
}

/** meat on chieftain@2,2: chieftain@2,2 70 -> 770. */
function meatOnChieftainFrom70(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CHIEFTAIN_22]: { hp: [70, 770] } },
      clips: { [CHIEFTAIN_22]: ["UpgradeScroll", "Idle"] },
      sounds: [MEAT_PICKUP, MEAT_DEPLOY],
      flyouts: [`+700 over ${CHIEFTAIN_22}`],
    }),
    koCount: [ko, ko],
  };
}

/** arealeech at 6,3: chieftain@2,2 0 -> 60; impaler@3,4 800 -> 860; impaler@3,0 800 -> 860; shaman@6,3 80 -> 0, knocked out; shaman@5,2 80 -> 0, knocked out; shaman@5,4 640 -> 550; chieftain@6,2 1000 -> 900. */
function arealeechAt63(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [CHIEFTAIN_22]: { hp: [0, 60], knockedOut: false },
        [IMPALER_34]: { hp: [800, 860] },
        [IMPALER_30]: { hp: [800, 860] },
        [SHAMAN_63]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_52]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_54]: { hp: [640, 550] },
        [CHIEFTAIN_62]: { hp: [1000, 900] },
      },
      clips: {
        [CHIEFTAIN_22]: ["Revived", "IdleWeak"],
        [SHAMAN_63]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_52]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_54]: ["DamagedMagic", "Idle"],
        [CHIEFTAIN_62]: ["DamagedMagic", "Idle"],
      },
      sounds: [
        PICKUP_CHARACTER_TILE_GENERIC,
        DARK_ELF_INFERNO_EXPLOSION,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        SHAMAN_KO,
        SHAMAN_KO,
        REVIVE,
      ],
      flyouts: [
        `80 over ${SHAMAN_63}`,
        `80 over ${SHAMAN_52}`,
        `90 over ${SHAMAN_54}`,
        `100 over ${CHIEFTAIN_62}`,
        `+60 over ${CHIEFTAIN_22}`,
        `+60 over ${IMPALER_34}`,
        `+60 over ${IMPALER_30}`,
      ],
    }),
    koCount: [ko, ko + 2],
  };
}

/** chieftain@2,2 attacks chieftain@6,2: chieftain@6,2 900 -> 600; shaman@5,2 gone. */
function chieftainAttacksChieftainFrom9002(
  ap: number,
  ko: number,
  from: string,
): Step {
  return {
    ...step(ap, {
      units: {
        [CHIEFTAIN_22]: { at: [from, "5,2"] },
        [CHIEFTAIN_62]: { hp: [900, 600] },
        [SHAMAN_52]: { removed: true },
      },
      clips: {
        [CHIEFTAIN_22]: ["IdleActive", "AttackMove", "IdleWeak"],
        [SHAMAN_50]: ["GainBloodRage", "Idle"],
        [SHAMAN_41]: ["GainBloodRage", "IdleWeak"],
        [SHAMAN_43]: ["GainBloodRage", "IdleWeak"],
        [SHAMAN_61]: ["GainBloodRage", "IdleWeak"],
        [SHAMAN_54]: ["GainBloodRage", "Idle"],
        [CHIEFTAIN_62]: ["GainBloodRage", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        CHIEFTAIN_DASH,
        CHEIFTAIN_CLOSE_ATTACK,
        RAGE_1,
        KO_PLAYER_STOMP,
      ],
      flyouts: [`300 over ${CHIEFTAIN_62}`],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@2,2 attacks chieftain@6,2: shaman@5,0 to 5,1; shaman@4,1 80 -> 0, knocked out; shaman@4,3 80 -> 0, knocked out; shaman@6,1 80 -> 0, knocked out; shaman@5,4 to 5,3; chieftain@6,2 600 -> 300. */
function chieftainAttacksChieftainFrom6002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SHAMAN_50]: { at: ["5,0", "5,1"] },
        [SHAMAN_41]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_43]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_61]: { hp: [80, 0], knockedOut: true },
        [SHAMAN_54]: { at: ["5,4", "5,3"] },
        [CHIEFTAIN_62]: { hp: [600, 300] },
      },
      clips: {
        [CHIEFTAIN_22]: ["IdleActive", "Ability2", "IdleWeak"],
        [SHAMAN_50]: ["Damaged", "Idle"],
        [SHAMAN_41]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_43]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_61]: ["KnockedOut", "KnockedOutIdle"],
        [SHAMAN_54]: ["Damaged", "Idle"],
        [CHIEFTAIN_62]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        ORC_CHEIFTAIN_WHIRLWIND_2,
        DAMAGED_01,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        SHAMAN_KO,
        SHAMAN_KO,
        SHAMAN_KO,
      ],
      flyouts: [
        `300 over ${CHIEFTAIN_62}`,
        `80 over ${SHAMAN_41}`,
        `80 over ${SHAMAN_43}`,
        `80 over ${SHAMAN_61}`,
      ],
    }),
    koCount: [ko, ko + 3],
  };
}

/** meat on chieftain@2,2: chieftain@2,2 60 -> 760. */
function meatOnChieftainFrom60(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CHIEFTAIN_22]: { hp: [60, 760] } },
      clips: { [CHIEFTAIN_22]: ["UpgradeScroll", "Idle"] },
      sounds: [MEAT_PICKUP, MEAT_DEPLOY],
      flyouts: [`+700 over ${CHIEFTAIN_22}`],
    }),
    koCount: [ko, ko],
  };
}

/** chieftain@2,2 attacks shaman@5,0: shaman@5,0 650 -> 0, knocked out; shaman@5,4 550 -> 0, knocked out; chieftain@6,2 400 -> 0, knocked out (Windstorm!). */
function chieftainAttacksShamanFrom6501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SHAMAN_50]: { hp: [650, 0], knockedOut: true },
        [SHAMAN_54]: { hp: [550, 0], knockedOut: true },
        [CHIEFTAIN_62]: { hp: [400, 0], knockedOut: true },
      },
      clips: {
        [CHIEFTAIN_22]: ["IdleActive", "AbilityBig", "Idle"],
        [SHAMAN_50]: ["Damaged", "Damaged", "KnockedOut", "KnockedOutIdle"],
        [SHAMAN_54]: ["Damaged", "Damaged", "KnockedOut", "KnockedOutIdle"],
        [CHIEFTAIN_62]: ["Damaged", "Damaged", "KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        ORC_CHEIFTAIN_WHIRLWIND_2,
        DAMAGED_01,
        DAMAGED_01,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        CHIEFTAIN_KO,
        SHAMAN_KO,
        SHAMAN_KO,
      ],
      flyouts: [
        `650 over ${SHAMAN_50}`,
        `550 over ${SHAMAN_54}`,
        `400 over ${CHIEFTAIN_62}`,
      ],
      banners: [`Windstorm! over ${CHIEFTAIN_22}`],
    }),
    koCount: [ko, ko + 3],
  };
}

/** chieftain@2,2 attacks shaman@5,0: shaman@5,0 650 -> 0, knocked out; shaman@5,4 550 -> 0, knocked out; chieftain@6,2 300 -> 0, knocked out (Windstorm!). */
function chieftainAttacksShamanFrom6502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SHAMAN_50]: { hp: [650, 0], knockedOut: true },
        [SHAMAN_54]: { hp: [550, 0], knockedOut: true },
        [CHIEFTAIN_62]: { hp: [300, 0], knockedOut: true },
      },
      clips: {
        [CHIEFTAIN_22]: ["IdleActive", "AbilityBig", "Idle"],
        [SHAMAN_50]: ["Damaged", "Damaged", "KnockedOut", "KnockedOutIdle"],
        [SHAMAN_54]: ["Damaged", "Damaged", "KnockedOut", "KnockedOutIdle"],
        [CHIEFTAIN_62]: ["Damaged", "Damaged", "KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        ORC_CHEIFTAIN_WHIRLWIND_2,
        DAMAGED_01,
        DAMAGED_01,
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        CHIEFTAIN_KO,
        SHAMAN_KO,
        SHAMAN_KO,
      ],
      flyouts: [
        `650 over ${SHAMAN_50}`,
        `550 over ${SHAMAN_54}`,
        `300 over ${CHIEFTAIN_62}`,
      ],
      banners: [`Windstorm! over ${CHIEFTAIN_22}`],
    }),
    koCount: [ko, ko + 3],
  };
}

const ENDING_1: Record<string, string> = {
  [CHIEFTAIN_22]: "Cheer",
  [IMPALER_34]: "Cheer",
  [IMPALER_30]: "Cheer",
  [SHAMAN_50]: "KnockedOutIdle",
  [SHAMAN_41]: "KnockedOutIdle",
  [SHAMAN_43]: "KnockedOutIdle",
  [SHAMAN_63]: "KnockedOutIdle",
  [SHAMAN_61]: "KnockedOutIdle",
  [SHAMAN_54]: "KnockedOutIdle",
  [CHIEFTAIN_62]: "KnockedOutIdle",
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
    "challenge525",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge513", SUPER_PACK),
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
  name: "arealeech at 4,3, chieftain@2,2 attacks chieftain@6,2, chieftain@2,2 attacks chieftain@6,2, meat on chieftain@2,2, chieftain@2,2 attacks shaman@5,0",
  acts: [
    [`arealeech at 4,3`, arealeechAt43(4, 0)],
    [
      `${CHIEFTAIN_22} attacks ${CHIEFTAIN_62}`,
      chieftainAttacksChieftainFrom1000(3, 2, "2,2"),
    ],
    [
      `${CHIEFTAIN_22} attacks ${CHIEFTAIN_62}`,
      chieftainAttacksChieftainFrom700(2, 2),
    ],
    [`meat on ${CHIEFTAIN_22}`, meatOnChieftainFrom40(1, 5)],
    [
      `${CHIEFTAIN_22} attacks ${SHAMAN_50}`,
      wins(chieftainAttacksShamanFrom6501(0, 5)),
    ],
  ],
  ending: ENDING_1,
  rack: ["typhoon", null, null, "weapon", null, null],
  gaps: [],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "arealeech at 5,3, chieftain@2,2 attacks chieftain@6,2, chieftain@2,2 attacks chieftain@6,2, meat on chieftain@2,2, chieftain@2,2 attacks shaman@5,0",
    acts: [
      [`arealeech at 5,3`, arealeechAt53(4, 0)],
      [
        `${CHIEFTAIN_22} attacks ${CHIEFTAIN_62}`,
        chieftainAttacksChieftainFrom9001(3, 3, "2,2"),
      ],
      [
        `${CHIEFTAIN_22} attacks ${CHIEFTAIN_62}`,
        chieftainAttacksChieftainFrom6001(2, 3),
      ],
      [`meat on ${CHIEFTAIN_22}`, meatOnChieftainFrom70(1, 5)],
      [
        `${CHIEFTAIN_22} attacks ${SHAMAN_50}`,
        wins(chieftainAttacksShamanFrom6502(0, 5)),
      ],
    ],
    ending: ENDING_1,
    rack: ["typhoon", null, null, "weapon", null, null],
    gaps: [],
  },
  {
    name: "arealeech at 6,3, chieftain@2,2 attacks chieftain@6,2, chieftain@2,2 attacks chieftain@6,2, meat on chieftain@2,2, chieftain@2,2 attacks shaman@5,0",
    acts: [
      [`arealeech at 6,3`, arealeechAt63(4, 0)],
      [
        `${CHIEFTAIN_22} attacks ${CHIEFTAIN_62}`,
        chieftainAttacksChieftainFrom9002(3, 2, "2,2"),
      ],
      [
        `${CHIEFTAIN_22} attacks ${CHIEFTAIN_62}`,
        chieftainAttacksChieftainFrom6002(2, 2),
      ],
      [`meat on ${CHIEFTAIN_22}`, meatOnChieftainFrom60(1, 5)],
      [
        `${CHIEFTAIN_22} attacks ${SHAMAN_50}`,
        wins(chieftainAttacksShamanFrom6502(0, 5)),
      ],
    ],
    ending: ENDING_1,
    rack: ["typhoon", null, null, "weapon", null, null],
    gaps: [],
  },
];

describe("challenge525 Placement is Key", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge525",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          {
            ...standing(CHIEFTAIN_22, 0, 1100, "KnockedOutIdle"),
            knockedOut: true,
          },
          standing(IMPALER_34, 800, 800, "IdleFull"),
          standing(IMPALER_30, 800, 800, "IdleFull"),
          standing(SHAMAN_50, 650, 800, "Idle"),
          standing(SHAMAN_41, 80, 800, "IdleWeak"),
          standing(SHAMAN_43, 80, 800, "IdleWeak"),
          standing(SHAMAN_63, 80, 800, "IdleWeak"),
          standing(SHAMAN_52, 80, 800, "IdleWeak"),
          standing(SHAMAN_61, 80, 800, "IdleWeak"),
          standing(SHAMAN_54, 640, 800, "Idle"),
          standing(CHIEFTAIN_62, 1000, 1000, "IdleFull"),
        ]);
        deepEqual(board.game.rack, [
          "typhoon",
          "meat",
          "arealeech",
          "weapon",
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
      "challenge525",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [IMPALER_34, "1,4"],
            [IMPALER_34, "3,4"],
            [IMPALER_34, "1,4"],
            [IMPALER_34, "3,4"],
            [IMPALER_34, "1,4"],
          ],
          "2,3",
        );
      },
      [],
    ));

  it("wins: Soul Harvest revives the chieftain, he lunges and spins, and after the meat his big spin takes the last three", () =>
    withBoard("challenge525", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge525", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
