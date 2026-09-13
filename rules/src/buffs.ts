import type { StatKey, BuffConsume, BuffSpec } from "./types.js";
import type { Unit, ActiveBuff, GameState } from "./state.js";

// Buff maths. A unit's stats are never read raw off `unit.stats` once
// buffs exist - combat goes through effectiveStat() so weaken, beer,
// physicalWeaknessDebuff etc. all fold in. Auras (paladin's Defiance,
// which radiates from a nearby ally rather than sitting on the unit) are
// a later slice; when they land they get summed in here too.

/**
 * The premium/special square `unit` is standing on that boosts `stat`, if
 * any - matched by the tile's type lowercased against the stat name
 * ("power"/"defense"/"resist"). Speed premium tiles boost move range, not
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
  return tile ? (state.settings.premiumTileAmounts[stat] ?? 0) : 0;
}

/**
 * `unit`'s value for `stat` with its buffs and any premium square it
 * stands on applied: base (+ a Power square's flat `<amount>`), then every
 * `add` buff summed on, then every `multiply` buff compounded, then a
 * Defense/Resist square's `+<amount>%`. Rounded, floored at 0 so a stack
 * of debuffs can't make it negative. The premium-square rules (Power flat,
 * Defense/Resist percentage) match the original's own tooltips - see
 * re/findings/Localizable_en.strings.txt "PremiumTile_*_TooltipDescription".
 */
export function effectiveStat(
  state: GameState,
  unit: Unit,
  stat: StatKey,
): number {
  let value = unit.stats[stat];

  const premium = premiumStatTileAmount(state, unit, stat);
  if (premium !== 0 && stat === "power") value += premium;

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

  if (premium !== 0 && stat !== "power") value *= 1 + premium / 100;

  return Math.max(0, Math.round(value));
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
