import { test } from "node:test";
import { equal, deepEqual, throws } from "node:assert/strict";

import {
  allyAbilityRange,
  computeAllyAbilityTargets,
  resolveAllyAbility,
  applyAllyAbilityResult,
} from "../ally-ability.js";
import {
  createUnit,
  unitStats,
  gameState,
  allyAbilitySpec,
} from "./fixtures.js";

const ninjaStats = (ability = {}, over: Parameters<typeof unitStats>[0] = {}) =>
  unitStats({ maxRange: 2, allyAbility: allyAbilitySpec(ability), ...over });

// --- range -----------------------------------------------------------------

test("allyAbilityRange: MaxRange plus RangeModifier; 0 without an ally ability", () => {
  equal(allyAbilityRange(createUnit("ninja", ninjaStats(), 0, 0, 0)), 102);
  equal(
    allyAbilityRange(
      createUnit(
        "n",
        ninjaStats({ rangeModifier: 1 }, { maxRange: 1 }),
        0,
        0,
        0,
      ),
    ),
    2,
  );
  equal(allyAbilityRange(createUnit("knight", unitStats(), 0, 0, 0)), 0);
});

// --- targeting -------------------------------------------------------------

test("computeAllyAbilityTargets: every standing ally on the board - not itself, enemies, the knocked out or a CantTeleportWith crystal", () => {
  const ninja = createUnit("ninja", ninjaStats(), 0, 0, 0);
  const far = createUnit("far", unitStats(), 0, 8, 4); // opposite corner
  const near = createUnit("near", unitStats(), 0, 1, 0);
  const enemy = createUnit("enemy", unitStats(), 1, 2, 0);
  const downed = createUnit("downed", unitStats(), 0, 3, 0);
  downed.knockedOut = true;
  const crystal = createUnit(
    "Crystal",
    unitStats({ cantTeleportWith: true }),
    0,
    4,
    0,
  );
  const state = gameState([ninja, far, near, enemy, downed, crystal]);

  deepEqual(
    computeAllyAbilityTargets(state, ninja).map((u) => u.id),
    [far.id, near.id],
  );
});

test("computeAllyAbilityTargets: no line of sight and no MinRange - it reaches past a blocker and onto an adjacent ally", () => {
  const ninja = createUnit("ninja", ninjaStats({}, { minRange: 2 }), 0, 0, 0);
  const blocker = createUnit("blocker", unitStats(), 1, 1, 0);
  const behind = createUnit("behind", unitStats(), 0, 2, 0);
  const adjacent = createUnit("adjacent", unitStats(), 0, 0, 1);
  const state = gameState([ninja, blocker, behind, adjacent]);

  deepEqual(
    computeAllyAbilityTargets(state, ninja).map((u) => u.id),
    [behind.id, adjacent.id],
  );
});

test("computeAllyAbilityTargets: limited to MaxRange + RangeModifier, by Manhattan distance", () => {
  const caster = createUnit(
    "c",
    ninjaStats({ rangeModifier: 1 }, { maxRange: 1 }),
    0,
    0,
    0,
  );
  const inReach = createUnit("in", unitStats(), 0, 1, 1); // distance 2
  const outOfReach = createUnit("out", unitStats(), 0, 2, 1); // distance 3
  const state = gameState([caster, inReach, outOfReach]);

  deepEqual(
    computeAllyAbilityTargets(state, caster).map((u) => u.id),
    [inReach.id],
  );
});

test("computeAllyAbilityTargets: nothing for a knocked-out caster, a unit without the ability, or one that doesn't swap", () => {
  const ally = createUnit("ally", unitStats(), 0, 1, 0);

  const downed = createUnit("ninja", ninjaStats(), 0, 0, 0);
  downed.knockedOut = true;
  equal(computeAllyAbilityTargets(gameState([downed, ally]), downed).length, 0);

  const knight = createUnit("knight", unitStats(), 0, 0, 0);
  equal(computeAllyAbilityTargets(gameState([knight, ally]), knight).length, 0);

  const noSwap = createUnit("x", ninjaStats({ swapWithAlly: false }), 0, 0, 0);
  equal(computeAllyAbilityTargets(gameState([noSwap, ally]), noSwap).length, 0);
});

