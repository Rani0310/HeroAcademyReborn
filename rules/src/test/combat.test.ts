import { test } from "node:test";
import { equal, deepEqual, ok, throws } from "node:assert/strict";

import {
  resolveAttack,
  applyAttackResult,
  resolveAreaCast,
  applyAreaCastResult,
  dropBuffs,
  RAISED_HP,
  CAST_ALLY_HP_FLOOR,
  isBackstab,
} from "../combat.js";
import { mitigate, resolveDamage, computeAttackTargets } from "../queries.js";
import { cloneState, maxHpOf } from "../state.js";
import { attachBuff } from "../buffs.js";
import {
  createUnit,
  unitStats,
  gameState,
  gameSettings,
  buffSpec,
  armorSpec,
  snipeBuff,
  soulstoneSpec,
} from "./fixtures.js";
import type { GameEvent, TransferToAllies } from "../combat.js";
import type { AttackSpec, BuffSpec } from "../types.js";
import type { GameState, Unit } from "../state.js";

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

test("leech: a Soulstone on the attacker doubles it, before it's truncated, and one on the target does nothing", () => {
  const leeched = (wearer: "attacker" | "target" | null) => {
    const attacker = createUnit(
      "a",
      unitStats({ power: 200, attack: { leechPct: 0.333 } }),
      0,
      0,
      0,
    );
    attacker.hp = 400;
    const target = createUnit("t", unitStats(), 1, 1, 0);
    const state = gameState([attacker, target]);
    if (wearer) {
      const unit = wearer === "attacker" ? attacker : target;
      unit.buffs = [{ spec: soulstoneSpec, sourceUnitId: unit.id }];
    }
    const result = resolveAttack(state, attacker.id, target.id);
    equal(result.hits[0].damage, 200);
    applyAttackResult(state, result);
    equal(findUnit(state, attacker.id).hp, 400 + result.leechHeal);
    return result.leechHeal;
  };

  equal(leeched(null), 65); // 200 * 0.333 = 66.6 -> 66 -> 65
  // 133.2 -> 133 -> 135. Truncated before the doubling, it would be 130.
  equal(leeched("attacker"), 135);
  equal(leeched("target"), 65);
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

test("leech: a crystal or other inanimate unit feeds it nothing, though a unit caught in the same blast still does", () => {
  const strike = (
    over: Parameters<typeof unitStats>[0],
    { bystander = false } = {},
  ) => {
    const attacker = createUnit(
      "a",
      unitStats({
        power: 300,
        aoeRadius: 1,
        attack: { leechPct: 0.5, aoeDamageConservation: 1 },
      }),
      0,
      0,
      0,
    );
    attacker.hp = 400;
    const target = createUnit(
      "t",
      unitStats({ hitpoints: 1000, ...over }),
      1,
      1,
      0,
    );
    const beside = createUnit("b", unitStats({ hitpoints: 100 }), 1, 2, 0);
    return resolveAttack(
      gameState(bystander ? [attacker, target, beside] : [attacker, target]),
      attacker.id,
      target.id,
    );
  };

  for (const over of [{ victoryUnit: true }, { inanimate: true }]) {
    const alone = strike(over);
    equal(alone.hits[0].damage, 300); // the hit itself is as ever
    equal(alone.leechHeal, 0);
    equal(alone.attackerHpAfter, 400);
    ok(!alone.events.some((e) => e.type === "heal"));

    // Only the unit beside it counts: half of the 100 HP it had.
    const both = strike(over, { bystander: true });
    equal(both.hits.length, 2);
    equal(both.leechHeal, 50);
  }
});

/** The spike armor's Spikes (database.xml's spikePlate: 33), without its max HP. */
const spikePlate = (over: Partial<BuffSpec> = {}): BuffSpec =>
  buffSpec({
    name: "spikePlate",
    effects: [{ kind: "modifyStat", stat: "spikes", mode: "add", value: 33 }],
    ...over,
  });
/** A 1000 HP unit of player 1 at (x, 0) wearing `spec`. */
const spikedAt = (x: number, spec: BuffSpec = spikePlate()) => {
  const unit = createUnit("warrior", unitStats(), 1, x, 0);
  unit.buffs.push({ spec, sourceUnitId: unit.id });
  return unit;
};

test("spikes: a hit on a spiked unit sends 33% of what it took back at the attacker, through the attacker's own Defense", () => {
  // Challenge 517's paladin: 160 on the spiked warrior.
  const paladin = createUnit(
    "paladin",
    unitStats({ power: 160, defense: 20, resist: 50 }),
    0,
    0,
    0,
  );
  const warrior = spikedAt(1);
  const state = gameState([paladin, warrior]);

  const result = resolveAttack(state, paladin.id, warrior.id);
  equal(result.hits[0].damage, 160);
  // trunc(0.33 x 160) = 52, less her 20% Defense: 41, onto a multiple of 5.
  deepEqual(result.spiked, {
    hit: {
      unitId: paladin.id,
      damage: 40,
      hpBefore: 1000,
      hpAfter: 960,
      knockedOut: false,
      blockedByBarrier: false,
      combo: 0,
    },
    events: [
      {
        type: "damage",
        unitId: paladin.id,
        amount: 40,
        hpBefore: 1000,
        hpAfter: 960,
      },
    ],
  });
  equal(result.attackerHpAfter, 960);
  equal(result.leechHeal, 0);
  ok(
    !result.events.some((e) => e.unitId === paladin.id),
    "kept apart from the attack's own events",
  );
  applyAttackResult(state, result);
  equal(findUnit(state, paladin.id).hp, 960);
  equal(findUnit(state, warrior.id).hp, 840);
});

test("spikes: 0.33 is a float32 a hair under it, so 100 taken sends back 32", () => {
  const attacker = createUnit("a", unitStats({ power: 100 }), 0, 0, 0);
  const warrior = spikedAt(1);
  const result = resolveAttack(
    gameState([attacker, warrior]),
    attacker.id,
    warrior.id,
  );
  equal(result.spiked!.hit.damage, 30, "32 onto a multiple of 5, not 33's 35");
});

test("spikes: a magic attacker's come back through its Resist", () => {
  const cleric = createUnit(
    "cleric",
    unitStats({ power: 160, damageType: "Magic", defense: 50, resist: 20 }),
    0,
    0,
    0,
  );
  const warrior = spikedAt(1);
  const result = resolveAttack(
    gameState([cleric, warrior]),
    cleric.id,
    warrior.id,
  );
  equal(result.spiked!.hit.damage, 40); // 52 less 20%, not 50%'s 25
});

test("spikes: never take the attacker below 100 HP, and leave one at or under it alone", () => {
  const hit = (hp: number) => {
    const attacker = createUnit("a", unitStats({ power: 300 }), 0, 0, 0);
    attacker.hp = hp;
    const warrior = spikedAt(1);
    const state = gameState([attacker, warrior]);
    const result = resolveAttack(state, attacker.id, warrior.id);
    applyAttackResult(state, result);
    return { result, hp: findUnit(state, attacker.id).hp };
  };
  // 98 back, but only 20 of it fits above 100.
  const { result, hp } = hit(120);
  equal(result.spiked!.hit.damage, 20);
  equal(hp, 100);
  for (const at of [100, 90]) {
    const low = hit(at);
    equal(low.result.spiked, null);
    equal(low.result.attackerHpAfter, at);
    equal(low.hp, at);
  }
});

test("spikes: every unit the attack hits sends back its share, with its buffs as the hit left them", () => {
  const attacker = createUnit(
    "a",
    unitStats({
      power: 200,
      aoeRadius: 1,
      attack: { aoeDamageConservation: 0.5 },
    }),
    0,
    0,
    1,
  );
  const target = spikedAt(1);
  target.y = 1;
  const beside = spikedAt(1); // (1, 0): 100 of the splash
  // One whose spikes come off as it's hurt sends nothing back.
  const brittle = spikedAt(1, spikePlate({ consume: "onDamaged" }));
  brittle.y = 2;
  const result = resolveAttack(
    gameState([attacker, target, beside, brittle]),
    attacker.id,
    target.id,
  );
  deepEqual(
    result.hits.map((h) => h.damage),
    [200, 100, 100],
  );
  // 65 + 32 = 97, onto a multiple of 5.
  equal(result.spiked!.hit.damage, 95);
});

test("spikes: a spiked unit the hit knocks out still sends its share - its gear stays on", () => {
  const attacker = createUnit("a", unitStats({ power: 300 }), 0, 0, 0);
  const warrior = spikedAt(1);
  warrior.hp = 100;
  const result = resolveAttack(
    gameState([attacker, warrior]),
    attacker.id,
    warrior.id,
  );
  equal(result.hits[0].knockedOut, true);
  equal(result.spiked!.hit.damage, 30); // 32 of the 100 it had
});

test("spikes: the leech and the spikes settle together - a heal of what's left, or damage", () => {
  const leecher = (leechPct: number) => {
    const attacker = createUnit(
      "a",
      unitStats({ power: 300, attack: { leechPct } }),
      0,
      0,
      0,
    );
    attacker.hp = 500;
    const warrior = spikedAt(1);
    return resolveAttack(
      gameState([attacker, warrior]),
      attacker.id,
      warrior.id,
    );
  };
  // 150 leeched, 98 back: 52, onto a multiple of 5.
  const more = leecher(0.5);
  equal(more.leechHeal, 50);
  equal(more.spiked, null);
  equal(more.attackerHpAfter, 550);
  ok(more.events.some((e) => e.type === "heal" && e.amount === 50));
  // 60 leeched, 98 back: 38 of damage.
  const less = leecher(0.2);
  equal(less.leechHeal, 0);
  ok(!less.events.some((e) => e.type === "heal"));
  equal(less.spiked!.hit.damage, 40);
  equal(less.attackerHpAfter, 460);
});

test("spikes: a shield on the attacker eats what they send back, and goes", () => {
  const attacker = createUnit("a", unitStats({ power: 160 }), 0, 0, 0);
  attacker.buffs = [{ spec: shield(), sourceUnitId: 999 }];
  const warrior = spikedAt(1);
  const state = gameState([attacker, warrior]);
  const result = resolveAttack(state, attacker.id, warrior.id);
  equal(result.spiked!.hit.damage, 0);
  equal(result.spiked!.hit.blockedByBarrier, true);
  deepEqual(eventTypes(result.spiked!.events), ["blocked", "buffConsumed"]);
  applyAttackResult(state, result);
  deepEqual(findUnit(state, attacker.id).buffs, []);
  equal(findUnit(state, attacker.id).hp, 1000);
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

test("knockback: a <NotKnockbackable/> unit (a crystal) is never moved - no move, no event", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, attack: { knockback: 1 } }),
    0,
    2,
    2,
  );
  const crystal = createUnit(
    "c",
    unitStats({ hitpoints: 9000, notKnockbackable: true }),
    1,
    3,
    2,
  );
  const state = gameState([attacker, crystal]);

  const result = resolveAttack(state, attacker.id, crystal.id);
  equal(result.hits[0].knockbackTo, undefined);
  ok(!result.events.some((e) => e.type === "knockback"));
  applyAttackResult(state, result);
  deepEqual(
    { x: findUnit(state, crystal.id).x, y: findUnit(state, crystal.id).y },
    { x: 3, y: 2 },
  );
});

test("knockback: a radial blast scatters the units around a crystal, but not the crystal", () => {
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
  const target = createUnit("t", unitStats({ hitpoints: 2000 }), 1, 5, 2);
  const crystal = createUnit(
    "c",
    unitStats({ hitpoints: 9000, notKnockbackable: true }),
    1,
    6,
    2,
  );
  const north = createUnit("n", unitStats({ hitpoints: 2000 }), 1, 5, 1);
  const state = gameState([attacker, target, crystal, north]);

  const result = resolveAttack(state, attacker.id, target.id);
  equal(
    result.hits.find((h) => h.unitId === crystal.id)?.knockbackTo,
    undefined,
  );
  deepEqual(result.hits.find((h) => h.unitId === north.id)?.knockbackTo, {
    x: 5,
    y: 0,
  });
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

test("knockback: a body holds its square against a pull or a push, whichever side it's on and whether or not the hit knocks its unit out", () => {
  const strike = (
    knockback: number,
    hitpoints: number,
    lying: { player: number; x: number } | null,
  ) => {
    // The impaler's kind: it strikes from two squares off.
    const attacker = createUnit(
      "a",
      unitStats({ power: 300, maxRange: 2, attack: { knockback } }),
      0,
      2,
      2,
    );
    const target = createUnit("t", unitStats({ hitpoints }), 1, 4, 2);
    const units = [attacker, target];
    if (lying) {
      const fallen = createUnit("f", unitStats(), lying.player, lying.x, 2);
      fallen.hp = 0;
      fallen.knockedOut = true;
      units.push(fallen);
    }
    const state = gameState(units);
    const result = resolveAttack(state, attacker.id, target.id);
    applyAttackResult(state, result);
    equal(target.knockedOut, hitpoints <= 300);
    deepEqual(result.stomped, [], "a push never stomps");
    return target.x;
  };
  for (const hitpoints of [800, 100]) {
    equal(strike(-1, hitpoints, null), 3, "pulled into an empty square");
    equal(strike(2, hitpoints, null), 6, "pushed over empty squares");
    for (const player of [0, 1]) {
      equal(strike(-1, hitpoints, { player, x: 3 }), 4, "not pulled");
      equal(strike(2, hitpoints, { player, x: 5 }), 4, "not pushed");
      equal(strike(2, hitpoints, { player, x: 6 }), 5, "stops before it");
    }
  }
});

test("knockback: a unit left standing stops before the other side's deploy zone, but one the hit knocks out is pushed into it as a body", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 100, attack: { knockback: 2 } }),
    0,
    2,
    2,
  );
  // The target's other side is player 0: its zone is where it can't go.
  const deployZone = [{ x: 5, y: 2, player: 0 }];
  const standing = createUnit("s", unitStats({ hitpoints: 800 }), 1, 3, 2);
  const shoved = resolveAttack(
    gameState([attacker, standing], { deployZone }),
    attacker.id,
    standing.id,
  );
  deepEqual(shoved.hits[0].knockbackTo, { x: 4, y: 2 }, "one square, not two");

  const nextTo = createUnit("a2", attacker.stats, 0, 3, 2);
  const beside = createUnit("b", unitStats({ hitpoints: 800 }), 1, 4, 2);
  const held = resolveAttack(
    gameState([nextTo, beside], { deployZone }),
    nextTo.id,
    beside.id,
  );
  equal(held.hits[0].knockbackTo, undefined, "nowhere to go");
  ok(!held.events.some((e) => e.type === "knockback"));

  const weak = createUnit("w", unitStats({ hitpoints: 100 }), 1, 3, 2);
  const felled = resolveAttack(
    gameState([attacker, weak], { deployZone }),
    attacker.id,
    weak.id,
  );
  ok(felled.hits[0].knockedOut);
  deepEqual(felled.hits[0].knockbackTo, { x: 5, y: 2 }, "a body may go there");
});

test("knockback: a hit that takes no HP moves nobody - not even an <AutoKnockback/> unit", () => {
  const strike = (autoKnockback: boolean) => {
    const attacker = createUnit(
      "a",
      unitStats({ attack: { knockback: 1 } }),
      0,
      2,
      2,
    );
    const wall = createUnit(
      "w",
      unitStats({ defense: 100, autoKnockback }),
      1,
      3,
      2,
    );
    const result = resolveAttack(
      gameState([attacker, wall]),
      attacker.id,
      wall.id,
    );
    equal(result.hits[0].damage, 0);
    return [result.hits[0].knockbackTo, eventTypes(result.events)];
  };
  deepEqual(strike(false), [undefined, []]);
  deepEqual(strike(true), [undefined, []]);
});

test("knockback: a rangedOnlyKnockback striker (the TF2 soldier) knocks out a unit beside him where it stands, but shoves one two squares off", () => {
  const strike = (x: number) => {
    const soldier = createUnit(
      "s",
      unitStats({
        power: 300,
        attack: { knockback: 1, rangedOnlyKnockback: true },
      }),
      0,
      2,
      2,
    );
    const target = createUnit("t", unitStats({ hitpoints: 200 }), 1, x, 2);
    return resolveAttack(gameState([soldier, target]), soldier.id, target.id);
  };
  const beside = strike(3);
  deepEqual(eventTypes(beside.events), ["damage", "ko"]);
  equal(beside.hits[0].knockbackTo, undefined);
  const off = strike(4);
  deepEqual(eventTypes(off.events), ["damage", "knockback", "ko"]);
  deepEqual(off.hits[0].knockbackTo, { x: 5, y: 2 });
});

test("an attack that stomps an enemy body earns an <APForStomp/> attacker's side a point, and only that", () => {
  const stompOn = (apForStomp: boolean) => {
    const attacker = createUnit("a", unitStats({ apForStomp }), 0, 1, 1);
    const body = createUnit("b", unitStats(), 1, 2, 1);
    body.knockedOut = true;
    const state = gameState([attacker, body], { ap: 2 });
    const result = resolveAttack(state, attacker.id, body.id);
    applyAttackResult(state, result);
    return [result.apForStomp, state.ap];
  };
  deepEqual(stompOn(true), [1, 3]);
  deepEqual(stompOn(false), [0, 2]);
});

/** A TF2 spy of `player`'s at (x, y): 200 Power, his BackstabMultiplier 4. */
const spyAt = (player: number, x: number, y: number, attack = {}) =>
  createUnit(
    "spy",
    unitStats({
      power: 200,
      maxRange: 2,
      attack: { backstabMultiplier: 4, ...attack },
    }),
    player,
    x,
    y,
  );

test("isBackstab: from past the victim the way the attacker's side faces - right of it for player 0, left of it for player 1 - not straight above or below", () => {
  const victim = createUnit("v", unitStats(), 1, 4, 2);
  equal(isBackstab(spyAt(0, 5, 2), victim), true);
  equal(isBackstab(spyAt(0, 5, 3), victim), true, "a row off still counts");
  equal(isBackstab(spyAt(0, 3, 2), victim), false, "from the front");
  equal(isBackstab(spyAt(0, 4, 3), victim), false, "from above");
  const playerZero = createUnit("v", unitStats(), 0, 4, 2);
  equal(isBackstab(spyAt(1, 3, 2), playerZero), true);
  equal(isBackstab(spyAt(1, 5, 2), playerZero), false);
});

test("isBackstab: never without a BackstabMultiplier, nor on a crystal or an <Inanimate/> type", () => {
  const behind = (stats = {}) => createUnit("v", unitStats(stats), 1, 4, 2);
  equal(isBackstab(spyAt(0, 5, 2, { backstabMultiplier: 0 }), behind()), false);
  equal(isBackstab(spyAt(0, 5, 2), behind({ victoryUnit: true })), false);
  equal(isBackstab(spyAt(0, 5, 2), behind({ inanimate: true })), false);
});

test("a backstab multiplies the hit, with the melee or ranged multiplier, before Defense - and the result says so", () => {
  const stab = (spy: ReturnType<typeof spyAt>) => {
    const victim = createUnit(
      "v",
      unitStats({ hitpoints: 5000, defense: 20 }),
      1,
      4,
      2,
    );
    const result = resolveAttack(gameState([spy, victim]), spy.id, victim.id);
    return [result.hits[0]!.damage, result.backstab];
  };
  deepEqual(stab(spyAt(0, 5, 2)), [640, true], "200 x 4, less 20%");
  deepEqual(stab(spyAt(0, 3, 2)), [160, false]);
  deepEqual(
    stab(spyAt(0, 5, 2, { meleeDamageMultiplier: 0.5 })),
    [320, true],
    "200 x 0.5 x 4, less 20%",
  );
});

test("a backstab is judged for each unit an attack hits", () => {
  const spy = createUnit(
    "spy",
    unitStats({
      power: 200,
      maxRange: 2,
      aoeRadius: 1,
      attack: { backstabMultiplier: 4, aoeDamageConservation: 1 },
    }),
    0,
    4,
    0,
  );
  const target = createUnit("t", unitStats({ hitpoints: 5000 }), 1, 3, 1);
  const level = createUnit("l", unitStats({ hitpoints: 5000 }), 1, 4, 1);
  const state = gameState([spy, target, level]);
  const result = resolveAttack(state, spy.id, target.id);
  deepEqual(
    result.hits.map((h) => [h.unitId, h.damage]),
    [
      [target.id, 800],
      [level.id, 200],
    ],
  );
});

/** A TF2 pyro: 400 Power, reaching `maxRange`, its flame piercing at `pierceMultiplier`, with the AttackInfo constructor's conservation of 1. */
function pyro(
  x: number,
  y: number,
  over: Parameters<typeof unitStats>[0] = {},
  attack: Partial<AttackSpec> = {},
) {
  return createUnit(
    "pyro",
    unitStats({
      power: 400,
      maxRange: 2,
      ...over,
      attack: {
        pierceMultiplier: 1,
        aoeDamageConservation: 1,
        ignoresBlockers: true,
        ...attack,
      },
    }),
    0,
    x,
    y,
  );
}
const enemyAt = (x: number, y: number, over = {}) =>
  createUnit("e", unitStats({ hitpoints: 1000, ...over }), 1, x, y);
