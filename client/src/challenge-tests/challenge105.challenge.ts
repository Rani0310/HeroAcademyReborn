// Meet Team Fortress 5/7, "Line Them Up": a scout, two medics, a heavy and
// a demoman, with a sniper and a jarate on the dock, against six wizards
// in a row, all at or under a third of their health; knock out all six
// within 5 AP. See harness.ts for how the board is played and what each
// Step records, and expected.ts for what every challenge shares.
//
// The heavy's minigun hits the wizard aimed at and the two beside it, and
// each attack he makes in a row hits 50 harder (re/README.md "The TF2
// heavy's spin-up"). His second is a big attack, Cry More, once the medic
// has linked to him (re/README.md "The TF2 medic's link"), and a third
// would be anyway. Five action points aren't enough for the six, but every
// body walked onto wins one back (re/README.md "The TF2 stomp's action
// point"): the wins knock out the first few, walk the scout, the demoman
// or the heavy himself onto the bodies down the row, and finish the rest -
// the demoman's grenades splash the wizard beside the one they're thrown
// at. The dock is never needed.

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
  TEAM_KILL,
  TF2,
  TF2_SOUNDS_MISSING,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const SCOUT = "tf2a-scout@1,2";
/** The medic that links to the heavy. */
const MEDIC = "tf2a-medic@2,4";
const OTHER_MEDIC = "tf2a-medic@2,0";
const HEAVY = "tf2a-heavy@4,4";
const DEMOMAN = "tf2a-demoman@4,0";
const W3 = "wizard@3,2";
const W4 = "wizard@4,2";
const W5 = "wizard@5,2";
const W6 = "wizard@6,2";
const W7 = "wizard@7,2";
const W8 = "wizard@8,2";
/** The player's five, all cheering the win. */
const TEAM = [SCOUT, MEDIC, OTHER_MEDIC, HEAVY, DEMOMAN];
/** The wizards, in the board's order. */
const WIZARDS = [W3, W4, W5, W6, W7, W8];
const WIZARD_FALLS = "sound/Civ_Death_Wizard_Element.mp3";

/** A unit hit, with its HP before and after. */
type Hit = [unit: string, from: number, to: number];
/** What a player does, and the Step it makes. */
type Act = [action: string, step: Step];

/** What a list of hits does to the units, and who it knocks out. */
function hitUnits(hits: Hit[]): { units: Step["units"]; knockedOut: string[] } {
  const units: Step["units"] = {};
  for (const [unit, from, to] of hits) {
    units[unit] =
      to === 0 ? { hp: [from, to], knockedOut: true } : { hp: [from, to] };
  }
  const knockedOut = hits.filter(([, , to]) => to === 0).map(([unit]) => unit);
  return { units, knockedOut };
}

/**
 * The heavy's minigun at `target`, landing `hits` - the target's first,
 * then the wizards beside it, each taking the same. His 100 Power,
 * physical, which the wizards have no Defense against; +50 for each attack
 * he's made right before it, x1.5 linked, x2 from beside the target. His
 * plain Attack lands two hits and Cry More, a big attack (`big`, at 160
 * and over), three: each wizard flinches at all but the last, and falls
 * or flinches at that. Each hit has its damage sound.
 */
function minigun(
  target: string,
  hits: Hit[],
  ap: number,
  ko: number,
  big = false,
): Act {
  const { units, knockedOut } = hitUnits(hits);
  const n = big ? 3 : 2;
  return [
    `${HEAVY} attacks ${target}`,
    {
      ...step(ap, {
        units,
        clips: {
          [HEAVY]: ["IdleActive", big ? "AttackBig" : "Attack", "IdleFull"],
          ...Object.fromEntries(
            hits.map(([unit, , to]): [string, AnimName[]] => [
              unit,
              to === 0
                ? [
                    ...Array<AnimName>(n - 1).fill("Damaged"),
                    "KnockedOut",
                    "KnockedOutIdle",
                  ]
                : [...Array<AnimName>(n).fill("Damaged"), "IdleWeak"],
            ]),
          ),
        },
        sounds: [
          SELECT,
          PONDER,
          big
            ? "sound/TF2_Heavy_Attack_Special.mp3"
            : "sound/TF2_Heavy_Attack_Main.mp3",
          ...Array<string>(n).fill(DAMAGE),
          ...knockedOut.map(() => KO_PUNCH),
          ...knockedOut.map(() => WIZARD_FALLS),
        ],
        flyouts: hits.map(([unit, from, to]) => `${from - to} over ${unit}`),
        banners: big ? [`Cry More! over ${HEAVY}`] : [],
      }),
      koCount: [ko, ko + knockedOut.length],
    },
  ];
}

