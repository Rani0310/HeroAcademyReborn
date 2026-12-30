import type { BuffSpec, HatchSpec } from "./types.js";
import type { GameState, Unit } from "./state.js";
import { createUnit } from "./state.js";
import type { AreaCastResult, GameEvent } from "./combat.js";
import { applyAreaCastResult, resolveAreaCast } from "./combat.js";

// What the Sunscour do that nobody else does. They are the remake's own
// team, so none of this has an original behind it.
//
// - Glint, their team bonus: an attack that hurts a crystal, either side's,
//   leaves its striker with a buff (`UnitStats.glint`). They can aim at
//   their own crystals for it (queries.ts computeAttackTargets), which take
//   OWN_CRYSTAL_SHARE of the hit and are never destroyed by it.
// - The Buried Drum (`UnitStats.hatches`): as the other side's turn ends, a
//   wyrm comes up through it, hurting that side's units around it.
// - The Whisperer's hold (`BuffSpec.commands`): until the turn ends, her
//   side can have a unit that wears it act once, as if it were theirs.

/** The share of a hit a side's own crystal takes from one of its units. */
export const OWN_CRYSTAL_SHARE = 0.25;

/** The least HP a side's own strike leaves its crystal on. */
export const OWN_CRYSTAL_FLOOR = 100;

/** The buff that puts `unit` at the other side's command, or null. */
export function holdOn(unit: Pick<Unit, "buffs">): BuffSpec | null {
  return unit.buffs.find((b) => b.spec.commands)?.spec ?? null;
}

/**
 * Whether the side whose turn it is can have `unit`, the other side's, act
 * for it. A type with `<NotEquippable/>` never wears the buff.
 */
export function isCommanded(state: GameState, unit: Unit): boolean {
  return (
    unit.player !== state.activePlayer &&
    !unit.knockedOut &&
    holdOn(unit) !== null
  );
}

/**
 * `state` with the commanded `unit` on the side whose turn it is, for
 * working out its attack: its own side are its enemies then, and every rule
 * that asks whose it is follows. Every other unit is the very same object.
 */
export function commandedView(
  state: GameState,
  unit: Unit,
): { view: GameState; turned: Unit } {
  const turned = { ...unit, player: state.activePlayer };
  const units = state.units.map((u) => (u.id === unit.id ? turned : u));
  return { view: { ...state, units }, turned };
}

/** A drum that has gone off: the wyrm on its square, and what coming up did. */
export interface Hatched {
  unit: Unit;
  /** The drum, already off the board. */
  drum: Unit;
  cast: AreaCastResult;
  /** The units it killed outright (`<DiesOnKnockOut/>`), off the board too. */
  died: Unit[];
}

/** What comes up through `drum`, and where: a unit of its side's, whole and new. */
function hatchling(drum: Unit, { typeName, stats }: HatchSpec): Unit {
  return createUnit(typeName, stats, drum.player, drum.x, drum.y);
}

/**
 * Sets off every standing drum that waited through `ended`'s turn, which is
 * every one of the other side's, mutating `state`. Each hits the units of
 * `ended`'s side in its AOERadius with its own Power, then gives way to its
 * wyrm; each lands before the next is worked out. Crystals are spared: a
 * side can't lose the game to the end of its own turn.
 */
export function hatch(state: GameState, ended: number): Hatched[] {
  const out: Hatched[] = [];
  const drums = state.units.filter(
    (u) => u.stats.hatches && u.player !== ended && !u.knockedOut,
  );
  for (const drum of drums) {
    const { stats } = drum;
    const spared = {
      ...state,
      units: state.units.filter((u) => !u.stats.victoryUnit),
    };
    const cast = resolveAreaCast(spared, drum, {
      casterPlayer: drum.player,
      power: stats.power,
      damageType: stats.damageType,
      aoeRadius: stats.aoeRadius,
      aoeUsesGridDistance: stats.attack.aoeUsesGridDistance,
      aoeFriendlyFire: false,
      knockback: 0,
      attachOnHit: stats.attack.attachOnHit,
    });
    const died = applyAreaCastResult(state, cast);
    const unit = hatchling(drum, stats.hatches!);
    state.units = state.units.map((u) => (u.id === drum.id ? unit : u));
    out.push({ unit, drum, cast, died });
  }
  return out;
}

/** The events of `hatched`, in order: each drum giving way, then its hits. */
export function hatchEvents(hatched: readonly Hatched[]): GameEvent[] {
  return hatched.flatMap(({ unit, drum, cast }) => [
    { type: "hatch", unitId: unit.id, drumId: drum.id } as const,
    ...cast.events,
  ]);
}
