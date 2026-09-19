import type { GameState, Unit } from "./state.js";
import { unitAt } from "./state.js";
import { manhattanDistance, hasLineOfSight } from "./queries.js";
import { effectiveStat, attachBuff } from "./buffs.js";
import type { BuffAttachment, GameEvent, TargetShare } from "./combat.js";
import { chainArc } from "./combat.js";

// Healing and reviving - the support half of <CanHeal>/<CanRevive>. A heal
// is its own action (the `heal` move), separate from an attack, aimed at an
// ally within heal range: a damaged one is healed, a knocked-out one is
// revived. Like combat.ts, resolve and apply are split - `resolveHeal` is a
// pure plan, `applyHealResult` writes it into a state.

/**
 * How far `unit` can heal: its max attack range scaled by
 * `<HealRangeMultiplier>` (priestess's 2 * 1.5 = 3, paladin's 1 * 2 = 2 -
 * "She can heal up to 3 tiles away", per the original's own tooltip).
 * 0 for a unit that can't heal.
 */
export function healRange(unit: Unit): number {
  const heal = unit.stats.heal;
  if (!heal) return 0;
  return Math.floor(unit.stats.maxRange * heal.rangeMultiplier);
}

/**
 * The full heal `unit` casts at a factor of 1: its power scaled by its
 * `<RoleBonus>` (cleric 3.0, the other healers 2.0, the engineer 0.0 - it
 * only shields). PLACEHOLDER arithmetic, like `mitigate()` - the original's
 * heal formula wasn't recovered (see re/README.md, "Where Power actually
 * goes"); this is the simplest reading of the data that makes every healer
 * come out sensible. Buff- and premium-square-aware via effectiveStat.
 */
export function healPower(state: GameState, unit: Unit): number {
  return Math.round(effectiveStat(state, unit, "power") * unit.stats.roleBonus);
}

/** Whether `ally` is a legal target for `healer`'s heal, ignoring range and line of sight. */
function canHealTarget(state: GameState, healer: Unit, ally: Unit): boolean {
  const heal = healer.stats.heal;
  if (!heal || ally.id === healer.id || ally.player !== healer.player) {
    return false;
  }
  if (ally.knockedOut) {
    // A revive needs the tile free - somebody may have stepped onto it.
    return heal.reviveFraction > 0 && !unitAt(state, ally.x, ally.y);
  }
  return (
    ally.hp < ally.maxHp ||
    heal.allowFullHealthTarget ||
    heal.attachOnHeal.length > 0
  );
}

/**
 * Every ally `unit` could heal or revive right now: within
 * minRange..healRange (Manhattan distance), with a clear line of sight,
 * and only where the heal would actually achieve something - it restores
 * HP to someone (directly or down its chain), revives them, or attaches a
 * buff. Knocked-out allies are only offered when the unit can revive and
 * nobody is standing on their tile.
 *
 * That "achieves something" test is what keeps a full-health ally out of
 * the list unless the shaman's chain carries the heal on to someone hurt,
 * and what makes the dwarf engineer (which restores no HP at all -
 * `RoleBonus` 0 - but staples on a `shield`) still a real ability. It also
 * drops a unit whose heal is a gear upgrade this engine doesn't model yet
 * (the TF2 engineer/Dispenser's `AttachHealProto="tf2-gun"`, a
 * `<Type>gear</Type>` entity the buff loader never resolves): with nothing
 * to restore and no buff to attach, it has no usable ability at all.
 */
export function computeHealTargets(state: GameState, unit: Unit): Unit[] {
  if (!unit.stats.heal || unit.knockedOut) return [];
  const range = healRange(unit);
  return state.units.filter((ally) => {
    if (!canHealTarget(state, unit, ally)) return false;
    const distance = manhattanDistance(unit, ally);
    if (distance < unit.stats.minRange || distance > range) return false;
    if (!hasLineOfSight(state, unit, ally)) return false;

    const result = resolveHeal(state, unit.id, ally.id);
    return (
      result.attached.length > 0 ||
      result.hits.some((h) => h.amount > 0 || h.revived)
    );
  });
}

/** What one healed (or revived) ally gets from a single heal. */
export interface HealHit {
  unitId: number;
  /** HP actually restored (already capped to max HP). For a revive, the HP the unit comes back with. */
  amount: number;
  hpBefore: number;
  hpAfter: number;
  /** True when this brought a knocked-out unit back. */
  revived: boolean;
}

/** The full plan for one heal - pure data, see `applyHealResult`. */
export interface HealResult {
  healerId: number;
  hits: HealHit[];
  /** HP the healer regains from `bindingHeal` (already capped to its max). */
  bindingHeal: number;
  healerHpBefore: number;
  healerHpAfter: number;
  attached: BuffAttachment[];
  events: GameEvent[];
}

