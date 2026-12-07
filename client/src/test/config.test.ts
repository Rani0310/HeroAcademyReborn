import { test, afterEach } from "node:test";
import { equal } from "node:assert/strict";

import {
  PATHS,
  DEFAULT_PUZZLE,
  HUMAN_PLAYER,
  LIVE_ACCOUNTS_SERVER,
  LOCAL_ACCOUNTS_SERVER,
  accountsServer,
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

test("the sign-in servers: npm start -w server's port here, Render's live one", () => {
  equal(LOCAL_ACCOUNTS_SERVER, "http://localhost:8430");
  equal(LIVE_ACCOUNTS_SERVER, "https://heroacademy-server.onrender.com");
});

test("accountsServer: a game opened from this machine signs in locally", () => {
  for (const hostname of ["localhost", "127.0.0.1", "[::1]"]) {
    equal(accountsServer(hostname), LOCAL_ACCOUNTS_SERVER, hostname);
  }
});

test("accountsServer: a game opened from anywhere else signs in on the live server", () => {
  for (const hostname of [
    "heroacademyreborn.pages.dev",
    "heroacademy.onrender.com",
    "localhost.example.com",
    "mylocalhost",
    "127.0.0.2",
    "192.168.1.20",
    "",
  ]) {
    equal(accountsServer(hostname), LIVE_ACCOUNTS_SERVER, hostname);
  }
});

test("activePuzzleId: reads ?id= from the URL", () => {
  setSearch("id=challenge042");
  equal(activePuzzleId(), "challenge042");
});

test("activePuzzleId: falls back to DEFAULT_PUZZLE for a bare link", () => {
  setSearch("");
  equal(activePuzzleId(), "challenge000");
});
