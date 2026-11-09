// Meet the Shaolin 4/7, "Shields are Down!": a Windblade, a Taoist and a
// Poisoner against a paladin in armor and a resist helm and a grenadier and
// a bazooka at 35%, each behind a shield; knock out all three within 5 AP.
// See harness.ts for how the board is played and what each Step records,
// and expected.ts for what every challenge shares.
//
// The Windblade's blow splits to both the others off the paladin (re/README.md
// "Chain lightning targeting"), so every win opens the same: her first slash
// breaks all three shields and nothing else. The combo potion then makes her
// next slash big (re/README.md "The combo potion"), and its forks are enough
// to knock the grenadier and the bazooka out with it. The lines differ in
// who else hits the paladin, and whether her slash finishes it or leaves it
// for the Taoist.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  SHAOLIN,
  SHAOLIN_SOUNDS_MISSING,
  TEAM_KILL,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const SWORD = "sh-sword@3,2";
const TAOIST = "sh-taoist@4,3";
const POISONER = "sh-poisoner@4,0";
const PALADIN = "paladin@5,2";
const GRENADIER = "grenadier@6,3";
const BAZOOKA = "bazooka@6,1";
const TEAM = [SWORD, TAOIST, POISONER];
/** The Dwarves' hit sound: their DWF damage set, not the Council's. */
const DAMAGE = "sound/DWF_Damaged_01.mp3";
const DART = "sound/JiangHu_Poisoner_Attack_ranged.mp3";
const PLAGUE = "sound/JiangHu_Poisoner_CloseAttack.mp3";
const TAOIST_STRIKES = "sound/JiangHu_Taoist_Attack.mp3";
const SLASH = "sound/JiangHu_SwordGirl_BigAttack.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];

/** `step(ap, changes)`, `ko` units already knocked out. */
function after(ap: number, ko: number, changes: Partial<Step>): Step {
  return { ...step(ap, changes), koCount: [ko, ko] };
}

/** Her first slash: the chain catches the two behind the paladin, and all three shields shatter. Nothing's hurt. */
const SHIELDS_BREAK = step(4, {
  clips: { [SWORD]: ["IdleActive", "Attack", "IdleFull"] },
  sounds: [
    SELECT,
    PONDER,
    "sound/JiangHu_SwordGirl_Ranged.mp3",
    "sound/DWF_Engineer_Shield_Shatter.mp3",
    "sound/DWF_Engineer_Shield_Shatter.mp3",
    "sound/DWF_Engineer_Shield_Shatter.mp3",
  ],
});

/** An ordinary magic hit on the paladin, by the Poisoner or the Taoist: to `to`, resting `rests`. */
function magicHit(
  unit: string,
  sound: string,
  ap: number,
  from: number,
  to: number,
  rests: AnimName,
  big: { swing: AnimName; banner: string } | null = null,
): Step {
  return after(ap, 0, {
    units: { [PALADIN]: { hp: [from, to] } },
    clips: {
      [unit]: ["IdleActive", big?.swing ?? "Attack", "IdleFull"],
      [PALADIN]: [big ? "DamagedMagicBig" : "DamagedMagic", rests],
    },
    sounds: [SELECT, PONDER, sound, DAMAGE],
    flyouts: [`${from - to} over ${PALADIN}`],
    banners: big ? [`${big.banner} over ${unit}`] : [],
  });
}

const PLAGUE_DART = { swing: "AttackBig" as AnimName, banner: "Plague Dart!" };
const TAOPIST = { swing: "AttackBig" as AnimName, banner: "TaoPIST!" };

/** The potion used on the Windblade: for her next attack, and it heals nothing she hasn't lost. */
function potion(ap: number, ko: number): Step {
  return after(ap, ko, {
    sounds: ["sound/Touch_Potion.mp3", "sound/JiangHu_Heal.mp3"],
  });
}

/**
 * The potioned slash that wins: big, from `hp` on the paladin, knocking
 * everyone out at once: three KO punches, but only two damage sounds, since
 * two of the three hits land too close together to each play one.
 */
