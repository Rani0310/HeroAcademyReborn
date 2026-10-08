import { test } from "node:test";
import { equal, ok } from "node:assert/strict";

import {
  TILE_FLIGHT_SECONDS,
  TILE_HOP_HEIGHT_PX,
  sampleTileFlight,
} from "../tile-flight.js";

test("sampleTileFlight: nothing before it leaves or after it lands", () => {
  equal(sampleTileFlight(-0.1), null);
  equal(sampleTileFlight(TILE_FLIGHT_SECONDS), null);
  equal(sampleTileFlight(5), null);
});

test("sampleTileFlight: one hop, flat at both ends and highest in the middle", () => {
  const start = sampleTileFlight(0);
  const middle = sampleTileFlight(TILE_FLIGHT_SECONDS / 2);
  const end = sampleTileFlight(TILE_FLIGHT_SECONDS - 0.001);
  equal(start?.lift, 0);
  equal(middle?.lift, TILE_HOP_HEIGHT_PX);
  ok((end?.lift as number) < 1);
  // ...and it crosses steadily from door to slot.
  equal(start?.progress, 0);
  equal(middle?.progress, 0.5);
  ok((end?.progress as number) > 0.99);
});

test("sampleTileFlight: tumbles exactly one full turn, landing upright", () => {
  equal(sampleTileFlight(0)?.rotation, 0);
  equal(sampleTileFlight(TILE_FLIGHT_SECONDS / 2)?.rotation, Math.PI);
  const last = sampleTileFlight(TILE_FLIGHT_SECONDS - 0.0001)
    ?.rotation as number;
  ok(Math.abs(last - 2 * Math.PI) < 0.01, `${last}`);
});

test("sampleTileFlight: flies large, settling to rack size as it lands", () => {
  equal(sampleTileFlight(0)?.scale, 1.3);
  equal(sampleTileFlight(TILE_FLIGHT_SECONDS / 2)?.scale, 1.3);
  const landing = sampleTileFlight(TILE_FLIGHT_SECONDS - 0.0001)?.scale;
  ok(landing !== undefined && Math.abs(landing - 1) < 0.02, `${landing}`);
  // Settling is monotonic - it never grows again on the way in.
  let previous = 1.3;
  for (
    let t = TILE_FLIGHT_SECONDS - 0.125;
    t < TILE_FLIGHT_SECONDS;
    t += 0.005
  ) {
    const scale = sampleTileFlight(t)?.scale as number;
    ok(scale <= previous + 1e-9, `grew at ${t}`);
    previous = scale;
  }
});
