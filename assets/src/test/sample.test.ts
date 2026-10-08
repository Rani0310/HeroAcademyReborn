import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";

import { sampleClip, hasTrack } from "../sample.js";
import type { Clip, Key } from "../types.js";

function key(time: number, rot = 0): Key {
  return { time, rot, tx: rot, ty: 0, sx: 1, sy: 1, alpha: 256 };
}

function clip(tracks: Record<string, Key[]>): Clip {
  return { name: "c", tracks: new Map(Object.entries(tracks)), duration: 0 };
}

test("hasTrack: whether the clip has a track for the bone", () => {
  const c = clip({ BoneRoot: [key(0)] });
  equal(hasTrack(c, "BoneRoot"), true);
  equal(hasTrack(c, "BoneHead"), false);
});

test("sampleClip: null when the bone has no track", () => {
  equal(sampleClip(clip({}), "BoneRoot", 0, false), null);
});

test("sampleClip: null when the track exists but is empty", () => {
  equal(sampleClip(clip({ BoneRoot: [] }), "BoneRoot", 0, false), null);
});

test("sampleClip: a single-key track returns that key at any time", () => {
  const only = key(3, 42);
  equal(sampleClip(clip({ B: [only] }), "B", 999, false), only);
});

test("sampleClip: clamps to the first key before the track starts", () => {
  const first = key(2, 10);
  equal(sampleClip(clip({ B: [first, key(8, 20)] }), "B", 0, false), first);
});

test("sampleClip: clamps to the last key after the track ends", () => {
  const last = key(8, 20);
  equal(sampleClip(clip({ B: [key(2, 10), last] }), "B", 100, false), last);
});

test("sampleClip: interpolates linearly between the bracketing keys", () => {
  const got = sampleClip(
    clip({ B: [key(0, 0), key(10, 100)] }),
    "B",
    2.5,
    false,
  )!;
  equal(got.time, 2.5);
  equal(got.rot, 25);
  equal(got.tx, 25); // tx tracks rot in the helper
});

test("sampleClip: stepped mode returns the earlier key without interpolating", () => {
  const a = key(0, 0);
  equal(sampleClip(clip({ B: [a, key(10, 100)] }), "B", 7, true), a);
});

test("sampleClip: with 3+ keys the search advances to the correct segment", () => {
  const keys = [key(0, 0), key(10, 100), key(20, 200), key(30, 300)];
  const got = sampleClip(clip({ B: keys }), "B", 25, false)!;
  equal(got.rot, 250); // halfway between key(20) and key(30)
});

test("sampleClip: the search stops at the second-to-last key (i < length - 2)", () => {
  const keys = [key(0, 0), key(10, 100), key(20, 200)];
  const got = sampleClip(clip({ B: keys }), "B", 15, false)!;
  equal(got.rot, 150); // bracket is key(10)..key(20), not past it
});

test("sampleClip: the search stops early when the next key is past t", () => {
  const keys = [key(0, 0), key(10, 100), key(20, 200)];
  const got = sampleClip(clip({ B: keys }), "B", 5, false)!;
  equal(got.rot, 50); // bracket is key(0)..key(10)
});

test("sampleClip: a step - two keys at one time - holds each side's value, never sampling across zero width", () => {
  const at = (keys: Key[], t: number) =>
    sampleClip(clip({ B: keys }), "B", t, false)!.tx;
  // Mid-track: the earlier value up to the step, the later one from it on.
  const middle = [key(0, 0), key(10, 100), key(10, 200), key(20, 300)];
  equal(at(middle, 5), 50);
  equal(at(middle, 10), 200);
  equal(at(middle, 15), 250);
  // At the very start, and at the very end.
  const start = [key(0, 0), key(0, 100), key(10, 200)];
  equal(at(start, 5), 150);
  const end = [key(0, 0), key(10, 100), key(10, 200)];
  equal(at(end, 5), 50);
  equal(at(end, 10), 200);
});

test("sampleClip: rotation takes the short way across the +/-180 wrap", () => {
  // An arm passing overhead: 179.6 -> -179.5 is a ~1 degree nudge, not a
  // ~359 degree spin backwards.
  const up = sampleClip(
    clip({ B: [key(0, 170), key(10, -170)] }),
    "B",
    2.5,
    false,
  )!;
  equal(up.rot, 175);
  const down = sampleClip(
    clip({ B: [key(0, -170), key(10, 170)] }),
    "B",
    2.5,
    false,
  )!;
  equal(down.rot, -175);
});

test("sampleClip: rotation unwraps deltas beyond a full turn", () => {
  const got = sampleClip(
    clip({ B: [key(0, 0), key(10, 370)] }),
    "B",
    5,
    false,
  )!;
  equal(got.rot, 5);
  const neg = sampleClip(
    clip({ B: [key(0, 0), key(10, -370)] }),
    "B",
    5,
    false,
  )!;
  equal(neg.rot, -5);
});
