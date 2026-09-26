import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";

import { stompAt } from "../stomp.js";
import { cloneState } from "../state.js";
import { createUnit, unitStats, gameState } from "./fixtures.js";

test("stompAt: takes the knocked-out unit on the tile off the board and counts it", () => {
  const body = createUnit("body", unitStats(), 1, 2, 2);
  body.knockedOut = true;
  const other = createUnit("other", unitStats(), 1, 3, 2);
  const state = gameState([body, other], { koCount: 1 });

  deepEqual(stompAt(state, 2, 2), [body]);
  deepEqual(state.units, [other]);
  equal(state.stompCount, 1);
  equal(state.koCount, 1, "still a KO - just a permanent one now");
});

test("stompAt: any team's body - an ally's own fallen get stomped too", () => {
  const body = createUnit("body", unitStats(), 0, 1, 1);
  body.knockedOut = true;
  const state = gameState([body]);
  deepEqual(stompAt(state, 1, 1), [body]);
  equal(state.units.length, 0);
});

test("stompAt: nothing knocked out on the tile - no change", () => {
  const standing = createUnit("standing", unitStats(), 1, 2, 2);
  const body = createUnit("body", unitStats(), 1, 4, 4);
  body.knockedOut = true;
  const state = gameState([standing, body]);

  deepEqual(stompAt(state, 2, 2), []);
  deepEqual(stompAt(state, 0, 0), []);
  equal(state.units.length, 2);
  equal(state.stompCount, 0);
});

test("cloneState: carries stompCount", () => {
  equal(cloneState(gameState([], { stompCount: 3 })).stompCount, 3);
});
