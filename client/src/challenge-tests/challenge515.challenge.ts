// Super Challenge Pack 19/30, "The Fast Lane": a TF2 heavy and a scout with a
// sandvich, with the spy, medic and demoman knocked out, and a soldier and a
// respawn token on the dock, against a knight on the Resist square at 4,2 and
// a cleric on 200; knock out the knight within 5 AP. See harness.ts for how
// the board is played and what each Step records, and expected.ts for what
// every challenge shares.
//
// The sandvich (re/README.md "The sandvich") takes the scout all the way to
// the Power square at 5,1, onto the archer's body there, which wins him his
// action point back (re/README.md "The TF2 stomp's action point"), and his big
// shot from there knocks out the cleric. The respawn token, for nothing,
// brings the spy back to the dock (re/README.md "The TF2 respawn token"). She
// comes on at 1,2, walks round behind the knight onto the cleric's body,
// another action point back, and backstabs him twice (re/README.md "The TF2
// spy's backstab"): 640, then the last 360. The search found no other line
// (see the top of expected.ts).

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  FIELD_LOOP,
  KNIGHT_KILL,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  STEPS,
  SUPER_PACK,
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

const SPY_73 = "tf2a-spy@7,3";
const HEAVY = "tf2a-heavy@0,2";
const MEDIC = "tf2a-medic@1,0";
const DEMOMAN = "tf2a-demoman@8,1";
const SCOUT = "tf2a-scout@0,0";
const KNIGHT = "knight@4,2";
const ARCHER_34 = "archer@3,4";
const CLERIC = "cleric@5,2";
const ARCHER_51 = "archer@5,1";
const WIZARD = "wizard@8,4";
const SPY_12 = "tf2a-spy@1,2";

/** Who cheers when the board is won. */
const TEAM = [HEAVY, SCOUT, SPY_12];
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

/** tf2a-scout@0,0 moves to 5,1: archer@5,1 gone. */
function scoutMovesTo51(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [SCOUT]: { at: [from, "5,1"] }, [ARCHER_51]: { removed: true } },
      clips: { [SCOUT]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [
        SELECT,
        PONDER,
        STEPS,
        "sound/Game_Land_Sword.mp3",
        "sound/KO_Player_Stomp.mp3",
      ],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-scout@0,0 attacks cleric@5,2: cleric@5,2 200 -> 0, knocked out (Play Ball!!). */
function scoutAttacksCleric(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [CLERIC]: { hp: [200, 0], knockedOut: true } },
      clips: {
        [SCOUT]: ["IdleActive", "AttackBig", "IdleFull"],
        [CLERIC]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/TF2_Scout_Attack_Main.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Cleric_Element.mp3",
      ],
      flyouts: [`200 over ${CLERIC}`],
      banners: [`Play Ball!! over ${SCOUT}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2-RespawnToken at 7,3: tf2a-spy@7,3 gone. */
function tf2RespawnTokenAt73(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [SPY_73]: { removed: true } },
      sounds: [
        "sound/TF2_Respawn_Pickup.mp3",
        "sound/TF2_Respawn_Deploy.mp3",
        "sound/Game_Revive.mp3",
      ],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-spy at 1,2: tf2a-spy@1,2 to 1,2. */
function tf2aspyAt12(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [SPY_12]: { at: ["", "1,2"] } },
      clips: { [SPY_12]: ["Deploy", "IdleFull"] },
      sounds: [
        "sound/Game_Pickup_CharacterTile_Generic.mp3",
        "sound/TF2_Deploy_Spy.mp3",
      ],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-spy@1,2 moves to 3,2. */
function spyMovesTo32(ap: number, ko: number, from: string): Step {
  return { ...moved(SPY_12, "3,2", ap, from), koCount: [ko, ko] };
}

/** tf2a-spy@1,2 moves to 5,2: cleric@5,2 gone. */
function spyMovesTo52(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [SPY_12]: { at: [from, "5,2"] }, [CLERIC]: { removed: true } },
      clips: { [SPY_12]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, "sound/KO_Player_Stomp.mp3"],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-spy@1,2 attacks knight@4,2: knight@4,2 1000 -> 360. */
function spyAttacksKnightFrom1000(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT]: { hp: [1000, 360] } },
      clips: {
        [KNIGHT]: ["DamagedUpgrade", "IdleWeak"],
        [SPY_12]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [SELECT, PONDER, "sound/TF2_Spy_BackStab.mp3", DAMAGE],
      flyouts: [`640 over ${KNIGHT}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-spy@1,2 attacks knight@4,2: knight@4,2 360 -> 0, knocked out. */
function spyAttacksKnightFrom360(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT]: { hp: [360, 0], knockedOut: true } },
      clips: {
        [KNIGHT]: ["KnockedOut", "KnockedOutIdle"],
        [SPY_12]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/TF2_Spy_BackStab.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Knight_Element.mp3",
      ],
      flyouts: [`360 over ${KNIGHT}`],
    }),
    koCount: [ko, ko + 1],
  };
}

