import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";

import {
  roundToFive,
  createUnit,
  continueUnitIds,
  cloneState,
  noteAction,
  maxHpGain,
  maxHpOf,
  applyStartingHealth,
} from "../state.js";
import { unitStats, gameState, buffSpec, armorSpec } from "./fixtures.js";

test("roundToFive: nearest multiple of 5", () => {
  equal(roundToFive(112), 110);
  equal(roundToFive(113), 115);
  equal(roundToFive(250), 250);
  equal(roundToFive(2), 0);
  equal(roundToFive(3), 5);
});

test("continueUnitIds: units made after it number past every one given - and never back below what's been made already", () => {
  const before = createUnit("u", unitStats(), 0, 0, 0).id;
  continueUnitIds([{ id: before + 50 }, { id: before + 20 }]);
  equal(createUnit("u", unitStats(), 0, 0, 0).id, before + 51);
  // Lower numbers don't wind the count back.
  continueUnitIds([{ id: 1 }]);
  equal(createUnit("u", unitStats(), 0, 0, 0).id, before + 52);
  continueUnitIds([]);
  equal(createUnit("u", unitStats(), 0, 0, 0).id, before + 53);
});

test("createUnit: a partial starting HP is truncated, then rounded to a multiple of 5", () => {
  const start = (hitpoints: number, fraction: number) =>
    createUnit("u", unitStats({ hitpoints }), 0, 0, 0, fraction).hp;
  equal(start(800, 1), 800);
  equal(start(800, 0.34), 270); // 272
  equal(start(800, 0.81), 650); // 648
  equal(start(650, 0.35), 225); // 227.49 -> 227
});

test("createUnit: a unit whose share rounds to 0 starts knocked out, and one that rounds to 5 stands", () => {
  const start = (hitpoints: number, fraction: number) => {
    const unit = createUnit("u", unitStats({ hitpoints }), 0, 0, 0, fraction);
    return { hp: unit.hp, knockedOut: unit.knockedOut };
  };
  deepEqual(start(800, 0), { hp: 0, knockedOut: true });
  deepEqual(start(800, 0.003), { hp: 0, knockedOut: true }); // 2.4 -> 2 -> 0
  deepEqual(start(800, 0.004), { hp: 5, knockedOut: false }); // 3.2 -> 3 -> 5
  deepEqual(start(800, 1), { hp: 800, knockedOut: false });
});

/** A unit of `hitpoints` carrying each of `specs`. */
const carrying = (
  hitpoints: number,
  ...specs: ReturnType<typeof buffSpec>[]
) => {
  const unit = createUnit("u", unitStats({ hitpoints }), 0, 0, 0);
  unit.buffs = specs.map((spec) => ({ spec, sourceUnitId: unit.id }));
  return unit;
};
const maxHpBy = (
  mode: "add" | "multiply",
  value: number,
  more: { mode: "add" | "multiply"; value: number }[] = [],
) =>
  buffSpec({
    effects: [{ mode, value }, ...more].map((e) => ({
      kind: "modifyStat" as const,
      stat: "maxHitpoints" as const,
      ...e,
    })),
  });

test("maxHpGain: a buff's MaxHitpoints effects on the type's own Hitpoints, in order, as a whole number", () => {
  const knight = carrying(1000);
  equal(maxHpGain(knight, armorSpec()), 100);
  equal(maxHpGain(knight, maxHpBy("add", 50)), 50); // the mana vial
  equal(maxHpGain(carrying(805), armorSpec()), 80); // 885.5, truncated
  equal(
    maxHpGain(knight, maxHpBy("add", 50, [{ mode: "multiply", value: 1.1 }])),
    155,
  );
  equal(maxHpGain(knight, maxHpBy("multiply", 0.75)), -250); // the Monk's debuff
  // Other stats' effects, or none, give nothing.
  equal(
    maxHpGain(
      knight,
      buffSpec({
        effects: [
          { kind: "modifyStat", stat: "defense", mode: "add", value: 20 },
        ],
      }),
    ),
    0,
  );
  equal(maxHpGain(knight, buffSpec({ effects: [{ kind: "combo" }] })), 0);
  // Off the type's Hitpoints, not a max HP the unit has grown to.
  knight.maxHp = 1300;
  equal(maxHpGain(knight, armorSpec()), 100);
});

test("maxHpOf: the unit's max HP plus each buff's gain or loss on its own - two x1.1s are 100 each, not 210 - rounded to 5", () => {
  equal(maxHpOf(carrying(1000)), 1000);
  equal(
    maxHpOf(carrying(1000, armorSpec(), armorSpec({ name: "resistHelm" }))),
    1200,
  );
  // A wraith grown to 1100 in armor: the armor's 100 is off its type's 1000.
  const grown = carrying(1000, armorSpec());
  grown.maxHp = 1100;
  equal(maxHpOf(grown), 1200);
  // 810 x 1.1 = 891: 81 on, then onto a multiple of 5.
  equal(maxHpOf(carrying(810, armorSpec())), 890);
  // A loss counts too: the Monk's x0.75 takes 250 off the knight's 1200 -
  // unless only gains are asked for, as the health bar does.
  const debuffed = carrying(
    1000,
    armorSpec(),
    armorSpec({ name: "resistHelm" }),
    maxHpBy("multiply", 0.75),
  );
  equal(maxHpOf(debuffed), 950);
  equal(maxHpOf(debuffed, true), 1200);
});

test("applyStartingHealth: the share is of the max HP with the unit's gear on", () => {
  const knight = carrying(1000, armorSpec(), armorSpec({ name: "resistHelm" }));
  knight.hp = 1200;
  applyStartingHealth(knight, 0.5);
  equal(knight.hp, 600);
  equal(knight.knockedOut, false);
  applyStartingHealth(knight, 0);
  deepEqual([knight.hp, knight.knockedOut], [0, true]);
});

test("applyStartingHealth: a fraction of 1 or more leaves the unit as it is", () => {
  const unit = carrying(1000);
  unit.hp = 300;
  applyStartingHealth(unit, 1);
  applyStartingHealth(unit, 1.5);
  deepEqual([unit.hp, unit.knockedOut], [300, false]);
});

test("createUnit: a unit starts with its type's full charges", () => {
  equal(createUnit("u", unitStats({ maxCharge: 1 }), 0, 0, 0).charge, 1);
  equal(createUnit("u", unitStats({ maxCharge: 3 }), 0, 0, 0).charge, 3);
  equal(createUnit("u", unitStats(), 0, 0, 0).charge, 0);
});

test("noteAction: a unit's attacks build a run, another unit's attack starts a new one, and anything else ends it", () => {
  const state = gameState([]);
  noteAction(state, 7);
  deepEqual(state.attackStreak, { unitId: 7, count: 1 });
  noteAction(state, 7);
  deepEqual(state.attackStreak, { unitId: 7, count: 2 });
  noteAction(state, 8);
  deepEqual(state.attackStreak, { unitId: 8, count: 1 });
  noteAction(state, null);
  equal(state.attackStreak, null);
});

test("cloneState: carries the attack run", () => {
  const run = { unitId: 3, count: 2 };
  deepEqual(cloneState(gameState([], { attackStreak: run })).attackStreak, run);
});
