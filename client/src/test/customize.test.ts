import { test, before, afterEach, mock } from "node:test";
import { equal, deepEqual, ok, rejects } from "node:assert/strict";

import { setBody, clearStorage, mockFetch, mockImages } from "./test-utils.js";
import {
  createCustomizeScreen,
  loadUniformColors,
  type CustomizeLevel,
  type UniformColors,
} from "../customize.js";
import type { Colors } from "../online.js";
import { loadStrings } from "../strings.js";
import { TOAST_MS } from "../toast.js";

const STRINGS_URL = "HeroAcademySteam/itactics/en.lproj/Localizable.strings";
const COLORS_URL = "HeroAcademySteam/data/PlayerColors.xml";
const SWATCH_URL = "HeroAcademySteam/data/UI/ColorSwatch_Color-hd.png";
const SELECT_SOUND = "sound/UI_Front_End_Select.mp3";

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

// Shaped like index.html's #customize-template.
const TEMPLATE = `
  <template id="customize-template">
    <div class="screen customize-screen">
      <div class="customize-topbar">
        <button class="customize-icon customize-back"></button>
        <button class="customize-icon customize-help"></button>
        <div class="customize-title"></div>
      </div>
      <div class="customize-sections" hidden></div>
      <div class="customize-avatar-card" hidden>
        <div class="customize-avatar"></div>
        <div class="customize-avatar-caption"></div>
      </div>
      <div class="customize-color-panel" hidden>
        <div class="customize-panel-head">
          <div class="customize-panel-title"></div>
          <div class="customize-panel-blurb"></div>
        </div>
        <div class="customize-color-row" data-row="0"><div class="customize-row-label"></div></div>
        <div class="customize-color-row" data-row="1"><div class="customize-row-label"></div></div>
      </div>
      <template class="customize-swatch-template">
        <button class="customize-swatch" role="radio" aria-checked="false">
          <span class="customize-chip"></span>
          <span class="customize-socket"></span>
        </button>
      </template>
      <div class="toast"></div>
    </div>
  </template>`;

let restoreFetch: (() => void) | undefined;
let restoreImg: (() => void) | undefined;

before(async () => {
  restoreFetch = mockFetch({ [STRINGS_URL]: { body: STRINGS } });
  await loadStrings(STRINGS_URL);
  restoreFetch();
});

afterEach(() => {
  restoreFetch?.();
  restoreImg?.();
  restoreFetch = restoreImg = undefined;
  mock.timers.reset();
  clearStorage();
});

const NO_PICKS: Colors = { home: null, away: null };

/** What loadUniformColors loads, from the files above and the server's `picks` - the swatch fill only if `fill`. */
async function loaded(
  picks: Colors = NO_PICKS,
  fill = true,
): Promise<UniformColors> {
  restoreFetch = mockFetch({ [COLORS_URL]: COLORS });
  restoreImg = mockImages(fill ? { [SWATCH_URL]: { w: 50, h: 50 } } : {});
  return loadUniformColors(async () => picks);
}

/**
 * A Customize screen showing `level`: how many times Uniform Color asked to
 * open (answering `openAnswer`), each set of picks it asked to save (each
 * answered by calling its `answer`), its backs, and the press sounds it
 * asked for.
 */
function screenFor(level: CustomizeLevel, openAnswer?: string) {
  setBody(TEMPLATE);
  const played: string[] = [];
  let opens = 0;
  const saves: { picks: Colors; answer: (problem?: string) => void }[] = [];
  let backs = 0;
  const screen = createCustomizeScreen(
    document.getElementById("customize-template") as HTMLTemplateElement,
    level,
    {
      openColors: async () => {
        opens++;
        return openAnswer;
      },
      saveColors: (picks) =>
        new Promise((answer) => saves.push({ picks, answer })),
      back: () => backs++,
    },
    (name) => played.push(name),
  );
  const find = (selector: string) =>
    screen.element.querySelector(selector) as HTMLElement;
  /** The section buttons, in order. */
  const sections = () => [
    ...screen.element.querySelectorAll<HTMLElement>(".customize-section"),
  ];
  /** One row's swatches as [color name, boxed?, selected?] tuples. */
  const swatches = (player: number): [string, boolean, boolean][] => {
    const row = find(`.customize-color-row[data-row="${player}"]`);
    return [...row.querySelectorAll<HTMLElement>(".customize-swatch")].map(
      (s) => [
        s.getAttribute("aria-label")!,
        s.parentElement!.classList.contains("boxed"),
        s.getAttribute("aria-checked") === "true",
      ],
    );
  };
  const swatchNamed = (player: number, name: string) =>
    find(
      `.customize-color-row[data-row="${player}"] .customize-swatch[aria-label="${name}"]`,
    );
  return {
    screen,
    played,
    opens: () => opens,
    saves,
    backs: () => backs,
    find,
    sections,
    swatches,
    swatchNamed,
  };
}

