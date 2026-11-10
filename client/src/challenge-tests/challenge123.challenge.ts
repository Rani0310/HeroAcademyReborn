// Meet the Shaolin 7/7 - the division's last - "Thread the Needle": all five
// Shaolin, with two crystals of their own, against a soldier, a demoman, a
// medic, two heavies, a pyro and a second soldier already down on a Power
// square, and two crystals at 8% behind them; destroy both within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every challenge shares.
//
// Both wins are one line, differing only in which crystal goes first: the
// Poisoner knocks the demoman out, the Shadow raises him (its RaiseDead
// keeps the type of what it raises), he steps to the Speed square at 4,2,
// walks on to the far Power square, stomping the soldier there - which
// wins the action point back (re/README.md "The TF2 stomp's action point")
// - and his grenades, boosted against crystals (re/README.md "The assault
// boost"), break each crystal in one.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CONTINUE_ONLY,
  CRYSTAL_KILL,
  FIELD_LOOP,
  KO_PUNCH,
  PONDER,
  SELECT,
  SHAOLIN_SOUNDS_MISSING,
  STEPS,
  endsInVictory,
  goalNote,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const SHADOW = "sh-shadow@0,3";
const POISONER = "sh-poisoner@3,0";
const TAOIST = "sh-taoist@1,1";
const MONK = "sh-monk@4,0";
const SWORD = "sh-sword@0,2";
const CRYSTAL_TOP = "Crystal@8,0";
const CRYSTAL_BOTTOM = "Crystal@8,4";
const OWN_TOP = "Crystal@0,0";
const OWN_BOTTOM = "Crystal@0,4";
const NEAR_SOLDIER = "tf2a-soldier@2,2";
const DEMOMAN = "tf2a-demoman@3,3";
const HEAVY_NEAR = "tf2a-heavy@4,3";
const MEDIC = "tf2a-medic@5,1";
const HEAVY_FAR = "tf2a-heavy@5,2";
const PYRO = "tf2a-pyro@6,2";
const FAR_SOLDIER = "tf2a-soldier@8,2";
const TEAM = [SHADOW, POISONER, TAOIST, MONK, SWORD, OWN_TOP, OWN_BOTTOM];
const ENEMIES_LEFT = [NEAR_SOLDIER, HEAVY_NEAR, MEDIC, HEAVY_FAR, PYRO];
const GRENADE = "sound/TF2_Demoman_Attack_Main.mp3";
const CRYSTAL_BREAKS = "sound/Game_Crystal_Destroy.mp3";
const EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
/** The ending has the player's own two crystals cheer, which their puppet has no clip for - the same gap as expected.ts's CRYSTALS_CANT_CELEBRATE. */
const KNOWN_GAPS = [
  ...SHAOLIN_SOUNDS_MISSING,
  `${OWN_TOP} showed Cheer, which it has no clip for`,
  `${OWN_BOTTOM} showed Cheer, which it has no clip for`,
];

/** `step(ap, changes)`, `ko` units already knocked out. */
function after(ap: number, ko: number, changes: Partial<Step>): Step {
  return { ...step(ap, changes), koCount: [ko, ko] };
}

/** The Poisoner darts the demoman out from where it stands: 200 for the 200 he has. */
const DEMOMAN_FALLS: Step = {
  ...step(4, {
    units: { [DEMOMAN]: { hp: [200, 0], knockedOut: true } },
    clips: {
      [POISONER]: ["IdleActive", "Attack", "IdleFull"],
      [DEMOMAN]: ["KnockedOut", "KnockedOutIdle"],
    },
    sounds: [
      SELECT,
      PONDER,
      "sound/JiangHu_Poisoner_Attack_ranged.mp3",
      "sound/DWF_Damaged_01.mp3",
      KO_PUNCH,
      "sound/DWF_Gunner_KO.mp3",
    ],
    flyouts: [`200 over ${DEMOMAN}`],
  }),
  koCount: [0, 1],
};

/** The Shadow raises the demoman where he lies. The Step shows the old unit gone; the new one takes the same label. */
const RAISES_DEMOMAN: Step = after(3, 1, {
  units: { [DEMOMAN]: { removed: true } },
  clips: {
    [SHADOW]: ["IdleActive", "Ability", "IdleFull"],
    [DEMOMAN]: ["Revived", "IdleWeak"],
  },
  sounds: [
    SELECT,
    PONDER,
    "sound/Game_Revive.mp3",
    "sound/KO_Player_Stomp.mp3",
  ],
});

/** The raised demoman, weak, walks to the Speed square at 4,2, which rings out as he lands. */
const STEPS_TO_SPEED_SQUARE: Step = after(2, 1, {
  units: { [DEMOMAN]: { at: ["3,3", "4,2"] } },
  clips: { [DEMOMAN]: ["IdleActive", "Move", "IdleWeak"] },
  sounds: [SELECT, PONDER, STEPS, "sound/Game_Land_X.mp3"],
});

/**
 * Four squares on from the Speed square to the far Power square at 8,2,
 * stomping the soldier lying there: the walk costs its action point and
 * the stomp hands it back.
 */
const STOMPS_ONTO_POWER_SQUARE: Step = {
  ...after(1, 1, {
    units: {
      [DEMOMAN]: { at: ["4,2", "8,2"] },
      [FAR_SOLDIER]: { removed: true },
    },
    clips: { [DEMOMAN]: ["IdleActive", "Move", "IdleWeak"] },
    sounds: [
      SELECT,
      PONDER,
      STEPS,
      "sound/Game_Land_Sword.mp3",
      "sound/KO_Player_Stomp.mp3",
    ],
  }),
  ap: [2, 2],
};

