import { test, before, afterEach, mock } from "node:test";
import { equal, deepEqual, ok, rejects } from "node:assert/strict";

import {
  setBody,
  setSearch,
  clearStorage,
  mockFetch,
  mockImages,
  utf16leBytes,
} from "./test-utils.js";

const STRINGS_URL = "HeroAcademySteam/itactics/en.lproj/Localizable.strings";
const COLORS_URL = "HeroAcademySteam/data/PlayerColors.xml";
const SWATCH_URL = "HeroAcademySteam/data/UI/ColorSwatch_Color-hd.png";

// Trimmed to three a side - enough to keep the "first one is free, the rest
// are boxed" split the screen draws.
const COLORS = `<PlayerColors>
  <home>
    <color name="Blue" red="45" green="130" blue="200"/>
    <color name="Purple" red="140" green="0" blue="150"/>
    <color name="Cyan" red="0" green="225" blue="200"/>
  </home>
  <away>
    <color name="Red" red="234" green="50" blue="50"/>
    <color name="Green" red="60" green="150" blue="0"/>
  </away>
</PlayerColors>`;

const STRINGS = `"Customize" = "Customize";
"Heroic Teams" = "Heroic Teams";
"Avatars" = "Avatars";
"Uniform Color" = "Uniform Color";
"Taunts" = "Taunts";
"Custom Color" = "Custom Color";
"Home Color" = "Home Color";
"Away Color" = "Away Color";
"Unlock the ability to customize your team's uniforms with any of the home and away colors." = "Unlock it!";
`;

const ROUTES = {
  [STRINGS_URL]: { bytes: utf16leBytes(STRINGS) },
  [COLORS_URL]: COLORS,
};

const FULL_DOM = `
  <div id="screen">
    <div id="topbar">
      <button id="btn-back"></button>
      <button id="btn-help"></button>
      <div id="topbar-title"></div>
    </div>
    <div id="sections" hidden></div>
    <div id="avatar-card" hidden>
      <img data-avatar alt="">
      <div class="caption" data-avatar-caption></div>
    </div>
    <div id="color-panel" hidden>
      <div id="panel-head">
        <div id="panel-title"></div>
        <div id="panel-blurb"></div>
      </div>
      <div class="color-row" data-row="0"><div class="row-label" data-row-label></div></div>
      <div class="color-row" data-row="1"><div class="row-label" data-row-label></div></div>
    </div>
    <template id="swatch-template">
      <button class="swatch" role="radio" aria-checked="false">
        <span class="chip"></span>
        <span class="socket"></span>
      </button>
    </template>
    <div id="toast"></div>
  </div>
`;

let initCustomizeMenu: () => Promise<void>;
let activeSectionId: () => string | null;
let restoreFetch: (() => void) | undefined;
let restoreImg: (() => void) | undefined;

/** Renders the page from scratch against the current URL / stored picks. */
async function render(
  images: Record<string, { w: number; h: number }> = {
    [SWATCH_URL]: { w: 50, h: 50 },
  },
) {
  setBody(FULL_DOM);
  restoreFetch = mockFetch(ROUTES);
  restoreImg = mockImages(images);
  await initCustomizeMenu();
}

/** The section menu's button labels, in order. */
function sectionLabels(): string[] {
  return [...document.querySelectorAll("#sections .section-button")].map(
    (b) => b.textContent!,
  );
}

/** One row's swatches as [color name, boxed?, selected?] tuples. */
function swatches(player: number): [string, boolean, boolean][] {
  const row = document.querySelector(`.color-row[data-row="${player}"]`)!;
  return [...row.querySelectorAll<HTMLElement>(".swatch")].map((s) => [
    s.getAttribute("aria-label")!,
    s.parentElement!.classList.contains("boxed"),
    s.getAttribute("aria-checked") === "true",
  ]);
}

function swatchNamed(player: number, name: string): HTMLElement {
  const row = document.querySelector(`.color-row[data-row="${player}"]`)!;
  return row.querySelector<HTMLElement>(`.swatch[aria-label="${name}"]`)!;
}

before(async () => {
  // customize.ts calls initCustomizeMenu() once at module scope. Importing
  // with no fetch routes registered makes that first run fail, which is the
  // only way to exercise its .catch - every test below drives the exported
  // entry point directly instead. Same approach as challenges.test.ts.
  setBody(FULL_DOM);
  mock.method(console, "error", () => {});
  restoreFetch = mockFetch({});
  ({ initCustomizeMenu, activeSectionId } = await import("../customize.js"));
  await new Promise((resolve) => setTimeout(resolve, 0));
});

afterEach(() => {
  restoreFetch?.();
  restoreImg?.();
  restoreFetch = restoreImg = undefined;
  mock.timers.reset();
  clearStorage();
  setSearch("");
});

test("module-scope run: a failed load toasts instead of leaving a blank page", () => {
  const toast = document.getElementById("toast")!;
  ok(toast.classList.contains("visible"));
  ok(toast.textContent!.startsWith("Failed to load the customize screen:"));
});

test("activeSectionId: reads ?section=, null without one", async () => {
  equal(activeSectionId(), null);
  setSearch("section=color");
  equal(activeSectionId(), "color");
});

// --- the section menu ----------------------------------------------------

test("menu: the original's four sections, labelled from its own strings", async () => {
  await render();

  equal(document.getElementById("topbar-title")!.textContent, "Customize");
  deepEqual(sectionLabels(), [
    "Heroic Teams",
    "Avatars",
    "Uniform Color",
    "Taunts",
  ]);
  ok(
    document
      .getElementById("screen")!
      .style.backgroundImage.includes("GiftShopScreen.jpg"),
  );
  // The level-2 markup stays hidden behind it.
  ok((document.getElementById("color-panel") as HTMLElement).hidden);
});

