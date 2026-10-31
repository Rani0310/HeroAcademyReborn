// Meet Team Fortress 6/7, "Stabbing Time": nothing on the board but an
// engineer, a spy, a medic and a pyro on the dock, against a knight on a
// Resist square with archers at 75% on three sides of it; knock out the
// knight within 5 AP. See harness.ts for how the board is played and what
// each Step records, and expected.ts for what every challenge shares.
//
// Every win is the same idea: the pyro burns the archer at 5,2 out of the
// way (re/README.md "The TF2 pyro's pierce"), the spy is deployed onto its
// body - 5,2 is in the deploy zone, and stomping the body wins the deploy's
// action point back (re/README.md "The TF2 stomp's action point") - and
// from behind the knight he backstabs it (re/README.md "The TF2 spy's
// backstab"). From 3,2 the pyro's flames burn the knight too, and one stab
// is enough; from 5,0 or 5,4 they only reach the archer, and it takes two.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import {
  AT_THE_WHEEL,
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  OUT_OF_AP,
  PONDER,
  SELECT,
  TF2,
  TF2_SOUNDS_MISSING,
  WHEEL,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  standing,
  step,
  winning,
} from "./expected.js";

const KNIGHT = "knight@4,2";
/** The archer behind the knight, whose square the spy needs. */
const ARCHER = "archer@5,2";
const SPY = "tf2a-spy@5,2";
const PICKED_UP = "sound/Game_Pickup_CharacterTile_Generic.mp3";
const FLAME = "sound/TF2_Pyro_MainAttack.mp3";
const STAB = "sound/TF2_Spy_BackStab.mp3";

/** The pyro off the dock onto `at`. Its Deploy clip has the orc warrior's sound in it. */
function deploysPyro(at: string, ap: number): Step {
  return step(ap, {
    units: { [`tf2a-pyro@${at}`]: { at: ["", at] } },
    clips: { [`tf2a-pyro@${at}`]: ["Deploy", "IdleFull"] },
    sounds: [
      PICKED_UP,
      "sound/TF2_Deploy_Pyro.mp3",
      "sound/ORC_Warrior_Deploy.mp3",
    ],
  });
}

/**
 * The pyro, from 3,2, burns along row 2 as far as it reaches - two
 * squares, 4,2 and 5,2 - whichever of them it aims at: the knight and the
 * archer both take its full 300 Power (pierceMultiplier 1, and no falloff
 * with distance). It's magic, and the knight's Resist square takes 20%
 * off: 240. The archer has no Resist: 300, half of what it starts with,
 * so the second flame knocks it out. The knight stays above half health,
 * at rest in Idle. The number of the unit aimed at comes up first.
 */
function flames(aimedAt: string, ap: number, second: boolean): Step {
  const knight = `240 over ${KNIGHT}`;
  const archer = `300 over ${ARCHER}`;
  return {
    ...step(ap, {
      units: second
        ? {
            [KNIGHT]: { hp: [760, 520] },
            [ARCHER]: { hp: [300, 0], knockedOut: true },
          }
        : { [KNIGHT]: { hp: [1000, 760] }, [ARCHER]: { hp: [600, 300] } },
      clips: {
        "tf2a-pyro@2,2": ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT]: ["DamagedMagic", "Idle"],
        [ARCHER]: second
          ? ["KnockedOut", "KnockedOutIdle"]
          : ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        FLAME,
        DAMAGE,
        ...(second ? [KO_PUNCH, "sound/Civ_Death_Archer_Element.mp3"] : []),
      ],
      flyouts: aimedAt === KNIGHT ? [knight, archer] : [archer, knight],
    }),
    koCount: second ? [0, 1] : [0, 0],
  };
}

/** The pyro, from `at` in column 5, burns down it at the archer two squares off: only it, for 300 each time. */
function burnsArcher(at: string, ap: number, second: boolean): Step {
  return {
    ...step(ap, {
      units: {
        [ARCHER]: second
          ? { hp: [300, 0], knockedOut: true }
          : { hp: [600, 300] },
      },
      clips: {
        [`tf2a-pyro@${at}`]: ["IdleActive", "Attack", "IdleFull"],
        [ARCHER]: second
          ? ["KnockedOut", "KnockedOutIdle"]
          : ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        FLAME,
        DAMAGE,
        ...(second ? [KO_PUNCH, "sound/Civ_Death_Archer_Element.mp3"] : []),
      ],
      flyouts: [`300 over ${ARCHER}`],
    }),
    koCount: second ? [0, 1] : [0, 0],
  };
}

/**
 * The spy deployed onto the archer's body at 5,2: the deploy costs its
 * action point and stomps the body, which wins it straight back.
 */
