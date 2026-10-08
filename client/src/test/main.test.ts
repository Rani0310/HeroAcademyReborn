import { test, beforeEach, afterEach, mock } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import { main } from "../main.js";
import { setBody } from "./test-utils.js";

/** The dialog box every board page has - and nothing else, no board. */
const DIALOG = `
  <div id="dialog-overlay">
    <div id="dialog-box"><div id="dialog-text"></div></div>
  </div>
  <div id="ending-choices"></div>`;

let errors: unknown[][];
beforeEach(() => {
  setBody(DIALOG);
  errors = [];
  mock.method(console, "error", (...args: unknown[]) => errors.push(args));
});
afterEach(() => {
  mock.restoreAll();
  setBody("");
});

/** What the page's dialog box says, and whether it's up. */
function dialog(): { text: string; visible: boolean; tappable: boolean } {
  const overlay = document.getElementById("dialog-overlay")!;
  return {
    text: document.getElementById("dialog-text")!.textContent ?? "",
    visible: overlay.classList.contains("visible"),
    tappable: overlay.classList.contains("tappable"),
  };
}

test("main starts the page's board, and says nothing when it starts", async () => {
  let started = 0;
  await main(async () => {
    started++;
  });
  equal(started, 1);
  deepEqual(dialog(), { text: "", visible: false, tappable: false });
  deepEqual(errors, []);
});

test("a board that fails to load says why in the page's dialog, which a tap closes, and in the console", async () => {
  const failure = new Error("database.xml: 404");
  await main(() => Promise.reject(failure));
  deepEqual(dialog(), {
    text: "Failed to load: database.xml: 404",
    visible: true,
    tappable: true,
  });
  deepEqual(errors, [[failure]]);

  document.getElementById("dialog-overlay")!.click();
  equal(dialog().visible, false);
});

test("on its own, main starts the real game on the page's board - so a page without one says so", async () => {
  await main();
  equal(dialog().text, "Failed to load: this page is missing #board");
});
