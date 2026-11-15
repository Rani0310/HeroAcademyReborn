// Super Challenge Pack 5/30, "Faux Crystal": a wizard, two ninjas and a block
// of six knights, against the enemy's wizard on 270 behind five small
// crystals; knock out the wizard within 5 AP. See harness.ts for how the board
// is played and what each Step records, and expected.ts for what every
// challenge shares.
//
// The enemy wizard is out of reach, but a bolt at the weak crystal at 7,2
// chains on to him (re/README.md "Chain lightning targeting"), 135 a time, so
// two bolts do it. Your wizard has to get within reach of that crystal first -
// 5,2, 6,2 or 6,3 - and the ninjas get it there: a ninja swaps places with a
// knight to get up the board (or a knight walks up first and the ninja swaps
// with it), then swaps with yours, or yours walks the last of the way. The
// lines differ in which ninja and which knight, where, and in what order.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  SUPER_PACK,
  WIZARD_KILL,
  cantCelebrate,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const NINJA_04 = "ninja@0,4";
const NINJA_00 = "ninja@0,0";
const KNIGHT_31 = "knight@3,1";
const KNIGHT_41 = "knight@4,1";
const KNIGHT_33 = "knight@3,3";
const KNIGHT_32 = "knight@3,2";
const KNIGHT_42 = "knight@4,2";
const KNIGHT_43 = "knight@4,3";
const WIZARD_02 = "wizard@0,2";
const SMALL_CRYSTAL_81 = "SmallCrystal@8,1";
const SMALL_CRYSTAL_72 = "SmallCrystal@7,2";
const SMALL_CRYSTAL_83 = "SmallCrystal@8,3";
const SMALL_CRYSTAL_71 = "SmallCrystal@7,1";
const SMALL_CRYSTAL_73 = "SmallCrystal@7,3";
const WIZARD_82 = "wizard@8,2";

const NINJA_DEPLOY_SMOKE_BOMB_VANISH =
  "sound/Civ_Ninja_Deploy_SmokeBomb_Vanish.mp3";
const NINJA_DEPLOY_SMOKE_BOMB_OPTION2 =
  "sound/Civ_Ninja_Deploy_SmokeBomb_Option2.mp3";
const WIZARD_ATTACK = "sound/Civ_Wizard_Attack.mp3";
const CRYSTAL_DAMAGE_1 = "sound/Game_Crystal_Damage_1.mp3";
const DEATH_WIZARD_ELEMENT = "sound/Civ_Death_Wizard_Element.mp3";

