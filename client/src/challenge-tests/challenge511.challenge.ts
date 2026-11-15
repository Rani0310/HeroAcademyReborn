// Super Challenge Pack 12/30, "Congregate, Detonate": a witch with a weapon, a
// TF2 demoman, spy and soldier, and an axe thrower, with meat on the dock,
// against four wounded warriors and a fifth knocked out at 5,1; knock out the
// four standing within 5 AP. See harness.ts for how the board is played and
// what each Step records, and expected.ts for what every challenge shares.
//
// The witch's attack on a body blows it up, hurting everything round it
// (re/README.md "The witch's corpse explosion"). The soldier's rockets knock
// the warriors at 7,3 and 5,3 back in beside the body at 5,1, to 6,2 and 4,2
// (re/README.md "The TF2 soldier's ranged-only knockback"), and he steps to
// 6,4 or 7,4 between the two shots to aim the second. With the meat's Power,
// the witch's blast on the body is a big one that knocks out all four.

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

const WITCH = "witch@2,1";
const DEMOMAN = "tf2a-demoman@0,4";
const SPY = "tf2a-spy@0,0";
const AXETHROWER = "axethrower@8,0";
const SOLDIER = "tf2a-soldier@8,4";
const WARRIOR_51 = "warrior@5,1";
const WARRIOR_52 = "warrior@5,2";
const WARRIOR_53 = "warrior@5,3";
const WARRIOR_60 = "warrior@6,0";
const WARRIOR_73 = "warrior@7,3";

const BAZOOKA_FIRE = "sound/DWF_Bazooka_Fire.mp3";
const SOLDIER_FIRE_MAIN = "sound/TF2_Soldier_Fire_Main.mp3";
const DAMAGED_01 = "sound/ORC_Damaged_01.mp3";
const BAZOOKA_EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
const WARRIOR_KO = "sound/ORC_Warrior_KO.mp3";

/** Who cheers when the board is won. */
const TEAM = [WITCH, DEMOMAN, SPY, AXETHROWER, SOLDIER];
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

