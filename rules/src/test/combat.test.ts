import { test } from "node:test";
import { equal, deepEqual, ok, throws } from "node:assert/strict";

import { resolveAttack, applyAttackResult } from "../combat.js";
import { mitigate, resolveDamage } from "../queries.js";
import { cloneState } from "../state.js";
import { createUnit, unitStats, gameState, buffSpec } from "./fixtures.js";
import type { GameEvent } from "../combat.js";
import type { BuffSpec } from "../types.js";

const eventTypes = (evs: GameEvent[]) => evs.map((e) => e.type);
const findUnit = (s: ReturnType<typeof gameState>, id: number) =>
  s.units.find((u) => u.id === id)!;

test("mitigate: physical damage subtracts defense, magic subtracts resist", () => {
  const target = createUnit(
    "t",
    unitStats({ defense: 20, resist: 5 }),
    1,
    0,
    0,
  );
  equal(mitigate(300, target, "physical"), 280);
  equal(mitigate(300, target, "Magic"), 295);
});

test("mitigate: never drops below 1", () => {
  const target = createUnit("t", unitStats({ defense: 999 }), 1, 0, 0);
  equal(mitigate(10, target, "physical"), 1);
});

test("resolveDamage: uses the attacker's own damage type", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 200, damageType: "Magic" }),
    0,
    0,
    0,
  );
  const target = createUnit(
    "t",
    unitStats({ defense: 50, resist: 10 }),
    1,
    1,
    0,
  );
  equal(resolveDamage(attacker, target), 190);
});

test("single hit: one damage event, hp reduced, no knockback when knockback is 0", () => {
  const attacker = createUnit("a", unitStats({ power: 300 }), 0, 0, 0);
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 1, 0);
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  deepEqual(eventTypes(result.events), ["damage"]);
  equal(result.hits.length, 1);
  equal(result.hits[0].damage, 300);
  equal(result.hits[0].hpAfter, 500);
  equal(result.hits[0].knockbackTo, undefined);
});

test("applyAttackResult: writes hp, knockback, KO count into the state", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 900, attack: { knockback: 1 } }),
    0,
    2,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 100 }), 1, 3, 2);
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  applyAttackResult(state, result);

  const dead = findUnit(state, target.id);
  equal(dead.hp, 0);
  equal(dead.knockedOut, true);
  equal(state.koCount, 1);
  deepEqual({ x: dead.x, y: dead.y }, { x: 4, y: 2 });
});

test("leech: attacker heals for round(totalDamage * leechPct)", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 250, attack: { leechPct: 0.333 } }),
    0,
    0,
    0,
  );
  attacker.hp = 400;
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 1, 0);
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.leechHeal, 83);
  equal(result.attackerHpAfter, 483);
  ok(result.events.some((e) => e.type === "heal" && e.amount === 83));
});

test("leech: never overheals past maxHp", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 900, attack: { leechPct: 1 } }),
    0,
    0,
    0,
  );
  attacker.hp = attacker.maxHp - 10;
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 1, 0);
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.leechHeal, 10);
  equal(result.attackerHpAfter, attacker.maxHp);
});

test("knockback: pushes the target directly away from the attacker", () => {
  const attacker = createUnit(
    "a",
    unitStats({ attack: { knockback: 1 } }),
    0,
    2,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 3, 2);
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  deepEqual(result.hits[0].knockbackTo, { x: 4, y: 2 });
});

test("knockback: a negative value pulls the target toward the attacker", () => {
  const attacker = createUnit(
    "a",
    unitStats({ attack: { knockback: -1 } }),
    0,
    1,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 4, 2);
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  deepEqual(result.hits[0].knockbackTo, { x: 3, y: 2 });
});

test("knockback: blocked by the board edge - no move, no event", () => {
  const attacker = createUnit(
    "a",
    unitStats({ attack: { knockback: 1 } }),
    0,
    7,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 8, 2);
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.hits[0].knockbackTo, undefined);
  ok(!result.events.some((e) => e.type === "knockback"));
});

