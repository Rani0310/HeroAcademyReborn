// Meet the Dwarves 1/7, "Surprise Attack": two engineers and a crystal,
// with a gunner, a grenadier and a paladin on the dock, against three orc
// warriors guarding their crystal at 12.5%; destroy it within 5 AP. Two
// Assault Boost squares (VictoryDamageAdd) add to every hit the player's
// side lands on a crystal, and the engineer's PremiumBonus of 1.4 makes
// them worth 420 each to it, not 300 (re/README.md "Crystal squares and
// the engineer's PremiumBonus"). See harness.ts for how the board is
// played and what each Step records, and expected.ts for what every
// challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CRYSTAL_KILL,
  DWARVES,
  FIELD_LOOP,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const CRYSTAL_DAMAGE = "sound/Game_Crystal_Damage_1.mp3";
const CRYSTAL_DESTROY = "sound/Game_Crystal_Destroy.mp3";
// The ORC_Damage set's first variant (see DAMAGE in expected.ts).
const ORC_DAMAGE = "sound/ORC_Damaged_01.mp3";
const THROW = "sound/DWF_Grenadier_Attack_Throw_rev1.mp3";
const EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
/** Landing on an Assault Boost square, and on the Power square. */
const LANDS_ON_ASSAULT = "sound/Game_Land_X.mp3";
const LANDS_ON_POWER = "sound/Game_Land_Sword.mp3";

/** The ending sends the player's crystal Cheer, a clip its puppet doesn't have - the gap expected.ts's CRYSTALS_CANT_CELEBRATE lists for the Council's crystals. */
const CRYSTAL_CANT_CHEER = [
  "Crystal@1,2 showed Cheer, which it has no clip for",
];

const WARRIORS = ["warrior@6,1", "warrior@6,2", "warrior@6,3"];

/** An engineer's walk onto an Assault Boost square, which rings as it lands. `anotherHeld`: see moved(). */
function ontoAssaultSquare(
  engineer: string,
  to: string,
  ap: number,
  anotherHeld = false,
): Step {
  const walk = moved(engineer, to, ap, undefined, false, anotherHeld);
  return { ...walk, sounds: [...walk.sounds, LANDS_ON_ASSAULT] };
}

/** The engineers' two walks onto the Assault Boost squares, at 4,0 and 4,4. */
const ASSAULT_SQUARES: Record<string, string> = {
  "engineer@2,0": "4,0",
  "engineer@3,3": "4,4",
};

/** The grenadier off the dock onto the deploy square at 3,2: it comes on catching its bomb. */
function deploysGrenadier(ap: number): Step {
  return step(ap, {
    units: { "grenadier@3,2": { at: ["", "3,2"] } },
    clips: { "grenadier@3,2": ["Deploy", "IdleFull"] },
    sounds: [
      "sound/Game_Pickup_CharacterTile_Generic.mp3",
      "sound/Game_Place_CharacterTile.mp3",
      "sound/DWF_Grenadier_Bomb_Catch.mp3",
    ],
  });
}

/** The grenadier on to `to`, three tiles or two from the crystal: the Power square at 4,2 rings as it lands, 5,2 is plain. */
function grenadierTo(to: string, ap: number): Step {
  const walk = moved("grenadier@3,2", to, ap);
  return to === "4,2"
    ? { ...walk, sounds: [...walk.sounds, LANDS_ON_POWER] }
    : walk;
}

/**
 * The grenadier's lob at the crystal with `crystal` HP left: the crystal
 * takes `hit`, and the warriors around it half the lob's Power, as magic
 * their Defense doesn't stop - `splash` each, from `warriors` (6,1 and 6,3,
 * 6,2). Still held from its move the first time, so no pick-up.
 */
function lob(
  crystal: number,
  hit: number,
  splash: number,
  warriors: [number, number],
  ap: number,
  held: boolean,
): Step {
  const [weak, full] = warriors;
  return step(ap, {
    units: {
      "Crystal@7,2": { hp: [crystal, crystal - hit] },
      "warrior@6,1": { hp: [weak, weak - splash] },
      "warrior@6,2": { hp: [full, full - splash] },
      "warrior@6,3": { hp: [weak, weak - splash] },
    },
    clips: {
      "grenadier@3,2": [
        ...(held ? [] : ["IdleActive" as AnimName]),
        "Attack",
        "IdleFull",
      ],
      "Crystal@7,2": ["Damaged", "IdleWeak"],
      "warrior@6,1": ["DamagedMagic", "IdleWeak"],
      "warrior@6,2": ["DamagedMagic", "Idle"],
      "warrior@6,3": ["DamagedMagic", "IdleWeak"],
    },
    sounds: [
      ...(held ? [] : [SELECT, PONDER]),
      THROW,
      CRYSTAL_DAMAGE,
      ORC_DAMAGE,
      EXPLOSION,
    ],
    flyouts: [
      `${hit} over Crystal@7,2`,
      ...WARRIORS.map((w) => `${splash} over ${w}`),
    ],
  });
}

