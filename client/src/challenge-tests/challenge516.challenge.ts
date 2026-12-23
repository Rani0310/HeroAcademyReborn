// Super Challenge Pack 14/30, "Void Crusher": two impalers and a void monk
// against a grenadier on 400, a bazooka on 325 and a paladin, with three of
// their engineers knocked out; stomp three of them within 5 AP. See harness.ts
// for how the board is played and what each Step records, and expected.ts for
// what every challenge shares.
//
// There's only the one line (its first two attacks either way round; the other
// order shows nothing new, see the top of expected.ts). The impaler at 3,2
// knocks out the grenadier, then spears the bazooka, pulling its body in to
// 4,2. The void monk walks over three bodies in turn (re/README.md
// "Stomping"): the bazooka's at 4,2, the grenadier's at 4,3 and the engineer's
// at 7,3.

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
  STEPS,
  STOMP_THREE,
  SUPER_PACK,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const IMPALER_32 = "impaler@3,2";
const IMPALER_54 = "impaler@5,4";
const VOIDMONK = "voidmonk@3,0";
const GRENADIER = "grenadier@4,3";
const BAZOOKA = "bazooka@5,2";
const PALADIN = "paladin@5,1";
const ENGINEER_02 = "engineer@0,2";
const ENGINEER_73 = "engineer@7,3";
const ENGINEER_80 = "engineer@8,0";

const KO_PLAYER_STOMP = "sound/KO_Player_Stomp.mp3";

/** Who cheers when the board is won. */
const TEAM = [IMPALER_32, IMPALER_54, VOIDMONK];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [PALADIN];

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

/** impaler@3,2 attacks grenadier@4,3: grenadier@4,3 400 -> 0, knocked out. */
function impalerAttacksGrenadier(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [GRENADIER]: { hp: [400, 0], knockedOut: true } },
      clips: {
        [IMPALER_32]: ["IdleActive", "Attack", "IdleFull"],
        [GRENADIER]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/DE-Impaler_Attack_Throw_Spear.mp3",
        "sound/DWF_Damaged_01.mp3",
        KO_PUNCH,
      ],
      flyouts: [`400 over ${GRENADIER}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** impaler@3,2 attacks bazooka@5,2: bazooka@5,2 325 -> 0, knocked out, to 4,2. */
function impalerAttacksBazooka(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [BAZOOKA]: { hp: [325, 0], knockedOut: true, at: ["5,2", "4,2"] },
      },
      clips: {
        [IMPALER_32]: ["IdleActive", "Attack", "IdleFull"],
        [BAZOOKA]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/DE-Impaler_Attack_Throw_Spear.mp3",
        "sound/DWF_Damaged_01.mp3",
        KO_PUNCH,
      ],
      flyouts: [`325 over ${BAZOOKA}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** voidmonk@3,0 moves to 4,2: bazooka@5,2 gone. */
function voidmonkMovesTo42(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { at: [from, "4,2"] },
        [BAZOOKA]: { removed: true },
      },
      clips: { [VOIDMONK]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@3,0 moves to 4,3: grenadier@4,3 gone. */
function voidmonkMovesTo43(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { at: [from, "4,3"] },
        [GRENADIER]: { removed: true },
      },
      clips: { [VOIDMONK]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
  };
}

/** voidmonk@3,0 moves to 7,3: engineer@7,3 gone. */
function voidmonkMovesTo73(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [VOIDMONK]: { at: [from, "7,3"] },
        [ENGINEER_73]: { removed: true },
      },
      clips: { [VOIDMONK]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
  };
}

const ENDING_1: Record<string, string> = {
  [IMPALER_32]: "Cheer",
  [IMPALER_54]: "Cheer",
  [VOIDMONK]: "Cheer",
  [PALADIN]: "Defeated",
  [ENGINEER_02]: "KnockedOutIdle",
  [ENGINEER_80]: "KnockedOutIdle",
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
    "challenge516",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge521", SUPER_PACK),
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
  name: "impaler@3,2 attacks grenadier@4,3, impaler@3,2 attacks bazooka@5,2, voidmonk@3,0 moves to 4,2, voidmonk@3,0 moves to 4,3, voidmonk@3,0 moves to 7,3",
  acts: [
    [`${IMPALER_32} attacks ${GRENADIER}`, impalerAttacksGrenadier(4, 0)],
    [`${IMPALER_32} attacks ${BAZOOKA}`, impalerAttacksBazooka(3, 1)],
    [`${VOIDMONK} moves to 4,2`, voidmonkMovesTo42(2, 2, "3,0")],
    [`${VOIDMONK} moves to 4,3`, voidmonkMovesTo43(1, 2, "4,2")],
    [`${VOIDMONK} moves to 7,3`, wins(voidmonkMovesTo73(0, 2, "4,3"))],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [],
};

describe("challenge516 Void Crusher", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge516",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(STOMP_THREE));
        deepEqual(board.units(), [
          standing(IMPALER_32, 800, 800, "IdleFull"),
          standing(IMPALER_54, 800, 800, "IdleFull"),
          standing(VOIDMONK, 800, 800, "IdleFull"),
          standing(GRENADIER, 400, 800, "IdleWeak"),
          standing(BAZOOKA, 325, 650, "IdleWeak"),
          standing(PALADIN, 675, 900, "Idle"),
          {
            ...standing(ENGINEER_02, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          {
            ...standing(ENGINEER_73, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          {
            ...standing(ENGINEER_80, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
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
      "challenge516",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [IMPALER_54, "3,4"],
            [IMPALER_54, "5,4"],
            [IMPALER_54, "3,4"],
            [IMPALER_54, "5,4"],
            [IMPALER_54, "3,4"],
          ],
          "4,4",
        );
      },
      [],
    ));

  it("wins: the impaler knocks out the grenadier and pulls in the bazooka, and the void monk walks over three bodies", () =>
    withBoard("challenge516", (board) => plays(board, MAIN), MAIN.gaps));

  // The search found no other way to win (see the top of expected.ts).
});
