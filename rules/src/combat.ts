import type { GridPos, BuffSpec, ChainSpec } from "./types.js";
import type { GameState, Unit } from "./state.js";
import { inBounds, unitAt } from "./state.js";
import { mitigate } from "./queries.js";
import { effectiveStat, barrierCharges } from "./buffs.js";

// The combat pipeline: turns one "unit A attacks unit B" intent into a
// concrete list of what happens (damage per target, knockbacks, leech,
// KOs) without touching the state, then a separate step writes that plan
// into a state. Keeping resolve and apply split means the same core is
// used by applyMove() (on a cloned state, for AI search) and by the
// client's animation layer (which needs the event list to drive
// reactions) - see game-controller.ts's #attack().
//
// Single-target and AoE (stats.aoeRadius) hits are modeled, with linear
// or radial knockback, attacker leech, buff-aware stats (effectiveStat),
// barrier absorption, and on-hit buff attach/consume (AttachProto,
// ConsumeType). Chain jumps (wizard) would add more entries to `hits` the
// same way AoE does; the rest of the pipeline doesn't change when they
// do. Still TODO from <AttackInfo>: conditional damage bonuses, the real
// damage arithmetic (see mitigate() in queries.ts).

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
  | { type: "ko"; unitId: number }
  /** A barrier buff absorbed the hit whole - `unitId` took no damage. */
  | { type: "blocked"; unitId: number }
  | { type: "buffAttached"; unitId: number; buffName: string }
  | { type: "buffConsumed"; unitId: number; buffName: string };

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
  /** True if a barrier buff ate the hit (damage forced to 0). */
  blockedByBarrier: boolean;
}

/** A buff to staple onto `unitId` when the result is applied. */
export interface BuffAttachment {
  unitId: number;
  spec: BuffSpec;
  sourceUnitId: number;
}

/** A buff to drop from `unitId` (by name, first match) when applied. */
export interface BuffRemoval {
  unitId: number;
  buffName: string;
}

/**
 * The full plan for one attack: every unit it hits, how much the attacker
 * heals back, the buffs to attach/remove, and the flat event list built
 * from all of it. Pure data - call `applyAttackResult` to write it into a
 * state.
 */
