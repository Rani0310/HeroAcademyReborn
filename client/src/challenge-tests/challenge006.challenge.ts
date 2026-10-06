// Meet the Dark Elves 1/7, "Pull Me Around": a void monk and two impalers,
// with a scroll and a weapon on the dock, against three orc shamans; knock
// out all three within 5 AP. See harness.ts for how the board is played and
// what each Step records, and expected.ts for what every challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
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

// The ORC_Damage set's first variant (see DAMAGE in expected.ts).
const ORC_DAMAGE = "sound/ORC_Damaged_01.mp3";
const IMPALER_THROW = "sound/DE-Impaler_Attack_Throw_Spear.mp3";
const SHAMAN_KO = "sound/ORC_Shaman_KO.mp3";
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];

/**
 * An impaler's spear on the shaman two tiles in front of it: 300 Power,
 * which its 0 Defense lets through, and her rope pulls it one tile in,
 * next to the void monk.
 */
function pull(impaler: string, shaman: string, to: string, ap: number): Step {
  return step(ap, {
    units: { [shaman]: { hp: [800, 500], at: [shaman.split("@")[1], to] } },
    clips: { [impaler]: ATTACKS, [shaman]: ["Damaged", "Idle"] },
    sounds: [SELECT, IMPALER_THROW, ORC_DAMAGE],
    flyouts: [`300 over ${shaman}`],
  });
}

/** The void monk's Fists of the Dragon flinch each shaman at every hit but its last, which knocks it out. */
const FLINCHES_THEN_FALLS: AnimName[] = [
  ...Array<AnimName>(9).fill("Damaged"),
  "KnockedOut",
  "KnockedOutIdle",
];

describe("challenge006 Pull Me Around", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge006", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("voidmonk@3,2", 800, 800, "IdleFull"),
        standing("impaler@3,1", 800, 800, "IdleFull"),
        standing("impaler@3,3", 800, 800, "IdleFull"),
        standing("shaman@5,1", 800, 800, "IdleFull"),
        standing("shaman@4,2", 800, 800, "IdleFull"),
        standing("shaman@5,3", 800, 800, "IdleFull"),
      ]);
      deepEqual(board.game.rack, ["scroll", "weapon", null, null, null, null]);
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
    withBoard("challenge006", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["impaler@3,1", "2,1"],
          ["impaler@3,3", "2,3"],
          ["voidmonk@3,2", "2,2"],
          ["impaler@3,1", "2,0"],
          ["voidmonk@3,2", "1,2"],
        ],
        "1,1",
      );
    }));

  it("wins: the impalers pull two shamans in around the third, and the void monk, scrolled and armed, knocks all three out", () =>
    withBoard("challenge006", async (board) => {
      await board.tapNote();
      deepEqual(
        await board.act("scroll on voidmonk@3,2"),
        step(4, {
          clips: { "voidmonk@3,2": ["UpgradeScroll", "IdleFull"] },
          sounds: [SCROLL_PICKED_UP, SCROLL_USED],
        }),
      );
      deepEqual(
        await board.act("weapon on voidmonk@3,2"),
        step(3, {
          clips: { "voidmonk@3,2": ["UpgradeWeapon", "IdleFull"] },
          sounds: ["sound/Touch_Sword.mp3", "sound/Game_Equip_Sword.mp3"],
        }),
      );
      deepEqual(
        await board.act("impaler@3,1 attacks shaman@5,1"),
        pull("impaler@3,1", "shaman@5,1", "4,1", 2),
      );
      deepEqual(
        await board.act("impaler@3,3 attacks shaman@5,3"),
        pull("impaler@3,3", "shaman@5,3", "4,3", 1),
      );
      // 200 Power, x3 for the scroll and x1.5 for the weapon: 900, more
      // than the shaman it hits has; the two either side of it take
      // two-thirds, 600, more than their 500. A big attack under its name,
      // whose ten hits each sound the shamans' damage once - they're hit
      // together, inside the set's minTimeBetweenPlays.
      deepEqual(await board.act("voidmonk@3,2 attacks shaman@4,2"), {
        ...step(0, {
          units: {
            "shaman@5,1": { hp: [500, 0], knockedOut: true },
            "shaman@4,2": { hp: [800, 0], knockedOut: true },
            "shaman@5,3": { hp: [500, 0], knockedOut: true },
          },
          clips: {
            "voidmonk@3,2": ["IdleActive", "AttackBig", "IdleFull", "Cheer"],
            "impaler@3,1": ["Cheer"],
            "impaler@3,3": ["Cheer"],
            "shaman@5,1": FLINCHES_THEN_FALLS,
            "shaman@4,2": FLINCHES_THEN_FALLS,
            "shaman@5,3": FLINCHES_THEN_FALLS,
          },
          sounds: [
            SELECT,
            "sound/DE-VoidMonk_AttackBig.mp3",
            ...Array<string>(10).fill(ORC_DAMAGE),
            KO_PUNCH,
            KO_PUNCH,
            KO_PUNCH,
            SHAMAN_KO,
            SHAMAN_KO,
            SHAMAN_KO,
            WIN_THEME,
          ],
          flyouts: [
            "800 over shaman@4,2",
            "500 over shaman@5,1",
            "500 over shaman@5,3",
          ],
          banners: ["Fists of the Dragon! over voidmonk@3,2"],
        }),
        koCount: [0, 3],
        gameOver: "victory",
      });
      await endsInVictory(
        board,
        "challenge006",
        {
          // The ending starts the moment its big attack is over, with the
          // shamans still going down.
          "voidmonk@3,2": "Cheer",
          "impaler@3,1": "Cheer",
          "impaler@3,3": "Cheer",
          ...downed(
            ["shaman@5,1", "shaman@4,2", "shaman@5,3"],
            ["shaman@5,1", "shaman@4,2", "shaman@5,3"],
          ),
        },
        NEXT_OR_BACK,
        nextBoard("challenge005", DARK_ELVES),
      );
    }));
});
