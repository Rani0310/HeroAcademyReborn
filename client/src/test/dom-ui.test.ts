import { test, beforeEach, afterEach, mock } from "node:test";
import { deepEqual, equal, ok, throws } from "node:assert/strict";

import {
  DomUI,
  backHref,
  mustGetElement,
  GAME_MENU_FADE_MS,
  GAME_MENU_LABEL_MIN_SIZE,
  GAME_MENU_LABEL_SIZE,
  SUBMIT_MESSAGE_MIN_SIZE,
  SUBMIT_MESSAGE_SIZE,
} from "../dom-ui.js";
import type { DialogOptions } from "../puzzle-engine.js";
import { setBody } from "./test-utils.js";

/** All the interface a board page has outside the board itself. */
const LAYOUT = `
  <div id="dialog-overlay">
    <div id="dialog-box"><div id="dialog-text"></div></div>
  </div>
  <div id="ending-choices"></div>
  <template id="ending-choice-template"><button></button></template>
  <div id="submit-confirm">
    <div class="submit-confirm-message"><span class="submit-confirm-text"></span></div>
    <button class="submit-confirm-submit"></button>
    <button class="submit-confirm-cancel"></button>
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
  ui.showEndingChoices([{ label: "Back", size: "small", choose: () => {} }]);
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

test("showEndingChoices: one button per choice, in order, classed by size, each doing its own thing", () => {
  const ui = new DomUI();
  const chosen: string[] = [];
  ui.showEndingChoices([
    {
      label: "Next Challenge",
      size: "large",
      choose: () => chosen.push("next"),
    },
    { label: "Back", size: "small", choose: () => chosen.push("back") },
  ]);

  ok(ui.endingChoices.classList.contains("visible"));
  const buttons = [...ui.endingChoices.querySelectorAll("button")];
  deepEqual(
    buttons.map((b) => [b.textContent, b.className]),
    [
      ["Next Challenge", "large"],
      ["Back", "small"],
    ],
  );
  buttons[1].click();
  buttons[0].click();
  deepEqual(chosen, ["back", "next"]);
});

test("showEndingChoices: a second showing replaces the first's buttons", () => {
  const ui = new DomUI();
  ui.showEndingChoices([{ label: "Back", size: "small", choose: () => {} }]);
  ui.showEndingChoices([{ label: "Back", size: "small", choose: () => {} }]);
  equal(ui.endingChoices.querySelectorAll("button").length, 1);
});

test("hideEndingChoices: takes the card down and empties it", () => {
  const ui = new DomUI();
  ui.showEndingChoices([{ label: "Back", size: "small", choose: () => {} }]);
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

// --- Submit's confirmation ---------------------------------------------------

/** Every font load asked for, while document.fonts is stood in for. */
function withFonts(): { loads: string[]; restore: () => void } {
  const loads: string[] = [];
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      load: async (font: string) => {
        loads.push(font);
        return [];
      },
    },
  });
  return {
    loads,
    restore: () => {
      delete (document as Partial<Document> & { fonts?: unknown }).fonts;
    },
  };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

test("showSubmitConfirm: the message over Submit Turn and Cancel, each running its own; hideSubmitConfirm takes it away", async () => {
  const fonts = withFonts();
  try {
    const ui = new DomUI();
    const box = mustGetElement("submit-confirm");
    const find = (selector: string) =>
      box.querySelector<HTMLElement>(selector)!;
    const pressed: string[] = [];
    ui.showSubmitConfirm({
      message: "You have unspent action points!",
      submitLabel: "Submit Turn",
      cancelLabel: "Cancel",
      submit: () => pressed.push("submit"),
      cancel: () => pressed.push("cancel"),
    });
    ok(box.classList.contains("visible"));
    equal(
      find(".submit-confirm-text").textContent,
      "You have unspent action points!",
    );
    equal(find(".submit-confirm-submit").textContent, "Submit Turn");
    equal(find(".submit-confirm-cancel").textContent, "Cancel");
    find(".submit-confirm-submit").click();
    find(".submit-confirm-cancel").click();
    deepEqual(pressed, ["submit", "cancel"]);

    // Shown again, only the new ones run.
    ui.showSubmitConfirm({
      message: "",
      submitLabel: "Submit Turn",
      cancelLabel: "Cancel",
      submit: () => pressed.push("again"),
      cancel: () => {},
    });
    find(".submit-confirm-submit").click();
    deepEqual(pressed, ["submit", "cancel", "again"]);

    ui.hideSubmitConfirm();
    ok(!box.classList.contains("visible"));
    await flush();
    deepEqual(fonts.loads, [
      `${SUBMIT_MESSAGE_SIZE}px "Blambot Heavy"`,
      `${SUBMIT_MESSAGE_SIZE}px "Blambot Heavy"`,
    ]);
  } finally {
    fonts.restore();
  }
});

test("showSubmitConfirm: a message too long for its box shrinks to fit once the font is in, down to 16 points; a short one, shown after, is full size again", async () => {
  const fonts = withFonts();
  // The box is 640 wide; the text, 20 a letter at full size.
  mock.method(
    HTMLElement.prototype,
    "getBoundingClientRect",
    function (this: HTMLElement) {
      return {
        width: this.classList.contains("submit-confirm-message")
          ? 640
          : (this.textContent?.length ?? 0) * 20,
      } as DOMRect;
    },
  );
  try {
    const ui = new DomUI();
    const text = mustGetElement("submit-confirm").querySelector<HTMLElement>(
      ".submit-confirm-text",
    )!;
    const show = async (message: string) => {
      ui.showSubmitConfirm({
        message,
        submitLabel: "Submit Turn",
        cancelLabel: "Cancel",
        submit: () => {},
        cancel: () => {},
      });
      await flush();
      return text.style.getPropertyValue("--message-size");
    };
    equal(
      await show("x".repeat(40)),
      String((SUBMIT_MESSAGE_SIZE * 640) / 800),
    );
    equal(await show("x".repeat(200)), String(SUBMIT_MESSAGE_MIN_SIZE));
    // Nearly filling the box is full size still.
    equal(await show("x".repeat(30)), "");
    equal(await show("short"), "");
    equal(SUBMIT_MESSAGE_SIZE, 72);
    equal(SUBMIT_MESSAGE_MIN_SIZE, 32);
  } finally {
    fonts.restore();
  }
});

// --- The Settings button's menu ----------------------------------------------

/** The board screen's menu, as index.html has it. */
const MENU = `
  <div id="game-menu">
    <div class="game-menu-fade"></div>
    <div class="game-menu-buttons"></div>
  </div>
  <template id="game-menu-button-template">
    <button><span class="game-menu-label"><span class="game-menu-text"></span></span></button>
  </template>
