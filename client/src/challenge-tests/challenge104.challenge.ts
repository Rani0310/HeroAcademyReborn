// Meet Team Fortress 4/7, "Get Him!": a spy, a medic, a sniper, two
// soldiers, three demomen and two engineers, crowded around a void monk on
// a Resist square in front of its crystal; knock it out within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every challenge shares.
//
// The monk has 800 HP, 20 Defense and 20 Resist, and every square around
// it but the crystal's is a Resist square: magic does it 40% less there,
// and physical hits 20% less anywhere. The soldiers' rockets knock it back
// across the board, into reach of the engineers and the spy. Most wins
// wear it down with five hits - in one of them, the medic links the spy
// first (re/README.md "The TF2 medic's link"), so his knife does 240 from
// the front. The rest put the spy behind it to backstab it (re/README.md
// "The TF2 spy's backstab"): a rocket knocks it onto 4,3 or 4,1 and the
// demoman beside that makes way, or both rockets knock it onto 3,2 and the
// demoman at 4,2 does.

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

const SPY = "tf2a-spy@2,2";
const MEDIC = "tf2a-medic@0,2";
const LOW_SOLDIER = "tf2a-soldier@6,4";
const HIGH_SOLDIER = "tf2a-soldier@6,0";
const SNIPER = "tf2a-sniper@1,2";
const CRYSTAL = "MediumCrystal@6,2";
const MONK = "voidmonk@5,2";
/** The player's side, every one of them cheering the win. */
const TEAM = [
  SPY,
  MEDIC,
  LOW_SOLDIER,
  HIGH_SOLDIER,
  "tf2a-demoman@5,1",
  "tf2a-demoman@4,2",
  "tf2a-demoman@5,3",
  SNIPER,
  "tf2a-engineer@2,1",
  "tf2a-engineer@2,3",
];
/** The board's Resist squares, all in the middle. */
const RESIST_SQUARES = new Set([
  "5,2",
  "4,1",
  "4,3",
  "3,2",
  "3,1",
  "3,3",
  "4,2",
  "6,1",
  "6,3",
]);
const ON_RESIST = "sound/Tile_Resist_Magic.mp3";
const MONK_FALLS = "sound/DE-VoidMonk_Death.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
/**
 * The ending sends the enemy's crystal Defeated, which its puppet has no
 * clip for - the same gap as expected.ts's CRYSTALS_CANT_CELEBRATE.
 */
const KNOWN_GAPS = [
  ...TF2_SOUNDS_MISSING,
  "MediumCrystal@6,2 showed Defeated, which it has no clip for",
];

/** What a player does, and the Step it makes. */
type Act = [action: string, step: Step];

/**
 * A hit on the monk from `hp[0]` to `hp[1]`, by `attacker` playing `clip`
 * and sounding `sounds` (after the pick-up), its number floating up; the
 * monk flinches with `flinch` - DamagedUpgrade for a physical hit, which
 * its Defense meets, DamagedMagic for magic - and rests Idle above half
 * health, IdleWeak at or below it. Knocked out, it falls instead, with its
 * cry.
 */
function hitsMonk(
  attacker: string,
  hp: [number, number],
  clip: AnimName,
  flinch: AnimName,
  sounds: { before: string[]; after?: string[] },
  ap: number,
  ko: number,
  at?: [string, string],
): Act {
  const falls = hp[1] === 0;
  return [
    `${attacker} attacks ${MONK}`,
    {
      ...step(ap, {
        units: {
          [MONK]: {
            hp,
            ...(falls ? { knockedOut: true } : {}),
            ...(at ? { at } : {}),
          },
        },
        clips: {
          [attacker]: ["IdleActive", clip, "IdleFull"],
          [MONK]: falls
            ? FALLS
            : [flinch, hp[1] * 2 > 800 ? "Idle" : "IdleWeak"],
        },
        sounds: [
          SELECT,
          PONDER,
          ...sounds.before,
          DAMAGE,
          ...(falls ? [KO_PUNCH] : []),
          ...(sounds.after ?? []),
          ...(falls ? [MONK_FALLS] : []),
        ],
        flyouts: [`${hp[0] - hp[1]} over ${MONK}`],
      }),
      koCount: [ko, falls ? ko + 1 : ko],
    },
  ];
}

/**
 * A soldier's rocket: 300 Power, magic, which the monk's Resist and its
 * square's take 40% off - 180 - or, off a Resist square, 20%: 240. It
 * knocks the monk a square on away from the soldier, from `at[0]` to
 * `at[1]`, even diagonally; one that lands on a Resist square, still
 * standing, sounds the square.
 */
function rocket(
  soldier: string,
  hp: [number, number],
  at: [string, string],
  ap: number,
  ko: number,
): Act {
  const lands = hp[1] > 0 && RESIST_SQUARES.has(at[1]);
  return hitsMonk(
    soldier,
    hp,
    "Attack",
    "DamagedMagic",
    {
      before: ["sound/DWF_Bazooka_Fire.mp3", "sound/TF2_Soldier_Fire_Main.mp3"],
      after: [...(lands ? [ON_RESIST] : []), "sound/DWF_Bazooka_Explosion.mp3"],
    },
    ap,
    ko,
    at,
  );
}

/**
 * An engineer's shot: 200 Power, physical, which the monk's 20 Defense
 * takes 20% off, Resist square or not: 160 - or, upgraded (x1.3), 260
 * less 20%: 208, which rounds to 210.
 */
