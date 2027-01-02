import { test } from "node:test";
import { equal, ok, deepEqual, throws } from "node:assert/strict";

import {
  healRange,
  healPower,
  computeHealTargets,
  resolveHeal,
  resolveItemHeal,
  applyHealResult,
  endBrokenLinks,
} from "../heal.js";
import type { LinkCheck } from "../heal.js";
import { attachBuff, effectiveStat } from "../buffs.js";
import type { GameEvent } from "../combat.js";
import type { Unit } from "../state.js";
import {
  createUnit,
  unitStats,
  gameState,
  healSpec,
  buffSpec,
  ongoingSpec,
  armorSpec,
} from "./fixtures.js";

const healerStats = (heal = {}, over: Parameters<typeof unitStats>[0] = {}) =>
  unitStats({
    power: 200,
    roleBonus: 2,
    maxRange: 2,
    heal: healSpec(heal),
    ...over,
  });

// --- range & power ---------------------------------------------------------

test("healRange: max attack range scaled by HealRangeMultiplier, floored; 0 without a heal", () => {
  const priestess = createUnit(
    "p",
    healerStats({ rangeMultiplier: 1.5 }),
    0,
    0,
    0,
  );
  equal(healRange(priestess), 3);
  const paladin = createUnit(
    "pal",
    healerStats({ rangeMultiplier: 2 }, { maxRange: 1 }),
    0,
    0,
    0,
  );
  equal(healRange(paladin), 2);
  const odd = createUnit(
    "odd",
    healerStats({ rangeMultiplier: 1.5 }, { maxRange: 1 }),
    0,
    0,
    0,
  );
  equal(healRange(odd), 1);
  equal(healRange(createUnit("knight", unitStats(), 0, 0, 0)), 0);
});

test("healPower: power times roleBonus, buff-aware", () => {
  const healer = createUnit("h", healerStats({}, { roleBonus: 3 }), 0, 0, 0);
  const state = gameState([healer]);
  equal(healPower(state, healer), 600);

  healer.buffs.push({
    spec: buffSpec({
      effects: [
        { kind: "modifyStat", stat: "power", mode: "multiply", value: 0.5 },
      ],
    }),
    sourceUnitId: 99,
  });
  equal(healPower(state, healer), 300);
});

// --- targeting -------------------------------------------------------------

test("computeHealTargets: hurt allies in heal range, not full-health, enemy, self or out of range", () => {
  const healer = createUnit(
    "h",
    healerStats({ rangeMultiplier: 1.5 }),
    0,
    0,
    2,
  );
  const hurtNear = createUnit("near", unitStats(), 0, 1, 2, 0.5);
  const hurtFar = createUnit("far", unitStats(), 0, 2, 3, 0.5); // dist 3: ok at range 3
  const tooFar = createUnit("toofar", unitStats(), 0, 3, 3, 0.5); // dist 4
  const full = createUnit("full", unitStats(), 0, 0, 3);
  const enemy = createUnit("enemy", unitStats(), 1, 0, 1, 0.5);
  const state = gameState([healer, hurtNear, hurtFar, tooFar, full, enemy]);

  const ids = computeHealTargets(state, healer).map((u) => u.id);
  deepEqual(ids.sort(), [hurtNear.id, hurtFar.id].sort());
});

test("computeHealTargets: a knocked-out healer or a unit with no heal has none", () => {
  const ally = createUnit("a", unitStats(), 0, 1, 0, 0.5);
  const downed = createUnit("h", healerStats(), 0, 0, 0);
  downed.knockedOut = true;
  equal(computeHealTargets(gameState([downed, ally]), downed).length, 0);
  const knight = createUnit("k", unitStats(), 0, 0, 0);
  equal(computeHealTargets(gameState([knight, ally]), knight).length, 0);
});

test("computeHealTargets: nothing in between blocks a heal - an enemy no more than an ally", () => {
  // challenge528: the priestess heals past the void monks in her way.
  const healer = createUnit("h", healerStats(), 0, 0, 0);
  const enemy = createUnit("e", unitStats(), 1, 1, 0);
  const ally = createUnit("a", unitStats(), 0, 2, 0, 0.5);
  const state = gameState([healer, enemy, ally]);
  deepEqual(
    computeHealTargets(state, healer).map((u) => u.id),
    [ally.id],
  );
});

test("computeHealTargets: min range - a healer with minRange 2 can't heal an adjacent ally", () => {
  const healer = createUnit("h", healerStats({}, { minRange: 2 }), 0, 0, 0);
  const adjacent = createUnit("a", unitStats(), 0, 1, 0, 0.5);
  equal(computeHealTargets(gameState([healer, adjacent]), healer).length, 0);
});

test("computeHealTargets: a full-health ally is a target with an attach buff (engineer), but plain AllowFullHealthTarget alone does nothing", () => {
  const ally = createUnit("a", unitStats(), 0, 1, 0);
  const plain = createUnit("h", healerStats(), 0, 0, 0);
  equal(computeHealTargets(gameState([plain, ally]), plain).length, 0);

  // Allowed at full health, but with no chain and nobody hurt there's
  // nothing for the heal to do.
  const shaman = createUnit(
    "s",
    healerStats({ allowFullHealthTarget: true }),
    0,
    0,
    0,
  );
  equal(computeHealTargets(gameState([shaman, ally]), shaman).length, 0);

  const engineer = createUnit(
    "e",
    healerStats({ attachOnHeal: [buffSpec({ name: "shield" })] }),
    0,
    0,
    0,
  );
  equal(computeHealTargets(gameState([engineer, ally]), engineer).length, 1);
});

test("computeHealTargets: chain heal - a full-health ally stays targetable only while the chain reaches a hurt unit", () => {
  const chainShaman = () =>
    createUnit(
      "s",
      healerStats(
        { allowFullHealthTarget: true },
        {
          attack: {
            chain: {
              radius: 2,
              jumps: 2,
              falloff: 0.5,
              healOnly: true,
              splitCount: 1,
            },
          },
        },
      ),
      0,
      0,
      2,
    );

  // Full-health `a` next to the shaman; hurt `b` one hop past it. `b` is
  // beyond the shaman's own heal range, so `a` is the only target - and it
  // stays one because the chain carries the heal on to `b`.
  const shaman = chainShaman();
  const a = createUnit("a", unitStats(), 0, 1, 2);
  const b = createUnit("b", unitStats(), 0, 3, 2, 0.5);
  deepEqual(
    computeHealTargets(gameState([shaman, a, b]), shaman).map((u) => u.id),
    [a.id],
  );

  // Everyone healthy: nothing worth casting on.
  const shaman2 = chainShaman();
  const a2 = createUnit("a", unitStats(), 0, 1, 2);
  const b2 = createUnit("b", unitStats(), 0, 2, 2);
  equal(computeHealTargets(gameState([shaman2, a2, b2]), shaman2).length, 0);

  // The hurt unit is beyond the chain's reach from `a`.
  const shaman3 = chainShaman();
  const a3 = createUnit("a", unitStats(), 0, 1, 2);
  const far = createUnit("far", unitStats(), 0, 8, 4, 0.5);
  deepEqual(
    computeHealTargets(gameState([shaman3, a3, far]), shaman3).map((u) => u.id),
    [], // `far` is out of heal range and `a` can't reach it
  );
});

test("computeHealTargets: revive targets need reviveFraction and a free tile", () => {
  const downed = createUnit("d", unitStats(), 0, 1, 0);
  downed.knockedOut = true;

  const healer = createUnit(
    "h",
    healerStats({ reviveFraction: 0.25 }),
    0,
    0,
    0,
  );
  deepEqual(
    computeHealTargets(gameState([healer, downed]), healer).map((u) => u.id),
    [downed.id],
  );

  // Somebody standing on the corpse's tile blocks the revive.
  const squatter = createUnit("s", unitStats(), 1, 1, 0);
  equal(
    computeHealTargets(gameState([healer, downed, squatter]), healer).length,
    0,
  );

  // Can heal but not revive.
  const noRevive = createUnit("n", healerStats(), 0, 0, 0);
  equal(computeHealTargets(gameState([noRevive, downed]), noRevive).length, 0);
});

