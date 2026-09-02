import {
  loadAuras,
  loadBuffs,
  loadDatabase,
  loadPremiumTileOverlays,
  loadPuppetPaths,
  loadSettings,
  loadPuzzle,
} from "./data-loader.js";
import { GameController } from "./game-controller.js";
import { DomUI, mustGetElement } from "./dom-ui.js";
import { PATHS, activePuzzleId } from "./config.js";

export async function main() {
  const ui = new DomUI();
  const canvas = mustGetElement("board") as HTMLCanvasElement;
  const challengeId = activePuzzleId();

  // database.xml carries both the unit stats and the buff definitions the
  // stats' <AttachProto> references point at, so buffs load first.
  const buffs = await loadBuffs(PATHS.database);
  const [database, puppetPaths, settings, auras, premiumTileOverlays, puzzle] =
    await Promise.all([
      loadDatabase(PATHS.database, buffs),
      loadPuppetPaths(PATHS.database),
      loadSettings(PATHS.settings),
      loadAuras(PATHS.settings),
      loadPremiumTileOverlays(PATHS.settings),
      loadPuzzle(PATHS.puzzle(challengeId)),
    ]);

  const game = new GameController(
    canvas,
    settings,
    database,
    puppetPaths,
    puzzle,
    ui,
    challengeId,
    auras,
    premiumTileOverlays,
  );

  canvas.addEventListener("click", (event) => {
    // The canvas is CSS-scaled to fit the window (see challenge.html's
    // #board-wrap) while its drawing-buffer resolution stays fixed at its
    // width/height attributes - a click's CSS pixel position has to be
    // rescaled into that fixed buffer space, not used as-is, whenever the
    // two differ (i.e. whenever the canvas isn't shown at its native size).
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (event.clientX - rect.left) * scaleX;
    const py = (event.clientY - rect.top) * scaleY;
    // A click on a filled dock slot goes to the hand; anything else is a
    // board click. Check the dock first - pixelToTile snaps out-of-board
    // clicks to the nearest tile, so it would otherwise swallow dock clicks.
    const handSlot = game.renderer.pixelToHandSlot(px, py);
    if (handSlot !== null) {
      game.handleHandClick(handSlot);
      return;
    }
    const tile = game.renderer.pixelToTile(px, py);
    game.handleTileClick(tile.x, tile.y);
  });

  ui.undoButton.addEventListener("click", () => game.undo());
  mustGetElement("btn-reset").addEventListener("click", () =>
    location.reload(),
  );

  await game.start();
  ui.log(`Challenge loaded: ${challengeId}. Select a unit to begin.`);

  // Idle animation plays continuously regardless of player input, so it
  // needs its own loop - state-driven redraws (move/attack/undo) still
  // happen immediately via GameController's own render() call, this just
  // keeps things animating in between.
  requestAnimationFrame(function loop(now) {
    game.render(now);
    requestAnimationFrame(loop);
  });
}

main().catch((error) => {
  console.error(error);
  mustGetElement("log").textContent = `Failed to load: ${error.message}`;
});
