// Meet the Dark Elves 6/7, "Three vs. Three": a necromancer, a wraith and an
// impaler, with two scrolls and a weapon on the dock, against a cleric at
// 75% on a Power square and two archers at 25%; knock out all three within
// 5 AP. See harness.ts for how the board is played and what each Step
// records, and expected.ts for what every challenge shares.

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
  SCROLL_PICKED_UP,
  SCROLL_USED,
  SELECT,
  TEAM_KILL,
  downed,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const SPELL = "sound/Civ_DarkElf_Attack_Spell_1.mp3";
const ARCHER_DEATH = "sound/Civ_Death_Archer_Element.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const NECRO_ATTACK = "sound/DE-Necro_Attack.mp3";
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];

/** The player's three units, all cheering the win. */
const TEAM = ["necromancer@3,2", "wraith@3,1", "impaler@3,3"];

/** The scroll read onto the necromancer, its Power x3 for its next attack, with the knockouts at `ko`. */
function scroll(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      clips: { "necromancer@3,2": ["UpgradeScroll", "IdleFull"] },
      sounds: [SCROLL_PICKED_UP, SCROLL_USED],
    }),
    koCount: [ko, ko],
  };
}

/** The scrolled necromancer's Shadow Burn on the cleric: 200 Power x3, 600 of magic, a big attack under its name - exactly what the cleric has. */
function burnsCleric(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { "cleric@6,2": { hp: [600, 0], knockedOut: true } },
      clips: {
        "necromancer@3,2": ["IdleActive", "AttackBig", "IdleFull"],
        "cleric@6,2": FALLS,
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/DE-Necro_AttackBig.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/Civ_Death_Cleric_Element.mp3",
      ],
      flyouts: ["600 over cleric@6,2"],
      banners: ["Shadow Burn! over necromancer@3,2"],
    }),
    koCount: [ko - 1, ko],
  };
}

/**
 * The necromancer's Ability raises a phantom from the cleric's body, which
 * is stomped off the board; the phantom stands unseen in its rest pose
 * until it rises.
 */
const RAISE: Step = {
  ...step(2, {
    units: {
      "phantom@6,2": { at: ["", "6,2"] },
      "cleric@6,2": { removed: true },
    },
    clips: {
      "necromancer@3,2": ["IdleActive", "Ability", "IdleFull"],
      "phantom@6,2": ["IdleFull", "Revived", "IdleFull"],
    },
    sounds: [
      SELECT,
      PONDER,
      "sound/DE-Phantom_Spawn.mp3",
      "sound/KO_Player_Stomp.mp3",
    ],
  }),
  koCount: [1, 1],
};

/**
 * A shot that knocks out an archer, all 200 of it: the phantom's 100
 * Power, +100 for the Power square it rose on, or the necromancer's 200 -
 * without the pick-up when it's still `held` from its move. Takes the
 * knockouts to `ko`.
 */
function shootsArcher(
  by: "phantom" | "necromancer",
  archer: string,
  ap: number,
  ko: number,
  held = false,
): Step {
  const shooter = by === "phantom" ? "phantom@6,2" : "necromancer@3,2";
  return {
    ...step(ap, {
      units: { [archer]: { hp: [200, 0], knockedOut: true } },
      clips: {
        [shooter]: held ? ["Attack", "IdleFull"] : ATTACKS,
        [archer]: FALLS,
      },
      sounds: [
        ...(held ? [] : [SELECT, PONDER]),
        by === "phantom" ? SPELL : NECRO_ATTACK,
        DAMAGE,
        KO_PUNCH,
        ARCHER_DEATH,
      ],
      flyouts: [`200 over ${archer}`],
    }),
    koCount: [ko - 1, ko],
  };
}

/**
 * However the board was won: one scroll gone from the dock, the player's
 * side cheering - the phantom too, if one was raised - over the `lying`
 * and the one still `falling` as the ending starts, and a card on to
 * Let's Be Bad (004).
 */
async function endsInWin(
  board: Board,
  lying: string[],
  falling: string,
  raised: boolean,
): Promise<void> {
  deepEqual(board.game.rack, [null, "scroll", "weapon", null, null, null]);
  await endsInVictory(
    board,
    "challenge002",
    {
      ...Object.fromEntries(TEAM.map((unit) => [unit, "Cheer"])),
      ...(raised ? { "phantom@6,2": "Cheer" } : {}),
      ...downed([...lying, falling], [falling]),
    },
    NEXT_OR_BACK,
    nextBoard("challenge004", DARK_ELVES),
  );
}

/** The two archers, in the order the lines that walk up take them. */
const ORDERS: [string, string][] = [
  ["archer@6,1", "archer@6,3"],
  ["archer@6,3", "archer@6,1"],
];

