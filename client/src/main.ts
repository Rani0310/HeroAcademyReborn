import { DomUI } from "./dom-ui.js";
import { startGame } from "./bootstrap.js";
import { GameController } from "./game-controller.js";

/**
 * Entry point for the unit/heal sandboxes (sandbox.html, heal-sandbox.html),
 * which call it as they load. The app's own board starts through
 * board-screen.ts. `start` starts the page's board.
 */
export async function main(
  start: () => Promise<unknown> = () => startGame(GameController),
): Promise<void> {
  try {
    await start();
  } catch (error) {
    console.error(error);
    // Shown in the dialog box every board page has - a failed load would
    // otherwise be a blank screen with the reason only in the console.
    new DomUI().showDialog(
      `Failed to load: ${(error as Error).message}`,
      { vAlign: "Center", background: null, tapToClose: true },
      () => {},
    );
  }
}
