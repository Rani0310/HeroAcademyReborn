// Meet the Dark Elves 2/7, "Nom Nom Nom": a wraith alone against three
// knights at 25%, 30% and 60%; knock out all three within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  DARK_ELVES,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  TEAM_KILL,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const WRAITH_ATTACK = "sound/Civ_DarkElf_Attack_Spell_1.mp3";
const KNIGHT_DEATH = "sound/Civ_Death_Knight_Element.mp3";
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/**
 * The wraith's spell knocking out a knight with exactly `hp` left - its
 * 250 Power, +50 once it has consumed - taking the knockouts to `ko`.
 */
function knocksOut(knight: string, hp: number, ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [knight]: { hp: [hp, 0], knockedOut: true } },
      clips: { "wraith@4,2": ATTACKS, [knight]: FALLS },
      sounds: [SELECT, PONDER, WRAITH_ATTACK, DAMAGE, KO_PUNCH, KNIGHT_DEATH],
      flyouts: [`${hp} over ${knight}`],
    }),
    koCount: [ko - 1, ko],
  };
}

/**
 * The opening every win shares: 250 of magic, through the knight's 0
 * Resist, knocks out the weakest; the wraith is at full health, so its
 * leech heals nothing.
 */
const FIRST_KNOCKOUT = knocksOut("knight@4,3", 250, 4, 1);

/**
 * The consume: the body is stomped off the board, and the wraith gains 100
 * max HP and heals the same, shown with a "+", then flourishes in its next
 * tier's look. +50 Power with it: 300 from now on.
 */
const CONSUME: Step = {
  ...step(3, {
    units: {
      "wraith@4,2": { hp: [800, 900] },
      "knight@4,3": { removed: true },
    },
    clips: { "wraith@4,2": ["IdleActive", "Consume", "Ability", "IdleFull"] },
    sounds: [
      SELECT,
      PONDER,
      "sound/DE-Wraith_Consume.mp3",
      "sound/KO_Player_Stomp.mp3",
    ],
    flyouts: ["+100 over wraith@4,2"],
  }),
  koCount: [1, 1],
};

/** The first of the two hits the knight at 600 takes, with the knockouts at `ko`. */
function halvesKnight(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { "knight@5,2": { hp: [600, 300] } },
      clips: {
        "wraith@4,2": ATTACKS,
        "knight@5,2": ["DamagedMagic", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, WRAITH_ATTACK, DAMAGE],
      flyouts: ["300 over knight@5,2"],
    }),
    koCount: [ko, ko],
  };
}

/** However the board was won: the wraith cheering over the two knights left lying, and a card on to Knight Crossing (001). */
async function endsInWin(board: Board): Promise<void> {
  await endsInVictory(
    board,
    "challenge005",
    {
      // The ending starts the moment its swing is over.
      "wraith@4,2": "Cheer",
      "knight@4,1": "KnockedOutIdle",
      "knight@5,2": "KnockedOutIdle",
    },
    NEXT_OR_BACK,
    nextBoard("challenge001", DARK_ELVES),
  );
}

describe("challenge005 Nom Nom Nom", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge005", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("wraith@4,2", 800, 800, "IdleFull"),
        // healthFraction 0.25 and 0.3: at or below half health, IdleWeak;
        // 0.6 is between half and full, plain Idle.
        standing("knight@4,3", 250, 1000, "IdleWeak"),
        standing("knight@4,1", 300, 1000, "IdleWeak"),
        standing("knight@5,2", 600, 1000, "Idle"),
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
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge005", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["wraith@4,2", "3,2"],
          ["wraith@4,2", "2,2"],
          ["wraith@4,2", "1,2"],
          ["wraith@4,2", "1,1"],
          ["wraith@4,2", "1,0"],
        ],
        "0,1",
      );
    }));

  it("wins: the wraith knocks out the weakest knight and consumes it, and grown strong enough, takes the other two", () =>
    withBoard("challenge005", async (board) => {
      await board.tapNote();
      deepEqual(
        await board.act("wraith@4,2 attacks knight@4,3"),
        FIRST_KNOCKOUT,
      );
      deepEqual(await board.act("wraith@4,2 attacks knight@4,3"), CONSUME);
      // 300 now: enough for the knight at 300...
      deepEqual(
        await board.act("wraith@4,2 attacks knight@4,1"),
        knocksOut("knight@4,1", 300, 2, 2),
      );
      // ...and two hits for the one at 600.
      deepEqual(
        await board.act("wraith@4,2 attacks knight@5,2"),
        halvesKnight(1, 2),
      );
      deepEqual(
        await board.act("wraith@4,2 attacks knight@5,2"),
        winning(knocksOut("knight@5,2", 300, 0, 3), ["wraith@4,2"]),
      );
      await endsInWin(board);
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the knight at 600 first, then the one at 300", () =>
      withBoard("challenge005", async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("wraith@4,2 attacks knight@4,3"),
          FIRST_KNOCKOUT,
        );
        deepEqual(await board.act("wraith@4,2 attacks knight@4,3"), CONSUME);
        deepEqual(
          await board.act("wraith@4,2 attacks knight@5,2"),
          halvesKnight(2, 1),
        );
        deepEqual(
          await board.act("wraith@4,2 attacks knight@5,2"),
          knocksOut("knight@5,2", 300, 1, 2),
        );
        deepEqual(
          await board.act("wraith@4,2 attacks knight@4,1"),
          winning(knocksOut("knight@4,1", 300, 0, 3), ["wraith@4,2"]),
        );
        await endsInWin(board);
      }));
  });
});
