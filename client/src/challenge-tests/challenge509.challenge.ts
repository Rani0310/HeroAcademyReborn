// Super Challenge Pack 23/30, "Hero Soldier": a TF2 soldier on a
// teleporter, with a typhoon on the dock, against a wounded axe thrower,
// shaman, witch and chieftain; knock out all four within 5 AP. See harness.ts
// for how the board is played and what each Step records, and expected.ts
// for what every challenge shares.
//
// Eight squares are teleporters (re/README.md "Teleporter squares"),
// 0,0, 0,2, 0,4 and 6,2 among them. The soldier's rocket knocks the witch out
// and her body back to 4,2, and a typhoon cast anywhere in columns 3 or 4 -
// they all do the same here - sweeps her body onto the teleporter at 6,2 and
// the shaman and the axe thrower (standing or not) back to the left edge. The
// soldier knocks those two out, goes through to 6,2, stomping her body for
// his action point back (re/README.md "The TF2 stomp's action point"), and
// rockets the chieftain from there. The bodies at 0,0 and 0,4 lie on
// teleporters too, more stomps for more action points, and each orc still
// standing gains Bloodrage as a body goes.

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
  SUPER_PACK,
  TEAM_KILL,
  WHEEL,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const SOLDIER = "tf2a-soldier@0,2";
const AXETHROWER = "axethrower@1,3";
const SHAMAN = "shaman@2,0";
const WITCH = "witch@3,2";
const CHIEFTAIN = "chieftain@8,2";

const BAZOOKA_FIRE = "sound/DWF_Bazooka_Fire.mp3";
const SOLDIER_FIRE_MAIN = "sound/TF2_Soldier_Fire_Main.mp3";
const DAMAGED_01 = "sound/ORC_Damaged_01.mp3";
const BAZOOKA_EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
const AXE_THROWER_KO = "sound/ORC_AxeThrower_KO.mp3";
const HERETIC_DEATH = "sound/DE-Heretic_Death.mp3";
const HORN_PICKUP = "sound/ORC_Horn_Pickup.mp3";
const HORN_DEPLOY = "sound/ORC_Horn_Deploy.mp3";
const SHAMAN_KO = "sound/ORC_Shaman_KO.mp3";
const RAGE_1 = "sound/ORC_Rage_1.mp3";
const KO_PLAYER_STOMP = "sound/KO_Player_Stomp.mp3";
const TELEPORT_CORE = "sound/DWF_Teleport_Core.mp3";
const CHIEFTAIN_KO = "sound/ORC_Chieftain_KO.mp3";

/** Who cheers when the board is won. */
const TEAM = [SOLDIER];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [];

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

