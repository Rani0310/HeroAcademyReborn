// Which clip an attacker swings with and which one a unit it hurts
// flinches with, read straight out of the Steam binary
// (re/HeroAcademy.unpacked.exe, see re/README.md "Hit reactions and big
// attacks") rather than picked visually:
//  - The attacker's clip: the action-visuals builder FUN_0042d720 asks the
//    anim resolver FUN_004492a0 for its <AttackInfo meleeAnim/rangedAnim>
//    clip (or plain Attack) at 0x42e593, and the resolver's Attack case
//    (0x449422) swaps in the big version when the attack is big, or the
//    dual-wield one when the unit is dual-wielding.
//  - The flinch: FUN_0042d720 at 0x42edff, for every unit whose HP the hit
//    took down.
//  - When the hits land: one per <Tag Type="Attack"> in the attacker's clip
//    (collected at 0x42e699), the flinch replayed at each (FUN_0044af60),
//    and the damage number after the last (FUN_00482b30, called at
//    0x42f078).
//  - How a knocked-back unit travels to its new tile: a short eased move
//    that starts with its reaction (FUN_00449820's flinch and KO cases).
//  - The burst on each unit hit: FUN_004345b0, called at 0x42efea.
// Kept free of any DOM/canvas dependency so the choice is testable;
// game-controller.ts plays whatever these return.

import type { AttackSpec } from "@heroacademy/rules";
import type { AnimName } from "./puppet-loader.js";
import type { ImpactCategory, ImpactEffect } from "./types.js";

/**
 * The clip the attacker actually swings with, given `requested` (its
 * normal clip for this hit). Only Attack and AttackMelee have variants;
 * anything else - the ninja's AttackThrow - plays as it is. On a big
 * attack, Attack becomes AttackBig, and AttackMelee becomes AttackBigMelee
 * (the impaler, the TF2 engineer) or AttackBig for a puppet without one.
 * Otherwise a dual-wielding unit (see the ninja's and gunner's
 * `<CanDualWield/>`) swings with AttackUpgrade - a big attack wins over
 * that. `has` says whether the attacker's puppet has a clip; one without
 * the chosen clip at all (the medium crystal, the barbed crystal) keeps
 * `requested`.
 */
