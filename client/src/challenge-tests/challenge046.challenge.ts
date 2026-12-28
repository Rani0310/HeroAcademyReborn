// Meet the Tribe 2/7, "Pain Train": a shaman, an axe thrower, a witch and
// a warrior, with two typhoons and two meats on the dock, against a
// bazooka, a gunner, a grenadier and an engineer lined up on row 3, the
// gunner at 60% and the rest at 12.5-25%; knock out all four within 5 AP.
// See harness.ts for how the board is played and what each Step records,
// and expected.ts for what every challenge shares.
//
// Every win knocks out the gunner and then explodes its body (re/README.md
// "The witch's corpse explosion"): the blast, 100 of magic, takes the
// bazooka's 80 and the grenadier's 100 on either side of it. The gunner's
// 480 needs a meat (Power x2.75) on the witch or the shaman, or the axe
// thrower, whose throws only reach it once a typhoon has swept the row two
// squares left (re/README.md "The typhoon: a cast's push, and its sweep").
// The engineer, out on 6,3, falls to the shaman's or the witch's 200 from
// close enough: the shaman walks up, or the witch walks to 4,2, or the
// typhoon brings the engineer to her.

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
  TEAM_KILL,
  TRIBE,
  WHEEL,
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

const SHAMAN = "shaman@5,1";
const AXE = "axethrower@2,1";
const WITCH = "witch@3,1";
const GUNNER = "gunner@4,3";
const ENGINEER = "engineer@6,3";
// The DWF_Damage set's first variant (see DAMAGE in expected.ts).
const DWARF_DAMAGE = "sound/DWF_Damaged_01.mp3";
const GUNNER_KO = "sound/DWF_Gunner_KO.mp3";
const STOMP = "sound/KO_Player_Stomp.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/** The four dwarves, in the board's order. */
const ENEMIES = ["bazooka@5,3", GUNNER, "grenadier@3,3", ENGINEER];
/** The player's four, all cheering the win. */
const TEAM = [SHAMAN, AXE, WITCH, "warrior@4,1"];

/** Where the typhoon can go: any square right of the row it has to sweep left. */
const TYPHOON_SQUARES = [7, 8].flatMap((x) =>
  [0, 1, 2, 3, 4].map((y) => `${x},${y}`),
);

/** What a player does, and the Step it makes. */
type Act = [action: string, step: Step];

/** `changes` as the Step of an action that spent one action point, leaving `ap`, with `ko` knocked out before it and `kos` by it. */
function acted(
  ap: number,
  ko: number,
  kos: number,
  changes: Partial<Step>,
): Step {
  return { ...step(ap, changes), koCount: [ko, ko + kos] };
}

/**
 * `unit` walking to `to` from where it started. 5,3 is where the bazooka
 * lies once the gunner's body has blown up: the walk stomps it off the
 * board.
 */
function walk(unit: string, to: string, ap: number, ko: number): Act {
  const walked = moved(unit, to, ap);
  const stomps = to === "5,3";
  return [
    `${unit} moves to ${to}`,
    {
      ...walked,
      units: stomps
        ? { ...walked.units, "bazooka@5,3": { removed: true } }
        : walked.units,
      sounds: stomps ? [...walked.sounds, STOMP] : walked.sounds,
      koCount: [ko, ko],
    },
  ];
}

/** A meat on `unit`: its Power x2.75 for its next attack. At full health, its heal does nothing. */
function meatOn(unit: string, ap: number, ko: number): Act {
  return [
    `meat on ${unit}`,
    acted(ap, ko, 0, {
      clips: { [unit]: ["UpgradeScroll", "IdleFull"] },
      sounds: ["sound/ORC_Meat_Pickup.mp3", "sound/ORC_Meat_Deploy.mp3"],
    }),
  ];
}

/**
 * The typhoon with the row standing, cast on `square`: all four slide two
 * squares left, each flinching with plain Damaged as it goes, the gunner
 * still above half health. Each flinch has its own damage sound, but from
 * column 8 two come close enough together for the set's 0.05s minimum gap
 * to hold one back.
 */
