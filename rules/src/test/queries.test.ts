import { test } from "node:test";
import { equal, ok } from "node:assert/strict";

import {
  manhattanDistance,
  effectiveMoveRange,
  computeMoveRange,
  hasLineOfSight,
  blockerOf,
  computeAttackTargets,
  isBigAttack,
  isWounded,
} from "../queries.js";
import {
  createUnit,
  unitStats,
  gameState,
  gameSettings,
  buffSpec,
} from "./fixtures.js";

test("manhattanDistance", () => {
  equal(manhattanDistance({ x: 1, y: 1 }, { x: 4, y: 3 }), 5);
  equal(manhattanDistance({ x: 2, y: 2 }, { x: 2, y: 2 }), 0);
});

test("effectiveMoveRange: a Speed premium square under the unit adds its bonus", () => {
  const unit = createUnit("u", unitStats({ moveRange: 3 }), 0, 2, 2);

  // Standing on the Speed tile: base 3 + premiumTileAmounts.speed (2).
  equal(
    effectiveMoveRange(
      gameState([unit], {
        premiumTiles: [
          { type: "Power", x: 5, y: 5 }, // a non-matching tile is skipped
          { type: "Speed", x: 2, y: 2 },
        ],
      }),
      unit,
    ),
    5,
  );

  // A Speed tile elsewhere (same column, different row) is not "under" the unit.
  equal(
    effectiveMoveRange(
      gameState([unit], { premiumTiles: [{ type: "Speed", x: 2, y: 3 }] }),
      unit,
    ),
    3,
  );

  // Right tile, wrong type - no bonus.
  equal(
    effectiveMoveRange(
      gameState([unit], { premiumTiles: [{ type: "Defense", x: 2, y: 2 }] }),
      unit,
    ),
    3,
  );

  // On a Speed tile but the ruleset defines no `speed` amount -> falls back to 0.
  equal(
    effectiveMoveRange(
      gameState([unit], {
        settings: gameSettings({ premiumTileAmounts: {} }),
        premiumTiles: [{ type: "Speed", x: 2, y: 2 }],
      }),
      unit,
    ),
    3,
  );
});

test("computeMoveRange: a Speed square extends the BFS by its bonus", () => {
  const unit = createUnit("u", unitStats({ moveRange: 1 }), 0, 0, 0);
  const reach = computeMoveRange(
    gameState([unit], { premiumTiles: [{ type: "Speed", x: 0, y: 0 }] }),
    unit,
  );

  // Range 1 + 2 = 3: the far orthogonal tile is now reachable.
  ok(reach.has("3,0"));
  ok(reach.has("0,3"));
});

test("computeMoveRange: BFS out to moveRange, staying on the board", () => {
  const unit = createUnit("u", unitStats({ moveRange: 1 }), 0, 0, 0);
  const state = gameState([unit]);
  const reach = computeMoveRange(state, unit);

  // From a corner with range 1: only the two in-bounds orthogonal tiles.
  ok(reach.has("1,0"));
  ok(reach.has("0,1"));
  ok(!reach.has("0,0")); // its own tile isn't a destination
  ok(!reach.has("-1,0")); // off board
  equal(reach.size, 2);
});

test("computeMoveRange: can pass through an occupied tile but not stop on it", () => {
  const mover = createUnit("m", unitStats({ moveRange: 2 }), 0, 2, 2);
  const blocker = createUnit("b", unitStats(), 1, 3, 2);
  const state = gameState([mover, blocker]);
  const reach = computeMoveRange(state, mover);

  ok(!reach.has("3,2"), "cannot stop on the blocker's tile");
  ok(reach.has("4,2"), "but can pass through it to the tile beyond");
});