/**
 * The demoman's grenade at `target`, landing `hits` - the target's
 * first, then those beside it. 200 Power, magic, less the wizards' 10
 * Resist: 180; half that splashes on the wizards beside it, 90.
 */
function grenade(target: string, hits: Hit[], ap: number, ko: number): Act {
  const { units, knockedOut } = hitUnits(hits);
  return [
    `${DEMOMAN} attacks ${target}`,
    {
      ...step(ap, {
        units,
        clips: {
          [DEMOMAN]: ["IdleActive", "Attack", "IdleFull"],
          ...Object.fromEntries(
            hits.map(([unit, , to]): [string, AnimName[]] => [
              unit,
              to === 0
                ? ["KnockedOut", "KnockedOutIdle"]
                : ["DamagedMagic", "IdleWeak"],
            ]),
          ),
        },
        sounds: [
          SELECT,
          PONDER,
          "sound/TF2_Demoman_Attack_Main.mp3",
          DAMAGE,
          ...knockedOut.map(() => KO_PUNCH),
          "sound/DWF_Bazooka_Explosion.mp3",
          ...knockedOut.map(() => WIZARD_FALLS),
        ],
        flyouts: hits.map(([unit, from, to]) => `${from - to} over ${unit}`),
      }),
      koCount: [ko, ko + knockedOut.length],
    },
  ];
}

/**
 * The medic links to the heavy, at full health: the ubercharge, his Power
 * x1.5, and nothing healed. He plays the buff's UpgradeScroll.
 */
function links(ap: number, ko: number): Act {
  return [
    `${MEDIC} heals ${HEAVY}`,
    {
      ...step(ap, {
        clips: {
          [MEDIC]: ["IdleActive", "Ability", "IdleFull"],
          [HEAVY]: ["UpgradeScroll", "IdleFull"],
        },
        sounds: [
          SELECT,
          PONDER,
          "sound/TF2_Ubercharge.mp3",
          "sound/TF2_Medic_Heal.mp3",
        ],
      }),
      koCount: [ko, ko],
    },
  ];
}

/** `unit` walking from `from` to `to`, an empty square. */
function walks(
  unit: string,
  to: string,
  from: string,
  ap: number,
  ko: number,
): Act {
  return [
    `${unit} moves to ${to}`,
    { ...moved(unit, to, ap, from), koCount: [ko, ko] },
  ];
}

/**
 * `unit` walking from `from` onto `body`, lying at `to`: the walk costs
 * its action point, and stomping the body wins it straight back.
 */
function stomps(
  unit: string,
  to: string,
  from: string,
  body: string,
  ap: number,
  ko: number,
): Act {
  const walked = moved(unit, to, ap, from);
  return [
    `${unit} moves to ${to}`,
    {
      ...walked,
      ap: [ap, ap],
      koCount: [ko, ko],
      units: { ...walked.units, [body]: { removed: true } },
      sounds: [...walked.sounds, "sound/KO_Player_Stomp.mp3"],
    },
  ];
}

/** A winning line: its acts in order, the last of which wins. */
interface Line {
  name: string;
  acts: Act[];
  /** Those still going down as the ending starts (see downed() in expected.ts). */
  falling: string[];
  /**
   * The win sting comes inside the winning step - the board's still
   * busy 1.5s into the ending (see winning() in expected.ts).
   */
  stingHeard?: boolean;
}

/**
 * Plays `line`; its last act wins, with all five cheering over the
 * wizards not stomped off the board, and the ending's card goes on to
 * Stabbing Time (106). The dock is as it started.
 */