/** Everyone of the player's on the board when the grenadier wins, the crystal included. */
const GRENADIER_TEAM = [
  "engineer@3,3",
  "engineer@2,0",
  "Crystal@1,2",
  "grenadier@3,2",
];

/**
 * The lob that breaks the crystal's last `crystal`. The warriors, `splash`
 * each from `warriors`, are still flinching as the ending starts, so
 * they go straight from it to Defeated. The board is still busy 1.5s into
 * the ending - the crystal coming apart - so the step runs on past the
 * celebration's sting.
 */
function breaksCrystal(
  crystal: number,
  splash: number,
  warriors: [number, number],
  held: boolean,
): Step {
  const [weak, full] = warriors;
  return winning(
    {
      ...step(0, {
        units: {
          "Crystal@7,2": { hp: [crystal, 0], knockedOut: true },
          "warrior@6,1": { hp: [weak, weak - splash] },
          "warrior@6,2": { hp: [full, full - splash] },
          "warrior@6,3": { hp: [weak, weak - splash] },
        },
        clips: {
          "grenadier@3,2": [
            ...(held ? [] : ["IdleActive" as AnimName]),
            "Attack",
            "IdleFull",
          ],
          "Crystal@7,2": ["KnockedOut", "KnockedOutIdle"],
          ...Object.fromEntries(
            WARRIORS.map((w) => [w, ["DamagedMagic", "Defeated"]]),
          ),
        },
        sounds: [
          ...(held ? [] : [SELECT, PONDER]),
          THROW,
          CRYSTAL_DESTROY,
          ORC_DAMAGE,
          EXPLOSION,
        ],
        flyouts: [
          `${crystal} over Crystal@7,2`,
          ...WARRIORS.map((w) => `${splash} over ${w}`),
        ],
      }),
      koCount: [0, 1],
    },
    GRENADIER_TEAM,
    true,
  );
}

/**
 * However the board was won: the player's side cheering, the crystal still
 * coming apart as the ending starts, and the warriors as they were - still
 * flinching from the grenadier's last splash, or, when the engineer broke
 * it and the grenadier never came on, Defeated. A card on to Pick Me, Pick
 * Me! (021).
 */
async function endsInWin(board: Board, byGrenadier: boolean): Promise<void> {
  deepEqual(
    board.game.rack,
    byGrenadier
      ? ["gunner", null, "paladin", null, null, null]
      : ["gunner", "grenadier", "paladin", null, null, null],
  );
  await endsInVictory(
    board,
    "challenge023",
    {
      "engineer@3,3": "Cheer",
      "engineer@2,0": "Cheer",
      "Crystal@1,2": "Cheer",
      ...(byGrenadier ? { "grenadier@3,2": "Cheer" } : {}),
      "Crystal@7,2": "KnockedOut",
      ...Object.fromEntries(
        WARRIORS.map((w) => [w, byGrenadier ? "DamagedMagic" : "Defeated"]),
      ),
    },
    NEXT_OR_BACK,
    nextBoard("challenge021", DWARVES),
  );
}

