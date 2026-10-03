import { test } from "node:test";
import { equal, ok } from "node:assert/strict";

import { flyoutLook } from "../flyout.js";

const near = (a: number, b: number, label = "") =>
  ok(Math.abs(a - b) < 1e-9, `${label} ${a} ≉ ${b}`);

/** The look this far through the number's 1.7s life. */
const at = (fraction: number) => flyoutLook(fraction * 1.7)!;

test("flyoutLook: nothing before the hit lands, and nothing once its 1.7s are up", () => {
  equal(flyoutLook(-0.01), null);
  equal(flyoutLook(1.7), null);
  equal(flyoutLook(5), null);
  ok(flyoutLook(1.69));
});

test("flyoutLook: starts on the unit's head, invisible", () => {
  const start = flyoutLook(0)!;
  near(start.rise, 0);
  near(start.alpha, 0);
});

test("flyoutLook: fades in over the first 14% of its life, holds, and fades out over the last 16%", () => {
  near(at(0.07).alpha, 0.5, "halfway through the fade-in");
  near(at(0.14).alpha, 1, "fully in");
  near(at(0.5).alpha, 1, "holding");
  near(at(0.84).alpha, 1, "about to fade");
  near(at(0.92).alpha, 0.5, "halfway through the fade-out");
});

test("flyoutLook: drifts up to 0.45 of a tile, overshoots, bounces back and settles", () => {
  // A quarter of the 0.75 Hz settle in, it crosses its resting height...
  near(flyoutLook(1 / 3)!.rise, 0.45, "crossing");
  // ...peaks above it half a cycle in...
  const peak = flyoutLook(2 / 3)!.rise;
  near(peak, 0.45 * (1 + Math.exp(-2)), "peak");
  ok(peak > 0.45);
  // ...dips back under it a full cycle in, and ends almost at rest.
  near(flyoutLook(4 / 3)!.rise, 0.45 * (1 - Math.exp(-4)), "dip");
  ok(Math.abs(flyoutLook(1.69)!.rise - 0.45) < 0.01, "settled");
});
