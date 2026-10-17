// Meet the Council 2/7, "Knight Fight": an archer, two wizards and two
// knights, with a weapon on the dock, against three wounded enemy knights;
// knock out all three within 5 AP. See harness.ts for how the board is
// played and what each Step records, and expected.ts for what every
// Council challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  TEAM_KILL,
  downed,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const ARCHER_ATTACK = "sound/Civ_Archer_Attack_Arrow.mp3";
const WIZARD_ATTACK = "sound/Civ_Wizard_Attack.mp3";
const KNIGHT_DEATH = "sound/Civ_Death_Knight_Element.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];
const PLAYERS = [
  "archer@2,2",
  "wizard@4,4",
  "wizard@4,0",
  "knight@5,1",
  "knight@5,3",
];

/** A knight struck, with its HP before and after. */
type Hit = [knight: string, from: number, to: number];

/**
 * `attacker` striking `hits`, in the order they're struck, each one's
 * number floating up as what it lost; then `impacts`, the sounds the hits
 * make - a damage sound each, a punch for each knockout, and a knight's
 * death cry a moment into its fall. The archer's arrows are physical (a
 * DamagedUpgrade flinch), the wizards' lightning magic. Every knight hit
 * here is left at or under half, so it settles into IdleWeak. A wizard
 * `held` from the move just before is still picked up: no pick-up clip
 * or sound.
 */
function strike(
  attacker: string,
  ap: number,
  koCount: [number, number],
  hits: Hit[],
  impacts: string[],
  held = false,
): Step {
  const archer = attacker.startsWith("archer");
  const units: Step["units"] = {};
  const clips: Step["clips"] = {
    [attacker]: held ? ["Attack", "IdleFull"] : ATTACKS,
  };
  for (const [knight, from, to] of hits) {
    units[knight] =
      to === 0 ? { hp: [from, to], knockedOut: true } : { hp: [from, to] };
    clips[knight] =
      to === 0
        ? FALLS
        : [archer ? "DamagedUpgrade" : "DamagedMagic", "IdleWeak"];
  }
  return {
    ...step(ap, {
      units,
      clips,
      sounds: [
        ...(held ? [] : [SELECT, PONDER]),
        archer ? ARCHER_ATTACK : WIZARD_ATTACK,
        ...impacts,
      ],
      flyouts: hits.map(([knight, from, to]) => `${from - to} over ${knight}`),
    }),
    koCount,
  };
}

/**
 * Tapping the weapon picks it up with its own sound; dropping it on
 * `wizard` plays the equip clip and sound. Its 1.5x makes a wizard's 200
 * Power 300.
 */
function equips(wizard: string, ap: number): Step {
  return step(ap, {
    clips: { [wizard]: ["UpgradeWeapon", "IdleFull"] },
    sounds: ["sound/Touch_Sword.mp3", "sound/Game_Equip_Sword.mp3"],
  });
}

// --- Steps more than one winning line plays, from the same position

/** The archer's opening arrow: 300 Power through the knight's 20% Defense. */
const ARCHER_OPENS = strike(
  "archer@2,2",
  4,
  [0, 0],
  [["knight@5,2", 650, 410]],
  [DAMAGE],
);

/**
 * An armed chain finishing all three after the arrow and one armed chain:
 * the weapon's 300 of magic, which the knights have no Resist against,
 * then 3/4 of the last at each hop - more than any has left. Three
 * knights going down keep the board busy long enough for the win sting
 * to be heard; two don't.
 */
const ARMED_CHAIN_FINISHES = winning(
  strike(
    "wizard@4,4",
    0,
    [0, 3],
    [
      ["knight@6,3", 300, 0],
      ["knight@5,2", 185, 0],
      ["knight@6,1", 130, 0],
    ],
    [
      DAMAGE,
      KO_PUNCH,
      DAMAGE,
      KO_PUNCH,
      DAMAGE,
      KO_PUNCH,
      KNIGHT_DEATH,
      KNIGHT_DEATH,
      KNIGHT_DEATH,
    ],
  ),
  PLAYERS,
  true,
);

/**
 * With no arrow first, the armed wizard's first chain, straight after its
 * move: 300, 225 and 170 (300 x 3/4 x 3/4 is 168.75 - a hit drops the
 * fraction, and HP changes go in steps of 5).
 */
