import { test, before, afterEach, mock } from "node:test";
import { equal, deepEqual, ok } from "node:assert/strict";

import {
  setBody,
  setSearch,
  clearStorage,
  mockFetch,
  utf16leBytes,
} from "./test-utils.js";
import { markCompleted } from "../progress.js";

const CHECKED = "HeroAcademySteam/data/UI/PuzzleMarker-checked-hd.png";
const UNCHECKED = "HeroAcademySteam/data/UI/PuzzleMarker-unchecked-hd.png";

const CATEGORIES_URL = "Payload/itactics.app/Puzzles/challengesCategories.xml";
const TUTORIALS_URL = "HeroAcademySteam/data/Puzzles/tutorialsCategories.xml";
const STRINGS_URL = "HeroAcademySteam/itactics/en.lproj/Localizable.strings";

// Shaped like the iOS challengesCategories.xml the menu reads: a division
// whose name has a Localizable.strings entry that renames it, one whose name
// has none, and the pack that was sold separately. challenge999 has no
// display name, the way puzzleX doesn't in the shipped files.
const CATEGORIES = `<category name="Challenges">
  <category name="Meet Team Fortress">
    <puzzle filename="challenge100"/>
    <puzzle filename="challenge108"/>
  </category>
  <category name="Meet the Council">
    <puzzle filename="challenge999"/>
  </category>
  <category name="Super Challenge Pack" SKU="HA_CHALLENGEPACK_1">
    <puzzle filename="challenge500"/>
  </category>
</category>`;

const TUTORIALS = `<category name="Tutorials">
  <puzzle filename="puzzle001"/>
</category>`;

const STRINGS = `"Super Challenges" = "Challenges";
"Meet Team Fortress" = "Meet Team Fortress 2";
"Super Challenge Pack" = "Challenge Collection";
"Puzzle_challenge100_DisplayName" = "Sentry Down";
"Puzzle_challenge108_DisplayName" = "Ubercharge";
"Puzzle_puzzle001_DisplayName" = "Deploying";
`;

const ROUTES = {
  [CATEGORIES_URL]: CATEGORIES,
  [TUTORIALS_URL]: TUTORIALS,
  [STRINGS_URL]: { bytes: utf16leBytes(STRINGS) },
};

const FULL_DOM = `
  <div id="topbar-title">Challenges</div>
  <button id="btn-back"></button>
  <button id="btn-help"></button>
  <div id="list"></div>
  <template id="row-template">
    <a class="row">
      <img class="marker" data-marker alt="">
      <span class="label" data-label></span>
      <span class="count" data-count></span>
    </a>
  </template>
  <div id="toast"></div>
`;

let initChallengesMenu: () => Promise<void>;
let activePackId: () => string | null;
let restore: (() => void) | undefined;

/** The rendered rows as [href, label, count, marker src] tuples. */
function rows(): string[][] {
  return [...document.querySelectorAll("#list .row")].map((row) => [
    row.getAttribute("href")!,
    row.querySelector("[data-label]")!.textContent!,
    row.querySelector("[data-count]")!.textContent!,
    row.querySelector("[data-marker]")!.getAttribute("src")!,
  ]);
}

/** Re-renders the menu from scratch against the current URL / progress. */
async function render() {
  setBody(FULL_DOM);
  restore = mockFetch(ROUTES);
  await initChallengesMenu();
}

before(async () => {
  // challenges.ts calls initChallengesMenu() once at module scope. Importing
  // with no fetch routes registered makes that first run fail, which is the
  // only way to exercise its .catch - every test below drives the module's
  // exported entry point directly instead.
  setBody(FULL_DOM);
  mock.method(console, "error", () => {});
  restore = mockFetch({});
  ({ initChallengesMenu, activePackId } = await import("../challenges.js"));
  // let the module-scope promise settle before anything asserts on the DOM
  await new Promise((resolve) => setTimeout(resolve, 0));
});

afterEach(() => {
  restore?.();
  restore = undefined;
  mock.timers.reset();
  clearStorage();
  setSearch("");
});

test("module-scope run: a failed load toasts instead of leaving a blank page", () => {
  const toast = document.getElementById("toast")!;
  ok(toast.classList.contains("visible"));
  ok(toast.textContent!.startsWith("Failed to load the challenge list:"));
  equal(document.querySelectorAll("#list .row").length, 0);
});

