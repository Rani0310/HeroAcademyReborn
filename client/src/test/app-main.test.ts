import { test } from "node:test";
import { deepEqual, equal, ok, rejects } from "node:assert/strict";

import { appMain, blockCopying, pause, startBoard } from "../app-main.js";
import type { ScreenStack } from "../screen-stack.js";
import type { BoardScreen } from "../bootstrap.js";

test("appMain starts the app, with startBoard starting each board's game and pause waiting on the page's own clock", async () => {
  const stack = {} as ScreenStack;
  let given: unknown[] = [];
  const started = appMain((...args) => {
    given = args;
    return stack;
  });
  equal(started, stack);
  deepEqual(given, [startBoard, pause]);
  const before = Date.now();
  await pause(30);
  ok(Date.now() - before >= 25);
});

/** Fires a cancelable `type` at `target`; whether the page cancelled it. */
function cancelled(target: EventTarget, type: string): boolean {
  const event = new Event(type, { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

/** A fresh page with an image, some art, a canvas and a text box on it. */
function page(): Document {
  const doc = document.implementation.createHTMLDocument();
  doc.body.innerHTML = `
    <img src="art.png" /><div class="art"></div><canvas></canvas>
    <input type="text" />`;
  return doc;
}

test("blockCopying stops anything on the page being dragged out of it, an image above all", () => {
  const doc = page();
  ok(!cancelled(doc.querySelector("img")!, "dragstart"));
  blockCopying(doc);
  for (const selector of ["img", ".art", "canvas", "input"]) {
    ok(cancelled(doc.querySelector(selector)!, "dragstart"), selector);
  }
});

test("blockCopying keeps the browser's menu, and its Save image, off everything but a text box, which keeps it for pasting", () => {
  const doc = page();
  ok(!cancelled(doc.querySelector("img")!, "contextmenu"));
  blockCopying(doc);
  for (const selector of ["img", ".art", "canvas", "body"]) {
    ok(cancelled(doc.querySelector(selector)!, "contextmenu"), selector);
  }
  ok(!cancelled(doc.querySelector("input")!, "contextmenu"));
});

test("appMain blocks copying on the page before it starts the app", () => {
  const img = document.body.appendChild(document.createElement("img"));
  let blockedAtStart = false;
  appMain(() => {
    blockedAtStart =
      cancelled(img, "dragstart") && cancelled(img, "contextmenu");
    return {} as ScreenStack;
  });
  img.remove();
  ok(blockedAtStart);
});

test("startBoard starts the real game on the screen it's given - so a screen without a board says so", async () => {
  // A board screen's dialog box, but no board.
  const element = document.createElement("div");
  element.innerHTML = `
    <div id="dialog-overlay">
      <div id="dialog-box"><div id="dialog-text"></div></div>
    </div>
    <div id="ending-choices"></div>`;
  const screen = {
    element,
    leave() {},
    replaceWith() {},
  } satisfies BoardScreen;
  await rejects(startBoard({ screen }), /this page is missing #board/);
});
