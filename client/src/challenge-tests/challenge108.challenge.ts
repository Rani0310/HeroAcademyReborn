// Meet Team Fortress 2/7, "Choo Choo": a heavy and three snipers, with two
// scouts on the dock, against five medics at 12.5% down the train track in
// column 3 and five heavies between 8% and 37% down the one in column 5;
// knock out all ten within 5 AP. See harness.ts for how the board is
// played and what each Step records, and expected.ts for what every
// challenge shares.
//
// Walking onto a SendTrain square sends a train down its column
// (re/README.md "The TF2 train"): 1,1 and 1,3 send one down column 3, 8,0
// and 8,4 one down column 5. A train hits everyone in the column for 400 -
// more than any medic has, and than any heavy but the one at 5,3 - and
// takes whoever it knocks out off the board. The scouts deploy for nothing
// (re/README.md "What a deploy costs") and run four squares. Every win
// sends the column-5 train, once something has taken the 5,3 heavy under
// 400; the medics go to the column-3 train, or to the heavy's minigun,
// whose shot at one splashes the two beside it, and walking onto their
// bodies wins the action points back for the rest.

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
  TF2,
  TF2_SOUNDS_MISSING,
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

const HEAVY = "tf2a-heavy@1,2";
const SNIPERS = ["tf2a-sniper@0,0", "tf2a-sniper@0,4", "tf2a-sniper@0,2"];
const MEDICS = [0, 1, 2, 3, 4].map((y) => `tf2a-medic@3,${y}`);
const HEAVIES = [0, 1, 2, 3, 4].map((y) => `tf2a-heavy@5,${y}`);
/** What the enemy heavies start with: healthFraction 0.083, 0.33 and 0.37 of 1100, truncated and rounded to 5. */
const HEAVY_HP = [90, 365, 365, 405, 90];
/** The TF2 units' Damaged clips sound from their own set (TF2_Damage), whose first variant this is. */
const TF2_DAMAGE = "sound/TF2_Damage_1.mp3";
const TRAIN = "sound/TF2_TrainPass.mp3";

/** A unit hit, with its HP before and after. */
type Hit = [unit: string, from: number, to: number];
/** What a player does, and the Step it makes. */
type Act = [action: string, step: Step];
/** What a unit rests in: IdleFull at full health, Idle above half, IdleWeak at or below. */
type Rest = "IdleFull" | "Idle" | "IdleWeak";
/** The fall the TF2 puppets share: the orc warrior's cry, in their KnockedOut clips. */
const TF2_FALLS = "sound/ORC_Warrior_KO.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/** A scout off the dock onto `at`, in the deploy zone: free, so the action points don't move. */
function deploysScout(at: string, ap: number, ko: number): Act {
  const scout = `tf2a-scout@${at}`;
  return [
    `tf2a-scout at ${at}`,
    {
      ...step(ap, {
        units: { [scout]: { at: ["", at] } },
        clips: { [scout]: ["Deploy", "IdleFull"] },
        sounds: [
          "sound/Game_Pickup_CharacterTile_Generic.mp3",
          "sound/TF2_Deploy_Scout.mp3",
        ],
      }),
      ap: [ap, ap],
      koCount: [ko, ko],
    },
  ];
}

/** `unit` walking from `from` to `to`, back to `rest` after. */
function walks(
  unit: string,
  to: string,
  from: string,
  ap: number,
  ko: number,
  rest: Rest = "IdleFull",
): Act {
  const walked = moved(unit, to, ap, from);
  return [
    `${unit} moves to ${to}`,
    {
      ...walked,
      clips: { [unit]: ["IdleActive", "Move", rest] },
      koCount: [ko, ko],
    },
  ];
}

/**
 * `unit` walking from `from` onto `body`, lying at `to`: the walk costs
 * its action point, and stomping the body wins it straight back. A TF2
 * heavy's body plays its Death clip as it goes, and vanishes with a sound
 * of its own.
 */
function stomps(
  unit: string,
  to: string,
  from: string,
  body: string,
  ap: number,
  ko: number,
  rest: Rest = "IdleFull",
): Act {
  const [action, walked] = walks(unit, to, from, ap, ko, rest);
  const heavy = body.startsWith("tf2a-heavy");
  return [
    action,
    {
      ...walked,
      ap: [ap, ap],
      units: { ...walked.units, [body]: { removed: true } },
      clips: { ...walked.clips, ...(heavy ? { [body]: ["Death"] } : {}) },
      sounds: [
        ...walked.sounds,
        ...(heavy ? ["sound/KO_Player_Vanish.mp3"] : []),
        "sound/KO_Player_Stomp.mp3",
      ],
    },
  ];
}

