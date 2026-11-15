// Super Challenge Pack 22/30, "Healing Waves": a shaman, three axe throwers,
// two priestesses, an impaler and a void monk, all but the shaman a little
// hurt, with a typhoon on the dock, against seven warriors, two crystals each;
// heal all seven hurt heroes to full within 5 AP. See harness.ts for how the
// board is played and what each Step records, and expected.ts for what every
// challenge shares.
//
// The shaman's heal chains on from its target to the next hurt unit
// (re/README.md "Chain lightning targeting"), so two heals see to six of them:
// one at the axe thrower at 0,0 takes all three axe throwers, one at the
// priestess at 0,4 both priestesses and the impaler. The seventh is the void
// monk at 8,0, out on his own, 120 short. Either he leeches it back off the
// warriors in two punches - after the typhoon, cast almost anywhere, sweeps
// them into his reach (re/README.md "The typhoon: a cast's push, and its
// sweep"), or after he walks to 7,2 among them - or he walks back to 4,0 and
// lets the shaman's chain reach him. Each line casts the typhoon on one
// square; the orders to test were picked from a fast replay of all 2706
// winning orders, by what each step did to the board, and then played in full.
// A separate test casts the typhoon from every square of each column that
// leads to a win.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  FIELD_LOOP,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  STEPS,
  SUPER_PACK,
  TEAM_HEAL,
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

const SHAMAN = "shaman@0,2";
const AXETHROWER_00 = "axethrower@0,0";
const PRIESTESS_04 = "priestess@0,4";
const AXETHROWER_20 = "axethrower@2,0";
const AXETHROWER_22 = "axethrower@2,2";
const PRIESTESS_24 = "priestess@2,4";
const IMPALER = "impaler@3,4";
const VOIDMONK = "voidmonk@8,0";
const WARRIOR_30 = "warrior@3,0";
const WARRIOR_42 = "warrior@4,2";
const WARRIOR_50 = "warrior@5,0";
const WARRIOR_61 = "warrior@6,1";
const WARRIOR_72 = "warrior@7,2";
const WARRIOR_83 = "warrior@8,3";
const WARRIOR_74 = "warrior@7,4";
const CRYSTAL_32 = "Crystal@3,2";
const CRYSTAL_51 = "Crystal@5,1";
const CRYSTAL_33 = "Crystal@3,3";
const CRYSTAL_52 = "Crystal@5,2";

const SHAMAN_HEAL = "sound/ORC_Shaman_Heal.mp3";
const HEAL = "sound/Game_Heal.mp3";
const HORN_PICKUP = "sound/ORC_Horn_Pickup.mp3";
const HORN_DEPLOY = "sound/ORC_Horn_Deploy.mp3";
const DAMAGED_01 = "sound/ORC_Damaged_01.mp3";
const VOID_MONK_ATTACK_PUNCH = "sound/DE-VoidMonk_Attack_Punch.mp3";
const CRYSTAL_DAMAGE_1 = "sound/Game_Crystal_Damage_1.mp3";

