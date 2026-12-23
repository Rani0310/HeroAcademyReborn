// Meet the Dark Elves 7/7 - the division's last - "Let's Be Bad": a lone
// necromancer, with an impaler, a priestess, a wraith and a scroll on the
// dock, against an archer at 25% and a cleric and a ninja at 30%; knock out
// all three within 5 AP. See harness.ts for how the board is played and
// what each Step records, and expected.ts for what every challenge shares.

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
  SELECT,
  TEAM_KILL,
  downed,
  endsInVictory,
  goalNote,
  moved,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const SPELL = "sound/Civ_DarkElf_Attack_Spell_1.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];

/** The necromancer's walk to 3,2, in reach of the archer. */
const WALK_IN = moved("necromancer@1,2", "3,2", 4);

/** Picked up again after its move: 200 of magic, all the archer has. */
const ARCHER_FALLS: Step = {
  ...step(3, {
    units: { "archer@6,2": { hp: [200, 0], knockedOut: true } },
    clips: {
      "necromancer@1,2": ["IdleActive", "Attack", "IdleFull"],
      "archer@6,2": FALLS,
    },
    sounds: [
      SELECT,
      PONDER,
      "sound/DE-Necro_Attack.mp3",
      DAMAGE,
      KO_PUNCH,
      "sound/Civ_Death_Archer_Element.mp3",
    ],
    flyouts: ["200 over archer@6,2"],
  }),
  koCount: [0, 1],
};

/**
 * A wraith can be played onto a body anywhere outside the enemy's deploy
 * zone: it stomps the archer's body off the board and rises out of it in
 * its Birth clip.
 */
const WRAITH_RISES: Step = {
  ...step(2, {
    units: {
      "wraith@6,2": { at: ["", "6,2"] },
      "archer@6,2": { removed: true },
    },
    clips: { "wraith@6,2": ["Birth", "IdleFull"] },
    sounds: [
      "sound/Game_Pickup_CharacterTile_Generic.mp3",
      "sound/Game_Place_CharacterTile.mp3",
      "sound/KO_Player_Stomp.mp3",
      "sound/DE-Wraith_Birth.mp3",
    ],
  }),
  koCount: [1, 1],
};

/** The dock once the wraith's gone onto the board. */
const RACK_AFTER: (string | null)[] = [
  "impaler",
  "priestess",
  null,
  "scroll",
  null,
  null,
];

/**
 * The wraith's 250 of magic on the cleric or the ninja, more than either's
 * 240, taking the knockouts to `ko`.
 */
function wraithTakes(
  target: string,
  death: string,
  ap: number,
  ko: number,
): Step {
  return {
    ...step(ap, {
      units: { [target]: { hp: [240, 0], knockedOut: true } },
      clips: { "wraith@6,2": ATTACKS, [target]: FALLS },
      sounds: [
        SELECT,
        PONDER,
        SPELL,
        DAMAGE,
        KO_PUNCH,
        `sound/Civ_Death_${death}_Element.mp3`,
      ],
      flyouts: [`240 over ${target}`],
    }),
    koCount: [ko - 1, ko],
  };
}

/**
 * However the board was won - the division's last challenge, so the card
 * has nowhere further to go: the necromancer and the wraith cheering, the
 * one knocked out last still going down as the ending starts.
 */
async function endsInWin(
  board: Board,
  first: string,
  last: string,
): Promise<void> {
  await endsInVictory(
    board,
    "challenge004",
    {
      "necromancer@1,2": "Cheer",
      "wraith@6,2": "Cheer",
      ...downed([first, last], [last]),
    },
    CONTINUE_ONLY,
    "leave",
  );
}

describe("challenge004 Let's Be Bad", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge004", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("necromancer@1,2", 800, 800, "IdleFull"),
        // healthFraction 0.25 and 0.3: at or below half health, IdleWeak.
        standing("archer@6,2", 200, 800, "IdleWeak"),
        standing("cleric@6,1", 240, 800, "IdleWeak"),
        standing("ninja@7,2", 240, 800, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "impaler",
        "priestess",
        "wraith",
        "scroll",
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
    withBoard("challenge004", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["necromancer@1,2", "1,1"],
          ["necromancer@1,2", "1,0"],
          ["necromancer@1,2", "0,0"],
          ["necromancer@1,2", "0,1"],
          ["necromancer@1,2", "0,2"],
        ],
        "0,3",
      );
    }));

  it("wins: the necromancer knocks out the archer, a wraith rises out of its body, and the wraith takes the other two", () =>
    withBoard("challenge004", async (board) => {
      await board.tapNote();
      deepEqual(await board.act("necromancer@1,2 moves to 3,2"), WALK_IN);
      deepEqual(
        await board.act("necromancer@1,2 attacks archer@6,2"),
        ARCHER_FALLS,
      );
      deepEqual(await board.act("wraith at 6,2"), WRAITH_RISES);
      deepEqual(board.game.rack, RACK_AFTER);
      deepEqual(
        await board.act("wraith@6,2 attacks cleric@6,1"),
        wraithTakes("cleric@6,1", "Cleric", 1, 2),
      );
      deepEqual(
        await board.act("wraith@6,2 attacks ninja@7,2"),
        winning(wraithTakes("ninja@7,2", "Ninja", 0, 3), [
          "necromancer@1,2",
          "wraith@6,2",
        ]),
      );
      await endsInWin(board, "cleric@6,1", "ninja@7,2");
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the wraith takes the ninja first, then the cleric", () =>
      withBoard("challenge004", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("necromancer@1,2 moves to 3,2"), WALK_IN);
        deepEqual(
          await board.act("necromancer@1,2 attacks archer@6,2"),
          ARCHER_FALLS,
        );
        deepEqual(await board.act("wraith at 6,2"), WRAITH_RISES);
        deepEqual(board.game.rack, RACK_AFTER);
        deepEqual(
          await board.act("wraith@6,2 attacks ninja@7,2"),
          wraithTakes("ninja@7,2", "Ninja", 1, 2),
        );
        deepEqual(
          await board.act("wraith@6,2 attacks cleric@6,1"),
          winning(wraithTakes("cleric@6,1", "Cleric", 0, 3), [
            "necromancer@1,2",
            "wraith@6,2",
          ]),
        );
        await endsInWin(board, "ninja@7,2", "cleric@6,1");
      }));
  });
});
