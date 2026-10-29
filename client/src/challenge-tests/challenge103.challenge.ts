// Meet Team Fortress 7/7 - the division's last - "Teamwork, Please": a
// medic on a Defense square, a sniper on a Power square, a heavy and a
// pyro, with a crystal of their own, against ten knights, three archers
// and a crystal at 4.45% behind two of the archers; destroy the crystal
// within 5 AP. See harness.ts for how the board is played and what each
// Step records, and expected.ts for what every challenge shares.
//
// The crystal's 400 HP sits in row 2 behind archer@5,2 (at 25%) and
// archer@6,2 (at 50%), which block any shot at it. Every win clears the
// row and stomps a body or two on the way: a TF2 unit wins an action point
// back for every body it walks onto (re/README.md "The TF2 stomp's action
// point"), which is what makes room for six or seven actions. Either the
// medic shoots the near archer out and walks onto its body, the sniper
// shoots the far one out along the row (re/README.md "The TF2 sniper's
// row"), and the two of them take the crystal; or the pyro walks round to
// 5,2 and flames down the row (re/README.md "The TF2 pyro's pierce"),
// linked by the medic or not; or it walks right round to 7,4 and flames
// up column 7 through a knight to the crystal. The heavy never comes into
// it.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CONTINUE_ONLY,
  CRYSTAL_KILL,
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  PONDER,
  SELECT,
  TF2_SOUNDS_MISSING,
  endsInVictory,
  goalNote,
  moved,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const MEDIC = "tf2a-medic@3,2";
const SNIPER = "tf2a-sniper@0,2";
const HEAVY = "tf2a-heavy@1,0";
const PYRO = "tf2a-pyro@1,4";
const OWN_CRYSTAL = "Crystal@1,2";
const NEAR_ARCHER = "archer@5,2";
const FAR_ARCHER = "archer@6,2";
const CRYSTAL = "Crystal@7,2";
/** The player's side, all cheering the win - the crystal too. */
const TEAM = [MEDIC, SNIPER, HEAVY, PYRO, OWN_CRYSTAL];
/** The enemy, in the board's order. */
const ENEMIES = [
  NEAR_ARCHER,
  "knight@4,0",
  "knight@4,4",
  "knight@5,1",
  "knight@5,3",
  "archer@6,1",
  FAR_ARCHER,
  "archer@6,3",
  "knight@7,1",
  "knight@7,3",
  "knight@8,0",
  "knight@8,4",
  CRYSTAL,
];
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const ARCHER_DEATH = "sound/Civ_Death_Archer_Element.mp3";
const CRYSTAL_HIT = "sound/Game_Crystal_Damage_1.mp3";
const CRYSTAL_BREAKS = "sound/Game_Crystal_Destroy.mp3";
const NEEDLES = "sound/TF2_Medic_Attack_Main.mp3";
const FLAME = "sound/TF2_Pyro_MainAttack.mp3";
/**
 * The ending has the player's own crystal cheer, which its puppet has no
 * clip for - the same gap as expected.ts's CRYSTALS_CANT_CELEBRATE. The
 * enemy's is knocked out by then.
 */
const KNOWN_GAPS = [
  ...TF2_SOUNDS_MISSING,
  "Crystal@1,2 showed Cheer, which it has no clip for",
];

/** A unit hit, with its HP before and after. */
type Hit = [unit: string, from: number, to: number];
/** What a player does, and the Step it makes. */
type Act = [action: string, step: Step];

/** `step(ap, changes)`, `ko` units already knocked out. */
function after(ap: number, ko: number, changes: Partial<Step>): Step {
  return { ...step(ap, changes), koCount: [ko, ko] };
}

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
 * The medic's needle gun, from 3,2, at the near archer two squares off:
 * 200 Power, magic - the archer's Defense square does nothing against it -
 * for the 200 it has. The gun's six needles each sound a hit; the archer
 * flinches at the first five and falls at the sixth.
 */
