import type { GameState } from "./state.js";
import { cloneState } from "./state.js";
import { computeMoveRange, computeAttackTargets, resolveDamage } from "./queries.js";

// A turn is up to `settings.actionPointsPerTurn` (5, per settings.xml)
// atomic moves - not exactly that many, since a player can stop early.
// Move and Attack are independent 1-AP actions per unit, not a single
// per-unit turn (see ../../src/game-controller.js and re/README.md), so a
// "sequence of moves" is a flat list of these, not one-per-unit.

export type Move =
  | { kind: "move"; unitId: number; x: number; y: number }
  | { kind: "attack"; unitId: number; targetId: number }
  | { kind: "endTurn" };

/**
 * Every atomic move `state.activePlayer` could make right now: one entry
 * per (unit, reachable tile) and (unit, attackable target), plus always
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
  }
  return moves;
}

/**
 * Applies one atomic move and returns a new state - never mutates
 * `state`, so callers (search included) can hold onto earlier states
 * freely. Ends the turn (switches activePlayer, resets ap) once ap
 * reaches 0 or the player chooses `endTurn`.
 */
export function applyMove(state: GameState, move: Move): GameState {
  const next = cloneState(state);

  if (move.kind === "move") {
    const unit = next.units.find((u) => u.id === move.unitId);
    if (!unit) throw new Error(`applyMove: no unit with id ${move.unitId}`);
    unit.x = move.x;
    unit.y = move.y;
    next.ap -= next.settings.actionCosts.Move ?? 1;
  } else if (move.kind === "attack") {
    const attacker = next.units.find((u) => u.id === move.unitId);
    const defender = next.units.find((u) => u.id === move.targetId);
    if (!attacker) throw new Error(`applyMove: no unit with id ${move.unitId}`);
    if (!defender) throw new Error(`applyMove: no unit with id ${move.targetId}`);
    const damage = resolveDamage(attacker, defender);
    defender.hp = Math.max(0, defender.hp - damage);
    next.ap -= next.settings.actionCosts.Attack ?? 1;
    if (defender.hp <= 0 && !defender.knockedOut) {
      defender.knockedOut = true;
      next.koCount++;
    }
  } else {
    next.ap = 0;
  }

  if (next.ap <= 0) {
    next.activePlayer = next.activePlayer === 0 ? 1 : 0;
    next.ap = next.settings.actionPointsPerTurn;
  }

  return next;
}