function slashWins(hp: number): Step {
  return winning(
    {
      ...step(0, {
        units: {
          [PALADIN]: { hp: [hp, 0], knockedOut: true },
          [GRENADIER]: { hp: [280, 0], knockedOut: true },
          [BAZOOKA]: { hp: [225, 0], knockedOut: true },
        },
        clips: {
          [SWORD]: ["IdleActive", "AttackBig", "IdleFull"],
          [PALADIN]: FALLS,
          [GRENADIER]: FALLS,
          [BAZOOKA]: FALLS,
        },
        sounds: [
          SELECT,
          PONDER,
          SLASH,
          DAMAGE,
          KO_PUNCH,
          DAMAGE,
          KO_PUNCH,
          KO_PUNCH,
        ],
        flyouts: [
          `${hp} over ${PALADIN}`,
          `280 over ${GRENADIER}`,
          `225 over ${BAZOOKA}`,
        ],
        banners: [`Crescent Slash! over ${SWORD}`],
      }),
      koCount: [0, 3],
    },
    TEAM,
  );
}

/** The potioned slash that doesn't quite finish the paladin, but knocks out the other two. */
function slashLeaves(
  ap: number,
  from: number,
  to: number,
  damagedClip: AnimName,
  rests: AnimName,
): Step {
  return {
    ...step(ap, {
      units: {
        [PALADIN]: { hp: [from, to] },
        [GRENADIER]: { hp: [280, 0], knockedOut: true },
        [BAZOOKA]: { hp: [225, 0], knockedOut: true },
      },
      clips: {
        [SWORD]: ["IdleActive", "AttackBig", "IdleFull"],
        [PALADIN]: [damagedClip, rests],
        [GRENADIER]: FALLS,
        [BAZOOKA]: FALLS,
      },
      sounds: [SELECT, PONDER, SLASH, DAMAGE, DAMAGE, KO_PUNCH, KO_PUNCH],
      flyouts: [
        `${from - to} over ${PALADIN}`,
        `280 over ${GRENADIER}`,
        `225 over ${BAZOOKA}`,
      ],
      banners: [`Crescent Slash! over ${SWORD}`],
    }),
    koCount: [0, 2],
  };
}

/** The Taoist's last blow on what's left of the paladin, with the other two already down. */
function taoistFinishes(hp: number): Step {
  return winning(
    {
      ...step(0, {
        units: { [PALADIN]: { hp: [hp, 0], knockedOut: true } },
        clips: {
          [TAOIST]: ["IdleActive", "AttackBig", "IdleFull"],
          [PALADIN]: FALLS,
        },
        sounds: [SELECT, PONDER, TAOIST_STRIKES, DAMAGE, KO_PUNCH],
        flyouts: [`${hp} over ${PALADIN}`],
        banners: [`TaoPIST! over ${TAOIST}`],
      }),
      koCount: [2, 3],
    },
    TEAM,
  );
}

