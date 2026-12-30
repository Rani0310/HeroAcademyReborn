import type { BuffSpec, SproutSpec } from "./types.js";
import type { GameState, Unit } from "./state.js";
import { createUnit, maxHpOf, roundToFive, unitAt } from "./state.js";
import { applyStatEffects } from "./buffs.js";
import type { GameEvent } from "./combat.js";

// Second Growth, the Wildwood's team bonus, and the healing that goes with
// it. The Wildwood are the remake's own team, so none of this has an
// original behind it.
//
// A Wildwood hero nobody has revived or stomped by the time their body
// goes (see moves.ts expireBodies) leaves a Sapling where they lay, and so
// does an enemy who fell with the Sporecap's spores on them - that one for
// the Wildwood. Every Sapling, and the Elder Oak, heals its neighbours as
// its side's turn ends.

/** A unit grown where a body lay. */
export interface Sprouted {
  unit: Unit;
  bodyId: number;
}

/**
 * What `body` grows into when it goes, and for which player, or null: the
 * spores on it come first (`BuffSpec.sprouts`), and grow for the other
 * side, whose attack they came with; then its type's own
 * (`UnitStats.sprouts`), for its own side.
 */
export function growthOf(
  body: Unit,
): { spec: SproutSpec; player: number } | null {
  const spores = body.buffs.find((b) => b.spec.sprouts)?.spec.sprouts;
  if (spores) return { spec: spores, player: body.player === 0 ? 1 : 0 };
  const own = body.stats.sprouts;
  return own ? { spec: own, player: body.player } : null;
}

/** The unit `spec` grows on `body`'s square for `player`. */
export function sproutAt(
  body: Unit,
  { typeName, stats }: SproutSpec,
  player: number,
): Sprouted {
  return {
    unit: createUnit(typeName, stats, player, body.x, body.y),
    bodyId: body.id,
  };
}

/**
 * Grows what `bodies` leave behind them (mutating `state`), as they go at
 * their side's turn end, and returns it: see growthOf. Nothing grows under
 * someone standing on the square.
 */
export function sprout(state: GameState, bodies: readonly Unit[]): Sprouted[] {
  const grown: Sprouted[] = [];
  for (const body of bodies) {
    const growth = growthOf(body);
    if (!growth || unitAt(state, body.x, body.y)) continue;
    const sprouted = sproutAt(body, growth.spec, growth.player);
    state.units.push(sprouted.unit);
    grown.push(sprouted);
  }
  return grown;
}

/**
 * The HP `unit` gets back as its side's turn ends: what it carries (the
 * Moss Cloak and the Wild Honey, by their `regrowth`), and the `regrowth`
 * of every other standing unit of its side on the eight squares around it.
 */
export function regrowthOf(state: GameState, unit: Unit): number {
  const carried = (value: number, spec: BuffSpec) =>
    applyStatEffects(value, spec, "regrowth");
  let amount = unit.buffs.reduce((sum, b) => carried(sum, b.spec), 0);
  for (const other of state.units) {
    if (
      other.id !== unit.id &&
      other.player === unit.player &&
      !other.knockedOut &&
      Math.max(Math.abs(other.x - unit.x), Math.abs(other.y - unit.y)) <= 1
    ) {
      amount += other.stats.regrowth;
    }
  }
  return roundToFive(amount);
}

/**
 * Heals each of `player`'s standing units by its regrowthOf, up to its max
 * HP (mutating `state`), and returns a `heal` event for each that got any.
 * A type no heal may be aimed at (`notHealable`: a crystal, a Sapling)
 * gets none.
 */
export function regrow(
  state: GameState,
  player: number,
): Extract<GameEvent, { type: "heal" }>[] {
  const events: Extract<GameEvent, { type: "heal" }>[] = [];
  for (const unit of state.units) {
    if (unit.player !== player || unit.knockedOut || unit.stats.notHealable) {
      continue;
    }
    const hpBefore = unit.hp;
    const hpAfter = Math.min(maxHpOf(unit), hpBefore + regrowthOf(state, unit));
    if (hpAfter <= hpBefore) continue;
    unit.hp = hpAfter;
    events.push({
      type: "heal",
      unitId: unit.id,
      amount: hpAfter - hpBefore,
      hpBefore,
      hpAfter,
      source: "regrowth",
    });
  }
  return events;
}
