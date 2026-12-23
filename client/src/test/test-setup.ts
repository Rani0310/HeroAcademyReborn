// Loaded once via `node --test --import ./dist/test-setup.js`, before any
// test file. Stands up a single jsdom environment and copies its browser
// globals (document, window, DOMParser, Node, localStorage, HTMLElement, ...)
// onto globalThis so the client modules under test - which are written for
// the browser - run unmodified under `node --test`.
//
// jsdom leaves a few things unimplemented (canvas 2D context, media
// playback); those are stubbed here so merely constructing the objects
// doesn't throw or print "Not implemented" noise. Tests that need to assert
// against them use the helpers in test-utils.ts.

import { JSDOM, VirtualConsole } from "jsdom";

// Forward console.* from the page, but swallow jsdomError events - the
// client code deliberately assigns window.location.href (navigation) and
// touches other jsdom-unimplemented corners; those would otherwise spam
// stderr with "Not implemented" on every run.
const virtualConsole = new VirtualConsole();
virtualConsole.forwardTo(console, { jsdomErrors: "none" });

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "https://localhost/",
  pretendToBeVisual: true,
  virtualConsole,
});

const { window } = dom;
const win = window as unknown as Record<string, unknown>;

/** Force a global onto globalThis even if Node already defines it read-only. */
function defineGlobal(key: string, value: unknown): void {
  try {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value,
    });
  } catch {
    // some Node globals (e.g. navigator) are non-configurable; the browser
    // code under test doesn't rely on the jsdom version of those.
  }
}

// The handful that must point at the window's versions explicitly.
defineGlobal("window", window);
defineGlobal("document", window.document);
defineGlobal("navigator", window.navigator);

// Browser APIs Node 26 also defines, but as a stub or an incompatible
// implementation (localStorage without --localstorage-file, a different
// Navigator, no-op rAF, and crucially an `Event` class jsdom's
// dispatchEvent rejects): take jsdom's version for these regardless.
const FORCE_FROM_WINDOW = [
  "localStorage",
  "sessionStorage",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "getComputedStyle",
  "location",
  "history",
  "matchMedia",
  "Event",
  "CustomEvent",
  "MouseEvent",
  "KeyboardEvent",
  "PointerEvent",
  "EventTarget",
];
for (const key of FORCE_FROM_WINDOW) {
  if (key in win) defineGlobal(key, win[key]);
}

// Everything else the window exposes that Node doesn't already have a
// (different, incompatible) global for.
for (const key of Object.getOwnPropertyNames(window)) {
  if (key in globalThis) continue;
  Object.defineProperty(globalThis, key, {
    configurable: true,
    get: () => win[key],
  });
}

// --- Stubs for jsdom's unimplemented bits -------------------------------

interface RecordedCall {
  method: string;
  args: unknown[];
}

/**
 * A no-op 2D context that records every call and property set for
 * assertions. `canvas` is the one it belongs to, which drawing code reads
 * its size from (render.ts's big-attack banner keeps its label on screen
 * with `ctx.canvas.width`).
 */
export function make2dContextStub(
  canvas?: HTMLCanvasElement,
): CanvasRenderingContext2D & {
  calls: RecordedCall[];
} {
  const calls: RecordedCall[] = [];
  const state: Record<string, unknown> = {};
  const methods = [
    "save",
    "restore",
    "translate",
    "scale",
    "rotate",
    "beginPath",
    "closePath",
    "moveTo",
    "lineTo",
    "arc",
    "rect",
    "fill",
    "stroke",
    "fillRect",
    "strokeRect",
    "clearRect",
    "fillText",
    "strokeText",
    "drawImage",
    "measureText",
    "setLineDash",
    "createLinearGradient",
    "createRadialGradient",
    "clip",
    "setTransform",
    "roundRect",
    "quadraticCurveTo",
    "bezierCurveTo",
    "ellipse",
    "getImageData",
    "putImageData",
  ];
  const ctx: Record<string, unknown> = { calls, canvas };
  // How text measures: 6 pixels a letter, and 16 up and 4 down a line,
  // whatever the size, or shares of the font's size if a test has set
  // `fontMetricsPerPixel`.
  const textMetrics = (text: string) => {
    const shares = state.fontMetricsPerPixel as
      { ascent: number; descent: number; letter: number } | undefined;
    if (!shares) {
      return {
        width: text.length * 6,
        fontBoundingBoxAscent: 16,
        fontBoundingBoxDescent: 4,
      };
    }
    const size = parseFloat(String(state.font));
    return {
      width: text.length * shares.letter * size,
      fontBoundingBoxAscent: shares.ascent * size,
      fontBoundingBoxDescent: shares.descent * size,
    };
  };
  for (const method of methods) {
    ctx[method] = (...args: unknown[]) => {
      calls.push({ method, args });
      if (method === "measureText") return textMetrics(String(args[0] ?? ""));
      if (method.startsWith("create")) return { addColorStop() {} };
      // jsdom has no pixel buffer behind a canvas, so this hands back a
      // blank one of the asked-for size - enough for code that reads,
      // rewrites and writes it back (player-colors.ts's tintedMask) to run.
      // Tests that check the rewrite itself call tintPixels directly.
      if (method === "getImageData") {
        const [, , w = 0, h = 0] = args as number[];
        return {
          width: w,
          height: h,
          data: new Uint8ClampedArray(w * h * 4),
          colorSpace: "srgb",
        };
      }
      return undefined;
    };
  }
  return new Proxy(ctx, {
    get: (obj, prop) =>
      prop in obj ? obj[prop as string] : state[prop as string],
    set: (obj, prop, value) => {
      state[prop as string] = value;
      calls.push({ method: `set:${String(prop)}`, args: [value] });
      return true;
    },
  }) as unknown as CanvasRenderingContext2D & { calls: RecordedCall[] };
}

const HtmlCanvas = window.HTMLCanvasElement as unknown as {
  prototype: { getContext: unknown };
};
HtmlCanvas.prototype.getContext = function getContext(this: HTMLCanvasElement) {
  const existing = contextFor.get(this);
  if (existing) return existing;
  const created = make2dContextStub(this);
  contextFor.set(this, created);
  return created;
};

/** Per-canvas 2D context stubs, so a test can retrieve the same one the code drew into. */
export const contextFor = new WeakMap<
  HTMLCanvasElement,
  ReturnType<typeof make2dContextStub>
>();

const media = window.HTMLMediaElement as unknown as {
  prototype: { play: unknown; pause: unknown; load: unknown };
};
media.prototype.play = () => Promise.resolve();
media.prototype.pause = () => undefined;
media.prototype.load = () => undefined;
