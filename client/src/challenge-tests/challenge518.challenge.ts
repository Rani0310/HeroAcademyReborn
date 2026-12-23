// Super Challenge Pack 24/30, "Easily Distracted": an axe thrower with meat
// and a weapon, another axe thrower, a witch and a warrior, against two
// knights, an archer on 200 and a cleric already knocked out; knock out the
// three standing within 5 AP. See harness.ts for how the board is played and
// what each Step records, and expected.ts for what every challenge shares.
//
// There's only the one way. The witch knocks the archer out on the teleporter
// at 6,2 (re/README.md "Teleporter squares"), and the axe thrower on the
// teleporter at 2,2 goes straight through onto her body, stomping it. With the
// meat's Power from there, his throw at the knight at 6,0 is a big one that
// knocks him out, and his next takes the knight at 7,3 down to 450, wounded
// enough for the warrior beside him to execute (re/README.md "The warrior's
// execute").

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
  SUPER_PACK,
  TEAM_KILL,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const AXETHROWER_22 = "axethrower@2,2";
const AXETHROWER_40 = "axethrower@4,0";
const WITCH = "witch@4,3";
const WARRIOR = "warrior@8,3";
const CLERIC = "cleric@6,3";
const KNIGHT_73 = "knight@7,3";
const ARCHER = "archer@6,2";
const KNIGHT_60 = "knight@6,0";

/** Who cheers when the board is won. */
const TEAM = [AXETHROWER_22, AXETHROWER_40, WITCH, WARRIOR];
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

/** witch@4,3 attacks archer@6,2: archer@6,2 200 -> 0, knocked out. */
function witchAttacksArcher(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [ARCHER]: { hp: [200, 0], knockedOut: true } },
      clips: {
        [WITCH]: ["IdleActive", "Attack", "IdleFull"],
        [ARCHER]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/Orc_Witch_Attack.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Archer_Element.mp3",
      ],
      flyouts: [`200 over ${ARCHER}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** axethrower@2,2 moves to 6,2: archer@6,2 gone. */
function axethrowerMovesTo62(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [AXETHROWER_22]: { at: [from, "6,2"] },
        [ARCHER]: { removed: true },
      },
      clips: {
        [AXETHROWER_22]: ["IdleActive", "IdleFull", "Deploy", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/KO_Player_Stomp.mp3",
        "sound/DWF_Teleport_Core.mp3",
        "sound/DWF_Teleport_Core.mp3",
        "sound/ORC_AxeThrower_Deploy.mp3",
      ],
    }),
    koCount: [ko, ko],
  };
}

/** axethrower@2,2 attacks knight@6,0: knight@6,0 800 -> 0, knocked out (Furious Scythe!). */
function axethrowerAttacksKnightFrom800(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT_60]: { hp: [800, 0], knockedOut: true } },
      clips: {
        [AXETHROWER_22]: ["IdleActive", "AttackBig", "IdleFull"],
        [KNIGHT_60]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_AxeThrower_Special.mp3",
        "sound/ORC_AxeThrower_Axe_Thrown.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Knight_Element.mp3",
      ],
      flyouts: [`800 over ${KNIGHT_60}`],
      banners: [`Furious Scythe! over ${AXETHROWER_22}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** axethrower@2,2 attacks knight@7,3: knight@7,3 850 -> 450. */
function axethrowerAttacksKnightFrom850(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT_73]: { hp: [850, 450] } },
      clips: {
        [AXETHROWER_22]: ["IdleActive", "Ability", "IdleFull"],
        [KNIGHT_73]: ["DamagedUpgrade", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_AxeThrower_Attack.mp3",
        "sound/ORC_AxeThrower_Axe_Thrown.mp3",
        DAMAGE,
      ],
      flyouts: [`400 over ${KNIGHT_73}`],
    }),
    koCount: [ko, ko],
  };
}

/** warrior@8,3 attacks knight@7,3: knight@7,3 450 -> 0, knocked out. */
function warriorAttacksKnight(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT_73]: { hp: [450, 0], knockedOut: true } },
      clips: {
        [WARRIOR]: ["IdleActive", "Ability", "IdleFull"],
        [KNIGHT_73]: [
          "Damaged",
          "Damaged",
          "IdleWeak",
          "KnockedOut",
          "KnockedOutIdle",
        ],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Warrior_Attack.mp3",
        DAMAGE,
        DAMAGE,
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Knight_Element.mp3",
      ],
      flyouts: [`450 over ${KNIGHT_73}`],
    }),
    koCount: [ko, ko + 1],
  };
}

const ENDING_1: Record<string, string> = {
  [AXETHROWER_22]: "Cheer",
  [AXETHROWER_40]: "Cheer",
  [WITCH]: "Cheer",
  [WARRIOR]: "Cheer",
  [CLERIC]: "KnockedOutIdle",
  [KNIGHT_73]: "KnockedOutIdle",
  [KNIGHT_60]: "KnockedOutIdle",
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
    "challenge518",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge526", SUPER_PACK),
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
  name: "witch@4,3 attacks archer@6,2, axethrower@2,2 moves to 6,2, axethrower@2,2 attacks knight@6,0, axethrower@2,2 attacks knight@7,3, warrior@8,3 attacks knight@7,3",
  acts: [
    [`${WITCH} attacks ${ARCHER}`, witchAttacksArcher(4, 0)],
    [`${AXETHROWER_22} moves to 6,2`, axethrowerMovesTo62(3, 1, "2,2")],
    [
      `${AXETHROWER_22} attacks ${KNIGHT_60}`,
      axethrowerAttacksKnightFrom800(2, 1),
    ],
    [
      `${AXETHROWER_22} attacks ${KNIGHT_73}`,
      axethrowerAttacksKnightFrom850(1, 2),
    ],
    [`${WARRIOR} attacks ${KNIGHT_73}`, wins(warriorAttacksKnight(0, 2))],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [],
};

describe("challenge518 Easily Distracted", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge518",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(AXETHROWER_22, 800, 800, "IdleFull"),
          standing(AXETHROWER_40, 800, 800, "IdleFull"),
          standing(WITCH, 800, 800, "IdleFull"),
          standing(WARRIOR, 800, 800, "IdleFull"),
          { ...standing(CLERIC, 0, 800, "KnockedOutIdle"), knockedOut: true },
          standing(KNIGHT_73, 850, 1000, "Idle"),
          standing(ARCHER, 200, 800, "IdleWeak"),
          standing(KNIGHT_60, 800, 1000, "Idle"),
        ]);
        deepEqual(board.game.rack, [null, null, null, null, null, null]);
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
      "challenge518",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [WITCH, "2,3"],
            [WITCH, "4,3"],
            [WITCH, "2,3"],
            [WITCH, "4,3"],
            [WITCH, "2,3"],
          ],
          "3,2",
        );
      },
      [],
    ));

  it("wins: the witch knocks out the archer, the axe thrower teleports onto her body, throws the knight at 6,0 out and the other down to wounded, and the warrior executes him", () =>
    withBoard("challenge518", (board) => plays(board, MAIN), MAIN.gaps));

  // The search found no other way to win (see the top of expected.ts).
});
