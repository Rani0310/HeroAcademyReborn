import type { GameState } from "@heroacademy/rules";
import { test, beforeEach } from "node:test";
import { equal, ok, throws } from "node:assert/strict";

import { DomUI, mustGetElement } from "../dom-ui.js";
import { setBody } from "./test-utils.js";

const LAYOUT = `
  <span id="hud-ap"></span>
  <span id="hud-ko"></span>
  <span id="hud-status"></span>
  <div id="log"></div>
  <div id="dialog-overlay"></div>
  <div id="dialog-text"></div>
  <button id="dialog-ok"></button>
  <button id="btn-undo"></button>
`;

beforeEach(() => setBody(LAYOUT));

test("mustGetElement: returns the element, or throws naming the missing id", () => {
  ok(mustGetElement("log"));
  throws(
    () => mustGetElement("not-there"),
    /index\.html is missing #not-there/,
  );
});

test("DomUI: constructor wires up every element it needs", () => {
  const ui = new DomUI();
  equal(ui.hudAp.id, "hud-ap");
  equal(ui.undoButton.id, "btn-undo");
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

test("log: appends a line and pins the scroll to the bottom", () => {
  const ui = new DomUI();
  ui.log("first");
  ui.log("second");
  equal(ui.logEl.children.length, 2);
  equal(ui.logEl.lastElementChild?.textContent, "second");
  equal(ui.logEl.scrollTop, ui.logEl.scrollHeight);
});

test("showArrow: names the uiElement when given, else 'the board'", () => {
  const ui = new DomUI();
  ui.showArrow({ uiElement: "ResetButton" });
  ui.showArrow({});
  equal(ui.logEl.children[0].textContent, "(hint: check ResetButton)");
  equal(ui.logEl.children[1].textContent, "(hint: check the board)");
});

test("hideArrow: is a no-op that runs without error", () => {
  new DomUI().hideArrow();
});

test("syncHud: reflects AP, KOs, undo availability and a game-over status", () => {
  const ui = new DomUI();

  ui.syncHud(
    { ap: 3, koCount: 1, gameOver: null } as unknown as GameState,
    true,
  );
  equal(ui.hudAp.textContent, "AP: 3");
  equal(ui.hudKo.textContent, "KOs: 1");
  equal(ui.hudStatus.textContent, "");
  equal(ui.undoButton.disabled, false);

  ui.syncHud(
    { ap: 0, koCount: 2, gameOver: "victory" } as unknown as GameState,
    false,
  );
  equal(ui.hudStatus.textContent, "VICTORY");
  equal(ui.undoButton.disabled, true);
});
