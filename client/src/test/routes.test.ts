import { test } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import {
  challengeUrl,
  parentRoute,
  routeFromSearch,
  routeUrl,
} from "../routes.js";

test("routeFromSearch: the challenge menu, a division of it, or else home", () => {
  deepEqual(routeFromSearch("?screen=challenges"), {
    screen: "challenges",
    pack: null,
  });
  deepEqual(routeFromSearch("?screen=challenges&pack=meet-the-council"), {
    screen: "challenges",
    pack: "meet-the-council",
  });
  deepEqual(routeFromSearch(""), { screen: "home" });
  deepEqual(routeFromSearch("?screen=nowhere"), { screen: "home" });
});

test("routeUrl: each screen's address, which routeFromSearch reads back", () => {
  equal(routeUrl({ screen: "home" }), "index.html");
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

test("parentRoute: a division goes up to the divisions, those to home, home nowhere", () => {
  deepEqual(parentRoute({ screen: "challenges", pack: "tutorials" }), {
    screen: "challenges",
    pack: null,
  });
  deepEqual(parentRoute({ screen: "challenges", pack: null }), {
    screen: "home",
  });
  equal(parentRoute({ screen: "home" }), null);
});

test("challengeUrl: a challenge's board", () => {
  equal(challengeUrl("challenge082"), "challenge.html?id=challenge082");
});