/**
 * `unit` walking from `from` onto the switch at `to`, which sends a train
 * down its column: 400, physical, on everyone in it, nearest the camera
 * (row 4) first, each number showing what it lost. It knocks out every
 * medic and heavy it reaches - none has 400 left - and takes them off the
 * board with it, and bodies already lying there too (`bodies`), so they
 * neither fall nor flinch. The player's own units in the column it only
 * hurts (`pushed`: from where it stands to where it's knocked back, a
 * square toward its own side, and what it rests in after), and each
 * flinches with a damage sound.
 */
function sendsTrain(
  unit: string,
  to: string,
  from: string,
  hits: Hit[],
  bodies: string[],
  ap: number,
  ko: number,
  {
    rest = "IdleFull",
    pushed = {},
  }: { rest?: Rest; pushed?: Record<string, [string, string, Rest]> } = {},
): Act {
  const [action, walked] = walks(unit, to, from, ap, ko, rest);
  const units: Step["units"] = { ...walked.units };
  const clips: Step["clips"] = { ...walked.clips };
  for (const [hit, was, left] of hits) {
    if (left === 0) {
      units[hit] = { removed: true };
    } else {
      const [stood, back, rests] = pushed[hit]!;
      units[hit] = { hp: [was, left], at: [stood, back] };
      clips[hit] = ["Damaged", rests];
    }
  }
  for (const body of bodies) units[body] = { removed: true };
  const knockedOut = hits.filter(([, , left]) => left === 0).length;
  return [
    action,
    {
      ...walked,
      units,
      clips,
      sounds: [
        ...walked.sounds,
        TRAIN,
        ...hits.filter(([, , left]) => left > 0).map(() => TF2_DAMAGE),
      ],
      flyouts: hits.map(([hit, was, left]) => `${was - left} over ${hit}`),
      koCount: [ko, ko + knockedOut],
    },
  ];
}

/** What `hits` does to the units, flinching as `flinch(to)` says. */
function struck(
  hits: Hit[],
  flinch: (to: number) => AnimName[],
): Pick<Step, "units" | "clips"> & { knockedOut: string[] } {
  return {
    units: Object.fromEntries(
      hits.map(([u, from, to]) => [
        u,
        to === 0 ? { hp: [from, to], knockedOut: true } : { hp: [from, to] },
      ]),
    ),
    clips: Object.fromEntries(hits.map(([u, , to]) => [u, flinch(to)])),
    knockedOut: hits.filter(([, , to]) => to === 0).map(([u]) => u),
  };
}

/**
 * The heavy's minigun at `target`, landing `hits` - the target's first,
 * then those beside it, each taking the same: his 100 Power, +50 for each
 * attack he's made right before it, which neither the medics nor the
 * heavies have any Defense against. His Attack lands two hits: each
 * flinches at the first, and falls or flinches at the second, to the TF2
 * units' own damage sound.
 */
function minigun(target: string, hits: Hit[], ap: number, ko: number): Act {
  const { units, clips, knockedOut } = struck(hits, (to) =>
    to === 0 ? ["Damaged", ...FALLS] : ["Damaged", "Damaged", "IdleWeak"],
  );
  return [
    `${HEAVY} attacks ${target}`,
    {
      ...step(ap, {
        units,
        clips: { [HEAVY]: ["IdleActive", "Attack", "IdleFull"], ...clips },
        sounds: [
          SELECT,
          PONDER,
          "sound/TF2_Heavy_Attack_Main.mp3",
          TF2_DAMAGE,
          TF2_DAMAGE,
          ...knockedOut.map(() => KO_PUNCH),
          ...knockedOut.map(() => TF2_FALLS),
        ],
        flyouts: hits.map(([u, from, to]) => `${from - to} over ${u}`),
      }),
      koCount: [ko, ko + knockedOut.length],
    },
  ];
}

/**
 * A single shot at `target`, from `hp[0]` to `hp[1]`: a sniper's along
 * his row - 100 Power, physical - or a scout's from beside it, the same
 * 100. It falls, or flinches and rests IdleWeak.
 */