// --- resolving a heal ------------------------------------------------------

test("resolveHeal: restores power * roleBonus HP, capped at max HP", () => {
  const healer = createUnit("h", healerStats(), 0, 0, 0); // 200 * 2 = 400
  const ally = createUnit("a", unitStats({ hitpoints: 1000 }), 0, 1, 0, 0.5);
  const state = gameState([healer, ally]);

  const result = resolveHeal(state, healer.id, ally.id);
  deepEqual(result.hits, [
    {
      unitId: ally.id,
      amount: 400,
      hpBefore: 500,
      hpAfter: 900,
      revived: false,
    },
  ]);
  deepEqual(result.events, [
    {
      type: "heal",
      unitId: ally.id,
      amount: 400,
      hpBefore: 500,
      hpAfter: 900,
      source: "heal",
    },
  ]);
  equal(ally.hp, 500); // pure - nothing mutated

  ally.hp = 800;
  equal(resolveHeal(state, healer.id, ally.id).hits[0].amount, 200); // capped
});

test("resolveHeal: binding heal gives the healer back a cut of what it restored", () => {
  const paladin = createUnit(
    "pal",
    healerStats({ bindingHeal: 0.5 }, { hitpoints: 900 }),
    0,
    0,
    0,
    0.5,
  ); // 450 hp
  const ally = createUnit("a", unitStats({ hitpoints: 1000 }), 0, 1, 0, 0.1);
  const state = gameState([paladin, ally]);

  const result = resolveHeal(state, paladin.id, ally.id);
  equal(result.hits[0].amount, 400);
  equal(result.bindingHeal, 200);
  equal(result.healerHpBefore, 450);
  equal(result.healerHpAfter, 650);
  deepEqual(result.events[1], {
    type: "heal",
    unitId: paladin.id,
    amount: 200,
    hpBefore: 450,
    hpAfter: 650,
    source: "binding",
  });
});

test("resolveHeal: what a heal restores lands on a multiple of 5, like every HP change", () => {
  const healer = createUnit(
    "h",
    healerStats({ bindingHeal: 0.333, reviveFraction: 0.33 }),
    0,
    0,
    0,
    0.5,
  );
  const ally = createUnit("a", unitStats({ hitpoints: 1000 }), 0, 1, 0, 0.1);
  const downed = createUnit("d", unitStats({ hitpoints: 1000 }), 0, 0, 1);
  downed.hp = 0;
  downed.knockedOut = true;
  const state = gameState([healer, ally, downed]);

  // Heals 400; binding 400 * 0.333 = 133.2 -> 133 -> 135.
  equal(resolveHeal(state, healer.id, ally.id).bindingHeal, 135);
  // Revives at 400 * 0.33 = 132 -> 130.
  equal(resolveHeal(state, healer.id, downed.id).hits[0].hpAfter, 130);
});

test("resolveHeal: binding heal is capped to the healer's missing HP and skipped at full HP", () => {
  const paladin = createUnit(
    "pal",
    healerStats({ bindingHeal: 0.5 }, { hitpoints: 900 }),
    0,
    0,
    0,
  );
  paladin.hp = 850; // only 50 missing
  const ally = createUnit("a", unitStats(), 0, 1, 0, 0.1);
  equal(
    resolveHeal(gameState([paladin, ally]), paladin.id, ally.id).bindingHeal,
    50,
  );

  paladin.hp = paladin.maxHp;
  const full = resolveHeal(gameState([paladin, ally]), paladin.id, ally.id);
  equal(full.bindingHeal, 0);
  ok(!full.events.some((e) => e.type === "heal" && e.source === "binding"));
});

test("resolveHeal: attachOnHeal staples buffs on the target - even at full HP with zero heal (engineer)", () => {
  const shield = buffSpec({ name: "shield", consume: "triggered" });
  const engineer = createUnit(
    "eng",
    healerStats({ attachOnHeal: [shield] }, { roleBonus: 0 }),
    0,
    0,
    0,
  );
  const ally = createUnit("a", unitStats(), 0, 1, 0);
  const state = gameState([engineer, ally]);

  const result = resolveHeal(state, engineer.id, ally.id);
  equal(result.hits[0].amount, 0);
  deepEqual(result.attached, [
    { unitId: ally.id, spec: shield, sourceUnitId: engineer.id },
  ]);
  deepEqual(
    result.events.map((e) => e.type),
    ["buffAttached"], // no heal event for a 0 heal
  );

  applyHealResult(state, result);
  equal(ally.buffs.length, 1);
  equal(ally.buffs[0].spec.name, "shield");
  equal(ally.buffs[0].sourceUnitId, engineer.id);
});

test("OnePerCaster: the dwarf engineer has one shield out at a time - shielding another ally takes her last one off, and another engineer's stays", () => {
  const shield = buffSpec({
    name: "shield",
    consume: "triggered",
    effects: [{ kind: "barrier", value: 1 }],
    onePerCaster: true,
  });
  const engineer = createUnit(
    "engineer",
    healerStats({ attachOnHeal: [shield] }, { roleBonus: 0 }),
    0,
    0,
    0,
  );
  const a = createUnit("a", unitStats(), 0, 1, 0);
  const b = createUnit("b", unitStats(), 0, 0, 1);
  const c = createUnit("c", unitStats(), 0, 1, 1);
  attachBuff(c, shield, 99); // another engineer's
  const state = gameState([engineer, a, b, c]);
  const shieldsOn = (u: Unit) =>
    u.buffs.filter((buff) => buff.spec.name === "shield").length;

  applyHealResult(state, resolveHeal(state, engineer.id, a.id));
  deepEqual([a, b, c].map(shieldsOn), [1, 0, 1]);

  const result = resolveHeal(state, engineer.id, b.id);
  deepEqual(
    result.events.map((e) => [e.type, "unitId" in e ? e.unitId : -1]),
    [
      ["buffConsumed", a.id],
      ["buffAttached", b.id],
    ],
  );
  applyHealResult(state, result);
  deepEqual([a, b, c].map(shieldsOn), [0, 1, 1]);
  // Shielded again, a is a target once more; b, wearing hers, isn't.
  deepEqual(computeHealTargets(state, engineer), [a]);
});

test("OnePerCaster: a heal that attaches nothing new takes nothing off, and a buff without the flag stacks up across allies", () => {
  const shield = buffSpec({ name: "shield", onePerCaster: true });
  const gun = buffSpec({ name: "tf2-gun" });
  const engineer = createUnit(
    "engineer",
    healerStats({ attachOnHeal: [shield, gun] }, { roleBonus: 0 }),
    0,
    0,
    0,
  );
  const a = createUnit("a", unitStats(), 0, 1, 0);
  const b = createUnit("b", unitStats(), 0, 0, 1);
  attachBuff(a, shield, engineer.id);
  attachBuff(a, gun, engineer.id);
  // b already wears someone's shield: it gets the gun only, and a keeps
  // hers.
  attachBuff(b, shield, 99);
  const state = gameState([engineer, a, b]);
  applyHealResult(state, resolveHeal(state, engineer.id, b.id));
  deepEqual(
    [a, b].map((u) => u.buffs.map((buff) => buff.spec.name).sort()),
    [
      ["shield", "tf2-gun"],
      ["shield", "tf2-gun"],
    ],
  );
});

