// Meet the Shaolin 6/7, "The Runaround": all five Shaolin, the Shadow already
// knocked out, against a heavy and a medic at 10% and a scout, a pyro, a
// soldier and an engineer already down; stomp all six within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every challenge shares.
//
// Every win is one line, with only some actions in a different order
// (nothing about them changes). The Poisoner knocks out the heavy and the
// medic. The Taoist revives the Shadow, which raises the scout on your side
// - taking the scout's body counts as one of the six. The raised scout, a
// TF2 unit, wins back the action point of every walk onto a body
// (re/README.md "The TF2 stomp's action point"), so it can run the far
// side's four for one action point in all; the bamboo, dropped on the
// engineer in the far corner, is the sixth. Bamboo goes on any free square
// (re/README.md's bamboo notes), a body's included.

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
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const SHADOW = "sh-shadow@3,2";
const TAOIST = "sh-taoist@3,0";
const MONK = "sh-monk@4,4";
const POISONER = "sh-poisoner@5,3";
const SWORD = "sh-sword@2,3";
const SCOUT = "tf2a-scout@4,2";
const HEAVY = "tf2a-heavy@6,4";
const MEDIC = "tf2a-medic@7,2";
const PYRO = "tf2a-pyro@8,0";
const SOLDIER = "tf2a-soldier@7,4";
const ENGINEER = "tf2a-engineer@0,0";
const BAMBOO = "bamboo@0,0";
const DART = "sound/JiangHu_Poisoner_Attack_ranged.mp3";
const TF2_HIT = "sound/TF2_Damage_1.mp3";
const STOMP = "sound/KO_Player_Stomp.mp3";
const VANISH = "sound/KO_Player_Vanish.mp3";
/**
 * On this board's own account: the scout's KnockedOut clip names a sound
 * the data doesn't have, and the bamboo the last action drops can't cheer -
 * its puppet has no clip for it. The Shaolin sounds are every Shaolin
 * board's gap.
 */
const KNOWN_GAPS = [
  ...SHAOLIN_SOUNDS_MISSING,
  "missing: HeroAcademySteam/data/sound/TF2-Scout_Death.mp3",
  'console.warn: Sound "sound/TF2-Scout_Death.mp3" can\'t be played: 404',
  `${BAMBOO} showed Cheer, which it has no clip for`,
];

/** `step(ap, changes)`, with `ko` knockouts on the count. */
function after(ap: number, ko: number, changes: Partial<Step>): Step {
  return { ...step(ap, changes), koCount: [ko, ko] };
}

/** The Poisoner darts out a unit at 10% from where it stands. */
function dartsOut(target: string, hp: number, ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [target]: { hp: [hp, 0], knockedOut: true } },
      clips: {
        [POISONER]: ["IdleActive", "Attack", "IdleFull"],
        [target]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        DART,
        TF2_HIT,
        KO_PUNCH,
        "sound/ORC_Warrior_KO.mp3",
      ],
      flyouts: [`${hp} over ${target}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/**
 * The Taoist revives the Shadow, at 100 HP: heal Power x the RoleBonus x
 * hpMultiplier 0.25. A revive takes nothing off the knockout count: the
 * original's only counts up (re/README.md "onKO").
 */
const REVIVES_SHADOW: Step = {
  ...step(2, {
    units: { [SHADOW]: { hp: [0, 100], knockedOut: false } },
    clips: {
      [TAOIST]: ["IdleActive", "Ability", "IdleFull"],
      [SHADOW]: ["Revived", "IdleWeak"],
    },
    sounds: [
      SELECT,
      PONDER,
      "sound/Civ_Cleric_Heal.mp3",
      "sound/JiangHu_Revive.mp3",
      "sound/Game_Heal.mp3",
    ],
    flyouts: [`+100 over ${SHADOW}`],
  }),
  koCount: [2, 2],
};

/** The Shadow, weak now, raises the scout. The Step shows the old unit gone; the new one takes the same label. */
const RAISES_SCOUT: Step = after(1, 2, {
  units: { [SCOUT]: { removed: true } },
  clips: {
    [SHADOW]: ["IdleActive", "Ability", "IdleWeak"],
    [SCOUT]: ["Revived", "IdleWeak"],
  },
  sounds: [SELECT, PONDER, "sound/Game_Revive.mp3", STOMP],
});

/**
 * The raised scout walks onto a body: the walk costs its action point and
 * the stomp hands it back. A heavy's body vanishes first, a sound of its
 * own, where the others don't.
 */
function stomps(
  from: string,
  to: string,
  body: string,
  vanishes: boolean,
): Step {
  return {
    ...step(1, {
      units: {
        [SCOUT]: { at: [from, to] },
        [body]: { removed: true },
      },
      clips: {
        [SCOUT]: ["IdleActive", "Move", "IdleWeak"],
        ...(vanishes ? { [body]: ["Death"] } : {}),
      },
      sounds: [SELECT, PONDER, STEPS, ...(vanishes ? [VANISH] : []), STOMP],
    }),
    ap: [1, 1],
    koCount: [2, 2],
  };
}

/** The bamboo, dropped on the engineer's body in the far corner: the sixth stomp, the win, on the last action point. */
const BAMBOO_LANDS: Step = winning(
  {
    ...step(0, {
      units: {
        [BAMBOO]: { at: ["", "0,0"] },
        [ENGINEER]: { removed: true },
      },
      clips: { [BAMBOO]: ["Deploy"] },
      sounds: [
        "sound/JiangHu_Bamboo_Pickup.mp3",
        "sound/JiangHu_Bamboo_Deploy.mp3",
        STOMP,
      ],
    }),
    koCount: [2, 2],
  },
  [SHADOW, TAOIST, MONK, POISONER, SWORD, SCOUT, BAMBOO],
);

/** However it was won: every enemy gone, the dock empty, and a card on to the last challenge. */
async function endsInWin(board: Board): Promise<void> {
  deepEqual(board.game.rack, [null, null, null, null, null, null]);
  // The bamboo comes with the winning action, and the ending starts before
  // the harness has given it a name.
  const bamboo = board.game.game.units.find((u) => u.typeName === "bamboo")!;
  await endsInVictory(
    board,
    "challenge126",
    {
      [SHADOW]: "Cheer",
      [TAOIST]: "Cheer",
      [MONK]: "Cheer",
      [POISONER]: "Cheer",
      [SWORD]: "Cheer",
      [SCOUT]: "Cheer",
      [`bamboo#${bamboo.id}`]: "Deploy",
    },
    NEXT_OR_BACK,
    nextBoard("challenge123", SHAOLIN),
  );
}