test("menu: Uniform Color navigates; the unbuilt three say so instead", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  await render();

  const [teams, avatars, color, taunts] = [
    ...document.querySelectorAll<HTMLElement>("#sections .section-button"),
  ];

  // jsdom swallows the navigation; the point is the handler runs cleanly.
  color.click();

  const toast = document.getElementById("toast")!;
  teams.click();
  ok(toast.textContent!.startsWith("Heroic Teams isn't built yet"));
  avatars.click();
  ok(toast.textContent!.startsWith("Avatars aren't built yet"));
  taunts.click();
  equal(toast.textContent, "Taunts aren't built yet.");
  ok(toast.classList.contains("visible"));

  mock.timers.tick(2200);
  ok(!toast.classList.contains("visible"));
});

test("menu: back leaves the page, help explains what the screen does", async () => {
  await render();

  (document.getElementById("btn-back") as HTMLElement).click();
  (document.getElementById("btn-help") as HTMLElement).click();
  equal(
    document.getElementById("toast")!.textContent,
    "Uniform Color sets what your units wear on the board.",
  );
});

test("menu: an unknown ?section= falls back to it rather than a dead end", async () => {
  setSearch("section=nonsense");
  await render();
  deepEqual(sectionLabels().length, 4);
});

// --- the Uniform Colors screen -------------------------------------------

test("colors: a row per side, the palette's first color free and the rest boxed", async () => {
  setSearch("section=color");
  await render();

  equal(document.getElementById("topbar-title")!.textContent, "Uniform Colors");
  equal(document.getElementById("panel-title")!.textContent, "Custom Color");
  equal(document.getElementById("panel-blurb")!.textContent, "Unlock it!");
  ok(
    document
      .getElementById("screen")!
      .style.backgroundImage.includes("Avatar-ColorSelector-hd.jpg"),
  );

  // Home: Blue is free and is the default pick; Purple/Cyan are boxed.
  deepEqual(swatches(0), [
    ["Blue", false, true],
    ["Purple", true, false],
    ["Cyan", true, false],
  ]);
  deepEqual(swatches(1), [
    ["Red", false, true],
    ["Green", true, false],
  ]);
  equal(
    document.querySelector('.color-row[data-row="0"] [data-row-label]')!
      .textContent,
    "Home Color",
  );
});

test("colors: the card shows the game's own always-unlocked default avatar", async () => {
  setSearch("section=color");
  await render();

  equal(
    document.querySelector("#avatar-card [data-avatar]")!.getAttribute("src"),
    "HeroAcademySteam/data/UI/Avatars/Knight_v0.jpg",
  );
  equal(
    document.querySelector("#avatar-card [data-avatar-caption]")!.textContent,
    "Current Avatar",
  );
});

test("colors: picking a swatch lights it, unlights the old one, and remembers it", async () => {
  setSearch("section=color");
  await render();

  swatchNamed(0, "Cyan").click();

  deepEqual(swatches(0), [
    ["Blue", false, false],
    ["Purple", true, false],
    ["Cyan", true, true],
  ]);
  // The other side is untouched by a home pick.
  deepEqual(swatches(1), [
    ["Red", false, true],
    ["Green", true, false],
  ]);

  // Persisted: a fresh render comes back on Cyan.
  restoreFetch?.();
  restoreImg?.();
  await render();
  equal(swatches(0)[2][2], true);
});

test("colors: each side is picked independently", async () => {
  setSearch("section=color");
  await render();

  swatchNamed(1, "Green").click();
  deepEqual(swatches(1), [
    ["Red", false, false],
    ["Green", true, true],
  ]);
  equal(swatches(0)[0][2], true); // home still on its default
});

test("colors: back returns to the menu, help explains the screen", async () => {
  setSearch("section=color");
  await render();

  (document.getElementById("btn-back") as HTMLElement).click();
  (document.getElementById("btn-help") as HTMLElement).click();
  equal(
    document.getElementById("toast")!.textContent,
    "Pick a color for each side; your units wear it on the board.",
  );
});

test("colors: a page with no 2D context still renders pickable swatches", async () => {
  const canvasProto = globalThis.HTMLCanvasElement.prototype as unknown as {
    getContext: () => unknown;
  };
  const real = canvasProto.getContext;
  canvasProto.getContext = () => null;
  try {
    setSearch("section=color");
    await render();
    equal(swatches(0).length, 3);
    equal(document.querySelectorAll(".swatch .chip canvas").length, 0);
  } finally {
    canvasProto.getContext = real;
  }
});

test("colors: missing swatch art is surfaced, not papered over", async () => {
  setSearch("section=color");
  setBody(FULL_DOM);
  restoreFetch = mockFetch(ROUTES);
  restoreImg = mockImages({}); // the fill never loads
  await rejects(() => initCustomizeMenu(), /swatch art not found/);
});

test("a blocked click sound doesn't stop the menu working", async () => {
  const mediaProto = globalThis.HTMLMediaElement.prototype as unknown as {
    play: () => Promise<void>;
  };
  const real = mediaProto.play;
  mediaProto.play = () => Promise.reject(new Error("autoplay blocked"));
  try {
    await render();
    const [teams] = [
      ...document.querySelectorAll<HTMLElement>("#sections .section-button"),
    ];
    teams.click();
    ok(
      document
        .getElementById("toast")!
        .textContent!.startsWith("Heroic Teams isn't built yet"),
    );
  } finally {
    mediaProto.play = real;
  }
});