test("computeHealTargets: an ally already carrying what the heal attaches isn't offered, whoever put it there - the TF2 engineer never upgrades a unit twice", () => {
  const gun = buffSpec({ name: "tf2-gun" });
  const engineer = createUnit(
    "tf2a-engineer",
    healerStats({ attachOnHeal: [gun] }, { roleBonus: 0 }),
    0,
    0,
    0,
  );
  const fresh = createUnit("a", unitStats(), 0, 1, 0);
  const upgraded = createUnit("b", unitStats(), 0, 0, 1);
  attachBuff(upgraded, gun, 99); // another engineer's
  // Hurt is no reason either: the engineer restores nothing.
  const hurt = createUnit("c", unitStats(), 0, 0, 2, 0.5);
  attachBuff(hurt, gun, 99);
  deepEqual(
    computeHealTargets(gameState([engineer, fresh, upgraded, hurt]), engineer),
    [fresh],
  );
});

test("resolveHeal: an ally the heal reaches that already carries what it attaches is healed, and gets no second", () => {
  const gun = buffSpec({ name: "tf2-gun" });
  // A healer that heals and upgrades - the TF2 Dispenser's shape.
  const healer = createUnit(
    "h",
    healerStats({ attachOnHeal: [gun], allowFullHealthTarget: true }),
    0,
    0,
    0,
  );
  const ally = createUnit("a", unitStats(), 0, 1, 0, 0.5);
  attachBuff(ally, gun, 99);
  const result = resolveHeal(gameState([healer, ally]), healer.id, ally.id);
  equal(result.hits[0].amount, 400);
  deepEqual(result.attached, []);
  deepEqual(
    result.events.map((e) => e.type),
    ["heal"],
  );
});

test("resolveHeal: chain heal jumps to nearby allies at falloff, skipping full-health ones and enemies", () => {
  const shaman = createUnit(
    "sh",
    healerStats(
      { allowFullHealthTarget: true },
      {
        attack: {
          chain: {
            radius: 2,
            jumps: 3,
            falloff: 0.5,
            healOnly: true,
            splitCount: 1,
          },
        },
      },
    ),
    0,
    0,
    2,
  ); // 400 heal
  const a = createUnit("a", unitStats({ hitpoints: 2000 }), 0, 1, 2, 0.1);
  const b = createUnit("b", unitStats({ hitpoints: 2000 }), 0, 2, 2, 0.1);
  const enemy = createUnit("e", unitStats({ hitpoints: 2000 }), 1, 2, 3, 0.1);
  const full = createUnit("f", unitStats({ hitpoints: 2000 }), 0, 3, 2); // full HP
  const state = gameState([shaman, a, b, enemy, full]);

  const result = resolveHeal(state, shaman.id, a.id);
  deepEqual(
    result.hits.map((h) => [h.unitId, h.amount]),
    [
      [a.id, 400],
      [b.id, 200], // 400 * 0.5
    ], // full-health `f` would take 0 and is dropped; the enemy never chains
  );
});

test("resolveHeal: a revive stands the unit up at reviveFraction of the heal amount, its chain carries on from it, and the binding heal counts both", () => {
  const paladin = createUnit(
    "pal",
    healerStats(
      { reviveFraction: 0.25, bindingHeal: 0.5 },
      {
        hitpoints: 900,
        attack: {
          chain: {
            radius: 2,
            jumps: 2,
            falloff: 0.5,
            healOnly: true,
            splitCount: 1,
          },
        },
      },
    ),
    0,
    0,
    0,
    0.5,
  );
  const downed = createUnit("d", unitStats({ hitpoints: 1000 }), 0, 1, 0);
  downed.knockedOut = true;
  downed.hp = 0;
  const bystander = createUnit("b", unitStats(), 0, 2, 0, 0.1);
  const state = gameState([paladin, downed, bystander], { koCount: 1 });

  const result = resolveHeal(state, paladin.id, downed.id);
  // healPower is 200 power x 2 roleBonus = 400; revive is 400 x 0.25 = 100
  // (a fraction of the heal, not of the target's own 1000 max HP). The
  // chain goes on from the body to the hurt bystander at 400 x 0.5.
  deepEqual(result.hits, [
    {
      unitId: downed.id,
      amount: 100,
      hpBefore: 0,
      hpAfter: 100,
      revived: true,
    },
    {
      unitId: bystander.id,
      amount: 200,
      hpBefore: 100,
      hpAfter: 300,
      revived: false,
    },
  ]);
  // (100 + 200) x 0.5, onto the paladin's missing 450.
  equal(result.bindingHeal, 150);
  deepEqual(result.events, [
    { type: "revive", unitId: downed.id, hpAfter: 100 },
    {
      type: "heal",
      unitId: bystander.id,
      amount: 200,
      hpBefore: 100,
      hpAfter: 300,
      source: "heal",
    },
    {
      type: "heal",
      unitId: paladin.id,
      amount: 150,
      hpBefore: 450,
      hpAfter: 600,
      source: "binding",
    },
  ]);

  applyHealResult(state, result);
  equal(downed.knockedOut, false);
  equal(downed.hp, 100);
  equal(state.koCount, 1, "a revive doesn't take its knockout back");
  equal(bystander.hp, 300);
});

test("resolveHeal: a revive is capped at the target's max HP, and a 0 revive leaves it down", () => {
  // 200 power x 2 roleBonus = 400 heal, x1.0 revive = 400, onto a 100 HP
  // unit - capped rather than overfilled.
  const healer = createUnit("h", healerStats({ reviveFraction: 1 }), 0, 0, 0);
  const small = createUnit("d", unitStats({ hitpoints: 100 }), 0, 1, 0);
  small.knockedOut = true;
  small.hp = 0;
  equal(
    resolveHeal(gameState([healer, small]), healer.id, small.id).hits[0]
      .hpAfter,
    100,
  );

  // A revive fraction small enough to round to 0 restores nothing, so the
  // unit stays knocked out and the heal reports no hits at all.
  const feeble = createUnit(
    "f",
    healerStats({ reviveFraction: 0.001 }),
    0,
    0,
    0,
  );
  const downed = createUnit("d2", unitStats(), 0, 1, 0);
  downed.knockedOut = true;
  downed.hp = 0;
  const state = gameState([feeble, downed], { koCount: 1 });
  const result = resolveHeal(state, feeble.id, downed.id);
  deepEqual(result.hits, []);
  deepEqual(result.events, []);
  applyHealResult(state, result);
  equal(downed.knockedOut, true);
  equal(state.koCount, 1);
  // ...and it isn't offered as a target in the first place.
  equal(computeHealTargets(state, feeble).length, 0);
});

test("applyHealResult: heals, binds and ignores units that have gone missing", () => {
  const paladin = createUnit(
    "pal",
    healerStats({ bindingHeal: 1 }),
    0,
    0,
    0,
    0.5,
  );
  const ally = createUnit("a", unitStats(), 0, 1, 0, 0.5);
  const state = gameState([paladin, ally]);
  const result = resolveHeal(state, paladin.id, ally.id);

  applyHealResult(state, result);
  equal(ally.hp, 900);
  equal(paladin.hp, paladin.hp); // bound to its own missing HP
  ok(paladin.hp > 500);

  // A result naming units that no longer exist changes nothing.
  const gone = gameState([]);
  applyHealResult(gone, {
    ...result,
    attached: [{ unitId: 999, spec: buffSpec(), sourceUnitId: 1 }],
  });
  equal(gone.units.length, 0);
});

test("resolveHeal: throws on unknown ids or a healer with no heal", () => {
  const healer = createUnit("h", healerStats(), 0, 0, 0);
  const ally = createUnit("a", unitStats(), 0, 1, 0, 0.5);
  const state = gameState([healer, ally]);
  throws(() => resolveHeal(state, 999, ally.id));
  throws(() => resolveHeal(state, healer.id, 998));
  throws(() => resolveHeal(state, ally.id, healer.id));
});

