// Super Challenge Pack 10/30, "Ammo Rush": a TF2 soldier, engineer and medic
// against a knight on 350, an archer on 200 and a knight's body at 7,3; stomp
// all three within 5 AP. See harness.ts for how the board is played and what
// each Step records, and expected.ts for what every challenge shares.
//
// A TF2 unit's stomp wins its action point back (re/README.md "The TF2 stomp's
// action point"), so once the knight and the archer are down one unit can walk
// from body to body for nothing: the knight's at 4,4, where the soldier's
// rocket knocks it back, the archer's at 6,4 and the other knight's at 7,3.
// The rocket only knocks the knight out after the engineer's upgrade
// (re/README.md "The TF2 engineer's upgrade"); without it the medic, walked up
// to 2,4, finishes him. Then the engineer or the medic shoots the archer from
// the knight's body and walks on over the other two.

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
  STEPS,
  STOMP_ALL,
  SUPER_PACK,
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

const SOLDIER = "tf2a-soldier@2,1";
const ENGINEER = "tf2a-engineer@2,0";
const MEDIC = "tf2a-medic@0,4";
const KNIGHT_33 = "knight@3,3";
const ARCHER = "archer@6,4";
const KNIGHT_73 = "knight@7,3";

const BAZOOKA_FIRE = "sound/DWF_Bazooka_Fire.mp3";
const SOLDIER_FIRE_MAIN = "sound/TF2_Soldier_Fire_Main.mp3";
const BAZOOKA_EXPLOSION = "sound/DWF_Bazooka_Explosion.mp3";
const DEATH_KNIGHT_ELEMENT = "sound/Civ_Death_Knight_Element.mp3";
const KO_PLAYER_STOMP = "sound/KO_Player_Stomp.mp3";
const DEATH_ARCHER_ELEMENT = "sound/Civ_Death_Archer_Element.mp3";
const MEDIC_ATTACK_MAIN = "sound/TF2_Medic_Attack_Main.mp3";

/** Who cheers when the board is won. */
const TEAM = [SOLDIER, ENGINEER, MEDIC];
/** Who's still standing on the other side to lose. */
const LOSERS: string[] = [];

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

