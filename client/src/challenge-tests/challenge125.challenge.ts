// Meet the Shaolin 3/7, "Dragon Breath": a Monk, a Poisoner and a Windblade,
// with two dragons on the dock, against seven Dark Elves, all but the two
// necromancers at or under a third of their health; knock out all seven
// within 5 AP. See harness.ts for how the board is played and what each
// Step records, and expected.ts for what every challenge shares.
//
// A dragon burns four squares along its row: the one it's cast on and the
// three to its left, 600 at the square itself, less by 0.75 for each square
// further (re/README.md "The dragon's line"). Cast on 6,2 it takes row 2 from
// the impaler back to the priestess and necromancer; on 7,3 it takes row 3.
// The rest of a win is the Windblade's chain (re/README.md "Chain lightning
// targeting") and the Combination Strike (re/README.md "The Shaolin's
// Combination Strike"): either she does the work herself, stepping up beside
// the row and casting the dragon on 5,2, or the Monk punches out the near
// impaler and the Poisoner helps her with the second necromancer.
//
// The table is the search's lines (see the top of expected.ts) in play order:
// each row's first hit is the unit aimed at, and the HP each hit left the
// unit on. A body the Windblade walks onto is stomped.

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
  SHAOLIN,
  SHAOLIN_SOUNDS_MISSING,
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

const MONK = "sh-monk@1,2";
const POISONER = "sh-poisoner@4,0";
const SWORD = "sh-sword@5,4";
const IMP_NEAR = "impaler@2,2";
const PRIEST_ROW = "priestess@3,2";
const NEC_ROW = "necromancer@5,2";
const IMP_ROW = "impaler@6,2";
const PRIEST_LOW = "priestess@4,3";
const NEC_LOW = "necromancer@5,3";
const IMP_LOW = "impaler@7,3";
const TEAM = [MONK, POISONER, SWORD];
const ENEMIES = [
  PRIEST_LOW,
  NEC_LOW,
  IMP_LOW,
  IMP_NEAR,
  PRIEST_ROW,
  NEC_ROW,
  IMP_ROW,
];
const HERETIC_DIES = "sound/DE-Heretic_Death.mp3";
const IMPALER_DIES = "sound/DE-Impaler_Death.mp3";

/** A unit hit: from what HP to what, and - if it stays up - the rest clip it settles in. */
type Hit = [unit: string, from: number, to: number, rest?: AnimName];
/** What a player does, and the Step it makes. */
type Act = [action: string, step: Step];

/** One way to win, its actions in the order they're played. */
interface Line {
  name: string;
  acts: Act[];
  /** Who's still in the fall as the ending starts. */
  falling: string[];
  /** A body the Windblade stomped, off the board by the ending. */
  gone?: string[];
}

/** The Step for `hits`: their HP, their clips (a flinch of `flinch` or a knockout), and the numbers in `hits`' order. */
function hit(
  ap: number,
  ko: number,
  hits: Hit[],
  flinch: AnimName,
  changes: Partial<Step>,
): Step {
  const units: Step["units"] = {};
  const clips: Step["clips"] = { ...changes.clips };
  for (const [unit, from, to, rest] of hits) {
    units[unit] =
      to === 0 ? { hp: [from, 0], knockedOut: true } : { hp: [from, to] };
    clips[unit] = to === 0 ? ["KnockedOut", "KnockedOutIdle"] : [flinch, rest!];
  }
  const fallen = hits.filter(([, , to]) => to === 0).length;
  return {
    ...step(ap, {
      ...changes,
      units,
      clips,
      flyouts: hits.map(([unit, from, to]) => `${from - to} over ${unit}`),
    }),
    koCount: [ko, ko + fallen],
  };
}

/** A dragon cast at `at`: the numbers come up down the row, the sounds as the burn reaches each unit. */
function dragon(
  at: string,
  ap: number,
  ko: number,
  hits: Hit[],
  sounds: string[],
): Act {
  return [
    `dragon at ${at}`,
    hit(ap, ko, hits, "DamagedMagic", {
      sounds: [
        "sound/Game_FireBomb_Grab_Tile.mp3",
        "sound/JiangHu_Dragon_Deploy.mp3",
        ...sounds,
      ],
    }),
  ];
}

/** The Monk's punch at the near impaler beside him: 200 Power at its 200 HP. */
function monkPunches(ap: number, ko: number): Act {
  return [
    `${MONK} attacks ${IMP_NEAR}`,
    hit(ap, ko, [[IMP_NEAR, 200, 0]], "Damaged", {
      clips: { [MONK]: ["IdleActive", "Attack", "IdleFull"] },
      sounds: [
        SELECT,
        PONDER,
        "sound/JiangHu_Monk_StandardAttack.mp3",
        DAMAGE,
        KO_PUNCH,
        IMPALER_DIES,
      ],
    }),
  ];
}

/**
 * The Poisoner's dart at the necromancer on 5,2: 200, magic - or combo 2,
 * +200 and a big attack, Plague Dart!, if the Windblade's been at it first.
 * `rest` is null when it falls.
 */