test("computeHealTargets: a heal that restores nothing and attaches nothing is no ability at all", () => {
  const hurt = createUnit("a", unitStats(), 0, 1, 0, 0.5);

  // Dwarf engineer: RoleBonus 0 so it restores no HP, but it staples on a
  // shield - a real ability, offered on hurt and full-health allies alike.
  const dwarfEngineer = createUnit(
    "engineer",
    healerStats(
      { attachOnHeal: [buffSpec({ name: "shield" })] },
      { roleBonus: 0 },
    ),
    0,
    0,
    0,
  );
  equal(
    computeHealTargets(gameState([dwarfEngineer, hurt]), dwarfEngineer).length,
    1,
  );

  // RoleBonus 0 too, but with an AttachHealProto that names nothing the
  // loader knows - so attachOnHeal is empty and the heal does nothing
  // whatsoever. Not offered, even on a unit at half health.
  const tinkerer = createUnit(
    "tinkerer",
    healerStats({}, { roleBonus: 0 }),
    0,
    0,
    0,
  );
  equal(computeHealTargets(gameState([tinkerer, hurt]), tinkerer).length, 0);
});

// --- dock consumables (potion, beer, meat, ...) ----------------------------

test("resolveItemHeal: restores the item's HP, rounded to 5 and capped at max", () => {
  const hurt = createUnit("h", unitStats({ hitpoints: 1000 }), 0, 1, 1, 0.5);
  const state = gameState([hurt]);
  const result = resolveItemHeal(state, hurt.id, 1000, 0);
  deepEqual(result.hits, [
    {
      unitId: hurt.id,
      amount: 500,
      hpBefore: 500,
      hpAfter: 1000,
      revived: false,
    },
  ]);
  deepEqual(
    result.events.map((e) => e.type),
    ["heal"],
  );
  equal(result.healerId, -1);

  applyHealResult(state, result);
  equal(hurt.hp, 1000);

  // Already full: nothing restored, no event.
  equal(resolveItemHeal(state, hurt.id, 700, 0).events.length, 0);
});

test("resolveItemHeal: revives a knocked-out target at amount x reviveFraction (potion: 1000 x 0.1)", () => {
  const down = createUnit("d", unitStats({ hitpoints: 800 }), 0, 1, 1);
  down.hp = 0;
  down.knockedOut = true;
  const state = gameState([down], { koCount: 1 });
  const result = resolveItemHeal(state, down.id, 1000, 0.1);
  deepEqual(result.events, [{ type: "revive", unitId: down.id, hpAfter: 100 }]);
  applyHealResult(state, result);
  equal(down.knockedOut, false);
  equal(down.hp, 100);
  equal(state.koCount, 1, "a revive doesn't take its knockout back");

  // An item that can't revive does nothing to a body.
  const down2 = createUnit("d2", unitStats(), 0, 2, 1);
  down2.knockedOut = true;
  equal(resolveItemHeal(gameState([down2]), down2.id, 1000, 0).hits.length, 0);
  throws(() => resolveItemHeal(state, 9999, 1000, 0));
});

/** A buff spent by the bearer's next power-using action, with or without ConsumesAllOthers. */
const powerBuff = (name: string, consumesAllOthers = false) =>
  buffSpec({ name, consume: "onPowerAction", consumesAllOthers });
const BLOODRAGE = powerBuff("bloodrageBuff", true);

test("resolveHeal: a heal that restores HP spends the healer's power-action buffs, and its side's Bloodrage with them", () => {
  const healer = createUnit("shaman", healerStats(), 0, 0, 0);
  const teammate = createUnit("warrior", unitStats(), 0, 4, 4);
  const hurt = createUnit("ally", unitStats(), 0, 1, 0, 0.5);
  healer.buffs.push({ spec: BLOODRAGE, sourceUnitId: 99 });
  healer.buffs.push({ spec: powerBuff("meat"), sourceUnitId: 99 });
  teammate.buffs.push({ spec: BLOODRAGE, sourceUnitId: 99 });
  const state = gameState([healer, teammate, hurt], { activePlayer: 0 });
  const result = resolveHeal(state, healer.id, hurt.id);
  deepEqual(result.consumed, [
    { unitId: healer.id, buffName: "bloodrageBuff" },
    { unitId: healer.id, buffName: "meat" },
    { unitId: teammate.id, buffName: "bloodrageBuff" },
  ]);
  deepEqual(result.events.filter((e) => e.type === "buffConsumed").length, 3);
  applyHealResult(state, result);
  deepEqual(healer.buffs, []);
  deepEqual(teammate.buffs, []);
});

test("resolveHeal: a revive spends them too", () => {
  const healer = createUnit(
    "cleric",
    healerStats({ reviveFraction: 0.5 }),
    0,
    0,
    0,
  );
  const down = createUnit("ally", unitStats(), 0, 1, 0);
  down.knockedOut = true;
  down.hp = 0;
  healer.buffs.push({ spec: powerBuff("meat"), sourceUnitId: 99 });
  const result = resolveHeal(gameState([healer, down]), healer.id, down.id);
  deepEqual(result.consumed, [{ unitId: healer.id, buffName: "meat" }]);
});

test("resolveHeal: a heal that restores nothing - a shield on a unit at full health - spends nothing", () => {
  const shield = buffSpec({ name: "shield" });
  const engineer = createUnit(
    "engineer",
    healerStats({ attachOnHeal: [shield], allowFullHealthTarget: true }),
    0,
    0,
    0,
  );
  const full = createUnit("ally", unitStats(), 0, 1, 0);
  engineer.buffs.push({ spec: powerBuff("meat"), sourceUnitId: 99 });
  const state = gameState([engineer, full]);
  const result = resolveHeal(state, engineer.id, full.id);
  deepEqual(result.consumed, []);
  applyHealResult(state, result);
  equal(engineer.buffs.length, 1);
});

test("resolveHeal: a chain heal aimed at a unit at full health heals on past it, and spends the healer's buffs", () => {
  const shaman = createUnit(
    "shaman",
    healerStats(
      { allowFullHealthTarget: true },
      {
        attack: {
          chain: {
            radius: 2,
            jumps: 2,
            falloff: 0.5,
            healOnly: true,
            splitCount: 1,
          },
        },
      },
    ),
    0,
    0,
    2,
  );
  const full = createUnit("a", unitStats(), 0, 1, 2);
  const hurt = createUnit("b", unitStats(), 0, 3, 2, 0.5);
  shaman.buffs.push({ spec: powerBuff("meat"), sourceUnitId: 99 });
  const result = resolveHeal(
    gameState([shaman, full, hurt]),
    shaman.id,
    full.id,
  );
  ok(result.hits.some((h) => h.unitId === hurt.id && h.amount > 0));
  deepEqual(result.consumed, [{ unitId: shaman.id, buffName: "meat" }]);
});

test("resolveItemHeal: an item's heal has no healer to spend anything", () => {
  const hurt = createUnit("ally", unitStats(), 0, 1, 0, 0.5);
  deepEqual(resolveItemHeal(gameState([hurt]), hurt.id, 200, 0).consumed, []);
});

test("resolveHeal: it spends only the healer's power-action buffs, not one that wears off another way", () => {
  const healer = createUnit("shaman", healerStats(), 0, 0, 0);
  const hurt = createUnit("ally", unitStats(), 0, 1, 0, 0.5);
  healer.buffs.push({
    spec: buffSpec({ name: "armorUp", consume: "onDamaged" }),
    sourceUnitId: 99,
  });
  healer.buffs.push({ spec: powerBuff("meat"), sourceUnitId: 99 });
  const result = resolveHeal(gameState([healer, hurt]), healer.id, hurt.id);
  deepEqual(result.consumed, [{ unitId: healer.id, buffName: "meat" }]);
});

