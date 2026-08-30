import type { GridPos } from "./types.js";
import type { GameState, Unit } from "./state.js";
import { inBounds, unitAt } from "./state.js";
import { mitigate } from "./queries.js";

// The combat pipeline: turns one "unit A attacks unit B" intent into a
// concrete list of what happens (damage per target, knockbacks, leech,
// KOs) without touching the state, then a separate step writes that plan
// into a state. Keeping resolve and apply split means the same core is
// used by applyMove() (on a cloned state, for AI search) and by the
// client's animation layer (which needs the event list to drive
// reactions) - see game-controller.ts's #attack().
//
// Single-target and AoE (stats.aoeRadius) hits are modeled, with linear
// or radial knockback and attacker leech. Chain jumps (wizard) would add
// more entries to `hits` the same way AoE does; the rest of the pipeline
// doesn't change when they do. Still TODO from <AttackInfo>: on-hit
// debuffs (AttachProto), conditional damage bonuses, the real damage
// arithmetic (see mitigate() in queries.ts).

/**
 * A structured record of one thing that happened during a move, for
 * consumers that can't re-derive it from a state diff: the client's
 * animation layer (which hit landed, who got shoved where) and the puzzle
 * engine's triggers (onKO). Positions are grid tiles.
 */
export type GameEvent =
  | {
      type: "damage";
      unitId: number;
      amount: number;
      hpBefore: number;
      hpAfter: number;
    }
  | {
      type: "heal";
      unitId: number;
      amount: number;
      hpBefore: number;
      hpAfter: number;
      source: "leech";
    }
  | { type: "knockback"; unitId: number; from: GridPos; to: GridPos }
  | { type: "ko"; unitId: number };

/** What one attacked unit takes from a single attack. */
export interface Hit {
  unitId: number;
  damage: number;
  hpBefore: number;
  hpAfter: number;
  /** True when this hit brought the unit to 0 (it wasn't already out). */
  knockedOut: boolean;
  /** Final tile if the hit shoved the unit; absent if it stayed put. */
  knockbackTo?: GridPos;
}

/**
 * The full plan for one attack: every unit it hits, how much the attacker
 * heals back, and the flat event list built from both. Pure data - call
 * `applyAttackResult` to write it into a state.
 */
export interface AttackResult {
  attackerId: number;
  hits: Hit[];
  /** HP the attacker regains from leech (already capped to its max). */
  leechHeal: number;
  attackerHpBefore: number;
  attackerHpAfter: number;
  events: GameEvent[];
}

/**
 * Where `unit` ends up after being shoved `distance` tiles relative to
 * `origin`: `+distance` moves it directly away from `origin`, `-distance`
 * pulls it toward `origin`. A unit sitting on `origin` has no direction
 * and doesn't move. Walks one tile at a time, stopping before it leaves
 * the board or enters an occupied tile, so the result is always a legal
 * empty tile (possibly the starting one, meaning "couldn't move").
 *
 * `origin` is the attacker's tile for an ordinary knockback and the
 * impact tile for a radial one (radialKnockback) - that's the only
 * difference between "shoved away from whoever hit me" and "blasted
 * outward from the explosion". Direction is diagonal when `unit` isn't
 * row/column aligned with `origin`; exact ranged/arcing knockback pathing
 * (arcingKnockback in the data) is a later refinement.
 *
 * Callers only ever pass a non-zero `distance` (they gate on
 * `spec.knockback !== 0`); a zero would fall through the loop untouched
 * and return the unit's own tile anyway.
 */
function resolveShove(
  state: GameState,
  origin: GridPos,
  unit: Unit,
  distance: number,
): GridPos {
  const sign = distance > 0 ? 1 : -1;
  const step = {
    x: Math.sign(unit.x - origin.x) * sign,
    y: Math.sign(unit.y - origin.y) * sign,
  };
  if (step.x === 0 && step.y === 0) return { x: unit.x, y: unit.y };

  let pos = { x: unit.x, y: unit.y };
  for (let i = 0; i < Math.abs(distance); i++) {
    const next = { x: pos.x + step.x, y: pos.y + step.y };
    if (!inBounds(state.board, next.x, next.y)) break;
    const blocker = unitAt(state, next.x, next.y);
    if (blocker && blocker.id !== unit.id) break;
    pos = next;
  }
  return pos;
}

/**
 * Every live unit the blast touches: just `target` for a single-target
 * hit (aoeRadius 0), or everything within `aoeRadius` of the impact tile
 * for an AoE one. The blast is a full square by default - diagonals
 * included, so radius 1 is the whole 3x3 around the impact - and a
 * Manhattan diamond (`|dx|+|dy| <= r`) only when `aoeUsesGridDistance` is
 * set (voidmonk). See re/README.md's FUN_00453320. The attacker is never
 * included; allies only with `aoeFriendlyFire`. `target` is always first,
 * so `hits[0]` is the unit directly hit.
 */