function sweep(square: string): Step {
  return acted(4, 0, 0, {
    units: {
      "bazooka@5,3": { at: ["5,3", "3,3"] },
      [GUNNER]: { at: ["4,3", "2,3"] },
      "grenadier@3,3": { at: ["3,3", "1,3"] },
      [ENGINEER]: { at: ["6,3", "4,3"] },
    },
    clips: {
      "bazooka@5,3": ["Damaged", "IdleWeak"],
      [GUNNER]: ["Damaged", "Idle"],
      "grenadier@3,3": ["Damaged", "IdleWeak"],
      [ENGINEER]: ["Damaged", "IdleWeak"],
    },
    sounds: [
      "sound/ORC_Horn_Pickup.mp3",
      "sound/ORC_Horn_Deploy.mp3",
      DWARF_DAMAGE,
      DWARF_DAMAGE,
      DWARF_DAMAGE,
      ...(square.startsWith("8,") ? [] : [DWARF_DAMAGE]),
    ],
  });
}

/**
 * The typhoon once the rest are down: the bodies of the bazooka and the
 * grenadier slide two squares left, lying still, farthest from the cast
 * first, and the engineer follows them to 4,3 - a body blocks a push, but
 * they're clear of its way by then (the cast pushes a body it doesn't stomp, re/README.md "The typhoon: a cast's push, and its
 * sweep").
 */
const SWEEPS_ENGINEER: Step = acted(1, 3, 0, {
  units: {
    "bazooka@5,3": { at: ["5,3", "3,3"] },
    "grenadier@3,3": { at: ["3,3", "1,3"] },
    [ENGINEER]: { at: ["6,3", "4,3"] },
  },
  clips: {
    "bazooka@5,3": ["KnockedOutIdle", "KnockedOutIdle"],
    "grenadier@3,3": ["KnockedOutIdle", "KnockedOutIdle"],
    [ENGINEER]: ["Damaged", "IdleWeak"],
  },
  sounds: [
    "sound/ORC_Horn_Pickup.mp3",
    "sound/ORC_Horn_Deploy.mp3",
    DWARF_DAMAGE,
  ],
});

/** Its plain attack on `target` with `hp` left - enough to knock it out - and that target's knockout cry, if it has one. */
function knocksOut(
  attacker: string,
  clip: AnimName,
  sounds: string[],
  target: string,
  hp: number,
  ap: number,
  ko: number,
): Act {
  return [
    `${attacker} attacks ${target}`,
    acted(ap, ko, 1, {
      units: { [target]: { hp: [hp, 0], knockedOut: true } },
      clips: {
        [attacker]: ["IdleActive", clip, "IdleFull"],
        [target]: FALLS,
      },
      sounds: [
        SELECT,
        PONDER,
        ...sounds,
        DWARF_DAMAGE,
        KO_PUNCH,
        ...(target === GUNNER ? [GUNNER_KO] : []),
      ],
      flyouts: [`${hp} over ${target}`],
    }),
  ];
}

/** The shaman's 200 on the engineer's 200, as magic it doesn't resist. */
function shamanTakesEngineer(ap: number, ko: number): Act {
  return knocksOut(
    SHAMAN,
    "Attack",
    ["sound/ORC_Shaman_Attack_ShortRange.mp3"],
    ENGINEER,
    200,
    ap,
    ko,
  );
}

/** The witch's 200 on the engineer's 200, as magic it doesn't resist. */
function witchTakesEngineer(ap: number, ko: number): Act {
  return knocksOut(
    WITCH,
    "Attack",
    ["sound/Orc_Witch_Attack.mp3"],
    ENGINEER,
    200,
    ap,
    ko,
  );
}

/** The witch's 200 on the gunner's last 80. */
function witchFinishesGunner(ap: number, ko: number): Act {
  return knocksOut(
    WITCH,
    "Attack",
    ["sound/Orc_Witch_Attack.mp3"],
    GUNNER,
    80,
    ap,
    ko,
  );
}

/** The axe thrower's plain throw on the gunner's last 80: Wounded, so no cut-down bonus, and its plain clip with its other cry. */
function axeFinishesGunner(ap: number, ko: number): Act {
  return knocksOut(
    AXE,
    "Attack",
    [
      "sound/ORC_AxeThrower_Attack_Alt.mp3",
      "sound/ORC_AxeThrower_Axe_Thrown.mp3",
    ],
    GUNNER,
    80,
    ap,
    ko,
  );
}

/**
 * The meat-fed attack that takes the gunner's 480 at once: a big attack
 * (AttackBig, and its name over the attacker). The witch and the shaman hit
 * for 550, the axe thrower for 550 and its cut-down bonus of 200, the
 * gunner being above half health.
 */
