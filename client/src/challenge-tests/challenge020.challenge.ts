// Meet the Dwarves 3/7, "Weakened Foes": an annihilator (the bazooka), an
// engineer, a gunner and a grenadier, with a scroll and a weapon on the
// dock, against a knight at 25% and four archers between 10% and 50%;
// knock out all five within 5 AP. See harness.ts for how the board is
// played and what each Step records, and expected.ts for what every
// challenge shares.
//
// The enemy stand close together, so everything here hits more than one
// of them. The grenadier's lob is 200 of magic, which none of them
// resists, on what it's thrown at, and half that on everyone beside it -
// x3 with the scroll (Detonation, a big attack under its name), x1.5 with
// the weapon. The gunner's shot is its 300 Power less a third, being
// ranged, on what it hits and everyone beside it. The bazooka's rocket
// blasts everyone beside what it hits for a fifth, and shoves them a tile
// away from it.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  DWARVES,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SCROLL_PICKED_UP,
  SCROLL_USED,
  SELECT,
  TEAM_KILL,
  downed,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const GRENADIER = "grenadier@2,0";
const GUNNER = "gunner@3,4";
const BAZOOKA = "bazooka@1,1";
const THROW = "sound/DWF_Grenadier_Attack_Throw_rev1.mp3";
/** Detonation, the scrolled lob, starts with a sound of its own. */
const DETONATION = "sound/DWF_Grenadier_BigAttackStart.mp3";
const EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
const SHOT = "sound/DWF_Gunner_Attack_Rifle_rev1.mp3";
/** Shrapnel Blast: a leap, then five shots - the gun alone each time, without the plain shot's voice. */
const BLAST_LEAP = "sound/DWF_Gunner_Jump.mp3";
const BLAST_SHOT = "sound/DWF_Gunner_Attack_Rifle_GunOnly.mp3";
const ARCHER_DEATH = "sound/Civ_Death_Archer_Element.mp3";
const KNIGHT_DEATH = "sound/Civ_Death_Knight_Element.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/** The five, in the board's order - the order a blast hits those around what it was aimed at. */
const ENEMIES = [
  "knight@5,2",
  "archer@5,3",
  "archer@5,1",
  "archer@4,3",
  "archer@6,0",
];
/** The player's four, all cheering the win. */
const TEAM = [BAZOOKA, "engineer@1,3", GUNNER, GRENADIER];

/** A unit hit, with its HP before and after. */
type Hit = [unit: string, from: number, to: number];
/** What a player does, and the Step it makes. */
type Act = [action: string, step: Step];

/** What a list of hits does to the units, and how many it knocks out. */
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
 * The grenadier's lob at `target`, landing `hits` - the target first, then
 * the rest of the blast in the board's order - with `ko` knocked out
 * before it. Each hit's number floats up as what it lost; everyone left
 * standing is at or under half health, so rests in IdleWeak. The sounds:
 * the throw, one damage sound for the whole blast, a punch for each
 * knockout, the explosion, then the death cries - the archers', then the
 * knight's, a moment further into its fall. Still `held` from its walk,
 * the grenadier goes without the pick-up.
 */
function lob(
  target: string,
  ap: number,
  ko: number,
  hits: Hit[],
  { held = false, big = false } = {},
): Act {
  const { units, knockedOut } = hitUnits(hits);
  const archers = knockedOut.filter((u) => u.startsWith("archer"));
  return [
    `${GRENADIER} attacks ${target}`,
    {
      ...step(ap, {
        units,
        clips: {
          [GRENADIER]: [
            ...(held ? [] : ["IdleActive" as AnimName]),
            big ? "AttackBig" : "Attack",
            "IdleFull",
          ],
          ...Object.fromEntries(
            hits.map(([unit, , to]) => [
              unit,
              to === 0
                ? FALLS
                : [big ? "DamagedMagicBig" : "DamagedMagic", "IdleWeak"],
            ]),
          ),
        },
        sounds: [
          ...(held ? [] : [SELECT, PONDER]),
          ...(big ? [DETONATION] : []),
          THROW,
          DAMAGE,
          ...knockedOut.map(() => KO_PUNCH),
          EXPLOSION,
          ...archers.map(() => ARCHER_DEATH),
          ...(knockedOut.includes("knight@5,2") ? [KNIGHT_DEATH] : []),
        ],
        flyouts: hits.map(([unit, from, to]) => `${from - to} over ${unit}`),
        banners: big ? [`Detonation! over ${GRENADIER}`] : [],
      }),
      koCount: [ko, ko + knockedOut.length],
    },
  ];
}

