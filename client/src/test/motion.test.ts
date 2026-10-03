import { test } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import { MOVE_SECONDS_PER_TILE, lerpPos, tileDistance } from "../motion.js";

const near = (a: number, b: number) =>
  ok(Math.abs(a - b) < 1e-9, `${a} ≉ ${b}`);

// --- lerpPos -----------------------------------------------------------

test("lerpPos: a walk's position is that fraction of the way from one tile to the other", () => {
  const from = { x: 1, y: 4 };
  const to = { x: 5, y: 2 };
  deepEqual(lerpPos(from, to, 0), { x: 1, y: 4 });
  deepEqual(lerpPos(from, to, 0.25), { x: 2, y: 3.5 });
  deepEqual(lerpPos(from, to, 1), { x: 5, y: 2 });
});

test("lerpPos: before the start or past the end, the walker stays on its end tiles", () => {
  const from = { x: 1, y: 4 };
  const to = { x: 5, y: 2 };
  deepEqual(lerpPos(from, to, -0.5), { x: 1, y: 4 });
  deepEqual(lerpPos(from, to, 1.5), { x: 5, y: 2 });
});

// --- tileDistance ------------------------------------------------------

test("tileDistance: straight-line distance in tiles, the same either way round", () => {
  equal(tileDistance({ x: 2, y: 1 }, { x: 5, y: 1 }), 3);
  equal(tileDistance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  equal(tileDistance({ x: 3, y: 4 }, { x: 0, y: 0 }), 5);
  equal(tileDistance({ x: 2, y: 2 }, { x: 2, y: 2 }), 0);
});

// --- MOVE_SECONDS_PER_TILE ---------------------------------------------

test("MOVE_SECONDS_PER_TILE: a walk takes 0.3s a tile, so long and short walks go at one speed", () => {
  // How game-controller.ts times a Move: distance x seconds per tile.
  const walk = (from: { x: number; y: number }, to: { x: number; y: number }) =>
    tileDistance(from, to) * MOVE_SECONDS_PER_TILE;
  near(walk({ x: 0, y: 0 }, { x: 1, y: 0 }), 0.3);
  near(walk({ x: 0, y: 0 }, { x: 4, y: 0 }), 1.2);
  near(walk({ x: 0, y: 0 }, { x: 3, y: 4 }), 1.5);
});