test("resolveHeal: a revive that brings nobody back spends nothing", () => {
  const healer = createUnit("healer", healerStats(), 0, 0, 0);
  const down = createUnit("ally", unitStats(), 0, 1, 0);
  down.knockedOut = true;
  down.hp = 0;
  healer.buffs.push({ spec: powerBuff("meat"), sourceUnitId: 99 });
  const result = resolveHeal(gameState([healer, down]), healer.id, down.id);
  deepEqual(result.hits, []);
  deepEqual(result.consumed, []);
});

/** A shaman: 200 Power x RoleBonus 2, a chain of two links within 2 squares (Manhattan) at half each time, reviving at a quarter, aimable at full health. */
const shaman = (x: number, y: number) =>
  createUnit(
    "shaman",
    healerStats(
      { reviveFraction: 0.25, allowFullHealthTarget: true },
      {
        attack: {
          aoeUsesGridDistance: true,
          chain: {
            radius: 2,
            jumps: 2,
            falloff: 0.5,
            healOnly: true,
            splitCount: 1,
          },
        },
      },
    ),
    0,
    x,
    y,
  );
const fallen = (x: number, y: number) => {
  const unit = createUnit("fallen", unitStats(), 0, x, y);
  unit.knockedOut = true;
  unit.hp = 0;
  return unit;
};
const healedIds = (result: ReturnType<typeof resolveHeal>) =>
  result.hits.map((h) => [h.unitId, h.amount, h.revived]);

test("resolveHeal: a chain heal wants a fallen ally first, then a hurt one, then one at full health - nearer only breaks a tie", () => {
  const healer = shaman(0, 0);
  const target = createUnit("t", unitStats(), 0, 1, 0, 0.5);
  const full = createUnit("full", unitStats(), 0, 2, 0);
  const hurt = createUnit("hurt", unitStats(), 0, 1, 2, 0.5);
  const down = fallen(3, 0);
  const state = gameState([healer, target, full, hurt, down]);
  // The full ally is nearest (1), the hurt one and the body 2 away: the body
  // comes first, then from it (3,0) the hurt one is out of reach (4) and
  // the full one is next door, but a full-health link at the end is
  // dropped.
  deepEqual(healedIds(resolveHeal(state, healer.id, target.id)), [
    [target.id, 400, false],
    [down.id, 50, true], // 400 x 0.5 x 0.25
  ]);
});

test("resolveHeal: a hurt link beats a nearer one at full health", () => {
  const healer = shaman(0, 0);
  const target = createUnit("t", unitStats(), 0, 1, 0, 0.5);
  const full = createUnit("full", unitStats(), 0, 2, 0);
  const hurt = createUnit("hurt", unitStats(), 0, 1, 2, 0.5);
  const state = gameState([healer, target, full, hurt]);
  deepEqual(healedIds(resolveHeal(state, healer.id, target.id)), [
    [target.id, 400, false],
    [hurt.id, 200, false],
  ]);
});

test("resolveHeal: a full-health link partway down the chain passes the heal on, and isn't listed", () => {
  const healer = shaman(0, 0);
  const target = createUnit("t", unitStats(), 0, 1, 0, 0.5);
  const full = createUnit("full", unitStats(), 0, 3, 0);
  const far = createUnit("far", unitStats(), 0, 5, 0, 0.5);
  const state = gameState([healer, target, full, far]);
  // From the target only the full ally is in reach; from it, the hurt one.
  deepEqual(healedIds(resolveHeal(state, healer.id, target.id)), [
    [target.id, 400, false],
    [far.id, 100, false], // 400 x 0.5 x 0.5
  ]);
});

test("resolveHeal: the chain never links back to the healer, nor revives a body someone is standing on", () => {
  const healer = createUnit(
    "shaman",
    healerStats(
      { reviveFraction: 0.25 },
      {
        hitpoints: 1000,
        attack: {
          aoeUsesGridDistance: true,
          chain: {
            radius: 2,
            jumps: 2,
            falloff: 0.5,
            healOnly: true,
            splitCount: 1,
          },
        },
      },
    ),
    0,
    0,
    0,
    0.5,
  );
  const target = createUnit("t", unitStats(), 0, 1, 0, 0.5);
  const covered = fallen(2, 0);
  const stander = createUnit("s", unitStats(), 1, 2, 0);
  const state = gameState([healer, target, covered, stander]);
  deepEqual(healedIds(resolveHeal(state, healer.id, target.id)), [
    [target.id, 400, false],
  ]);
});

test("computeHealTargets: a full-health ally is worth aiming at when its chain reaches a body to revive", () => {
  const healer = shaman(0, 2);
  const full = createUnit("full", unitStats(), 0, 1, 2);
  const down = fallen(3, 2);
  const state = gameState([healer, full, down]);
  ok(computeHealTargets(state, healer).some((u) => u.id === full.id));
  deepEqual(healedIds(resolveHeal(state, healer.id, full.id)), [
    [full.id, 0, false],
    [down.id, 50, true],
  ]);
});

test("resolveHeal: a revive at the end of the chain that brings nobody back spends nothing", () => {
  const healer = createUnit(
    "shaman",
    healerStats(
      { reviveFraction: 0.01 },
      {
        attack: {
          aoeUsesGridDistance: true,
          chain: {
            radius: 2,
            jumps: 2,
            falloff: 0.5,
            healOnly: true,
            splitCount: 1,
          },
        },
      },
    ),
    0,
    0,
    0,
  );
  const target = createUnit("t", unitStats(), 0, 1, 0, 0.5);
  const down = fallen(2, 0);
  healer.buffs.push({ spec: powerBuff("meat"), sourceUnitId: 99 });
  const result = resolveHeal(
    gameState([healer, target, down]),
    healer.id,
    target.id,
  );
  // 400 x 0.5 x 0.01 = 2, which lands on 0.
  deepEqual(healedIds(result), [[target.id, 400, false]]);
  deepEqual(result.consumed, []);
});

test("resolveHeal: a fallen ally is wanted over a hurt one even when it's further off", () => {
  const healer = shaman(0, 0);
  const target = createUnit("t", unitStats(), 0, 1, 0, 0.5);
  const hurt = createUnit("hurt", unitStats(), 0, 2, 0, 0.5);
  const down = fallen(1, 2);
  const state = gameState([healer, target, hurt, down]);
  // The hurt ally is 1 away and straight on; the body 2 away, off to the
  // side. From the body the hurt ally is 3 away, out of the chain's reach.
  deepEqual(
    healedIds(resolveHeal(state, healer.id, target.id)).map(([id]) => id),
    [target.id, down.id],
  );
});

test("resolveHeal: full-health links left at the end of the chain are dropped, all of them, so the heal still spends what the healer carries", () => {
  const healer = createUnit(
    "shaman",
    healerStats(
      { allowFullHealthTarget: true },
      {
        attack: {
          aoeUsesGridDistance: true,
          chain: {
            radius: 1,
            jumps: 2,
            falloff: 0.5,
            healOnly: true,
            splitCount: 1,
          },
        },
      },
    ),
    0,
    0,
    0,
  );
  const target = createUnit("t", unitStats(), 0, 1, 0, 0.5);
  const fullA = createUnit("a", unitStats(), 0, 2, 0);
  const fullB = createUnit("b", unitStats(), 0, 3, 0);
  healer.buffs.push({ spec: powerBuff("meat"), sourceUnitId: 99 });
  const result = resolveHeal(
    gameState([healer, target, fullA, fullB]),
    healer.id,
    target.id,
  );
  deepEqual(healedIds(result), [[target.id, 400, false]]);
  deepEqual(result.consumed, [{ unitId: healer.id, buffName: "meat" }]);
});

// --- the TF2 medic's link --------------------------------------------------

/** The medic's ubercharge: Power x1.5 for as long as the link lasts. */
const ubercharge = buffSpec({
  name: "tf2-ubercharge",
  aura: "Ubercharge",
  effects: [
    { kind: "modifyStat", stat: "power", mode: "multiply", value: 1.5 },
  ],
  unequipWithOngoingEnd: true,
});

