import { test } from "node:test";
import { deepEqual, equal, notEqual } from "node:assert/strict";
import { applyMoveVerbose } from "../moves.js";
import { applyAreaCastResult, resolveAreaCast } from "../combat.js";
import type { AreaCastSpec } from "../combat.js";
import { growthOf, regrow, regrowthOf, sprout } from "../growth.js";
import type { Unit } from "../state.js";
import type { SproutSpec } from "../types.js";
import {
  armorSpec,
  buffSpec,
  createUnit,
  gameSettings,
  gameState,
  unitStats,
} from "./fixtures.js";

// The Wildwood's Second Growth, the remake's own team bonus, and the
// healing its Saplings, its Elder Oak and its items do.

const SAPLING: SproutSpec = {
  typeName: "sapling",
  stats: unitStats({
    name: "sapling",
    hitpoints: 300,
    moveRange: 0,
    regrowth: 100,
    notHealable: true,
    diesOnKnockOut: true,
    keepsPlayerInGame: false,
  }),
};
const SPORES = buffSpec({ name: "spores", sprouts: SAPLING });

const wild = (x: number, y: number, player = 0) =>
  createUnit("wild", unitStats({ sprouts: SAPLING }), player, x, y);
const plain = (x: number, y: number, player = 0) =>
  createUnit("plain", unitStats(), player, x, y);
const sapling = (x: number, y: number, player = 0) =>
  createUnit("sapling", SAPLING.stats, player, x, y);
const fallen = (unit: Unit, buffs: Unit["buffs"] = []): Unit => {
  unit.hp = 0;
  unit.knockedOut = true;
  unit.buffs.push(...buffs);
  return unit;
};
const hurt = (unit: Unit, hp: number): Unit => {
  unit.hp = hp;
  return unit;
};

test("second growth: a Wildwood unit left lying leaves a Sapling of its side on its square as its body goes", () => {
  const body = fallen(wild(3, 2));
  const { state, events } = applyMoveVerbose(gameState([body]), {
    kind: "endTurn",
  });
  equal(state.units.length, 1);
  const [grown] = state.units;
  equal(grown.typeName, "sapling");
  equal(grown.player, 0);
  deepEqual([grown.x, grown.y, grown.hp], [3, 2, 300]);
  notEqual(grown.id, body.id);
  deepEqual(events, [{ type: "sprout", unitId: grown.id, bodyId: body.id }]);
});

test("second growth: nothing comes up on the other side's turn end, under someone standing there, or from another team's body", () => {
  const theirs = gameState([fallen(wild(3, 2, 1))]);
  equal(
    applyMoveVerbose(theirs, { kind: "endTurn" }).state.units[0].typeName,
    "wild",
    "its own side's turn has to end first",
  );
  const under = gameState([fallen(wild(3, 2)), plain(3, 2)]);
  deepEqual(
    applyMoveVerbose(under, { kind: "endTurn" }).state.units.map(
      (u) => u.typeName,
    ),
    ["plain"],
  );
  const other = applyMoveVerbose(gameState([fallen(plain(3, 2))]), {
    kind: "endTurn",
  });
  deepEqual([other.state.units, other.events], [[], []]);
});

test("spores: whoever falls with them on grows a Sapling for the other side, a Wildwood unit too", () => {
  const spores = [{ spec: SPORES, sourceUnitId: 99 }];
  const theirs = fallen(plain(3, 2, 1), spores);
  deepEqual(growthOf(theirs), { spec: SAPLING, player: 0 });
  deepEqual(growthOf(fallen(wild(4, 2, 0), spores)), {
    spec: SAPLING,
    player: 1,
  });
  equal(growthOf(fallen(plain(3, 2))), null);
  const state = gameState([]);
  const [{ unit, bodyId }] = sprout(state, [theirs]);
  equal(unit.player, 0);
  equal(bodyId, theirs.id);
  deepEqual(state.units, [unit]);
});

test("regrowth: each Sapling beside a unit heals it 100 as its side's turn ends, corners included, up to its max", () => {
  const unit = hurt(plain(3, 2), 500);
  const state = gameState([
    unit,
    sapling(4, 2),
    sapling(4, 3),
    sapling(5, 2), // two squares off
    sapling(3, 1, 1), // the other side's
    fallen(sapling(2, 2)),
  ]);
  equal(regrowthOf(state, unit), 200);
  deepEqual(regrow(state, 0), [
    {
      type: "heal",
      unitId: unit.id,
      amount: 200,
      hpBefore: 500,
      hpAfter: 700,
      source: "regrowth",
    },
  ]);
  unit.hp = 950;
  equal(regrow(state, 0)[0].amount, 50);
  equal(unit.hp, 1000);
  deepEqual(regrow(state, 0), [], "nobody hurt, nothing to show");
});