test("top level: one row per division, each linking to its own ?pack=", async () => {
  await render();

  equal(document.getElementById("topbar-title")!.textContent, "Challenges");
  deepEqual(rows(), [
    // the tutorials come from their own file, ahead of every pack
    ["challenges.html?pack=tutorials", "Tutorials", "0/1", UNCHECKED],
    [
      "challenges.html?pack=meet-team-fortress",
      // renamed by its Localizable.strings entry
      "Meet Team Fortress 2",
      "0/2",
      UNCHECKED,
    ],
    [
      "challenges.html?pack=meet-the-council",
      "Meet the Council",
      "0/1",
      UNCHECKED,
    ],
    [
      "challenges.html?pack=super-challenge-pack",
      // the pack's own name is a Localizable.strings key that renames it
      "Challenge Collection",
      "0/1",
      UNCHECKED,
    ],
  ]);
});

test("top level: only the storefront pack gets the paid-bar art", async () => {
  await render();

  deepEqual(
    [...document.querySelectorAll("#list .row")].map((row) =>
      row.classList.contains("bonus"),
    ),
    [false, false, false, true],
  );
});

test("top level: the tally counts beaten challenges, checking off a finished division", async () => {
  markCompleted("challenge100");
  markCompleted("challenge108");
  markCompleted("puzzle001");
  await render();

  deepEqual(
    rows().map(([, label, count, marker]) => [label, count, marker]),
    [
      ["Tutorials", "1/1", CHECKED],
      ["Meet Team Fortress 2", "2/2", CHECKED],
      ["Meet the Council", "0/1", UNCHECKED],
      ["Challenge Collection", "0/1", UNCHECKED],
    ],
  );
});

test("a division: its challenges in the file's order, linking into challenge.html", async () => {
  setSearch("pack=meet-team-fortress");
  markCompleted("challenge108");
  await render();

  equal(
    document.getElementById("topbar-title")!.textContent,
    "Meet Team Fortress 2",
  );
  deepEqual(rows(), [
    ["challenge.html?id=challenge100", "Sentry Down", "", UNCHECKED],
    ["challenge.html?id=challenge108", "Ubercharge", "", CHECKED],
  ]);
});

test("a division: a challenge with no display name is labelled with its filename", async () => {
  setSearch("pack=meet-the-council");
  await render();

  deepEqual(rows(), [
    ["challenge.html?id=challenge999", "challenge999", "", UNCHECKED],
  ]);
});

test("a division: the storefront pack's own page is an ordinary list of challenges", async () => {
  setSearch("pack=super-challenge-pack");
  await render();

  equal(
    document.getElementById("topbar-title")!.textContent,
    "Challenge Collection",
  );
  deepEqual(
    [...document.querySelectorAll("#list .row")].map((row) =>
      row.classList.contains("bonus"),
    ),
    [false],
  );
});

test("an unknown ?pack= falls back to the list of divisions", async () => {
  setSearch("pack=meet-the-goblins");
  await render();

  deepEqual(
    rows().map(([href]) => href),
    [
      "challenges.html?pack=tutorials",
      "challenges.html?pack=meet-team-fortress",
      "challenges.html?pack=meet-the-council",
      "challenges.html?pack=super-challenge-pack",
    ],
  );
});

test("activePackId: reads ?pack= from the URL, null without one", () => {
  setSearch("pack=meet-team-fortress");
  equal(activePackId(), "meet-team-fortress");
  setSearch("");
  equal(activePackId(), null);
});

test("top level: back goes home, help explains the divisions", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  await render();

  // jsdom swallows the navigation; the point is the handler runs without throwing
  (document.getElementById("btn-back") as HTMLElement).click();

  (document.getElementById("btn-help") as HTMLElement).click();
  const toast = document.getElementById("toast")!;
  equal(
    toast.textContent,
    "Pick a challenge pack to see the challenges inside it.",
  );
  ok(toast.classList.contains("visible"));

  mock.timers.tick(2200);
  ok(!toast.classList.contains("visible"));
});

test("a division: back goes up a level, help explains the challenge rows", async () => {
  setSearch("pack=meet-team-fortress");
  await render();

  (document.getElementById("btn-back") as HTMLElement).click();

  (document.getElementById("btn-help") as HTMLElement).click();
  equal(
    document.getElementById("toast")!.textContent,
    "Pick a challenge to play it. Beaten ones get a checkmark.",
  );
});