/**
 * The gunner's shot at `target`, landing `hits` in order: 200 plain, or,
 * scrolled (`big`), Shrapnel Blast's 600 - five shots, each a flinch, the
 * last a fall. The archers' cries follow the punches.
 */
function shot(
  target: string,
  ap: number,
  ko: number,
  hits: Hit[],
  big: boolean,
): Act {
  const { units, knockedOut } = hitUnits(hits);
  return [
    `${GUNNER} attacks ${target}`,
    {
      ...step(ap, {
        units,
        clips: {
          [GUNNER]: ["IdleActive", big ? "AttackBig" : "Attack", "IdleFull"],
          ...Object.fromEntries(
            hits.map(([unit, , to]) => [
              unit,
              to !== 0
                ? ["Damaged", "IdleWeak"]
                : big
                  ? [...Array<AnimName>(4).fill("Damaged"), ...FALLS]
                  : FALLS,
            ]),
          ),
        },
        sounds: [
          SELECT,
          PONDER,
          ...(big
            ? [
                BLAST_LEAP,
                ...Array<string[]>(5).fill([BLAST_SHOT, DAMAGE]).flat(),
              ]
            : [SHOT, DAMAGE]),
          ...knockedOut.map(() => KO_PUNCH),
          ...knockedOut.map(() => ARCHER_DEATH),
        ],
        flyouts: hits.map(([unit, from, to]) => `${from - to} over ${unit}`),
        banners: big ? [`Shrapnel Blast! over ${GUNNER}`] : [],
      }),
      koCount: [ko, ko + knockedOut.length],
    },
  ];
}

/** The scroll read onto `unit`: its Power x3 for its next attack. */
function scrollOn(unit: string, ap: number, ko: number): Act {
  return [
    `scroll on ${unit}`,
    {
      ...step(ap, {
        clips: { [unit]: ["UpgradeScroll", "IdleFull"] },
        sounds: [SCROLL_PICKED_UP, SCROLL_USED],
      }),
      koCount: [ko, ko],
    },
  ];
}

/** The weapon on the grenadier: its Power x1.5 from now on. */
function weaponOn(ap: number, ko: number): Act {
  return [
    `weapon on ${GRENADIER}`,
    {
      ...step(ap, {
        clips: { [GRENADIER]: ["UpgradeWeapon", "IdleFull"] },
        sounds: ["sound/Touch_Sword.mp3", "sound/Game_Equip_Sword.mp3"],
      }),
      koCount: [ko, ko],
    },
  ];
}

/**
 * `unit` walking to `to`, from `from` - where it started, unless given -
 * `held` if it walked last. 5,1 is where archer@5,1 lay when it's walked
 * onto: the walk stomps its body off the board.
 */
function walk(
  unit: string,
  to: string,
  ap: number,
  ko: number,
  from?: string,
  held = false,
): Act {
  const walked = moved(unit, to, ap, from, held);
  const stomps = to === "5,1";
  return [
    `${unit} moves to ${to}`,
    {
      ...walked,
      units: stomps
        ? { ...walked.units, "archer@5,1": { removed: true } }
        : walked.units,
      sounds: stomps
        ? [...walked.sounds, "sound/KO_Player_Stomp.mp3"]
        : walked.sounds,
      koCount: [ko, ko],
    },
  ];
}

/**
 * Still held from its walk, so no pick-up: the bazooka's rocket on the
 * knight three tiles off, 300 of magic for its 250, and 60 on the three
 * archers beside it, two of whom it shoves a tile away - archer@4,3's way
 * out is the gunner's tile, so it stays.
 */
function rocket(ap: number): Act {
  return [
    `${BAZOOKA} attacks knight@5,2`,
    {
      ...step(ap, {
        units: {
          "knight@5,2": { hp: [250, 0], knockedOut: true },
          "archer@5,3": { hp: [400, 340], at: ["5,3", "5,4"] },
          "archer@5,1": { hp: [200, 140], at: ["5,1", "5,0"] },
          "archer@4,3": { hp: [200, 140] },
        },
        clips: {
          [BAZOOKA]: ["Attack", "IdleFull"],
          "knight@5,2": FALLS,
          "archer@5,3": ["DamagedMagic", "IdleWeak"],
          "archer@5,1": ["DamagedMagic", "IdleWeak"],
          "archer@4,3": ["DamagedMagic", "IdleWeak"],
        },
        sounds: [
          "sound/DWF_Bazooka_Fire.mp3",
          DAMAGE,
          KO_PUNCH,
          EXPLOSION,
          KNIGHT_DEATH,
        ],
        flyouts: [
          "250 over knight@5,2",
          "60 over archer@5,3",
          "60 over archer@5,1",
          "60 over archer@4,3",
        ],
      }),
      koCount: [0, 1],
    },
  ];
}