test("hasLineOfSight: an enemy in between blocks, an ally doesn't", () => {
  const shooter = createUnit("s", unitStats(), 0, 1, 2);
  const blocker = createUnit("b", unitStats(), 1, 3, 2);
  const state = gameState([shooter, blocker]);

  equal(hasLineOfSight(state, shooter, { x: 5, y: 2 }), false);
  equal(hasLineOfSight(state, shooter, { x: 1, y: 0 }), true);

  blocker.player = 0;
  equal(hasLineOfSight(state, shooter, { x: 5, y: 2 }), true);
});

test("hasLineOfSight: an enemy blocks when the path bends 45° or less at its tile", () => {
  // (0,0) -> (2,1): both (1,0) and (1,1) sit 45° off the path, so either
  // blocks; (2,0) is 90° off and doesn't.
  const shooter = createUnit("s", unitStats(), 0, 0, 0);
  const at = (x: number, y: number) =>
    hasLineOfSight(
      gameState([shooter, createUnit("e", unitStats(), 1, x, y)]),
      shooter,
      { x: 2, y: 1 },
    );
  equal(at(1, 0), false);
  equal(at(1, 1), false);
  equal(at(2, 0), true);
  equal(at(0, 1), true);

  // (0,0) -> (2,2): only the tile on the diagonal is within 45°.
  const diag = (x: number, y: number) =>
    hasLineOfSight(
      gameState([shooter, createUnit("e", unitStats(), 1, x, y)]),
      shooter,
      { x: 2, y: 2 },
    );
  equal(diag(1, 1), false);
  equal(diag(1, 0), true);
  equal(diag(2, 1), true);
});

test("hasLineOfSight: an ignoresBlockers attack lobs over enemies", () => {
  const grenadier = createUnit(
    "g",
    unitStats({ attack: { ignoresBlockers: true } }),
    0,
    1,
    2,
  );
  const blocker = createUnit("b", unitStats(), 1, 2, 2);
  equal(
    hasLineOfSight(gameState([grenadier, blocker]), grenadier, { x: 3, y: 2 }),
    true,
  );
});

test("computeAttackTargets: enemies within min..max range and in sight", () => {
  const shooter = createUnit(
    "s",
    unitStats({ minRange: 2, maxRange: 3 }),
    0,
    0,
    0,
  );
  const tooClose = createUnit("close", unitStats(), 1, 1, 0); // dist 1 < minRange
  const tooFar = createUnit("far", unitStats(), 1, 0, 4); // dist 4 > maxRange
  const inRange = createUnit("mid", unitStats(), 1, 0, 3); // dist 3, clear column
  const ally = createUnit("ally", unitStats(), 0, 3, 0); // friendly, ignored
  const state = gameState([shooter, tooClose, tooFar, inRange, ally]);

  const ids = computeAttackTargets(state, shooter).map((t) => t.id);
  equal(ids.length, 1);
  equal(ids[0], inRange.id);
});

test("computeAttackTargets: a unit blocking line of sight is not attackable", () => {
  const shooter = createUnit("s", unitStats({ maxRange: 4 }), 0, 0, 0);
  const wall = createUnit("wall", unitStats(), 1, 2, 0);
  const behind = createUnit("behind", unitStats(), 1, 4, 0);
  const state = gameState([shooter, wall, behind]);

  const ids = computeAttackTargets(state, shooter).map((t) => t.id);
  ok(ids.includes(wall.id));
  ok(!ids.includes(behind.id));
});

test("computeAttackTargets: shoots past an ally in the way (challenge082, Cluster Bomb)", () => {
  // Wizard (2,1), its own knight (3,1), the void monk (4,1) - one row.
  const wizard = createUnit("wizard", unitStats({ maxRange: 2 }), 0, 2, 1);
  const knight = createUnit("knight", unitStats(), 0, 3, 1);
  const voidmonk = createUnit("voidmonk", unitStats(), 1, 4, 1);
  const state = gameState([wizard, knight, voidmonk]);

  const ids = computeAttackTargets(state, wizard).map((t) => t.id);
  equal(ids.length, 1);
  equal(ids[0], voidmonk.id);
});

