import { test, before, after, beforeEach } from "node:test";
import { equal, ok, rejects } from "node:assert/strict";

import { loadingHud } from "../loading-hud.js";
import { loadStrings } from "../strings.js";
import { mockFetch, setBody, utf16leBytes } from "./test-utils.js";

const STRINGS_URL = "HeroAcademySteam/itactics/en.lproj/Localizable.strings";

// Shaped like index.html's #loading-hud.
const HUD = `
  <div id="loading-hud">
    <div class="loading-parchment"></div>
    <div class="loading-spinner"><i style="--i: 0"></i></div>
    <div class="loading-label"><span class="loading-text"></span></div>
  </div>`;

/** Every font load asked for, while the stub below stands in for document.fonts. */
let fontLoads: string[] = [];

before(async () => {
  // jsdom has no FontFaceSet: every font is in at once.
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      load: async (font: string) => {
        fontLoads.push(font);
        return [];
      },
    },
  });
  // A table that says it differently, so the label is seen to come from it.
  const restore = mockFetch({
    [STRINGS_URL]: {
      bytes: utf16leBytes(
        `"Loading Game..." = "Loading The Game...";\n"Validating Nickname..." = "Checking The Name...";\n`,
      ),
    },
  });
  await loadStrings(STRINGS_URL);
  restore();
});
after(() => {
  delete (document as Partial<Document> & { fonts?: unknown }).fonts;
});
beforeEach(() => {
  fontLoads = [];
  setBody(HUD);
});

const hudElement = () => document.getElementById("loading-hud")!;
const text = () => hudElement().querySelector(".loading-text") as HTMLElement;

/** Lets the font load and the fit after it run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Makes an element measure `width` wide. */
function measures(element: Element, width: number): void {
  element.getBoundingClientRect = () => ({ width }) as DOMRect;
}

test("during: up while the work runs, labelled from the string table; down once it's done", async () => {
  const hud = loadingHud(hudElement());
  ok(!hudElement().classList.contains("visible"));

  let finish!: (value: string) => void;
  const shown = hud.during(
    new Promise<string>((resolve) => (finish = resolve)),
  );
  ok(hudElement().classList.contains("visible"));
  equal(text().textContent, "Loading The Game...");

  finish("the board");
  equal(await shown, "the board");
  ok(!hudElement().classList.contains("visible"));
});

test("during: another label, from the string table too - Create Game's \"Validating Nickname...\"", async () => {
  const hud = loadingHud(hudElement());
  let finish!: () => void;
  const shown = hud.during(
    new Promise<void>((resolve) => (finish = resolve)),
    "Validating Nickname...",
  );
  equal(text().textContent, "Checking The Name...");
  finish();
  await shown;
  // The next board's says Loading Game... again.
  await hud.during(settle());
  equal(text().textContent, "Loading The Game...");
});

test("during: work that fails still takes it down, and fails the same way", async () => {
  const hud = loadingHud(hudElement());
  await rejects(hud.during(Promise.reject(new Error("no board"))), /no board/);
  ok(!hudElement().classList.contains("visible"));
});

test("the label: shrinks to fit its 217-wide box, measured in Blambot at 40", async () => {
  const hud = loadingHud(hudElement());
  measures(hudElement().querySelector(".loading-label")!, 217);
  measures(text(), 434);
  await hud.during(settle());
  equal(fontLoads[0], '40px "Blambot Heavy"');
  equal(text().style.getPropertyValue("--label-size"), "20");
});

test("the label: text that fits stays at full size, even after a longer one shrank", async () => {
  const hud = loadingHud(hudElement());
  measures(hudElement().querySelector(".loading-label")!, 217);
  measures(text(), 434);
  await hud.during(settle());
  measures(text(), 200);
  await hud.during(settle());
  equal(text().style.getPropertyValue("--label-size"), "");
});