const ENDING_1: Record<string, string> = {
  [HEAVY]: "Cheer",
  [MEDIC]: "KnockedOutIdle",
  [DEMOMAN]: "KnockedOutIdle",
  [SCOUT]: "Cheer",
  [KNIGHT]: "KnockedOut",
  [ARCHER_34]: "KnockedOutIdle",
  [WIZARD]: "KnockedOutIdle",
  [SPY_12]: "Cheer",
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
    "challenge515",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge517", SUPER_PACK),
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
  name: "tf2a-scout@0,0 moves to 5,1, tf2a-scout@0,0 attacks cleric@5,2, tf2-RespawnToken at 7,3, tf2a-spy at 1,2, tf2a-spy@1,2 moves to 3,2, tf2a-spy@1,2 moves to 5,2, tf2a-spy@1,2 attacks knight@4,2, tf2a-spy@1,2 attacks knight@4,2",
  acts: [
    [`${SCOUT} moves to 5,1`, scoutMovesTo51(5, 0, "0,0")],
    [`${SCOUT} attacks ${CLERIC}`, scoutAttacksCleric(4, 0)],
    [`tf2-RespawnToken at 7,3`, tf2RespawnTokenAt73(4, 1)],
    [`tf2a-spy at 1,2`, tf2aspyAt12(3, 1)],
    [`${SPY_12} moves to 3,2`, spyMovesTo32(2, 1, "1,2")],
    [`${SPY_12} moves to 5,2`, spyMovesTo52(2, 1, "3,2")],
    [`${SPY_12} attacks ${KNIGHT}`, spyAttacksKnightFrom1000(1, 1)],
    [`${SPY_12} attacks ${KNIGHT}`, wins(spyAttacksKnightFrom360(0, 1))],
  ],
  ending: ENDING_1,
  rack: ["tf2a-soldier", null, null, null, null, null],
  gaps: [...TF2_SOUNDS_MISSING],
};

describe("challenge515 The Fast Lane", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge515",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(KNIGHT_KILL));
        deepEqual(board.units(), [
          { ...standing(SPY_73, 0, 650, "KnockedOutIdle"), knockedOut: true },
          standing(HEAVY, 1100, 1100, "IdleFull"),
          { ...standing(MEDIC, 0, 800, "KnockedOutIdle"), knockedOut: true },
          { ...standing(DEMOMAN, 0, 800, "KnockedOutIdle"), knockedOut: true },
          standing(SCOUT, 650, 650, "IdleFull"),
          standing(KNIGHT, 1000, 1000, "IdleFull"),
          {
            ...standing(ARCHER_34, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          standing(CLERIC, 200, 800, "IdleWeak"),
          {
            ...standing(ARCHER_51, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          { ...standing(WIZARD, 0, 800, "KnockedOutIdle"), knockedOut: true },
        ]);
        deepEqual(board.game.rack, [
          "tf2a-soldier",
          "tf2-RespawnToken",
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
      TF2_SOUNDS_MISSING,
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge515",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [HEAVY, "0,1"],
            [HEAVY, "0,2"],
            [HEAVY, "0,1"],
            [HEAVY, "0,2"],
            [HEAVY, "0,1"],
          ],
          "0,3",
        );
      },
      TF2_SOUNDS_MISSING,
    ));

  it("wins: the sandvich takes the scout onto the Power square to shoot the cleric, the respawn token brings the spy back, and she walks round onto the cleric's body to backstab the knight twice", () =>
    withBoard("challenge515", (board) => plays(board, MAIN), MAIN.gaps));

  // The search found no other way to win (see the top of expected.ts).
});