function spanner(
  engineer: string,
  hp: [number, number],
  ap: number,
  ko: number,
): Act {
  return hitsMonk(
    engineer,
    hp,
    "Attack",
    "DamagedUpgrade",
    { before: ["sound/TF2_Engineer_Attack_Main.mp3"] },
    ap,
    ko,
  );
}

/**
 * A demoman's grenade: 200 Power, magic, less the Resist and the square's
 * 40%: 120. Beside the monk it's a swing (`melee`, AttackMelee), without
 * the grenade's burst.
 */
function grenade(
  demoman: string,
  hp: [number, number],
  ap: number,
  ko: number,
  melee = false,
): Act {
  return hitsMonk(
    demoman,
    hp,
    melee ? "AttackMelee" : "Attack",
    "DamagedMagic",
    melee
      ? { before: ["sound/TF2_Demoman_Attack_melee.mp3"] }
      : {
          before: ["sound/TF2_Demoman_Attack_Main.mp3"],
          after: ["sound/DWF_Bazooka_Explosion.mp3"],
        },
    ap,
    ko,
  );
}

/**
 * The spy's knife: 200 Power, physical, less the monk's 20 Defense: 160
 * from the front. From behind - a greater x than the monk's - it's a
 * backstab (`backstab`): x4, 640, and his Ability clip. Linked by the
 * medic, x1.5 first: 240 from the front.
 */
function stab(
  hp: [number, number],
  ap: number,
  ko: number,
  backstab = false,
): Act {
  return hitsMonk(
    SPY,
    hp,
    backstab ? "Ability" : "Attack",
    "DamagedUpgrade",
    {
      before: [
        backstab
          ? "sound/TF2_Spy_BackStab.mp3"
          : "sound/TF2_Spy_MainAttack.mp3",
      ],
    },
    ap,
    ko,
  );
}

/**
 * The medic links to the spy, at full health: the ubercharge, his Power
 * x1.5 (re/README.md "The TF2 medic's link"). He plays the buff's
 * UpgradeScroll.
 */