function shoots(
  shooter: string,
  target: string,
  hp: [number, number],
  ap: number,
  ko: number,
  rest: Rest = "IdleFull",
): Act {
  const { units, clips, knockedOut } = struck([[target, ...hp]], (to) =>
    to === 0 ? FALLS : ["Damaged", "IdleWeak"],
  );
  const sniper = shooter.startsWith("tf2a-sniper");
  return [
    `${shooter} attacks ${target}`,
    {
      ...step(ap, {
        units,
        clips: { [shooter]: ["IdleActive", "Attack", rest], ...clips },
        sounds: [
          SELECT,
          PONDER,
          sniper
            ? "sound/TF2_Sniper_Fire_Main.mp3"
            : "sound/TF2_Scout_Attack_Main.mp3",
          TF2_DAMAGE,
          ...knockedOut.map(() => KO_PUNCH),
          ...knockedOut.map(() => TF2_FALLS),
        ],
        flyouts: [`${hp[0] - hp[1]} over ${target}`],
      }),
      koCount: [ko, ko + knockedOut.length],
    },
  ];
}

/** A winning line: its acts in order, the last of which wins. */
interface Line {
  name: string;
  acts: Act[];
  /** What's left on the dock. */
  rack: (string | null)[];
  /** Bodies still going down as the ending starts (see downed() in expected.ts). */
  falling?: string[];
  /** The win sting comes inside the winning step (see winning() in expected.ts). */
  stingHeard?: boolean;
}

/**
 * Plays `line`; its last act wins, with the player's side cheering - the
 * scouts that came onto the board too - over whatever bodies the trains
 * didn't take, and the ending's card goes on to Skirmish (102).
 */
async function plays(board: Board, line: Line): Promise<void> {
  await board.tapNote();
  const scouts: string[] = [];
  const bodies = new Set<string>();
  for (const [i, [action, expected]] of line.acts.entries()) {
    for (const [unit, change] of Object.entries(expected.units)) {
      if (unit.startsWith("tf2a-scout") && change.at?.[0] === "") {
        scouts.push(unit);
      }
      if (change.knockedOut) bodies.add(unit);
      if (change.removed) bodies.delete(unit);
    }
    deepEqual(
      await board.act(action),
      i === line.acts.length - 1
        ? winning(expected, [HEAVY, ...SNIPERS, ...scouts], line.stingHeard)
        : expected,
    );
  }
  deepEqual(board.game.rack, line.rack);
  await endsInVictory(
    board,
    "challenge108",
    {
      ...Object.fromEntries(
        [HEAVY, ...SNIPERS, ...scouts].map((u) => [u, "Cheer"]),
      ),
      ...downed([...bodies], line.falling ?? []),
    },
    NEXT_OR_BACK,
    nextBoard("challenge102", TF2),
  );
}

/**
 * The win test's line, the one re/README.md tells: a scout deployed at
 * 0,3 steps onto the switch at 1,3 and the train down column 3 takes all
 * five medics; the heavy walks to 2,3 and shoots the 5,3 heavy, splashing
 * the two beside it (and taking the one at 5,4); the scout runs to 4,4
 * and on to the switch at 8,4, and the train down column 5 takes the
 * four heavies left and the body.
 */
const CHOO_CHOO: Line = {
  name: "wins: a scout steps onto the switch at 1,3, the heavy softens up the column-5 heavies from 2,3, and the scout runs on to the switch at 8,4",
  acts: [
    deploysScout("0,3", 5, 0),
    sendsTrain(
      "tf2a-scout@0,3",
      "1,3",
      "0,3",
      [...MEDICS].reverse().map((m): Hit => [m, 100, 0]),
      [],
      4,
      0,
    ),
    walks(HEAVY, "2,3", "1,2", 3, 5),
    minigun(
      HEAVIES[3]!,
      [
        [HEAVIES[3]!, 405, 305],
        [HEAVIES[2]!, 365, 265],
        [HEAVIES[4]!, 90, 0],
      ],
      2,
      5,
    ),
    walks("tf2a-scout@0,3", "4,4", "1,3", 1, 6),
    sendsTrain(
      "tf2a-scout@0,3",
      "8,4",
      "4,4",
      [
        [HEAVIES[3]!, 305, 0],
        [HEAVIES[2]!, 265, 0],
        [HEAVIES[1]!, 365, 0],
        [HEAVIES[0]!, 90, 0],
      ],
      [HEAVIES[4]!],
      0,
      6,
    ),
  ],
  rack: [null, "tf2a-scout", null, null, null, null],
};