/** Who cheers when the board is won. */
const TEAM = [
  NINJA_04,
  NINJA_00,
  KNIGHT_31,
  KNIGHT_41,
  KNIGHT_33,
  KNIGHT_32,
  KNIGHT_42,
  KNIGHT_43,
  WIZARD_02,
];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [
  SMALL_CRYSTAL_81,
  SMALL_CRYSTAL_72,
  SMALL_CRYSTAL_83,
  SMALL_CRYSTAL_71,
  SMALL_CRYSTAL_73,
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

/** knight@3,2 moves to 5,2. */
function knightMovesTo521(ap: number, ko: number, from: string): Step {
  return { ...moved(KNIGHT_32, "5,2", ap, from), koCount: [ko, ko] };
}

/** ninja@0,0 swaps with knight@3,2: knight@3,2 to 0,0. */
function ninjaSwapsWithKnight1(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "5,2"] },
        [KNIGHT_32]: { at: ["5,2", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 swaps with wizard@0,2: wizard@0,2 to 5,2. */
function ninjaSwapsWithWizard1(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "5,2"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** wizard@0,2 attacks SmallCrystal@7,2: SmallCrystal@7,2 700 -> 500; SmallCrystal@8,3 3000 -> 2890; wizard@8,2 270 -> 135. */
function wizardAttacksSmallCrystalFrom7001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_72]: { hp: [700, 500] },
        [SMALL_CRYSTAL_83]: { hp: [3000, 2890] },
        [WIZARD_82]: { hp: [270, 135] },
      },
      clips: {
        [WIZARD_02]: ["IdleActive", "Attack", "IdleFull"],
        [SMALL_CRYSTAL_72]: ["Damaged", "IdleWeak"],
        [SMALL_CRYSTAL_83]: ["Damaged", "Idle"],
        [WIZARD_82]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        WIZARD_ATTACK,
        CRYSTAL_DAMAGE_1,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `200 over ${SMALL_CRYSTAL_72}`,
        `135 over ${WIZARD_82}`,
        `110 over ${SMALL_CRYSTAL_83}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** knight@4,1 moves to 5,2. */
function knightMovesTo522(ap: number, ko: number, from: string): Step {
  return { ...moved(KNIGHT_41, "5,2", ap, from), koCount: [ko, ko] };
}

/** ninja@0,4 swaps with knight@4,1: knight@4,1 to 0,4. */
function ninjaSwapsWithKnight2(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "5,2"] },
        [KNIGHT_41]: { at: ["5,2", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with wizard@0,2: wizard@0,2 to 5,2. */
function ninjaSwapsWithWizard2(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "5,2"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** knight@4,2 moves to 6,2. */
function knightMovesTo62(ap: number, ko: number, from: string): Step {
  return { ...moved(KNIGHT_42, "6,2", ap, from), koCount: [ko, ko] };
}

/** ninja@0,0 swaps with knight@4,2: knight@4,2 to 0,0. */
function ninjaSwapsWithKnight3(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "6,2"] },
        [KNIGHT_42]: { at: ["6,2", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 swaps with wizard@0,2: wizard@0,2 to 6,2. */
function ninjaSwapsWithWizard3(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "6,2"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with knight@4,3: knight@4,3 to 0,4. */
function ninjaSwapsWithKnight4(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "4,3"] },
        [KNIGHT_43]: { at: ["4,3", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with wizard@0,2: wizard@0,2 to 4,3. */
function ninjaSwapsWithWizard4(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "4,3"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** wizard@0,2 moves to 5,2. */
function wizardMovesTo52(ap: number, ko: number, from: string): Step {
  return { ...moved(WIZARD_02, "5,2", ap, from), koCount: [ko, ko] };
}

/** ninja@0,0 swaps with knight@3,1: knight@3,1 to 0,0. */
function ninjaSwapsWithKnight5(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "3,1"] },
        [KNIGHT_31]: { at: ["3,1", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 moves to 5,2. */
function ninjaMovesTo521(ap: number, ko: number, from: string): Step {
  return { ...moved(NINJA_00, "5,2", ap, from), koCount: [ko, ko] };
}

/** ninja@0,0 swaps with knight@4,1: knight@4,1 to 0,0. */
function ninjaSwapsWithKnight6(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "4,1"] },
        [KNIGHT_41]: { at: ["4,1", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 moves to 6,2. */
function ninjaMovesTo621(ap: number, ko: number, from: string): Step {
  return { ...moved(NINJA_00, "6,2", ap, from), koCount: [ko, ko] };
}

/** ninja@0,0 swaps with knight@4,2: knight@4,2 to 0,0. */
function ninjaSwapsWithKnight7(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "4,2"] },
        [KNIGHT_42]: { at: ["4,2", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 swaps with wizard@0,2: wizard@0,2 to 4,2. */
function ninjaSwapsWithWizard5(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "4,2"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 swaps with knight@4,3: knight@4,3 to 0,0. */
function ninjaSwapsWithKnight8(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "4,3"] },
        [KNIGHT_43]: { at: ["4,3", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 swaps with wizard@0,2: wizard@0,2 to 4,3. */
function ninjaSwapsWithWizard6(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "4,3"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** wizard@0,2 moves to 6,3. */
function wizardMovesTo63(ap: number, ko: number, from: string): Step {
  return { ...moved(WIZARD_02, "6,3", ap, from), koCount: [ko, ko] };
}

/** wizard@0,2 attacks SmallCrystal@7,2: SmallCrystal@8,1 3000 -> 2890; SmallCrystal@7,2 700 -> 500; wizard@8,2 270 -> 135. */
function wizardAttacksSmallCrystalFrom7002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_81]: { hp: [3000, 2890] },
        [SMALL_CRYSTAL_72]: { hp: [700, 500] },
        [WIZARD_82]: { hp: [270, 135] },
      },
      clips: {
        [WIZARD_02]: ["IdleActive", "Attack", "IdleFull"],
        [SMALL_CRYSTAL_81]: ["Damaged", "Idle"],
        [SMALL_CRYSTAL_72]: ["Damaged", "IdleWeak"],
        [WIZARD_82]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        WIZARD_ATTACK,
        CRYSTAL_DAMAGE_1,
        DAMAGE,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `200 over ${SMALL_CRYSTAL_72}`,
        `135 over ${WIZARD_82}`,
        `110 over ${SMALL_CRYSTAL_81}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** ninja@0,4 swaps with knight@3,3: knight@3,3 to 0,4. */
function ninjaSwapsWithKnight9(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "3,3"] },
        [KNIGHT_33]: { at: ["3,3", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 moves to 6,3. */
function ninjaMovesTo631(ap: number, ko: number, from: string): Step {
  return { ...moved(NINJA_04, "6,3", ap, from), koCount: [ko, ko] };
}

/** ninja@0,4 swaps with wizard@0,2: wizard@0,2 to 6,3. */
function ninjaSwapsWithWizard7(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "6,3"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with knight@3,2: knight@3,2 to 0,4. */
function ninjaSwapsWithKnight10(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "3,2"] },
        [KNIGHT_32]: { at: ["3,2", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 moves to 6,2. */
function ninjaMovesTo622(ap: number, ko: number, from: string): Step {
  return { ...moved(NINJA_04, "6,2", ap, from), koCount: [ko, ko] };
}

/** ninja@0,4 swaps with wizard@0,2: wizard@0,2 to 6,2. */
function ninjaSwapsWithWizard8(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "6,2"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with knight@4,2: knight@4,2 to 0,4. */
function ninjaSwapsWithKnight11(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "4,2"] },
        [KNIGHT_42]: { at: ["4,2", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 moves to 5,2. */
function ninjaMovesTo522(ap: number, ko: number, from: string): Step {
  return { ...moved(NINJA_04, "5,2", ap, from), koCount: [ko, ko] };
}

/** ninja@0,4 swaps with knight@3,2: knight@3,2 to 0,4. */
function ninjaSwapsWithKnight12(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "5,2"] },
        [KNIGHT_32]: { at: ["5,2", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with wizard@0,2: wizard@0,2 to 4,2. */
function ninjaSwapsWithWizard9(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "4,2"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** wizard@0,2 moves to 6,2. */
function wizardMovesTo62(ap: number, ko: number, from: string): Step {
  return { ...moved(WIZARD_02, "6,2", ap, from), koCount: [ko, ko] };
}

/** ninja@0,0 swaps with wizard@0,2: wizard@0,2 to 4,1. */
function ninjaSwapsWithWizard10(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "4,1"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 swaps with knight@3,3: knight@3,3 to 0,0. */
function ninjaSwapsWithKnight13(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "3,3"] },
        [KNIGHT_33]: { at: ["3,3", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 moves to 6,3. */
function ninjaMovesTo632(ap: number, ko: number, from: string): Step {
  return { ...moved(NINJA_00, "6,3", ap, from), koCount: [ko, ko] };
}

/** ninja@0,0 swaps with wizard@0,2: wizard@0,2 to 6,3. */
function ninjaSwapsWithWizard11(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "6,3"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** knight@4,3 moves to 5,2. */
function knightMovesTo523(ap: number, ko: number, from: string): Step {
  return { ...moved(KNIGHT_43, "5,2", ap, from), koCount: [ko, ko] };
}

/** ninja@0,0 swaps with knight@4,3: knight@4,3 to 0,0. */
function ninjaSwapsWithKnight14(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "5,2"] },
        [KNIGHT_43]: { at: ["5,2", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with knight@3,1: knight@3,1 to 0,4. */
function ninjaSwapsWithKnight15(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "3,1"] },
        [KNIGHT_31]: { at: ["3,1", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with knight@4,1: knight@4,1 to 0,4. */
function ninjaSwapsWithKnight16(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "4,1"] },
        [KNIGHT_41]: { at: ["4,1", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** knight@4,3 moves to 6,3. */
function knightMovesTo63(ap: number, ko: number, from: string): Step {
  return { ...moved(KNIGHT_43, "6,3", ap, from), koCount: [ko, ko] };
}

/** ninja@0,4 swaps with knight@4,3: knight@4,3 to 0,4. */
function ninjaSwapsWithKnight17(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "6,3"] },
        [KNIGHT_43]: { at: ["6,3", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 swaps with knight@3,2: knight@3,2 to 0,0. */
function ninjaSwapsWithKnight18(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "3,2"] },
        [KNIGHT_32]: { at: ["3,2", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** knight@4,2 moves to 5,2. */
function knightMovesTo524(ap: number, ko: number, from: string): Step {
  return { ...moved(KNIGHT_42, "5,2", ap, from), koCount: [ko, ko] };
}

/** ninja@0,0 swaps with knight@4,2: knight@4,2 to 0,0. */
function ninjaSwapsWithKnight19(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "5,2"] },
        [KNIGHT_42]: { at: ["5,2", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with knight@4,3: knight@4,3 to 0,4. */
function ninjaSwapsWithKnight20(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "5,2"] },
        [KNIGHT_43]: { at: ["5,2", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 swaps with wizard@0,2: wizard@0,2 to 3,2. */
function ninjaSwapsWithWizard12(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "3,2"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with knight@4,2: knight@4,2 to 0,4. */
function ninjaSwapsWithKnight21(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "6,2"] },
        [KNIGHT_42]: { at: ["6,2", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 swaps with knight@4,3: knight@4,3 to 0,0. */
function ninjaSwapsWithKnight22(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "6,3"] },
        [KNIGHT_43]: { at: ["6,3", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with wizard@0,2: wizard@0,2 to 3,2. */
function ninjaSwapsWithWizard13(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "3,2"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,0 swaps with knight@4,1: knight@4,1 to 0,0. */
function ninjaSwapsWithKnight23(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_00]: { at: [from, "5,2"] },
        [KNIGHT_41]: { at: ["5,2", "0,0"] },
      },
      clips: { [NINJA_00]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with knight@4,2: knight@4,2 to 0,4. */
function ninjaSwapsWithKnight24(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "5,2"] },
        [KNIGHT_42]: { at: ["5,2", "0,4"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** ninja@0,4 swaps with wizard@0,2: wizard@0,2 to 4,1. */
function ninjaSwapsWithWizard14(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [NINJA_04]: { at: [from, "0,2"] },
        [WIZARD_02]: { at: ["0,2", "4,1"] },
      },
      clips: { [NINJA_04]: ["IdleActive", "IdleFull", "Ability", "IdleFull"] },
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

/** wizard@0,2 attacks SmallCrystal@7,2: SmallCrystal@7,2 500 -> 300; SmallCrystal@8,3 2890 -> 2780; wizard@8,2 135 -> 0, knocked out. */
function wizardAttacksSmallCrystalFrom5001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_72]: { hp: [500, 300] },
        [SMALL_CRYSTAL_83]: { hp: [2890, 2780] },
        [WIZARD_82]: { hp: [135, 0], knockedOut: true },
      },
      clips: {
        [WIZARD_02]: ["IdleActive", "Attack", "IdleFull"],
        [SMALL_CRYSTAL_72]: ["Damaged"],
        [SMALL_CRYSTAL_83]: ["Damaged"],
        [WIZARD_82]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        WIZARD_ATTACK,
        CRYSTAL_DAMAGE_1,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        DEATH_WIZARD_ELEMENT,
      ],
      flyouts: [
        `200 over ${SMALL_CRYSTAL_72}`,
        `135 over ${WIZARD_82}`,
        `110 over ${SMALL_CRYSTAL_83}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

/** wizard@0,2 attacks SmallCrystal@7,2: SmallCrystal@8,1 2890 -> 2780; SmallCrystal@7,2 500 -> 300; wizard@8,2 135 -> 0, knocked out. */
function wizardAttacksSmallCrystalFrom5002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [SMALL_CRYSTAL_81]: { hp: [2890, 2780] },
        [SMALL_CRYSTAL_72]: { hp: [500, 300] },
        [WIZARD_82]: { hp: [135, 0], knockedOut: true },
      },
      clips: {
        [WIZARD_02]: ["IdleActive", "Attack", "IdleFull"],
        [SMALL_CRYSTAL_81]: ["Damaged"],
        [SMALL_CRYSTAL_72]: ["Damaged"],
        [WIZARD_82]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        WIZARD_ATTACK,
        CRYSTAL_DAMAGE_1,
        DAMAGE,
        KO_PUNCH,
        CRYSTAL_DAMAGE_1,
        DEATH_WIZARD_ELEMENT,
      ],
      flyouts: [
        `200 over ${SMALL_CRYSTAL_72}`,
        `135 over ${WIZARD_82}`,
        `110 over ${SMALL_CRYSTAL_81}`,
      ],
    }),
    koCount: [ko, ko + 1],
  };
}

const ENDING_1: Record<string, string> = {
  [NINJA_04]: "Cheer",
  [NINJA_00]: "Cheer",
  [KNIGHT_31]: "Cheer",
  [KNIGHT_41]: "Cheer",
  [KNIGHT_33]: "Cheer",
  [KNIGHT_32]: "Cheer",
  [KNIGHT_42]: "Cheer",
  [KNIGHT_43]: "Cheer",
  [WIZARD_02]: "Cheer",
  [SMALL_CRYSTAL_81]: "Defeated",
  [SMALL_CRYSTAL_72]: "Damaged",
  [SMALL_CRYSTAL_83]: "Damaged",
  [SMALL_CRYSTAL_71]: "Defeated",
  [SMALL_CRYSTAL_73]: "Defeated",
  [WIZARD_82]: "KnockedOut",
};
const ENDING_2: Record<string, string> = {
  [NINJA_04]: "Cheer",
  [NINJA_00]: "Cheer",
  [KNIGHT_31]: "Cheer",
  [KNIGHT_41]: "Cheer",
  [KNIGHT_33]: "Cheer",
  [KNIGHT_32]: "Cheer",
  [KNIGHT_42]: "Cheer",
  [KNIGHT_43]: "Cheer",
  [WIZARD_02]: "Cheer",
  [SMALL_CRYSTAL_81]: "Damaged",
  [SMALL_CRYSTAL_72]: "Damaged",
  [SMALL_CRYSTAL_83]: "Defeated",
  [SMALL_CRYSTAL_71]: "Defeated",
  [SMALL_CRYSTAL_73]: "Defeated",
  [WIZARD_82]: "KnockedOut",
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
    "challenge502",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge503", SUPER_PACK),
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
  name: "knight@3,2 moves to 5,2, ninja@0,0 swaps with knight@3,2, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
  acts: [
    [`${KNIGHT_32} moves to 5,2`, knightMovesTo521(4, 0, "3,2")],
    [`${NINJA_00} swaps with ${KNIGHT_32}`, ninjaSwapsWithKnight1(3, 0, "0,0")],
    [`${NINJA_00} swaps with ${WIZARD_02}`, ninjaSwapsWithWizard1(2, 0, "5,2")],
    [
      `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
      wizardAttacksSmallCrystalFrom7001(1, 0),
    ],
    [
      `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
      wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
    ],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [
    ...cantCelebrate(
      [
        SMALL_CRYSTAL_81,
        SMALL_CRYSTAL_72,
        SMALL_CRYSTAL_83,
        SMALL_CRYSTAL_71,
        SMALL_CRYSTAL_73,
      ],
      "Defeated",
    ),
  ],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "knight@4,1 moves to 5,2, ninja@0,4 swaps with knight@4,1, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [`${KNIGHT_41} moves to 5,2`, knightMovesTo522(4, 0, "4,1")],
      [
        `${NINJA_04} swaps with ${KNIGHT_41}`,
        ninjaSwapsWithKnight2(3, 0, "0,4"),
      ],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard2(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "knight@4,2 moves to 6,2, ninja@0,0 swaps with knight@4,2, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [`${KNIGHT_42} moves to 6,2`, knightMovesTo62(4, 0, "4,2")],
      [
        `${NINJA_00} swaps with ${KNIGHT_42}`,
        ninjaSwapsWithKnight3(3, 0, "0,0"),
      ],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard3(2, 0, "6,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@4,3, ninja@0,4 swaps with wizard@0,2, wizard@0,2 moves to 5,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_43}`,
        ninjaSwapsWithKnight4(4, 0, "0,4"),
      ],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard4(3, 0, "4,3"),
      ],
      [`${WIZARD_02} moves to 5,2`, wizardMovesTo52(2, 0, "4,3")],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,0 swaps with knight@3,1, ninja@0,0 moves to 5,2, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_00} swaps with ${KNIGHT_31}`,
        ninjaSwapsWithKnight5(4, 0, "0,0"),
      ],
      [`${NINJA_00} moves to 5,2`, ninjaMovesTo521(3, 0, "3,1")],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard1(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,0 swaps with knight@4,1, ninja@0,0 moves to 6,2, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_00} swaps with ${KNIGHT_41}`,
        ninjaSwapsWithKnight6(4, 0, "0,0"),
      ],
      [`${NINJA_00} moves to 6,2`, ninjaMovesTo621(3, 0, "4,1")],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard3(2, 0, "6,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,0 swaps with knight@4,2, ninja@0,0 swaps with wizard@0,2, wizard@0,2 moves to 5,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_00} swaps with ${KNIGHT_42}`,
        ninjaSwapsWithKnight7(4, 0, "0,0"),
      ],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard5(3, 0, "4,2"),
      ],
      [`${WIZARD_02} moves to 5,2`, wizardMovesTo52(2, 0, "4,2")],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,0 swaps with knight@4,3, ninja@0,0 swaps with wizard@0,2, wizard@0,2 moves to 6,3, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_00} swaps with ${KNIGHT_43}`,
        ninjaSwapsWithKnight8(4, 0, "0,0"),
      ],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard6(3, 0, "4,3"),
      ],
      [`${WIZARD_02} moves to 6,3`, wizardMovesTo63(2, 0, "4,3")],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7002(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5002(0, 0), true),
      ],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@3,3, ninja@0,4 moves to 6,3, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_33}`,
        ninjaSwapsWithKnight9(4, 0, "0,4"),
      ],
      [`${NINJA_04} moves to 6,3`, ninjaMovesTo631(3, 0, "3,3")],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard7(2, 0, "6,3"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7002(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5002(0, 0), true),
      ],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@3,2, ninja@0,4 moves to 6,2, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_32}`,
        ninjaSwapsWithKnight10(4, 0, "0,4"),
      ],
      [`${NINJA_04} moves to 6,2`, ninjaMovesTo622(3, 0, "3,2")],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard8(2, 0, "6,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@4,2, ninja@0,4 moves to 5,2, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_42}`,
        ninjaSwapsWithKnight11(4, 0, "0,4"),
      ],
      [`${NINJA_04} moves to 5,2`, ninjaMovesTo522(3, 0, "4,2")],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard2(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@4,3, ninja@0,4 moves to 6,2, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_43}`,
        ninjaSwapsWithKnight4(4, 0, "0,4"),
      ],
      [`${NINJA_04} moves to 6,2`, ninjaMovesTo622(3, 0, "4,3")],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard8(2, 0, "6,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "knight@3,2 moves to 5,2, ninja@0,4 swaps with knight@3,2, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [`${KNIGHT_32} moves to 5,2`, knightMovesTo521(4, 0, "3,2")],
      [
        `${NINJA_04} swaps with ${KNIGHT_32}`,
        ninjaSwapsWithKnight12(3, 0, "0,4"),
      ],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard2(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@4,2, ninja@0,4 swaps with wizard@0,2, wizard@0,2 moves to 6,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_42}`,
        ninjaSwapsWithKnight11(4, 0, "0,4"),
      ],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard9(3, 0, "4,2"),
      ],
      [`${WIZARD_02} moves to 6,2`, wizardMovesTo62(2, 0, "4,2")],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,0 swaps with knight@4,1, ninja@0,0 swaps with wizard@0,2, wizard@0,2 moves to 5,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_00} swaps with ${KNIGHT_41}`,
        ninjaSwapsWithKnight6(4, 0, "0,0"),
      ],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard10(3, 0, "4,1"),
      ],
      [`${WIZARD_02} moves to 5,2`, wizardMovesTo52(2, 0, "4,1")],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,0 swaps with knight@3,3, ninja@0,0 moves to 5,2, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_00} swaps with ${KNIGHT_33}`,
        ninjaSwapsWithKnight13(4, 0, "0,0"),
      ],
      [`${NINJA_00} moves to 5,2`, ninjaMovesTo521(3, 0, "3,3")],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard1(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,0 swaps with knight@4,2, ninja@0,0 moves to 6,3, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_00} swaps with ${KNIGHT_42}`,
        ninjaSwapsWithKnight7(4, 0, "0,0"),
      ],
      [`${NINJA_00} moves to 6,3`, ninjaMovesTo632(3, 0, "4,2")],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard11(2, 0, "6,3"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7002(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5002(0, 0), true),
      ],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "knight@4,3 moves to 5,2, ninja@0,0 swaps with knight@4,3, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [`${KNIGHT_43} moves to 5,2`, knightMovesTo523(4, 0, "4,3")],
      [
        `${NINJA_00} swaps with ${KNIGHT_43}`,
        ninjaSwapsWithKnight14(3, 0, "0,0"),
      ],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard1(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@3,1, ninja@0,4 moves to 5,2, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_31}`,
        ninjaSwapsWithKnight15(4, 0, "0,4"),
      ],
      [`${NINJA_04} moves to 5,2`, ninjaMovesTo522(3, 0, "3,1")],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard2(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@4,1, ninja@0,4 moves to 6,2, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_41}`,
        ninjaSwapsWithKnight16(4, 0, "0,4"),
      ],
      [`${NINJA_04} moves to 6,2`, ninjaMovesTo622(3, 0, "4,1")],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard8(2, 0, "6,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "knight@4,3 moves to 6,3, ninja@0,4 swaps with knight@4,3, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [`${KNIGHT_43} moves to 6,3`, knightMovesTo63(4, 0, "4,3")],
      [
        `${NINJA_04} swaps with ${KNIGHT_43}`,
        ninjaSwapsWithKnight17(3, 0, "0,4"),
      ],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard7(2, 0, "6,3"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7002(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5002(0, 0), true),
      ],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,0 swaps with knight@3,3, ninja@0,0 moves to 6,3, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_00} swaps with ${KNIGHT_33}`,
        ninjaSwapsWithKnight13(4, 0, "0,0"),
      ],
      [`${NINJA_00} moves to 6,3`, ninjaMovesTo632(3, 0, "3,3")],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard11(2, 0, "6,3"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7002(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5002(0, 0), true),
      ],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,0 swaps with knight@3,2, ninja@0,0 moves to 6,2, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_00} swaps with ${KNIGHT_32}`,
        ninjaSwapsWithKnight18(4, 0, "0,0"),
      ],
      [`${NINJA_00} moves to 6,2`, ninjaMovesTo621(3, 0, "3,2")],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard3(2, 0, "6,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,0 swaps with knight@4,3, ninja@0,0 moves to 6,2, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_00} swaps with ${KNIGHT_43}`,
        ninjaSwapsWithKnight8(4, 0, "0,0"),
      ],
      [`${NINJA_00} moves to 6,2`, ninjaMovesTo621(3, 0, "4,3")],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard3(2, 0, "6,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@3,3, ninja@0,4 moves to 5,2, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_33}`,
        ninjaSwapsWithKnight9(4, 0, "0,4"),
      ],
      [`${NINJA_04} moves to 5,2`, ninjaMovesTo522(3, 0, "3,3")],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard2(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@4,2, ninja@0,4 moves to 6,3, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_42}`,
        ninjaSwapsWithKnight11(4, 0, "0,4"),
      ],
      [`${NINJA_04} moves to 6,3`, ninjaMovesTo631(3, 0, "4,2")],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard7(2, 0, "6,3"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7002(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5002(0, 0), true),
      ],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "knight@4,2 moves to 5,2, ninja@0,0 swaps with knight@4,2, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [`${KNIGHT_42} moves to 5,2`, knightMovesTo524(4, 0, "4,2")],
      [
        `${NINJA_00} swaps with ${KNIGHT_42}`,
        ninjaSwapsWithKnight19(3, 0, "0,0"),
      ],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard1(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "knight@4,3 moves to 5,2, ninja@0,4 swaps with knight@4,3, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [`${KNIGHT_43} moves to 5,2`, knightMovesTo523(4, 0, "4,3")],
      [
        `${NINJA_04} swaps with ${KNIGHT_43}`,
        ninjaSwapsWithKnight20(3, 0, "0,4"),
      ],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard2(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,0 swaps with knight@3,2, ninja@0,0 swaps with wizard@0,2, wizard@0,2 moves to 5,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_00} swaps with ${KNIGHT_32}`,
        ninjaSwapsWithKnight18(4, 0, "0,0"),
      ],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard12(3, 0, "3,2"),
      ],
      [`${WIZARD_02} moves to 5,2`, wizardMovesTo52(2, 0, "3,2")],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "knight@4,2 moves to 6,2, ninja@0,4 swaps with knight@4,2, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [`${KNIGHT_42} moves to 6,2`, knightMovesTo62(4, 0, "4,2")],
      [
        `${NINJA_04} swaps with ${KNIGHT_42}`,
        ninjaSwapsWithKnight21(3, 0, "0,4"),
      ],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard8(2, 0, "6,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "knight@4,3 moves to 6,3, ninja@0,0 swaps with knight@4,3, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [`${KNIGHT_43} moves to 6,3`, knightMovesTo63(4, 0, "4,3")],
      [
        `${NINJA_00} swaps with ${KNIGHT_43}`,
        ninjaSwapsWithKnight22(3, 0, "0,0"),
      ],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard11(2, 0, "6,3"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7002(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5002(0, 0), true),
      ],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@3,2, ninja@0,4 swaps with wizard@0,2, wizard@0,2 moves to 5,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_32}`,
        ninjaSwapsWithKnight10(4, 0, "0,4"),
      ],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard13(3, 0, "3,2"),
      ],
      [`${WIZARD_02} moves to 5,2`, wizardMovesTo52(2, 0, "3,2")],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "knight@4,1 moves to 5,2, ninja@0,0 swaps with knight@4,1, ninja@0,0 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [`${KNIGHT_41} moves to 5,2`, knightMovesTo522(4, 0, "4,1")],
      [
        `${NINJA_00} swaps with ${KNIGHT_41}`,
        ninjaSwapsWithKnight23(3, 0, "0,0"),
      ],
      [
        `${NINJA_00} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard1(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "knight@4,2 moves to 5,2, ninja@0,4 swaps with knight@4,2, ninja@0,4 swaps with wizard@0,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [`${KNIGHT_42} moves to 5,2`, knightMovesTo524(4, 0, "4,2")],
      [
        `${NINJA_04} swaps with ${KNIGHT_42}`,
        ninjaSwapsWithKnight24(3, 0, "0,4"),
      ],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard2(2, 0, "5,2"),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
  {
    name: "ninja@0,4 swaps with knight@4,1, ninja@0,4 swaps with wizard@0,2, wizard@0,2 moves to 5,2, wizard@0,2 attacks SmallCrystal@7,2, wizard@0,2 attacks SmallCrystal@7,2",
    acts: [
      [
        `${NINJA_04} swaps with ${KNIGHT_41}`,
        ninjaSwapsWithKnight16(4, 0, "0,4"),
      ],
      [
        `${NINJA_04} swaps with ${WIZARD_02}`,
        ninjaSwapsWithWizard14(3, 0, "4,1"),
      ],
      [`${WIZARD_02} moves to 5,2`, wizardMovesTo52(2, 0, "4,1")],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wizardAttacksSmallCrystalFrom7001(1, 0),
      ],
      [
        `${WIZARD_02} attacks ${SMALL_CRYSTAL_72}`,
        wins(wizardAttacksSmallCrystalFrom5001(0, 0), true),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate(
        [
          SMALL_CRYSTAL_81,
          SMALL_CRYSTAL_72,
          SMALL_CRYSTAL_83,
          SMALL_CRYSTAL_71,
          SMALL_CRYSTAL_73,
        ],
        "Defeated",
      ),
    ],
  },
];

describe("challenge502 Faux Crystal", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge502",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(WIZARD_KILL));
        deepEqual(board.units(), [
          standing(NINJA_04, 800, 800, "IdleFull"),
          standing(NINJA_00, 800, 800, "IdleFull"),
          standing(KNIGHT_31, 1000, 1000, "IdleFull"),
          standing(KNIGHT_41, 1000, 1000, "IdleFull"),
          standing(KNIGHT_33, 1000, 1000, "IdleFull"),
          standing(KNIGHT_32, 1000, 1000, "IdleFull"),
          standing(KNIGHT_42, 1000, 1000, "IdleFull"),
          standing(KNIGHT_43, 1000, 1000, "IdleFull"),
          standing(WIZARD_02, 800, 800, "IdleFull"),
          standing(SMALL_CRYSTAL_81, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_72, 700, 3000, "IdleWeak"),
          standing(SMALL_CRYSTAL_83, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_71, 3000, 3000, "IdleFull"),
          standing(SMALL_CRYSTAL_73, 3000, 3000, "IdleFull"),
          standing(WIZARD_82, 270, 800, "IdleWeak"),
        ]);
        deepEqual(board.game.rack, [null, null, null, null, null, null]);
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
      "challenge502",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [NINJA_04, "0,1"],
            [NINJA_04, "0,4"],
            [NINJA_04, "0,1"],
            [NINJA_04, "0,4"],
            [NINJA_04, "0,1"],
          ],
          "0,3",
        );
      },
      [],
    ));

  it("wins: a knight walks to 5,2, a ninja swaps with it and then with the wizard, and the wizard's two bolts chain off the crystal onto the enemy wizard", () =>
    withBoard("challenge502", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge502", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
