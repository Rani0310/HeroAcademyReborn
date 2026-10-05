import { test } from "node:test";
import { equal, deepEqual, ok, throws } from "node:assert/strict";

import {
  resolveAttack,
  applyAttackResult,
  resolveAreaCast,
  applyAreaCastResult,
  RAISED_HP,
} from "../combat.js";
import { mitigate, resolveDamage, computeAttackTargets } from "../queries.js";
import { cloneState } from "../state.js";
import { createUnit, unitStats, gameState, buffSpec } from "./fixtures.js";
import type { GameEvent } from "../combat.js";
import type { BuffSpec } from "../types.js";

const eventTypes = (evs: GameEvent[]) => evs.map((e) => e.type);
const findUnit = (s: ReturnType<typeof gameState>, id: number) =>
  s.units.find((u) => u.id === id)!;

test("mitigate: defense blocks that percent of a physical hit, resist of a magic one", () => {
  // A knight: 20% defense, no resist - an archer's 300 lands as 240.
  const knight = createUnit(
    "t",
    unitStats({ defense: 20, resist: 0 }),
    1,
    0,
    0,
  );
  const state = gameState([knight]);
  equal(mitigate(state, 300, knight, "physical"), 240);
  equal(mitigate(state, 300, knight, "Magic"), 300);

  // A voidmonk: 20% of each.
  const voidmonk = createUnit(
    "v",
    unitStats({ defense: 20, resist: 20 }),
    1,
    0,
    0,
  );
  equal(mitigate(gameState([voidmonk]), 200, voidmonk, "Magic"), 160);
});

test("mitigate: 100% or more blocks the whole hit, and a hit under 1 does nothing", () => {
  const target = createUnit("t", unitStats({ defense: 999 }), 1, 0, 0);
  equal(mitigate(gameState([target]), 300, target, "physical"), 0);

  const bare = createUnit("b", unitStats(), 1, 0, 0);
  equal(mitigate(gameState([bare]), 0, bare, "physical"), 0);
});

test("mitigate: negative defense or resist lets extra damage through", () => {
  const poisoned = createUnit("p", unitStats({ defense: -50 }), 1, 0, 0);
  equal(mitigate(gameState([poisoned]), 300, poisoned, "physical"), 450);

  const jarated = createUnit("j", unitStats({ resist: -175 }), 1, 0, 0);
  equal(mitigate(gameState([jarated]), 300, jarated, "Magic"), 825);
});

test("mitigate: truncates the original's float32 arithmetic, not exact math", () => {
  // 10 * 1.3 is exactly 13, but the original lands on 12.
  const target = createUnit("t", unitStats({ defense: -30 }), 1, 0, 0);
  equal(mitigate(gameState([target]), 10, target, "physical"), 12);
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
  equal(resolveDamage(gameState([attacker, target]), attacker, target), 180); // 200 less 10% resist
});

test("resolveDamage: attacker on a Power square hits harder, defender on a Resist square mitigates more", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 200, damageType: "Magic" }),
    0,
    0,
    0,
  );
  const target = createUnit("t", unitStats({ resist: 10 }), 1, 1, 0);
  const state = gameState([attacker, target], {
    premiumTiles: [
      { type: "Power", x: 0, y: 0 }, // under the attacker: 200 -> 300
      { type: "Resist", x: 1, y: 0 }, // under the target: 10 -> 30
    ],
  });
  equal(resolveDamage(state, attacker, target), 210); // 300 less 30%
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

test("resolveAttack: meleeDamageMultiplier scales power when the target is adjacent", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, attack: { meleeDamageMultiplier: 0.5 } }),
    0,
    0,
    0,
  );
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 1, 0); // distance 1 - melee
  const result = resolveAttack(
    gameState([attacker, target]),
    attacker.id,
    target.id,
  );
  equal(result.hits[0].damage, 150); // 300 * 0.5
});

test("resolveAttack: rangedDamageMultiplier scales power when the target is beyond melee range", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, attack: { rangedDamageMultiplier: 0.5 } }),
    0,
    0,
    0,
  );
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 2, 0); // distance 2 - ranged
  const result = resolveAttack(
    gameState([attacker, target]),
    attacker.id,
    target.id,
  );
  equal(result.hits[0].damage, 150); // 300 * 0.5
});