/** After the rocket, the grenadier's plain lob at archer@5,1, now at 5,0, takes it and archer@6,0 beside it. */
function lobAfterRocket(ap: number, ko: number): Act {
  return lob("archer@5,1", ap, ko, [
    ["archer@5,1", 140, 0],
    ["archer@6,0", 80, 0],
  ]);
}

/** After the rocket, the scrolled gunner's Shrapnel Blast at either archer takes them both. */
function blastAfterRocket(target: string, ap: number, ko: number): Act {
  const hits: Hit[] = [
    ["archer@5,3", 340, 0],
    ["archer@4,3", 140, 0],
  ];
  return shot(
    target,
    ap,
    ko,
    target === "archer@5,3" ? hits : [hits[1]!, hits[0]!],
    true,
  );
}

// --- Plain lobs from where the enemy start, which many lines open with

const PLAIN_ON_51: Hit[] = [
  ["archer@5,1", 200, 0],
  ["knight@5,2", 250, 150],
  ["archer@6,0", 80, 0],
];
const PLAIN_ON_KNIGHT: Hit[] = [
  ["knight@5,2", 250, 50],
  ["archer@5,3", 400, 300],
  ["archer@5,1", 200, 100],
  ["archer@4,3", 200, 100],
];
const PLAIN_ON_53: Hit[] = [
  ["archer@5,3", 400, 200],
  ["knight@5,2", 250, 150],
  ["archer@4,3", 200, 100],
];

/** The dock at the end: what was left of the scroll and the weapon. */
const BOTH_LEFT = ["scroll", "weapon", null, null, null, null];
const WEAPON_LEFT = [null, "weapon", null, null, null, null];
const NONE_LEFT = [null, null, null, null, null, null];

/** A winning line: its acts in order, the last of which wins, and how the ending finds the dock and the enemy. */
interface Line {
  name: string;
  acts: Act[];
  rack: (string | null)[];
  /** Those still going down as the ending starts (see downed()): the archers the grenadier's winning lob knocks out. After a winning shot from the gunner everyone has landed, and the knight's fall is always over by then. */
  falling: string[];
  /** Stomped off the board on the way. */
  gone?: string[];
}

/** Plays `line`; its last act wins, with all four cheering, and the ending's card goes on to Outnumbered (022). */
async function plays(board: Board, line: Line): Promise<void> {
  await board.tapNote();
  for (const [i, [action, expected]] of line.acts.entries()) {
    deepEqual(
      await board.act(action),
      i === line.acts.length - 1 ? winning(expected, TEAM) : expected,
    );
  }
  deepEqual(board.game.rack, line.rack);
  const gone = line.gone ?? [];
  await endsInVictory(
    board,
    "challenge020",
    {
      ...Object.fromEntries(TEAM.map((unit) => [unit, "Cheer"])),
      ...downed(
        ENEMIES.filter((unit) => !gone.includes(unit)),
        line.falling,
      ),
    },
    NEXT_OR_BACK,
    nextBoard("challenge022", DWARVES),
  );
}

/** The scroll on the gunner, and the bazooka up to `to` to rocket the knight. */
function gunnerScrolled(to: string): Act[] {
  return [scrollOn(GUNNER, 4, 0), walk(BAZOOKA, to, 3, 0), rocket(2)];
}

const WIN: Line = {
  name: "wins: the scrolled gunner, the bazooka and the grenadier each take their share",
  acts: [
    ...gunnerScrolled("3,1"),
    blastAfterRocket("archer@5,3", 1, 1),
    lobAfterRocket(0, 3),
  ],
  rack: WEAPON_LEFT,
  falling: ["archer@5,1", "archer@6,0"],
};

