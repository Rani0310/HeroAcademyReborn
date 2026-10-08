import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";

import { attachmentTransformOps } from "../transform.js";
import type { Attachment, Key } from "../types.js";

const key = (over: Partial<Key> = {}): Key => ({
  time: 0,
  rot: 0,
  tx: 0,
  ty: 0,
  sx: 1,
  sy: 1,
  alpha: 256,
  ...over,
});

const attachment = (over: Partial<Attachment> = {}): Attachment => ({
  name: "a",
  texturePath: "a.png",
  rotation: 0,
  tx: 0,
  ty: 0,
  ...over,
});

test("attachmentTransformOps: no rootKey -> bone, attachment, then centre-pivot ops", () => {
  const ops = attachmentTransformOps(
    key({ rot: 90, tx: 10, ty: 4, sx: 2, sy: 3 }),
    null,
    attachment({ rotation: 45, tx: 5, ty: 6 }),
    20,
    8,
  );
  deepEqual(ops, [
    { op: "translate", x: 10, y: -4 }, // key translation, Y negated
    { op: "rotate", radians: (90 * Math.PI) / 180 },
    { op: "scale", sx: 2, sy: 3 },
    { op: "translate", x: 5, y: -6 }, // attachment offset, Y negated
    { op: "rotate", radians: (-45 * Math.PI) / 180 }, // attachment rotation negated
    { op: "translate", x: -10, y: -4 }, // pivot to sprite centre (w/2, h/2)
  ]);
});

test("attachmentTransformOps: a rootKey prepends translate/rotate/scale for BoneRoot", () => {
  const ops = attachmentTransformOps(
    key(),
    key({ rot: 30, tx: 1, ty: 2, sx: 0.5, sy: 0.25 }),
    attachment(),
    2,
    2,
  );
  equal(ops.length, 9); // 3 root + 5 key/attachment + 1 pivot
  deepEqual(ops.slice(0, 3), [
    { op: "translate", x: 1, y: -2 },
    { op: "rotate", radians: (30 * Math.PI) / 180 },
    { op: "scale", sx: 0.5, sy: 0.25 },
  ]);
});
