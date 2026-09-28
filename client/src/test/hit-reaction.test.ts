import { test } from "node:test";
import { equal } from "node:assert/strict";

import {
  DAMAGE_FLYOUT_DELAY_SECONDS,
  attackAnim,
  damagedAnim,
  hitSchedule,
  isAttackAnim,
  isDamagedAnim,
} from "../hit-reaction.js";
import type { AnimName } from "../puppet-loader.js";

/** A puppet that has exactly `names` (plus nothing else). */
const has =
  (...names: AnimName[]) =>
  (name: AnimName) =>
    names.includes(name);

/** A soldier-style puppet: every clip but AttackBigMelee. */
const hasAllButBigMelee = has(
  "Attack",
  "AttackMelee",
  "AttackBig",
  "AttackUpgrade",
  "AttackThrow",
  "Damaged",
  "DamagedUpgrade",
  "DamagedMagic",
  "DamagedMagicBig",
);

test("attackAnim: a normal hit keeps the requested clip", () => {
  equal(attackAnim("Attack", false, false, hasAllButBigMelee), "Attack");
  equal(
    attackAnim("AttackMelee", false, false, hasAllButBigMelee),
    "AttackMelee",
  );
});

test("attackAnim: a big Attack becomes AttackBig", () => {
  equal(attackAnim("Attack", true, false, hasAllButBigMelee), "AttackBig");
});

test("attackAnim: a big AttackMelee becomes AttackBigMelee, or AttackBig without one", () => {
  equal(
    attackAnim("AttackMelee", true, false, has("AttackBig", "AttackBigMelee")),
    "AttackBigMelee",
  );
  equal(attackAnim("AttackMelee", true, false, hasAllButBigMelee), "AttackBig");
});

test("attackAnim: dual-wielding swings with AttackUpgrade, unless the attack is big", () => {
  equal(attackAnim("Attack", false, true, hasAllButBigMelee), "AttackUpgrade");
  equal(
    attackAnim("AttackMelee", false, true, hasAllButBigMelee),
    "AttackUpgrade",
  );
  equal(attackAnim("Attack", true, true, hasAllButBigMelee), "AttackBig");
});

test("attackAnim: the ninja's AttackThrow has no variants", () => {
  equal(
    attackAnim("AttackThrow", true, false, hasAllButBigMelee),
    "AttackThrow",
  );
  equal(
    attackAnim("AttackThrow", false, true, hasAllButBigMelee),
    "AttackThrow",
  );
});

test("attackAnim: a puppet without the chosen clip keeps its normal one", () => {
  equal(attackAnim("Attack", true, false, has("Attack")), "Attack");
  equal(
    attackAnim("AttackMelee", true, false, has("AttackMelee")),
    "AttackMelee",
  );
  equal(attackAnim("Attack", false, true, has("Attack")), "Attack");
});

test("damagedAnim: a magic hit plays DamagedMagic, or DamagedMagicBig when big", () => {
  equal(damagedAnim("Magic", false, 20, hasAllButBigMelee), "DamagedMagic");
  equal(damagedAnim("Magic", true, 0, hasAllButBigMelee), "DamagedMagicBig");
});

test("damagedAnim: a physical hit plays DamagedUpgrade on any Defense, big or not", () => {
  equal(damagedAnim("physical", false, 1, hasAllButBigMelee), "DamagedUpgrade");
  equal(damagedAnim("physical", true, 20, hasAllButBigMelee), "DamagedUpgrade");
});

test("damagedAnim: a physical hit plays Damaged on no Defense, or less than none", () => {
  equal(damagedAnim("physical", false, 0, hasAllButBigMelee), "Damaged");
  equal(damagedAnim("physical", true, -50, hasAllButBigMelee), "Damaged");
});

test("damagedAnim: a puppet with only Damaged (a crystal) plays that for every hit", () => {
  const crystal = has("Damaged");
  equal(damagedAnim("Magic", true, 0, crystal), "Damaged");
  equal(damagedAnim("physical", false, 20, crystal), "Damaged");
});

test("isDamagedAnim: every flinch, and nothing else", () => {
  equal(isDamagedAnim("Damaged"), true);
  equal(isDamagedAnim("DamagedUpgrade"), true);
  equal(isDamagedAnim("DamagedMagic"), true);
  equal(isDamagedAnim("DamagedMagicBig"), true);
  equal(isDamagedAnim("KnockedOut"), false);
  equal(isDamagedAnim("AttackBig"), false);
});

const near = (a: number, b: number) =>
  equal(Math.abs(a - b) < 1e-9, true, `${a} != ${b}`);

test("hitSchedule: one hit lands after its tag and travel, the number 0.12s later", () => {
  const { hits, flyout } = hitSchedule([0.2], 0.3, 0);
  equal(hits.length, 1);
  near(hits[0], 0.5);
  near(flyout, 0.5 + DAMAGE_FLYOUT_DELAY_SECONDS);
});

test("hitSchedule: a volley lands a hit per tag, the number after the last tag without travel", () => {
  // The gunner's big attack.
  const { hits, flyout } = hitSchedule([0.75, 1.08, 1.41, 1.75, 2.08], 0.1, 0);
  equal(hits.length, 5);
  near(hits[0], 0.85);
  near(hits[4], 2.18);
  near(flyout, 2.2);
});

test("hitSchedule: a chain hop delays everything, and no tags means a hit at 0", () => {
  const chained = hitSchedule([0.5], 0, 0.15);
  near(chained.hits[0], 0.65);
  near(chained.flyout, 0.77);
  const untagged = hitSchedule([], 0, 0);
  equal(untagged.hits.length, 1);
  near(untagged.hits[0], 0);
});

test("isAttackAnim: every swing, big or not, and nothing else", () => {
  for (const name of [
    "Attack",
    "AttackMelee",
    "AttackThrow",
    "AttackBig",
    "AttackBigMelee",
    "AttackUpgrade",
  ] as const) {
    equal(isAttackAnim(name), true, name);
  }
  equal(isAttackAnim("Ability"), false);
  equal(isAttackAnim("Damaged"), false);
});
