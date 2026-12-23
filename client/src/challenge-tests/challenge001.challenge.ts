// Meet the Dark Elves 3/7, "Knight Crossing": a necromancer, an impaler, a
// void monk and a wraith against one knight standing on a Resist square,
// ringed by Defense squares; knock it out within 5 AP. See harness.ts for
// how the board is played and what each Step records, and expected.ts for
// what every challenge shares.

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
  downed,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const NECRO_ATTACK = "sound/DE-Necro_Attack.mp3";
const IMPALER_STAB = "sound/DE-Impaler_Melee_Attack.mp3";
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];
const STABS: AnimName[] = ["IdleActive", "AttackMelee", "IdleFull"];

/**
 * The necromancer's bolt on the knight, pulled off its Resist square onto
 * a Defense one: 200 of magic, which Defense doesn't stop. It rests Idle
 * above half health, IdleWeak at or below it.
 */
function bolt(
  hp: [number, number],
  ap: number,
  rest: "Idle" | "IdleWeak",
): Step {
  return step(ap, {
    units: { "knight@4,2": { hp } },
    clips: {
      "necromancer@6,2": ATTACKS,
      "knight@4,2": ["DamagedMagic", rest],
    },
    sounds: [SELECT, PONDER, NECRO_ATTACK, DAMAGE],
    flyouts: ["200 over knight@4,2"],
  });
}

/**
 * The opening every win shares: the impaler's spear, 300 through the
 * knight's 20% Defense, and her rope pulls it a tile toward her, off its
 * Resist square onto the Defense square at 4,1, which rings as it lands.
 */
const PULL = step(4, {
  units: { "knight@4,2": { hp: [1000, 760], at: ["4,2", "4,1"] } },
  clips: {
    "impaler@4,0": ATTACKS,
    "knight@4,2": ["DamagedUpgrade", "Idle"],
  },
  sounds: [
    SELECT,
    PONDER,
    "sound/DE-Impaler_Attack_Throw_Spear.mp3",
    "sound/Game_Land_Shield.mp3",
    DAMAGE,
  ],
  flyouts: ["240 over knight@4,2"],
});

/**
 * The impaler's stab on the knight now beside her, from `hp` on: 300
 * through 40% Defense - its own 20, and 20 for the Defense square - so 180.
 * Her rope would pull it in, but it's already as close as it can come.
 */
function stab(hp: number, ap: number): Step {
  return step(ap, {
    units: { "knight@4,2": { hp: [hp, hp - 180] } },
    clips: {
      "impaler@4,0": STABS,
      "knight@4,2": ["DamagedUpgrade", "IdleWeak"],
    },
    sounds: [SELECT, PONDER, IMPALER_STAB, DAMAGE],
    flyouts: ["180 over knight@4,2"],
  });
}

/** The player's four units, all cheering the win. */
const TEAM = ["necromancer@6,2", "impaler@4,0", "voidmonk@2,2", "wraith@4,4"];

/** Who can land the win, and how: the necromancer's bolt or the impaler's stab. */
const FINISHERS = {
  necromancer: { unit: "necromancer@6,2", clips: ATTACKS, sound: NECRO_ATTACK },
  impaler: { unit: "impaler@4,0", clips: STABS, sound: IMPALER_STAB },
};

/**
 * The win: the necromancer's bolt or the impaler's stab knocking out the
 * knight from `hp`. After the bolt the board is still busy 1.5s into the
 * ending - its shot's flight and the knight's slowed fall - so the step
 * runs on past the celebration's sting.
 */
function finishes(by: keyof typeof FINISHERS, hp: number): Step {
  const { unit, clips, sound } = FINISHERS[by];
  return winning(
    {
      ...step(0, {
        units: { "knight@4,2": { hp: [hp, 0], knockedOut: true } },
        clips: {
          [unit]: clips,
          "knight@4,2": ["KnockedOut", "KnockedOutIdle"],
        },
        sounds: [
          SELECT,
          PONDER,
          sound,
          DAMAGE,
          KO_PUNCH,
          "sound/Civ_Death_Knight_Element.mp3",
        ],
        flyouts: [`${hp} over knight@4,2`],
      }),
      koCount: [0, 1],
    },
    TEAM,
    by === "necromancer",
  );
}

/** However the board was won: all four cheering, the knight still going down as the ending starts, and a card on to Hard Target (003). */
async function endsInWin(board: Board): Promise<void> {
  await endsInVictory(
    board,
    "challenge001",
    {
      ...Object.fromEntries(TEAM.map((unit) => [unit, "Cheer"])),
      ...downed(["knight@4,2"], ["knight@4,2"]),
    },
    NEXT_OR_BACK,
    nextBoard("challenge003", DARK_ELVES),
  );
}