// The search found 79,447 lines (652,546,696 orders): the scouts' free
// deploys and every stomp's action point leave room for walks that change
// nothing. Set those aside, count a train as the same whichever switch
// sends it and a scout the same whichever deploy square it takes, and
// they come down to 477 ways of winning: who sends each train, how many
// scouts come on, and who attacks whom. These are the fewest of those
// that, with the win test, have between them every one of the 29 things
// any of them does - each train sent by the heavy, a sniper or a scout,
// every attack on every medic and heavy, no scout, one and two - each
// played by its shortest line.
const OTHER_WINS: Line[] = [
  {
    name: "no scouts: the heavy shoots the heavy at 5,4, the heavy shoots the medic at 3,1, the heavy shoots the medic at 3,3, the heavy sends the column-5 train",
    acts: [
      minigun(
        MEDICS[1]!,
        [
          [MEDICS[1]!, 100, 0],
          [MEDICS[0]!, 100, 0],
          [MEDICS[2]!, 100, 0],
        ],
        4,
        0,
      ),
      minigun(
        MEDICS[3]!,
        [
          [MEDICS[3]!, 100, 0],
          [MEDICS[4]!, 100, 0],
        ],
        3,
        3,
      ),
      stomps(HEAVY, "3,2", "1,2", MEDICS[2]!, 3, 5),
      stomps(HEAVY, "3,4", "3,2", MEDICS[4]!, 3, 5),
      minigun(
        HEAVIES[4]!,
        [
          [HEAVIES[4]!, 90, 0],
          [HEAVIES[3]!, 405, 305],
        ],
        2,
        5,
      ),
      stomps(HEAVY, "5,4", "3,4", HEAVIES[4]!, 2, 6),
      walks(HEAVY, "6,4", "5,4", 1, 6),
      sendsTrain(
        HEAVY,
        "8,4",
        "6,4",
        [
          [HEAVIES[3]!, 305, 0],
          [HEAVIES[2]!, 365, 0],
          [HEAVIES[1]!, 365, 0],
          [HEAVIES[0]!, 90, 0],
        ],
        [],
        0,
        6,
      ),
    ],
    rack: ["tf2a-scout", "tf2a-scout", null, null, null, null],
  },
  {
    name: "2 scouts: the heavy shoots the medic at 3,2, the heavy sends the column-3 train, the scout shoots the heavy at 5,3, the scout sends the column-5 train, the sniper shoots the heavy at 5,4",
    acts: [
      minigun(
        MEDICS[2]!,
        [
          [MEDICS[2]!, 100, 0],
          [MEDICS[1]!, 100, 0],
          [MEDICS[3]!, 100, 0],
        ],
        4,
        0,
      ),
      deploysScout("0,1", 4, 3),
      deploysScout("0,3", 4, 3),
      stomps("tf2a-scout@0,3", "3,3", "0,3", MEDICS[3]!, 4, 3),
      sendsTrain(
        HEAVY,
        "1,3",
        "1,2",
        [
          [MEDICS[4]!, 100, 0],
          ["tf2a-scout@0,3", 650, 250],
          [MEDICS[0]!, 100, 0],
        ],
        [MEDICS[1]!, MEDICS[2]!],
        3,
        3,
        { pushed: { ["tf2a-scout@0,3"]: ["3,3", "2,3", "IdleWeak"] } },
      ),
      shoots(SNIPERS[1]!, HEAVIES[4]!, [90, 0], 2, 5),
      stomps("tf2a-scout@0,3", "5,4", "2,3", HEAVIES[4]!, 2, 6, "IdleWeak"),
      shoots("tf2a-scout@0,3", HEAVIES[3]!, [405, 305], 1, 6, "IdleWeak"),
      sendsTrain(
        "tf2a-scout@0,3",
        "8,4",
        "5,4",
        [
          [HEAVIES[3]!, 305, 0],
          [HEAVIES[2]!, 365, 0],
          [HEAVIES[1]!, 365, 0],
          [HEAVIES[0]!, 90, 0],
        ],
        [],
        0,
        6,
        { rest: "IdleWeak" },
      ),
    ],
    rack: [null, null, null, null, null, null],
  },
  {
    name: "1 scout: the scout sends the column-5 train, the sniper shoots the heavy at 5,0, the sniper shoots the heavy at 5,3, the sniper sends the column-3 train",
    acts: [
      sendsTrain(
        SNIPERS[1]!,
        "1,3",
        "0,4",
        [
          [MEDICS[4]!, 100, 0],
          [MEDICS[3]!, 100, 0],
          [MEDICS[2]!, 100, 0],
          [MEDICS[1]!, 100, 0],
          [MEDICS[0]!, 100, 0],
        ],
        [],
        4,
        0,
      ),
      shoots(SNIPERS[0]!, HEAVIES[0]!, [90, 0], 3, 5),
      shoots(SNIPERS[1]!, HEAVIES[3]!, [405, 305], 2, 6),
      deploysScout("0,1", 2, 6),
      walks("tf2a-scout@0,1", "2,1", "0,1", 1, 6),
      stomps("tf2a-scout@0,1", "5,0", "2,1", HEAVIES[0]!, 1, 6),
      sendsTrain(
        "tf2a-scout@0,1",
        "8,0",
        "5,0",
        [
          [HEAVIES[4]!, 90, 0],
          [HEAVIES[3]!, 305, 0],
          [HEAVIES[2]!, 365, 0],
          [HEAVIES[1]!, 365, 0],
        ],
        [],
        0,
        6,
      ),
    ],
    rack: [null, "tf2a-scout", null, null, null, null],
  },
  {
    name: "1 scout: the heavy shoots the heavy at 5,1, the heavy shoots the heavy at 5,2, the heavy shoots the medic at 3,1, the heavy shoots the medic at 3,3, the scout sends the column-5 train",
    acts: [
      minigun(
        MEDICS[1]!,
        [
          [MEDICS[1]!, 100, 0],
          [MEDICS[0]!, 100, 0],
          [MEDICS[2]!, 100, 0],
        ],
        4,
        0,
      ),
      minigun(
        MEDICS[3]!,
        [
          [MEDICS[3]!, 100, 0],
          [MEDICS[4]!, 100, 0],
        ],
        3,
        3,
      ),
      stomps(HEAVY, "3,2", "1,2", MEDICS[2]!, 3, 5),
      minigun(
        HEAVIES[1]!,
        [
          [HEAVIES[1]!, 365, 265],
          [HEAVIES[0]!, 90, 0],
          [HEAVIES[2]!, 365, 265],
        ],
        2,
        5,
      ),
      minigun(
        HEAVIES[2]!,
        [
          [HEAVIES[2]!, 265, 115],
          [HEAVIES[1]!, 265, 115],
          [HEAVIES[3]!, 405, 255],
        ],
        1,
        6,
      ),
      deploysScout("0,1", 1, 6),
      stomps("tf2a-scout@0,1", "3,1", "0,1", MEDICS[1]!, 1, 6),
      stomps("tf2a-scout@0,1", "5,0", "3,1", HEAVIES[0]!, 1, 6),
      sendsTrain(
        "tf2a-scout@0,1",
        "8,0",
        "5,0",
        [
          [HEAVIES[4]!, 90, 0],
          [HEAVIES[3]!, 255, 0],
          [HEAVIES[2]!, 115, 0],
          [HEAVIES[1]!, 115, 0],
        ],
        [],
        0,
        6,
      ),
    ],
    rack: [null, "tf2a-scout", null, null, null, null],
  },
  {
    name: "1 scout: the heavy shoots the heavy at 5,3, the heavy shoots the medic at 3,0, the heavy shoots the medic at 3,2, the heavy shoots the medic at 3,4, the scout sends the column-5 train",
    acts: [
      minigun(
        MEDICS[2]!,
        [
          [MEDICS[2]!, 100, 0],
          [MEDICS[1]!, 100, 0],
          [MEDICS[3]!, 100, 0],
        ],
        4,
        0,
      ),
      stomps(HEAVY, "3,2", "1,2", MEDICS[2]!, 4, 3),
      minigun(MEDICS[4]!, [[MEDICS[4]!, 100, 0]], 3, 3),
      minigun(
        HEAVIES[3]!,
        [
          [HEAVIES[3]!, 405, 255],
          [HEAVIES[2]!, 365, 215],
          [HEAVIES[4]!, 90, 0],
        ],
        2,
        4,
      ),
      deploysScout("0,3", 2, 5),
      stomps("tf2a-scout@0,3", "3,3", "0,3", MEDICS[3]!, 2, 5),
      stomps("tf2a-scout@0,3", "5,4", "3,3", HEAVIES[4]!, 2, 5),
      sendsTrain(
        "tf2a-scout@0,3",
        "8,4",
        "5,4",
        [
          [HEAVIES[3]!, 255, 0],
          [HEAVIES[2]!, 215, 0],
          [HEAVIES[1]!, 365, 0],
          [HEAVIES[0]!, 90, 0],
        ],
        [],
        1,
        5,
      ),
      minigun(MEDICS[0]!, [[MEDICS[0]!, 100, 0]], 0, 9),
    ],
    rack: [null, "tf2a-scout", null, null, null, null],
    falling: [MEDICS[0]!],
    stingHeard: true,
  },
  {
    name: "1 scout: the heavy shoots the heavy at 5,3, the heavy shoots the medic at 3,2, the scout sends the column-5 train, the sniper shoots the medic at 3,0, the sniper shoots the medic at 3,4",
    acts: [
      minigun(
        MEDICS[2]!,
        [
          [MEDICS[2]!, 100, 0],
          [MEDICS[1]!, 100, 0],
          [MEDICS[3]!, 100, 0],
        ],
        4,
        0,
      ),
      stomps(HEAVY, "3,2", "1,2", MEDICS[2]!, 4, 3),
      minigun(
        HEAVIES[3]!,
        [
          [HEAVIES[3]!, 405, 305],
          [HEAVIES[2]!, 365, 265],
          [HEAVIES[4]!, 90, 0],
        ],
        3,
        3,
      ),
      deploysScout("0,3", 3, 4),
      stomps("tf2a-scout@0,3", "3,3", "0,3", MEDICS[3]!, 3, 4),
      stomps("tf2a-scout@0,3", "5,4", "3,3", HEAVIES[4]!, 3, 4),
      sendsTrain(
        "tf2a-scout@0,3",
        "8,4",
        "5,4",
        [
          [HEAVIES[3]!, 305, 0],
          [HEAVIES[2]!, 265, 0],
          [HEAVIES[1]!, 365, 0],
          [HEAVIES[0]!, 90, 0],
        ],
        [],
        2,
        4,
      ),
      shoots(SNIPERS[0]!, MEDICS[0]!, [100, 0], 1, 8),
      shoots(SNIPERS[1]!, MEDICS[4]!, [100, 0], 0, 9),
    ],
    rack: [null, "tf2a-scout", null, null, null, null],
  },
  {
    name: "1 scout: the heavy sends the column-3 train, the scout shoots the heavy at 5,3, the scout sends the column-5 train, the sniper shoots the medic at 3,2",
    acts: [
      shoots(SNIPERS[2]!, MEDICS[2]!, [100, 0], 4, 0),
      deploysScout("0,1", 4, 1),
      stomps("tf2a-scout@0,1", "3,2", "0,1", MEDICS[2]!, 4, 1),
      walks("tf2a-scout@0,1", "6,3", "3,2", 3, 1),
      shoots("tf2a-scout@0,1", HEAVIES[3]!, [405, 305], 2, 1),
      sendsTrain(
        "tf2a-scout@0,1",
        "8,4",
        "6,3",
        [
          [HEAVIES[4]!, 90, 0],
          [HEAVIES[3]!, 305, 0],
          [HEAVIES[2]!, 365, 0],
          [HEAVIES[1]!, 365, 0],
          [HEAVIES[0]!, 90, 0],
        ],
        [],
        1,
        1,
      ),
      sendsTrain(
        HEAVY,
        "1,3",
        "1,2",
        [
          [MEDICS[4]!, 100, 0],
          [MEDICS[3]!, 100, 0],
          [MEDICS[1]!, 100, 0],
          [MEDICS[0]!, 100, 0],
        ],
        [],
        0,
        6,
      ),
    ],
    rack: [null, "tf2a-scout", null, null, null, null],
  },
  {
    name: "1 scout: the heavy shoots the heavy at 5,3, the heavy shoots the medic at 3,1, the heavy shoots the medic at 3,3, the scout sends the column-5 train, the sniper shoots the heavy at 5,2",
    acts: [
      minigun(
        MEDICS[1]!,
        [
          [MEDICS[1]!, 100, 0],
          [MEDICS[0]!, 100, 0],
          [MEDICS[2]!, 100, 0],
        ],
        4,
        0,
      ),
      minigun(
        MEDICS[3]!,
        [
          [MEDICS[3]!, 100, 0],
          [MEDICS[4]!, 100, 0],
        ],
        3,
        3,
      ),
      stomps(HEAVY, "3,2", "1,2", MEDICS[2]!, 3, 5),
      minigun(
        HEAVIES[3]!,
        [
          [HEAVIES[3]!, 405, 305],
          [HEAVIES[2]!, 365, 265],
          [HEAVIES[4]!, 90, 0],
        ],
        2,
        5,
      ),
      shoots(SNIPERS[2]!, HEAVIES[2]!, [265, 165], 1, 6),
      deploysScout("0,3", 1, 6),
      stomps("tf2a-scout@0,3", "3,3", "0,3", MEDICS[3]!, 1, 6),
      stomps("tf2a-scout@0,3", "5,4", "3,3", HEAVIES[4]!, 1, 6),
      sendsTrain(
        "tf2a-scout@0,3",
        "8,4",
        "5,4",
        [
          [HEAVIES[3]!, 305, 0],
          [HEAVIES[2]!, 165, 0],
          [HEAVIES[1]!, 365, 0],
          [HEAVIES[0]!, 90, 0],
        ],
        [],
        0,
        6,
      ),
    ],
    rack: [null, "tf2a-scout", null, null, null, null],
  },
  {
    name: "1 scout: the heavy shoots the heavy at 5,3, the heavy shoots the medic at 3,2, the scout sends the column-5 train, the sniper shoots the heavy at 5,1, the sniper sends the column-3 train",
    acts: [
      minigun(
        MEDICS[2]!,
        [
          [MEDICS[2]!, 100, 0],
          [MEDICS[1]!, 100, 0],
          [MEDICS[3]!, 100, 0],
        ],
        4,
        0,
      ),
      stomps(HEAVY, "3,2", "1,2", MEDICS[2]!, 4, 3),
      minigun(
        HEAVIES[3]!,
        [
          [HEAVIES[3]!, 405, 305],
          [HEAVIES[2]!, 365, 265],
          [HEAVIES[4]!, 90, 0],
        ],
        3,
        3,
      ),
      deploysScout("0,3", 3, 4),
      stomps("tf2a-scout@0,3", "3,3", "0,3", MEDICS[3]!, 3, 4),
      sendsTrain(
        SNIPERS[0]!,
        "1,1",
        "0,0",
        [
          [MEDICS[4]!, 100, 0],
          ["tf2a-scout@0,3", 650, 250],
          [HEAVY, 1100, 700],
          [MEDICS[0]!, 100, 0],
        ],
        [MEDICS[1]!],
        2,
        4,
        {
          pushed: {
            ["tf2a-scout@0,3"]: ["3,3", "2,3", "IdleWeak"],
            [HEAVY]: ["3,2", "2,2", "Idle"],
          },
        },
      ),
      stomps("tf2a-scout@0,3", "5,4", "2,3", HEAVIES[4]!, 2, 6, "IdleWeak"),
      shoots(SNIPERS[0]!, HEAVIES[1]!, [365, 265], 1, 6),
      sendsTrain(
        "tf2a-scout@0,3",
        "8,4",
        "5,4",
        [
          [HEAVIES[3]!, 305, 0],
          [HEAVIES[2]!, 265, 0],
          [HEAVIES[1]!, 265, 0],
          [HEAVIES[0]!, 90, 0],
        ],
        [],
        0,
        6,
        { rest: "IdleWeak" },
      ),
    ],
    rack: [null, "tf2a-scout", null, null, null, null],
  },
  {
    name: "1 scout: the heavy shoots the heavy at 5,0, the heavy shoots the heavy at 5,2, the heavy shoots the medic at 3,1, the heavy shoots the medic at 3,3, the scout sends the column-5 train",
    acts: [
      minigun(
        MEDICS[1]!,
        [
          [MEDICS[1]!, 100, 0],
          [MEDICS[0]!, 100, 0],
          [MEDICS[2]!, 100, 0],
        ],
        4,
        0,
      ),
      minigun(
        MEDICS[3]!,
        [
          [MEDICS[3]!, 100, 0],
          [MEDICS[4]!, 100, 0],
        ],
        3,
        3,
      ),
      stomps(HEAVY, "3,2", "1,2", MEDICS[2]!, 3, 5),
      minigun(
        HEAVIES[2]!,
        [
          [HEAVIES[2]!, 365, 265],
          [HEAVIES[1]!, 365, 265],
          [HEAVIES[3]!, 405, 305],
        ],
        2,
        5,
      ),
      stomps(HEAVY, "3,1", "3,2", MEDICS[1]!, 2, 5),
      minigun(
        HEAVIES[0]!,
        [
          [HEAVIES[0]!, 90, 0],
          [HEAVIES[1]!, 265, 165],
        ],
        1,
        5,
      ),
      deploysScout("0,1", 1, 6),
      stomps("tf2a-scout@0,1", "3,0", "0,1", MEDICS[0]!, 1, 6),
      stomps("tf2a-scout@0,1", "5,0", "3,0", HEAVIES[0]!, 1, 6),
      sendsTrain(
        "tf2a-scout@0,1",
        "8,0",
        "5,0",
        [
          [HEAVIES[4]!, 90, 0],
          [HEAVIES[3]!, 305, 0],
          [HEAVIES[2]!, 265, 0],
          [HEAVIES[1]!, 165, 0],
        ],
        [],
        0,
        6,
      ),
    ],
    rack: [null, "tf2a-scout", null, null, null, null],
  },
  {
    name: "2 scouts: the heavy shoots the heavy at 5,3, the heavy shoots the medic at 3,2, the heavy shoots the medic at 3,4, the scout shoots the medic at 3,0, the scout sends the column-5 train",
    acts: [
      minigun(
        MEDICS[2]!,
        [
          [MEDICS[2]!, 100, 0],
          [MEDICS[1]!, 100, 0],
          [MEDICS[3]!, 100, 0],
        ],
        4,
        0,
      ),
      stomps(HEAVY, "3,2", "1,2", MEDICS[2]!, 4, 3),
      minigun(MEDICS[4]!, [[MEDICS[4]!, 100, 0]], 3, 3),
      minigun(
        HEAVIES[3]!,
        [
          [HEAVIES[3]!, 405, 255],
          [HEAVIES[2]!, 365, 215],
          [HEAVIES[4]!, 90, 0],
        ],
        2,
        4,
      ),
      deploysScout("0,1", 2, 5),
      stomps("tf2a-scout@0,1", "3,1", "0,1", MEDICS[1]!, 2, 5),
      deploysScout("0,3", 2, 5),
      stomps("tf2a-scout@0,3", "3,3", "0,3", MEDICS[3]!, 2, 5),
      stomps("tf2a-scout@0,3", "5,4", "3,3", HEAVIES[4]!, 2, 5),
      shoots("tf2a-scout@0,1", MEDICS[0]!, [100, 0], 1, 5),
      sendsTrain(
        "tf2a-scout@0,3",
        "8,4",
        "5,4",
        [
          [HEAVIES[3]!, 255, 0],
          [HEAVIES[2]!, 215, 0],
          [HEAVIES[1]!, 365, 0],
          [HEAVIES[0]!, 90, 0],
        ],
        [],
        0,
        6,
      ),
    ],
    rack: [null, null, null, null, null, null],
  },
  {
    name: "2 scouts: the heavy shoots the heavy at 5,3, the heavy shoots the medic at 3,3, the scout shoots the medic at 3,1, the scout sends the column-5 train, the sniper shoots the medic at 3,0",
    acts: [
      minigun(
        MEDICS[3]!,
        [
          [MEDICS[3]!, 100, 0],
          [MEDICS[2]!, 100, 0],
          [MEDICS[4]!, 100, 0],
        ],
        4,
        0,
      ),
      stomps(HEAVY, "3,2", "1,2", MEDICS[2]!, 4, 3),
      minigun(
        HEAVIES[3]!,
        [
          [HEAVIES[3]!, 405, 305],
          [HEAVIES[2]!, 365, 265],
          [HEAVIES[4]!, 90, 0],
        ],
        3,
        3,
      ),
      shoots(SNIPERS[0]!, MEDICS[0]!, [100, 0], 2, 4),
      deploysScout("0,1", 2, 5),
      stomps("tf2a-scout@0,1", "3,0", "0,1", MEDICS[0]!, 2, 5),
      deploysScout("0,3", 2, 5),
      stomps("tf2a-scout@0,3", "3,3", "0,3", MEDICS[3]!, 2, 5),
      stomps("tf2a-scout@0,3", "5,4", "3,3", HEAVIES[4]!, 2, 5),
      shoots("tf2a-scout@0,1", MEDICS[1]!, [100, 0], 1, 5),
      sendsTrain(
        "tf2a-scout@0,3",
        "8,4",
        "5,4",
        [
          [HEAVIES[3]!, 305, 0],
          [HEAVIES[2]!, 265, 0],
          [HEAVIES[1]!, 365, 0],
          [HEAVIES[0]!, 90, 0],
        ],
        [],
        0,
        6,
      ),
    ],
    rack: [null, null, null, null, null, null],
  },
];

