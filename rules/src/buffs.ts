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

  for (const spec of aurasOn(state, unit)) {
    value = Math.trunc(applyStatEffects(value, spec, stat));
  }

  if (stat !== "power") {
    return value + resonanceBonus(state, unit) + premium;
  }
  // Then RepeatedAttackBonus (the TF2 heavy's spin-up) for each attack it
  // made in a row just before this action, before the rounding
  // (FUN_0044d140 at 0x44d4fd-0x44d569).
  const run = state.attackStreak;
  if (run?.unitId === unit.id) {
    value += unit.stats.attack.repeatedAttackBonus * run.count;
  }
  return Math.max(0, roundToFive(value));
}

/**
 * The aura of every ally that reaches `unit`, in board order: each standing
 * unit of its side whose own `<BuffInfo Range>` covers it - and its own, if
 * that `includesSelf` (the Wildwood's Thornhart). The original's Power/
 * Defense/Resist getters run this step for the paladin's Defiance
 * (FUN_00447b90) right after the unit's own buffs.
 */
export function aurasOn(state: GameState, unit: Unit): BuffSpec[] {
  const specs: BuffSpec[] = [];
  for (const source of state.units) {
    const aura = source.stats.aura;
    if (
      !aura ||
      (source.id === unit.id && !aura.includesSelf) ||
      source.player !== unit.player ||
      source.knockedOut ||
      Math.max(Math.abs(source.x - unit.x), Math.abs(source.y - unit.y)) >
        aura.range
    ) {
      continue;
    }
    specs.push(aura.spec);
  }
  return specs;
}

/** The Defense and Resist each resonating neighbour is worth, in percent. */
export const RESONANCE_PER_NEIGHBOUR = 10;
/** The most a unit's neighbours can give it. */
export const RESONANCE_MAX = 30;

/**
 * What Resonance adds to `unit`'s Defense and Resist: the Shardbound's team
 * bonus, the remake's own. RESONANCE_PER_NEIGHBOUR for each of its side's
 * units on the eight squares around it that's standing and resonates too,
 * times that unit's own `resonance`, up to RESONANCE_MAX. Its side's
 * crystals count as one each, whatever the team: they are what turned the
 * Shardbound to crystal. 0 for a unit that doesn't resonate, the crystals
 * themselves included.
 */
export function resonanceBonus(state: GameState, unit: Unit): number {
  if (unit.stats.resonance === 0) return 0;
  let strength = 0;
  for (const other of state.units) {
    if (
      other.id === unit.id ||
      other.player !== unit.player ||
      other.knockedOut ||
      Math.max(Math.abs(other.x - unit.x), Math.abs(other.y - unit.y)) > 1
    ) {
      continue;
    }
    strength += other.stats.victoryUnit ? 1 : other.stats.resonance;
  }
  return Math.min(RESONANCE_MAX, strength * RESONANCE_PER_NEIGHBOUR);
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
        effect.mode === "add"
          ? value + effect.value
          : effect.mode === "multiply"
            ? value * effect.value
            : Math.min(value, effect.value);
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

/**
 * The damage `unit`'s buffs add to each hit of its attacks (FUN_0044bde0,
 * summed from 0 and truncated after every buff). The attack resolver, its
 * one caller (0x446d51), puts it in the hit's flat bonus: a scroll, the
 * melee/ranged multiplier and the assault boost don't scale it, and it
 * isn't in the unit's Power, so it doesn't make a big attack either. The
 * target's Defense or Resist does take its share.
 */
export function unmodifiedPower(unit: Unit): number {
  let value = 0;
  for (const { spec } of unit.buffs) {
    value = Math.trunc(applyStatEffects(value, spec, "unmodifiedPower"));
  }
  return value;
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
 * Gives each of `player`'s standing units with an `autoAttach` that buff
 * (mutating them), unless it still carries one, and returns the units that
 * got it, for the caller's visuals: the TF2 sniper crouching as its turn
 * ends. The original does it in two places. An action that spends the last
 * AP does it itself as it finishes (FUN_004570c0, 0x42cc12-0x42cc42); the
 * turn's end does it for a turn ended with AP left (FUN_0045a510, after the
 * bodies expire and the charges refill, before the endOfTurn buffs drop -
 * FUN_0045a030). Neither gives it to a unit that has it (FUN_0044bb10) or
 * is knocked out, so doing both gives one.
 */
export function attachTurnEndBuffs(state: GameState, player: number): Unit[] {
  const given: Unit[] = [];
  for (const unit of state.units) {
    const spec = unit.stats.autoAttach;
    if (!spec || unit.player !== player || unit.knockedOut) continue;
    if (unit.buffs.some((b) => b.spec.name === spec.name)) continue;
    attachBuff(unit, spec, unit.id);
    given.push(unit);
  }
  return given;
}

/**
 * Drops (mutating `unit.buffs`) the buffs whose `<ConsumeType>` matches
 * one of `triggers` and returns their specs' names, for the caller to turn
 * into events: dropEndOfTurnBuffs, and consumeMoveBuffs -
 * `resolveAttack` stays pure and just records which triggers fired.
 */
export function consumeBuffs(unit: Unit, ...triggers: BuffConsume[]): string[] {
  const kept: ActiveBuff[] = [];
  const removed: string[] = [];
  for (const buff of unit.buffs) {
    if (triggers.includes(buff.spec.consume)) removed.push(buff.spec.name);
    else kept.push(buff);
  }
  if (removed.length > 0) unit.buffs = kept;
  return removed;
}

/**
 * What `unit`'s own move uses up (see consumeBuffs): the sandvich's `onMove`
 * and the sniper's crouch - for moves.ts applyMoveVerbose and the client's
 * own move. The original's move (FUN_00448870) moves the unit, then calls
 * FUN_0044e9b0 with 0 (0x4488f7), which takes both kinds; a push passes 1
 * (0x450d25), which only takes the crouch (see combat.ts pushedOut).
 */
export function consumeMoveBuffs(unit: Unit): string[] {
  const used = consumeBuffs(unit, "onMove", "onActionMoveOrDamage");
  // The Whisperer's hold goes too: a unit it moves has done its one thing
  // (see sands.ts). Nobody wears one on their own side's turn.
  const held = unit.buffs.filter((b) => b.spec.commands);
  unit.buffs = unit.buffs.filter((b) => !b.spec.commands);
  return [...used, ...held.map((b) => b.spec.name)];
}
