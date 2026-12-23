// Meet the Council 7/7 - the division's last - "Cluster Bomb": an archer,
// a wizard, three knights and a crystal, with an inferno, a scroll and a
// weapon on the dock, against a void monk, two phantoms, an impaler, a
// necromancer and their crystal; knock out all five within 5 AP. See
// harness.ts for how the board is played and what each Step records, and
// expected.ts for what every Council challenge shares.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CONTINUE_ONLY,
  CRYSTALS_CANT_CELEBRATE,
  DAMAGE,
  FIELD_LOOP,
  INFERNO_CAST,
  INFERNO_PICKED_UP,
  KO_PUNCH,
  PONDER,
  SCROLL_PICKED_UP,
  SCROLL_USED,
  SELECT,
  TEAM_KILL,
  WIN_THEME,
  downed,
  endsInVictory,
  goalNote,
  runsOutOfActionPoints,
  standing,
  step,
} from "./expected.js";

const ARCHER_ATTACK = "sound/Civ_Archer_Attack_Arrow.mp3";
const KNIGHT_ATTACK = "sound/Civ_Knight_Attack.mp3";
const WIZARD_ATTACK = "sound/Civ_Wizard_Attack.mp3";
const PHANTOM_DEATH = "sound/DE-Phantom_Death.mp3";
const IMPALER_DEATH = "sound/DE-Impaler_Death.mp3";
const VOIDMONK_DEATH = "sound/DE-VoidMonk_Death.mp3";
const NECROMANCER_DEATH = "sound/DE-Heretic_Death.mp3";
const CRYSTAL_DAMAGE = "sound/Game_Crystal_Damage_1.mp3";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const ATTACKS: AnimName[] = ["IdleActive", "Attack", "IdleFull"];

// --- Steps more than one winning line plays, from the same position

/** The scroll read onto knight@3,1: its Power x3 for its next attack. */
const SCROLL_ON_KNIGHT = step(4, {
  clips: { "knight@3,1": ["UpgradeScroll", "IdleFull"] },
  sounds: [SCROLL_PICKED_UP, SCROLL_USED],
});

/**
 * The wizard's chain, past its own knight at 3,1 to the void monk behind
 * it (re/README.md "Ranged attack blocking"): 200 through its 20% Resist,
 * then a hop on to the phantom, which dies outright. With the impaler
 * still at 5,3 there's nothing within a square of the phantom to hop on
 * to.
 */
function chainToPhantom(ap: number): Step {
  return {
    ...step(ap, {
      units: {
        "voidmonk@4,1": { hp: [800, 640] },
        "phantom@5,1": { removed: true },
      },
      clips: {
        "wizard@2,1": ATTACKS,
        "voidmonk@4,1": ["DamagedMagic", "Idle"],
        "phantom@5,1": ["Death"],
      },
      sounds: [
        SELECT,
        PONDER,
        WIZARD_ATTACK,
        DAMAGE,
        DAMAGE,
        KO_PUNCH,
        PHANTOM_DEATH,
      ],
      flyouts: ["160 over voidmonk@4,1", "100 over phantom@5,1"],
    }),
    koCount: [0, 1],
  };
}

/**
 * The scrolled knight's slam on the void monk at 640: 600 Power through
 * its 20% Defense, a big attack under its name, knocking it into the
 * phantom's empty square.
 */
