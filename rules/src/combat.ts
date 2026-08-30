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
// Only single-target melee/ranged hits with knockback + leech are modeled
// so far. AoE (stats.aoeRadius) and chain jumps add more entries to
// `hits`; the rest of the pipeline doesn't change when they do.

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
 * One grid step from `from` toward (sign +1) or away from (sign -1) the
 * line to `toward`. Diagonal when the two aren't row/column aligned -
 * fine for the adjacent-melee case; exact ranged-knockback direction
 * (rangedOnlyKnockback / arcingKnockback in the data) is a later refinement.
 */
function stepAlong(from: GridPos, toward: GridPos, sign: 1 | -1): GridPos {
  return {
    x: Math.sign(toward.x - from.x) * sign,
    y: Math.sign(toward.y - from.y) * sign,
  };
}

/**
 * Where `target` ends up after being shoved `knockback` tiles relative to
 * `attacker` (+ pushes away, - pulls toward). Walks one tile at a time and
 * stops before leaving the board or entering an occupied tile, so the
 * result is always a legal empty tile (possibly the starting one, meaning
 * "couldn't move").
 */
function resolveKnockback(
  state: GameState,
  attacker: Unit,
  target: Unit,
  knockback: number,
): GridPos {
  if (knockback === 0) return { x: target.x, y: target.y };

  const sign: 1 | -1 = knockback > 0 ? 1 : -1;
  const step = stepAlong(attacker, target, sign);
  if (step.x === 0 && step.y === 0) return { x: target.x, y: target.y };

  let pos = { x: target.x, y: target.y };
  for (let i = 0; i < Math.abs(knockback); i++) {
    const next = { x: pos.x + step.x, y: pos.y + step.y };
    if (!inBounds(state.board, next.x, next.y)) break;
    const blocker = unitAt(state, next.x, next.y);
    if (blocker && blocker.id !== target.id) break;
    pos = next;
  }
  return pos;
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

  const events: GameEvent[] = [];

  const damage = mitigate(
    attacker.stats.power,
    target,
    attacker.stats.damageType,
  );
  const hpBefore = target.hp;
  const hpAfter = Math.max(0, hpBefore - damage);
  const knockedOut = hpAfter <= 0 && !target.knockedOut;

  const hit: Hit = { unitId: target.id, damage, hpBefore, hpAfter, knockedOut };
  events.push({
    type: "damage",
    unitId: target.id,
    amount: damage,
    hpBefore,
    hpAfter,
  });

  // A unit dropped this hit falls where it stood - no shove.
  if (!knockedOut && hpAfter > 0 && attacker.stats.attack.knockback !== 0) {
    const to = resolveKnockback(
      state,
      attacker,
      target,
      attacker.stats.attack.knockback,
    );
    if (to.x !== target.x || to.y !== target.y) {
      hit.knockbackTo = to;
      events.push({
        type: "knockback",
        unitId: target.id,
        from: { x: target.x, y: target.y },
        to,
      });
    }
  }

  if (knockedOut) events.push({ type: "ko", unitId: target.id });

  const totalDamage = hit.damage;
  const attackerHpBefore = attacker.hp;
  let leechHeal = 0;
  if (attacker.stats.attack.leechPct > 0 && !attacker.knockedOut) {
    const wanted = Math.round(totalDamage * attacker.stats.attack.leechPct);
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
    hits: [hit],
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
