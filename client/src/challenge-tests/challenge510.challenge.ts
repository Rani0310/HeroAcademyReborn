// Super Challenge Pack 8/30, "Push and Pull": a bazooka, a grenadier, an
// impaler and a void monk, with a weapon and a shatter on the dock, against
// six wounded necromancers round the enemy's crystal at 4,2; knock out all six
// within 5 AP. See harness.ts for how the board is played and what each Step
// records, and expected.ts for what every challenge shares.
//
// A shatter on the crystal hits everything beside it for a third of its 600
// (re/README.md "Where dock items can be played"), enough for the two
// necromancers on 200 at 4,1 and 4,3; the rest have to be brought in and worn
// down first. The bazooka's shot knocks out the one at 1,2, and its blast
// pushes the one at 2,2 in to 3,2, beside the crystal, on 180. The impaler,
// with the weapon, spears the one at 5,4 and pulls it in to 5,3 on 150, and
// knocks out the one at 7,2. Then the shatter takes the four round the
// crystal.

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
  SUPER_PACK,
  TEAM_KILL,
  cantCelebrate,
  endsInVictory,
  goalNote,
  nextBoard,
  runsOutOfActionPoints,
  standing,
  step,
  winning,
} from "./expected.js";

const BAZOOKA = "bazooka@0,2";
const GRENADIER = "grenadier@0,0";
const IMPALER = "impaler@5,2";
const VOIDMONK = "voidmonk@0,4";
const NECROMANCER_12 = "necromancer@1,2";
const NECROMANCER_22 = "necromancer@2,2";
const NECROMANCER_41 = "necromancer@4,1";
const NECROMANCER_43 = "necromancer@4,3";
const NECROMANCER_54 = "necromancer@5,4";
const NECROMANCER_72 = "necromancer@7,2";
const CRYSTAL = "Crystal@4,2";

const HERETIC_DEATH = "sound/DE-Heretic_Death.mp3";
const IMPALER_ATTACK_THROW_SPEAR = "sound/DE-Impaler_Attack_Throw_Spear.mp3";

/** Who cheers when the board is won. */
const TEAM = [BAZOOKA, GRENADIER, IMPALER, VOIDMONK];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [CRYSTAL];

/** `won` as the action that wins: `team` cheers and `losers` lose, as expected.ts's winning() has it. */
function wins(
  won: Step,
  stingHeard = false,
  losers = LOSERS,
  team = TEAM,
): Step {
  const clips = { ...won.clips };
  for (const unit of losers)
    clips[unit] = [...(clips[unit] ?? []), "Defeated" as AnimName];
  return winning({ ...won, clips }, team, stingHeard);
}

