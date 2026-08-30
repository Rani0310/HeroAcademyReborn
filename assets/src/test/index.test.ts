import { test } from "node:test";
import { equal } from "node:assert/strict";

import * as api from "../index.js";

test("index: re-exports the public surface of the package", () => {
  const names = [
    "resolvePart",
    "resolveTag",
    "findAnim",
    "parsePuppet",
    "parseClip",
    "sampleClip",
    "hasTrack",
    "attachmentTransformOps",
  ] as const;
  for (const name of names) {
    equal(typeof api[name], "function", `missing export: ${name}`);
  }
});