/** The Uniform Colors screen, drawn with what loadUniformColors loaded for the server's `picks`. */
async function colors(picks?: Colors) {
  return screenFor({ section: "color", loaded: await loaded(picks) });
}

/** Lets a save's answer run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// --- the section menu ----------------------------------------------------

test("the sections: the original's four, labelled from its own strings, over the shop exterior", () => {
  const { screen, find, sections } = screenFor({ section: null });
  equal(find(".customize-title").textContent, "Customize");
  deepEqual(
    sections().map((button) => button.textContent),
    ["Heroic Teams", "Avatars", "Uniform Color", "Taunts"],
  );
  ok(!find(".customize-sections").hidden);
  // Not the Uniform Colors art, nor its markup.
  ok(!screen.element.classList.contains("customize-colors"));
  ok(find(".customize-color-panel").hidden);
  ok(find(".customize-avatar-card").hidden);
});

test("the sections: Uniform Color opens Uniform Colors; the unbuilt three say so instead, and the message fades - every press sounds", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, played, opens, find, sections } = screenFor({
    section: null,
  });
  const [teams, avatars, color, taunts] = sections();

  color!.click();
  equal(opens(), 1);

  const toast = find(".toast");
  ok(!toast.classList.contains("visible"));
  teams!.click();
  equal(
    toast.textContent,
    "Heroic Teams isn't built yet - challenges pick their own team.",
  );
  avatars!.click();
  equal(
    toast.textContent,
    "Avatars aren't built yet - there's no player banner to show one on.",
  );
  taunts!.click();
  equal(toast.textContent, "Taunts aren't built yet.");
  ok(toast.classList.contains("visible"));
  equal(opens(), 1);
  deepEqual(played, Array(4).fill(SELECT_SOUND));

  mock.timers.tick(TOAST_MS);
  ok(!toast.classList.contains("visible"));
  screen.dispose!();
});

test("the sections: Uniform Color says what the app says about opening it - a sign-in that didn't work out", async () => {
  const { find, sections } = screenFor({ section: null }, "Sign-in cancelled.");
  sections()[2]!.click();
  await settle();
  equal(find(".toast").textContent, "Sign-in cancelled.");
  ok(find(".toast").classList.contains("visible"));
});

test("the sections: back goes back, help explains what the screen does, each with the press sound", () => {
  const { played, backs, find } = screenFor({ section: null });
  find(".customize-back").click();
  equal(backs(), 1);
  find(".customize-help").click();
  equal(
    find(".toast").textContent,
    "Uniform Color sets what your units wear on the board.",
  );
  deepEqual(played, [SELECT_SOUND, SELECT_SOUND]);
});

test("dispose stops a toast's pending fade", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, find } = screenFor({ section: null });
  find(".customize-help").click();
  screen.dispose!();
  mock.timers.runAll();
  ok(find(".toast").classList.contains("visible"));
});

// --- the Uniform Colors screen -------------------------------------------

test("loadUniformColors: PlayerColors.xml's palettes, the swatch fill and the player's picks; a fill that won't load fails it - a missing asset is surfaced, not papered over - as do picks that can't be fetched", async () => {
  const { fill, picks } = await loaded({ home: "Cyan", away: null });
  equal(fill.src, SWATCH_URL);
  deepEqual(picks, { home: "Cyan", away: null });
  restoreFetch!();
  restoreImg!();
  await rejects(loaded(NO_PICKS, false), /swatch art not found/);
  restoreFetch!();
  restoreImg!();
  restoreFetch = mockFetch({ [COLORS_URL]: COLORS });
  restoreImg = mockImages({ [SWATCH_URL]: { w: 50, h: 50 } });
  await rejects(
    loadUniformColors(async () => {
      throw new Error("Not logged in.");
    }),
    /Not logged in/,
  );
});

test("colors: a row per side, the palette's first color free and the rest boxed, over the color-selector art", async () => {
  const { screen, find, swatches } = await colors();

  equal(find(".customize-title").textContent, "Uniform Colors");
  equal(find(".customize-panel-title").textContent, "Custom Color");
  equal(find(".customize-panel-blurb").textContent, "Unlock it!");
  ok(screen.element.classList.contains("customize-colors"));
  ok(find(".customize-sections").hidden);
  ok(!find(".customize-color-panel").hidden);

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
    find('.customize-color-row[data-row="0"] .customize-row-label').textContent,
    "Home Color",
  );
  equal(
    find('.customize-color-row[data-row="1"] .customize-row-label').textContent,
    "Away Color",
  );
  // Each chip has its tinted fill drawn in.
  equal(screen.element.querySelectorAll(".customize-chip canvas").length, 5);
});

test("colors: the card shows the player's avatar in their primary colour, their home pick - the home side's first with none - and changes as they pick another, not an away one", async () => {
  const tint = (find: (selector: string) => HTMLElement) =>
    find(".customize-avatar").style.getPropertyValue("--team-colour");
  const fresh = await colors();
  ok(!fresh.find(".customize-avatar-card").hidden);
  equal(fresh.find(".customize-avatar-caption").textContent, "Current Avatar");
  equal(tint(fresh.find), "rgb(45, 130, 200)");

  const { find, swatchNamed } = await colors({ home: "Purple", away: "Green" });
  equal(tint(find), "rgb(140, 0, 150)");
  swatchNamed(0, "Cyan").click();
  equal(tint(find), "rgb(0, 225, 200)");
  swatchNamed(1, "Red").click();
  equal(tint(find), "rgb(0, 225, 200)");
});

test("colors: lit from the player's picks as the server has them", async () => {
  const { swatches } = await colors({ home: "Purple", away: "Green" });
  deepEqual(swatches(0), [
    ["Blue", false, false],
    ["Purple", true, true],
    ["Cyan", true, false],
  ]);
  deepEqual(swatches(1), [
    ["Red", false, false],
    ["Green", true, true],
  ]);
});

test("colors: picking a swatch lights it at once, unlights the old one, and keeps it on the player's account, both sides at once, with the press sound - nothing in the browser", async () => {
  const { played, saves, swatches, swatchNamed } = await colors();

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
  deepEqual(played, [SELECT_SOUND]);
  deepEqual(
    saves.map((save) => save.picks),
    [{ home: "Cyan", away: null }],
  );
  saves[0]!.answer();
  await settle();
  equal(swatches(0)[2]![2], true, "still lit, kept");

  // The next pick sends both sides, the earlier one kept.
  swatchNamed(1, "Green").click();
  deepEqual(saves[1]!.picks, { home: "Cyan", away: "Green" });
  equal(localStorage.length, 0);
});

test("colors: a pick the server won't keep says why, and both rows go back to the last picks it kept", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { saves, find, swatches, swatchNamed } = await colors({
    home: "Purple",
    away: null,
  });
  swatchNamed(0, "Cyan").click();
  saves[0]!.answer();
  await Promise.resolve();
  swatchNamed(1, "Green").click();
  swatchNamed(0, "Blue").click();
  deepEqual(saves[2]!.picks, { home: "Blue", away: "Green" });
  saves[2]!.answer("Failed to connect to the server.");
  await Promise.resolve();
  equal(find(".toast").textContent, "Failed to connect to the server.");
  // Back to Cyan and Red, as last kept.
  deepEqual(
    swatches(0).map(([, , lit]) => lit),
    [false, false, true],
  );
  deepEqual(
    swatches(1).map(([, , lit]) => lit),
    [true, false],
  );
});

test("colors: back goes back, help explains the screen, each with the press sound", async () => {
  const { played, backs, find } = await colors();
  find(".customize-back").click();
  equal(backs(), 1);
  find(".customize-help").click();
  equal(
    find(".toast").textContent,
    "Pick a color for each side; your units wear it on the board.",
  );
  deepEqual(played, [SELECT_SOUND, SELECT_SOUND]);
});

test("colors: a page with no 2D context still draws pickable swatches", async () => {
  const canvasProto = globalThis.HTMLCanvasElement.prototype as unknown as {
    getContext: () => unknown;
  };
  const real = canvasProto.getContext;
  canvasProto.getContext = () => null;
  try {
    const { screen, swatches } = await colors();
    equal(swatches(0).length, 3);
    equal(screen.element.querySelectorAll(".customize-chip canvas").length, 0);
  } finally {
    canvasProto.getContext = real;
  }
});

test("colors: a load that failed says why, and draws no swatches; back still goes back", () => {
  const { screen, backs, find } = screenFor({
    section: "color",
    loaded: new Error("swatch art not found: x.png"),
  });
  equal(
    find(".toast").textContent,
    "Failed to load the customize screen: swatch art not found: x.png",
  );
  ok(find(".toast").classList.contains("visible"));
  equal(screen.element.querySelectorAll(".customize-swatch").length, 0);
  equal(screen.onShow, undefined);
  find(".customize-back").click();
  equal(backs(), 1);
});
