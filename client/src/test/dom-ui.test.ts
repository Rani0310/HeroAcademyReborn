import { test, beforeEach, afterEach, mock } from "node:test";
import { equal, ok, throws } from "node:assert/strict";

import { DomUI, backHref, mustGetElement } from "../dom-ui.js";
import type { DialogOptions } from "../puzzle-engine.js";
import { setBody } from "./test-utils.js";

/** All the interface a board page has outside the board itself. */
const LAYOUT = `
  <div id="dialog-overlay">
    <div id="dialog-box"><div id="dialog-text"></div></div>
  </div>
`;

/** A script note that can be tapped away (the challenge's goal). */
const TAPPABLE: DialogOptions = {
  vAlign: "Center",
  background: null,
  tapToClose: true,
};

beforeEach(() => setBody(LAYOUT));
afterEach(() => mock.restoreAll());

/** Collects what the code under test writes to the console for the rest of this test. */
function captureConsoleLog(): string[] {
  const lines: string[] = [];
  mock.method(console, "log", (message: string) => {
    lines.push(message);
  });
  return lines;
}

test("mustGetElement: returns the element, or throws naming the missing id", () => {
  ok(mustGetElement("dialog-text"));
  throws(() => mustGetElement("not-there"), /this page is missing #not-there/);
});

test("backHref: the page's own data-back, or the challenge menu", () => {
  equal(backHref(), "challenges.html");
  document.body.dataset.back = "index.html";
  equal(backHref(), "index.html");
  delete document.body.dataset.back;
});

test("DomUI: constructor wires up every element it needs", () => {
  const ui = new DomUI();
  equal(ui.overlay.id, "dialog-overlay");
  equal(ui.dialogBox.id, "dialog-box");
  equal(ui.dialogText.id, "dialog-text");
});

test("showDialog: a tappable note closes on a tap anywhere and runs onClose", () => {
  const ui = new DomUI();
  let closed = 0;
  ui.showDialog("Hello", TAPPABLE, () => (closed += 1));
  equal(ui.dialogText.textContent, "Hello");
  ok(ui.overlay.classList.contains("visible"));
  ok(ui.overlay.classList.contains("tappable"));

  ui.overlay.click();
  ok(!ui.overlay.classList.contains("visible"));
  equal(closed, 1);
});

test("showDialog: a note that can't be tapped away takes no clicks at all", () => {
  const ui = new DomUI();
  let closed = 0;
  ui.showDialog(
    "You've run out of action points! Try again!",
    { vAlign: "Top", background: "TutorialBubble02.png", tapToClose: false },
    () => (closed += 1),
  );
  ok(ui.overlay.classList.contains("top"));
  ok(!ui.overlay.classList.contains("tappable"));
  equal(ui.dialogBox.className, "bubble-TutorialBubble02");

  ui.overlay.click();
  ok(ui.overlay.classList.contains("visible")); // still up
  equal(closed, 0);
});

test("showDialog: placement and bubble are reset by the next note", () => {
  const ui = new DomUI();
  ui.showDialog(
    "banner",
    {
      vAlign: "Top",
      background: "TutorialBubble02.png",
      tapToClose: false,
    },
    () => {},
  );
  ui.showDialog("plain", TAPPABLE, () => {});
  ok(!ui.overlay.classList.contains("top"));
  equal(ui.dialogBox.className, "");
});

test("hideDialogs: removes the visible class and stops listening for taps", () => {
  const ui = new DomUI();
  ui.showDialog("Hello", TAPPABLE, () => {});
  ui.hideDialogs();
  ok(!ui.overlay.classList.contains("visible"));
  equal(ui.overlay.onclick, null);
});

test("log: goes to the console, not the page", () => {
  const lines = captureConsoleLog();
  new DomUI().log("first");
  ok(!document.body.textContent?.includes("first"));
  equal(lines.length, 1);
  equal(lines[0], "first");
});
