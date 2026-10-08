import { test, beforeEach, afterEach } from "node:test";
import { equal } from "node:assert/strict";

import { isCompleted, markCompleted } from "../progress.js";
import { breakStorage, clearStorage } from "./test-utils.js";

beforeEach(clearStorage);

let restoreStorage: (() => void) | undefined;
afterEach(() => {
  restoreStorage?.();
  restoreStorage = undefined;
});

test("isCompleted: false when the challenge has never been marked", () => {
  equal(isCompleted("challenge000"), false);
});

test("isCompleted: true only after markCompleted for that exact id", () => {
  markCompleted("challenge000");
  equal(isCompleted("challenge000"), true);
  equal(isCompleted("challenge001"), false);
});

test('isCompleted: a stored value other than "1" does not count as complete', () => {
  localStorage.setItem("heroacademy:completed:challenge000", "0");
  equal(isCompleted("challenge000"), false);
});

test("isCompleted: swallows a throwing storage (private browsing) and reports false", () => {
  restoreStorage = breakStorage();
  equal(isCompleted("challenge000"), false);
});

test("markCompleted: swallows a throwing storage instead of propagating", () => {
  restoreStorage = breakStorage();
  markCompleted("challenge000"); // must not throw
});
