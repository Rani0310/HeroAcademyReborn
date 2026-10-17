// Meet the Dwarves 7/7 - the division's last - "Decisions": a grenadier, a
// paladin, an engineer and a gunner, with a scroll and an annihilator on
// the dock, against a knight and, around it, an archer, two clerics and a
// ninja at 65%; knock out all five within 5 AP. See harness.ts for how the
// board is played and what each Step records, and expected.ts for what
// every challenge shares.
//
// Every win is the grenadier's: from 2,2, beside the paladin, it lobs at
// the knight two tiles off, and the blast catches all four around it.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CONTINUE_ONLY,
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  PONDER,
  SCROLL_PICKED_UP,
  SCROLL_USED,
  SELECT,
  TEAM_KILL,
  endsInVictory,
  goalNote,
  moved,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const THROW = "sound/DWF_Grenadier_Attack_Throw_rev1.mp3";
/** Detonation, the scrolled lob, starts with a sound of its own. */
const DETONATION = "sound/DWF_Grenadier_BigAttackStart.mp3";
const EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/** The knight, then the four around it, in the order a lob at it hits them. */
const KNIGHT = "knight@4,2";
const AROUND = ["archer@5,2", "cleric@3,2", "ninja@4,1", "cleric@4,3"];
/** Their death cries, in the order they play. */
const DEATHS = [
  "sound/Civ_Death_Cleric_Element.mp3",
  "sound/Civ_Death_Ninja_Element.mp3",
  "sound/Civ_Death_Cleric_Element.mp3",
  "sound/Civ_Death_Archer_Element.mp3",
  "sound/Civ_Death_Knight_Element.mp3",
];
/** The player's four, all cheering the win. */
const TEAM = ["grenadier@2,0", "paladin@1,2", "engineer@2,1", "gunner@6,1"];

/** The grenadier's walk to 2,2, two tiles from the knight and beside the paladin. */
function walksUp(ap: number): Step {
  return moved("grenadier@2,0", "2,2", ap);
}

/** The scroll read onto the grenadier: its Power x3 for its next attack. */
function scrollOnGrenadier(ap: number): Step {
  return step(ap, {
    clips: { "grenadier@2,0": ["UpgradeScroll", "IdleFull"] },
    sounds: [SCROLL_PICKED_UP, SCROLL_USED],
  });
}

/**
 * A lob at the knight, plain or scrolled (`big`): its Power x1.05 for the
 * paladin's aura - 210, or 630 scrolled - on the knight, and half that on
 * the four around it, all of it magic, which none of them resists: the
 * knight from `knight` and the rest from `around`. Unless it was still
 * held from its walk, the grenadier is picked up first.
 */
function lob(
  knight: number,
  around: number,
  big: boolean,
  ap: number,
  held: boolean,
): Step {
  const hit = big ? 630 : 210;
  const left = { knight: knight - hit, around: around - hit / 2 };
  const rest = (hp: number, max: number): AnimName =>
    hp * 2 > max ? "Idle" : "IdleWeak";
  const flinch: AnimName = big ? "DamagedMagicBig" : "DamagedMagic";
  return step(ap, {
    units: {
      [KNIGHT]: { hp: [knight, left.knight] },
      ...Object.fromEntries(
        AROUND.map((u) => [u, { hp: [around, left.around] }]),
      ),
    },
    clips: {
      "grenadier@2,0": [
        ...(held ? [] : ["IdleActive" as AnimName]),
        big ? "AttackBig" : "Attack",
        "IdleFull",
      ],
      [KNIGHT]: [flinch, rest(left.knight, 1000)],
      ...Object.fromEntries(
        AROUND.map((u) => [u, [flinch, rest(left.around, 800)]]),
      ),
    },
    sounds: [
      ...(held ? [] : [SELECT, PONDER]),
      ...(big ? [DETONATION] : []),
      THROW,
      DAMAGE,
      EXPLOSION,
    ],
    flyouts: [
      `${hit} over ${KNIGHT}`,
      ...AROUND.map((u) => `${hit / 2} over ${u}`),
    ],
    banners: big ? ["Detonation! over grenadier@2,0"] : [],
  });
}

/** The lob that knocks out all five, the knight from `knight` and the rest from `around` - never held, after an attack or the scroll. */
function lobFinishes(knight: number, around: number, big: boolean): Step {
  return winning(
    {
      ...step(0, {
        units: {
          [KNIGHT]: { hp: [knight, 0], knockedOut: true },
          ...Object.fromEntries(
            AROUND.map((u) => [u, { hp: [around, 0], knockedOut: true }]),
          ),
        },
        clips: {
          "grenadier@2,0": [
            "IdleActive",
            big ? "AttackBig" : "Attack",
            "IdleFull",
          ],
          [KNIGHT]: FALLS,
          ...Object.fromEntries(AROUND.map((u) => [u, FALLS])),
        },
        sounds: [
          SELECT,
          PONDER,
          ...(big ? [DETONATION] : []),
          THROW,
          DAMAGE,
          ...Array<string>(5).fill(KO_PUNCH),
          EXPLOSION,
          ...DEATHS,
        ],
        flyouts: [
          `${knight} over ${KNIGHT}`,
          ...AROUND.map((u) => `${around} over ${u}`),
        ],
        banners: big ? ["Detonation! over grenadier@2,0"] : [],
      }),
      koCount: [0, 5],
    },
    TEAM,
  );
}

