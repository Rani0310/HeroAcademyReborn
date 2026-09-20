import { test } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import {
  buildDeck,
  drawTile,
  makeRng,
  refillHand,
  returnTileToChest,
} from "../deck.js";
import type { Rng } from "../deck.js";

/** Hands back the given fractions in order, then keeps repeating the last. */
function scripted(...values: number[]): Rng {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)] as number;
}

test("makeRng: the same seed replays the same sequence, a different one doesn't", () => {
  const first = Array.from({ length: 5 }, makeRng(42));
  deepEqual(Array.from({ length: 5 }, makeRng(42)), first);
  ok(Array.from({ length: 5 }, makeRng(43)).some((v, i) => v !== first[i]));
});

test("makeRng: stays inside [0, 1)", () => {
  const rng = makeRng(7);
  for (let i = 0; i < 500; i++) {
    const v = rng();
    ok(v >= 0 && v < 1, `${v} out of range`);
  }
});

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

test("refillHand: fills empty slots where they are, not by shifting", () => {
  // A tile was played out of the middle: that gap is what gets filled.
  const result = refillHand(["a", "b"], ["x", null, "z"], 3, scripted(0, 0));
  deepEqual(result.hand, ["x", "a", "z"]);
  deepEqual(result.drawn, [{ slot: 1, tile: "a" }]);
  deepEqual(result.deck, ["b"]);
});

test("refillHand: grows a short rack up to its full width", () => {
  const result = refillHand(["a", "b", "c"], ["x"], 3, scripted(0, 0));
  deepEqual(result.hand, ["x", "a", "b"]);
  deepEqual(
    result.drawn.map((d) => d.slot),
    [1, 2],
  );
  deepEqual(result.deck, ["c"]);
});

test("refillHand: stops early once the deck runs out, leaving slots empty", () => {
  const result = refillHand(["a"], [null, null], 2, scripted(0));
  deepEqual(result.hand, ["a", null]);
  deepEqual(result.deck, []);
});

test("refillHand: a full rack draws nothing", () => {
  const result = refillHand(["a"], ["x", "y"], 2, scripted(0));
  deepEqual(result.drawn, []);
  deepEqual(result.deck, ["a"]);
});

test("returnTileToChest: the slot empties in place and the tile joins the chest", () => {
  const result = returnTileToChest(["a"], ["x", "y", "z"], 1);
  equal(result.returned, "y");
  deepEqual(result.hand, ["x", null, "z"]);
  deepEqual(result.deck, ["a", "y"]);
});

test("returnTileToChest: the tile swapped away comes back into its own slot at turn end", () => {
  const swapped = returnTileToChest([], ["x", "y"], 0);
  deepEqual(swapped.hand, [null, "y"]);
  const refilled = refillHand(swapped.deck, swapped.hand, 2, scripted(0));
  deepEqual(refilled.hand, ["x", "y"]);
  deepEqual(refilled.deck, []);
});

test("returnTileToChest: an out-of-range or already-empty slot changes nothing", () => {
  for (const slot of [-1, 1, 5]) {
    const result = returnTileToChest(["a"], ["x", null], slot);
    equal(result.returned, null);
    deepEqual(result.hand, ["x", null]);
    deepEqual(result.deck, ["a"]);
  }
});