const hitsOf = (
  state: ReturnType<typeof gameState>,
  from: number,
  at: number,
) => resolveAttack(state, from, at).hits.map((h) => [h.unitId, h.damage]);

test("pierce: the flame runs on past its target to the end of its reach, burning every enemy on the line", () => {
  const attacker = pyro(4, 1);
  const target = enemyAt(4, 2);
  const behind = enemyAt(4, 3);
  const beyond = enemyAt(4, 4); // three squares off: out of its reach
  const aside = enemyAt(5, 2);
  const state = gameState([attacker, target, behind, beyond, aside]);
  deepEqual(hitsOf(state, attacker.id, target.id), [
    [target.id, 400],
    [behind.id, 400],
  ]);
});

test("pierce: the line passes over the attacker's own side and the bodies on it", () => {
  const attacker = pyro(0, 2, { maxRange: 3 });
  const ally = createUnit("a", unitStats(), 0, 1, 2);
  const target = enemyAt(2, 2);
  const body = enemyAt(3, 2);
  body.knockedOut = true;
  const state = gameState([attacker, ally, target, body]);
  deepEqual(hitsOf(state, attacker.id, target.id), [[target.id, 400]]);
});

test("pierce: its reach adds the BonusRange box's far edge - xMax either way along a row, yMax along a column - and the line comes in board order", () => {
  const box = { xMin: 0, xMax: 2, yMin: 0, yMax: 1 };
  // Aimed toward -x from 5,2: MaxRange 1 + xMax 2 reaches 2,2.
  const leftward = pyro(5, 2, { maxRange: 1, bonusRange: box });
  const near = enemyAt(4, 2);
  const mid = enemyAt(3, 2);
  const far = enemyAt(2, 2);
  const past = enemyAt(1, 2);
  deepEqual(
    hitsOf(gameState([leftward, near, mid, far, past]), leftward.id, near.id),
    [
      [near.id, 400],
      [far.id, 400],
      [mid.id, 400],
    ],
  );
  // Up a column from 2,0: MaxRange 1 + yMax 1 reaches 2,2.
  const upward = pyro(2, 0, { maxRange: 1, bonusRange: box });
  const above = enemyAt(2, 1);
  const twoUp = enemyAt(2, 2);
  const threeUp = enemyAt(2, 3);
  deepEqual(
    hitsOf(gameState([upward, above, twoUp, threeUp]), upward.id, above.id),
    [
      [above.id, 400],
      [twoUp.id, 400],
    ],
  );
});

test("pierce: each one past the target takes pierceMultiplier x the conservation to the power of its squares from the target", () => {
  const attacker = pyro(
    0,
    2,
    { maxRange: 3 },
    { pierceMultiplier: 0.5, aoeDamageConservation: 0.5 },
  );
  const target = enemyAt(1, 2);
  const next = enemyAt(2, 2);
  const last = enemyAt(3, 2);
  deepEqual(
    hitsOf(gameState([attacker, target, next, last]), attacker.id, target.id),
    [
      [target.id, 400],
      [next.id, 100], // 400 x 0.5 x 0.5
      [last.id, 50], // 400 x 0.5 x 0.25
    ],
  );
});

test("pierce: aimed off its row and column, the flame burns its target alone", () => {
  const attacker = pyro(0, 0);
  const target = enemyAt(1, 1);
  const beyond = enemyAt(2, 2);
  deepEqual(
    hitsOf(gameState([attacker, target, beyond]), attacker.id, target.id),
    [[target.id, 400]],
  );
});

