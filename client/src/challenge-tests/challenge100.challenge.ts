// Meet Team Fortress 1/7, "It Takes Two": a medic and an engineer, with a
// soldier and another engineer on the dock, against one knight at 62.5% on
// a Resist square; knock it out within 5 AP. See harness.ts for how the
// board is played and what each Step records, and expected.ts for what
// every challenge shares.
//
// Every win puts the soldier on the deploy square and has the engineer
// upgrade its weapon (re/README.md "The TF2 engineer's upgrade"). Then
// either the medic links to it as well (re/README.md "The TF2 medic's
// link") and one rocket from the Power square does it, or it walks to 3,2
// and shoots twice.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import {
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  TF2,
  TF2_SOUNDS_MISSING,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const MEDIC = "tf2a-medic@0,1";
const ENGINEER = "tf2a-engineer@0,3";
const KNIGHT = "knight@5,2";
const SOLDIER = "tf2a-soldier@1,2";
const ROCKET_FIRED = "sound/DWF_Bazooka_Fire.mp3";
const ROCKET_BURSTS = "sound/DWF_Bazooka_Explosion.mp3";
const KNIGHT_FALLS = "sound/Civ_Death_Knight_Element.mp3";
/** The Power square's sound, as a unit lands on it. */
const ON_POWER = "sound/Game_Land_Sword.mp3";

/** The soldier off the dock onto the deploy square. */
const DEPLOY: Step = step(4, {
  units: { [SOLDIER]: { at: ["", "1,2"] } },
  clips: { [SOLDIER]: ["Deploy", "IdleFull"] },
  sounds: [
    "sound/Game_Pickup_CharacterTile_Generic.mp3",
    "sound/TF2_Deploy_Soldier.mp3",
  ],
});

/**
 * The engineer's heal is his upgrade: tf2-gun, Power x1.3. It restores
 * nothing, so no number comes up; the soldier plays its UpgradeWeapon at
 * once.
 */
function upgrades(ap: number): Step {
  return step(ap, {
    clips: {
      [ENGINEER]: ["IdleActive", "Ability", "IdleFull"],
      [SOLDIER]: ["UpgradeWeapon", "IdleFull"],
    },
    sounds: [
      SELECT,
      PONDER,
      "sound/TF2_Engineer_Build.mp3",
      "sound/TF2_WeaponUpgrade.mp3",
    ],
  });
}

/**
 * The medic's heal on an ally at full health links to it instead: the
 * ubercharge, Power x1.5, and nothing healed. The soldier plays the
 * buff's UpgradeScroll.
 */
function links(ap: number): Step {
  return step(ap, {
    clips: {
      [MEDIC]: ["IdleActive", "Ability", "IdleFull"],
      [SOLDIER]: ["UpgradeScroll", "IdleFull"],
    },
    sounds: [
      SELECT,
      PONDER,
      "sound/TF2_Ubercharge.mp3",
      "sound/TF2_Medic_Heal.mp3",
    ],
  });
}

/** The soldier from the deploy square to `to`, a premium square: its sound as it lands. */
function walks(to: string, ap: number, landing: string): Step {
  const plain = moved(SOLDIER, to, ap);
  return { ...plain, sounds: [...plain.sounds, landing] };
}

/** However the board was won: the second engineer left on the dock, the three cheering over the knight, and a card on to Choo Choo (108). */
async function endsInWin(board: Board): Promise<void> {
  deepEqual(board.game.rack, [null, "tf2a-engineer", null, null, null, null]);
  await endsInVictory(
    board,
    "challenge100",
    {
      [MEDIC]: "Cheer",
      [ENGINEER]: "Cheer",
      [KNIGHT]: "KnockedOutIdle",
      [SOLDIER]: "Cheer",
    },
    NEXT_OR_BACK,
    nextBoard("challenge108", TF2),
  );
}

