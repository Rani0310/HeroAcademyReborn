// Meet the Dark Elves 6/7, "Three vs. Three": a necromancer, a wraith and an
// impaler, with two scrolls and a weapon on the dock, against a cleric at
// 75% on a Power square and two archers at 25%; knock out all three within
// 5 AP. See harness.ts for how the board is played and what each Step
// records, and expected.ts for what every challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  DARK_ELVES,
  KO_PUNCH,
  NEXT_OR_BACK,
  SCROLL_PICKED_UP,
  SCROLL_USED,
  SELECT,
  TEAM_KILL,
  WIN_THEME,
  downed,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
} from "./expected.js";

const SPELL = "sound/Civ_DarkElf_Attack_Spell_1.mp3";
const ARCHER_DEATH = "sound/Civ_Death_Archer_Element.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];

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
      deepEqual(board.sounds(), []);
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
      deepEqual(
        await board.act("scroll on necromancer@3,2"),
        step(4, {
          clips: { "necromancer@3,2": ["UpgradeScroll", "IdleFull"] },
          sounds: [SCROLL_PICKED_UP, SCROLL_USED],
        }),
      );
      // 200 Power x3 for the scroll: 600 of magic, a big attack under its
      // name, exactly what the cleric has.
      deepEqual(await board.act("necromancer@3,2 attacks cleric@6,2"), {
        ...step(3, {
          units: { "cleric@6,2": { hp: [600, 0], knockedOut: true } },
          clips: {
            "necromancer@3,2": ["IdleActive", "AttackBig", "IdleFull"],
            "cleric@6,2": FALLS,
          },
          sounds: [
            SELECT,
            "sound/DE-Necro_AttackBig.mp3",
            DAMAGE,
            KO_PUNCH,
            "sound/Civ_Death_Cleric_Element.mp3",
          ],
          flyouts: ["600 over cleric@6,2"],
          banners: ["Shadow Burn! over necromancer@3,2"],
        }),
        koCount: [0, 1],
      });
      // Its Ability raises a phantom from the cleric's body, which is
      // stomped off the board; the phantom stands unseen in its rest pose
      // until it rises.
      deepEqual(await board.act("necromancer@3,2 attacks cleric@6,2"), {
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
            "sound/DE-Phantom_Spawn.mp3",
            "sound/KO_Player_Stomp.mp3",
          ],
        }),
        koCount: [1, 1],
      });
      // A phantom raised comes up with 100 HP, all a phantom has.
      deepEqual(
        board.units().find((u) => u.unit === "phantom@6,2"),
        standing("phantom@6,2", 100, 100, "IdleFull"),
      );
      // Its 100 Power, +100 for the Power square it rose on: 200 of magic,
      // all an archer has.
      deepEqual(await board.act("phantom@6,2 attacks archer@6,1"), {
        ...step(1, {
          units: { "archer@6,1": { hp: [200, 0], knockedOut: true } },
          clips: { "phantom@6,2": ATTACKS, "archer@6,1": FALLS },
          sounds: [SELECT, SPELL, DAMAGE, KO_PUNCH, ARCHER_DEATH],
          flyouts: ["200 over archer@6,1"],
        }),
        koCount: [1, 2],
      });
      deepEqual(await board.act("phantom@6,2 attacks archer@6,3"), {
        ...step(0, {
          units: { "archer@6,3": { hp: [200, 0], knockedOut: true } },
          clips: {
            "necromancer@3,2": ["Cheer"],
            "wraith@3,1": ["Cheer"],
            "impaler@3,3": ["Cheer"],
            "phantom@6,2": [...ATTACKS, "Cheer"],
            "archer@6,3": FALLS,
          },
          sounds: [SELECT, SPELL, DAMAGE, KO_PUNCH, ARCHER_DEATH, WIN_THEME],
          flyouts: ["200 over archer@6,3"],
        }),
        koCount: [2, 3],
        gameOver: "victory",
      });
      await endsInVictory(
        board,
        "challenge002",
        {
          // The ending starts the moment its swing is over, with the
          // archer still going down.
          "necromancer@3,2": "Cheer",
          "wraith@3,1": "Cheer",
          "impaler@3,3": "Cheer",
          "phantom@6,2": "Cheer",
          ...downed(["archer@6,1", "archer@6,3"], ["archer@6,3"]),
        },
        NEXT_OR_BACK,
        nextBoard("challenge004", DARK_ELVES),
      );
    }));
});
