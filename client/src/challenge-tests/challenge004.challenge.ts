// Meet the Dark Elves 7/7 - the division's last - "Let's Be Bad": a lone
// necromancer, with an impaler, a priestess, a wraith and a scroll on the
// dock, against an archer at 25% and a cleric and a ninja at 30%; knock out
// all three within 5 AP. See harness.ts for how the board is played and
// what each Step records, and expected.ts for what every challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CONTINUE_ONLY,
  DAMAGE,
  KO_PUNCH,
  SELECT,
  TEAM_KILL,
  WIN_THEME,
  downed,
  endsInVictory,
  goalNote,
  moved,
  runsOutOfActionPoints,
  standing,
  step,
} from "./expected.js";

const SPELL = "sound/Civ_DarkElf_Attack_Spell_1.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];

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
      deepEqual(board.sounds(), []);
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
      deepEqual(
        await board.act("necromancer@1,2 moves to 3,2"),
        moved("necromancer@1,2", "3,2", 4),
      );
      // Still held from its move, so no pick-up: 200 of magic, all the
      // archer has.
      deepEqual(await board.act("necromancer@1,2 attacks archer@6,2"), {
        ...step(3, {
          units: { "archer@6,2": { hp: [200, 0], knockedOut: true } },
          clips: {
            "necromancer@1,2": ["Attack", "IdleFull"],
            "archer@6,2": FALLS,
          },
          sounds: [
            "sound/DE-Necro_Attack.mp3",
            DAMAGE,
            KO_PUNCH,
            "sound/Civ_Death_Archer_Element.mp3",
          ],
          flyouts: ["200 over archer@6,2"],
        }),
        koCount: [0, 1],
      });
      // A wraith can be played onto a body anywhere outside the enemy's
      // deploy zone: it stomps the archer's body off the board and rises
      // out of it in its Birth clip.
      deepEqual(await board.act("wraith at 6,2"), {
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
      });
      deepEqual(board.game.rack, [
        "impaler",
        "priestess",
        null,
        "scroll",
        null,
        null,
      ]);
      // 250 of magic from the wraith: more than the cleric's and the
      // ninja's 240.
      deepEqual(await board.act("wraith@6,2 attacks cleric@6,1"), {
        ...step(1, {
          units: { "cleric@6,1": { hp: [240, 0], knockedOut: true } },
          clips: { "wraith@6,2": ATTACKS, "cleric@6,1": FALLS },
          sounds: [
            SELECT,
            SPELL,
            DAMAGE,
            KO_PUNCH,
            "sound/Civ_Death_Cleric_Element.mp3",
          ],
          flyouts: ["240 over cleric@6,1"],
        }),
        koCount: [1, 2],
      });
      deepEqual(await board.act("wraith@6,2 attacks ninja@7,2"), {
        ...step(0, {
          units: { "ninja@7,2": { hp: [240, 0], knockedOut: true } },
          clips: {
            "necromancer@1,2": ["Cheer"],
            "wraith@6,2": [...ATTACKS, "Cheer"],
            "ninja@7,2": FALLS,
          },
          sounds: [
            SELECT,
            SPELL,
            DAMAGE,
            KO_PUNCH,
            "sound/Civ_Death_Ninja_Element.mp3",
            WIN_THEME,
          ],
          flyouts: ["240 over ninja@7,2"],
        }),
        koCount: [2, 3],
        gameOver: "victory",
      });
      // The division's last challenge: the card has nowhere further to go.
      await endsInVictory(
        board,
        "challenge004",
        {
          // The ending starts the moment its swing is over, with the ninja
          // still going down.
          "necromancer@1,2": "Cheer",
          "wraith@6,2": "Cheer",
          ...downed(["cleric@6,1", "ninja@7,2"], ["ninja@7,2"]),
        },
        CONTINUE_ONLY,
        "leave",
      );
    }));
});