const OTHER_WINS: Line[] = [
  // The scrolled gunner and the bazooka from either tile three from the
  // knight, then the gunner's Shrapnel Blast and the grenadier's lob in
  // either order. Aimed at either archer, the blast takes both. Blast
  // first, either aim makes the same position, so one line stands for
  // both: archer@5,3 from 3,1 (the win test), archer@4,3 from 2,2.
  {
    name: "the scrolled gunner, the bazooka from 2,2, Shrapnel Blast on archer@4,3, and the grenadier",
    acts: [
      ...gunnerScrolled("2,2"),
      blastAfterRocket("archer@4,3", 1, 1),
      lobAfterRocket(0, 3),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@5,1", "archer@6,0"],
  },
  ...["3,1", "2,2"].flatMap((to) =>
    ["archer@5,3", "archer@4,3"].map((target) => ({
      name: `the scrolled gunner, the bazooka from ${to}, the grenadier, and Shrapnel Blast on ${target}`,
      acts: [
        ...gunnerScrolled(to),
        lobAfterRocket(1, 1),
        blastAfterRocket(target, 0, 3),
      ],
      rack: WEAPON_LEFT,
      falling: [],
    })),
  ),
  // No scroll: the gunner's two plain shots, and the grenadier's lob after
  // them or between them. The first shot at either archer takes
  // archer@4,3's last 140 and leaves archer@5,3 on 140 for the second.
  ...["3,1", "2,2"].map((to) => ({
    name: `the bazooka from ${to}, two plain shots from the gunner, and the grenadier`,
    acts: [
      walk(BAZOOKA, to, 4, 0),
      rocket(3),
      shot(
        "archer@5,3",
        2,
        1,
        [
          ["archer@5,3", 340, 140],
          ["archer@4,3", 140, 0],
        ],
        false,
      ),
      shot("archer@5,3", 1, 2, [["archer@5,3", 140, 0]], false),
      lobAfterRocket(0, 3),
    ],
    rack: BOTH_LEFT,
    falling: ["archer@5,1", "archer@6,0"],
  })),
  {
    name: "the bazooka from 3,1, a plain shot at archer@4,3, the grenadier, and a plain shot",
    acts: [
      walk(BAZOOKA, "3,1", 4, 0),
      rocket(3),
      shot(
        "archer@4,3",
        2,
        1,
        [
          ["archer@4,3", 140, 0],
          ["archer@5,3", 340, 140],
        ],
        false,
      ),
      lobAfterRocket(1, 2),
      shot("archer@5,3", 0, 4, [["archer@5,3", 140, 0]], false),
    ],
    rack: BOTH_LEFT,
    falling: [],
  },
  {
    name: "the bazooka from 2,2, a plain shot at archer@5,3, the grenadier, and a plain shot",
    acts: [
      walk(BAZOOKA, "2,2", 4, 0),
      rocket(3),
      shot(
        "archer@5,3",
        2,
        1,
        [
          ["archer@5,3", 340, 140],
          ["archer@4,3", 140, 0],
        ],
        false,
      ),
      lobAfterRocket(1, 2),
      shot("archer@5,3", 0, 4, [["archer@5,3", 140, 0]], false),
    ],
    rack: BOTH_LEFT,
    falling: [],
  },

  // The grenadier alone, scrolled and armed: 900, and 450 around.
  {
    name: "the grenadier, scrolled and armed, walks to 4,0: Detonation on the knight, and a lob at archer@6,0",
    acts: [
      scrollOn(GRENADIER, 4, 0),
      weaponOn(3, 0),
      walk(GRENADIER, "4,0", 2, 0),
      lob(
        "knight@5,2",
        1,
        0,
        [
          ["knight@5,2", 250, 0],
          ["archer@5,3", 400, 0],
          ["archer@5,1", 200, 0],
          ["archer@4,3", 200, 0],
        ],
        { held: true, big: true },
      ),
      // The scroll's spent, the weapon isn't: 300.
      lob("archer@6,0", 0, 4, [["archer@6,0", 80, 0]]),
    ],
    rack: NONE_LEFT,
    falling: ["archer@6,0"],
  },
  ...["4,0", "3,1"].map((to) => ({
    name: `the grenadier, scrolled and armed, walks to ${to}: Detonation on archer@4,3, and a lob at archer@5,1`,
    acts: [
      scrollOn(GRENADIER, 4, 0),
      weaponOn(3, 0),
      walk(GRENADIER, to, 2, 0),
      lob(
        "archer@4,3",
        1,
        0,
        [
          ["archer@4,3", 200, 0],
          ["knight@5,2", 250, 0],
          ["archer@5,3", 400, 0],
        ],
        { held: true, big: true },
      ),
      lob("archer@5,1", 0, 3, [
        ["archer@5,1", 200, 0],
        ["archer@6,0", 80, 0],
      ]),
    ],
    rack: NONE_LEFT,
    falling: ["archer@5,1", "archer@6,0"],
  })),
  // Scrolled, unarmed: 600, and 300 around.
  ...[
    ["3,0", "3,2"],
    ["2,2", "4,2"],
  ].map(([via, to]) => ({
    name: `the grenadier, scrolled, walks by ${via} to ${to}: Detonation on archer@5,3, and a lob at archer@5,1`,
    acts: [
      scrollOn(GRENADIER, 4, 0),
      walk(GRENADIER, via!, 3, 0),
      walk(GRENADIER, to!, 2, 0, via, true),
      lob(
        "archer@5,3",
        1,
        0,
        [
          ["archer@5,3", 400, 0],
          ["knight@5,2", 250, 0],
          ["archer@4,3", 200, 0],
        ],
        { held: true, big: true },
      ),
      lob("archer@5,1", 0, 3, [
        ["archer@5,1", 200, 0],
        ["archer@6,0", 80, 0],
      ]),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@5,1", "archer@6,0"],
  })),
  // Armed first: 300, and 150 around; the scroll last, for 900 and 450.
  ...["4,0", "3,1"].flatMap((to) =>
    ["knight@5,2", "archer@4,3"].map((target) => ({
      name: `the grenadier, armed, walks to ${to} and lobs at archer@5,1, then Detonation on ${target === "knight@5,2" ? "the knight" : target}`,
      acts: [
        weaponOn(4, 0),
        walk(GRENADIER, to, 3, 0),
        lob(
          "archer@5,1",
          2,
          0,
          [
            ["archer@5,1", 200, 0],
            ["knight@5,2", 250, 100],
            ["archer@6,0", 80, 0],
          ],
          { held: true },
        ),
        scrollOn(GRENADIER, 1, 2),
        lob(
          target,
          0,
          2,
          target === "knight@5,2"
            ? [
                ["knight@5,2", 100, 0],
                ["archer@5,3", 400, 0],
                ["archer@4,3", 200, 0],
              ]
            : [
                ["archer@4,3", 200, 0],
                ["knight@5,2", 100, 0],
                ["archer@5,3", 400, 0],
              ],
          { big: true },
        ),
      ],
      rack: NONE_LEFT,
      falling: ["archer@5,3", "archer@4,3"],
    })),
  ),
  {
    name: "the grenadier, armed, walks to 4,0 and lobs at archer@6,0, then Detonation on the knight",
    acts: [
      weaponOn(4, 0),
      walk(GRENADIER, "4,0", 3, 0),
      lob(
        "archer@6,0",
        2,
        0,
        [
          ["archer@6,0", 80, 0],
          ["archer@5,1", 200, 50],
        ],
        { held: true },
      ),
      scrollOn(GRENADIER, 1, 1),
      lob(
        "knight@5,2",
        0,
        1,
        [
          ["knight@5,2", 250, 0],
          ["archer@5,3", 400, 0],
          ["archer@5,1", 50, 0],
          ["archer@4,3", 200, 0],
        ],
        { big: true },
      ),
    ],
    rack: NONE_LEFT,
    falling: ["archer@5,3", "archer@5,1", "archer@4,3"],
  },

  // A plain lob at archer@5,1 first, then the scroll, a second walk, and
  // Detonation on archer@5,3.
  ...[
    ["3,0", "5,0"],
    ["2,1", "4,1"],
    ["3,0", "3,2"],
    ["2,1", "2,3"],
    ["4,0", "5,1"],
    ["4,0", "4,2"],
    ["3,1", "3,3"],
  ].map(([via, to]) => ({
    name: `the grenadier walks to ${via} and lobs at archer@5,1, then, scrolled, to ${to} for Detonation on archer@5,3`,
    acts: [
      walk(GRENADIER, via!, 4, 0),
      lob("archer@5,1", 3, 0, PLAIN_ON_51, { held: true }),
      scrollOn(GRENADIER, 2, 2),
      walk(GRENADIER, to!, 1, 2, via),
      lob(
        "archer@5,3",
        0,
        2,
        [
          ["archer@5,3", 400, 0],
          ["knight@5,2", 150, 0],
          ["archer@4,3", 200, 0],
        ],
        { held: true, big: true },
      ),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@5,3", "archer@4,3"],
    gone: to === "5,1" ? ["archer@5,1"] : [],
  })),
  // The same without the scroll: two plain lobs at archer@5,3.
  ...[
    ["3,0", "5,0"],
    ["3,0", "4,1"],
    ["2,1", "2,3"],
    ["4,0", "5,1"],
    ["4,0", "4,2"],
    ["3,1", "3,3"],
  ].map(([via, to]) => ({
    name: `the grenadier walks to ${via} and lobs at archer@5,1, then to ${to} for two lobs at archer@5,3`,
    acts: [
      walk(GRENADIER, via!, 4, 0),
      lob("archer@5,1", 3, 0, PLAIN_ON_51, { held: true }),
      walk(GRENADIER, to!, 2, 2, via),
      lob(
        "archer@5,3",
        1,
        2,
        [
          ["archer@5,3", 400, 200],
          ["knight@5,2", 150, 50],
          ["archer@4,3", 200, 100],
        ],
        { held: true },
      ),
      lob("archer@5,3", 0, 2, [
        ["archer@5,3", 200, 0],
        ["knight@5,2", 50, 0],
        ["archer@4,3", 100, 0],
      ]),
    ],
    rack: BOTH_LEFT,
    falling: ["archer@5,3", "archer@4,3"],
    gone: to === "5,1" ? ["archer@5,1"] : [],
  })),
  // Three plain lobs from a tile two from archer@5,3.
  {
    name: "the grenadier walks by 3,0 to 3,2 and lobs at archer@5,3, archer@5,1 and archer@5,3",
    acts: [
      walk(GRENADIER, "3,0", 4, 0),
      walk(GRENADIER, "3,2", 3, 0, "3,0", true),
      lob("archer@5,3", 2, 0, PLAIN_ON_53, { held: true }),
      lob("archer@5,1", 1, 0, [
        ["archer@5,1", 200, 0],
        ["knight@5,2", 150, 50],
        ["archer@6,0", 80, 0],
      ]),
      lob("archer@5,3", 0, 2, [
        ["archer@5,3", 200, 0],
        ["knight@5,2", 50, 0],
        ["archer@4,3", 100, 0],
      ]),
    ],
    rack: BOTH_LEFT,
    falling: ["archer@5,3", "archer@4,3"],
  },
  ...[
    ["3,0", "3,2"],
    ["4,0", "4,2"],
  ].map(([via, to]) => ({
    name: `the grenadier walks by ${via} to ${to} and lobs at archer@5,3 twice, then archer@5,1`,
    acts: [
      walk(GRENADIER, via!, 4, 0),
      walk(GRENADIER, to!, 3, 0, via, true),
      lob("archer@5,3", 2, 0, PLAIN_ON_53, { held: true }),
      lob("archer@5,3", 1, 0, [
        ["archer@5,3", 200, 0],
        ["knight@5,2", 150, 50],
        ["archer@4,3", 100, 0],
      ]),
      lob("archer@5,1", 0, 2, [
        ["archer@5,1", 200, 0],
        ["knight@5,2", 50, 0],
        ["archer@6,0", 80, 0],
      ]),
    ],
    rack: BOTH_LEFT,
    falling: ["archer@5,1", "archer@6,0"],
  })),

  // A plain lob at the knight first: every one of them left on 100 or
  // less but archer@5,3, on 300.
  {
    name: "the grenadier walks to 4,0 and lobs at the knight, then Detonation on it, and a lob at archer@6,0",
    acts: [
      walk(GRENADIER, "4,0", 4, 0),
      lob("knight@5,2", 3, 0, PLAIN_ON_KNIGHT, { held: true }),
      scrollOn(GRENADIER, 2, 0),
      lob(
        "knight@5,2",
        1,
        0,
        [
          ["knight@5,2", 50, 0],
          ["archer@5,3", 300, 0],
          ["archer@5,1", 100, 0],
          ["archer@4,3", 100, 0],
        ],
        { big: true },
      ),
      lob("archer@6,0", 0, 4, [["archer@6,0", 80, 0]]),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@6,0"],
  },
  // Before its last lob, the same position as the line above, reached by
  // a first lob at archer@4,3 instead of the knight: the Detonation finds
  // the knight on 150, not 50, and archer@5,1 untouched.
  {
    name: "the grenadier walks to 4,0 and lobs at archer@4,3, then Detonation on the knight, and a lob at archer@6,0",
    acts: [
      walk(GRENADIER, "4,0", 4, 0),
      lob(
        "archer@4,3",
        3,
        0,
        [
          ["archer@4,3", 200, 0],
          ["knight@5,2", 250, 150],
          ["archer@5,3", 400, 300],
        ],
        { held: true },
      ),
      scrollOn(GRENADIER, 2, 1),
      lob(
        "knight@5,2",
        1,
        1,
        [
          ["knight@5,2", 150, 0],
          ["archer@5,3", 300, 0],
          ["archer@5,1", 200, 0],
        ],
        { big: true },
      ),
      lob("archer@6,0", 0, 4, [["archer@6,0", 80, 0]]),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@6,0"],
  },
  ...[
    ["4,0", "archer@5,1"],
    ["4,0", "archer@6,0"],
    ["3,1", "archer@5,1"],
  ].map(([to, last]) => ({
    name: `the grenadier walks to ${to} and lobs at the knight, then Detonation on archer@4,3, and a lob at ${last}`,
    acts: [
      walk(GRENADIER, to!, 4, 0),
      lob("knight@5,2", 3, 0, PLAIN_ON_KNIGHT, { held: true }),
      scrollOn(GRENADIER, 2, 0),
      lob(
        "archer@4,3",
        1,
        0,
        [
          ["archer@4,3", 100, 0],
          ["knight@5,2", 50, 0],
          ["archer@5,3", 300, 0],
        ],
        { big: true },
      ),
      lob(
        last!,
        0,
        3,
        last === "archer@5,1"
          ? [
              ["archer@5,1", 100, 0],
              ["archer@6,0", 80, 0],
            ]
          : [
              ["archer@6,0", 80, 0],
              ["archer@5,1", 100, 0],
            ],
      ),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@5,1", "archer@6,0"],
  })),
  {
    name: "the grenadier walks to 4,0 and lobs at the knight and archer@5,1, then Detonation on archer@4,3",
    acts: [
      walk(GRENADIER, "4,0", 4, 0),
      lob("knight@5,2", 3, 0, PLAIN_ON_KNIGHT, { held: true }),
      lob("archer@5,1", 2, 0, [
        ["archer@5,1", 100, 0],
        ["knight@5,2", 50, 0],
        ["archer@6,0", 80, 0],
      ]),
      scrollOn(GRENADIER, 1, 3),
      lob(
        "archer@4,3",
        0,
        3,
        [
          ["archer@4,3", 100, 0],
          ["archer@5,3", 300, 0],
        ],
        { big: true },
      ),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@5,3", "archer@4,3"],
  },
  {
    name: "the grenadier walks to 4,0 and lobs at the knight and archer@6,0, then Detonation on archer@4,3",
    acts: [
      walk(GRENADIER, "4,0", 4, 0),
      lob("knight@5,2", 3, 0, PLAIN_ON_KNIGHT, { held: true }),
      lob("archer@6,0", 2, 0, [
        ["archer@6,0", 80, 0],
        ["archer@5,1", 100, 0],
      ]),
      scrollOn(GRENADIER, 1, 2),
      lob(
        "archer@4,3",
        0,
        2,
        [
          ["archer@4,3", 100, 0],
          ["knight@5,2", 50, 0],
          ["archer@5,3", 300, 0],
        ],
        { big: true },
      ),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@5,3", "archer@4,3"],
  },
  {
    name: "the grenadier walks to 4,0 and lobs at archer@6,0 and the knight, then Detonation on the knight",
    acts: [
      walk(GRENADIER, "4,0", 4, 0),
      lob(
        "archer@6,0",
        3,
        0,
        [
          ["archer@6,0", 80, 0],
          ["archer@5,1", 200, 100],
        ],
        { held: true },
      ),
      lob("knight@5,2", 2, 1, [
        ["knight@5,2", 250, 50],
        ["archer@5,3", 400, 300],
        ["archer@5,1", 100, 0],
        ["archer@4,3", 200, 100],
      ]),
      scrollOn(GRENADIER, 1, 2),
      lob(
        "knight@5,2",
        0,
        2,
        [
          ["knight@5,2", 50, 0],
          ["archer@5,3", 300, 0],
          ["archer@4,3", 100, 0],
        ],
        { big: true },
      ),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@5,3", "archer@4,3"],
  },

  // A plain lob first, then the scroll and the weapon both: 900 and 450.
  ...["4,0", "3,1"].flatMap((to) =>
    ["knight@5,2", "archer@4,3"].map((target) => ({
      name: `the grenadier walks to ${to} and lobs at archer@5,1, then, scrolled and armed, Detonation on ${target === "knight@5,2" ? "the knight" : target}`,
      acts: [
        walk(GRENADIER, to, 4, 0),
        lob("archer@5,1", 3, 0, PLAIN_ON_51, { held: true }),
        scrollOn(GRENADIER, 2, 2),
        weaponOn(1, 2),
        lob(
          target,
          0,
          2,
          target === "knight@5,2"
            ? [
                ["knight@5,2", 150, 0],
                ["archer@5,3", 400, 0],
                ["archer@4,3", 200, 0],
              ]
            : [
                ["archer@4,3", 200, 0],
                ["knight@5,2", 150, 0],
                ["archer@5,3", 400, 0],
              ],
          { big: true },
        ),
      ],
      rack: NONE_LEFT,
      falling: ["archer@5,3", "archer@4,3"],
    })),
  ),
  {
    name: "the grenadier walks to 4,0 and lobs at archer@6,0, then, scrolled and armed, Detonation on the knight",
    acts: [
      walk(GRENADIER, "4,0", 4, 0),
      lob(
        "archer@6,0",
        3,
        0,
        [
          ["archer@6,0", 80, 0],
          ["archer@5,1", 200, 100],
        ],
        { held: true },
      ),
      scrollOn(GRENADIER, 2, 1),
      weaponOn(1, 1),
      lob(
        "knight@5,2",
        0,
        1,
        [
          ["knight@5,2", 250, 0],
          ["archer@5,3", 400, 0],
          ["archer@5,1", 100, 0],
          ["archer@4,3", 200, 0],
        ],
        { big: true },
      ),
    ],
    rack: NONE_LEFT,
    falling: ["archer@5,3", "archer@5,1", "archer@4,3"],
  },

  // Two plain lobs, then the scroll for Detonation on the knight.
  ...["4,0", "3,1"].map((to) => ({
    name: `the grenadier walks to ${to} and lobs at archer@5,1 and archer@4,3, then Detonation on the knight`,
    acts: [
      walk(GRENADIER, to, 4, 0),
      lob("archer@5,1", 3, 0, PLAIN_ON_51, { held: true }),
      lob("archer@4,3", 2, 2, [
        ["archer@4,3", 200, 0],
        ["knight@5,2", 150, 50],
        ["archer@5,3", 400, 300],
      ]),
      scrollOn(GRENADIER, 1, 3),
      lob(
        "knight@5,2",
        0,
        3,
        [
          ["knight@5,2", 50, 0],
          ["archer@5,3", 300, 0],
        ],
        { big: true },
      ),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@5,3"],
  })),
  {
    name: "the grenadier walks to 4,0 and lobs at archer@4,3 and archer@6,0, then Detonation on the knight",
    acts: [
      walk(GRENADIER, "4,0", 4, 0),
      lob(
        "archer@4,3",
        3,
        0,
        [
          ["archer@4,3", 200, 0],
          ["knight@5,2", 250, 150],
          ["archer@5,3", 400, 300],
        ],
        { held: true },
      ),
      lob("archer@6,0", 2, 1, [
        ["archer@6,0", 80, 0],
        ["archer@5,1", 200, 100],
      ]),
      scrollOn(GRENADIER, 1, 2),
      lob(
        "knight@5,2",
        0,
        2,
        [
          ["knight@5,2", 150, 0],
          ["archer@5,3", 300, 0],
          ["archer@5,1", 100, 0],
        ],
        { big: true },
      ),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@5,3", "archer@5,1"],
  },
  {
    name: "the grenadier walks to 3,1 and lobs at archer@5,1 and the knight, then Detonation on archer@4,3",
    acts: [
      walk(GRENADIER, "3,1", 4, 0),
      lob("archer@5,1", 3, 0, PLAIN_ON_51, { held: true }),
      lob("knight@5,2", 2, 2, [
        ["knight@5,2", 150, 0],
        ["archer@5,3", 400, 300],
        ["archer@4,3", 200, 100],
      ]),
      scrollOn(GRENADIER, 1, 3),
      lob(
        "archer@4,3",
        0,
        3,
        [
          ["archer@4,3", 100, 0],
          ["archer@5,3", 300, 0],
        ],
        { big: true },
      ),
    ],
    rack: WEAPON_LEFT,
    falling: ["archer@5,3", "archer@4,3"],
  },
];

describe("challenge020 Weakened Foes", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge020", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing(BAZOOKA, 650, 650, "IdleFull"),
        standing("engineer@1,3", 800, 800, "IdleFull"),
        standing(GUNNER, 800, 800, "IdleFull"),
        standing(GRENADIER, 800, 800, "IdleFull"),
        // healthFraction 0.25, 0.5, 0.25, 0.25 and 0.1: all at or below
        // half health, IdleWeak.
        standing("knight@5,2", 250, 1000, "IdleWeak"),
        standing("archer@5,3", 400, 800, "IdleWeak"),
        standing("archer@5,1", 200, 800, "IdleWeak"),
        standing("archer@4,3", 200, 800, "IdleWeak"),
        standing("archer@6,0", 80, 800, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, BOTH_LEFT);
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
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge020", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          [BAZOOKA, "0,1"],
          ["engineer@1,3", "0,3"],
          [GRENADIER, "1,0"],
          [GUNNER, "2,4"],
          [GUNNER, "1,4"],
        ],
        "2,3",
      );
    }));

  it(WIN.name, () => withBoard("challenge020", (board) => plays(board, WIN)));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge020", (board) => plays(board, line)),
      );
    }
  });
});