async function plays(board: Board, line: Line): Promise<void> {
  await board.tapNote();
  const gone = new Set<string>();
  for (const [i, [action, expected]] of line.acts.entries()) {
    for (const [unit, change] of Object.entries(expected.units)) {
      if (change.removed) gone.add(unit);
    }
    deepEqual(
      await board.act(action),
      i === line.acts.length - 1
        ? winning(expected, TEAM, line.stingHeard)
        : expected,
    );
  }
  deepEqual(board.game.rack, [
    "tf2a-sniper",
    "tf2-jarate",
    null,
    null,
    null,
    null,
  ]);
  await endsInVictory(
    board,
    "challenge105",
    {
      ...Object.fromEntries(TEAM.map((unit) => [unit, "Cheer"])),
      ...Object.fromEntries(
        WIZARDS.filter((unit) => !gone.has(unit)).map((unit) => [
          unit,
          line.falling.includes(unit) ? "KnockedOut" : "KnockedOutIdle",
        ]),
      ),
    },
    NEXT_OR_BACK,
    nextBoard("challenge106", TF2),
  );
}

/**
 * The win test's line, the one re/README.md tells: the linked heavy's
 * shot at the third wizard splashes the second and the fourth, his Cry
 * More at the second knocks out the first three, the demoman walks onto
 * two of the bodies for nothing, and from 5,2 lobs at the last two.
 */
const LINE_THEM_UP: Line = {
  name: "wins: the medic links the heavy, whose second shot, Cry More, knocks out the first three, and the demoman walks onto two of the bodies and lobs at the last two",
  acts: [
    links(4, 0),
    minigun(
      W5,
      [
        [W5, 200, 50],
        [W4, 280, 130],
        [W6, 200, 50],
      ],
      3,
      0,
    ),
    minigun(
      W4,
      [
        [W4, 130, 0],
        [W3, 200, 0],
        [W5, 50, 0],
      ],
      2,
      0,
      true,
    ),
    stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
    stomps(DEMOMAN, "5,2", "4,2", W5, 2, 3),
    grenade(
      W7,
      [
        [W7, 200, 20],
        [W6, 50, 0],
        [W8, 200, 110],
      ],
      1,
      3,
    ),
    grenade(
      W8,
      [
        [W8, 110, 0],
        [W7, 20, 0],
      ],
      0,
      4,
    ),
  ],
  falling: [W7, W8],
};

