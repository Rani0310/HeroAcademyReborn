import { test } from "node:test";
import { equal } from "node:assert/strict";

import { pickOne } from "../pick-one.js";

const SOUNDS = ["throw1", "throw2", "throw3"];
const roll = (value: number) => () => value;

test("pickOne: the random roll splits the list evenly, so every option can come up", () => {
  equal(pickOne(SOUNDS, roll(0)), "throw1");
  equal(pickOne(SOUNDS, roll(0.34)), "throw2");
  equal(pickOne(SOUNDS, roll(0.5)), "throw2");
  equal(pickOne(SOUNDS, roll(0.67)), "throw3");
  equal(pickOne(SOUNDS, roll(0.999)), "throw3");
});

test("pickOne: a roll of exactly 1 still lands on the last option", () => {
  equal(pickOne(SOUNDS, roll(1)), "throw3");
});

test("pickOne: a single option is always picked", () => {
  equal(pickOne(["Defeated"], roll(0.8)), "Defeated");
});
