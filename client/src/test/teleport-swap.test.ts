import { test } from "node:test";
import { equal, deepEqual, ok } from "node:assert/strict";

import {
  REAPPEAR_SOUND,
  SMOKE_PUFF_SECONDS,
  VANISH_SOUND,
  sampleSmokePuff,
  swapTimeline,
  teleportOpacity,
} from "../teleport-swap.js";

/** Float-tolerant equality for timeline sums like 0.4 + 0.05. */
function near(actual: number, expected: number): void {
  ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
}

test("swapTimeline: the ninja's swap, off its Ability clip's impact at 0.4", () => {
  const t = swapTimeline(0.4);
  equal(t.clipStart, 0.05);
  // The ninja fades out on its clip's impact frame...
  near(t.caster.vanish, 0.45);
  equal(t.caster.fade, 0.1);
  // ...and is back 0.4 after the fade, on the ally's tile...
  near(t.caster.arrive, 0.95);
  // ...just as the ally blinks off it, to land on the ninja's 0.1 later.
  near(t.ally.vanish, 0.95);
  equal(t.ally.fade, 0);
  near(t.ally.arrive, 1.05);
});

test("swapTimeline: smoke on the caster's tile at impact, then on both tiles as they trade", () => {
  const { smoke } = swapTimeline(0.4);
  deepEqual(
    smoke.map((s) => s.tile),
    ["caster", "ally", "caster"],
  );
  near(smoke[0].at, 0.4);
  near(smoke[1].at, 0.95);
  near(smoke[2].at, 0.95);
});

test("swapTimeline: the vanish sound as the caster fades, the second one 0.2 after it's gone", () => {
  const { sounds } = swapTimeline(0.4);
  deepEqual(
    sounds.map((s) => s.filename),
    [VANISH_SOUND, REAPPEAR_SOUND],
  );
  near(sounds[0].at, 0.45);
  near(sounds[1].at, 0.75);
});

test("teleportOpacity: solid, fading, gone, then solid again on arrival", () => {
  const caster = swapTimeline(0.4).caster;
  equal(teleportOpacity(0, caster), 1);
  equal(teleportOpacity(0.44, caster), 1);
  near(teleportOpacity(0.5, caster), 0.5);
  equal(teleportOpacity(0.6, caster), 0);
  equal(teleportOpacity(0.94, caster), 0);
  equal(teleportOpacity(0.96, caster), 1);
  equal(teleportOpacity(5, caster), 1);
});

test("teleportOpacity: a zero-length fade blinks straight off", () => {
  const ally = swapTimeline(0.4).ally;
  equal(teleportOpacity(0.94, ally), 1);
  equal(teleportOpacity(0.96, ally), 0);
  equal(teleportOpacity(1.04, ally), 0);
  equal(teleportOpacity(1.06, ally), 1);
});

test("sampleSmokePuff: nothing before it goes up or once it's gone", () => {
  equal(sampleSmokePuff(-0.01), null);
  equal(sampleSmokePuff(SMOKE_PUFF_SECONDS), null);
});

test("sampleSmokePuff: swells from its own size to 1.2x, easing out", () => {
  equal(sampleSmokePuff(0)?.scale, 1);
  // CCEaseOut rate 2 is a square root: halfway through time is ~71% grown.
  near(sampleSmokePuff(0.25)?.scale as number, 1 + 0.2 * Math.sqrt(0.5));
  ok((sampleSmokePuff(0.4999)?.scale as number) > 1.199);
});

test("sampleSmokePuff: fully opaque at once, fading out over its last 0.2s", () => {
  equal(sampleSmokePuff(0)?.opacity, 1);
  equal(sampleSmokePuff(0.3)?.opacity, 1);
  near(sampleSmokePuff(0.4)?.opacity as number, 0.5);
  ok((sampleSmokePuff(0.4999)?.opacity as number) < 0.001);
});
