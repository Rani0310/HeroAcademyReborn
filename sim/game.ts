// A full game on top of @heroacademy/rules: build a match state from a
// puzzle's board, then let the AI play both sides until someone is wiped
// out (or a turn cap / stalemate ends it).
//
// WIN CONDITION IS THE SIM'S OWN CHOICE, not the original game's. Real
// Hero Academy ends when a player's last "keeps player in game" tile
// (units + crystals) is gone OR both crystals fall; crystals, the tile
// hand and deploys aren't in the rules engine yet (see state.ts's note),
// so this uses plain team-kill: you lose when you have no standing units.

import type {
  GameState,
  GameSettings,
  UnitStats,
  Move,
} from "@heroacademy/rules";
import { createUnit, applyMove, applyMoveVerbose } from "@heroacademy/rules";
import type { GameEvent } from "@heroacademy/rules";
import type { PuzzleBoard } from "./data.ts";
import type { Rng } from "./rng.ts";
import { chooseTurn, type AiOptions, DEFAULT_AI } from "./ai.ts";

export function liveUnits(state: GameState, player: number) {
  return state.units.filter((u) => !u.knockedOut && u.player === player);
}

/** null = game still going; otherwise the winning player, or "draw". */
export function winner(state: GameState): number | "draw" | null {
  const p0 = liveUnits(state, 0).length;
  const p1 = liveUnits(state, 1).length;
  if (p0 === 0 && p1 === 0) return "draw";
  if (p0 === 0) return 1;
  if (p1 === 0) return 0;
  return null;
}

export class BoardError extends Error {}

/** Turns a puzzle's <preplace> list into a starting match state. */
export function buildState(
  board: PuzzleBoard,
  db: Map<string, UnitStats>,
  settings: GameSettings,
): GameState {
  if (board.preplace.length === 0)
    throw new BoardError(`${board.file}: no preplaced units`);

  const units = board.preplace.map((p) => {
    const stats = db.get(p.name);
    if (!stats) throw new BoardError(`${board.file}: unknown unit "${p.name}"`);
    if (stats.type !== "unit" || stats.hitpoints <= 0)
      throw new BoardError(
        `${board.file}: "${p.name}" is not a fieldable unit`,
      );
    return createUnit(p.name, stats, p.player, p.x, p.y, p.healthFraction);
  });

  for (const player of [0, 1]) {
    if (units.filter((u) => u.player === player).length < 2)
      throw new BoardError(`${board.file}: player ${player} has < 2 units`);
  }

  return {
    board: { width: settings.boardWidth, height: settings.boardHeight },
    settings,
    premiumTiles: board.premiumTiles,
    units,
    activePlayer: 0,
    ap: settings.actionPointsPerTurn,
    koCount: 0,
    gameOver: null,
  };
}

export interface PlyRecord {
  ply: number;
  player: number;
  moves: { move: Move; events: GameEvent[] }[];
}

export interface GameResult {
  outcome: number | "draw";
  reason: "elimination" | "turn cap" | "stalemate";
  plies: number;
  finalState: GameState;
  history: PlyRecord[];
}

export interface RunOptions {
  rng: Rng;
  ai?: AiOptions;
  /** Max half-turns (one player's turn = one ply) before it's called a draw. */
  maxPlies?: number;
  /** Plies with no damage or KO before it's called a stalemate. */
  stalemateAfter?: number;
  /** Called after every applied move - for live logging. */
  onMove?: (rec: {
    ply: number;
    player: number;
    move: Move;
    events: GameEvent[];
    state: GameState;
  }) => void;
}

export function runGame(start: GameState, opts: RunOptions): GameResult {
  const { rng, ai = DEFAULT_AI } = opts;
  const maxPlies = opts.maxPlies ?? 400;
  const stalemateAfter = opts.stalemateAfter ?? 60;

  let state = start;
  const history: PlyRecord[] = [];
  let quietPlies = 0;

  for (let ply = 0; ply < maxPlies; ply++) {
    const w = winner(state);
    if (w !== null)
      return {
        outcome: w,
        reason: "elimination",
        plies: ply,
        finalState: state,
        history,
      };

    const me = state.activePlayer;
    const plan = chooseTurn(state, rng, ai);
    const rec: PlyRecord = { ply, player: me, moves: [] };
    let noisy = false;

    for (const move of plan) {
      if (state.activePlayer !== me) break; // AP ran out mid-plan
      const stepped = applyMoveVerbose(state, move);
      state = stepped.state;
      rec.moves.push({ move, events: stepped.events });
      opts.onMove?.({ ply, player: me, move, events: stepped.events, state });
      if (stepped.events.some((e) => e.type === "damage" || e.type === "ko"))
        noisy = true;
      const mid = winner(state);
      if (mid !== null) {
        history.push(rec);
        return {
          outcome: mid,
          reason: "elimination",
          plies: ply + 1,
          finalState: state,
          history,
        };
      }
    }

    if (state.activePlayer === me)
      state = applyMove(state, { kind: "endTurn" });

    history.push(rec);
    quietPlies = noisy ? 0 : quietPlies + 1;
    if (quietPlies >= stalemateAfter)
      return {
        outcome: "draw",
        reason: "stalemate",
        plies: ply + 1,
        finalState: state,
        history,
      };
  }

  return {
    outcome: "draw",
    reason: "turn cap",
    plies: maxPlies,
    finalState: state,
    history,
  };
}