export function attackAnim(
  requested: AnimName,
  bigAttack: boolean,
  dualWielding: boolean,
  has: (name: AnimName) => boolean,
): AnimName {
  if (requested !== "Attack" && requested !== "AttackMelee") return requested;
  let name: AnimName;
  if (bigAttack) {
    name =
      requested === "AttackMelee" && has("AttackBigMelee")
        ? "AttackBigMelee"
        : "AttackBig";
  } else if (dualWielding) {
    name = "AttackUpgrade";
  } else {
    return requested;
  }
  return has(name) ? name : requested;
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

/**
 * How long after the attack's last shot its damage number shows: the
 * double 0.12 at 0x52c688, added to the hit's delay right before the
 * damage flyout (FUN_00482b30) is called at 0x42f078.
 */
export const DAMAGE_FLYOUT_DELAY_SECONDS = 0.12;

/**
 * How much later still the number shows when it's the actor's own - an
 * attacker hurt by its victims' spikes: the double 0.2 at 0x52c210, added
 * at 0x42f061 when the record's unit is the action's (0x42f05b).
 */
export const ACTOR_FLYOUT_EXTRA_SECONDS = 0.2;

/** How far above a unit's position its hit burst stands, in puppet units: 8 points (0x52c558). */
export const IMPACT_LIFT = 2 * 8;

/** The burst each category gets from a type with no `<EffectOverride>` of its own for it (FUN_004874b0). */
const DEFAULT_IMPACTS: Record<ImpactCategory, string> = {
  Impact: "Effects/FX-Impact01",
  ImpactBig: "Effects/FX-ImpactBig01",
  ImpactMagic: "Effects/FX-ImpactMagic01",
  ImpactMagicBig: "Effects/FX-ImpactMagicBig01",
  ImpactRanged: "Effects/FX-ImpactRanged01",
  ImpactRangedBig: "Effects/FX-ImpactRangedBig01",
};

/**
 * Which burst an attack's hits set off (FUN_004345b0): a magic attacker's
 * is magic however far it strikes, any other's goes by whether the hit
 * counts as ranged - see game-controller.ts's #attack.
 */
export function impactCategory(
  damageType: string,
  ranged: boolean,
  bigAttack: boolean,
): ImpactCategory {
  const kind =
    damageType.toLowerCase() === "magic"
      ? "ImpactMagic"
      : ranged
        ? "ImpactRanged"
        : "Impact";
  return bigAttack ? `${kind}Big` : kind;
}

/** The burst of `category` for an attacker whose type's own ones are `overrides`: its own, or the shared one. */
export function impactEffectFor(
  category: ImpactCategory,
  overrides: ReadonlyMap<ImpactCategory, ImpactEffect> | undefined,
): ImpactEffect {
  return (
    overrides?.get(category) ?? {
      path: DEFAULT_IMPACTS[category],
      timeOffset: 0,
      offsetZ: 1,
      rotate: true,
      damagedOnly: true,
    }
  );
}

/** When one attack's hits land on one target - see hitSchedule. */
export interface HitSchedule {
  /** Seconds from the swing's start to each hit, in order. The last is the one the hit resolves on: health bar, knockback, KO. */
  hits: number[];
  /**
   * The one delay the original keeps for the hit (`[esp+0x14]` in
   * FUN_0042d720's attack case): the last tag's time and the chain hop,
   * plus the travel only for a single hit. The damage number and a
   * knockout's slow motion go off it.
   */
  delay: number;
  /** Seconds from the swing's start to its damage number. */
  flyout: number;
}

/**
 * When an attack's hits land on one target, and when its damage number
 * shows, in seconds from the swing's start. `tagTimes` are the attacker's
 * clip's `<Tag Type="Attack">` times in clip order, one per shot or blow -
 * the gunner's big attack has five; with none, the hit lands at 0.
 * `travel` is how long the projectile takes to arrive (0 without one) and
 * `hopDelay` this target's place in a chain (see chain-visuals.ts).
 *
 * Every hit lands `travel` after its tag: with more than one, the original
 * adds the travel to the first gap of its hit list (0x42ecf2), which
 * shifts them all. The target flinches at each, and its health bar,
 * knockback and any KO wait for the last. The number shows
 * DAMAGE_FLYOUT_DELAY_SECONDS after the last tag, with the travel included
 * only for a single hit - the original only folds it into the delay the
 * flyout reads then (0x42ecf8), so after a volley the number can show
 * before the last shot lands.
 */
export function hitSchedule(
  tagTimes: readonly number[],
  travel: number,
  hopDelay: number,
): HitSchedule {
  const tags = tagTimes.length > 0 ? tagTimes : [0];
  const last = tags[tags.length - 1];
  const delay = last + (tags.length === 1 ? travel : 0) + hopDelay;
  return {
    hits: tags.map((t) => t + travel + hopDelay),
    delay,
    flyout: delay + DAMAGE_FLYOUT_DELAY_SECONDS,
  };
}

/** Every clip a unit swings an attack with - see attackAnim - and the wraith's Consume, the clip its attack on a body plays instead. */
const ATTACK_ANIM_NAMES = new Set<AnimName>([
  "Attack",
  "AttackMelee",
  "AttackThrow",
  "AttackBig",
  "AttackBigMelee",
  "AttackUpgrade",
  "AttackMove",
  "Consume",
]);

/** Whether `name` is one of the clips an attack swings with. */
export function isAttackAnim(name: AnimName): boolean {
  return ATTACK_ANIM_NAMES.has(name);
}

/** A knockback's usual travel time (0x519e90) - and always a KO fall's (0x44a6e0). */
export const SHOVE_SECONDS = 0.1;
/** A pull by an attacker with a `MagnetRange` (0x519e50). */
export const MAGNET_SHOVE_SECONDS = 0.3;
/** A big attack's knockback by an attacker with a `MagnetRange` (`fld1`, 0x43160f). */
export const BIG_MAGNET_SHOVE_SECONDS = 1;
/** An `arcingKnockback` (0x52c250), which in a single hit also hops 60 points and spins once. */
export const ARCING_SHOVE_SECONDS = 0.6;

/** How high an `arcingKnockback` hops its unit: a CCJumpTo 60 points high (0x52c4a8) - 120 puppet units. */
export const ARCING_HOP_HEIGHT = 2 * 60;

/**
 * A unit a single `arcingKnockback` hit knocks back, `elapsed` seconds into
 * its `seconds`-long hop toward a tile `direction` of it (1 = larger x):
 * how far along its slide it is (evenly, not eased), how high above it, in
 * puppet units, and how far it has spun, in radians clockwise. The original
 * runs `Spawn(CCJumpTo(seconds, 60pt, 1 jump), CCRotateBy(seconds, ±360°))`
 * on the unit's node instead of the eased move (FUN_00449820,
 * 0x44a558-0x44a5bc): a jump lifts it 4·h·f·(1 - f) on its way across, and
 * it turns once about its position, clockwise toward a larger x and the
 * other way otherwise.
 */
export function arcingHop(
  elapsed: number,
  seconds: number,
  direction: 1 | -1,
): { progress: number; lift: number; spin: number } {
  const f = Math.min(1, Math.max(0, elapsed / seconds));
  return {
    progress: f,
    lift: ARCING_HOP_HEIGHT * 4 * f * (1 - f),
    spin: direction * 2 * Math.PI * f,
  };
}

/**
 * How long a unit the attacker knocked back takes to reach its new tile,
 * as it flinches (FUN_00431590): the arcing time for an
 * `arcingKnockback`, the magnet time for an attacker with a MagnetRange,
 * else the usual SHOVE_SECONDS. `attack` is null for a cast, which has
 * no attacker and takes the usual time. A magnet move takes a second when
 * the attack is `big`: FUN_00435c60 asks FUN_004492a0 which clip the
 * attacker's attack (anim type 9) plays, and checks for AttackBig (10) or
 * AttackBigMelee (39). So a big spin draws its enemies in over a second,
 * and so does the knockback a big blow of his gives an `<AutoKnockback/>`
 * unit (a TF2 scout).
 */
export function shoveSeconds(
  attack: Pick<AttackSpec, "arcingKnockback" | "magnetRange"> | null,
  big = false,
): number {
  if (attack?.arcingKnockback) return ARCING_SHOVE_SECONDS;
  if (attack && attack.magnetRange > 0) {
    return big ? BIG_MAGNET_SHOVE_SECONDS : MAGNET_SHOVE_SECONDS;
  }
  return SHOVE_SECONDS;
}

/**
 * How far along his lunge (0 at the square he left, 1 at the one he lands
 * on) a chieftain is `elapsed` seconds in: a CCMoveTo under CCEaseSineIn
 * (FUN_00449820 at 0x44a196), 1 - cos(f·π/2), so he starts slowly and
 * arrives at full speed. `seconds` is his AttackMove clip's first Attack
 * tag (0x44a0e4); with none, he's there at once.
 */
export function lungeProgress(elapsed: number, seconds: number): number {
  if (seconds <= 0) return 1;
  const f = Math.min(1, Math.max(0, elapsed / seconds));
  return 1 - Math.cos((f * Math.PI) / 2);
}

/**
 * How far along its knockback (0 at the old tile, 1 at the new) a unit is
 * `elapsed` seconds in: a CCMoveTo under CCEaseInOut at rate 2 (0x4497f0,
 * rate at 0x52c12c), so it eases out of the old tile and into the new.
 */
export function shoveProgress(elapsed: number, seconds: number): number {
  const t = Math.min(1, Math.max(0, elapsed / seconds)) * 2;
  return t < 1 ? 0.5 * t * t : 1 - 0.5 * (2 - t) ** 2;
}
