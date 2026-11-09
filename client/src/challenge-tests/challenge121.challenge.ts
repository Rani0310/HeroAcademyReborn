// Meet the Shaolin 2/7, "Join Us": a Windblade, a Shadow and a Poisoner,
// with a crystal of their own, against two knights, two archers, a ninja, a
// wizard and a crystal at 6.5% with a Power square beside it; destroy the
// crystal within 5 AP. See harness.ts for how the board is played and what
// each Step records, and expected.ts for what every challenge shares.
//
// Every win is the same idea: knock out the ninja, and the Shadow raises it
// on your side where it fell (its RaiseDead keeps the type of what it
// raises). Three squares takes it to the Power square at 7,2, and from
// beside the crystal its melee doubles: (200 + the square's 100) x 2 = 600,
// past the 585 left. Three ways to knock the ninja out, in two actions: the
// Poisoner twice, the Poisoner and the Shadow in either order, or the
// Poisoner and the Windblade, whose chain catches the ninja, in either order.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import {
  CRYSTAL_KILL,
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  SHAOLIN,
  SHAOLIN_SOUNDS_MISSING,
  STEPS,
  WIN_THEME,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const SWORD = "sh-sword@2,1";
const SHADOW = "sh-shadow@1,2";
const POISONER = "sh-poisoner@2,3";
const OWN_CRYSTAL = "Crystal@0,2";
const NEAR_KNIGHT = "knight@4,1";
const NINJA = "ninja@4,2";
const FAR_KNIGHT = "knight@5,2";
const CRYSTAL = "Crystal@8,2";
const TEAM = [SWORD, SHADOW, POISONER, OWN_CRYSTAL];
const ENEMIES_LEFT = [
  "archer@3,0",
  NEAR_KNIGHT,
  "archer@4,3",
  FAR_KNIGHT,
  "wizard@5,3",
];
const NINJA_DIES = "sound/Civ_Death_Ninja_Element.mp3";
const DART = "sound/JiangHu_Poisoner_Attack_ranged.mp3";
/** The ending has the player's own crystal cheer, which its puppet has no clip for - the same gap as expected.ts's CRYSTALS_CANT_CELEBRATE. */
const KNOWN_GAPS = [
  ...SHAOLIN_SOUNDS_MISSING,
  `${OWN_CRYSTAL} showed Cheer, which it has no clip for`,
];

/** The Poisoner's first dart at the ninja, at 480: 200, magic, taking it below half health. */
function dartHits(ap: number): Step {
  return step(ap, {
    units: { [NINJA]: { hp: [480, 280] } },
    clips: {
      [POISONER]: ["IdleActive", "Attack", "IdleFull"],
      [NINJA]: ["DamagedMagic", "IdleWeak"],
    },
    sounds: [SELECT, PONDER, DART, DAMAGE],
    flyouts: [`200 over ${NINJA}`],
  });
}