/** A healer shaped like the TF2 medic, its <Ongoing> and <CanHeal> overridable. */
const medicStats = (
  ongoing: Parameters<typeof ongoingSpec>[0] = {},
  heal: Parameters<typeof healSpec>[0] = {},
) =>
  healerStats(
    {
      allowFullHealthTarget: true,
      bindingHeal: 0.5,
      reviveFraction: 0.25,
      linkedFullHealthAttach: ubercharge,
      allowFullHealthLinkedTarget: false,
      ...heal,
    },
    { ongoing: ongoingSpec(ongoing) },
  );

/** `medic` linked to `ally` the way its heal links it: the ally carrying its ubercharge. */
function link(medic: Unit, ally: Unit, spec = ubercharge): void {
  medic.linkedTo = ally.id;
  attachBuff(ally, spec, medic.id);
}

/** A link check for an action by `actorId`, everything else left out. */
const check = (over: Partial<LinkCheck> = {}): LinkCheck => ({
  actorId: null,
  kind: "other",
  targetId: null,
  events: [],
  ...over,
});

/** A crystal of `player`'s: `<VictoryUnit/>` and `<NotHealable/>`, on `fraction` of its HP. */
const crystalOf = (player: number, x: number, y: number, fraction = 1) =>
  createUnit(
    "Crystal",
    unitStats({ hitpoints: 9000, victoryUnit: true, notHealable: true }),
    player,
    x,
    y,
    fraction,
  );

test("computeHealTargets: a <NotHealable/> ally is no heal's target - not the medic's link to a crystal, nor a heal, an upgrade or a link to a TF2 building", () => {
  const targetsOf = (healer: Unit, ...allies: Unit[]) =>
    computeHealTargets(gameState([healer, ...allies]), healer).map((u) => u.id);
  // Teamwork, Please (103): the medic beside his crystal at full health.
  const medic = createUnit("medic", medicStats(), 0, 2, 2);
  const gem = crystalOf(0, 1, 2);
  const pyro = createUnit("pyro", unitStats(), 0, 3, 2);
  deepEqual(targetsOf(medic, gem, pyro), [pyro.id]);
  // A hurt crystal, to a plain healer.
  const cleric = createUnit("cleric", healerStats(), 0, 0, 0);
  deepEqual(targetsOf(cleric, crystalOf(0, 1, 0, 0.5)), []);
  // A TF2 dispenser, to the TF2 engineer's upgrade and the medic's link.
  const dispenser = () =>
    createUnit("dispenser", unitStats({ notHealable: true }), 0, 1, 0);
  const engineer = createUnit(
    "engineer",
    healerStats({ attachOnHeal: [buffSpec({ name: "tf2-gun" })] }),
    0,
    0,
    0,
  );
  deepEqual(targetsOf(engineer, dispenser()), []);
  deepEqual(
    targetsOf(createUnit("medic", medicStats(), 0, 0, 0), dispenser()),
    [],
  );
});

test("computeHealTargets: an allowCrystalHealing healer (the dwarf engineer) can still shield its crystal, but no other <NotHealable/> ally", () => {
  const engineer = createUnit(
    "engineer",
    healerStats({
      attachOnHeal: [buffSpec({ name: "shield" })],
      allowCrystalHealing: true,
    }),
    0,
    2,
    2,
  );
  const gem = crystalOf(0, 1, 2);
  const dispenser = createUnit(
    "dispenser",
    unitStats({ notHealable: true }),
    0,
    3,
    2,
  );
  deepEqual(
    computeHealTargets(gameState([engineer, gem, dispenser]), engineer).map(
      (u) => u.id,
    ),
    [gem.id],
  );
});

test("resolveHeal: a heal chain doesn't hop onto a <NotHealable/> ally", () => {
  const shaman = createUnit(
    "s",
    healerStats(
      {},
      {
        attack: {
          chain: {
            radius: 2,
            jumps: 2,
            falloff: 0.5,
            healOnly: true,
            splitCount: 1,
          },
        },
      },
    ),
    0,
    0,
    2,
  );
  const hurt = createUnit("a", unitStats(), 0, 1, 2, 0.5);
  const gem = crystalOf(0, 2, 2, 0.5);
  const result = resolveHeal(
    gameState([shaman, hurt, gem]),
    shaman.id,
    hurt.id,
  );
  deepEqual(
    result.hits.map((h) => h.unitId),
    [hurt.id],
  );
});

test("resolveHeal: a linking heal on an ally at full health links to it and staples its ubercharge on it, credited to the medic - healing nothing", () => {
  const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0, 0.5);
  const ally = createUnit("a", unitStats({ power: 300 }), 0, 1, 0);
  const state = gameState([medic, ally]);
  const result = resolveHeal(state, medic.id, ally.id);
  equal(result.link, ally.id);
  deepEqual(result.hits, []);
  equal(result.bindingHeal, 0, "the hurt medic binds nothing");
  deepEqual(result.attached, [
    { unitId: ally.id, spec: ubercharge, sourceUnitId: medic.id },
  ]);
  deepEqual(result.consumed, []);
  deepEqual(result.events, [
    { type: "link", unitId: medic.id, targetId: ally.id },
    { type: "buffAttached", unitId: ally.id, buffName: "tf2-ubercharge" },
  ]);

  applyHealResult(state, result);
  equal(medic.linkedTo, ally.id);
  equal(effectiveStat(state, ally, "power"), 450);
});

test("resolveHeal: a linking healer's heal on a hurt ally is an ordinary heal, with no link", () => {
  const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  const ally = createUnit("a", unitStats(), 0, 1, 0, 0.5);
  const result = resolveHeal(gameState([medic, ally]), medic.id, ally.id);
  equal(result.link, null);
  equal(result.hits[0].amount, 400);
  deepEqual(result.attached, []);
});

test("resolveHeal: linking to another ally lets go of the first, taking back the medic's ubercharge - not another medic's", () => {
  const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  const first = createUnit("a", unitStats(), 0, 1, 0);
  const second = createUnit("b", unitStats(), 0, 0, 1);
  attachBuff(first, ubercharge, 99); // another medic's, ahead of this one's
  link(medic, first);
  const state = gameState([medic, first, second]);
  const result = resolveHeal(state, medic.id, second.id);
  deepEqual(result.consumed, [
    { unitId: first.id, buffName: "tf2-ubercharge", sourceUnitId: medic.id },
  ]);
  deepEqual(
    result.events.map((e) => e.type),
    ["buffConsumed", "unlink", "link", "buffAttached"],
  );

  applyHealResult(state, result);
  equal(medic.linkedTo, second.id);
  deepEqual(
    first.buffs.map((b) => b.sourceUnitId),
    [99],
  );
  deepEqual(
    second.buffs.map((b) => b.sourceUnitId),
    [medic.id],
  );
});

test("resolveHeal: a link whose ally was killed outright has nothing to take back", () => {
  const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  const ally = createUnit("a", unitStats(), 0, 1, 0);
  medic.linkedTo = 999; // no longer on the board
  const result = resolveHeal(gameState([medic, ally]), medic.id, ally.id);
  deepEqual(result.consumed, []);
  deepEqual(
    result.events.map((e) => e.type),
    ["link", "buffAttached"],
  );
});

test("resolveHeal: a link with nothing to give is made on any ally, hurt or not - and offered", () => {
  const medic = createUnit(
    "m",
    medicStats({}, { linkedFullHealthAttach: null }),
    0,
    0,
    0,
  );
  const hurt = createUnit("a", unitStats(), 0, 1, 0, 0.5);
  const state = gameState([medic, hurt]);
  const result = resolveHeal(state, medic.id, hurt.id);
  equal(result.link, hurt.id);
  deepEqual(result.attached, []);
  deepEqual(computeHealTargets(state, medic), [hurt]);
});