test("isBigAttack: effective Power at least base Power x the threshold", () => {
  // The TF2 team's 1.6: a Power square (+100) takes a 100-Power scout to 200.
  const scout = createUnit(
    "scout",
    unitStats({ power: 100, bigAttackMultiplierThreshold: 1.6 }),
    0,
    0,
    0,
  );
  equal(isBigAttack(gameState([scout]), scout), false);
  equal(
    isBigAttack(
      gameState([scout], { premiumTiles: [{ type: "Power", x: 0, y: 0 }] }),
      scout,
    ),
    true,
  );

  // Everyone else's 2.5, reached exactly - the test is >=, not >.
  const knight = createUnit("knight", unitStats({ power: 100 }), 0, 1, 0);
  knight.buffs = [
    {
      spec: buffSpec({
        effects: [
          { kind: "modifyStat", stat: "power", mode: "multiply", value: 2.5 },
        ],
      }),
      sourceUnitId: knight.id,
    },
  ];
  equal(isBigAttack(gameState([knight]), knight), true);
});

test("isBigAttack: the threshold is a float32, so 1.6 x 100 is just over 160", () => {
  const withPowerAdd = (value: number) => {
    const unit = createUnit(
      "u",
      unitStats({ power: 100, bigAttackMultiplierThreshold: 1.6 }),
      0,
      0,
      0,
    );
    unit.buffs = [
      {
        spec: buffSpec({
          effects: [{ kind: "modifyStat", stat: "power", mode: "add", value }],
        }),
        sourceUnitId: unit.id,
      },
    ];
    return unit;
  };
  const at160 = withPowerAdd(60);
  equal(isBigAttack(gameState([at160]), at160), false);
  const at165 = withPowerAdd(65);
  equal(isBigAttack(gameState([at165]), at165), true);
});

test("isWounded: at or below half its max HP", () => {
  const unit = createUnit("u", unitStats({ hitpoints: 1000 }), 0, 0, 0);
  const at = (hp: number) => {
    unit.hp = hp;
    return isWounded(unit);
  };
  equal(at(1000), false);
  equal(at(505), false);
  equal(at(500), true); // the original's test is <=, not <
  equal(at(495), true);
  equal(at(0), true);

  // The max HP the unit has now, not its type's: a wraith grown to 1100.
  unit.maxHp = 1100;
  equal(at(555), false);
  equal(at(550), true);
});

test("isWounded: the fraction is a float32, so a hair over half rounds down to it", () => {
  // 2^24 + 1 over 2^25 is 0.5 + 2^-25, which a float32 can't hold.
  const unit = createUnit("u", unitStats({ hitpoints: 2 ** 25 }), 0, 0, 0);
  unit.hp = 2 ** 24 + 1;
  equal(isWounded(unit), true);
});

test("isWounded: an <Inanimate/> unit (a crystal) only at or below a quarter", () => {
  const crystal = createUnit(
    "Crystal",
    unitStats({ hitpoints: 1000, inanimate: true }),
    1,
    0,
    0,
  );
  const at = (hp: number) => {
    crystal.hp = hp;
    return isWounded(crystal);
  };
  equal(at(500), false);
  equal(at(255), false);
  equal(at(250), true);
});

test("blockerOf: of several enemies in the way, the first one in the last row the box holds one", () => {
  // From 0,0 to 4,1 every one of these bends the path 45° or less.
  const shooter = createUnit("s", unitStats(), 0, 0, 0);
  const front = createUnit("f", unitStats(), 1, 1, 0);
  const left = createUnit("l", unitStats(), 1, 2, 1);
  const right = createUnit("r", unitStats(), 1, 3, 1);
  const state = gameState([shooter, front, left, right]);
  equal(blockerOf(state, shooter, { x: 4, y: 1 }), left);
  equal(blockerOf(gameState([shooter]), shooter, { x: 4, y: 1 }), null);
});