function bigOnGunner(
  attacker: typeof WITCH | typeof SHAMAN | typeof AXE,
  ap: number,
  ko: number,
): Act {
  const [sounds, banner] = {
    [WITCH]: [["sound/Orc_Witch_Big_Attack.mp3"], "Toil and Trouble!"],
    [SHAMAN]: [["sound/ORC_Shaman_Big_Attack.mp3"], "Crashing Wave!"],
    [AXE]: [
      [
        "sound/ORC_AxeThrower_Special.mp3",
        "sound/ORC_AxeThrower_Axe_Thrown.mp3",
      ],
      "Furious Scythe!",
    ],
  }[attacker] as [string[], string];
  const [action, knockout] = knocksOut(
    attacker,
    "AttackBig",
    sounds,
    GUNNER,
    480,
    ap,
    ko,
  );
  return [action, { ...knockout, banners: [`${banner} over ${attacker}`] }];
}

/**
 * The axe thrower's first throw at the gunner, swept to 2,3: its 200 Power
 * and its cut-down bonus of 200, the gunner being above half health - 400
 * of its 480. With the bonus it throws with its Ability clip.
 */
function axeCutsGunner(ap: number, ko: number): Act {
  return [
    `${AXE} attacks ${GUNNER}`,
    acted(ap, ko, 0, {
      units: { [GUNNER]: { hp: [480, 80] } },
      clips: {
        [AXE]: ["IdleActive", "Ability", "IdleFull"],
        [GUNNER]: ["Damaged", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_AxeThrower_Attack.mp3",
        "sound/ORC_AxeThrower_Axe_Thrown.mp3",
        DWARF_DAMAGE,
      ],
      flyouts: [`400 over ${GUNNER}`],
    }),
  ];
}

/**
 * The witch explodes the gunner's body: it's stomped off the board, and the
 * blast - half her 200 Power off a body of ordinary max HP, as magic -
 * takes the bazooka and the grenadier on either side of it. Her Ability
 * clip throws nothing.
 */
function explodesGunner(ap: number, ko: number): Act {
  return [
    `${WITCH} attacks ${GUNNER}`,
    acted(ap, ko, 2, {
      units: {
        "bazooka@5,3": { hp: [80, 0], knockedOut: true },
        "grenadier@3,3": { hp: [100, 0], knockedOut: true },
        [GUNNER]: { removed: true },
      },
      clips: {
        [WITCH]: ["IdleActive", "Ability", "IdleFull"],
        "bazooka@5,3": FALLS,
        "grenadier@3,3": FALLS,
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/Orc_Witch_Corpse.mp3",
        DWARF_DAMAGE,
        KO_PUNCH,
        KO_PUNCH,
        STOMP,
      ],
      flyouts: ["80 over bazooka@5,3", "100 over grenadier@3,3"],
    }),
  ];
}

/** The dock at the end: what's left of the two typhoons and two meats, a used one always the first of its pair. */
const TYPHOONS_LEFT = ["typhoon", "typhoon", null, "meat", null, null];
const MEATS_LEFT = [null, "typhoon", "meat", "meat", null, null];
const ONE_OF_EACH_LEFT = [null, "typhoon", null, "meat", null, null];

/** A winning line: its acts in order, the last of which wins, and how the ending finds the dock and the dwarves. */
interface Line {
  name: string;
  acts: Act[];
  rack: (string | null)[];
  /** Those still going down as the ending starts (see downed()): the last action's. */
  falling: string[];
  /** Stomped off the board on the way, besides the gunner's body. */
  gone?: string[];
}

/** Plays `line`; its last act wins, with all four cheering, and the ending's card goes on to Dwarf Go Boom (045). */
async function plays(board: Board, line: Line): Promise<void> {
  await board.tapNote();
  for (const [i, [action, expected]] of line.acts.entries()) {
    deepEqual(
      await board.act(action),
      i === line.acts.length - 1 ? winning(expected, TEAM) : expected,
    );
  }
  deepEqual(board.game.rack, line.rack);
  const gone = [GUNNER, ...(line.gone ?? [])];
  await endsInVictory(
    board,
    "challenge046",
    {
      ...Object.fromEntries(TEAM.map((unit) => [unit, "Cheer"])),
      ...downed(
        ENEMIES.filter((unit) => !gone.includes(unit)),
        line.falling,
      ),
    },
    NEXT_OR_BACK,
    nextBoard("challenge045", TRIBE),
  );
}

/** Those the gunner's body takes with it, and the engineer alone. */
const BLAST = ["bazooka@5,3", "grenadier@3,3"];
const LAST_ENGINEER = [ENGINEER];

const WIN: Line = {
  name: "wins: the typhoon sweeps the row into the axe thrower's reach, two axes knock out the gunner, and the witch takes the engineer and explodes the gunner's body",
  acts: [
    ["typhoon at 7,0", sweep("7,0")],
    axeCutsGunner(3, 0),
    axeFinishesGunner(2, 0),
    witchTakesEngineer(1, 1),
    explodesGunner(0, 2),
  ],
  rack: MEATS_LEFT,
  falling: BLAST,
};

const OTHER_WINS: Line[] = [
  // The typhoon first: the axe thrower's first throw and the witch's bolt
  // take the gunner, or a meat on the axe thrower does it in one.
  {
    name: "the typhoon, an axe and the witch's bolt knock out the gunner, she explodes its body, and then takes the engineer",
    acts: [
      ["typhoon at 7,0", sweep("7,0")],
      axeCutsGunner(3, 0),
      witchFinishesGunner(2, 0),
      explodesGunner(1, 1),
      witchTakesEngineer(0, 3),
    ],
    rack: MEATS_LEFT,
    falling: LAST_ENGINEER,
  },
  {
    name: "the typhoon, the witch takes the engineer, the axe thrower, fed a meat, knocks out the gunner, and she explodes its body",
    acts: [
      ["typhoon at 7,0", sweep("7,0")],
      witchTakesEngineer(3, 0),
      meatOn(AXE, 2, 1),
      bigOnGunner(AXE, 1, 1),
      explodesGunner(0, 2),
    ],
    rack: ONE_OF_EACH_LEFT,
    falling: BLAST,
  },
  {
    name: "the typhoon, the axe thrower, fed a meat, knocks out the gunner, the witch explodes its body, and then takes the engineer",
    acts: [
      ["typhoon at 7,0", sweep("7,0")],
      meatOn(AXE, 3, 0),
      bigOnGunner(AXE, 2, 0),
      explodesGunner(1, 1),
      witchTakesEngineer(0, 3),
    ],
    rack: ONE_OF_EACH_LEFT,
    falling: LAST_ENGINEER,
  },

  // The witch, fed a meat, knocks out the gunner from 3,1 and explodes its
  // body; the shaman walks up to the engineer - before or after.
  ...["6,1", "6,2"].flatMap((to) => [
    {
      name: `the shaman walks to ${to} and takes the engineer, and the witch, fed a meat, knocks out the gunner and explodes its body`,
      acts: [
        walk(SHAMAN, to, 4, 0),
        shamanTakesEngineer(3, 0),
        meatOn(WITCH, 2, 1),
        bigOnGunner(WITCH, 1, 1),
        explodesGunner(0, 2),
      ],
      rack: TYPHOONS_LEFT,
      falling: BLAST,
    },
    {
      name: `the shaman walks to ${to}, the witch, fed a meat, knocks out the gunner and explodes its body, and the shaman takes the engineer`,
      acts: [
        walk(SHAMAN, to, 4, 0),
        meatOn(WITCH, 3, 0),
        bigOnGunner(WITCH, 2, 0),
        explodesGunner(1, 1),
        shamanTakesEngineer(0, 3),
      ],
      rack: TYPHOONS_LEFT,
      falling: LAST_ENGINEER,
    },
  ]),
  {
    name: "the witch, fed a meat, knocks out the gunner and explodes its body, and the shaman walks onto the bazooka's body at 5,3 and takes the engineer",
    acts: [
      meatOn(WITCH, 4, 0),
      bigOnGunner(WITCH, 3, 0),
      explodesGunner(2, 1),
      walk(SHAMAN, "5,3", 1, 3),
      shamanTakesEngineer(0, 3),
    ],
    rack: TYPHOONS_LEFT,
    falling: LAST_ENGINEER,
    gone: ["bazooka@5,3"],
  },
  {
    name: "the witch, fed a meat, knocks out the gunner and explodes its body, and the typhoon brings the engineer to her",
    acts: [
      meatOn(WITCH, 4, 0),
      bigOnGunner(WITCH, 3, 0),
      explodesGunner(2, 1),
      ["typhoon at 7,0", SWEEPS_ENGINEER],
      witchTakesEngineer(0, 3),
    ],
    rack: ONE_OF_EACH_LEFT,
    falling: LAST_ENGINEER,
  },
  {
    name: "the witch walks to 4,2 and, fed a meat, knocks out the gunner, explodes its body and takes the engineer",
    acts: [
      walk(WITCH, "4,2", 4, 0),
      meatOn(WITCH, 3, 0),
      bigOnGunner(WITCH, 2, 0),
      explodesGunner(1, 1),
      witchTakesEngineer(0, 3),
    ],
    rack: TYPHOONS_LEFT,
    falling: LAST_ENGINEER,
  },

  // The shaman walks to 5,2 and, fed a meat, knocks out the gunner itself;
  // it takes the engineer before or after.
  {
    name: "the shaman walks to 5,2, takes the engineer, and, fed a meat, knocks out the gunner, and the witch explodes its body",
    acts: [
      walk(SHAMAN, "5,2", 4, 0),
      shamanTakesEngineer(3, 0),
      meatOn(SHAMAN, 2, 1),
      bigOnGunner(SHAMAN, 1, 1),
      explodesGunner(0, 2),
    ],
    rack: TYPHOONS_LEFT,
    falling: BLAST,
  },
  {
    name: "the shaman walks to 5,2 and, fed a meat, knocks out the gunner, the witch explodes its body, and the shaman takes the engineer",
    acts: [
      walk(SHAMAN, "5,2", 4, 0),
      meatOn(SHAMAN, 3, 0),
      bigOnGunner(SHAMAN, 2, 0),
      explodesGunner(1, 1),
      shamanTakesEngineer(0, 3),
    ],
    rack: TYPHOONS_LEFT,
    falling: LAST_ENGINEER,
  },
];

describe("challenge046 Pain Train", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge046", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing(SHAMAN, 800, 800, "IdleFull"),
        standing(AXE, 800, 800, "IdleFull"),
        standing(WITCH, 800, 800, "IdleFull"),
        standing("warrior@4,1", 800, 800, "IdleFull"),
        // healthFraction 0.125 of the bazooka's 650 is 81.25: 80. The
        // gunner's 0.6 is above half health, Idle; the rest IdleWeak.
        standing("bazooka@5,3", 80, 650, "IdleWeak"),
        standing(GUNNER, 480, 800, "Idle"),
        standing("grenadier@3,3", 100, 800, "IdleWeak"),
        standing(ENGINEER, 200, 800, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "typhoon",
        "typhoon",
        "meat",
        "meat",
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
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge046", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          [AXE, "1,1"],
          [AXE, "0,1"],
          ["warrior@4,1", "4,0"],
          [SHAMAN, "6,1"],
          [SHAMAN, "7,1"],
        ],
        "6,0",
      );
    }));

  it(WIN.name, () => withBoard("challenge046", (board) => plays(board, WIN)));

  it("the typhoon sweeps the row left from any square in columns 7 and 8, and the wheel takes it back", () =>
    withBoard("challenge046", async (board) => {
      await board.tapNote();
      for (const square of TYPHOON_SQUARES) {
        deepEqual(await board.act(`typhoon at ${square}`), sweep(square));
        deepEqual(await board.wheel(), {
          ...step(4, {
            units: {
              "bazooka@5,3": { at: ["3,3", "5,3"] },
              [GUNNER]: { at: ["2,3", "4,3"] },
              "grenadier@3,3": { at: ["1,3", "3,3"] },
              [ENGINEER]: { at: ["4,3", "6,3"] },
            },
            sounds: [WHEEL],
          }),
          ap: [4, 5],
        });
        deepEqual(board.game.rack, [
          "typhoon",
          "typhoon",
          "meat",
          "meat",
          null,
          null,
        ]);
      }
    }));

  it("with the rest down, the typhoon sweeps the engineer the same from any square in columns 7 and 8, and the wheel takes it back", () =>
    withBoard("challenge046", async (board) => {
      await board.tapNote();
      for (const [action] of [
        meatOn(WITCH, 4, 0),
        bigOnGunner(WITCH, 3, 0),
        explodesGunner(2, 1),
      ]) {
        await board.act(action);
      }
      for (const square of TYPHOON_SQUARES) {
        deepEqual(await board.act(`typhoon at ${square}`), SWEEPS_ENGINEER);
        deepEqual(await board.wheel(), {
          ...step(1, {
            units: {
              "bazooka@5,3": { at: ["3,3", "5,3"] },
              "grenadier@3,3": { at: ["1,3", "3,3"] },
              [ENGINEER]: { at: ["4,3", "6,3"] },
            },
            sounds: [WHEEL],
          }),
          ap: [1, 2],
          koCount: [3, 3],
        });
        deepEqual(board.game.rack, TYPHOONS_LEFT);
      }
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge046", (board) => plays(board, line)),
      );
    }
  });
});
