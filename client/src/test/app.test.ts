import { test, before, after, mock } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import { mockFetch, setBody, setSearch, utf16leBytes } from "./test-utils.js";

const ROUTES = {
  "Payload/itactics.app/Puzzles/challengesCategories.xml": `<category name="Challenges">
      <category name="Meet the Council"><puzzle filename="challenge001"/></category>
    </category>`,
  "HeroAcademySteam/data/Puzzles/tutorialsCategories.xml": `<category name="Tutorials">
      <puzzle filename="puzzle001"/>
    </category>`,
  "HeroAcademySteam/itactics/en.lproj/Localizable.strings": {
    bytes: utf16leBytes(`"Super Challenges" = "Challenges";\n`),
  },
};

// Shaped like index.html: the frame, the music, and each screen's template.
const PAGE = `
  <audio id="menu-music"></audio>
  <div id="frame"></div>
  <template id="home-template">
    <div class="screen home-screen">
      <img class="cast" alt="">
      <button data-action="challenges">Challenges</button>
      <div class="toast"></div>
    </div>
  </template>
  <template id="challenges-template">
    <div class="screen challenges-screen">
      <button class="btn-back"></button>
      <div class="topbar-title"></div>
      <button class="btn-help"></button>
      <div class="list"></div>
      <template class="row-template">
        <a class="row"><img data-marker><span data-label></span><span data-count></span></a>
      </template>
      <div class="toast"></div>
    </div>
  </template>`;

/**
 * Lets the stack's queued changes, loads and (instant) slides run - and
 * jsdom's history.back(), whose popstate comes on a timer.
 */
const settle = async () => {
  for (let i = 0; i < 5; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
};

/** What's in the frame, bottom to top: each screen's kind and title, and whether it's covered. */
const frame = () =>
  [...document.getElementById("frame")!.children].map((screen) => {
    const kind = screen.classList.contains("home-screen") ? "home" : "menu";
    const title = screen.querySelector(".topbar-title")?.textContent;
    const covered = screen.classList.contains("covered") ? " (covered)" : "";
    return `${kind}${title ? ` "${title}"` : ""}${covered}`;
  });

const top = () =>
  document.getElementById("frame")!.lastElementChild as HTMLElement;

let restoreFetch: () => void;
before(() => {
  restoreFetch = mockFetch(ROUTES);
  mock.method(HTMLMediaElement.prototype, "play", () => Promise.resolve());
  // jsdom has no Web Animations: every slide finishes at once.
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    value: () => ({ finished: Promise.resolve() }),
  });
});
after(() => {
  restoreFetch();
  mock.restoreAll();
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  setSearch("");
});

test("app.ts: opens on the home screen, and slides through the menus and back", async () => {
  setBody(PAGE);
  setSearch("");
  window.history.replaceState(null, "", location.href);
  await import("../app.js"); // starts itself
  await settle();
  deepEqual(frame(), ["home"]);

  (top().querySelector("[data-action=challenges]") as HTMLElement).click();
  await settle();
  deepEqual(frame(), ["home (covered)", 'menu "Challenges"']);
  equal(location.search, "?screen=challenges");

  (top().querySelector(".row") as HTMLElement).click(); // the tutorials
  await settle();
  deepEqual(frame(), [
    "home (covered)",
    'menu "Challenges" (covered)',
    'menu "Tutorials"',
  ]);
  equal(location.search, "?screen=challenges&pack=tutorials");

  // The screen's own back is the browser's back, and its popstate pops it.
  (top().querySelector(".btn-back") as HTMLElement).click();
  await settle();
  deepEqual(frame(), ["home (covered)", 'menu "Challenges"']);
  equal(location.search, "?screen=challenges");
});

test("startApp: opened straight onto a division, back goes up to the divisions", async () => {
  const { startApp } = await import("../app.js");
  setBody(PAGE);
  setSearch("screen=challenges&pack=tutorials");
  window.history.replaceState(null, "", location.href);
  startApp();
  await settle();
  deepEqual(frame(), ['menu "Tutorials"']);

  (top().querySelector(".btn-back") as HTMLElement).click();
  await settle();
  deepEqual(frame(), ['menu "Challenges"']);
  equal(location.search, "?screen=challenges");
  ok(!document.getElementById("frame")!.classList.contains("sliding"));
});

test("startApp: a menu that won't load still opens, saying why", async () => {
  const { startApp } = await import("../app.js");
  restoreFetch();
  restoreFetch = mockFetch({}); // every file fails
  setBody(PAGE);
  setSearch("screen=challenges");
  window.history.replaceState(null, "", location.href);
  startApp();
  await settle();
  ok(
    top()
      .querySelector(".toast")!
      .textContent!.startsWith("Failed to load the challenge list:"),
  );
});