test("resolveAttack: rangedDamageMultiplier doesn't apply to an adjacent hit, and vice versa", () => {
  const attacker = createUnit(
    "a",
    unitStats({
      power: 300,
      attack: { meleeDamageMultiplier: 2, rangedDamageMultiplier: 0.5 },
    }),
    0,
    0,
    0,
  );
  const adjacent = createUnit("t1", unitStats({ hitpoints: 800 }), 1, 1, 0);
  equal(
    resolveAttack(gameState([attacker, adjacent]), attacker.id, adjacent.id)
      .hits[0].damage,
    600, // 300 * 2 (melee), not the ranged multiplier
  );
  const distant = createUnit("t2", unitStats({ hitpoints: 800 }), 1, 2, 0);
  equal(
    resolveAttack(gameState([attacker, distant]), attacker.id, distant.id)
      .hits[0].damage,
    150, // 300 * 0.5 (ranged), not the melee multiplier
  );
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

test("applyAttackResult: tallies each knockout by the unit's type, for a puzzle's onKO protoName", () => {
  const archer = createUnit("archer", unitStats({ power: 900 }), 0, 2, 2);
  const knight = createUnit("knight", unitStats({ hitpoints: 100 }), 1, 3, 2);
  const knight2 = createUnit("knight", unitStats({ hitpoints: 100 }), 1, 2, 3);
  const orc = createUnit("orc", unitStats({ hitpoints: 100 }), 1, 1, 2);
  const state = gameState([archer, knight, knight2, orc]);

  for (const target of [knight, orc, knight2]) {
    applyAttackResult(state, resolveAttack(state, archer.id, target.id));
  }
  equal(state.koCount, 3);
  deepEqual(state.koCountByType, { knight: 2, orc: 1 });

  // A clone keeps its own tally.
  const copy = cloneState(state);
  copy.koCountByType.orc = 5;
  deepEqual(state.koCountByType, { knight: 2, orc: 1 });
});

test("applyAttackResult: a DiesOnKnockOut unit (phantom) counts as a KO, then leaves the board", () => {
  const attacker = createUnit("a", unitStats({ power: 900 }), 0, 2, 2);
  const phantom = createUnit(
    "phantom",
    unitStats({ hitpoints: 100, diesOnKnockOut: true }),
    1,
    3,
    2,
  );
  const state = gameState([attacker, phantom]);

  const result = resolveAttack(state, attacker.id, phantom.id);
  deepEqual(
    result.events.map((e) => e.type),
    ["damage", "ko", "death"],
  );
  deepEqual(applyAttackResult(state, result), [phantom]);
  deepEqual(state.units, [attacker]);
  equal(state.koCount, 1);
  equal(phantom.knockedOut, true);

  // An ordinary unit stays on the board as a body.
  const knight = createUnit("k", unitStats({ hitpoints: 100 }), 1, 3, 2);
  const state2 = gameState([attacker, knight]);
  deepEqual(
    applyAttackResult(state2, resolveAttack(state2, attacker.id, knight.id)),
    [],
  );
  equal(state2.units.length, 2);
});

test("applyAreaCastResult: a DiesOnKnockOut unit caught in the blast dies too", () => {
  const phantom = createUnit(
    "phantom",
    unitStats({ hitpoints: 100, diesOnKnockOut: true }),
    1,
    4,
    2,
  );
  const state = gameState([phantom]);
  const result = resolveAreaCast(
    state,
    { x: 4, y: 2 },
    {
      casterPlayer: 0,
      power: 300,
      damageType: "Magic",
      aoeRadius: 1,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 0,
      attachOnHit: [],
    },
  );
  deepEqual(applyAreaCastResult(state, result), [phantom]);
  equal(state.units.length, 0);
});

test("leech: attacker heals for trunc(damage * leechPct), onto a multiple of 5", () => {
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
  equal(result.leechHeal, 85); // 250 * 0.333 = 83.25 -> 83 -> 85
  equal(result.attackerHpAfter, 485);
  ok(result.events.some((e) => e.type === "heal" && e.amount === 85));
});

test("leech: a kill only feeds the HP its target had left", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, attack: { leechPct: 0.5 } }),
    0,
    0,
    0,
  );
  attacker.hp = 400;
  const target = createUnit("t", unitStats({ hitpoints: 100 }), 1, 1, 0);

  const result = resolveAttack(
    gameState([attacker, target]),
    attacker.id,
    target.id,
  );
  equal(result.hits[0].damage, 100); // the 300 hit only had 100 HP to take
  equal(result.leechHeal, 50); // half of the 100 it actually took, not of 300
});

