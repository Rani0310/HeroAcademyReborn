import { test } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import {
  boltOpacity,
  burstLook,
  chainHopSeconds,
  chainSchedule,
  launchFlashLook,
} from "../chain-visuals.js";

const near = (a: number, b: number) =>
  ok(Math.abs(a - b) < 1e-9, `${a} ≉ ${b}`);

test("chainHopSeconds: an attack's hops are 0.15s a hop in apart, a heal's all at once", () => {
  near(chainHopSeconds(0, true), 0);
  near(chainHopSeconds(2, true), 0.3);
  equal(chainHopSeconds(2, false), 0);
});

test("chainSchedule: three flickers per hop, alternating frames, the third flipped and lingering", () => {
  const { flickers } = chainSchedule([0], 0.75, true);
  deepEqual(
    flickers.map((f) => [f.hop, f.frame, f.flipped]),
    [
      [0, 0, false],
      [0, 1, false],
      [0, 0, true],
    ],
  );
  near(flickers[0].startSeconds, 0.75);
  near(flickers[1].startSeconds, 0.8);
  near(flickers[2].startSeconds, 0.85);
  near(flickers[0].fadeOutSeconds, 0.075);
  near(flickers[2].fadeOutSeconds, 0.5);
});

test("chainSchedule: hops further in start later and taper from 1 toward 0.6", () => {
  const { flickers, bursts } = chainSchedule([0, 1, 2], 0.5, true);
  equal(flickers.length, 9);
  deepEqual(
    bursts.map((b) => b.hop),
    [0, 1, 2],
  );
  near(bursts[0].scale, 1);
  near(bursts[1].scale, 0.6 + 0.4 * (2 / 3));
  near(bursts[2].scale, 0.6 + 0.4 / 3);
  near(bursts[2].startSeconds, 0.8);
  near(flickers[3].thickness, bursts[1].scale);
});

test("chainSchedule: two hops as far in start together, the Windblade's forks, but taper by their place in the list", () => {
  const { bursts } = chainSchedule([0, 1, 1], 0.5, true);
  deepEqual(
    bursts.map((b) => b.startSeconds),
    [0.5, 0.65, 0.65],
  );
  near(bursts[1].scale, 0.6 + 0.4 * (2 / 3));
  near(bursts[2].scale, 0.6 + 0.4 / 3);
});

test("chainSchedule: a heal's hops all start together", () => {
  const { bursts } = chainSchedule([0, 1, 2], 0.5, false);
  deepEqual(
    bursts.map((b) => b.startSeconds),
    [0.5, 0.5, 0.5],
  );
});

test("boltOpacity: pops in, fades over its fade-out, then is gone", () => {
  near(boltOpacity(0.005, 0.075)!, 0.5);
  near(boltOpacity(0.01, 0.075)!, 1);
  near(boltOpacity(0.01 + 0.0375, 0.075)!, 0.5);
  equal(boltOpacity(0.01 + 0.075, 0.075), null);
});

test("burstLook: pops in, then fades while growing to 1.75x over 0.4s", () => {
  equal(burstLook(0.005)!.scale, 1);
  near(burstLook(0.005)!.opacity, 0.5);
  const half = burstLook(0.21)!;
  near(half.scale, 1.375);
  near(half.opacity, 0.5);
  equal(burstLook(0.42), null);
});

test("launchFlashLook: grows from half size, holds 0.2s, fades over 0.2s", () => {
  deepEqual(launchFlashLook(0), { scale: 0.5, opacity: 1 });
  near(launchFlashLook(0.15)!.scale, 1);
  near(launchFlashLook(0.1)!.opacity, 1);
  near(launchFlashLook(0.3)!.opacity, 0.5);
  equal(launchFlashLook(0.4), null);
});