/**
 * However the board was won - the division's last challenge, so the card
 * has nowhere further to go: the scroll gone from the dock and the
 * annihilator never played, the four cheering, the knight down and the
 * rest still falling as the ending starts.
 */
async function endsInWin(board: Board): Promise<void> {
  deepEqual(board.game.rack, [null, "bazooka", null, null, null, null]);
  await endsInVictory(
    board,
    "challenge025",
    {
      ...Object.fromEntries(TEAM.map((u) => [u, "Cheer"])),
      [KNIGHT]: "KnockedOutIdle",
      ...Object.fromEntries(AROUND.map((u) => [u, "KnockedOut"])),
    },
    CONTINUE_ONLY,
    "leave",
  );
}

describe("challenge025 Decisions", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge025", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("grenadier@2,0", 800, 800, "IdleFull"),
        standing("paladin@1,2", 900, 900, "IdleFull"),
        standing("engineer@2,1", 800, 800, "IdleFull"),
        standing("gunner@6,1", 800, 800, "IdleFull"),
        standing("knight@4,2", 1000, 1000, "IdleFull"),
        // healthFraction="0.65": above half health, Idle.
        standing("archer@5,2", 520, 800, "Idle"),
        standing("cleric@3,2", 520, 800, "Idle"),
        standing("ninja@4,1", 520, 800, "Idle"),
        standing("cleric@4,3", 520, 800, "Idle"),
      ]);
      deepEqual(board.game.rack, ["scroll", "bazooka", null, null, null, null]);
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
    withBoard("challenge025", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["grenadier@2,0", "1,0"],
          ["engineer@2,1", "1,1"],
          ["paladin@1,2", "1,3"],
          ["gunner@6,1", "7,1"],
          ["gunner@6,1", "7,0"],
        ],
        "8,1",
      );
    }));

  it("wins: the grenadier, scrolled, walks up beside the paladin, and a Detonation and two lobs at the knight knock out all five", () =>
    withBoard("challenge025", async (board) => {
      await board.tapNote();
      deepEqual(
        await board.act("scroll on grenadier@2,0"),
        scrollOnGrenadier(4),
      );
      deepEqual(await board.act("grenadier@2,0 moves to 2,2"), walksUp(3));
      deepEqual(
        await board.act("grenadier@2,0 attacks knight@4,2"),
        lob(1000, 520, true, 2, true),
      );
      deepEqual(
        await board.act("grenadier@2,0 attacks knight@4,2"),
        lob(370, 205, false, 1, false),
      );
      // 210 and 105, more than the 160 and 100 left.
      deepEqual(
        await board.act("grenadier@2,0 attacks knight@4,2"),
        lobFinishes(160, 100, false),
      );
      await endsInWin(board);
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("two plain lobs, then the scroll, and the Detonation finishes them", () =>
      withBoard("challenge025", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("grenadier@2,0 moves to 2,2"), walksUp(4));
        deepEqual(
          await board.act("grenadier@2,0 attacks knight@4,2"),
          lob(1000, 520, false, 3, true),
        );
        deepEqual(
          await board.act("grenadier@2,0 attacks knight@4,2"),
          lob(790, 415, false, 2, false),
        );
        deepEqual(
          await board.act("scroll on grenadier@2,0"),
          scrollOnGrenadier(1),
        );
        // 630 and 315, more than the 580 and 310 left.
        deepEqual(
          await board.act("grenadier@2,0 attacks knight@4,2"),
          lobFinishes(580, 310, true),
        );
        await endsInWin(board);
      }));

    // The same position before the last lob as the win test's, reached
    // another way: the Detonation lands second, on less.
    it("a plain lob, then the scroll, a Detonation and a plain lob", () =>
      withBoard("challenge025", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("grenadier@2,0 moves to 2,2"), walksUp(4));
        deepEqual(
          await board.act("grenadier@2,0 attacks knight@4,2"),
          lob(1000, 520, false, 3, true),
        );
        deepEqual(
          await board.act("scroll on grenadier@2,0"),
          scrollOnGrenadier(2),
        );
        deepEqual(
          await board.act("grenadier@2,0 attacks knight@4,2"),
          lob(790, 415, true, 1, false),
        );
        deepEqual(
          await board.act("grenadier@2,0 attacks knight@4,2"),
          lobFinishes(160, 100, false),
        );
        await endsInWin(board);
      }));
  });
});