// Every other way to win the search found (see the top of expected.ts):
// one line for each position the winning blow is struck from, and each
// blow from there.
const OTHER_WINS: Line[] = [
  // The medic links the heavy first, and his second shot is Cry More.
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the scout walks onto the body at 5,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(SCOUT, "5,2", "3,2", W5, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the scout walks onto the body at 6,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(SCOUT, "6,2", "3,2", W6, 1, 4),
      stomps(DEMOMAN, "5,2", "4,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "5,2", "4,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 5,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "5,2", "4,2", W5, 1, 4),
      stomps(DEMOMAN, "6,2", "5,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      stomps(DEMOMAN, "5,2", "6,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@7,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 3),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        3,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W6, 50, 0],
          [W8, 20, 0],
        ],
        0,
        3,
      ),
    ],
    falling: [W6, W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 5,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(SCOUT, "5,2", "1,2", W5, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "5,2", "4,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 5,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "5,2", "4,2", W5, 1, 4),
      stomps(DEMOMAN, "6,2", "5,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 3,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "3,2", "4,2", W3, 1, 4),
      stomps(DEMOMAN, "5,2", "3,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 3,2, the demoman walks onto the body at 5,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "3,2", "4,2", W3, 1, 4),
      stomps(DEMOMAN, "5,2", "3,2", W5, 1, 4),
      stomps(DEMOMAN, "6,2", "5,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      stomps(DEMOMAN, "5,2", "6,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, the scout walks onto the body at 3,2, then the demoman lobs at wizard@7,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 3),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        3,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 1, 3),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W6, 50, 0],
          [W8, 20, 0],
        ],
        0,
        3,
      ),
    ],
    falling: [W6, W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 3),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        3,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W6, 50, 0],
          [W8, 20, 0],
        ],
        0,
        3,
      ),
    ],
    falling: [W6, W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 3,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@7,2, then the demoman lobs at wizard@8,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      stomps(DEMOMAN, "3,2", "4,2", W3, 2, 3),
      stomps(DEMOMAN, "5,2", "3,2", W5, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the medic links the heavy, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 3,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      links(4, 0),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 280, 130],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 130, 0],
          [W3, 200, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      stomps(DEMOMAN, "3,2", "4,2", W3, 2, 3),
      stomps(DEMOMAN, "5,2", "3,2", W5, 2, 3),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        3,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W6, 50, 0],
          [W8, 20, 0],
        ],
        0,
        3,
      ),
    ],
    falling: [W6, W7, W8],
  },
  // Unlinked, the heavy's third shot in a row is Cry More: 100, 150, then
  // 200.
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the scout walks onto the body at 3,2, the scout walks onto the body at 5,2, the heavy walks onto the body at 4,2, the heavy walks onto the body at 6,2, the heavy shoots wizard@7,2, the heavy walks onto the body at 7,2, then the heavy shoots wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(SCOUT, "5,2", "3,2", W5, 2, 4),
      stomps(HEAVY, "4,2", "4,4", W4, 2, 4),
      stomps(HEAVY, "6,2", "4,2", W6, 2, 4),
      minigun(W7, [[W7, 200, 0]], 1, 4),
      stomps(HEAVY, "7,2", "6,2", W7, 1, 5),
      minigun(W8, [[W8, 200, 0]], 0, 5),
    ],
    falling: [W8],
    stingHeard: true,
  },
  {
    name: "the heavy shoots wizard@5,2 twice, the heavy shoots wizard@3,2, the scout walks onto the body at 3,2, the scout walks onto the body at 5,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W5,
        [
          [W5, 200, 100],
          [W4, 280, 180],
          [W6, 200, 100],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 100, 0],
          [W4, 180, 30],
          [W6, 100, 0],
        ],
        3,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 200, 0],
          [W4, 30, 0],
        ],
        2,
        2,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(SCOUT, "5,2", "3,2", W5, 2, 4),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@4,2, the heavy shoots wizard@5,2, the heavy shoots wizard@3,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the scout walks onto the body at 6,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W4,
        [
          [W4, 280, 180],
          [W3, 200, 100],
          [W5, 200, 100],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 100, 0],
          [W4, 180, 30],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 30, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(SCOUT, "6,2", "3,2", W6, 1, 4),
      stomps(DEMOMAN, "5,2", "4,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2, the heavy shoots wizard@4,2, the heavy shoots wizard@5,2, the scout walks onto the body at 3,2, the scout walks onto the body at 6,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@7,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 180, 30],
          [W3, 100, 0],
          [W5, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 50, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(SCOUT, "6,2", "3,2", W6, 2, 4),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@4,2, the heavy shoots wizard@3,2, the heavy shoots wizard@5,2, the scout walks onto the body at 3,2, the scout walks onto the body at 6,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W4,
        [
          [W4, 280, 180],
          [W3, 200, 100],
          [W5, 200, 100],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 100, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(SCOUT, "6,2", "3,2", W6, 2, 4),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 4),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W8, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@5,2 twice, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the heavy walks onto the body at 4,2, the heavy walks onto the body at 5,2, the heavy walks onto the body at 6,2, the heavy shoots wizard@7,2, the heavy walks onto the body at 7,2, then the heavy shoots wizard@8,2",
    acts: [
      minigun(
        W5,
        [
          [W5, 200, 100],
          [W4, 280, 180],
          [W6, 200, 100],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 100, 0],
          [W4, 180, 30],
          [W6, 100, 0],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 30, 0],
          [W3, 200, 0],
        ],
        2,
        2,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(HEAVY, "4,2", "4,4", W4, 2, 4),
      stomps(HEAVY, "5,2", "4,2", W5, 2, 4),
      stomps(HEAVY, "6,2", "5,2", W6, 2, 4),
      minigun(W7, [[W7, 200, 0]], 1, 4),
      stomps(HEAVY, "7,2", "6,2", W7, 1, 5),
      minigun(W8, [[W8, 200, 0]], 0, 5),
    ],
    falling: [W8],
    stingHeard: true,
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the scout walks onto the body at 3,2, the heavy walks onto the body at 4,2, the heavy walks onto the body at 6,2, the heavy shoots wizard@7,2, the heavy walks onto the body at 7,2, then the heavy shoots wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(HEAVY, "4,2", "4,4", W4, 2, 4),
      stomps(HEAVY, "6,2", "4,2", W6, 2, 4),
      minigun(W7, [[W7, 200, 0]], 1, 4),
      stomps(HEAVY, "7,2", "6,2", W7, 1, 5),
      minigun(W8, [[W8, 200, 0]], 0, 5),
    ],
    falling: [W8],
    stingHeard: true,
  },
  {
    name: "the demoman lobs at wizard@3,2, the heavy shoots wizard@4,2, the heavy shoots wizard@5,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      grenade(
        W3,
        [
          [W3, 200, 20],
          [W4, 280, 190],
        ],
        4,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 190, 90],
          [W3, 20, 0],
          [W5, 200, 100],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 100, 0],
          [W4, 90, 0],
          [W6, 200, 50],
        ],
        2,
        1,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "5,2", "4,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 5,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 180, 30],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 30, 0],
          [W3, 100, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "5,2", "4,2", W5, 1, 4),
      stomps(DEMOMAN, "6,2", "5,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@4,2, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W4,
        [
          [W4, 280, 180],
          [W3, 200, 100],
          [W5, 200, 100],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 100, 0],
          [W4, 180, 30],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 30, 0],
          [W3, 100, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@4,2, the heavy shoots wizard@5,2, the demoman lobs at wizard@3,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W4,
        [
          [W4, 280, 180],
          [W3, 200, 100],
          [W5, 200, 100],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 100, 0],
          [W4, 180, 30],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      grenade(
        W3,
        [
          [W3, 100, 0],
          [W4, 30, 0],
        ],
        2,
        1,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      stomps(DEMOMAN, "5,2", "6,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@7,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, the scout walks onto the body at 6,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 4),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        4,
      ),
      stomps(SCOUT, "6,2", "3,2", W6, 1, 4),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W8, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 4),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W8, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 6,2, the demoman lobs at wizard@8,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "6,2", "4,2", W6, 2, 4),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        4,
      ),
      stomps(DEMOMAN, "5,2", "6,2", W5, 1, 4),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W8, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 6,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@7,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "6,2", "4,2", W6, 2, 4),
      stomps(DEMOMAN, "5,2", "6,2", W5, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 6,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 4),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "6,2", "4,2", W6, 2, 4),
      stomps(DEMOMAN, "5,2", "6,2", W5, 2, 4),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W8, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the scout walks onto the body at 5,2, the heavy walks onto the body at 4,2, the heavy walks onto the body at 6,2, the heavy shoots wizard@7,2, the heavy walks onto the body at 7,2, then the heavy shoots wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(SCOUT, "5,2", "1,2", W5, 2, 4),
      stomps(HEAVY, "4,2", "4,4", W4, 2, 4),
      stomps(HEAVY, "6,2", "4,2", W6, 2, 4),
      minigun(W7, [[W7, 200, 0]], 1, 4),
      stomps(HEAVY, "7,2", "6,2", W7, 1, 5),
      minigun(W8, [[W8, 200, 0]], 0, 5),
    ],
    falling: [W8],
    stingHeard: true,
  },
  {
    name: "the heavy shoots wizard@4,2, the heavy shoots wizard@5,2, the scout walks onto the body at 5,2, the heavy shoots wizard@3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W4,
        [
          [W4, 280, 180],
          [W3, 200, 100],
          [W5, 200, 100],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 100, 0],
          [W4, 180, 30],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      stomps(SCOUT, "5,2", "1,2", W5, 3, 1),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 30, 0],
        ],
        2,
        1,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the heavy walks onto the body at 4,2, the heavy walks onto the body at 5,2, the heavy walks onto the body at 6,2, the heavy shoots wizard@7,2, the heavy walks onto the body at 7,2, then the heavy shoots wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(HEAVY, "4,2", "4,4", W4, 2, 4),
      stomps(HEAVY, "5,2", "4,2", W5, 2, 4),
      stomps(HEAVY, "6,2", "5,2", W6, 2, 4),
      minigun(W7, [[W7, 200, 0]], 1, 4),
      stomps(HEAVY, "7,2", "6,2", W7, 1, 5),
      minigun(W8, [[W8, 200, 0]], 0, 5),
    ],
    falling: [W8],
    stingHeard: true,
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the heavy walks onto the body at 4,2, the heavy walks onto the body at 3,2, the heavy walks onto the body at 5,2, the heavy walks onto the body at 6,2, the heavy shoots wizard@7,2, the heavy walks onto the body at 7,2, then the heavy shoots wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(HEAVY, "4,2", "4,4", W4, 2, 4),
      stomps(HEAVY, "3,2", "4,2", W3, 2, 4),
      stomps(HEAVY, "5,2", "3,2", W5, 2, 4),
      stomps(HEAVY, "6,2", "5,2", W6, 2, 4),
      minigun(W7, [[W7, 200, 0]], 1, 4),
      stomps(HEAVY, "7,2", "6,2", W7, 1, 5),
      minigun(W8, [[W8, 200, 0]], 0, 5),
    ],
    falling: [W8],
    stingHeard: true,
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the heavy walks onto the body at 4,2, the heavy walks onto the body at 6,2, the heavy shoots wizard@7,2, the heavy walks onto the body at 7,2, then the heavy shoots wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(HEAVY, "4,2", "4,4", W4, 2, 4),
      stomps(HEAVY, "6,2", "4,2", W6, 2, 4),
      minigun(W7, [[W7, 200, 0]], 1, 4),
      stomps(HEAVY, "7,2", "6,2", W7, 1, 5),
      minigun(W8, [[W8, 200, 0]], 0, 5),
    ],
    falling: [W8],
    stingHeard: true,
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      stomps(DEMOMAN, "5,2", "4,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 5,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      stomps(DEMOMAN, "5,2", "4,2", W5, 1, 4),
      stomps(DEMOMAN, "6,2", "5,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 3,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      stomps(DEMOMAN, "3,2", "4,2", W3, 1, 4),
      stomps(DEMOMAN, "5,2", "3,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 3,2, the demoman walks onto the body at 5,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      stomps(DEMOMAN, "3,2", "4,2", W3, 1, 4),
      stomps(DEMOMAN, "5,2", "3,2", W5, 1, 4),
      stomps(DEMOMAN, "6,2", "5,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      stomps(DEMOMAN, "5,2", "6,2", W5, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@7,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, the scout walks onto the body at 3,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 4),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        4,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 1, 4),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W8, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 4),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W8, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 3,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@7,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "3,2", "4,2", W3, 2, 4),
      stomps(DEMOMAN, "5,2", "3,2", W5, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 3,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "3,2", "4,2", W3, 2, 4),
      stomps(DEMOMAN, "5,2", "3,2", W5, 2, 4),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W8, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 6,2, the demoman lobs at wizard@8,2, the demoman walks onto the body at 5,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "6,2", "4,2", W6, 2, 4),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        4,
      ),
      stomps(DEMOMAN, "5,2", "6,2", W5, 1, 4),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W8, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 6,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@7,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "6,2", "4,2", W6, 2, 4),
      stomps(DEMOMAN, "5,2", "6,2", W5, 2, 4),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W8, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2 twice, the heavy shoots wizard@5,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 6,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W3,
        [
          [W3, 100, 0],
          [W4, 180, 30],
        ],
        3,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 0],
          [W4, 30, 0],
          [W6, 200, 0],
        ],
        2,
        1,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 4),
      stomps(DEMOMAN, "6,2", "4,2", W6, 2, 4),
      stomps(DEMOMAN, "5,2", "6,2", W5, 2, 4),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        4,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W8, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 180, 30],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 30, 0],
          [W3, 100, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 3),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        3,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W6, 50, 0],
          [W8, 20, 0],
        ],
        0,
        3,
      ),
    ],
    falling: [W6, W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, the scout walks onto the body at 3,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 180, 30],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 30, 0],
          [W3, 100, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 3),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        3,
      ),
      stomps(SCOUT, "3,2", "1,2", W3, 1, 3),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W6, 50, 0],
          [W8, 20, 0],
        ],
        0,
        3,
      ),
    ],
    falling: [W6, W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 180, 30],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 30, 0],
          [W3, 100, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      stomps(DEMOMAN, "5,2", "4,2", W5, 2, 3),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        3,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W6, 50, 0],
          [W8, 20, 0],
        ],
        0,
        3,
      ),
    ],
    falling: [W6, W7, W8],
  },
  {
    name: "the heavy shoots wizard@3,2, the heavy shoots wizard@5,2, the heavy shoots wizard@4,2, the demoman walks onto the body at 4,2, the demoman walks onto the body at 3,2, the demoman walks onto the body at 5,2, the demoman lobs at wizard@8,2, then the demoman lobs at wizard@7,2",
    acts: [
      minigun(
        W3,
        [
          [W3, 200, 100],
          [W4, 280, 180],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 200, 50],
          [W4, 180, 30],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      minigun(
        W4,
        [
          [W4, 30, 0],
          [W3, 100, 0],
          [W5, 50, 0],
        ],
        2,
        0,
        true,
      ),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      stomps(DEMOMAN, "3,2", "4,2", W3, 2, 3),
      stomps(DEMOMAN, "5,2", "3,2", W5, 2, 3),
      grenade(
        W8,
        [
          [W8, 200, 20],
          [W7, 200, 110],
        ],
        1,
        3,
      ),
      grenade(
        W7,
        [
          [W7, 110, 0],
          [W6, 50, 0],
          [W8, 20, 0],
        ],
        0,
        3,
      ),
    ],
    falling: [W6, W7, W8],
  },
  {
    name: "the heavy shoots wizard@4,2, the heavy shoots wizard@5,2, the scout walks onto the body at 5,2, the heavy shoots wizard@4,2, the scout walks onto the body at 3,2, the demoman walks onto the body at 4,2, the demoman lobs at wizard@7,2, the demoman walks onto the body at 6,2, then the demoman lobs at wizard@8,2",
    acts: [
      minigun(
        W4,
        [
          [W4, 280, 180],
          [W3, 200, 100],
          [W5, 200, 100],
        ],
        4,
        0,
      ),
      minigun(
        W5,
        [
          [W5, 100, 0],
          [W4, 180, 30],
          [W6, 200, 50],
        ],
        3,
        0,
      ),
      stomps(SCOUT, "5,2", "1,2", W5, 3, 1),
      minigun(
        W4,
        [
          [W4, 30, 0],
          [W3, 100, 0],
        ],
        2,
        1,
      ),
      stomps(SCOUT, "3,2", "5,2", W3, 2, 3),
      stomps(DEMOMAN, "4,2", "4,0", W4, 2, 3),
      grenade(
        W7,
        [
          [W7, 200, 20],
          [W6, 50, 0],
          [W8, 200, 110],
        ],
        1,
        3,
      ),
      stomps(DEMOMAN, "6,2", "4,2", W6, 1, 4),
      grenade(
        W8,
        [
          [W8, 110, 0],
          [W7, 20, 0],
        ],
        0,
        4,
      ),
    ],
    falling: [W7, W8],
  },
];

