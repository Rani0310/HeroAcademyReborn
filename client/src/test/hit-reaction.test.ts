import { test } from "node:test";
import { equal } from "node:assert/strict";

import { attackAnim, damagedAnim, isDamagedAnim } from "../hit-reaction.js";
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
