import { test } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import {
  DEFAULT_MATCH_TEAM,
  parentRoute,
  routeFromSearch,
  routeUrl,
} from "../routes.js";
import type { Route } from "../routes.js";

type Match = Extract<Route, { screen: "match" }>;

test("routeFromSearch: your games, settings, the challenge menu, a division of it, a board, or else home", () => {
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
  // The old welcome screen's address, from before Play signed in directly.
  deepEqual(routeFromSearch("?screen=login"), { screen: "home" });
});

test("routeUrl: each screen's address, which routeFromSearch reads back", () => {
  equal(routeUrl({ screen: "home" }), "index.html");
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

test("routeFromSearch: a match - its board and team, the first board and civs.xml's first team when left out", () => {
  deepEqual(routeFromSearch("?screen=match&board=5&team=tf2a"), {
    screen: "match",
    board: 5,
    team: "tf2a",
  });
  deepEqual(routeFromSearch("?screen=match"), {
    screen: "match",
    board: 0,
    team: "humans",
  });
  equal(DEFAULT_MATCH_TEAM, "humans");
  // Not a board number: left for the board screen to refuse.
  ok(Number.isNaN((routeFromSearch("?screen=match&board=x") as Match).board));
});

test("routeUrl: a match's address, which routeFromSearch reads back", () => {
  const match = { screen: "match", board: 3, team: "dark elves" } as const;
  equal(routeUrl(match), "index.html?screen=match&board=3&team=dark%20elves");
  deepEqual(routeFromSearch(routeUrl(match).split("index.html")[1]), match);
});

test("routeFromSearch and routeUrl: Create Game's address, which reads back; its back goes to your games", () => {
  deepEqual(routeFromSearch("?screen=create-game"), { screen: "create-game" });
  equal(routeUrl({ screen: "create-game" }), "index.html?screen=create-game");
  deepEqual(parentRoute({ screen: "create-game" }), { screen: "games" });
});

test("routeFromSearch and routeUrl: the team picker's address, for its opponent, which reads back; its back goes to Create Game", () => {
  const route = { screen: "new-game", opponent: "Bob the Brave" } as const;
  equal(
    routeUrl(route),
    "index.html?screen=new-game&opponent=Bob%20the%20Brave",
  );
  deepEqual(routeFromSearch(routeUrl(route).split("index.html")[1]!), route);
  // Without an opponent, it's no screen at all.
  deepEqual(routeFromSearch("?screen=new-game"), { screen: "home" });
  deepEqual(parentRoute(route), { screen: "create-game" });
});

test("routeFromSearch and routeUrl: the address of the team picker for a random opponent, which reads back; its back goes to Create Game", () => {
  const route = { screen: "random-opponent" } as const;
  equal(routeUrl(route), "index.html?screen=random-opponent");
  deepEqual(routeFromSearch("?screen=random-opponent"), route);
  deepEqual(parentRoute(route), { screen: "create-game" });
});

test("routeFromSearch/routeUrl: one of the player's games, by its id; without one, home", () => {
  const route = { screen: "game", id: "g 1/2" } as const;
  equal(routeUrl(route), "index.html?screen=game&id=g%201%2F2");
  deepEqual(routeFromSearch(routeUrl(route).split("index.html")[1]), route);
  deepEqual(routeFromSearch("?screen=game"), { screen: "home" });
});

test("parentRoute: a game's board, and an invitation, go back to the games", () => {
  deepEqual(parentRoute({ screen: "game", id: "g-1" }), { screen: "games" });
  deepEqual(parentRoute({ screen: "invitation", id: "g-1" }), {
    screen: "games",
  });
});

test("routeFromSearch/routeUrl: an invitation to answer, by its game's id; without one, home", () => {
  const route = { screen: "invitation", id: "g 1" } as const;
  equal(routeUrl(route), "index.html?screen=invitation&id=g%201");
  deepEqual(routeFromSearch(routeUrl(route).split("index.html")[1]), route);
  deepEqual(routeFromSearch("?screen=invitation"), { screen: "home" });
});

test("routeFromSearch/routeUrl: a rematch's team picker, by the finished game's id and its opponent, which reads back; without either, home; its back goes to that game's board", () => {
  const route = {
    screen: "rematch",
    id: "g 1",
    opponent: "Bob the Brave",
  } as const;
  equal(
    routeUrl(route),
    "index.html?screen=rematch&id=g%201&opponent=Bob%20the%20Brave",
  );
  deepEqual(routeFromSearch(routeUrl(route).split("index.html")[1]), route);
  deepEqual(routeFromSearch("?screen=rematch&id=g1"), { screen: "home" });
  deepEqual(routeFromSearch("?screen=rematch&opponent=Bob"), {
    screen: "home",
  });
  deepEqual(parentRoute(route), { screen: "game", id: "g 1" });
});

test("parentRoute: a match goes home", () => {
  deepEqual(parentRoute({ screen: "match", board: 0, team: "humans" }), {
    screen: "home",
  });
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

test("parentRoute: your games, settings and a division go home, and home goes nowhere", () => {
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

test("routeFromSearch: Customize's menu, its Uniform Colors section, and any other section as the menu", () => {
  deepEqual(routeFromSearch("?screen=customize"), {
    screen: "customize",
    section: null,
  });
  deepEqual(routeFromSearch("?screen=customize&section=color"), {
    screen: "customize",
    section: "color",
  });
  deepEqual(routeFromSearch("?screen=customize&section=taunts"), {
    screen: "customize",
    section: null,
  });
});

test("routeUrl: Customize's addresses, which routeFromSearch reads back", () => {
  for (const [route, url] of [
    [{ screen: "customize", section: null }, "index.html?screen=customize"],
    [
      { screen: "customize", section: "color" },
      "index.html?screen=customize&section=color",
    ],
    [
      { screen: "customize", section: "avatars", pack: null },
      "index.html?screen=customize&section=avatars",
    ],
    [
      { screen: "customize", section: "avatars", pack: "A PACK&" },
      "index.html?screen=customize&section=avatars&pack=A%20PACK%26",
    ],
  ] as const) {
    equal(routeUrl(route), url);
    deepEqual(routeFromSearch(url.split("index.html")[1]!), route);
  }
});

test("parentRoute: a pack of avatars goes back to the packs, a Customize section to the Customize menu, and the menu home", () => {
  const packs = {
    screen: "customize",
    section: "avatars",
    pack: null,
  } as const;
  deepEqual(parentRoute({ ...packs, pack: "AVATARS_DE_SAMPLER" }), packs);
  deepEqual(parentRoute(packs), { screen: "customize", section: null });
  deepEqual(parentRoute({ screen: "customize", section: "color" }), {
    screen: "customize",
    section: null,
  });
  deepEqual(parentRoute({ screen: "customize", section: null }), {
    screen: "home",
  });
});
