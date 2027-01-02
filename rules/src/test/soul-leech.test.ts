import { test } from "node:test";
import { equal, deepEqual, ok } from "node:assert/strict";

import { resolveAttack, applyAttackResult } from "../combat.js";
import { computeAttackTargets } from "../queries.js";
import { effectiveStat } from "../buffs.js";
import { cloneState } from "../state.js";
import { generateMoves, applyMove } from "../moves.js";
import {
  soulsGained,
  SOUL_LEECH_MAX_CONSUMES,
  SOUL_LEECH_MAX_HP,
  SOUL_LEECH_POWER,
} from "../soul-leech.js";
import {
  createUnit,
  unitStats,
  gameState,
  buffSpec,
  armorSpec,
  soulstoneSpec,
} from "./fixtures.js";

/** The shipped wraith's stats: 800 HP, 250 magic Power, melee, a third of the damage back as leech. */
const wraithStats = () =>
  unitStats({
    hitpoints: 800,
    power: 250,
    damageType: "Magic",
    soulLeech: true,
    attack: { leechPct: 0.333 },
  });

function body(player: number, x: number, y: number, stats = unitStats()) {
  const unit = createUnit("body", stats, player, x, y);
  unit.hp = 0;
  unit.knockedOut = true;
  return unit;
}

test("soul leech constants: the numbers FUN_00450d40 and FUN_0044d140 use", () => {
  equal(SOUL_LEECH_MAX_CONSUMES, 3);
  equal(SOUL_LEECH_MAX_HP, 100);
  equal(SOUL_LEECH_POWER, 50);
});

test("computeAttackTargets: a wraith can aim at any knocked-out body in range, either side's", () => {
  const wraith = createUnit("wraith", wraithStats(), 0, 4, 2);
  const enemy = createUnit("enemy", unitStats(), 1, 5, 2);
  const enemyBody = body(1, 3, 2);
  const allyBody = body(0, 4, 1);
  const crystalBody = body(1, 4, 3, unitStats({ victoryUnit: true }));
  const farBody = body(1, 6, 2);
  const state = gameState([
    wraith,
    enemy,
    enemyBody,
    allyBody,
    crystalBody,
    farBody,
  ]);

  // Standing enemies first, then the bodies - not a crystal's, not one out
  // of reach.
  deepEqual(computeAttackTargets(state, wraith), [enemy, enemyBody, allyBody]);
});

test("computeAttackTargets: a unit without <SoulLeech/> can't aim at a body", () => {
  const knight = createUnit("knight", unitStats(), 0, 4, 2);
  const state = gameState([knight, body(1, 3, 2), body(0, 4, 1)]);
  deepEqual(computeAttackTargets(state, knight), []);
});

test("resolveAttack: a wraith's attack on a body stomps it, gains 100 max HP and heals 100", () => {
  const wraith = createUnit("wraith", wraithStats(), 0, 4, 2);
  const fallen = body(1, 5, 2);
  const state = gameState([wraith, fallen]);
  const snapshot = JSON.stringify(state);

  const result = resolveAttack(state, wraith.id, fallen.id);
  equal(JSON.stringify(state), snapshot, "resolve stays pure");
  deepEqual(result.hits, [], "the body isn't hit");
  deepEqual(result.stomped, [fallen.id]);
  equal(result.soulsGained, 1);
  equal(result.leechHeal, 100, "at full HP, the heal fills the new 100");
  equal(result.attackerHpAfter, 900);
  deepEqual(result.events, [
    { type: "stomp", unitId: fallen.id },
    { type: "maxHp", unitId: wraith.id, before: 800, after: 900 },
    {
      type: "heal",
      unitId: wraith.id,
      amount: 100,
      hpBefore: 800,
      hpAfter: 900,
      source: "leech",
    },
  ]);
});

test("resolveAttack: a consume grows the max HP the wraith's gear gives, and heals up to it", () => {
  // 800 x 1.1 = 880 in armor, at full.
  const wraith = createUnit("wraith", wraithStats(), 0, 4, 2);
  wraith.buffs.push({ spec: armorSpec(), sourceUnitId: wraith.id });
  wraith.hp = 880;
  const fallen = body(1, 5, 2);
  const result = resolveAttack(
    gameState([wraith, fallen]),
    wraith.id,
    fallen.id,
  );
  equal(result.leechHeal, 100);
  equal(result.attackerHpAfter, 980);
  deepEqual(result.events[1], {
    type: "maxHp",
    unitId: wraith.id,
    before: 880,
    after: 980,
  });
});

test("applyAttackResult: a consume takes the body off the board and grows the wraith", () => {
  const wraith = createUnit("wraith", wraithStats(), 0, 4, 2);
  wraith.hp = 300;
  const fallen = body(0, 4, 3);
  const state = gameState([wraith, fallen], { koCount: 1 });

  deepEqual(
    applyAttackResult(state, resolveAttack(state, wraith.id, fallen.id)),
    [],
    "a stomped body didn't die of the hit",
  );
  deepEqual(state.units, [wraith]);
  equal(state.stompCount, 1);
  equal(state.koCount, 1);
  equal(wraith.soulsConsumed, 1);
  equal(wraith.maxHp, 900);
  equal(wraith.hp, 400, "a hurt wraith heals the 100 and no more");
  equal(effectiveStat(state, wraith, "power"), 300);
});