function needles(ap: number, ko: number): Act {
  return [
    `${MEDIC} attacks ${NEAR_ARCHER}`,
    {
      ...step(ap, {
        units: { [NEAR_ARCHER]: { hp: [200, 0], knockedOut: true } },
        clips: {
          [MEDIC]: ["IdleActive", "Attack", "IdleFull"],
          [NEAR_ARCHER]: [...Array<AnimName>(5).fill("Damaged"), ...FALLS],
        },
        sounds: [
          SELECT,
          PONDER,
          NEEDLES,
          ...Array<string>(6).fill(DAMAGE),
          KO_PUNCH,
          ARCHER_DEATH,
        ],
        flyouts: [`200 over ${NEAR_ARCHER}`],
      }),
      koCount: [ko, ko + 1],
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

/** Who lies where a walk stomps a body, and the square's own sound. */
const BODIES: Record<string, { body: string; landing: string }> = {
  // 5,2 is a Defense square, 6,2 a Resist square.
  "5,2": { body: NEAR_ARCHER, landing: "sound/Game_Land_Shield.mp3" },
  "6,2": { body: FAR_ARCHER, landing: "sound/Tile_Resist_Magic.mp3" },
};

/**
 * `unit` walking from `from` onto the archer's body at `to`: the walk
 * costs its action point, and stomping the body wins it straight back.
 */
function stomps(
  unit: string,
  to: string,
  from: string,
  ap: number,
  ko: number,
): Act {
  const walked = moved(unit, to, ap, from);
  const { body, landing } = BODIES[to]!;
  return [
    `${unit} moves to ${to}`,
    {
      ...walked,
      ap: [ap, ap],
      koCount: [ko, ko],
      units: { ...walked.units, [body]: { removed: true } },
      sounds: [...walked.sounds, landing, "sound/KO_Player_Stomp.mp3"],
    },
  ];
}

/**
 * The medic links to the pyro, at full health: the ubercharge, its Power
 * x1.5 (re/README.md "The TF2 medic's link"), and nothing healed. The
 * pyro plays the buff's UpgradeScroll.
 */
function links(ap: number, ko: number): Act {
  return [
    `${MEDIC} heals ${PYRO}`,
    after(ap, ko, {
      clips: {
        [MEDIC]: ["IdleActive", "Ability", "IdleFull"],
        [PYRO]: ["UpgradeScroll", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/TF2_Ubercharge.mp3",
        "sound/TF2_Medic_Heal.mp3",
      ],
    }),
  ];
}

/**
 * The sniper's shot along row 2 at `target`, from `hp`: his 100 Power and
 * the Power square's 100 make 200, a big attack (over 1.6 x 100) - Aim
 * Bot! - and physical, so the far archer's Resist square does nothing:
 * 200, half the far archer and half the crystal. The crystal sounds its
 * own hit rather than a damage sound, and its breaking instead of a fall.
 */
function aimBot(target: string, hp: number, ap: number, ko: number): Act {
  const left = hp - 200;
  const crystal = target === CRYSTAL;
  return [
    `${SNIPER} attacks ${target}`,
    {
      ...step(ap, {
        units: hitUnits([[target, hp, left]]).units,
        clips: {
          [SNIPER]: ["IdleActive", "AttackBig", "IdleFull"],
          [target]: left ? ["Damaged", "IdleWeak"] : FALLS,
        },
        sounds: [
          SELECT,
          PONDER,
          "sound/TF2_Sniper_Fire_BigAttack.mp3",
          ...(crystal
            ? [left ? CRYSTAL_HIT : CRYSTAL_BREAKS]
            : [DAMAGE, ...(left ? [] : [KO_PUNCH, ARCHER_DEATH])]),
        ],
        flyouts: [`200 over ${target}`],
        banners: [`Aim Bot! over ${SNIPER}`],
      }),
      koCount: [ko, left ? ko : ko + 1],
    },
  ];
}

/**
 * The medic's 200 at the crystal, from `hp`: from 5,2, two squares off,
 * the needle gun's six needles, each a hit on the crystal; from 6,2,
 * beside it, a single swing (AttackMelee).
 */
function medicHitsCrystal(
  from: string,
  hp: number,
  ap: number,
  ko: number,
): Act {
  const left = hp - 200;
  const melee = from === "6,2";
  const hits = melee ? 1 : 6;
  return [
    `${MEDIC} attacks ${CRYSTAL}`,
    {
      ...step(ap, {
        units: hitUnits([[CRYSTAL, hp, left]]).units,
        clips: {
          [MEDIC]: ["IdleActive", melee ? "AttackMelee" : "Attack", "IdleFull"],
          [CRYSTAL]: left
            ? [...Array<AnimName>(hits).fill("Damaged"), "IdleWeak"]
            : [...Array<AnimName>(hits - 1).fill("Damaged"), ...FALLS],
        },
        sounds: [
          SELECT,
          PONDER,
          melee ? "sound/TF2_Medic_melee.mp3" : NEEDLES,
          ...Array<string>(left ? hits : hits - 1).fill(CRYSTAL_HIT),
          ...(left ? [] : [CRYSTAL_BREAKS]),
        ],
        flyouts: [`200 over ${CRYSTAL}`],
      }),
      koCount: [ko, left ? ko : ko + 1],
    },
  ];
}

/**
 * The pyro's flame at `target`, landing `hits` - the target's first. From
 * 5,2 it burns along row 2 as far as it reaches, two squares: the far
 * archer and the crystal. From 5,4 it burns up column 5, the knight at 5,3
 * and the near archer; from 7,4 up column 7, the knight at 7,3 and the
 * crystal; from 4,3 it reaches the near archer alone. Its 300 Power is
 * magic: the far archer's Resist square takes 20% off (240), the knights
 * have no Resist (300), and nothing has much left. Linked, it's 450, and
 * 360 on the far archer. The crystal sounds its own hit, or its breaking
 * after any knockout's punch.
 */
function flame(target: string, hits: Hit[], ap: number, ko: number): Act {
  const { units, knockedOut } = hitUnits(hits);
  const clipsOf = (unit: string, to: number): AnimName[] => {
    if (to === 0) return FALLS;
    if (unit === CRYSTAL) return ["Damaged", "IdleWeak"];
    return [
      "DamagedMagic",
      to * 2 > (unit.startsWith("knight") ? 1000 : 800) ? "Idle" : "IdleWeak",
    ];
  };
  const crystal = hits.find(([unit]) => unit === CRYSTAL);
  const fallen = knockedOut.filter((unit) => unit !== CRYSTAL);
  return [
    `${PYRO} attacks ${target}`,
    {
      ...step(ap, {
        units,
        clips: {
          [PYRO]: ["IdleActive", "Attack", "IdleFull"],
          ...Object.fromEntries(
            hits.map(([unit, , to]) => [unit, clipsOf(unit, to)]),
          ),
        },
        sounds: [
          SELECT,
          PONDER,
          FLAME,
          DAMAGE,
          ...fallen.map(() => KO_PUNCH),
          ...(crystal ? [crystal[2] ? CRYSTAL_HIT : CRYSTAL_BREAKS] : []),
          ...fallen
            .filter((unit) => unit.startsWith("archer"))
            .map(() => ARCHER_DEATH),
        ],
        flyouts: hits.map(([unit, from, to]) => `${from - to} over ${unit}`),
      }),
      koCount: [ko, ko + knockedOut.length],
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
   * busy 1.5s into the ending (see winning() in expected.ts) - after a
   * shot or the needles, not after the pyro's flame.
   */
  stingHeard?: boolean;
}

/**
 * Plays `line`. Its last act wins: the player's side cheers, and every
 * enemy still standing takes it badly (Defeated). The ending finds the
 * dock as it started, empty, and the card - the division's last - has
 * nowhere further to go.
 */
async function plays(board: Board, line: Line): Promise<void> {
  await board.tapNote();
  const knockedOut = new Set<string>();
  const gone = new Set<string>();
  for (const [i, [action, expected]] of line.acts.entries()) {
    for (const [unit, change] of Object.entries(expected.units)) {
      if (change.knockedOut) knockedOut.add(unit);
      if (change.removed) gone.add(unit);
    }
    const standingEnemies = ENEMIES.filter((unit) => !knockedOut.has(unit));
    let wanted = expected;
    if (i === line.acts.length - 1) {
      const won = winning(expected, TEAM, line.stingHeard);
      const clips = { ...won.clips };
      for (const unit of standingEnemies) {
        clips[unit] = [...(clips[unit] ?? []), "Defeated"];
      }
      wanted = { ...won, clips };
    }
    deepEqual(await board.act(action), wanted);
  }
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge103",
    {
      ...Object.fromEntries(TEAM.map((unit) => [unit, "Cheer"])),
      ...Object.fromEntries(
        ENEMIES.filter((unit) => !gone.has(unit)).map((unit) => [
          unit,
          !knockedOut.has(unit)
            ? "Defeated"
            : line.falling.includes(unit)
              ? "KnockedOut"
              : "KnockedOutIdle",
        ]),
      ),
    },
    CONTINUE_ONLY,
    "leave",
  );
}

/**
 * The win test's line: the medic shoots the near archer out and walks onto
 * its body, the sniper shoots the far one out, and the two of them take
 * the crystal's 400 between them.
 */
const TEAMWORK: Line = {
  name: "wins: the medic shoots the near archer out and walks onto its body, the sniper shoots the far one out, and the medic and the sniper break the crystal between them",
  acts: [
    needles(4, 0),
    stomps(MEDIC, "5,2", "3,2", 4, 1),
    aimBot(FAR_ARCHER, 400, 3, 1),
    aimBot(FAR_ARCHER, 200, 2, 1),
    medicHitsCrystal("5,2", 400, 1, 2),
    aimBot(CRYSTAL, 200, 0, 2),
  ],
  falling: [CRYSTAL],
  stingHeard: true,
};

// Every other way to win the search found (see the top of expected.ts):
// one line for each position the winning blow is struck from, and each
// blow from there.
const OTHER_WINS: Line[] = [
  // The medic and the sniper, the medic shooting first, the order of the
  // rest and who takes the crystal varying. Stepping onto the far
  // archer's body at 6,2 too, the medic swings at the crystal beside it.
  {
    name: "the medic shoots archer@5,2, the medic walks onto the body at 5,2, the sniper shoots archer@6,2 twice, then the medic shoots the crystal twice",
    acts: [
      needles(4, 0),
      stomps(MEDIC, "5,2", "3,2", 4, 1),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      medicHitsCrystal("5,2", 400, 1, 2),
      medicHitsCrystal("5,2", 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the medic walks onto the body at 5,2, the sniper shoots archer@6,2 twice, the sniper shoots the crystal, the medic walks onto the body at 6,2, then the medic shoots the crystal",
    acts: [
      needles(4, 0),
      stomps(MEDIC, "5,2", "3,2", 4, 1),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      aimBot(CRYSTAL, 400, 1, 2),
      stomps(MEDIC, "6,2", "5,2", 1, 2),
      medicHitsCrystal("6,2", 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the medic walks onto the body at 5,2, the sniper shoots archer@6,2 twice, the medic shoots the crystal, the medic walks onto the body at 6,2, then the sniper shoots the crystal",
    acts: [
      needles(4, 0),
      stomps(MEDIC, "5,2", "3,2", 4, 1),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      medicHitsCrystal("5,2", 400, 1, 2),
      stomps(MEDIC, "6,2", "5,2", 1, 2),
      aimBot(CRYSTAL, 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the medic walks onto the body at 5,2, the sniper shoots archer@6,2 twice, the medic walks onto the body at 6,2, then the medic shoots the crystal twice",
    acts: [
      needles(4, 0),
      stomps(MEDIC, "5,2", "3,2", 4, 1),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      stomps(MEDIC, "6,2", "5,2", 2, 2),
      medicHitsCrystal("6,2", 400, 1, 2),
      medicHitsCrystal("6,2", 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the medic walks onto the body at 5,2, the sniper shoots archer@6,2 twice, the medic walks onto the body at 6,2, the medic shoots the crystal, then the sniper shoots the crystal",
    acts: [
      needles(4, 0),
      stomps(MEDIC, "5,2", "3,2", 4, 1),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      stomps(MEDIC, "6,2", "5,2", 2, 2),
      medicHitsCrystal("6,2", 400, 1, 2),
      aimBot(CRYSTAL, 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the medic walks onto the body at 5,2, the sniper shoots archer@6,2 twice, the medic walks onto the body at 6,2, the sniper shoots the crystal, then the medic shoots the crystal",
    acts: [
      needles(4, 0),
      stomps(MEDIC, "5,2", "3,2", 4, 1),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      stomps(MEDIC, "6,2", "5,2", 2, 2),
      aimBot(CRYSTAL, 400, 1, 2),
      medicHitsCrystal("6,2", 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the medic walks onto the body at 5,2, the sniper shoots archer@6,2 twice, the medic walks onto the body at 6,2, then the sniper shoots the crystal twice",
    acts: [
      needles(4, 0),
      stomps(MEDIC, "5,2", "3,2", 4, 1),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      stomps(MEDIC, "6,2", "5,2", 2, 2),
      aimBot(CRYSTAL, 400, 1, 2),
      aimBot(CRYSTAL, 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the medic walks onto the body at 5,2, the sniper shoots archer@6,2 twice, the sniper shoots the crystal, then the medic shoots the crystal",
    acts: [
      needles(4, 0),
      stomps(MEDIC, "5,2", "3,2", 4, 1),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      aimBot(CRYSTAL, 400, 1, 2),
      medicHitsCrystal("5,2", 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the medic walks onto the body at 5,2, the sniper shoots archer@6,2 twice, then the sniper shoots the crystal twice",
    acts: [
      needles(4, 0),
      stomps(MEDIC, "5,2", "3,2", 4, 1),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      aimBot(CRYSTAL, 400, 1, 2),
      aimBot(CRYSTAL, 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the sniper shoots archer@6,2, the medic walks onto the body at 5,2, the sniper shoots archer@6,2, the sniper shoots the crystal, then the medic shoots the crystal",
    acts: [
      needles(4, 0),
      aimBot(FAR_ARCHER, 400, 3, 1),
      stomps(MEDIC, "5,2", "3,2", 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      aimBot(CRYSTAL, 400, 1, 2),
      medicHitsCrystal("5,2", 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the sniper shoots archer@6,2, the medic walks onto the body at 5,2, the sniper shoots archer@6,2, then the sniper shoots the crystal twice",
    acts: [
      needles(4, 0),
      aimBot(FAR_ARCHER, 400, 3, 1),
      stomps(MEDIC, "5,2", "3,2", 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      aimBot(CRYSTAL, 400, 1, 2),
      aimBot(CRYSTAL, 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the sniper shoots archer@6,2 twice, the medic walks onto the body at 5,2, the sniper shoots the crystal, then the medic shoots the crystal",
    acts: [
      needles(4, 0),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      stomps(MEDIC, "5,2", "3,2", 2, 2),
      aimBot(CRYSTAL, 400, 1, 2),
      medicHitsCrystal("5,2", 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the sniper shoots archer@6,2 twice, the medic walks onto the body at 5,2, then the sniper shoots the crystal twice",
    acts: [
      needles(4, 0),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      stomps(MEDIC, "5,2", "3,2", 2, 2),
      aimBot(CRYSTAL, 400, 1, 2),
      aimBot(CRYSTAL, 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the sniper shoots archer@6,2 twice, the sniper shoots the crystal, the medic walks onto the body at 5,2, then the medic shoots the crystal",
    acts: [
      needles(4, 0),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      aimBot(CRYSTAL, 400, 1, 2),
      stomps(MEDIC, "5,2", "3,2", 1, 2),
      medicHitsCrystal("5,2", 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the sniper shoots archer@6,2 twice, the sniper shoots the crystal, the medic walks onto the body at 5,2, then the sniper shoots the crystal",
    acts: [
      needles(4, 0),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      aimBot(CRYSTAL, 400, 1, 2),
      stomps(MEDIC, "5,2", "3,2", 1, 2),
      aimBot(CRYSTAL, 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  {
    name: "the medic shoots archer@5,2, the sniper shoots archer@6,2 twice, then the sniper shoots the crystal twice",
    acts: [
      needles(4, 0),
      aimBot(FAR_ARCHER, 400, 3, 1),
      aimBot(FAR_ARCHER, 200, 2, 1),
      aimBot(CRYSTAL, 400, 1, 2),
      aimBot(CRYSTAL, 200, 0, 2),
    ],
    falling: [CRYSTAL],
    stingHeard: true,
  },
  // The pyro walks round onto the near archer's body at 5,2 - shooting
  // it out first, or the medic does - and flames down row 2 through the
  // far archer to the crystal: twice, or once linked.
  {
    name: "the pyro walks to 3,4, the medic links the pyro, the pyro walks to 4,3, the pyro flames archer@5,2, the pyro walks onto the body at 5,2, then the pyro flames archer@6,2",
    acts: [
      walks(PYRO, "3,4", "1,4", 4, 0),
      links(3, 0),
      walks(PYRO, "4,3", "3,4", 2, 0),
      flame(NEAR_ARCHER, [[NEAR_ARCHER, 200, 0]], 1, 0),
      stomps(PYRO, "5,2", "4,3", 1, 1),
      flame(
        FAR_ARCHER,
        [
          [FAR_ARCHER, 400, 40],
          [CRYSTAL, 400, 0],
        ],
        0,
        1,
      ),
    ],
    falling: [CRYSTAL],
  },
  {
    name: "the medic shoots archer@5,2, the pyro walks to 3,4, the pyro walks to 5,4, the pyro walks onto the body at 5,2, the medic links the pyro, then the pyro flames the crystal",
    acts: [
      needles(4, 0),
      walks(PYRO, "3,4", "1,4", 3, 1),
      walks(PYRO, "5,4", "3,4", 2, 1),
      stomps(PYRO, "5,2", "5,4", 2, 1),
      links(1, 1),
      flame(
        CRYSTAL,
        [
          [CRYSTAL, 400, 0],
          [FAR_ARCHER, 400, 40],
        ],
        0,
        1,
      ),
    ],
    falling: [CRYSTAL],
  },
  {
    name: "the medic shoots archer@5,2, the pyro walks to 2,3, the pyro walks to 4,3, the pyro walks onto the body at 5,2, then the pyro flames archer@6,2 twice",
    acts: [
      needles(4, 0),
      walks(PYRO, "2,3", "1,4", 3, 1),
      walks(PYRO, "4,3", "2,3", 2, 1),
      stomps(PYRO, "5,2", "4,3", 2, 1),
      flame(
        FAR_ARCHER,
        [
          [FAR_ARCHER, 400, 160],
          [CRYSTAL, 400, 100],
        ],
        1,
        1,
      ),
      flame(
        FAR_ARCHER,
        [
          [FAR_ARCHER, 160, 0],
          [CRYSTAL, 100, 0],
        ],
        0,
        1,
      ),
    ],
    falling: [CRYSTAL],
  },
  {
    name: "the medic shoots archer@5,2, the pyro walks to 3,4, the pyro walks to 5,4, the pyro walks onto the body at 5,2, then the pyro flames the crystal twice",
    acts: [
      needles(4, 0),
      walks(PYRO, "3,4", "1,4", 3, 1),
      walks(PYRO, "5,4", "3,4", 2, 1),
      stomps(PYRO, "5,2", "5,4", 2, 1),
      flame(
        CRYSTAL,
        [
          [CRYSTAL, 400, 100],
          [FAR_ARCHER, 400, 160],
        ],
        1,
        1,
      ),
      flame(
        CRYSTAL,
        [
          [CRYSTAL, 100, 0],
          [FAR_ARCHER, 160, 0],
        ],
        0,
        1,
      ),
    ],
    falling: [CRYSTAL],
  },
  {
    name: "the pyro walks to 3,4, the pyro walks to 5,4, the pyro flames archer@5,2, the pyro walks onto the body at 5,2, the medic links the pyro, then the pyro flames archer@6,2",
    acts: [
      walks(PYRO, "3,4", "1,4", 4, 0),
      walks(PYRO, "5,4", "3,4", 3, 0),
      flame(
        NEAR_ARCHER,
        [
          [NEAR_ARCHER, 200, 0],
          ["knight@5,3", 1000, 700],
        ],
        2,
        0,
      ),
      stomps(PYRO, "5,2", "5,4", 2, 1),
      links(1, 1),
      flame(
        FAR_ARCHER,
        [
          [FAR_ARCHER, 400, 40],
          [CRYSTAL, 400, 0],
        ],
        0,
        1,
      ),
    ],
    falling: [CRYSTAL],
  },
  {
    name: "the pyro walks to 3,4, the pyro walks to 5,4, the pyro flames knight@5,3, the pyro walks onto the body at 5,2, the medic links the pyro, then the pyro flames the crystal",
    acts: [
      walks(PYRO, "3,4", "1,4", 4, 0),
      walks(PYRO, "5,4", "3,4", 3, 0),
      flame(
        "knight@5,3",
        [
          ["knight@5,3", 1000, 700],
          [NEAR_ARCHER, 200, 0],
        ],
        2,
        0,
      ),
      stomps(PYRO, "5,2", "5,4", 2, 1),
      links(1, 1),
      flame(
        CRYSTAL,
        [
          [CRYSTAL, 400, 0],
          [FAR_ARCHER, 400, 40],
        ],
        0,
        1,
      ),
    ],
    falling: [CRYSTAL],
  },
  {
    name: "the pyro walks to 3,4, the pyro walks to 5,4, the pyro flames archer@5,2, the pyro walks onto the body at 5,2, then the pyro flames archer@6,2 twice",
    acts: [
      walks(PYRO, "3,4", "1,4", 4, 0),
      walks(PYRO, "5,4", "3,4", 3, 0),
      flame(
        NEAR_ARCHER,
        [
          [NEAR_ARCHER, 200, 0],
          ["knight@5,3", 1000, 700],
        ],
        2,
        0,
      ),
      stomps(PYRO, "5,2", "5,4", 2, 1),
      flame(
        FAR_ARCHER,
        [
          [FAR_ARCHER, 400, 160],
          [CRYSTAL, 400, 100],
        ],
        1,
        1,
      ),
      flame(
        FAR_ARCHER,
        [
          [FAR_ARCHER, 160, 0],
          [CRYSTAL, 100, 0],
        ],
        0,
        1,
      ),
    ],
    falling: [CRYSTAL],
  },
  {
    name: "the pyro walks to 3,4, the pyro walks to 5,4, the pyro flames archer@5,2, the pyro walks onto the body at 5,2, the pyro flames archer@6,2, then the pyro flames the crystal",
    acts: [
      walks(PYRO, "3,4", "1,4", 4, 0),
      walks(PYRO, "5,4", "3,4", 3, 0),
      flame(
        NEAR_ARCHER,
        [
          [NEAR_ARCHER, 200, 0],
          ["knight@5,3", 1000, 700],
        ],
        2,
        0,
      ),
      stomps(PYRO, "5,2", "5,4", 2, 1),
      flame(
        FAR_ARCHER,
        [
          [FAR_ARCHER, 400, 160],
          [CRYSTAL, 400, 100],
        ],
        1,
        1,
      ),
      flame(
        CRYSTAL,
        [
          [CRYSTAL, 100, 0],
          [FAR_ARCHER, 160, 0],
        ],
        0,
        1,
      ),
    ],
    falling: [CRYSTAL],
  },
  // The pyro walks right round to 7,4 and flames up column 7, through
  // knight@7,3 to the crystal, twice.
  {
    name: "the pyro walks to 3,4, the pyro walks to 5,4, the pyro walks to 7,4, then the pyro flames knight@7,3 twice",
    acts: [
      walks(PYRO, "3,4", "1,4", 4, 0),
      walks(PYRO, "5,4", "3,4", 3, 0),
      walks(PYRO, "7,4", "5,4", 2, 0),
      flame(
        "knight@7,3",
        [
          ["knight@7,3", 1000, 700],
          [CRYSTAL, 400, 100],
        ],
        1,
        0,
      ),
      flame(
        "knight@7,3",
        [
          ["knight@7,3", 700, 400],
          [CRYSTAL, 100, 0],
        ],
        0,
        0,
      ),
    ],
    falling: [CRYSTAL],
  },
  {
    name: "the pyro walks to 3,4, the pyro walks to 5,4, the pyro walks to 7,4, then the pyro flames the crystal twice",
    acts: [
      walks(PYRO, "3,4", "1,4", 4, 0),
      walks(PYRO, "5,4", "3,4", 3, 0),
      walks(PYRO, "7,4", "5,4", 2, 0),
      flame(
        CRYSTAL,
        [
          [CRYSTAL, 400, 100],
          ["knight@7,3", 1000, 700],
        ],
        1,
        0,
      ),
      flame(
        CRYSTAL,
        [
          [CRYSTAL, 100, 0],
          ["knight@7,3", 700, 400],
        ],
        0,
        0,
      ),
    ],
    falling: [CRYSTAL],
  },
];

describe("challenge103 Teamwork, Please", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge103",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(CRYSTAL_KILL));
        deepEqual(board.units(), [
          standing(MEDIC, 800, 800, "IdleFull"),
          standing(SNIPER, 650, 650, "IdleFull"),
          standing(HEAVY, 1100, 1100, "IdleFull"),
          standing(PYRO, 800, 800, "IdleFull"),
          standing(OWN_CRYSTAL, 9000, 9000, "IdleFull"),
          // healthFraction 0.25 and 0.5: at or under half health, so
          // IdleWeak.
          standing(NEAR_ARCHER, 200, 800, "IdleWeak"),
          standing("knight@4,0", 1000, 1000, "IdleFull"),
          standing("knight@4,4", 1000, 1000, "IdleFull"),
          standing("knight@5,1", 1000, 1000, "IdleFull"),
          standing("knight@5,3", 1000, 1000, "IdleFull"),
          standing("archer@6,1", 800, 800, "IdleFull"),
          standing(FAR_ARCHER, 400, 800, "IdleWeak"),
          standing("archer@6,3", 800, 800, "IdleFull"),
          standing("knight@7,1", 1000, 1000, "IdleFull"),
          standing("knight@7,3", 1000, 1000, "IdleFull"),
          standing("knight@8,0", 1000, 1000, "IdleFull"),
          standing("knight@8,4", 1000, 1000, "IdleFull"),
          // healthFraction 0.0445: 9000 x 0.0445 = 400.5, truncated and
          // rounded to the nearest 5.
          standing(CRYSTAL, 400, 9000, "IdleWeak"),
        ]);
        deepEqual(board.game.rack, [null, null, null, null, null, null]);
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
      "challenge103",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [HEAVY, "2,0"],
            [HEAVY, "2,1"],
            [PYRO, "2,4"],
            [PYRO, "3,4"],
            [PYRO, "3,3"],
          ],
          "2,3",
        );
      },
      TF2_SOUNDS_MISSING,
    ));

  it(TEAMWORK.name, () =>
    withBoard("challenge103", (board) => plays(board, TEAMWORK), KNOWN_GAPS),
  );

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge103", (board) => plays(board, line), KNOWN_GAPS),
      );
    }
  });
});
