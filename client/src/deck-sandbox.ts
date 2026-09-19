// Deck/hand test rig - see deck-sandbox.html.
//
// Exercises the tile chest end to end, per team, without any of the live-game
// interface existing yet: deal an opening rack out of a civ's deck, end turns
// to watch it refill, and swap tiles through the door (drag one into it, or
// use the buttons for a repeatable run). Every deal runs off a seeded random
// source, so a given seed always produces the same sequence and a suspicious
// result can be reproduced exactly.
//
// The mechanics themselves live where the real game will use them -
// @heroacademy/rules' deck.ts and GameController - so this page only drives
// them and prints what came out.

import { makeRng } from "@heroacademy/rules";
import { startGame } from "./bootstrap.js";
import { mustGetElement } from "./dom-ui.js";

/** The rig's own puzzle file: a bare board, no units, no starting tiles. */
const PUZZLE_ID = "sandbox-deck";

const params = new URLSearchParams(location.search);
const civName = params.get("civ") ?? "humans";
const seed = Number(params.get("seed") ?? "1") || 1;

const { game } = await startGame({
  puzzleId: PUZZLE_ID,
  civName,
  rng: makeRng(seed),
});

/** Tile-name counts, most numerous first - how a pile of 20-odd tiles reads at a glance. */
function tally(tiles: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const tile of tiles) counts.set(tile, (counts.get(tile) ?? 0) + 1);
  return (
    [...counts]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, n]) => `${name} x${n}`)
      .join("\n") || "(empty)"
  );
}

const rackEl = mustGetElement("rack-readout");
const chestEl = mustGetElement("chest-readout");
const slotPicker = mustGetElement("swap-slot") as HTMLSelectElement;

function refreshReadout(): void {
  const rack = game.rack;
  const chest = game.chest;
  rackEl.textContent = `${rack.length} on the rack\n${rack.length ? rack.map((t, i) => `${i + 1}. ${t}`).join("\n") : "(empty)"}`;
  const flying = game.flyingTiles;
  chestEl.textContent = `${chest.length} in the chest${flying ? ` (${flying} in the air)` : ""}\n${tally(chest)}`;
  // Only offer slots that actually hold a tile.
  const wanted = rack.length;
  if (slotPicker.options.length !== wanted) {
    slotPicker.replaceChildren(
      ...rack.map((tile, i) => new Option(`${i + 1}: ${tile}`, String(i))),
    );
  } else {
    rack.forEach((tile, i) => {
      const option = slotPicker.options[i];
      if (option) option.textContent = `${i + 1}: ${tile}`;
    });
  }
}

mustGetElement("btn-deal").addEventListener("click", () => {
  game.dealOpeningHand();
  refreshReadout();
});
mustGetElement("btn-end-turn").addEventListener("click", () => {
  game.endTurn();
  refreshReadout();
});
mustGetElement("btn-swap").addEventListener("click", () => {
  game.swapHandTile(Number(slotPicker.value));
  refreshReadout();
});

// A tile dragged into the door swaps through GameController directly, with
// no button involved, so the readout has to notice on its own.
setInterval(refreshReadout, 250);

game.dealOpeningHand();
refreshReadout();
