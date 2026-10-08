import { test, afterEach } from "node:test";
import { equal, deepEqual, ok, rejects } from "node:assert/strict";

import {
  loadPlayerColors,
  colorChoices,
  playerColor,
  setPlayerColorName,
  tintPixels,
  tintedMask,
} from "../player-colors.js";
import { mockFetch, clearStorage, breakStorage } from "./test-utils.js";

let restoreFetch: (() => void) | undefined;
let restoreStorage: (() => void) | undefined;
afterEach(() => {
  restoreFetch?.();
  restoreStorage?.();
  restoreFetch = restoreStorage = undefined;
  clearStorage();
});

// The shape of the shipped PlayerColors.xml, trimmed to two entries a side.
const COLORS_XML = `<PlayerColors>
  <home>
    <color name="Blue" red="45" green="130" blue="200"/>
    <color name="Cyan" red="0" green="225" blue="200"/>
  </home>
  <away>
    <color name="Red" red="234" green="50" blue="50"/>
    <color name="Green" red="60" green="150" blue="0"/>
  </away>
</PlayerColors>`;

function load(): Promise<void> {
  restoreFetch = mockFetch({ "PlayerColors.xml": COLORS_XML });
  return loadPlayerColors("PlayerColors.xml");
}

test("loadPlayerColors: reads the home and away palettes in file order", async () => {
  await load();
  deepEqual(
    colorChoices(0).map((c) => c.name),
    ["Blue", "Cyan"],
  );
  deepEqual(colorChoices(1)[0], { name: "Red", r: 234, g: 50, b: 50 });
  // A two-player game has no third side.
  deepEqual(colorChoices(2), []);
});

test("loadPlayerColors: rejects on a file missing a side", async () => {
  restoreFetch = mockFetch({
    "bad.xml": "<PlayerColors><home/></PlayerColors>",
  });
  await rejects(() => loadPlayerColors("bad.xml"), /<away>/);
});

test("playerColor: each side's default is its palette's first entry", async () => {
  await load();
  equal(playerColor(0)!.name, "Blue");
  equal(playerColor(1)!.name, "Red");
  equal(playerColor(2), null);
});

test("playerColor: a remembered pick wins, and an unknown one falls back to the default", async () => {
  await load();
  setPlayerColorName(0, "Cyan");
  equal(playerColor(0)!.name, "Cyan");
  // Still only that player's own palette - "Cyan" is a home colour.
  equal(playerColor(1)!.name, "Red");
  setPlayerColorName(0, "Chartreuse");
  equal(playerColor(0)!.name, "Blue");
});

test("playerColor: unreadable storage just means the default colour", async () => {
  await load();
  restoreStorage = breakStorage();
  setPlayerColorName(0, "Cyan"); // swallowed, nothing to persist to
  equal(playerColor(0)!.name, "Blue");
});

// --- tintPixels ---------------------------------------------------------

test("tintPixels: multiplies the mask's greyscale by the colour, leaving alpha alone", () => {
  // Two pixels: mid-grey at half alpha, then white at full alpha.
  const data = new Uint8ClampedArray([128, 128, 128, 127, 255, 255, 255, 255]);
  tintPixels(data, { name: "Blue", r: 45, g: 130, b: 200 });
  deepEqual(
    [...data],
    [
      Math.round((128 * 45) / 255),
      Math.round((128 * 130) / 255),
      Math.round((128 * 200) / 255),
      127,
      45,
      130,
      200,
      255,
    ],
  );
});

test("tintPixels: a fully transparent pixel stays transparent", () => {
  const data = new Uint8ClampedArray([200, 200, 200, 0]);
  tintPixels(data, { name: "Red", r: 234, g: 50, b: 50 });
  equal(data[3], 0);
});

// --- tintedMask ---------------------------------------------------------

const mask = (w = 6, h = 4) =>
  ({ width: w, height: h }) as unknown as HTMLImageElement;

test("tintedMask: draws a canvas the size of the mask, and caches it per colour", () => {
  const m = mask();
  const blue = { name: "Blue", r: 45, g: 130, b: 200 };
  const first = tintedMask(m, blue)!;
  equal(first.width, 6);
  equal(first.height, 4);
  // Sampled every animation frame - the same colour must not repaint.
  equal(tintedMask(m, blue), first);
  equal(tintedMask(m, { name: "Cyan", r: 0, g: 225, b: 200 }) === first, false);
  // A second mask gets its own cache rather than colliding on colour.
  equal(tintedMask(mask(), blue) === first, false);
});

test("tintedMask: null when the page has no 2D context to draw with", () => {
  const canvasProto = globalThis.HTMLCanvasElement.prototype as unknown as {
    getContext: () => unknown;
  };
  const real = canvasProto.getContext;
  canvasProto.getContext = () => null;
  try {
    ok(tintedMask(mask(), { name: "Blue", r: 45, g: 130, b: 200 }) === null);
  } finally {
    canvasProto.getContext = real;
  }
});