export interface AttackResult {
  attackerId: number;
  hits: Hit[];
  /** HP the attacker regains from leech (already capped to its max). */
  leechHeal: number;
  attackerHpBefore: number;
  attackerHpAfter: number;
  attached: BuffAttachment[];
  consumed: BuffRemoval[];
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

/** A unit this attack lands on, and its share of the base damage (1 = full). */
interface TargetShare {
  unit: Unit;
  damageFactor: number;
}

/** `a` within `radius` of `b`, by full-square distance or Manhattan diamond. */
function withinRadius(
  a: Unit,
  b: Unit,
  radius: number,
  useGridDistance: boolean,
): boolean {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return useGridDistance ? dx + dy <= radius : Math.max(dx, dy) <= radius;
}

/**
 * The AoE-splash neighbours of `target` (not `target` itself): every live
 * unit within `aoeRadius`, a full square by default - diagonals included,
 * so radius 1 is the whole 3x3 - or a Manhattan diamond when
 * `aoeUsesGridDistance` is set (voidmonk). See re/README.md's
 * FUN_00453320. The attacker is never included; allies only with
 * `aoeFriendlyFire`.
 */
function blastNeighbours(
  state: GameState,
  attacker: Unit,
  target: Unit,
): Unit[] {
  const spec = attacker.stats.attack;
  return state.units.filter((u) => {
    if (u.knockedOut || u.id === attacker.id || u.id === target.id)
      return false;
    if (u.player === attacker.player && !spec.aoeFriendlyFire) return false;
    return withinRadius(
      u,
      target,
      attacker.stats.aoeRadius,
      spec.aoeUsesGridDistance,
    );
  });
}

/**
 * The chain-lightning arc after the primary hit: from `target`, jump to
 * the nearest not-yet-struck enemy within `chain.radius`, up to
 * `chain.jumps` times, each hit at `chain.falloff` times the previous
 * one's factor. Chains only to enemies (chainHealOnly isn't modelled).
 * Line of sight isn't checked - the bolt arcs unit to unit.
 */
function chainArc(
  state: GameState,
  attacker: Unit,
  target: Unit,
  chain: ChainSpec,
): TargetShare[] {
  const out: TargetShare[] = [];
  const struck = new Set<number>([attacker.id, target.id]);
  const useGrid = attacker.stats.attack.aoeUsesGridDistance;
  let from = target;
  let factor = 1;

  for (let jump = 0; jump < chain.jumps; jump++) {
    let best: Unit | null = null;
    let bestDist = Infinity;
    for (const u of state.units) {
      if (u.knockedOut || struck.has(u.id)) continue;
      if (u.player === attacker.player) continue;
      if (!withinRadius(u, from, chain.radius, useGrid)) continue;
      const dist = Math.abs(u.x - from.x) + Math.abs(u.y - from.y);
      if (
        dist < bestDist ||
        (dist === bestDist && best !== null && u.id < best.id)
      ) {
        best = u;
        bestDist = dist;
      }
    }
    if (best === null) break;
    factor *= chain.falloff;
    out.push({ unit: best, damageFactor: factor });
    struck.add(best.id);
    from = best;
  }
  return out;
}

/**
 * Everyone this attack lands on, `target` first (so `hits[0]` is the unit
 * directly hit) at full damage, then either its AoE-splash neighbours
 * (each at `aoeDamageConservation`) or its chain arc (compounding
 * `chainFalloff`). A unit has one or the other, never both.
 */
function attackTargets(
  state: GameState,
  attacker: Unit,
  target: Unit,
): TargetShare[] {
  const spec = attacker.stats.attack;
  const shares: TargetShare[] = [{ unit: target, damageFactor: 1 }];

  if (attacker.stats.aoeRadius > 0) {
    for (const u of blastNeighbours(state, attacker, target)) {
      shares.push({ unit: u, damageFactor: spec.aoeDamageConservation });
    }
  } else if (spec.chain) {
    shares.push(...chainArc(state, attacker, target, spec.chain));
  }
  return shares;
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
  const attached: BuffAttachment[] = [];
  const consumed: BuffRemoval[] = [];
  const impact: GridPos = { x: target.x, y: target.y };
  const isPhysical = attacker.stats.damageType.toLowerCase() !== "magic";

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

  const power = effectiveStat(state, attacker, "power");

  for (const { unit, damageFactor } of attackTargets(state, attacker, target)) {
    const raw = mitigate(state, power, unit, attacker.stats.damageType);
    let damage = Math.max(0, Math.round(raw * damageFactor));

    // A barrier buff (shield) eats the whole hit and is spent doing it -
    // no damage, no knockback, no on-hit debuff.
    let blockedByBarrier = false;
    if (damage > 0 && barrierCharges(unit) > 0) {
      const barrier = unit.buffs.find(
        (b) =>
          b.spec.consume === "triggered" &&
          b.spec.effects.some((e) => e.kind === "barrier"),
      );
      if (barrier) {
        damage = 0;
        blockedByBarrier = true;
        consumed.push({ unitId: unit.id, buffName: barrier.spec.name });
        events.push({ type: "blocked", unitId: unit.id });
        events.push({
          type: "buffConsumed",
          unitId: unit.id,
          buffName: barrier.spec.name,
        });
      }
    }

    const hpBefore = unit.hp;
    const hpAfter = Math.max(0, hpBefore - damage);
    const knockedOut = hpAfter <= 0 && !unit.knockedOut;
    totalDamage += damage;

    const hit: Hit = {
      unitId: unit.id,
      damage,
      hpBefore,
      hpAfter,
      knockedOut,
      blockedByBarrier,
    };

    if (damage > 0) {
      events.push({
        type: "damage",
        unitId: unit.id,
        amount: damage,
        hpBefore,
        hpAfter,
      });

      // Taking damage burns the target's on-damage buffs
      // (poisonerDebuff, physicalWeaknessDebuff, beer)...
      for (const buff of unit.buffs) {
        const c = buff.spec.consume;
        if (c === "onDamaged" || (c === "onDamagedPhysical" && isPhysical)) {
          consumed.push({ unitId: unit.id, buffName: buff.spec.name });
          events.push({
            type: "buffConsumed",
            unitId: unit.id,
            buffName: buff.spec.name,
          });
        }
      }
      // ...and staples on whatever this attack carries (priestess ->
      // weaken, bazooka -> physicalWeaknessDebuff).
      for (const buffSpec of spec.attachOnHit) {
        attached.push({
          unitId: unit.id,
          spec: buffSpec,
          sourceUnitId: attacker.id,
        });
        events.push({
          type: "buffAttached",
          unitId: unit.id,
          buffName: buffSpec.name,
        });
      }
    }

    // Knockback applies whether or not the hit was lethal - a killed unit
    // slides to the new tile as it falls (the client rides the KnockedOut
    // clip over the same from/to). A barrier that ate the hit also stops
    // the shove. Units already knocked out before this attack never reach
    // here - blastTargets/computeAttackTargets exclude them.
    if (spec.knockback !== 0 && !blockedByBarrier) {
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

  // The attacker's own "spend on your next attack" buffs (weaken it's
  // carrying, scroll, meat) fired for this hit's damage above and now
  // wear off.
  for (const buff of attacker.buffs) {
    if (buff.spec.consume === "onPowerAction") {
      consumed.push({ unitId: attacker.id, buffName: buff.spec.name });
      events.push({
        type: "buffConsumed",
        unitId: attacker.id,
        buffName: buff.spec.name,
      });
    }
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
    attached,
    consumed,
    events,
  };
}

/**
 * Writes an AttackResult into `state` (mutating it): applies HP changes,
 * moves knocked-back units, flips `knockedOut` and bumps `koCount`, heals
 * the attacker for leech, then removes spent buffs and staples on new
 * ones. Consume runs before attach, so a debuff this same hit applies
 * isn't immediately swept away by the hit's own on-damage consume. Meant
 * to run on a state the caller already owns/cloned.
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

  for (const { unitId, buffName } of result.consumed) {
    const unit = state.units.find((u) => u.id === unitId);
    if (!unit) continue;
    const i = unit.buffs.findIndex((b) => b.spec.name === buffName);
    if (i !== -1) unit.buffs.splice(i, 1);
  }
  for (const { unitId, spec, sourceUnitId } of result.attached) {
    const unit = state.units.find((u) => u.id === unitId);
    if (unit) unit.buffs.push({ spec, sourceUnitId });
  }
}
