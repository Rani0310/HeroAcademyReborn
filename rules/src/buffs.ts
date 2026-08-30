import type { StatKey, BuffConsume } from "./types.js";
import type { Unit, ActiveBuff } from "./state.js";

// Buff maths. A unit's stats are never read raw off `unit.stats` once
// buffs exist - combat goes through effectiveStat() so weaken, beer,
// physicalWeaknessDebuff etc. all fold in. Auras (paladin's Defiance,
// which radiates from a nearby ally rather than sitting on the unit) are
// a later slice; when they land they get summed in here too.

/**
 * `unit`'s value for `stat` with its buffs applied: base, then every
 * `add` modifier summed on, then every `multiply` modifier compounded.
 * Rounded, and floored at 0 so a stack of debuffs can't make it negative.
 */
export function effectiveStat(unit: Unit, stat: StatKey): number {
  let value = unit.stats[stat];

  for (const { spec } of unit.buffs) {
    for (const effect of spec.effects) {
      if (
        effect.kind === "modifyStat" &&
        effect.stat === stat &&
        effect.mode === "add"
      ) {
        value += effect.value;
      }
    }
  }
  for (const { spec } of unit.buffs) {
    for (const effect of spec.effects) {
      if (
        effect.kind === "modifyStat" &&
        effect.stat === stat &&
        effect.mode === "multiply"
      ) {
        value *= effect.value;
      }
    }
  }

  return Math.max(0, Math.round(value));
}

/** Total hits `unit`'s barrier buffs can absorb right now (0 = none). */
export function barrierCharges(unit: Unit): number {
  let total = 0;
  for (const { spec } of unit.buffs) {
    for (const effect of spec.effects) {
      if (effect.kind === "barrier") total += effect.value;
    }
  }
  return total;
}

/**
 * Drops (mutating `unit.buffs`) the buffs whose `<ConsumeType>` matches
 * `trigger` and returns their specs' names, for the caller to turn into
 * events. `applyAttackResult` is the only caller - `resolveAttack` stays
 * pure and just records which triggers fired.
 */
export function consumeBuffs(unit: Unit, trigger: BuffConsume): string[] {
  const kept: ActiveBuff[] = [];
  const removed: string[] = [];
  for (const buff of unit.buffs) {
    if (buff.spec.consume === trigger) removed.push(buff.spec.name);
    else kept.push(buff);
  }
  if (removed.length > 0) unit.buffs = kept;
  return removed;
}
