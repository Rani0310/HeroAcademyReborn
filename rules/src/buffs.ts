import type { StatKey, BuffStatKey, BuffConsume, BuffSpec } from "./types.js";
import type { Unit, ActiveBuff, GameState } from "./state.js";
import { roundToFive, maxHpGain, maxHpOf } from "./state.js";
import { SOUL_LEECH_POWER } from "./soul-leech.js";

// Buff maths. A unit's stats are never read raw off `unit.stats` once
// buffs exist - combat goes through effectiveStat() so weaken, beer,
// physicalWeaknessDebuff etc. all fold in. Auras (paladin's Defiance,
// which radiates from a nearby ally rather than sitting on the unit) are
// a later slice; when they land they get summed in here too.

/**
 * What the premium/special square `unit` is standing on is worth to it, if
 * it's of `type` - matched by the tile's type lowercased ("power"/
 * "defense"/"resist" for a stat, "victorydamageadd"/"victorydamagesubtract"
 * for the crystal squares), worth `trunc(<amount> * premiumBonus)` (the
 * original's FUN_0048b1e0). Speed premium tiles boost move range instead -
 * see queries.ts's effectiveMoveRange().
 */
function premiumTileAmount(state: GameState, unit: Unit, type: string): number {
  const tile = state.premiumTiles.find(
    (t) => t.x === unit.x && t.y === unit.y && t.type.toLowerCase() === type,
  );
  if (!tile) return 0;
  const amount = state.settings.premiumTileAmounts[type] ?? 0;
  return Math.trunc(amount * unit.stats.premiumBonus);
}

/**
 * The flat damage `player`'s hits on an enemy crystal get from the crystal
 * squares (the original's FUN_0045bd10): each of `player`'s standing units
 * on an Assault Boost (VictoryDamageAdd) square adds its 300, and each
 * standing enemy on a Crystal Boost (VictoryDamageSubtract) square its
 * -200, both scaled by that unit's own PremiumBonus - which is why an
 * engineer (1.4) on the square is worth more than any other unit. A
 * knocked-out unit counts for nothing. See combat.ts's resolveHits for
 * where it lands.
 */
export function crystalDamageBonus(state: GameState, player: number): number {
  let bonus = 0;
  for (const unit of state.units) {
    if (unit.knockedOut) continue;
    bonus += premiumTileAmount(
      state,
      unit,
      unit.player === player ? "victorydamageadd" : "victorydamagesubtract",
    );
  }
  return bonus;
}

/**
 * How many of `player`'s standing units are on an Assault Boost
 * (VictoryDamageAdd) square - the original's FUN_0045bdf0. The other
 * side's crystals show it as the level of their debuff effect: one unit
 * lights it, two or more light it harder (the client's crystal debuff).
 */
export function assaultSquareCount(state: GameState, player: number): number {
  return state.units.filter(
    (unit) =>
      unit.player === player &&
      !unit.knockedOut &&
      state.premiumTiles.some(
        (t) =>
          t.x === unit.x &&
          t.y === unit.y &&
          t.type.toLowerCase() === "victorydamageadd",
      ),
  ).length;
}

/**
 * `unit`'s value for `stat` with any premium square it stands on and its
 * buffs applied, built the way the original's own stat getters build it
 * (re/README.md "Damage formula"): Power starts with SOUL_LEECH_POWER for
 * each body a wraith has consumed (FUN_0044d140 at 0x44d1aa), the square's
 * bonus is added (to Power before buffs, to Defense/Resist after - those
 * buffs are all adds, so only Power cares), then each buff's effects apply in the order it was
 * attached, truncating to a whole number after every buff, then each ally
 * aura reaching it the same way, and Power finally rounds to the nearest 5. Defense and Resist aren't floored at 0:
 * a debuff that drives them negative (poisoner, jarate, physicalWeakness)
 * is how a unit takes extra damage - see mitigate() in queries.ts.
 */