const ARMED_FIRST_CHAIN = strike(
  "wizard@4,4",
  2,
  [0, 0],
  [
    ["knight@6,3", 600, 300],
    ["knight@5,2", 650, 425],
    ["knight@6,1", 300, 130],
  ],
  [DAMAGE, DAMAGE, DAMAGE],
  true,
);

/** And its second: two fall, knight@5,2 is left on 200. */
const ARMED_SECOND_CHAIN = strike(
  "wizard@4,4",
  1,
  [0, 2],
  [
    ["knight@6,3", 300, 0],
    ["knight@5,2", 425, 200],
    ["knight@6,1", 130, 0],
  ],
  [DAMAGE, KO_PUNCH, DAMAGE, DAMAGE, KO_PUNCH, KNIGHT_DEATH, KNIGHT_DEATH],
);

/**
 * Three unarmed chains from untouched knights, the first straight after
 * the wizard's move: 200, 150 and 110 a time (3/4 of 150 is 112.5, which
 * comes out at 110 the same way). Two fall to the third; knight@5,2 is
 * left on 200.
 */
const UNARMED_CHAINS: [Step, Step, Step] = [
  strike(
    "wizard@4,4",
    3,
    [0, 0],
    [
      ["knight@6,3", 600, 400],
      ["knight@5,2", 650, 500],
      ["knight@6,1", 300, 190],
    ],
    [DAMAGE, DAMAGE, DAMAGE],
    true,
  ),
  strike(
    "wizard@4,4",
    2,
    [0, 0],
    [
      ["knight@6,3", 400, 200],
      ["knight@5,2", 500, 350],
      ["knight@6,1", 190, 80],
    ],
    [DAMAGE, DAMAGE, DAMAGE],
  ),
  strike(
    "wizard@4,4",
    1,
    [0, 2],
    [
      ["knight@6,3", 200, 0],
      ["knight@5,2", 350, 200],
      ["knight@6,1", 80, 0],
    ],
    [DAMAGE, KO_PUNCH, DAMAGE, DAMAGE, KO_PUNCH, KNIGHT_DEATH, KNIGHT_DEATH],
  ),
];

/** The arrow's 240 finishing knight@5,2 on 200. */
const ARROW_FINISHES = winning(
  strike(
    "archer@2,2",
    0,
    [2, 3],
    [["knight@5,2", 200, 0]],
    [DAMAGE, KO_PUNCH, KNIGHT_DEATH],
  ),
  PLAYERS,
);

/** wizard@4,4 finishing knight@5,2 on 200 - armed or not, more than enough. */
const WIZARD_FINISHES = winning(
  strike(
    "wizard@4,4",
    0,
    [2, 3],
    [["knight@5,2", 200, 0]],
    [DAMAGE, KO_PUNCH, KNIGHT_DEATH],
  ),
  PLAYERS,
);

/**
 * The unarmed wizard aimed at knight@5,2 straight after its move: 200,
 * then one hop, to knight@6,1 - nearer the way the bolt was thrown than
 * knight@6,3, and nothing within a square of it after that.
 */
const FIRST_HIT_ON_5_2 = strike(
  "wizard@4,4",
  3,
  [0, 0],
  [
    ["knight@5,2", 650, 450],
    ["knight@6,1", 300, 150],
  ],
  [DAMAGE, DAMAGE],
  true,
);

/**
 * The other wizard, armed, aimed at knight@5,2 straight after its move:
 * 300, then one hop - to knight@6,3 this time, the way it was thrown.
 */
const OTHER_WIZARD_OPENS = strike(
  "wizard@4,0",
  2,
  [0, 0],
  [
    ["knight@5,2", 650, 350],
    ["knight@6,3", 600, 375],
  ],
  [DAMAGE, DAMAGE],
  true,
);

/**
 * However the board was won: the weapon is left on the dock if it went
 * unused, and every unit of the player's cheers over three fallen
 * knights, the `falling` ones still going down when it starts (see
 * downed()); the card goes on to Warrior Bash (080).
 */
