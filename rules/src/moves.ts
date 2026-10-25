import type { GameState } from "./state.js";
import { cloneState } from "./state.js";
import { computeMoveRange, computeAttackTargets } from "./queries.js";
import type { GameEvent } from "./combat.js";
import { resolveAttack, applyAttackResult } from "./combat.js";
import {
  computeHealTargets,
  resolveHeal,
  applyHealResult,
  endBrokenLinks,
} from "./heal.js";
import {
  computeAllyAbilityTargets,
  resolveAllyAbility,
  applyAllyAbilityResult,
} from "./ally-ability.js";
import { stompUnder } from "./stomp.js";

// A turn is up to `settings.actionPointsPerTurn` (5, per settings.xml)
// atomic moves - not exactly that many, since a player can stop early.
// Move and Attack are independent 1-AP actions per unit, not a single
// per-unit turn (see ../../src/game-controller.js and re/README.md), so a
// "sequence of moves" is a flat list of these, not one-per-unit.

export type Move =
  | { kind: "move"; unitId: number; x: number; y: number }
  | { kind: "attack"; unitId: number; targetId: number }
  /** A healer restoring HP to a hurt ally, or reviving a knocked-out one. */
  | { kind: "heal"; unitId: number; targetId: number }
  /** A unit's `<AllyAbility>` aimed at one of its own side - the ninja trading tiles with an ally. */
  | { kind: "allyAbility"; unitId: number; targetId: number }
  | { kind: "endTurn" };

/**
 * Every atomic move `state.activePlayer` could make right now: one entry
 * per (unit, reachable tile), (unit, attackable target), (unit,
 * healable/revivable ally) and (unit, ally its ally ability reaches), plus always
 * the option to end the turn early. This is the move generator both the
 * human-facing UI (for move-range/attack-target highlighting) and the AI
 * (for search) are meant to share - see rules/README or ai/'s design doc
 * once it exists.
 */
export function generateMoves(state: GameState): Move[] {
  if (state.gameOver || state.ap <= 0) return [{ kind: "endTurn" }];

  const moves: Move[] = [{ kind: "endTurn" }];
  for (const unit of state.units) {
    if (unit.knockedOut || unit.player !== state.activePlayer) continue;

    for (const key of computeMoveRange(state, unit)) {
      const [x, y] = key.split(",").map(Number);
      moves.push({ kind: "move", unitId: unit.id, x, y });
    }
    for (const target of computeAttackTargets(state, unit)) {
      moves.push({ kind: "attack", unitId: unit.id, targetId: target.id });
    }
    for (const target of computeHealTargets(state, unit)) {
      moves.push({ kind: "heal", unitId: unit.id, targetId: target.id });
    }
    for (const target of computeAllyAbilityTargets(state, unit)) {
      moves.push({ kind: "allyAbility", unitId: unit.id, targetId: target.id });
    }
  }
  return moves;
}

/**
 * Applies one atomic move and returns a new state - never mutates
 * `state`, so callers (search included) can hold onto earlier states
 * freely. Ends the turn (switches activePlayer, resets ap) once ap
 * reaches 0 or the player chooses `endTurn`. Use `applyMoveVerbose` when
 * you also need the event list (e.g. to drive animations).
 */
export function applyMove(state: GameState, move: Move): GameState {
  return applyMoveVerbose(state, move).state;
}

/**
 * `applyMove` plus the flat list of what happened (damage, knockback,
 * leech, KOs, heals, revives, teleports, stomps, the Bloodrage a stomp sets
 * off). `events` is empty for
 * `endTurn`, and for a `move` unless it stomps someone. The client's
 * animation layer and the puzzle engine's triggers consume this instead
 * of diffing states; AI search can ignore it and call `applyMove`.
 */
export function applyMoveVerbose(
  state: GameState,
  move: Move,
): { state: GameState; events: GameEvent[] } {
  const next = cloneState(state);
  let events: GameEvent[] = [];

  if (move.kind === "move") {
    const unit = next.units.find((u) => u.id === move.unitId);
    if (!unit) throw new Error(`applyMove: no unit with id ${move.unitId}`);
    const { stomped, enraged } = stompUnder(next, unit, move.x, move.y);
    events = [
      ...stomped.map((u): GameEvent => ({ type: "stomp", unitId: u.id })),
      ...enraged.map((a): GameEvent => ({
        type: "buffAttached",
        unitId: a.unitId,
        buffName: a.spec.name,
      })),
    ];
    unit.x = move.x;
    unit.y = move.y;
    next.ap -= next.settings.actionCosts.Move ?? 1;
    events.push(
      ...endBrokenLinks(next, {
        actorId: unit.id,
        kind: "move",
        targetId: null,
        events,
      }),
    );
  } else if (move.kind === "attack") {
    const result = resolveAttack(next, move.unitId, move.targetId);
    applyAttackResult(next, result);
    events = result.events;
    next.ap -= next.settings.actionCosts.Attack ?? 1;
    events.push(
      ...endBrokenLinks(next, {
        actorId: move.unitId,
        kind: "attack",
        targetId: move.targetId,
        events: result.events,
      }),
    );
  } else if (move.kind === "heal") {
    const result = resolveHeal(next, move.unitId, move.targetId);
    applyHealResult(next, result);
    events = result.events;
    next.ap -= next.settings.actionCosts.Heal ?? 1;
    events.push(
      ...endBrokenLinks(next, {
        actorId: move.unitId,
        kind: "heal",
        targetId: move.targetId,
        events: result.events,
      }),
    );
  } else if (move.kind === "allyAbility") {
    const result = resolveAllyAbility(next, move.unitId, move.targetId);
    applyAllyAbilityResult(next, result);
    events = result.events;
    next.ap -= next.settings.actionCosts.AllyAbility ?? 1;
    events.push(
      ...endBrokenLinks(next, {
        actorId: move.unitId,
        kind: "other",
        targetId: move.targetId,
        events: result.events,
      }),
    );
  } else {
    next.ap = 0;
  }

  if (next.ap <= 0) {
    refillCharges(next, next.activePlayer);
    next.activePlayer = next.activePlayer === 0 ? 1 : 0;
    next.ap = next.settings.actionPointsPerTurn;
  }

  return { state: next, events };
}

/**
 * Tops `player`'s standing units back up to their full charges (see
 * state.ts Unit.charge), mutating `state`: what the original does as that
 * player's turn ends (FUN_0045a700, run by the turn-end routine
 * FUN_0045a030 for the player whose turn it was). A knocked-out unit is
 * left as it is. This is how a Barbed Crystal grows its thorns back.
 */
export function refillCharges(state: GameState, player: number): void {
  for (const unit of state.units) {
    if (unit.player === player && !unit.knockedOut) {
      unit.charge = unit.stats.maxCharge;
    }
  }
}