export function effectiveStat(
  state: GameState,
  unit: Unit,
  stat: StatKey,
): number {
  const premium = premiumTileAmount(state, unit, stat);
  let value =
    unit.stats[stat] +
    (stat === "power" ? unit.soulsConsumed * SOUL_LEECH_POWER + premium : 0);

  for (const { spec } of unit.buffs) {
    value = Math.trunc(applyStatEffects(value, spec, stat));
  }

  // Then every ally aura reaching it, in board order: each living unit on
  // its side but itself whose own <BuffInfo Range> covers it - the
  // paladin's Defiance. The original's Power/Defense/Resist getters run
  // this step (FUN_00447b90) right after the unit's own buffs.
  for (const source of state.units) {
    const aura = source.stats.aura;
    if (
      !aura ||
      source.id === unit.id ||
      source.player !== unit.player ||
      source.knockedOut ||
      Math.max(Math.abs(source.x - unit.x), Math.abs(source.y - unit.y)) >
        aura.range
    ) {
      continue;
    }
    value = Math.trunc(applyStatEffects(value, aura.spec, stat));
  }

  if (stat !== "power") return value + premium;
  // Then RepeatedAttackBonus (the TF2 heavy's spin-up) for each attack it
  // made in a row just before this action, before the rounding
  // (FUN_0044d140 at 0x44d4fd-0x44d569).
  const run = state.attackStreak;
  if (run?.unitId === unit.id) {
    value += unit.stats.attack.repeatedAttackBonus * run.count;
  }
  return Math.max(0, roundToFive(value));
}

/** `value` with `spec`'s modifyStat effects on `stat` applied, in order. */
export function applyStatEffects(
  value: number,
  spec: BuffSpec,
  stat: BuffStatKey,
): number {
  for (const effect of spec.effects) {
    if (effect.kind === "modifyStat" && effect.stat === stat) {
      value =
        effect.mode === "add" ? value + effect.value : value * effect.value;
    }
  }
  return value;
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

/**
 * Equips `spec` onto `unit` as the original's equip routine does
 * (FUN_0044bef0): it goes on (attachBuff), and an item that raises max HP
 * - armor, a resist helm - raises the HP the unit has by the same, through
 * the HP pool (0x44c05b-0x44c089: rounded to 5, up to the new max). So a
 * knight at full health stays at full health in his armor. One that
 * lowers it leaves the HP be.
 */
export function equipGear(
  unit: Unit,
  spec: BuffSpec,
  sourceUnitId: number,
): void {
  attachBuff(unit, spec, sourceUnitId);
  const gain = maxHpGain(unit, spec);
  if (gain > 0) {
    unit.hp = Math.min(maxHpOf(unit), unit.hp + roundToFive(gain));
  }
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
 * Takes every `endOfTurn` buff off the board (mutating `state`), as a turn
 * ends. The original's turn end (FUN_0044c870, for each unit) removes an
 * EndOfTurn buff (ConsumeType 10) whose own player (`+0x2c`) is the one
 * whose turn it was - and a buff that goes on with a hit is its
 * attacker's (FUN_0044cc70 creates it for the attacker's player), so it
 * was put on during that same turn. Only `comboDebuff` is EndOfTurn, and
 * only a hit puts one on, so every one on the board at a turn's end is
 * that player's.
 */
export function dropEndOfTurnBuffs(state: GameState): void {
  for (const unit of state.units) {
    consumeBuffs(unit, "endOfTurn");
  }
}

/**
 * Drops (mutating `unit.buffs`) the buffs whose `<ConsumeType>` matches
 * `trigger` and returns their specs' names, for the caller to turn into
 * events: dropEndOfTurnBuffs, and a move using up its mover's `onMove`
 * ones (moves.ts applyMoveVerbose, and the client's own move) -
 * `resolveAttack` stays pure and just records which triggers fired.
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
