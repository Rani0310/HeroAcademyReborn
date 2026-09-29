// index.html's entry point: starts the app (app.ts) with the real game
// behind its board screens. The game's code - bootstrap.ts, GameController
// and everything they pull in - is only fetched the first time a board
// opens; the menus don't need it.
import { startApp } from "./app.js";

startApp(async (options) => {
  const [{ startGame }, { GameController }] = await Promise.all([
    import("./bootstrap.js"),
    import("./game-controller.js"),
  ]);
  return startGame(GameController, options);
});