test("regrowth: none for a body, the other side, a Sapling or a crystal, nor from a Sapling to itself", () => {
  const body = fallen(plain(3, 2));
  const enemy = hurt(plain(4, 3, 1), 500);
  const tree = hurt(sapling(4, 2), 100);
  const crystal = hurt(
    createUnit(
      "crystal",
      unitStats({ victoryUnit: true, notHealable: true }),
      0,
      5,
      2,
    ),
    100,
  );
  const state = gameState([body, enemy, tree, crystal]);
  deepEqual(regrow(state, 0), []);
  deepEqual([body.hp, enemy.hp, tree.hp, crystal.hp], [0, 500, 100, 100]);
  equal(regrowthOf(gameState([tree]), tree), 0);
});

test("regrowth: what a unit carries heals it too, up to the max HP its armor gives", () => {
  const unit = hurt(plain(3, 2), 1050);
  const cloak = armorSpec({ name: "cloak" });
  cloak.effects.push({
    kind: "modifyStat",
    stat: "regrowth",
    mode: "add",
    value: 100,
  });
  unit.buffs.push({ spec: cloak, sourceUnitId: unit.id });
  const state = gameState([unit]);
  equal(regrowthOf(state, unit), 100);
  regrow(state, 0);
  equal(unit.hp, 1100);
});

test("turn end: the healing comes before the bodies grow, so a new Sapling heals nobody until next time", () => {
  const unit = hurt(plain(3, 2), 500);
  const first = applyMoveVerbose(
    gameState([unit, fallen(wild(4, 2)), sapling(2, 2)]),
    { kind: "endTurn" },
  );
  deepEqual(
    first.events.map((e) => e.type),
    ["heal", "sprout"],
  );
  equal(first.state.units[0].hp, 600);
  const theirs = applyMoveVerbose(first.state, { kind: "endTurn" });
  equal(theirs.state.units[0].hp, 600, "nor on the other side's");
  const second = applyMoveVerbose(theirs.state, { kind: "endTurn" });
  equal(second.state.units[0].hp, 800);
});

test("turn end: an action on the last AP brings the growing with it, after its own events", () => {
  const mover = plain(0, 0);
  const state = gameState([mover, fallen(wild(4, 2))], {
    settings: gameSettings({ actionPointsPerTurn: 1 }),
  });
  const { events } = applyMoveVerbose(state, {
    kind: "move",
    unitId: mover.id,
    x: 1,
    y: 0,
  });
  deepEqual(
    events.map((e) => e.type),
    ["sprout"],
  );
});

const GROWTH: AreaCastSpec = {
  casterPlayer: 0,
  power: 200,
  damageType: "Magic",
  aoeRadius: 1,
  aoeUsesGridDistance: false,
  aoeFriendlyFire: false,
  knockback: 0,
  attachOnHit: [],
  sprouts: SAPLING,
};

test("wild growth: every body in the blast, either side's, and whoever it knocks out become the caster's Saplings", () => {
  const mine = fallen(plain(3, 2));
  const theirs = fallen(plain(4, 3, 1));
  const weak = hurt(plain(5, 2, 1), 150);
  const strong = plain(4, 1, 1);
  const ally = plain(4, 2);
  const outside = fallen(plain(7, 2, 1));
  const state = gameState([mine, theirs, weak, strong, ally, outside]);
  const result = resolveAreaCast(state, { x: 4, y: 2 }, GROWTH);
  deepEqual(result.stomped, [mine.id, theirs.id, weak.id]);
  deepEqual(
    result.sprouted.map((s) => [s.bodyId, s.unit.x, s.unit.y, s.unit.player]),
    [
      [mine.id, 3, 2, 0],
      [theirs.id, 4, 3, 0],
      [weak.id, 5, 2, 0],
    ],
  );
  deepEqual(
    result.events.filter((e) => e.type === "sprout"),
    result.sprouted.map((s) => ({
      type: "sprout",
      unitId: s.unit.id,
      bodyId: s.bodyId,
    })),
  );
  applyAreaCastResult(state, result);
  deepEqual(
    state.units.map((u) => u.typeName),
    ["plain", "plain", "plain", "sapling", "sapling", "sapling"],
  );
  equal(strong.hp, 800);
  equal(ally.hp, 1000);
  // The plan's own units aren't the board's.
  notEqual(state.units[3], result.sprouted[0].unit);
});

test("wild growth: a crystal stays, broken or not, and one whose type leaves no body leaves no Sapling", () => {
  const stats = unitStats({ victoryUnit: true });
  const broken = fallen(createUnit("crystal", stats, 1, 3, 2));
  const crystal = hurt(createUnit("crystal", stats, 1, 5, 2), 100);
  const ghost = hurt(
    createUnit("ghost", unitStats({ diesOnKnockOut: true }), 1, 4, 3),
    50,
  );
  const state = gameState([broken, crystal, ghost]);
  const result = resolveAreaCast(state, { x: 4, y: 2 }, GROWTH);
  deepEqual([result.stomped, result.sprouted], [[], []]);
  applyAreaCastResult(state, result);
  deepEqual(state.units, [broken, crystal]);
  equal(crystal.knockedOut, true);
});
