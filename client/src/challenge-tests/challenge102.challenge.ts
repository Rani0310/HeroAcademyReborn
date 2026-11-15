// Meet Team Fortress 3/7, "Skirmish": a heavy, a soldier, a pyro and an
// engineer, with a jarate on the dock, against a void monk and a priestess
// at 75% and an impaler at 25%; knock out all three within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every challenge shares.
//
// The void monk's 20 Resist and 600 HP are out of reach of anything but
// the jarate (re/README.md "Damage formula": its -175 makes magic hit it
// 2.55 times as hard), and every win puts it on him. Then the soldier's
// rockets and the pyro's flames (re/README.md "The TF2 pyro's pierce")
// take the three - the flame burning two at once along a row or a column -
// and walking onto the bodies wins back the action points that takes
// (re/README.md "The TF2 stomp's action point").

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

const HEAVY = "tf2a-heavy@2,4";
const SOLDIER = "tf2a-soldier@2,2";
const PYRO = "tf2a-pyro@3,1";
const ENGINEER = "tf2a-engineer@4,0";
const MONK = "voidmonk@6,2";
const IMPALER = "impaler@4,3";
const PRIESTESS = "priestess@4,2";
/** The player's four, all cheering the win. */
const TEAM = [HEAVY, SOLDIER, PYRO, ENGINEER];
/** The enemy, in the board's order. */
const ENEMIES = [MONK, IMPALER, PRIESTESS];
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const FLAME = "sound/TF2_Pyro_MainAttack.mp3";
/**
 * Each enemy's cry as it falls. Several falling at once cry in the order
 * their KnockedOut clips come to it: the impaler's and the priestess's at
 * 0.27s, the impaler first, as it comes first on the board, and the void
 * monk's at 0.31s.
 */
const CRIES: [string, string][] = [
  [IMPALER, "sound/DE-Impaler_Death.mp3"],
  [PRIESTESS, "sound/DE-Heretic_Death.mp3"],
  [MONK, "sound/DE-VoidMonk_Death.mp3"],
];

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

/** The cries of `knockedOut`, in the order they come (see CRIES). */
function criesOf(knockedOut: string[]): string[] {
  return CRIES.filter(([unit]) => knockedOut.includes(unit)).map(
    ([, cry]) => cry,
  );
}

/**
 * The jarate on the void monk: Defense and Resist -175 until it's next
 * hurt, which leaves it at -155 Resist. It plays the item's EquipAnim,
 * DamagedUpgrade, damage sound and all.
 */
function jarate(ap: number, ko: number): Act {
  return [
    `tf2-jarate on ${MONK}`,
    {
      ...step(ap, {
        clips: { [MONK]: ["DamagedUpgrade", "Idle"] },
        sounds: [
          "sound/TF2_Jarate_Pickup.mp3",
          "sound/TF2_Jarate_Deploy.mp3",
          DAMAGE,
        ],
      }),
      koCount: [ko, ko],
    },
  ];
}

/**
 * The soldier's rocket at `target`, taking it from `hp[0]` to `hp[1]`:
 * 300 Power, magic, which the impaler and the priestess have no Resist
 * against - all of the impaler's 200 - and which the jarred void monk
 * takes 2.55 times over, 765, more than its 600. Its knockback sends the
 * target a square on, to `to`, knocked out or not. From beside the
 * impaler (`melee`) it's a blow rather than a rocket (AttackMelee), and
 * the soldier's knockback is ranged only (rangedOnlyKnockback): the
 * impaler falls where it stands, `to` null.
 */
function rocket(
  target: string,
  hp: [number, number],
  to: string | null,
  ap: number,
  ko: number,
  melee = false,
): Act {
  const falls = hp[1] === 0;
  return [
    `${SOLDIER} attacks ${target}`,
    {
      ...step(ap, {
        units: {
          [target]: {
            ...hitUnits([[target, ...hp]]).units[target],
            ...(to === null ? {} : { at: [target.split("@")[1]!, to] }),
          },
        },
        clips: {
          [SOLDIER]: [
            "IdleActive",
            melee ? "AttackMelee" : "Attack",
            "IdleFull",
          ],
          [target]: falls ? FALLS : ["DamagedMagic", "IdleWeak"],
        },
        sounds: [
          SELECT,
          PONDER,
          ...(melee ? [] : ["sound/DWF_Bazooka_Fire.mp3"]),
          "sound/TF2_Soldier_Fire_Main.mp3",
          DAMAGE,
          ...(falls ? [KO_PUNCH] : []),
          ...(melee ? [] : ["sound/DWF_Bazooka_Explosion.mp3"]),
          ...criesOf(falls ? [target] : []),
        ],
        flyouts: [`${hp[0] - hp[1]} over ${target}`],
      }),
      koCount: [ko, falls ? ko + 1 : ko],
    },
  ];
}