/** However it was won: everyone down, the potion used, the weapon still on the dock, and a card on to the next challenge. */
async function endsInWin(board: Board): Promise<void> {
  deepEqual(board.game.rack, ["weapon", null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge122",
    {
      [SWORD]: "Cheer",
      [TAOIST]: "Cheer",
      [POISONER]: "Cheer",
      [PALADIN]: "KnockedOutIdle",
      [GRENADIER]: "KnockedOutIdle",
      [BAZOOKA]: "KnockedOutIdle",
    },
    NEXT_OR_BACK,
    nextBoard("challenge124", SHAOLIN),
  );
}

describe("challenge122 Shields are Down!", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge122",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(SWORD, 800, 800, "IdleFull"),
          standing(TAOIST, 800, 800, "IdleFull"),
          standing(POISONER, 650, 650, "IdleFull"),
          standing(PALADIN, 1080, 1080, "IdleFull"),
          standing(GRENADIER, 280, 800, "IdleWeak"),
          standing(BAZOOKA, 225, 650, "IdleWeak"),
        ]);
        deepEqual(board.game.rack, [
          "weapon",
          "comboPotion",
          null,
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
      },
      SHAOLIN_SOUNDS_MISSING,
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge122",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [SWORD, "2,2"],
            [TAOIST, "3,3"],
            [POISONER, "3,0"],
            [SWORD, "1,2"],
            [POISONER, "2,0"],
          ],
          "3,1",
        );
      },
      SHAOLIN_SOUNDS_MISSING,
    ));

  it("wins: the Windblade breaks the shields, the Poisoner darts the paladin twice, and the potioned Windblade finishes all three", () =>
    withBoard(
      "challenge122",
      async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act(`${SWORD} attacks ${PALADIN}`),
          SHIELDS_BREAK,
        );
        deepEqual(
          await board.act(`${POISONER} attacks ${PALADIN}`),
          magicHit(POISONER, DART, 3, 1080, 940, "Idle"),
        );
        deepEqual(
          await board.act(`${POISONER} attacks ${PALADIN}`),
          magicHit(POISONER, DART, 2, 940, 700, "Idle"),
        );
        deepEqual(await board.act(`comboPotion on ${SWORD}`), potion(1, 0));
        deepEqual(
          await board.act(`${SWORD} attacks ${PALADIN}`),
          slashWins(700),
        );
        await endsInWin(board);
      },
      SHAOLIN_SOUNDS_MISSING,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the Poisoner then the Taoist hit the paladin, and the potioned Windblade finishes all three", () =>
      withBoard(
        "challenge122",
        async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`${SWORD} attacks ${PALADIN}`),
            SHIELDS_BREAK,
          );
          deepEqual(
            await board.act(`${POISONER} attacks ${PALADIN}`),
            magicHit(POISONER, DART, 3, 1080, 940, "Idle"),
          );
          deepEqual(
            await board.act(`${TAOIST} attacks ${PALADIN}`),
            magicHit(TAOIST, TAOIST_STRIKES, 2, 940, 460, "IdleWeak", TAOPIST),
          );
          deepEqual(await board.act(`comboPotion on ${SWORD}`), potion(1, 0));
          deepEqual(
            await board.act(`${SWORD} attacks ${PALADIN}`),
            slashWins(460),
          );
          await endsInWin(board);
        },
        SHAOLIN_SOUNDS_MISSING,
      ));

    it("the Taoist then the Poisoner hit the paladin, and the potioned Windblade finishes all three", () =>
      withBoard(
        "challenge122",
        async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`${SWORD} attacks ${PALADIN}`),
            SHIELDS_BREAK,
          );
          deepEqual(
            await board.act(`${TAOIST} attacks ${PALADIN}`),
            magicHit(TAOIST, TAOIST_STRIKES, 3, 1080, 940, "Idle"),
          );
          deepEqual(
            await board.act(`${POISONER} attacks ${PALADIN}`),
            magicHit(POISONER, PLAGUE, 2, 940, 660, "Idle", PLAGUE_DART),
          );
          deepEqual(await board.act(`comboPotion on ${SWORD}`), potion(1, 0));
          deepEqual(
            await board.act(`${SWORD} attacks ${PALADIN}`),
            slashWins(660),
          );
          await endsInWin(board);
        },
        SHAOLIN_SOUNDS_MISSING,
      ));

    it("the Poisoner hits the paladin, the potioned Windblade downs the other two, and the Taoist finishes it", () =>
      withBoard(
        "challenge122",
        async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`${SWORD} attacks ${PALADIN}`),
            SHIELDS_BREAK,
          );
          deepEqual(
            await board.act(`${POISONER} attacks ${PALADIN}`),
            magicHit(POISONER, DART, 3, 1080, 940, "Idle"),
          );
          deepEqual(await board.act(`comboPotion on ${SWORD}`), potion(2, 0));
          deepEqual(
            await board.act(`${SWORD} attacks ${PALADIN}`),
            slashLeaves(1, 940, 220, "Damaged", "IdleWeak"),
          );
          deepEqual(
            await board.act(`${TAOIST} attacks ${PALADIN}`),
            taoistFinishes(220),
          );
          await endsInWin(board);
        },
        SHAOLIN_SOUNDS_MISSING,
      ));

    it("the potioned Windblade downs the other two first, then the Poisoner and the Taoist finish the paladin", () =>
      withBoard(
        "challenge122",
        async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`${SWORD} attacks ${PALADIN}`),
            SHIELDS_BREAK,
          );
          deepEqual(await board.act(`comboPotion on ${SWORD}`), potion(3, 0));
          deepEqual(
            await board.act(`${SWORD} attacks ${PALADIN}`),
            slashLeaves(2, 1080, 800, "DamagedUpgrade", "Idle"),
          );
          deepEqual(await board.act(`${POISONER} attacks ${PALADIN}`), {
            ...magicHit(POISONER, PLAGUE, 1, 800, 520, "IdleWeak", PLAGUE_DART),
            koCount: [2, 2],
          });
          deepEqual(
            await board.act(`${TAOIST} attacks ${PALADIN}`),
            taoistFinishes(520),
          );
          await endsInWin(board);
        },
        SHAOLIN_SOUNDS_MISSING,
      ));
  });
});
