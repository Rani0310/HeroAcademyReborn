// Meet the Dwarves 6/7, "Shotgun Fun": a lone gunner, with a scroll, a
// weapon and a shatter on the dock, against an archer, a cleric and a
// wizard at full health; knock out all three within 5 AP. See harness.ts
// for how the board is played and what each Step records, and expected.ts
// for what every challenge shares.
//
// The gunner's shot blasts everyone around what it hits for the full
// amount - a third less than its Power, being ranged - but not an enemy
// another stands in front of (re/README.md "The AoE builder and the
// gunner's shotgun"). From where it starts, the archer behind the cleric
// is spared; walked round to 5,1, one shot at the cleric catches all
// three. Every win goes there.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  DWARVES,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SCROLL_PICKED_UP,
  SCROLL_USED,
  SELECT,
  TEAM_KILL,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const SHOT = "sound/DWF_Gunner_Attack_Rifle_rev1.mp3";
/** Shrapnel Blast: a leap, then five shots - the gun alone each time, without the plain shot's voice. */
const BLAST_LEAP = "sound/DWF_Gunner_Jump.mp3";
const BLAST_SHOT = "sound/DWF_Gunner_Attack_Rifle_GunOnly.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/** The three, in the order a shot at the cleric hits them. */
const TARGETS = ["cleric@4,2", "archer@5,2", "wizard@4,1"];
/** Their death cries, in the order they play. */
const DEATHS = [
  "sound/Civ_Death_Cleric_Element.mp3",
  "sound/Civ_Death_Wizard_Element.mp3",
  "sound/Civ_Death_Archer_Element.mp3",
];

/** The gunner's two walks: to 3,1, picked up, and on round to 5,1, still held. */
async function walksRound(board: Board, ap: number): Promise<void> {
  deepEqual(
    await board.act("gunner@2,2 moves to 3,1"),
    moved("gunner@2,2", "3,1", ap),
  );
  deepEqual(
    await board.act("gunner@2,2 moves to 5,1"),
    moved("gunner@2,2", "5,1", ap - 1, "3,1", true),
  );
}

/** The scroll read onto the gunner: its Power x3 for its next attack. */
function scrollOnGunner(ap: number): Step {
  return step(ap, {
    clips: { "gunner@2,2": ["UpgradeScroll", "IdleFull"] },
    sounds: [SCROLL_PICKED_UP, SCROLL_USED],
  });
}

/** Each of the three hit from `from` down to `to`. */
function hits(from: number, to: number): Step["units"] {
  return Object.fromEntries(
    TARGETS.map((t) => [
      t,
      to === 0 ? { hp: [from, 0], knockedOut: true } : { hp: [from, to] },
    ]),
  );
}

/**
 * A scrolled shot - Shrapnel Blast, a big attack under its name - on the
 * cleric, `damage` to each of the three from `hp`. Each flinches at every
 * one of its five shots, or at four and falls at the last.
 */
function shrapnelBlast(
  hp: number,
  damage: number,
  ap: number,
  held: boolean,
): Step {
  const left = Math.max(hp - damage, 0);
  const clips: AnimName[] = left
    ? [...Array<AnimName>(5).fill("Damaged"), "IdleWeak"]
    : [...Array<AnimName>(4).fill("Damaged"), ...FALLS];
  return {
    ...step(ap, {
      units: hits(hp, left),
      clips: {
        "gunner@2,2": [
          ...(held ? [] : ["IdleActive" as AnimName]),
          "AttackBig",
          "IdleFull",
        ],
        ...Object.fromEntries(TARGETS.map((t) => [t, clips])),
      },
      sounds: [
        ...(held ? [] : [SELECT, PONDER]),
        BLAST_LEAP,
        ...Array<string[]>(5).fill([BLAST_SHOT, DAMAGE]).flat(),
        ...(left ? [] : [KO_PUNCH, KO_PUNCH, KO_PUNCH, ...DEATHS]),
      ],
      flyouts: TARGETS.map((t) => `${hp - left} over ${t}`),
      banners: ["Shrapnel Blast! over gunner@2,2"],
    }),
    koCount: [0, left ? 0 : 3],
  };
}

/** However the board was won: the gunner cheering over all three, down by the time the ending starts, and a card on to Decisions (025). */
async function endsInWin(board: Board, rack: (string | null)[]): Promise<void> {
  deepEqual(board.game.rack, rack);
  await endsInVictory(
    board,
    "challenge026",
    {
      "gunner@2,2": "Cheer",
      ...Object.fromEntries(TARGETS.map((t) => [t, "KnockedOutIdle"])),
    },
    NEXT_OR_BACK,
    nextBoard("challenge025", DWARVES),
  );
}

