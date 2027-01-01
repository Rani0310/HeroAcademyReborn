import { test } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import {
  ARCING_SHOVE_SECONDS,
  BIG_MAGNET_SHOVE_SECONDS,
  DAMAGE_FLYOUT_DELAY_SECONDS,
  MAGNET_SHOVE_SECONDS,
  SHOVE_SECONDS,
  arcingHop,
  attackAnim,
  damagedAnim,
  hitSchedule,
  impactCategory,
  impactEffectFor,
  isAttackAnim,
  isDamagedAnim,
  shoveProgress,
  shoveSeconds,
  lungeProgress,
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
  const { hits, delay, flyout } = hitSchedule([0.2], 0.3, 0);
  equal(hits.length, 1);
  near(hits[0], 0.5);
  near(delay, 0.5);
  near(flyout, 0.5 + DAMAGE_FLYOUT_DELAY_SECONDS);
});

test("hitSchedule: a volley lands a hit per tag, its delay and number going off the last tag without travel", () => {
  // The gunner's big attack.
  const { hits, delay, flyout } = hitSchedule(
    [0.75, 1.08, 1.41, 1.75, 2.08],
    0.1,
    0,
  );
  equal(hits.length, 5);
  near(hits[0], 0.85);
  near(hits[4], 2.18);
  near(delay, 2.08);
  near(flyout, 2.2);
});

test("hitSchedule: a chain hop delays everything, and no tags means a hit at 0", () => {
  const chained = hitSchedule([0.5], 0, 0.15);
  near(chained.hits[0], 0.65);
  near(chained.delay, 0.65);
  near(chained.flyout, 0.77);
  const untagged = hitSchedule([], 0, 0);
  equal(untagged.hits.length, 1);
  near(untagged.hits[0], 0);
});

test("isAttackAnim: every swing, big or not, a consume, and nothing else", () => {
  for (const name of [
    "Attack",
    "AttackMelee",
    "AttackThrow",
    "AttackBig",
    "AttackBigMelee",
    "AttackUpgrade",
    "Consume",
  ] as const) {
    equal(isAttackAnim(name), true, name);
  }
  equal(isAttackAnim("Ability"), false);
  equal(isAttackAnim("Damaged"), false);
});

test("arcingHop: across evenly, up in a 120-unit arc and down, one turn - the other way when it's knocked toward a smaller x", () => {
  deepEqual(arcingHop(0, 0.6, 1), { progress: 0, lift: 0, spin: 0 });
  deepEqual(arcingHop(0.3, 0.6, 1), {
    progress: 0.5,
    lift: 120,
    spin: Math.PI,
  });
  deepEqual(arcingHop(0.15, 0.6, -1), {
    progress: 0.25,
    lift: 90,
    spin: -Math.PI / 2,
  });
  // Landed, however long its flinch plays on; and not up before it starts.
  deepEqual(arcingHop(2, 0.6, 1), { progress: 1, lift: 0, spin: 2 * Math.PI });
  deepEqual(arcingHop(-1, 0.6, 1), { progress: 0, lift: 0, spin: 0 });
});

test("shoveSeconds: 0.1s, or 0.3s for a magnet pull - a second for a big one - and 0.6s for an arcing knockback", () => {
  equal(SHOVE_SECONDS, 0.1);
  equal(MAGNET_SHOVE_SECONDS, 0.3);
  equal(BIG_MAGNET_SHOVE_SECONDS, 1);
  equal(ARCING_SHOVE_SECONDS, 0.6);
  // The knight, the impaler's pull, a cast with no attacker - big or not.
  equal(shoveSeconds({ arcingKnockback: false, magnetRange: 0 }), 0.1);
  equal(shoveSeconds({ arcingKnockback: false, magnetRange: 0 }, true), 0.1);
  equal(shoveSeconds(null), 0.1);
  // The chieftain, and his big spin.
  equal(shoveSeconds({ arcingKnockback: false, magnetRange: 2 }), 0.3);
  equal(shoveSeconds({ arcingKnockback: false, magnetRange: 2 }, true), 1);
  // The bazooka; arcing is checked first.
  equal(shoveSeconds({ arcingKnockback: true, magnetRange: 0 }), 0.6);
  equal(shoveSeconds({ arcingKnockback: true, magnetRange: 2 }), 0.6);
});

test("lungeProgress: a sine ease-in over the lunge - slow off the mark, full speed on arrival - held at either end", () => {
  equal(lungeProgress(-0.1, 0.5), 0);
  near(lungeProgress(0.25, 0.5), 1 - Math.cos(Math.PI / 4));
  near(lungeProgress(0.5, 0.5), 1);
  near(lungeProgress(0.8, 0.5), 1);
  equal(lungeProgress(0, 0), 1, "no Attack tag: there at once");
});

test("shoveProgress: eases in and out over the shove, held at either end", () => {
  equal(shoveProgress(-0.25, 0.5), 0);
  equal(shoveProgress(0, 0.5), 0);
  equal(shoveProgress(0.125, 0.5), 0.125); // slow off the mark
  equal(shoveProgress(0.25, 0.5), 0.5);
  equal(shoveProgress(0.375, 0.5), 0.875); // slow into the new tile
  equal(shoveProgress(0.5, 0.5), 1);
  equal(shoveProgress(2, 0.5), 1);
});

test("impactCategory: magic before ranged before a plain blow, each with a big one", () => {
  equal(impactCategory("physical", false, false), "Impact");
  equal(impactCategory("physical", false, true), "ImpactBig");
  equal(impactCategory("physical", true, false), "ImpactRanged");
  equal(impactCategory("physical", true, true), "ImpactRangedBig");
  equal(impactCategory("Magic", false, false), "ImpactMagic");
  equal(impactCategory("magic", true, true), "ImpactMagicBig");
});

test("impactEffectFor: the type's own burst for the category, or else the shared one with the original's defaults", () => {
  const own = {
    path: "fx/own",
    timeOffset: -0.1,
    offsetZ: -10,
    rotate: false,
    damagedOnly: false,
  };
  const overrides = new Map([["ImpactBig" as const, own]]);
  equal(impactEffectFor("ImpactBig", overrides), own);
  const shared = {
    path: "Effects/FX-Impact01",
    timeOffset: 0,
    offsetZ: 1,
    rotate: true,
    damagedOnly: true,
  };
  deepEqual(impactEffectFor("Impact", overrides), shared);
  deepEqual(impactEffectFor("Impact", undefined), shared);
});
