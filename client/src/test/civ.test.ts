import { test } from "node:test";
import { equal } from "node:assert/strict";

import { doorPuppetPath, inferCiv, tileRackTexture } from "../civ.js";
import type { CivInfo } from "../types.js";

const civ = (name: string, id: number, deck: string[]): CivInfo => ({
  name,
  id,
  actionsPerTurn: 5,
  emblem: "",
  symbol: "",
  deck,
});

const HUMANS = civ("humans", 0, ["knight", "archer", "weapon", "scroll"]);
const DARKELVES = civ("darkelves", 1, [
  "voidmonk",
  "impaler",
  "weapon",
  "scroll",
]);
const TF2 = civ("tf2a", 4, ["tf2-Scout", "tf2-Medic", "weapon"]);
const CIVS = [HUMANS, DARKELVES, TF2];

test("inferCiv: recognises a team from its own units", () => {
  equal(inferCiv(CIVS, ["voidmonk", "impaler"])?.name, "darkelves");
  equal(inferCiv(CIVS, ["knight", "archer"])?.name, "humans");
  equal(inferCiv(CIVS, ["tf2-Scout"])?.name, "tf2a");
});

test("inferCiv: shared gear doesn't drown out the units that identify a team", () => {
  equal(inferCiv(CIVS, ["weapon", "scroll", "voidmonk"])?.name, "darkelves");
});

test("inferCiv: repeats of one unit don't outvote a mixed board", () => {
  const names = ["knight", "knight", "knight", "voidmonk", "impaler"];
  equal(inferCiv(CIVS, names)?.name, "darkelves");
});

test("inferCiv: null when nothing matches any deck", () => {
  equal(inferCiv(CIVS, ["nothing", "here"]), null);
  equal(inferCiv([], ["knight"]), null);
});

test("inferCiv: a tie goes to the civ listed first", () => {
  equal(inferCiv(CIVS, ["weapon"])?.name, "humans");
});

test("doorPuppetPath / tileRackTexture: the TF2 team gets its own art", () => {
  equal(doorPuppetPath(TF2), "Effects/DoorTF201");
  equal(tileRackTexture(TF2), "TileRackTF2.png");
  equal(doorPuppetPath(HUMANS), "Effects/Door01");
  equal(tileRackTexture(HUMANS), "TileRack.png");
  equal(doorPuppetPath(null), "Effects/Door01");
  equal(tileRackTexture(null), "TileRack.png");
});