test("knockback: blocked by another unit - no move", () => {
  const attacker = createUnit(
    "a",
    unitStats({ attack: { knockback: 1 } }),
    0,
    2,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 3, 2);
  const blocker = createUnit("b", unitStats({ hitpoints: 800 }), 1, 4, 2);
  const state = gameState([attacker, target, blocker]);

  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.hits[0].knockbackTo, undefined);
});

test("knockback: a lethal hit still knocks the (now KO'd) unit back", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 900, attack: { knockback: 1 } }),
    0,
    2,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 100 }), 1, 3, 2);
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  deepEqual(eventTypes(result.events), ["damage", "knockback", "ko"]);
  deepEqual(result.hits[0].knockbackTo, { x: 4, y: 2 });
});

test("AoE: default blast is a full square - radius 1 catches diagonals", () => {
  const attacker = createUnit(
    "a",
    unitStats({
      power: 300,
      aoeRadius: 1,
      attack: { aoeDamageConservation: 0.5 },
    }),
    0,
    0,
    2,
  );
  const center = createUnit("c", unitStats({ hitpoints: 800 }), 1, 5, 2);
  const diagonal = createUnit("d", unitStats({ hitpoints: 800 }), 1, 6, 1);
  const outside = createUnit("o", unitStats({ hitpoints: 800 }), 1, 7, 2);
  const state = gameState([attacker, center, diagonal, outside]);

  const result = resolveAttack(state, attacker.id, center.id);
  const hitIds = result.hits.map((h) => h.unitId);
  ok(hitIds.includes(diagonal.id));
  ok(!hitIds.includes(outside.id));
});

test("AoE: aoeUsesGridDistance makes the blast a Manhattan diamond", () => {
  const attacker = createUnit(
    "a",
    unitStats({
      power: 300,
      aoeRadius: 1,
      attack: { aoeUsesGridDistance: true, aoeDamageConservation: 0.5 },
    }),
    0,
    0,
    2,
  );
  const center = createUnit("c", unitStats({ hitpoints: 800 }), 1, 5, 2);
  const orthogonal = createUnit("n", unitStats({ hitpoints: 800 }), 1, 5, 1);
  const diagonal = createUnit("d", unitStats({ hitpoints: 800 }), 1, 6, 1);
  const state = gameState([attacker, center, orthogonal, diagonal]);

  const result = resolveAttack(state, attacker.id, center.id);
  const hitIds = result.hits.map((h) => h.unitId);
  ok(hitIds.includes(orthogonal.id));
  ok(!hitIds.includes(diagonal.id));
});

test("AoE: splash targets take round(raw * conservation), primary takes full", () => {
  const attacker = createUnit(
    "a",
    unitStats({
      power: 300,
      aoeRadius: 1,
      attack: { aoeDamageConservation: 0.2 },
    }),
    0,
    0,
    2,
  );
  const center = createUnit("c", unitStats({ hitpoints: 1000 }), 1, 5, 2);
  const neighbour = createUnit("n", unitStats({ hitpoints: 800 }), 1, 5, 1);
  const state = gameState([attacker, center, neighbour]);

  const result = resolveAttack(state, attacker.id, center.id);
  equal(result.hits.find((h) => h.unitId === center.id)!.damage, 300);
  equal(result.hits.find((h) => h.unitId === neighbour.id)!.damage, 60);
});

test("radial knockback: scatters neighbours outward from the impact, centre stays", () => {
  const attacker = createUnit(
    "a",
    unitStats({
      power: 300,
      aoeRadius: 1,
      attack: {
        knockback: 1,
        radialKnockback: true,
        aoeDamageConservation: 0.2,
      },
    }),
    0,
    0,
    2,
  );
  const center = createUnit("c", unitStats({ hitpoints: 2000 }), 1, 5, 2);
  const north = createUnit("n", unitStats({ hitpoints: 800 }), 1, 5, 1);
  const east = createUnit("e", unitStats({ hitpoints: 800 }), 1, 6, 2);
  const state = gameState([attacker, center, north, east]);

  const result = resolveAttack(state, attacker.id, center.id);
  applyAttackResult(state, result);

  deepEqual(
    { x: findUnit(state, center.id).x, y: findUnit(state, center.id).y },
    {
      x: 5,
      y: 2,
    },
  );
  deepEqual(
    { x: findUnit(state, north.id).x, y: findUnit(state, north.id).y },
    {
      x: 5,
      y: 0,
    },
  );
  deepEqual(
    { x: findUnit(state, east.id).x, y: findUnit(state, east.id).y },
    {
      x: 7,
      y: 2,
    },
  );
});

