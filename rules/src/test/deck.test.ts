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

test("returnTileToChest: the tile leaves the rack and joins the chest, with nothing drawn back", () => {
  const result = returnTileToChest(["a"], ["x", "y", "z"], 1);
  equal(result.returned, "y");
  deepEqual(result.hand, ["x", "z"]);
  deepEqual(result.deck, ["a", "y"]);
});

test("returnTileToChest: the returned tile can be drawn again when the turn ends", () => {
  const swapped = returnTileToChest([], ["x"], 0);
  deepEqual(swapped.hand, []);
  deepEqual(swapped.deck, ["x"]);
  // End of turn: the rack refills out of that same chest.
  const refilled = refillHand(swapped.deck, swapped.hand, 6, scripted(0));
  deepEqual(refilled.hand, ["x"]);
  deepEqual(refilled.deck, []);
});

test("returnTileToChest: an out-of-range index changes nothing", () => {
  for (const index of [-1, 1]) {
    const result = returnTileToChest(["a"], ["x"], index);
    equal(result.returned, null);
    deepEqual(result.hand, ["x"]);
    deepEqual(result.deck, ["a"]);
  }
});
