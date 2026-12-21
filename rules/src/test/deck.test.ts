import { test } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import {
  OPENING_RACK_SKIPPED,
  buildDeck,
  dealOpeningRack,
  drawTile,
  makeRng,
  refillHand,
  returnTileToChest,
  shuffleRack,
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

test("refillHand: a tile swapped away this turn doesn't come straight back out", () => {
  // Without the skip, the first tile left would be the sword.
  const result = refillHand(["sword", "knight"], [null], 1, scripted(0), [
    "sword",
  ]);
  deepEqual(result.hand, ["knight"]);
  deepEqual(result.deck, ["sword"]);
});

test("refillHand: only as many copies are skipped as went back", () => {
  // One knight went back: the other can come out, the swapped one can't.
  const result = refillHand(
    ["knight", "knight", "sword"],
    [null, null],
    2,
    scripted(0),
    ["knight"],
  );
  deepEqual(result.hand, ["knight", "sword"]);
  deepEqual(result.deck, ["knight"]);
});

test("refillHand: a swapped tile comes back out once nothing else is left", () => {
  const result = refillHand(["sword", "knight"], [null, null], 2, scripted(0), [
    "sword",
  ]);
  deepEqual(result.hand, ["knight", "sword"]);
  deepEqual(result.deck, []);
});

test("refillHand: swapped tiles the deck no longer holds skip nothing", () => {
  const result = refillHand(["sword"], [null], 1, scripted(0), ["potion"]);
  deepEqual(result.hand, ["sword"]);
});

test("returnTileToChest: the slot empties in place and the tile joins the chest", () => {
  const result = returnTileToChest(["a"], ["x", "y", "z"], 1);
  equal(result.returned, "y");
  deepEqual(result.hand, ["x", null, "z"]);
  deepEqual(result.deck, ["a", "y"]);
});

test("returnTileToChest: with nothing else in the chest, the tile swapped away comes back into its own slot at turn end", () => {
  const swapped = returnTileToChest([], ["x", "y"], 0);
  deepEqual(swapped.hand, [null, "y"]);
  const refilled = refillHand(swapped.deck, swapped.hand, 2, scripted(0), [
    swapped.returned as string,
  ]);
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

// --- the opening deal ------------------------------------------------------

/** The tiles of the test decks below that count as units; the rest are gear. */
const UNITS = new Set(["knight", "archer", "wizard", OPENING_RACK_SKIPPED]);
const isUnit = (tile: string): boolean => UNITS.has(tile);

/**
 * The rng for a deal of `draws` tiles, each the first it may take, with a
 * shuffle that moves nothing: almost 1 picks each slot itself. So a test
 * sees the rack as dealt, units first.
 */
function firstEachThenKeep(draws: number): Rng {
  return scripted(...Array.from({ length: draws }, () => 0), 0.999999);
}

test("dealOpeningRack: the forced draws take units only, dealt into the leftmost slots", () => {
  // Every draw takes the first matching tile left: gear heads the deck,
  // so a plain draw would take it first.
  const deck = [
    "sword",
    "potion",
    "knight",
    "armor",
    "archer",
    "wizard",
    "scroll",
  ];
  const result = dealOpeningRack(deck, 6, 3, isUnit, firstEachThenKeep(6));
  deepEqual(result.hand, [
    "knight",
    "archer",
    "wizard",
    "sword",
    "potion",
    "armor",
  ]);
  deepEqual(result.deck, ["scroll"]);
  deepEqual(
    result.drawn,
    result.hand.map((tile, slot) => ({ slot, tile })),
  );
  deepEqual(deck, [
    "sword",
    "potion",
    "knight",
    "armor",
    "archer",
    "wizard",
    "scroll",
  ]);
});

test("dealOpeningRack: each draw is a pick among the tiles it may take", () => {
  // 0.5 of the 3 units is the second; then 0.99 of what's left is the last.
  const deck = ["knight", "sword", "archer", "wizard", "potion"];
  // The shuffle's draw is 0.99 again: slot 1 swaps with itself.
  const result = dealOpeningRack(deck, 2, 1, isUnit, scripted(0.5, 0.99));
  deepEqual(result.hand, ["archer", "potion"]);
  deepEqual(result.deck, ["knight", "sword", "wizard"]);
});

test("dealOpeningRack: the free draws can take units too, so three is a floor", () => {
  const result = dealOpeningRack(
    ["knight", "archer", "wizard", "knight", "sword"],
    5,
    3,
    isUnit,
    firstEachThenKeep(5),
  );
  deepEqual(result.hand, ["knight", "archer", "wizard", "knight", "sword"]);
});

test("dealOpeningRack: a forced draw with no unit left is used up, and the next draw fills that slot", () => {
  const result = dealOpeningRack(
    ["sword", "knight", "potion"],
    3,
    3,
    isUnit,
    firstEachThenKeep(3),
  );
  deepEqual(result.hand, ["knight", "sword", "potion"]);
  deepEqual(result.deck, []);
});

test("dealOpeningRack: no forced units deals like a plain fill", () => {
  const result = dealOpeningRack(
    ["sword", "knight"],
    2,
    0,
    isUnit,
    firstEachThenKeep(2),
  );
  deepEqual(result.hand, ["sword", "knight"]);
});

test("dealOpeningRack: bamboo stays in the deck, even though it's a unit", () => {
  const result = dealOpeningRack(
    [OPENING_RACK_SKIPPED, "knight", OPENING_RACK_SKIPPED, "sword", "potion"],
    3,
    3,
    isUnit,
    firstEachThenKeep(3),
  );
  deepEqual(result.hand, ["knight", "sword", "potion"]);
  deepEqual(result.deck, [OPENING_RACK_SKIPPED, OPENING_RACK_SKIPPED]);
});

test("dealOpeningRack: bamboo comes out once a free draw has nothing else, but never as a forced unit", () => {
  const result = dealOpeningRack(
    [OPENING_RACK_SKIPPED, OPENING_RACK_SKIPPED, "sword"],
    3,
    1,
    isUnit,
    firstEachThenKeep(3),
  );
  // The forced draw finds no unit but bamboo and is used up; "sword" fills
  // slot 0; then only bamboo is left, so it's drawn.
  deepEqual(result.hand, ["sword", OPENING_RACK_SKIPPED, OPENING_RACK_SKIPPED]);
  deepEqual(result.deck, []);
});

test("dealOpeningRack: stops once the deck runs out, leaving slots empty", () => {
  const result = dealOpeningRack(
    ["knight"],
    3,
    3,
    isUnit,
    firstEachThenKeep(1),
  );
  deepEqual(result.hand, ["knight", null, null]);
  deepEqual(result.drawn, [{ slot: 0, tile: "knight" }]);
  deepEqual(result.deck, []);
});

test("dealOpeningRack: an rng of almost 1 still picks a tile it may take", () => {
  const result = dealOpeningRack(
    ["knight", "sword", "archer"],
    1,
    1,
    isUnit,
    scripted(0.999999),
  );
  deepEqual(result.hand, ["archer"]);
});

test("dealOpeningRack: shuffles the rack once dealt, and reports each tile's slot after it", () => {
  // Dealt knight, archer, wizard, sword, potion, armor; then a shuffle
  // drawing 0 each time, which moves the first slot's tile to the end.
  const result = dealOpeningRack(
    ["sword", "potion", "knight", "armor", "archer", "wizard"],
    6,
    3,
    isUnit,
    scripted(0),
  );
  deepEqual(result.hand, [
    "archer",
    "wizard",
    "sword",
    "potion",
    "armor",
    "knight",
  ]);
  deepEqual(
    result.drawn,
    result.hand.map((tile, slot) => ({ slot, tile })),
  );
  deepEqual(result.deck, []);
});

test("shuffleRack: from the last slot down, each swaps with a slot from the first up to itself", () => {
  const rack = ["a", "b", "c", "d"];
  // Slot 3 with slot 2 (0.5 of its 4 choices): a b d c. Slot 2 with
  // slot 0: d b a c. Slot 1 with itself.
  deepEqual(shuffleRack(rack, scripted(0.5, 0, 0.999999)), [
    "d",
    "b",
    "a",
    "c",
  ]);
  deepEqual(rack, ["a", "b", "c", "d"]);
});

test("shuffleRack: empty slots move too", () => {
  deepEqual(shuffleRack(["a", null], scripted(0)), [null, "a"]);
});

test("shuffleRack: an empty or one-slot rack draws nothing", () => {
  let draws = 0;
  const counting: Rng = () => {
    draws++;
    return 0;
  };
  deepEqual(shuffleRack([], counting), []);
  deepEqual(shuffleRack(["a"], counting), ["a"]);
  equal(draws, 0);
});

test("dealOpeningRack: three units every time, on a real-sized deck", () => {
  const humans = buildDeck([
    ["knight", 3],
    ["archer", 3],
    ["wizard", 3],
    ["sword", 6],
    ["potion", 6],
    ["armor", 7],
  ]);
  const unitSlots = new Set<number>();
  let gearInFirstThree = false;
  for (let seed = 0; seed < 200; seed++) {
    const { hand } = dealOpeningRack(humans, 6, 3, isUnit, makeRng(seed));
    ok(
      hand.filter((tile) => tile !== null && isUnit(tile)).length >= 3,
      `seed ${seed}`,
    );
    equal(hand.filter((tile) => tile === null).length, 0);
    hand.forEach((tile, slot) => {
      if (isUnit(tile as string)) unitSlots.add(slot);
      else if (slot < 3) gearInFirstThree = true;
    });
  }
  // Shuffled: units turn up in every slot, and gear in the first three.
  deepEqual([...unitSlots].sort(), [0, 1, 2, 3, 4, 5]);
  ok(gearInFirstThree);
});