/** tf2a-engineer@2,0 heals tf2a-soldier@2,1. */
function engineerHealsSoldier(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      clips: {
        [SOLDIER]: ["UpgradeWeapon", "IdleFull"],
        [ENGINEER]: ["IdleActive", "Ability", "IdleFull"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/TF2_WeaponUpgrade.mp3",
        "sound/TF2_Engineer_Build.mp3",
      ],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-engineer@2,0 moves to 4,0. */
function engineerMovesTo40(ap: number, ko: number, from: string): Step {
  return { ...moved(ENGINEER, "4,0", ap, from), koCount: [ko, ko] };
}

/** tf2a-soldier@2,1 attacks knight@3,3: knight@3,3 350 -> 0, knocked out, to 4,4. */
function soldierAttacksKnightFrom3501(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [KNIGHT_33]: { hp: [350, 0], knockedOut: true, at: ["3,3", "4,4"] },
      },
      clips: {
        [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT_33]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGE,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        DEATH_KNIGHT_ELEMENT,
      ],
      flyouts: [`350 over ${KNIGHT_33}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-engineer@2,0 moves to 4,4: knight@3,3 gone. */
function engineerMovesTo44(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [ENGINEER]: { at: [from, "4,4"] },
        [KNIGHT_33]: { removed: true },
      },
      clips: { [ENGINEER]: ["IdleActive", "IdleFull", "Deploy", "IdleFull"] },
      sounds: [
        SELECT,
        PONDER,
        KO_PLAYER_STOMP,
        "sound/DWF_Teleport_Core.mp3",
        "sound/DWF_Teleport_Core.mp3",
      ],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-engineer@2,0 attacks archer@6,4: archer@6,4 200 -> 0, knocked out. */
function engineerAttacksArcher(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [ARCHER]: { hp: [200, 0], knockedOut: true } },
      clips: {
        [ENGINEER]: ["IdleActive", "Attack", "IdleFull"],
        [ARCHER]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        "sound/TF2_Engineer_Attack_Main.mp3",
        DAMAGE,
        KO_PUNCH,
        DEATH_ARCHER_ELEMENT,
      ],
      flyouts: [`200 over ${ARCHER}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-engineer@2,0 moves to 6,4: archer@6,4 gone. */
function engineerMovesTo64(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [ENGINEER]: { at: [from, "6,4"] }, [ARCHER]: { removed: true } },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-medic@0,4 moves to 2,4. */
function medicMovesTo24(ap: number, ko: number, from: string): Step {
  return { ...moved(MEDIC, "2,4", ap, from), koCount: [ko, ko] };
}

/** tf2a-medic@0,4 moves to 4,4: knight@3,3 gone. */
function medicMovesTo44(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [MEDIC]: { at: [from, "4,4"] }, [KNIGHT_33]: { removed: true } },
      clips: { [MEDIC]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-medic@0,4 attacks archer@6,4: archer@6,4 200 -> 0, knocked out. */
function medicAttacksArcher(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [ARCHER]: { hp: [200, 0], knockedOut: true } },
      clips: {
        [MEDIC]: ["IdleActive", "Attack", "IdleFull"],
        [ARCHER]: [
          "Damaged",
          "Damaged",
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
        MEDIC_ATTACK_MAIN,
        DAMAGE,
        DAMAGE,
        DAMAGE,
        DAMAGE,
        DAMAGE,
        DAMAGE,
        KO_PUNCH,
        DEATH_ARCHER_ELEMENT,
      ],
      flyouts: [`200 over ${ARCHER}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-medic@0,4 moves to 6,4: archer@6,4 gone. */
function medicMovesTo64(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [MEDIC]: { at: [from, "6,4"] }, [ARCHER]: { removed: true } },
      clips: { [MEDIC]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-soldier@2,1 attacks knight@3,3: knight@3,3 350 -> 50, to 4,4. */
function soldierAttacksKnightFrom3502(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT_33]: { hp: [350, 50], at: ["3,3", "4,4"] } },
      clips: {
        [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT_33]: ["DamagedMagic", "IdleWeak"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGE,
        BAZOOKA_EXPLOSION,
      ],
      flyouts: [`300 over ${KNIGHT_33}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-medic@0,4 attacks knight@3,3: knight@3,3 50 -> 0, knocked out. */
function medicAttacksKnightFrom50(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT_33]: { hp: [50, 0], knockedOut: true } },
      clips: {
        [MEDIC]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT_33]: [
          "Damaged",
          "Damaged",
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
        MEDIC_ATTACK_MAIN,
        DAMAGE,
        DAMAGE,
        DAMAGE,
        DAMAGE,
        DAMAGE,
        DAMAGE,
        KO_PUNCH,
        DEATH_KNIGHT_ELEMENT,
      ],
      flyouts: [`50 over ${KNIGHT_33}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-medic@0,4 attacks knight@3,3: knight@3,3 350 -> 150. */
function medicAttacksKnightFrom350(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: { [KNIGHT_33]: { hp: [350, 150] } },
      clips: {
        [MEDIC]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT_33]: [
          "DamagedMagic",
          "DamagedMagic",
          "DamagedMagic",
          "DamagedMagic",
          "DamagedMagic",
          "DamagedMagic",
          "IdleWeak",
        ],
      },
      sounds: [
        SELECT,
        PONDER,
        MEDIC_ATTACK_MAIN,
        DAMAGE,
        DAMAGE,
        DAMAGE,
        DAMAGE,
        DAMAGE,
        DAMAGE,
      ],
      flyouts: [`200 over ${KNIGHT_33}`],
    }),
    koCount: [ko, ko],
  };
}

/** tf2a-soldier@2,1 attacks knight@3,3: knight@3,3 150 -> 0, knocked out, to 4,4. */
function soldierAttacksKnightFrom150(ap: number, ko: number): Step {
  return {
    ...step(ap, {
      units: {
        [KNIGHT_33]: { hp: [150, 0], knockedOut: true, at: ["3,3", "4,4"] },
      },
      clips: {
        [SOLDIER]: ["IdleActive", "Attack", "IdleFull"],
        [KNIGHT_33]: ["KnockedOut", "KnockedOutIdle"],
      },
      sounds: [
        SELECT,
        PONDER,
        BAZOOKA_FIRE,
        SOLDIER_FIRE_MAIN,
        DAMAGE,
        KO_PUNCH,
        BAZOOKA_EXPLOSION,
        DEATH_KNIGHT_ELEMENT,
      ],
      flyouts: [`150 over ${KNIGHT_33}`],
    }),
    koCount: [ko, ko + 1],
  };
}

/** tf2a-engineer@2,0 moves to 7,3: knight@7,3 gone. */
function engineerMovesTo73(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: {
        [ENGINEER]: { at: [from, "7,3"] },
        [KNIGHT_73]: { removed: true },
      },
      clips: { [ENGINEER]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

/** tf2a-medic@0,4 moves to 7,3: knight@7,3 gone. */
function medicMovesTo73(ap: number, ko: number, from: string): Step {
  return {
    ...step(ap, {
      units: { [MEDIC]: { at: [from, "7,3"] }, [KNIGHT_73]: { removed: true } },
      clips: { [MEDIC]: ["IdleActive", "Move", "IdleFull"] },
      sounds: [SELECT, PONDER, STEPS, KO_PLAYER_STOMP],
    }),
    koCount: [ko, ko],
    ap: [ap + 0, ap],
  };
}

const ENDING_1: Record<string, string> = {
  [SOLDIER]: "Cheer",
  [ENGINEER]: "Cheer",
  [MEDIC]: "Cheer",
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
    "challenge514",
    ending,
    NEXT_OR_BACK,
    nextBoard("challenge507", SUPER_PACK),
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
  name: "tf2a-engineer@2,0 heals tf2a-soldier@2,1, tf2a-engineer@2,0 moves to 4,0, tf2a-soldier@2,1 attacks knight@3,3, tf2a-engineer@2,0 moves to 4,4, tf2a-engineer@2,0 attacks archer@6,4, tf2a-engineer@2,0 moves to 6,4, tf2a-engineer@2,0 moves to 7,3",
  acts: [
    [`${ENGINEER} heals ${SOLDIER}`, engineerHealsSoldier(4, 0)],
    [`${ENGINEER} moves to 4,0`, engineerMovesTo40(3, 0, "2,0")],
    [`${SOLDIER} attacks ${KNIGHT_33}`, soldierAttacksKnightFrom3501(2, 0)],
    [`${ENGINEER} moves to 4,4`, engineerMovesTo44(2, 1, "4,0")],
    [`${ENGINEER} attacks ${ARCHER}`, engineerAttacksArcher(1, 1)],
    [`${ENGINEER} moves to 6,4`, engineerMovesTo64(1, 2, "4,4")],
    [`${ENGINEER} moves to 7,3`, wins(engineerMovesTo73(1, 2, "6,4"))],
  ],
  ending: ENDING_1,
  rack: [null, null, null, null, null, null],
  gaps: [...TF2_SOUNDS_MISSING],
};

// Every other way to win the search found (see the top of expected.ts).
const OTHER_WINS: Line[] = [
  {
    name: "tf2a-medic@0,4 moves to 2,4, tf2a-engineer@2,0 heals tf2a-soldier@2,1, tf2a-soldier@2,1 attacks knight@3,3, tf2a-medic@0,4 moves to 4,4, tf2a-medic@0,4 attacks archer@6,4, tf2a-medic@0,4 moves to 6,4, tf2a-medic@0,4 moves to 7,3",
    acts: [
      [`${MEDIC} moves to 2,4`, medicMovesTo24(4, 0, "0,4")],
      [`${ENGINEER} heals ${SOLDIER}`, engineerHealsSoldier(3, 0)],
      [`${SOLDIER} attacks ${KNIGHT_33}`, soldierAttacksKnightFrom3501(2, 0)],
      [`${MEDIC} moves to 4,4`, medicMovesTo44(2, 1, "2,4")],
      [`${MEDIC} attacks ${ARCHER}`, medicAttacksArcher(1, 1)],
      [`${MEDIC} moves to 6,4`, medicMovesTo64(1, 2, "4,4")],
      [`${MEDIC} moves to 7,3`, wins(medicMovesTo73(1, 2, "6,4"))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-medic@0,4 moves to 2,4, tf2a-soldier@2,1 attacks knight@3,3, tf2a-medic@0,4 attacks knight@3,3, tf2a-medic@0,4 moves to 4,4, tf2a-medic@0,4 attacks archer@6,4, tf2a-medic@0,4 moves to 6,4, tf2a-medic@0,4 moves to 7,3",
    acts: [
      [`${MEDIC} moves to 2,4`, medicMovesTo24(4, 0, "0,4")],
      [`${SOLDIER} attacks ${KNIGHT_33}`, soldierAttacksKnightFrom3502(3, 0)],
      [`${MEDIC} attacks ${KNIGHT_33}`, medicAttacksKnightFrom50(2, 0)],
      [`${MEDIC} moves to 4,4`, medicMovesTo44(2, 1, "2,4")],
      [`${MEDIC} attacks ${ARCHER}`, medicAttacksArcher(1, 1)],
      [`${MEDIC} moves to 6,4`, medicMovesTo64(1, 2, "4,4")],
      [`${MEDIC} moves to 7,3`, wins(medicMovesTo73(1, 2, "6,4"))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
  {
    name: "tf2a-medic@0,4 moves to 2,4, tf2a-medic@0,4 attacks knight@3,3, tf2a-soldier@2,1 attacks knight@3,3, tf2a-medic@0,4 moves to 4,4, tf2a-medic@0,4 attacks archer@6,4, tf2a-medic@0,4 moves to 6,4, tf2a-medic@0,4 moves to 7,3",
    acts: [
      [`${MEDIC} moves to 2,4`, medicMovesTo24(4, 0, "0,4")],
      [`${MEDIC} attacks ${KNIGHT_33}`, medicAttacksKnightFrom350(3, 0)],
      [`${SOLDIER} attacks ${KNIGHT_33}`, soldierAttacksKnightFrom150(2, 0)],
      [`${MEDIC} moves to 4,4`, medicMovesTo44(2, 1, "2,4")],
      [`${MEDIC} attacks ${ARCHER}`, medicAttacksArcher(1, 1)],
      [`${MEDIC} moves to 6,4`, medicMovesTo64(1, 2, "4,4")],
      [`${MEDIC} moves to 7,3`, wins(medicMovesTo73(1, 2, "6,4"))],
    ],
    ending: ENDING_1,
    rack: [null, null, null, null, null, null],
    gaps: [...TF2_SOUNDS_MISSING],
  },
];

describe("challenge514 Ammo Rush", () => {
  it("opens on its goal note, then plays once the note is tapped", () =>
    withBoard(
      "challenge514",
      async (board) => {
        await board.run(1000);
        deepEqual(board.note(), goalNote(STOMP_ALL));
        deepEqual(board.units(), [
          standing(SOLDIER, 800, 800, "IdleFull"),
          standing(ENGINEER, 800, 800, "IdleFull"),
          standing(MEDIC, 800, 800, "IdleFull"),
          standing(KNIGHT_33, 350, 1000, "IdleWeak"),
          standing(ARCHER, 200, 800, "IdleWeak"),
          {
            ...standing(KNIGHT_73, 0, 1000, "KnockedOutIdle"),
            knockedOut: true,
          },
        ]);
        deepEqual(board.game.rack, [null, null, null, null, null, null]);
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
      [...TF2_SOUNDS_MISSING],
    ));

  it("runs out of action points: a note points at the wheel, which takes moves back", () =>
    withBoard(
      "challenge514",
      async (board) => {
        await board.tapNote();
        await runsOutOfActionPoints(
          board,
          [
            [SOLDIER, "0,1"],
            [SOLDIER, "2,1"],
            [SOLDIER, "0,1"],
            [SOLDIER, "2,1"],
            [SOLDIER, "0,1"],
          ],
          "1,0",
        );
      },
      [...TF2_SOUNDS_MISSING],
    ));

  it("wins: the engineer upgrades the soldier, whose rocket knocks the knight out, then shoots the archer and walks over all three bodies", () =>
    withBoard("challenge514", (board) => plays(board, MAIN), MAIN.gaps));

  describe("other ways to win", () => {
    for (const line of OTHER_WINS) {
      it(line.name, () =>
        withBoard("challenge514", (board) => plays(board, line), line.gaps),
      );
    }
  });
});