/** The grenade that breaks the first crystal: 720 of its 720 - see the top of this file for what boosts it. */
function breaksFirst(crystal: string): Step {
  return {
    ...step(1, {
      units: { [crystal]: { hp: [720, 0], knockedOut: true } },
      clips: {
        [DEMOMAN]: ["IdleActive", "Attack", "IdleWeak"],
        [crystal]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [SELECT, PONDER, GRENADE, CRYSTAL_BREAKS, EXPLOSION],
      flyouts: [`720 over ${crystal}`],
    }),
    koCount: [1, 2],
  };
}

const DEFEATED: AnimName[] = ["Defeated"];

/** The grenade that breaks the second, and the win. */
function breaksSecond(crystal: string): Step {
  return winning(
    {
      ...step(0, {
        units: { [crystal]: { hp: [720, 0], knockedOut: true } },
        clips: {
          [DEMOMAN]: ["IdleActive", "Attack", "IdleWeak"],
          [crystal]: ["KnockedOut", "KnockedOutIdle"],
          ...Object.fromEntries(ENEMIES_LEFT.map((e) => [e, DEFEATED])),
        },
        sounds: [SELECT, PONDER, GRENADE, CRYSTAL_BREAKS, EXPLOSION],
        flyouts: [`720 over ${crystal}`],
      }),
      koCount: [2, 3],
    },
    [...TEAM, DEMOMAN],
    true,
  );
}

/** Plays a whole win, breaking `first` and then `second`. */
async function playsWin(
  board: Board,
  first: string,
  second: string,
): Promise<void> {
  await board.tapNote();
  deepEqual(await board.act(`${POISONER} attacks ${DEMOMAN}`), DEMOMAN_FALLS);
  deepEqual(await board.act(`${SHADOW} attacks ${DEMOMAN}`), RAISES_DEMOMAN);
  deepEqual(await board.act(`${DEMOMAN} moves to 4,2`), STEPS_TO_SPEED_SQUARE);
  deepEqual(
    await board.act(`${DEMOMAN} moves to 8,2`),
    STOMPS_ONTO_POWER_SQUARE,
  );
  deepEqual(await board.act(`${DEMOMAN} attacks ${first}`), breaksFirst(first));
  deepEqual(
    await board.act(`${DEMOMAN} attacks ${second}`),
    breaksSecond(second),
  );
  deepEqual(board.game.rack, ["weapon", null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge123",
    {
      ...Object.fromEntries(TEAM.map((u) => [u, "Cheer"])),
      ...Object.fromEntries(ENEMIES_LEFT.map((u) => [u, "Defeated"])),
      [DEMOMAN]: "Cheer",
      [first]: "KnockedOutIdle",
      [second]: "KnockedOut",
    },
    CONTINUE_ONLY,
    "leave",
  );
}

describe("challenge123 Thread the Needle", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge123",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote("Destroy all enemy crystals to win!"));
        deepEqual(board.units(), [
          standing(SHADOW, 1000, 1000, "IdleFull"),
          standing(POISONER, 650, 650, "IdleFull"),
          standing(TAOIST, 800, 800, "IdleFull"),
          standing(MONK, 1000, 1000, "IdleFull"),
          standing(SWORD, 800, 800, "IdleFull"),
          standing(NEAR_SOLDIER, 600, 800, "Idle"),
          standing(DEMOMAN, 200, 800, "IdleWeak"),
          standing(HEAVY_NEAR, 1100, 1100, "IdleFull"),
          standing(MEDIC, 400, 800, "IdleWeak"),
          standing(HEAVY_FAR, 1100, 1100, "IdleFull"),
          standing(PYRO, 200, 800, "IdleWeak"),
          {
            ...standing(FAR_SOLDIER, 0, 800, "KnockedOutIdle"),
            knockedOut: true,
          },
          standing(OWN_TOP, 9000, 9000, "IdleFull"),
          standing(OWN_BOTTOM, 9000, 9000, "IdleFull"),
          standing(CRYSTAL_TOP, 720, 9000, "IdleWeak"),
          standing(CRYSTAL_BOTTOM, 720, 9000, "IdleWeak"),
        ]);
        deepEqual(board.game.rack, ["weapon", null, null, null, null, null]);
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
      "challenge123",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [TAOIST, "1,0"],
            [SHADOW, "1,3"],
            [POISONER, "2,0"],
            [TAOIST, "0,1"],
            [POISONER, "2,1"],
          ],
          "1,0",
        );
      },
      SHAOLIN_SOUNDS_MISSING,
    ));

  it(`wins: the Poisoner knocks the demoman out, the Shadow raises him, he stomps across to the Power square and breaks ${CRYSTAL_TOP} then ${CRYSTAL_BOTTOM}`, () =>
    withBoard(
      "challenge123",
      (board) => playsWin(board, CRYSTAL_TOP, CRYSTAL_BOTTOM),
      KNOWN_GAPS,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it(`the same, but ${CRYSTAL_BOTTOM} goes first`, () =>
      withBoard(
        "challenge123",
        (board) => playsWin(board, CRYSTAL_BOTTOM, CRYSTAL_TOP),
        KNOWN_GAPS,
      ));
  });
});
