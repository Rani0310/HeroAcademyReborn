// Meet the Shaolin 5/7, "Finish Them": a Shadow, a Poisoner and a Windblade
// against a shaman, a warrior, an axe thrower and a witch, with a chieftain
// already knocked out at 4,4; knock out all four standing within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every challenge shares.
//
// Both wins are the one line, differing only in where the Shadow walks to
// get the fallen chieftain in range: it raises him on your side (the orcs
// still standing gain Bloodrage as he goes), he walks to 4,2 and spins,
// knocking the shaman out and pulling the axe thrower in, and the dragon's
// line (re/README.md "The dragon's line") from 6,2 catches the rest, for the
// win on the last action point.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import {
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  SHAOLIN,
  SHAOLIN_SOUNDS_MISSING,
  STEPS,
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

const SHADOW = "sh-shadow@0,2";
const POISONER = "sh-poisoner@3,4";
const SWORD = "sh-sword@2,0";
const CHIEFTAIN = "chieftain@4,4";
const SHAMAN = "shaman@4,1";
const WARRIOR = "warrior@3,2";
const AXE_THROWER = "axethrower@6,1";
const WITCH = "witch@6,2";
/** An orc's hit sound: their own damage set. */
const ORC_DAMAGE = "sound/ORC_Damaged_01.mp3";

/**
 * The Shadow raises the chieftain where he lies, and the orcs still standing
 * gain Bloodrage as he goes. The Step shows the old unit gone; the new one
 * takes the same label.
 */
const RAISES_CHIEFTAIN: Step = step(3, {
  units: { [CHIEFTAIN]: { removed: true } },
  clips: {
    [SHADOW]: ["IdleActive", "Ability", "IdleFull"],
    [SHAMAN]: ["GainBloodRage", "IdleWeak"],
    [WARRIOR]: ["GainBloodRage", "IdleWeak"],
    [AXE_THROWER]: ["GainBloodRage", "Idle"],
    [WITCH]: ["GainBloodRage", "Idle"],
    [CHIEFTAIN]: ["Revived", "IdleWeak"],
  },
  sounds: [
    SELECT,
    PONDER,
    "sound/ORC_Rage_1.mp3",
    "sound/Game_Revive.mp3",
    "sound/KO_Player_Stomp.mp3",
  ],
});

/** The raised chieftain, weak, walks to 4,2 beside the shaman. */
const CHIEFTAIN_WALKS: Step = step(2, {
  units: { [CHIEFTAIN]: { at: ["4,4", "4,2"] } },
  clips: { [CHIEFTAIN]: ["IdleActive", "Move", "IdleWeak"] },
  sounds: [SELECT, PONDER, STEPS],
});

/**
 * The spin, aimed at the shaman: it knocks the shaman out for all 200 it
 * has, hits the warrior for 105, and drags the axe thrower in beside him
 * without hurting it. His Whirlwind's Ability clip.
 */
const CHIEFTAIN_SPINS: Step = {
  ...step(1, {
    units: {
      [SHAMAN]: { hp: [200, 0], knockedOut: true },
      [WARRIOR]: { hp: [355, 250] },
      [AXE_THROWER]: { at: ["6,1", "5,2"] },
    },
    clips: {
      [CHIEFTAIN]: ["IdleActive", "Ability", "IdleWeak"],
      [SHAMAN]: ["KnockedOut", "KnockedOutIdle"],
      [WARRIOR]: ["DamagedUpgrade", "IdleWeak"],
      [AXE_THROWER]: ["Damaged", "Idle"],
    },
    sounds: [
      SELECT,
      PONDER,
      "sound/ORC_Cheiftain_Whirlwind.mp3",
      ORC_DAMAGE,
      ORC_DAMAGE,
      KO_PUNCH,
      "sound/ORC_Shaman_KO.mp3",
    ],
    flyouts: [`200 over ${SHAMAN}`, `105 over ${WARRIOR}`],
  }),
  koCount: [0, 1],
};

/**
 * The dragon, cast from 6,2, burns the row from there back three squares:
 * the witch at 6,2, the axe thrower now at 5,2, the warrior at 3,2, all
 * knocked out at once, the win on the last action point. The witch is
 * still falling as the ending starts.
 */
