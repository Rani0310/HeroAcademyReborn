// Meet the Dark Elves 1/7, "Pull Me Around": a void monk and two impalers,
// with a scroll and a weapon on the dock, against three orc shamans; knock
// out all three within 5 AP. See harness.ts for how the board is played and
// what each Step records, and expected.ts for what every challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DARK_ELVES,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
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
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/**
 * An impaler's spear on the shaman two tiles in front of it: 300 Power,
 * which its 0 Defense lets through, and her rope pulls it one tile in,
 * next to the void monk.
 */
function pull(impaler: string, shaman: string, to: string, ap: number): Step {
  return step(ap, {
    units: { [shaman]: { hp: [800, 500], at: [shaman.split("@")[1], to] } },
    clips: { [impaler]: ATTACKS, [shaman]: ["Damaged", "Idle"] },
    sounds: [SELECT, PONDER, IMPALER_THROW, ORC_DAMAGE],
    flyouts: [`300 over ${shaman}`],
  });
}

/** The scroll read onto the void monk: its Power x3 for its next attack. */
function scrollOnMonk(ap: number): Step {
  return step(ap, {
    clips: { "voidmonk@3,2": ["UpgradeScroll", "IdleFull"] },
    sounds: [SCROLL_PICKED_UP, SCROLL_USED],
  });
}

/** The two pulls - impaler, shaman, where it's pulled to, the action - bringing the shamans either side of the third in next to the void monk. */
const PULLS: [string, string, string, string][] = [
  ["impaler@3,1", "shaman@5,1", "4,1", "impaler@3,1 attacks shaman@5,1"],
  ["impaler@3,3", "shaman@5,3", "4,3", "impaler@3,3 attacks shaman@5,3"],
];

/**
 * The void monk's Fists of the Dragon - a scrolled attack, so a big one,
 * under its name - with ten hits: every shaman flinches at each, and the
 * shamans' damage sounds once a hit, as they're hit together, inside the
 * set's minTimeBetweenPlays.
 */
const FISTS = "sound/DE-VoidMonk_AttackBig.mp3";
const TEN_HITS = Array<string>(10).fill(ORC_DAMAGE);
/** Its flinches when the last hit knocks them out: a plain Damaged at every hit but that one. */
const FLINCHES_THEN_FALLS: AnimName[] = [
  ...Array<AnimName>(9).fill("Damaged"),
  "KnockedOut",
  "KnockedOutIdle",
];
const SHAMANS = ["shaman@5,1", "shaman@4,2", "shaman@5,3"];

/** The void monk's plain punch, unscrolled. */
const PUNCH = "sound/DE-VoidMonk_Attack_Punch.mp3";

/** The impalers, cheering the win the void monk lands. */
const CHEERS: Step["clips"] = {
  "impaler@3,1": ["Cheer"],
  "impaler@3,3": ["Cheer"],
};

/**
 * The Fists of the Dragon that win: the shaman in front with `middle` left
 * and the two either side with `sides` - all less than the hit.
 */
function fistsFinish(middle: number, sides: number): Step {
  return {
    ...step(0, {
      units: {
        "shaman@5,1": { hp: [sides, 0], knockedOut: true },
        "shaman@4,2": { hp: [middle, 0], knockedOut: true },
        "shaman@5,3": { hp: [sides, 0], knockedOut: true },
      },
      clips: {
        ...CHEERS,
        "voidmonk@3,2": ["IdleActive", "AttackBig", "IdleFull", "Cheer"],
        ...Object.fromEntries(SHAMANS.map((s) => [s, FLINCHES_THEN_FALLS])),
      },
      sounds: [
        SELECT,
        PONDER,
        FISTS,
        ...TEN_HITS,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        SHAMAN_KO,
        SHAMAN_KO,
        SHAMAN_KO,
        WIN_THEME,
      ],
      flyouts: [
        `${middle} over shaman@4,2`,
        `${sides} over shaman@5,1`,
        `${sides} over shaman@5,3`,
      ],
      banners: ["Fists of the Dragon! over voidmonk@3,2"],
    }),
    koCount: [0, 3],
    gameOver: "victory",
  };
}

/**
 * However the board was won: the scroll's gone from the dock, and the
 * ending is the same - the void monk and both impalers cheering, all three
 * shamans still going down as it starts, and a card on to Nom Nom Nom
 * (005).
 */
