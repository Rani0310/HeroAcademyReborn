import { test, beforeEach, afterEach, mock } from "node:test";
import { equal, ok, throws } from "node:assert/strict";

import { DomUI, backHref, mustGetElement } from "../dom-ui.js";
import { setBody } from "./test-utils.js";

/** All the interface a board page has outside the board itself. */
const LAYOUT = `
  <div id="dialog-overlay"></div>
  <div id="dialog-text"></div>
  <button id="dialog-ok"></button>
`;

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
  equal(ui.dialogText.id, "dialog-text");
  equal(ui.dialogOkButton.id, "dialog-ok");
});

test("showDialog: shows the overlay, and the OK button hides it and runs onClose", () => {
  const ui = new DomUI();
  let closed = 0;
  ui.showDialog("Hello", () => (closed += 1));
  equal(ui.dialogText.textContent, "Hello");
  ok(ui.overlay.classList.contains("visible"));

  ui.dialogOkButton.click();
  ok(!ui.overlay.classList.contains("visible"));
  equal(closed, 1);
});

test("hideDialogs: removes the visible class", () => {
  const ui = new DomUI();
  ui.overlay.classList.add("visible");
  ui.hideDialogs();
  ok(!ui.overlay.classList.contains("visible"));
});

test("log: goes to the console, not the page", () => {
  const lines = captureConsoleLog();
  new DomUI().log("first");
  ok(!document.body.textContent?.includes("first"));
  equal(lines.length, 1);
  equal(lines[0], "first");
});

test("showArrow: names the uiElement when given, else 'the board'", () => {
  const lines = captureConsoleLog();
  const ui = new DomUI();
  ui.showArrow({ uiElement: "ResetButton" });
  ui.showArrow({});
  equal(lines[0], "(hint: check ResetButton)");
  equal(lines[1], "(hint: check the board)");
});

test("hideArrow: is a no-op that runs without error", () => {
  new DomUI().hideArrow();
});
