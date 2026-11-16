// Games between two players: starting one against a named opponent, and
// finding a player's games. Which player is asking always comes from their
// sign-in (games-api.ts), never from anything a request says, so no one
// can see a game they aren't in.
import { randomUUID } from "node:crypto";
import { refillHand, type Rack, type Rng } from "@heroacademy/rules";
import { findAccountByNickname } from "./accounts.js";
import type { Database } from "./database.js";

/**
 * How a game came about. The original's records say CUSTOM for a game
 * started by naming the opponent, which is the only way so far; MATCHMADE
 * (a random opponent) comes later.
 */
export type CreationMethod = "custom";

export type GamePlayer = {
  seat: number;
  nickname: string;
  /** Their civs.xml team, or null until they've accepted and picked one. */
  team: string | null;
};

/** A game, as one of its players sees it. */
export interface Game {
  id: string;
  /** Which of gameboards.xml's boards it's on: 0-based, in the file's order. */
  board: number;
  method: CreationMethod;
  createdAt: Date;
  /** The seat whose turn it is. */
  turn: number;
  turnCount: number;
  /** When the last turn was sent, or null before the first. */
  lastTurnAt: Date | null;
  complete: boolean;
  /** How a finished game ended: "declined" when the invited player turned it down; null while it's going. */
  outcome: Outcome | null;
  /** The asking player's own seat. */
  you: number;
  /** Seat 0 started the game; seat 1 was invited, and moves first. */
  players: GamePlayer[];
}

/**
 * A player's tiles, which only they get to see: their rack (null in an
 * empty slot) and what's left of their deck, which their draws come out of
 * at random.
 */
export interface Tiles {
  rack: Rack;
  deck: string[];
}

/**
 * Deals an opening rack of `rackSize` tiles from a team's whole `deck`, at
 * random (rules' refillHand, as the board's own deal does), leaving the
 * rest as the deck.
 */
export function dealOpening(
  deck: readonly string[],
  rackSize: number,
  rng: Rng,
): Tiles {
  const dealt = refillHand(deck, [], rackSize, rng);
  return { rack: dealt.hand, deck: dealt.deck };
}

/** How a game ended. */
export type Outcome = "declined";

export type StartResult =
  | { ok: true; game: Game }
  | { ok: false; problem: "no-such-player" | "yourself" };

/**
 * Starts a game on `board` between `creatorId`, playing `team` with
 * `tiles` dealt from it, and the player whose nickname is `opponent` (any
 * case, as nicknames are unique ignoring it). The creator takes seat 0 and
 * the invited player seat 1, and the first turn is the invited player's:
 * the user's call (2026-11-16). The original's server set whose turn it
 * was, and it's gone; the Steam build opening the creator's board as soon
 * as the game exists hints the creator went first there.
 */
export async function startGame(
  db: Database,
  creatorId: string,
  opponent: string,
  team: string,
  board: number,
  tiles: Tiles,
): Promise<StartResult> {
  const invited = await findAccountByNickname(db, opponent);
  if (!invited) return { ok: false, problem: "no-such-player" };
  if (invited.id === creatorId) return { ok: false, problem: "yourself" };

  const id = randomUUID();
  await db.transaction(async (tx) => {
    await tx.query(
      `INSERT INTO games (id, board, creation_method, current_turn_player)
       VALUES ($1, $2, 'custom', 1)`,
      [id, board],
    );
    await tx.query(
      `INSERT INTO game_players (game_id, seat, account_id, team, rack, deck)
       VALUES ($1, 0, $2, $3, $5::jsonb, $6::jsonb), ($1, 1, $4, NULL, NULL, NULL)`,
      [
        id,
        creatorId,
        team,
        invited.id,
        JSON.stringify(tiles.rack),
        JSON.stringify(tiles.deck),
      ],
    );
  });
  return { ok: true, game: (await findGame(db, creatorId, id))! };
}

/** Every game `accountId` is playing in, the latest turn (or newest game) first. */
export function listGames(db: Database, accountId: string): Promise<Game[]> {
  return gamesOf(db, accountId, null);
}

/** The game `id`, if `accountId` is playing in it; undefined otherwise. */
export async function findGame(
  db: Database,
  accountId: string,
  id: string,
): Promise<Game | undefined> {
  return (await gamesOf(db, accountId, id))[0];
}

/**
 * The game `id` and `accountId`'s own tiles in it (null until they've
 * picked a team), if they're playing in it; undefined otherwise. Their
 * opponent's tiles never leave the server.
 */
