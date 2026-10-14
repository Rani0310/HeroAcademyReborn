import { test, beforeEach, afterEach, mock } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import { makeRng } from "@heroacademy/rules";
import type { Rack } from "@heroacademy/rules";
import { startDeckSandbox } from "../deck-sandbox.js";
import { GameController } from "../game-controller.js";
import type { GameOptions, RunningGame } from "../bootstrap.js";
import { setBody, setSearch } from "./test-utils.js";

/** deck-sandbox.html's controls and readouts. */
const PAGE = `
  <pre id="rack-readout"></pre>
  <pre id="chest-readout"></pre>
  <select id="swap-slot"></select>
  <button id="btn-deal"></button>
  <button id="btn-end-turn"></button>
  <input type="checkbox" id="chk-sleep" />
  <button id="btn-swap"></button>`;

/** Stands in for the game the rig drives: each call is logged, and the test sets what the rack and chest hold. */
class FakeGame {
  rack: Rack = [null, null, null, null, null, null];
  chest: string[] = [];
  flyingTiles = 0;
  tilesAsleep = false;
  calls: string[] = [];
  /** What the next deal leaves on the rack and in the chest. */
  dealt: { rack: Rack; chest: string[] } = { rack: this.rack, chest: [] };
  dealOpeningHand(): void {
    this.calls.push("deal");
    this.rack = [...this.dealt.rack];
    this.chest = [...this.dealt.chest];
  }
  endTurn(): void {
    this.calls.push("end turn");
  }
  swapHandTile(index: number): void {
    this.calls.push(`swap ${index}`);
  }
}

let game: FakeGame;
/** What the rig started the game with. */
let started: { Controller: unknown; options: GameOptions } | null;

/** Starts the rig on its page, with `game` standing in for the real one. */
async function startRig(): Promise<void> {
  await startDeckSandbox(async (Controller, options = {}) => {
    started = { Controller, options };
    return { game } as unknown as RunningGame;
  });
}

const text = (id: string) => document.getElementById(id)!.textContent;
const picker = () => document.getElementById("swap-slot") as HTMLSelectElement;
const click = (id: string) => document.getElementById(id)!.click();

beforeEach(() => {
  setBody(PAGE);
  setSearch("");
  game = new FakeGame();
  started = null;
  // The readout's refresh timer, which would otherwise keep running.
  mock.timers.enable({ apis: ["setInterval"] });
});
afterEach(() => {
  mock.timers.reset();
  setBody("");
  setSearch("");
});

/** The first few numbers out of a random source. */
const draws = (rng: () => number) => [rng(), rng(), rng()];

test("the rig starts the real game on its own bare puzzle, fielding the team and seed its address names", async () => {
  setSearch("civ=elves&seed=7");
  await startRig();
  equal(started!.Controller, GameController);
  equal(started!.options.puzzleId, "sandbox-deck");
  equal(started!.options.civName, "elves");
  deepEqual(draws(started!.options.rng!), draws(makeRng(7)));
});

test("the rig plays on the board its address names: the Barbed Crystals' sandbox", async () => {
  setSearch("civ=orcs&board=sandbox-crystals&seed=3");
  await startRig();
  equal(started!.options.puzzleId, "sandbox-crystals");
  equal(started!.options.civName, "orcs");
  deepEqual(draws(started!.options.rng!), draws(makeRng(3)));
});

test("with no team or seed named it plays the humans off seed 1, as it does for a seed that isn't a usable number", async () => {
  for (const search of ["", "seed=nonsense", "seed=0"]) {
    setSearch(search);
    await startRig();
    equal(started!.options.civName, "humans", search);
    deepEqual(draws(started!.options.rng!), draws(makeRng(1)), search);
  }
});

test("it opens with a deal, showing the rack slot by slot and the chest tallied, most numerous first", async () => {
  game.dealt = {
    rack: ["knight", "archer", null, "sword", "knight", null],
    chest: ["sword", "armor", "knight", "armor", "potion"],
  };
  await startRig();
  deepEqual(game.calls, ["deal"]);
  equal(
    text("rack-readout"),
    "4 on the rack\n1. knight\n2. archer\n3. -\n4. sword\n5. knight\n6. -",
  );
  equal(
    text("chest-readout"),
    "5 in the chest\narmor x2\nknight x1\npotion x1\nsword x1",
  );
});

test("an empty chest reads as empty, and tiles still in the air are counted", async () => {
  game.flyingTiles = 2;
  await startRig();
  equal(text("chest-readout"), "0 in the chest (2 in the air)\n(empty)");
});

test("the swap picker lists only the slots holding a tile, keeping its choice while that slot still holds one", async () => {
  game.dealt = {
    rack: ["knight", null, "sword", null, null, "orc"],
    chest: [],
  };
  await startRig();
  const options = () =>
    [...picker().options].map((o) => [o.value, o.textContent]);
  deepEqual(options(), [
    ["0", "1: knight"],
    ["2", "3: sword"],
    ["5", "6: orc"],
  ]);

  picker().value = "2";
  const first = picker().options[0];
  click("btn-end-turn"); // nothing changed on the rack
  equal(picker().options[0], first, "left as it was");
  equal(picker().value, "2");

  game.rack = ["knight", "potion", "sword", null, null, "orc"];
  click("btn-end-turn");
  deepEqual(options(), [
    ["0", "1: knight"],
    ["1", "2: potion"],
    ["2", "3: sword"],
    ["5", "6: orc"],
  ]);
  equal(picker().value, "2", "still the sword");

  game.rack = ["knight", "potion", null, null, null, "orc"];
  click("btn-end-turn");
  equal(picker().value, "0", "the sword is gone");
});

test("Deal, End turn and Swap drive the game and refresh the readout; Sleep puts the rack's tiles to sleep", async () => {
  game.dealt = { rack: ["knight", null, null, null, null, null], chest: [] };
  await startRig();

  game.dealt = { rack: ["orc", "orc", null, null, null, null], chest: [] };
  click("btn-deal");
  equal(text("rack-readout")!.split("\n")[0], "2 on the rack");

  game.rack = ["orc", null, null, null, null, null];
  click("btn-end-turn");
  equal(text("rack-readout")!.split("\n")[0], "1 on the rack");

  game.rack = [null, "orc", null, "orc", null, null];
  click("btn-end-turn");
  picker().value = "3";
  game.rack = [null, "orc", null, null, null, null];
  click("btn-swap");
  equal(text("rack-readout")!.split("\n")[0], "1 on the rack");
  deepEqual(game.calls, ["deal", "deal", "end turn", "end turn", "swap 3"]);

  const sleep = document.getElementById("chk-sleep") as HTMLInputElement;
  sleep.checked = true;
  sleep.dispatchEvent(new Event("change"));
  equal(game.tilesAsleep, true);
  sleep.checked = false;
  sleep.dispatchEvent(new Event("change"));
  equal(game.tilesAsleep, false);
});

test("the readout catches a swap it wasn't told about - a tile dragged into the door - within a quarter second", async () => {
  game.dealt = { rack: ["knight", "orc", null, null, null, null], chest: [] };
  await startRig();
  game.rack = ["knight", null, null, null, null, null];
  game.chest = ["orc"];
  mock.timers.tick(249);
  equal(text("rack-readout")!.split("\n")[0], "2 on the rack");
  mock.timers.tick(1);
  equal(text("rack-readout")!.split("\n")[0], "1 on the rack");
  equal(text("chest-readout"), "1 in the chest\norc x1");
});
