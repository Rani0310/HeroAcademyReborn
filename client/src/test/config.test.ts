import { test, afterEach } from "node:test";
import { equal } from "node:assert/strict";

import {
  PATHS,
  DEFAULT_PUZZLE,
  HUMAN_PLAYER,
  activePuzzleId,
} from "../config.js";
import { setSearch } from "./test-utils.js";

afterEach(() => setSearch(""));

test("PATHS: data files resolve under the extracted app bundle root", () => {
  equal(PATHS.database, "Payload/itactics.app/database.xml");
  equal(PATHS.civs, "Payload/itactics.app/civs.xml");
  equal(PATHS.settings, "Payload/itactics.app/settings.xml");
  equal(
    PATHS.puzzle("challenge042"),
    "Payload/itactics.app/Puzzles/challenge042.xml",
  );
});

test("constants match the challenge000 setup", () => {
  equal(DEFAULT_PUZZLE, "challenge000");
  equal(HUMAN_PLAYER, 0);
});

test("activePuzzleId: reads ?id= from the URL", () => {
  setSearch("id=challenge042");
  equal(activePuzzleId(), "challenge042");
});

test("activePuzzleId: falls back to DEFAULT_PUZZLE for a bare link", () => {
  setSearch("");
  equal(activePuzzleId(), "challenge000");
});