function dart(
  ap: number,
  ko: number,
  from: number,
  to: number,
  rest: AnimName | null,
  big: boolean,
): Act {
  const h: Hit = rest ? [NEC_ROW, from, to, rest] : [NEC_ROW, from, to];
  return [
    `${POISONER} attacks ${NEC_ROW}`,
    hit(ap, ko, [h], big ? "DamagedMagicBig" : "DamagedMagic", {
      clips: {
        [POISONER]: ["IdleActive", big ? "AttackBig" : "Attack", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        big
          ? "sound/JiangHu_Poisoner_CloseAttack.mp3"
          : "sound/JiangHu_Poisoner_Attack_ranged.mp3",
        DAMAGE,
        ...(to === 0 ? [KO_PUNCH, HERETIC_DIES] : []),
      ],
      banners: big ? [`Plague Dart! over ${POISONER}`] : [],
    }),
  ];
}

/** The Windblade's slash at `target`, chaining to the others in `hits`. Crescent Slash! when `big`. */
function slash(
  target: string,
  ap: number,
  ko: number,
  hits: Hit[],
  sounds: string[],
  big: boolean,
): Act {
  return [
    `${SWORD} attacks ${target}`,
    hit(ap, ko, hits, "Damaged", {
      clips: {
        [SWORD]: ["IdleActive", big ? "AttackBig" : "Attack", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        big
          ? "sound/JiangHu_SwordGirl_BigAttack.mp3"
          : "sound/JiangHu_SwordGirl_Ranged.mp3",
        ...sounds,
      ],
      banners: big ? [`Crescent Slash! over ${SWORD}`] : [],
    }),
  ];
}

/** The Windblade steps to an empty square. */
function walks(to: string, ap: number, ko: number): Act {
  return [
    `${SWORD} moves to ${to}`,
    { ...moved(SWORD, to, ap), koCount: [ko, ko] },
  ];
}

/** The Windblade walks onto the body of the necromancer at 5,3, knocked out by her chain. */
function stomps(to: string, ap: number, ko: number): Act {
  const walked = moved(SWORD, to, ap);
  return [
    `${SWORD} moves to ${to}`,
    {
      ...walked,
      units: { ...walked.units, [NEC_LOW]: { removed: true } },
      sounds: [...walked.sounds, "sound/KO_Player_Stomp.mp3"],
      koCount: [ko, ko],
    },
  ];
}

/** `act` as the action that wins, on the last action point. */
function wins([action, won]: Act, stingHeard: boolean): Act {
  return [action, winning(won, TEAM, stingHeard)];
}

/** Plays `line`, then the ending every win shares: both dragons gone, a card on to the next challenge. */
async function plays(board: Board, line: Line): Promise<void> {
  await board.tapNote();
  for (const [action, expected] of line.acts) {
    deepEqual(await board.act(action), expected);
  }
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge125",
    {
      ...Object.fromEntries(TEAM.map((u) => [u, "Cheer"])),
      ...downed(
        ENEMIES.filter((u) => !line.gone?.includes(u)),
        line.falling,
      ),
    },
    NEXT_OR_BACK,
    nextBoard("challenge122", SHAOLIN),
  );
}

const LINES: Line[] = [
  {
    name: "the Monk punches impaler@2,2, the Poisoner darts necromancer@5,2, the Windblade slashes necromancer@5,3, dragon at 6,2, dragon at 7,3",
    acts: [
      monkPunches(4, 0),
      dart(3, 1, 800, 600, "Idle", false),
      slash(
        NEC_LOW,
        2,
        1,
        [
          [NEC_LOW, 480, 280, "IdleWeak"],
          [NEC_ROW, 600, 150, "IdleWeak"],
          [PRIEST_LOW, 200, 150, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        true,
      ),
      dragon(
        "6,2",
        1,
        1,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 150, 0],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      wins(
        dragon(
          "7,3",
          0,
          4,
          [
            [PRIEST_LOW, 150, 0],
            [NEC_LOW, 280, 0],
            [IMP_LOW, 160, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [IMP_LOW],
  },
  {
    name: "the Monk punches impaler@2,2, the Poisoner darts necromancer@5,2, dragon at 6,2, the Windblade slashes necromancer@5,3, dragon at 7,3",
    acts: [
      monkPunches(4, 0),
      dart(3, 1, 800, 600, "Idle", false),
      dragon(
        "6,2",
        2,
        1,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 600, 0],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        1,
        4,
        [
          [NEC_LOW, 480, 280, "IdleWeak"],
          [PRIEST_LOW, 200, 100, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      wins(
        dragon(
          "7,3",
          0,
          4,
          [
            [PRIEST_LOW, 100, 0],
            [NEC_LOW, 280, 0],
            [IMP_LOW, 160, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [IMP_LOW],
  },
  {
    name: "the Monk punches impaler@2,2, the Poisoner darts necromancer@5,2, dragon at 7,3, the Windblade slashes necromancer@5,3, dragon at 6,2",
    acts: [
      monkPunches(4, 0),
      dart(3, 1, 800, 600, "Idle", false),
      dragon(
        "7,3",
        2,
        1,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        1,
        3,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 600, 150, "IdleWeak"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        true,
      ),
      wins(
        dragon(
          "6,2",
          0,
          4,
          [
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 150, 0],
            [IMP_ROW, 190, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [IMP_ROW],
  },
  {
    name: "the Monk punches impaler@2,2, the Windblade slashes necromancer@5,3, dragon at 6,2, the Poisoner darts necromancer@5,2, dragon at 7,3",
    acts: [
      monkPunches(4, 0),
      slash(
        NEC_LOW,
        3,
        1,
        [
          [NEC_LOW, 480, 280, "IdleWeak"],
          [NEC_ROW, 800, 700, "Idle"],
          [PRIEST_LOW, 200, 150, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dragon(
        "6,2",
        2,
        1,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 700, 250, "IdleWeak"],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      dart(1, 3, 250, 0, null, true),
      wins(
        dragon(
          "7,3",
          0,
          4,
          [
            [PRIEST_LOW, 150, 0],
            [NEC_LOW, 280, 0],
            [IMP_LOW, 160, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [IMP_LOW],
  },
  {
    name: "the Monk punches impaler@2,2, the Windblade slashes necromancer@5,3, dragon at 7,3, the Poisoner darts necromancer@5,2, dragon at 6,2",
    acts: [
      monkPunches(4, 0),
      slash(
        NEC_LOW,
        3,
        1,
        [
          [NEC_LOW, 480, 280, "IdleWeak"],
          [NEC_ROW, 800, 700, "Idle"],
          [PRIEST_LOW, 200, 150, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dragon(
        "7,3",
        2,
        1,
        [
          [PRIEST_LOW, 150, 0],
          [NEC_LOW, 280, 0],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      dart(1, 4, 700, 300, "IdleWeak", true),
      wins(
        dragon(
          "6,2",
          0,
          4,
          [
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 300, 0],
            [IMP_ROW, 240, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [IMP_ROW],
  },
  {
    name: "the Monk punches impaler@2,2, dragon at 6,2, dragon at 7,3, the Poisoner darts necromancer@5,2, the Windblade slashes necromancer@5,3",
    acts: [
      monkPunches(4, 0),
      dragon(
        "6,2",
        3,
        1,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 350, "IdleWeak"],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      dragon(
        "7,3",
        2,
        3,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      dart(1, 5, 350, 150, "IdleWeak", false),
      wins(
        slash(
          NEC_LOW,
          0,
          5,
          [
            [NEC_LOW, 145, 0],
            [NEC_ROW, 150, 0],
          ],
          [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, HERETIC_DIES, HERETIC_DIES],
          true,
        ),
        false,
      ),
    ],
    falling: [],
  },
  {
    name: "the Monk punches impaler@2,2, dragon at 7,3, the Windblade slashes necromancer@5,3, the Poisoner darts necromancer@5,2, dragon at 6,2",
    acts: [
      monkPunches(4, 0),
      dragon(
        "7,3",
        3,
        1,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        2,
        3,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 800, 700, "Idle"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      dart(1, 4, 700, 300, "IdleWeak", true),
      wins(
        dragon(
          "6,2",
          0,
          4,
          [
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 300, 0],
            [IMP_ROW, 190, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [IMP_ROW],
  },
  {
    name: "the Poisoner darts necromancer@5,2, the Windblade slashes necromancer@5,3, dragon at 7,3, the Monk punches impaler@2,2, dragon at 6,2",
    acts: [
      dart(4, 0, 800, 600, "Idle", false),
      slash(
        NEC_LOW,
        3,
        0,
        [
          [NEC_LOW, 480, 280, "IdleWeak"],
          [NEC_ROW, 600, 150, "IdleWeak"],
          [PRIEST_LOW, 200, 150, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        true,
      ),
      dragon(
        "7,3",
        2,
        0,
        [
          [PRIEST_LOW, 150, 0],
          [NEC_LOW, 280, 0],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      monkPunches(1, 3),
      wins(
        dragon(
          "6,2",
          0,
          4,
          [
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 150, 0],
            [IMP_ROW, 240, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [IMP_ROW],
  },
  {
    name: "the Poisoner darts necromancer@5,2, dragon at 6,2, dragon at 7,3, the Monk punches impaler@2,2, the Windblade slashes necromancer@5,3",
    acts: [
      dart(4, 0, 800, 600, "Idle", false),
      dragon(
        "6,2",
        3,
        0,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 600, 0],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      dragon(
        "7,3",
        2,
        3,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      monkPunches(1, 5),
      wins(
        slash(
          NEC_LOW,
          0,
          6,
          [[NEC_LOW, 145, 0]],
          [DAMAGE, KO_PUNCH, HERETIC_DIES],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_LOW],
  },
  {
    name: "dragon at 6,2, the Monk punches impaler@2,2, the Windblade slashes necromancer@5,3, dragon at 7,3, the Poisoner darts necromancer@5,2",
    acts: [
      dragon(
        "6,2",
        4,
        0,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 350, "IdleWeak"],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      monkPunches(3, 2),
      slash(
        NEC_LOW,
        2,
        3,
        [
          [NEC_LOW, 480, 280, "IdleWeak"],
          [NEC_ROW, 350, 250, "IdleWeak"],
          [PRIEST_LOW, 200, 150, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dragon(
        "7,3",
        1,
        3,
        [
          [PRIEST_LOW, 150, 0],
          [NEC_LOW, 280, 0],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      wins(dart(0, 6, 250, 0, null, true), true),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "the Windblade to 6,3, the Windblade slashes necromancer@5,2, dragon at 5,2, the Windblade slashes impaler@6,2, dragon at 7,3",
    acts: [
      walks("6,3", 4, 0),
      slash(
        NEC_ROW,
        3,
        0,
        [
          [NEC_ROW, 800, 600, "Idle"],
          [NEC_LOW, 480, 380, "IdleWeak"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dragon(
        "5,2",
        2,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 600, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
        ],
      ),
      slash(
        IMP_ROW,
        1,
        3,
        [
          [IMP_ROW, 190, 0],
          [IMP_LOW, 160, 60, "IdleWeak"],
          [NEC_LOW, 380, 330, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, IMPALER_DIES],
        false,
      ),
      wins(
        dragon(
          "7,3",
          0,
          4,
          [
            [PRIEST_LOW, 200, 0],
            [NEC_LOW, 330, 0],
            [IMP_LOW, 60, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [IMP_LOW],
  },
  {
    name: "the Windblade to 6,3, the Windblade slashes necromancer@5,2, dragon at 7,3, the Windblade slashes impaler@6,2, dragon at 5,2",
    acts: [
      walks("6,3", 4, 0),
      slash(
        NEC_ROW,
        3,
        0,
        [
          [NEC_ROW, 800, 600, "Idle"],
          [NEC_LOW, 480, 380, "IdleWeak"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dragon(
        "7,3",
        2,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 380, 45, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        IMP_ROW,
        1,
        2,
        [
          [IMP_ROW, 190, 0],
          [NEC_ROW, 600, 500, "Idle"],
          [NEC_LOW, 45, 0],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, IMPALER_DIES, HERETIC_DIES],
        false,
      ),
      wins(
        dragon(
          "5,2",
          0,
          4,
          [
            [IMP_NEAR, 200, 0],
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 500, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "the Windblade to 6,3, the Windblade slashes impaler@6,2, dragon at 5,2, dragon at 7,3, the Windblade slashes necromancer@5,3",
    acts: [
      walks("6,3", 4, 0),
      slash(
        IMP_ROW,
        3,
        0,
        [
          [IMP_ROW, 240, 40, "IdleWeak"],
          [NEC_ROW, 800, 700, "Idle"],
          [IMP_LOW, 160, 110, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dragon(
        "5,2",
        2,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 700, 100, "IdleWeak"],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
        ],
      ),
      dragon(
        "7,3",
        1,
        2,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 110, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      wins(
        slash(
          NEC_LOW,
          0,
          4,
          [
            [NEC_LOW, 145, 0],
            [NEC_ROW, 100, 0],
            [IMP_ROW, 40, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            KO_PUNCH,
            HERETIC_DIES,
            IMPALER_DIES,
            HERETIC_DIES,
          ],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_LOW, NEC_ROW, IMP_ROW],
  },
  {
    name: "the Windblade to 6,3, dragon at 5,2, the Windblade slashes necromancer@5,2, dragon at 7,3, the Windblade slashes impaler@6,2",
    acts: [
      walks("6,3", 4, 0),
      dragon(
        "5,2",
        3,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 200, "IdleWeak"],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
        ],
      ),
      slash(
        NEC_ROW,
        2,
        2,
        [
          [NEC_ROW, 200, 0],
          [NEC_LOW, 480, 380, "IdleWeak"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      dragon(
        "7,3",
        1,
        3,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 380, 45, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      wins(
        slash(
          IMP_ROW,
          0,
          5,
          [
            [IMP_ROW, 190, 0],
            [NEC_LOW, 45, 0],
          ],
          [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, IMPALER_DIES, HERETIC_DIES],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_LOW, IMP_ROW],
  },
  {
    name: "the Windblade to 6,3, dragon at 5,2, dragon at 7,3, the Windblade slashes necromancer@5,3, the Windblade slashes impaler@6,2",
    acts: [
      walks("6,3", 4, 0),
      dragon(
        "5,2",
        3,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 200, "IdleWeak"],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
        ],
      ),
      dragon(
        "7,3",
        2,
        2,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        1,
        4,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 200, 100, "IdleWeak"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      wins(
        slash(
          IMP_ROW,
          0,
          5,
          [
            [IMP_ROW, 190, 0],
            [NEC_ROW, 100, 0],
          ],
          [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, IMPALER_DIES, HERETIC_DIES],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_ROW, IMP_ROW],
  },
  {
    name: "the Windblade to 6,3, dragon at 5,2, dragon at 7,3, the Windblade slashes impaler@6,2, the Windblade slashes necromancer@5,3",
    acts: [
      walks("6,3", 4, 0),
      dragon(
        "5,2",
        3,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 200, "IdleWeak"],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
        ],
      ),
      dragon(
        "7,3",
        2,
        2,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        IMP_ROW,
        1,
        4,
        [
          [IMP_ROW, 240, 40, "IdleWeak"],
          [NEC_ROW, 200, 100, "IdleWeak"],
          [NEC_LOW, 145, 95, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      wins(
        slash(
          NEC_LOW,
          0,
          4,
          [
            [NEC_LOW, 95, 0],
            [NEC_ROW, 100, 0],
            [IMP_ROW, 40, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            KO_PUNCH,
            HERETIC_DIES,
            IMPALER_DIES,
            HERETIC_DIES,
          ],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_LOW, NEC_ROW, IMP_ROW],
  },
  {
    name: "the Windblade to 6,3, dragon at 7,3, the Windblade slashes necromancer@5,3, the Windblade slashes impaler@6,2, dragon at 5,2",
    acts: [
      walks("6,3", 4, 0),
      dragon(
        "7,3",
        3,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        2,
        2,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 800, 700, "Idle"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      slash(
        IMP_ROW,
        1,
        3,
        [
          [IMP_ROW, 190, 0],
          [NEC_ROW, 700, 600, "Idle"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, IMPALER_DIES],
        false,
      ),
      wins(
        dragon(
          "5,2",
          0,
          4,
          [
            [IMP_NEAR, 200, 0],
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 600, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "the Windblade to 6,3, dragon at 7,3, the Windblade slashes impaler@6,2, the Windblade slashes necromancer@5,3, dragon at 5,2",
    acts: [
      walks("6,3", 4, 0),
      dragon(
        "7,3",
        3,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        IMP_ROW,
        2,
        2,
        [
          [IMP_ROW, 240, 40, "IdleWeak"],
          [NEC_ROW, 800, 700, "Idle"],
          [NEC_LOW, 145, 95, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      slash(
        NEC_LOW,
        1,
        2,
        [
          [NEC_LOW, 95, 0],
          [NEC_ROW, 700, 600, "Idle"],
          [IMP_ROW, 40, 0],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, HERETIC_DIES, IMPALER_DIES],
        false,
      ),
      wins(
        dragon(
          "5,2",
          0,
          4,
          [
            [IMP_NEAR, 200, 0],
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 600, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "the Windblade to 6,4, dragon at 5,2, the Windblade slashes impaler@6,2, dragon at 7,3, the Windblade slashes necromancer@5,3",
    acts: [
      walks("6,4", 4, 0),
      dragon(
        "5,2",
        3,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 200, "IdleWeak"],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
        ],
      ),
      slash(
        IMP_ROW,
        2,
        2,
        [
          [IMP_ROW, 240, 40, "IdleWeak"],
          [NEC_ROW, 200, 100, "IdleWeak"],
          [IMP_LOW, 160, 110, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dragon(
        "7,3",
        1,
        2,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 110, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      wins(
        slash(
          NEC_LOW,
          0,
          4,
          [
            [NEC_LOW, 145, 0],
            [NEC_ROW, 100, 0],
            [IMP_ROW, 40, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            KO_PUNCH,
            HERETIC_DIES,
            IMPALER_DIES,
            HERETIC_DIES,
          ],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_LOW, NEC_ROW, IMP_ROW],
  },
  {
    name: "the Windblade to 6,4, dragon at 5,2, dragon at 7,3, the Windblade slashes necromancer@5,3, the Windblade slashes impaler@6,2",
    acts: [
      walks("6,4", 4, 0),
      dragon(
        "5,2",
        3,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 200, "IdleWeak"],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
        ],
      ),
      dragon(
        "7,3",
        2,
        2,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        1,
        4,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 200, 100, "IdleWeak"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      wins(
        slash(
          IMP_ROW,
          0,
          5,
          [
            [IMP_ROW, 190, 0],
            [NEC_ROW, 100, 0],
          ],
          [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, IMPALER_DIES, HERETIC_DIES],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_ROW, IMP_ROW],
  },
  {
    name: "the Windblade to 6,4, dragon at 7,3, the Windblade slashes necromancer@5,3, the Windblade slashes impaler@6,2, dragon at 5,2",
    acts: [
      walks("6,4", 4, 0),
      dragon(
        "7,3",
        3,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        2,
        2,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 800, 700, "Idle"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      slash(
        IMP_ROW,
        1,
        3,
        [
          [IMP_ROW, 190, 0],
          [NEC_ROW, 700, 600, "Idle"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, IMPALER_DIES],
        false,
      ),
      wins(
        dragon(
          "5,2",
          0,
          4,
          [
            [IMP_NEAR, 200, 0],
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 600, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "the Windblade to 6,4, dragon at 7,3, the Windblade slashes impaler@6,2, the Windblade slashes necromancer@5,3, dragon at 5,2",
    acts: [
      walks("6,4", 4, 0),
      dragon(
        "7,3",
        3,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        IMP_ROW,
        2,
        2,
        [
          [IMP_ROW, 240, 40, "IdleWeak"],
          [NEC_ROW, 800, 700, "Idle"],
          [NEC_LOW, 145, 95, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      slash(
        NEC_LOW,
        1,
        2,
        [
          [NEC_LOW, 95, 0],
          [NEC_ROW, 700, 600, "Idle"],
          [IMP_ROW, 40, 0],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, HERETIC_DIES, IMPALER_DIES],
        false,
      ),
      wins(
        dragon(
          "5,2",
          0,
          4,
          [
            [IMP_NEAR, 200, 0],
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 600, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "dragon at 5,2, the Windblade to 6,3, the Windblade slashes necromancer@5,2, the Windblade slashes impaler@6,2, dragon at 7,3",
    acts: [
      dragon(
        "5,2",
        4,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 200, "IdleWeak"],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
        ],
      ),
      walks("6,3", 3, 2),
      slash(
        NEC_ROW,
        2,
        2,
        [
          [NEC_ROW, 200, 0],
          [NEC_LOW, 480, 380, "IdleWeak"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      slash(
        IMP_ROW,
        1,
        3,
        [
          [IMP_ROW, 190, 0],
          [IMP_LOW, 160, 60, "IdleWeak"],
          [NEC_LOW, 380, 330, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, IMPALER_DIES],
        false,
      ),
      wins(
        dragon(
          "7,3",
          0,
          4,
          [
            [PRIEST_LOW, 200, 0],
            [NEC_LOW, 330, 0],
            [IMP_LOW, 60, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [IMP_LOW],
  },
  {
    name: "dragon at 5,2, the Windblade to 6,3, dragon at 7,3, the Windblade slashes impaler@6,2, the Windblade slashes necromancer@5,2",
    acts: [
      dragon(
        "5,2",
        4,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 200, "IdleWeak"],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
        ],
      ),
      walks("6,3", 3, 2),
      dragon(
        "7,3",
        2,
        2,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        IMP_ROW,
        1,
        4,
        [
          [IMP_ROW, 240, 40, "IdleWeak"],
          [NEC_ROW, 200, 100, "IdleWeak"],
          [NEC_LOW, 145, 95, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      wins(
        slash(
          NEC_ROW,
          0,
          4,
          [
            [NEC_ROW, 100, 0],
            [NEC_LOW, 95, 0],
            [IMP_ROW, 40, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            KO_PUNCH,
            HERETIC_DIES,
            IMPALER_DIES,
            HERETIC_DIES,
          ],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_LOW, NEC_ROW, IMP_ROW],
  },
  {
    name: "dragon at 5,2, dragon at 7,3, the Windblade slashes necromancer@5,3, the Windblade to 5,3, the Windblade slashes impaler@6,2",
    acts: [
      dragon(
        "5,2",
        4,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 200, "IdleWeak"],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
        ],
      ),
      dragon(
        "7,3",
        3,
        2,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        2,
        4,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 200, 100, "IdleWeak"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      stomps("5,3", 1, 5),
      wins(
        slash(
          IMP_ROW,
          0,
          5,
          [
            [IMP_ROW, 190, 0],
            [NEC_ROW, 100, 0],
          ],
          [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, IMPALER_DIES, HERETIC_DIES],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_ROW, IMP_ROW],
    gone: [NEC_LOW],
  },
  {
    name: "dragon at 5,2, dragon at 7,3, the Windblade to 6,4, the Windblade slashes impaler@6,2, the Windblade slashes necromancer@5,3",
    acts: [
      dragon(
        "5,2",
        4,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 200, "IdleWeak"],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
        ],
      ),
      dragon(
        "7,3",
        3,
        2,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      walks("6,4", 2, 4),
      slash(
        IMP_ROW,
        1,
        4,
        [
          [IMP_ROW, 240, 40, "IdleWeak"],
          [NEC_ROW, 200, 100, "IdleWeak"],
          [NEC_LOW, 145, 95, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      wins(
        slash(
          NEC_LOW,
          0,
          4,
          [
            [NEC_LOW, 95, 0],
            [NEC_ROW, 100, 0],
            [IMP_ROW, 40, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            KO_PUNCH,
            HERETIC_DIES,
            IMPALER_DIES,
            HERETIC_DIES,
          ],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_LOW, NEC_ROW, IMP_ROW],
  },
  {
    name: "dragon at 6,2, the Monk punches impaler@2,2, dragon at 7,3, the Windblade slashes necromancer@5,3, the Poisoner darts necromancer@5,2",
    acts: [
      dragon(
        "6,2",
        4,
        0,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 350, "IdleWeak"],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      monkPunches(3, 2),
      dragon(
        "7,3",
        2,
        3,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        1,
        5,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 350, 250, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      wins(dart(0, 6, 250, 0, null, true), true),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "dragon at 6,2, the Poisoner darts necromancer@5,2, the Windblade slashes necromancer@5,3, dragon at 7,3, the Monk punches impaler@2,2",
    acts: [
      dragon(
        "6,2",
        4,
        0,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 350, "IdleWeak"],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      dart(3, 2, 350, 150, "IdleWeak", false),
      slash(
        NEC_LOW,
        2,
        2,
        [
          [NEC_LOW, 480, 280, "IdleWeak"],
          [NEC_ROW, 150, 0],
          [PRIEST_LOW, 200, 150, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE, KO_PUNCH, HERETIC_DIES],
        true,
      ),
      dragon(
        "7,3",
        1,
        3,
        [
          [PRIEST_LOW, 150, 0],
          [NEC_LOW, 280, 0],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      wins(monkPunches(0, 6), false),
    ],
    falling: [IMP_NEAR],
  },
  {
    name: "dragon at 6,2, the Poisoner darts necromancer@5,2, dragon at 7,3, the Windblade slashes necromancer@5,3, the Monk punches impaler@2,2",
    acts: [
      dragon(
        "6,2",
        4,
        0,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 350, "IdleWeak"],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      dart(3, 2, 350, 150, "IdleWeak", false),
      dragon(
        "7,3",
        2,
        2,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        1,
        4,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 150, 0],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, HERETIC_DIES, HERETIC_DIES],
        true,
      ),
      wins(monkPunches(0, 6), false),
    ],
    falling: [IMP_NEAR],
  },
  {
    name: "dragon at 7,3, the Monk punches impaler@2,2, the Windblade slashes necromancer@5,3, dragon at 6,2, the Poisoner darts necromancer@5,2",
    acts: [
      dragon(
        "7,3",
        4,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      monkPunches(3, 2),
      slash(
        NEC_LOW,
        2,
        3,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 800, 700, "Idle"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      dragon(
        "6,2",
        1,
        4,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 700, 250, "IdleWeak"],
          [IMP_ROW, 190, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      wins(dart(0, 6, 250, 0, null, true), true),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "dragon at 7,3, the Poisoner darts necromancer@5,2, the Windblade slashes necromancer@5,3, dragon at 6,2, the Monk punches impaler@2,2",
    acts: [
      dragon(
        "7,3",
        4,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      dart(3, 2, 800, 600, "Idle", false),
      slash(
        NEC_LOW,
        2,
        2,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 600, 150, "IdleWeak"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        true,
      ),
      dragon(
        "6,2",
        1,
        3,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 150, 0],
          [IMP_ROW, 190, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      wins(monkPunches(0, 6), false),
    ],
    falling: [IMP_NEAR],
  },
  {
    name: "dragon at 7,3, the Windblade slashes necromancer@5,3, the Windblade to 5,3, the Windblade slashes impaler@6,2, dragon at 5,2",
    acts: [
      dragon(
        "7,3",
        4,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        3,
        2,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 800, 700, "Idle"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      stomps("5,3", 2, 3),
      slash(
        IMP_ROW,
        1,
        3,
        [
          [IMP_ROW, 190, 0],
          [NEC_ROW, 700, 600, "Idle"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, IMPALER_DIES],
        false,
      ),
      wins(
        dragon(
          "5,2",
          0,
          4,
          [
            [IMP_NEAR, 200, 0],
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 600, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [NEC_ROW],
    gone: [NEC_LOW],
  },
  {
    name: "dragon at 7,3, the Windblade slashes necromancer@5,3, dragon at 6,2, the Poisoner darts necromancer@5,2, the Monk punches impaler@2,2",
    acts: [
      dragon(
        "7,3",
        4,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        3,
        2,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 800, 700, "Idle"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      dragon(
        "6,2",
        2,
        3,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 700, 250, "IdleWeak"],
          [IMP_ROW, 190, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      dart(1, 5, 250, 0, null, true),
      wins(monkPunches(0, 6), false),
    ],
    falling: [IMP_NEAR],
  },
  {
    name: "dragon at 7,3, the Windblade to 6,3, the Windblade slashes necromancer@5,2, dragon at 5,2, the Windblade slashes impaler@6,2",
    acts: [
      dragon(
        "7,3",
        4,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      walks("6,3", 3, 2),
      slash(
        NEC_ROW,
        2,
        2,
        [
          [NEC_ROW, 800, 600, "Idle"],
          [NEC_LOW, 145, 45, "IdleWeak"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dragon(
        "5,2",
        1,
        2,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 600, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
        ],
      ),
      wins(
        slash(
          IMP_ROW,
          0,
          5,
          [
            [IMP_ROW, 190, 0],
            [NEC_LOW, 45, 0],
          ],
          [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, IMPALER_DIES, HERETIC_DIES],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_LOW, IMP_ROW],
  },
  {
    name: "the Windblade slashes necromancer@5,3, the Poisoner darts necromancer@5,2, dragon at 6,2, dragon at 7,3, the Monk punches impaler@2,2",
    acts: [
      slash(
        NEC_LOW,
        4,
        0,
        [
          [NEC_LOW, 480, 280, "IdleWeak"],
          [NEC_ROW, 800, 700, "Idle"],
          [PRIEST_LOW, 200, 150, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dart(3, 0, 700, 300, "IdleWeak", true),
      dragon(
        "6,2",
        2,
        0,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 300, 0],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      dragon(
        "7,3",
        1,
        3,
        [
          [PRIEST_LOW, 150, 0],
          [NEC_LOW, 280, 0],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      wins(monkPunches(0, 6), false),
    ],
    falling: [IMP_NEAR],
  },
  {
    name: "the Windblade to 6,3, the Windblade slashes impaler@6,2, dragon at 7,3, the Windblade slashes necromancer@5,3, dragon at 5,2",
    acts: [
      walks("6,3", 4, 0),
      slash(
        IMP_ROW,
        3,
        0,
        [
          [IMP_ROW, 240, 40, "IdleWeak"],
          [NEC_ROW, 800, 700, "Idle"],
          [IMP_LOW, 160, 110, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dragon(
        "7,3",
        2,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 110, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        1,
        2,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 700, 600, "Idle"],
          [IMP_ROW, 40, 0],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, HERETIC_DIES, IMPALER_DIES],
        false,
      ),
      wins(
        dragon(
          "5,2",
          0,
          4,
          [
            [IMP_NEAR, 200, 0],
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 600, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "the Windblade to 6,4, the Windblade slashes impaler@6,2, dragon at 7,3, the Windblade slashes necromancer@5,3, dragon at 5,2",
    acts: [
      walks("6,4", 4, 0),
      slash(
        IMP_ROW,
        3,
        0,
        [
          [IMP_ROW, 240, 40, "IdleWeak"],
          [NEC_ROW, 800, 700, "Idle"],
          [IMP_LOW, 160, 110, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dragon(
        "7,3",
        2,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 110, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        1,
        2,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 700, 600, "Idle"],
          [IMP_ROW, 40, 0],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, HERETIC_DIES, IMPALER_DIES],
        false,
      ),
      wins(
        dragon(
          "5,2",
          0,
          4,
          [
            [IMP_NEAR, 200, 0],
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 600, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "dragon at 7,3, the Windblade slashes necromancer@5,3, the Windblade slashes necromancer@5,2, the Windblade slashes necromancer@5,2, dragon at 5,2",
    acts: [
      dragon(
        "7,3",
        4,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        3,
        2,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 800, 700, "Idle"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      slash(
        NEC_ROW,
        2,
        3,
        [
          [NEC_ROW, 700, 500, "Idle"],
          [IMP_ROW, 190, 90, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      slash(
        NEC_ROW,
        1,
        3,
        [
          [NEC_ROW, 500, 300, "IdleWeak"],
          [IMP_ROW, 90, 0],
        ],
        [DAMAGE, DAMAGE, KO_PUNCH, IMPALER_DIES],
        false,
      ),
      wins(
        dragon(
          "5,2",
          0,
          4,
          [
            [IMP_NEAR, 200, 0],
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 300, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "dragon at 5,2, the Windblade to 6,3, dragon at 7,3, the Windblade slashes necromancer@5,2, the Windblade slashes impaler@6,2",
    acts: [
      dragon(
        "5,2",
        4,
        0,
        [
          [IMP_NEAR, 200, 0],
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 800, 200, "IdleWeak"],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
          HERETIC_DIES,
          DAMAGE,
        ],
      ),
      walks("6,3", 3, 2),
      dragon(
        "7,3",
        2,
        2,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_ROW,
        1,
        4,
        [
          [NEC_ROW, 200, 0],
          [NEC_LOW, 145, 45, "IdleWeak"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      wins(
        slash(
          IMP_ROW,
          0,
          5,
          [
            [IMP_ROW, 190, 0],
            [NEC_LOW, 45, 0],
          ],
          [DAMAGE, KO_PUNCH, DAMAGE, KO_PUNCH, IMPALER_DIES, HERETIC_DIES],
          false,
        ),
        false,
      ),
    ],
    falling: [NEC_LOW, IMP_ROW],
  },
  {
    name: "dragon at 7,3, the Poisoner darts necromancer@5,2, dragon at 6,2, the Windblade slashes necromancer@5,3, the Monk punches impaler@2,2",
    acts: [
      dragon(
        "7,3",
        4,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      dart(3, 2, 800, 600, "Idle", false),
      dragon(
        "6,2",
        2,
        2,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 600, 0],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        1,
        5,
        [[NEC_LOW, 145, 0]],
        [DAMAGE, KO_PUNCH, HERETIC_DIES],
        false,
      ),
      wins(monkPunches(0, 6), false),
    ],
    falling: [IMP_NEAR],
  },
  {
    name: "dragon at 7,3, the Windblade slashes necromancer@5,3, the Poisoner darts necromancer@5,2, dragon at 6,2, the Monk punches impaler@2,2",
    acts: [
      dragon(
        "7,3",
        4,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        3,
        2,
        [
          [NEC_LOW, 145, 0],
          [NEC_ROW, 800, 700, "Idle"],
          [IMP_ROW, 240, 190, "IdleWeak"],
        ],
        [DAMAGE, KO_PUNCH, DAMAGE, HERETIC_DIES],
        false,
      ),
      dart(2, 3, 700, 300, "IdleWeak", true),
      dragon(
        "6,2",
        1,
        3,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 300, 0],
          [IMP_ROW, 190, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      wins(monkPunches(0, 6), false),
    ],
    falling: [IMP_NEAR],
  },
  {
    name: "dragon at 7,3, the Windblade to 6,3, the Windblade slashes impaler@6,2, the Windblade slashes necromancer@5,2, dragon at 5,2",
    acts: [
      dragon(
        "7,3",
        4,
        0,
        [
          [PRIEST_LOW, 200, 0],
          [NEC_LOW, 480, 145, "IdleWeak"],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      walks("6,3", 3, 2),
      slash(
        IMP_ROW,
        2,
        2,
        [
          [IMP_ROW, 240, 40, "IdleWeak"],
          [NEC_ROW, 800, 700, "Idle"],
          [NEC_LOW, 145, 95, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      slash(
        NEC_ROW,
        1,
        2,
        [
          [NEC_ROW, 700, 500, "Idle"],
          [NEC_LOW, 95, 0],
          [IMP_ROW, 40, 0],
        ],
        [DAMAGE, DAMAGE, KO_PUNCH, KO_PUNCH, IMPALER_DIES, HERETIC_DIES],
        false,
      ),
      wins(
        dragon(
          "5,2",
          0,
          4,
          [
            [IMP_NEAR, 200, 0],
            [PRIEST_ROW, 240, 0],
            [NEC_ROW, 500, 0],
          ],
          [
            DAMAGE,
            KO_PUNCH,
            DAMAGE,
            KO_PUNCH,
            IMPALER_DIES,
            HERETIC_DIES,
            DAMAGE,
            KO_PUNCH,
            HERETIC_DIES,
          ],
        ),
        false,
      ),
    ],
    falling: [NEC_ROW],
  },
  {
    name: "the Poisoner darts necromancer@5,2, dragon at 6,2, the Windblade slashes necromancer@5,3, dragon at 7,3, the Monk punches impaler@2,2",
    acts: [
      dart(4, 0, 800, 600, "Idle", false),
      dragon(
        "6,2",
        3,
        0,
        [
          [PRIEST_ROW, 240, 0],
          [NEC_ROW, 600, 0],
          [IMP_ROW, 240, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      slash(
        NEC_LOW,
        2,
        3,
        [
          [NEC_LOW, 480, 280, "IdleWeak"],
          [PRIEST_LOW, 200, 100, "IdleWeak"],
        ],
        [DAMAGE, DAMAGE],
        false,
      ),
      dragon(
        "7,3",
        1,
        3,
        [
          [PRIEST_LOW, 100, 0],
          [NEC_LOW, 280, 0],
          [IMP_LOW, 160, 0],
        ],
        [
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          HERETIC_DIES,
          HERETIC_DIES,
          DAMAGE,
          KO_PUNCH,
          IMPALER_DIES,
        ],
      ),
      wins(monkPunches(0, 6), false),
    ],
    falling: [IMP_NEAR],
  },
];

describe("challenge125 Dragon Breath", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge125",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(MONK, 1000, 1000, "IdleFull"),
          standing(POISONER, 650, 650, "IdleFull"),
          standing(SWORD, 800, 800, "IdleFull"),
          standing(PRIEST_LOW, 200, 800, "IdleWeak"),
          standing(NEC_LOW, 480, 800, "Idle"),
          standing(IMP_LOW, 160, 800, "IdleWeak"),
          standing(IMP_NEAR, 200, 800, "IdleWeak"),
          standing(PRIEST_ROW, 240, 800, "IdleWeak"),
          standing(NEC_ROW, 800, 800, "IdleFull"),
          standing(IMP_ROW, 240, 800, "IdleWeak"),
        ]);
        deepEqual(board.game.rack, [
          "dragon",
          "dragon",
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
      SHAOLIN_SOUNDS_MISSING,
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge125",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [MONK, "1,1"],
            [POISONER, "3,0"],
            [SWORD, "6,4"],
            [MONK, "0,1"],
            [SWORD, "7,4"],
          ],
          "6,3",
        );
      },
      SHAOLIN_SOUNDS_MISSING,
    ));

  it(`wins: ${LINES[0]!.name}`, () =>
    withBoard(
      "challenge125",
      (board) => plays(board, LINES[0]!),
      SHAOLIN_SOUNDS_MISSING,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    for (const line of LINES.slice(1)) {
      it(line.name, () =>
        withBoard(
          "challenge125",
          (board) => plays(board, line),
          SHAOLIN_SOUNDS_MISSING,
        ),
      );
    }
  });
});
