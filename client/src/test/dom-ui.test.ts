import { test, beforeEach, afterEach, mock } from "node:test";
import { deepEqual, equal, ok, throws } from "node:assert/strict";

import { DomUI, backHref, mustGetElement } from "../dom-ui.js";
import type { DialogOptions } from "../puzzle-engine.js";
import { setBody } from "./test-utils.js";

/** All the interface a board page has outside the board itself. */
const LAYOUT = `
  <div id="dialog-overlay">
    <div id="dialog-box"><div id="dialog-text"></div></div>
  </div>
  <div id="ending-choices"></div>
  <template id="ending-choice-template"><button></button></template>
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

test("mustGetElement: looks only inside the root it's given", () => {
  const screen = document.createElement("div");
  screen.innerHTML = `<canvas id="board"></canvas>`;
  equal(mustGetElement("board", screen).tagName, "CANVAS");
  throws(
    () => mustGetElement("dialog-text", screen),
    /this page is missing #dialog-text/,
  );
});

test("backHref: the page's own data-back, or the challenge menu", () => {
  equal(backHref(), "index.html?screen=challenges");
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

test("DomUI: given a board screen, it uses that screen's elements, not the page's", () => {
  const screen = document.createElement("div");
  screen.innerHTML = LAYOUT;
  const ui = new DomUI(screen);
  ok(screen.contains(ui.overlay));
  ok(screen.contains(ui.dialogText));
  ui.showEndingChoices([{ label: "Back", href: "a" }], () => {});
  ok(screen.contains(ui.endingChoices));
  equal(ui.endingChoices.querySelectorAll("button").length, 1);
  // The page's own card is untouched.
  equal(document.getElementById("ending-choices")!.children.length, 0);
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

test("showEndingChoices: one button per choice, each reporting its href", () => {
  const ui = new DomUI();
  const chosen: string[] = [];
  ui.showEndingChoices(
    [
      {
        label: "Next Challenge",
        href: "index.html?screen=board&pack=meet-team-fortress&id=challenge108",
      },
      {
        label: "Back",
        href: "index.html?screen=challenges&pack=meet-team-fortress",
      },
    ],
    (href) => chosen.push(href),
  );

  ok(ui.endingChoices.classList.contains("visible"));
  const buttons = [...ui.endingChoices.querySelectorAll("button")];
  equal(buttons.length, 2);
  equal(buttons[0].textContent, "Next Challenge");
  buttons[0].click();
  buttons[1].click();
  deepEqual(chosen, [
    "index.html?screen=board&pack=meet-team-fortress&id=challenge108",
    "index.html?screen=challenges&pack=meet-team-fortress",
  ]);
});

test("showEndingChoices: a second showing replaces the first's buttons", () => {
  const ui = new DomUI();
  ui.showEndingChoices([{ label: "Back", href: "a" }], () => {});
  ui.showEndingChoices([{ label: "Back", href: "b" }], () => {});
  equal(ui.endingChoices.querySelectorAll("button").length, 1);
});

test("hideEndingChoices: takes the card down and empties it", () => {
  const ui = new DomUI();
  ui.showEndingChoices([{ label: "Back", href: "a" }], () => {});
  ui.hideEndingChoices();
  ok(!ui.endingChoices.classList.contains("visible"));
  equal(ui.endingChoices.children.length, 0);
});

test("log: goes to the console, not the page", () => {
  const lines = captureConsoleLog();
  new DomUI().log("first");
  ok(!document.body.textContent?.includes("first"));
  equal(lines.length, 1);
  equal(lines[0], "first");
});
