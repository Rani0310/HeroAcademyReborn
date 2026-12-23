// Meet the Council 6/7, "Wizard Dance": five wizards and a crystal, with
// two scrolls and an inferno on the dock, against four orc warriors, three
// axe throwers and their crystal; knock out all seven within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every Council challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CRYSTALS_CANT_CELEBRATE,
  FIELD_LOOP,
  INFERNO_CAST,
  INFERNO_PICKED_UP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SCROLL_PICKED_UP,
  SCROLL_USED,
  SELECT,
  TEAM_KILL,
  WIN_THEME,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
} from "./expected.js";

// The ORC_Damage set's first variant (see DAMAGE in expected.ts).
const ORC_DAMAGE = "sound/ORC_Damaged_01.mp3";
const WARRIOR_KO = "sound/ORC_Warrior_KO.mp3";
const AXETHROWER_KO = "sound/ORC_AxeThrower_KO.mp3";
const WIZARD_BIG_ATTACK = "sound/Civ_Human_Wizard_BigAttack.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

describe("challenge083 Wizard Dance", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge083", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("wizard@2,0", 800, 800, "IdleFull"),
        standing("wizard@2,1", 800, 800, "IdleFull"),
        standing("wizard@2,2", 800, 800, "IdleFull"),
        standing("wizard@2,3", 800, 800, "IdleFull"),
        standing("wizard@2,4", 800, 800, "IdleFull"),
        standing("warrior@4,0", 800, 800, "IdleFull"),
        standing("warrior@4,2", 320, 800, "IdleWeak"),
        standing("warrior@4,4", 600, 800, "Idle"),
        standing("warrior@5,1", 800, 800, "IdleFull"),
        standing("axethrower@5,3", 400, 800, "IdleWeak"),
        standing("axethrower@6,0", 600, 800, "Idle"),
        standing("axethrower@6,2", 400, 800, "IdleWeak"),
        standing("Crystal@1,2", 9000, 9000, "IdleFull"),
        standing("Crystal@7,2", 9000, 9000, "IdleFull"),
      ]);
      deepEqual(board.game.rack, [
        "scroll",
        "scroll",
        "inferno",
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
      equal(board.game.engine.activeSection, null);

      const tapped = await board.tapNote();
      equal(tapped.note, null);
      deepEqual(tapped.sounds, []);
      equal(board.game.engine.activeSection, "GoWin");
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge083", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["wizard@2,0", "1,0"],
          ["wizard@2,1", "1,1"],
          ["wizard@2,3", "1,3"],
          ["wizard@2,4", "1,4"],
          ["wizard@2,2", "3,2"],
        ],
        "3,1",
      );
    }));

  // The only way to win the search found (see the top of expected.ts).
  it("wins: two scrolled wizards and an inferno, the chain taking re/README.md's one winning hop", () =>
    withBoard(
      "challenge083",
      async (board) => {
        await board.tapNote();
        for (const [wizard, ap] of [
          ["wizard@2,0", 4],
          ["wizard@2,4", 3],
        ] as const) {
          deepEqual(
            await board.act(`scroll on ${wizard}`),
            step(ap, {
              clips: { [wizard]: ["UpgradeScroll", "IdleFull"] },
              sounds: [SCROLL_PICKED_UP, SCROLL_USED],
            }),
          );
        }
        // 350 of magic to all five in the blast; the warrior on the Power
        // square had only 320 left.
        deepEqual(await board.act("inferno at 5,1"), {
          ...step(2, {
            units: {
              "warrior@4,0": { hp: [800, 450] },
              "warrior@4,2": { hp: [320, 0], knockedOut: true },
              "warrior@5,1": { hp: [800, 450] },
              "axethrower@6,0": { hp: [600, 250] },
              "axethrower@6,2": { hp: [400, 50] },
            },
            clips: {
              "warrior@4,0": ["DamagedMagic", "Idle"],
              "warrior@4,2": FALLS,
              "warrior@5,1": ["DamagedMagic", "Idle"],
              "axethrower@6,0": ["DamagedMagic", "IdleWeak"],
              "axethrower@6,2": ["DamagedMagic", "IdleWeak"],
            },
            sounds: [
              INFERNO_PICKED_UP,
              INFERNO_CAST,
              ORC_DAMAGE,
              KO_PUNCH,
              WARRIOR_KO,
            ],
            flyouts: [
              "350 over warrior@4,0",
              "320 over warrior@4,2",
              "350 over warrior@5,1",
              "350 over axethrower@6,0",
              "350 over axethrower@6,2",
            ],
          }),
          koCount: [0, 1],
        });
        // The scroll makes it a big attack, under its name. The chain's
        // last hop has to go from 5,3 to 6,2 - the only way the board is
        // winnable (re/README.md "Chain lightning targeting").
        deepEqual(await board.act("wizard@2,4 attacks warrior@4,4"), {
          ...step(1, {
            units: {
              "warrior@4,4": { hp: [600, 0], knockedOut: true },
              "axethrower@5,3": { hp: [400, 0], knockedOut: true },
              "axethrower@6,2": { hp: [50, 0], knockedOut: true },
            },
            clips: {
              "wizard@2,4": ["IdleActive", "AttackBig", "IdleFull"],
              "warrior@4,4": FALLS,
              "axethrower@5,3": FALLS,
              "axethrower@6,2": FALLS,
            },
            sounds: [
              SELECT,
              PONDER,
              WIZARD_BIG_ATTACK,
              ORC_DAMAGE,
              KO_PUNCH,
              ORC_DAMAGE,
              KO_PUNCH,
              WARRIOR_KO,
              ORC_DAMAGE,
              KO_PUNCH,
              AXETHROWER_KO,
              AXETHROWER_KO,
            ],
            flyouts: [
              "600 over warrior@4,4",
              "400 over axethrower@5,3",
              "50 over axethrower@6,2",
            ],
            banners: ["Pulse Lightning! over wizard@2,4"],
          }),
          koCount: [1, 4],
        });
        deepEqual(await board.act("wizard@2,0 attacks warrior@4,0"), {
          ...step(0, {
            units: {
              "warrior@4,0": { hp: [450, 0], knockedOut: true },
              "warrior@5,1": { hp: [450, 0], knockedOut: true },
              "axethrower@6,0": { hp: [250, 0], knockedOut: true },
            },
            clips: {
              "wizard@2,0": ["IdleActive", "AttackBig", "IdleFull", "Cheer"],
              "wizard@2,1": ["Cheer"],
              "wizard@2,2": ["Cheer"],
              "wizard@2,3": ["Cheer"],
              "wizard@2,4": ["Cheer"],
              "warrior@4,0": FALLS,
              "warrior@5,1": FALLS,
              "axethrower@6,0": FALLS,
              "Crystal@1,2": ["Cheer"],
              "Crystal@7,2": ["Defeated"],
            },
            sounds: [
              SELECT,
              PONDER,
              WIZARD_BIG_ATTACK,
              ORC_DAMAGE,
              KO_PUNCH,
              ORC_DAMAGE,
              KO_PUNCH,
              WARRIOR_KO,
              ORC_DAMAGE,
              KO_PUNCH,
              WARRIOR_KO,
              AXETHROWER_KO,
              WIN_THEME,
            ],
            flyouts: [
              "450 over warrior@4,0",
              "450 over warrior@5,1",
              "250 over axethrower@6,0",
            ],
            banners: ["Pulse Lightning! over wizard@2,0"],
          }),
          koCount: [4, 7],
          gameOver: "victory",
        });
        await endsInVictory(
          board,
          "challenge083",
          {
            // The ending starts the moment its big attack is over.
            "wizard@2,0": "Cheer",
            "wizard@2,1": "Cheer",
            "wizard@2,2": "Cheer",
            "wizard@2,3": "Cheer",
            "wizard@2,4": "Cheer",
            "warrior@4,0": "KnockedOutIdle",
            "warrior@4,2": "KnockedOutIdle",
            "warrior@4,4": "KnockedOutIdle",
            "warrior@5,1": "KnockedOutIdle",
            "axethrower@5,3": "KnockedOutIdle",
            "axethrower@6,0": "KnockedOutIdle",
            "axethrower@6,2": "KnockedOutIdle",
            "Crystal@1,2": "Cheer",
            "Crystal@7,2": "Defeated",
          },
          NEXT_OR_BACK,
          nextBoard("challenge082"),
        );
      },
      CRYSTALS_CANT_CELEBRATE,
    ));
});
