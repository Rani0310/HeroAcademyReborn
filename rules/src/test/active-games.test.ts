import { test } from "node:test";
import { equal } from "node:assert/strict";

import { MAX_ACTIVE_GAMES } from "../index.js";

test("active games: a player can have 100 going at once", () => {
  equal(MAX_ACTIVE_GAMES, 100);
});
