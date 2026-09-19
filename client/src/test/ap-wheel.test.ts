import { test } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import {
  AP_WHEEL_LONG_PRESS_MS,
  flashOpacity,
  gemLook,
  initialGems,
  syncGems,
} from "../ap-wheel.js";

const near = (a: number, b: number) =>
  ok(Math.abs(a - b) < 1e-9, `${a} ≉ ${b}`);

test("AP_WHEEL_LONG_PRESS_MS: the original's 0.6s hold", () => {
  equal(AP_WHEEL_LONG_PRESS_MS, 600);
});

test("initialGems: the first `ap` are lit, all already settled", () => {
  const gems = initialGems(5, 3);
  deepEqual(
    gems.map((g) => g.lit),
    [true, true, true, false, false],
  );
  deepEqual(gemLook(gems[0], 0), { scale: 1, opacity: 1 });
  equal(gemLook(gems[4], 0).opacity, 0);
});

test("syncGems: spending AP starts the spent gems going dark, together", () => {
  const gems = initialGems(5, 5);
  syncGems(gems, 3, 1000);
  deepEqual(
    gems.map((g) => [g.lit, g.startMs]),
    [
      [true, -Infinity],
      [true, -Infinity],
      [true, -Infinity],
      [false, 1000],
      [false, 1000],
    ],
  );
});

test("syncGems: regaining AP lights gems one after another, 0.15s apart", () => {
  const gems = initialGems(5, 1);
  syncGems(gems, 4, 1000);
  deepEqual(
    gems.map((g) => g.startMs),
    [-Infinity, 1000, 1150, 1300, -Infinity],
  );
  equal(gems[4].lit, false);
});

test("syncGems: an unchanged AP restarts nothing", () => {
  const gems = initialGems(5, 2);
  syncGems(gems, 2, 5000);
  ok(gems.every((g) => g.startMs === -Infinity));
});

test("syncGems: a gem caught mid-fade-out is re-lit", () => {
  const gems = initialGems(5, 5);
  syncGems(gems, 4, 1000);
  syncGems(gems, 5, 1150); // still visibly fading
  equal(gems[4].lit, true);
  equal(gems[4].startMs, 1150);
});

test("gemLook, lighting: hidden during its stagger, then eases in from 2x to 1x over 0.25s", () => {
  const gem = { lit: true, startMs: 1000 };
  equal(gemLook(gem, 900).opacity, 0);
  deepEqual(gemLook(gem, 1000), { scale: 2, opacity: 1 });
  // CCEaseIn rate 2: halfway through the time is a quarter of the way.
  near(gemLook(gem, 1125).scale, 1.75);
  deepEqual(gemLook(gem, 1250), { scale: 1, opacity: 1 });
  deepEqual(gemLook(gem, 9000), { scale: 1, opacity: 1 });
});

test("gemLook, going dark: swell to 2x over 0.1s, hold 0.1s, fade out over 0.2s", () => {
  const gem = { lit: false, startMs: 1000 };
  deepEqual(gemLook(gem, 1000), { scale: 1, opacity: 1 });
  near(gemLook(gem, 1050).scale, 1.5);
  deepEqual(gemLook(gem, 1150), { scale: 2, opacity: 1 });
  near(gemLook(gem, 1300).opacity, 0.5);
  deepEqual(gemLook(gem, 1400), { scale: 2, opacity: 0 });
  deepEqual(gemLook(gem, 9000), { scale: 2, opacity: 0 });
});

test("flashOpacity: 222/255 for 0.05s, eased out to 0 over the next 0.25s", () => {
  equal(flashOpacity(-1), 0);
  equal(flashOpacity(0), 222 / 255);
  equal(flashOpacity(49), 222 / 255);
  // CCEaseOut rate 2 = sqrt: a quarter of the way through is halfway faded.
  near(flashOpacity(50 + 62.5), (222 / 255) * 0.5);
  equal(flashOpacity(300), 0);
  equal(flashOpacity(5000), 0);
});
