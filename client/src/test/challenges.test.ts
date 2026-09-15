import { test, before, afterEach, mock } from "node:test";
import { equal, ok } from "node:assert/strict";

import { setBody, clearStorage } from "./test-utils.js";
import { markCompleted } from "../progress.js";

const CHECKED = "HeroAcademySteam/data/UI/PuzzleMarker-checked-hd.png";
const UNCHECKED = "HeroAcademySteam/data/UI/PuzzleMarker-unchecked-hd.png";

const FULL_DOM = `
  <div id="toast"></div>
  <div class="row" data-civ="orcs"><img data-marker><span>Orcs</span></div>
  <div class="row" data-civ="elves"></div>
  <div id="row-collection" data-challenge-id="challenge000"><img data-marker></div>
  <button id="btn-back"></button>
  <button id="btn-help"></button>
`;

let initChallengesMenu: () => void;

before(async () => {
  // challenges.ts calls initChallengesMenu() once at module scope, so a valid
  // DOM has to exist before the import.
  setBody(FULL_DOM);
  markCompleted("challenge000");
  ({ initChallengesMenu } = await import("../challenges.js"));
});

afterEach(() => {
  mock.timers.reset();
  clearStorage();
});

test("module-scope run: a completed collection challenge shows the checked marker", () => {
  const marker = document.querySelector("#row-collection [data-marker]")!;
  equal(marker.getAttribute("src"), CHECKED);
  // civ rows get the unchecked marker; rows without one are left alone
  equal(
    document
      .querySelector('[data-civ="orcs"] [data-marker]')!
      .getAttribute("src"),
    UNCHECKED,
  );
});

test("an uncompleted collection challenge shows the unchecked marker", () => {
  clearStorage();
  setBody(FULL_DOM);
  initChallengesMenu();
  equal(
    document
      .querySelector("#row-collection [data-marker]")!
      .getAttribute("src"),
    UNCHECKED,
  );
});

test("civ rows toast when clicked, naming the civ (or 'undefined' when there's no label)", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  setBody(FULL_DOM);
  initChallengesMenu();
  const toast = document.getElementById("toast")!;

  (document.querySelector('[data-civ="orcs"]') as HTMLElement).click();
  equal(toast.textContent, "Orcs isn't built yet.");
  ok(toast.classList.contains("visible"));

  (document.querySelector('[data-civ="elves"]') as HTMLElement).click();
  equal(toast.textContent, "undefined isn't built yet.");

  mock.timers.tick(2200);
  ok(!toast.classList.contains("visible"));
});

test("collection row and nav buttons navigate; help toasts", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  setBody(FULL_DOM);
  initChallengesMenu();

  // jsdom swallows the navigation; the point is the handler runs without throwing
  (document.getElementById("row-collection") as HTMLElement).click();
  (document.getElementById("btn-back") as HTMLElement).click();

  (document.getElementById("btn-help") as HTMLElement).click();
  equal(
    document.getElementById("toast")!.textContent,
    "Pick “Challenge Collection” to play the one challenge that's implemented so far.",
  );
});

test("collection marker is left alone when the row lacks a challenge id or a marker", () => {
  // marker present, no data-challenge-id
  setBody(`
    <div id="toast"></div>
    <div id="row-collection"><img data-marker></div>
    <button id="btn-back"></button><button id="btn-help"></button>
  `);
  initChallengesMenu();
  equal(
    document
      .querySelector("#row-collection [data-marker]")!
      .hasAttribute("src"),
    false,
  );

  // data-challenge-id present, no marker element
  setBody(`
    <div id="toast"></div>
    <div id="row-collection" data-challenge-id="challenge000"></div>
    <button id="btn-back"></button><button id="btn-help"></button>
  `);
  initChallengesMenu();
  ok(document.getElementById("row-collection"));
});