function spyLands(ap: number): Step {
  return {
    ...step(ap, {
      units: { [SPY]: { at: ["", "5,2"] }, [ARCHER]: { removed: true } },
      clips: { [SPY]: ["Deploy", "IdleFull"] },
      sounds: [
        PICKED_UP,
        "sound/TF2_Deploy_Spy.mp3",
        "sound/KO_Player_Stomp.mp3",
      ],
    }),
    ap: [ap, ap],
    koCount: [1, 1],
  };
}

/**
 * The spy, at 5,2, is behind the knight - a greater x than its, for the
 * first player - so he backstabs: his 200 Power x4 = 800, a physical hit,
 * which the knight's 20 Defense takes 20% off: 640. A backstab always
 * swings his Ability clip, and fires no shot. This is the stab that knocks
 * the knight out, from `hp`, with `pyro` the other one cheering, and the
 * two archers left standing taking it badly.
 */
function stabFinishes(hp: number, pyro: string): Step {
  return winning(
    {
      ...step(0, {
        units: { [KNIGHT]: { hp: [hp, 0], knockedOut: true } },
        clips: {
          [SPY]: ["IdleActive", "Ability", "IdleFull"],
          [KNIGHT]: ["KnockedOut", "KnockedOutIdle"],
          "archer@4,1": ["Defeated"],
          "archer@4,3": ["Defeated"],
        },
        sounds: [
          SELECT,
          PONDER,
          STAB,
          DAMAGE,
          KO_PUNCH,
          "sound/Civ_Death_Knight_Element.mp3",
        ],
        flyouts: [`${hp} over ${KNIGHT}`],
      }),
      koCount: [1, 2],
    },
    [pyro, SPY],
  );
}

/**
 * However the board was won: the engineer and the medic left on the dock,
 * the knight still falling as the ending starts, and a card on to
 * Teamwork, Please (103).
 */
async function endsInWin(board: Board, pyro: string): Promise<void> {
  deepEqual(board.game.rack, [
    "tf2a-engineer",
    null,
    "tf2a-medic",
    null,
    null,
    null,
  ]);
  await endsInVictory(
    board,
    "challenge106",
    {
      [KNIGHT]: "KnockedOut",
      "archer@4,1": "Defeated",
      "archer@4,3": "Defeated",
      [pyro]: "Cheer",
      [SPY]: "Cheer",
    },
    NEXT_OR_BACK,
    nextBoard("challenge103", TF2),
  );
}

/** The pyro deployed at 2,2 and walked to 3,2, beside the knight. */
async function pyroWalksUp(board: Board): Promise<void> {
  deepEqual(await board.act("tf2a-pyro at 2,2"), deploysPyro("2,2", 4));
  deepEqual(
    await board.act("tf2a-pyro@2,2 moves to 3,2"),
    moved("tf2a-pyro@2,2", "3,2", 3),
  );
}