test("a killing blow reports only the HP its target had left", () => {
  // Ladder Climb: the cleric (200 magic) on the Power square hits for 300,
  // but the enemy knight is down to 260.
  const cleric = createUnit(
    "cleric",
    unitStats({ power: 200, damageType: "Magic" }),
    0,
    6,
    3,
  );
  const knight = createUnit("knight", unitStats({ defense: 20 }), 1, 5, 3);
  knight.hp = 260;
  const state = gameState([cleric, knight], {
    premiumTiles: [{ type: "Power", x: 6, y: 3 }],
  });

  const result = resolveAttack(state, cleric.id, knight.id);
  equal(result.hits[0].damage, 260);
  equal(result.hits[0].hpAfter, 0);
  equal(result.hits[0].knockedOut, true);
  ok(
    result.events.some(
      (e) => e.type === "damage" && e.unitId === knight.id && e.amount === 260,
    ),
  );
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

test("AoE: splash targets take trunc(power * conservation), primary takes full", () => {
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

test("AoE: the splash factor scales power before the target's defense applies", () => {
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
  const center = createUnit("c", unitStats({ hitpoints: 1000 }), 1, 5, 2);
  const knight = createUnit(
    "k",
    unitStats({ hitpoints: 1000, defense: 20 }),
    1,
    5,
    1,
  );
  const result = resolveAttack(
    gameState([attacker, center, knight]),
    attacker.id,
    center.id,
  );
  // 300 * 0.5 = 150 incoming, less 20%
  equal(result.hits.find((h) => h.unitId === knight.id)!.damage, 120);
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

  // defense 50 - 50 = 0% blocked -> full 300 (vs 150 without the debuff)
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

test("buff: physicalWeaknessDebuff makes an unarmored target take extra damage", () => {
  const attacker = createUnit("a", unitStats({ power: 300 }), 0, 2, 2);
  const target = createUnit("t", unitStats({ hitpoints: 2000 }), 1, 3, 2);
  target.buffs = [{ spec: physicalWeakness(), sourceUnitId: 999 }];

  const result = resolveAttack(
    gameState([attacker, target]),
    attacker.id,
    target.id,
  );
  equal(result.hits[0].damage, 450); // -50% defense: 300 * 1.5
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

// --- area casts (dock "power" tiles: inferno, typhoon, ...) -----------------

test("resolveAreaCast: every unit within radius takes the full hit - no conserved-splash primary", () => {
  const center = createUnit("c", unitStats({ hitpoints: 800 }), 1, 4, 2);
  const neighbour = createUnit("n", unitStats({ hitpoints: 800 }), 1, 5, 2);
  const state = gameState([center, neighbour]);

  const result = resolveAreaCast(
    state,
    { x: 4, y: 2 },
    {
      casterPlayer: 0,
      power: 300,
      damageType: "Magic",
      aoeRadius: 1,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 0,
      attachOnHit: [],
    },
  );

  equal(result.hits.length, 2);
  ok(result.hits.every((h) => h.damage === 300));
});

test("resolveAreaCast: the caster's own units are spared unless the power has AOEFriendlyFire", () => {
  const enemy = createUnit("e", unitStats({ hitpoints: 800 }), 1, 4, 2);
  const ally = createUnit("a", unitStats({ hitpoints: 800 }), 0, 5, 2);
  const state = gameState([enemy, ally]);
  const cast = (aoeFriendlyFire: boolean) =>
    resolveAreaCast(
      state,
      { x: 4, y: 2 },
      {
        casterPlayer: 0,
        power: 350,
        damageType: "Magic",
        aoeRadius: 1,
        aoeUsesGridDistance: false,
        aoeFriendlyFire,
        knockback: 0,
        attachOnHit: [],
      },
    ).hits.map((h) => h.unitId);

  deepEqual(cast(false), [enemy.id]);
  deepEqual(cast(true), [enemy.id, ally.id]);
});

test("resolveAreaCast: aimed at a unit (Pulverizer) - a crystal target splashes, any other hits alone", () => {
  const shatter = (primaryId: number, state: ReturnType<typeof gameState>) =>
    resolveAreaCast(
      state,
      { x: 4, y: 2 },
      {
        casterPlayer: 0,
        power: 600,
        damageType: "physical",
        aoeRadius: 1,
        aoeUsesGridDistance: false,
        aoeFriendlyFire: false,
        knockback: 0,
        attachOnHit: [],
        primaryTarget: {
          unitId: primaryId,
          aoeDamageConservation: 0.5,
          aoeOnlyAgainstCrystals: true,
        },
      },
    ).hits.map((h) => [h.unitId, h.damage]);

  const crystal = createUnit(
    "c",
    unitStats({ hitpoints: 9000, victoryUnit: true }),
    1,
    4,
    2,
  );
  const guard = createUnit("g", unitStats({ hitpoints: 800 }), 1, 5, 2);
  deepEqual(shatter(crystal.id, gameState([crystal, guard])), [
    [crystal.id, 600],
    [guard.id, 300],
  ]);

  const unit = createUnit("u", unitStats({ hitpoints: 800 }), 1, 4, 2);
  const beside = createUnit("b", unitStats({ hitpoints: 800 }), 1, 5, 2);
  deepEqual(shatter(unit.id, gameState([unit, beside])), [[unit.id, 600]]);
  throws(() => shatter(9999, gameState([unit])));
});

test("resolveAreaCast: aimed at a unit without AOEOnlyAgainstCrystals, the blast always spreads", () => {
  const unit = createUnit("u", unitStats({ hitpoints: 800 }), 1, 4, 2);
  const beside = createUnit("b", unitStats({ hitpoints: 800 }), 1, 5, 2);
  const hits = resolveAreaCast(
    gameState([unit, beside]),
    { x: 4, y: 2 },
    {
      casterPlayer: 0,
      power: 600,
      damageType: "physical",
      aoeRadius: 1,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 0,
      attachOnHit: [],
      primaryTarget: {
        unitId: unit.id,
        aoeDamageConservation: 0.5,
        aoeOnlyAgainstCrystals: false,
      },
    },
  ).hits.map((h) => h.damage);
  deepEqual(hits, [600, 300]);
});

test("resolveAreaCast: a unit outside the radius is untouched", () => {
  const center = createUnit("c", unitStats({ hitpoints: 800 }), 1, 4, 2);
  const far = createUnit("f", unitStats({ hitpoints: 800 }), 0, 8, 2);
  const state = gameState([center, far]);

  const result = resolveAreaCast(
    state,
    { x: 4, y: 2 },
    {
      casterPlayer: 0,
      power: 300,
      damageType: "physical",
      aoeRadius: 1,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 0,
      attachOnHit: [],
    },
  );

  deepEqual(
    result.hits.map((h) => h.unitId),
    [center.id],
  );
});

test("resolveAreaCast: knockback shoves every hit unit away from the impact tile", () => {
  const unit = createUnit("u", unitStats({ hitpoints: 800 }), 1, 5, 2);
  const state = gameState([unit]);

  const result = resolveAreaCast(
    state,
    { x: 4, y: 2 },
    {
      casterPlayer: 0,
      power: 100,
      damageType: "physical",
      aoeRadius: 2,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 2,
      attachOnHit: [],
    },
  );

  equal(result.hits[0].knockbackTo?.x, 7);
  equal(result.hits[0].knockbackTo?.y, 2);
});

test("resolveAreaCast: a barrier absorbs the hit whole, no damage or knockback", () => {
  const unit = createUnit("u", unitStats({ hitpoints: 800 }), 1, 5, 2);
  unit.buffs = [{ spec: shield(), sourceUnitId: unit.id }];
  const state = gameState([unit]);

  const result = resolveAreaCast(
    state,
    { x: 4, y: 2 },
    {
      casterPlayer: 0,
      power: 300,
      damageType: "physical",
      aoeRadius: 2,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 2,
      attachOnHit: [],
    },
  );

  equal(result.hits[0].damage, 0);
  equal(result.hits[0].blockedByBarrier, true);
  equal(result.hits[0].knockbackTo, undefined);
});

test("resolveAreaCast: does not mutate the input state", () => {
  const unit = createUnit("u", unitStats({ hitpoints: 800 }), 1, 5, 2);
  const state = gameState([unit]);
  const snapshot = JSON.stringify(state);

  resolveAreaCast(
    state,
    { x: 4, y: 2 },
    {
      casterPlayer: 0,
      power: 300,
      damageType: "physical",
      aoeRadius: 2,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 1,
      attachOnHit: [],
    },
  );
  equal(JSON.stringify(state), snapshot);
});

test("applyAreaCastResult: writes hp, knockback, KO count, and staples attachOnHit buffs into the state", () => {
  const unit = createUnit("u", unitStats({ hitpoints: 100 }), 1, 5, 2);
  const state = gameState([unit]);
  const debuff = physicalWeakness();

  const result = resolveAreaCast(
    state,
    { x: 4, y: 2 },
    {
      casterPlayer: 0,
      power: 300,
      damageType: "physical",
      aoeRadius: 2,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 1,
      attachOnHit: [debuff],
    },
  );

  applyAreaCastResult(state, result);
  const after = findUnit(state, unit.id);
  equal(after.hp, 0);
  equal(after.knockedOut, true);
  equal(state.koCount, 1);
  equal(after.x, 6);
  deepEqual(
    after.buffs.map((b) => b.spec.name),
    [debuff.name],
  );
  // A dock item has no attacking unit to credit - the hit unit is its own source.
  equal(after.buffs[0].sourceUnitId, unit.id);
});

// --- chain lightning -----------------------------------------------------

const chainAttack = (over = {}) =>
  unitStats({
    power: 300,
    damageType: "Magic",
    attack: {
      chain: { radius: 1, jumps: 2, falloff: 0.75, healOnly: false },
      ...over,
    },
  });

test("chain: bolt jumps to nearby enemies, damage falling off per hop", () => {
  const wiz = createUnit("wiz", chainAttack(), 0, 0, 2);
  const a = createUnit("a", unitStats({ hitpoints: 2000 }), 1, 4, 2); // primary
  const b = createUnit("b", unitStats({ hitpoints: 2000 }), 1, 5, 2); // 1 from a
  const c = createUnit("c", unitStats({ hitpoints: 2000 }), 1, 5, 3); // 1 from b
  const far = createUnit("far", unitStats({ hitpoints: 2000 }), 1, 8, 0); // out of reach
  const state = gameState([wiz, a, b, c, far]);

  const result = resolveAttack(state, wiz.id, a.id);
  deepEqual(
    result.hits.map((h) => [h.unitId, h.damage]),
    [
      [a.id, 300],
      [b.id, 225], // 300 * 0.75
      [c.id, 170], // 300 * 0.75^2 = 168.75 -> 168 -> 170
    ],
  );
  ok(!result.hits.some((h) => h.unitId === far.id));
});

test("chain: a 200-power wizard's bolt deals 200 / 150 / 110, as in the original", () => {
  const wizard = unitStats({
    power: 200,
    damageType: "Magic",
    attack: { chain: { radius: 1, jumps: 2, falloff: 0.75, healOnly: false } },
  });
  const wiz = createUnit("wiz", wizard, 0, 0, 2);
  const warriors = [4, 5, 6].map((x) =>
    createUnit("w", unitStats({ hitpoints: 800, defense: 20 }), 1, x, 2),
  );
  const result = resolveAttack(
    gameState([wiz, ...warriors]),
    wiz.id,
    warriors[0].id,
  );
  // Warriors have no magic resist. The last hop is 200 * 0.5625 = 112.5
  // -> 112, and every HP change lands on a multiple of 5.
  deepEqual(
    result.hits.map((h) => h.damage),
    [200, 150, 110],
  );
});

test("damage: every hit lands on the nearest multiple of 5", () => {
  const attacker = createUnit("a", unitStats({ power: 200 }), 0, 0, 0);
  const at = (defense: number) => {
    const t = createUnit("t", unitStats({ defense }), 1, 1, 0);
    return resolveAttack(gameState([attacker, t]), attacker.id, t.id).hits[0]
      .damage;
  };
  equal(at(44), 110); // 112 -> 110
  equal(at(43), 115); // 114 -> 115
  equal(at(99), 0); // 2 -> 0: too little to take any HP
});

test("chain: never strikes the same unit twice and stops when nothing is in range", () => {
  const wiz = createUnit("wiz", chainAttack(), 0, 0, 2);
  const a = createUnit("a", unitStats({ hitpoints: 2000 }), 1, 4, 2);
  const b = createUnit("b", unitStats({ hitpoints: 2000 }), 1, 5, 2);
  const state = gameState([wiz, a, b]); // only one possible jump

  const result = resolveAttack(state, wiz.id, a.id);
  deepEqual(
    result.hits.map((h) => h.unitId),
    [a.id, b.id],
  );
});

test("chain: only arcs to enemies, never the caster's allies", () => {
  const wiz = createUnit("wiz", chainAttack(), 0, 0, 2);
  const enemy = createUnit("e", unitStats({ hitpoints: 2000 }), 1, 4, 2);
  const ally = createUnit("ally", unitStats({ hitpoints: 2000 }), 0, 5, 2);
  const state = gameState([wiz, enemy, ally]);

  const result = resolveAttack(state, wiz.id, enemy.id);
  deepEqual(
    result.hits.map((h) => h.unitId),
    [enemy.id],
  );
});

test("chain: aoeUsesGridDistance switches the jump radius to a diamond", () => {
  const wiz = createUnit(
    "wiz",
    chainAttack({ aoeUsesGridDistance: true }),
    0,
    0,
    2,
  );
  const a = createUnit("a", unitStats({ hitpoints: 2000 }), 1, 4, 2);
  const diag = createUnit("d", unitStats({ hitpoints: 2000 }), 1, 5, 3); // |dx|+|dy| = 2 from a
  const state = gameState([wiz, a, diag]);

  const result = resolveAttack(state, wiz.id, a.id);
  deepEqual(
    result.hits.map((h) => h.unitId),
    [a.id],
  );
});

test("chain: Wizard Dance - between equally near enemies the bolt carries on the way it was thrown", () => {
  // challenge083's board, in its own preplace order (so the warrior at
  // (4,2) has the lower id than the axe thrower at (6,2)). The top wizard
  // strikes the top warrior; the bolt runs down-right to the axe thrower at
  // (5,3), then down-right again to (6,2) - 45 degrees off its heading -
  // not down-left to the warrior at (4,2), 135 degrees off it.
  const wiz = createUnit("wizard", chainAttack(), 0, 2, 4);
  const orc = (name: string, x: number, y: number) =>
    createUnit(name, unitStats({ hitpoints: 2000 }), 1, x, y);
  const orcs = [
    orc("warrior", 4, 0),
    orc("warrior", 4, 2),
    orc("warrior", 4, 4),
    orc("warrior", 5, 1),
    orc("axethrower", 5, 3),
    orc("axethrower", 6, 0),
    orc("axethrower", 6, 2),
  ];
  const at = (x: number, y: number) =>
    orcs.find((u) => u.x === x && u.y === y)!.id;
  const state = gameState([wiz, ...orcs]);

  const result = resolveAttack(state, wiz.id, at(4, 4));
  deepEqual(
    result.hits.map((h) => h.unitId),
    [at(4, 4), at(5, 3), at(6, 2)],
  );
});

test("chain: the nearer hop wins even when it doubles back", () => {
  const wiz = createUnit("wiz", chainAttack(), 0, 0, 2);
  const a = createUnit("a", unitStats({ hitpoints: 2000 }), 1, 2, 2);
  const ahead = createUnit("ahead", unitStats({ hitpoints: 2000 }), 1, 3, 3); // 2 away, 45 degrees
  const behind = createUnit("behind", unitStats({ hitpoints: 2000 }), 1, 1, 2); // 1 away, 180 degrees
  const state = gameState([wiz, a, ahead, behind]);

  const result = resolveAttack(state, wiz.id, a.id);
  // (and `ahead` is then out of reach of `behind`)
  deepEqual(
    result.hits.map((h) => h.unitId),
    [a.id, behind.id],
  );
});

test("chain: an exact tie goes to the hop the gather reaches last - the higher row, then the higher column", () => {
  const oneJump = chainAttack({
    chain: { radius: 1, jumps: 1, falloff: 0.75, healOnly: false },
  });
  // Thrown along the row: straight up and straight down are both 90 degrees
  // off - the upper one (higher y) wins, whatever the ids.
  const wiz = createUnit("wiz", oneJump, 0, 0, 2);
  const a = createUnit("a", unitStats({ hitpoints: 2000 }), 1, 2, 2);
  const up = createUnit("up", unitStats({ hitpoints: 2000 }), 1, 2, 3);
  const down = createUnit("down", unitStats({ hitpoints: 2000 }), 1, 2, 1);
  deepEqual(
    resolveAttack(gameState([wiz, a, down, up]), wiz.id, a.id).hits.map(
      (h) => h.unitId,
    ),
    [a.id, up.id],
  );

  // Thrown up the column: left and right tie the same way, and the right
  // one (higher x) wins.
  const wiz2 = createUnit("wiz", oneJump, 0, 2, 0);
  const a2 = createUnit("a", unitStats({ hitpoints: 2000 }), 1, 2, 2);
  const left = createUnit("left", unitStats({ hitpoints: 2000 }), 1, 1, 2);
  const right = createUnit("right", unitStats({ hitpoints: 2000 }), 1, 3, 2);
  deepEqual(
    resolveAttack(gameState([wiz2, a2, left, right]), wiz2.id, a2.id).hits.map(
      (h) => h.unitId,
    ),
    [a2.id, right.id],
  );
});

test("chain: a jump hit still carries knockback and on-hit buffs", () => {
  const wiz = createUnit(
    "wiz",
    chainAttack({
      chain: { radius: 1, jumps: 1, falloff: 0.75, healOnly: false },
      knockback: 1,
    }),
    0,
    0,
    2,
  );
  const a = createUnit("a", unitStats({ hitpoints: 2000 }), 1, 4, 2);
  const b = createUnit("b", unitStats({ hitpoints: 2000 }), 1, 5, 2);
  const state = gameState([wiz, a, b]);

  const result = resolveAttack(state, wiz.id, a.id);
  // b is shoved away from the caster (linear knockback origin = attacker)
  deepEqual(result.hits.find((h) => h.unitId === b.id)?.knockbackTo, {
    x: 6,
    y: 2,
  });
});

test("chain: a healOnly chain (shaman) doesn't arc when attacking", () => {
  const shaman = createUnit(
    "sh",
    chainAttack({
      chain: { radius: 2, jumps: 2, falloff: 0.5, healOnly: true },
    }),
    0,
    0,
    2,
  );
  const a = createUnit("a", unitStats({ hitpoints: 2000 }), 1, 2, 2);
  const b = createUnit("b", unitStats({ hitpoints: 2000 }), 1, 3, 2);
  const result = resolveAttack(gameState([shaman, a, b]), shaman.id, a.id);
  deepEqual(
    result.hits.map((h) => h.unitId),
    [a.id],
  );
});

// --- Raising the dead -----------------------------------------------------

/** The shipped phantom: 100 HP, and gone for good when knocked out. */
const phantomStats = () =>
  unitStats({ name: "phantom", hitpoints: 100, diesOnKnockOut: true });

/** A necromancer that raises `raises` (a phantom by default), three tiles' reach. */
function necromancer(x: number, y: number, raises = phantomStats()) {
  return createUnit(
    "necromancer",
    unitStats({
      maxRange: 3,
      raiseDead: { raises: { typeName: "phantom", stats: raises } },
    }),
    0,
    x,
    y,
  );
}

function body(player: number, x: number, y: number, stats = unitStats()) {
  const unit = createUnit("archer", stats, player, x, y);
  unit.hp = 0;
  unit.knockedOut = true;
  return unit;
}

test("computeAttackTargets: a raiser can aim at a knocked-out body in reach, either side's, not a crystal's", () => {
  const necro = necromancer(2, 2);
  const enemy = createUnit("enemy", unitStats(), 1, 4, 2);
  const enemyBody = body(1, 2, 4);
  const allyBody = body(0, 1, 2);
  const crystalBody = body(1, 3, 2, unitStats({ victoryUnit: true }));
  const farBody = body(1, 6, 2);
  const state = gameState([
    necro,
    enemy,
    enemyBody,
    allyBody,
    crystalBody,
    farBody,
  ]);
  deepEqual(computeAttackTargets(state, necro), [enemy, enemyBody, allyBody]);
});

test("resolveAttack: a raiser's attack on a body stomps it and raises a phantom there for its own side, on 100 HP", () => {
  const necro = necromancer(2, 2);
  const fallen = body(1, 4, 2);
  const state = gameState([necro, fallen]);
  const result = resolveAttack(state, necro.id, fallen.id);

  deepEqual(result.hits, []);
  deepEqual(result.stomped, [fallen.id]);
  const raised = result.raised!;
  equal(raised.typeName, "phantom");
  equal(raised.player, 0);
  deepEqual([raised.x, raised.y], [4, 2]);
  equal(raised.hp, RAISED_HP);
  equal(raised.hp, 100);
  equal(raised.knockedOut, false);
  ok(raised.id !== fallen.id && raised.id !== necro.id);
  deepEqual(result.events.slice(0, 2), [
    { type: "stomp", unitId: fallen.id },
    { type: "raise", unitId: raised.id, bodyId: fallen.id },
  ]);
  equal(state.units.length, 2, "only a plan");
});

test("resolveAttack: a raised type with more HP than 100 starts on 100, one with less on its full HP", () => {
  const raisedFrom = (hitpoints: number) => {
    const necro = necromancer(2, 2, unitStats({ hitpoints }));
    const fallen = body(1, 3, 2);
    return resolveAttack(gameState([necro, fallen]), necro.id, fallen.id)
      .raised!;
  };
  const big = raisedFrom(800);
  equal(big.maxHp, 800);
  equal(big.hp, 100);
  const small = raisedFrom(50);
  equal(small.maxHp, 50);
  equal(small.hp, 50);
});

test("resolveAttack: a raiser that keeps the body's type raises another of it", () => {
  const raiser = createUnit(
    "monk",
    unitStats({ maxRange: 3, raiseDead: { raises: null } }),
    0,
    2,
    2,
  );
  const knightStats = unitStats({ name: "knight", hitpoints: 1000 });
  const fallen = body(1, 3, 2, knightStats);
  fallen.typeName = "knight";
  const raised = resolveAttack(
    gameState([raiser, fallen]),
    raiser.id,
    fallen.id,
  ).raised!;
  equal(raised.typeName, "knight");
  equal(raised.stats, knightStats);
  equal(raised.player, 0);
  equal(raised.hp, 100);
});

test("resolveAttack: a wraith's consume raises nothing, nor does a raiser's attack on a standing unit", () => {
  const wraith = createUnit("wraith", unitStats({ soulLeech: true }), 0, 2, 2);
  const fallen = body(1, 3, 2);
  equal(
    resolveAttack(gameState([wraith, fallen]), wraith.id, fallen.id).raised,
    null,
  );
  const necro = necromancer(2, 2);
  const standing = createUnit("enemy", unitStats(), 1, 3, 2);
  const result = resolveAttack(
    gameState([necro, standing]),
    necro.id,
    standing.id,
  );
  equal(result.raised, null);
  equal(
    result.events.some((e) => e.type === "raise"),
    false,
  );
});

test("applyAttackResult: the body is stomped and a copy of the raised unit stands in its place", () => {
  const necro = necromancer(2, 2);
  const fallen = body(1, 4, 2);
  const state = gameState([necro, fallen]);
  const result = resolveAttack(state, necro.id, fallen.id);
  const copy = cloneState(state);

  applyAttackResult(state, result);
  equal(
    state.units.some((u) => u.id === fallen.id),
    false,
    "stomped",
  );
  equal(state.stompCount, 1);
  const raised = findUnit(state, result.raised!.id);
  deepEqual(
    [raised.typeName, raised.player, raised.x, raised.y, raised.hp],
    ["phantom", 0, 4, 2, 100],
  );
  ok(raised !== result.raised, "a copy, not the plan's own unit");

  // The same plan on another state stands up a unit of its own.
  applyAttackResult(copy, result);
  const other = findUnit(copy, result.raised!.id);
  ok(other !== raised);
  other.buffs.push({ spec: buffSpec(), sourceUnitId: necro.id });
  equal(raised.buffs.length, 0);
});
