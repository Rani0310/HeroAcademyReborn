import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";

import { roundToFive, createUnit, cloneState, noteAction } from "../state.js";
import { unitStats, gameState } from "./fixtures.js";

test("roundToFive: nearest multiple of 5", () => {
  equal(roundToFive(112), 110);
  equal(roundToFive(113), 115);
  equal(roundToFive(250), 250);
  equal(roundToFive(2), 0);
  equal(roundToFive(3), 5);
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