test("resolveHeal: an <Ongoing> without Heal doesn't link", () => {
  const healer = createUnit("h", medicStats({ heal: false }), 0, 0, 0);
  const ally = createUnit("a", unitStats(), 0, 1, 0);
  equal(resolveHeal(gameState([healer, ally]), healer.id, ally.id).link, null);
});

test("computeHealTargets: the medic isn't offered the ally it's linked to while it's at full health, but is once it's hurt; AllowFullHealthLinkedTarget, or a heal that could restore nothing, decide otherwise", () => {
  const ally = createUnit("a", unitStats(), 0, 1, 0);
  const targets = (medic: Unit) =>
    computeHealTargets(gameState([medic, ally]), medic).length;

  const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  link(medic, ally);
  equal(targets(medic), 0);
  ally.hp = 500;
  equal(targets(medic), 1, "hurt: it heals it");

  // A healer that restores nothing can't aim at its hurt linked ally.
  const idle = createUnit("i", medicStats(), 0, 0, 0);
  idle.stats = { ...idle.stats, roleBonus: 0 };
  idle.linkedTo = ally.id;
  equal(targets(idle), 0);

  // With AllowFullHealthLinkedTarget it may link to the same ally again.
  ally.hp = ally.maxHp;
  const free = createUnit(
    "f",
    medicStats({}, { allowFullHealthLinkedTarget: true }),
    0,
    0,
    0,
  );
  free.linkedTo = ally.id;
  equal(targets(free), 1);
});

test("endBrokenLinks: a link holds within its range and ends beyond it, taking the ubercharge back", () => {
  const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  const ally = createUnit("a", unitStats(), 0, 3, 0);
  link(medic, ally);
  const state = gameState([medic, ally]);
  deepEqual(endBrokenLinks(state, check()), [], "3 squares: within range");
  equal(medic.linkedTo, ally.id);

  ally.x = 4;
  deepEqual(endBrokenLinks(state, check()), [
    { type: "buffConsumed", unitId: ally.id, buffName: "tf2-ubercharge" },
    { type: "unlink", unitId: medic.id, targetId: ally.id },
  ]);
  equal(medic.linkedTo, null);
  deepEqual(ally.buffs, []);
  equal(effectiveStat(state, ally, "power"), 300);
});

test("endBrokenLinks: the ally or the medic being knocked out ends it", () => {
  for (const down of ["ally", "medic"] as const) {
    const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
    const ally = createUnit("a", unitStats(), 0, 1, 0);
    link(medic, ally);
    (down === "ally" ? ally : medic).knockedOut = true;
    endBrokenLinks(gameState([medic, ally]), check());
    equal(medic.linkedTo, null, down);
  }
});

test("endBrokenLinks: a medic or ally the action took off the board for good (check.gone) still ends it, and the ubercharge comes off", () => {
  // The medic stomped: its ally, still on the board, loses the ubercharge.
  const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  const ally = createUnit("a", unitStats(), 0, 1, 0);
  link(medic, ally);
  medic.knockedOut = true;
  const events = endBrokenLinks(gameState([ally]), check({ gone: [medic] }));
  equal(medic.linkedTo, null);
  deepEqual(ally.buffs, []);
  deepEqual(events.at(-1), {
    type: "unlink",
    unitId: medic.id,
    targetId: ally.id,
  });

  // The ally stomped: the medic, still standing, is free again.
  const medic2 = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  const ally2 = createUnit("a", unitStats(), 0, 1, 0);
  link(medic2, ally2);
  ally2.knockedOut = true;
  endBrokenLinks(gameState([medic2]), check({ gone: [ally2] }));
  equal(medic2.linkedTo, null);

  // Without it, a linker no longer on the board is never looked at.
  const medic3 = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  const ally3 = createUnit("a", unitStats(), 0, 1, 0);
  link(medic3, ally3);
  medic3.knockedOut = true;
  endBrokenLinks(gameState([ally3]), check());
  equal(medic3.linkedTo, ally3.id);
  equal(ally3.buffs.length, 1);
});

test("endBrokenLinks: the medic moving keeps it; a linker that stops on a move loses it", () => {
  for (const [stopOnMove, kept] of [
    [false, true],
    [true, false],
  ] as const) {
    const medic = createUnit("tf2a-medic", medicStats({ stopOnMove }), 0, 0, 0);
    const ally = createUnit("a", unitStats(), 0, 1, 0);
    link(medic, ally);
    endBrokenLinks(
      gameState([medic, ally]),
      check({ actorId: medic.id, kind: "move" }),
    );
    equal(medic.linkedTo !== null, kept, `stopOnMove ${stopOnMove}`);
  }
});

test("endBrokenLinks: the medic attacking or healing anyone else ends it; healing its own ally, anyone else acting, or acting some other way doesn't", () => {
  const OTHER = 77;
  const cases: [
    Parameters<typeof ongoingSpec>[0],
    LinkCheck["kind"],
    "ally" | "other",
    boolean,
  ][] = [
    [{}, "attack", "other", false],
    [{}, "heal", "other", false],
    [{}, "heal", "ally", true],
    [{}, "other", "other", true],
    [{ stopOnAttack: false }, "attack", "other", true],
    [{ dontStopOnLinkTarget: false }, "heal", "ally", false],
  ];
  for (const [ongoing, kind, at, kept] of cases) {
    const medic = createUnit("tf2a-medic", medicStats(ongoing), 0, 0, 0);
    const ally = createUnit("a", unitStats(), 0, 1, 0);
    link(medic, ally);
    endBrokenLinks(
      gameState([medic, ally]),
      check({
        actorId: medic.id,
        kind,
        targetId: at === "ally" ? ally.id : OTHER,
      }),
    );
    equal(medic.linkedTo !== null, kept, JSON.stringify([ongoing, kind, at]));
  }

  // Someone else attacking leaves it be.
  const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  const ally = createUnit("a", unitStats(), 0, 1, 0);
  link(medic, ally);
  endBrokenLinks(
    gameState([medic, ally]),
    check({ actorId: ally.id, kind: "attack", targetId: OTHER }),
  );
  equal(medic.linkedTo, ally.id);
});

test("endBrokenLinks: the heal that made the link never ends it, even for a linker that stops on healing its own ally", () => {
  const medic = createUnit(
    "m",
    medicStats({ dontStopOnLinkTarget: false }),
    0,
    0,
    0,
  );
  const ally = createUnit("a", unitStats(), 0, 1, 0);
  link(medic, ally);
  const made: GameEvent[] = [
    { type: "link", unitId: medic.id, targetId: ally.id },
  ];
  endBrokenLinks(
    gameState([medic, ally]),
    check({ actorId: medic.id, kind: "heal", targetId: ally.id, events: made }),
  );
  equal(medic.linkedTo, ally.id);
});

test("endBrokenLinks: the medic taking damage ends it - not its ally taking damage, nor a linker that doesn't stop on damage", () => {
  const damage = (unitId: number): GameEvent => ({
    type: "damage",
    unitId,
    amount: 100,
    hpBefore: 1000,
    hpAfter: 900,
  });
  for (const [stopOnDamage, who, kept] of [
    [true, "medic", false],
    [true, "ally", true],
    [false, "medic", true],
  ] as const) {
    const medic = createUnit(
      "tf2a-medic",
      medicStats({ stopOnDamage }),
      0,
      0,
      0,
    );
    const ally = createUnit("a", unitStats(), 0, 1, 0);
    link(medic, ally);
    endBrokenLinks(
      gameState([medic, ally]),
      check({ events: [damage(who === "medic" ? medic.id : ally.id)] }),
    );
    equal(medic.linkedTo !== null, kept, `${stopOnDamage} ${who}`);
  }
});