`;

test("showGameMenu: a page with no menu (a dev rig's) shows nothing and says so", () => {
  equal(new DomUI().showGameMenu([{ label: "Close", press: () => {} }]), false);
});

test("showGameMenu: a button per entry, in order, each press running its own and able to relabel it; shown again, only the new ones", async () => {
  setBody(LAYOUT + MENU);
  const fonts = withFonts();
  try {
    const ui = new DomUI();
    const menu = mustGetElement("game-menu");
    const buttons = () => [...menu.querySelectorAll("button")];
    const labels = () => buttons().map((button) => button.textContent!.trim());
    const pressed: string[] = [];
    ok(!menu.classList.contains("visible"));
    equal(
      ui.showGameMenu([
        { label: "Sound: ON", press: (relabel) => relabel("Sound: OFF") },
        { label: "Close", press: () => pressed.push("close") },
      ]),
      true,
    );
    ok(menu.classList.contains("visible"));
    deepEqual(labels(), ["Sound: ON", "Close"]);
    buttons()[0]!.click();
    buttons()[1]!.click();
    deepEqual(labels(), ["Sound: OFF", "Close"]);
    deepEqual(pressed, ["close"]);

    ui.showGameMenu([
      { label: "Training", press: () => pressed.push("training") },
    ]);
    deepEqual(labels(), ["Training"]);
    buttons()[0]!.click();
    deepEqual(pressed, ["close", "training"]);
    await flush();
    deepEqual(
      fonts.loads,
      Array(4).fill(`${GAME_MENU_LABEL_SIZE}px "Blambot Heavy"`),
      "each label fitted, and the relabelled one again",
    );
  } finally {
    fonts.restore();
  }
});

test("showGameMenu: a label too long for its box shrinks to fit once the font is in, down to 10 points; relabelled short, it's full size again", async () => {
  setBody(LAYOUT + MENU);
  const fonts = withFonts();
  // The box is 508 wide; the text, 20 a letter at full size.
  mock.method(
    HTMLElement.prototype,
    "getBoundingClientRect",
    function (this: HTMLElement) {
      return {
        width: this.classList.contains("game-menu-label")
          ? 508
          : (this.textContent?.length ?? 0) * 20,
      } as DOMRect;
    },
  );
  try {
    const ui = new DomUI();
    let relabel = (_: string) => {};
    const size = async (label: string) => {
      relabel(label);
      await flush();
      return mustGetElement("game-menu")
        .querySelector<HTMLElement>(".game-menu-text")!
        .style.getPropertyValue("--label-size");
    };
    ui.showGameMenu([{ label: "x", press: (change) => (relabel = change) }]);
    mustGetElement("game-menu").querySelector("button")!.click();
    equal(
      await size("x".repeat(30)),
      String(GAME_MENU_LABEL_SIZE * (508 / 600)),
    );
    equal(await size("x".repeat(200)), String(GAME_MENU_LABEL_MIN_SIZE));
    equal(
      await size("x".repeat(25)),
      "",
      "nearly filling it is full size still",
    );
    equal(GAME_MENU_LABEL_SIZE, 52);
    equal(GAME_MENU_LABEL_MIN_SIZE, 20);
  } finally {
    fonts.restore();
  }
});

test("closeGameMenu: at once, or faded out over 0.15s; shown again mid-fade, it stays", async () => {
  setBody(LAYOUT + MENU);
  const fonts = withFonts();
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const ui = new DomUI();
    const menu = mustGetElement("game-menu");
    const state = () =>
      ["visible", "closing"].filter((name) => menu.classList.contains(name));
    ui.showGameMenu([]);
    ui.closeGameMenu(false);
    deepEqual(state(), []);

    ui.showGameMenu([]);
    ui.closeGameMenu(true);
    deepEqual(state(), ["visible", "closing"]);
    mock.timers.tick(GAME_MENU_FADE_MS - 1);
    deepEqual(state(), ["visible", "closing"]);
    mock.timers.tick(1);
    deepEqual(state(), []);

    ui.showGameMenu([]);
    ui.closeGameMenu(true);
    ui.showGameMenu([]);
    deepEqual(state(), ["visible"]);
    mock.timers.tick(GAME_MENU_FADE_MS);
    deepEqual(state(), ["visible"]);

    // Closed at once mid-fade: that fade's over too.
    ui.closeGameMenu(true);
    ui.closeGameMenu(false);
    ui.showGameMenu([]);
    mock.timers.tick(GAME_MENU_FADE_MS);
    deepEqual(state(), ["visible"]);
    equal(GAME_MENU_FADE_MS, 150);
  } finally {
    mock.timers.reset();
    fonts.restore();
  }
});

/** The board screen's reinforcements list, as index.html has it. */
const REINFORCEMENTS = `
  <div id="reinforcements">
    <div class="reinforcements-panel">
      <div class="reinforcements-title"><span></span></div>
      <div class="reinforcements-tiles"></div>
      <button class="reinforcements-close"></button>
    </div>
  </div>
