import { test } from "node:test";
import { equal } from "node:assert/strict";

import { roundToFive, createUnit } from "../state.js";
import { unitStats } from "./fixtures.js";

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
  equal(start(800, 0), 1); // the original knocks this one out
});

test("createUnit: a unit starts with its type's full charges", () => {
  equal(createUnit("u", unitStats({ maxCharge: 1 }), 0, 0, 0).charge, 1);
  equal(createUnit("u", unitStats({ maxCharge: 3 }), 0, 0, 0).charge, 3);
  equal(createUnit("u", unitStats(), 0, 0, 0).charge, 0);
});