test("endBrokenLinks: an ally that no longer carries the medic's ubercharge ends it - and a link with nothing to give ends at once", () => {
  const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  const ally = createUnit("a", unitStats(), 0, 1, 0);
  medic.linkedTo = ally.id;
  attachBuff(ally, ubercharge, 99); // another medic's doesn't count
  const state = gameState([medic, ally]);
  deepEqual(endBrokenLinks(state, check()), [
    { type: "unlink", unitId: medic.id, targetId: ally.id },
  ]);
  equal(ally.buffs.length, 1, "the other medic's stays");

  const giver = createUnit(
    "g",
    medicStats({}, { linkedFullHealthAttach: null }),
    0,
    0,
    0,
  );
  giver.linkedTo = ally.id;
  endBrokenLinks(gameState([giver, ally]), check());
  equal(giver.linkedTo, null);
});

test("endBrokenLinks: a link whose ally was killed outright is left dangling, as in the original", () => {
  const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  medic.linkedTo = 999;
  deepEqual(endBrokenLinks(gameState([medic]), check()), []);
  equal(medic.linkedTo, 999);
});

// --- the max HP gear gives (MaxHitpoints) -----------------------------------

/** A 1000 HP unit of player 0 in armor (1100 max), at `hp` - its type's full 1000 unless given. */
function armored(x: number, y: number, hp = 1000): Unit {
  const unit = createUnit("armored", unitStats({ hitpoints: 1000 }), 0, x, y);
  attachBuff(unit, armorSpec(), unit.id);
  unit.hp = hp;
  unit.knockedOut = hp <= 0;
  return unit;
}

test("computeHealTargets / resolveHeal: an ally at its type's Hitpoints is still hurt under the max its gear gives, and heals up to it", () => {
  const healer = createUnit("h", healerStats(), 0, 0, 0);
  const ally = armored(1, 0);
  const state = gameState([healer, ally]);
  deepEqual(
    computeHealTargets(state, healer).map((u) => u.id),
    [ally.id],
  );
  equal(resolveHeal(state, healer.id, ally.id).hits[0].hpAfter, 1100);
});

test("computeHealTargets: the medic's linked ally at its type's Hitpoints is still hurt under its gear's max, so it's offered", () => {
  const medic = createUnit("tf2a-medic", medicStats(), 0, 0, 0);
  const ally = armored(1, 0);
  link(medic, ally);
  equal(computeHealTargets(gameState([medic, ally]), medic).length, 1);
});

test("resolveHeal: a chain link at its type's Hitpoints but under its gear's max is hurt - ranked over a nearer full one, and kept at the chain's end", () => {
  const healer = shaman(0, 0);
  const target = createUnit("t", unitStats(), 0, 1, 0, 0.5);
  const full = createUnit("full", unitStats(), 0, 2, 0);
  const geared = armored(1, 2);
  const state = gameState([healer, target, full, geared]);
  deepEqual(healedIds(resolveHeal(state, healer.id, target.id)), [
    [target.id, 400, false],
    [geared.id, 100, false],
  ]);
});

test("resolveHeal: a binding heal fills its healer up to the max its gear gives", () => {
  const paladin = createUnit(
    "pal",
    healerStats({ bindingHeal: 0.5 }, { hitpoints: 1000 }),
    0,
    0,
    0,
  );
  attachBuff(paladin, armorSpec(), paladin.id);
  const ally = createUnit("a", unitStats(), 0, 1, 0, 0.1);
  equal(
    resolveHeal(gameState([paladin, ally]), paladin.id, ally.id).bindingHeal,
    100,
  );
});

test("resolveHeal: a revive is capped at the max HP the body's gear gives", () => {
  // 600 x 2 = 1200, all of it at a revive fraction of 1.
  const healer = createUnit(
    "h",
    healerStats({ reviveFraction: 1 }, { power: 600 }),
    0,
    0,
    0,
  );
  const body = armored(1, 0, 0);
  equal(
    resolveHeal(gameState([healer, body]), healer.id, body.id).hits[0].hpAfter,
    1100,
  );
});

test("resolveItemHeal: heals and revives up to the max HP the target's gear gives", () => {
  const hurt = armored(1, 1, 600);
  equal(
    resolveItemHeal(gameState([hurt]), hurt.id, 1000, 0).hits[0].hpAfter,
    1100,
  );
  const body = armored(1, 1, 0);
  equal(
    resolveItemHeal(gameState([body]), body.id, 2000, 1).hits[0].hpAfter,
    1100,
  );
});

// --- CanCleanse: the Taoist's heal -----------------------------------------

const weakenBuff = buffSpec({ name: "weakenBuff", consume: "onPowerAction" });
/** The Shaolin Monk's: max HP x0.75. */
const monkDebuff = buffSpec({
  name: "monkDebuff",
  effects: [
    { kind: "modifyStat", stat: "maxHitpoints", mode: "multiply", value: 0.75 },
  ],
});

test("CanCleanse: an ally at full health with an enemy's debuff is worth healing, by a Taoist only, and loses it - not its own buffs or gear", () => {
  const scroll = buffSpec({ name: "scroll", consume: "onPowerAction" });
  const scene = (canCleanse: boolean, debuffed = true) => {
    const healer = createUnit("h", healerStats({ canCleanse }), 0, 0, 0);
    attachBuff(healer, scroll, healer.id);
    const ally = createUnit("a", unitStats(), 0, 1, 0);
    attachBuff(ally, scroll, ally.id);
    attachBuff(ally, armorSpec({ gear: true }), ally.id);
    ally.hp = 1100;
    if (debuffed) attachBuff(ally, weakenBuff, 99, true);
    return { healer, ally, state: gameState([healer, ally]) };
  };

  const { healer, ally, state } = scene(true);
  deepEqual(computeHealTargets(state, healer), [ally]);
  const result = resolveHeal(state, healer.id, ally.id);
  equal(result.hits[0].amount, 0);
  deepEqual(result.events, [
    { type: "buffConsumed", unitId: ally.id, buffName: "weakenBuff" },
  ]);
  equal(ally.buffs.length, 3, "resolving changes nothing");
  applyHealResult(state, result);
  deepEqual(
    ally.buffs.map((b) => b.spec.name),
    ["scroll", "armor"],
  );
  equal(healer.buffs.length, 1, "no HP restored, so its scroll isn't spent");
  deepEqual(computeHealTargets(state, healer), [], "nothing left to do");

  const other = scene(false);
  deepEqual(computeHealTargets(other.state, other.healer), []);
  const clean = scene(true, false);
  deepEqual(computeHealTargets(clean.state, clean.healer), []);
});

test("CanCleanse: the debuffs go before the HP comes back, up to the max HP they were lowering", () => {
  const heal = (canCleanse: boolean) => {
    const healer = createUnit("h", healerStats({ canCleanse }), 0, 0, 0);
    const ally = createUnit("a", unitStats(), 0, 1, 0);
    attachBuff(ally, monkDebuff, 99, true);
    ally.hp = 700;
    const state = gameState([healer, ally]);
    applyHealResult(state, resolveHeal(state, healer.id, ally.id));
    return [ally.hp, ally.buffs.length];
  };
  deepEqual(heal(true), [1000, 0]);
  deepEqual(heal(false), [750, 1]);
});

test("CanCleanse: a revive clears the body's debuffs too", () => {
  const healer = createUnit(
    "h",
    healerStats({ canCleanse: true, reviveFraction: 0.25 }),
    0,
    0,
    0,
  );
  const body = createUnit("a", unitStats(), 0, 1, 0);
  body.hp = 0;
  body.knockedOut = true;
  attachBuff(body, monkDebuff, 99, true);
  const state = gameState([healer, body]);
  applyHealResult(state, resolveHeal(state, healer.id, body.id));
  deepEqual([body.knockedOut, body.hp, body.buffs], [false, 100, []]);
});