/** bazooka@0,2 attacks necromancer@1,2: necromancer@1,2 200 -> 0, knocked out; necromancer@2,2 240 -> 180, to 3,2. */
function bazookaAttacksNecromancer(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NECROMANCER_12]: { hp: [200, 0], knockedOut: true },
        [NECROMANCER_22]: { hp: [240, 180], at: ["2,2", "3,2"] },
      },
      clips: {
        [BAZOOKA]: ["IdleActive", "Attack", "IdleFull"],
        [NECROMANCER_12]: ["KnockedOut", "KnockedOutIdle"],
        [NECROMANCER_22]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/DWF_Bazooka_Fire.mp3",
        DAMAGE,
        KO_PUNCH,
        "sound/DWF_Bazooka_Explosion.mp3",
        HERETIC_DEATH,
      ],
      flyouts: [`200 over ${NECROMANCER_12}`, `60 over ${NECROMANCER_22}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** weapon on impaler@5,2. */
function weaponOnImpaler(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      clips: { [IMPALER]: ["UpgradeWeapon", "IdleFull"] },
      sounds: ["sound/Touch_Sword.mp3", "sound/Game_Equip_Sword.mp3"],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@5,2 attacks necromancer@5,4: necromancer@5,4 600 -> 150, to 5,3. */
function impalerAttacksNecromancerFrom600(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [NECROMANCER_54]: { hp: [600, 150], at: ["5,4", "5,3"] } },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleFull"],
        [NECROMANCER_54]: ["Damaged", "IdleWeak"],
      },
      sounds: [SELECT, PONDER, IMPALER_ATTACK_THROW_SPEAR, DAMAGE],
      flyouts: [`450 over ${NECROMANCER_54}`],
    }),
    koCount: [ko, ko],
  };
}

/** impaler@5,2 attacks necromancer@7,2: necromancer@7,2 440 -> 0, knocked out, to 6,2. */
function impalerAttacksNecromancerFrom440(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NECROMANCER_72]: {
          hp: [440, 0],
          knockedOut: true,
          at: ["7,2", "6,2"],
        },
      },
      clips: {
        [IMPALER]: ["IdleActive", "Attack", "IdleFull"],
        [NECROMANCER_72]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        IMPALER_ATTACK_THROW_SPEAR,
        DAMAGE,
        KO_PUNCH,
        HERETIC_DEATH,
      ],
      flyouts: [`440 over ${NECROMANCER_72}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** shatter on Crystal@4,2: necromancer@2,2 180 -> 0, knocked out; necromancer@4,1 200 -> 0, knocked out; necromancer@4,3 200 -> 0, knocked out; necromancer@5,4 150 -> 0, knocked out; Crystal@4,2 9000 -> 8400. */
function shatterOnCrystal(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [NECROMANCER_22]: { hp: [180, 0], knockedOut: true },
        [NECROMANCER_41]: { hp: [200, 0], knockedOut: true },
        [NECROMANCER_43]: { hp: [200, 0], knockedOut: true },
        [NECROMANCER_54]: { hp: [150, 0], knockedOut: true },
        [CRYSTAL]: { hp: [9000, 8400] },
      },
      clips: {
        [NECROMANCER_22]: ["KnockedOut", "KnockedOutIdle"],
        [NECROMANCER_41]: ["KnockedOut", "KnockedOutIdle"],
        [NECROMANCER_43]: ["KnockedOut", "KnockedOutIdle"],
        [NECROMANCER_54]: ["KnockedOut", "KnockedOutIdle"],
        [CRYSTAL]: ["Damaged", "Idle"],
      },
      sounds: [
        "sound/DWF_Item_Pickup_Drill.mp3",
        "sound/DWF_Item_Drill.mp3",
        DAMAGE,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        KO_PUNCH,
        "sound/Game_Crystal_Damage_1.mp3",
        HERETIC_DEATH,
        HERETIC_DEATH,
        HERETIC_DEATH,
        HERETIC_DEATH,
      ],
      flyouts: [
        `180 over ${NECROMANCER_22}`,
        `200 over ${NECROMANCER_41}`,
        `200 over ${NECROMANCER_43}`,
        `150 over ${NECROMANCER_54}`,
        `600 over ${CRYSTAL}`,
      ],
    }),
    koCount: [ko, ko + 4],
  };
}

const ENDING_1: Record<string, string> = {
  [BAZOOKA]: "Cheer",
  [GRENADIER]: "Cheer",
  [IMPALER]: "Cheer",
  [VOIDMONK]: "Cheer",
  [NECROMANCER_12]: "KnockedOutIdle",
  [NECROMANCER_22]: "KnockedOutIdle",
  [NECROMANCER_41]: "KnockedOutIdle",
  [NECROMANCER_43]: "KnockedOutIdle",
  [NECROMANCER_54]: "KnockedOutIdle",
  [NECROMANCER_72]: "KnockedOutIdle",
  [CRYSTAL]: "Defeated",
};
const ENDING_2: Record<string, string> = {
  [BAZOOKA]: "Cheer",
  [GRENADIER]: "Cheer",
  [IMPALER]: "Cheer",
  [VOIDMONK]: "Cheer",
  [NECROMANCER_12]: "KnockedOutIdle",
  [NECROMANCER_22]: "KnockedOutIdle",
  [NECROMANCER_41]: "KnockedOutIdle",
  [NECROMANCER_43]: "KnockedOutIdle",
  [NECROMANCER_54]: "KnockedOutIdle",
  [NECROMANCER_72]: "KnockedOut",
  [CRYSTAL]: "Defeated",
};