describe("challenge106 Stabbing Time", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge106",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote("Knock out the enemy knight to win!"));
        deepEqual(board.units(), [
          standing(KNIGHT, 1000, 1000, "IdleFull"),
          // healthFraction="0.75": above half health, so plain Idle.
          standing("archer@4,1", 600, 800, "Idle"),
          standing("archer@4,3", 600, 800, "Idle"),
          standing(ARCHER, 600, 800, "Idle"),
        ]);
        deepEqual(board.game.rack, [
          "tf2a-engineer",
          "tf2a-spy",
          "tf2a-medic",
          "tf2a-pyro",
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

  // Nothing starts on the board, so this deploys the engineer first and
  // walks it about (rather than expected.ts's runsOutOfActionPoints, which
  // only moves).
  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge106",
      async (board) => {
        const ENGINEER = "tf2a-engineer@2,2";
        await board.tapNote();
        deepEqual(
          await board.act("tf2a-engineer at 2,2"),
          step(4, {
            units: { [ENGINEER]: { at: ["", "2,2"] } },
            clips: { [ENGINEER]: ["Deploy", "IdleFull"] },
            sounds: [PICKED_UP, "sound/TF2_Deploy_Engineer.mp3"],
          }),
        );
        deepEqual(
          await board.act(`${ENGINEER} moves to 2,1`),
          moved(ENGINEER, "2,1", 3),
        );
        deepEqual(
          await board.act(`${ENGINEER} moves to 1,1`),
          moved(ENGINEER, "1,1", 2, "2,1"),
        );
        deepEqual(
          await board.act(`${ENGINEER} moves to 1,0`),
          moved(ENGINEER, "1,0", 1, "1,1"),
        );
        deepEqual(await board.act(`${ENGINEER} moves to 0,0`), {
          ...moved(ENGINEER, "0,0", 0, "1,0"),
          note: OUT_OF_AP,
          arrow: AT_THE_WHEEL,
        });
        // A tap takes the last move back, and the note and arrow with it.
        deepEqual(await board.wheel(), {
          ...step(0, {
            units: { [ENGINEER]: { at: ["0,0", "1,0"] } },
            sounds: [WHEEL],
          }),
          ap: [0, 1],
        });
        deepEqual(await board.act(`${ENGINEER} moves to 0,1`), {
          ...moved(ENGINEER, "0,1", 0, "1,0"),
          note: OUT_OF_AP,
          arrow: AT_THE_WHEEL,
        });
        // A hold takes back the whole turn: the engineer goes back to the
        // dock.
        deepEqual(await board.wheel(true), {
          ...step(0, {
            units: { [ENGINEER]: { removed: true } },
            sounds: [WHEEL],
          }),
          ap: [0, 5],
        });
        deepEqual(board.game.rack, [
          "tf2a-engineer",
          "tf2a-spy",
          "tf2a-medic",
          "tf2a-pyro",
          null,
          null,
        ]);
      },
      TF2_SOUNDS_MISSING,
    ));

  it("wins: the pyro, from 3,2, burns through the knight and out the archer behind it, and the spy, deployed onto its body, backstabs the knight", () =>
    withBoard(
      "challenge106",
      async (board) => {
        await board.tapNote();
        await pyroWalksUp(board);
        deepEqual(
          await board.act(`tf2a-pyro@2,2 attacks ${KNIGHT}`),
          flames(KNIGHT, 2, false),
        );
        deepEqual(
          await board.act(`tf2a-pyro@2,2 attacks ${KNIGHT}`),
          flames(KNIGHT, 1, true),
        );
        deepEqual(await board.act("tf2a-spy at 5,2"), spyLands(1));
        // 640 is more than the knight's 520 left.
        deepEqual(
          await board.act(`${SPY} attacks ${KNIGHT}`),
          stabFinishes(520, "tf2a-pyro@2,2"),
        );
        await endsInWin(board, "tf2a-pyro@2,2");
      },
      TF2_SOUNDS_MISSING,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    // From 3,2 the pyro can aim either flame at the archer instead, to the
    // same effect; this one aims both.
    it("the pyro, from 3,2, aims both flames at the archer, and the spy, deployed onto its body, backstabs the knight", () =>
      withBoard(
        "challenge106",
        async (board) => {
          await board.tapNote();
          await pyroWalksUp(board);
          deepEqual(
            await board.act(`tf2a-pyro@2,2 attacks ${ARCHER}`),
            flames(ARCHER, 2, false),
          );
          deepEqual(
            await board.act(`tf2a-pyro@2,2 attacks ${ARCHER}`),
            flames(ARCHER, 1, true),
          );
          deepEqual(await board.act("tf2a-spy at 5,2"), spyLands(1));
          deepEqual(
            await board.act(`${SPY} attacks ${KNIGHT}`),
            stabFinishes(520, "tf2a-pyro@2,2"),
          );
          await endsInWin(board, "tf2a-pyro@2,2");
        },
        TF2_SOUNDS_MISSING,
      ));

    for (const at of ["5,0", "5,4"]) {
      const pyro = `tf2a-pyro@${at}`;
      it(`the pyro, deployed at ${at}, burns the archer out from along its column, and the spy, deployed onto its body, backstabs the knight twice`, () =>
        withBoard(
          "challenge106",
          async (board) => {
            await board.tapNote();
            deepEqual(
              await board.act(`tf2a-pyro at ${at}`),
              deploysPyro(at, 4),
            );
            deepEqual(
              await board.act(`${pyro} attacks ${ARCHER}`),
              burnsArcher(at, 3, false),
            );
            deepEqual(
              await board.act(`${pyro} attacks ${ARCHER}`),
              burnsArcher(at, 2, true),
            );
            deepEqual(await board.act("tf2a-spy at 5,2"), spyLands(2));
            // 640 off the knight's full 1000 leaves it below half health.
            deepEqual(await board.act(`${SPY} attacks ${KNIGHT}`), {
              ...step(1, {
                units: { [KNIGHT]: { hp: [1000, 360] } },
                clips: {
                  [SPY]: ["IdleActive", "Ability", "IdleFull"],
                  [KNIGHT]: ["DamagedUpgrade", "IdleWeak"],
                },
                sounds: [SELECT, PONDER, STAB, DAMAGE],
                flyouts: [`640 over ${KNIGHT}`],
              }),
              koCount: [1, 1],
            });
            deepEqual(
              await board.act(`${SPY} attacks ${KNIGHT}`),
              stabFinishes(360, pyro),
            );
            await endsInWin(board, pyro);
          },
          TF2_SOUNDS_MISSING,
        ));
    }
  });
});