describe("challenge108 Choo Choo", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge108",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(HEAVY, 1100, 1100, "IdleFull"),
          ...SNIPERS.map((s) => standing(s, 650, 650, "IdleFull")),
          // healthFraction 0.125: under half health, so IdleWeak - and
          // the same for the heavies.
          ...MEDICS.map((m) => standing(m, 100, 800, "IdleWeak")),
          ...HEAVIES.map((h, i) => standing(h, HEAVY_HP[i]!, 1100, "IdleWeak")),
        ]);
        deepEqual(board.game.rack, [
          "tf2a-scout",
          "tf2a-scout",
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
      "challenge108",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [HEAVY, "2,2"],
            [HEAVY, "2,1"],
            [SNIPERS[0]!, "1,0"],
            [SNIPERS[1]!, "1,4"],
            [SNIPERS[1]!, "2,4"],
          ],
          "2,3",
          {},
          SNIPERS,
        );
      },
      TF2_SOUNDS_MISSING,
    ));

  it(CHOO_CHOO.name, () =>
    withBoard(
      "challenge108",
      (board) => plays(board, CHOO_CHOO),
      TF2_SOUNDS_MISSING,
    ),
  );

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard(
          "challenge108",
          (board) => plays(board, line),
          TF2_SOUNDS_MISSING,
        ),
      );
    }
  });
});