/** However it was won: what the dock has left, and the ending. */
async function endsInWin(
  board: Board,
  ending: Record<string, string>,
  rack: (string | null)[],
): Promise<void> {
  deepEqual(board.game.rack, rack);
  await endsInVictory(
    board,
    "challenge510",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge519", SUPER_PACK),
  );
}

/** One way to win, its actions in the order they're played. */
interface Line {
  name: string;
  acts: [action: string, step: Step][];
  ending: Record<string, string>;
  rack: (string | null)[];
  gaps: string[];
}

async function plays(board: Board, line: Line): Promise<void> {
  await board.tapNote();
  for (const [action, expected] of line.acts) {
    deepEqual(await board.act(action), expected, action);
  }
  await endsInWin(board, line.ending, line.rack);
}

/** The line the "wins:" test plays. */
const MAIN: Line = {
  name: "bazooka@0,2 attacks necromancer@1,2, weapon on impaler@5,2, impaler@5,2 attacks necromancer@5,4, impaler@5,2 attacks necromancer@7,2, shatter on Crystal@4,2",
  acts: [
    [`${BAZOOKA} attacks ${NECROMANCER_12}`, bazookaAttacksNecromancer(4, 0)],
    [`weapon on ${IMPALER}`, weaponOnImpaler(3, 1)],
    [
      `${IMPALER} attacks ${NECROMANCER_54}`,
      impalerAttacksNecromancerFrom600(2, 1),
    ],
    [
      `${IMPALER} attacks ${NECROMANCER_72}`,
      impalerAttacksNecromancerFrom440(1, 1),
    ],
    [`shatter on ${CRYSTAL}`, wins(shatterOnCrystal(0, 2))],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [...cantCelebrate([CRYSTAL], "Defeated")],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "weapon on impaler@5,2, bazooka@0,2 attacks necromancer@1,2, impaler@5,2 attacks necromancer@5,4, shatter on Crystal@4,2, impaler@5,2 attacks necromancer@7,2",
    acts: [
      [`weapon on ${IMPALER}`, weaponOnImpaler(4, 0)],
      [`${BAZOOKA} attacks ${NECROMANCER_12}`, bazookaAttacksNecromancer(3, 0)],
      [
        `${IMPALER} attacks ${NECROMANCER_54}`,
        impalerAttacksNecromancerFrom600(2, 1),
      ],
      [`shatter on ${CRYSTAL}`, shatterOnCrystal(1, 1)],
      [
        `${IMPALER} attacks ${NECROMANCER_72}`,
        wins(impalerAttacksNecromancerFrom440(0, 5)),
      ],
    ],
    ending: ENDING_2,
    rack: [null, null, null, null, null, null],
    gaps: [...cantCelebrate([CRYSTAL], "Defeated")],
  },
];

describe("challenge510 Push and Pull", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge510",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(TEAM_KILL));
        deepEqual(board.units(), [
          standing(BAZOOKA, 650, 650, "IdleFull"),
          standing(GRENADIER, 800, 800, "IdleFull"),
          standing(IMPALER, 800, 800, "IdleFull"),
          standing(VOIDMONK, 800, 800, "IdleFull"),
          standing(NECROMANCER_12, 200, 800, "IdleWeak"),
          standing(NECROMANCER_22, 240, 800, "IdleWeak"),
          standing(NECROMANCER_41, 200, 800, "IdleWeak"),
          standing(NECROMANCER_43, 200, 800, "IdleWeak"),
          standing(NECROMANCER_54, 600, 800, "Idle"),
          standing(NECROMANCER_72, 440, 800, "Idle"),
          standing(CRYSTAL, 9000, 9000, "IdleFull"),
        ]);
        deepEqual(board.game.rack, [
          "weapon",
          "shatter",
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
      [],
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge510",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [BAZOOKA, "0,1"],
            [BAZOOKA, "0,2"],
            [BAZOOKA, "0,1"],
            [BAZOOKA, "0,2"],
            [BAZOOKA, "0,1"],
          ],
          "0,3",
        );
      },
      [],
    ));

  it("wins: the bazooka knocks one out and pushes one in, the impaler with the weapon pulls one in and knocks one out, and the shatter takes the four round the crystal", () =>
    withBoard("challenge510", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge510", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
