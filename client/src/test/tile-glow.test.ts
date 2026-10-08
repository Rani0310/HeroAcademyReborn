import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";

import {
  updateTileGlow,
  TILE_GLOW_FADE_MS,
  type TileGlowFade,
} from "../tile-glow.js";

const lit = (...keys: string[]) => new Set(keys);

test("updateTileGlow: a newly lit tile fades in over TILE_GLOW_FADE_MS, then stays full", () => {
  const fades = new Map<string, TileGlowFade>();
  deepEqual(updateTileGlow(fades, lit("1,1"), 1000), new Map([["1,1", 0]]));
  equal(
    updateTileGlow(fades, lit("1,1"), 1000 + TILE_GLOW_FADE_MS / 2).get("1,1"),
    0.5,
  );
  equal(
    updateTileGlow(fades, lit("1,1"), 1000 + TILE_GLOW_FADE_MS).get("1,1"),
    1,
  );
  equal(updateTileGlow(fades, lit("1,1"), 5000).get("1,1"), 1);
});

test("updateTileGlow: a tile no longer lit fades out, then drops out of the state", () => {
  const fades = new Map<string, TileGlowFade>();
  updateTileGlow(fades, lit("1,1"), 0);
  updateTileGlow(fades, lit("1,1"), TILE_GLOW_FADE_MS); // fully in
  const t0 = 1000;
  equal(updateTileGlow(fades, lit(), t0).get("1,1"), 1);
  equal(
    updateTileGlow(fades, lit(), t0 + TILE_GLOW_FADE_MS / 4).get("1,1"),
    0.75,
  );
  deepEqual(updateTileGlow(fades, lit(), t0 + TILE_GLOW_FADE_MS), new Map());
  equal(fades.size, 0);
});

test("updateTileGlow: lit again mid-fade, a tile picks up from where it had got to", () => {
  const fades = new Map<string, TileGlowFade>();
  updateTileGlow(fades, lit("2,3"), 0);
  updateTileGlow(fades, lit("2,3"), TILE_GLOW_FADE_MS); // full
  updateTileGlow(fades, lit(), 1000); // start fading out
  // Half-way out, lit again: climbs back from 0.5, not from 0.
  equal(
    updateTileGlow(fades, lit("2,3"), 1000 + TILE_GLOW_FADE_MS / 2).get("2,3"),
    0.5,
  );
  equal(
    updateTileGlow(fades, lit("2,3"), 1000 + TILE_GLOW_FADE_MS).get("2,3"),
    1,
  );
});
