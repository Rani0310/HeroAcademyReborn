// Meet the Council 1/7, "Ladder Climb": four knights and a cleric against
// one enemy knight at 90%; knock it out within 5 AP. See harness.ts for
// how the board is played and what each Step records.

import { describe, it } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";
import { isCompleted } from "../progress.js";
import { withBoard } from "./harness.js";
import type { Step, UnitView } from "./harness.js";

const SELECT = "sound/Game_Select_Character.mp3";
const STEPS = "sound/Character_Movement_Steps.mp3";
const WHEEL = "sound/Generic_Push_Button.mp3";
const KNIGHT_ATTACK = "sound/Civ_Knight_Attack.mp3";
// The Game_Damage_Opponent set's first variant - the harness pins
// Math.random, so a set always plays the same one.
const DAMAGE = "sound/Game_Damage_Opponent_1.mp3";
const WIN_THEME = "sound/Mx_Win_Theme_v3.mp3";

const OUT_OF_AP = {
  text: "You've run out of action points! Try again!",
  top: true,
  tappable: false,
  bubble: "bubble-TutorialBubble02",
};
const AT_THE_WHEEL = { target: { kind: "apWheel" }, orientation: "Down" };

/** A unit standing at full health or not, as the opening shows it. */
function standing(
  unit: string,
  hp: number,
  maxHp: number,
  clip: string,
): UnitView {
  return { unit, hp, maxHp, knockedOut: false, clip } as UnitView;
}

/** What a plain move shows: picked up, walks, back to rest - with the AP it leaves. */
function moved(unit: string, to: string, ap: number): Step {
  return {
    ap: [ap + 1, ap],
    koCount: [0, 0],
    gameOver: null,
    units: { [unit]: { at: [unit.split("@")[1], to] } },
    clips: { [unit]: ["IdleActive", "Move", "IdleFull"] },
    sounds: [SELECT, STEPS],
    flyouts: [],
    banners: [],
    note: null,
    arrow: null,
  };
}

/**
 * One of the knights hitting the enemy knight: 160 through its 20%
 * Defense, which also makes it flinch with DamagedUpgrade, and a push one
 * tile further along. It rests Idle above half health, IdleWeak at or
 * below it.
 */
function knightHit(
  knight: string,
  hp: [number, number],
  at: [string, string],
  ap: number,
  rest: "Idle" | "IdleWeak",
): Step {
  return {
    ap: [ap + 1, ap],
    koCount: [0, 0],
    gameOver: null,
    units: { "knight@2,1": { hp, at } },
    clips: {
      [knight]: ["IdleActive", "Attack", "IdleFull"],
      "knight@2,1": ["DamagedUpgrade", rest],
    },
    sounds: [SELECT, KNIGHT_ATTACK, DAMAGE],
    flyouts: ["160 over knight@2,1"],
    banners: [],
    note: null,
    arrow: null,
  };
}