function links(ap: number, ko: number): Act {
  return [
    `${MEDIC} heals ${SPY}`,
    {
      ...step(ap, {
        clips: {
          [MEDIC]: ["IdleActive", "Ability", "IdleFull"],
          [SPY]: ["UpgradeScroll", "IdleFull"],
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

/**
 * One engineer upgrades the other (re/README.md "The TF2 engineer's
 * upgrade"): tf2-gun, Power x1.3. The engineer's own UpgradeWeapon clip has
 * no sound of its own.
 */
function upgrades(
  engineer: string,
  other: string,
  ap: number,
  ko: number,
): Act {
  return [
    `${engineer} heals ${other}`,
    {
      ...step(ap, {
        clips: {
          [engineer]: ["IdleActive", "Ability", "IdleFull"],
          [other]: ["UpgradeWeapon", "IdleFull"],
        },
        sounds: [SELECT, PONDER, "sound/TF2_Engineer_Build.mp3"],
      }),
      koCount: [ko, ko],
    },
  ];
}

/** `unit` walking from `from` to `to`; a Resist square sounds as it lands. */
function walks(
  unit: string,
  to: string,
  from: string,
  ap: number,
  ko: number,
): Act {
  const walked = moved(unit, to, ap, from);
  return [
    `${unit} moves to ${to}`,
    {
      ...walked,
      koCount: [ko, ko],
      sounds: [
        ...walked.sounds,
        ...(RESIST_SQUARES.has(to) ? [ON_RESIST] : []),
      ],
    },
  ];
}

/** A winning line: its acts in order, the last of which wins. */
interface Line {
  name: string;
  acts: Act[];
  /** The monk's fall is over as the ending starts (see downed() in expected.ts) - after the engineers' and the spy's hits. */
  landed?: boolean;
}

/**
 * Plays `line`; its last act wins, with every one of the player's ten
 * cheering and the crystal taking it badly, and the ending's card goes on
 * to Line Them Up (105).
 */
async function plays(board: Board, line: Line): Promise<void> {
  await board.tapNote();
  for (const [i, [action, expected]] of line.acts.entries()) {
    let wanted = expected;
    if (i === line.acts.length - 1) {
      const won = winning(expected, TEAM);
      wanted = { ...won, clips: { ...won.clips, [CRYSTAL]: ["Defeated"] } };
    }
    deepEqual(await board.act(action), wanted);
  }
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge104",
    {
      ...Object.fromEntries(TEAM.map((unit) => [unit, "Cheer"])),
      [CRYSTAL]: "Defeated",
      [MONK]: line.landed ? "KnockedOutIdle" : "KnockedOut",
    },
    NEXT_OR_BACK,
    nextBoard("challenge105", TF2),
  );
}

/**
 * The win test's line, the one re/README.md tells: the spy steps toward
 * 5,3, a rocket from 6,0 knocks the monk back onto 4,3, the demoman at 5,3
 * makes way, and the spy, behind the monk, backstabs it.
 */
const GET_HIM: Line = {
  name: "wins: the spy steps up, a rocket knocks the void monk back to 4,3, the demoman beside it makes way, and the spy, behind it, backstabs it",
  acts: [
    walks(SPY, "3,3", "2,2", 4, 0),
    rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 3, 0),
    walks("tf2a-demoman@5,3", "6,3", "5,3", 2, 0),
    walks(SPY, "5,3", "3,3", 1, 0),
    stab([620, 0], 0, 0, true),
  ],
};

// Every other way to win the search found (see the top of expected.ts):
// one line for each position the winning blow is struck from, and each
// blow from there. With no dock, this board was searched with the rules'
// own move generator, which offers the same actions as the board and
// leaves the same position after every line of one or two of them; every
// win it found plays through the board too.
const OTHER_WINS: Line[] = [
  // The spy behind the monk, backstabbing it: a rocket knocks it onto
  // 4,3 or 4,1 and the demoman beside that makes way, or the two rockets
  // knock it onto 3,2 and the demoman at 4,2 makes way, in any order the
  // spy can still get there.
  {
    name: "the spy walks to 3,3, the soldier at 6,0 hits the void monk, the demoman from 5,3 walks to 5,4, the spy walks to 5,3, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,3", "2,2", 4, 0),
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 3, 0),
      walks("tf2a-demoman@5,3", "5,4", "5,3", 2, 0),
      walks(SPY, "5,3", "3,3", 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,3, the soldier at 6,0 hits the void monk, the demoman from 5,3 walks to 5,2, the spy walks to 5,3, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,3", "2,2", 4, 0),
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 3, 0),
      walks("tf2a-demoman@5,3", "5,2", "5,3", 2, 0),
      walks(SPY, "5,3", "3,3", 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,3, the soldier at 6,0 hits the void monk, the demoman from 5,3 walks to 7,3, the spy walks to 5,3, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,3", "2,2", 4, 0),
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 3, 0),
      walks("tf2a-demoman@5,3", "7,3", "5,3", 2, 0),
      walks(SPY, "5,3", "3,3", 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,3, the soldier at 6,0 hits the void monk, the demoman from 5,3 walks to 4,4, the spy walks to 5,3, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,3", "2,2", 4, 0),
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 3, 0),
      walks("tf2a-demoman@5,3", "4,4", "5,3", 2, 0),
      walks(SPY, "5,3", "3,3", 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,3, the demoman from 5,3 walks to 6,3, the spy walks to 5,3, the soldier at 6,0 hits the void monk, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,3", "2,2", 4, 0),
      walks("tf2a-demoman@5,3", "6,3", "5,3", 3, 0),
      walks(SPY, "5,3", "3,3", 2, 0),
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,3, the demoman from 5,3 walks to 5,4, the spy walks to 5,3, the soldier at 6,0 hits the void monk, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,3", "2,2", 4, 0),
      walks("tf2a-demoman@5,3", "5,4", "5,3", 3, 0),
      walks(SPY, "5,3", "3,3", 2, 0),
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,3, the demoman from 5,3 walks to 7,3, the spy walks to 5,3, the soldier at 6,0 hits the void monk, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,3", "2,2", 4, 0),
      walks("tf2a-demoman@5,3", "7,3", "5,3", 3, 0),
      walks(SPY, "5,3", "3,3", 2, 0),
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,3, the demoman from 5,3 walks to 4,4, the spy walks to 5,3, the soldier at 6,0 hits the void monk, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,3", "2,2", 4, 0),
      walks("tf2a-demoman@5,3", "4,4", "5,3", 3, 0),
      walks(SPY, "5,3", "3,3", 2, 0),
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,1, the soldier at 6,4 hits the void monk, the demoman from 5,1 walks to 6,1, the spy walks to 5,1, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,1", "2,2", 4, 0),
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 3, 0),
      walks("tf2a-demoman@5,1", "6,1", "5,1", 2, 0),
      walks(SPY, "5,1", "3,1", 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,1, the soldier at 6,4 hits the void monk, the demoman from 5,1 walks to 5,2, the spy walks to 5,1, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,1", "2,2", 4, 0),
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 3, 0),
      walks("tf2a-demoman@5,1", "5,2", "5,1", 2, 0),
      walks(SPY, "5,1", "3,1", 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,1, the soldier at 6,4 hits the void monk, the demoman from 5,1 walks to 5,0, the spy walks to 5,1, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,1", "2,2", 4, 0),
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 3, 0),
      walks("tf2a-demoman@5,1", "5,0", "5,1", 2, 0),
      walks(SPY, "5,1", "3,1", 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,1, the soldier at 6,4 hits the void monk, the demoman from 5,1 walks to 7,1, the spy walks to 5,1, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,1", "2,2", 4, 0),
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 3, 0),
      walks("tf2a-demoman@5,1", "7,1", "5,1", 2, 0),
      walks(SPY, "5,1", "3,1", 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,1, the soldier at 6,4 hits the void monk, the demoman from 5,1 walks to 4,0, the spy walks to 5,1, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,1", "2,2", 4, 0),
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 3, 0),
      walks("tf2a-demoman@5,1", "4,0", "5,1", 2, 0),
      walks(SPY, "5,1", "3,1", 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,1, the demoman from 5,1 walks to 6,1, the spy walks to 5,1, the soldier at 6,4 hits the void monk, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,1", "2,2", 4, 0),
      walks("tf2a-demoman@5,1", "6,1", "5,1", 3, 0),
      walks(SPY, "5,1", "3,1", 2, 0),
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,1, the demoman from 5,1 walks to 5,0, the spy walks to 5,1, the soldier at 6,4 hits the void monk, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,1", "2,2", 4, 0),
      walks("tf2a-demoman@5,1", "5,0", "5,1", 3, 0),
      walks(SPY, "5,1", "3,1", 2, 0),
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,1, the demoman from 5,1 walks to 7,1, the spy walks to 5,1, the soldier at 6,4 hits the void monk, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,1", "2,2", 4, 0),
      walks("tf2a-demoman@5,1", "7,1", "5,1", 3, 0),
      walks(SPY, "5,1", "3,1", 2, 0),
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the spy walks to 3,1, the demoman from 5,1 walks to 4,0, the spy walks to 5,1, the soldier at 6,4 hits the void monk, then the spy backstabs the void monk",
    acts: [
      walks(SPY, "3,1", "2,2", 4, 0),
      walks("tf2a-demoman@5,1", "4,0", "5,1", 3, 0),
      walks(SPY, "5,1", "3,1", 2, 0),
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 1, 0),
      stab([620, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 5,2, the spy walks to 4,2, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      walks("tf2a-demoman@4,2", "5,2", "4,2", 2, 0),
      walks(SPY, "4,2", "2,2", 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 4,3, the spy walks to 4,2, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      walks("tf2a-demoman@4,2", "4,3", "4,2", 2, 0),
      walks(SPY, "4,2", "2,2", 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 4,1, the spy walks to 4,2, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      walks("tf2a-demoman@4,2", "4,1", "4,2", 2, 0),
      walks(SPY, "4,2", "2,2", 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 3,3, the spy walks to 4,2, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      walks("tf2a-demoman@4,2", "3,3", "4,2", 2, 0),
      walks(SPY, "4,2", "2,2", 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 3,1, the spy walks to 4,2, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      walks("tf2a-demoman@4,2", "3,1", "4,2", 2, 0),
      walks(SPY, "4,2", "2,2", 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 4,4, the spy walks to 4,2, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      walks("tf2a-demoman@4,2", "4,4", "4,2", 2, 0),
      walks(SPY, "4,2", "2,2", 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 4,0, the spy walks to 4,2, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      walks("tf2a-demoman@4,2", "4,0", "4,2", 2, 0),
      walks(SPY, "4,2", "2,2", 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the demoman from 4,2 walks to 5,2, the spy walks to 4,2, the soldier at 6,0 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      walks("tf2a-demoman@4,2", "5,2", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the demoman from 4,2 walks to 4,3, the spy walks to 4,2, the soldier at 6,0 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      walks("tf2a-demoman@4,2", "4,3", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the demoman from 4,2 walks to 3,3, the spy walks to 4,2, the soldier at 6,0 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      walks("tf2a-demoman@4,2", "3,3", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the demoman from 4,2 walks to 3,1, the spy walks to 4,2, the soldier at 6,0 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      walks("tf2a-demoman@4,2", "3,1", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the demoman from 4,2 walks to 4,4, the spy walks to 4,2, the soldier at 6,0 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      walks("tf2a-demoman@4,2", "4,4", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the demoman from 4,2 walks to 4,0, the spy walks to 4,2, the soldier at 6,0 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      walks("tf2a-demoman@4,2", "4,0", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 5,2, the spy walks to 4,2, the soldier at 6,4 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      walks("tf2a-demoman@4,2", "5,2", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(LOW_SOLDIER, [620, 440], ["4,3", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 4,1, the spy walks to 4,2, the soldier at 6,4 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      walks("tf2a-demoman@4,2", "4,1", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(LOW_SOLDIER, [620, 440], ["4,3", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 3,3, the spy walks to 4,2, the soldier at 6,4 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      walks("tf2a-demoman@4,2", "3,3", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(LOW_SOLDIER, [620, 440], ["4,3", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 3,1, the spy walks to 4,2, the soldier at 6,4 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      walks("tf2a-demoman@4,2", "3,1", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(LOW_SOLDIER, [620, 440], ["4,3", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 4,4, the spy walks to 4,2, the soldier at 6,4 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      walks("tf2a-demoman@4,2", "4,4", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(LOW_SOLDIER, [620, 440], ["4,3", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,0 hits the void monk, the demoman from 4,2 walks to 4,0, the spy walks to 4,2, the soldier at 6,4 hits the void monk, then the spy backstabs the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      walks("tf2a-demoman@4,2", "4,0", "4,2", 3, 0),
      walks(SPY, "4,2", "2,2", 2, 0),
      rocket(LOW_SOLDIER, [620, 440], ["4,3", "3,2"], 1, 0),
      stab([440, 0], 0, 0, true),
    ],
  },
  // The spy linked by the medic, so his knife is 240 from the front.
  {
    name: "the medic links the spy at 2,2, the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, then the spy hits the void monk twice",
    acts: [
      links(4, 0),
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 3, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 2, 0),
      stab([440, 200], 1, 0),
      stab([200, 0], 0, 0),
    ],
    landed: true,
  },
  // The monk worn down: five hits, the rockets knocking it into reach of
  // the others.
  {
    name: "the soldier at 6,4 hits the void monk, the soldier from 6,4 walks to 4,4, the soldier at 4,4 hits the void monk, then the soldier at 6,0 hits the void monk twice",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      walks(LOW_SOLDIER, "4,4", "6,4", 3, 0),
      rocket(LOW_SOLDIER, [620, 440], ["4,1", "4,0"], 2, 0),
      rocket(HIGH_SOLDIER, [440, 200], ["4,0", "3,0"], 1, 0),
      rocket(HIGH_SOLDIER, [200, 0], ["3,0", "2,0"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the soldier at 6,4 hits the void monk, then the spy hits the void monk three times",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      rocket(LOW_SOLDIER, [620, 440], ["4,3", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      stab([280, 120], 1, 0),
      stab([120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk twice, then the demoman at 5,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      stab([280, 120], 1, 0),
      grenade("tf2a-demoman@5,1", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk twice, then the demoman at 4,2 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      stab([280, 120], 1, 0),
      grenade("tf2a-demoman@4,2", [120, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk twice, then the demoman at 5,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      stab([280, 120], 1, 0),
      grenade("tf2a-demoman@5,3", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk twice, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      stab([280, 120], 1, 0),
      spanner("tf2a-engineer@2,1", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk twice, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      stab([280, 120], 1, 0),
      spanner("tf2a-engineer@2,3", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk, the soldier at 6,0 hits the void monk, the demoman at 5,1 hits the void monk, then the spy hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      rocket(HIGH_SOLDIER, [460, 280], ["4,1", "3,2"], 2, 0),
      grenade("tf2a-demoman@5,1", [280, 160], 1, 0),
      stab([160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk, the soldier at 6,4 hits the void monk, the demoman at 5,1 hits the void monk, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      rocket(LOW_SOLDIER, [460, 280], ["4,3", "3,2"], 2, 0),
      grenade("tf2a-demoman@5,1", [280, 160], 1, 0),
      spanner("tf2a-engineer@2,1", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk, the demoman at 5,1 hits the void monk, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      grenade("tf2a-demoman@5,1", [280, 160], 1, 0),
      spanner("tf2a-engineer@2,3", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk, the demoman at 4,2 hits the void monk, then the spy hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,3", [440, 280], 2, 0),
      grenade("tf2a-demoman@4,2", [280, 160], 1, 0, true),
      stab([160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the demoman at 4,2 hits the void monk, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      grenade("tf2a-demoman@4,2", [280, 160], 1, 0, true),
      spanner("tf2a-engineer@2,1", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the demoman at 4,2 hits the void monk, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      grenade("tf2a-demoman@4,2", [280, 160], 1, 0, true),
      spanner("tf2a-engineer@2,3", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the demoman at 5,3 hits the void monk, then the spy hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      grenade("tf2a-demoman@5,3", [280, 160], 1, 0),
      stab([160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the demoman at 5,3 hits the void monk, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      grenade("tf2a-demoman@5,3", [280, 160], 1, 0),
      spanner("tf2a-engineer@2,1", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the demoman at 5,3 hits the void monk, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      grenade("tf2a-demoman@5,3", [280, 160], 1, 0),
      spanner("tf2a-engineer@2,3", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the engineer at 2,1 hits the void monk, then the spy hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      stab([120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the engineer at 2,1 hits the void monk, then the demoman at 5,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      grenade("tf2a-demoman@5,1", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the engineer at 2,1 hits the void monk, then the demoman at 4,2 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      grenade("tf2a-demoman@4,2", [120, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the engineer at 2,1 hits the void monk, then the demoman at 5,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      grenade("tf2a-demoman@5,3", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, then the engineer at 2,1 hits the void monk twice",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      spanner("tf2a-engineer@2,1", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the engineer at 2,1 hits the void monk, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      spanner("tf2a-engineer@2,3", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the engineer at 2,3 hits the void monk, then the spy hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      stab([120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the engineer at 2,3 hits the void monk, then the demoman at 5,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      grenade("tf2a-demoman@5,1", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the engineer at 2,3 hits the void monk, then the demoman at 4,2 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      grenade("tf2a-demoman@4,2", [120, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the engineer at 2,3 hits the void monk, then the demoman at 5,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      grenade("tf2a-demoman@5,3", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, the engineer at 2,3 hits the void monk, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      spanner("tf2a-engineer@2,1", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the spy hits the void monk, then the engineer at 2,3 hits the void monk twice",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      stab([440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      spanner("tf2a-engineer@2,3", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the demoman at 5,1 hits the void monk, the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, then the spy hits the void monk twice",
    acts: [
      grenade("tf2a-demoman@5,1", [800, 680], 4, 0, true),
      rocket(LOW_SOLDIER, [680, 500], ["5,2", "4,1"], 3, 0),
      rocket(HIGH_SOLDIER, [500, 320], ["4,1", "3,2"], 2, 0),
      stab([320, 160], 1, 0),
      stab([160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the demoman at 4,2 hits the void monk, the soldier at 6,0 hits the void monk, the soldier at 6,4 hits the void monk, the spy hits the void monk, then the engineer at 2,1 hits the void monk",
    acts: [
      grenade("tf2a-demoman@4,2", [800, 680], 4, 0, true),
      rocket(HIGH_SOLDIER, [680, 500], ["5,2", "4,3"], 3, 0),
      rocket(LOW_SOLDIER, [500, 320], ["4,3", "3,2"], 2, 0),
      stab([320, 160], 1, 0),
      spanner("tf2a-engineer@2,1", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the demoman at 5,1 hits the void monk, the spy hits the void monk, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      grenade("tf2a-demoman@5,1", [440, 320], 2, 0),
      stab([320, 160], 1, 0),
      spanner("tf2a-engineer@2,3", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the demoman at 4,2 hits the void monk, the engineer at 2,1 hits the void monk, then the spy hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      grenade("tf2a-demoman@4,2", [440, 320], 2, 0, true),
      spanner("tf2a-engineer@2,1", [320, 160], 1, 0),
      stab([160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the demoman at 5,3 hits the void monk, then the engineer at 2,1 hits the void monk twice",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      grenade("tf2a-demoman@5,3", [440, 320], 2, 0),
      spanner("tf2a-engineer@2,1", [320, 160], 1, 0),
      spanner("tf2a-engineer@2,1", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the demoman at 5,1 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      grenade("tf2a-demoman@5,1", [620, 500], 3, 0, true),
      rocket(HIGH_SOLDIER, [500, 320], ["4,1", "3,2"], 2, 0),
      spanner("tf2a-engineer@2,1", [320, 160], 1, 0),
      spanner("tf2a-engineer@2,3", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the demoman at 4,2 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk, then the spy hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      grenade("tf2a-demoman@4,2", [620, 500], 3, 0, true),
      rocket(HIGH_SOLDIER, [500, 320], ["4,1", "3,2"], 2, 0),
      spanner("tf2a-engineer@2,3", [320, 160], 1, 0),
      stab([160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the demoman at 5,3 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      grenade("tf2a-demoman@5,3", [620, 500], 3, 0),
      rocket(HIGH_SOLDIER, [500, 320], ["4,1", "3,2"], 2, 0),
      spanner("tf2a-engineer@2,3", [320, 160], 1, 0),
      spanner("tf2a-engineer@2,1", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the demoman at 5,1 hits the void monk, the soldier at 6,4 hits the void monk, then the engineer at 2,3 hits the void monk twice",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      grenade("tf2a-demoman@5,1", [620, 500], 3, 0),
      rocket(LOW_SOLDIER, [500, 320], ["4,3", "3,2"], 2, 0),
      spanner("tf2a-engineer@2,3", [320, 160], 1, 0),
      spanner("tf2a-engineer@2,3", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk, then the spy hits the void monk twice",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      stab([280, 120], 1, 0),
      stab([120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk, the spy hits the void monk, then the demoman at 5,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      stab([280, 120], 1, 0),
      grenade("tf2a-demoman@5,1", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk, the spy hits the void monk, then the demoman at 4,2 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      stab([280, 120], 1, 0),
      grenade("tf2a-demoman@4,2", [120, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk, the spy hits the void monk, then the demoman at 5,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      stab([280, 120], 1, 0),
      grenade("tf2a-demoman@5,3", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk, the spy hits the void monk, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      stab([280, 120], 1, 0),
      spanner("tf2a-engineer@2,1", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk, the spy hits the void monk, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      stab([280, 120], 1, 0),
      spanner("tf2a-engineer@2,3", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk twice, then the spy hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      stab([120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk twice, then the demoman at 5,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      grenade("tf2a-demoman@5,1", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk twice, then the demoman at 4,2 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      grenade("tf2a-demoman@4,2", [120, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk twice, then the demoman at 5,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      grenade("tf2a-demoman@5,3", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, then the engineer at 2,1 hits the void monk three times",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      spanner("tf2a-engineer@2,1", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,1 hits the void monk twice, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,1", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,1", [280, 120], 1, 0),
      spanner("tf2a-engineer@2,3", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, then the spy hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,3", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      stab([120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, then the demoman at 5,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,3", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      grenade("tf2a-demoman@5,1", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, then the demoman at 4,2 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,3", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      grenade("tf2a-demoman@4,2", [120, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, then the demoman at 5,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,3", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      grenade("tf2a-demoman@5,3", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,3", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      spanner("tf2a-engineer@2,1", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the soldier at 6,0 hits the void monk, then the engineer at 2,3 hits the void monk three times",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,1", "3,2"], 3, 0),
      spanner("tf2a-engineer@2,3", [440, 280], 2, 0),
      spanner("tf2a-engineer@2,3", [280, 120], 1, 0),
      spanner("tf2a-engineer@2,3", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the demoman at 5,3 hits the void monk, the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk, the soldier at 6,0 hits the void monk, then the spy hits the void monk",
    acts: [
      grenade("tf2a-demoman@5,3", [800, 680], 4, 0, true),
      rocket(LOW_SOLDIER, [680, 500], ["5,2", "4,1"], 3, 0),
      spanner("tf2a-engineer@2,1", [500, 340], 2, 0),
      rocket(HIGH_SOLDIER, [340, 160], ["4,1", "3,2"], 1, 0),
      stab([160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk, the demoman at 5,1 hits the void monk, the soldier at 6,0 hits the void monk, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      grenade("tf2a-demoman@5,1", [460, 340], 2, 0, true),
      rocket(HIGH_SOLDIER, [340, 160], ["4,1", "3,2"], 1, 0),
      spanner("tf2a-engineer@2,1", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk, the demoman at 4,2 hits the void monk, the soldier at 6,0 hits the void monk, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      grenade("tf2a-demoman@4,2", [460, 340], 2, 0, true),
      rocket(HIGH_SOLDIER, [340, 160], ["4,1", "3,2"], 1, 0),
      spanner("tf2a-engineer@2,3", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the demoman at 5,1 hits the void monk, the engineer at 2,1 hits the void monk twice, then the soldier at 6,0 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      grenade("tf2a-demoman@5,1", [620, 500], 3, 0, true),
      spanner("tf2a-engineer@2,1", [500, 340], 2, 0),
      spanner("tf2a-engineer@2,1", [340, 180], 1, 0),
      rocket(HIGH_SOLDIER, [180, 0], ["4,1", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk, the demoman at 5,3 hits the void monk, the engineer at 2,1 hits the void monk, then the soldier at 6,0 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      grenade("tf2a-demoman@5,3", [460, 340], 2, 0),
      spanner("tf2a-engineer@2,1", [340, 180], 1, 0),
      rocket(HIGH_SOLDIER, [180, 0], ["4,1", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk twice, the soldier at 6,0 hits the void monk, then the spy hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,1", [460, 300], 2, 0),
      rocket(HIGH_SOLDIER, [300, 120], ["4,1", "3,2"], 1, 0),
      stab([120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk twice, the soldier at 6,0 hits the void monk, then the demoman at 5,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,1", [460, 300], 2, 0),
      rocket(HIGH_SOLDIER, [300, 120], ["4,1", "3,2"], 1, 0),
      grenade("tf2a-demoman@5,1", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk twice, the soldier at 6,0 hits the void monk, then the demoman at 4,2 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,1", [460, 300], 2, 0),
      rocket(HIGH_SOLDIER, [300, 120], ["4,1", "3,2"], 1, 0),
      grenade("tf2a-demoman@4,2", [120, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk twice, the soldier at 6,0 hits the void monk, then the demoman at 5,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,1", [460, 300], 2, 0),
      rocket(HIGH_SOLDIER, [300, 120], ["4,1", "3,2"], 1, 0),
      grenade("tf2a-demoman@5,3", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk twice, the soldier at 6,0 hits the void monk, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,1", [460, 300], 2, 0),
      rocket(HIGH_SOLDIER, [300, 120], ["4,1", "3,2"], 1, 0),
      spanner("tf2a-engineer@2,1", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk twice, the soldier at 6,0 hits the void monk, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,1", [460, 300], 2, 0),
      rocket(HIGH_SOLDIER, [300, 120], ["4,1", "3,2"], 1, 0),
      spanner("tf2a-engineer@2,3", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk twice, the demoman at 5,1 hits the void monk, then the soldier at 6,0 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,1", [460, 300], 2, 0),
      grenade("tf2a-demoman@5,1", [300, 180], 1, 0, true),
      rocket(HIGH_SOLDIER, [180, 0], ["4,1", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk twice, the demoman at 4,2 hits the void monk, then the soldier at 6,0 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,1", [460, 300], 2, 0),
      grenade("tf2a-demoman@4,2", [300, 180], 1, 0, true),
      rocket(HIGH_SOLDIER, [180, 0], ["4,1", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk twice, the demoman at 5,3 hits the void monk, then the soldier at 6,0 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,1", [460, 300], 2, 0),
      grenade("tf2a-demoman@5,3", [300, 180], 1, 0),
      rocket(HIGH_SOLDIER, [180, 0], ["4,1", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk three times, then the soldier at 6,0 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,1", [460, 300], 2, 0),
      spanner("tf2a-engineer@2,1", [300, 140], 1, 0),
      rocket(HIGH_SOLDIER, [140, 0], ["4,1", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer at 2,1 hits the void monk three times, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      spanner("tf2a-engineer@2,1", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,1", [460, 300], 2, 0),
      spanner("tf2a-engineer@2,1", [300, 140], 1, 0),
      spanner("tf2a-engineer@2,1", [140, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,4 hits the void monk, the engineer upgrades the engineer at 2,1, then the engineer at 2,1 hits the void monk three times",
    acts: [
      rocket(LOW_SOLDIER, [800, 620], ["5,2", "4,1"], 4, 0),
      upgrades("tf2a-engineer@2,3", "tf2a-engineer@2,1", 3, 0),
      spanner("tf2a-engineer@2,1", [620, 410], 2, 0),
      spanner("tf2a-engineer@2,1", [410, 200], 1, 0),
      spanner("tf2a-engineer@2,1", [200, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the soldier from 6,0 walks to 4,0, the soldier at 4,0 hits the void monk, then the soldier at 6,4 hits the void monk twice",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      walks(HIGH_SOLDIER, "4,0", "6,0", 3, 0),
      rocket(HIGH_SOLDIER, [620, 440], ["4,3", "4,4"], 2, 0),
      rocket(LOW_SOLDIER, [440, 200], ["4,4", "3,4"], 1, 0),
      rocket(LOW_SOLDIER, [200, 0], ["3,4", "2,4"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the demoman at 5,3 hits the void monk, the engineer at 2,3 hits the void monk, the soldier at 6,4 hits the void monk, then the spy hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      grenade("tf2a-demoman@5,3", [620, 500], 3, 0, true),
      spanner("tf2a-engineer@2,3", [500, 340], 2, 0),
      rocket(LOW_SOLDIER, [340, 160], ["4,3", "3,2"], 1, 0),
      stab([160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk, the demoman at 5,1 hits the void monk, the soldier at 6,4 hits the void monk, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      grenade("tf2a-demoman@5,1", [460, 340], 2, 0),
      rocket(LOW_SOLDIER, [340, 160], ["4,3", "3,2"], 1, 0),
      spanner("tf2a-engineer@2,1", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk, the demoman at 5,3 hits the void monk, the soldier at 6,4 hits the void monk, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      grenade("tf2a-demoman@5,3", [460, 340], 2, 0, true),
      rocket(LOW_SOLDIER, [340, 160], ["4,3", "3,2"], 1, 0),
      spanner("tf2a-engineer@2,3", [160, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the demoman at 5,1 hits the void monk, the engineer at 2,3 hits the void monk twice, then the soldier at 6,4 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      grenade("tf2a-demoman@5,1", [620, 500], 3, 0),
      spanner("tf2a-engineer@2,3", [500, 340], 2, 0),
      spanner("tf2a-engineer@2,3", [340, 180], 1, 0),
      rocket(LOW_SOLDIER, [180, 0], ["4,3", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer upgrades the engineer at 2,3, then the engineer at 2,3 hits the void monk three times",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      upgrades("tf2a-engineer@2,1", "tf2a-engineer@2,3", 3, 0),
      spanner("tf2a-engineer@2,3", [620, 410], 2, 0),
      spanner("tf2a-engineer@2,3", [410, 200], 1, 0),
      spanner("tf2a-engineer@2,3", [200, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk, the demoman at 5,1 hits the void monk, the engineer at 2,3 hits the void monk, then the soldier at 6,4 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      grenade("tf2a-demoman@5,1", [460, 340], 2, 0),
      spanner("tf2a-engineer@2,3", [340, 180], 1, 0),
      rocket(LOW_SOLDIER, [180, 0], ["4,3", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, the soldier at 6,4 hits the void monk, then the spy hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,3", [460, 300], 2, 0),
      rocket(LOW_SOLDIER, [300, 120], ["4,3", "3,2"], 1, 0),
      stab([120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, the soldier at 6,4 hits the void monk, then the demoman at 5,1 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,3", [460, 300], 2, 0),
      rocket(LOW_SOLDIER, [300, 120], ["4,3", "3,2"], 1, 0),
      grenade("tf2a-demoman@5,1", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, the soldier at 6,4 hits the void monk, then the demoman at 4,2 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,3", [460, 300], 2, 0),
      rocket(LOW_SOLDIER, [300, 120], ["4,3", "3,2"], 1, 0),
      grenade("tf2a-demoman@4,2", [120, 0], 0, 0, true),
    ],
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, the soldier at 6,4 hits the void monk, then the demoman at 5,3 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,3", [460, 300], 2, 0),
      rocket(LOW_SOLDIER, [300, 120], ["4,3", "3,2"], 1, 0),
      grenade("tf2a-demoman@5,3", [120, 0], 0, 0),
    ],
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, the soldier at 6,4 hits the void monk, then the engineer at 2,1 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,3", [460, 300], 2, 0),
      rocket(LOW_SOLDIER, [300, 120], ["4,3", "3,2"], 1, 0),
      spanner("tf2a-engineer@2,1", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, the soldier at 6,4 hits the void monk, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,3", [460, 300], 2, 0),
      rocket(LOW_SOLDIER, [300, 120], ["4,3", "3,2"], 1, 0),
      spanner("tf2a-engineer@2,3", [120, 0], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, the demoman at 5,1 hits the void monk, then the soldier at 6,4 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,3", [460, 300], 2, 0),
      grenade("tf2a-demoman@5,1", [300, 180], 1, 0),
      rocket(LOW_SOLDIER, [180, 0], ["4,3", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, the demoman at 4,2 hits the void monk, then the soldier at 6,4 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,3", [460, 300], 2, 0),
      grenade("tf2a-demoman@4,2", [300, 180], 1, 0, true),
      rocket(LOW_SOLDIER, [180, 0], ["4,3", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk twice, the demoman at 5,3 hits the void monk, then the soldier at 6,4 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,3", [460, 300], 2, 0),
      grenade("tf2a-demoman@5,3", [300, 180], 1, 0, true),
      rocket(LOW_SOLDIER, [180, 0], ["4,3", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk three times, then the soldier at 6,4 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,3", [460, 300], 2, 0),
      spanner("tf2a-engineer@2,3", [300, 140], 1, 0),
      rocket(LOW_SOLDIER, [140, 0], ["4,3", "3,2"], 0, 0),
    ],
    landed: true,
  },
  {
    name: "the soldier at 6,0 hits the void monk, the engineer at 2,3 hits the void monk three times, then the engineer at 2,3 hits the void monk",
    acts: [
      rocket(HIGH_SOLDIER, [800, 620], ["5,2", "4,3"], 4, 0),
      spanner("tf2a-engineer@2,3", [620, 460], 3, 0),
      spanner("tf2a-engineer@2,3", [460, 300], 2, 0),
      spanner("tf2a-engineer@2,3", [300, 140], 1, 0),
      spanner("tf2a-engineer@2,3", [140, 0], 0, 0),
    ],
    landed: true,
  },
];

describe("challenge104 Get Him!", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge104",
      async (board) => {
        await board.run(1000);
        deepEqual(
          board.note(),
          goalNote("Knock out the enemy void monk to win!"),
        );
        deepEqual(board.units(), [
          standing(CRYSTAL, 4500, 4500, "IdleFull"),
          standing(SPY, 650, 650, "IdleFull"),
          standing(MEDIC, 800, 800, "IdleFull"),
          standing(LOW_SOLDIER, 800, 800, "IdleFull"),
          standing(HIGH_SOLDIER, 800, 800, "IdleFull"),
          standing("tf2a-demoman@5,1", 800, 800, "IdleFull"),
          standing("tf2a-demoman@4,2", 800, 800, "IdleFull"),
          standing("tf2a-demoman@5,3", 800, 800, "IdleFull"),
          standing(SNIPER, 650, 650, "IdleFull"),
          standing("tf2a-engineer@2,1", 800, 800, "IdleFull"),
          standing("tf2a-engineer@2,3", 800, 800, "IdleFull"),
          standing(MONK, 800, 800, "IdleFull"),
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
      "challenge104",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [MEDIC, "0,1"],
            [MEDIC, "0,0"],
            [SNIPER, "1,1"],
            [SNIPER, "1,0"],
            [SNIPER, "0,1"],
          ],
          "2,0",
          {},
          [SNIPER],
        );
      },
      TF2_SOUNDS_MISSING,
    ));

  it(GET_HIM.name, () =>
    withBoard("challenge104", (board) => plays(board, GET_HIM), KNOWN_GAPS),
  );

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge104", (board) => plays(board, line), KNOWN_GAPS),
      );
    }
  });
});