describe("challenge023 Surprise Attack", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge023", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(CRYSTAL_KILL));
      deepEqual(board.units(), [
        standing("engineer@3,3", 800, 800, "IdleFull"),
        standing("engineer@2,0", 800, 800, "IdleFull"),
        standing("Crystal@1,2", 9000, 9000, "IdleFull"),
        // healthFraction="0.125" of its 9000.
        standing("Crystal@7,2", 1125, 9000, "IdleWeak"),
        standing("warrior@6,1", 400, 800, "IdleWeak"),
        standing("warrior@6,2", 800, 800, "IdleFull"),
        standing("warrior@6,3", 400, 800, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "gunner",
        "grenadier",
        "paladin",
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
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge023", async (board) => {
      await board.tapNote();
      // Clear of the premium squares, which would ring as a unit lands.
      await runsOutOfActionPoints(
        board,
        [
          ["engineer@3,3", "2,3"],
          ["engineer@2,0", "1,0"],
          ["engineer@3,3", "2,4"],
          ["engineer@2,0", "0,0"],
          ["engineer@2,0", "0,1"],
        ],
        "1,1",
      );
    }));

  it("wins: both engineers onto the Assault Boost squares, and the grenadier, on the Power square, breaks the crystal in one lob", () =>
    withBoard(
      "challenge023",
      async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("engineer@2,0 moves to 4,0"),
          ontoAssaultSquare("engineer@2,0", "4,0", 4),
        );
        deepEqual(
          await board.act("engineer@3,3 moves to 4,4"),
          ontoAssaultSquare("engineer@3,3", "4,4", 3, true),
        );
        deepEqual(await board.act("grenadier at 3,2"), deploysGrenadier(2));
        deepEqual(
          await board.act("grenadier@3,2 moves to 4,2"),
          grenadierTo("4,2", 1),
        );
        // 200 Power, +120 for the Power square (100 x its PremiumBonus of
        // 1.2), and 420 from each engineer: 1160, more than the crystal's
        // 1125. The warriors take half the 320, 160.
        deepEqual(
          await board.act("grenadier@3,2 attacks Crystal@7,2"),
          breaksCrystal(1125, 160, [400, 800], true),
        );
        await endsInWin(board, true);
      },
      CRYSTAL_CANT_CHEER,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    // One engineer on its square is 420 short: the grenadier lobs twice.
    for (const engineer of ["engineer@3,3", "engineer@2,0"]) {
      for (const to of ["4,2", "5,2"]) {
        // From the Power square 320 + 420 = 740; from 5,2 its plain 200 +
        // 420 = 620. Either way the crystal can't take two.
        const hit = to === "4,2" ? 740 : 620;
        const splash = to === "4,2" ? 160 : 100;
        it(`only ${engineer} onto its square, and the grenadier lobs twice from ${to}`, () =>
          withBoard(
            "challenge023",
            async (board) => {
              await board.tapNote();
              deepEqual(
                await board.act("grenadier at 3,2"),
                deploysGrenadier(4),
              );
              deepEqual(
                await board.act(
                  `${engineer} moves to ${ASSAULT_SQUARES[engineer]}`,
                ),
                ontoAssaultSquare(engineer, ASSAULT_SQUARES[engineer]!, 3),
              );
              deepEqual(
                await board.act(`grenadier@3,2 moves to ${to}`),
                grenadierTo(to, 2),
              );
              deepEqual(
                await board.act("grenadier@3,2 attacks Crystal@7,2"),
                lob(1125, hit, splash, [400, 800], 1, true),
              );
              deepEqual(
                await board.act("grenadier@3,2 attacks Crystal@7,2"),
                breaksCrystal(
                  1125 - hit,
                  splash,
                  [400 - splash, 800 - splash],
                  false,
                ),
              );
              await endsInWin(board, true);
            },
            CRYSTAL_CANT_CHEER,
          ));
      }
    }

    it("no grenadier: engineer@3,3 walks round to 7,3 and hits the crystal twice, with engineer@2,0 on its square", () =>
      withBoard(
        "challenge023",
        async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act("engineer@3,3 moves to 5,3"),
            moved("engineer@3,3", "5,3", 4),
          );
          deepEqual(
            await board.act("engineer@3,3 moves to 7,3"),
            moved("engineer@3,3", "7,3", 3, "5,3", true),
          );
          deepEqual(
            await board.act("engineer@2,0 moves to 4,0"),
            ontoAssaultSquare("engineer@2,0", "4,0", 2, true),
          );
          // 200 Power, which the crystal doesn't resist, and 420 from
          // engineer@2,0's square: 620.
          deepEqual(
            await board.act("engineer@3,3 attacks Crystal@7,2"),
            step(1, {
              units: { "Crystal@7,2": { hp: [1125, 505] } },
              clips: {
                "engineer@3,3": ["IdleActive", "Attack", "IdleFull"],
                "Crystal@7,2": ["Damaged", "IdleWeak"],
              },
              sounds: [
                SELECT,
                "sound/DWF_Engineer_Attack_Melee.mp3",
                CRYSTAL_DAMAGE,
              ],
              flyouts: ["620 over Crystal@7,2"],
            }),
          );
          // The warriors were never touched: they go straight to Defeated.
          deepEqual(
            await board.act("engineer@3,3 attacks Crystal@7,2"),
            winning(
              {
                ...step(0, {
                  units: { "Crystal@7,2": { hp: [505, 0], knockedOut: true } },
                  clips: {
                    "engineer@3,3": ["IdleActive", "Attack", "IdleFull"],
                    "Crystal@7,2": ["KnockedOut", "KnockedOutIdle"],
                    ...Object.fromEntries(
                      WARRIORS.map((w) => [w, ["Defeated"]]),
                    ),
                  },
                  sounds: [
                    SELECT,
                    PONDER,
                    "sound/DWF_Engineer_Attack_Melee.mp3",
                    CRYSTAL_DESTROY,
                  ],
                  flyouts: ["505 over Crystal@7,2"],
                }),
                koCount: [0, 1],
              },
              ["engineer@3,3", "engineer@2,0", "Crystal@1,2"],
              true,
            ),
          );
          await endsInWin(board, false);
        },
        CRYSTAL_CANT_CHEER,
      ));
  });
});