/** tf2a-soldier@8,4 attacks warrior@7,3: warrior@7,3 400 -> 100, to 6,2. */
function soldierAttacksWarriorFrom4001(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [WARRIOR_73]: { hp: [400, 100], at: ["7,3", "6,2"] } },
      clips: {
        [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_73]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGED_01,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [`300 over ${WARRIOR_73}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-soldier@8,4 moves to 6,4. */
function soldierMovesTo64(ap: number, ko: number, from: string): Step {
  return { ...moved(SOLDIER, "6,4", ap, from), koCount: [ko, ko] };
}

/** tf2a-soldier@8,4 attacks warrior@5,3: warrior@5,3 400 -> 100, to 4,2. */
function soldierAttacksWarriorFrom4002(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [WARRIOR_53]: { hp: [400, 100], at: ["5,3", "4,2"] } },
      clips: {
        [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
        [WARRIOR_53]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGED_01,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [`300 over ${WARRIOR_53}`],
    }),
    koCount: [ko, ko],
  };
}

/** meat on witch@2,1. */
function meatOnWitch(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      clips: { [WITCH]: ["UpgradeScroll", "IdleFull"] },
      sounds: ["sound/ORC_Meat_Pickup.mp3", "sound/ORC_Meat_Deploy.mp3"],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-soldier@8,4 moves to 7,4. */
function soldierMovesTo74(ap: number, ko: number, from: string): Step {
  return { ...moved(SOLDIER, "7,4", ap, from), koCount: [ko, ko] };
}

/** witch@2,1 attacks warrior@5,1: warrior@5,2 200 -> 0, knocked out; warrior@5,3 100 -> 0, knocked out; warrior@6,0 200 -> 0, knocked out; warrior@7,3 100 -> 0, knocked out; warrior@5,1 gone (Toil and Trouble!). */
function witchAttacksWarrior(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [WARRIOR_52]: { hp: [200, 0], knockedOut: true },
        [WARRIOR_53]: { hp: [100, 0], knockedOut: true },
        [WARRIOR_60]: { hp: [200, 0], knockedOut: true },
        [WARRIOR_73]: { hp: [100, 0], knockedOut: true },
        [WARRIOR_51]: { removed: true },
      },
      clips: {
        [WITCH]: ["IdleActive", "Ability", "IdleFull"],
        [WARRIOR_52]: ["KnockedOut", "KnockedOut", "KnockedOutIdle"],
        [WARRIOR_53]: ["KnockedOut", "KnockedOut", "KnockedOutIdle"],
        [WARRIOR_60]: ["KnockedOut", "KnockedOut", "KnockedOutIdle"],
        [WARRIOR_73]: ["KnockedOut", "KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/Orc_Witch_Corpse.mp3",
        DAMAGED_01,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        "sound/KO_Player_Stomp.mp3",
        WARRIOR_KO,
        WARRIOR_KO,
        WARRIOR_KO,
        WARRIOR_KO,
      ],
      flyouts: [
        `200 over ${WARRIOR_52}`,
        `100 over ${WARRIOR_53}`,
        `200 over ${WARRIOR_60}`,
        `100 over ${WARRIOR_73}`,
      ],
      banners: [`Toil and Trouble! over ${WITCH}`],
    }),
    koCount: [ko, ko + 4],
  };
}

const ENDING_1: Record<string, string> = {
  [WITCH]: "Cheer",
  [DEMOMAN]: "Cheer",
  [SPY]: "Cheer",
  [AXETHROWER]: "Cheer",
  [SOLDIER]: "Cheer",
  [WARRIOR_52]: "KnockedOut",
  [WARRIOR_53]: "KnockedOut",
  [WARRIOR_60]: "KnockedOut",
  [WARRIOR_73]: "KnockedOut",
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
    "challenge511",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge529", SUPER_PACK),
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
  name: "tf2a-soldier@8,4 attacks warrior@7,3, tf2a-soldier@8,4 moves to 7,4, tf2a-soldier@8,4 attacks warrior@5,3, meat on witch@2,1, witch@2,1 attacks warrior@5,1",
  acts: [
    [`${SOLDIER} attacks ${WARRIOR_73}`, soldierAttacksWarriorFrom4001(4, 0)],
    [`${SOLDIER} moves to 7,4`, soldierMovesTo74(3, 0, "8,4")],
    [`${SOLDIER} attacks ${WARRIOR_53}`, soldierAttacksWarriorFrom4002(2, 0)],
    [`meat on ${WITCH}`, meatOnWitch(1, 0)],
    [`${WITCH} attacks ${WARRIOR_51}`, wins(witchAttacksWarrior(0, 0))],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [
    ...TF2_SOUNDS_MISSING.filter((gap) => !gap.includes("TF2-Scout_Death")),
  ],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "tf2a-soldier@8,4 attacks warrior@7,3, tf2a-soldier@8,4 moves to 6,4, tf2a-soldier@8,4 attacks warrior@5,3, meat on witch@2,1, witch@2,1 attacks warrior@5,1",
    acts: [
      [`${SOLDIER} attacks ${WARRIOR_73}`, soldierAttacksWarriorFrom4001(4, 0)],
      [`${SOLDIER} moves to 6,4`, soldierMovesTo64(3, 0, "8,4")],
      [`${SOLDIER} attacks ${WARRIOR_53}`, soldierAttacksWarriorFrom4002(2, 0)],
      [`meat on ${WITCH}`, meatOnWitch(1, 0)],
      [`${WITCH} attacks ${WARRIOR_51}`, wins(witchAttacksWarrior(0, 0))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [
      ...TF2_SOUNDS_MISSING.filter((gap) => !gap.includes("TF2-Scout_Death")),
    ],
  },
];

describe("challenge511 Congregate, Detonate", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge511",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(WITCH, 800, 800, "IdleFull"),
          standing(DEMOMAN, 800, 800, "IdleFull"),
          standing(SPY, 650, 650, "IdleFull"),
          standing(AXETHROWER, 800, 800, "IdleFull"),
          standing(SOLDIER, 800, 800, "IdleFull"),
          {
            ...standing(WARRIOR_51, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          standing(WARRIOR_52, 200, 800, "IdleWeak"),
          standing(WARRIOR_53, 400, 800, "IdleWeak"),
          standing(WARRIOR_60, 200, 800, "IdleWeak"),
          standing(WARRIOR_73, 400, 800, "IdleWeak"),
        ]);
        deepEqual(board.game.rack, ["meat", null, null, null, null, null]);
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
      [...TF2_SOUNDS_MISSING.filter((gap) => !gap.includes("TF2-Scout_Death"))],
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge511",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [WITCH, "0,1"],
            [WITCH, "2,1"],
            [WITCH, "0,1"],
            [WITCH, "2,1"],
            [WITCH, "0,1"],
          ],
          "1,0",
        );
      },
      [...TF2_SOUNDS_MISSING.filter((gap) => !gap.includes("TF2-Scout_Death"))],
    ));

  it("wins: the soldier rockets two warriors in beside the body, the meat goes on the witch, and her blast on the body takes all four", () =>
    withBoard("challenge511", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge511", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
