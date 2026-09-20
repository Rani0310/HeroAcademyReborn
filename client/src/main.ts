import { DomUI } from "./dom-ui.js";
import { startGame } from "./bootstrap.js";

/** Entry point for challenge.html and the unit/heal sandboxes. */
export async function main() {
  await startGame();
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