describe("challenge105 Line Them Up", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge105",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(SCOUT, 650, 650, "IdleFull"),
          standing(MEDIC, 800, 800, "IdleFull"),
          standing(OTHER_MEDIC, 800, 800, "IdleFull"),
          standing(HEAVY, 1100, 1100, "IdleFull"),
          standing(DEMOMAN, 800, 800, "IdleFull"),
          // healthFraction 0.25, and 0.35 for the second: under half
          // health, so IdleWeak.
          standing(W3, 200, 800, "IdleWeak"),
          standing(W4, 280, 800, "IdleWeak"),
          standing(W5, 200, 800, "IdleWeak"),
          standing(W6, 200, 800, "IdleWeak"),
          standing(W7, 200, 800, "IdleWeak"),
          standing(W8, 200, 800, "IdleWeak"),
        ]);
        deepEqual(board.game.rack, [
          "tf2a-sniper",
          "tf2-jarate",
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
        // The script's win condition isn't armed until the note goes.
        equal(board.game.engine.activeSection, null);

        const tapped = await board.tapNote();
        equal(tapped.note, null);
        deepEqual(tapped.sounds, []);
        equal(board.game.engine.activeSection, "GoWin");
      },
      TF2_SOUNDS_MISSING,
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge105",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [OTHER_MEDIC, "1,0"],
            [OTHER_MEDIC, "0,0"],
            [MEDIC, "1,4"],
            [MEDIC, "0,4"],
            [SCOUT, "1,1"],
          ],
          "1,3",
        );
      },
      TF2_SOUNDS_MISSING,
    ));

  it(LINE_THEM_UP.name, () =>
    withBoard(
      "challenge105",
      (board) => plays(board, LINE_THEM_UP),
      TF2_SOUNDS_MISSING,
    ),
  );

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard(
          "challenge105",
          (board) => plays(board, line),
          TF2_SOUNDS_MISSING,
        ),
      );
    }
  });
});
