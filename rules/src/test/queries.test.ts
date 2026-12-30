import { test } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import {
  manhattanDistance,
  isTeleporterSquare,
  effectiveMoveRange,
  computeMoveRange,
  hasLineOfSight,
  blockerOf,
  computeAttackTargets,
  inAttackReach,
  isBigAttack,
  isWounded,
  lungeLanding,
  spikesFraction,
  attackRange,
} from "../queries.js";
import {
  createUnit,
  unitStats,
  gameState,
  gameSettings,
  buffSpec,
  armorSpec,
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

test("effectiveMoveRange: each buff's MoveRange bends it after the square, in order, truncated after each - the sandvich's +2", () => {
  const sandvich = buffSpec({
    name: "tf2-sandwich",
    effects: [
      { kind: "modifyStat", stat: "moveRange", mode: "add", value: 2 },
      // Another stat's effect leaves it be.
      { kind: "modifyStat", stat: "power", mode: "add", value: 100 },
    ],
    consume: "onMove",
  });
  const unit = createUnit("u", unitStats({ moveRange: 3 }), 0, 2, 2);
  unit.buffs.push({ spec: sandvich, sourceUnitId: unit.id });
  equal(effectiveMoveRange(gameState([unit]), unit), 5);

  // No shipped buff multiplies it, but one would apply after the ones
  // before it, truncating: (3 + 2 + 2) x 1.5 = 10.5 -> 10 on a Speed
  // square, where the square counts first. Square last would be 9; the
  // buffs the other way round, 3 x 1.5 = 4 then + 2 + 2 = 8.
  const stretch = buffSpec({
    effects: [
      { kind: "modifyStat", stat: "moveRange", mode: "multiply", value: 1.5 },
    ],
  });
  unit.buffs.push({ spec: stretch, sourceUnitId: unit.id });
  equal(
    effectiveMoveRange(
      gameState([unit], { premiumTiles: [{ type: "Speed", x: 2, y: 2 }] }),
      unit,
    ),
    10,
  );
});

test("computeMoveRange: a sandvich's +2 reaches two squares further", () => {
  const unit = createUnit("u", unitStats({ moveRange: 1 }), 0, 0, 0);
  unit.buffs.push({
    spec: buffSpec({
      effects: [
        { kind: "modifyStat", stat: "moveRange", mode: "add", value: 2 },
      ],
      consume: "onMove",
    }),
    sourceUnitId: unit.id,
  });
  const range = computeMoveRange(gameState([unit]), unit);
  ok(range.has("3,0"));
  ok(range.has("1,2"));
  ok(!range.has("4,0"));
});

test("spikesFraction: each buff's Spikes in order, truncated after each, as a float32 share capped at 1", () => {
  const spikes = (mode: "add" | "multiply", value: number) => ({
    spec: buffSpec({
      effects: [
        { kind: "modifyStat", stat: "spikes", mode, value },
        // Another stat's effect leaves it be.
        { kind: "modifyStat", stat: "power", mode: "add", value: 100 },
      ],
    }),
    sourceUnitId: 0,
  });
  equal(spikesFraction({ buffs: [] }), 0);
  // The spike armor's 33 x 0.01f, a hair under 0.33.
  equal(spikesFraction({ buffs: [spikes("add", 33)] }), 0.32999998331069946);
  // 33 x 1.5 = 49.5 -> 49, + 33 = 82; untruncated it would be 82.5.
  equal(
    spikesFraction({
      buffs: [spikes("add", 33), spikes("multiply", 1.5), spikes("add", 33)],
    }),
    Math.fround(82 * Math.fround(0.01)),
  );
  equal(spikesFraction({ buffs: [spikes("add", 150)] }), 1);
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

/** Teleporter squares at these tiles, spelled the way the boards do (both spellings ship). */
const teleporters = (...tiles: [number, number][]) =>
  tiles.map(([x, y], i) => ({
    type: i % 2 ? "Teleporter" : "teleporter",
    x,
    y,
  }));

test("isTeleporterSquare: only a Teleporter square, in either case", () => {
  const state = gameState([], {
    premiumTiles: [
      ...teleporters([1, 1], [5, 3]),
      { type: "Speed", x: 2, y: 2 },
    ],
  });
  equal(isTeleporterSquare(state, 1, 1), true);
  equal(isTeleporterSquare(state, 5, 3), true);
  equal(isTeleporterSquare(state, 2, 2), false, "another kind of square");
  equal(isTeleporterSquare(state, 1, 2), false, "no square");
});

test("computeMoveRange: from a Teleporter square, every other one however far, on top of its walk", () => {
  const unit = createUnit("u", unitStats({ moveRange: 1 }), 0, 0, 0);
  const reach = computeMoveRange(
    gameState([unit], {
      premiumTiles: [
        ...teleporters([0, 0], [8, 4], [4, 2]),
        { type: "Speed", x: 6, y: 0 },
      ],
    }),
    unit,
  );
  deepEqual([...reach].sort(), ["0,1", "1,0", "4,2", "8,4"]);
});

test("computeMoveRange: off a Teleporter square, the far ones are out of reach", () => {
  const unit = createUnit("u", unitStats({ moveRange: 1 }), 0, 1, 0);
  const reach = computeMoveRange(
    gameState([unit], { premiumTiles: teleporters([0, 0], [8, 4]) }),
    unit,
  );
  ok(reach.has("0,0"), "an adjacent one is still a plain step");
  ok(!reach.has("8,4"));
});

test("computeMoveRange: a far Teleporter square must be free, or hold a body to stomp", () => {
  const unit = createUnit("u", unitStats({ moveRange: 1 }), 0, 0, 0);
  const standing = createUnit("s", unitStats(), 1, 8, 4);
  const body = createUnit("b", unitStats(), 1, 8, 0);
  body.knockedOut = true;
  const reach = computeMoveRange(
    gameState([unit, standing, body], {
      premiumTiles: teleporters([0, 0], [8, 4], [8, 0]),
    }),
    unit,
  );
  ok(!reach.has("8,4"), "a standing unit's");
  ok(reach.has("8,0"), "a body's");
});

test("computeMoveRange: a unit with no move range can't teleport either", () => {
  const unit = createUnit("u", unitStats({ moveRange: 0 }), 0, 0, 0);
  const reach = computeMoveRange(
    gameState([unit], { premiumTiles: teleporters([0, 0], [8, 4]) }),
    unit,
  );
  equal(reach.size, 0);
});

test("computeMoveRange: can pass through an occupied tile but not stop on it", () => {
  const mover = createUnit("m", unitStats({ moveRange: 2 }), 0, 2, 2);
  const blocker = createUnit("b", unitStats(), 1, 3, 2);
  const state = gameState([mover, blocker]);
  const reach = computeMoveRange(state, mover);

  ok(!reach.has("3,2"), "cannot stop on the blocker's tile");
  ok(reach.has("4,2"), "but can pass through it to the tile beyond");
});

/** Deploy-zone squares for `player` at these tiles. */
const zone = (player: number, ...tiles: [number, number][]) =>
  tiles.map(([x, y]) => ({ x, y, player }));

test("computeMoveRange: never onto the other side's deploy zone, not even to stomp a body there - but over it, and onto its own side's", () => {
  const mover = createUnit("m", unitStats({ moveRange: 2 }), 0, 2, 2);
  const fallen = createUnit("f", unitStats(), 1, 2, 3);
  fallen.knockedOut = true;
  const state = gameState([mover, fallen], {
    deployZone: [...zone(1, [3, 2], [2, 3]), ...zone(0, [1, 2])],
  });
  const reach = computeMoveRange(state, mover);

  ok(!reach.has("3,2"), "the other side's square");
  ok(reach.has("4,2"), "the square past it");
  ok(!reach.has("2,3"), "the other side's square, with a body on it");
  ok(reach.has("1,2"), "its own side's square");

  // The same squares the other way round for the other side.
  const theirs = createUnit("t", unitStats({ moveRange: 1 }), 1, 1, 1);
  const theirReach = computeMoveRange(
    gameState([theirs], { deployZone: state.deployZone }),
    theirs,
  );
  ok(!theirReach.has("1,2"), "their other side's square");
});

test("computeMoveRange: no Teleporter jump onto the other side's deploy zone", () => {
  const unit = createUnit("u", unitStats({ moveRange: 1 }), 0, 0, 0);
  const reach = computeMoveRange(
    gameState([unit], {
      premiumTiles: teleporters([0, 0], [8, 4], [8, 0]),
      deployZone: zone(1, [8, 4]),
    }),
    unit,
  );
  ok(!reach.has("8,4"), "in their zone");
  ok(reach.has("8,0"), "outside it");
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

/** The TF2 sniper: MaxRange 1 and `<BonusRange X="7"/>` - his whole row. */
const sniperStats = (over: Parameters<typeof unitStats>[0] = {}) =>
  unitStats({
    maxRange: 1,
    bonusRange: { xMin: -7, xMax: 7, yMin: 0, yMax: 0 },
    ...over,
  });

test("inAttackReach: a BonusRange reaches along the unit's own row, out to MaxRange plus the box's edge on each side", () => {
  const sniper = createUnit("sniper", sniperStats(), 0, 4, 2);
  // His row, both ways, to the board's edges and beyond: 1 + 7 = 8.
  for (const x of [0, 1, 2, 3, 5, 6, 7, 8]) {
    ok(inAttackReach(sniper, { x, y: 2 }), `${x},2`);
  }
  const atEdge = createUnit("s", sniperStats(), 0, 0, 2);
  ok(inAttackReach(atEdge, { x: 8, y: 2 }), "8 away");
  ok(!inAttackReach(atEdge, { x: 9, y: 2 }), "9 away");
  // Nowhere else beyond his MaxRange: not his column, not a diagonal.
  ok(inAttackReach(sniper, { x: 4, y: 3 }), "beside him, MaxRange");
  ok(!inAttackReach(sniper, { x: 4, y: 4 }), "two up");
  ok(!inAttackReach(sniper, { x: 5, y: 3 }), "diagonal");
  ok(!inAttackReach(sniper, { x: 7, y: 3 }), "a row off");
});

test("inAttackReach: each side of the box counts on its own side, and Y reaches up and down the column", () => {
  // The dragon's kind of box: three more to the left, none to the right.
  const lefty = createUnit(
    "l",
    unitStats({
      maxRange: 1,
      bonusRange: { xMin: -3, xMax: 0, yMin: -1, yMax: 2 },
    }),
    0,
    4,
    1,
  );
  ok(inAttackReach(lefty, { x: 0, y: 1 }), "1 + 3 to the left");
  ok(!inAttackReach(lefty, { x: 6, y: 1 }), "only 1 to the right");
  ok(inAttackReach(lefty, { x: 4, y: 4 }), "1 + 2 up");
  ok(!inAttackReach(lefty, { x: 4, y: 5 }), "not 4 up");
  ok(inAttackReach(lefty, { x: 4, y: -1 }), "1 + 1 down");
  ok(!inAttackReach(lefty, { x: 4, y: -2 }), "not 3 down");
});

test("inAttackReach: no box adds nothing, and MinRange still holds", () => {
  const plain = createUnit("p", unitStats({ maxRange: 2 }), 0, 4, 2);
  ok(inAttackReach(plain, { x: 6, y: 2 }));
  ok(!inAttackReach(plain, { x: 7, y: 2 }));
  const choosy = createUnit(
    "c",
    sniperStats({ minRange: 2, maxRange: 3 }),
    0,
    4,
    2,
  );
  ok(!inAttackReach(choosy, { x: 5, y: 2 }), "under its MinRange");
  ok(inAttackReach(choosy, { x: 8, y: 2 }), "along the row past MaxRange");
});

test("computeAttackTargets: the sniper aims at any enemy in his row - the first one there, as an enemy in between still blocks the shot", () => {
  const sniper = createUnit("sniper", sniperStats(), 0, 0, 2);
  const near = createUnit("near", unitStats(), 1, 3, 2);
  const behind = createUnit("behind", unitStats(), 1, 7, 2);
  const otherRow = createUnit("other", unitStats(), 1, 5, 3);
  const ally = createUnit("ally", unitStats(), 0, 2, 2);
  const state = gameState([sniper, near, behind, otherRow, ally]);

  // Past his own ally, which never blocks.
  deepEqual(
    computeAttackTargets(state, sniper).map((t) => t.id),
    [near.id],
  );
  state.units = state.units.filter((u) => u !== near);
  deepEqual(
    computeAttackTargets(state, sniper).map((t) => t.id),
    [behind.id],
  );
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

/** The TF2 spy: `untargettableAtRangeIfAlive`, his cloak. */
const spy = (x: number, y: number) =>
  createUnit("spy", unitStats({ untargettableAtRangeIfAlive: true }), 1, x, y);

test("computeAttackTargets: a standing spy can't be aimed at from more than one square away, diagonals counting 2", () => {
  const shooter = createUnit("s", unitStats({ maxRange: 3 }), 0, 2, 2);
  const plain = createUnit("plain", unitStats(), 1, 2, 4);
  const ids = (target: ReturnType<typeof spy>) =>
    computeAttackTargets(gameState([shooter, plain, target]), shooter).map(
      (t) => t.id,
    );
  // Two away in the column, then diagonally beside him: out of reach for
  // the cloak, while the plain unit as far away still is a target.
  const far = spy(4, 2);
  deepEqual(ids(far), [plain.id]);
  const diagonal = spy(3, 3);
  deepEqual(ids(diagonal), [plain.id]);
  // Right beside him, even a ranged unit can aim at him.
  const beside = spy(3, 2);
  deepEqual(ids(beside), [plain.id, beside.id]);
});

test("computeAttackTargets: a pyro (canTargetStealthedUnits) aims at a spy at range", () => {
  const pyro = createUnit(
    "pyro",
    unitStats({ maxRange: 2, canTargetStealthedUnits: true }),
    0,
    2,
    2,
  );
  const target = spy(4, 2);
  deepEqual(
    computeAttackTargets(gameState([pyro, target]), pyro).map((t) => t.id),
    [target.id],
  );
});

test("computeAttackTargets: a knocked-out spy's body can be aimed at from range", () => {
  const wraith = createUnit(
    "wraith",
    unitStats({ maxRange: 3, soulLeech: true }),
    0,
    2,
    2,
  );
  const body = spy(4, 2);
  body.knockedOut = true;
  deepEqual(
    computeAttackTargets(gameState([wraith, body]), wraith).map((t) => t.id),
    [body.id],
  );
});

test("computeAttackTargets: a chieftain can't lunge at a cloaked spy", () => {
  const chief = chieftain(1, 2);
  const target = spy(4, 2);
  equal(computeAttackTargets(gameState([chief, target]), chief).length, 0);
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

test("isBigAttack: a hit that's the second or later of a Shaolin combo makes it big, whatever its Power", () => {
  const shadow = createUnit("sh-shadow", unitStats({ power: 100 }), 0, 0, 0);
  const state = gameState([shadow]);
  const hits = (...combos: number[]) =>
    combos.map((combo) => ({
      unitId: 1,
      damage: 100,
      hpBefore: 1000,
      hpAfter: 900,
      knockedOut: false,
      blockedByBarrier: false,
      combo,
    }));
  equal(isBigAttack(state, shadow, hits(1)), false);
  equal(isBigAttack(state, shadow, hits(0, 0)), false);
  equal(isBigAttack(state, shadow, hits(1, 2)), true); // a chain's link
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

/** The chieftain: reach 1, `<AttackInfo Intercept="4"/>`. */
const chieftain = (x: number, y: number) =>
  createUnit("chieftain", unitStats({ attack: { intercept: 4 } }), 0, x, y);

test("computeAttackTargets: a chieftain lunges at an enemy in his row beyond his reach, up to his Intercept away", () => {
  const chief = chieftain(1, 2);
  const beside = createUnit("b", unitStats(), 1, 1, 1);
  const inRow = createUnit("r", unitStats(), 1, 5, 2);
  const tooFar = createUnit("f", unitStats(), 1, 6, 2);
  const offRow = createUnit("o", unitStats(), 1, 3, 3);
  const inColumn = createUnit("c", unitStats(), 1, 1, 4);
  const state = gameState([chief, beside, inRow, tooFar, offRow, inColumn]);
  deepEqual(
    computeAttackTargets(state, chief).map((u) => u.id),
    [beside.id, inRow.id],
  );
  // Five squares off with nothing in the way: still too far.
  equal(computeAttackTargets(gameState([chief, tooFar]), chief).length, 0);
});

test("computeAttackTargets: a lunge needs the square beside the target free of standing units - a body there is fine - and a clear shot", () => {
  const chief = chieftain(1, 2);
  const target = createUnit("t", unitStats(), 1, 4, 2);
  const ally = createUnit("a", unitStats(), 0, 3, 2);
  equal(
    computeAttackTargets(gameState([chief, target, ally]), chief).length,
    0,
  );
  ally.knockedOut = true;
  equal(
    computeAttackTargets(gameState([chief, target, ally]), chief).length,
    1,
  );

  // An enemy in the way blocks the one behind it, as any shot.
  const front = createUnit("f", unitStats(), 1, 3, 2);
  const back = createUnit("b", unitStats(), 1, 5, 2);
  deepEqual(
    computeAttackTargets(gameState([chief, front, back]), chief).map(
      (u) => u.id,
    ),
    [front.id],
  );
});

test("lungeLanding: the square beside the target on the chieftain's side, or null when he can't lunge", () => {
  const chief = chieftain(6, 2);
  const left = createUnit("l", unitStats(), 1, 3, 2);
  const near = createUnit("n", unitStats(), 1, 5, 2);
  const state = gameState([chief, left, near]);
  // The squares in between aren't its business: that's line of sight's.
  deepEqual(lungeLanding(state, chief, left), { x: 4, y: 2 });
  equal(lungeLanding(state, chief, near), null, "in reach: no lunge");
  const other = chieftain(0, 2);
  deepEqual(lungeLanding(gameState([other, left]), other, left), {
    x: 2,
    y: 2,
  });
  const onLanding = createUnit("o", unitStats(), 1, 4, 2);
  equal(
    lungeLanding(gameState([chief, left, onLanding]), chief, left),
    null,
    "a standing unit on the landing square",
  );
  const plain = createUnit("p", unitStats(), 0, 0, 2);
  equal(
    lungeLanding(gameState([plain, left]), plain, left),
    null,
    "no Intercept",
  );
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

  // With its gear's too: a 1000 HP unit in armor, at 550 of 1100.
  const armored = createUnit("a", unitStats({ hitpoints: 1000 }), 0, 0, 0);
  armored.buffs.push({ spec: armorSpec(), sourceUnitId: armored.id });
  armored.hp = 550;
  equal(isWounded(armored), true);
});

test("isWounded: the fraction is a float32, so a hair over half rounds down to it", () => {
  // 5 x 2^24 + 1 over 5 x 2^25 (a max HP on a multiple of 5, as the
  // getter leaves it) is 0.5 + 1/(5 x 2^25), which a float32 can't hold.
  const unit = createUnit("u", unitStats({ hitpoints: 5 * 2 ** 25 }), 0, 0, 0);
  unit.hp = 5 * 2 ** 24 + 1;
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

/** The Barbed Crystal: 3 squares' reach, one charge, and an attack that costs it. */
const barbed = unitStats({
  moveRange: 0,
  maxRange: 3,
  maxCharge: 1,
  victoryUnit: true,
  attack: { chargeCost: 1 },
});

test("computeAttackTargets: a Barbed Crystal aims while it holds its charge, and at nothing once it's spent", () => {
  const crystal = createUnit("barbed", barbed, 0, 2, 2);
  const enemy = createUnit("e", unitStats(), 1, 4, 2);
  const state = gameState([crystal, enemy]);
  deepEqual(
    computeAttackTargets(state, crystal).map((u) => u.id),
    [enemy.id],
  );
  crystal.charge = 0;
  deepEqual(computeAttackTargets(state, crystal), []);
});

test("computeAttackTargets: an attack that costs a charge never aims from a unit that holds none (the TF2 dispenser)", () => {
  const dispenser = createUnit(
    "dispenser",
    unitStats({ maxRange: 3, attack: { chargeCost: 1 } }),
    0,
    2,
    2,
  );
  const enemy = createUnit("e", unitStats(), 1, 3, 2);
  deepEqual(computeAttackTargets(gameState([dispenser, enemy]), dispenser), []);
});

test("computeAttackTargets: a unit with charges to spare still aims", () => {
  const crystal = createUnit("barbed", barbed, 0, 2, 2);
  crystal.charge = 2;
  const enemy = createUnit("e", unitStats(), 1, 3, 2);
  equal(computeAttackTargets(gameState([crystal, enemy]), crystal).length, 1);
});

test("isBigAttack: a run of attacks can lift Power past the threshold - the TF2 heavy's second shot under an ubercharge", () => {
  const heavy = createUnit(
    "heavy",
    unitStats({
      power: 100,
      bigAttackMultiplierThreshold: 1.6,
      attack: { repeatedAttackBonus: 50 },
    }),
    0,
    0,
    0,
  );
  heavy.buffs.push({
    spec: buffSpec({
      effects: [
        { kind: "modifyStat", stat: "power", mode: "multiply", value: 1.5 },
      ],
    }),
    sourceUnitId: heavy.id,
  });
  const state = gameState([heavy]);
  equal(isBigAttack(state, heavy), false, "150 of 160");
  state.attackStreak = { unitId: heavy.id, count: 1 };
  equal(isBigAttack(state, heavy), true, "200");
});

/** A buff on how far its wearer's attacks reach. */
const reachBuff = (mode: "add" | "decreaseTo", value: number) => ({
  spec: buffSpec({
    effects: [{ kind: "modifyStat", stat: "attackRange", mode, value }],
  }),
  sourceUnitId: 1,
});

test("attackRange: MaxRange with its buffs on, one after another - an add, or a cap that never raises it", () => {
  const unit = createUnit("u", unitStats({ maxRange: 3 }), 0, 4, 2);
  equal(attackRange(unit), 3);
  unit.buffs = [reachBuff("add", 1)];
  equal(attackRange(unit), 4);
  ok(inAttackReach(unit, { x: 8, y: 2 }));
  unit.buffs = [reachBuff("add", 1), reachBuff("decreaseTo", 1)];
  equal(attackRange(unit), 1);
  ok(!inAttackReach(unit, { x: 6, y: 2 }));
  ok(inAttackReach(unit, { x: 5, y: 2 }));
  const melee = createUnit("m", unitStats({ maxRange: 1 }), 0, 4, 2);
  melee.buffs = [reachBuff("decreaseTo", 2)];
  equal(attackRange(melee), 1);
});

test("attackRange: cut short, it takes a BonusRange's row with it", () => {
  const sniper = createUnit(
    "s",
    unitStats({
      maxRange: 2,
      bonusRange: { xMin: -7, xMax: 7, yMin: 0, yMax: 0 },
    }),
    0,
    1,
    2,
  );
  ok(inAttackReach(sniper, { x: 7, y: 2 }));
  sniper.buffs = [reachBuff("decreaseTo", 1)];
  ok(!inAttackReach(sniper, { x: 7, y: 2 }));
  ok(inAttackReach(sniper, { x: 2, y: 2 }));
});

test("spikesFraction: RangedSpikes only count for a ranged hit, on top of Spikes", () => {
  const unit = createUnit("u", unitStats(), 0, 0, 0);
  unit.buffs = [
    {
      spec: buffSpec({
        effects: [
          { kind: "modifyStat", stat: "spikes", mode: "add", value: 25 },
          { kind: "modifyStat", stat: "rangedSpikes", mode: "add", value: 50 },
        ],
      }),
      sourceUnitId: 1,
    },
  ];
  equal(spikesFraction(unit), 0.25);
  equal(spikesFraction(unit, true), 0.75);
});
