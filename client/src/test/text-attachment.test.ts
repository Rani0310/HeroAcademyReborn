import { test } from "node:test";
import { equal, ok, deepEqual } from "node:assert/strict";
import type { TextSpec } from "@heroacademy/assets";

import { renderTextAttachment } from "../text-attachment.js";
import { contextFor } from "./test-setup.js";

/** The shipped challenge banner's own spec - Effects/VictoryTextProgrammaticChallenge.Puppet. */
const VICTORY: TextSpec = {
  key: "Victory!",
  font: {
    config: true,
    name: "victoryEffectFont",
    size: "victoryEffectFontSize",
  },
  fill: { r: 255, g: 255, b: 255, a: 255 },
  gradient: [
    { color: { r: 35, g: 146, b: 203, a: 255 }, pos: 0.1 },
    { color: { r: 70, g: 187, b: 237, a: 255 }, pos: 0.5 },
    { color: { r: 35, g: 146, b: 203, a: 255 }, pos: 0.9 },
  ],
  outline: { r: 255, g: 255, b: 255, a: 255, width: 3 },
  shadow: { offsetX: 1.5, offsetY: 1.5, alpha: 1, brightness: 0, blur: 6 },
};

/** What the code drew, in order, as the test-setup stub recorded it. */
function drawn(canvas: HTMLCanvasElement) {
  const calls = contextFor.get(canvas)!.calls;
  return {
    calls,
    of: (method: string) => calls.filter((c) => c.method === method),
    setting: (prop: string) =>
      calls.filter((c) => c.method === `set:${prop}`).map((c) => c.args[0]),
  };
}

test("renderTextAttachment: strokes then fills the line, in the config font", () => {
  const canvas = renderTextAttachment(VICTORY, "Victory!")!;
  ok(canvas);
  const d = drawn(canvas);

  // The config font resolves to the one the puppet's own commented-out
  // tag names, at 2 canvas pixels per point (see PIXELS_PER_POINT).
  deepEqual(
    d.setting("font").at(-1),
    '150px "BlambotFXProHeavyLowerCapsBB", sans-serif',
  );
  deepEqual(
    d.of("strokeText").map((c) => c.args[0]),
    ["Victory!"],
  );
  deepEqual(
    d.of("fillText").map((c) => c.args[0]),
    ["Victory!"],
  );
  // Outline width 3 in the file is 3 visible pixels each way, so the
  // stroke is drawn at twice that in canvas pixels.
  equal(d.setting("lineWidth").at(-1), 12);
  equal(d.setting("shadowBlur").at(-1), 12);
  equal(d.setting("shadowColor").at(-1), "rgba(0, 0, 0, 1)");
});

test("renderTextAttachment: sizes the canvas around the text, with room for the outline and shadow", () => {
  const canvas = renderTextAttachment(VICTORY, "Victory!")!;
  // The stub measures 6px per character; the padding is the outline plus
  // the shadow's blur and offset, all at 2 pixels per point.
  const pad = 3 * 2 + (6 * 2 + 1.5 * 2);
  equal(canvas.width, Math.ceil("Victory!".length * 6) + Math.ceil(pad) * 2);
  ok(canvas.height > 150); // one line of 150px text, plus that padding
});

test("renderTextAttachment: a gradient runs down the whole block of text", () => {
  const canvas = renderTextAttachment(VICTORY, "Victory!")!;
  equal(drawn(canvas).of("createLinearGradient").length, 1);
});

test("renderTextAttachment: a flat fill is used when there's no gradient", () => {
  const canvas = renderTextAttachment(
    { ...VICTORY, gradient: [], outline: null, shadow: null },
    "Victory!",
  )!;
  const d = drawn(canvas);
  equal(d.of("createLinearGradient").length, 0);
  equal(d.of("strokeText").length, 0);
  equal(d.setting("fillStyle").at(-1), "rgba(255, 255, 255, 1)");
});

test("renderTextAttachment: a two-line string is drawn as two lines", () => {
  const canvas = renderTextAttachment(VICTORY, "You have been\ndefeated")!;
  deepEqual(
    drawn(canvas)
      .of("fillText")
      .map((c) => c.args[0]),
    ["You have been", "defeated"],
  );
});

test("renderTextAttachment: a literal font size is used as given", () => {
  const canvas = renderTextAttachment(
    { ...VICTORY, font: { config: false, name: "Blambot", size: "40" } },
    "Victory!",
  )!;
  equal(drawn(canvas).setting("font").at(-1), '80px "Blambot", sans-serif');
});

test("renderTextAttachment: a page with no 2D context draws nothing", () => {
  const canvasProto = globalThis.HTMLCanvasElement.prototype as unknown as {
    getContext: () => unknown;
  };
  const real = canvasProto.getContext;
  canvasProto.getContext = () => null;
  try {
    equal(renderTextAttachment(VICTORY, "Victory!"), null);
  } finally {
    canvasProto.getContext = real;
  }
});

test("renderTextAttachment: nothing to draw - no size, or no text", () => {
  equal(
    renderTextAttachment(
      { ...VICTORY, font: { config: false, name: "Blambot", size: "0" } },
      "Victory!",
    ),
    null,
  );
  equal(renderTextAttachment(VICTORY, ""), null);
});
