import { test, afterEach } from "node:test";
import { deepEqual } from "node:assert/strict";

import { resolveEnding } from "../ending.js";
import { mockFetch } from "./test-utils.js";

const CATEGORIES_URL = "Payload/itactics.app/Puzzles/challengesCategories.xml";
const TUTORIALS_URL = "HeroAcademySteam/data/Puzzles/tutorialsCategories.xml";

// The menu's own file shape - see challenges.test.ts. Running order inside
// a division is the file's, which is what "next" follows.
const CATEGORIES = `<category name="Challenges">
  <category name="Meet Team Fortress">
    <puzzle filename="challenge100"/>
    <puzzle filename="challenge108"/>
  </category>
</category>`;

const TUTORIALS = `<category name="Tutorials">
  <puzzle filename="puzzle001"/>
  <puzzle filename="puzzle002"/>
</category>`;

let restore: (() => void) | undefined;
afterEach(() => restore?.());

function routes() {
  restore = mockFetch({
    [CATEGORIES_URL]: CATEGORIES,
    [TUTORIALS_URL]: TUTORIALS,
  });
}

test("resolveEnding: the next challenge in the division, and back to its page", async () => {
  routes();
  deepEqual(await resolveEnding("challenge100"), {
    next: {
      screen: "board",
      pack: "meet-team-fortress",
      puzzle: "challenge108",
    },
    back: { screen: "challenges", pack: "meet-team-fortress" },
    tutorial: false,
  });
});

test("resolveEnding: the last challenge of a division has nowhere to go next", async () => {
  routes();
  deepEqual(await resolveEnding("challenge108"), {
    next: null,
    back: { screen: "challenges", pack: "meet-team-fortress" },
    tutorial: false,
  });
});

test("resolveEnding: the tutorials are a division like any other, marked as the tutorials", async () => {
  routes();
  deepEqual(await resolveEnding("puzzle001"), {
    next: { screen: "board", pack: "tutorials", puzzle: "puzzle002" },
    back: { screen: "challenges", pack: "tutorials" },
    tutorial: true,
  });
});

test("resolveEnding: a puzzle in no division at all goes back to the menu's top level", async () => {
  routes();
  deepEqual(await resolveEnding("sandbox-humans"), {
    next: null,
    back: { screen: "challenges", pack: null },
    tutorial: false,
  });
});
