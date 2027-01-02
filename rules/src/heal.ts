import type { ActiveBuff, GameState, Unit } from "./state.js";
import type { BuffSpec } from "./types.js";
import { unitAt, roundToFive, maxHpOf } from "./state.js";
import { manhattanDistance } from "./queries.js";
import { effectiveStat, attachBuff, buffsFrom } from "./buffs.js";
import type {
  BuffAttachment,
  BuffRemoval,
  GameEvent,
  TargetShare,
} from "./combat.js";
import {
  chainArc,
  consumedAlongside,
  dropBuffs,
  powerActionBuffs,
} from "./combat.js";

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
 * The full heal `unit` casts at a factor of 1: its effective power scaled
 * by its `<RoleBonus>` (cleric 3.0 -> 600, the other healers 2.0 -> 400,
 * the engineer 0.0 -> 0, it only shields).
 *
 * CONFIRMED from the original, not a guess (see re/README.md, "Heal
 * magnitude"): RoleBonus is read as a float in exactly two places in the
 * whole binary, and one of them is on the combat resolver's path, where
 * `FUN_00447cd0` does
 *   FILD <effective power>; FMUL <RoleBonus>; FMUL <chain falloff>
 * before applying the result to the target's HP pool. The power it feeds
 * in comes from `FUN_0044d140`, which folds gear, the premium square
 * (PremiumBonus) and active buffs onto base Power - the same things
 * `effectiveStat` folds in here. The product is truncated, and then, like
 * every HP change, lands on a multiple of 5 when applied (see roundToFive).
 */
export function healPower(state: GameState, unit: Unit): number {
  return Math.trunc(effectiveStat(state, unit, "power") * unit.stats.roleBonus);
}

/** Whether `unit` is standing at full health - what a heal's chain drops off its end (FUN_0044eb30: HP over max HP == 1.0). */
function isFullHealth(unit: Unit): boolean {
  return !unit.knockedOut && unit.hp >= maxHpOf(unit);
}

/** Whether `unit` already carries a `spec`, from anyone. */
function carries(unit: Unit, spec: BuffSpec): boolean {
  return unit.buffs.some((buff) => buff.spec.name === spec.name);
}

/** What `healer`'s heal clears off `ally`: every buff the other side put there, for a CanCleanse healer (the Taoist), and nothing for any other. */
function cleansable(state: GameState, healer: Unit, ally: Unit): ActiveBuff[] {
  return healer.stats.heal!.canCleanse
    ? buffsFrom(state, ally, 1 - healer.player)
    : [];
}

/** Whether `ally` is a legal target for `healer`'s heal, ignoring range and line of sight - the original's FUN_004450d0, which also picks a heal chain's links (see combat.ts chainArc). */
function canHealTarget(state: GameState, healer: Unit, ally: Unit): boolean {
  const heal = healer.stats.heal;
  if (!heal || ally.id === healer.id || ally.player !== healer.player) {
    return false;
  }
  // A <NotHealable/> type (a crystal, a TF2 building) is no heal's target,
  // save a crystal for an allowCrystalHealing healer - the dwarf
  // engineer's shield (0x445169-0x4451bb). A crystal is a unit in its
  // owner's victory pool there (FUN_0044eae0), its VictoryUnit type here.
  if (
    ally.stats.notHealable &&
    !(ally.stats.victoryUnit && heal.allowCrystalHealing)
  ) {
    return false;
  }
  // The ally it's linked to, only while there's HP for the heal to restore
  // it, unless AllowFullHealthLinkedTarget (0x4452e0): the medic can't
  // link to the same unit twice.
  if (
    !heal.allowFullHealthLinkedTarget &&
    healer.linkedTo === ally.id &&
    !(ally.hp < maxHpOf(ally) && healer.stats.roleBonus > 0)
  ) {
    return false;
  }
  if (ally.knockedOut) {
    // A revive needs the tile free - somebody may have stepped onto it.
    return heal.reviveFraction > 0 && !unitAt(state, ally.x, ally.y);
  }
  return (
    ally.hp < maxHpOf(ally) ||
    heal.allowFullHealthTarget ||
    heal.attachOnHeal.length > 0 ||
    cleansable(state, healer, ally).length > 0
  );
}

/**
 * Every ally `unit` could heal or revive right now: within
 * minRange..healRange (Manhattan distance), whatever stands in between,
 * and only where the heal would actually achieve something - it restores
 * HP to someone (directly or down its chain), revives them, attaches a
 * buff, clears a debuff or links to them. Knocked-out allies are only offered when the unit
 * can revive and nobody is standing on their tile.
 *
 * That "achieves something" test is what keeps a full-health ally out of
 * the list unless the shaman's chain carries the heal on to someone hurt,
 * and what makes the two engineers - which restore no HP at all
 * (`RoleBonus` 0) - still real abilities: the dwarf's staples on a
 * `shield`, the TF2 one's a `tf2-gun`, its weapon upgrade. An ally that
 * already carries what they attach gets nothing (see resolveHeal), so it
 * isn't offered: the original's own target check says the same, wanting
 * the target not to carry one yet, from anyone (FUN_004450d0 at 0x44524c,
 * through FUN_0044bb10) - the TF2 engineer never upgrades a unit twice.
 */
export function computeHealTargets(state: GameState, unit: Unit): Unit[] {
  if (!unit.stats.heal || unit.knockedOut) return [];
  const range = healRange(unit);
  return state.units.filter((ally) => {
    if (!canHealTarget(state, unit, ally)) return false;
    const distance = manhattanDistance(unit, ally);
    if (distance < unit.stats.minRange || distance > range) return false;
    // No line of sight: the original's heal check (FUN_004450d0) only
    // measures the reach (0x4453a2-0x4453d2), and neither the action
    // dispatcher (0x444a31) nor the target highlighter (0x478533) adds the
    // attack's blocker test (FUN_0044f440, called only from the attack
    // check FUN_00444aa0 and the victim gather FUN_00445cd0).

    const result = resolveHeal(state, unit.id, ally.id);
    return (
      result.attached.length > 0 ||
      // A debuff to clear is enough, on an ally at full health too
      // (0x445214-0x445294). With nothing attached and no HP restored,
      // that's all a heal takes off.
      result.consumed.length > 0 ||
      result.link !== null ||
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
  /** What the heal takes off: the debuffs a Taoist clears, the healer's earlier <OnePerCaster/> ones its new ones replace (the dwarf engineer's last shield), the buffs it spends, and whatever goes with them - see resolveHeal. */
  consumed: BuffRemoval[];
  /** The unit the heal linked the healer to instead of healing it (the TF2 medic's), or null - see resolveLink. */
  link: number | null;
  events: GameEvent[];
}

/**
 * Works out everything one heal does, without mutating `state`. It reaches
 * the target and, for a healer with a chain (the shaman), every link of
 * its chain (see chainArc's heal mode), knocked-out allies included - from
 * a target it's reviving too. Each gets the heal at its chain falloff: a
 * knocked-out one is revived at `reviveFraction` of that, the rest healed
 * by it. Every unit healed gets the `attachOnHeal` buffs it doesn't carry
 * yet (the dwarf engineer's shield, the TF2 engineer's tf2-gun), credited
 * to the healer - a <OnePerCaster/> one taking the healer's last one off
 * whoever wears it, so the dwarf engineer has one shield out at a time -
 * loses what the other side put on it to a `canCleanse` healer, and the
 * healer gets its `bindingHeal` cut of what it restored.
 * Throws on an unknown id or a healer with no heal - callers pass ids
 * straight from a Move, so that's a bug, not a game condition.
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

  // A healer whose heal links (the TF2 medic) links to the ally instead -
  // unless what it gives over a link is for an ally at full health and this
  // one isn't, which just gets healed. The original's action executor tries
  // the link (FUN_0044ff40, 0x42c0e8) before the heal itself, and the link
  // turns the hurt one away at 0x44ffe4.
  if (
    healer.stats.ongoing?.heal &&
    (!heal.linkedFullHealthAttach || isFullHealth(target))
  ) {
    return resolveLink(state, healer, target);
  }

  const hits: HealHit[] = [];
  const attached: BuffAttachment[] = [];
  /** The healer's earlier <OnePerCaster/> ones its new ones replace - see below. */
  const replaced: BuffRemoval[] = [];
  /** The debuffs a Taoist's heal clears. */
  const cleansed: BuffRemoval[] = [];
  const events: GameEvent[] = [];

  // The units the heal reaches, in order: the target, then - for a healer
  // with a chain (the shaman) - its chain, knocked-out allies and all (see
  // chainArc's heal mode). The original gathers it even from a target it's
  // reviving (FUN_00447cd0 at 0x447e50-0x447efc), and drops full-health
  // units off the end as the gather unwinds (FUN_0044eb30 after its
  // recursion, FUN_0044f3e0 at its last link), the target too if it comes
  // to that - so the list never ends on one.
  const reached: TargetShare[] = [{ unit: target, damageFactor: 1 }];
  const chain = healer.stats.attack.chain;
  if (chain) {
    reached.push(
      ...chainArc(state, healer, target, chain, (unit) =>
        canHealTarget(state, healer, unit),
      ),
    );
    while (reached.length > 0 && isFullHealth(reached.at(-1)!.unit)) {
      reached.pop();
    }
  }

  // Each in turn, at the heal x falloff^position - every one: the loop's
  // early stop (`je 0x4484de`) waits on a HealingDrain budget no shipped
  // healer has.
  const full = healPower(state, healer);
  /** What the last unit handled got - what decides whether the heal spends the healer's buffs (below). */
  let lastAmount = 0;
  for (const { unit: reachedUnit, damageFactor } of reached) {
    // A Taoist clears the debuffs first (0x448138-0x44814f), a fallen
    // ally's too, so the HP he restores goes up to a max the Monk's debuff
    // no longer lowers.
    const debuffs = cleansable(state, healer, reachedUnit);
    for (const { spec, sourceUnitId } of debuffs) {
      cleansed.push({
        unitId: reachedUnit.id,
        buffName: spec.name,
        sourceUnitId,
      });
      events.push({
        type: "buffConsumed",
        unitId: reachedUnit.id,
        buffName: spec.name,
      });
    }
    const unit = {
      ...reachedUnit,
      buffs: reachedUnit.buffs.filter((b) => !debuffs.includes(b)),
    };
    if (unit.knockedOut) {
      // A revive brings the unit back with a fraction of what this healer's
      // heal would have restored there - NOT a fraction of the target's own
      // max HP. Confirmed from the original: FUN_00448600 does
      //   FILD <the heal amount>; FMUL <CanRevive hpMultiplier>
      // and applies that through the same clamped HP pool mutator an
      // ordinary heal uses. So a cleric (600 x 0.66667) raises a unit at 400
      // while every other healer (400 x 0.25) manages 100 - which is exactly
      // the gap the Council team bonus ("Clerics have stronger healing and
      // revive") describes. A revive that works out to 0 leaves the unit
      // down: the original skips its state change when the applied delta
      // isn't positive.
      const hpAfter = Math.min(
        maxHpOf(unit),
        roundToFive(
          Math.trunc(Math.trunc(full * damageFactor) * heal.reviveFraction),
        ),
      );
      lastAmount = hpAfter;
      if (hpAfter > 0) {
        hits.push({
          unitId: unit.id,
          amount: hpAfter,
          hpBefore: 0,
          hpAfter,
          revived: true,
        });
        events.push({ type: "revive", unitId: unit.id, hpAfter });
      }
      continue;
    }
    const wanted = roundToFive(Math.trunc(full * damageFactor));
    const amount = Math.min(wanted, maxHpOf(unit) - unit.hp);
    const hpAfter = unit.hp + amount;
    lastAmount = amount;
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
      // The original makes a new one of the proto for the healer's side and
      // equips it the way the dock does (FUN_00447cd0 at 0x448043-0x4480a3,
      // into FUN_0044bef0), whose slot check (FUN_0044b8d0) refuses a
      // second of the same - a hurt ally a heal can still reach, already
      // carrying it, is healed and nothing more.
      if (carries(unit, spec)) continue;
      // A <OnePerCaster/> one (the dwarf engineer's shield) first takes the
      // healer's last one off whoever wears it, so she has one out at a
      // time: the heal makes the same board call (vtable +0xdc, proto,
      // caster, -1) before it equips (0x448073-0x448094) as an attack's
      // hit does for the Monk's debuff (0x44cd37). The original makes it
      // before the slot check above too, but that only differs for a unit
      // already carrying one, which no target is (see computeHealTargets)
      // and no shipped healer with a chain reaches.
      if (spec.onePerCaster) {
        for (const other of state.units) {
          if (
            other.buffs.some(
              (b) => b.spec.name === spec.name && b.sourceUnitId === healer.id,
            )
          ) {
            replaced.push({
              unitId: other.id,
              buffName: spec.name,
              sourceUnitId: healer.id,
            });
            events.push({
              type: "buffConsumed",
              unitId: other.id,
              buffName: spec.name,
            });
          }
        }
      }
      attached.push({ unitId: unit.id, spec, sourceUnitId: healer.id });
      events.push({
        type: "buffAttached",
        unitId: unit.id,
        buffName: spec.name,
      });
    }
  }

  // The binding heal is a share of everything the heal handed out,
  // revives included: the loop adds every unit's amount to one total
  // (`[ebp-0x48]`, 0x4483de) and binds trunc(total x BindingHeal) onto the
  // healer (0x448557-0x448565).
  const restored = hits.reduce((sum, h) => sum + h.amount, 0);
  const healerHpBefore = healer.hp;
  const bindingHeal = Math.min(
    roundToFive(Math.trunc(restored * heal.bindingHeal)),
    maxHpOf(healer) - healerHpBefore,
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

  // A heal is a power-using action too: it spends the healer's
  // PowerUsingAction buffs (an enraged shaman's Bloodrage), and whatever
  // goes with them, when the last unit it handled got something. The heal
  // (FUN_00447cd0) hands the consume routine FUN_0044e890 a flag it sets
  // per unit as "this one's heal wasn't 0" (0x4483e4), each overwriting
  // the last - so one that restores nothing (an engineer's shield on a
  // unit at full health) spends nothing.
  const spent = lastAmount > 0 ? powerActionBuffs(healer) : [];
  spent.push(...consumedAlongside(state, spent));
  for (const removal of spent) {
    events.push({ type: "buffConsumed", ...removal });
  }
  const consumed = [...cleansed, ...replaced, ...spent];

  return {
    healerId: healer.id,
    hits,
    bindingHeal,
    healerHpBefore,
    healerHpAfter,
    attached,
    consumed,
    link: null,
    events,
  };
}

/**
 * A linking heal - the original's FUN_0044ff40, the TF2 medic's "can link
 * to a full-health ally to increase that ally's power". `healer` lets go of
 * the ally it was linked to, if it was, taking back what it gave that ally
 * (see linkRemovals), links to `target`, and staples its
 * `linkedFullHealthAttach` on it, credited to itself, through the same
 * equip routine a dock item uses (FUN_0044bef0 at 0x45007b): the medic's
 * ubercharge, Power x1.5. It restores nothing and spends nothing: the heal
 * proper (FUN_00447cd0) never runs.
 */
function resolveLink(state: GameState, healer: Unit, target: Unit): HealResult {
  // One killed outright leaves its link dangling (see endBrokenLinks), and
  // nothing to take back (FUN_00450960 at 0x4509a4).
  const old = state.units.find((u) => u.id === healer.linkedTo);
  const consumed = old ? linkRemovals(healer, old) : [];
  const events: GameEvent[] = consumed.map((removal) => ({
    type: "buffConsumed",
    unitId: removal.unitId,
    buffName: removal.buffName,
  }));
  if (old) {
    events.push({ type: "unlink", unitId: healer.id, targetId: old.id });
  }
  events.push({ type: "link", unitId: healer.id, targetId: target.id });

  const attached: BuffAttachment[] = [];
  const proto = healer.stats.heal!.linkedFullHealthAttach;
  if (proto) {
    attached.push({ unitId: target.id, spec: proto, sourceUnitId: healer.id });
    events.push({
      type: "buffAttached",
      unitId: target.id,
      buffName: proto.name,
    });
  }
  return {
    healerId: healer.id,
    hits: [],
    bindingHeal: 0,
    healerHpBefore: healer.hp,
    healerHpAfter: healer.hp,
    attached,
    consumed,
    link: target.id,
    events,
  };
}

/**
 * What ending `linker`'s link takes off `linked`: every
 * `<UnequipWithOngoingEnd/>` buff it carries from `linker` (FUN_00450960) -
 * the medic's ubercharge.
 */
function linkRemovals(linker: Unit, linked: Unit): BuffRemoval[] {
  return linked.buffs
    .filter((b) => b.spec.unequipWithOngoingEnd && b.sourceUnitId === linker.id)
    .map((b) => ({
      unitId: linked.id,
      buffName: b.spec.name,
      sourceUnitId: linker.id,
    }));
}

/**
 * Works out a dock consumable's heal on `targetId` - the potion, mana vial,
 * beer, meat, sandwich and combo potion, whose `<BuffInfo>` carries an
 * `<Effect type="heal" target="Hitpoints">` of `amount`. It restores that
 * much HP, rounded to 5 and capped at max HP like any heal. A knocked-out
 * target is revived instead (only the potion `<CanRevive>`s), at
 * `amount x reviveFraction` HP: the same FUN_00448600 formula a healer's
 * revive uses, so the potion's 1000 x 0.1 brings a unit back on 100. There's
 * no healer, so no chain and no binding heal (`healerId` is -1). Throws on
 * an unknown id.
 */
export function resolveItemHeal(
  state: GameState,
  targetId: number,
  amount: number,
  reviveFraction: number,
): HealResult {
  const target = state.units.find((u) => u.id === targetId);
  if (!target) throw new Error(`resolveItemHeal: no unit with id ${targetId}`);

  const hits: HealHit[] = [];
  const events: GameEvent[] = [];
  if (target.knockedOut) {
    const hpAfter = Math.min(
      maxHpOf(target),
      roundToFive(Math.trunc(amount * reviveFraction)),
    );
    if (hpAfter > 0) {
      hits.push({
        unitId: target.id,
        amount: hpAfter,
        hpBefore: 0,
        hpAfter,
        revived: true,
      });
      events.push({ type: "revive", unitId: target.id, hpAfter });
    }
  } else {
    const restored = Math.min(roundToFive(amount), maxHpOf(target) - target.hp);
    const hpAfter = target.hp + restored;
    hits.push({
      unitId: target.id,
      amount: restored,
      hpBefore: target.hp,
      hpAfter,
      revived: false,
    });
    if (restored > 0) {
      events.push({
        type: "heal",
        unitId: target.id,
        amount: restored,
        hpBefore: target.hp,
        hpAfter,
        source: "heal",
      });
    }
  }
  return {
    healerId: -1,
    hits,
    bindingHeal: 0,
    healerHpBefore: 0,
    healerHpAfter: 0,
    attached: [],
    consumed: [],
    link: null,
    events,
  };
}

/**
 * Writes a HealResult into `state` (mutating it): HP restored, knocked-out
 * units stood back up (still counted in `koCount`), the healer's spent buffs
 * dropped, buffs stapled on, the healer's binding heal or its new link.
 * Meant to run on a state the caller already owns/cloned.
 */
export function applyHealResult(state: GameState, result: HealResult): void {
  if (result.link !== null) {
    state.units.find((u) => u.id === result.healerId)!.linkedTo = result.link;
  }
  for (const hit of result.hits) {
    const unit = state.units.find((u) => u.id === hit.unitId);
    if (!unit) continue;
    unit.hp = hit.hpAfter;
    if (hit.revived && unit.knockedOut) unit.knockedOut = false;
  }
  dropBuffs(state, result.consumed);
  for (const { unitId, spec, sourceUnitId } of result.attached) {
    const unit = state.units.find((u) => u.id === unitId);
    if (unit) attachBuff(unit, spec, sourceUnitId);
  }
  if (result.bindingHeal > 0) {
    const healer = state.units.find((u) => u.id === result.healerId);
    if (healer) healer.hp = result.healerHpAfter;
  }
}

/** What one action did, as the link check after it sees it (see endBrokenLinks). */
export interface LinkCheck {
  /** The unit that acted, or null when none did (a power cast from the dock). */
  actorId: number | null;
  /** What it did: a link only minds a move, an attack or a heal (the original's action types 3, 4 and 5). */
  kind: "move" | "attack" | "heal" | "other";
  /** The unit it was aimed at, or null. */
  targetId: number | null;
  /** What it did (its result's events): who it took HP from, and whether it was the heal that made a link. */
  events: readonly GameEvent[];
  /**
   * Units it knocked out and took off the board for good in one go (a
   * train's stomps, see train.ts), which are no longer in `state.units`.
   * To the original they're still there, knocked out (state 10), so a link
   * to or from one ends. Absent: none.
   */
  gone?: readonly Unit[];
}

/**
 * Ends every link the action `check` describes has broken, mutating
 * `state`, and returns what happened - the original's FUN_00456de0, which
 * the action executor runs after every action (0x42cc07). A link ends when:
 * - the two stand more than its `range` apart (Manhattan), or either is
 *   knocked out;
 * - the linker moved, with `stopOnMove`, or attacked or healed, with
 *   `stopOnAttack` - unless at the unit it's linked to, with
 *   `dontStopOnLinkTarget`, or with the very heal that made the link
 *   (0x456ff0);
 * - the linker took damage, with `stopOnDamage` - the damage routine
 *   (FUN_00448a70) ends it there and then (0x448eb0);
 * - the unit it's linked to no longer carries the linker's
 *   `linkedFullHealthAttach` from it (0x457055).
 * The TF2 medic only moving (StopOnMove="false") leaves it be, while it
 * stays within 3 squares. Ending a link takes back what it gave (see
 * linkRemovals): the ubercharge comes off.
 */
export function endBrokenLinks(
  state: GameState,
  check: LinkCheck,
): GameEvent[] {
  const events: GameEvent[] = [];
  const present = [...state.units, ...(check.gone ?? [])];
  for (const linker of present) {
    const linked = present.find((u) => u.id === linker.linkedTo);
    // A linked unit killed outright leaves the link dangling, as the
    // original leaves it (0x456f4d).
    if (!linked) continue;
    // Only a linking heal ever sets linkedTo.
    const ongoing = linker.stats.ongoing!;
    const proto = linker.stats.heal!.linkedFullHealthAttach;
    const acted =
      check.actorId === linker.id &&
      !check.events.some((e) => e.type === "link" && e.unitId === linker.id);
    const ends =
      manhattanDistance(linker, linked) > ongoing.range ||
      linked.knockedOut ||
      linker.knockedOut ||
      (acted &&
        ongoing.stopOnAttack &&
        (check.kind === "attack" || check.kind === "heal") &&
        !(ongoing.dontStopOnLinkTarget && check.targetId === linked.id)) ||
      (acted && ongoing.stopOnMove && check.kind === "move") ||
      (ongoing.stopOnDamage &&
        check.events.some(
          (e) => e.type === "damage" && e.unitId === linker.id,
        )) ||
      !linked.buffs.some(
        (b) => b.sourceUnitId === linker.id && b.spec === proto,
      );
    if (!ends) continue;
    const removals = linkRemovals(linker, linked);
    dropBuffs(state, removals);
    linker.linkedTo = null;
    for (const { unitId, buffName } of removals) {
      events.push({ type: "buffConsumed", unitId, buffName });
    }
    events.push({ type: "unlink", unitId: linker.id, targetId: linked.id });
  }
  return events;
}
