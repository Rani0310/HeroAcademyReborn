import { test } from "node:test";
import { equal, ok } from "node:assert/strict";

import { bannerLook, bannerNameKey, bannerText } from "../big-attack-banner.js";

const near = (a: number, b: number) =>
  ok(Math.abs(a - b) < 1e-9, `${a} ≉ ${b}`);

test("bannerNameKey: the unit's PowerAttackDisplayName, or its Alt one", () => {
  equal(
    bannerNameKey("voidmonk", false),
    "Entity_voidmonk_PowerAttackDisplayName",
  );
  equal(
    bannerNameKey("archer", true),
    "Entity_archer_AltPowerAttackDisplayName",
  );
});

test("bannerText: the name with a bang, or <Big Attack>! with no name", () => {
  equal(bannerText("Fists of the Dragon"), "Fists of the Dragon!");
  equal(bannerText(""), "<Big Attack>!");
});

test("bannerLook: shows at once 5 points down, then eases 15 more over half a second", () => {
  const start = bannerLook(0)!;
  near(start.dropPoints, 5);
  equal(start.alpha, 1);
  // Exponential ease-out: most of the slide is done early.
  near(bannerLook(0.05)!.dropPoints, 5 + 15 * (1 - 2 ** -1));
  near(bannerLook(0.5)!.dropPoints, 20);
});

test("bannerLook: holds, fades over 0.2s, then is gone", () => {
  const holding = bannerLook(0.9)!;
  near(holding.dropPoints, 20);
  equal(holding.alpha, 1);
  near(bannerLook(1.1)!.alpha, 0.5);
  equal(bannerLook(1.2), null);
  equal(bannerLook(-0.1), null);
});