/** Who cheers when the board is won. */
const TEAM = [
  SHAMAN,
  AXETHROWER_00,
  PRIESTESS_04,
  AXETHROWER_20,
  AXETHROWER_22,
  PRIESTESS_24,
  IMPALER,
  VOIDMONK,
  CRYSTAL_32,
  CRYSTAL_51,
];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [
  WARRIOR_30,
  WARRIOR_42,
  WARRIOR_50,
  WARRIOR_61,
  WARRIOR_72,
  WARRIOR_83,
  WARRIOR_74,
  CRYSTAL_33,
  CRYSTAL_52,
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

/**
 * Where the typhoon pushes the warriors, by the column it's cast in - any
 * square of a column does the same. Column 7 is left out: it's in no win.
 */
const TYPHOON_PUSHES: [
  columns: number[],
  pushes: Record<string, [string, string]>,
][] = [
  [
    [0, 1, 2, 3],
    {
      [WARRIOR_30]: ["3,0", "5,0"],
      [WARRIOR_50]: ["5,0", "7,0"],
      [WARRIOR_61]: ["6,1", "8,1"],
      [WARRIOR_72]: ["7,2", "8,2"],
      [WARRIOR_74]: ["7,4", "8,4"],
    },
  ],
  [
    [4, 5],
    {
      [WARRIOR_50]: ["5,0", "7,0"],
      [WARRIOR_61]: ["6,1", "8,1"],
      [WARRIOR_72]: ["7,2", "8,2"],
      [WARRIOR_74]: ["7,4", "8,4"],
    },
  ],
  [
    [6],
    {
      [WARRIOR_50]: ["5,0", "4,0"],
      [WARRIOR_61]: ["6,1", "8,1"],
      [WARRIOR_72]: ["7,2", "8,2"],
      [WARRIOR_74]: ["7,4", "8,4"],
    },
  ],
  [
    [8],
    {
      [WARRIOR_50]: ["5,0", "4,0"],
      [WARRIOR_72]: ["7,2", "6,2"],
      [WARRIOR_83]: ["8,3", "6,3"],
      [WARRIOR_74]: ["7,4", "5,4"],
    },
  ],
];

/**
 * How many of the flinches' damage sounds play, by the typhoon's column:
 * the sound set's minimum gap holds off any that land too close together,
 * and how close they land goes by the column (as on challenge041's).
 */
const TYPHOON_DAMAGE_SOUNDS = [3, 2, 3, 3, 2, 1, 1, 2, 2];

/** The typhoon cast in `column`: each warrior it reaches flinches and slides (see TYPHOON_PUSHES). Nobody is hurt. */
function typhoon(column: number, ap: number, ko: number): Step {
  const [, pushes] = TYPHOON_PUSHES.find(([columns]) =>
    columns.includes(column),
  )!;
  const pushed = Object.entries(pushes);
  return {
    ...step(ap, {
      units: Object.fromEntries(pushed.map(([unit, at]) => [unit, { at }])),
      clips: Object.fromEntries(
        pushed.map(([unit]): [string, AnimName[]] => [
          unit,
          ["Damaged", "IdleFull"],
        ]),
      ),
      sounds: [
        HORN_PICKUP,
        HORN_DEPLOY,
        ...Array<string>(TYPHOON_DAMAGE_SOUNDS[column]).fill(DAMAGED_01),
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shaman@0,2 heals axethrower@0,0: axethrower@0,0 640 -> 800; axethrower@2,0 720 -> 800; axethrower@2,2 720 -> 800. */
function shamanHealsAxethrowerFrom6401(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [AXETHROWER_00]: { hp: [640, 800] },
        [AXETHROWER_20]: { hp: [720, 800] },
        [AXETHROWER_22]: { hp: [720, 800] },
      },
      clips: {
        [SHAMAN]: ["IdleActive", "Ability", "IdleFull"],
        [AXETHROWER_00]: ["IdleFull"],
        [AXETHROWER_20]: ["IdleFull"],
        [AXETHROWER_22]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, SHAMAN_HEAL, HEAL],
      flyouts: [
        `+160 over ${AXETHROWER_00}`,
        `+80 over ${AXETHROWER_20}`,
        `+80 over ${AXETHROWER_22}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shaman@0,2 heals priestess@0,4: priestess@0,4 600 -> 800; priestess@2,4 600 -> 800; impaler@3,4 720 -> 800. */
function shamanHealsPriestess(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [PRIESTESS_04]: { hp: [600, 800] },
        [PRIESTESS_24]: { hp: [600, 800] },
        [IMPALER]: { hp: [720, 800] },
      },
      clips: {
        [SHAMAN]: ["IdleActive", "Ability", "IdleFull"],
        [PRIESTESS_04]: ["IdleFull"],
        [PRIESTESS_24]: ["IdleFull"],
        [IMPALER]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, SHAMAN_HEAL, HEAL],
      flyouts: [
        `+200 over ${PRIESTESS_04}`,
        `+200 over ${PRIESTESS_24}`,
        `+80 over ${IMPALER}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@5,0: voidmonk@8,0 680 -> 735; warrior@5,0 800 -> 640. */
function voidmonkAttacksWarriorFrom8001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [680, 735] },
        [WARRIOR_50]: { hp: [800, 640] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "Idle"],
        [WARRIOR_50]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, VOID_MONK_ATTACK_PUNCH, DAMAGED_01],
      flyouts: [`+55 over ${VOIDMONK}`, `160 over ${WARRIOR_50}`],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 moves to 7,2. */
function voidmonkMovesTo72(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [VOIDMONK]: { at: [from, "7,2"] } },
      clips: { [VOIDMONK]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@6,1: voidmonk@8,0 680 -> 770; warrior@6,1 800 -> 640; warrior@7,2 800 -> 695. */
function voidmonkAttacksWarriorFrom8002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [680, 770] },
        [WARRIOR_61]: { hp: [800, 640] },
        [WARRIOR_72]: { hp: [800, 695] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "Idle"],
        [WARRIOR_61]: ["DamagedUpgrade", "Idle"],
        [WARRIOR_72]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, VOID_MONK_ATTACK_PUNCH, DAMAGED_01],
      flyouts: [
        `+90 over ${VOIDMONK}`,
        `160 over ${WARRIOR_61}`,
        `105 over ${WARRIOR_72}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@6,1: voidmonk@8,0 735 -> 800; warrior@6,1 800 -> 640; warrior@7,2 800 -> 695. */
function voidmonkAttacksWarriorFrom8003(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [735, 800] },
        [WARRIOR_61]: { hp: [800, 640] },
        [WARRIOR_72]: { hp: [800, 695] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_61]: ["DamagedUpgrade", "Idle"],
        [WARRIOR_72]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, VOID_MONK_ATTACK_PUNCH, DAMAGED_01],
      flyouts: [
        `+65 over ${VOIDMONK}`,
        `160 over ${WARRIOR_61}`,
        `105 over ${WARRIOR_72}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@6,1: voidmonk@8,0 770 -> 800; warrior@6,1 640 -> 480; warrior@7,2 695 -> 590. */
function voidmonkAttacksWarriorFrom6401(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [770, 800] },
        [WARRIOR_61]: { hp: [640, 480] },
        [WARRIOR_72]: { hp: [695, 590] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_61]: ["DamagedUpgrade", "Idle"],
        [WARRIOR_72]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, VOID_MONK_ATTACK_PUNCH, DAMAGED_01],
      flyouts: [
        `+30 over ${VOIDMONK}`,
        `160 over ${WARRIOR_61}`,
        `105 over ${WARRIOR_72}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@5,0: voidmonk@8,0 770 -> 800; warrior@5,0 800 -> 640. */
function voidmonkAttacksWarriorFrom8004(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [770, 800] },
        [WARRIOR_50]: { hp: [800, 640] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_50]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, VOID_MONK_ATTACK_PUNCH, DAMAGED_01],
      flyouts: [`+30 over ${VOIDMONK}`, `160 over ${WARRIOR_50}`],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 moves to 6,0. */
function voidmonkMovesTo60(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [VOIDMONK]: { at: [from, "6,0"] } },
      clips: { [VOIDMONK]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 moves to 4,0. */
function voidmonkMovesTo40(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [VOIDMONK]: { at: [from, "4,0"] } },
      clips: { [VOIDMONK]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** shaman@0,2 heals axethrower@2,2: axethrower@2,0 720 -> 800; axethrower@2,2 720 -> 800; voidmonk@8,0 680 -> 780. */
function shamanHealsAxethrowerFrom720(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [AXETHROWER_20]: { hp: [720, 800] },
        [AXETHROWER_22]: { hp: [720, 800] },
        [VOIDMONK]: { hp: [680, 780] },
      },
      clips: {
        [SHAMAN]: ["IdleActive", "Ability", "IdleFull"],
        [AXETHROWER_20]: ["IdleFull"],
        [AXETHROWER_22]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, SHAMAN_HEAL, HEAL],
      flyouts: [
        `+80 over ${AXETHROWER_22}`,
        `+80 over ${AXETHROWER_20}`,
        `+100 over ${VOIDMONK}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@7,2: voidmonk@8,0 680 -> 800; warrior@6,1 800 -> 695; warrior@7,2 800 -> 640; warrior@8,3 800 -> 695. */
function voidmonkAttacksWarriorFrom8005(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [680, 800] },
        [WARRIOR_61]: { hp: [800, 695] },
        [WARRIOR_72]: { hp: [800, 640] },
        [WARRIOR_83]: { hp: [800, 695] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_61]: ["DamagedUpgrade", "Idle"],
        [WARRIOR_72]: ["DamagedUpgrade", "Idle"],
        [WARRIOR_83]: ["DamagedUpgrade", "Idle"],
      },
      sounds: [SELECT, PONDER, VOID_MONK_ATTACK_PUNCH, DAMAGED_01],
      flyouts: [
        `+120 over ${VOIDMONK}`,
        `160 over ${WARRIOR_72}`,
        `105 over ${WARRIOR_61}`,
        `105 over ${WARRIOR_83}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@7,2: voidmonk@8,0 680 -> 800; warrior@6,1 800 -> 695; warrior@7,2 800 -> 640; warrior@8,3 800 -> 695; Crystal@5,2 9000 -> 8865. */
function voidmonkAttacksWarriorFrom8006(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [680, 800] },
        [WARRIOR_61]: { hp: [800, 695] },
        [WARRIOR_72]: { hp: [800, 640] },
        [WARRIOR_83]: { hp: [800, 695] },
        [CRYSTAL_52]: { hp: [9000, 8865] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_61]: ["DamagedUpgrade", "Idle"],
        [WARRIOR_72]: ["DamagedUpgrade", "Idle"],
        [WARRIOR_83]: ["DamagedUpgrade", "Idle"],
        [CRYSTAL_52]: ["Damaged", "Idle"],
      },
      sounds: [
        SELECT,
        PONDER,
        VOID_MONK_ATTACK_PUNCH,
        DAMAGED_01,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `+120 over ${VOIDMONK}`,
        `160 over ${WARRIOR_72}`,
        `105 over ${WARRIOR_61}`,
        `105 over ${WARRIOR_83}`,
        `135 over ${CRYSTAL_52}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 moves to 7,0. */
function voidmonkMovesTo70(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [VOIDMONK]: { at: [from, "7,0"] } },
      clips: { [VOIDMONK]: ["IdleActive", "Move", "Idle"] },
      sounds: [SELECT, PONDER, STEPS],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@6,1: voidmonk@8,0 735 -> 800; warrior@6,1 800 -> 640; warrior@7,2 800 -> 695. */
function voidmonkAttacksWarriorFrom8007(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [735, 800] },
        [WARRIOR_61]: { hp: [800, 640] },
        [WARRIOR_72]: { hp: [800, 695] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_61]: ["DamagedUpgrade"],
        [WARRIOR_72]: ["DamagedUpgrade"],
      },
      sounds: [SELECT, PONDER, VOID_MONK_ATTACK_PUNCH, DAMAGED_01],
      flyouts: [
        `+65 over ${VOIDMONK}`,
        `160 over ${WARRIOR_61}`,
        `105 over ${WARRIOR_72}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@7,2: voidmonk@8,0 680 -> 800; warrior@6,1 800 -> 695; warrior@7,2 800 -> 640; warrior@8,3 800 -> 695. */
function voidmonkAttacksWarriorFrom8008(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [680, 800] },
        [WARRIOR_61]: { hp: [800, 695] },
        [WARRIOR_72]: { hp: [800, 640] },
        [WARRIOR_83]: { hp: [800, 695] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_61]: ["DamagedUpgrade"],
        [WARRIOR_72]: ["DamagedUpgrade"],
        [WARRIOR_83]: ["DamagedUpgrade"],
      },
      sounds: [SELECT, PONDER, VOID_MONK_ATTACK_PUNCH, DAMAGED_01],
      flyouts: [
        `+120 over ${VOIDMONK}`,
        `160 over ${WARRIOR_72}`,
        `105 over ${WARRIOR_61}`,
        `105 over ${WARRIOR_83}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@6,1: voidmonk@8,0 770 -> 800; warrior@6,1 640 -> 480; warrior@7,2 695 -> 590. */
function voidmonkAttacksWarriorFrom6402(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [770, 800] },
        [WARRIOR_61]: { hp: [640, 480] },
        [WARRIOR_72]: { hp: [695, 590] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_61]: ["DamagedUpgrade"],
        [WARRIOR_72]: ["DamagedUpgrade"],
      },
      sounds: [SELECT, PONDER, VOID_MONK_ATTACK_PUNCH, DAMAGED_01],
      flyouts: [
        `+30 over ${VOIDMONK}`,
        `160 over ${WARRIOR_61}`,
        `105 over ${WARRIOR_72}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

/** shaman@0,2 heals axethrower@0,0: axethrower@0,0 640 -> 800; voidmonk@8,0 780 -> 800. */
function shamanHealsAxethrowerFrom6402(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [AXETHROWER_00]: { hp: [640, 800] },
        [VOIDMONK]: { hp: [780, 800] },
      },
      clips: {
        [SHAMAN]: ["IdleActive", "Ability", "IdleFull"],
        [AXETHROWER_00]: ["IdleFull"],
        [VOIDMONK]: ["IdleFull"],
      },
      sounds: [SELECT, PONDER, SHAMAN_HEAL, HEAL],
      flyouts: [`+160 over ${AXETHROWER_00}`, `+20 over ${VOIDMONK}`],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@5,0: voidmonk@8,0 770 -> 800; warrior@5,0 800 -> 640. */
function voidmonkAttacksWarriorFrom8009(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [770, 800] },
        [WARRIOR_50]: { hp: [800, 640] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_50]: ["DamagedUpgrade"],
      },
      sounds: [SELECT, PONDER, VOID_MONK_ATTACK_PUNCH, DAMAGED_01],
      flyouts: [`+30 over ${VOIDMONK}`, `160 over ${WARRIOR_50}`],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@8,0 attacks warrior@7,2: voidmonk@8,0 680 -> 800; warrior@6,1 800 -> 695; warrior@7,2 800 -> 640; warrior@8,3 800 -> 695; Crystal@5,2 9000 -> 8865. */
function voidmonkAttacksWarriorFrom80010(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { hp: [680, 800] },
        [WARRIOR_61]: { hp: [800, 695] },
        [WARRIOR_72]: { hp: [800, 640] },
        [WARRIOR_83]: { hp: [800, 695] },
        [CRYSTAL_52]: { hp: [9000, 8865] },
      },
      clips: {
        [VOIDMONK]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_61]: ["DamagedUpgrade"],
        [WARRIOR_72]: ["DamagedUpgrade"],
        [WARRIOR_83]: ["DamagedUpgrade"],
        [CRYSTAL_52]: ["Damaged"],
      },
      sounds: [
        SELECT,
        PONDER,
        VOID_MONK_ATTACK_PUNCH,
        DAMAGED_01,
        CRYSTAL_DAMAGE_1,
      ],
      flyouts: [
        `+120 over ${VOIDMONK}`,
        `160 over ${WARRIOR_72}`,
        `105 over ${WARRIOR_61}`,
        `105 over ${WARRIOR_83}`,
        `135 over ${CRYSTAL_52}`,
      ],
    }),
    koCount: [ko, ko],
  };
}

const ENDING_1: Record<string, string> = {
  [SHAMAN]: "Cheer",
  [AXETHROWER_00]: "Cheer",
  [PRIESTESS_04]: "Cheer",
  [AXETHROWER_20]: "Cheer",
  [AXETHROWER_22]: "Cheer",
  [PRIESTESS_24]: "Cheer",
  [IMPALER]: "Cheer",
  [VOIDMONK]: "Cheer",
  [WARRIOR_30]: "Defeated",
  [WARRIOR_42]: "Defeated",
  [WARRIOR_50]: "Defeated",
  [WARRIOR_61]: "DamagedUpgrade",
  [WARRIOR_72]: "DamagedUpgrade",
  [WARRIOR_83]: "Defeated",
  [WARRIOR_74]: "Defeated",
  [CRYSTAL_32]: "Cheer",
  [CRYSTAL_51]: "Cheer",
  [CRYSTAL_33]: "Defeated",
  [CRYSTAL_52]: "Defeated",
};
const ENDING_2: Record<string, string> = {
  [SHAMAN]: "Cheer",
  [AXETHROWER_00]: "Cheer",
  [PRIESTESS_04]: "Cheer",
  [AXETHROWER_20]: "Cheer",
  [AXETHROWER_22]: "Cheer",
  [PRIESTESS_24]: "Cheer",
  [IMPALER]: "Cheer",
  [VOIDMONK]: "Cheer",
  [WARRIOR_30]: "Defeated",
  [WARRIOR_42]: "Defeated",
  [WARRIOR_50]: "Defeated",
  [WARRIOR_61]: "DamagedUpgrade",
  [WARRIOR_72]: "DamagedUpgrade",
  [WARRIOR_83]: "DamagedUpgrade",
  [WARRIOR_74]: "Defeated",
  [CRYSTAL_32]: "Cheer",
  [CRYSTAL_51]: "Cheer",
  [CRYSTAL_33]: "Defeated",
  [CRYSTAL_52]: "Defeated",
};
const ENDING_3: Record<string, string> = {
  [SHAMAN]: "Cheer",
  [AXETHROWER_00]: "Cheer",
  [PRIESTESS_04]: "Cheer",
  [AXETHROWER_20]: "Cheer",
  [AXETHROWER_22]: "Cheer",
  [PRIESTESS_24]: "Cheer",
  [IMPALER]: "Cheer",
  [VOIDMONK]: "Cheer",
  [WARRIOR_30]: "Defeated",
  [WARRIOR_42]: "Defeated",
  [WARRIOR_50]: "Defeated",
  [WARRIOR_61]: "Defeated",
  [WARRIOR_72]: "Defeated",
  [WARRIOR_83]: "Defeated",
  [WARRIOR_74]: "Defeated",
  [CRYSTAL_32]: "Cheer",
  [CRYSTAL_51]: "Cheer",
  [CRYSTAL_33]: "Defeated",
  [CRYSTAL_52]: "Defeated",
};
const ENDING_4: Record<string, string> = {
  [SHAMAN]: "Cheer",
  [AXETHROWER_00]: "Cheer",
  [PRIESTESS_04]: "Cheer",
  [AXETHROWER_20]: "Cheer",
  [AXETHROWER_22]: "Cheer",
  [PRIESTESS_24]: "Cheer",
  [IMPALER]: "Cheer",
  [VOIDMONK]: "Cheer",
  [WARRIOR_30]: "Defeated",
  [WARRIOR_42]: "Defeated",
  [WARRIOR_50]: "DamagedUpgrade",
  [WARRIOR_61]: "Defeated",
  [WARRIOR_72]: "Defeated",
  [WARRIOR_83]: "Defeated",
  [WARRIOR_74]: "Defeated",
  [CRYSTAL_32]: "Cheer",
  [CRYSTAL_51]: "Cheer",
  [CRYSTAL_33]: "Defeated",
  [CRYSTAL_52]: "Defeated",
};
const ENDING_5: Record<string, string> = {
  [SHAMAN]: "Cheer",
  [AXETHROWER_00]: "Cheer",
  [PRIESTESS_04]: "Cheer",
  [AXETHROWER_20]: "Cheer",
  [AXETHROWER_22]: "Cheer",
  [PRIESTESS_24]: "Cheer",
  [IMPALER]: "Cheer",
  [VOIDMONK]: "Cheer",
  [WARRIOR_30]: "Defeated",
  [WARRIOR_42]: "Defeated",
  [WARRIOR_50]: "Defeated",
  [WARRIOR_61]: "DamagedUpgrade",
  [WARRIOR_72]: "DamagedUpgrade",
  [WARRIOR_83]: "DamagedUpgrade",
  [WARRIOR_74]: "Defeated",
  [CRYSTAL_32]: "Cheer",
  [CRYSTAL_51]: "Cheer",
  [CRYSTAL_33]: "Defeated",
  [CRYSTAL_52]: "Damaged",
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
    "challenge508",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge509", SUPER_PACK),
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
  name: "shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4, typhoon at 0,0, voidmonk@8,0 attacks warrior@5,0, voidmonk@8,0 attacks warrior@6,1",
  acts: [
    [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
    [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(3, 0)],
    [`typhoon at 0,0`, typhoon(0, 2, 0)],
    [`${VOIDMONK} attacks ${WARRIOR_50}`, voidmonkAttacksWarriorFrom8001(1, 0)],
    [
      `${VOIDMONK} attacks ${WARRIOR_61}`,
      wins(voidmonkAttacksWarriorFrom8007(0, 0)),
    ],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [
    ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
    ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
  ],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4, typhoon at 0,3, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(3, 0)],
      [`typhoon at 0,3`, typhoon(0, 2, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(1, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        wins(voidmonkAttacksWarriorFrom8008(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4, typhoon at 4,2, voidmonk@8,0 attacks warrior@6,1, voidmonk@8,0 attacks warrior@6,1",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(3, 0)],
      [`typhoon at 4,2`, typhoon(4, 2, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(1, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        wins(voidmonkAttacksWarriorFrom6402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4, typhoon at 6,1, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(3, 0)],
      [`typhoon at 6,1`, typhoon(6, 2, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(1, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        wins(voidmonkAttacksWarriorFrom8008(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, typhoon at 1,0, voidmonk@8,0 attacks warrior@5,0, voidmonk@8,0 attacks warrior@6,1, shaman@0,2 heals priestess@0,4",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`typhoon at 1,0`, typhoon(1, 3, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_50}`,
        voidmonkAttacksWarriorFrom8001(2, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8003(1, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, wins(shamanHealsPriestess(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, typhoon at 1,3, voidmonk@8,0 attacks warrior@6,1, voidmonk@8,0 attacks warrior@6,1, shaman@0,2 heals priestess@0,4",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`typhoon at 1,3`, typhoon(1, 3, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(2, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom6401(1, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, wins(shamanHealsPriestess(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, typhoon at 5,0, voidmonk@8,0 attacks warrior@6,1, voidmonk@8,0 attacks warrior@5,0, shaman@0,2 heals priestess@0,4",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`typhoon at 5,0`, typhoon(5, 3, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(2, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_50}`,
        voidmonkAttacksWarriorFrom8004(1, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, wins(shamanHealsPriestess(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, typhoon at 5,3, voidmonk@8,0 attacks warrior@6,1, voidmonk@8,0 attacks warrior@6,1, shaman@0,2 heals priestess@0,4",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`typhoon at 5,3`, typhoon(5, 3, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(2, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom6401(1, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, wins(shamanHealsPriestess(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, typhoon at 6,3, voidmonk@8,0 attacks warrior@6,1, voidmonk@8,0 attacks warrior@6,1, shaman@0,2 heals priestess@0,4",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`typhoon at 6,3`, typhoon(6, 3, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(2, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom6401(1, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, wins(shamanHealsPriestess(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals priestess@0,4, voidmonk@8,0 moves to 6,0, voidmonk@8,0 moves to 4,0, shaman@0,2 heals axethrower@2,2, shaman@0,2 heals axethrower@0,0",
    acts: [
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(4, 0)],
      [`${VOIDMONK} moves to 6,0`, voidmonkMovesTo60(3, 0, "8,0")],
      [`${VOIDMONK} moves to 4,0`, voidmonkMovesTo40(2, 0, "6,0")],
      [`${SHAMAN} heals ${AXETHROWER_22}`, shamanHealsAxethrowerFrom720(1, 0)],
      [
        `${SHAMAN} heals ${AXETHROWER_00}`,
        wins(shamanHealsAxethrowerFrom6402(0, 0)),
      ],
    ],
    ending: ENDING_3,
    rack: ["typhoon", null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals priestess@0,4, typhoon at 2,2, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2, shaman@0,2 heals axethrower@0,0",
    acts: [
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(4, 0)],
      [`typhoon at 2,2`, typhoon(2, 3, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(2, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        voidmonkAttacksWarriorFrom8005(1, 0),
      ],
      [
        `${SHAMAN} heals ${AXETHROWER_00}`,
        wins(shamanHealsAxethrowerFrom6401(0, 0)),
      ],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals priestess@0,4, typhoon at 4,0, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2, shaman@0,2 heals axethrower@0,0",
    acts: [
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(4, 0)],
      [`typhoon at 4,0`, typhoon(4, 3, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(2, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        voidmonkAttacksWarriorFrom8005(1, 0),
      ],
      [
        `${SHAMAN} heals ${AXETHROWER_00}`,
        wins(shamanHealsAxethrowerFrom6401(0, 0)),
      ],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals priestess@0,4, typhoon at 8,2, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2, shaman@0,2 heals axethrower@0,0",
    acts: [
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(4, 0)],
      [`typhoon at 8,2`, typhoon(8, 3, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(2, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        voidmonkAttacksWarriorFrom8006(1, 0),
      ],
      [
        `${SHAMAN} heals ${AXETHROWER_00}`,
        wins(shamanHealsAxethrowerFrom6401(0, 0)),
      ],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "typhoon at 3,3, voidmonk@8,0 attacks warrior@6,1, shaman@0,2 heals priestess@0,4, voidmonk@8,0 attacks warrior@6,1, shaman@0,2 heals axethrower@0,0",
    acts: [
      [`typhoon at 3,3`, typhoon(3, 4, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(3, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(2, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom6401(1, 0),
      ],
      [
        `${SHAMAN} heals ${AXETHROWER_00}`,
        wins(shamanHealsAxethrowerFrom6401(0, 0)),
      ],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "typhoon at 0,0, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2, shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4",
    acts: [
      [`typhoon at 0,0`, typhoon(0, 4, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(3, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        voidmonkAttacksWarriorFrom8005(2, 0),
      ],
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(1, 0)],
      [`${SHAMAN} heals ${PRIESTESS_04}`, wins(shamanHealsPriestess(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "typhoon at 4,0, voidmonk@8,0 attacks warrior@5,0, shaman@0,2 heals priestess@0,4, voidmonk@8,0 attacks warrior@6,1, shaman@0,2 heals axethrower@0,0",
    acts: [
      [`typhoon at 4,0`, typhoon(4, 4, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_50}`,
        voidmonkAttacksWarriorFrom8001(3, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(2, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8003(1, 0),
      ],
      [
        `${SHAMAN} heals ${AXETHROWER_00}`,
        wins(shamanHealsAxethrowerFrom6401(0, 0)),
      ],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "typhoon at 4,0, voidmonk@8,0 attacks warrior@6,1, voidmonk@8,0 attacks warrior@6,1, shaman@0,2 heals priestess@0,4, shaman@0,2 heals axethrower@0,0",
    acts: [
      [`typhoon at 4,0`, typhoon(4, 4, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(3, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom6401(2, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(1, 0)],
      [
        `${SHAMAN} heals ${AXETHROWER_00}`,
        wins(shamanHealsAxethrowerFrom6401(0, 0)),
      ],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "typhoon at 6,0, voidmonk@8,0 attacks warrior@6,1, voidmonk@8,0 attacks warrior@6,1, shaman@0,2 heals priestess@0,4, shaman@0,2 heals axethrower@0,0",
    acts: [
      [`typhoon at 6,0`, typhoon(6, 4, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(3, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom6401(2, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(1, 0)],
      [
        `${SHAMAN} heals ${AXETHROWER_00}`,
        wins(shamanHealsAxethrowerFrom6401(0, 0)),
      ],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "typhoon at 8,3, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2, shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4",
    acts: [
      [`typhoon at 8,3`, typhoon(8, 4, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(3, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        voidmonkAttacksWarriorFrom8006(2, 0),
      ],
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(1, 0)],
      [`${SHAMAN} heals ${PRIESTESS_04}`, wins(shamanHealsPriestess(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4, typhoon at 0,1, voidmonk@8,0 attacks warrior@6,1, voidmonk@8,0 attacks warrior@5,0",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(3, 0)],
      [`typhoon at 0,1`, typhoon(0, 2, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(1, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_50}`,
        wins(voidmonkAttacksWarriorFrom8009(0, 0)),
      ],
    ],
    ending: ENDING_4,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4, typhoon at 4,0, voidmonk@8,0 attacks warrior@5,0, voidmonk@8,0 attacks warrior@6,1",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(3, 0)],
      [`typhoon at 4,0`, typhoon(4, 2, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_50}`,
        voidmonkAttacksWarriorFrom8001(1, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        wins(voidmonkAttacksWarriorFrom8007(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4, typhoon at 4,3, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(3, 0)],
      [`typhoon at 4,3`, typhoon(4, 2, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(1, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        wins(voidmonkAttacksWarriorFrom8008(0, 0)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4, typhoon at 8,0, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(3, 0)],
      [`typhoon at 8,0`, typhoon(8, 2, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(1, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        wins(voidmonkAttacksWarriorFrom80010(0, 0)),
      ],
    ],
    ending: ENDING_5,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, typhoon at 5,1, voidmonk@8,0 attacks warrior@6,1, shaman@0,2 heals priestess@0,4, voidmonk@8,0 attacks warrior@5,0",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`typhoon at 5,1`, typhoon(5, 3, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(2, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(1, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_50}`,
        wins(voidmonkAttacksWarriorFrom8009(0, 0)),
      ],
    ],
    ending: ENDING_4,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, typhoon at 5,4, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2, shaman@0,2 heals priestess@0,4",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`typhoon at 5,4`, typhoon(5, 3, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(2, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        voidmonkAttacksWarriorFrom8005(1, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, wins(shamanHealsPriestess(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, typhoon at 6,4, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2, shaman@0,2 heals priestess@0,4",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`typhoon at 6,4`, typhoon(6, 3, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(2, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        voidmonkAttacksWarriorFrom8005(1, 0),
      ],
      [`${SHAMAN} heals ${PRIESTESS_04}`, wins(shamanHealsPriestess(0, 0))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals priestess@0,4, typhoon at 2,0, voidmonk@8,0 attacks warrior@5,0, voidmonk@8,0 attacks warrior@6,1, shaman@0,2 heals axethrower@0,0",
    acts: [
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(4, 0)],
      [`typhoon at 2,0`, typhoon(2, 3, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_50}`,
        voidmonkAttacksWarriorFrom8001(2, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8003(1, 0),
      ],
      [
        `${SHAMAN} heals ${AXETHROWER_00}`,
        wins(shamanHealsAxethrowerFrom6401(0, 0)),
      ],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4, typhoon at 0,2, voidmonk@8,0 attacks warrior@6,1, voidmonk@8,0 attacks warrior@6,1",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(3, 0)],
      [`typhoon at 0,2`, typhoon(0, 2, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(1, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        wins(voidmonkAttacksWarriorFrom6402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals axethrower@0,0, shaman@0,2 heals priestess@0,4, typhoon at 6,0, voidmonk@8,0 attacks warrior@6,1, voidmonk@8,0 attacks warrior@6,1",
    acts: [
      [`${SHAMAN} heals ${AXETHROWER_00}`, shamanHealsAxethrowerFrom6401(4, 0)],
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(3, 0)],
      [`typhoon at 6,0`, typhoon(6, 2, 0)],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        voidmonkAttacksWarriorFrom8002(1, 0),
      ],
      [
        `${VOIDMONK} attacks ${WARRIOR_61}`,
        wins(voidmonkAttacksWarriorFrom6402(0, 0)),
      ],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals priestess@0,4, typhoon at 6,0, voidmonk@8,0 moves to 7,2, voidmonk@8,0 attacks warrior@7,2, shaman@0,2 heals axethrower@0,0",
    acts: [
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(4, 0)],
      [`typhoon at 6,0`, typhoon(6, 3, 0)],
      [`${VOIDMONK} moves to 7,2`, voidmonkMovesTo72(2, 0, "8,0")],
      [
        `${VOIDMONK} attacks ${WARRIOR_72}`,
        voidmonkAttacksWarriorFrom8005(1, 0),
      ],
      [
        `${SHAMAN} heals ${AXETHROWER_00}`,
        wins(shamanHealsAxethrowerFrom6401(0, 0)),
      ],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
  {
    name: "shaman@0,2 heals priestess@0,4, voidmonk@8,0 moves to 7,0, voidmonk@8,0 moves to 4,0, shaman@0,2 heals axethrower@2,2, shaman@0,2 heals axethrower@0,0",
    acts: [
      [`${SHAMAN} heals ${PRIESTESS_04}`, shamanHealsPriestess(4, 0)],
      [`${VOIDMONK} moves to 7,0`, voidmonkMovesTo70(3, 0, "8,0")],
      [`${VOIDMONK} moves to 4,0`, voidmonkMovesTo40(2, 0, "7,0")],
      [`${SHAMAN} heals ${AXETHROWER_22}`, shamanHealsAxethrowerFrom720(1, 0)],
      [
        `${SHAMAN} heals ${AXETHROWER_00}`,
        wins(shamanHealsAxethrowerFrom6402(0, 0)),
      ],
    ],
    ending: ENDING_3,
    rack: ["typhoon", null, null, null, null, null],
    gaps: [
      ...cantCelebrate([CRYSTAL_32, CRYSTAL_51], "Cheer"),
      ...cantCelebrate([CRYSTAL_33, CRYSTAL_52], "Defeated"),
    ],
  },
];

describe("challenge508 Healing Waves", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge508",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_HEAL));
        deepEqual(board.units(), [
          standing(SHAMAN, 800, 800, "IdleFull"),
          standing(AXETHROWER_00, 640, 800, "Idle"),
          standing(PRIESTESS_04, 600, 800, "Idle"),
          standing(AXETHROWER_20, 720, 800, "Idle"),
          standing(AXETHROWER_22, 720, 800, "Idle"),
          standing(PRIESTESS_24, 600, 800, "Idle"),
          standing(IMPALER, 720, 800, "Idle"),
          standing(VOIDMONK, 680, 800, "Idle"),
          standing(WARRIOR_30, 800, 800, "IdleFull"),
          standing(WARRIOR_42, 800, 800, "IdleFull"),
          standing(WARRIOR_50, 800, 800, "IdleFull"),
          standing(WARRIOR_61, 800, 800, "IdleFull"),
          standing(WARRIOR_72, 800, 800, "IdleFull"),
          standing(WARRIOR_83, 800, 800, "IdleFull"),
          standing(WARRIOR_74, 800, 800, "IdleFull"),
          standing(CRYSTAL_32, 9000, 9000, "IdleFull"),
          standing(CRYSTAL_51, 9000, 9000, "IdleFull"),
          standing(CRYSTAL_33, 9000, 9000, "IdleFull"),
          standing(CRYSTAL_52, 9000, 9000, "IdleFull"),
        ]);
        deepEqual(board.game.rack, ["typhoon", null, null, null, null, null]);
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
      "challenge508",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [SHAMAN, "0,1"],
            [SHAMAN, "0,2"],
            [SHAMAN, "0,1"],
            [SHAMAN, "0,2"],
            [SHAMAN, "0,1"],
          ],
          "0,3",
        );
      },
      [],
    ));

  it("wins: the shaman's heal chains through the axe throwers, then the priestesses and the impaler, the typhoon sweeps the warriors to the void monk, and he leeches the rest back", () =>
    withBoard("challenge508", (board) => plays(board, MAIN), MAIN.gaps));

  it("the typhoon pushes the same from every square of a column, and the wheel takes it back", () =>
    withBoard("challenge508", async (board) => {
      await board.tapNote();
      for (const [columns, pushes] of TYPHOON_PUSHES) {
        for (const x of columns) {
          for (const y of [0, 1, 2, 3, 4]) {
            deepEqual(
              await board.act(`typhoon at ${x},${y}`),
              typhoon(x, 4, 0),
            );
            deepEqual(await board.wheel(), {
              ...step(4, {
                units: Object.fromEntries(
                  Object.entries(pushes).map(([unit, [from, to]]) => [
                    unit,
                    { at: [to, from] },
                  ]),
                ),
                sounds: [WHEEL],
              }),
              ap: [4, 5],
            });
            deepEqual(board.game.rack, [
              "typhoon",
              null,
              null,
              null,
              null,
              null,
            ]);
          }
        }
      }
    }));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge508", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
