// index.html's entry point: starts the app (app.ts) with the real game
// behind its board screens. The game's code - bootstrap.ts, GameController
// and everything they pull in - is only fetched the first time a board
// opens; the menus don't need it.
import { startApp } from "./app.js";
import type { GameOptions, RunningGame } from "./bootstrap.js";
import type { ScreenStack } from "./screen-stack.js";

/** Starts the app, as index.html loads. `start` is app.ts's startApp. */
export function appMain(start = startApp): ScreenStack {
  return start(startBoard);
}

/** Starts a board screen's game, fetching the game's code first. */
export async function startBoard(options: GameOptions): Promise<RunningGame> {
  const [{ startGame }, { GameController }] = await Promise.all([
    import("./bootstrap.js"),
    import("./game-controller.js"),
  ]);
  return startGame(GameController, options);
}
