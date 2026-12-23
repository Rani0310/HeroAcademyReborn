// index.html's entry point: starts the app (app.ts) with the real game
// behind its board screens. The game's code - bootstrap.ts, GameController
// and everything they pull in - is only fetched the first time a board
// opens; the menus don't need it.
import { startApp } from "./app.js";
import type { GameOptions, RunningGame } from "./bootstrap.js";
import type { ScreenStack } from "./screen-stack.js";

/** Starts the app, as index.html loads. `start` is app.ts's startApp. */
export function appMain(start = startApp): ScreenStack {
  blockCopying(document);
  return start(startBoard, pause);
}

/**
 * Keeps the art from being copied out of the page: no dragging an image
 * out of it, and no browser menu (a right click, or a long press on
 * Android) with its "Save image as". A text box keeps its menu, for
 * pasting into it. index.html's styles keep anything from being
 * highlighted, and iOS's long-press menu off.
 */
export function blockCopying(doc: Document): void {
  doc.addEventListener("dragstart", (event) => event.preventDefault());
  doc.addEventListener("contextmenu", (event) => {
    if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
  });
}

/** Waits `ms`, on the page's own clock. */
export function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Starts a board screen's game, fetching the game's code first. */
export async function startBoard(options: GameOptions): Promise<RunningGame> {
  const [{ startGame }, { GameController }] = await Promise.all([
    import("./bootstrap.js"),
    import("./game-controller.js"),
  ]);
  return startGame(GameController, options);
}
