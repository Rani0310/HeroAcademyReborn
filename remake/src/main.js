// @ts-check
import { loadDatabase, loadSettings, loadPuzzle } from "./data-loader.js";
import { GameController } from "./game-controller.js";
import { DomUI, mustGetElement } from "./dom-ui.js";
import { PATHS, ACTIVE_PUZZLE } from "./config.js";

async function main() {
  const ui = new DomUI();
  const canvas = /** @type {HTMLCanvasElement} */ (mustGetElement("board"));

  const [database, settings, puzzle] = await Promise.all([
    loadDatabase(PATHS.database),
    loadSettings(PATHS.settings),
    loadPuzzle(PATHS.puzzle(ACTIVE_PUZZLE)),
  ]);

  const game = new GameController(canvas, settings, database, puzzle, ui, ACTIVE_PUZZLE);

  canvas.addEventListener("click", (event) => {
    const rect = canvas.getBoundingClientRect();
    const tile = game.renderer.pixelToTile(event.clientX - rect.left, event.clientY - rect.top);
    game.handleTileClick(tile.x, tile.y);
  });

  ui.undoButton.addEventListener("click", () => game.undo());
  mustGetElement("btn-reset").addEventListener("click", () => location.reload());

  game.start();
  ui.log(`Challenge loaded: ${ACTIVE_PUZZLE}. Select a unit to begin.`);
}

main().catch((error) => {
  console.error(error);
  mustGetElement("log").textContent = `Failed to load: ${error.message}`;
});
