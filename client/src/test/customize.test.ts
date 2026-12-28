import { test, before, afterEach, mock } from "node:test";
import { equal, deepEqual, ok, rejects } from "node:assert/strict";

import { setBody, clearStorage, mockFetch, mockImages } from "./test-utils.js";
import {
  avatarRows,
  createCustomizeScreen,
  loadSelectAvatar,
  loadUniformColors,
  type CustomizeLevel,
  type UniformColors,
} from "../customize.js";
import { loadAvatarPacks } from "../avatars.js";
import type { Colors } from "../online.js";
import { loadStrings } from "../strings.js";
import { TOAST_MS } from "../toast.js";

const STRINGS_URL = "HeroAcademySteam/itactics/en.lproj/Localizable.strings";
const COLORS_URL = "HeroAcademySteam/data/PlayerColors.xml";
const PACKS_URL = "HeroAcademySteam/data/AvatarPacks.xml";
const SWATCH_URL = "HeroAcademySteam/data/UI/ColorSwatch_Color-hd.png";
const SELECT_SOUND = "sound/UI_Front_End_Select.mp3";
const NEWS_SOUND = "sound/Generic_Push_Button.mp3";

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

// Two packs: one of two avatars, and one of enough for two rows.
const PACKS = `<AvatarPacks>
  <AvatarPack>
    <inventoryID>FREE</inventoryID>
    <icon>UI/Avatars/Cleric_v0.jpg</icon>
    <avatar>Knight_v0.jpg</avatar>
    <avatar>Cleric_v0.jpg</avatar>
  </AvatarPack>
  <AvatarPack>
    <inventoryID>MANY</inventoryID>
    <icon>UI/Avatars/Spy_v1.jpg</icon>
    ${["Spy", "Pyro", "Medic", "Demo", "Engie", "Scout", "Heavy"]
      .map((name) => `<avatar>${name}_v1.jpg</avatar>`)
      .join("")}
  </AvatarPack>
</AvatarPacks>`;

