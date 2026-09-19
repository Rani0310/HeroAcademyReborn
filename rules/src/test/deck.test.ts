import { test } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import { buildDeck, drawTile, refillHand, swapTile } from "../deck.js";
import type { Rng } from "../deck.js";

/** Hands back the given fractions in order, then keeps repeating the last. */
function scripted(...values: number[]): Rng {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)] as number;
}

test("buildDeck: expands a civ's tile allocation into a flat pile", () => {
  deepEqual(
    buildDeck([
      ["knight", 3],
      ["ninja", 1],
    ]),
    ["knight", "knight", "knight", "ninja"],
  );
});

test("buildDeck: a count below 1 contributes nothing", () => {
  deepEqual(
    buildDeck([
      ["knight", 0],
      ["ninja", -2],
      ["wizard", 1],
    ]),
    ["wizard"],
  );
});

test("drawTile: takes the tile the rng points at, leaving the rest in order", () => {
  const deck = ["a", "b", "c", "d"];
  const result = drawTile(deck, scripted(0.5)); // index 2
  equal(result.tile, "c");
  deepEqual(result.deck, ["a", "b", "d"]);
  deepEqual(deck, ["a", "b", "c", "d"]); // untouched
});

test("drawTile: an rng of almost 1 still lands inside the deck", () => {
  const result = drawTile(["a", "b"], scripted(0.999999));
  equal(result.tile, "b");
  deepEqual(result.deck, ["a"]);
});

test("drawTile: an empty deck draws nothing", () => {
  const result = drawTile([], scripted(0.5));
  equal(result.tile, null);
  deepEqual(result.deck, []);
});

test("refillHand: tops the hand back up to the rack's width", () => {
  const result = refillHand(["a", "b", "c"], ["x"], 3, scripted(0, 0));
  deepEqual(result.drawn, ["a", "b"]);
  deepEqual(result.hand, ["x", "a", "b"]);
  deepEqual(result.deck, ["c"]);
});

test("refillHand: stops early once the deck runs out", () => {
  const result = refillHand(["a"], [], 4, scripted(0));
  deepEqual(result.hand, ["a"]);
  deepEqual(result.deck, []);
});

test("refillHand: a full hand draws nothing", () => {
  const result = refillHand(["a"], ["x", "y"], 2, scripted(0));
  deepEqual(result.drawn, []);
  deepEqual(result.deck, ["a"]);
});

test("swapTile: the swapped tile goes back in and a replacement takes its slot", () => {
  // Deck ["a"] plus the returned "y" -> ["a", "y"]; rng 0 draws "a".
  const result = swapTile(["a"], ["x", "y", "z"], 1, scripted(0));
  equal(result.returned, "y");
  deepEqual(result.hand, ["x", "a", "z"]);
  deepEqual(result.drawn, ["a"]);
  deepEqual(result.deck, ["y"]);
});

test("swapTile: the tile just swapped away can come straight back", () => {
  const result = swapTile([], ["x"], 0, scripted(0));
  deepEqual(result.hand, ["x"]);
  deepEqual(result.deck, []);
});

test("swapTile: an out-of-range index changes nothing", () => {
  const before = { deck: ["a"], hand: ["x"] };
  for (const index of [-1, 1]) {
    const result = swapTile(before.deck, before.hand, index, scripted(0));
    equal(result.returned, null);
    deepEqual(result.hand, ["x"]);
    deepEqual(result.deck, ["a"]);
    deepEqual(result.drawn, []);
  }
});