describe("challenge086 Ladder Climb", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge086", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), {
        text: "Knock out the enemy knight to win!",
        top: false,
        tappable: true,
        bubble: "",
      });
      deepEqual(board.units(), [
        standing("knight@1,1", 1000, 1000, "IdleFull"),
        standing("knight@3,0", 1000, 1000, "IdleFull"),
        standing("knight@2,2", 1000, 1000, "IdleFull"),
        standing("knight@4,1", 1000, 1000, "IdleFull"),
        standing("cleric@6,3", 800, 800, "IdleFull"),
        // healthFraction="0.9": between half and full health, so plain Idle.
        standing("knight@2,1", 900, 1000, "Idle"),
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
    withBoard("challenge086", async (board) => {
      await board.tapNote();
      deepEqual(
        await board.act("knight@4,1 moves to 5,1"),
        moved("knight@4,1", "5,1", 4),
      );
      deepEqual(
        await board.act("knight@3,0 moves to 4,0"),
        moved("knight@3,0", "4,0", 3),
      );
      deepEqual(
        await board.act("knight@2,2 moves to 2,3"),
        moved("knight@2,2", "2,3", 2),
      );
      deepEqual(
        await board.act("knight@1,1 moves to 1,2"),
        moved("knight@1,1", "1,2", 1),
      );
      deepEqual(await board.act("cleric@6,3 moves to 6,4"), {
        ...moved("cleric@6,3", "6,4", 0),
        note: OUT_OF_AP,
        arrow: AT_THE_WHEEL,
      });

      // A tap takes back the last move, and the note and arrow with it.
      deepEqual(await board.wheel(), {
        ap: [0, 1],
        koCount: [0, 0],
        gameOver: null,
        units: { "cleric@6,3": { at: ["6,4", "6,3"] } },
        clips: {},
        sounds: [WHEEL],
        flyouts: [],
        banners: [],
        note: null,
        arrow: null,
      });
      // Spending the point again brings them back.
      deepEqual(await board.act("cleric@6,3 moves to 7,3"), {
        ...moved("cleric@6,3", "7,3", 0),
        note: OUT_OF_AP,
        arrow: AT_THE_WHEEL,
      });

      // A hold takes back the whole turn.
      deepEqual(await board.wheel(true), {
        ap: [0, 5],
        koCount: [0, 0],
        gameOver: null,
        units: {
          "knight@1,1": { at: ["1,2", "1,1"] },
          "knight@3,0": { at: ["4,0", "3,0"] },
          "knight@2,2": { at: ["2,3", "2,2"] },
          "knight@4,1": { at: ["5,1", "4,1"] },
          "cleric@6,3": { at: ["7,3", "6,3"] },
        },
        clips: {},
        sounds: [WHEEL],
        flyouts: [],
        banners: [],
        note: null,
        arrow: null,
      });
    }));

  it("wins: each knight knocks it a rung along the ladder, and the cleric finishes it", () =>
    withBoard(
      "challenge086",
      async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("knight@1,1 attacks knight@2,1"),
          knightHit("knight@1,1", [900, 740], ["2,1", "3,1"], 4, "Idle"),
        );
        deepEqual(
          await board.act("knight@3,0 attacks knight@2,1"),
          knightHit("knight@3,0", [740, 580], ["3,1", "3,2"], 3, "Idle"),
        );
        deepEqual(
          await board.act("knight@2,2 attacks knight@2,1"),
          knightHit("knight@2,2", [580, 420], ["3,2", "4,2"], 2, "IdleWeak"),
        );
        deepEqual(
          await board.act("knight@4,1 attacks knight@2,1"),
          knightHit("knight@4,1", [420, 260], ["4,2", "4,3"], 1, "IdleWeak"),
        );
        // From its Power square, two tiles off, the cleric takes the last
        // 260.
        deepEqual(await board.act("cleric@6,3 attacks knight@2,1"), {
          ap: [1, 0],
          koCount: [0, 1],
          gameOver: "victory",
          units: { "knight@2,1": { hp: [260, 0], knockedOut: true } },
          clips: {
            "knight@1,1": ["Cheer"],
            "knight@3,0": ["Cheer"],
            "knight@2,2": ["Cheer"],
            "knight@4,1": ["Cheer"],
            "cleric@6,3": ["IdleActive", "Attack", "Cheer"],
            "knight@2,1": ["KnockedOut", "KnockedOutIdle"],
          },
          sounds: [
            SELECT,
            "sound/Civ_Human_Cleric_Attack_CloseRange.mp3",
            DAMAGE,
            "sound/KO_Slow_Mo_Punch.mp3",
            "sound/Civ_Death_Knight_Element.mp3",
            WIN_THEME,
          ],
          flyouts: ["260 over knight@2,1"],
          banners: [],
          note: null,
          arrow: null,
        });

        // The ending waits for the fall: by the frame it starts, the enemy
        // is lying still and the knights are cheering.
        deepEqual(board.gameOvers, [
          {
            outcome: "victory",
            clips: {
              "knight@1,1": "Cheer",
              "knight@3,0": "Cheer",
              "knight@2,2": "Cheer",
              "knight@4,1": "Cheer",
              "cleric@6,3": "Attack",
              "knight@2,1": "KnockedOutIdle",
            },
          },
        ]);
        ok(isCompleted("challenge086"));
        const theme = board.sounds().find((s) => s.file === WIN_THEME)!;
        ok(theme.loop);

        deepEqual(await board.endCard(), [
          { label: "Next Challenge", size: "large" },
          { label: "Back", size: "small" },
        ]);
        deepEqual(await board.pressEndChoice("Next Challenge"), [
          "sound/UI_Front_End_Select.mp3",
        ]);
        deepEqual(board.exits, [
          { screen: "board", pack: "meet-the-council", puzzle: "challenge081" },
        ]);
        board.stop();
        ok(theme.stopped);
      },
      // The card's press sound goes through sound.ts, but only the menus
      // play it before (through their own <audio>), so nothing has
      // decoded it by the first press.
      ["sound/UI_Front_End_Select.mp3 started late (it wasn't preloaded)"],
    ));
});
