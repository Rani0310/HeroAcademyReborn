import { test } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import { parentRoute, routeFromSearch, routeUrl } from "../routes.js";

test("routeFromSearch: login, your games, settings, the challenge menu, a division of it, a board, or else home", () => {
  deepEqual(routeFromSearch("?screen=login"), { screen: "login" });
  deepEqual(routeFromSearch("?screen=games"), { screen: "games" });
  deepEqual(routeFromSearch("?screen=settings"), { screen: "settings" });
  deepEqual(routeFromSearch("?screen=challenges"), {
    screen: "challenges",
    pack: null,
  });
  deepEqual(routeFromSearch("?screen=challenges&pack=meet-the-council"), {
    screen: "challenges",
    pack: "meet-the-council",
  });
  deepEqual(
    routeFromSearch("?screen=board&pack=meet-the-council&id=challenge001"),
    { screen: "board", pack: "meet-the-council", puzzle: "challenge001" },
  );
  deepEqual(routeFromSearch(""), { screen: "home" });
  deepEqual(routeFromSearch("?screen=nowhere"), { screen: "home" });
});

test("routeUrl: each screen's address, which routeFromSearch reads back", () => {
  equal(routeUrl({ screen: "home" }), "index.html");
  equal(routeUrl({ screen: "login" }), "index.html?screen=login");
  equal(routeUrl({ screen: "games" }), "index.html?screen=games");
  equal(routeUrl({ screen: "settings" }), "index.html?screen=settings");
  equal(
    routeUrl({ screen: "challenges", pack: null }),
    "index.html?screen=challenges",
  );
  const division = { screen: "challenges", pack: "tutorials & more" } as const;
  equal(
    routeUrl(division),
    "index.html?screen=challenges&pack=tutorials%20%26%20more",
  );
  deepEqual(
    routeFromSearch(routeUrl(division).split("index.html")[1]),
    division,
  );
});

test("routeFromSearch: a board with no division or no puzzle - an old challenge.html link", () => {
  deepEqual(routeFromSearch("?id=challenge082&screen=board"), {
    screen: "board",
    pack: null,
    puzzle: "challenge082",
  });
  deepEqual(routeFromSearch("?screen=board"), {
    screen: "board",
    pack: null,
    puzzle: "challenge000",
  });
});

test("routeUrl: a board's address, which routeFromSearch reads back", () => {
  const board = {
    screen: "board",
    pack: "meet-team-fortress",
    puzzle: "challenge108",
  } as const;
  equal(
    routeUrl(board),
    "index.html?screen=board&pack=meet-team-fortress&id=challenge108",
  );
  deepEqual(routeFromSearch(routeUrl(board).split("index.html")[1]), board);
  equal(
    routeUrl({ screen: "board", pack: null, puzzle: "sandbox humans" }),
    "index.html?screen=board&id=sandbox%20humans",
  );
});

test("parentRoute: a board goes back to its division, or to the divisions when it has none", () => {
  deepEqual(
    parentRoute({ screen: "board", pack: "tutorials", puzzle: "puzzle001" }),
    { screen: "challenges", pack: "tutorials" },
  );
  deepEqual(
    parentRoute({ screen: "board", pack: null, puzzle: "challenge082" }),
    { screen: "challenges", pack: null },
  );
});

test("parentRoute: login, your games, settings and a division go home, and home goes nowhere", () => {
  deepEqual(parentRoute({ screen: "login" }), { screen: "home" });
  deepEqual(parentRoute({ screen: "games" }), { screen: "home" });
  deepEqual(parentRoute({ screen: "settings" }), { screen: "home" });
  deepEqual(parentRoute({ screen: "challenges", pack: "tutorials" }), {
    screen: "challenges",
    pack: null,
  });
  deepEqual(parentRoute({ screen: "challenges", pack: null }), {
    screen: "home",
  });
  equal(parentRoute({ screen: "home" }), null);
});