describe("challenge002 Three vs. Three", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge002", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("necromancer@3,2", 800, 800, "IdleFull"),
        standing("wraith@3,1", 800, 800, "IdleFull"),
        standing("impaler@3,3", 800, 800, "IdleFull"),
        // healthFraction 0.75: between half and full health, plain Idle;
        // the archers' 0.25 is IdleWeak.
        standing("cleric@6,2", 600, 800, "Idle"),
        standing("archer@6,1", 200, 800, "IdleWeak"),
        standing("archer@6,3", 200, 800, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "scroll",
        "scroll",
        "weapon",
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
    withBoard("challenge002", async (board) => {
      await board.tapNote();
      // Clear of the Power squares, which would ring as a unit lands. The
      // wraith moves without a sound (see expected.ts's MOVE_SOUNDS).
      await runsOutOfActionPoints(
        board,
        [
          ["wraith@3,1", "2,1"],
          ["impaler@3,3", "2,3"],
          ["necromancer@3,2", "3,0"],
          ["wraith@3,1", "1,1"],
          ["impaler@3,3", "1,3"],
        ],
        "2,4",
      );
    }));

  it("wins: the scrolled necromancer burns the cleric down, raises a phantom from it on the Power square, and the phantom takes both archers", () =>
    withBoard("challenge002", async (board) => {
      await board.tapNote();
      deepEqual(await board.act("scroll on necromancer@3,2"), scroll(4, 0));
      deepEqual(
        await board.act("necromancer@3,2 attacks cleric@6,2"),
        burnsCleric(3, 1),
      );
      deepEqual(await board.act("necromancer@3,2 attacks cleric@6,2"), RAISE);
      // A phantom raised comes up with 100 HP, all a phantom has.
      deepEqual(
        board.units().find((u) => u.unit === "phantom@6,2"),
        standing("phantom@6,2", 100, 100, "IdleFull"),
      );
      deepEqual(
        await board.act("phantom@6,2 attacks archer@6,1"),
        shootsArcher("phantom", "archer@6,1", 1, 2),
      );
      deepEqual(
        await board.act("phantom@6,2 attacks archer@6,3"),
        winning(shootsArcher("phantom", "archer@6,3", 0, 3), [
          ...TEAM,
          "phantom@6,2",
        ]),
      );
      await endsInWin(board, ["archer@6,1"], "archer@6,3", true);
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the phantom takes the archer at 6,3 first", () =>
      withBoard("challenge002", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("scroll on necromancer@3,2"), scroll(4, 0));
        deepEqual(
          await board.act("necromancer@3,2 attacks cleric@6,2"),
          burnsCleric(3, 1),
        );
        deepEqual(await board.act("necromancer@3,2 attacks cleric@6,2"), RAISE);
        deepEqual(
          await board.act("phantom@6,2 attacks archer@6,3"),
          shootsArcher("phantom", "archer@6,3", 1, 2),
        );
        deepEqual(
          await board.act("phantom@6,2 attacks archer@6,1"),
          winning(shootsArcher("phantom", "archer@6,1", 0, 3), [
            ...TEAM,
            "phantom@6,2",
          ]),
        );
        await endsInWin(board, ["archer@6,3"], "archer@6,1", true);
      }));

    // No phantom: after the burn the necromancer walks in reach of both
    // archers and shoots them itself, the first still held from its walk.
    // From 4,2 its bolt has three tiles to fly to the last, and the board
    // is still busy 1.5s into the ending, so that step runs on past the
    // celebration's sting; from 5,2 it isn't.
    for (const to of ["4,2", "5,2"]) {
      for (const [first, last] of ORDERS) {
        it(`the burn, then the necromancer walks to ${to} and shoots ${first} and ${last}`, () =>
          withBoard("challenge002", async (board) => {
            await board.tapNote();
            deepEqual(
              await board.act("scroll on necromancer@3,2"),
              scroll(4, 0),
            );
            deepEqual(
              await board.act("necromancer@3,2 attacks cleric@6,2"),
              burnsCleric(3, 1),
            );
            deepEqual(await board.act(`necromancer@3,2 moves to ${to}`), {
              ...moved("necromancer@3,2", to, 2),
              koCount: [1, 1],
            });
            deepEqual(
              await board.act(`necromancer@3,2 attacks ${first}`),
              shootsArcher("necromancer", first, 1, 2, true),
            );
            deepEqual(
              await board.act(`necromancer@3,2 attacks ${last}`),
              winning(
                shootsArcher("necromancer", last, 0, 3),
                TEAM,
                to === "4,2",
              ),
            );
            await endsInWin(board, ["cleric@6,2", first], last, false);
          }));
      }
    }

    // The scroll saved for last: the necromancer walks up and shoots both
    // archers, then reads the scroll and burns the cleric down.
    for (const to of ["4,2", "5,2"]) {
      it(`the necromancer walks to ${to}, shoots both archers, then the scroll and the burn`, () =>
        withBoard("challenge002", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`necromancer@3,2 moves to ${to}`),
            moved("necromancer@3,2", to, 4),
          );
          deepEqual(
            await board.act("necromancer@3,2 attacks archer@6,1"),
            shootsArcher("necromancer", "archer@6,1", 3, 1, true),
          );
          deepEqual(
            await board.act("necromancer@3,2 attacks archer@6,3"),
            shootsArcher("necromancer", "archer@6,3", 2, 2),
          );
          deepEqual(await board.act("scroll on necromancer@3,2"), scroll(1, 2));
          deepEqual(
            await board.act("necromancer@3,2 attacks cleric@6,2"),
            winning(burnsCleric(0, 3), TEAM),
          );
          await endsInWin(
            board,
            ["archer@6,1", "archer@6,3"],
            "cleric@6,2",
            false,
          );
        }));
    }
  });
});
