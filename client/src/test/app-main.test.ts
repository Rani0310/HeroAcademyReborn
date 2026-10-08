import { test } from "node:test";
import { equal, rejects } from "node:assert/strict";

import { appMain, startBoard } from "../app-main.js";
import type { ScreenStack } from "../screen-stack.js";
import type { BoardScreen } from "../bootstrap.js";

test("appMain starts the app, with startBoard starting each board's game", () => {
  const stack = {} as ScreenStack;
  let given: unknown;
  const started = appMain((board) => {
    given = board;
    return stack;
  });
  equal(started, stack);
  equal(given, startBoard);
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