/**
 * The pyro's flame at `target`, landing `hits` - the target's first. Aimed
 * along its row or column it burns everyone in it to the end of its reach,
 * two squares; aimed anywhere else, the target alone. 300 Power, magic:
 * all of the impaler's 200, half the priestess, and on the jarred void
 * monk 765.
 */
function flame(target: string, hits: Hit[], ap: number, ko: number): Act {
  const { units, knockedOut } = hitUnits(hits);
  return [
    `${PYRO} attacks ${target}`,
    {
      ...step(ap, {
        units,
        clips: {
          [PYRO]: ["IdleActive", "Attack", "IdleFull"],
          ...Object.fromEntries(
            hits.map(([unit, , to]) => [
              unit,
              to === 0 ? FALLS : ["DamagedMagic", "IdleWeak"],
            ]),
          ),
        },
        sounds: [
          SELECT,
          PONDER,
          FLAME,
          DAMAGE,
          ...knockedOut.map(() => KO_PUNCH),
          ...criesOf(knockedOut),
        ],
        flyouts: hits.map(([unit, from, to]) => `${from - to} over ${unit}`),
      }),
      koCount: [ko, ko + knockedOut.length],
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
  falling?: string[];
}

/** Plays `line`; its last act wins, with all four cheering, and the ending's card goes on to Get Him! (104). */
async function plays(board: Board, line: Line): Promise<void> {
  await board.tapNote();
  const gone = new Set<string>();
  for (const [i, [action, expected]] of line.acts.entries()) {
    for (const [unit, change] of Object.entries(expected.units)) {
      if (change.removed) gone.add(unit);
    }
    deepEqual(
      await board.act(action),
      i === line.acts.length - 1 ? winning(expected, TEAM) : expected,
    );
  }
  // The jarate's always been used.
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge102",
    {
      ...Object.fromEntries(TEAM.map((unit) => [unit, "Cheer"])),
      ...Object.fromEntries(
        ENEMIES.filter((unit) => !gone.has(unit)).map((unit) => [
          unit,
          line.falling?.includes(unit) ? "KnockedOut" : "KnockedOutIdle",
        ]),
      ),
    },
    NEXT_OR_BACK,
    nextBoard("challenge104", TF2),
  );
}

/**
 * The win test's line, the one re/README.md tells: the soldier knocks the
 * priestess back into the void monk's row, the pyro steps in behind her,
 * and, the jarate on the monk, its flame takes them both; the soldier's
 * rocket finishes the impaler.
 */
const SKIRMISH: Line = {
  name: "wins: the soldier knocks the priestess back into the void monk's row, the pyro steps in behind her, the jarate goes on the monk, the pyro's flame takes them both, and the soldier shoots the impaler",
  acts: [
    rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
    walks(PYRO, "4,2", "3,1", 3, 0),
    jarate(2, 0),
    flame(
      MONK,
      [
        [MONK, 600, 0],
        [PRIESTESS, 300, 0],
      ],
      1,
      0,
    ),
    rocket(IMPALER, [200, 0], "5,4", 0, 2),
  ],
};

// Every other way to win the search found (see the top of expected.ts):
// one line for each position the winning blow is struck from, and each
// blow from there.
const OTHER_WINS: Line[] = [
  {
    name: "the soldier shoots the impaler, the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, then the pyro flames the void monk",
    acts: [
      rocket(IMPALER, [200, 0], "5,4", 4, 0),
      rocket(PRIESTESS, [600, 300], "5,2", 3, 1),
      walks(PYRO, "4,2", "3,1", 2, 1),
      jarate(1, 1),
      flame(
        MONK,
        [
          [MONK, 600, 0],
          [PRIESTESS, 300, 0],
        ],
        0,
        1,
      ),
    ],
  },
  {
    name: "the soldier shoots the impaler, the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, then the pyro flames the priestess",
    acts: [
      rocket(IMPALER, [200, 0], "5,4", 4, 0),
      rocket(PRIESTESS, [600, 300], "5,2", 3, 1),
      walks(PYRO, "4,2", "3,1", 2, 1),
      jarate(1, 1),
      flame(
        PRIESTESS,
        [
          [PRIESTESS, 300, 0],
          [MONK, 600, 0],
        ],
        0,
        1,
      ),
    ],
  },
  {
    name: "the soldier shoots the impaler, the pyro flames the priestess twice, the soldier walks onto the priestess's body at 4,2, jarate on the void monk, then the soldier shoots the void monk",
    acts: [
      rocket(IMPALER, [200, 0], "5,4", 4, 0),
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 3, 1),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 2, 1),
      stomps(SOLDIER, "4,2", "2,2", PRIESTESS, 2, 2),
      jarate(1, 2),
      rocket(MONK, [600, 0], "7,2", 0, 2),
    ],
  },
  {
    name: "the soldier shoots the impaler, the pyro flames the priestess twice, the pyro walks onto the priestess's body at 4,2, jarate on the void monk, then the pyro flames the void monk",
    acts: [
      rocket(IMPALER, [200, 0], "5,4", 4, 0),
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 3, 1),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 2, 1),
      stomps(PYRO, "4,2", "3,1", PRIESTESS, 2, 2),
      jarate(1, 2),
      flame(MONK, [[MONK, 600, 0]], 0, 2),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, the pyro flames the impaler, jarate on the void monk, then the pyro flames the void monk",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      flame(IMPALER, [[IMPALER, 200, 0]], 2, 0),
      jarate(1, 1),
      flame(
        MONK,
        [
          [MONK, 600, 0],
          [PRIESTESS, 300, 0],
        ],
        0,
        1,
      ),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, the pyro flames the impaler, jarate on the void monk, then the pyro flames the priestess",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      flame(IMPALER, [[IMPALER, 200, 0]], 2, 0),
      jarate(1, 1),
      flame(
        PRIESTESS,
        [
          [PRIESTESS, 300, 0],
          [MONK, 600, 0],
        ],
        0,
        1,
      ),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, the soldier shoots the impaler, then the pyro flames the void monk",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      jarate(2, 0),
      rocket(IMPALER, [200, 0], "5,4", 1, 0),
      flame(
        MONK,
        [
          [MONK, 600, 0],
          [PRIESTESS, 300, 0],
        ],
        0,
        1,
      ),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, the soldier shoots the impaler, then the pyro flames the priestess",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      jarate(2, 0),
      rocket(IMPALER, [200, 0], "5,4", 1, 0),
      flame(
        PRIESTESS,
        [
          [PRIESTESS, 300, 0],
          [MONK, 600, 0],
        ],
        0,
        1,
      ),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, the pyro flames the priestess, then the pyro flames the impaler",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      jarate(2, 0),
      flame(
        PRIESTESS,
        [
          [PRIESTESS, 300, 0],
          [MONK, 600, 0],
        ],
        1,
        0,
      ),
      flame(IMPALER, [[IMPALER, 200, 0]], 0, 2),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, the pyro flames the void monk, the pyro walks onto the priestess's body at 5,2, then the soldier shoots the impaler",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      jarate(2, 0),
      flame(
        MONK,
        [
          [MONK, 600, 0],
          [PRIESTESS, 300, 0],
        ],
        1,
        0,
      ),
      stomps(PYRO, "5,2", "4,2", PRIESTESS, 1, 2),
      rocket(IMPALER, [200, 0], "5,4", 0, 2),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, the pyro flames the void monk, the pyro walks onto the priestess's body at 5,2, then the pyro flames the impaler",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      jarate(2, 0),
      flame(
        MONK,
        [
          [MONK, 600, 0],
          [PRIESTESS, 300, 0],
        ],
        1,
        0,
      ),
      stomps(PYRO, "5,2", "4,2", PRIESTESS, 1, 2),
      flame(IMPALER, [[IMPALER, 200, 0]], 0, 2),
    ],
  },
  {
    name: "the pyro flames the priestess twice, the pyro walks onto the priestess's body at 4,2, jarate on the void monk, the pyro flames the void monk, the pyro walks onto the void monk's body at 6,2, then the soldier shoots the impaler",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 3, 0),
      stomps(PYRO, "4,2", "3,1", PRIESTESS, 3, 1),
      jarate(2, 1),
      flame(MONK, [[MONK, 600, 0]], 1, 1),
      stomps(PYRO, "6,2", "4,2", MONK, 1, 2),
      rocket(IMPALER, [200, 0], "5,4", 0, 2),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, the pyro flames the void monk, the pyro walks onto the void monk's body at 6,2, then the soldier shoots the impaler",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      jarate(2, 0),
      flame(
        MONK,
        [
          [MONK, 600, 0],
          [PRIESTESS, 300, 0],
        ],
        1,
        0,
      ),
      stomps(PYRO, "6,2", "4,2", MONK, 1, 2),
      rocket(IMPALER, [200, 0], "5,4", 0, 2),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, the pyro flames the void monk, the pyro walks onto the void monk's body at 6,2, the pyro walks onto the priestess's body at 5,2, then the soldier shoots the impaler",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      jarate(2, 0),
      flame(
        MONK,
        [
          [MONK, 600, 0],
          [PRIESTESS, 300, 0],
        ],
        1,
        0,
      ),
      stomps(PYRO, "6,2", "4,2", MONK, 1, 2),
      stomps(PYRO, "5,2", "6,2", PRIESTESS, 1, 2),
      rocket(IMPALER, [200, 0], "5,4", 0, 2),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, the pyro flames the void monk, the pyro walks onto the void monk's body at 6,2, the pyro walks onto the priestess's body at 5,2, then the pyro flames the impaler",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      jarate(2, 0),
      flame(
        MONK,
        [
          [MONK, 600, 0],
          [PRIESTESS, 300, 0],
        ],
        1,
        0,
      ),
      stomps(PYRO, "6,2", "4,2", MONK, 1, 2),
      stomps(PYRO, "5,2", "6,2", PRIESTESS, 1, 2),
      flame(IMPALER, [[IMPALER, 200, 0]], 0, 2),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, the pyro flames the impaler, then the pyro flames the void monk",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      jarate(2, 0),
      flame(IMPALER, [[IMPALER, 200, 0]], 1, 0),
      flame(
        MONK,
        [
          [MONK, 600, 0],
          [PRIESTESS, 300, 0],
        ],
        0,
        1,
      ),
    ],
  },
  {
    name: "the soldier shoots the priestess, the pyro walks to 4,2, jarate on the void monk, the pyro flames the impaler, then the pyro flames the priestess",
    acts: [
      rocket(PRIESTESS, [600, 300], "5,2", 4, 0),
      walks(PYRO, "4,2", "3,1", 3, 0),
      jarate(2, 0),
      flame(IMPALER, [[IMPALER, 200, 0]], 1, 0),
      flame(
        PRIESTESS,
        [
          [PRIESTESS, 300, 0],
          [MONK, 600, 0],
        ],
        0,
        1,
      ),
    ],
  },
  {
    name: "the pyro flames the priestess twice, the soldier walks onto the priestess's body at 4,2, the soldier shoots the impaler, the soldier walks onto the impaler's body at 4,3, jarate on the void monk, then the soldier shoots the void monk",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 3, 0),
      stomps(SOLDIER, "4,2", "2,2", PRIESTESS, 3, 1),
      rocket(IMPALER, [200, 0], null, 2, 1, true),
      stomps(SOLDIER, "4,3", "4,2", IMPALER, 2, 2),
      jarate(1, 2),
      rocket(MONK, [600, 0], "7,1", 0, 2),
    ],
  },
  {
    name: "the pyro flames the priestess twice, the soldier walks onto the priestess's body at 4,2, the soldier shoots the impaler, jarate on the void monk, then the soldier shoots the void monk",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 3, 0),
      stomps(SOLDIER, "4,2", "2,2", PRIESTESS, 3, 1),
      rocket(IMPALER, [200, 0], null, 2, 1, true),
      jarate(1, 2),
      rocket(MONK, [600, 0], "7,2", 0, 2),
    ],
  },
  {
    name: "the pyro flames the priestess twice, the soldier walks onto the priestess's body at 4,2, jarate on the void monk, the soldier shoots the void monk, then the soldier shoots the impaler",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 3, 0),
      stomps(SOLDIER, "4,2", "2,2", PRIESTESS, 3, 1),
      jarate(2, 1),
      rocket(MONK, [600, 0], "7,2", 1, 1),
      rocket(IMPALER, [200, 0], null, 0, 2, true),
    ],
    falling: [IMPALER],
  },
  {
    name: "the pyro flames the priestess twice, the soldier walks onto the priestess's body at 4,2, jarate on the void monk, the soldier shoots the impaler, then the soldier shoots the void monk",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 3, 0),
      stomps(SOLDIER, "4,2", "2,2", PRIESTESS, 3, 1),
      jarate(2, 1),
      rocket(IMPALER, [200, 0], null, 1, 1, true),
      rocket(MONK, [600, 0], "7,2", 0, 2),
    ],
  },
  {
    name: "the pyro flames the priestess, the pyro walks to 4,1, the pyro flames the impaler, the pyro walks onto the priestess's body at 4,2, jarate on the void monk, then the pyro flames the void monk",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      walks(PYRO, "4,1", "3,1", 3, 0),
      flame(
        IMPALER,
        [
          [IMPALER, 200, 0],
          [PRIESTESS, 300, 0],
        ],
        2,
        0,
      ),
      stomps(PYRO, "4,2", "4,1", PRIESTESS, 2, 2),
      jarate(1, 2),
      flame(MONK, [[MONK, 600, 0]], 0, 2),
    ],
  },
  {
    name: "the pyro flames the priestess twice, the pyro walks onto the priestess's body at 4,2, jarate on the void monk, the soldier shoots the impaler, then the pyro flames the void monk",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 3, 0),
      stomps(PYRO, "4,2", "3,1", PRIESTESS, 3, 1),
      jarate(2, 1),
      rocket(IMPALER, [200, 0], "5,4", 1, 1),
      flame(MONK, [[MONK, 600, 0]], 0, 2),
    ],
  },
  {
    name: "the pyro flames the priestess twice, the pyro walks onto the priestess's body at 4,2, jarate on the void monk, the pyro flames the void monk, then the soldier shoots the impaler",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 3, 0),
      stomps(PYRO, "4,2", "3,1", PRIESTESS, 3, 1),
      jarate(2, 1),
      flame(MONK, [[MONK, 600, 0]], 1, 1),
      rocket(IMPALER, [200, 0], "5,4", 0, 2),
    ],
  },
  {
    name: "the pyro flames the priestess twice, the pyro walks onto the priestess's body at 4,2, jarate on the void monk, the pyro flames the void monk, then the pyro flames the impaler",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 3, 0),
      stomps(PYRO, "4,2", "3,1", PRIESTESS, 3, 1),
      jarate(2, 1),
      flame(MONK, [[MONK, 600, 0]], 1, 1),
      flame(IMPALER, [[IMPALER, 200, 0]], 0, 2),
    ],
  },
  {
    name: "the pyro flames the priestess twice, the pyro walks onto the priestess's body at 4,2, jarate on the void monk, the pyro flames the impaler, then the pyro flames the void monk",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 3, 0),
      stomps(PYRO, "4,2", "3,1", PRIESTESS, 3, 1),
      jarate(2, 1),
      flame(IMPALER, [[IMPALER, 200, 0]], 1, 1),
      flame(MONK, [[MONK, 600, 0]], 0, 2),
    ],
  },
  {
    name: "the pyro flames the priestess, the pyro walks to 4,1, the pyro flames the priestess, the soldier walks onto the priestess's body at 4,2, the soldier walks onto the impaler's body at 4,3, jarate on the void monk, then the soldier shoots the void monk",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      walks(PYRO, "4,1", "3,1", 3, 0),
      flame(
        PRIESTESS,
        [
          [PRIESTESS, 300, 0],
          [IMPALER, 200, 0],
        ],
        2,
        0,
      ),
      stomps(SOLDIER, "4,2", "2,2", PRIESTESS, 2, 2),
      stomps(SOLDIER, "4,3", "4,2", IMPALER, 2, 2),
      jarate(1, 2),
      rocket(MONK, [600, 0], "7,1", 0, 2),
    ],
  },
  {
    name: "the pyro walks to 4,1, the pyro flames the impaler, the pyro flames the priestess, the soldier walks onto the priestess's body at 4,2, the pyro walks onto the impaler's body at 4,3, jarate on the void monk, then the soldier shoots the void monk",
    acts: [
      walks(PYRO, "4,1", "3,1", 4, 0),
      flame(
        IMPALER,
        [
          [IMPALER, 200, 0],
          [PRIESTESS, 600, 300],
        ],
        3,
        0,
      ),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 2, 1),
      stomps(SOLDIER, "4,2", "2,2", PRIESTESS, 2, 2),
      stomps(PYRO, "4,3", "4,1", IMPALER, 2, 2),
      jarate(1, 2),
      rocket(MONK, [600, 0], "7,2", 0, 2),
    ],
  },
  {
    name: "the pyro walks to 4,1, the pyro flames the priestess twice, the soldier walks onto the priestess's body at 4,2, jarate on the void monk, then the soldier shoots the void monk",
    acts: [
      walks(PYRO, "4,1", "3,1", 4, 0),
      flame(
        PRIESTESS,
        [
          [PRIESTESS, 600, 300],
          [IMPALER, 200, 0],
        ],
        3,
        0,
      ),
      flame(PRIESTESS, [[PRIESTESS, 300, 0]], 2, 1),
      stomps(SOLDIER, "4,2", "2,2", PRIESTESS, 2, 2),
      jarate(1, 2),
      rocket(MONK, [600, 0], "7,2", 0, 2),
    ],
  },
  {
    name: "the pyro flames the priestess, the pyro walks to 4,1, the pyro flames the impaler, the pyro walks onto the impaler's body at 4,3, the pyro walks onto the priestess's body at 4,2, jarate on the void monk, then the pyro flames the void monk",
    acts: [
      flame(PRIESTESS, [[PRIESTESS, 600, 300]], 4, 0),
      walks(PYRO, "4,1", "3,1", 3, 0),
      flame(
        IMPALER,
        [
          [IMPALER, 200, 0],
          [PRIESTESS, 300, 0],
        ],
        2,
        0,
      ),
      stomps(PYRO, "4,3", "4,1", IMPALER, 2, 2),
      stomps(PYRO, "4,2", "4,3", PRIESTESS, 2, 2),
      jarate(1, 2),
      flame(MONK, [[MONK, 600, 0]], 0, 2),
    ],
  },
  {
    name: "the pyro walks to 4,1, the pyro flames the impaler, the soldier shoots the priestess, the pyro walks onto the priestess's body at 5,2, jarate on the void monk, then the pyro flames the void monk",
    acts: [
      walks(PYRO, "4,1", "3,1", 4, 0),
      flame(
        IMPALER,
        [
          [IMPALER, 200, 0],
          [PRIESTESS, 600, 300],
        ],
        3,
        0,
      ),
      rocket(PRIESTESS, [300, 0], "5,2", 2, 1),
      stomps(PYRO, "5,2", "4,1", PRIESTESS, 2, 2),
      jarate(1, 2),
      flame(MONK, [[MONK, 600, 0]], 0, 2),
    ],
  },
  {
    name: "the pyro walks to 4,1, the pyro flames the impaler, the soldier shoots the priestess, the pyro walks onto the impaler's body at 4,3, the pyro walks onto the priestess's body at 5,2, jarate on the void monk, then the pyro flames the void monk",
    acts: [
      walks(PYRO, "4,1", "3,1", 4, 0),
      flame(
        IMPALER,
        [
          [IMPALER, 200, 0],
          [PRIESTESS, 600, 300],
        ],
        3,
        0,
      ),
      rocket(PRIESTESS, [300, 0], "5,2", 2, 1),
      stomps(PYRO, "4,3", "4,1", IMPALER, 2, 2),
      stomps(PYRO, "5,2", "4,3", PRIESTESS, 2, 2),
      jarate(1, 2),
      flame(MONK, [[MONK, 600, 0]], 0, 2),
    ],
  },
];