test("pierce: without a pierceMultiplier a shot stops at its target", () => {
  const attacker = pyro(4, 1, {}, { pierceMultiplier: 0 });
  const target = enemyAt(4, 2);
  const behind = enemyAt(4, 3);
  deepEqual(
    hitsOf(gameState([attacker, target, behind]), attacker.id, target.id),
    [[target.id, 400]],
  );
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

/** A bamboo of the attackers' side, which they can attack too. */
const ownBamboo = (x: number, y: number, hitpoints = 1200) =>
  createUnit(
    "bamboo",
    unitStats({ hitpoints, attackableByAll: true, diesOnKnockOut: true }),
    0,
    x,
    y,
  );

test("bamboo: its own side's attack damages it, and destroys it once its HP runs out", () => {
  const attacker = createUnit("a", unitStats({ power: 300 }), 0, 1, 2);
  const bamboo = ownBamboo(2, 2, 500);
  const state = gameState([attacker, bamboo]);
  applyAttackResult(state, resolveAttack(state, attacker.id, bamboo.id));
  equal(bamboo.hp, 200);
  applyAttackResult(state, resolveAttack(state, attacker.id, bamboo.id));
  deepEqual(
    state.units.map((u) => u.id),
    [attacker.id],
  );
});

test("bamboo: its own side's blast and flame catch it, and still spare the allies beside it", () => {
  const blaster = createUnit(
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
  const target = enemyAt(5, 2);
  const beside = ownBamboo(5, 1);
  const ally = createUnit("ally", unitStats(), 0, 5, 3);
  deepEqual(
    hitsOf(
      gameState([blaster, target, beside, ally]),
      blaster.id,
      target.id,
    ).map(([id]) => id),
    [target.id, beside.id],
  );

  const burner = pyro(0, 2, { maxRange: 3 });
  const inLine = ownBamboo(1, 2);
  const friend = createUnit("ally", unitStats(), 0, 3, 2);
  const burnt = enemyAt(2, 2);
  deepEqual(
    hitsOf(gameState([burner, inLine, burnt, friend]), burner.id, burnt.id).map(
      ([id]) => id,
    ),
    [burnt.id, inLine.id],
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
    overrideEquippable: true,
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

test("buff: attachOnHit staples a debuff onto the damaged target", () => {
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

test("buff: an attack's attachOnHit goes only on the unit it was aimed at, not the rest of its blast", () => {
  // The annihilator: a radius-1 blast carrying physicalWeaknessDebuff.
  const attacker = createUnit(
    "a",
    unitStats({
      power: 300,
      aoeRadius: 1,
      attack: {
        aoeDamageConservation: 0.2,
        attachOnHit: [physicalWeakness()],
      },
    }),
    0,
    2,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 2000 }), 1, 4, 2);
  const beside = createUnit("b", unitStats({ hitpoints: 2000 }), 1, 4, 3);
  const state = gameState([attacker, target, beside]);

  const result = resolveAttack(state, attacker.id, target.id);
  ok(result.hits.some((h) => h.unitId === beside.id && h.damage > 0));
  deepEqual(
    result.attached.map((a) => a.unitId),
    [target.id],
  );
  deepEqual(
    result.events.filter((e) => e.type === "buffAttached").map((e) => e.unitId),
    [target.id],
  );
});

test("chain: a jump hit takes no on-hit debuff - only the aimed unit does", () => {
  const sword = createUnit(
    "sw",
    chainAttack({
      chain: {
        radius: 1,
        jumps: 1,
        falloff: 0.75,
        healOnly: false,
        splitCount: 1,
      },
      attachOnHit: [physicalWeakness()],
    }),
    0,
    0,
    2,
  );
  const a = createUnit("a", unitStats({ hitpoints: 2000 }), 1, 4, 2);
  const b = createUnit("b", unitStats({ hitpoints: 2000 }), 1, 5, 2);
  const state = gameState([sword, a, b]);

  const result = resolveAttack(state, sword.id, a.id);
  ok(result.hits.some((h) => h.unitId === b.id && h.damage > 0));
  deepEqual(
    result.attached.map((x) => x.unitId),
    [a.id],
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

test("buff: the annihilator's debuff doesn't stack - more blasts, from it or another, leave one, so a drill on an armored unit does 780", () => {
  const bazooka = (y: number) =>
    createUnit(
      "bazooka",
      unitStats({
        power: 300,
        damageType: "Magic",
        attack: { attachOnHit: [physicalWeakness()] },
      }),
      0,
      2,
      y,
    );
  const first = bazooka(2);
  const second = bazooka(3);
  // The Shadow: no Defense of its own, 20 from the armor it wears.
  const target = createUnit(
    "sh-shadow",
    unitStats({ hitpoints: 9000 }),
    1,
    3,
    2,
  );
  const armor = buffSpec({
    name: "armor",
    effects: [{ kind: "modifyStat", stat: "defense", mode: "add", value: 20 }],
  });
  target.buffs = [{ spec: armor, sourceUnitId: target.id }];
  const state = gameState([first, second, target]);

  const attached = [first, first, second].map((attacker) => {
    const result = resolveAttack(state, attacker.id, target.id);
    applyAttackResult(state, result);
    return [
      result.attached.length,
      result.events.filter((e) => e.type === "buffAttached").length,
    ];
  });
  deepEqual(attached, [
    [1, 1],
    [0, 0],
    [0, 0],
  ]);
  deepEqual(
    findUnit(state, target.id).buffs.map((b) => [b.spec.name, b.sourceUnitId]),
    [
      ["armor", target.id],
      ["physicalWeaknessDebuff", first.id],
    ],
  );

  const drill = resolveAreaCast(
    state,
    { x: 3, y: 2 },
    {
      casterPlayer: 0,
      power: 600,
      damageType: "physical",
      aoeRadius: 0,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 0,
      attachOnHit: [],
    },
  );
  equal(drill.hits[0].damage, 780); // 20 - 50 = -30 Defense: 600 * 1.3
});

test("buff: a physical hit that burns the debuff puts its own one on in its place", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 300, attack: { attachOnHit: [physicalWeakness()] } }),
    0,
    2,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 2000 }), 1, 3, 2);
  target.buffs = [{ spec: physicalWeakness(), sourceUnitId: 999 }];
  const state = gameState([attacker, target]);

  applyAttackResult(state, resolveAttack(state, attacker.id, target.id));
  deepEqual(
    findUnit(state, target.id).buffs.map((b) => b.sourceUnitId),
    [attacker.id],
  );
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

/** A board with settings.xml's crystal squares: Assault Boost +300, Crystal Boost -200. */
const crystalBoard = (
  units: ReturnType<typeof createUnit>[],
  premiumTiles: { type: string; x: number; y: number }[],
) =>
  gameState(units, {
    settings: gameSettings({
      premiumTileAmounts: {
        victorydamageadd: 300,
        victorydamagesubtract: -200,
      },
    }),
    premiumTiles,
  });

const crystal = (x: number, y: number, over = {}) =>
  createUnit(
    "Crystal",
    unitStats({ hitpoints: 9000, victoryUnit: true, inanimate: true, ...over }),
    1,
    x,
    y,
  );

test("crystal squares: an ally on an Assault Boost square adds to a hit on the enemy crystal, after the crystal's Defense", () => {
  const attacker = createUnit("a", unitStats({ power: 300 }), 0, 5, 2);
  const target = crystal(6, 2, { defense: 20 });
  const knight = createUnit("k", unitStats({ hitpoints: 800 }), 1, 5, 3);
  const engineer = createUnit("e", unitStats({ premiumBonus: 1.4 }), 0, 4, 0);
  const state = crystalBoard(
    [attacker, target, knight, engineer],
    [{ type: "VictoryDamageAdd", x: 4, y: 0 }],
  );

  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.hits[0].damage, 660); // 300 less 20%, + 300 * 1.4
  equal(result.hits[0].hpAfter, 8340);

  // Any other target gets nothing extra.
  equal(resolveAttack(state, attacker.id, knight.id).hits[0].damage, 300);
});

test("crystal squares: the bonus shares an AoE splash's cut but not the ranged multiplier", () => {
  const attacker = createUnit(
    "a",
    unitStats({
      power: 300,
      maxRange: 3,
      aoeRadius: 1,
      attack: { aoeDamageConservation: 0.5, rangedDamageMultiplier: 0.5 },
    }),
    0,
    1,
    2,
  );
  const target = crystal(3, 2);
  const knight = createUnit("k", unitStats({ hitpoints: 800 }), 1, 4, 2);
  const ally = createUnit("b", unitStats(), 0, 0, 0);
  const state = crystalBoard(
    [attacker, target, knight, ally],
    [{ type: "VictoryDamageAdd", x: 0, y: 0 }],
  );

  const direct = resolveAttack(state, attacker.id, target.id);
  deepEqual(
    direct.hits.map((h) => h.damage),
    [450, 75], // crystal 300 * 0.5 + 300; knight's splash 300 * 0.25
  );

  const splashed = resolveAttack(state, attacker.id, knight.id);
  deepEqual(
    splashed.hits.map((h) => h.damage),
    [150, 225], // knight 300 * 0.5; crystal's splash 75 + 300 * 0.5
  );
});

test("assault boost: the demoman's 1.25 multiplies a hit on the crystal he's aimed at, crystal squares' bonus and all, but not a crystal his splash catches", () => {
  const demoman = createUnit(
    "d",
    unitStats({
      power: 200,
      aoeRadius: 1,
      attack: { aoeDamageConservation: 0.5, assaultBoost: 1.25 },
    }),
    0,
    1,
    2,
  );
  const aimedAt = crystal(3, 2);
  const beside = crystal(4, 2);
  const knight = createUnit("k", unitStats({ hitpoints: 800 }), 1, 3, 1);
  const ally = createUnit("b", unitStats(), 0, 0, 0);
  const state = crystalBoard(
    [demoman, aimedAt, beside, knight, ally],
    [{ type: "VictoryDamageAdd", x: 0, y: 0 }],
  );
  const damageById = (at: number) =>
    Object.fromEntries(hitsOf(state, demoman.id, at));

  deepEqual(damageById(aimedAt.id), {
    [aimedAt.id]: 625, // 200 x 1.25, + 300 x 1.25
    [beside.id]: 250, // 200 x 0.5, + 300 x 0.5
    [knight.id]: 100,
  });
  // Aimed at the knight, both crystals are only splashed.
  deepEqual(damageById(knight.id), {
    [knight.id]: 200,
    [aimedAt.id]: 250,
    [beside.id]: 250,
  });
});

test("crystal squares: an enemy on a Crystal Boost square can cancel a weak hit on its crystal", () => {
  const attacker = createUnit("a", unitStats({ power: 100 }), 0, 5, 2);
  const target = crystal(6, 2);
  const guard = createUnit("g", unitStats(), 1, 7, 0);
  const state = crystalBoard(
    [attacker, target, guard],
    [{ type: "VictoryDamageSubtract", x: 7, y: 0 }],
  );

  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.hits[0].damage, 0); // 100 - 200, floored at nothing
  deepEqual(eventTypes(result.events), []);
});

test("crystal squares: a shield on the crystal blocks the bonus along with the hit", () => {
  // Defense 100 stops the hit itself, so only the bonus reaches the shield.
  const attacker = createUnit("a", unitStats({ power: 300 }), 0, 5, 2);
  const target = crystal(6, 2, { defense: 100 });
  target.buffs = [{ spec: shield(), sourceUnitId: 999 }];
  const ally = createUnit("b", unitStats(), 0, 4, 0);
  const state = crystalBoard(
    [attacker, target, ally],
    [{ type: "VictoryDamageAdd", x: 4, y: 0 }],
  );

  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.hits[0].damage, 0);
  equal(result.hits[0].blockedByBarrier, true);
  deepEqual(eventTypes(result.events), ["blocked", "buffConsumed"]);
});

test("crystal squares: a hit with no Power behind it gets no bonus either", () => {
  const attacker = createUnit("a", unitStats({ power: 0 }), 0, 5, 2);
  const target = crystal(6, 2);
  const ally = createUnit("b", unitStats(), 0, 4, 0);
  const state = crystalBoard(
    [attacker, target, ally],
    [{ type: "VictoryDamageAdd", x: 4, y: 0 }],
  );

  equal(resolveAttack(state, attacker.id, target.id).hits[0].damage, 0);
});

/** The axe thrower: 200 Power, two squares' reach, `<AttackInfo cutdownBonus="200"/>`. */
const axeThrower = (x: number, y: number, attack: Partial<AttackSpec> = {}) =>
  createUnit(
    "axethrower",
    unitStats({
      power: 200,
      maxRange: 2,
      attack: { cutdownBonus: 200, ...attack },
    }),
    0,
    x,
    y,
  );

test("cutdown: a unit above half health takes the bonus on top, before its Defense - He Stands Alone's knight", () => {
  // challenge043: a knight on a Defense square (20 + 20) at 98% of 1000.
  const thrower = axeThrower(2, 2);
  const knight = createUnit(
    "knight",
    unitStats({ hitpoints: 1000, defense: 20 }),
    1,
    4,
    2,
  );
  knight.hp = 980;
  const state = gameState([thrower, knight], {
    premiumTiles: [{ type: "Defense", x: 4, y: 2 }],
  });
  const throwAxe = () => {
    const result = resolveAttack(state, thrower.id, knight.id);
    applyAttackResult(state, result);
    return result.hits[0].hpAfter;
  };

  equal(throwAxe(), 740); // (200 + 200) less 40%
  equal(throwAxe(), 500); // 74% is still above half
  equal(throwAxe(), 380); // exactly half isn't: 200 less 40%
  equal(throwAxe(), 260);
});

test("cutdown: no bonus at or below half health", () => {
  const thrower = axeThrower(2, 2);
  const target = createUnit("t", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  const state = gameState([thrower, target]);
  const damageAt = (hp: number) => {
    target.hp = hp;
    return resolveAttack(state, thrower.id, target.id).hits[0].damage;
  };
  equal(damageAt(1000), 400);
  equal(damageAt(505), 400);
  equal(damageAt(500), 200);
  equal(damageAt(495), 200);
});

test("cutdown: a crystal keeps giving the bonus down to a quarter of its HP", () => {
  const thrower = axeThrower(5, 2);
  const target = crystal(6, 2, { hitpoints: 4000 });
  const state = gameState([thrower, target]);
  const damageAt = (hp: number) => {
    target.hp = hp;
    return resolveAttack(state, thrower.id, target.id).hits[0].damage;
  };
  equal(damageAt(2000), 400); // half is nothing special for a crystal
  equal(damageAt(1005), 400);
  equal(damageAt(1000), 200);
});

test("cutdown: the bonus is added whole - neither the ranged multiplier nor a splash's cut scales it", () => {
  // A made-up thrower with a blast, to show each hit is judged on its own
  // unit's health and gets all 200 regardless of its share.
  const thrower = axeThrower(1, 2, {
    rangedDamageMultiplier: 0.5,
    aoeDamageConservation: 0.5,
  });
  thrower.stats.maxRange = 3;
  thrower.stats.aoeRadius = 1;
  const target = createUnit("t", unitStats({ hitpoints: 1000 }), 1, 3, 2);
  const healthy = createUnit("h", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  const wounded = createUnit("w", unitStats({ hitpoints: 1000 }), 1, 3, 3);
  wounded.hp = 500;
  const state = gameState([thrower, target, healthy, wounded]);

  const result = resolveAttack(state, thrower.id, target.id);
  deepEqual(
    result.hits.map((h) => [h.unitId, h.damage]),
    [
      [target.id, 300], // 200 * 0.5 + 200
      [healthy.id, 250], // 200 * 0.5 * 0.5 + 200
      [wounded.id, 50], // 200 * 0.5 * 0.5
    ],
  );
});

test("cutdown: a unit without it gets nothing extra", () => {
  const thrower = axeThrower(2, 2, { cutdownBonus: 0 });
  const target = createUnit("t", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  equal(
    resolveAttack(gameState([thrower, target]), thrower.id, target.id).hits[0]
      .damage,
    200,
  );
});

/** database.xml's `comboDebuff`: Combo, gone at the turn's end, one per caster per unit. */
const comboDebuff = buffSpec({
  name: "comboDebuff",
  aura: "ComboDebuff",
  effects: [{ kind: "combo" }],
  consume: "endOfTurn",
  onePerCasterPerUnit: true,
  overrideEquippable: true,
});

/** A Shaolin unit: 200 Power, melee, ComboCapable, leaving a comboDebuff with each hit. */
const shaolin = (x: number, y: number, attack: Partial<AttackSpec> = {}) =>
  createUnit(
    "sh-monk",
    unitStats({
      power: 200,
      comboCapable: true,
      attack: { attachOnHit: [comboDebuff], ...attack },
    }),
    0,
    x,
    y,
  );

/** `attacker` strikes `target`, the result applied: that hit. */
const strike = (
  state: ReturnType<typeof gameState>,
  attacker: { id: number },
  target: { id: number },
) => {
  const result = resolveAttack(state, attacker.id, target.id);
  applyAttackResult(state, result);
  return result.hits[0];
};

test("combo: each further Shaolin unit to strike the same enemy adds 200, then 400, then 800", () => {
  const target = createUnit("t", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  const strikers = [shaolin(3, 2), shaolin(5, 2), shaolin(4, 1), shaolin(4, 3)];
  const state = gameState([...strikers, target]);

  deepEqual(
    strikers.map((s) => {
      const hit = strike(state, s, target);
      return [hit.combo, hit.damage];
    }),
    [
      [1, 200],
      [2, 400],
      [3, 600],
      [4, 1000],
    ],
  );
  equal(target.buffs.length, 4); // one debuff from each
});

test("combo: a unit's second strike adds nothing and leaves no second debuff, but the next unit's still counts", () => {
  const target = createUnit("t", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  const [a, b, c] = [shaolin(3, 2), shaolin(5, 2), shaolin(4, 1)];
  const state = gameState([a, b, c, target]);

  strike(state, a, target);
  strike(state, b, target);
  const again = strike(state, a, target);
  deepEqual([again.combo, again.damage], [1, 200]);
  deepEqual(
    target.buffs.map((buff) => buff.sourceUnitId),
    [a.id, b.id],
  );
  deepEqual([strike(state, c, target).combo], [3]);
});

/** database.xml's `monkDebuff`: max HP x0.75, its caster's one out at a time. */
const monkDebuff = buffSpec({
  name: "monkDebuff",
  aura: "MonkDebuff",
  effects: [
    { kind: "modifyStat", stat: "maxHitpoints", mode: "multiply", value: 0.75 },
  ],
  onePerCaster: true,
});

/** Teamwork Counts' knight: 1000 HP, Defense 40, in armor and a resist helm (1200 max). */
const geared = (x: number, y: number) => {
  const knight = createUnit(
    "knight",
    unitStats({ hitpoints: 1000, defense: 40 }),
    1,
    x,
    y,
  );
  knight.buffs.push(
    { spec: armorSpec(), sourceUnitId: knight.id },
    { spec: armorSpec({ name: "resistHelm" }), sourceUnitId: knight.id },
  );
  knight.hp = 1200;
  return knight;
};

test("the Monk's debuff: his hit on a full knight takes 120, then the debuff brings him down to his new max - 250 in all", () => {
  const monk = shaolin(4, 3, { attachOnHit: [monkDebuff] });
  const knight = geared(4, 2);
  const state = gameState([monk, knight]);
  const result = resolveAttack(state, monk.id, knight.id);
  deepEqual([result.hits[0].damage, result.hits[0].hpAfter], [250, 950]);
  ok(
    result.events.some(
      (e) => e.type === "damage" && e.amount === 250 && e.hpAfter === 950,
    ),
  );
  applyAttackResult(state, result);
  deepEqual([knight.hp, maxHpOf(knight)], [950, 950]);
});

test("the Monk's debuff: a hurt unit already under the new max keeps what the hit left, and a knocked-out one stays at 0", () => {
  const monk = shaolin(4, 3, { attachOnHit: [monkDebuff] });
  const knight = geared(4, 2);
  knight.hp = 700;
  const state = gameState([monk, knight]);
  deepEqual(strike(state, monk, knight).hpAfter, 580); // 700 - 120
  knight.hp = 100;
  const blow = resolveAttack(state, monk.id, knight.id).hits[0];
  deepEqual([blow.hpAfter, blow.knockedOut], [0, true]);
});

test("the Monk's debuff: the leech counts the hit's damage, not what the debuff takes on top", () => {
  const monk = shaolin(4, 3, {
    attachOnHit: [monkDebuff],
    leechPct: 0.5,
  });
  monk.hp = 500;
  const knight = geared(4, 2);
  const result = resolveAttack(gameState([monk, knight]), monk.id, knight.id);
  equal(result.hits[0].damage, 250);
  equal(result.leechHeal, 60); // half of 120
});

test("a hit on a unit above its max HP takes it down to the max at least - the HP pool's cap - and one that does nothing leaves it", () => {
  // Its armor gone (so no equip): 1100 left of a 1000 max.
  const knight = createUnit("knight", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  const striker = createUnit("s", unitStats({ power: 50 }), 0, 3, 2);
  const state = gameState([striker, knight]);
  const hitAt = (hp: number) => {
    knight.hp = hp;
    const { damage, hpAfter } = resolveAttack(state, striker.id, knight.id)
      .hits[0];
    return [damage, hpAfter];
  };
  // 50 off 1100 is 1050, held to 1000: it takes 100.
  deepEqual(hitAt(1100), [100, 1000]);
  // Under the max, it takes what it does.
  deepEqual(hitAt(800), [50, 750]);
  // A shield eats the hit: no change, so no cap.
  knight.buffs.push({
    spec: buffSpec({
      name: "shield",
      consume: "triggered",
      effects: [{ kind: "barrier", value: 1 }],
    }),
    sourceUnitId: knight.id,
  });
  deepEqual(hitAt(1100), [0, 1100]);
});

/** Who put each of a unit's buffs on it. */
const casters = (u: { buffs: { sourceUnitId: number }[] }) =>
  u.buffs.map((buff) => buff.sourceUnitId);

test("the Monk's debuff on a new unit comes off the last one he put it on, and a second hit on the same one leaves the one", () => {
  const monk = shaolin(4, 3, { attachOnHit: [monkDebuff] });
  const a = createUnit("a", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  const b = createUnit("b", unitStats({ hitpoints: 9000 }), 1, 5, 3);
  const state = gameState([monk, a, b]);

  strike(state, monk, a);
  const again = resolveAttack(state, monk.id, a.id);
  equal(again.hits[0].hpAfter, 6750 - 200, "just damage");
  deepEqual([again.attached, again.consumed], [[], []]);
  applyAttackResult(state, again);
  deepEqual(casters(a), [monk.id]);

  const result = resolveAttack(state, monk.id, b.id);
  ok(
    result.events.some(
      (e) =>
        e.type === "buffConsumed" &&
        e.unitId === a.id &&
        e.buffName === "monkDebuff",
    ),
  );
  applyAttackResult(state, result);
  deepEqual([casters(a), casters(b)], [[], [monk.id]]);
});

test("the Monk's debuff doesn't stack: on a unit wearing another Monk's, a Monk only does damage, and his own stays where it is", () => {
  const [first, second, third] = [
    shaolin(4, 3, { attachOnHit: [monkDebuff] }),
    shaolin(3, 2, { attachOnHit: [monkDebuff] }),
    shaolin(5, 2, { attachOnHit: [monkDebuff] }),
  ];
  const a = createUnit("a", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  const b = createUnit("b", unitStats({ hitpoints: 9000 }), 1, 3, 3);
  const state = gameState([first, second, third, a, b]);

  strike(state, second, b);
  strike(state, first, a);
  equal(strike(state, second, a).hpAfter, 6750 - 200);
  equal(strike(state, third, a).hpAfter, 6750 - 400);
  equal(maxHpOf(a), 6750, "one quarter off, not three");
  deepEqual([casters(a), casters(b)], [[first.id], [second.id]]);
});

/** database.xml's `poisonerDebuff`: it takes more from every hit until one lands. */
const poisonerDebuff = buffSpec({
  name: "poisonerDebuff",
  aura: "PoisonerDebuff",
  consume: "onDamaged",
});

test("a crystal can't wear the Monk's debuff: his hit only does damage, but still takes his last one off its unit", () => {
  const monk = shaolin(4, 3, { attachOnHit: [monkDebuff] });
  const a = createUnit("a", unitStats({ hitpoints: 9000 }), 1, 5, 3);
  const crystal = createUnit(
    "crystal",
    unitStats({ hitpoints: 4500, notEquippable: true }),
    1,
    4,
    2,
  );
  const state = gameState([monk, a, crystal]);
  strike(state, monk, a);

  equal(strike(state, monk, crystal).hpAfter, 4500 - 200);
  equal(maxHpOf(crystal), 4500);
  deepEqual([casters(a), casters(crystal)], [[], []]);
});

test("a crystal can't wear the poisoner's or priestess's debuff, but the combo and annihilator ones go on it", () => {
  const attacker = shaolin(4, 3, {
    attachOnHit: [
      comboDebuff,
      poisonerDebuff,
      weakenBuff(),
      physicalWeakness(),
    ],
  });
  const wornBy = (notEquippable: boolean) => {
    const target = createUnit(
      "t",
      unitStats({ hitpoints: 4500, notEquippable }),
      1,
      4,
      2,
    );
    strike(gameState([attacker, target]), attacker, target);
    return target.buffs.map((buff) => buff.spec.name);
  };
  deepEqual(wornBy(true), ["comboDebuff", physicalWeakness().name]);
  deepEqual(wornBy(false), [
    "comboDebuff",
    "poisonerDebuff",
    "weakenBuff",
    physicalWeakness().name,
  ]);
});

/** The Windblade: a chain of one more hop splitting two ways within 1 square, at half, AOEAttach - her combo debuff on every unit she hits. */
const aoeWindblade = (x: number, y: number, aoeAttach = true) =>
  shaolin(x, y, {
    aoeAttach,
    chain: {
      radius: 1,
      jumps: 1,
      falloff: 0.5,
      healOnly: false,
      splitCount: 2,
    },
  });

test("AOEAttach: the Windblade's combo debuff goes on every unit her chain hits, and each counts for the next Shaolin to strike it", () => {
  const blade = aoeWindblade(2, 2);
  const target = createUnit("t", unitStats({ hitpoints: 9000 }), 1, 3, 2);
  const forkA = createUnit("a", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  const forkB = createUnit("b", unitStats({ hitpoints: 9000 }), 1, 3, 3);
  const state = gameState([blade, target, forkA, forkB]);
  const result = resolveAttack(state, blade.id, target.id);
  deepEqual(
    result.attached.map((a) => [a.unitId, a.spec.name, a.sourceUnitId]),
    [target, forkA, forkB].map((u) => [u.id, "comboDebuff", blade.id]),
  );
  applyAttackResult(state, result);
  // The Monk on a fork: his strike is a combo of 2.
  const monk = shaolin(5, 2);
  state.units.push(monk);
  equal(strike(state, monk, forkA).combo, 2);
});

test("AOEAttach: without it, an attack's chain links take nothing - only its target", () => {
  const blade = aoeWindblade(2, 2, false);
  const target = createUnit("t", unitStats({ hitpoints: 9000 }), 1, 3, 2);
  const fork = createUnit("a", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  const result = resolveAttack(
    gameState([blade, target, fork]),
    blade.id,
    target.id,
  );
  deepEqual(
    result.attached.map((a) => a.unitId),
    [target.id],
  );
});

test("combo: the bonus goes in before Defense, unscaled by the ranged multiplier", () => {
  const target = createUnit(
    "t",
    unitStats({ hitpoints: 9000, defense: 50 }),
    1,
    4,
    2,
  );
  const first = shaolin(3, 2);
  const archer = shaolin(4, 0, { rangedDamageMultiplier: 0.5 });
  archer.stats.maxRange = 2;
  const state = gameState([first, archer, target]);

  strike(state, first, target);
  // trunc(200 x 0.5 + 200) = 300, then half of it blocked.
  equal(strike(state, archer, target).damage, 150);
});

test("combo: a chain's link is counted on its own unit's debuffs, and gets the whole bonus", () => {
  const sword = createUnit(
    "sh-sword",
    {
      ...chainAttack({
        chain: {
          radius: 1,
          jumps: 1,
          falloff: 0.5,
          healOnly: false,
          splitCount: 1,
        },
        attachOnHit: [comboDebuff],
      }),
      power: 200,
      damageType: "physical",
      comboCapable: true,
    },
    0,
    0,
    2,
  );
  const aimed = createUnit("a", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  const linked = createUnit("b", unitStats({ hitpoints: 9000 }), 1, 5, 2);
  // Two others have already struck the link this turn; nobody the aimed unit.
  linked.buffs = [
    { spec: comboDebuff, sourceUnitId: 90 },
    { spec: comboDebuff, sourceUnitId: 91 },
  ];
  const result = resolveAttack(
    gameState([sword, aimed, linked]),
    sword.id,
    aimed.id,
  );
  deepEqual(
    result.hits.map((hit) => [hit.unitId, hit.combo, hit.damage]),
    [
      [aimed.id, 1, 200],
      [linked.id, 3, 500], // trunc(200 x 0.5 + 400)
    ],
  );
});

test("combo: only combo debuffs count, not whatever else the enemy wears", () => {
  const target = createUnit("t", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  target.buffs = [
    { spec: buffSpec({ name: "monkDebuff" }), sourceUnitId: 90 },
    { spec: comboDebuff, sourceUnitId: 91 },
  ];
  const monk = shaolin(3, 2);
  equal(
    resolveAttack(gameState([monk, target]), monk.id, target.id).hits[0].combo,
    2,
  );
});

test("combo: an attacker that isn't ComboCapable neither scores one nor counts toward one", () => {
  const target = createUnit("t", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  target.buffs = [{ spec: comboDebuff, sourceUnitId: 90 }];
  const knight = createUnit("knight", unitStats({ power: 200 }), 0, 3, 2);
  const hit = resolveAttack(gameState([knight, target]), knight.id, target.id)
    .hits[0];
  deepEqual([hit.combo, hit.damage], [0, 200]);
});

test("combo: a hit a barrier eats leaves no debuff, so the next unit's hit doesn't count it", () => {
  const target = createUnit("t", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  target.buffs = [
    {
      spec: buffSpec({
        name: "shield",
        effects: [{ kind: "barrier", value: 1 }],
        consume: "triggered",
      }),
      sourceUnitId: target.id,
    },
  ];
  const [a, b] = [shaolin(3, 2), shaolin(5, 2)];
  const state = gameState([a, b, target]);

  equal(strike(state, a, target).blockedByBarrier, true);
  deepEqual([strike(state, b, target).combo], [1]);
});

/** database.xml's `comboPotion`, as it's left on its carrier: SuperCombo, used up by the next attack. */
const comboPotion = buffSpec({
  name: "comboPotion",
  aura: "ComboPotionAura",
  effects: [{ kind: "superCombo" }],
  consume: "onAttack",
});
const drink = (unit: ReturnType<typeof createUnit>) =>
  unit.buffs.push({ spec: comboPotion, sourceUnitId: unit.id });

test("combo potion: its carrier's strike is one further along - a first strike is a 2, a repeat strike a 2, and after another unit's a 3", () => {
  const target = createUnit("t", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  const [a, b] = [shaolin(3, 2), shaolin(5, 2)];
  const state = gameState([a, b, target]);

  drink(a);
  const first = strike(state, a, target);
  deepEqual([first.combo, first.damage], [2, 400]);
  drink(a);
  deepEqual([strike(state, a, target).combo], [2]);
  strike(state, b, target);

  const fresh = createUnit("f", unitStats({ hitpoints: 9000 }), 1, 4, 3);
  state.units.push(fresh);
  strike(state, b, fresh);
  drink(a);
  deepEqual([strike(state, a, fresh).combo], [3]);
});

test("combo potion: the carrier's next attack uses it up, whatever it hits - a raise that hits nobody too - where a PowerUsingAction buff stays", () => {
  const scroll = buffSpec({ name: "scroll", consume: "onPowerAction" });
  const raiser = shaolin(2, 2, {});
  raiser.stats = { ...raiser.stats, maxRange: 3, raiseDead: { raises: null } };
  drink(raiser);
  raiser.buffs.push({ spec: scroll, sourceUnitId: raiser.id });
  const fallen = body(1, 3, 2);
  const state = gameState([raiser, fallen]);

  const result = resolveAttack(state, raiser.id, fallen.id);
  deepEqual(result.hits, []);
  deepEqual(result.consumed, [{ unitId: raiser.id, buffName: "comboPotion" }]);
  ok(
    result.events.some(
      (e) => e.type === "buffConsumed" && e.buffName === "comboPotion",
    ),
  );
  applyAttackResult(state, result);
  deepEqual(
    raiser.buffs.map((b) => b.spec.name),
    ["scroll"],
  );
});

/** The warrior: 200 Power, melee, `<AttackInfo execute=""/>`. */
const warrior = (x: number, y: number, attack: Partial<AttackSpec> = {}) =>
  createUnit(
    "warrior",
    unitStats({ power: 200, attack: { execute: true, ...attack } }),
    0,
    x,
    y,
  );

test("execute: a Wounded unit is knocked out, whatever its Defense - He Stands Alone's knight at exactly half", () => {
  // challenge043's finish: the knight on its Defense square (20 + 20),
  // down to 500 of 1000 by two axes.
  const attacker = warrior(4, 1);
  const knight = createUnit(
    "knight",
    unitStats({ hitpoints: 1000, defense: 20 }),
    1,
    4,
    2,
  );
  knight.hp = 500;
  const state = gameState([attacker, knight], {
    premiumTiles: [{ type: "Defense", x: 4, y: 2 }],
  });

  const result = resolveAttack(state, attacker.id, knight.id);
  deepEqual(
    [result.hits[0].damage, result.hits[0].hpAfter, result.hits[0].knockedOut],
    [500, 0, true],
  );
  deepEqual(eventTypes(result.events), ["damage", "ko"]);
});

test("execute: a unit above half takes an ordinary hit", () => {
  const attacker = warrior(4, 1);
  const target = createUnit("t", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  target.hp = 505;
  const result = resolveAttack(
    gameState([attacker, target]),
    attacker.id,
    target.id,
  );
  deepEqual([result.hits[0].damage, result.hits[0].knockedOut], [200, false]);
});

test("execute: a crystal only once it's down to a quarter", () => {
  const attacker = warrior(5, 2);
  const target = crystal(6, 2, { hitpoints: 4000 });
  const state = gameState([attacker, target]);
  const damageAt = (hp: number) => {
    target.hp = hp;
    return resolveAttack(state, attacker.id, target.id).hits[0].damage;
  };
  equal(damageAt(2000), 200, "half is nothing special for a crystal");
  equal(damageAt(1005), 200);
  equal(damageAt(1000), 1000);
});

test("execute: a shield still blocks it whole, and a 100% block stops it", () => {
  const attacker = warrior(4, 1);
  const shielded = createUnit("s", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  shielded.hp = 100;
  shielded.buffs = [{ spec: shield(), sourceUnitId: 999 }];
  const walled = createUnit(
    "w",
    unitStats({ hitpoints: 1000, defense: 100 }),
    1,
    5,
    1,
  );
  walled.hp = 100;
  const state = gameState([attacker, shielded, walled]);

  const blocked = resolveAttack(state, attacker.id, shielded.id).hits[0];
  deepEqual(
    [blocked.damage, blocked.blockedByBarrier, blocked.knockedOut],
    [0, true, false],
  );
  const walledHit = resolveAttack(state, attacker.id, walled.id).hits[0];
  deepEqual([walledHit.damage, walledHit.knockedOut], [0, false]);
});

test("execute: a million on top, so even a 99% block lets a knockout through", () => {
  const attacker = warrior(4, 1);
  const target = createUnit(
    "t",
    unitStats({ hitpoints: 20000, defense: 99 }),
    1,
    4,
    2,
  );
  target.hp = 10000;
  const hit = resolveAttack(
    gameState([attacker, target]),
    attacker.id,
    target.id,
  ).hits[0];
  // (200 + 1,000,000) less 99% is 10,001: just enough.
  deepEqual([hit.damage, hit.knockedOut], [10000, true]);
});

test("execute: a unit without it hits a Wounded unit as hard as any other", () => {
  const attacker = warrior(4, 1, { execute: false });
  const target = createUnit("t", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  target.hp = 500;
  equal(
    resolveAttack(gameState([attacker, target]), attacker.id, target.id).hits[0]
      .damage,
    200,
  );
});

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

test("resolveAreaCast: a cast hits its own side's bamboo, but never takes it below 100 HP", () => {
  const whole = ownBamboo(4, 2);
  const frail = ownBamboo(5, 2, 300);
  const ally = createUnit("a", unitStats(), 0, 3, 2);
  const cast = (casterPlayer: number) =>
    resolveAreaCast(
      gameState([whole, frail, ally]),
      { x: 4, y: 2 },
      {
        casterPlayer,
        power: 350,
        damageType: "Magic",
        aoeRadius: 1,
        aoeUsesGridDistance: false,
        aoeFriendlyFire: false,
        knockback: 0,
        attachOnHit: [],
      },
    ).hits.map((h) => [h.unitId, h.damage]);
  deepEqual(cast(0), [
    [whole.id, 350],
    [frail.id, 200],
  ]);
  // The other side's cast has no such limit.
  deepEqual(cast(1), [
    [whole.id, 350],
    [frail.id, 300],
    [ally.id, 350],
  ]);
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
        primaryTarget: { unitId: primaryId, aoeOnlyAgainstCrystals: true },
        aoeDamageConservation: 0.5,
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
      primaryTarget: { unitId: unit.id, aoeOnlyAgainstCrystals: false },
      aoeDamageConservation: 0.5,
    },
  ).hits.map((h) => h.damage);
  deepEqual(hits, [600, 300]);
});

/** The Pulverizer (600, a ½ splash here) aimed at `primaryId`, cast by player 0 at (6,2). */
const pulverize = (state: GameState, primaryId: number) =>
  resolveAreaCast(
    state,
    { x: 6, y: 2 },
    {
      casterPlayer: 0,
      power: 600,
      damageType: "physical",
      aoeRadius: 1,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 0,
      attachOnHit: [],
      primaryTarget: { unitId: primaryId, aoeOnlyAgainstCrystals: true },
      aoeDamageConservation: 0.5,
    },
  ).hits.map((h) => h.damage);

test("crystal squares: a Pulverizer aimed at a crystal gives every unit in its blast the bonus, at its share", () => {
  const target = crystal(6, 2);
  const spy = createUnit("s", unitStats({ hitpoints: 800 }), 1, 7, 1);
  const ally = createUnit("a", unitStats(), 0, 2, 2);
  const state = crystalBoard(
    [target, spy, ally],
    [{ type: "VictoryDamageAdd", x: 2, y: 2 }],
  );
  // The crystal 600 + 300; the spy 300 + 300 * 0.5.
  deepEqual(pulverize(state, target.id), [900, 450]);
});

test("crystal squares: a Pulverizer aimed at anything but a crystal hits alone, and gets no bonus", () => {
  const target = createUnit("u", unitStats({ hitpoints: 800 }), 1, 6, 2);
  const ally = createUnit("a", unitStats(), 0, 2, 2);
  const state = crystalBoard(
    [target, ally],
    [{ type: "VictoryDamageAdd", x: 2, y: 2 }],
  );
  deepEqual(pulverize(state, target.id), [600]);
});

test("crystal squares: any other cast gives the bonus to each crystal it hits, and no one else", () => {
  const target = crystal(6, 2, { defense: 20 });
  const knight = createUnit("k", unitStats({ hitpoints: 800 }), 1, 7, 2);
  const engineer = createUnit("e", unitStats({ premiumBonus: 1.4 }), 0, 2, 2);
  const state = crystalBoard(
    [target, knight, engineer],
    [{ type: "VictoryDamageAdd", x: 2, y: 2 }],
  );
  const hits = resolveAreaCast(
    state,
    { x: 6, y: 2 },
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
  ).hits.map((h) => h.damage);
  // The crystal 300 less 20%, + 300 * 1.4; the knight just the 300.
  deepEqual(hits, [660, 300]);
});

test("crystal squares: a cast counts the squares of the side whose turn it is, not the caster's", () => {
  const target = crystal(6, 2);
  const ally = createUnit("a", unitStats(), 0, 2, 2);
  const state = crystalBoard(
    [target, ally],
    [{ type: "VictoryDamageAdd", x: 2, y: 2 }],
  );
  state.activePlayer = 1; // a train player 0 sent on player 1's turn
  deepEqual(pulverize(state, target.id), [600]);
});

/** The TF2 respawn token aimed at (1,1), cast by player 0: a respawn power, `radius` squares wide, with `room` dock slots free. */
const respawnAt = (
  state: GameState,
  { radius = 0, room = 1, aoeFriendlyFire = false } = {},
) =>
  resolveAreaCast(
    state,
    { x: 1, y: 1 },
    {
      casterPlayer: 0,
      power: 0,
      damageType: "physical",
      aoeRadius: radius,
      aoeUsesGridDistance: false,
      aoeFriendlyFire,
      knockback: 0,
      attachOnHit: [],
      respawn: { room },
    },
  );
/** A unit of player `player`'s knocked out on (x,y), with an 800 HP type. */
const fallen = (x: number, y: number, player = 0) => {
  const unit = createUnit("u", unitStats({ hitpoints: 800 }), player, x, y);
  unit.hp = 0;
  unit.knockedOut = true;
  return unit;
};

test("resolveAreaCast: a respawn sends a knocked-out ally to the dock, everything it carries off, on its type's Hitpoints", () => {
  const down = fallen(1, 1);
  down.buffs.push(
    { spec: armorSpec(), sourceUnitId: down.id },
    { spec: buffSpec({ name: "scroll" }), sourceUnitId: 7 },
  );
  const state = gameState([down], { koCount: 1 });
  const result = respawnAt(state);
  deepEqual(result.respawned, [
    { unitId: down.id, hpAfter: 800, toDock: true },
  ]);
  deepEqual(
    [result.hits, result.stomped, result.transfers, result.events],
    [[], [], [], []],
  );
  applyAreaCastResult(state, result);
  deepEqual(state.units, [], "off the board");
  deepEqual(
    [down.buffs, down.hp, down.knockedOut],
    [[], 800, false],
    "a tile again: nothing on it, full, standing",
  );
  equal(state.koCount, 1, "its knockout still counted");
});

test("resolveAreaCast: a respawn takes every unit of the caster's side in its blast, standing or not, and never touches the other side's", () => {
  const down = fallen(1, 1);
  const hurt = createUnit("h", unitStats({ hitpoints: 800 }), 0, 2, 1);
  hurt.hp = 300;
  const enemy = createUnit("e", unitStats({ hitpoints: 800 }), 1, 1, 2);
  enemy.hp = 300;
  const enemyBody = fallen(0, 1, 1);
  const state = gameState([down, hurt, enemy, enemyBody]);
  const result = respawnAt(state, { radius: 1, room: 6 });
  deepEqual(
    result.respawned.map((r) => [r.unitId, r.hpAfter]),
    [
      [down.id, 800],
      [hurt.id, 800],
    ],
  );
  deepEqual(result.hits, [], "the enemy isn't hit");
  deepEqual(result.stomped, [], "nor its body stomped");

  // With AOEFriendlyFire, the other side's come back to their own dock too.
  deepEqual(
    respawnAt(state, {
      radius: 1,
      room: 6,
      aoeFriendlyFire: true,
    }).respawned.map((r) => r.unitId),
    [down.id, hurt.id, enemy.id, enemyBody.id],
  );
});

test("resolveAreaCast: a respawned unit keeps its bonus max HP, and only takes its type's Hitpoints", () => {
  const down = fallen(1, 1);
  down.maxHp = 880; // Soul Harvest's share
  const state = gameState([down]);
  applyAreaCastResult(state, respawnAt(state));
  deepEqual([down.maxHp, down.hp], [880, 800]);
});

test("resolveAreaCast: a respawn's HP lands on a multiple of 5, and is left alone when it's above the max or already the HP", () => {
  const odd = fallen(1, 1);
  odd.stats = unitStats({ hitpoints: 803 });
  odd.maxHp = 803;
  equal(respawnAt(gameState([odd])).respawned[0]!.hpAfter, 805);

  const shrunk = fallen(1, 1);
  shrunk.maxHp = 500; // below its type's 800
  equal(respawnAt(gameState([shrunk])).respawned[0]!.hpAfter, 0);

  const full = createUnit("f", unitStats({ hitpoints: 803 }), 0, 1, 1);
  full.hp = 803;
  equal(respawnAt(gameState([full])).respawned[0]!.hpAfter, 803);
});

test("resolveAreaCast: with no dock slot free, a respawned unit stays where it lies, stripped, on its new HP", () => {
  const first = fallen(1, 1);
  const second = fallen(2, 1);
  second.buffs.push({ spec: buffSpec(), sourceUnitId: second.id });
  const state = gameState([first, second]);
  const result = respawnAt(state, { radius: 1, room: 1 });
  deepEqual(
    result.respawned.map((r) => [r.unitId, r.toDock]),
    [
      [first.id, true],
      [second.id, false],
    ],
  );
  applyAreaCastResult(state, result);
  deepEqual(state.units, [second]);
  deepEqual([second.buffs, second.hp, second.knockedOut], [[], 800, true]);
});

test("resolveAreaCast: a respawned unit's ConsumesAllOthers buff takes its side's others with it, on its side's turn", () => {
  const down = fallen(1, 1);
  down.buffs.push({ spec: BLOODRAGE, sourceUnitId: 9 });
  const teammate = createUnit("t", unitStats(), 0, 5, 1);
  teammate.buffs.push({ spec: BLOODRAGE, sourceUnitId: 9 });
  const state = gameState([down, teammate], { activePlayer: 0 });
  applyAreaCastResult(state, respawnAt(state));
  deepEqual(teammate.buffs, []);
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

/** A typhoon-like cast at `impact`: no damage, a push of `knockback` squares, the whole board. */
const typhoon = (
  state: ReturnType<typeof gameState>,
  impact: { x: number; y: number },
  over: { knockback?: number; aoeFriendlyFire?: boolean } = {},
) =>
  resolveAreaCast(state, impact, {
    casterPlayer: 0,
    power: 0,
    damageType: "Magic",
    aoeRadius: 10,
    aoeUsesGridDistance: false,
    aoeFriendlyFire: over.aoeFriendlyFire ?? false,
    knockback: over.knockback ?? 2,
    attachOnHit: [],
  });
/** Where each unit ends up after `result`, as "x,y" (unmoved ones stay put). */
const landings = (
  result: ReturnType<typeof resolveAreaCast>,
  units: ReturnType<typeof createUnit>[],
) =>
  units.map((u) => {
    const to = result.hits.find((h) => h.unitId === u.id)?.knockbackTo ?? u;
    return `${to.x},${to.y}`;
  });

test("resolveAreaCast: a cast's push is straight left or right, away from its column - never diagonal", () => {
  const right = createUnit("r", unitStats(), 1, 6, 1);
  const left = createUnit("l", unitStats(), 1, 2, 3);
  const result = typhoon(gameState([right, left]), { x: 4, y: 2 });
  deepEqual(landings(result, [right, left]), ["8,1", "0,3"]);
  deepEqual(
    result.events.filter((e) => e.type === "knockback"),
    [
      {
        type: "knockback",
        unitId: right.id,
        from: { x: 6, y: 1 },
        to: { x: 8, y: 1 },
      },
      {
        type: "knockback",
        unitId: left.id,
        from: { x: 2, y: 3 },
        to: { x: 0, y: 3 },
      },
    ],
  );
});

test("resolveAreaCast: a unit in the cast's column goes back toward its own side, or away from the edge it's on", () => {
  // Friendly fire, so both sides are caught: player 0 starts on the left.
  const theirs = createUnit("t", unitStats(), 1, 4, 0);
  const ours = createUnit("o", unitStats(), 0, 4, 4);
  const mid = typhoon(
    gameState([theirs, ours]),
    { x: 4, y: 2 },
    { aoeFriendlyFire: true },
  );
  deepEqual(landings(mid, [theirs, ours]), ["6,0", "2,4"]);

  const atLeft = createUnit("a", unitStats(), 0, 0, 1);
  const leftEdge = typhoon(
    gameState([atLeft]),
    { x: 0, y: 2 },
    { aoeFriendlyFire: true },
  );
  deepEqual(landings(leftEdge, [atLeft]), ["2,1"]);

  const atRight = createUnit("b", unitStats(), 1, 8, 3);
  const rightEdge = typhoon(gameState([atRight]), { x: 8, y: 2 });
  deepEqual(landings(rightEdge, [atRight]), ["6,3"]);
});

test("resolveAreaCast: the farthest from the cast's column moves first, so the one behind can follow it", () => {
  const near = createUnit("n", unitStats(), 1, 3, 2);
  const far = createUnit("f", unitStats(), 1, 4, 2);
  const result = typhoon(gameState([near, far]), { x: 2, y: 2 });
  deepEqual(landings(result, [near, far]), ["5,2", "6,2"]);
});

test("resolveAreaCast: a cast's push stops at the edge, or before a unit that doesn't move", () => {
  const edge = createUnit("e", unitStats(), 1, 7, 1);
  const pushed = createUnit("p", unitStats(), 1, 5, 2);
  const crystalInWay = crystal(7, 2, { notKnockbackable: true });
  const result = typhoon(gameState([edge, pushed, crystalInWay]), {
    x: 4,
    y: 2,
  });
  deepEqual(landings(result, [edge, pushed, crystalInWay]), [
    "8,1",
    "6,2",
    "7,2",
  ]);
});

test("resolveAreaCast: a unit the cast kills outright is gone - it neither moves nor blocks - and one it knocks out is pushed as a body", () => {
  // The bomb cart's kind: a push that hits hard.
  const skeleton = createUnit(
    "s",
    unitStats({ hitpoints: 100, diesOnKnockOut: true }),
    1,
    4,
    2,
  );
  const behind = createUnit("b", unitStats({ hitpoints: 1000 }), 1, 3, 2);
  const weakling = createUnit("w", unitStats({ hitpoints: 100 }), 1, 4, 1);
  const result = resolveAreaCast(
    gameState([skeleton, behind, weakling]),
    { x: 2, y: 2 },
    {
      casterPlayer: 0,
      power: 100,
      damageType: "Magic",
      aoeRadius: 10,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 2,
      attachOnHit: [],
    },
  );
  deepEqual(landings(result, [skeleton, behind, weakling]), [
    "4,2",
    "5,2",
    "6,1",
  ]);
  ok(result.hits.find((h) => h.unitId === weakling.id)!.knockedOut);
});

test("resolveAreaCast: a cast's push stops a unit left standing before the other side's deploy zone, but pushes one it knocks out into it", () => {
  const standing = createUnit("s", unitStats({ hitpoints: 1000 }), 1, 5, 1);
  const weakling = createUnit("w", unitStats({ hitpoints: 100 }), 1, 5, 3);
  const result = resolveAreaCast(
    gameState([standing, weakling], {
      deployZone: [
        { x: 7, y: 1, player: 0 },
        { x: 7, y: 3, player: 0 },
      ],
    }),
    { x: 2, y: 2 },
    {
      casterPlayer: 0,
      power: 100,
      damageType: "Magic",
      aoeRadius: 10,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 2,
      attachOnHit: [],
    },
  );
  ok(result.hits.find((h) => h.unitId === weakling.id)!.knockedOut);
  deepEqual(landings(result, [standing, weakling]), ["6,1", "7,3"]);
});

test("resolveAreaCast: a body already lying in the blast is pushed with the units it hits; the caster's own and a stomped one stay", () => {
  // Hero Soldier (challenge509): the soldier's rocket left the witch's body
  // on 4,2, and the typhoon goes on column 3.
  const body = (x: number, y: number, player = 1) => {
    const unit = createUnit("witch", unitStats(), player, x, y);
    unit.hp = 0;
    unit.knockedOut = true;
    return unit;
  };
  const witch = body(4, 2);
  const shaman = createUnit("shaman", unitStats(), 1, 2, 0);
  const ours = body(5, 3, 0);
  const state = gameState([witch, shaman, ours]);
  const result = typhoon(state, { x: 3, y: 2 });
  deepEqual(
    result.hits.map((h) => h.unitId),
    [shaman.id],
    "no hit on a body",
  );
  deepEqual(result.pushedBodies, [{ unitId: witch.id, to: { x: 6, y: 2 } }]);
  deepEqual(
    result.events.filter((e) => e.type === "knockback"),
    [
      {
        type: "knockback",
        unitId: shaman.id,
        from: { x: 2, y: 0 },
        to: { x: 0, y: 0 },
      },
      {
        type: "knockback",
        unitId: witch.id,
        from: { x: 4, y: 2 },
        to: { x: 6, y: 2 },
      },
    ],
  );
  applyAreaCastResult(state, result);
  deepEqual([witch.x, witch.y, witch.hp, witch.knockedOut], [6, 2, 0, true]);
  deepEqual([ours.x, ours.y], [5, 3]);

  // A cast that stomps the bodies in its blast takes them off instead.
  const vaporized = body(4, 2);
  const vapor = resolveAreaCast(
    gameState([vaporized]),
    { x: 3, y: 2 },
    {
      casterPlayer: 0,
      power: 0,
      damageType: "Magic",
      aoeRadius: 10,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 2,
      attachOnHit: [],
      vaporize: true,
    },
  );
  deepEqual(vapor.stomped, [vaporized.id]);
  deepEqual(vapor.pushedBodies, []);
});

test("resolveAreaCast: a cast's push stops before a body - one that doesn't move, or one it knocked out itself - but not one it stomped", () => {
  const lying = (player: number, x: number, y: number) => {
    const unit = createUnit("f", unitStats(), player, x, y);
    unit.hp = 0;
    unit.knockedOut = true;
    return unit;
  };
  // The caster's own body isn't pushed; it holds 6,1.
  const ours = lying(0, 6, 1);
  const pushed = createUnit("p", unitStats(), 1, 4, 1);
  const swept = typhoon(gameState([ours, pushed]), { x: 2, y: 2 });
  deepEqual(landings(swept, [pushed]), ["5,1"]);

  const hardCast = (
    units: Parameters<typeof gameState>[0],
    vaporize: boolean,
  ) =>
    resolveAreaCast(
      gameState(units),
      { x: 2, y: 2 },
      {
        casterPlayer: 0,
        power: 100,
        damageType: "Magic",
        aoeRadius: 10,
        aoeUsesGridDistance: false,
        aoeFriendlyFire: false,
        knockback: 2,
        attachOnHit: [],
        vaporize,
      },
    );
  // Knocked out against the edge, it's a body on 8,3.
  const weakling = createUnit("w", unitStats({ hitpoints: 100 }), 1, 8, 3);
  const behind = createUnit("b", unitStats(), 1, 6, 3);
  const felled = hardCast([weakling, behind], false);
  ok(felled.hits.find((h) => h.unitId === weakling.id)!.knockedOut);
  deepEqual(landings(felled, [behind]), ["7,3"]);

  // A body the cast vaporizes is gone before anyone is pushed.
  const dust = lying(1, 8, 4);
  const past = createUnit("q", unitStats(), 1, 6, 4);
  const cleared = hardCast([dust, past], true);
  deepEqual(cleared.stomped, [dust.id]);
  deepEqual(landings(cleared, [past]), ["8,4"]);
});

test("resolveAreaCast: a cast with no push, or a pull, moves nobody", () => {
  const unit = createUnit("u", unitStats(), 1, 6, 2);
  for (const knockback of [0, -1]) {
    const result = typhoon(gameState([unit]), { x: 4, y: 2 }, { knockback });
    equal(result.hits[0].knockbackTo, undefined);
    deepEqual(
      result.events.filter((e) => e.type === "knockback"),
      [],
    );
  }
});

test("resolveAreaCast: a barrier absorbs the hit whole, but not the push", () => {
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
  // The cast pushes every unit it lands on, after the damage (0x42c6fc,
  // FUN_00436030), whatever a shield did with the hit.
  deepEqual(result.hits[0].knockbackTo, { x: 7, y: 2 });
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

test("applyAreaCastResult: writes hp, knockback, KO count, and staples attachOnHit buffs into the state - on a unit left standing, not one it knocked out", () => {
  const unit = createUnit("u", unitStats({ hitpoints: 100 }), 1, 5, 2);
  const sturdy = createUnit("s", unitStats({ hitpoints: 1000 }), 1, 3, 2);
  const state = gameState([unit, sturdy]);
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
  deepEqual(after.buffs, [], "a body takes no equip");
  const standing = findUnit(state, sturdy.id);
  deepEqual(
    standing.buffs.map((b) => b.spec.name),
    [debuff.name],
  );
  // A dock item has no attacking unit to credit - the hit unit is its own source.
  equal(standing.buffs[0].sourceUnitId, sturdy.id);
});

test("a hit that knocks its unit out puts nothing on it - the poisoner's last blow - while one it leaves standing gets it all", () => {
  const poisoner = shaolin(3, 2, {
    attachOnHit: [comboDebuff, physicalWeakness()],
  });
  const low = createUnit("low", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  low.hp = 80;
  const state = gameState([poisoner, low]);
  const result = resolveAttack(state, poisoner.id, low.id);
  equal(result.hits[0].knockedOut, true);
  deepEqual(result.attached, []);
  ok(!result.events.some((e) => e.type === "buffAttached"));
  low.hp = 1000;
  deepEqual(
    resolveAttack(state, poisoner.id, low.id).attached.map((a) => a.spec.name),
    ["comboDebuff", physicalWeakness().name],
  );
});

test("the Monk's knocking-out hit still takes his debuff off the last unit he put it on", () => {
  const monk = shaolin(4, 3, { attachOnHit: [monkDebuff] });
  const first = createUnit("a", unitStats({ hitpoints: 9000 }), 1, 5, 3);
  first.buffs.push({ spec: monkDebuff, sourceUnitId: monk.id });
  const low = createUnit("low", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  low.hp = 50;
  const state = gameState([monk, first, low]);
  const result = resolveAttack(state, monk.id, low.id);
  applyAttackResult(state, result);
  deepEqual([first.buffs, low.buffs], [[], []]);
});

test("the Monk knocking out the unit that wears his debuff leaves it on the body", () => {
  const monk = shaolin(4, 3, { attachOnHit: [monkDebuff] });
  const low = createUnit("low", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  low.hp = 50;
  low.buffs.push({ spec: monkDebuff, sourceUnitId: monk.id });
  equal(strike(gameState([monk, low]), monk, low).knockedOut, true);
  deepEqual(casters(low), [monk.id]);
});

test("a hit its unit's Defense takes all of still puts its debuffs on, and uses up what damage does", () => {
  const attacker = shaolin(4, 3, {
    attachOnHit: [comboDebuff, physicalWeakness()],
  });
  // 100 once the armor debuff it wears has taken 50 off.
  const target = createUnit("t", unitStats({ defense: 150 }), 1, 4, 2);
  // An older one of each, from someone else: the hit burns the poison and
  // the armor debuff, and puts its own armor debuff on in that one's place.
  target.buffs.push(
    { spec: poisonerDebuff, sourceUnitId: 98 },
    { spec: physicalWeakness(), sourceUnitId: 99 },
  );
  const state = gameState([attacker, target]);
  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.hits[0].damage, 0);
  deepEqual(
    result.events
      .filter((e) => e.type === "buffConsumed" || e.type === "buffAttached")
      .map((e) => [e.type, e.buffName]),
    [
      ["buffConsumed", "poisonerDebuff"],
      ["buffConsumed", physicalWeakness().name],
      ["buffAttached", "comboDebuff"],
      ["buffAttached", physicalWeakness().name],
    ],
  );
  applyAttackResult(state, result);
  deepEqual(
    target.buffs.map((b) => [b.spec.name, b.sourceUnitId]),
    [
      ["comboDebuff", attacker.id],
      [physicalWeakness().name, attacker.id],
    ],
  );
});

test("a hit with nothing in it to start with puts its debuffs on too, but uses nothing up", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 0, attack: { attachOnHit: [comboDebuff] } }),
    0,
    3,
    2,
  );
  const target = createUnit("t", unitStats(), 1, 4, 2);
  target.buffs.push({ spec: poisonerDebuff, sourceUnitId: 98 });
  equal(strike(gameState([attacker, target]), attacker, target).damage, 0);
  deepEqual(
    target.buffs.map((b) => b.spec.name),
    ["poisonerDebuff", "comboDebuff"],
  );
});

test("a hit its unit's Defense takes all of still spends its shield, which keeps the debuffs off - and one with nothing in it leaves the shield up", () => {
  const attacker = shaolin(4, 3);
  const target = createUnit("t", unitStats({ defense: 100 }), 1, 4, 2);
  target.buffs.push({
    spec: buffSpec({
      name: "shield",
      effects: [{ kind: "barrier", value: 1 }],
      consume: "triggered",
    }),
    sourceUnitId: target.id,
  });
  const feeble = createUnit(
    "feeble",
    unitStats({ power: 0, attack: { attachOnHit: [comboDebuff] } }),
    0,
    3,
    2,
  );
  const state = gameState([attacker, feeble, target]);

  equal(strike(state, feeble, target).blockedByBarrier, false);
  deepEqual(
    target.buffs.map((b) => b.spec.name),
    ["shield"],
  );
  const hit = strike(state, attacker, target);
  deepEqual([hit.blockedByBarrier, hit.damage], [true, 0]);
  deepEqual(target.buffs, []);
});

test("the Monk's debuff on a unit whose Defense takes all of his hit still brings it down to the new max, but doesn't shove a scout", () => {
  const monk = shaolin(4, 3, { attachOnHit: [monkDebuff] });
  const scout = createUnit(
    "scout",
    unitStats({ hitpoints: 1000, defense: 100, autoKnockback: true }),
    1,
    4,
    2,
  );
  const hit = strike(gameState([monk, scout]), monk, scout);
  deepEqual([hit.hpAfter, hit.damage], [750, 250]);
  equal(hit.knockbackTo, undefined);
});

// --- Soul Harvest: a power's TransferToAllies --------------------------------

/** Soul Harvest's own: all of what it took, onto max HP too, revived on the whole share. */
const harvest = (over: Partial<TransferToAllies> = {}): TransferToAllies => ({
  fraction: 1,
  raisesMaxHp: true,
  reviveMultiplier: 1,
  ...over,
});

/** A Soul Harvest-like cast for player 0 at (4,2): a magic blast of `power` across radius 1. */
function castHarvest(
  state: ReturnType<typeof gameState>,
  power: number,
  /** null for a power with no TransferToAllies. */
  transfer: TransferToAllies | null = harvest(),
) {
  return resolveAreaCast(
    state,
    { x: 4, y: 2 },
    {
      casterPlayer: 0,
      power,
      damageType: "Magic",
      aoeRadius: 1,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 0,
      attachOnHit: [],
      transferToAllies: transfer ?? undefined,
    },
  );
}

/** `count` units of player 0 at full health, out of the blast's way along row 0. */
const allies = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    createUnit("ally", unitStats({ hitpoints: 800 }), 0, i, 0),
  );

test("resolveAreaCast: Soul Harvest splits what it took as if there were three more allies, rounded to 5 - the wiki's two examples", () => {
  // 3 allies, 400 taken: 400 / 6 = 66.6, truncated to 66, rounded to 65.
  const three = allies(3);
  const big = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  let result = castHarvest(gameState([...three, big]), 400);
  deepEqual(
    result.transfers.map((t) => [t.unitId, t.maxHpGain, t.hpBefore, t.hpAfter]),
    three.map((a) => [a.id, 65, 800, 865]),
  );

  // 7 allies, 780 taken: 780 / 10 = 78, rounded to 80.
  const seven = allies(7);
  const pair = [
    createUnit("e", unitStats({ hitpoints: 390 }), 1, 4, 2),
    createUnit("e", unitStats({ hitpoints: 390 }), 1, 5, 2),
  ];
  result = castHarvest(gameState([...seven, ...pair]), 500);
  deepEqual(
    result.transfers.map((t) => t.hpAfter - t.hpBefore),
    seven.map(() => 80),
  );
});

test("resolveAreaCast: a harvest share is the HP the blast actually took, not its size", () => {
  // A 400 blast on a unit with 100 left takes 100: 100 / 4 = 25.
  const [ally] = allies(1);
  const weak = createUnit("e", unitStats({ hitpoints: 100 }), 1, 4, 2);
  const result = castHarvest(gameState([ally!, weak]), 400);
  equal(result.transfers[0]!.hpAfter, 825);
});

test("resolveAreaCast: a harvest heals a hurt ally by its share, and with it the events say so", () => {
  const ally = createUnit("a", unitStats({ hitpoints: 800 }), 0, 0, 0);
  ally.hp = 300;
  const enemy = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  const result = castHarvest(gameState([ally, enemy]), 400);
  // 400 / 4 = 100 each.
  deepEqual(result.transfers, [
    {
      unitId: ally.id,
      maxHpGain: 100,
      hpBefore: 300,
      hpAfter: 400,
      revived: false,
    },
  ]);
  deepEqual(result.events.slice(-2), [
    { type: "maxHp", unitId: ally.id, before: 800, after: 900 },
    {
      type: "heal",
      unitId: ally.id,
      amount: 100,
      hpBefore: 300,
      hpAfter: 400,
      source: "transfer",
    },
  ]);
});

test("resolveAreaCast: without SoulLeech the harvest raises no max HP, so a unit at full health gains nothing", () => {
  const full = createUnit("a", unitStats({ hitpoints: 800 }), 0, 0, 0);
  const hurt = createUnit("a", unitStats({ hitpoints: 800 }), 0, 1, 0);
  hurt.hp = 750;
  const enemy = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  const result = castHarvest(
    gameState([full, hurt, enemy]),
    400,
    harvest({ raisesMaxHp: false }),
  );
  // 400 / 5 = 80 each, but neither may pass 800.
  deepEqual(
    result.transfers.map((t) => [t.maxHpGain, t.hpBefore, t.hpAfter]),
    [
      [0, 800, 800],
      [0, 750, 800],
    ],
  );
  deepEqual(
    result.events.filter((e) => e.type === "heal").map((e) => e.unitId),
    [hurt.id],
  );
  equal(
    result.events.some((e) => e.type === "maxHp"),
    false,
  );
});

test("resolveAreaCast: a harvest counts a knocked-out ally and revives it on its share times the multiplier", () => {
  const [standing] = allies(1);
  const down = createUnit("a", unitStats({ hitpoints: 800 }), 0, 1, 0);
  down.hp = 0;
  down.knockedOut = true;
  const enemy = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  const state = gameState([standing!, down, enemy]);
  // 400 / 5 = 80; revived on 80 x 0.5 = 40.
  const result = castHarvest(state, 400, harvest({ reviveMultiplier: 0.5 }));
  deepEqual(result.transfers[1], {
    unitId: down.id,
    maxHpGain: 80,
    hpBefore: 0,
    hpAfter: 40,
    revived: true,
  });
  deepEqual(result.events.at(-1), {
    type: "revive",
    unitId: down.id,
    hpAfter: 40,
  });
});

test("resolveAreaCast: a revive that comes to nothing leaves the ally down, though its max HP still grows", () => {
  const down = createUnit("a", unitStats({ hitpoints: 800 }), 0, 0, 0);
  down.hp = 0;
  down.knockedOut = true;
  const enemy = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  // 400 / 4 = 100; 100 x 0.02 = 2, which rounds to 0.
  const result = castHarvest(
    gameState([down, enemy]),
    400,
    harvest({ reviveMultiplier: 0.02 }),
  );
  deepEqual(result.transfers, [
    {
      unitId: down.id,
      maxHpGain: 100,
      hpBefore: 0,
      hpAfter: 0,
      revived: false,
    },
  ]);
  deepEqual(eventTypes(result.events), ["damage", "maxHp"]);
});

test("resolveAreaCast: a harvest leaves crystals out - neither counted nor fed, and nothing it takes off one counts", () => {
  const [ally] = allies(1);
  const mine = createUnit("c", unitStats({ victoryUnit: true }), 0, 1, 0);
  const theirs = createUnit(
    "c",
    unitStats({ victoryUnit: true, hitpoints: 1000 }),
    1,
    4,
    2,
  );
  const post = createUnit(
    "s",
    unitStats({ inanimate: true, hitpoints: 1000 }),
    1,
    5,
    2,
  );
  const enemy = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 3, 2);
  const result = castHarvest(
    gameState([ally!, mine, theirs, post, enemy]),
    400,
  );
  // Only the enemy's 400 counts, and only the ally shares it: 400 / 4 = 100.
  deepEqual(
    result.transfers.map((t) => [t.unitId, t.hpAfter]),
    [[ally!.id, 900]],
  );
});

test("resolveAreaCast: a harvest that takes nothing, or too little to share, changes nobody", () => {
  const [ally] = allies(1);
  // Nothing in the blast.
  equal(castHarvest(gameState([ally!]), 400).transfers.length, 0);
  // 10 taken: 10 / 4 = 2, which rounds to 0.
  const weak = createUnit("e", unitStats({ hitpoints: 10 }), 1, 4, 2);
  equal(castHarvest(gameState([ally!, weak]), 400).transfers.length, 0);
});

test("resolveAreaCast: a power with a fraction shares that much of what it took", () => {
  const [ally] = allies(1);
  const enemy = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  // Half of 400 is 200: 200 / 4 = 50.
  const result = castHarvest(
    gameState([ally!, enemy]),
    400,
    harvest({ fraction: 0.5 }),
  );
  equal(result.transfers[0]!.hpAfter, 850);
});

test("resolveAreaCast: a power with no TransferToAllies shares nothing", () => {
  const [ally] = allies(1);
  const enemy = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  deepEqual(castHarvest(gameState([ally!, enemy]), 400, null).transfers, []);
});

test("resolveAreaCast: a harvest grows the max HP an ally's gear gives, and fills up to it", () => {
  const [ally] = allies(1);
  ally!.buffs.push({ spec: armorSpec(), sourceUnitId: ally!.id });
  ally!.hp = 880; // 800 x 1.1
  const enemy = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  // 400 / 4 = 100.
  const result = castHarvest(gameState([ally!, enemy]), 400);
  equal(result.transfers[0]!.hpAfter, 980);
  ok(
    result.events.some(
      (e) =>
        e.type === "maxHp" &&
        e.unitId === ally!.id &&
        e.before === 880 &&
        e.after === 980,
    ),
  );
});

test("applyAreaCastResult: writes each ally's max HP and HP, and stands a revived one up, still counted as a KO", () => {
  const [standing] = allies(1);
  const down = createUnit("a", unitStats({ hitpoints: 800 }), 0, 1, 0);
  down.hp = 0;
  down.knockedOut = true;
  const enemy = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  const state = gameState([standing!, down, enemy], { koCount: 1 });
  // 400 / 5 = 80 each.
  applyAreaCastResult(state, castHarvest(state, 400));
  deepEqual(
    [standing!, down].map((u) => [u.maxHp, u.hp, u.knockedOut]),
    [
      [880, 880, false],
      [880, 80, false],
    ],
  );
  equal(state.koCount, 1, "a revive doesn't take its knockout back");
});

test("applyAreaCastResult: a transfer for a unit no longer on the board is skipped", () => {
  const [ally] = allies(1);
  const enemy = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  const state = gameState([ally!, enemy]);
  const result = castHarvest(state, 400);
  const elsewhere = gameState([cloneState(state).units[1]!]);
  applyAreaCastResult(elsewhere, result);
  equal(elsewhere.units[0]!.hp, 600, "the blast still lands");
});

// --- chain lightning -----------------------------------------------------

const chainAttack = (over = {}) =>
  unitStats({
    power: 300,
    damageType: "Magic",
    attack: {
      chain: {
        radius: 1,
        jumps: 2,
        falloff: 0.75,
        healOnly: false,
        splitCount: 1,
      },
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

/** database.xml's Windblade: Power 200, her blade forking off its target to the two best enemies beside it, at half each time. */
const windblade = (chain = {}) =>
  unitStats({
    power: 200,
    attack: {
      chain: {
        radius: 1,
        jumps: 1,
        falloff: 0.5,
        healOnly: false,
        splitCount: 2,
        ...chain,
      },
    },
  });
test("chain: a split of 2 forks to both enemies beside the target, and each takes the falloff once more than the one listed before it", () => {
  // Shields are Down!: the paladin, and the two dwarves diagonally beside
  // it. They tie on distance and angle, so the higher row is listed first.
  const sword = createUnit("sword", windblade(), 0, 3, 2);
  const paladin = enemyAt(5, 2);
  const below = enemyAt(6, 3);
  const above = enemyAt(6, 1);
  const hits = (...others: ReturnType<typeof enemyAt>[]) =>
    hitsOf(gameState([sword, paladin, ...others]), sword.id, paladin.id);
  deepEqual(hits(below, above), [
    [paladin.id, 200],
    [below.id, 100],
    [above.id, 50],
  ]);
  // Both bolts come off the paladin, one hop in: they land together.
  const fork = { fromId: paladin.id, depth: 1 };
  deepEqual(
    resolveAttack(
      gameState([sword, paladin, below, above]),
      sword.id,
      paladin.id,
    ).hits.map((h) => h.chainLink),
    [undefined, fork, fork],
  );

  // Only the best two: one straight ahead is nearer than either.
  const ahead = enemyAt(6, 2);
  deepEqual(hits(below, above, ahead), [
    [paladin.id, 200],
    [ahead.id, 100],
    [below.id, 50],
  ]);
});

test("chain: off an enemy, the blade forks to its own side's bamboo, but to no other ally", () => {
  const sword = createUnit("sword", windblade(), 0, 3, 2);
  const target = enemyAt(5, 2);
  const bamboo = ownBamboo(6, 2);
  const ally = createUnit("ally", unitStats(), 0, 5, 3);
  deepEqual(
    hitsOf(gameState([sword, target, bamboo, ally]), sword.id, target.id),
    [
      [target.id, 200],
      [bamboo.id, 100],
    ],
  );
});

test("chain: off its own side's bamboo, an ally beside it uses up a fork unhurt, and the next one's falloff counts it", () => {
  const sword = createUnit("sword", windblade(), 0, 3, 2);
  const bamboo = ownBamboo(5, 2);
  const ally = createUnit("ally", unitStats(), 0, 6, 2); // straight on: first
  const near = enemyAt(6, 3);
  const last = enemyAt(6, 1);
  const hits = (...others: Unit[]) =>
    hitsOf(gameState([sword, bamboo, ...others]), sword.id, bamboo.id);
  deepEqual(hits(near, last), [
    [bamboo.id, 200],
    [near.id, 100],
    [last.id, 50],
  ]);
  deepEqual(hits(ally, near, last), [
    [bamboo.id, 200],
    [near.id, 50],
  ]);
});

test("chain: off its own side's bamboo, an attack goes no further than an ally it hops to", () => {
  const sword = createUnit(
    "sword",
    windblade({ jumps: 2, splitCount: 1 }),
    0,
    3,
    2,
  );
  const bamboo = ownBamboo(5, 2);
  const ally = createUnit("ally", unitStats(), 0, 6, 2);
  const second = ownBamboo(7, 2); // in reach of the ally only
  deepEqual(
    hitsOf(gameState([sword, bamboo, ally, second]), sword.id, bamboo.id),
    [[bamboo.id, 200]],
  );
});

test("chain: a split goes depth first, and a unit another branch already listed is carried on from but listed once", () => {
  const sword = createUnit("sword", windblade({ jumps: 2 }), 0, 0, 2);
  const target = enemyAt(4, 2);
  const ahead = enemyAt(5, 2); // 1 from target, straight on
  const beyond = enemyAt(6, 2); // 1 from ahead only
  const side = enemyAt(4, 1); // 1 from target; 2 from ahead, diagonally
  const past = enemyAt(4, 0); // 1 from side only
  const state = gameState([sword, target, ahead, beyond, side, past]);
  // The target picks ahead and side. Ahead goes first, and side is in
  // reach of it too, so ahead lists beyond and then side. Then the
  // target's turn for side: listed already, but it carries on to past.
  deepEqual(hitsOf(state, sword.id, target.id), [
    [target.id, 200],
    [ahead.id, 100],
    [beyond.id, 50],
    [side.id, 25],
    [past.id, 10], // 12.5 -> 12 -> 10
  ]);
  // Side's bolt is the target's, the later reach of it: the original
  // rewrites a listed unit's parent and depth.
  deepEqual(
    resolveAttack(state, sword.id, target.id).hits.map((h) => h.chainLink),
    [
      undefined,
      { fromId: target.id, depth: 1 },
      { fromId: ahead.id, depth: 2 },
      { fromId: target.id, depth: 1 },
      { fromId: side.id, depth: 2 },
    ],
  );
});

test("chain: a 200-power wizard's bolt deals 200 / 150 / 110, as in the original", () => {
  const wizard = unitStats({
    power: 200,
    damageType: "Magic",
    attack: {
      chain: {
        radius: 1,
        jumps: 2,
        falloff: 0.75,
        healOnly: false,
        splitCount: 1,
      },
    },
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
    chain: {
      radius: 1,
      jumps: 1,
      falloff: 0.75,
      healOnly: false,
      splitCount: 1,
    },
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

test("chain: a jump hit still carries knockback", () => {
  const wiz = createUnit(
    "wiz",
    chainAttack({
      chain: {
        radius: 1,
        jumps: 1,
        falloff: 0.75,
        healOnly: false,
        splitCount: 1,
      },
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
      chain: {
        radius: 2,
        jumps: 2,
        falloff: 0.5,
        healOnly: true,
        splitCount: 1,
      },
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
  unitStats({
    name: "phantom",
    hitpoints: 100,
    diesOnKnockOut: true,
    canBeDeployedTo: true,
  });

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

test("computeAttackTargets: any unit can aim at an enemy body beside it in its other side's deploy zone - not one outside it, farther off, its own side's, or one in its own zone", () => {
  // Reach enough for the far body, so only the rule turns it away.
  const knight = createUnit("knight", unitStats({ maxRange: 3 }), 0, 3, 2);
  const inZone = body(1, 4, 2);
  const outside = body(1, 3, 1);
  const ownSide = body(0, 3, 3);
  const far = body(1, 5, 2);
  const inOwnZone = body(1, 2, 2);
  const state = gameState([knight, inZone, outside, ownSide, far, inOwnZone], {
    deployZone: [
      { x: 4, y: 2, player: 1 },
      { x: 3, y: 3, player: 1 },
      { x: 5, y: 2, player: 1 },
      { x: 2, y: 2, player: 0 },
    ],
  });
  deepEqual(computeAttackTargets(state, knight), [inZone]);
});

test("computeAttackTargets: in its other side's deploy zone, a necromancer can aim at a body to raise a phantom, but a shadow, raising the body's own type, can't, even beside it - a phantom's body aside", () => {
  const beside = body(1, 4, 2);
  const ownSide = body(0, 3, 3);
  const phantom = body(1, 3, 1, phantomStats());
  const inTheOpen = body(1, 1, 2);
  const inOwnZone = body(1, 2, 2);
  const deployZone = [
    { x: 4, y: 2, player: 1 },
    { x: 3, y: 3, player: 1 },
    { x: 3, y: 1, player: 1 },
    { x: 2, y: 2, player: 0 },
  ];
  const bodies = [beside, ownSide, phantom, inTheOpen, inOwnZone];
  const necro = necromancer(3, 2);
  deepEqual(
    computeAttackTargets(gameState([necro, ...bodies], { deployZone }), necro),
    bodies,
  );
  const shadow = createUnit(
    "sh-shadow",
    unitStats({ maxRange: 3, raiseDead: { raises: null } }),
    0,
    3,
    2,
  );
  deepEqual(
    computeAttackTargets(
      gameState([shadow, ...bodies], { deployZone }),
      shadow,
    ),
    [phantom, inTheOpen, inOwnZone],
  );
});

test("computeAttackTargets: a wraith and a witch can aim at a body in their other side's deploy zone", () => {
  const fallen = body(1, 4, 2);
  const deployZone = [{ x: 4, y: 2, player: 1 }];
  for (const over of [
    { soulLeech: true },
    { attack: { corpseExplosion: 0.5 } },
  ]) {
    const unit = createUnit("u", unitStats({ maxRange: 2, ...over }), 0, 2, 2);
    deepEqual(
      computeAttackTargets(gameState([unit, fallen], { deployZone }), unit),
      [fallen],
    );
  }
});

test("resolveAttack: an ordinary unit's attack on a body stomps it, and hits nobody", () => {
  const knight = createUnit("knight", unitStats({ power: 200 }), 0, 3, 2);
  const fallen = body(1, 4, 2);
  const state = gameState([knight, fallen], {
    deployZone: [{ x: 4, y: 2, player: 1 }],
  });
  const result = resolveAttack(state, knight.id, fallen.id);
  deepEqual(result.events, [{ type: "stomp", unitId: fallen.id }]);
  deepEqual(result.hits, []);
  applyAttackResult(state, result);
  deepEqual(state.units, [knight]);
  equal(state.stompCount, 1);
});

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

/** The gunner's shotgun: a radius-1 blast at the full shot, only at range, sparing whoever it can't see. */
const shotgun = (over: Partial<AttackSpec> = {}) =>
  unitStats({
    power: 300,
    maxRange: 2,
    aoeRadius: 1,
    attack: {
      aoeDamageConservation: 1,
      aoeOnlyAtRange: true,
      aoeReplaceWithBlockers: true,
      ...over,
    },
  });
const hitIds = (result: { hits: { unitId: number }[] }) =>
  result.hits.map((h) => h.unitId);

test("AoE: aoeOnlyAtRange spreads no blast from a target right beside the attacker", () => {
  const gunner = createUnit("g", shotgun(), 0, 3, 2);
  const cleric = createUnit("c", unitStats(), 1, 4, 2);
  const wizard = createUnit("w", unitStats(), 1, 4, 1);
  const state = gameState([gunner, cleric, wizard]);
  deepEqual(hitIds(resolveAttack(state, gunner.id, cleric.id)), [cleric.id]);
  // Two away - diagonally too - it spreads.
  gunner.x = 5;
  gunner.y = 1;
  deepEqual(hitIds(resolveAttack(state, gunner.id, cleric.id)), [
    cleric.id,
    wizard.id,
  ]);
});

test("AoE: aoeReplaceWithBlockers spares an enemy the attacker can't see past the target", () => {
  // Challenge026, Shotgun Fun: from 2,2 the archer stands behind the
  // cleric and is spared; the wizard beside it isn't.
  const gunner = createUnit("g", shotgun(), 0, 2, 2);
  const cleric = createUnit("c", unitStats(), 1, 4, 2);
  const archer = createUnit("a", unitStats(), 1, 5, 2);
  const wizard = createUnit("w", unitStats(), 1, 4, 1);
  const state = gameState([gunner, cleric, archer, wizard]);
  deepEqual(hitIds(resolveAttack(state, gunner.id, cleric.id)), [
    cleric.id,
    wizard.id,
  ]);
  // Without the flag the whole blast is hit.
  gunner.stats = shotgun({ aoeReplaceWithBlockers: false });
  deepEqual(hitIds(resolveAttack(state, gunner.id, cleric.id)), [
    cleric.id,
    archer.id,
    wizard.id,
  ]);
});

test("AoE: aoeReplaceWithBlockers hits the blocker instead, when it stands next to the target outside the blast", () => {
  // A diamond blast misses the corner at 1,1 - but that's what stands
  // between the shooter and the unit at 2,1, so it takes the hit.
  const shooter = createUnit(
    "s",
    shotgun({ aoeUsesGridDistance: true }),
    0,
    0,
    2,
  );
  const target = createUnit("t", unitStats(), 1, 2, 2);
  const hidden = createUnit("h", unitStats(), 1, 2, 1);
  const corner = createUnit("c", unitStats(), 1, 1, 1);
  const far = createUnit("f", unitStats(), 1, 3, 0);
  const state = gameState([shooter, target, hidden, corner, far]);
  deepEqual(hitIds(resolveAttack(state, shooter.id, target.id)), [
    target.id,
    corner.id,
  ]);
  // One two away from the target isn't: the unit it hides is just spared.
  const far2 = createUnit("t2", unitStats(), 1, 3, 2);
  const hidden2 = createUnit("h2", unitStats(), 1, 3, 1);
  const blocker2 = createUnit("b2", unitStats(), 1, 1, 1);
  const shooter2 = createUnit(
    "s2",
    shotgun({ aoeUsesGridDistance: true }),
    0,
    0,
    1,
  );
  deepEqual(
    hitIds(
      resolveAttack(
        gameState([shooter2, far2, hidden2, blocker2]),
        shooter2.id,
        far2.id,
      ),
    ),
    [far2.id],
  );
  // Splashing an ally doesn't ask who's in the way.
  shooter.stats = shotgun({ aoeUsesGridDistance: true, aoeFriendlyFire: true });
  hidden.player = 0;
  deepEqual(hitIds(resolveAttack(state, shooter.id, target.id)), [
    target.id,
    hidden.id,
  ]);
});

test("AoE: a corpseExplosion spreads no blast from a living target, only from a body", () => {
  const witch = createUnit(
    "w",
    unitStats({ aoeRadius: 1, attack: { corpseExplosion: 0.5 } }),
    0,
    3,
    2,
  );
  const target = createUnit("t", unitStats(), 1, 4, 2);
  const beside = createUnit("b", unitStats(), 1, 5, 2);
  const state = gameState([witch, target, beside]);
  deepEqual(hitIds(resolveAttack(state, witch.id, target.id)), [target.id]);
  // A body's blast reaches the unit beside it (the body itself isn't
  // struck again).
  target.knockedOut = true;
  deepEqual(hitIds(resolveAttack(state, witch.id, target.id)), [beside.id]);
});

/** The witch: 200 magic Power, three squares' reach, a blast of 1 at full strength (no AOEDamageConservation of her own), `<AttackInfo corpseExplosion="0.5"/>`. */
const witch = (x: number, y: number) =>
  createUnit(
    "witch",
    unitStats({
      power: 200,
      maxRange: 3,
      aoeRadius: 1,
      damageType: "Magic",
      attack: { corpseExplosion: 0.5, aoeDamageConservation: 1 },
    }),
    0,
    x,
    y,
  );

test("computeAttackTargets: a witch can aim at a knocked-out body in reach, either side's, not a crystal's", () => {
  const caster = witch(2, 2);
  const enemy = createUnit("enemy", unitStats(), 1, 4, 2);
  const enemyBody = body(1, 2, 4);
  const allyBody = body(0, 1, 2);
  const crystalBody = body(1, 3, 2, unitStats({ victoryUnit: true }));
  const farBody = body(1, 6, 2);
  const state = gameState([
    caster,
    enemy,
    enemyBody,
    allyBody,
    crystalBody,
    farBody,
  ]);
  deepEqual(computeAttackTargets(state, caster), [enemy, enemyBody, allyBody]);
});

test("corpse explosion: the body is stomped and every enemy around it takes half the witch's Power, less its Resist", () => {
  const caster = witch(2, 2);
  const fallen = body(1, 4, 2);
  const beside = createUnit("b", unitStats({ resist: 20 }), 1, 5, 2);
  const corner = createUnit("c", unitStats(), 1, 5, 3);
  const ally = createUnit("a", unitStats(), 0, 4, 1);
  const state = gameState([caster, fallen, beside, corner, ally]);

  const result = resolveAttack(state, caster.id, fallen.id);
  deepEqual(result.stomped, [fallen.id]);
  deepEqual(
    result.hits.map((h) => [h.unitId, h.damage]),
    [
      [beside.id, 80], // 200 x 0.5, less 20%
      [corner.id, 100], // a diagonal is in the blast too
    ],
  );
  deepEqual(eventTypes(result.events), ["stomp", "damage", "damage"]);
});

test("corpse explosion: a body whose max HP had grown blows up that much harder", () => {
  // A wraith's body: 800 grown to 1100 by souls.
  const caster = witch(2, 2);
  const fallen = body(1, 4, 2, unitStats({ hitpoints: 800 }));
  fallen.maxHp = 1100;
  const beside = createUnit("b", unitStats(), 1, 5, 2);
  const result = resolveAttack(
    gameState([caster, fallen, beside]),
    caster.id,
    fallen.id,
  );
  // trunc(200 x 0.5 x 1100/800) = 137, onto a multiple of 5.
  equal(result.hits[0].damage, 135);
});

test("corpse explosion: a body's gear counts in its max HP - armor's x1.1", () => {
  const caster = witch(2, 2);
  const fallen = body(1, 4, 2, unitStats({ hitpoints: 800 }));
  fallen.buffs.push({ spec: armorSpec(), sourceUnitId: fallen.id });
  const beside = createUnit("b", unitStats(), 1, 5, 2);
  const result = resolveAttack(
    gameState([caster, fallen, beside]),
    caster.id,
    fallen.id,
  );
  // trunc(200 x 0.5 x 880/800) = 110.
  equal(result.hits[0].damage, 110);
});

test("corpse explosion: the witch's Power is her effective Power - a Power square's included", () => {
  const caster = witch(2, 2);
  const fallen = body(1, 4, 2);
  const beside = createUnit("b", unitStats(), 1, 5, 2);
  const state = gameState([caster, fallen, beside], {
    premiumTiles: [{ type: "Power", x: 2, y: 2 }],
  });
  equal(resolveAttack(state, caster.id, fallen.id).hits[0].damage, 150);
});

/** The chieftain: 200 Power, reach 1, `<AttackInfo Intercept="4"/>`, and `attack` on top. */
const chieftain = (x: number, y: number, attack: Partial<AttackSpec> = {}) =>
  createUnit(
    "chieftain",
    unitStats({ power: 200, attack: { intercept: 4, ...attack } }),
    0,
    x,
    y,
  );

test("lunge: the chieftain moves beside a target out of his reach and hits it from there", () => {
  const chief = chieftain(1, 2);
  const target = createUnit("t", unitStats(), 1, 4, 2);
  const state = gameState([chief, target]);

  const result = resolveAttack(state, chief.id, target.id);
  deepEqual(result.lunge, { from: { x: 1, y: 2 }, to: { x: 3, y: 2 } });
  equal(result.hits[0].damage, 200);
  deepEqual(eventTypes(result.events), ["lunge", "damage"]);
  deepEqual(result.events[0], {
    type: "lunge",
    unitId: chief.id,
    from: { x: 1, y: 2 },
    to: { x: 3, y: 2 },
  });

  applyAttackResult(state, result);
  deepEqual([chief.x, chief.y], [3, 2]);
});

test("lunge: a body on the square he lands on is stomped first", () => {
  const chief = chieftain(1, 2);
  const target = createUnit("t", unitStats(), 1, 4, 2);
  const fallen = body(1, 3, 2);
  const state = gameState([chief, target, fallen]);

  const result = resolveAttack(state, chief.id, target.id);
  deepEqual(result.stomped, [fallen.id]);
  deepEqual(eventTypes(result.events), ["lunge", "stomp", "damage"]);
  applyAttackResult(state, result);
  equal(state.units.includes(fallen), false);
  equal(state.stompCount, 1);
  deepEqual([chief.x, chief.y], [3, 2]);
});

test("lunge: a body stomped on the landing square feeds no soul - only one an attack is aimed at does", () => {
  // A made-up lunging wraith: the resolver counts souls only in its hit
  // loop (0x446611), never for the lunge's own stomp (FUN_00448960).
  const eater = createUnit(
    "e",
    unitStats({ soulLeech: true, attack: { intercept: 4, leechPct: 0.5 } }),
    0,
    1,
    2,
  );
  const target = createUnit("t", unitStats(), 1, 4, 2);
  const fallen = body(1, 3, 2);
  const result = resolveAttack(
    gameState([eater, target, fallen]),
    eater.id,
    target.id,
  );
  deepEqual(result.stomped, [fallen.id]);
  equal(result.soulsGained, 0);
});

test("lunge: his Power is taken where he lands - a Power square there counts", () => {
  const chief = chieftain(1, 2);
  const target = createUnit("t", unitStats(), 1, 4, 2);
  const state = gameState([chief, target], {
    premiumTiles: [{ type: "Power", x: 3, y: 2 }],
  });
  equal(resolveAttack(state, chief.id, target.id).hits[0].damage, 300);
});

test("lunge: a target in his reach is just hit - he doesn't move", () => {
  const chief = chieftain(1, 2);
  const target = createUnit("t", unitStats(), 1, 2, 2);
  const state = gameState([chief, target]);
  const result = resolveAttack(state, chief.id, target.id);
  equal(result.lunge, null);
  deepEqual(eventTypes(result.events), ["damage"]);
  applyAttackResult(state, result);
  deepEqual([chief.x, chief.y], [1, 2]);
});

test("lunge: only the unit he lunges at is hit - his blast doesn't spread, though it does when he strikes in reach", () => {
  // A chieftain with a blast at full strength around his target.
  const chief = chieftain(1, 2, { aoeDamageConservation: 1 });
  chief.stats.aoeRadius = 1;
  const target = createUnit("t", unitStats(), 1, 4, 2);
  const below = createUnit("b", unitStats(), 1, 4, 3);
  const behind = createUnit("h", unitStats(), 1, 5, 2);
  const lunged = resolveAttack(
    gameState([chief, target, below, behind]),
    chief.id,
    target.id,
  );
  deepEqual(hitIds(lunged), [target.id]);

  // In reach, his blast spreads as usual.
  const near = chieftain(3, 2, { aoeDamageConservation: 1 });
  near.stats.aoeRadius = 1;
  const struck = resolveAttack(
    gameState([near, target, below, behind]),
    near.id,
    target.id,
  );
  deepEqual(hitIds(struck), [target.id, below.id, behind.id]);
});

/** The chieftain's spin: 300 Power, a whirlwind of 1 at a flat 0.66667, a pull of 1 for every enemy within 2. */
const spinner = (x: number, y: number) =>
  createUnit(
    "chieftain",
    unitStats({
      aoeRadius: 1,
      attack: {
        whirlwind: true,
        aoeDamageConservation: 0.66667,
        knockback: -1,
        magnetRange: 2,
      },
    }),
    0,
    x,
    y,
  );

test("whirlwind: his blast is the eight squares around him - his target at full, the rest at a flat share - not around his target", () => {
  const chief = spinner(4, 2);
  const target = createUnit("t", unitStats(), 1, 5, 2);
  const corner = createUnit("c", unitStats(), 1, 3, 1); // beside him, 2 from the target
  const below = createUnit("b", unitStats(), 1, 4, 3);
  const pastTarget = createUnit("p", unitStats(), 1, 6, 2); // beside the target, 2 from him
  const ally = createUnit("a", unitStats(), 0, 3, 2);
  const result = resolveAttack(
    gameState([chief, target, corner, below, pastTarget, ally]),
    chief.id,
    target.id,
  );
  deepEqual(
    result.hits.map((h) => [h.unitId, h.damage]),
    [
      [target.id, 300],
      [corner.id, 200], // trunc(300 x 0.66667)
      [below.id, 200],
    ],
  );
});

test("magnet pull: after the hits, every enemy within his MagnetRange comes a square toward him - not one beside him, an ally, a crystal or one out of range", () => {
  const chief = spinner(4, 2);
  const target = createUnit("t", unitStats(), 1, 4, 3);
  const beside = createUnit("b", unitStats(), 1, 3, 2);
  const inRow = createUnit("r", unitStats(), 1, 6, 2);
  const corner = createUnit("c", unitStats(), 1, 6, 0);
  const lowLeft = createUnit("l", unitStats(), 1, 2, 4);
  const fallen = body(1, 6, 4);
  const ally = createUnit("a", unitStats(), 0, 4, 0);
  const gem = crystal(2, 0, { notKnockbackable: true });
  const far = createUnit("f", unitStats(), 1, 7, 2);
  const state = gameState([
    chief,
    target,
    beside,
    inRow,
    corner,
    lowLeft,
    fallen,
    ally,
    gem,
    far,
  ]);
  const result = resolveAttack(state, chief.id, target.id);
  const moves = result.events.flatMap((e) =>
    e.type === "knockback" ? [[e.unitId, e.to.x, e.to.y]] : [],
  );
  // Row by row, lowest first, as the board gathers them.
  deepEqual(moves, [
    [corner.id, 5, 1],
    [inRow.id, 5, 2],
    [lowLeft.id, 3, 3],
    [fallen.id, 5, 3],
  ]);
  deepEqual(
    eventTypes(result.events).slice(0, 2),
    ["damage", "damage"],
    "after the hits",
  );
  applyAttackResult(state, result);
  deepEqual([inRow.x, inRow.y, fallen.x, fallen.y], [5, 2, 5, 3]);
});

test("magnet pull: units after one square go one at a time, in the board's order - the first takes it", () => {
  const chief = spinner(4, 2);
  const target = createUnit("t", unitStats(), 1, 3, 2);
  const up = createUnit("u", unitStats(), 1, 6, 1);
  const level = createUnit("l", unitStats(), 1, 6, 2);
  const down = createUnit("d", unitStats(), 1, 6, 3);
  const result = resolveAttack(
    gameState([chief, target, down, level, up]),
    chief.id,
    target.id,
  );
  deepEqual(
    result.events.flatMap((e) => (e.type === "knockback" ? [e.unitId] : [])),
    [up.id],
  );
});

test("magnet pull: a unit the spin knocked out still holds its square, and one it killed outright is gone", () => {
  // A made-up spin two squares wide.
  const chief = spinner(4, 2);
  chief.stats.aoeRadius = 2;
  const target = createUnit("t", unitStats({ hitpoints: 100 }), 1, 5, 2);
  const behind = createUnit("b", unitStats(), 1, 6, 2);
  const skeleton = createUnit(
    "s",
    unitStats({ hitpoints: 100, diesOnKnockOut: true }),
    1,
    5,
    1,
  );
  const corner = createUnit("c", unitStats(), 1, 6, 0);
  const result = resolveAttack(
    gameState([chief, target, behind, skeleton, corner]),
    chief.id,
    target.id,
  );
  deepEqual(
    result.hits.map((h) => [h.unitId, h.knockedOut]),
    [
      [target.id, true],
      [behind.id, false],
      [skeleton.id, true],
      [corner.id, false],
    ],
  );
  // Nobody is pulled onto the fallen target; the skeleton's square is free,
  // and it isn't pulled itself.
  deepEqual(
    result.pulled.map((p) => [p.unitId, p.to.x, p.to.y]),
    [[corner.id, 5, 1]],
  );
});

test("magnet pull: nobody is pulled onto a body already lying there, standing or a body themselves", () => {
  const chief = spinner(4, 2);
  const target = createUnit("t", unitStats(), 1, 4, 3);
  const inRow = createUnit("r", unitStats(), 1, 6, 2);
  const fallen = body(1, 2, 2);
  const result = resolveAttack(
    // One body on either side of him: one of theirs, one of his own.
    gameState([chief, target, inRow, fallen, body(1, 5, 2), body(0, 3, 2)]),
    chief.id,
    target.id,
  );
  deepEqual(result.pulled, []);
});

test("magnet pull: a body his attack stomped is off the board - not pulled, and in nobody's way", () => {
  const chief = spinner(4, 2);
  const stomped = body(1, 5, 2);
  const inRow = createUnit("r", unitStats(), 1, 6, 2);
  const result = resolveAttack(
    gameState([chief, stomped, inRow]),
    chief.id,
    stomped.id,
  );
  deepEqual(result.stomped, [stomped.id]);
  deepEqual(
    result.pulled.map((p) => [p.unitId, p.to.x, p.to.y]),
    [[inRow.id, 5, 2]],
  );
});

test("magnet pull: a unit left standing isn't pulled onto the other side's deploy zone, but a body is", () => {
  const chief = spinner(4, 2);
  const target = createUnit("t", unitStats(), 1, 4, 3);
  const standing = createUnit("s", unitStats(), 1, 6, 2);
  const fallen = body(1, 6, 0);
  const result = resolveAttack(
    gameState([chief, target, standing, fallen], {
      deployZone: [
        { x: 5, y: 2, player: 0 },
        { x: 5, y: 1, player: 0 },
      ],
    }),
    chief.id,
    target.id,
  );
  deepEqual(
    result.pulled.map((p) => [p.unitId, p.to.x, p.to.y]),
    [[fallen.id, 5, 1]],
  );
});

test("magnet pull: a magnet attacker whose blow pushes sends them away from him instead, as far as the edge", () => {
  const pusher = createUnit(
    "p",
    unitStats({ attack: { knockback: 2, magnetRange: 2 } }),
    0,
    6,
    2,
  );
  const target = createUnit("t", unitStats(), 1, 7, 2);
  const result = resolveAttack(
    gameState([pusher, target]),
    pusher.id,
    target.id,
  );
  deepEqual(result.pulled, [
    { unitId: target.id, from: { x: 7, y: 2 }, to: { x: 8, y: 2 } },
  ]);
});

test("applyAttackResult: a pull for a unit gone from the state is skipped", () => {
  const chief = spinner(4, 2);
  const target = createUnit("t", unitStats(), 1, 3, 2);
  const far = createUnit("f", unitStats(), 1, 6, 2);
  const state = gameState([chief, target, far]);
  const result = resolveAttack(state, chief.id, target.id);
  equal(result.pulled.length, 1);
  const without = gameState([chief, target]);
  applyAttackResult(without, result);
  deepEqual([far.x, far.y], [6, 2], "untouched");
});

test("magnet pull: none after a lunge, and a magnet attacker's blow shoves nothing itself", () => {
  // Lunging: no pull for the unit two squares below where he lands.
  const lunger = spinner(1, 2);
  lunger.stats.attack.intercept = 4;
  const target = createUnit("t", unitStats(), 1, 4, 2);
  const near = createUnit("n", unitStats(), 1, 3, 4);
  const lunged = resolveAttack(
    gameState([lunger, target, near]),
    lunger.id,
    target.id,
  );
  deepEqual(
    lunged.events.filter((e) => e.type === "knockback"),
    [],
  );

  // A wide blast round the target: a unit three squares from him would be
  // pulled by the blow itself, but a magnet attacker's blow moves nobody.
  const wide = createUnit(
    "w",
    unitStats({
      aoeRadius: 2,
      attack: { aoeDamageConservation: 1, knockback: -1, magnetRange: 2 },
    }),
    0,
    2,
    2,
  );
  const front = createUnit("f", unitStats(), 1, 3, 2);
  const far = createUnit("r", unitStats(), 1, 5, 3);
  const struck = resolveAttack(
    gameState([wide, front, far]),
    wide.id,
    front.id,
  );
  deepEqual(hitIds(struck), [front.id, far.id]);
  deepEqual(
    struck.events.filter((e) => e.type === "knockback"),
    [],
  );
});

/** A TF2 scout: `<AutoKnockback/>`, on `hp` of 650. */
const scout = (player: number, x: number, y: number, hp = 650) => {
  const unit = createUnit(
    "scout",
    unitStats({ hitpoints: 650, autoKnockback: true }),
    player,
    x,
    y,
  );
  unit.hp = hp;
  return unit;
};
/** Where `unitId` was knocked to, "x,y", or "stays". */
const knockedTo = (
  result: {
    hits: { unitId: number; knockbackTo?: { x: number; y: number } }[];
  },
  unitId: number,
) => {
  const to = result.hits.find((h) => h.unitId === unitId)!.knockbackTo;
  return to ? `${to.x},${to.y}` : "stays";
};

test("auto knockback: an attack with no knockback still moves an <AutoKnockback/> unit a square away - not another unit", () => {
  const spy = createUnit("spy", unitStats({ power: 200 }), 0, 2, 2);
  const runner = scout(1, 3, 2);
  const knight = createUnit("k", unitStats({ hitpoints: 1000 }), 1, 2, 3);
  const state = gameState([spy, runner, knight]);
  const onScout = resolveAttack(state, spy.id, runner.id);
  equal(knockedTo(onScout, runner.id), "4,2");
  deepEqual(eventTypes(onScout.events), ["damage", "knockback"]);
  equal(knockedTo(resolveAttack(state, spy.id, knight.id), knight.id), "stays");
});

test("auto knockback: a scout the hit knocks out falls where it stands, but an attacker's own knockback still moves its body", () => {
  const strike = (knockback: number) => {
    const attacker = createUnit(
      "a",
      unitStats({ power: 200, attack: { knockback } }),
      0,
      2,
      2,
    );
    const runner = scout(1, 3, 2, 150);
    const result = resolveAttack(
      gameState([attacker, runner]),
      attacker.id,
      runner.id,
    );
    return [eventTypes(result.events), knockedTo(result, runner.id)];
  };
  deepEqual(strike(0), [["damage", "ko"], "stays"]);
  deepEqual(strike(1), [["damage", "knockback", "ko"], "4,2"]);
});

test("auto knockback: the TF2 soldier's blow from beside moves a scout, though not another unit", () => {
  const soldier = createUnit(
    "soldier",
    unitStats({
      power: 300,
      attack: { knockback: 1, rangedOnlyKnockback: true },
    }),
    0,
    2,
    2,
  );
  const runner = scout(1, 2, 1);
  const knight = createUnit("k", unitStats({ hitpoints: 1000 }), 1, 3, 2);
  const state = gameState([soldier, runner, knight]);
  equal(
    knockedTo(resolveAttack(state, soldier.id, runner.id), runner.id),
    "2,0",
  );
  equal(
    knockedTo(resolveAttack(state, soldier.id, knight.id), knight.id),
    "stays",
  );
});

test("auto knockback: an attacker's own knockback moves a scout as it would anyone - a pull pulls it, two squares go two", () => {
  const strike = (knockback: number) => {
    const attacker = createUnit(
      "a",
      unitStats({ power: 100, attack: { knockback } }),
      0,
      1,
      2,
    );
    const runner = scout(1, 4, 2);
    return knockedTo(
      resolveAttack(gameState([attacker, runner]), attacker.id, runner.id),
      runner.id,
    );
  };
  equal(strike(-1), "3,2");
  equal(strike(2), "6,2");
});

test("auto knockback: a magnet attacker's blow knocks a scout a square away, then his pull brings it back", () => {
  const chief = spinner(4, 2);
  const runner = scout(1, 5, 2);
  const knight = createUnit("k", unitStats({ hitpoints: 1000 }), 1, 3, 2);
  const state = gameState([chief, runner, knight]);
  const result = resolveAttack(state, chief.id, runner.id);
  equal(knockedTo(result, runner.id), "6,2");
  equal(knockedTo(result, knight.id), "stays");
  deepEqual(
    result.events.flatMap((e) =>
      e.type === "knockback" ? [[e.unitId, e.from, e.to]] : [],
    ),
    [
      [runner.id, { x: 5, y: 2 }, { x: 6, y: 2 }],
      [runner.id, { x: 6, y: 2 }, { x: 5, y: 2 }],
    ],
  );
  applyAttackResult(state, result);
  deepEqual([runner.x, runner.y], [5, 2]);
});

test("auto knockback: a magnet attacker's pull gathers from where his blow left a scout", () => {
  // Knocked to 7,2 by a chieftain with a wider blast, three squares from
  // him: out of his MagnetRange.
  const wide = createUnit(
    "chieftain",
    unitStats({
      aoeRadius: 2,
      attack: { aoeDamageConservation: 1, knockback: -1, magnetRange: 2 },
    }),
    0,
    4,
    2,
  );
  const far = scout(1, 6, 2);
  const out = resolveAttack(gameState([wide, far]), wide.id, far.id);
  equal(knockedTo(out, far.id), "7,2");
  deepEqual(out.pulled, []);

  /** Each pull when the chieftain on 4,2 strikes the first of `units`. */
  const pullsOf = (...units: ReturnType<typeof createUnit>[]) => {
    const chief = spinner(4, 2);
    return resolveAttack(
      gameState([chief, ...units]),
      chief.id,
      units[0].id,
    ).pulled.map((p) => [p.unitId, `${p.to.x},${p.to.y}`]);
  };
  // Knocked from 5,2 to 6,2: the square it left is free for the knight on
  // 6,1, which then stands in its way back.
  const right = scout(1, 5, 2);
  const knight = createUnit("k", unitStats(), 1, 6, 1);
  deepEqual(pullsOf(right, knight), [[knight.id, "5,2"]]);
  // Knocked from 4,1 to 4,0, it's gathered before the knight on 5,0 - the
  // board's order goes by where they stand - and takes 4,1 back first.
  const above = scout(1, 4, 1);
  const beside = createUnit("b", unitStats(), 1, 5, 0);
  deepEqual(pullsOf(above, beside), [[above.id, "4,1"]]);
});

test("auto knockback: a scout at a radial blast's impact is moved away from the attacker, where another unit stays", () => {
  const bazooka = (x: number) =>
    createUnit(
      "bazooka",
      unitStats({
        power: 300,
        aoeRadius: 1,
        attack: { knockback: 1, radialKnockback: true },
      }),
      0,
      x,
      2,
    );
  const gunner = bazooka(1);
  const runner = scout(1, 4, 2);
  equal(
    knockedTo(
      resolveAttack(gameState([gunner, runner]), gunner.id, runner.id),
      runner.id,
    ),
    "5,2",
  );
  const knight = createUnit("k", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  equal(
    knockedTo(
      resolveAttack(gameState([gunner, knight]), gunner.id, knight.id),
      knight.id,
    ),
    "stays",
  );
});

test("auto knockback: a lunging magnet attacker knocks a scout a square on from where he lands, and doesn't pull it", () => {
  const lunger = spinner(1, 2);
  lunger.stats.attack.intercept = 4;
  const runner = scout(1, 4, 2);
  const result = resolveAttack(
    gameState([lunger, runner]),
    lunger.id,
    runner.id,
  );
  deepEqual(result.lunge?.to, { x: 3, y: 2 });
  equal(knockedTo(result, runner.id), "5,2");
  deepEqual(result.pulled, []);
});

test("auto knockback: an area cast with no push of its own moves no scout", () => {
  const runner = scout(1, 5, 2);
  const result = resolveAreaCast(
    gameState([runner]),
    { x: 4, y: 2 },
    {
      casterPlayer: 0,
      power: 100,
      damageType: "Magic",
      aoeRadius: 1,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 0,
      attachOnHit: [],
    },
  );
  equal(result.hits[0].hpAfter, 550);
  equal(knockedTo(result, runner.id), "stays");
});

test("AoE: an attacker without a corpse explosion spreads no blast from a body", () => {
  // A made-up wraith with a blast: its consume stomps the body and hits
  // nothing else (FUN_00445cd0 at 0x445e18).
  const eater = createUnit(
    "e",
    unitStats({ aoeRadius: 1, soulLeech: true }),
    0,
    3,
    2,
  );
  const fallen = body(1, 4, 2);
  const beside = createUnit("b", unitStats(), 1, 5, 2);
  const result = resolveAttack(
    gameState([eater, fallen, beside]),
    eater.id,
    fallen.id,
  );
  deepEqual(hitIds(result), []);
  deepEqual(result.stomped, [fallen.id]);
});

test("applyAttackResult: an attack takes its ChargeCost off the attacker's charges", () => {
  const crystal = createUnit(
    "barbed",
    unitStats({ maxRange: 3, maxCharge: 1, attack: { chargeCost: 1 } }),
    0,
    2,
    2,
  );
  const enemy = createUnit("e", unitStats(), 1, 4, 2);
  const state = gameState([crystal, enemy]);
  applyAttackResult(state, resolveAttack(state, crystal.id, enemy.id));
  equal(findUnit(state, crystal.id).charge, 0);
  equal(findUnit(state, enemy.id).hp, 700, "and still hits");
});

test("applyAttackResult: an attack with no ChargeCost leaves the attacker's charges as they are", () => {
  const unit = createUnit("u", unitStats({ maxCharge: 2 }), 0, 2, 2);
  const enemy = createUnit("e", unitStats(), 1, 3, 2);
  const state = gameState([unit, enemy]);
  applyAttackResult(state, resolveAttack(state, unit.id, enemy.id));
  equal(findUnit(state, unit.id).charge, 2);
});

/** The orcs' bloodrageBuff: Power x1.5, spent by the next attack, and every other one with it. */
const BLOODRAGE = buffSpec({
  name: "bloodrageBuff",
  effects: [
    { kind: "modifyStat", stat: "power", mode: "multiply", value: 1.5 },
  ],
  consume: "onPowerAction",
  consumesAllOthers: true,
});
/** A Tribe warrior: 200 Power, carrying `rages` Bloodrage buffs. */
function enraged(x: number, y: number, rages = 1, player = 0) {
  const unit = createUnit(
    "warrior",
    unitStats({ power: 200, bloodrage: BLOODRAGE }),
    player,
    x,
    y,
  );
  for (let i = 0; i < rages; i++) {
    unit.buffs.push({ spec: BLOODRAGE, sourceUnitId: 99 });
  }
  return unit;
}
const rages = (s: ReturnType<typeof gameState>, id: number) =>
  findUnit(s, id).buffs.filter((b) => b.spec.name === "bloodrageBuff").length;

test("Bloodrage: an enraged attack hits half again as hard, and spends every Bloodrage its side carries", () => {
  const attacker = enraged(2, 2);
  const teammate = enraged(0, 4);
  const target = createUnit("e", unitStats({ hitpoints: 1000 }), 1, 3, 2);
  const state = gameState([attacker, teammate, target], { activePlayer: 0 });
  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.hits[0]!.damage, 300);
  deepEqual(
    result.events.filter((e) => e.type === "buffConsumed"),
    [
      { type: "buffConsumed", unitId: attacker.id, buffName: "bloodrageBuff" },
      { type: "buffConsumed", unitId: teammate.id, buffName: "bloodrageBuff" },
    ],
  );
  applyAttackResult(state, result);
  equal(rages(state, attacker.id), 0);
  equal(rages(state, teammate.id), 0);
});

test("Bloodrage: off its own side's turn, spending one leaves the rest", () => {
  const attacker = enraged(2, 2, 1, 1);
  const teammate = enraged(0, 4, 1, 1);
  const target = createUnit("e", unitStats(), 0, 3, 2);
  const state = gameState([attacker, teammate, target], { activePlayer: 0 });
  applyAttackResult(state, resolveAttack(state, attacker.id, target.id));
  equal(rages(state, attacker.id), 0);
  equal(rages(state, teammate.id), 1);
});

test("Bloodrage: stacked copies all go, each once, and a buff without ConsumesAllOthers takes only its own", () => {
  const attacker = enraged(2, 2, 2);
  const teammate = enraged(0, 4, 2);
  const scroll = buffSpec({ name: "scroll", consume: "onPowerAction" });
  attacker.buffs.push({ spec: scroll, sourceUnitId: 99 });
  teammate.buffs.push({ spec: scroll, sourceUnitId: 99 });
  const target = createUnit("e", unitStats({ hitpoints: 2000 }), 1, 3, 2);
  const state = gameState([attacker, teammate, target], { activePlayer: 0 });
  const result = resolveAttack(state, attacker.id, target.id);
  equal(result.hits[0]!.damage, 450, "x1.5 twice");
  equal(
    result.consumed.filter((c) => c.unitId === teammate.id).length,
    2,
    "the teammate's two, once each",
  );
  applyAttackResult(state, result);
  equal(rages(state, attacker.id), 0);
  equal(rages(state, teammate.id), 0);
  deepEqual(
    findUnit(state, teammate.id).buffs.map((b) => b.spec.name),
    ["scroll"],
  );
});

test("Bloodrage: an attack that stomps a Tribe body enrages its teammates once, after the stomp", () => {
  const wraith = createUnit("wraith", unitStats({ soulLeech: true }), 0, 2, 2);
  const body = enraged(3, 2, 0, 1);
  body.knockedOut = true;
  const teammate = enraged(6, 2, 0, 1);
  const state = gameState([wraith, body, teammate]);
  const result = resolveAttack(state, wraith.id, body.id);
  deepEqual(result.events.slice(0, 2), [
    { type: "stomp", unitId: body.id },
    { type: "buffAttached", unitId: teammate.id, buffName: "bloodrageBuff" },
  ]);
  applyAttackResult(state, result);
  deepEqual(findUnit(state, teammate.id).buffs, [
    { spec: BLOODRAGE, sourceUnitId: body.id },
  ]);
});

test("Bloodrage: an attack that hits nobody - a corpse explosion with no one beside the body - keeps the witch's rage, and her side's", () => {
  const witch = createUnit(
    "witch",
    unitStats({
      power: 200,
      maxRange: 3,
      aoeRadius: 1,
      bloodrage: BLOODRAGE,
      attack: { corpseExplosion: 0.5 },
    }),
    0,
    2,
    2,
  );
  witch.buffs.push({ spec: BLOODRAGE, sourceUnitId: 99 });
  const teammate = enraged(0, 4);
  const body = createUnit("e", unitStats(), 1, 4, 2);
  body.knockedOut = true;
  body.hp = 0;
  const state = gameState([witch, teammate, body], { activePlayer: 0 });
  const result = resolveAttack(state, witch.id, body.id);
  deepEqual(result.hits, []);
  deepEqual(result.consumed, []);
  applyAttackResult(state, result);
  equal(rages(state, witch.id), 1);
  equal(rages(state, teammate.id), 1);
});

test("dropBuffs: each removal takes one copy of its buff - the first - and a unit that's gone is passed over", () => {
  const unit = createUnit("u", unitStats(), 0, 0, 0);
  const a = buffSpec({ name: "rage" });
  const b = buffSpec({ name: "rage" });
  unit.buffs.push({ spec: a, sourceUnitId: 1 }, { spec: b, sourceUnitId: 2 });
  const state = gameState([unit]);
  dropBuffs(state, [
    { unitId: unit.id, buffName: "rage" },
    { unitId: 999, buffName: "rage" },
  ]);
  deepEqual(unit.buffs, [{ spec: b, sourceUnitId: 2 }]);
});

// The cast case's own extras, which only the train hazard (train.ts) uses:
// a BonusRange box, friendly fire held at CAST_ALLY_HP_FLOOR, and the
// AutoStomp/Vaporize stomps.

/** A cast shaped like the train hazard's: Power 400 down the impact's column. */
const columnCast = (
  state: ReturnType<typeof gameState>,
  impact: { x: number; y: number },
  over: Partial<Parameters<typeof resolveAreaCast>[2]> = {},
) =>
  resolveAreaCast(state, impact, {
    casterPlayer: 0,
    power: 400,
    damageType: "physical",
    aoeRadius: 0,
    aoeUsesGridDistance: false,
    aoeFriendlyFire: true,
    knockback: 0,
    attachOnHit: [],
    bonusRange: { xMin: 0, xMax: 0, yMin: -2, yMax: 2 },
    ...over,
  });

test("resolveAreaCast: a BonusRange box reaches its offsets from the impact, grown by the radius on every side", () => {
  const units = [0, 1, 2, 3, 4].map((y) =>
    createUnit("u", unitStats({ hitpoints: 1000 }), 1, 3, y),
  );
  const beside = createUnit("b", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  const corner = createUnit("c", unitStats({ hitpoints: 1000 }), 1, 4, 1);
  const state = gameState([...units, beside, corner]);
  const hit = (over: Partial<Parameters<typeof resolveAreaCast>[2]>) =>
    columnCast(state, { x: 3, y: 2 }, over).hits.map((h) => h.unitId);
  const ids = (...us: { id: number }[]) => us.map((u) => u.id);

  // Y="2": the whole column, and nothing beside it.
  deepEqual(hit({}), ids(...units));
  // The box is offsets from the impact, not a radius: one side only.
  deepEqual(
    hit({ bonusRange: { xMin: 0, xMax: 0, yMin: 0, yMax: 2 } }),
    ids(units[2], units[3], units[4]),
  );
  // A radius pushes every edge of the box out, diagonals and all.
  deepEqual(
    hit({ aoeRadius: 1, bonusRange: { xMin: 0, xMax: 0, yMin: 0, yMax: 0 } }),
    ids(units[1], units[2], units[3], beside, corner),
  );
  deepEqual(hit({ aoeRadius: 1 }), ids(...units, beside, corner));
  // Grid distance still cuts the square to a diamond.
  deepEqual(
    hit({
      aoeRadius: 1,
      aoeUsesGridDistance: true,
      bonusRange: { xMin: 0, xMax: 0, yMin: 0, yMax: 0 },
    }),
    ids(units[1], units[2], units[3], beside),
  );
});

/** database.xml's dragon: Power 600 at the square aimed at and the three before it, falling off by 0.75 a square. */
const DRAGON = {
  power: 600,
  aoeFriendlyFire: false,
  bonusRange: { xMin: -3, xMax: 0, yMin: 0, yMax: 0 },
  aoeDamageConservation: 0.75,
};

test("resolveAreaCast: each unit takes the conservation to the power of its squares from the impact - the dragon's line, 600 down to 255", () => {
  const row = [1, 2, 3, 4, 5].map((x) =>
    createUnit("u", unitStats({ hitpoints: 1000 }), 1, x, 2),
  );
  const below = createUnit("b", unitStats({ hitpoints: 1000 }), 1, 4, 3);
  const hits = columnCast(
    gameState([...row, below]),
    { x: 4, y: 2 },
    DRAGON,
  ).hits.map((h) => [h.unitId, h.damage]);
  // 600 x 0.421875, 0.5625, 0.75 and 1: 253, 337, 450 and 600, each
  // rounded to 5. Nothing past the impact or off its row.
  deepEqual(hits, [
    [row[0]!.id, 255],
    [row[1]!.id, 335],
    [row[2]!.id, 450],
    [row[3]!.id, 600],
  ]);
});

test("resolveAreaCast: a unit's squares from the impact are the larger offset, so a diagonal neighbour is one away", () => {
  const at = createUnit("a", unitStats({ hitpoints: 1000 }), 1, 4, 2);
  const beside = createUnit("b", unitStats({ hitpoints: 1000 }), 1, 5, 2);
  const corner = createUnit("c", unitStats({ hitpoints: 1000 }), 1, 5, 3);
  const hits = columnCast(
    gameState([at, beside, corner]),
    { x: 4, y: 2 },
    {
      aoeRadius: 1,
      bonusRange: { xMin: 0, xMax: 0, yMin: 0, yMax: 0 },
      aoeDamageConservation: 0.5,
    },
  ).hits.map((h) => h.damage);
  deepEqual(hits, [400, 200, 200]);
});

test("resolveAreaCast: AsymmetricTargeting turns the box round for a player-1 caster, and only then", () => {
  const row = [1, 2, 3, 4, 5, 6, 7].map((x) =>
    createUnit("u", unitStats({ hitpoints: 1000 }), 2, x, 2),
  );
  const state = gameState(row);
  const line = (casterPlayer: number, asymmetricTargeting: boolean) =>
    columnCast(
      state,
      { x: 4, y: 2 },
      {
        ...DRAGON,
        casterPlayer,
        asymmetricTargeting,
      },
    ).hits.map((h) => h.unitId);
  const at = (...xs: number[]) => xs.map((x) => row[x - 1]!.id);

  deepEqual(line(0, true), at(1, 2, 3, 4));
  deepEqual(line(1, true), at(4, 5, 6, 7));
  deepEqual(line(1, false), at(1, 2, 3, 4));
});

test("resolveAreaCast: friendly fire never takes the caster's own unit below 100 HP - the hit is held before Defense", () => {
  const sturdy = createUnit("s", unitStats({ hitpoints: 450 }), 0, 3, 0);
  const armoured = createUnit(
    "a",
    unitStats({ hitpoints: 450, defense: 50 }),
    0,
    3,
    1,
  );
  const frail = createUnit("f", unitStats({ hitpoints: 100 }), 0, 3, 3);
  const enemy = createUnit("e", unitStats({ hitpoints: 400 }), 1, 3, 4);
  const result = columnCast(gameState([sturdy, armoured, frail, enemy]), {
    x: 3,
    y: 2,
  });
  const damage = (u: { id: number }) =>
    result.hits.find((h) => h.unitId === u.id)!.damage;

  // 400 is held to 450 - 100 = 350 for its own side...
  equal(damage(sturdy), 350);
  // ...before Defense halves it (not 400 halved, then held).
  equal(damage(armoured), 175);
  // One on 100 HP or less takes nothing at all.
  equal(damage(frail), 0);
  // The other side takes the full hit and goes down.
  equal(damage(enemy), 400);
  ok(result.hits.find((h) => h.unitId === enemy.id)!.knockedOut);
  equal(CAST_ALLY_HP_FLOOR, 100);
});

test("resolveAreaCast: a Vaporize cast stomps every body in its blast, and only there", () => {
  const body = createUnit("b", unitStats(), 1, 3, 0);
  body.knockedOut = true;
  body.hp = 0;
  const ownBody = createUnit("o", unitStats(), 0, 3, 4);
  ownBody.knockedOut = true;
  ownBody.hp = 0;
  const away = createUnit("a", unitStats(), 1, 5, 0);
  away.knockedOut = true;
  away.hp = 0;
  const state = gameState([body, ownBody, away]);

  const vaporized = columnCast(state, { x: 3, y: 2 }, { vaporize: true });
  deepEqual(vaporized.stomped, [body.id, ownBody.id]);
  deepEqual(vaporized.events, [
    { type: "stomp", unitId: body.id },
    { type: "stomp", unitId: ownBody.id },
  ]);
  // Bodies are never hit.
  deepEqual(vaporized.hits, []);
  // Without it, the bodies lie where they are.
  deepEqual(columnCast(state, { x: 3, y: 2 }).stomped, []);
});

test("resolveAreaCast: an AutoStomp cast stomps whoever it knocks out as they fall, and a body on the square it's aimed at", () => {
  const doomed = createUnit("d", unitStats({ hitpoints: 400 }), 1, 3, 1);
  const tough = createUnit("t", unitStats({ hitpoints: 1000 }), 1, 3, 3);
  const phantom = createUnit(
    "p",
    unitStats({ hitpoints: 100, diesOnKnockOut: true }),
    1,
    3,
    4,
  );
  const aimedBody = createUnit("a", unitStats(), 1, 3, 2);
  aimedBody.knockedOut = true;
  aimedBody.hp = 0;
  const otherBody = createUnit("o", unitStats(), 1, 3, 0);
  otherBody.knockedOut = true;
  otherBody.hp = 0;
  const result = columnCast(
    gameState([doomed, tough, phantom, aimedBody, otherBody]),
    { x: 3, y: 2 },
    { autoStomp: true },
  );

  // A unit that dies on its own knockout dies; it isn't stomped as well.
  deepEqual(result.stomped, [aimedBody.id, doomed.id]);
  deepEqual(eventTypes(result.events), [
    "stomp",
    "damage",
    "ko",
    "stomp",
    "damage",
    "damage",
    "ko",
    "death",
  ]);
  deepEqual(result.events[3], { type: "stomp", unitId: doomed.id });
});

test("resolveAreaCast: a unit an AutoStomp cast stomps is off the board - its push doesn't move it, and it blocks nobody", () => {
  const doomed = createUnit("d", unitStats({ hitpoints: 100 }), 1, 4, 2);
  const behind = createUnit("b", unitStats({ hitpoints: 1000 }), 1, 3, 2);
  const result = resolveAreaCast(
    gameState([doomed, behind]),
    { x: 2, y: 2 },
    {
      casterPlayer: 0,
      power: 100,
      damageType: "physical",
      aoeRadius: 10,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      knockback: 2,
      attachOnHit: [],
      autoStomp: true,
    },
  );
  deepEqual(landings(result, [doomed, behind]), ["4,2", "5,2"]);
});

test("resolveAreaCast: a cast's stomps enrage the stomped side's standing Bloodrage teammates, but not one the cast knocks out", () => {
  const rage = buffSpec({ name: "bloodrageBuff" });
  const victim = createUnit(
    "v",
    unitStats({ hitpoints: 100, bloodrage: rage }),
    1,
    3,
    0,
  );
  const alsoDown = createUnit(
    "d",
    unitStats({ hitpoints: 100, bloodrage: rage }),
    1,
    3,
    4,
  );
  const watcher = createUnit("w", unitStats({ bloodrage: rage }), 1, 6, 2);
  const state = gameState([victim, alsoDown, watcher]);

  const result = columnCast(state, { x: 3, y: 2 }, { autoStomp: true });
  // One rage per stomped teammate, sourced to the body.
  deepEqual(
    result.enraged.map((a) => [a.unitId, a.sourceUnitId]),
    [
      [watcher.id, victim.id],
      [watcher.id, alsoDown.id],
    ],
  );
  ok(result.events.some((e) => e.type === "buffAttached"));
  // The caster's own side stomping its own bodies sets off nothing.
  deepEqual(
    columnCast(state, { x: 3, y: 2 }, { autoStomp: true, casterPlayer: 1 })
      .enraged,
    [],
  );
});

test("applyAreaCastResult: takes the cast's stomps off the board for good, counting each knockout and stomp, and enrages", () => {
  const rage = buffSpec({ name: "bloodrageBuff" });
  const doomed = createUnit(
    "d",
    unitStats({ hitpoints: 100, bloodrage: rage }),
    1,
    3,
    1,
  );
  const body = createUnit("b", unitStats(), 1, 3, 3);
  body.knockedOut = true;
  body.hp = 0;
  const watcher = createUnit("w", unitStats({ bloodrage: rage }), 1, 6, 2);
  const state = gameState([doomed, body, watcher]);
  state.koCount = 1;

  const result = columnCast(
    state,
    { x: 3, y: 2 },
    { autoStomp: true, vaporize: true },
  );
  applyAreaCastResult(state, result);

  deepEqual(
    state.units.map((u) => u.id),
    [watcher.id],
  );
  equal(state.koCount, 2);
  deepEqual(state.koCountByType, { d: 1 });
  equal(state.stompCount, 2);
  deepEqual(
    watcher.buffs.map((b) => b.sourceUnitId),
    [body.id, doomed.id],
  );
});

/** database.xml's `shield`: a one-hit barrier, one out per caster, gone with its caster. */
const engineerShield = buffSpec({
  name: "shield",
  aura: "Shields",
  consume: "triggered",
  effects: [{ kind: "barrier", value: 1 }],
  onePerCaster: true,
  diesWithCaster: true,
});

test("DiesWithCaster: knocking the engineer out takes her shields off whoever wears them, crystal too, and another engineer's stay", () => {
  const engineer = createUnit(
    "engineer",
    unitStats({ hitpoints: 100 }),
    1,
    4,
    2,
  );
  const ally = createUnit("a", unitStats(), 1, 6, 4);
  const crystal = createUnit(
    "crystal",
    unitStats({ victoryUnit: true }),
    1,
    8,
    4,
  );
  const other = createUnit("b", unitStats(), 1, 7, 4);
  ally.buffs.push({ spec: engineerShield, sourceUnitId: engineer.id });
  crystal.buffs.push({ spec: engineerShield, sourceUnitId: engineer.id });
  other.buffs.push({ spec: engineerShield, sourceUnitId: 99 });
  const striker = createUnit("s", unitStats({ power: 50 }), 0, 3, 2);
  const state = gameState([striker, engineer, ally, crystal, other]);
  const shielded = () =>
    [ally, crystal, other].map((u) => u.buffs.map((b) => b.sourceUnitId));

  // A hit she lives through leaves them.
  applyAttackResult(state, resolveAttack(state, striker.id, engineer.id));
  deepEqual(shielded(), [[engineer.id], [engineer.id], [99]]);

  const result = resolveAttack(state, striker.id, engineer.id);
  ok(result.hits[0].knockedOut);
  deepEqual(
    result.events
      .filter((e) => e.type === "ko" || e.type === "buffConsumed")
      .map((e) => [e.type, e.unitId]),
    [
      ["ko", engineer.id],
      ["buffConsumed", ally.id],
      ["buffConsumed", crystal.id],
    ],
  );
  applyAttackResult(state, result);
  deepEqual(shielded(), [[], [], [99]]);
});

test("DiesWithCaster: in a blast, a shield whose engineer fell to an earlier hit no longer blocks; one that blocked first goes only once", () => {
  const cast = {
    casterPlayer: 1,
    power: 200,
    damageType: "Magic",
    aoeRadius: 1,
    aoeUsesGridDistance: false,
    aoeFriendlyFire: false,
    knockback: 0,
    attachOnHit: [],
  };
  const blastWith = (engineerFirst: boolean) => {
    const engineer = createUnit(
      "engineer",
      unitStats({ hitpoints: 100 }),
      0,
      4,
      2,
    );
    const ally = createUnit("a", unitStats({ hitpoints: 1000 }), 0, 5, 2);
    ally.buffs.push({ spec: engineerShield, sourceUnitId: engineer.id });
    const state = gameState(
      engineerFirst ? [engineer, ally] : [ally, engineer],
    );
    const result = resolveAreaCast(state, { x: 4, y: 2 }, cast);
    const allyHit = result.hits.find((h) => h.unitId === ally.id)!;
    return {
      blocked: allyHit.blockedByBarrier,
      allyHpAfter: allyHit.hpAfter,
      shieldRemovals: result.consumed.filter((r) => r.unitId === ally.id)
        .length,
      shieldEvents: result.events.filter(
        (e) => e.type === "buffConsumed" && e.unitId === ally.id,
      ).length,
      applied: () => (applyAreaCastResult(state, result), ally.buffs.length),
    };
  };

  const gone = blastWith(true);
  deepEqual(
    [gone.blocked, gone.allyHpAfter, gone.shieldRemovals, gone.shieldEvents],
    [false, 800, 1, 1],
  );
  equal(gone.applied(), 0);

  const spent = blastWith(false);
  deepEqual(
    [
      spent.blocked,
      spent.allyHpAfter,
      spent.shieldRemovals,
      spent.shieldEvents,
    ],
    [true, 1000, 1, 1],
  );
  equal(spent.applied(), 0);
});

// --- the TF2 sniper's crouch -----------------------------------------------

/** A crouched TF2 sniper at 0,2: 100 Power. */
const crouchedSniper = (attack: Partial<AttackSpec> = {}) => {
  const sniper = createUnit(
    "tf2a-sniper",
    unitStats({ power: 100, minRange: 1, maxRange: 9, hitpoints: 650, attack }),
    0,
    0,
    2,
  );
  sniper.buffs.push({ spec: snipeBuff, sourceUnitId: sniper.id });
  return sniper;
};
const crouchGone = (unitId: number) => ({ unitId, buffName: "tf2a-snipeBuff" });

test("the sniper's crouch: its next attack does 250 more and spends it, so the one after does its own", () => {
  const sniper = crouchedSniper();
  const target = createUnit("t", unitStats({ hitpoints: 2000 }), 1, 5, 2);
  const state = gameState([sniper, target]);
  const first = resolveAttack(state, sniper.id, target.id);
  equal(first.hits[0]!.damage, 350);
  deepEqual(first.consumed, [crouchGone(sniper.id)]);
  applyAttackResult(state, first);
  equal(resolveAttack(state, sniper.id, target.id).hits[0]!.damage, 100);
});

test("the sniper's crouch: the 250 is added whole - no scroll, ranged multiplier or assault boost scales it - and Defense takes its share", () => {
  const scroll = buffSpec({
    name: "scroll",
    effects: [
      { kind: "modifyStat", stat: "power", mode: "multiply", value: 3 },
    ],
    consume: "onPowerAction",
  });
  const shot = (
    attack: Partial<AttackSpec>,
    target: Partial<Parameters<typeof unitStats>[0]>,
    scrolled = false,
  ) => {
    const sniper = crouchedSniper(attack);
    if (scrolled) sniper.buffs.push({ spec: scroll, sourceUnitId: sniper.id });
    const enemy = createUnit(
      "t",
      unitStats({ hitpoints: 5000, ...target }),
      1,
      5,
      2,
    );
    return resolveAttack(gameState([sniper, enemy]), sniper.id, enemy.id)
      .hits[0]!.damage;
  };
  equal(shot({}, {}, true), 100 * 3 + 250);
  equal(shot({ rangedDamageMultiplier: 2 }, {}), 100 * 2 + 250);
  equal(shot({ assaultBoost: 0.5 }, { victoryUnit: true }), 50 + 250);
  equal(shot({}, { defense: 20 }), 350 * 0.8);
});

test("the sniper's crouch: a hit on it ends it - one its Defense takes all of too, but not one a shield eats", () => {
  const hitOn = (defense: number, shielded = false) => {
    const sniper = crouchedSniper();
    sniper.stats.defense = defense;
    if (shielded) {
      sniper.buffs.unshift({
        spec: buffSpec({
          name: "shield",
          effects: [{ kind: "barrier", value: 1 }],
          consume: "triggered",
        }),
        sourceUnitId: sniper.id,
      });
    }
    const enemy = createUnit("e", unitStats({ power: 200 }), 1, 1, 2);
    const state = gameState([sniper, enemy]);
    applyAttackResult(state, resolveAttack(state, enemy.id, sniper.id));
    return sniper.buffs.map((b) => b.spec.name);
  };
  deepEqual(hitOn(0), []);
  deepEqual(hitOn(100), []);
  deepEqual(hitOn(0, true), ["tf2a-snipeBuff"]);
});

test("the sniper's crouch: a push that moves it unhurt ends it - a cast's or the chieftain's pull - and one that can't leaves it", () => {
  const shield = buffSpec({
    name: "shield",
    effects: [{ kind: "barrier", value: 1 }],
    consume: "triggered",
  });
  /** A shielded, crouched sniper of the side being pushed, at `x`. */
  const shielded = (x: number) => {
    const sniper = createUnit("tf2a-sniper", unitStats(), 1, x, 2);
    sniper.buffs.push(
      { spec: shield, sourceUnitId: sniper.id },
      { spec: snipeBuff, sourceUnitId: sniper.id },
    );
    return sniper;
  };
  const blast = (sniper: ReturnType<typeof shielded>) =>
    resolveAreaCast(
      gameState([sniper]),
      { x: 4, y: 2 },
      {
        casterPlayer: 0,
        power: 100,
        damageType: "Magic",
        aoeRadius: 10,
        aoeUsesGridDistance: false,
        aoeFriendlyFire: false,
        knockback: 2,
        attachOnHit: [],
      },
    );
  const spent = (id: number) => ({ unitId: id, buffName: "shield" });

  const pushed = shielded(5);
  const swept = blast(pushed);
  deepEqual(swept.consumed, [spent(pushed.id), crouchGone(pushed.id)]);
  deepEqual(swept.events.at(-1), {
    type: "buffConsumed",
    ...crouchGone(pushed.id),
  });

  const atEdge = shielded(8);
  deepEqual(blast(atEdge).consumed, [spent(atEdge.id)]);

  const chieftain = createUnit(
    "chieftain",
    unitStats({
      power: 200,
      maxRange: 2,
      attack: { knockback: -1, magnetRange: 2 },
    }),
    0,
    3,
    2,
  );
  const drawn = shielded(5);
  const pulled = resolveAttack(
    gameState([chieftain, drawn]),
    chieftain.id,
    drawn.id,
  );
  deepEqual(
    pulled.pulled.map((p) => p.to),
    [{ x: 4, y: 2 }],
  );
  deepEqual(pulled.consumed, [spent(drawn.id), crouchGone(drawn.id)]);
});

// --- ClearEnemyBuffs: the Taoist's hit -------------------------------------

/** A Shaolin Taoist, whose hits clear buffs: magic, 200. */
const taoist = (clearEnemyBuffs = true) =>
  createUnit(
    "taoist",
    unitStats({
      power: 200,
      maxRange: 2,
      damageType: "Magic",
      attack: {
        clearEnemyBuffs,
        attachOnHit: [buffSpec({ name: "comboDebuff", consume: "endOfTurn" })],
      },
    }),
    0,
    2,
    2,
  );

/** The dwarves' beer: Resist, spent by damage. */
const beerBuff = buffSpec({
  name: "beer",
  consume: "onDamaged",
  effects: [{ kind: "modifyStat", stat: "resist", mode: "add", value: 50 }],
});

test("ClearEnemyBuffs: a hit takes off every buff its unit has from its own side before its damage, and leaves its gear and our own debuffs", () => {
  const helm = buffSpec({ name: "resistHelm", gear: true });
  const scroll = buffSpec({ name: "scroll", consume: "onPowerAction" });
  const weaken = buffSpec({ name: "weakenBuff", consume: "onPowerAction" });
  const victim = () => {
    const unit = createUnit("v", unitStats(), 1, 4, 2);
    attachBuff(unit, helm, unit.id);
    attachBuff(unit, beerBuff, unit.id);
    attachBuff(unit, scroll, unit.id);
    attachBuff(unit, weaken, 99, true);
    return unit;
  };

  const cleared = victim();
  const striker = taoist();
  const state = gameState([striker, cleared]);
  const result = resolveAttack(state, striker.id, cleared.id);
  equal(result.hits[0].damage, 200, "the beer's Resist is gone already");
  deepEqual(result.consumed, [
    { unitId: cleared.id, buffName: "beer", sourceUnitId: cleared.id },
    { unitId: cleared.id, buffName: "scroll", sourceUnitId: cleared.id },
  ]);
  deepEqual(
    result.events
      .filter((e) => e.type === "buffConsumed")
      .map((e) => e.buffName),
    ["beer", "scroll"],
  );
  equal(cleared.buffs.length, 4, "resolving changes nothing");
  applyAttackResult(state, result);
  deepEqual(
    cleared.buffs.map((b) => b.spec.name),
    ["resistHelm", "weakenBuff", "comboDebuff"],
  );

  // Anyone else's hit is halved by the beer, and only spends that.
  const kept = victim();
  const other = taoist(false);
  const plain = gameState([other, kept]);
  const hit = resolveAttack(plain, other.id, kept.id);
  equal(hit.hits[0].damage, 100);
  applyAttackResult(plain, hit);
  deepEqual(
    kept.buffs.map((b) => b.spec.name),
    ["resistHelm", "scroll", "weakenBuff", "comboDebuff"],
  );
});

test("ClearEnemyBuffs: a shield stops it - the hit spends the shield and everything else stays", () => {
  const striker = taoist();
  const victim = createUnit("v", unitStats(), 1, 4, 2);
  attachBuff(victim, beerBuff, victim.id);
  attachBuff(victim, engineerShield, 99);
  const state = gameState([striker, victim]);
  const result = resolveAttack(state, striker.id, victim.id);
  ok(result.hits[0].blockedByBarrier);
  applyAttackResult(state, result);
  deepEqual(
    victim.buffs.map((b) => b.spec.name),
    ["beer"],
  );
});

test("ClearEnemyBuffs: a unit whose max HP falls with its buff comes down to it with the hit", () => {
  const striker = taoist();
  const victim = createUnit("v", unitStats(), 1, 4, 2);
  const vial = buffSpec({
    name: "manaVial",
    effects: [
      { kind: "modifyStat", stat: "maxHitpoints", mode: "add", value: 300 },
    ],
  });
  attachBuff(victim, vial, victim.id);
  victim.hp = 1300;
  const state = gameState([striker, victim]);
  applyAttackResult(state, resolveAttack(state, striker.id, victim.id));
  equal(maxHpOf(victim), 1000);
  equal(victim.hp, 1000, "1300 - 200, but no more than its max");
});

test("an attack's debuff remembers the other side put it there; one on the striker's own side's bamboo doesn't", () => {
  const striker = taoist();
  const enemy = createUnit("e", unitStats(), 1, 4, 2);
  const bamboo = createUnit(
    "bamboo",
    unitStats({ attackableByAll: true }),
    0,
    2,
    4,
  );
  const state = gameState([striker, enemy, bamboo]);
  applyAttackResult(state, resolveAttack(state, striker.id, enemy.id));
  applyAttackResult(state, resolveAttack(state, striker.id, bamboo.id));
  equal(enemy.buffs[0].byEnemy, true);
  equal(bamboo.buffs.length, 1);
  ok(!("byEnemy" in bamboo.buffs[0]));
});
