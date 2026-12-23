import { test, afterEach, mock } from "node:test";
import { equal, deepEqual, ok, rejects } from "node:assert/strict";

import { setBody, clearStorage, mockFetch } from "./test-utils.js";
import { markCompleted } from "../progress.js";
import { createChallengesScreen, loadChallengesMenu } from "../challenges.js";
import type { Route } from "../routes.js";
import type { ChallengeCategory } from "../types.js";
import { TOAST_MS } from "../toast.js";

const CHECKED = "HeroAcademySteam/data/UI/PuzzleMarker-checked-hd.png";
const UNCHECKED = "HeroAcademySteam/data/UI/PuzzleMarker-unchecked-hd.png";
const LOCKED = "HeroAcademySteam/data/UI/PuzzleMarker-Locked-hd.png";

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
  <category name="Strange Alliances">
    <puzzle filename="reborn001"/>
    <puzzle filename="reborn002"/>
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
"Puzzle_reborn001_DisplayName" = "Swap and Stab";
"Puzzle_reborn002_DisplayName" = "Thunder and Axe";
`;

const ROUTES = {
  [CATEGORIES_URL]: CATEGORIES,
  [TUTORIALS_URL]: TUTORIALS,
  [STRINGS_URL]: { body: STRINGS },
};

// Shaped like index.html's #challenges-template.
const TEMPLATE = `
  <template id="challenges-template">
    <div class="screen challenges-screen">
      <div class="topbar">
        <button class="btn-back"></button>
        <div class="topbar-title">Challenges</div>
        <button class="btn-help"></button>
      </div>
      <div class="list"></div>
      <template class="row-template">
        <a class="row">
          <img class="marker" data-marker alt="">
          <span class="label" data-label></span>
          <span class="count" data-count></span>
        </a>
      </template>
      <div class="toast"></div>
    </div>
  </template>`;

let restoreFetch: (() => void) | undefined;
afterEach(() => {
  restoreFetch?.();
  restoreFetch = undefined;
  mock.restoreAll();
  mock.timers.reset();
  clearStorage();
});

/** The menu, loaded from the files above. */
async function loaded(): Promise<ChallengeCategory[]> {
  restoreFetch = mockFetch(ROUTES);
  return loadChallengesMenu();
}

const BACK_SOUND = "sound/UI_Front_End_Back_Option.mp3";
const PRESS_SOUND = "sound/Generic_Push_Button.mp3";

/** A menu screen for `pack`, every route its rows and back button asked for, and the press sounds it asked for. */
function screenFor(pack: string | null, menu: ChallengeCategory[] | Error) {
  setBody(TEMPLATE);
  const played: string[] = [];
  const opened: Route[] = [];
  let backs = 0;
  const screen = createChallengesScreen(
    document.getElementById("challenges-template") as HTMLTemplateElement,
    pack,
    menu,
    { open: (route) => opened.push(route), back: () => backs++ },
    (name) => played.push(name),
  );
  const find = (selector: string) =>
    screen.element.querySelector(selector) as HTMLElement;
  /** The rendered rows as [href, label, count, marker src] tuples. */
  const rows = () =>
    [...screen.element.querySelectorAll(".list .row")].map((row) => [
      row.getAttribute("href")!,
      row.querySelector("[data-label]")!.textContent!,
      row.querySelector("[data-count]")!.textContent!,
      row.querySelector("[data-marker]")!.getAttribute("src")!,
    ]);
  return { screen, opened, backs: () => backs, find, rows, played };
}

test("loadChallengesMenu: the divisions and their challenges, named from the string table", async () => {
  const menu = await loaded();
  deepEqual(
    menu.map((category) => category.id),
    [
      "tutorials",
      "meet-team-fortress",
      "meet-the-council",
      "super-challenge-pack",
      "strange-alliances",
    ],
  );
});

test("loadChallengesMenu: a file that won't load fails the whole menu", async () => {
  restoreFetch = mockFetch({});
  await rejects(loadChallengesMenu());
});

test("the divisions: one row per division, each opening its own screen", async () => {
  const { find, rows } = screenFor(null, await loaded());
  equal(find(".topbar-title").textContent, "Challenges");
  deepEqual(rows(), [
    // the tutorials come from their own file, ahead of every pack
    [
      "index.html?screen=challenges&pack=tutorials",
      "Tutorials",
      "0/1",
      LOCKED, // not built
    ],
    [
      "index.html?screen=challenges&pack=meet-team-fortress",
      // renamed by its Localizable.strings entry
      "Meet Team Fortress 2",
      "0/2",
      UNCHECKED,
    ],
    [
      "index.html?screen=challenges&pack=meet-the-council",
      "Meet the Council",
      "0/1",
      UNCHECKED,
    ],
    [
      "index.html?screen=challenges&pack=super-challenge-pack",
      // the pack's own name is a Localizable.strings key that renames it
      "Challenge Collection",
      "0/1",
      UNCHECKED,
    ],
    // the remake's own pack, at the end of the same file
    [
      "index.html?screen=challenges&pack=strange-alliances",
      "Strange Alliances",
      "0/2",
      UNCHECKED,
    ],
  ]);
});

test("the divisions: only the storefront pack gets the paid-bar art", async () => {
  const { screen } = screenFor(null, await loaded());
  deepEqual(
    [...screen.element.querySelectorAll(".list .row")].map((row) =>
      row.classList.contains("bonus"),
    ),
    [false, false, false, true, false],
  );
});

test("the divisions: the tally counts beaten challenges, checking off a finished division; an unbuilt one keeps its padlock", async () => {
  markCompleted("challenge100");
  markCompleted("challenge108");
  markCompleted("puzzle001");
  markCompleted("challenge999");
  const { rows } = screenFor(null, await loaded());
  deepEqual(
    rows().map(([, label, count, marker]) => [label, count, marker]),
    [
      ["Tutorials", "1/1", LOCKED],
      ["Meet Team Fortress 2", "2/2", CHECKED],
      ["Meet the Council", "1/1", CHECKED],
      ["Challenge Collection", "0/1", UNCHECKED],
      ["Strange Alliances", "0/2", UNCHECKED],
    ],
  );
});

test("coming back to a division: a challenge beaten while it was covered is checked off", async () => {
  const { screen, rows } = screenFor("meet-team-fortress", await loaded());
  deepEqual(
    rows().map(([, , , marker]) => marker),
    [UNCHECKED, UNCHECKED],
  );
  markCompleted("challenge100"); // won on its board
  screen.onShow!();
  deepEqual(
    rows().map(([, , , marker]) => marker),
    [CHECKED, UNCHECKED],
  );
});

test("coming back to the divisions: their tallies catch up, checking off one now finished", async () => {
  const { screen, rows } = screenFor(null, await loaded());
  markCompleted("challenge999");
  screen.onShow!();
  deepEqual(rows()[2].slice(1), ["Meet the Council", "1/1", CHECKED]);
});

test("the divisions: a plain click opens the division's screen, with the press sound; one asking for a new tab is left to the browser", async () => {
  const { screen, opened, played } = screenFor(null, await loaded());
  const row = screen.element.querySelectorAll(".list .row")[2]!; // the Council
  const click = (init: MouseEventInit) => {
    const event = new MouseEvent("click", { cancelable: true, ...init });
    row.dispatchEvent(event);
    return event.defaultPrevented;
  };
  ok(click({ button: 0 }));
  deepEqual(opened, [{ screen: "challenges", pack: "meet-the-council" }]);
  for (const init of [
    { button: 1 },
    { button: 0, metaKey: true },
    { button: 0, ctrlKey: true },
    { button: 0, shiftKey: true },
    { button: 0, altKey: true },
  ]) {
    ok(!click(init)); // the link does its own thing
  }
  equal(opened.length, 1);
  deepEqual(played, [PRESS_SOUND]); // and only the plain click sounds
});

test("the divisions: only the Council, Dark Elves, Dwarves, Tribe, Team Fortress, Shaolin, Super Challenge Pack and the remake's own Strange Alliances open; any other has a padlock, and a plain click on it says it isn't built yet", async () => {
  // Every division the shipped files list, by its real name.
  restoreFetch = mockFetch({
    ...ROUTES,
    [CATEGORIES_URL]: `<category name="Challenges">
      <category name="Meet the Council"><puzzle filename="challenge086"/></category>
      <category name="Meet the Dark Elves"><puzzle filename="challenge006"/></category>
      <category name="Meet the Dwarves"><puzzle filename="challenge023"/></category>
      <category name="Meet the Tribe"><puzzle filename="challenge043"/></category>
      <category name="Meet Team Fortress"><puzzle filename="challenge100"/></category>
      <category name="Meet the Shaolin"><puzzle filename="challenge120"/></category>
      <category name="Super Challenge Pack" SKU="HA_CHALLENGEPACK_1"><puzzle filename="challenge500"/></category>
      <category name="Strange Alliances"><puzzle filename="reborn001"/></category>
    </category>`,
  });
  const { screen, opened, find, rows, played } = screenFor(
    null,
    await loadChallengesMenu(),
  );
  deepEqual(
    rows().map(([, , , marker]) => marker),
    [
      LOCKED,
      UNCHECKED,
      UNCHECKED,
      UNCHECKED,
      UNCHECKED,
      UNCHECKED,
      UNCHECKED,
      UNCHECKED,
      UNCHECKED,
    ],
  );
  const toast = find(".toast");
  const results = [...screen.element.querySelectorAll(".list .row")].map(
    (row) => {
      const before = opened.length;
      toast.textContent = "";
      const event = new MouseEvent("click", { cancelable: true, button: 0 });
      row.dispatchEvent(event);
      ok(event.defaultPrevented); // never followed as a link
      return opened.length > before ? opened.at(-1) : toast.textContent;
    },
  );
  deepEqual(results, [
    "Tutorials isn't built yet.",
    { screen: "challenges", pack: "meet-the-council" },
    { screen: "challenges", pack: "meet-the-dark-elves" },
    { screen: "challenges", pack: "meet-the-dwarves" },
    { screen: "challenges", pack: "meet-the-tribe" },
    { screen: "challenges", pack: "meet-team-fortress" },
    { screen: "challenges", pack: "meet-the-shaolin" },
    { screen: "challenges", pack: "super-challenge-pack" },
    { screen: "challenges", pack: "strange-alliances" },
  ]);
  ok(toast.classList.contains("visible"));
  // Every row sounds the same, built or not.
  deepEqual(played, Array(9).fill(PRESS_SOUND));
  screen.dispose!();
});

test("a division: its challenges in the file's order, each linking to its board", async () => {
  markCompleted("challenge108");
  const { find, rows } = screenFor("meet-team-fortress", await loaded());
  equal(find(".topbar-title").textContent, "Meet Team Fortress 2");
  deepEqual(rows(), [
    [
      "index.html?screen=board&pack=meet-team-fortress&id=challenge100",
      "Sentry Down",
      "",
      UNCHECKED,
    ],
    [
      "index.html?screen=board&pack=meet-team-fortress&id=challenge108",
      "Ubercharge",
      "",
      CHECKED,
    ],
  ]);
});

test("a division: a plain click on a challenge opens its board, knowing its division, with the press sound", async () => {
  const { screen, opened, played } = screenFor(
    "meet-team-fortress",
    await loaded(),
  );
  const event = new MouseEvent("click", { cancelable: true, button: 0 });
  screen.element.querySelectorAll(".list .row")[1]!.dispatchEvent(event);
  ok(event.defaultPrevented);
  deepEqual(opened, [
    { screen: "board", pack: "meet-team-fortress", puzzle: "challenge108" },
  ]);
  deepEqual(played, [PRESS_SOUND]);
});

test("a division: a challenge with no display name is labelled with its filename", async () => {
  const { rows } = screenFor("meet-the-council", await loaded());
  deepEqual(rows(), [
    [
      "index.html?screen=board&pack=meet-the-council&id=challenge999",
      "challenge999",
      "",
      UNCHECKED,
    ],
  ]);
});

test("a division: the storefront pack's own page is an ordinary list of challenges", async () => {
  const { screen, find } = screenFor("super-challenge-pack", await loaded());
  equal(find(".topbar-title").textContent, "Challenge Collection");
  deepEqual(
    [...screen.element.querySelectorAll(".list .row")].map((row) =>
      row.classList.contains("bonus"),
    ),
    [false],
  );
});

test("an unknown pack falls back to the list of divisions", async () => {
  const { rows } = screenFor("meet-the-goblins", await loaded());
  equal(rows().length, 5);
});

test("the remake's own division: its challenges in the file's order, named from the string table, each linking to its board", async () => {
  const { find, rows } = screenFor("strange-alliances", await loaded());
  equal(find(".topbar-title").textContent, "Strange Alliances");
  deepEqual(rows(), [
    [
      "index.html?screen=board&pack=strange-alliances&id=reborn001",
      "Swap and Stab",
      "",
      UNCHECKED,
    ],
    [
      "index.html?screen=board&pack=strange-alliances&id=reborn002",
      "Thunder and Axe",
      "",
      UNCHECKED,
    ],
  ]);
});

test("back asks to go back, with its own sound; help explains each level's rows, with the press sound, and fades", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const menu = await loaded();

  const top = screenFor(null, menu);
  top.find(".btn-back").click();
  equal(top.backs(), 1);
  deepEqual(top.played, [BACK_SOUND]);
  top.find(".btn-help").click();
  deepEqual(top.played, [BACK_SOUND, PRESS_SOUND]);
  const toast = top.find(".toast");
  equal(
    toast.textContent,
    "Pick a challenge pack to see the challenges inside it.",
  );
  ok(toast.classList.contains("visible"));
  mock.timers.tick(TOAST_MS);
  ok(!toast.classList.contains("visible"));
  top.screen.dispose!();

  const division = screenFor("tutorials", menu);
  division.find(".btn-help").click();
  equal(
    division.find(".toast").textContent,
    "Pick a challenge to play it. Beaten ones get a checkmark.",
  );
});

test("a menu that failed to load says why, with a working back button and no rows", () => {
  const { screen, find, rows, backs } = screenFor(
    null,
    new Error("404 Not Found"),
  );
  equal(
    find(".toast").textContent,
    "Failed to load the challenge list: 404 Not Found",
  );
  deepEqual(rows(), []);
  find(".btn-back").click();
  equal(backs(), 1);
  screen.dispose!();
});
