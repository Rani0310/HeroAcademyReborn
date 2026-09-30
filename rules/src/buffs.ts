import type { StatKey, BuffConsume, BuffSpec } from "./types.js";
import type { Unit, ActiveBuff, GameState } from "./state.js";
import { roundToFive } from "./state.js";
import { SOUL_LEECH_POWER } from "./soul-leech.js";

// Buff maths. A unit's stats are never read raw off `unit.stats` once
// buffs exist - combat goes through effectiveStat() so weaken, beer,
// physicalWeaknessDebuff etc. all fold in. Auras (paladin's Defiance,
// which radiates from a nearby ally rather than sitting on the unit) are
// a later slice; when they land they get summed in here too.

/**
 * What the premium/special square `unit` is standing on adds to `stat`, if
 * any - matched by the tile's type lowercased against the stat name
 * ("power"/"defense"/"resist"), worth `trunc(<amount> * premiumBonus)`
 * (the original's FUN_0048b1e0). Speed premium tiles boost move range, not
 * a StatKey - see queries.ts's effectiveMoveRange().
 */
function premiumStatTileAmount(
  state: GameState,
  unit: Unit,
  stat: StatKey,
): number {
  const tile = state.premiumTiles.find(
    (t) => t.x === unit.x && t.y === unit.y && t.type.toLowerCase() === stat,
  );
  if (!tile) return 0;
  const amount = state.settings.premiumTileAmounts[stat] ?? 0;
  return Math.trunc(amount * unit.stats.premiumBonus);
}

/**
 * `unit`'s value for `stat` with any premium square it stands on and its
 * buffs applied, built the way the original's own stat getters build it
 * (re/README.md "Damage formula"): Power starts with SOUL_LEECH_POWER for
 * each body a wraith has consumed (FUN_0044d140 at 0x44d1aa), the square's
 * bonus is added (to Power before buffs, to Defense/Resist after - those
 * buffs are all adds, so only Power cares), then each buff's effects apply in the order it was
 * attached, truncating to a whole number after every buff, and Power
 * finally rounds to the nearest 5. Defense and Resist aren't floored at 0:
 * a debuff that drives them negative (poisoner, jarate, physicalWeakness)
 * is how a unit takes extra damage - see mitigate() in queries.ts.
 */
export function effectiveStat(
  state: GameState,
  unit: Unit,
  stat: StatKey,
): number {
  const premium = premiumStatTileAmount(state, unit, stat);
  let value =
    unit.stats[stat] +
    (stat === "power" ? unit.soulsConsumed * SOUL_LEECH_POWER + premium : 0);

  for (const { spec } of unit.buffs) {
    for (const effect of spec.effects) {
      if (effect.kind === "modifyStat" && effect.stat === stat) {
        value =
          effect.mode === "add" ? value + effect.value : value * effect.value;
      }
    }
    value = Math.trunc(value);
  }

  if (stat !== "power") return value + premium;
  return Math.max(0, roundToFive(value));
}

/**
 * Staples `spec` onto `unit` (mutating `unit.buffs`), crediting `sourceUnitId`
 * as whoever applied it - an attacker for an on-hit `AttachProto`, or the
 * unit itself for a dock item equipped directly with no caster involved.
 */
export function attachBuff(
  unit: Unit,
  spec: BuffSpec,
  sourceUnitId: number,
): void {
  unit.buffs.push({ spec, sourceUnitId });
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