async function endsInWin(
  board: Board,
  weaponUsed: boolean,
  falling: string[],
): Promise<void> {
  deepEqual(board.game.rack, [
    weaponUsed ? null : "weapon",
    null,
    null,
    null,
    null,
    null,
  ]);
  await endsInVictory(
    board,
    "challenge081",
    {
      "archer@2,2": "Cheer",
      "wizard@4,4": "Cheer",
      "wizard@4,0": "Cheer",
      "knight@5,1": "Cheer",
      "knight@5,3": "Cheer",
      ...downed(["knight@5,2", "knight@6,1", "knight@6,3"], falling),
    },
    NEXT_OR_BACK,
    nextBoard("challenge080"),
  );
}

describe("challenge081 Knight Fight", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge081", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("archer@2,2", 800, 800, "IdleFull"),
        standing("wizard@4,4", 800, 800, "IdleFull"),
        standing("wizard@4,0", 800, 800, "IdleFull"),
        standing("knight@5,1", 1000, 1000, "IdleFull"),
        standing("knight@5,3", 1000, 1000, "IdleFull"),
        // healthFraction 0.65, 0.3 and 0.6: IdleWeak at or below half.
        standing("knight@5,2", 650, 1000, "Idle"),
        standing("knight@6,1", 300, 1000, "IdleWeak"),
        standing("knight@6,3", 600, 1000, "Idle"),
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
    }));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard("challenge081", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["archer@2,2", "2,1"],
          ["wizard@4,0", "3,0"],
          ["knight@5,1", "4,1"],
          ["wizard@4,4", "3,4"],
          ["knight@5,3", "4,3"],
        ],
        "5,4",
      );
    }));

  it("wins: the archer softens one up, then an armed wizard's chain lightning takes all three", () =>
    withBoard("challenge081", async (board) => {
      await board.tapNote();
      deepEqual(await board.act("archer@2,2 attacks knight@5,2"), ARCHER_OPENS);
      deepEqual(
        await board.act("wizard@4,4 moves to 5,4"),
        moved("wizard@4,4", "5,4", 3),
      );
      deepEqual(
        await board.act("weapon on wizard@4,4"),
        equips("wizard@4,4", 2),
      );
      deepEqual(board.game.rack, [null, null, null, null, null, null]);
      // The weapon's 300 of magic, which the knights have no Resist
      // against, then 3/4 of the last at each hop, rounded to 5. The
      // equip put the wizard down, so it's picked up again.
      deepEqual(
        await board.act("wizard@4,4 attacks knight@6,3"),
        strike(
          "wizard@4,4",
          1,
          [0, 0],
          [
            ["knight@6,3", 600, 300],
            ["knight@5,2", 410, 185],
            ["knight@6,1", 300, 130],
          ],
          [DAMAGE, DAMAGE, DAMAGE],
        ),
      );
      deepEqual(
        await board.act("wizard@4,4 attacks knight@6,3"),
        ARMED_CHAIN_FINISHES,
      );
      await endsInWin(board, true, ["knight@5,2", "knight@6,1", "knight@6,3"]);
    }));

  // Every other way to win the search found (see the top of expected.ts).
  // Where the wizard steps to doesn't change what its chains do, so lines
  // that differ only in that are one test each.
  describe("other ways to win", () => {
    // The win test's five actions, the weapon on before the move: the
    // wizard is still picked up when it attacks.
    for (const square of ["4,3", "6,4"]) {
      it(`the arrow, the weapon, the wizard to ${square}, then two armed chains`, () =>
        withBoard("challenge081", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act("archer@2,2 attacks knight@5,2"),
            ARCHER_OPENS,
          );
          deepEqual(
            await board.act("weapon on wizard@4,4"),
            equips("wizard@4,4", 3),
          );
          deepEqual(
            await board.act(`wizard@4,4 moves to ${square}`),
            moved("wizard@4,4", square, 2),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            strike(
              "wizard@4,4",
              1,
              [0, 0],
              [
                ["knight@6,3", 600, 300],
                ["knight@5,2", 410, 185],
                ["knight@6,1", 300, 130],
              ],
              [DAMAGE, DAMAGE, DAMAGE],
              true,
            ),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            ARMED_CHAIN_FINISHES,
          );
          await endsInWin(board, true, [
            "knight@5,2",
            "knight@6,1",
            "knight@6,3",
          ]);
        }));
    }

    for (const square of ["5,4", "4,3", "6,4"]) {
      it(`the weapon, the wizard to ${square}, two armed chains, and the arrow last`, () =>
        withBoard("challenge081", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act("weapon on wizard@4,4"),
            equips("wizard@4,4", 4),
          );
          deepEqual(
            await board.act(`wizard@4,4 moves to ${square}`),
            moved("wizard@4,4", square, 3),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            ARMED_FIRST_CHAIN,
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            ARMED_SECOND_CHAIN,
          );
          deepEqual(
            await board.act("archer@2,2 attacks knight@5,2"),
            ARROW_FINISHES,
          );
          await endsInWin(board, true, ["knight@5,2"]);
        }));
    }

    // No weapon: the arrow, and three chain lightnings.
    for (const square of ["5,4", "4,3", "6,4"]) {
      it(`no weapon: the arrow, the wizard to ${square}, then three chains`, () =>
        withBoard("challenge081", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act("archer@2,2 attacks knight@5,2"),
            ARCHER_OPENS,
          );
          deepEqual(
            await board.act(`wizard@4,4 moves to ${square}`),
            moved("wizard@4,4", square, 3),
          );
          // 200, 150 and 110 a time, as in UNARMED_CHAINS - knight@5,2
          // starting on 410 here.
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            strike(
              "wizard@4,4",
              2,
              [0, 0],
              [
                ["knight@6,3", 600, 400],
                ["knight@5,2", 410, 260],
                ["knight@6,1", 300, 190],
              ],
              [DAMAGE, DAMAGE, DAMAGE],
              true,
            ),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            strike(
              "wizard@4,4",
              1,
              [0, 0],
              [
                ["knight@6,3", 400, 200],
                ["knight@5,2", 260, 110],
                ["knight@6,1", 190, 80],
              ],
              [DAMAGE, DAMAGE, DAMAGE],
            ),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            winning(
              strike(
                "wizard@4,4",
                0,
                [0, 3],
                [
                  ["knight@6,3", 200, 0],
                  ["knight@5,2", 110, 0],
                  ["knight@6,1", 80, 0],
                ],
                [
                  DAMAGE,
                  KO_PUNCH,
                  DAMAGE,
                  KO_PUNCH,
                  DAMAGE,
                  KO_PUNCH,
                  KNIGHT_DEATH,
                  KNIGHT_DEATH,
                  KNIGHT_DEATH,
                ],
              ),
              PLAYERS,
              true,
            ),
          );
          await endsInWin(board, false, [
            "knight@5,2",
            "knight@6,1",
            "knight@6,3",
          ]);
        }));
    }

    for (const square of ["5,4", "4,3", "6,4"]) {
      it(`no weapon: the wizard to ${square}, three chains, and the arrow last`, () =>
        withBoard("challenge081", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`wizard@4,4 moves to ${square}`),
            moved("wizard@4,4", square, 4),
          );
          for (const chain of UNARMED_CHAINS) {
            deepEqual(await board.act("wizard@4,4 attacks knight@6,3"), chain);
          }
          deepEqual(
            await board.act("archer@2,2 attacks knight@5,2"),
            ARROW_FINISHES,
          );
          await endsInWin(board, false, ["knight@5,2"]);
        }));
    }

    // No archer: the armed wizard hits knight@5,2 itself once.
    for (const square of ["5,4", "4,3"]) {
      it(`no archer: the weapon, the wizard to ${square}, a hit on knight@5,2, then two chains`, () =>
        withBoard("challenge081", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act("weapon on wizard@4,4"),
            equips("wizard@4,4", 4),
          );
          deepEqual(
            await board.act(`wizard@4,4 moves to ${square}`),
            moved("wizard@4,4", square, 3),
          );
          // 300, and one hop of 225 to knight@6,1 (see FIRST_HIT_ON_5_2).
          deepEqual(
            await board.act("wizard@4,4 attacks knight@5,2"),
            strike(
              "wizard@4,4",
              2,
              [0, 0],
              [
                ["knight@5,2", 650, 350],
                ["knight@6,1", 300, 75],
              ],
              [DAMAGE, DAMAGE],
              true,
            ),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            strike(
              "wizard@4,4",
              1,
              [0, 1],
              [
                ["knight@6,3", 600, 300],
                ["knight@5,2", 350, 125],
                ["knight@6,1", 75, 0],
              ],
              [DAMAGE, DAMAGE, DAMAGE, KO_PUNCH, KNIGHT_DEATH],
            ),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            winning(
              strike(
                "wizard@4,4",
                0,
                [1, 3],
                [
                  ["knight@6,3", 300, 0],
                  ["knight@5,2", 125, 0],
                ],
                [
                  DAMAGE,
                  KO_PUNCH,
                  DAMAGE,
                  KO_PUNCH,
                  KNIGHT_DEATH,
                  KNIGHT_DEATH,
                ],
              ),
              PLAYERS,
            ),
          );
          await endsInWin(board, true, ["knight@5,2", "knight@6,3"]);
        }));
    }

    for (const square of ["5,4", "4,3"]) {
      it(`no archer: the weapon, the wizard to ${square}, two chains, then a hit on knight@5,2`, () =>
        withBoard("challenge081", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act("weapon on wizard@4,4"),
            equips("wizard@4,4", 4),
          );
          deepEqual(
            await board.act(`wizard@4,4 moves to ${square}`),
            moved("wizard@4,4", square, 3),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            ARMED_FIRST_CHAIN,
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            ARMED_SECOND_CHAIN,
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@5,2"),
            WIZARD_FINISHES,
          );
          await endsInWin(board, true, ["knight@5,2"]);
        }));
    }

    for (const square of ["5,4", "4,3"]) {
      it(`no archer: the wizard to ${square}, a hit on knight@5,2, then the weapon and two chains`, () =>
        withBoard("challenge081", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`wizard@4,4 moves to ${square}`),
            moved("wizard@4,4", square, 4),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@5,2"),
            FIRST_HIT_ON_5_2,
          );
          deepEqual(
            await board.act("weapon on wizard@4,4"),
            equips("wizard@4,4", 2),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            strike(
              "wizard@4,4",
              1,
              [0, 1],
              [
                ["knight@6,3", 600, 300],
                ["knight@5,2", 450, 225],
                ["knight@6,1", 150, 0],
              ],
              [DAMAGE, DAMAGE, DAMAGE, KO_PUNCH, KNIGHT_DEATH],
            ),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            winning(
              strike(
                "wizard@4,4",
                0,
                [1, 3],
                [
                  ["knight@6,3", 300, 0],
                  ["knight@5,2", 225, 0],
                ],
                [
                  DAMAGE,
                  KO_PUNCH,
                  DAMAGE,
                  KO_PUNCH,
                  KNIGHT_DEATH,
                  KNIGHT_DEATH,
                ],
              ),
              PLAYERS,
            ),
          );
          await endsInWin(board, true, ["knight@5,2", "knight@6,3"]);
        }));
    }

    // Neither: the wizard alone, four attacks.
    for (const square of ["5,4", "4,3"]) {
      it(`neither: the wizard to ${square}, a hit on knight@5,2, then three chains`, () =>
        withBoard("challenge081", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`wizard@4,4 moves to ${square}`),
            moved("wizard@4,4", square, 4),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@5,2"),
            FIRST_HIT_ON_5_2,
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            strike(
              "wizard@4,4",
              2,
              [0, 0],
              [
                ["knight@6,3", 600, 400],
                ["knight@5,2", 450, 300],
                ["knight@6,1", 150, 40],
              ],
              [DAMAGE, DAMAGE, DAMAGE],
            ),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            strike(
              "wizard@4,4",
              1,
              [0, 1],
              [
                ["knight@6,3", 400, 200],
                ["knight@5,2", 300, 150],
                ["knight@6,1", 40, 0],
              ],
              [DAMAGE, DAMAGE, DAMAGE, KO_PUNCH, KNIGHT_DEATH],
            ),
          );
          deepEqual(
            await board.act("wizard@4,4 attacks knight@6,3"),
            winning(
              strike(
                "wizard@4,4",
                0,
                [1, 3],
                [
                  ["knight@6,3", 200, 0],
                  ["knight@5,2", 150, 0],
                ],
                [
                  DAMAGE,
                  KO_PUNCH,
                  DAMAGE,
                  KO_PUNCH,
                  KNIGHT_DEATH,
                  KNIGHT_DEATH,
                ],
              ),
              PLAYERS,
            ),
          );
          await endsInWin(board, false, ["knight@5,2", "knight@6,3"]);
        }));
    }

    for (const square of ["5,4", "4,3"]) {
      it(`neither: the wizard to ${square}, three chains, then a hit on knight@5,2`, () =>
        withBoard("challenge081", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`wizard@4,4 moves to ${square}`),
            moved("wizard@4,4", square, 4),
          );
          for (const chain of UNARMED_CHAINS) {
            deepEqual(await board.act("wizard@4,4 attacks knight@6,3"), chain);
          }
          deepEqual(
            await board.act("wizard@4,4 attacks knight@5,2"),
            WIZARD_FINISHES,
          );
          await endsInWin(board, false, ["knight@5,2"]);
        }));
    }

    // The other wizard, armed, alone.
    for (const square of ["5,0", "4,1"]) {
      it(`the other wizard, armed, to ${square}: two hits on knight@5,2, then one on knight@6,1`, () =>
        withBoard("challenge081", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act("weapon on wizard@4,0"),
            equips("wizard@4,0", 4),
          );
          deepEqual(
            await board.act(`wizard@4,0 moves to ${square}`),
            moved("wizard@4,0", square, 3),
          );
          deepEqual(
            await board.act("wizard@4,0 attacks knight@5,2"),
            OTHER_WIZARD_OPENS,
          );
          deepEqual(
            await board.act("wizard@4,0 attacks knight@5,2"),
            strike(
              "wizard@4,0",
              1,
              [0, 0],
              [
                ["knight@5,2", 350, 50],
                ["knight@6,3", 375, 150],
              ],
              [DAMAGE, DAMAGE],
            ),
          );
          // From knight@6,1 the bolt hops to knight@5,2, then on to
          // knight@6,3, a square from it.
          deepEqual(
            await board.act("wizard@4,0 attacks knight@6,1"),
            winning(
              strike(
                "wizard@4,0",
                0,
                [0, 3],
                [
                  ["knight@6,1", 300, 0],
                  ["knight@5,2", 50, 0],
                  ["knight@6,3", 150, 0],
                ],
                [
                  DAMAGE,
                  KO_PUNCH,
                  DAMAGE,
                  KO_PUNCH,
                  KNIGHT_DEATH,
                  DAMAGE,
                  KO_PUNCH,
                  KNIGHT_DEATH,
                  KNIGHT_DEATH,
                ],
              ),
              PLAYERS,
              true,
            ),
          );
          await endsInWin(board, true, [
            "knight@5,2",
            "knight@6,1",
            "knight@6,3",
          ]);
        }));
    }

    for (const square of ["5,0", "4,1"]) {
      it(`the other wizard, armed, to ${square}: hits on knight@5,2, knight@6,1, then knight@5,2 again`, () =>
        withBoard("challenge081", async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act("weapon on wizard@4,0"),
            equips("wizard@4,0", 4),
          );
          deepEqual(
            await board.act(`wizard@4,0 moves to ${square}`),
            moved("wizard@4,0", square, 3),
          );
          deepEqual(
            await board.act("wizard@4,0 attacks knight@5,2"),
            OTHER_WIZARD_OPENS,
          );
          // 300 takes knight@6,1; then 225 and 170 hop on.
          deepEqual(
            await board.act("wizard@4,0 attacks knight@6,1"),
            strike(
              "wizard@4,0",
              1,
              [0, 1],
              [
                ["knight@6,1", 300, 0],
                ["knight@5,2", 350, 125],
                ["knight@6,3", 375, 205],
              ],
              [DAMAGE, KO_PUNCH, DAMAGE, KNIGHT_DEATH, DAMAGE],
            ),
          );
          deepEqual(
            await board.act("wizard@4,0 attacks knight@5,2"),
            winning(
              strike(
                "wizard@4,0",
                0,
                [1, 3],
                [
                  ["knight@5,2", 125, 0],
                  ["knight@6,3", 205, 0],
                ],
                [
                  DAMAGE,
                  KO_PUNCH,
                  DAMAGE,
                  KO_PUNCH,
                  KNIGHT_DEATH,
                  KNIGHT_DEATH,
                ],
              ),
              PLAYERS,
            ),
          );
          await endsInWin(board, true, ["knight@5,2", "knight@6,3"]);
        }));
    }
  });
});