test("resolveAttack: past three consumes a wraith still stomps the body, for nothing", () => {
  const wraith = createUnit("wraith", wraithStats(), 0, 4, 2);
  wraith.soulsConsumed = 3;
  wraith.maxHp = 1100;
  wraith.hp = 1000;
  const fallen = body(1, 5, 2);
  const state = gameState([wraith, fallen]);

  const result = resolveAttack(state, wraith.id, fallen.id);
  deepEqual(result.stomped, [fallen.id]);
  equal(result.soulsGained, 0);
  equal(result.leechHeal, 0);
  applyAttackResult(state, result);
  deepEqual(state.units, [wraith]);
  equal(wraith.maxHp, 1100);
  equal(wraith.hp, 1000);
  equal(effectiveStat(state, wraith, "power"), 400);
});

test("soulsGained: capped at three in all, and nothing without <SoulLeech/>", () => {
  const wraith = createUnit("wraith", wraithStats(), 0, 0, 0);
  equal(soulsGained(wraith, 1), 1);
  wraith.soulsConsumed = 2;
  equal(soulsGained(wraith, 2), 1);
  wraith.soulsConsumed = 3;
  equal(soulsGained(wraith, 1), 0);
  equal(soulsGained(createUnit("knight", unitStats(), 0, 0, 0), 1), 0);
});

test("resolveAttack: the gain rides on the leech step - a <SoulLeech/> unit without leech gains nothing", () => {
  const wraith = createUnit(
    "wraith",
    unitStats({ soulLeech: true, attack: { leechPct: 0 } }),
    0,
    4,
    2,
  );
  const fallen = body(1, 5, 2);
  const state = gameState([wraith, fallen]);

  const result = resolveAttack(state, wraith.id, fallen.id);
  deepEqual(result.stomped, [fallen.id]);
  equal(result.soulsGained, 0);
});

test("resolveAttack: a Soulstone doesn't double what a wraith gains from a body", () => {
  const wraith = createUnit("wraith", wraithStats(), 0, 4, 2);
  wraith.buffs = [{ spec: soulstoneSpec, sourceUnitId: wraith.id }];
  wraith.hp = 400;
  const fallen = body(1, 5, 2);
  const state = gameState([wraith, fallen]);

  const result = resolveAttack(state, wraith.id, fallen.id);
  equal(result.soulsGained, 1);
  equal(result.leechHeal, 100);
});

test("resolveAttack: a wraith hitting a standing enemy leeches as usual and consumes nothing", () => {
  const wraith = createUnit("wraith", wraithStats(), 0, 4, 2);
  wraith.hp = 400;
  const enemy = createUnit("enemy", unitStats({ hitpoints: 800 }), 1, 5, 2);
  const state = gameState([wraith, enemy]);

  const result = resolveAttack(state, wraith.id, enemy.id);
  deepEqual(result.stomped, []);
  equal(result.soulsGained, 0);
  // 250 lands whole; a third back is 83, onto a multiple of 5.
  equal(result.hits[0].damage, 250);
  equal(result.leechHeal, 85);
  equal(
    result.events.some((e) => e.type === "maxHp"),
    false,
    "its max HP stays put",
  );
});

test("resolveAttack: a consume hits no unit, so the wraith keeps the buffs its next power-using action would spend", () => {
  const wraith = createUnit("wraith", wraithStats(), 0, 4, 2);
  wraith.buffs.push({
    spec: buffSpec({ name: "weakenBuff", consume: "onPowerAction" }),
    sourceUnitId: 99,
  });
  const fallen = body(1, 5, 2);
  const state = gameState([wraith, fallen]);

  const result = resolveAttack(state, wraith.id, fallen.id);
  deepEqual(result.consumed, []);
  applyAttackResult(state, result);
  equal(state.units.find((u) => u.id === wraith.id)!.buffs.length, 1);
});

test("effectiveStat: a consume's Power goes in before buffs multiply it", () => {
  const wraith = createUnit("wraith", wraithStats(), 0, 0, 0);
  wraith.soulsConsumed = 2;
  wraith.buffs.push({
    spec: buffSpec({
      effects: [
        { kind: "modifyStat", stat: "power", mode: "multiply", value: 0.5 },
      ],
    }),
    sourceUnitId: 99,
  });
  const state = gameState([wraith]);
  equal(effectiveStat(state, wraith, "power"), 175, "(250 + 100) x 0.5");
  equal(effectiveStat(state, wraith, "resist"), 0, "only Power grows");
});

test("cloneState: carries each unit's consume count", () => {
  const wraith = createUnit("wraith", wraithStats(), 0, 0, 0);
  wraith.soulsConsumed = 2;
  equal(cloneState(gameState([wraith])).units[0].soulsConsumed, 2);
});

test("generateMoves/applyMove: a consume is an ordinary 1-AP attack move", () => {
  const wraith = createUnit("wraith", wraithStats(), 0, 4, 2);
  const fallen = body(0, 3, 2);
  const state = gameState([wraith, fallen]);

  const move = {
    kind: "attack" as const,
    unitId: wraith.id,
    targetId: fallen.id,
  };
  ok(
    generateMoves(state).some(
      (m) => JSON.stringify(m) === JSON.stringify(move),
    ),
  );
  const next = applyMove(state, move);
  equal(next.ap, state.ap - 1);
  equal(next.units.length, 1);
  equal(next.units[0].maxHp, 900);
  equal(next.units[0].soulsConsumed, 1);
  equal(wraith.soulsConsumed, 0, "applyMove leaves the old state alone");
});