/**
 * Works out everything one heal does, without mutating `state`. Aimed at a
 * knocked-out ally it revives them at `reviveFraction` of max HP (and does
 * nothing else); aimed at a hurt one it restores `healPower` HP, chaining
 * on through nearby allies at a falloff when the healer has a chain (shaman),
 * staples on `attachOnHeal` buffs (engineer's shield), and gives the healer
 * its `bindingHeal` cut back. Throws on an unknown id or a healer with no
 * heal - callers pass ids straight from a Move, so that's a bug, not a
 * game condition.
 */
export function resolveHeal(
  state: GameState,
  healerId: number,
  targetId: number,
): HealResult {
  const healer = state.units.find((u) => u.id === healerId);
  const target = state.units.find((u) => u.id === targetId);
  if (!healer) throw new Error(`resolveHeal: no unit with id ${healerId}`);
  if (!target) throw new Error(`resolveHeal: no unit with id ${targetId}`);
  const heal = healer.stats.heal;
  if (!heal) throw new Error(`resolveHeal: ${healer.typeName} can't heal`);

  const hits: HealHit[] = [];
  const attached: BuffAttachment[] = [];
  const events: GameEvent[] = [];

  if (target.knockedOut) {
    const hpAfter = Math.max(1, Math.round(target.maxHp * heal.reviveFraction));
    hits.push({
      unitId: target.id,
      amount: hpAfter,
      hpBefore: 0,
      hpAfter,
      revived: true,
    });
    events.push({ type: "revive", unitId: target.id, hpAfter });
  } else {
    const shares: TargetShare[] = [{ unit: target, damageFactor: 1 }];
    const chain = healer.stats.attack.chain;
    if (chain) shares.push(...chainArc(state, healer, target, chain, true));

    const full = healPower(state, healer);
    for (const { unit, damageFactor } of shares) {
      const wanted = Math.round(full * damageFactor);
      const amount = Math.min(wanted, unit.maxHp - unit.hp);
      const hpAfter = unit.hp + amount;
      // A full-health chain link takes nothing; skip the no-op entirely
      // (the primary target always stays, for its attach buffs).
      if (amount <= 0 && unit.id !== target.id) continue;
      hits.push({
        unitId: unit.id,
        amount,
        hpBefore: unit.hp,
        hpAfter,
        revived: false,
      });
      if (amount > 0) {
        events.push({
          type: "heal",
          unitId: unit.id,
          amount,
          hpBefore: unit.hp,
          hpAfter,
          source: "heal",
        });
      }
      for (const spec of heal.attachOnHeal) {
        attached.push({ unitId: unit.id, spec, sourceUnitId: healer.id });
        events.push({
          type: "buffAttached",
          unitId: unit.id,
          buffName: spec.name,
        });
      }
    }
  }

  const restored = hits.reduce(
    (sum, h) => (h.revived ? sum : sum + h.amount),
    0,
  );
  const healerHpBefore = healer.hp;
  const bindingHeal = Math.min(
    Math.round(restored * heal.bindingHeal),
    healer.maxHp - healerHpBefore,
  );
  const healerHpAfter = healerHpBefore + bindingHeal;
  if (bindingHeal > 0) {
    events.push({
      type: "heal",
      unitId: healer.id,
      amount: bindingHeal,
      hpBefore: healerHpBefore,
      hpAfter: healerHpAfter,
      source: "binding",
    });
  }

  return {
    healerId: healer.id,
    hits,
    bindingHeal,
    healerHpBefore,
    healerHpAfter,
    attached,
    events,
  };
}

/**
 * Writes a HealResult into `state` (mutating it): HP restored, knocked-out
 * units stood back up (and taken off `koCount`), buffs stapled on, the
 * healer's binding heal. Meant to run on a state the caller already
 * owns/cloned.
 */
export function applyHealResult(state: GameState, result: HealResult): void {
  for (const hit of result.hits) {
    const unit = state.units.find((u) => u.id === hit.unitId);
    if (!unit) continue;
    unit.hp = hit.hpAfter;
    if (hit.revived && unit.knockedOut) {
      unit.knockedOut = false;
      state.koCount--;
    }
  }
  for (const { unitId, spec, sourceUnitId } of result.attached) {
    const unit = state.units.find((u) => u.id === unitId);
    if (unit) attachBuff(unit, spec, sourceUnitId);
  }
  if (result.bindingHeal > 0) {
    const healer = state.units.find((u) => u.id === result.healerId);
    if (healer) healer.hp = result.healerHpAfter;
  }
}