function blastTargets(state: GameState, attacker: Unit, target: Unit): Unit[] {
  const radius = attacker.stats.aoeRadius;
  if (radius <= 0) return [target];

  const spec = attacker.stats.attack;
  const others = state.units.filter((u) => {
    if (u.knockedOut || u.id === attacker.id || u.id === target.id)
      return false;
    if (u.player === attacker.player && !spec.aoeFriendlyFire) return false;
    const dx = Math.abs(u.x - target.x);
    const dy = Math.abs(u.y - target.y);
    return spec.aoeUsesGridDistance
      ? dx + dy <= radius
      : Math.max(dx, dy) <= radius;
  });
  return [target, ...others];
}

/**
 * Works out everything one attack does, without mutating `state`. Throws
 * if either unit id is unknown - callers pass ids straight from a Move, so
 * a miss is a bug, not a game condition.
 */
export function resolveAttack(
  state: GameState,
  attackerId: number,
  targetId: number,
): AttackResult {
  const attacker = state.units.find((u) => u.id === attackerId);
  const target = state.units.find((u) => u.id === targetId);
  if (!attacker)
    throw new Error(`resolveAttack: no unit with id ${attackerId}`);
  if (!target) throw new Error(`resolveAttack: no unit with id ${targetId}`);

  const spec = attacker.stats.attack;
  const events: GameEvent[] = [];
  const impact: GridPos = { x: target.x, y: target.y };

  // A radial blast pushes everything away from the impact tile; an
  // ordinary knockback pushes away from the attacker.
  const shoveOrigin: GridPos = spec.radialKnockback
    ? impact
    : { x: attacker.x, y: attacker.y };
  // Tiles a shove has already sent someone to this blast, so two units
  // don't get stacked onto the same one in a corner case.
  const shoveClaimed = new Set<string>();

  const hits: Hit[] = [];
  let totalDamage = 0;

  for (const unit of blastTargets(state, attacker, target)) {
    const isPrimary = unit.id === target.id;
    const raw = mitigate(attacker.stats.power, unit, attacker.stats.damageType);
    const damage = isPrimary
      ? raw
      : Math.max(0, Math.round(raw * spec.aoeDamageConservation));
    const hpBefore = unit.hp;
    const hpAfter = Math.max(0, hpBefore - damage);
    const knockedOut = hpAfter <= 0 && !unit.knockedOut;
    totalDamage += damage;

    const hit: Hit = { unitId: unit.id, damage, hpBefore, hpAfter, knockedOut };

    if (damage > 0) {
      events.push({
        type: "damage",
        unitId: unit.id,
        amount: damage,
        hpBefore,
        hpAfter,
      });
    }

    // Knockback applies whether or not the hit was lethal - a killed unit
    // slides to the new tile as it falls (the client rides the KnockedOut
    // clip over the same from/to). Units already knocked out before this
    // attack never reach here - blastTargets/computeAttackTargets exclude
    // them.
    if (spec.knockback !== 0) {
      const to = resolveShove(state, shoveOrigin, unit, spec.knockback);
      const key = `${to.x},${to.y}`;
      if ((to.x !== unit.x || to.y !== unit.y) && !shoveClaimed.has(key)) {
        shoveClaimed.add(key);
        hit.knockbackTo = to;
        events.push({
          type: "knockback",
          unitId: unit.id,
          from: { x: unit.x, y: unit.y },
          to,
        });
      }
    }

    if (knockedOut) events.push({ type: "ko", unitId: unit.id });
    hits.push(hit);
  }

  const attackerHpBefore = attacker.hp;
  let leechHeal = 0;
  if (spec.leechPct > 0 && !attacker.knockedOut) {
    const wanted = Math.round(totalDamage * spec.leechPct);
    leechHeal = Math.min(wanted, attacker.maxHp - attackerHpBefore);
  }
  const attackerHpAfter = attackerHpBefore + leechHeal;
  if (leechHeal > 0) {
    events.push({
      type: "heal",
      unitId: attacker.id,
      amount: leechHeal,
      hpBefore: attackerHpBefore,
      hpAfter: attackerHpAfter,
      source: "leech",
    });
  }

  return {
    attackerId: attacker.id,
    hits,
    leechHeal,
    attackerHpBefore,
    attackerHpAfter,
    events,
  };
}

/**
 * Writes an AttackResult into `state` (mutating it): applies HP changes,
 * moves knocked-back units, flips `knockedOut` and bumps `koCount`, and
 * heals the attacker for leech. Meant to run on a state the caller
 * already owns/cloned.
 */
export function applyAttackResult(
  state: GameState,
  result: AttackResult,
): void {
  for (const hit of result.hits) {
    const unit = state.units.find((u) => u.id === hit.unitId);
    if (!unit) continue;
    unit.hp = hit.hpAfter;
    if (hit.knockbackTo) {
      unit.x = hit.knockbackTo.x;
      unit.y = hit.knockbackTo.y;
    }
    if (hit.knockedOut && !unit.knockedOut) {
      unit.knockedOut = true;
      state.koCount++;
    }
  }

  if (result.leechHeal > 0) {
    const attacker = state.units.find((u) => u.id === result.attackerId);
    if (attacker) attacker.hp = result.attackerHpAfter;
  }
}