function heavySlam(ap: number): Step {
  return {
    ...step(ap, {
      units: { "voidmonk@4,1": { hp: [640, 160], at: ["4,1", "5,1"] } },
      clips: {
        "knight@3,1": ["IdleActive", "AttackBig", "IdleFull"],
        "voidmonk@4,1": ["DamagedUpgrade", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, "sound/Civ_Human_Fighter_BigAttack.mp3", DAMAGE],
      flyouts: ["480 over voidmonk@4,1"],
      banners: ["Heavy Slam! over knight@3,1"],
    }),
    koCount: [1, 1],
  };
}

/**
 * knight@5,4's bash on the impaler instead of the archer's arrow: 200,
 * which its 0 Defense lets through, knocking it back to 5,2 - next to
 * the phantom at 5,1, in reach of the wizard's chain.
 */
const BASH_ON_IMPALER = step(3, {
  units: { "impaler@5,3": { hp: [600, 400], at: ["5,3", "5,2"] } },
  clips: {
    "knight@5,4": ATTACKS,
    "impaler@5,3": ["Damaged", "IdleWeak"],
  },
  sounds: [SELECT, PONDER, KNIGHT_ATTACK, DAMAGE],
  flyouts: ["200 over impaler@5,3"],
});

/** Every one of the player's units, the crystal included, cheering the win. */
const CHEERS: Step["clips"] = {
  "archer@2,3": ["Cheer"],
  "knight@3,1": ["Cheer"],
  "wizard@2,1": ["Cheer"],
  "knight@5,0": ["Cheer"],
  "knight@5,4": ["Cheer"],
  "Crystal@1,2": ["Cheer"],
};

/**
 * The closing inferno: everything left stands around 6,2 - the void monk
 * at 160, the impaler at `impalerHp`, the necromancer at 320, the last
 * phantom - and their crystal too, which takes its 350 with its own
 * damage sound and has settled back from it by the time the ending
 * begins, 2s after the cast.
 */
function infernoFinishes(impalerHp: number): Step {
  return {
    ...step(0, {
      units: {
        "Crystal@7,2": { hp: [9000, 8650] },
        "voidmonk@4,1": { hp: [160, 0], knockedOut: true },
        "impaler@5,3": { hp: [impalerHp, 0], knockedOut: true },
        "necromancer@6,3": { hp: [320, 0], knockedOut: true },
        "phantom@7,3": { removed: true },
      },
      clips: {
        ...CHEERS,
        "Crystal@7,2": ["Damaged", "Idle", "Defeated"],
        "voidmonk@4,1": FALLS,
        "phantom@7,3": ["Death"],
        "impaler@5,3": FALLS,
        "necromancer@6,3": FALLS,
      },
      sounds: [
        INFERNO_PICKED_UP,
        INFERNO_CAST,
        CRYSTAL_DAMAGE,
        DAMAGE,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        PHANTOM_DEATH,
        IMPALER_DEATH,
        VOIDMONK_DEATH,
        NECROMANCER_DEATH,
        WIN_THEME,
      ],
      flyouts: [
        "350 over Crystal@7,2",
        "160 over voidmonk@4,1",
        "100 over phantom@7,3",
        `${impalerHp} over impaler@5,3`,
        "320 over necromancer@6,3",
      ],
    }),
    koCount: [1, 5],
    gameOver: "victory",
  };
}

/**
 * However the board was won: the scroll and inferno are gone from the
 * dock, the weapon never used, and every unit of the player's cheers
 * over four fallen and their crystal, which slumps (see
 * CRYSTALS_CANT_CELEBRATE), the `falling` ones still going down when it
 * starts (see downed()). The card
 * has only Continue - this is the division's last - and that leaves.
 */
async function endsInWin(board: Board, falling: string[] = []): Promise<void> {
  deepEqual(board.game.rack, [null, null, "weapon", null, null, null]);
  await endsInVictory(
    board,
    "challenge082",
    {
      "archer@2,3": "Cheer",
      "knight@3,1": "Cheer",
      "wizard@2,1": "Cheer",
      "knight@5,0": "Cheer",
      "knight@5,4": "Cheer",
      "Crystal@1,2": "Cheer",
      "Crystal@7,2": "Defeated",
      ...downed(["voidmonk@4,1", "impaler@5,3", "necromancer@6,3"], falling),
    },
    CONTINUE_ONLY,
    "leave",
  );
}

describe("challenge082 Cluster Bomb", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge082", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(TEAM_KILL));
      deepEqual(board.units(), [
        standing("archer@2,3", 800, 800, "IdleFull"),
        standing("knight@3,1", 1000, 1000, "IdleFull"),
        standing("wizard@2,1", 800, 800, "IdleFull"),
        standing("knight@5,0", 1000, 1000, "IdleFull"),
        standing("knight@5,4", 1000, 1000, "IdleFull"),
        standing("Crystal@1,2", 9000, 9000, "IdleFull"),
        standing("Crystal@7,2", 9000, 9000, "IdleFull"),
        standing("voidmonk@4,1", 800, 800, "IdleFull"),
        standing("phantom@5,1", 100, 100, "IdleFull"),
        standing("phantom@7,3", 100, 100, "IdleFull"),
        standing("impaler@5,3", 600, 800, "Idle"),
        standing("necromancer@6,3", 320, 800, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, [
        "inferno",
        "scroll",
        "weapon",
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
    withBoard("challenge082", async (board) => {
      await board.tapNote();
      await runsOutOfActionPoints(
        board,
        [
          ["archer@2,3", "2,4"],
          ["knight@5,0", "6,0"],
          ["knight@5,4", "6,4"],
          ["wizard@2,1", "2,0"],
          ["knight@3,1", "3,0"],
        ],
        "3,2",
      );
    }));

  it("wins: a scrolled knight's slam and a closing inferno clear them out, and the card has only Continue", () =>
    withBoard(
      "challenge082",
      async (board) => {
        await board.tapNote();
        deepEqual(await board.act("scroll on knight@3,1"), SCROLL_ON_KNIGHT);
        // 300 Power, which the impaler's 0 Defense lets through.
        deepEqual(
          await board.act("archer@2,3 attacks impaler@5,3"),
          step(3, {
            units: { "impaler@5,3": { hp: [600, 300] } },
            clips: {
              "archer@2,3": ATTACKS,
              "impaler@5,3": ["Damaged", "IdleWeak"],
            },
            sounds: [SELECT, PONDER, ARCHER_ATTACK, DAMAGE],
            flyouts: ["300 over impaler@5,3"],
          }),
        );
        deepEqual(
          await board.act("wizard@2,1 attacks voidmonk@4,1"),
          chainToPhantom(2),
        );
        deepEqual(
          await board.act("knight@3,1 attacks voidmonk@4,1"),
          heavySlam(1),
        );
        deepEqual(await board.act("inferno at 6,2"), infernoFinishes(300));
        await endsInWin(board);
      },
      CRYSTALS_CANT_CELEBRATE,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the archer last: the inferno leaves the impaler standing, and the arrow finishes it", () =>
      withBoard(
        "challenge082",
        async (board) => {
          await board.tapNote();
          deepEqual(await board.act("scroll on knight@3,1"), SCROLL_ON_KNIGHT);
          deepEqual(
            await board.act("wizard@2,1 attacks voidmonk@4,1"),
            chainToPhantom(3),
          );
          deepEqual(
            await board.act("knight@3,1 attacks voidmonk@4,1"),
            heavySlam(2),
          );
          // The impaler still has all 600: 350 leaves it 250. Everything
          // else falls, and their crystal settles back to Idle - there's
          // no win yet for it to lose.
          deepEqual(await board.act("inferno at 6,2"), {
            ...step(1, {
              units: {
                "Crystal@7,2": { hp: [9000, 8650] },
                "voidmonk@4,1": { hp: [160, 0], knockedOut: true },
                "impaler@5,3": { hp: [600, 250] },
                "necromancer@6,3": { hp: [320, 0], knockedOut: true },
                "phantom@7,3": { removed: true },
              },
              clips: {
                "Crystal@7,2": ["Damaged", "Idle"],
                "voidmonk@4,1": FALLS,
                "phantom@7,3": ["Death"],
                "impaler@5,3": ["DamagedMagic", "IdleWeak"],
                "necromancer@6,3": FALLS,
              },
              sounds: [
                INFERNO_PICKED_UP,
                INFERNO_CAST,
                CRYSTAL_DAMAGE,
                DAMAGE,
                KO_PUNCH,
                KO_PUNCH,
                KO_PUNCH,
                PHANTOM_DEATH,
                VOIDMONK_DEATH,
                NECROMANCER_DEATH,
              ],
              flyouts: [
                "350 over Crystal@7,2",
                "160 over voidmonk@4,1",
                "100 over phantom@7,3",
                "350 over impaler@5,3",
                "320 over necromancer@6,3",
              ],
            }),
            koCount: [1, 4],
          });
          // The arrow's 300 is more than its 250.
          deepEqual(await board.act("archer@2,3 attacks impaler@5,3"), {
            ...step(0, {
              units: { "impaler@5,3": { hp: [250, 0], knockedOut: true } },
              clips: {
                ...CHEERS,
                "archer@2,3": [...ATTACKS, "Cheer"],
                "Crystal@7,2": ["Defeated"],
                "impaler@5,3": FALLS,
              },
              sounds: [
                SELECT,
                PONDER,
                ARCHER_ATTACK,
                DAMAGE,
                KO_PUNCH,
                IMPALER_DEATH,
                WIN_THEME,
              ],
              flyouts: ["250 over impaler@5,3"],
            }),
            koCount: [4, 5],
            gameOver: "victory",
          });
          await endsInWin(board, ["impaler@5,3"]);
        },
        CRYSTALS_CANT_CELEBRATE,
      ));

    it("knight@5,4 bashes the impaler into the chain's reach instead of the archer shooting it", () =>
      withBoard(
        "challenge082",
        async (board) => {
          await board.tapNote();
          deepEqual(await board.act("scroll on knight@3,1"), SCROLL_ON_KNIGHT);
          deepEqual(
            await board.act("knight@5,4 attacks impaler@5,3"),
            BASH_ON_IMPALER,
          );
          // Now the chain has a second hop: from the phantom on to the
          // impaler at 5,2, for 110 - 3/4 of the first hop's 150 is 112.5,
          // a hit drops the fraction, and HP changes go in steps of 5.
          deepEqual(await board.act("wizard@2,1 attacks voidmonk@4,1"), {
            ...step(2, {
              units: {
                "voidmonk@4,1": { hp: [800, 640] },
                "impaler@5,3": { hp: [400, 290] },
                "phantom@5,1": { removed: true },
              },
              clips: {
                "wizard@2,1": ATTACKS,
                "voidmonk@4,1": ["DamagedMagic", "Idle"],
                "phantom@5,1": ["Death"],
                "impaler@5,3": ["DamagedMagic", "IdleWeak"],
              },
              sounds: [
                SELECT,
                PONDER,
                WIZARD_ATTACK,
                DAMAGE,
                DAMAGE,
                KO_PUNCH,
                DAMAGE,
                PHANTOM_DEATH,
              ],
              flyouts: [
                "160 over voidmonk@4,1",
                "100 over phantom@5,1",
                "110 over impaler@5,3",
              ],
            }),
            koCount: [0, 1],
          });
          deepEqual(
            await board.act("knight@3,1 attacks voidmonk@4,1"),
            heavySlam(1),
          );
          deepEqual(await board.act("inferno at 6,2"), infernoFinishes(290));
          await endsInWin(board);
        },
        CRYSTALS_CANT_CELEBRATE,
      ));

    it("the scroll on the wizard instead: Pulse Lightning does the heavy lifting, and an unscrolled knight still has enough", () =>
      withBoard(
        "challenge082",
        async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act("scroll on wizard@2,1"),
            step(4, {
              clips: { "wizard@2,1": ["UpgradeScroll", "IdleFull"] },
              sounds: [SCROLL_PICKED_UP, SCROLL_USED],
            }),
          );
          deepEqual(
            await board.act("knight@5,4 attacks impaler@5,3"),
            BASH_ON_IMPALER,
          );
          // The scroll's x3 makes it 600 Power, a big attack under its
          // name: 480 through the void monk's 20% Resist, then hops worth
          // 450 (the phantom only has 100) and 335 on the impaler -
          // 600 x 3/4 x 3/4 is 337.5, which drops its fraction and rounds
          // to 5 as above.
          deepEqual(await board.act("wizard@2,1 attacks voidmonk@4,1"), {
            ...step(2, {
              units: {
                "voidmonk@4,1": { hp: [800, 320] },
                "impaler@5,3": { hp: [400, 65] },
                "phantom@5,1": { removed: true },
              },
              clips: {
                "wizard@2,1": ["IdleActive", "AttackBig", "IdleFull"],
                "voidmonk@4,1": ["DamagedMagicBig", "IdleWeak"],
                "phantom@5,1": ["Death"],
                "impaler@5,3": ["DamagedMagicBig", "IdleWeak"],
              },
              sounds: [
                SELECT,
                PONDER,
                "sound/Civ_Human_Wizard_BigAttack.mp3",
                DAMAGE,
                DAMAGE,
                KO_PUNCH,
                DAMAGE,
                PHANTOM_DEATH,
              ],
              flyouts: [
                "480 over voidmonk@4,1",
                "100 over phantom@5,1",
                "335 over impaler@5,3",
              ],
              banners: ["Pulse Lightning! over wizard@2,1"],
            }),
            koCount: [0, 1],
          });
          // An ordinary bash now: 200 through 20% Defense, and the same
          // knockback into the phantom's square.
          deepEqual(await board.act("knight@3,1 attacks voidmonk@4,1"), {
            ...step(1, {
              units: { "voidmonk@4,1": { hp: [320, 160], at: ["4,1", "5,1"] } },
              clips: {
                "knight@3,1": ATTACKS,
                "voidmonk@4,1": ["DamagedUpgrade", "IdleWeak"],
              },
              sounds: [SELECT, PONDER, KNIGHT_ATTACK, DAMAGE],
              flyouts: ["160 over voidmonk@4,1"],
            }),
            koCount: [1, 1],
          });
          deepEqual(await board.act("inferno at 6,2"), infernoFinishes(65));
          await endsInWin(board);
        },
        CRYSTALS_CANT_CELEBRATE,
      ));
  });
});
