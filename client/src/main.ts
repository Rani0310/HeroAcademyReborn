import { mustGetElement } from "./dom-ui.js";
import { startGame } from "./bootstrap.js";

/** Entry point for challenge.html and the unit/heal sandboxes. */
export async function main() {
  await startGame();
}

main().catch((error) => {
  console.error(error);
  mustGetElement("log").textContent = `Failed to load: ${error.message}`;
});
