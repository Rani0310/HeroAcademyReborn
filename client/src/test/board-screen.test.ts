import { test, beforeEach, afterEach, mock } from "node:test";
import { equal, ok, deepEqual } from "node:assert/strict";

import { createBoardScreen } from "../board-screen.js";
import type { StartGame } from "../board-screen.js";
import type { GameOptions, RunningGame } from "../bootstrap.js";
import type { Route } from "../routes.js";
import { setBody } from "./test-utils.js";

// Shaped like index.html's #board-template.
const TEMPLATE = `
  <template id="board-template">
    <div class="screen board-screen">
      <canvas id="board" width="960" height="720"></canvas>
      <div id="dialog-overlay">
        <div id="dialog-box"><div id="dialog-text"></div></div>
      </div>
      <div id="ending-choices"></div>
      <template id="ending-choice-template"><button></button></template>
    </div>
  </template>`;

const template = () =>
  document.getElementById("board-template") as HTMLTemplateElement;

beforeEach(() => setBody(TEMPLATE));
afterEach(() => mock.restoreAll());

test("a board that loads: its game starts in the screen, and stops once it leaves the stack", async () => {
  const started: GameOptions[] = [];
  let stops = 0;
  let shows = 0;
  let hides = 0;
  let changes = 0;
  const start: StartGame = async (options) => {
    started.push(options);
    return {
      stop: () => stops++,
      shown: () => shows++,
      hidden: () => hides++,
      gamesChanged: () => changes++,
    } as unknown as RunningGame;
  };
  let leaves = 0;
  const replacedWith: Route[] = [];
  const screen = await createBoardScreen(
    template(),
    { puzzleId: "challenge082" },
    {
      leave: () => leaves++,
      replaceWith: (route) => replacedWith.push(route),
    },
    start,
  );

  equal(started.length, 1);
  equal(started[0].puzzleId, "challenge082");
  equal(started[0].screen!.element, screen.element);
  ok(screen.element.classList.contains("board-screen"));
  // Its game has the canvas inside it, not one on the page.
  ok(screen.element.querySelector("canvas#board"));
  equal(document.querySelector("canvas#board"), null);

  // All the way on screen, its game is told: a last turn plays back then.
  equal(shows, 0);
  screen.onShown!();
  equal(shows, 1);

  // Covered by another screen, or going, its game is told: the win/lose
  // theme stops then.
  equal(hides, 0);
  screen.onHide!();
  equal(hides, 1);

  // Told the player's games have changed, so is its game.
  screen.gamesChanged!();
  equal(changes, 1);

  started[0].screen!.leave();
  equal(leaves, 1);
  const next: Route = { screen: "board", pack: null, puzzle: "challenge083" };
  started[0].screen!.replaceWith(next);
  deepEqual(replacedWith, [next]);

  equal(stops, 0);
  screen.dispose!();
  equal(stops, 1);
});

test("a match's board: its game board and team are what its game starts with", async () => {
  const started: GameOptions[] = [];
  const screen = await createBoardScreen(
    template(),
    { matchBoard: 4, civName: "orcs" },
    { leave: () => {}, replaceWith: () => {} },
    async (options) => {
      started.push(options);
      return { stop: () => {} } as unknown as RunningGame;
    },
  );

  equal(started.length, 1);
  const { screen: inScreen, ...game } = started[0];
  deepEqual(game, { matchBoard: 4, civName: "orcs" });
  equal(inScreen!.element, screen.element);
});

test("a board that won't load: says why in its dialog box, and a tap there leaves", async () => {
  const errors: unknown[] = [];
  mock.method(console, "error", (error: unknown) => errors.push(error));
  const failure = new Error("Failed to fetch puzzle: 404 Not Found");
  let leaves = 0;
  const screen = await createBoardScreen(
    template(),
    { puzzleId: "challenge999" },
    { leave: () => leaves++, replaceWith: () => {} },
    async () => {
      throw failure;
    },
  );

  deepEqual(errors, [failure]);
  const overlay = screen.element.querySelector("#dialog-overlay")!;
  ok(overlay.classList.contains("visible"));
  equal(
    screen.element.querySelector("#dialog-text")!.textContent,
    "Failed to load: Failed to fetch puzzle: 404 Not Found",
  );
  equal(screen.dispose, undefined); // nothing started, so nothing to stop

  (overlay as HTMLElement).click();
  equal(leaves, 1);
});