async function endsInWin(board: Board, rack: (string | null)[]): Promise<void> {
  deepEqual(board.game.rack, rack);
  await endsInVictory(
    board,
    "challenge006",
    {
      "voidmonk@3,2": "Cheer",
      "impaler@3,1": "Cheer",
      "impaler@3,3": "Cheer",
      ...downed(SHAMANS, SHAMANS),
    },
    NEXT_OR_BACK,
    nextBoard("challenge005", DARK_ELVES),
  );
}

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
      deepEqual(await board.act("scroll on voidmonk@3,2"), scrollOnMonk(4));
      deepEqual(
        await board.act("weapon on voidmonk@3,2"),
        step(3, {
          clips: { "voidmonk@3,2": ["UpgradeWeapon", "IdleFull"] },
          sounds: ["sound/Touch_Sword.mp3", "sound/Game_Equip_Sword.mp3"],
        }),
      );
      for (const [i, [impaler, shaman, to, action]] of PULLS.entries()) {
        deepEqual(await board.act(action), pull(impaler, shaman, to, 2 - i));
      }
      // 200 Power, x3 for the scroll and x1.5 for the weapon: 900, more
      // than the shaman it hits has; the two either side of it take
      // two-thirds, 600, more than their 500.
      deepEqual(
        await board.act("voidmonk@3,2 attacks shaman@4,2"),
        fistsFinish(800, 500),
      );
      await endsInWin(board, [null, null, null, null, null, null]);
    }));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("without the weapon: the scrolled Fists leave all three standing, and a plain punch finishes them", () =>
      withBoard("challenge006", async (board) => {
        await board.tapNote();
        deepEqual(await board.act("scroll on voidmonk@3,2"), scrollOnMonk(4));
        for (const [i, [impaler, shaman, to, action]] of PULLS.entries()) {
          deepEqual(await board.act(action), pull(impaler, shaman, to, 3 - i));
        }
        // 600 with just the scroll: 200 left on the shaman in front; 400,
        // two-thirds, on the two either side, leaving them 100. Its last
        // hit leaves them standing, so it's a flinch like the rest.
        deepEqual(await board.act("voidmonk@3,2 attacks shaman@4,2"), {
          ...step(1, {
            units: {
              "shaman@5,1": { hp: [500, 100] },
              "shaman@4,2": { hp: [800, 200] },
              "shaman@5,3": { hp: [500, 100] },
            },
            clips: {
              "voidmonk@3,2": ["IdleActive", "AttackBig", "IdleFull"],
              ...Object.fromEntries(
                SHAMANS.map((s) => [
                  s,
                  [...Array<AnimName>(10).fill("Damaged"), "IdleWeak"],
                ]),
              ),
            },
            sounds: [SELECT, PONDER, FISTS, ...TEN_HITS],
            flyouts: [
              "600 over shaman@4,2",
              "400 over shaman@5,1",
              "400 over shaman@5,3",
            ],
            banners: ["Fists of the Dragon! over voidmonk@3,2"],
          }),
        });
        // The scroll's spent: a plain 200, all the one in front has, and
        // 135 on the others, more than their 100.
        deepEqual(await board.act("voidmonk@3,2 attacks shaman@4,2"), {
          ...step(0, {
            units: {
              "shaman@5,1": { hp: [100, 0], knockedOut: true },
              "shaman@4,2": { hp: [200, 0], knockedOut: true },
              "shaman@5,3": { hp: [100, 0], knockedOut: true },
            },
            clips: {
              ...CHEERS,
              "voidmonk@3,2": [...ATTACKS, "Cheer"],
              "shaman@5,1": FALLS,
              "shaman@4,2": FALLS,
              "shaman@5,3": FALLS,
            },
            sounds: [
              SELECT,
              PONDER,
              PUNCH,
              ORC_DAMAGE,
              KO_PUNCH,
              KO_PUNCH,
              KO_PUNCH,
              SHAMAN_KO,
              SHAMAN_KO,
              SHAMAN_KO,
              WIN_THEME,
            ],
            flyouts: [
              "200 over shaman@4,2",
              "100 over shaman@5,1",
              "100 over shaman@5,3",
            ],
          }),
          koCount: [0, 3],
          gameOver: "victory",
        });
        await endsInWin(board, [null, "weapon", null, null, null, null]);
      }));

    it("the scroll read last: a plain punch first, and the scrolled Fists finish all three", () =>
      withBoard("challenge006", async (board) => {
        await board.tapNote();
        for (const [i, [impaler, shaman, to, action]] of PULLS.entries()) {
          deepEqual(await board.act(action), pull(impaler, shaman, to, 4 - i));
        }
        // A plain 200: 600 left on the shaman in front, and 135 off the
        // others' 500.
        deepEqual(
          await board.act("voidmonk@3,2 attacks shaman@4,2"),
          step(2, {
            units: {
              "shaman@5,1": { hp: [500, 365] },
              "shaman@4,2": { hp: [800, 600] },
              "shaman@5,3": { hp: [500, 365] },
            },
            clips: {
              "voidmonk@3,2": ATTACKS,
              "shaman@5,1": ["Damaged", "IdleWeak"],
              "shaman@4,2": ["Damaged", "Idle"],
              "shaman@5,3": ["Damaged", "IdleWeak"],
            },
            sounds: [SELECT, PONDER, PUNCH, ORC_DAMAGE],
            flyouts: [
              "200 over shaman@4,2",
              "135 over shaman@5,1",
              "135 over shaman@5,3",
            ],
          }),
        );
        deepEqual(await board.act("scroll on voidmonk@3,2"), scrollOnMonk(1));
        // 600, all the one in front has, and 400 on the others' 365.
        deepEqual(
          await board.act("voidmonk@3,2 attacks shaman@4,2"),
          fistsFinish(600, 365),
        );
        await endsInWin(board, [null, "weapon", null, null, null, null]);
      }));
  });
});
