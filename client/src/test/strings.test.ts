import { test } from "node:test";
import { equal } from "node:assert/strict";

import { lookupString } from "../strings.js";
import "../types.js"; // type-only module; imported so coverage accounts for it

test("lookupString: returns the localized text for a known key", () => {
  equal(
    lookupString("Challenge_Goal_TeamKill"),
    "Knock out all the enemy heroes to win!",
  );
});

test("lookupString: returns the key in brackets when it is unknown", () => {
  equal(lookupString("Nope_Missing_Key"), "[Nope_Missing_Key]");
});