describe("challenge100 It Takes Two", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge100",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote("Knock out the enemy knight to win!"));
        deepEqual(board.units(), [
          standing(MEDIC, 800, 800, "IdleFull"),
          standing(ENGINEER, 800, 800, "IdleFull"),
          // healthFraction="0.625": above half health, so plain Idle.
          standing(KNIGHT, 625, 1000, "Idle"),
        ]);
        deepEqual(board.game.rack, [
          "tf2a-soldier",
          "tf2a-engineer",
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
        // The script's win condition isn't armed until the note goes.
        equal(board.game.engine.activeSection, null);

        const tapped = await board.tapNote();
        equal(tapped.note, null);
        deepEqual(tapped.sounds, []);
        equal(board.game.engine.activeSection, "GoWin");
      },
      TF2_SOUNDS_MISSING,
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge100",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [MEDIC, "1,1"],
            [MEDIC, "1,0"],
            [ENGINEER, "1,3"],
            [ENGINEER, "1,4"],
            [ENGINEER, "0,4"],
          ],
          "2,4",
        );
      },
      TF2_SOUNDS_MISSING,
    ));

  it("wins: the soldier, deployed, linked and upgraded, one-shots the knight from the Power square", () =>
    withBoard(
      "challenge100",
      async (board) => {
        await board.tapNote();
        deepEqual(await board.act("tf2a-soldier at 1,2"), DEPLOY);
        deepEqual(await board.act(`${MEDIC} heals ${SOLDIER}`), links(3));
        deepEqual(await board.act(`${ENGINEER} heals ${SOLDIER}`), upgrades(2));
        // 2,2 is three squares from the medic, as far as the link
        // reaches (Manhattan): any further and it would end.
        deepEqual(
          await board.act(`${SOLDIER} moves to 2,2`),
          walks("2,2", 1, ON_POWER),
        );
        // 300 Power, +100 on the Power square, x1.5 and x1.3: 780, a big
        // attack (over 1.6 x 300) - Crocket! The rocket is magic, and the
        // knight's Resist square takes 20% off it: 624, which rounds to
        // the 625 it has left. Its knockback still sends the body back a
        // square, to 6,2.
        deepEqual(
          await board.act(`${SOLDIER} attacks ${KNIGHT}`),
          winning(
            {
              ...step(0, {
                units: {
                  [KNIGHT]: {
                    hp: [625, 0],
                    knockedOut: true,
                    at: ["5,2", "6,2"],
                  },
                },
                clips: {
                  [SOLDIER]: ["IdleActive", "AttackBig", "IdleFull"],
                  [KNIGHT]: ["KnockedOut", "KnockedOutIdle"],
                },
                sounds: [
                  SELECT,
                  PONDER,
                  ROCKET_BURSTS,
                  "sound/TF2_Soldier_BigAttack.mp3",
                  DAMAGE,
                  KO_PUNCH,
                  ROCKET_BURSTS,
                  KNIGHT_FALLS,
                ],
                flyouts: [`625 over ${KNIGHT}`],
                banners: [`Crocket! over ${SOLDIER}`],
              }),
              koCount: [0, 1],
            },
            [MEDIC, ENGINEER, SOLDIER],
          ),
        );
        await endsInWin(board);
      },
      TF2_SOUNDS_MISSING,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  // The win test's link and upgrade can come in either order.
  describe("other ways to win", () => {
    it("the soldier, deployed and upgraded, walks to 3,2 and shoots the knight twice", () =>
      withBoard(
        "challenge100",
        async (board) => {
          await board.tapNote();
          deepEqual(await board.act("tf2a-soldier at 1,2"), DEPLOY);
          deepEqual(
            await board.act(`${ENGINEER} heals ${SOLDIER}`),
            upgrades(3),
          );
          deepEqual(
            await board.act(`${SOLDIER} moves to 3,2`),
            walks("3,2", 2, "sound/Tile_Resist_Magic.mp3"),
          );
          // 300 x 1.3 = 390, less the Resist square's 20%: 312, rounded
          // to 310. The knight flinches with DamagedMagic and, below half
          // health now, rests IdleWeak. The knockback puts it on the Power
          // square at 6,2 - off its Resist square, and still three
          // squares away, in reach.
          deepEqual(
            await board.act(`${SOLDIER} attacks ${KNIGHT}`),
            step(1, {
              units: { [KNIGHT]: { hp: [625, 315], at: ["5,2", "6,2"] } },
              clips: {
                [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
                [KNIGHT]: ["DamagedMagic", "IdleWeak"],
              },
              sounds: [
                SELECT,
                PONDER,
                ROCKET_FIRED,
                "sound/TF2_Soldier_Fire_Main.mp3",
                DAMAGE,
                ON_POWER,
                ROCKET_BURSTS,
              ],
              flyouts: [`310 over ${KNIGHT}`],
            }),
          );
          // The full 390 there, more than its 315 left; the body goes back
          // another square.
          deepEqual(
            await board.act(`${SOLDIER} attacks ${KNIGHT}`),
            winning(
              {
                ...step(0, {
                  units: {
                    [KNIGHT]: {
                      hp: [315, 0],
                      knockedOut: true,
                      at: ["6,2", "7,2"],
                    },
                  },
                  clips: {
                    [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
                    [KNIGHT]: ["KnockedOut", "KnockedOutIdle"],
                  },
                  sounds: [
                    SELECT,
                    PONDER,
                    ROCKET_FIRED,
                    "sound/TF2_Soldier_Fire_Main.mp3",
                    DAMAGE,
                    KO_PUNCH,
                    ROCKET_BURSTS,
                    KNIGHT_FALLS,
                  ],
                  flyouts: [`315 over ${KNIGHT}`],
                }),
                koCount: [0, 1],
              },
              [MEDIC, ENGINEER, SOLDIER],
            ),
          );
          await endsInWin(board);
        },
        TF2_SOUNDS_MISSING,
      ));
  });
});
