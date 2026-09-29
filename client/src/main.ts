import { DomUI } from "./dom-ui.js";
import { startGame } from "./bootstrap.js";
import { GameController } from "./game-controller.js";

/** Entry point for the unit/heal sandboxes. The app's own board starts through board-screen.ts. */
export async function main() {
  await startGame(GameController);
}

main().catch((error) => {
  console.error(error);
  // Shown in the dialog box every board page has - a failed load would
  // otherwise be a blank screen with the reason only in the console.
  new DomUI().showDialog(
    `Failed to load: ${error.message}`,
    { vAlign: "Center", background: null, tapToClose: true },
    () => {},
  );
});
