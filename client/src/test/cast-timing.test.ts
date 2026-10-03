import { test } from "node:test";
import { ok } from "node:assert/strict";

import { castHitDelay } from "../cast-timing.js";

const near = (a: number, b: number, label: string) =>
  ok(Math.abs(a - b) < 1e-9, `${label}: ${a} ≉ ${b}`);

test("castHitDelay: the typhoon's sweep reaches a unit 0.3s in, plus 0.06s per column away", () => {
  near(castHitDelay("typhoon", 4, 4), 0.3, "cast column");
  near(castHitDelay("typhoon", 4, 6), 0.42, "two right");
  near(castHitDelay("typhoon", 4, 2), 0.42, "two left");
});

test("castHitDelay: the dragon's breath lands 0.9s in less 0.25s a column, never below 0, plus 0.3s in its own column", () => {
  near(castHitDelay("dragon", 4, 4), 1.2, "cast column");
  near(castHitDelay("dragon", 4, 5), 0.65, "one right");
  near(castHitDelay("dragon", 4, 3), 0.65, "one left");
  near(castHitDelay("dragon", 4, 7), 0.15, "three right");
  near(castHitDelay("dragon", 4, 8), 0, "four right");
  near(castHitDelay("dragon", 0, 8), 0, "far away");
});

test("castHitDelay: every other power hits everyone 0.7s in", () => {
  near(castHitDelay("inferno", 4, 4), 0.7, "inferno, cast column");
  near(castHitDelay("inferno", 4, 8), 0.7, "inferno, far");
  near(castHitDelay("shatter", 1, 2), 0.7, "shatter");
});