describe("challenge102 Skirmish", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge102",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(HEAVY, 1100, 1100, "IdleFull"),
          standing(SOLDIER, 800, 800, "IdleFull"),
          standing(PYRO, 800, 800, "IdleFull"),
          standing(ENGINEER, 800, 800, "IdleFull"),
          // healthFraction 0.75: above half health, so plain Idle; 0.25:
          // IdleWeak.
          standing(MONK, 600, 800, "Idle"),
          standing(IMPALER, 200, 800, "IdleWeak"),
          standing(PRIESTESS, 600, 800, "Idle"),
        ]);
        deepEqual(board.game.rack, [
          "tf2-jarate",
          null,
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
      "challenge102",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [HEAVY, "1,4"],
            [HEAVY, "0,4"],
            [ENGINEER, "3,0"],
            [ENGINEER, "2,0"],
            [ENGINEER, "1,0"],
          ],
          "2,1",
        );
      },
      TF2_SOUNDS_MISSING,
    ));

  it(SKIRMISH.name, () =>
    withBoard(
      "challenge102",
      (board) => plays(board, SKIRMISH),
      TF2_SOUNDS_MISSING,
    ),
  );

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard(
          "challenge102",
          (board) => plays(board, line),
          TF2_SOUNDS_MISSING,
        ),
      );
    }
  });
});
