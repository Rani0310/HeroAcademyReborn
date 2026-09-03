// Heuristic AI for the versus mode - plays one whole turn at a time.
//
// A beam search over the turn's action-point budget: at each AP it expands
// every legal Move from the rules engine's generateMoves(), scores the
// resulting state, and keeps the best few partial turns. "End the turn
// here" is always an option, so it won't spend AP on moves that don't
// help. 1-ply (no opponent modelling), but it looks across the whole turn
// rather than one action at a time. Ported from sim/ai.ts.

import type { GameState, Move } from "@heroacademy/rules";
import {
  generateMoves,
  applyMove,
  manhattanDistance,
} from "@heroacademy/rules";
import type { Rng } from "./rng.js";

export interface AiOptions {
  /** Partial turns kept between AP steps. 1 = pure greedy; 4 is a good default. */
  beam: number;
  /** Weight on "close the distance to the enemy" when there's nothing to hit. */
  aggression: number;
}

export const DEFAULT_AI: AiOptions = { beam: 4, aggression: 10 };

/** Board value from `player`'s point of view. Higher is better for them. */
export function evaluate(state: GameState, player: number): number {
  const KO_VALUE = 2000;
  let score = 0;
  for (const u of state.units) {
    const sign = u.player === player ? 1 : -1;
    // A victory unit (crystal) is worth far more than its HP - losing one
    // is most of the game.
    const weight = u.stats.cls.startsWith("VictoryUnit") ? 6 : 1;
    if (u.knockedOut) {
      score -= sign * (KO_VALUE + u.maxHp) * weight;
      continue;
    }
    score += sign * u.hp * weight;
    for (const t of state.premiumTiles) {
      if (t.x !== u.x || t.y !== u.y) continue;
      const k = t.type.toLowerCase();
      if (k === "power") score += sign * 60;
      else if (k === "defense" || k === "resist") score += sign * 30;
    }
  }
  return score;
}

function advanceBonus(
  state: GameState,
  player: number,
  aggression: number,
): number {
  const mine = state.units.filter(
    (u) => !u.knockedOut && u.player === player && u.stats.moveRange > 0,
  );
  const foes = state.units.filter((u) => !u.knockedOut && u.player !== player);
  if (mine.length === 0 || foes.length === 0) return 0;
  let penalty = 0;
  for (const m of mine) {
    let nearest = Infinity;
    for (const f of foes) nearest = Math.min(nearest, manhattanDistance(m, f));
    penalty += nearest;
  }
  return -aggression * penalty;
}

interface Node {
  state: GameState;
  moves: Move[];
  score: number;
}

/**
 * The sequence of atomic Moves `state.activePlayer` should make this turn
 * (never includes the trailing endTurn). May be empty, meaning "pass".
 */
export function chooseTurn(
  state: GameState,
  rng: Rng,
  opts: AiOptions = DEFAULT_AI,
): Move[] {
  const me = state.activePlayer;
  const score = (s: GameState) =>
    evaluate(s, me) + advanceBonus(s, me, opts.aggression);

  let frontier: Node[] = [{ state, moves: [], score: score(state) }];
  const finished: Node[] = [];

  for (let step = 0; step < state.ap; step++) {
    const grown: Node[] = [];
    for (const node of frontier) {
      finished.push(node); // "stop the turn here" is always on the table
      if (node.state.activePlayer !== me || node.state.ap <= 0) continue;
      for (const move of generateMoves(node.state)) {
        if (move.kind === "endTurn") continue;
        const next = applyMove(node.state, move);
        grown.push({
          state: next,
          moves: [...node.moves, move],
          score: score(next),
        });
      }
    }
    if (grown.length === 0) break;
    grown.sort((a, b) => b.score - a.score || rng.next() - 0.5);
    frontier = grown.slice(0, Math.max(1, opts.beam));
  }
  finished.push(...frontier);
  finished.sort((a, b) => b.score - a.score || rng.next() - 0.5);
  return finished[0].moves;
}