/** The ninja falling to a blow that took its last `hp` - attacker's clips and sounds are the caller's. */
function ninjaFalls(
  ap: number,
  hp: number,
  attacker: string,
  swing: "Attack" | "AttackBig",
  sound: string,
): Step {
  return {
    ...step(ap, {
      units: { [NINJA]: { hp: [hp, 0], knockedOut: true } },
      clips: {
        [attacker]: ["IdleActive", swing, "IdleFull"],
        [NINJA]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [SELECT, PONDER, sound, DAMAGE, KO_PUNCH, NINJA_DIES],
      flyouts: [`${hp} over ${NINJA}`],
    }),
    koCount: [0, 1],
  };
}

/** The Poisoner's second dart in a row: the same caster, so no combo, but the poison's taken its Resist below nothing. */
const SECOND_DART = ninjaFalls(3, 280, POISONER, "Attack", DART);

/**
 * The Poisoner darts a ninja someone else has already hit: combo 2, so 400
 * and a big attack - Plague Dart! - for all 380 it has left.
 */
const PLAGUE_DART = {
  ...ninjaFalls(
    3,
    380,
    POISONER,
    "AttackBig",
    "sound/JiangHu_Poisoner_CloseAttack.mp3",
  ),
  banners: [`Plague Dart! over ${POISONER}`],
};

/** The Windblade's slash at the near knight, the chain catching the ninja (the first fork, half) and the far knight (the second, a quarter). */
const BLADES: Step = step(4, {
  units: {
    [NEAR_KNIGHT]: { hp: [1000, 840] },
    [NINJA]: { hp: [480, 380] },
    [FAR_KNIGHT]: { hp: [500, 460] },
  },
  clips: {
    [SWORD]: ["IdleActive", "Attack", "IdleFull"],
    [NEAR_KNIGHT]: ["DamagedUpgrade", "Idle"],
    [NINJA]: ["Damaged", "IdleWeak"],
    [FAR_KNIGHT]: ["DamagedUpgrade", "IdleWeak"],
  },
  sounds: [
    SELECT,
    PONDER,
    "sound/JiangHu_SwordGirl_Ranged.mp3",
    DAMAGE,
    DAMAGE,
  ],
  flyouts: [
    `160 over ${NEAR_KNIGHT}`,
    `100 over ${NINJA}`,
    `40 over ${FAR_KNIGHT}`,
  ],
});

/** The same slash with the Poisoner's dart already on the ninja: combo 2 on that hit, so a big attack, for the 280 it has left. */
const BLADES_FINISH: Step = {
  ...step(3, {
    units: {
      [NEAR_KNIGHT]: { hp: [1000, 840] },
      [NINJA]: { hp: [280, 0], knockedOut: true },
      [FAR_KNIGHT]: { hp: [500, 460] },
    },
    clips: {
      [SWORD]: ["IdleActive", "AttackBig", "IdleFull"],
      [NEAR_KNIGHT]: ["DamagedUpgrade", "Idle"],
      [NINJA]: ["KnockedOut", "KnockedOutIdle"],
      [FAR_KNIGHT]: ["DamagedUpgrade", "IdleWeak"],
    },
    sounds: [
      SELECT,
      PONDER,
      "sound/JiangHu_SwordGirl_BigAttack.mp3",
      DAMAGE,
      DAMAGE,
      KO_PUNCH,
      NINJA_DIES,
    ],
    flyouts: [
      `160 over ${NEAR_KNIGHT}`,
      `280 over ${NINJA}`,
      `40 over ${FAR_KNIGHT}`,
    ],
    banners: [`Crescent Slash! over ${SWORD}`],
  }),
  koCount: [0, 1],
};

/** The Shadow's own bolt at a full-strength ninja: 100, magic. */
const SHADOW_HITS = step(4, {
  units: { [NINJA]: { hp: [480, 380] } },
  clips: {
    [SHADOW]: ["IdleActive", "Attack", "IdleFull"],
    [NINJA]: ["DamagedMagic", "IdleWeak"],
  },
  sounds: [SELECT, PONDER, "sound/JiangHu_Ghost_Attack.mp3", DAMAGE],
  flyouts: [`100 over ${NINJA}`],
});

/**
 * The Shadow's bolt at a poisoned ninja: combo 2, so a big attack - Impending
 * Doom! - and its four bolts each sound a hit, the ninja flinching at three
 * and falling at the last.
 */
const IMPENDING_DOOM: Step = {
  ...step(3, {
    units: { [NINJA]: { hp: [280, 0], knockedOut: true } },
    clips: {
      [SHADOW]: ["IdleActive", "AttackBig", "IdleFull"],
      [NINJA]: [
        "Damaged",
        "Damaged",
        "Damaged",
        "KnockedOut",
        "KnockedOutIdle",
      ],
    },
    sounds: [
      SELECT,
      PONDER,
      "sound/JiangHu_Ghost_Attack.mp3",
      DAMAGE,
      DAMAGE,
      DAMAGE,
      DAMAGE,
      KO_PUNCH,
      NINJA_DIES,
    ],
    flyouts: [`280 over ${NINJA}`],
    banners: [`Impending Doom! over ${SHADOW}`],
  }),
  koCount: [0, 1],
};

/** The Shadow raises the ninja where it lies. The Step shows the old unit gone; the new one takes the same label. */
const RAISES_NINJA: Step = {
  ...step(2, {
    units: { [NINJA]: { removed: true } },
    clips: {
      [SHADOW]: ["IdleActive", "Ability", "IdleFull"],
      [NINJA]: ["Revived", "IdleWeak"],
    },
    sounds: [
      SELECT,
      PONDER,
      "sound/Game_Revive.mp3",
      "sound/KO_Player_Stomp.mp3",
    ],
  }),
  koCount: [1, 1],
};

/** The raised ninja, weak, walks three squares to the Power square at 7,2, which rings out as it lands. */
const NINJA_TO_POWER_SQUARE: Step = {
  ...step(1, {
    units: { [NINJA]: { at: ["4,2", "7,2"] } },
    clips: { [NINJA]: ["IdleActive", "Move", "IdleWeak"] },
    sounds: [SELECT, PONDER, STEPS, "sound/Game_Land_Sword.mp3"],
  }),
  koCount: [1, 1],
};

/** From beside it, the ninja breaks the crystal, on the last action point. */
const BREAKS_CRYSTAL = winning(
  {
    ...step(0, {
      units: { [CRYSTAL]: { hp: [585, 0], knockedOut: true } },
      clips: {
        [NINJA]: ["IdleActive", "Attack", "IdleWeak"],
        [CRYSTAL]: ["KnockedOut", "KnockedOutIdle"],
        ...Object.fromEntries(ENEMIES_LEFT.map((e) => [e, ["Defeated"]])),
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/Civ_Human_Ninja_Attack_CloseRange.mp3",
        "sound/Game_Crystal_Destroy.mp3",
      ],
      flyouts: [`585 over ${CRYSTAL}`],
    }),
    koCount: [1, 2],
  },
  [...TEAM, NINJA],
  true,
);

/** However the ninja went down: raised, walked up, crystal broken, and a card on to the next challenge. */
async function raisesAndBreaks(board: Board): Promise<void> {
  deepEqual(await board.act(`${SHADOW} attacks ${NINJA}`), RAISES_NINJA);
  deepEqual(await board.act(`${NINJA} moves to 7,2`), NINJA_TO_POWER_SQUARE);
  deepEqual(await board.act(`${NINJA} attacks ${CRYSTAL}`), BREAKS_CRYSTAL);
  deepEqual(board.game.rack, ["weapon", null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge121",
    {
      ...Object.fromEntries(TEAM.map((u) => [u, "Cheer"])),
      ...Object.fromEntries(ENEMIES_LEFT.map((u) => [u, "Defeated"])),
      [CRYSTAL]: "KnockedOut",
      [NINJA]: "Cheer",
    },
    NEXT_OR_BACK,
    nextBoard("challenge125", SHAOLIN),
  );
}

describe("challenge121 Join Us", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge121",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(CRYSTAL_KILL));
        deepEqual(board.units(), [
          standing(SWORD, 800, 800, "IdleFull"),
          standing(SHADOW, 1000, 1000, "IdleFull"),
          standing(POISONER, 650, 650, "IdleFull"),
          standing(OWN_CRYSTAL, 9000, 9000, "IdleFull"),
          standing("archer@3,0", 600, 800, "Idle"),
          standing(NEAR_KNIGHT, 1000, 1000, "IdleFull"),
          standing(NINJA, 480, 800, "Idle"),
          standing("archer@4,3", 800, 800, "IdleFull"),
          standing(FAR_KNIGHT, 500, 1000, "IdleWeak"),
          standing("wizard@5,3", 600, 800, "Idle"),
          // healthFraction="0.065": below half, and a crystal's weak rest clip.
          standing(CRYSTAL, 585, 9000, "IdleWeak"),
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
      "challenge121",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [SWORD, "1,1"],
            [SHADOW, "1,3"],
            [POISONER, "2,4"],
            [SWORD, "0,1"],
            [POISONER, "1,4"],
          ],
          "3,4",
        );
      },
      SHAOLIN_SOUNDS_MISSING,
    ));

  it("wins: the Poisoner darts the ninja out, the Shadow raises it, and it walks to the Power square and breaks the crystal", () =>
    withBoard(
      "challenge121",
      async (board) => {
        await board.tapNote();
        deepEqual(await board.act(`${POISONER} attacks ${NINJA}`), dartHits(4));
        deepEqual(await board.act(`${POISONER} attacks ${NINJA}`), SECOND_DART);
        await raisesAndBreaks(board);
      },
      KNOWN_GAPS,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    it("the Poisoner darts the ninja, the Shadow finishes it with Impending Doom", () =>
      withBoard(
        "challenge121",
        async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`${POISONER} attacks ${NINJA}`),
            dartHits(4),
          );
          deepEqual(
            await board.act(`${SHADOW} attacks ${NINJA}`),
            IMPENDING_DOOM,
          );
          await raisesAndBreaks(board);
        },
        KNOWN_GAPS,
      ));

    it("the Poisoner darts the ninja, the Windblade's chain off the near knight finishes it", () =>
      withBoard(
        "challenge121",
        async (board) => {
          await board.tapNote();
          deepEqual(
            await board.act(`${POISONER} attacks ${NINJA}`),
            dartHits(4),
          );
          deepEqual(
            await board.act(`${SWORD} attacks ${NEAR_KNIGHT}`),
            BLADES_FINISH,
          );
          await raisesAndBreaks(board);
        },
        KNOWN_GAPS,
      ));

    it("the Shadow bolts the ninja, the Poisoner finishes it with Plague Dart", () =>
      withBoard(
        "challenge121",
        async (board) => {
          await board.tapNote();
          deepEqual(await board.act(`${SHADOW} attacks ${NINJA}`), SHADOW_HITS);
          deepEqual(
            await board.act(`${POISONER} attacks ${NINJA}`),
            PLAGUE_DART,
          );
          await raisesAndBreaks(board);
        },
        KNOWN_GAPS,
      ));

    it("the Windblade's chain off the near knight catches the ninja, the Poisoner finishes it with Plague Dart", () =>
      withBoard(
        "challenge121",
        async (board) => {
          await board.tapNote();
          deepEqual(await board.act(`${SWORD} attacks ${NEAR_KNIGHT}`), BLADES);
          deepEqual(
            await board.act(`${POISONER} attacks ${NINJA}`),
            PLAGUE_DART,
          );
          await raisesAndBreaks(board);
        },
        KNOWN_GAPS,
      ));
  });
});