describe("challenge026 Shotgun Fun", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge026", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("gunner@2,2", 800, 800, "IdleFull"),
        standing("archer@5,2", 800, 800, "IdleFull"),
        standing("cleric@4,2", 800, 800, "IdleFull"),
        standing("wizard@4,1", 800, 800, "IdleFull"),
      ]);
      deepEqual(board.game.rack, [
        "scroll",
        "weapon",
        "shatter",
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
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge026", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["gunner@2,2", "1,2"],
          ["gunner@2,2", "1,1"],
          ["gunner@2,2", "1,0"],
          ["gunner@2,2", "0,0"],
          ["gunner@2,2", "0,1"],
        ],
        "1,1",
      );
    }));

  it("wins: scrolled and armed, the gunner walks round to 5,1 and one Shrapnel Blast knocks out all three", () =>
    withBoard("challenge026", async (board) => {
      await board.tapNote();
      deepEqual(await board.act("scroll on gunner@2,2"), scrollOnGunner(4));
      deepEqual(
        await board.act("weapon on gunner@2,2"),
        step(3, {
          clips: { "gunner@2,2": ["UpgradeWeapon", "IdleFull"] },
          sounds: ["sound/Touch_Sword.mp3", "sound/Game_Equip_Sword.mp3"],
        }),
      );
      await walksRound(board, 2);
      // 300 Power, x3 for the scroll and x1.5 for the weapon, 1350, and a
      // third less at range: 900 each, more than their 800.
      deepEqual(
        await board.act("gunner@2,2 attacks cleric@4,2"),
        winning(shrapnelBlast(800, 900, 0, true), ["gunner@2,2"]),
      );
      await endsInWin(board, [null, null, "shatter", null, null, null]);
    }));

  // Every other way to win the search found (see the top of expected.ts):
  // without the weapon, a Shrapnel Blast and a plain shot.
  describe("other ways to win", () => {
    it("the scrolled Shrapnel Blast first, and a plain shot finishes them", () =>
      withBoard("challenge026", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("scroll on gunner@2,2"), scrollOnGunner(4));
        await walksRound(board, 3);
        // 300 x3, a third less at range: 600 each, leaving 200.
        deepEqual(
          await board.act("gunner@2,2 attacks cleric@4,2"),
          shrapnelBlast(800, 600, 1, true),
        );
        // The scroll's spent: a plain 200, all each has left.
        deepEqual(
          await board.act("gunner@2,2 attacks cleric@4,2"),
          winning(
            {
              ...step(0, {
                units: hits(200, 0),
                clips: {
                  "gunner@2,2": ["IdleActive", "Attack", "IdleFull"],
                  ...Object.fromEntries(TARGETS.map((t) => [t, FALLS])),
                },
                sounds: [
                  SELECT,
                  PONDER,
                  SHOT,
                  DAMAGE,
                  KO_PUNCH,
                  KO_PUNCH,
                  KO_PUNCH,
                  ...DEATHS,
                ],
                flyouts: TARGETS.map((t) => `200 over ${t}`),
              }),
              koCount: [0, 3],
            },
            ["gunner@2,2"],
          ),
        );
        await endsInWin(board, [null, "weapon", "shatter", null, null, null]);
      }));

    it("a plain shot first, then the scroll, and the Shrapnel Blast finishes them", () =>
      withBoard("challenge026", async (board) => {
        await board.tapNote();
        await walksRound(board, 4);
        // Still held from its walk, so no pick-up: 200 each, leaving 600.
        deepEqual(
          await board.act("gunner@2,2 attacks cleric@4,2"),
          step(2, {
            units: hits(800, 600),
            clips: {
              "gunner@2,2": ["Attack", "IdleFull"],
              ...Object.fromEntries(
                TARGETS.map((t) => [t, ["Damaged", "Idle"]]),
              ),
            },
            sounds: [SHOT, DAMAGE],
            flyouts: TARGETS.map((t) => `200 over ${t}`),
          }),
        );
        deepEqual(await board.act("scroll on gunner@2,2"), scrollOnGunner(1));
        deepEqual(
          await board.act("gunner@2,2 attacks cleric@4,2"),
          winning(shrapnelBlast(600, 600, 0, false), ["gunner@2,2"]),
        );
        await endsInWin(board, [null, "weapon", "shatter", null, null, null]);
      }));
  });
});
