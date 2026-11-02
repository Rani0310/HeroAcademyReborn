import { test } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import {
  NUMBER_FADE_SECONDS,
  bannerNumber,
  barFill,
  fadeOpacity,
  fadeTo,
  fitFontSize,
  isLow,
  lowWarningOpacity,
  poolFraction,
  unitCount,
} from "../player-banner.js";

const near = (a: number, b: number) =>
  ok(Math.abs(a - b) < 1e-9, `${a} ≉ ${b}`);

const PEAK = 178 / 255;

test("NUMBER_FADE_SECONDS: the original's 0.075s", () => {
  equal(NUMBER_FADE_SECONDS, 0.075);
});

test("fadeOpacity: holds its start until it begins, goes there in a straight line over its own length, then stays", () => {
  const fade = { from: 0, to: 1, startMs: 1000, seconds: 0.075 };
  equal(fadeOpacity(fade, 900), 0);
  equal(fadeOpacity(fade, 1000), 0);
  near(fadeOpacity(fade, 1037.5), 0.5);
  equal(fadeOpacity(fade, 1075), 1);
  equal(fadeOpacity(fade, 5000), 1);
  near(fadeOpacity({ ...fade, seconds: 0.1 }, 1037.5), 0.375);
});

test("fadeTo: a new fade starts from wherever the last one had got to, and keeps its length", () => {
  const halfway = fadeTo(
    { from: 0, to: 1, startMs: 1000, seconds: 0.075 },
    0,
    1037.5,
  );
  near(halfway.from, 0.5);
  deepEqual([halfway.to, halfway.startMs, halfway.seconds], [0, 1037.5, 0.075]);
  // The same target again starts over from where it stands, as a fresh
  // CCFadeTo would.
  deepEqual(fadeTo({ from: 0, to: 1, startMs: 0, seconds: 0.1 }, 1, 2000), {
    from: 1,
    to: 1,
    startMs: 2000,
    seconds: 0.1,
  });
});

test("poolFraction: the pool's HP over its max HP, and NaN with no pool at all", () => {
  equal(
    poolFraction([
      { hp: 500, maxHp: 1000 },
      { hp: 1000, maxHp: 1000 },
    ]),
    0.75,
  );
  ok(Number.isNaN(poolFraction([])));
});

test("bannerNumber: the pool as a percentage, rounded half up", () => {
  const pool = (hp: number) => [{ hp, maxHp: 1000 }];
  equal(bannerNumber(pool(1000), true, 7), "100%");
  equal(bannerNumber(pool(750), true, 7), "75%");
  equal(bannerNumber(pool(125), true, 7), "13%");
  equal(bannerNumber(pool(124), true, 7), "12%");
  equal(bannerNumber(pool(0), true, 7), "0%");
});

test("bannerNumber: anything left in the pool shows at least 1%", () => {
  equal(bannerNumber([{ hp: 4, maxHp: 1000 }], true, 7), "1%");
});

test("bannerNumber: no pool, or the pool switched off, shows the unit count", () => {
  equal(bannerNumber([], true, 7), "7");
  equal(bannerNumber([{ hp: 0, maxHp: 0 }], true, 3), "3");
  equal(bannerNumber([{ hp: 500, maxHp: 1000 }], false, 4), "4");
});

test("unitCount: the player's standing heroes on the board, plus every hero tile held", () => {
  const keeps = { keepsPlayerInGame: true };
  const board = [
    { player: 0, knockedOut: false, stats: keeps },
    { player: 0, knockedOut: true, stats: keeps }, // knocked out
    { player: 0, knockedOut: false, stats: { keepsPlayerInGame: false } }, // a crystal
    { player: 1, knockedOut: false, stats: keeps }, // the other side's
  ];
  const tiles = ["knight", null, "potion", "archer"];
  equal(
    unitCount(board, 0, tiles, (name) => name !== "potion"),
    3,
  );
  equal(
    unitCount(board, 1, [], () => true),
    1,
  );
});

test("barFill: clamped to 0-1, and NaN (no pool) drawn full, as cocos's clampf does", () => {
  equal(barFill(0.4), 0.4);
  equal(barFill(-0.1), 0);
  equal(barFill(1.2), 1);
  equal(barFill(NaN), 1);
});

test("isLow: below a quarter, but not at it, and never for NaN", () => {
  equal(isLow(0), true);
  equal(isLow(0.2499), true);
  equal(isLow(0.25), false);
  equal(isLow(1), false);
  equal(isLow(NaN), false);
});

test("lowWarningOpacity: dark for its first 0.95s, then pulses up to 178 and back", () => {
  equal(lowWarningOpacity(-0.1), 0);
  equal(lowWarningOpacity(0), 0);
  equal(lowWarningOpacity(0.5), 0);
  near(lowWarningOpacity(0.95), 0);
  near(lowWarningOpacity(0.95 + 0.375), PEAK / 2);
  near(lowWarningOpacity(1.7), PEAK);
  near(lowWarningOpacity(1.7 + 0.475), PEAK / 2);
  near(lowWarningOpacity(1.7 + 0.95), 0);
  // Eased in and out: a quarter of the way up is well under a quarter.
  ok(lowWarningOpacity(0.95 + 0.1875) < PEAK / 4);
  near(lowWarningOpacity(3.4), PEAK);
});

test("fitFontSize: the full size when it fits, smaller a pixel at a time when not, never under the smallest", () => {
  const widthAt = (size: number) => size * 5;
  equal(fitFontSize(widthAt, 32, 16, 200), 32);
  equal(fitFontSize(widthAt, 32, 16, 100), 20);
  equal(fitFontSize(widthAt, 32, 16, 10), 16);
});