export async function openGame(
  db: Database,
  accountId: string,
  id: string,
): Promise<{ game: Game; tiles: Tiles | null } | undefined> {
  const game = await findGame(db, accountId, id);
  if (!game) return undefined;
  const { rows } = await db.query<{ rack: Rack | null; deck: string[] | null }>(
    "SELECT rack, deck FROM game_players WHERE game_id = $1 AND seat = $2",
    [id, game.you],
  );
  // The rack and the deck are dealt together, so both are there or neither.
  const { rack, deck } = rows[0]!;
  return { game, tiles: rack === null ? null : { rack, deck: deck! } };
}

export type AnswerResult =
  | { ok: true; game: Game }
  | { ok: false; problem: "no-such-game" | "not-invited" };

/**
 * Accepts the invitation to game `id` for `accountId`, playing `team` with
 * `tiles` dealt from it: the original's acceptGameWorker. Only the invited
 * player can, once, while the game hasn't ended.
 */
export async function acceptGame(
  db: Database,
  accountId: string,
  id: string,
  team: string,
  tiles: Tiles,
): Promise<AnswerResult> {
  const { rows } = await db.query(
    `UPDATE game_players p SET team = $3, rack = $4::jsonb, deck = $5::jsonb
     FROM games g
     WHERE ${INVITED_STILL} RETURNING p.seat`,
    [
      id,
      accountId,
      team,
      JSON.stringify(tiles.rack),
      JSON.stringify(tiles.deck),
    ],
  );
  return answered(db, accountId, id, rows.length > 0);
}

/**
 * Declines the invitation to game `id` for `accountId`: the original's
 * declineGameWorker. The game ends, declined. As for accepting, only the
 * invited player can, while it's still an invitation.
 */
export async function declineGame(
  db: Database,
  accountId: string,
  id: string,
): Promise<AnswerResult> {
  const { rows } = await db.query(
    `UPDATE games SET is_complete = true, outcome = 'declined'
     WHERE id = $1 AND EXISTS (
       SELECT 1 FROM game_players p, games g WHERE ${INVITED_STILL}
     ) RETURNING id`,
    [id, accountId],
  );
  return answered(db, accountId, id, rows.length > 0);
}

/**
 * The invitation to game $1 that account $2 can still answer: they're in
 * it with no team yet - which only the invited player can be, the creator
 * having picked theirs to make it - in a game that hasn't ended.
 */
const INVITED_STILL = `p.game_id = g.id AND g.id = $1 AND p.account_id = $2
  AND p.team IS NULL AND NOT g.is_complete`;

/** The game after an answer (`took`: whether it was one that could be given), or why it couldn't be. */
async function answered(
  db: Database,
  accountId: string,
  id: string,
  took: boolean,
): Promise<AnswerResult> {
  const game = await findGame(db, accountId, id);
  if (!game) return { ok: false, problem: "no-such-game" };
  if (!took) return { ok: false, problem: "not-invited" };
  return { ok: true, game };
}

type GameRow = {
  id: string;
  board: number;
  creation_method: CreationMethod;
  created_at: Date;
  current_turn_player: number;
  turn_count: number;
  last_turn_at: Date | null;
  is_complete: boolean;
  outcome: Outcome | null;
  you: number;
};

type PlayerRow = GamePlayer & { game_id: string };

/** `accountId`'s games: all of them, or just `id`. */
async function gamesOf(
  db: Database,
  accountId: string,
  id: string | null,
): Promise<Game[]> {
  const { rows: games } = await db.query<GameRow>(
    `SELECT g.*, me.seat AS you
     FROM games g JOIN game_players me ON me.game_id = g.id
     WHERE me.account_id = $1 AND ($2::text IS NULL OR g.id = $2)
     ORDER BY coalesce(g.last_turn_at, g.created_at) DESC, g.id`,
    [accountId, id],
  );
  const { rows: players } = await db.query<PlayerRow>(
    `SELECT p.game_id, p.seat, a.nickname, p.team
     FROM game_players p JOIN accounts a ON a.id = p.account_id
     WHERE p.game_id = ANY($1) ORDER BY p.seat`,
    [games.map((game) => game.id)],
  );
  return games.map((game) => ({
    id: game.id,
    board: game.board,
    method: game.creation_method,
    createdAt: game.created_at,
    turn: game.current_turn_player,
    turnCount: game.turn_count,
    lastTurnAt: game.last_turn_at,
    complete: game.is_complete,
    outcome: game.outcome,
    you: game.you,
    players: players
      .filter((player) => player.game_id === game.id)
      .map(({ seat, nickname, team }) => ({ seat, nickname, team })),
  }));
}