// --- resolve / apply -------------------------------------------------------

test("resolveAllyAbility: a swap trades the two tiles, caster first, without touching the state", () => {
  const ninja = createUnit("ninja", ninjaStats(), 0, 1, 2);
  const knight = createUnit("knight", unitStats(), 0, 6, 3);
  const state = gameState([ninja, knight]);

  const result = resolveAllyAbility(state, ninja.id, knight.id);
  deepEqual(result.teleports, [
    { unitId: ninja.id, from: { x: 1, y: 2 }, to: { x: 6, y: 3 } },
    { unitId: knight.id, from: { x: 6, y: 3 }, to: { x: 1, y: 2 } },
  ]);
  deepEqual(result.events, [
    {
      type: "teleport",
      unitId: ninja.id,
      from: { x: 1, y: 2 },
      to: { x: 6, y: 3 },
    },
    {
      type: "teleport",
      unitId: knight.id,
      from: { x: 6, y: 3 },
      to: { x: 1, y: 2 },
    },
  ]);
  equal(result.casterId, ninja.id);
  equal(result.targetId, knight.id);
  deepEqual({ x: ninja.x, y: ninja.y }, { x: 1, y: 2 }); // not applied yet

  applyAllyAbilityResult(state, result);
  deepEqual({ x: ninja.x, y: ninja.y }, { x: 6, y: 3 });
  deepEqual({ x: knight.x, y: knight.y }, { x: 1, y: 2 });
});

test("resolveAllyAbility: an ability that doesn't swap moves nobody", () => {
  const caster = createUnit("c", ninjaStats({ swapWithAlly: false }), 0, 0, 0);
  const ally = createUnit("a", unitStats(), 0, 3, 0);
  const result = resolveAllyAbility(
    gameState([caster, ally]),
    caster.id,
    ally.id,
  );
  deepEqual(result.teleports, []);
  deepEqual(result.events, []);
});

test("resolveAllyAbility: throws on an unknown id or a caster without the ability", () => {
  const ninja = createUnit("ninja", ninjaStats(), 0, 0, 0);
  const knight = createUnit("knight", unitStats(), 0, 1, 0);
  const state = gameState([ninja, knight]);
  throws(
    () => resolveAllyAbility(state, 9999, knight.id),
    /no unit with id 9999/,
  );
  throws(
    () => resolveAllyAbility(state, ninja.id, 9999),
    /no unit with id 9999/,
  );
  throws(
    () => resolveAllyAbility(state, knight.id, ninja.id),
    /knight has no ally ability/,
  );
});

test("applyAllyAbilityResult: skips a unit that isn't in the state", () => {
  const knight = createUnit("knight", unitStats(), 0, 1, 1);
  const state = gameState([knight]);
  applyAllyAbilityResult(state, {
    casterId: 9999,
    targetId: knight.id,
    teleports: [
      { unitId: 9999, from: { x: 0, y: 0 }, to: { x: 1, y: 1 } },
      { unitId: knight.id, from: { x: 1, y: 1 }, to: { x: 0, y: 0 } },
    ],
    events: [],
  });
  deepEqual({ x: knight.x, y: knight.y }, { x: 0, y: 0 });
});

test("onlyType: the Wildwood's Foxglove trades places with a Sapling and nobody else", () => {
  const fox = createUnit(
    "fox",
    unitStats({ allyAbility: allyAbilitySpec({ onlyType: "sapling" }) }),
    0,
    0,
    0,
  );
  const sapling = createUnit("sapling", unitStats(), 0, 8, 4);
  const knight = createUnit("knight", unitStats(), 0, 1, 0);
  const theirs = createUnit("sapling", unitStats(), 1, 4, 4);
  const state = gameState([fox, sapling, knight, theirs]);
  deepEqual(computeAllyAbilityTargets(state, fox), [sapling]);
});
