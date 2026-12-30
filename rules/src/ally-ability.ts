import type { GridPos } from "./types.js";
import type { GameState, Unit } from "./state.js";
import { manhattanDistance } from "./queries.js";
import type { GameEvent } from "./combat.js";

// The <AllyAbility> action - a unit's move aimed at one of its own side
// rather than an enemy. The only one in the shipped data is the ninja's
// TeleportSwap: it trades tiles with any ally on the board. Like heal.ts,
// resolve and apply are split - `resolveAllyAbility` is a pure plan,
// `applyAllyAbilityResult` writes it into a state.
//
// Ported from the Steam build (re/findings/steam_ally_ability*.c):
// FUN_00445570 decides whether a target is legal, FUN_004486a0 carries the
// ability out. Neither checks line of sight or the caster's MinRange, so a
// swap reaches past blockers and onto an adjacent ally alike. The swap
// doesn't burn weaken or anything else the engine models: its closing
// FUN_0044e890(0, 0) only consumes the Action/ActionOr* buff types, which
// the buff loader doesn't read yet (a weaken's PowerUsingAction survives).

/**
 * How far `unit`'s ally ability reaches: its MaxRange plus the ability's
 * `<RangeModifier>` (the ninja's 1 + 100). 0 for a unit without one.
 */
export function allyAbilityRange(unit: Unit): number {
  const ability = unit.stats.allyAbility;
  if (!ability) return 0;
  return unit.stats.maxRange + ability.rangeModifier;
}

/**
 * Every ally `unit` could use its ally ability on right now: its own
 * side's units other than itself, standing (the ninja's
 * `<RequiredTargetState>DeployedToGameBoard`, which a knocked-out unit
 * isn't), within `allyAbilityRange` (Manhattan distance, as FUN_0044e6e0
 * measures it), and - for a swap - not `cantTeleportWith`. The Wildwood's
 * Foxglove only reaches one type of them, `onlyType`.
 *
 * An ability that doesn't swap has no effect this engine models, so like a
 * heal that would do nothing (see computeHealTargets) it's never offered.
 */
export function computeAllyAbilityTargets(
  state: GameState,
  unit: Unit,
): Unit[] {
  const ability = unit.stats.allyAbility;
  if (!ability?.swapWithAlly || unit.knockedOut) return [];
  const range = allyAbilityRange(unit);
  return state.units.filter(
    (ally) =>
      ally.id !== unit.id &&
      ally.player === unit.player &&
      !ally.knockedOut &&
      !ally.stats.cantTeleportWith &&
      (!ability.onlyType || ally.typeName === ability.onlyType) &&
      manhattanDistance(unit, ally) <= range,
  );
}

/** One unit relocated by an ally ability, and where from/to. */
export interface Teleport {
  unitId: number;
  from: GridPos;
  to: GridPos;
}

/** The full plan for one ally ability - pure data, see `applyAllyAbilityResult`. */
export interface AllyAbilityResult {
  casterId: number;
  targetId: number;
  /** For a swap, the caster onto the target's tile and the target onto the caster's - in that order. */
  teleports: Teleport[];
  events: GameEvent[];
}

/**
 * Works out what `casterId`'s ally ability does to `targetId`, without
 * mutating `state`: for a swap, each takes the other's tile. Throws on an
 * unknown id or a caster with no ally ability - callers pass ids straight
 * from a Move, so that's a bug, not a game condition.
 */
export function resolveAllyAbility(
  state: GameState,
  casterId: number,
  targetId: number,
): AllyAbilityResult {
  const caster = state.units.find((u) => u.id === casterId);
  const target = state.units.find((u) => u.id === targetId);
  if (!caster) {
    throw new Error(`resolveAllyAbility: no unit with id ${casterId}`);
  }
  if (!target) {
    throw new Error(`resolveAllyAbility: no unit with id ${targetId}`);
  }
  const ability = caster.stats.allyAbility;
  if (!ability) {
    throw new Error(
      `resolveAllyAbility: ${caster.typeName} has no ally ability`,
    );
  }

  const teleports: Teleport[] = [];
  if (ability.swapWithAlly) {
    const casterTile = { x: caster.x, y: caster.y };
    const targetTile = { x: target.x, y: target.y };
    teleports.push(
      { unitId: caster.id, from: casterTile, to: targetTile },
      { unitId: target.id, from: targetTile, to: casterTile },
    );
  }
  return {
    casterId,
    targetId,
    teleports,
    events: teleports.map((t): GameEvent => ({ type: "teleport", ...t })),
  };
}

/** Writes an AllyAbilityResult into `state` (mutating it) - puts every teleported unit on its new tile. */
export function applyAllyAbilityResult(
  state: GameState,
  result: AllyAbilityResult,
): void {
  for (const { unitId, to } of result.teleports) {
    const unit = state.units.find((u) => u.id === unitId);
    if (!unit) continue;
    unit.x = to.x;
    unit.y = to.y;
  }
}
