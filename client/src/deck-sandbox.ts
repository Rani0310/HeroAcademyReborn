// Deck/hand test rig - see deck-sandbox.html.
//
// Exercises the tile chest end to end, per team, without any of the live-game
// interface existing yet: deal an opening rack out of a civ's deck, end turns
// to watch it refill, and swap tiles through the door (drag one into it, or
// use the buttons for a repeatable run). Every deal runs off a seeded random
// source, so a given seed always produces the same sequence and a suspicious
// result can be reproduced exactly. The page can also put it on a board with
// something to try out over several turns - sandbox-crystals' Barbed
// Crystals, which grow their thorns back as a turn ends.
//
// The mechanics themselves live where the real game will use them -
// @heroacademy/rules' deck.ts and GameController - so this page only drives
// them and prints what came out. deck-sandbox.html calls startDeckSandbox()
// as it loads.

import { makeRng } from "@heroacademy/rules";
import { startGame } from "./bootstrap.js";
import { GameController } from "./game-controller.js";
import { mustGetElement } from "./dom-ui.js";

/** The rig's own puzzle file, unless the page names another: a bare board, no units, no starting tiles. */
const DEFAULT_PUZZLE_ID = "sandbox-deck";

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

/**
 * Starts the rig on its page: `?civ=` picks the team (humans by default),
 * `?seed=` the random source (1 by default), `?board=` the puzzle file it
 * plays on (DEFAULT_PUZZLE_ID by default). `start` is bootstrap.ts's
 * startGame.
 */
export async function startDeckSandbox(start = startGame): Promise<void> {
  const params = new URLSearchParams(location.search);
  const civName = params.get("civ") ?? "humans";
  const seed = Number(params.get("seed") ?? "1") || 1;
  const puzzleId = params.get("board") ?? DEFAULT_PUZZLE_ID;

  const { game } = await start(GameController, {
    puzzleId,
    civName,
    rng: makeRng(seed),
  });

  const rackEl = mustGetElement("rack-readout");
  const chestEl = mustGetElement("chest-readout");
  const slotPicker = mustGetElement("swap-slot") as HTMLSelectElement;

  function refreshReadout(): void {
    const rack = game.rack;
    const chest = game.chest;
    const held = rack.filter((tile) => tile !== null).length;
    rackEl.textContent = `${held} on the rack\n${rack
      .map((tile, i) => `${i + 1}. ${tile ?? "-"}`)
      .join("\n")}`;
    const flying = game.flyingTiles;
    chestEl.textContent = `${chest.length} in the chest${flying ? ` (${flying} in the air)` : ""}\n${tally(chest)}`;
    // Only slots holding a tile can be swapped.
    const options = rack
      .map((tile, i) => ({ tile, i }))
      .filter((slot) => slot.tile !== null)
      .map((slot) => `${slot.i + 1}: ${slot.tile}`);
    const current = slotPicker.value;
    if (options.join("|") !== slotPicker.dataset.shown) {
      slotPicker.dataset.shown = options.join("|");
      slotPicker.replaceChildren(
        ...rack.flatMap((tile, i) =>
          tile === null ? [] : [new Option(`${i + 1}: ${tile}`, String(i))],
        ),
      );
      if ([...slotPicker.options].some((o) => o.value === current)) {
        slotPicker.value = current;
      }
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
  const sleepBox = mustGetElement("chk-sleep") as HTMLInputElement;
  sleepBox.addEventListener("change", () => {
    game.tilesAsleep = sleepBox.checked;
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
}