const DRAGON_WINS: Step = winning(
  {
    ...step(0, {
      units: {
        [WARRIOR]: { hp: [250, 0], knockedOut: true },
        [AXE_THROWER]: { hp: [450, 0], knockedOut: true },
        [WITCH]: { hp: [600, 0], knockedOut: true },
      },
      clips: {
        [WARRIOR]: ["KnockedOut", "KnockedOutIdle"],
        [AXE_THROWER]: ["KnockedOut", "KnockedOutIdle"],
        [WITCH]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        "sound/Game_FireBomb_Grab_Tile.mp3",
        "sound/JiangHu_Dragon_Deploy.mp3",
        ORC_DAMAGE,
        KO_PUNCH,
        "sound/ORC_Warrior_KO.mp3",
        ORC_DAMAGE,
        KO_PUNCH,
        "sound/ORC_AxeThrower_KO.mp3",
        ORC_DAMAGE,
        KO_PUNCH,
        "sound/DE-Heretic_Death.mp3",
      ],
      flyouts: [
        `250 over ${WARRIOR}`,
        `450 over ${AXE_THROWER}`,
        `600 over ${WITCH}`,
      ],
    }),
    koCount: [1, 4],
  },
  [SHADOW, POISONER, SWORD, CHIEFTAIN],
);

/** However it was won: the dragon spent, the dock empty, and a card on to the next challenge. */
async function endsInWin(board: Board): Promise<void> {
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge124",
    {
      [SHADOW]: "Cheer",
      [POISONER]: "Cheer",
      [SWORD]: "Cheer",
      [CHIEFTAIN]: "Cheer",
      [SHAMAN]: "KnockedOutIdle",
      [WARRIOR]: "KnockedOutIdle",
      [AXE_THROWER]: "KnockedOutIdle",
      [WITCH]: "KnockedOut",
    },
    NEXT_OR_BACK,
    nextBoard("challenge126", SHAOLIN),
  );
}

/** Plays a whole win, with the Shadow walking to `shadowTo` first. */
async function playsWin(board: Board, shadowTo: string): Promise<void> {
  await board.tapNote();
  deepEqual(
    await board.act(`${SHADOW} moves to ${shadowTo}`),
    moved(SHADOW, shadowTo, 4),
  );
  deepEqual(
    await board.act(`${SHADOW} attacks ${CHIEFTAIN}`),
    RAISES_CHIEFTAIN,
  );
  deepEqual(await board.act(`${CHIEFTAIN} moves to 4,2`), CHIEFTAIN_WALKS);
  deepEqual(await board.act(`${CHIEFTAIN} attacks ${SHAMAN}`), CHIEFTAIN_SPINS);
  deepEqual(await board.act("dragon at 6,2"), DRAGON_WINS);
  await endsInWin(board);
}

describe("challenge124 Finish Them", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge124",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(SHADOW, 1000, 1000, "IdleFull"),
          standing(POISONER, 650, 650, "IdleFull"),
          standing(SWORD, 800, 800, "IdleFull"),
          {
            ...standing(CHIEFTAIN, 0, 1000, "KnockedOutIdle"),
            knockedOut: true,
          },
          standing(SHAMAN, 200, 800, "IdleWeak"),
          standing(WARRIOR, 355, 800, "IdleWeak"),
          standing(AXE_THROWER, 450, 800, "Idle"),
          standing(WITCH, 600, 800, "Idle"),
        ]);
        deepEqual(board.game.rack, ["dragon", null, null, null, null, null]);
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
      },
      SHAOLIN_SOUNDS_MISSING,
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge124",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [SWORD, "1,0"],
            [POISONER, "2,4"],
            [SWORD, "0,0"],
            [SHADOW, "0,3"],
            [POISONER, "1,4"],
          ],
          "2,3",
        );
      },
      SHAOLIN_SOUNDS_MISSING,
    ));

  it("wins: the Shadow walks to 1,4 and raises the chieftain, who walks to 4,2 and spins, and the dragon burns the rest from 6,2", () =>
    withBoard(
      "challenge124",
      (board) => playsWin(board, "1,4"),
      SHAOLIN_SOUNDS_MISSING,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the Shadow walks to 2,3 instead", () =>
      withBoard(
        "challenge124",
        (board) => playsWin(board, "2,3"),
        SHAOLIN_SOUNDS_MISSING,
      ));
  });
});