test("AoE: allies are spared unless aoeFriendlyFire is set", () => {
  const mkAttacker = (friendlyFire: boolean) =>
    createUnit(
      "a",
      unitStats({
        power: 300,
        aoeRadius: 1,
        attack: { aoeFriendlyFire: friendlyFire, aoeDamageConservation: 0.5 },
      }),
      0,
      0,
      2,
    );
  const layout = (attacker: ReturnType<typeof mkAttacker>) => {
    const center = createUnit("c", unitStats({ hitpoints: 800 }), 1, 5, 2);
    const ally = createUnit("ally", unitStats({ hitpoints: 800 }), 0, 5, 1);
    return {
      state: gameState([attacker, center, ally]),
      centerId: center.id,
      allyId: ally.id,
    };
  };

  const off = layout(mkAttacker(false));
  const offResult = resolveAttack(
    off.state,
    off.state.units[0].id,
    off.centerId,
  );
  ok(!offResult.hits.some((h) => h.unitId === off.allyId));

  const on = layout(mkAttacker(true));
  const onResult = resolveAttack(on.state, on.state.units[0].id, on.centerId);
  ok(onResult.hits.some((h) => h.unitId === on.allyId));
});

test("resolveAttack: throws on an unknown unit id", () => {
  const attacker = createUnit("a", unitStats(), 0, 0, 0);
  const state = gameState([attacker]);
  throws(() => resolveAttack(state, attacker.id, 9999));
  throws(() => resolveAttack(state, 9999, attacker.id));
});

test("resolveAttack: does not mutate the input state", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, attack: { knockback: 1, leechPct: 0.5 } }),
    0,
    2,
    2,
  );
  attacker.hp = 500;
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 3, 2);
  const state = gameState([attacker, target]);
  const snapshot = JSON.stringify(state);

  resolveAttack(state, attacker.id, target.id);
  equal(JSON.stringify(state), snapshot);
});

test("applyAttackResult: heals the attacker for leech", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, attack: { leechPct: 0.5 } }),
    0,
    2,
    2,
  );
  attacker.hp = 400;
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 3, 2);
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  ok(result.leechHeal > 0);
  applyAttackResult(state, result);
  equal(findUnit(state, attacker.id).hp, 400 + result.leechHeal);
});

test("applyAttackResult: skips hits and leech for units gone from the state", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, attack: { knockback: 1, leechPct: 0.5 } }),
    0,
    2,
    2,
  );
  attacker.hp = 400;
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 3, 2);
  const result = resolveAttack(
    gameState([attacker, target]),
    attacker.id,
    target.id,
  );

  // Apply the plan against a state that no longer holds either combatant:
  // every hit's `find` misses, and so does the leech lookup.
  const empty = gameState([]);
  applyAttackResult(empty, result);
  equal(empty.koCount, 0);
});

// --- buffs -----------------------------------------------------------------

const weakenBuff = (): BuffSpec =>
  buffSpec({
    name: "weakenBuff",
    aura: "Weaken",
    consume: "onPowerAction",
    effects: [
      { kind: "modifyStat", stat: "power", mode: "multiply", value: 0.5 },
    ],
  });

const physicalWeakness = (): BuffSpec =>
  buffSpec({
    name: "physicalWeaknessDebuff",
    aura: "ArmorDebuff",
    consume: "onDamagedPhysical",
    effects: [{ kind: "modifyStat", stat: "defense", mode: "add", value: -50 }],
  });

const shield = (): BuffSpec =>
  buffSpec({
    name: "shield",
    aura: "Shields",
    consume: "triggered",
    effects: [{ kind: "barrier", value: 1 }],
  });