const STRINGS = `"Customize" = "Customize";
"Select Avatar" = "Select Avatar";
"Coming Soon..." = "Coming Soon...";
"Check back here for new avatar packs!" = "Check back!";
"AvatarPack_FREE_DisplayName" = "Free Pack";
"AvatarPack_FREE_Description" = "Two of them.";
"AvatarPack_FREE_LongDescription" = "Two of them, yours free.";
"AvatarPack_MANY_DisplayName" = "Big Pack";
"AvatarPack_MANY_Description" = "Seven of them.";
"AvatarPack_MANY_LongDescription" = "Seven of them, at length.";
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
      <div class="navbar">
        <button class="navbar-button navbar-back"></button>
        <button class="navbar-button navbar-news"></button>
        <div class="navbar-title"></div>
      </div>
      <div class="customize-sections" hidden></div>
      <div class="navbar-rail" hidden></div>
      <div class="navbar-rail right" hidden></div>
      <div class="customize-pack-list" hidden></div>
      <template class="customize-pack-template">
        <button class="customize-pack">
          <img class="customize-pack-icon">
          <span class="customize-pack-name"></span>
          <span class="customize-pack-description"></span>
        </button>
      </template>
      <div class="customize-avatar-card" hidden>
        <div class="customize-avatar"></div>
        <div class="customize-avatar-caption"></div>
      </div>
      <div class="customize-avatar-panel" hidden>
        <div class="customize-pack-title"></div>
        <div class="customize-picks"></div>
        <div class="customize-pack-blurb"></div>
      </div>
      <template class="customize-pick-template">
        <button class="customize-pick" role="radio" aria-checked="false">
          <span class="customize-pick-avatar"></span>
        </button>
      </template>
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

/** What loadUniformColors loads, from the files above and the server's `colors` and `avatar` - the swatch fill only if `fill`. */
async function loaded(
  colors: Colors = NO_PICKS,
  fill = true,
  avatar: string | null = null,
): Promise<UniformColors> {
  restoreFetch = mockFetch({ [COLORS_URL]: COLORS });
  restoreImg = mockImages(fill ? { [SWATCH_URL]: { w: 50, h: 50 } } : {});
  return loadUniformColors(async () => ({ colors, avatar }));
}

/**
 * A Customize screen showing `level`: each section it asked to open
 * (answering `openAnswer`) and each pack, each set of colours and each
 * avatar it asked to save (each answered by calling its `answer`), its
 * backs, and the press sounds it asked for.
 */
function screenFor(level: CustomizeLevel, openAnswer?: string) {
  setBody(TEMPLATE);
  const played: string[] = [];
  const opens: string[] = [];
  const packs: string[] = [];
  const avatarSaves: {
    avatar: string;
    answer: (problem?: string) => void;
  }[] = [];
  const saves: { picks: Colors; answer: (problem?: string) => void }[] = [];
  let backs = 0;
  const screen = createCustomizeScreen(
    document.getElementById("customize-template") as HTMLTemplateElement,
    level,
    {
      open: async (section) => {
        opens.push(section);
        return openAnswer;
      },
      openPack: (id) => packs.push(id),
      saveAvatar: (avatar) =>
        new Promise((answer) => avatarSaves.push({ avatar, answer })),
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
    opens,
    packs,
    avatarSaves,
    saves,
    backs: () => backs,
    find,
    sections,
    swatches,
    swatchNamed,
  };
}

/** The Uniform Colors screen, drawn with what loadUniformColors loaded for the server's `picks`. */
async function colors(picks?: Colors, avatar?: string) {
  return screenFor({
    section: "color",
    loaded: await loaded(picks, true, avatar),
  });
}

/** The picture an avatar's box has been given, by its name. */
const pictured = (box: HTMLElement) =>
  /Avatars\/(\w+)-hd\.jpg/.exec(box.style.getPropertyValue("--avatar"))?.[1];
const tintOf = (box: HTMLElement) =>
  box.style.getPropertyValue("--team-colour");

/** What the screen of the pack `id` loads, for the server's `avatar` and home colour. */
async function loadedPack(
  id: string,
  avatar: string | null = null,
  home: string | null = null,
) {
  restoreFetch = mockFetch({ [COLORS_URL]: COLORS, [PACKS_URL]: PACKS });
  return loadSelectAvatar(id, async () => ({
    colors: { home, away: null },
    avatar,
  }));
}

/** That pack's screen, with each row's avatars as [label, picture, picked?]. */
async function packScreen(...picks: Parameters<typeof loadedPack>) {
  const shown = screenFor({
    section: "avatar-pack",
    loaded: await loadedPack(...picks),
  });
  const box = (button: Element) =>
    button.querySelector<HTMLElement>(".customize-pick-avatar")!;
  const rows = () =>
    [...shown.screen.element.querySelectorAll(".customize-pick-row")].map(
      (row) =>
        [...row.children].map((button) => [
          button.getAttribute("aria-label"),
          pictured(box(button)),
          button.getAttribute("aria-checked") === "true",
        ]),
    );
  return {
    ...shown,
    rows,
    /** The avatars lit as picked. */
    lit: () =>
      rows()
        .flat()
        .filter(([, , picked]) => picked)
        .map(([, name]) => name),
    boxes: () =>
      [...shown.screen.element.querySelectorAll(".customize-pick")].map(box),
    pick: (label: string) =>
      shown.find(`.customize-pick[aria-label="${label}"]`).click(),
  };
}

/** Lets a save's answer run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// --- the section menu ----------------------------------------------------

test("the sections: the original's four, labelled from its own strings, over the shop exterior", () => {
  const { screen, find, sections } = screenFor({ section: null });
  equal(find(".navbar-title").textContent, "Customize");
  deepEqual(
    sections().map((button) => button.textContent),
    ["Heroic Teams", "Avatars", "Uniform Color", "Taunts"],
  );
  ok(!find(".customize-sections").hidden);
  // Not the Uniform Colors art, nor its markup.
  ok(!screen.element.classList.contains("customize-interior"));
  ok(!screen.element.classList.contains("customize-packs"));
  ok(find(".customize-color-panel").hidden);
  ok(find(".customize-avatar-panel").hidden);
  ok(find(".customize-pack-list").hidden);
  ok(find(".customize-avatar-card").hidden);
  ok(find(".navbar-rail").hidden);
  ok(find(".navbar-rail.right").hidden);
});

test("the sections: Avatars and Uniform Color open theirs; the unbuilt two say so instead, and the message fades - every press sounds", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, played, opens, find, sections } = screenFor({
    section: null,
  });
  const [teams, avatars, color, taunts] = sections();

  avatars!.click();
  color!.click();
  deepEqual(opens, ["avatars", "color"]);

  const toast = find(".toast");
  ok(!toast.classList.contains("visible"));
  teams!.click();
  equal(
    toast.textContent,
    "Heroic Teams isn't built yet - challenges pick their own team.",
  );
  taunts!.click();
  equal(toast.textContent, "Taunts aren't built yet.");
  ok(toast.classList.contains("visible"));
  equal(opens.length, 2);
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

test("the sections: back goes back, and news isn't built yet, each with its press sound", () => {
  const { played, backs, find } = screenFor({ section: null });
  find(".navbar-back").click();
  equal(backs(), 1);
  find(".navbar-news").click();
  equal(find(".toast").textContent, "News isn't built yet.");
  deepEqual(played, [SELECT_SOUND, NEWS_SOUND]);
});

test("dispose stops a toast's pending fade", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, find } = screenFor({ section: null });
  find(".navbar-news").click();
  screen.dispose!();
  mock.timers.runAll();
  ok(find(".toast").classList.contains("visible"));
});

// --- the Uniform Colors screen -------------------------------------------

test("loadUniformColors: PlayerColors.xml's palettes, the swatch fill and the player's picks; a fill that won't load fails it - a missing asset is surfaced, not papered over - as do picks that can't be fetched", async () => {
  const { fill, picks } = await loaded({ home: "Cyan", away: null });
  equal(fill.src, SWATCH_URL);
  deepEqual(picks, { colors: { home: "Cyan", away: null }, avatar: null });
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

  equal(find(".navbar-title").textContent, "Uniform Colors");
  equal(find(".customize-panel-title").textContent, "Custom Color");
  equal(find(".customize-panel-blurb").textContent, "Unlock it!");
  ok(screen.element.classList.contains("customize-interior"));
  ok(find(".customize-sections").hidden);
  ok(find(".customize-avatar-panel").hidden);
  ok(find(".customize-pack-list").hidden);
  ok(!find(".navbar-rail").hidden);
  ok(!find(".navbar-rail.right").hidden);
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
  // None picked, it's the one every player starts with.
  equal(pictured(fresh.find(".customize-avatar")), "Knight_v0");
  const picked = await colors(NO_PICKS, "Spy_v1.jpg");
  equal(pictured(picked.find(".customize-avatar")), "Spy_v1");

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

test("colors: back goes back, and news isn't built yet, each with its press sound", async () => {
  const { played, backs, find } = await colors();
  find(".navbar-back").click();
  equal(backs(), 1);
  find(".navbar-news").click();
  equal(find(".toast").textContent, "News isn't built yet.");
  deepEqual(played, [SELECT_SOUND, NEWS_SOUND]);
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
  find(".navbar-back").click();
  equal(backs(), 1);
});

// --- the packs of avatars -------------------------------------------------

/** The Avatars screen, with the packs above. */
async function packList() {
  restoreFetch = mockFetch({ [PACKS_URL]: PACKS });
  return screenFor({
    section: "avatars",
    loaded: await loadAvatarPacks(PACKS_URL),
  });
}

test("avatars: a row for each pack, with its picture, name and description, then Coming Soon..., which opens nothing", async () => {
  const { screen, find, packs, played } = await packList();
  equal(find(".navbar-title").textContent, "Avatars");
  ok(screen.element.classList.contains("customize-packs"));
  ok(!screen.element.classList.contains("customize-interior"));
  ok(!find(".customize-pack-list").hidden);
  ok(!find(".navbar-rail").hidden);
  ok(find(".customize-sections").hidden);
  ok(find(".customize-avatar-card").hidden);
  ok(find(".customize-avatar-panel").hidden);
  ok(find(".customize-color-panel").hidden);

  const rows = [
    ...screen.element.querySelectorAll<HTMLButtonElement>(".customize-pack"),
  ];
  deepEqual(
    rows.map((row) => [
      row.querySelector("img")!.getAttribute("src"),
      row.querySelector(".customize-pack-name")!.textContent,
      row.querySelector(".customize-pack-description")!.textContent,
      row.disabled,
    ]),
    [
      [
        "HeroAcademySteam/data/UI/Avatars/Cleric_v0-hd.jpg",
        "Free Pack",
        "Two of them.",
        false,
      ],
      [
        "HeroAcademySteam/data/UI/Avatars/Spy_v1-hd.jpg",
        "Big Pack",
        "Seven of them.",
        false,
      ],
      [
        "HeroAcademySteam/data/UI/ComingSoon-RaceIcon-hd.png",
        "Coming Soon...",
        "Check back!",
        true,
      ],
    ],
  );

  rows[1]!.click();
  deepEqual(packs, ["MANY"]);
  deepEqual(played, [SELECT_SOUND]);
  rows[2]!.click();
  deepEqual(packs, ["MANY"]);
  deepEqual(played, [SELECT_SOUND]);
});

test("avatars: packs that won't load say why, with no rows; so does a pack that won't, with no avatars - back still goes back from either", () => {
  for (const section of ["avatars", "avatar-pack"] as const) {
    const { screen, backs, find } = screenFor({
      section,
      loaded: new Error("no such avatar pack: X"),
    });
    equal(
      find(".toast").textContent,
      "Failed to load the customize screen: no such avatar pack: X",
    );
    equal(
      screen.element.querySelectorAll(".customize-pack, .customize-pick")
        .length,
      0,
    );
    find(".navbar-back").click();
    equal(backs(), 1);
  }
});

// --- one pack's avatars ---------------------------------------------------

test("loadSelectAvatar: the pack asked for, and the player's picks; one there isn't fails it, as do picks that can't be fetched", async () => {
  const { pack, picks } = await loadedPack("MANY", "Spy_v1.jpg", "Cyan");
  equal(pack.id, "MANY");
  deepEqual(picks, {
    colors: { home: "Cyan", away: null },
    avatar: "Spy_v1.jpg",
  });
  await rejects(loadedPack("NONE"), /no such avatar pack: NONE/);
  await rejects(
    loadSelectAvatar("MANY", async () => {
      throw new Error("Not logged in.");
    }),
    /Not logged in/,
  );
});

test("avatarRows: up to five in a row, more in two with the odd one below, at 200 pixels or what fits 720 with 8 between", () => {
  const of = (count: number) => {
    const { rows, size } = avatarRows(Array<string>(count).fill("x"));
    return [rows.map((row) => row.length), size];
  };
  deepEqual(of(1), [[1], 200]);
  deepEqual(of(2), [[2], 200]);
  deepEqual(of(3), [[3], 200]);
  deepEqual(of(4), [[4], 174]);
  deepEqual(of(5), [[5], 137]);
  deepEqual(of(6), [[3, 3], 200]);
  deepEqual(of(9), [[4, 5], 137]);
  deepEqual(of(10), [[5, 5], 137]);
  // In order, the first of them first.
  deepEqual(avatarRows(["a", "b", "c", "d", "e", "f", "g"]).rows, [
    ["a", "b", "c"],
    ["d", "e", "f", "g"],
  ]);
});

test("avatar pack: its name and long description, and its avatars in the player's home colour, theirs lit and on the card", async () => {
  const { screen, find, rows, boxes } = await packScreen(
    "MANY",
    "Engie_v1.jpg",
    "Purple",
  );
  equal(find(".navbar-title").textContent, "Select Avatar");
  equal(find(".customize-pack-title").textContent, "Big Pack");
  equal(find(".customize-pack-blurb").textContent, "Seven of them, at length.");
  ok(screen.element.classList.contains("customize-interior"));
  ok(!find(".customize-avatar-panel").hidden);
  ok(!find(".customize-avatar-card").hidden);
  ok(!find(".navbar-rail").hidden);
  ok(find(".customize-pack-list").hidden);
  ok(find(".customize-color-panel").hidden);
  deepEqual(rows(), [
    [
      ["Spy", "Spy_v1", false],
      ["Pyro", "Pyro_v1", false],
      ["Medic", "Medic_v1", false],
    ],
    [
      ["Demo", "Demo_v1", false],
      ["Engie", "Engie_v1", true],
      ["Scout", "Scout_v1", false],
      ["Heavy", "Heavy_v1", false],
    ],
  ]);
  equal(
    find(".customize-avatar-panel").style.getPropertyValue("--size"),
    "174",
  );
  const card = find(".customize-avatar");
  equal(find(".customize-avatar-caption").textContent, "Current Avatar");
  equal(pictured(card), "Engie_v1");
  for (const box of [card, ...boxes()]) equal(tintOf(box), "rgb(140, 0, 150)");
});

test("avatar pack: a player who's picked none has the one every player starts with lit, in the home side's first colour; one from another pack is on the card, and lit nowhere", async () => {
  const fresh = await packScreen("FREE");
  deepEqual(fresh.lit(), ["Knight_v0"]);
  equal(tintOf(fresh.boxes()[0]!), "rgb(45, 130, 200)");
  const other = await packScreen("FREE", "Spy_v1.jpg");
  deepEqual(other.lit(), []);
  equal(pictured(other.find(".customize-avatar")), "Spy_v1");
});

test("avatar pack: picking one lights it, and only it, and puts it on the card at once, and keeps it on the player's account, with the press sound", async () => {
  const { find, lit, pick, avatarSaves, played } = await packScreen("FREE");
  pick("Cleric");
  deepEqual(lit(), ["Cleric_v0"]);
  equal(pictured(find(".customize-avatar")), "Cleric_v0");
  deepEqual(
    avatarSaves.map(({ avatar }) => avatar),
    ["Cleric_v0.jpg"],
  );
  deepEqual(played, [SELECT_SOUND]);
  avatarSaves[0]!.answer();
  await settle();
  deepEqual(lit(), ["Cleric_v0"]);
  ok(!find(".toast").classList.contains("visible"));
  equal(localStorage.length, 0);
});

test("avatar pack: one the server won't keep says why, and it goes back to the last it kept", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { find, lit, pick, avatarSaves } = await packScreen(
    "MANY",
    "Spy_v1.jpg",
  );
  pick("Pyro");
  avatarSaves[0]!.answer();
  await Promise.resolve();
  pick("Heavy");
  avatarSaves[1]!.answer("Failed to connect to the server.");
  await Promise.resolve();
  equal(find(".toast").textContent, "Failed to connect to the server.");
  deepEqual(lit(), ["Pyro_v1"]);
  equal(pictured(find(".customize-avatar")), "Pyro_v1");
});