/** tf2a-soldier@0,2 attacks axethrower@1,3: axethrower@1,3 300 -> 0, knocked out, to 2,4. */
function rocketsAxeThrower(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [AXETHROWER]: { hp: [300, 0], knockedOut: true, at: ["1,3", "2,4"] },
      },
      clips: {
        [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
        [AXETHROWER]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        AXE_THROWER_KO,
      ],
      flyouts: [`300 over ${AXETHROWER}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-soldier@0,2 attacks witch@3,2: witch@3,2 300 -> 0, knocked out, to 4,2. */
function rocketsWitch(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WITCH]: { hp: [300, 0], knockedOut: true, at: ["3,2", "4,2"] },
      },
      clips: {
        [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
        [WITCH]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        HERETIC_DEATH,
      ],
      flyouts: [`300 over ${WITCH}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** The typhoon, anywhere in columns 3 and 4, with the axe thrower's body at 2,4: it, the shaman and the witch's body swept to 0,4, 0,0 and 6,2. */
function typhoonWithAxeThrowerDown(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [AXETHROWER]: { at: ["2,4", "0,4"] },
        [SHAMAN]: { at: ["2,0", "0,0"] },
        [WITCH]: { at: ["4,2", "6,2"] },
      },
      clips: {
        [AXETHROWER]: ["KnockedOutIdle", "KnockedOutIdle"],
        [SHAMAN]: ["Damaged", "IdleWeak"],
        [WITCH]: ["KnockedOutIdle", "KnockedOutIdle"],
      },
      sounds: [HORN_PICKUP, HORN_DEPLOY, DAMAGED_01],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-soldier@0,2 attacks shaman@2,0: shaman@2,0 240 -> 0, knocked out. */
function rocketsShaman(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [SHAMAN]: { hp: [240, 0], knockedOut: true } },
      clips: {
        [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
        [SHAMAN]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        SHAMAN_KO,
      ],
      flyouts: [`240 over ${SHAMAN}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** The typhoon, anywhere in columns 3 and 4, with the axe thrower still up: it, the shaman and the witch's body swept to 0,3, 0,0 and 6,2. */
function typhoonWithAxeThrowerUp(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [AXETHROWER]: { at: ["1,3", "0,3"] },
        [SHAMAN]: { at: ["2,0", "0,0"] },
        [WITCH]: { at: ["4,2", "6,2"] },
      },
      clips: {
        [AXETHROWER]: ["Damaged", "IdleWeak"],
        [SHAMAN]: ["Damaged", "IdleWeak"],
        [WITCH]: ["KnockedOutIdle", "KnockedOutIdle"],
      },
      sounds: [HORN_PICKUP, HORN_DEPLOY, DAMAGED_01],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-soldier@0,2 attacks axethrower@1,3: axethrower@1,3 300 -> 0, knocked out. */
function shootsAxeThrowerPointBlank(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [AXETHROWER]: { hp: [300, 0], knockedOut: true } },
      clips: {
        [SOLDIER]: ["IdleActive", "AttackMelee", "IdleFull"],
        [AXETHROWER]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        SOLDIER_FIRE_MAIN,
        DAMAGED_01,
        KO_PUNCH,
        AXE_THROWER_KO,
      ],
      flyouts: [`300 over ${AXETHROWER}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/**
 * The soldier walks from one teleporter to another, where `body` lies: it
 * goes through and stomps the body, which wins it its action point back
 * (re/README.md "The TF2 stomp's action point"). Each orc still standing
 * (`ragers`) gains Bloodrage as the body goes.
 */
function stomps(
  ap: number,
  ko: number,
  from: string,
  body: string,
  to: string,
  ragers: string[],
): Step {
  return {
    ...step(ap, {
      units: { [SOLDIER]: { at: [from, to] }, [body]: { removed: true } },
      clips: {
        [SOLDIER]: ["IdleActive", "IdleFull", "Deploy", "IdleFull"],
        ...Object.fromEntries(
          ragers.map((u): [string, AnimName[]] => [
            u,
            ["GainBloodRage", "IdleWeak"],
          ]),
        ),
      },
      sounds: [
        SELECT,
        PONDER,
        ...(ragers.length ? [RAGE_1] : []),
        KO_PLAYER_STOMP,
        TELEPORT_CORE,
        TELEPORT_CORE,
      ],
    }),
    koCount: [ko, ko],
    ap: [ap, ap],
  };
}

/** tf2a-soldier@0,2 attacks chieftain@8,2: chieftain@8,2 300 -> 0, knocked out. */
function rocketsChieftain(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CHIEFTAIN]: { hp: [300, 0], knockedOut: true } },
      clips: {
        [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
        [CHIEFTAIN]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        CHIEFTAIN_KO,
      ],
      flyouts: [`300 over ${CHIEFTAIN}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-soldier@0,2 attacks axethrower@1,3: axethrower@1,3 300 -> 0, knocked out, to 0,4. */
function rocketsAxeThrowerTo04(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [AXETHROWER]: { hp: [300, 0], knockedOut: true, at: ["0,3", "0,4"] },
      },
      clips: {
        [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
        [AXETHROWER]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGED_01,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        AXE_THROWER_KO,
      ],
      flyouts: [`300 over ${AXETHROWER}`],
    }),
    koCount: [ko, ko + 1],
  };
}

const ENDING_1: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [CHIEFTAIN]: "KnockedOutIdle",
};
const ENDING_2: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [AXETHROWER]: "KnockedOutIdle",
  [SHAMAN]: "KnockedOutIdle",
  [CHIEFTAIN]: "KnockedOutIdle",
};
const ENDING_3: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [AXETHROWER]: "KnockedOutIdle",
  [CHIEFTAIN]: "KnockedOutIdle",
};
const ENDING_4: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [SHAMAN]: "KnockedOutIdle",
  [CHIEFTAIN]: "KnockedOutIdle",
};

/** Where the typhoon can go: anywhere in the two columns between the shaman and the witch's body. */
const TYPHOON_SQUARES = [3, 4].flatMap((x) =>
  [0, 1, 2, 3, 4].map((y) => `${x},${y}`),
);

/** However it was won: what the dock has left, and the ending. */
async function endsInWin(
  board: Board,
  ending: Record<string, string>,
  rack: (string | null)[],
): Promise<void> {
  deepEqual(board.game.rack, rack);
  await endsInVictory(
    board,
    "challenge509",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge518", SUPER_PACK),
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
  name: "tf2a-soldier@0,2 attacks witch@3,2, typhoon at 3,1, tf2a-soldier@0,2 attacks axethrower@1,3, tf2a-soldier@0,2 attacks shaman@2,0, tf2a-soldier@0,2 moves to 6,2, tf2a-soldier@0,2 attacks chieftain@8,2",
  acts: [
    [`${SOLDIER} attacks ${WITCH}`, rocketsWitch(4, 0)],
    [`typhoon at 3,1`, typhoonWithAxeThrowerUp(3, 1)],
    [`${SOLDIER} attacks ${AXETHROWER}`, shootsAxeThrowerPointBlank(2, 1)],
    [`${SOLDIER} attacks ${SHAMAN}`, rocketsShaman(1, 2)],
    [`${SOLDIER} moves to 6,2`, stomps(1, 3, "0,2", WITCH, "6,2", [CHIEFTAIN])],
    [`${SOLDIER} attacks ${CHIEFTAIN}`, wins(rocketsChieftain(0, 3))],
  ],
  ending: ENDING_2,
  rack: [null, null, null, null, null, null],
  gaps: [],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "tf2a-soldier@0,2 attacks axethrower@1,3, tf2a-soldier@0,2 attacks witch@3,2, typhoon at 3,0, tf2a-soldier@0,2 attacks shaman@2,0, tf2a-soldier@0,2 moves to 0,0, tf2a-soldier@0,2 moves to 0,4, tf2a-soldier@0,2 moves to 6,2, tf2a-soldier@0,2 attacks chieftain@8,2",
    acts: [
      [`${SOLDIER} attacks ${AXETHROWER}`, rocketsAxeThrower(4, 0)],
      [`${SOLDIER} attacks ${WITCH}`, rocketsWitch(3, 1)],
      [`typhoon at 3,0`, typhoonWithAxeThrowerDown(2, 2)],
      [`${SOLDIER} attacks ${SHAMAN}`, rocketsShaman(1, 2)],
      [
        `${SOLDIER} moves to 0,0`,
        stomps(1, 3, "0,2", SHAMAN, "0,0", [CHIEFTAIN]),
      ],
      [`${SOLDIER} moves to 0,4`, stomps(1, 3, "0,0", AXETHROWER, "0,4", [])],
      [`${SOLDIER} moves to 6,2`, stomps(1, 3, "0,4", WITCH, "6,2", [])],
      [`${SOLDIER} attacks ${CHIEFTAIN}`, wins(rocketsChieftain(0, 3))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2a-soldier@0,2 attacks axethrower@1,3, tf2a-soldier@0,2 attacks witch@3,2, typhoon at 3,0, tf2a-soldier@0,2 attacks shaman@2,0, tf2a-soldier@0,2 moves to 6,2, tf2a-soldier@0,2 attacks chieftain@8,2",
    acts: [
      [`${SOLDIER} attacks ${AXETHROWER}`, rocketsAxeThrower(4, 0)],
      [`${SOLDIER} attacks ${WITCH}`, rocketsWitch(3, 1)],
      [`typhoon at 3,0`, typhoonWithAxeThrowerDown(2, 2)],
      [`${SOLDIER} attacks ${SHAMAN}`, rocketsShaman(1, 2)],
      [
        `${SOLDIER} moves to 6,2`,
        stomps(1, 3, "0,2", WITCH, "6,2", [CHIEFTAIN]),
      ],
      [`${SOLDIER} attacks ${CHIEFTAIN}`, wins(rocketsChieftain(0, 3))],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2a-soldier@0,2 attacks axethrower@1,3, tf2a-soldier@0,2 attacks witch@3,2, typhoon at 3,1, tf2a-soldier@0,2 attacks shaman@2,0, tf2a-soldier@0,2 moves to 0,0, tf2a-soldier@0,2 moves to 6,2, tf2a-soldier@0,2 attacks chieftain@8,2",
    acts: [
      [`${SOLDIER} attacks ${AXETHROWER}`, rocketsAxeThrower(4, 0)],
      [`${SOLDIER} attacks ${WITCH}`, rocketsWitch(3, 1)],
      [`typhoon at 3,1`, typhoonWithAxeThrowerDown(2, 2)],
      [`${SOLDIER} attacks ${SHAMAN}`, rocketsShaman(1, 2)],
      [
        `${SOLDIER} moves to 0,0`,
        stomps(1, 3, "0,2", SHAMAN, "0,0", [CHIEFTAIN]),
      ],
      [`${SOLDIER} moves to 6,2`, stomps(1, 3, "0,0", WITCH, "6,2", [])],
      [`${SOLDIER} attacks ${CHIEFTAIN}`, wins(rocketsChieftain(0, 3))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2a-soldier@0,2 attacks axethrower@1,3, tf2a-soldier@0,2 attacks witch@3,2, typhoon at 3,1, tf2a-soldier@0,2 attacks shaman@2,0, tf2a-soldier@0,2 moves to 0,4, tf2a-soldier@0,2 moves to 6,2, tf2a-soldier@0,2 attacks chieftain@8,2",
    acts: [
      [`${SOLDIER} attacks ${AXETHROWER}`, rocketsAxeThrower(4, 0)],
      [`${SOLDIER} attacks ${WITCH}`, rocketsWitch(3, 1)],
      [`typhoon at 3,1`, typhoonWithAxeThrowerDown(2, 2)],
      [`${SOLDIER} attacks ${SHAMAN}`, rocketsShaman(1, 2)],
      [
        `${SOLDIER} moves to 0,4`,
        stomps(1, 3, "0,2", AXETHROWER, "0,4", [CHIEFTAIN]),
      ],
      [`${SOLDIER} moves to 6,2`, stomps(1, 3, "0,4", WITCH, "6,2", [])],
      [`${SOLDIER} attacks ${CHIEFTAIN}`, wins(rocketsChieftain(0, 3))],
    ],
    ending: ENDING_4,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2a-soldier@0,2 attacks witch@3,2, typhoon at 3,0, tf2a-soldier@0,2 attacks axethrower@1,3, tf2a-soldier@0,2 attacks shaman@2,0, tf2a-soldier@0,2 moves to 0,0, tf2a-soldier@0,2 moves to 6,2, tf2a-soldier@0,2 attacks chieftain@8,2",
    acts: [
      [`${SOLDIER} attacks ${WITCH}`, rocketsWitch(4, 0)],
      [`typhoon at 3,0`, typhoonWithAxeThrowerUp(3, 1)],
      [`${SOLDIER} attacks ${AXETHROWER}`, shootsAxeThrowerPointBlank(2, 1)],
      [`${SOLDIER} attacks ${SHAMAN}`, rocketsShaman(1, 2)],
      [
        `${SOLDIER} moves to 0,0`,
        stomps(1, 3, "0,2", SHAMAN, "0,0", [CHIEFTAIN]),
      ],
      [`${SOLDIER} moves to 6,2`, stomps(1, 3, "0,0", WITCH, "6,2", [])],
      [`${SOLDIER} attacks ${CHIEFTAIN}`, wins(rocketsChieftain(0, 3))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2a-soldier@0,2 attacks witch@3,2, typhoon at 3,0, tf2a-soldier@0,2 attacks shaman@2,0, tf2a-soldier@0,2 moves to 6,2, tf2a-soldier@0,2 attacks chieftain@8,2, tf2a-soldier@0,2 moves to 0,0, tf2a-soldier@0,2 attacks axethrower@1,3",
    acts: [
      [`${SOLDIER} attacks ${WITCH}`, rocketsWitch(4, 0)],
      [`typhoon at 3,0`, typhoonWithAxeThrowerUp(3, 1)],
      [`${SOLDIER} attacks ${SHAMAN}`, rocketsShaman(2, 1)],
      [
        `${SOLDIER} moves to 6,2`,
        stomps(2, 2, "0,2", WITCH, "6,2", [AXETHROWER, CHIEFTAIN]),
      ],
      [`${SOLDIER} attacks ${CHIEFTAIN}`, rocketsChieftain(1, 2)],
      [`${SOLDIER} moves to 0,0`, stomps(1, 3, "6,2", SHAMAN, "0,0", [])],
      [`${SOLDIER} attacks ${AXETHROWER}`, wins(rocketsAxeThrowerTo04(0, 3))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
  {
    name: "tf2a-soldier@0,2 attacks witch@3,2, typhoon at 3,1, tf2a-soldier@0,2 attacks shaman@2,0, tf2a-soldier@0,2 moves to 0,0, tf2a-soldier@0,2 attacks axethrower@1,3, tf2a-soldier@0,2 moves to 6,2, tf2a-soldier@0,2 attacks chieftain@8,2",
    acts: [
      [`${SOLDIER} attacks ${WITCH}`, rocketsWitch(4, 0)],
      [`typhoon at 3,1`, typhoonWithAxeThrowerUp(3, 1)],
      [`${SOLDIER} attacks ${SHAMAN}`, rocketsShaman(2, 1)],
      [
        `${SOLDIER} moves to 0,0`,
        stomps(2, 2, "0,2", SHAMAN, "0,0", [AXETHROWER, CHIEFTAIN]),
      ],
      [`${SOLDIER} attacks ${AXETHROWER}`, rocketsAxeThrowerTo04(1, 2)],
      [`${SOLDIER} moves to 6,2`, stomps(1, 3, "0,0", WITCH, "6,2", [])],
      [`${SOLDIER} attacks ${CHIEFTAIN}`, wins(rocketsChieftain(0, 3))],
    ],
    ending: ENDING_3,
    rack: [null, null, null, null, null, null],
    gaps: [],
  },
];

describe("challenge509 Hero Soldier", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge509",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(SOLDIER, 800, 800, "IdleFull"),
          standing(AXETHROWER, 300, 800, "IdleWeak"),
          standing(SHAMAN, 240, 800, "IdleWeak"),
          standing(WITCH, 300, 800, "IdleWeak"),
          standing(CHIEFTAIN, 300, 1000, "IdleWeak"),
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
      "challenge509",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [SOLDIER, "0,1"],
            [SOLDIER, "1,1"],
            [SOLDIER, "2,1"],
            [SOLDIER, "1,1"],
            [SOLDIER, "0,1"],
          ],
          "1,2",
        );
      },
      [],
    ));

  it("wins: the soldier rockets the witch, the typhoon sweeps her body onto the teleporter at 6,2, he knocks out the axe thrower and the shaman, goes through to stomp her, and rockets the chieftain", () =>
    withBoard("challenge509", (board) => plays(board, MAIN), MAIN.gaps));

  it("after both rockets, the typhoon sweeps the same from any square in columns 3 and 4, and the wheel takes it back", () =>
    withBoard("challenge509", async (board) => {
      await board.tapNote();
      deepEqual(
        await board.act(`${SOLDIER} attacks ${AXETHROWER}`),
        rocketsAxeThrower(4, 0),
      );
      deepEqual(
        await board.act(`${SOLDIER} attacks ${WITCH}`),
        rocketsWitch(3, 1),
      );
      for (const square of TYPHOON_SQUARES) {
        deepEqual(
          await board.act(`typhoon at ${square}`),
          typhoonWithAxeThrowerDown(2, 2),
        );
        deepEqual(await board.wheel(), {
          ...step(2, {
            units: {
              [AXETHROWER]: { at: ["0,4", "2,4"] },
              [SHAMAN]: { at: ["0,0", "2,0"] },
              [WITCH]: { at: ["6,2", "4,2"] },
            },
            sounds: [WHEEL],
          }),
          ap: [2, 3],
          koCount: [2, 2],
        });
        deepEqual(board.game.rack, ["typhoon", null, null, null, null, null]);
      }
    }));

  it("after the witch's rocket alone, the typhoon sweeps the same from any square in columns 3 and 4, and the wheel takes it back", () =>
    withBoard("challenge509", async (board) => {
      await board.tapNote();
      deepEqual(
        await board.act(`${SOLDIER} attacks ${WITCH}`),
        rocketsWitch(4, 0),
      );
      for (const square of TYPHOON_SQUARES) {
        deepEqual(
          await board.act(`typhoon at ${square}`),
          typhoonWithAxeThrowerUp(3, 1),
        );
        deepEqual(await board.wheel(), {
          ...step(3, {
            units: {
              [AXETHROWER]: { at: ["0,3", "1,3"] },
              [SHAMAN]: { at: ["0,0", "2,0"] },
              [WITCH]: { at: ["6,2", "4,2"] },
            },
            sounds: [WHEEL],
          }),
          ap: [3, 4],
          koCount: [1, 1],
        });
        deepEqual(board.game.rack, ["typhoon", null, null, null, null, null]);
      }
    }));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge509", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
