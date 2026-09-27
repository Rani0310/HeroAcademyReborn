import { test } from "node:test";
import { equal } from "node:assert/strict";

import { bigAttackAnim, damagedAnim, isDamagedAnim } from "../hit-reaction.js";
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
  "AttackThrow",
  "Damaged",
  "DamagedUpgrade",
  "DamagedMagic",
  "DamagedMagicBig",
);

test("bigAttackAnim: Attack becomes AttackBig", () => {
  equal(bigAttackAnim("Attack", hasAllButBigMelee), "AttackBig");
});

test("bigAttackAnim: AttackMelee becomes AttackBigMelee, or AttackBig without one", () => {
  equal(
    bigAttackAnim("AttackMelee", has("AttackBig", "AttackBigMelee")),
    "AttackBigMelee",
  );
  equal(bigAttackAnim("AttackMelee", hasAllButBigMelee), "AttackBig");
});

test("bigAttackAnim: the ninja's AttackThrow has no big version", () => {
  equal(bigAttackAnim("AttackThrow", hasAllButBigMelee), "AttackThrow");
});

test("bigAttackAnim: a puppet with no AttackBig keeps its normal clip", () => {
  equal(bigAttackAnim("Attack", has("Attack")), "Attack");
  equal(bigAttackAnim("AttackMelee", has("AttackMelee")), "AttackMelee");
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