describe("challenge126 The Runaround", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge126",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote("Stomp all enemy heroes to win!"));
        const down = (unit: string, maxHp: number) => ({
          ...standing(unit, 0, maxHp, "KnockedOutIdle"),
          knockedOut: true,
        });
        deepEqual(board.units(), [
          down(SHADOW, 1000),
          standing(TAOIST, 800, 800, "IdleFull"),
          standing(MONK, 1000, 1000, "IdleFull"),
          standing(POISONER, 650, 650, "IdleFull"),
          standing(SWORD, 800, 800, "IdleFull"),
          down(SCOUT, 650),
          standing(HEAVY, 110, 1100, "IdleWeak"),
          standing(MEDIC, 80, 800, "IdleWeak"),
          down(PYRO, 800),
          down(SOLDIER, 800),
          down(ENGINEER, 800),
        ]);
        deepEqual(board.game.rack, ["bamboo", null, null, null, null, null]);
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
      KNOWN_GAPS.slice(0, -1),
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge126",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [SWORD, "1,3"],
            [TAOIST, "2,0"],
            [MONK, "4,3"],
            [SWORD, "0,3"],
            [TAOIST, "1,0"],
          ],
          "2,1",
        );
      },
      KNOWN_GAPS.slice(0, -1),
    ));

  it("wins: the Poisoner knocks out the heavy and the medic, the Taoist revives the Shadow, which raises the scout, the scout stomps the far side, and bamboo lands on the engineer", () =>
    withBoard(
      "challenge126",
      async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act(`${POISONER} attacks ${HEAVY}`),
          dartsOut(HEAVY, 110, 4, 0),
        );
        deepEqual(
          await board.act(`${POISONER} attacks ${MEDIC}`),
          dartsOut(MEDIC, 80, 3, 1),
        );
        deepEqual(await board.act(`${TAOIST} heals ${SHADOW}`), REVIVES_SHADOW);
        deepEqual(await board.act(`${SHADOW} attacks ${SCOUT}`), RAISES_SCOUT);
        deepEqual(
          await board.act(`${SCOUT} moves to 6,4`),
          stomps("4,2", "6,4", HEAVY, true),
        );
        deepEqual(
          await board.act(`${SCOUT} moves to 7,4`),
          stomps("6,4", "7,4", SOLDIER, false),
        );
        deepEqual(
          await board.act(`${SCOUT} moves to 7,2`),
          stomps("7,4", "7,2", MEDIC, false),
        );
        deepEqual(
          await board.act(`${SCOUT} moves to 8,0`),
          stomps("7,2", "8,0", PYRO, false),
        );
        deepEqual(await board.act("bamboo at 0,0"), BAMBOO_LANDS);
        await endsInWin(board);
      },
      KNOWN_GAPS,
    ));
});
