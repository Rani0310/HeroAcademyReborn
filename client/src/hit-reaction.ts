// Which clip an attacker swings with and which one a unit it hurts
// flinches with, read straight out of the Steam binary
// (re/HeroAcademy.unpacked.exe, see re/README.md "Hit reactions and big
// attacks") rather than picked visually:
//  - The attacker's clip: the action-visuals builder FUN_0042d720 asks the
//    anim resolver FUN_004492a0 for its <AttackInfo meleeAnim/rangedAnim>
//    clip (or plain Attack) at 0x42e593, and the resolver's Attack case
//    (0x449422) swaps in the big version when the attack is big.
//  - The flinch: FUN_0042d720 at 0x42edff, for every unit whose HP the hit
//    took down.
// Kept free of any DOM/canvas dependency so the choice is testable;
// game-controller.ts plays whatever these return.

import type { AnimName } from "./puppet-loader.js";

/**
 * The clip a big attack plays in place of `requested` (the attacker's
 * normal clip for this hit). Attack becomes AttackBig. AttackMelee becomes
 * AttackBigMelee (the impaler, the TF2 engineer), or AttackBig for a puppet
 * without one. Anything else - the ninja's AttackThrow - has no big version
 * and plays as it is. `has` says whether the attacker's puppet has a clip;
 * one without the big clip at all (the medium crystal, the barbed crystal)
 * keeps `requested`.
 */
export function bigAttackAnim(
  requested: AnimName,
  has: (name: AnimName) => boolean,
): AnimName {
  let big: AnimName;
  if (requested === "Attack") {
    big = "AttackBig";
  } else if (requested === "AttackMelee") {
    big = has("AttackBigMelee") ? "AttackBigMelee" : "AttackBig";
  } else {
    return requested;
  }
  return has(big) ? big : requested;
}

/**
 * The flinch a unit plays when a hit takes HP off it. A magic hit plays
 * DamagedMagic, or DamagedMagicBig when the attack was big (a physical hit
 * has no big flinch). A physical hit plays DamagedUpgrade on a unit with
 * any Defense and plain Damaged on one without: the original tests the
 * blocked fraction `min(1, defense * 0.01)` against 1e-6 (0x519ed8), which
 * for a whole-number Defense is just `defense > 0` - so a debuff that
 * drives Defense to 0 or below gets plain Damaged. `defense` is the
 * target's effective Defense (see rules' effectiveStat). `has` says whether
 * the target's puppet has a clip; the crystals and the bamboo only have
 * plain Damaged, so they play that for every hit.
 */
export function damagedAnim(
  damageType: string,
  bigAttack: boolean,
  defense: number,
  has: (name: AnimName) => boolean,
): AnimName {
  let name: AnimName;
  if (damageType.toLowerCase() === "magic") {
    name = bigAttack ? "DamagedMagicBig" : "DamagedMagic";
  } else {
    name = defense > 0 ? "DamagedUpgrade" : "Damaged";
  }
  return has(name) ? name : "Damaged";
}

/** Every flinch damagedAnim can return. */
const DAMAGED_ANIM_NAMES = new Set<AnimName>([
  "Damaged",
  "DamagedUpgrade",
  "DamagedMagic",
  "DamagedMagicBig",
]);

/** Whether `name` is one of the flinches a hit plays - see damagedAnim. */
export function isDamagedAnim(name: AnimName): boolean {
  return DAMAGED_ANIM_NAMES.has(name);
}
