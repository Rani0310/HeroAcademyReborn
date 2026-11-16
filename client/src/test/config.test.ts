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
  equal(PATHS.database, "HeroAcademySteam/data/database.xml");
  equal(PATHS.civs, "HeroAcademySteam/data/civs.xml");
  equal(PATHS.settings, "HeroAcademySteam/data/settings.xml");
  equal(PATHS.soundSets, "HeroAcademySteam/data/sound/SoundSets.xml");
  equal(PATHS.loadingScreen, "HeroAcademySteam/html/UI/LoadingScreen_Full.png");
  equal(
    PATHS.puzzle("challenge042"),
    "HeroAcademySteam/data/Puzzles/challenge042.xml",
  );
  equal(PATHS.gameboards, "HeroAcademySteam/data/gameboards.xml");
  equal(PATHS.data("UI/Hum-Emblem-hd.png"), "HeroAcademySteam/data/UI/Hum-Emblem-hd.png");
  // the one game-data file read from the iOS side - see config.ts
  equal(
    PATHS.challengeCategories,
    "Payload/itactics.app/Puzzles/challengesCategories.xml",
  );
  equal(
    PATHS.tutorialCategories,
    "HeroAcademySteam/data/Puzzles/tutorialsCategories.xml",
  );
  // the localized text sits with the Steam executable, not under data/
  equal(
    PATHS.strings,
    "HeroAcademySteam/itactics/en.lproj/Localizable.strings",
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
