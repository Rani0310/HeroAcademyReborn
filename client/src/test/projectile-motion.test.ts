import { test } from "node:test";
import { equal } from "node:assert/strict";

import {
  distanceTraveled,
  travelSeconds,
  travelFraction,
  arcLift,
  timingDistance,
} from "../projectile-motion.js";

test("distanceTraveled: constant speed is just speed*t", () => {
  equal(distanceTraveled(2, 5, 0), 10);
});

test("distanceTraveled: acceleration adds 0.5*a*t^2", () => {
  equal(distanceTraveled(10, 0, 2), 100); // 0 + 0.5*2*100
  equal(distanceTraveled(2, 5, 4), 18); // 10 + 0.5*4*4
});

test("travelSeconds: constant speed is distance/speed", () => {
  equal(travelSeconds(100, 50, 0), 2);
});

test("travelSeconds: 0 for a non-positive distance", () => {
  equal(travelSeconds(0, 50, 0), 0);
  equal(travelSeconds(-5, 50, 0), 0);
});

test("travelSeconds: 0 for a projectile with no speed and no acceleration", () => {
  equal(travelSeconds(100, 0, 0), 0);
});

test("travelSeconds: solves the accelerating case exactly (positive root of the quadratic)", () => {
  // 0.5*2*t^2 = 100 -> t = 10, starting from rest.
  equal(travelSeconds(100, 0, 2), 10);
  // Matches distanceTraveled's own inverse for a mixed speed+accel case.
  const t = travelSeconds(18, 5, 4);
  equal(Math.round(distanceTraveled(t, 5, 4) * 1000) / 1000, 18);
});

test("travelSeconds: 0 when the (negative-acceleration) quadratic has no real solution", () => {
  equal(travelSeconds(1000, 1, -10), 0);
});

test("travelSeconds: 0 when the quadratic's positive root is itself negative (moving away, decelerating further - never reaches a positive distance)", () => {
  // discriminant = 25 - 2 = 23 >= 0 (a real solution exists), but the
  // computed root itself is negative: (5 + sqrt(23)) / -1 < 0.
  equal(travelSeconds(1, -5, -1), 0);
});

test("travelFraction: 0 at the start, 1 once arrived, 0.5 at the midpoint of a constant-speed flight", () => {
  equal(travelFraction(0, 100, 50, 0), 0);
  equal(travelFraction(2, 100, 50, 0), 1);
  equal(travelFraction(1, 100, 50, 0), 0.5);
});

test("travelFraction: clamps past arrival instead of overshooting", () => {
  equal(travelFraction(10, 100, 50, 0), 1);
});

test("travelFraction: 1 for a non-positive distance (already there)", () => {
  equal(travelFraction(1, 0, 50, 0), 1);
});

test("arcLift: 0 at both ends, arcHeight at the midpoint", () => {
  equal(arcLift(0, 10), 0);
  equal(arcLift(1, 10), 0);
  equal(arcLift(0.5, 10), 10);
});

test("arcLift: 0.75 of arcHeight a quarter of the way through", () => {
  equal(arcLift(0.25, 10), 7.5); // 10*4*0.25*0.75
});

test("timingDistance: Arc+Spin overrides distance with 2x arcHeight, ignoring the real distance entirely", () => {
  equal(timingDistance(500, "arc", "spin", 10), 20);
});

test("timingDistance: any other moveType/orient combination passes the real distance through unchanged", () => {
  equal(timingDistance(5, "direct", "direction", 10), 5);
  equal(timingDistance(5, "direct", "spin", 10), 5); // Spin alone isn't enough
  equal(timingDistance(5, "arc", "direction", 10), 5); // Arc alone isn't enough
  equal(timingDistance(5, "chain", "spin", 10), 5);
});

test("timingDistance + travelSeconds together match the confirmed real numbers for axethrower and grenadier", () => {
  // axethrower: Speed=90, ArcHeight=10, no AccelerationRate -> always 20/90s,
  // regardless of the real distance (3 tiles here, arbitrarily).
  const axeDistance = timingDistance(3, "arc", "spin", 10);
  equal(Math.round(travelSeconds(axeDistance, 90, 0) * 1000) / 1000, 0.222);

  // grenadier/tf2a-demoman: Speed=200, ArcHeight=50 -> always 100/200 = 0.5s.
  const grenadeDistance = timingDistance(1, "arc", "spin", 50);
  equal(travelSeconds(grenadeDistance, 200, 0), 0.5);
});
