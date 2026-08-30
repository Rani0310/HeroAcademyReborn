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

import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "https://localhost/",
  pretendToBeVisual: true,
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

// Browser APIs Node 26 also defines, but as a stub or a throwing getter
// (localStorage without --localstorage-file, an incompatible Navigator,
// no-op rAF): take jsdom's version for these regardless.
const FORCE_FROM_WINDOW = [
  "localStorage",
  "sessionStorage",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "getComputedStyle",
  "location",
  "history",
  "matchMedia",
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

/** A no-op 2D context that records every call and property set for assertions. */
export function make2dContextStub(): CanvasRenderingContext2D & {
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
  ];
  const ctx: Record<string, unknown> = { calls };
  for (const method of methods) {
    ctx[method] = (...args: unknown[]) => {
      calls.push({ method, args });
      if (method === "measureText")
        return { width: String(args[0] ?? "").length * 6 };
      if (method.startsWith("create")) return { addColorStop() {} };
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
  const created = make2dContextStub();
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
