// Meet the Tribe 4/7, "Clear a Path": a chieftain, a witch, a warrior on
// the Power square, an axe thrower and a crystal, with a weapon on the
// dock, against seven knights - one at 20% - guarding their crystal at
// 10%; destroy it within 5 AP. See harness.ts for how the board is played
// and what each Step records, and expected.ts for what every challenge
// shares.
//
// Every win ends with the warrior executing the crystal (re/README.md "The
// warrior's execute": a crystal is Wounded at 25% or less) from a square
// beside it - 6,2, once knight@6,2 has been pulled out of it, or 8,2, the
// long way round. The chieftain does the pulling (re/README.md "The
// chieftain's spin"): from 5,0, any blow of his draws knight@6,2 a square
// diagonally toward him, to 5,1. He gets there by lunging (re/README.md
// "The chieftain's lunge") or walking.

import { describe, it } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { withBoard } from "./harness.js";
import type { Board, Step } from "./harness.js";
import type { AnimName } from "../puppet-loader.js";
import {
  CRYSTAL_KILL,
  DAMAGE,
  FIELD_LOOP,
  KO_PUNCH,
  NEXT_OR_BACK,
  PONDER,
  SELECT,
  TRIBE,
  endsInVictory,
  goalNote,
  moved,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const CHIEFTAIN = "chieftain@2,0";
const WARRIOR = "warrior@4,2";
const FALLS: AnimName[] = ["KnockedOut", "KnockedOutIdle"];
const KNIGHT_DEATH = "sound/Civ_Death_Knight_Element.mp3";
/** The enemy knights, the weakened one first. */
const KNIGHTS = [
  "knight@4,0",
  "knight@6,2",
  "knight@6,0",
  "knight@6,3",
  "knight@7,3",
  "knight@7,1",
  "knight@8,4",
];
/** The player's side, all cheering the win. */
const TEAM = ["axethrower@5,3", "witch@3,2", WARRIOR, CHIEFTAIN, "Crystal@1,2"];

/** The ending sends the player's crystal Cheer, a clip its puppet doesn't have - the gap expected.ts's CRYSTALS_CANT_CELEBRATE lists for the Council's crystals. */
const CRYSTAL_CANT_CHEER = [
  "Crystal@1,2 showed Cheer, which it has no clip for",
];

/** A unit hit, with its HP before and after. */
type Hit = [unit: string, from: number, to: number];

/** Where a knight with `hp` left rests: Idle above half health, IdleWeak at or below it. */
function rest(hp: number): AnimName {
  return hp * 2 > 1000 ? "Idle" : "IdleWeak";
}

/** The witch's bolt knocks out knight@4,0: her 200 Power, as magic it doesn't resist, for its 200. */
const WITCH_KNOCKS_OUT_KNIGHT: Step = {
  ...step(4, {
    units: { "knight@4,0": { hp: [200, 0], knockedOut: true } },
    clips: {
      "witch@3,2": ["IdleActive", "Attack", "IdleFull"],
      "knight@4,0": FALLS,
    },
    sounds: [
      SELECT,
      PONDER,
      "sound/Orc_Witch_Attack.mp3",
      DAMAGE,
      KO_PUNCH,
      KNIGHT_DEATH,
    ],
    flyouts: ["200 over knight@4,0"],
  }),
  koCount: [0, 1],
};

/**
 * The chieftain lunges along row 0 at `target`, four squares or less off
 * and out of his reach, landing on `landing`, the square before it: his 200
 * Power, less the knight's 20 Defense, 160. He slides in with AttackMove;
 * a lunge pulls nobody.
 */
function lunge(
  target: string,
  hp: number,
  landing: string,
  ap: number,
  ko: number,
): Step {
  return {
    ...step(ap, {
      units: {
        [CHIEFTAIN]: { at: ["2,0", landing] },
        [target]: { hp: [hp, hp - 160] },
      },
      clips: {
        [CHIEFTAIN]: ["IdleActive", "AttackMove", "IdleFull"],
        [target]: ["DamagedUpgrade", rest(hp - 160)],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/ORC_Chieftain_Dash.mp3",
        "sound/ORC_Cheiftain_CloseAttack.mp3",
        DAMAGE,
      ],
      flyouts: [`160 over ${target}`],
    }),
    koCount: [ko, ko],
  };
}

/**
 * The chieftain's blow from 5,0, landing `hits` - the knight he aimed at
 * first for 160, then any other beside him for two-thirds of his Power
 * less its Defense, 105 - and pulling knight@6,2 a square toward him, to
 * 5,1, where it flinches with plain Damaged. It plays his Ability clip;
 * the pulled knight's flinch, at its Ability tag, sounds before the blow.
 * `held` from his walk to 5,0, he goes without the pick-up.
 */
function spin(hits: Hit[], held: boolean, ap: number, ko: number): Step {
  const units: Step["units"] = { "knight@6,2": { at: ["6,2", "5,1"] } };
  const clips: Step["clips"] = {
    [CHIEFTAIN]: [
      ...(held ? [] : ["IdleActive" as AnimName]),
      "Ability",
      "IdleFull",
    ],
    "knight@6,2": ["Damaged", "IdleFull"],
  };
  for (const [unit, from, to] of hits) {
    units[unit] =
      to === 0 ? { hp: [from, to], knockedOut: true } : { hp: [from, to] };
    clips[unit] = to === 0 ? FALLS : ["DamagedUpgrade", rest(to)];
  }
  const knockedOut = hits.filter(([, , to]) => to === 0).length;
  return {
    ...step(ap, {
      units,
      clips,
      sounds: [
        ...(held ? [] : [SELECT, PONDER]),
        "sound/ORC_Cheiftain_Whirlwind.mp3",
        DAMAGE,
        DAMAGE,
        ...Array<string>(knockedOut).fill(KO_PUNCH),
        ...Array<string>(knockedOut).fill(KNIGHT_DEATH),
      ],
      flyouts: hits.map(([unit, from, to]) => `${from - to} over ${unit}`),
    }),
    koCount: [ko, ko + knockedOut],
  };
}

/** The warrior's walk, still held if it walked last. */
function warriorTo(
  to: string,
  ap: number,
  ko: number,
  from = "4,2",
  held = false,
): Step {
  return { ...moved(WARRIOR, to, ap, from, held), koCount: [ko, ko] };
}

/**
 * Still held from its walk, the warrior executes the crystal, Wounded at
 * 900/9000: the execute's flat 1,000,000 takes the 900 it has left. Its
 * three hits make the crystal flinch twice, rest and break at the third.
 * The knights still standing (all but knight@4,0 unless it's `down`) are
 * beaten, and the board is still busy 1.5s into the ending - the crystal
 * coming apart - so the step runs on past the celebration's sting.
 */
function breaksCrystal(ko: number, down: boolean): Step {
  const standingKnights = down ? KNIGHTS.slice(1) : KNIGHTS;
  return winning(
    {
      ...step(0, {
        units: { "Crystal@7,2": { hp: [900, 0], knockedOut: true } },
        clips: {
          [WARRIOR]: ["Ability", "IdleFull"],
          "Crystal@7,2": ["Damaged", "Damaged", "IdleWeak", ...FALLS],
          ...Object.fromEntries(standingKnights.map((k) => [k, ["Defeated"]])),
        },
        sounds: [
          "sound/ORC_Warrior_Attack.mp3",
          "sound/Game_Crystal_Damage_1.mp3",
          "sound/Game_Crystal_Damage_1.mp3",
          "sound/Game_Crystal_Destroy.mp3",
        ],
        flyouts: ["900 over Crystal@7,2"],
      }),
      koCount: [ko, ko + 1],
    },
    TEAM,
    true,
  );
}

/**
 * However the board was won: the weapon never played, the player's side
 * cheering, the knights beaten (knight@4,0 lying where it fell, if it's
 * `down`), the crystal still coming apart, and a card on to Options
 * Galore (040).
 */
async function endsInWin(board: Board, down: boolean): Promise<void> {
  deepEqual(board.game.rack, ["weapon", null, null, null, null, null]);
  await endsInVictory(
    board,
    "challenge042",
    {
      ...Object.fromEntries(TEAM.map((u) => [u, "Cheer"])),
      ...Object.fromEntries(
        KNIGHTS.map((k) => [
          k,
          down && k === "knight@4,0" ? "KnockedOutIdle" : "Defeated",
        ]),
      ),
      "Crystal@7,2": "KnockedOut",
    },
    NEXT_OR_BACK,
    nextBoard("challenge040", TRIBE),
  );
}

describe("challenge042 Clear a Path", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard("challenge042", async (board) => {
      await board.run(1000);
      deepEqual(board.note(), goalNote(CRYSTAL_KILL));
      deepEqual(board.units(), [
        standing("axethrower@5,3", 800, 800, "IdleFull"),
        standing("witch@3,2", 800, 800, "IdleFull"),
        standing(WARRIOR, 800, 800, "IdleFull"),
        standing(CHIEFTAIN, 1000, 1000, "IdleFull"),
        standing("Crystal@1,2", 9000, 9000, "IdleFull"),
        // healthFraction="0.2": IdleWeak.
        standing("knight@4,0", 200, 1000, "IdleWeak"),
        ...KNIGHTS.slice(1).map((k) => standing(k, 1000, 1000, "IdleFull")),
        // healthFraction="0.10" of its 9000.
        standing("Crystal@7,2", 900, 9000, "IdleWeak"),
      ]);
      deepEqual(board.game.rack, ["weapon", null, null, null, null, null]);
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
    withBoard("challenge042", async (board) => {
      await board.tapNote();
      // Clear of the Power square, which would ring as a unit lands.
      await runsOutOfActionPoints(
        board,
        [
          [CHIEFTAIN, "1,0"],
          [CHIEFTAIN, "0,0"],
          ["witch@3,2", "2,2"],
          ["axethrower@5,3", "4,4"],
          ["axethrower@5,3", "3,3"],
        ],
        "5,4",
      );
    }));

  it("wins: the witch knocks out the weak knight, the chieftain lunges at knight@6,0 and pulls knight@6,2 aside, and the warrior steps in to execute the crystal", () =>
    withBoard(
      "challenge042",
      async (board) => {
        await board.tapNote();
        deepEqual(
          await board.act("witch@3,2 attacks knight@4,0"),
          WITCH_KNOCKS_OUT_KNIGHT,
        );
        // Four squares off along row 0, past knight@4,0's body: he lands on
        // 5,0.
        deepEqual(
          await board.act(`${CHIEFTAIN} attacks knight@6,0`),
          lunge("knight@6,0", 1000, "5,0", 3, 1),
        );
        // Now beside it: knight@4,0's body takes nothing.
        deepEqual(
          await board.act(`${CHIEFTAIN} attacks knight@6,0`),
          spin([["knight@6,0", 840, 680]], false, 2, 1),
        );
        deepEqual(
          await board.act(`${WARRIOR} moves to 6,2`),
          warriorTo("6,2", 1, 1),
        );
        deepEqual(
          await board.act(`${WARRIOR} attacks Crystal@7,2`),
          breaksCrystal(1, true),
        );
        await endsInWin(board, true);
      },
      CRYSTAL_CANT_CHEER,
    ));

  // Every other way to win the search found (see the top of expected.ts).
  describe("other ways to win", () => {
    // The chieftain lunges at knight@4,0, two squares off, landing on 3,0,
    // walks on past it to 5,0, and his blow from there catches both knights
    // beside him: the one he aims at for 160, the other for 105.
    for (const target of ["knight@4,0", "knight@6,0"]) {
      it(`the chieftain lunges at knight@4,0, walks on to 5,0, and strikes ${target}, pulling knight@6,2 aside for the warrior`, () =>
        withBoard(
          "challenge042",
          async (board) => {
            await board.tapNote();
            deepEqual(
              await board.act(`${CHIEFTAIN} attacks knight@4,0`),
              lunge("knight@4,0", 200, "3,0", 4, 0),
            );
            // The lunge put him down: he's picked up again.
            deepEqual(
              await board.act(`${CHIEFTAIN} moves to 5,0`),
              moved(CHIEFTAIN, "5,0", 3, "3,0"),
            );
            deepEqual(
              await board.act(`${CHIEFTAIN} attacks ${target}`),
              spin(
                target === "knight@4,0"
                  ? [
                      ["knight@4,0", 40, 0],
                      ["knight@6,0", 1000, 895],
                    ]
                  : [
                      ["knight@6,0", 1000, 840],
                      ["knight@4,0", 40, 0],
                    ],
                true,
                2,
                0,
              ),
            );
            deepEqual(
              await board.act(`${WARRIOR} moves to 6,2`),
              warriorTo("6,2", 1, 1),
            );
            deepEqual(
              await board.act(`${WARRIOR} attacks Crystal@7,2`),
              breaksCrystal(1, true),
            );
            await endsInWin(board, true);
          },
          CRYSTAL_CANT_CHEER,
        ));
    }

    // The chieftain walks to 5,0 by 3,0, and his blow there leaves both
    // knights standing.
    for (const target of ["knight@4,0", "knight@6,0"]) {
      it(`the chieftain walks to 5,0 and strikes ${target}, pulling knight@6,2 aside for the warrior`, () =>
        withBoard(
          "challenge042",
          async (board) => {
            await board.tapNote();
            deepEqual(
              await board.act(`${CHIEFTAIN} moves to 3,0`),
              moved(CHIEFTAIN, "3,0", 4),
            );
            deepEqual(
              await board.act(`${CHIEFTAIN} moves to 5,0`),
              moved(CHIEFTAIN, "5,0", 3, "3,0", true),
            );
            deepEqual(
              await board.act(`${CHIEFTAIN} attacks ${target}`),
              spin(
                target === "knight@4,0"
                  ? [
                      ["knight@4,0", 200, 40],
                      ["knight@6,0", 1000, 895],
                    ]
                  : [
                      ["knight@6,0", 1000, 840],
                      ["knight@4,0", 200, 95],
                    ],
                true,
                2,
                0,
              ),
            );
            deepEqual(
              await board.act(`${WARRIOR} moves to 6,2`),
              warriorTo("6,2", 1, 0),
            );
            deepEqual(
              await board.act(`${WARRIOR} attacks Crystal@7,2`),
              breaksCrystal(0, false),
            );
            await endsInWin(board, false);
          },
          CRYSTAL_CANT_CHEER,
        ));
    }

    // No pulling: the warrior walks round the knights - through them, never
    // stopping on one - to 8,2, behind the crystal. Its first step can be
    // to any of three squares: one line, but each shows a step the others
    // don't.
    for (const first of ["5,2", "4,1", "5,1"]) {
      it(`the warrior walks round by ${first}, 6,1 and 8,1 to 8,2 and executes the crystal`, () =>
        withBoard(
          "challenge042",
          async (board) => {
            await board.tapNote();
            deepEqual(
              await board.act(`${WARRIOR} moves to ${first}`),
              warriorTo(first, 4, 0),
            );
            deepEqual(
              await board.act(`${WARRIOR} moves to 6,1`),
              warriorTo("6,1", 3, 0, first, true),
            );
            deepEqual(
              await board.act(`${WARRIOR} moves to 8,1`),
              warriorTo("8,1", 2, 0, "6,1", true),
            );
            deepEqual(
              await board.act(`${WARRIOR} moves to 8,2`),
              warriorTo("8,2", 1, 0, "8,1", true),
            );
            deepEqual(
              await board.act(`${WARRIOR} attacks Crystal@7,2`),
              breaksCrystal(0, false),
            );
            await endsInWin(board, false);
          },
          CRYSTAL_CANT_CHEER,
        ));
    }
  });
});
