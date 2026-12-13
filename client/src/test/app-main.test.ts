import { test } from "node:test";
import { deepEqual, equal, ok, rejects } from "node:assert/strict";

import { appMain, pause, startBoard } from "../app-main.js";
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