`;

test("showReinforcements: the title over a picture for each tile, turned round for side 1, the X running close; shown again, only the new ones", async () => {
  setBody(LAYOUT + REINFORCEMENTS);
  const fonts = withFonts();
  try {
    const ui = new DomUI();
    const box = mustGetElement("reinforcements");
    const pictures = () =>
      [...box.querySelectorAll("img")].map((img) => [
        img.getAttribute("src"),
        img.alt,
      ]);
    const pressX = () =>
      box.querySelector<HTMLElement>(".reinforcements-close")!.click();
    let closed = "";
    ok(!box.classList.contains("visible"));
    ui.showReinforcements({
      title: "Reinforcements: Ada_99",
      tiles: [
        { src: "knight.png", name: "Knight" },
        { src: "knight.png", name: "Knight" },
        { src: "potion.png", name: "Healing Potion" },
      ],
      mirrored: true,
      close: () => (closed += "first "),
    });
    ok(box.classList.contains("visible"));
    ok(box.classList.contains("mirrored"));
    equal(
      box.querySelector(".reinforcements-title")!.textContent,
      "Reinforcements: Ada_99",
    );
    deepEqual(pictures(), [
      ["knight.png", "Knight"],
      ["knight.png", "Knight"],
      ["potion.png", "Healing Potion"],
    ]);
    pressX();
    equal(closed, "first ");
    ok(box.classList.contains("visible"), "close's to take away");

    ui.showReinforcements({
      title: "Reinforcements: Bob",
      tiles: [{ src: "orc.png", name: "Orc" }],
      mirrored: false,
      close: () => (closed += "second"),
    });
    ok(!box.classList.contains("mirrored"));
    deepEqual(pictures(), [["orc.png", "Orc"]]);
    pressX();
    equal(closed, "first second");
    await flush();
    deepEqual(fonts.loads, Array(2).fill('32px "BlambotFXProLightBB"'));
  } finally {
    fonts.restore();
  }
});

test("showReinforcements: the title shrinks a pixel at a time, once the font is in, until its lines fit the box, down to 12 points", async () => {
  setBody(LAYOUT + REINFORCEMENTS);
  const fonts = withFonts();
  const box = mustGetElement("reinforcements");
  const title = box.querySelector<HTMLElement>(".reinforcements-title")!;
  const styled = (name: string) => Number(title.style.getPropertyValue(name));
  // The box is 258x52; a letter is half as wide as it's tall.
  const real = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "offsetHeight",
  )!;
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
    configurable: true,
    get(this: HTMLElement) {
      if (this === title) return 52;
      const width = (this.textContent!.length * styled("--title-size")) / 2;
      return Math.ceil(width / 258) * styled("--title-line");
    },
  });
  try {
    const ui = new DomUI();
    const sized = async (text: string) => {
      ui.showReinforcements({
        title: text,
        tiles: [],
        mirrored: false,
        close: () => {},
      });
      await flush();
      return [styled("--title-size"), styled("--title-line")];
    };
    deepEqual(await sized("x".repeat(16)), [32, 32], "one line, full size");
    // Two lines fit 52 at 25: 19 + 7 each. At 26 they're 20 + 7.
    deepEqual(await sized("x".repeat(30)), [25, 26]);
    // Too long at any size: the smallest, 18 + 6.
    deepEqual(await sized("x".repeat(200)), [24, 24]);
    deepEqual(await sized("x"), [32, 32], "full size again");
  } finally {
    fonts.restore();
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", real);
  }
});

test("hideReinforcements: shrinks and fades, gone after 0.2s", async () => {
  setBody(LAYOUT + REINFORCEMENTS);
  const fonts = withFonts();
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const ui = new DomUI();
    const box = mustGetElement("reinforcements");
    const state = () =>
      ["visible", "closing"].filter((name) => box.classList.contains(name));
    ui.showReinforcements({
      title: "",
      tiles: [],
      mirrored: false,
      close: () => {},
    });
    deepEqual(state(), ["visible"]);
    ui.hideReinforcements();
    deepEqual(state(), ["visible", "closing"]);
    mock.timers.tick(199);
    deepEqual(state(), ["visible", "closing"]);
    mock.timers.tick(1);
    deepEqual(state(), []);
  } finally {
    mock.timers.reset();
    fonts.restore();
  }
});