test("buff: weaken on the attacker halves its damage, then is spent by the attack", () => {
  const attacker = createUnit("a", unitStats({ power: 300 }), 0, 2, 2);
  attacker.buffs = [{ spec: weakenBuff(), sourceUnitId: 999 }];
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 3, 2);
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.hits[0].damage, 150);
  ok(
    result.consumed.some(
      (c) => c.unitId === attacker.id && c.buffName === "weakenBuff",
    ),
  );

  applyAttackResult(state, result);
  deepEqual(findUnit(state, attacker.id).buffs, []);
});

test("buff: attachOnHit staples a debuff onto every damaged target", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, attack: { attachOnHit: [physicalWeakness()] } }),
    0,
    2,
    2,
  );
  const target = createUnit(
    "t",
    unitStats({ hitpoints: 800, defense: 20 }),
    1,
    3,
    2,
  );
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  ok(
    result.events.some(
      (e) =>
        e.type === "buffAttached" &&
        e.unitId === target.id &&
        e.buffName === "physicalWeaknessDebuff",
    ),
  );

  applyAttackResult(state, result);
  deepEqual(
    findUnit(state, target.id).buffs.map((b) => b.spec.name),
    ["physicalWeaknessDebuff"],
  );
});

test("buff: physicalWeaknessDebuff raises physical damage taken, then a physical hit consumes it", () => {
  const attacker = createUnit("a", unitStats({ power: 300 }), 0, 2, 2);
  const target = createUnit(
    "t",
    unitStats({ hitpoints: 2000, defense: 50 }),
    1,
    3,
    2,
  );
  target.buffs = [{ spec: physicalWeakness(), sourceUnitId: 999 }];
  const state = gameState([attacker, target]);

  // defense 50 - 50 = 0 mitigation -> full 300 (vs 250 without the debuff)
  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.hits[0].damage, 300);
  ok(
    result.consumed.some(
      (c) => c.unitId === target.id && c.buffName === "physicalWeaknessDebuff",
    ),
  );

  applyAttackResult(state, result);
  deepEqual(findUnit(state, target.id).buffs, []);
});

test("buff: an onDamagedPhysical debuff survives a magic hit", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, damageType: "Magic" }),
    0,
    2,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 2000 }), 1, 3, 2);
  target.buffs = [{ spec: physicalWeakness(), sourceUnitId: 999 }];
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  ok(!result.consumed.some((c) => c.buffName === "physicalWeaknessDebuff"));
});

test("buff: a barrier absorbs the hit whole and is consumed, no damage or knockback", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, attack: { knockback: 1 } }),
    0,
    2,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 3, 2);
  target.buffs = [{ spec: shield(), sourceUnitId: 999 }];
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.hits[0].damage, 0);
  equal(result.hits[0].blockedByBarrier, true);
  equal(result.hits[0].knockbackTo, undefined);
  deepEqual(
    result.events.map((e) => e.type),
    ["blocked", "buffConsumed"],
  );

  applyAttackResult(state, result);
  equal(findUnit(state, target.id).hp, 800);
  deepEqual(findUnit(state, target.id).buffs, []);
});

test("buff: a blocked hit neither attaches its debuff nor burns the target's other buffs", () => {
  const otherDebuff = buffSpec({
    name: "poisonerDebuff",
    consume: "onDamaged",
  });
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, attack: { attachOnHit: [weakenBuff()] } }),
    0,
    2,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 3, 2);
  target.buffs = [
    { spec: shield(), sourceUnitId: 999 },
    { spec: otherDebuff, sourceUnitId: 999 },
  ];
  const state = gameState([attacker, target]);

  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.attached.length, 0);
  deepEqual(
    result.consumed.map((c) => c.buffName),
    ["shield"],
  );

  applyAttackResult(state, result);
  deepEqual(
    findUnit(state, target.id).buffs.map((b) => b.spec.name),
    ["poisonerDebuff"],
  );
});

test("buff: cloneState gives each unit its own buff list", () => {
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 3, 2);
  target.buffs = [{ spec: physicalWeakness(), sourceUnitId: 999 }];
  const state = gameState([target]);

  const clone = cloneState(state);
  clone.units[0].buffs.pop(); // mutate the clone's list

  equal(state.units[0].buffs.length, 1, "original list is untouched");
  equal(clone.units[0].buffs.length, 0);
});