describe("challenge001 Knight Crossing", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge001", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote("Knock out the enemy knight to win!"));
      deepEqual(board.units(), [
        standing("necromancer@6,2", 800, 800, "IdleFull"),
        standing("impaler@4,0", 800, 800, "IdleFull"),
        standing("voidmonk@2,2", 800, 800, "IdleFull"),
        standing("wraith@4,4", 800, 800, "IdleFull"),
        standing("knight@4,2", 1000, 1000, "IdleFull"),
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
    withBoard("challenge001", async (board) => {
      await board.tapNote();
      // Clear of the premium squares, which would ring as a unit lands.
      await runsOutOfActionPoints(
        board,
        [
          ["voidmonk@2,2", "1,2"],
          ["impaler@4,0", "5,0"],
          ["wraith@4,4", "5,4"],
          ["necromancer@6,2", "7,2"],
          ["voidmonk@2,2", "1,1"],
        ],
        "0,2",
      );
    }));

  it("wins: the impaler pulls the knight off its Resist square, and the necromancer's bolts finish it", () =>
    withBoard("challenge001", async (board) => {
      await board.tapNote();
      deepEqual(await board.act("impaler@4,0 attacks knight@4,2"), PULL);
      deepEqual(
        await board.act("necromancer@6,2 attacks knight@4,2"),
        bolt([760, 560], 3, "Idle"),
      );
      deepEqual(
        await board.act("necromancer@6,2 attacks knight@4,2"),
        bolt([560, 360], 2, "IdleWeak"),
      );
      deepEqual(
        await board.act("necromancer@6,2 attacks knight@4,2"),
        bolt([360, 160], 1, "IdleWeak"),
      );
      deepEqual(
        await board.act("necromancer@6,2 attacks knight@4,2"),
        finishes("necromancer", 160),
      );
      await endsInWin(board);
    }));

  // Every other way to win the search found (see the top of expected.ts),
  // each the same pull and some of the necromancer's bolts swapped for the
  // impaler's stab.
  describe("other ways to win", () => {
    it("three bolts, and the impaler's stab finishes it", () =>
      withBoard("challenge001", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("impaler@4,0 attacks knight@4,2"), PULL);
        deepEqual(
          await board.act("necromancer@6,2 attacks knight@4,2"),
          bolt([760, 560], 3, "Idle"),
        );
        deepEqual(
          await board.act("necromancer@6,2 attacks knight@4,2"),
          bolt([560, 360], 2, "IdleWeak"),
        );
        deepEqual(
          await board.act("necromancer@6,2 attacks knight@4,2"),
          bolt([360, 160], 1, "IdleWeak"),
        );
        deepEqual(
          await board.act("impaler@4,0 attacks knight@4,2"),
          finishes("impaler", 160),
        );
        await endsInWin(board);
      }));

    it("two bolts, a stab, and a bolt", () =>
      withBoard("challenge001", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("impaler@4,0 attacks knight@4,2"), PULL);
        deepEqual(
          await board.act("necromancer@6,2 attacks knight@4,2"),
          bolt([760, 560], 3, "Idle"),
        );
        deepEqual(
          await board.act("necromancer@6,2 attacks knight@4,2"),
          bolt([560, 360], 2, "IdleWeak"),
        );
        deepEqual(
          await board.act("impaler@4,0 attacks knight@4,2"),
          stab(360, 1),
        );
        deepEqual(
          await board.act("necromancer@6,2 attacks knight@4,2"),
          finishes("necromancer", 180),
        );
        await endsInWin(board);
      }));

    it("two bolts and two stabs", () =>
      withBoard("challenge001", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("impaler@4,0 attacks knight@4,2"), PULL);
        deepEqual(
          await board.act("necromancer@6,2 attacks knight@4,2"),
          bolt([760, 560], 3, "Idle"),
        );
        deepEqual(
          await board.act("necromancer@6,2 attacks knight@4,2"),
          bolt([560, 360], 2, "IdleWeak"),
        );
        deepEqual(
          await board.act("impaler@4,0 attacks knight@4,2"),
          stab(360, 1),
        );
        deepEqual(
          await board.act("impaler@4,0 attacks knight@4,2"),
          finishes("impaler", 180),
        );
        await endsInWin(board);
      }));

    it("a bolt, two stabs, and a bolt", () =>
      withBoard("challenge001", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("impaler@4,0 attacks knight@4,2"), PULL);
        deepEqual(
          await board.act("necromancer@6,2 attacks knight@4,2"),
          bolt([760, 560], 3, "Idle"),
        );
        deepEqual(
          await board.act("impaler@4,0 attacks knight@4,2"),
          stab(560, 2),
        );
        deepEqual(
          await board.act("impaler@4,0 attacks knight@4,2"),
          stab(380, 1),
        );
        deepEqual(
          await board.act("necromancer@6,2 attacks knight@4,2"),
          finishes("necromancer", 200),
        );
        await endsInWin(board);
      }));
  });
});
