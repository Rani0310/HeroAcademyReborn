// Games between two players: starting one against a named opponent or a
// random one, and finding a player's games. Which player is asking always comes from their
// sign-in (games-api.ts), never from anything a request says, so no one
// can see a game they aren't in.
import { randomUUID } from "node:crypto";
import {
  MAX_ACTIVE_GAMES,
  dealOpeningRack,
  refillHand,
  winnerOf,
  type Rack,
  type Rng,
} from "@heroacademy/rules";
import { findAccountByNickname } from "./accounts.js";
import type { Database, Queryable } from "./database.js";
import type { GameData } from "./game-data.js";

/**
 * How a game came about, as the original's records say it: CUSTOM for one
 * started by naming the opponent (startGame), MATCHMADE for one between
 * two players each after a random opponent (findOpponent).
 */
export type CreationMethod = "custom" | "matchmade";

export type GamePlayer = {
  seat: number;
  nickname: string;
  /** Their civs.xml team, or null until they've accepted and picked one. */
  team: string | null;
  /**
   * The uniform colour they wear in it, by its PlayerColors.xml name: their
   * home pick in seat 0, their away pick in seat 1 - as they have it now,
   * so a pick changed mid-game shows at once. Null is that side's first
   * colour, the one every player starts with.
   */
  color: string | null;
  /**
   * Their avatar, by its AvatarPacks.xml name, as they have it now. Null is
   * the one every player starts with.
   */
  avatar: string | null;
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
  /**
   * How a finished game ended: "declined" when the invited player turned
   * it down, "won" when a turn won it, "timed-out" when the player whose
   * turn it was didn't take it in time (sweepGames), "resigned" when a
   * player gave it up (resignGame); null while it's going.
   */
  outcome: Outcome | null;
  /**
   * The seat that won it, once it's won, or timed out after a turn was
   * taken or resigned (the other seat's); null otherwise - a game timed
   * out before anyone took a turn has none, nor has an invitation its
   * creator withdrew before it was accepted (cancelGame).
   */
  winner: number | null;
  /** The asking player's own seat. */
  you: number;
  /**
   * Whether the asking player has still to open the game to see how it
   * ended: it was won by a turn their opponent sent, or their opponent
   * resigned it, and they haven't opened it since (seenEnding). The game list keeps it with the games
   * on their turn till then. The original's notify_own_status_change
   * (iOS 0x2ed5a2).
   */
  notify: boolean;
  /**
   * Seat 0 started the game, or was waiting for an opponent; seat 1 was
   * invited, or was matched with them, and moves first. Only seat 0's is
   * here while the game's still waiting for a random opponent.
   */
  players: GamePlayer[];
}

/**
 * A player's tiles, which only they get to see as they are: their rack
 * (null in an empty slot) and what's left of their deck, which their draws
 * come out of at random. Their opponent sees them as one sorted list
 * (OpenedGame.opponentTiles).
 */
export interface Tiles {
  rack: Rack;
  deck: string[];
}

/** What an opening deal needs of the game data. */
export type OpeningData = Pick<
  GameData,
  "rackSize" | "initialUnitWeighting" | "units"
>;

/**
 * Deals an opening rack from a team's whole `deck` as the original opens a
 * match (rules' dealOpeningRack, as the board's own deal does): `data`'s
 * initialUnitWeighting units, then any tile, no bamboo, and the rack
 * shuffled. The rest is left as the deck.
 */
export function dealOpening(
  deck: readonly string[],
  data: OpeningData,
  rng: Rng,
): Tiles {
  const dealt = dealOpeningRack(
    deck,
    data.rackSize,
    data.initialUnitWeighting,
    (tile) => data.units.has(tile),
    rng,
  );
  return { rack: dealt.hand, deck: dealt.deck };
}

/**
 * An arbitrary number, like migrations.ts's MIGRATION_LOCK: whoever holds
 * this lock is the only one changing a game.
 */
const CHANGES_LOCK = 8_430_003;

/**
 * Takes CHANGES_LOCK, from the FROM of a query that gives a game its next
 * number (games.change, migration 7): before the number's given, and held
 * till it's saved, so numbers are saved in the order they're given. If
 * not, a change could be saved after one with a higher number that a
 * player's already been told of, and never count as news to them
 * (gamesVersion): the game would stay as it was on their page, a turn
 * they'd taken still theirs to take.
 *
 * Whoever waits for it mustn't hold a row that someone holding it could
 * want, or each would wait for the other: so it's taken before any game's
 * or its players' (takeTurn, which holds its game from the start, takes it
 * first). Accounts, and MATCHMAKING_LOCK, are always held before it.
 */
const ONE_CHANGE_AT_A_TIME = `(SELECT pg_advisory_xact_lock(${CHANGES_LOCK})) AS one_change`;

/** How a game ended. */
export type Outcome = "declined" | "won" | "timed-out" | "resigned";

export type StartResult =
  | { ok: true; game: Game }
  | {
      ok: false;
      problem:
        | "no-such-player"
        | "yourself"
        | "not-a-rematch"
        | "too-many-games"
        | "opponent-too-many-games";
    };

/**
 * Starts a game on `board` between `creatorId`, playing `team` with
 * `tiles` dealt from it, and the player whose nickname is `opponent` (any
 * case, as nicknames are unique ignoring it). The creator takes seat 0 and
 * the invited player seat 1, and the first turn is the invited player's:
 * the user's call (2026-11-16). The original's server set whose turn it
 * was, and it's gone; the Steam build opening the creator's board as soon
 * as the game exists hints the creator went first there.
 *
 * With `rematchOf`, it's a rematch of that game, as the original's create
 * request can say (wasRematch, rematchGameID), and that's kept: it has to
 * be a finished game between these same two players.
 *
 * A creator with rules' MAX_ACTIVE_GAMES going already - games not over
 * yet, in either seat, invitations included (activeGameCount) - can't
 * start one: the original's tooManyGames answer. Nor can anyone invite a
 * player with that many going: the user's rule (2026-12-17), which the
 * original didn't have.
 */
export async function startGame(
  db: Database,
  creatorId: string,
  opponent: string,
  team: string,
  board: number,
  tiles: Tiles,
  rematchOf: string | null = null,
): Promise<StartResult> {
  const invited = await findAccountByNickname(db, opponent);
  if (!invited) return { ok: false, problem: "no-such-player" };
  if (invited.id === creatorId) return { ok: false, problem: "yourself" };
  if (rematchOf !== null) {
    const { rows } = await db.query(
      `SELECT 1 FROM games g
       JOIN game_players me ON me.game_id = g.id AND me.account_id = $2
       JOIN game_players them ON them.game_id = g.id AND them.seat <> me.seat
       WHERE g.id = $1 AND g.is_complete AND them.account_id = $3`,
      [rematchOf, creatorId, invited.id],
    );
    if (rows.length === 0) return { ok: false, problem: "not-a-rematch" };
  }

  const id = randomUUID();
  const refused = await db.transaction(async (tx) => {
    // Both players' account rows, held to the end, so each one's new games
    // are counted one at a time: two asked for at once can't both find
    // room for one. Taken in one order (by id), so two players inviting
    // each other at once don't each hold one and wait for the other.
    await tx.query(
      "SELECT 1 FROM accounts WHERE id IN ($1, $2) ORDER BY id FOR UPDATE",
      [creatorId, invited.id],
    );
    if ((await activeGameCount(tx, creatorId)) >= MAX_ACTIVE_GAMES) {
      return "too-many-games" as const;
    }
    if ((await activeGameCount(tx, invited.id)) >= MAX_ACTIVE_GAMES) {
      return "opponent-too-many-games" as const;
    }
    await tx.query(
      `INSERT INTO games (id, board, creation_method, current_turn_player, rematch_of)
       SELECT $1, $2::int, 'custom', 1, $3 FROM ${ONE_CHANGE_AT_A_TIME}`,
      [id, board, rematchOf],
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
    return null;
  });
  if (refused) return { ok: false, problem: refused };
  return { ok: true, game: (await findGame(db, creatorId, id))! };
}

/**
 * An arbitrary number, like migrations.ts's MIGRATION_LOCK: whoever holds
 * this lock is the only one finding an opponent, or giving up on one.
 */
const MATCHMAKING_LOCK = 8_430_002;

export type FindResult =
  | { ok: true; status: "matched" | "queued"; game: Game }
  | { ok: false; problem: "too-many-games" };

/**
 * Finds `accountId` a random opponent, playing `team` with `tiles` dealt
 * from it: the original's Match/matchmake. If another player is waiting for
 * one, this player joins the game that's waited longest ("matched");
 * otherwise a new one waits on `board` ("queued"), until someone else asks.
 *
 * A game waiting has the player waiting in seat 0 and no one in seat 1
 * yet, so it's among their games like any other. Whoever joins it takes
 * seat 1 and the first turn, as an invited player has (startGame): they're
 * the one here to take it. Both have their teams, so there's no invitation
 * to accept. The game counts as made when they join, so the first turn has
 * its whole time (sweepGames).
 *
 * A player can have any number waiting, and is never matched with
 * themselves: the user's call (2026-12-19), where the original's server
 * refused a second (AlreadyQueued). Each is a game going (activeGameCount),
 * so MAX_ACTIVE_GAMES still caps them, and one waiting always has room for
 * the match when it comes.
 *
 * One player at a time (MATCHMAKING_LOCK), or two asking at once could
 * each find no one waiting, and both be left waiting.
 */
export async function findOpponent(
  db: Database,
  accountId: string,
  team: string,
  board: number,
  tiles: Tiles,
): Promise<FindResult> {
  return db.transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock($1)", [MATCHMAKING_LOCK]);
    // Held as startGame holds it, for the count. The player waiting needs
    // no holding: the game's among theirs already.
    await tx.query("SELECT 1 FROM accounts WHERE id = $1 FOR UPDATE", [
      accountId,
    ]);
    if ((await activeGameCount(tx, accountId)) >= MAX_ACTIVE_GAMES) {
      return { ok: false, problem: "too-many-games" };
    }
    const { rows } = await tx.query<{ id: string }>(
      `UPDATE games SET created_at = now(), change = nextval('game_changes')
       FROM ${ONE_CHANGE_AT_A_TIME}
       WHERE id = (
         SELECT g.id FROM games g JOIN game_players p ON p.game_id = g.id
         WHERE NOT g.is_complete AND NOT ${HAS_OPPONENT}
           AND p.account_id <> $1
         ORDER BY g.created_at, g.id LIMIT 1
       ) RETURNING id`,
      [accountId],
    );
    const joined = rows[0]?.id;
    const id = joined ?? randomUUID();
    if (joined === undefined) {
      await tx.query(
        `INSERT INTO games (id, board, creation_method, current_turn_player)
         SELECT $1, $2::int, 'matchmade', 1 FROM ${ONE_CHANGE_AT_A_TIME}`,
        [id, board],
      );
    }
    await tx.query(
      `INSERT INTO game_players (game_id, seat, account_id, team, rack, deck)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)`,
      [
        id,
        joined === undefined ? 0 : 1,
        accountId,
        team,
        JSON.stringify(tiles.rack),
        JSON.stringify(tiles.deck),
      ],
    );
    return {
      ok: true,
      status: joined === undefined ? "queued" : "matched",
      game: (await findGame(tx, accountId, id))!,
    };
  });
}

export type CancelResult =
  { ok: true } | { ok: false; problem: "no-such-game" | "not-waiting" };

/**
 * Cancels game `id`, which `accountId` started and is still waiting in for
 * an opponent: ours, as the original had no way to stop waiting. One
 * waiting for a random opponent (findOpponent) is over, and no longer among
 * their games (gamesOf) - kept till sweepGames deletes it, so that it's a
 * change like any other for their lists to hear of. An invitation is
 * withdrawn: it ends resigned with no winner, and stays among both
 * players' games. Once someone's joined it, or accepted, it can't be; but
 * one that's over with no one having won it is fine to cancel, as there's
 * nothing left to wait for: declined meanwhile, or cancelled already by a
 * request whose answer was lost.
 *
 * Under MATCHMAKING_LOCK, so no one can be joining it meanwhile, then
 * CHANGES_LOCK before the game's looked at, so no one can be accepting it.
 */
export async function cancelGame(
  db: Database,
  accountId: string,
  id: string,
): Promise<CancelResult> {
  return db.transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock($1)", [MATCHMAKING_LOCK]);
    await tx.query(`SELECT 1 FROM ${ONE_CHANGE_AT_A_TIME}`);
    const { rows } = await tx.query(
      `UPDATE games g SET is_complete = true,
         outcome = CASE WHEN ${HAS_OPPONENT}
                     THEN 'resigned' ELSE 'cancelled' END,
         ended_at = now(), change = nextval('game_changes')
       WHERE g.id = $1 AND NOT g.is_complete
         AND EXISTS (SELECT 1 FROM game_players
                     WHERE game_id = g.id AND account_id = $2 AND seat = 0)
         AND NOT EXISTS (SELECT 1 FROM game_players
                         WHERE game_id = g.id AND seat = 1
                           AND team IS NOT NULL)
       RETURNING g.id`,
      [id, accountId],
    );
    if (rows.length > 0) return { ok: true };
    const game = await findGame(tx, accountId, id);
    if (!game) return { ok: false, problem: "no-such-game" };
    return game.complete && game.winner === null
      ? { ok: true }
      : { ok: false, problem: "not-waiting" };
  });
}

/**
 * Whether the game `g` has both its players: one waiting for a random
 * opponent (findOpponent) has no one in seat 1 yet.
 */
const HAS_OPPONENT = `EXISTS (
  SELECT 1 FROM game_players WHERE game_id = g.id AND seat = 1)`;

/**
 * How many games `accountId` has going: not over yet, in either seat,
 * invitations included - what rules' MAX_ACTIVE_GAMES caps, as the
 * original counted (iOS 0x2f8a04: both turns' lists, finished ones not) -
 * and those waiting for a random opponent (findOpponent).
 */
export async function activeGameCount(
  db: Queryable,
  accountId: string,
): Promise<number> {
  const { rows } = await db.query<{ count: string }>(
    `SELECT count(*) AS count
     FROM games g JOIN game_players p ON p.game_id = g.id
     WHERE p.account_id = $1 AND NOT g.is_complete`,
    [accountId],
  );
  return Number(rows[0]!.count);
}

/**
 * Where `accountId`'s games stand: the highest change among them (see
 * migration 7), or 0 with none. It goes up as any of them changes - a game
 * started with them, accepted, declined, a turn taken in it, resigned, or
 * timed out.
 * It only goes down when a long-finished game is deleted (sweepGames),
 * which no one waiting needs to hear of.
 */
export async function gamesVersion(
  db: Queryable,
  accountId: string,
): Promise<number> {
  const { rows } = await db.query<{ version: string | null }>(
    `SELECT max(g.change) AS version
     FROM games g JOIN game_players p ON p.game_id = g.id
     WHERE p.account_id = $1`,
    [accountId],
  );
  return Number(rows[0]!.version ?? 0);
}

/** The accounts playing in game `id`, for each to hear it's changed. */
export async function playersOf(db: Queryable, id: string): Promise<string[]> {
  const { rows } = await db.query<{ account_id: string }>(
    `SELECT account_id FROM game_players WHERE game_id = $1 ORDER BY seat`,
    [id],
  );
  return rows.map((row) => row.account_id);
}

/** Every game `accountId` is playing in, the latest turn (or newest game) first. */
export function listGames(db: Database, accountId: string): Promise<Game[]> {
  return gamesOf(db, accountId, null);
}

/** The game `id`, if `accountId` is playing in it; undefined otherwise. */
export async function findGame(
  db: Queryable,
  accountId: string,
  id: string,
): Promise<Game | undefined> {
  return (await gamesOf(db, accountId, id))[0];
}

/**
 * The last turn: whose turn it was, and the client's own descriptions of
 * the board as the turn left it, the board as it began (the turn before's,
 * or null on a game's first turn, which began on the fresh board), and
 * what was done on it, in order - for the other player's game to play
 * back, as the original's replay does.
 */
export interface BoardState {
  seat: number;
  board: Record<string, unknown>;
  start: Record<string, unknown> | null;
  actions: Record<string, unknown>[];
}

/** A game opened to play: it, the asking player's own tiles, and the board as the last turn left it. */
export interface OpenedGame {
  game: Game;
  /** Null until they've picked a team. */
  tiles: Tiles | null;
  /** Null before the first turn. */
  board: BoardState | null;
  /**
   * Whether their opponent still holds a unit that keeps them in the game
   * in their rack or chest: all the player's own game needs of the
   * opponent's tiles to tell whether a turn wins (rules' winnerOf).
   */
  opponentHolding: boolean;
  /**
   * What their opponent has still to play, rack and deck together, for the
   * list the opponent's avatar opens: sorted, so that nothing says which
   * tiles are in the rack or how the deck was dealt. Null until the
   * opponent has picked a team.
   */
  opponentTiles: string[] | null;
}

/**
 * The game `id`, `accountId`'s own tiles in it, and its board, if they're
 * playing in it; undefined otherwise. Which of their opponent's tiles are
 * in hand never leaves the server - only all they have left, as the
 * original shows it, and whether any of them is a unit of one of
 * `keepsPlayerInGame`'s types.
 */
export async function openGame(
  db: Database,
  accountId: string,
  id: string,
  keepsPlayerInGame: ReadonlySet<string>,
): Promise<OpenedGame | undefined> {
  const game = await findGame(db, accountId, id);
  if (!game) return undefined;
  const { rows } = await db.query<{
    seat: number;
    rack: Rack | null;
    deck: string[] | null;
    board_state: BoardState | null;
  }>(
    `SELECT p.seat, p.rack, p.deck, g.board_state
     FROM game_players p JOIN games g ON g.id = p.game_id
     WHERE p.game_id = $1`,
    [id],
  );
  const mine = rows.find((row) => row.seat === game.you)!;
  const theirs = rows.find((row) => row.seat !== game.you);
  // The rack and the deck are dealt together, so both are there or neither.
  const { rack, deck, board_state } = mine;
  return {
    game,
    tiles: rack === null ? null : { rack, deck: deck! },
    board: board_state,
    opponentHolding: holding(theirs, keepsPlayerInGame),
    opponentTiles: theirs?.rack
      ? [...theirs.rack.filter((tile) => tile !== null), ...theirs.deck!].sort()
      : null,
  };
}

/**
 * Whether `tiles` - a rack and a deck, none yet before a team's picked, and
 * undefined for an opponent still to be found - hold a unit of one of `keepsPlayerInGame`'s types.
 */
function holding(
  tiles: { rack: Rack | null; deck: string[] | null } | undefined,
  keepsPlayerInGame: ReadonlySet<string>,
): boolean {
  return [...(tiles?.rack ?? []), ...(tiles?.deck ?? [])].some(
    (tile) => tile !== null && keepsPlayerInGame.has(tile),
  );
}

/** A unit on a turn's board, as far as the server reads it: whose, what type, its HP, and whether it's knocked out. */
export interface BoardUnit {
  player: number;
  typeName: string;
  hp: number;
  knockedOut: boolean;
}

/** A turn as the client sends it. */
export interface Turn {
  /** The player's rack as the turn left it (null in an empty slot). */
  rack: Rack;
  /** The tiles they put back in the chest through the door, to go back in their deck. */
  returned: string[];
  /** The board as the turn left it: the client's own description of it, with its units. */
  board: Record<string, unknown> & { units: BoardUnit[] };
  /** What the turn did, in order, as the client describes it. */
  actions: Record<string, unknown>[];
}

export type TurnResult =
  | { ok: true; game: Game; tiles: Tiles }
  | { ok: false; problem: "no-such-game" | "not-your-turn" | "not-your-tiles" };

/** What a turn needs of the game data: the rack's size, and what tells who's won (rules' winnerOf). */
export type TurnData = Pick<
  GameData,
  "rackSize" | "useVictoryHealthPool" | "keepsPlayerInGame" | "victoryUnits"
>;

/**
 * Takes `accountId`'s turn in game `id`: the original's Submit. The tiles
 * they put back go back in their deck, their rack is topped back up from it
 * at random (rules' refillHand, as the end of a turn does) - not with the
 * tiles they just put back, unless nothing else is left - the board is
 * kept as they left it - with the board it began as (the last turn's) and
 * what they did on it - and it's the other player's turn. Only on their
 * own turn, with a team, in a game still going; and they can only put
 * back tiles their rack held.
 *
 * If the turn wins the game, as rules' winnerOf works it out - from the
 * board as they left it and both players' racks and decks as the server
 * has them, not from anything the client says - the game's over, won by
 * the winner. A side's pool is its crystals (data.victoryUnits). The other
 * player has still to see it end (Game.notify), whoever won it: the
 * player sending it saw it on their own board.
 */
export async function takeTurn(
  db: Database,
  accountId: string,
  id: string,
  turn: Turn,
  data: TurnData,
  rng: Rng,
): Promise<TurnResult> {
  return db.transaction(async (tx) => {
    // Before its game's row: see ONE_CHANGE_AT_A_TIME.
    await tx.query(`SELECT 1 FROM ${ONE_CHANGE_AT_A_TIME}`);
    const { rows } = await tx.query<{
      seat: number;
      rack: Rack;
      deck: string[];
      turn_count: number;
    }>(
      `SELECT p.seat, p.rack, p.deck, g.turn_count
       FROM game_players p JOIN games g ON g.id = p.game_id
       WHERE p.game_id = $1 AND p.account_id = $2
         AND p.seat = g.current_turn_player AND p.rack IS NOT NULL
         AND NOT g.is_complete
       FOR UPDATE OF g`,
      [id, accountId],
    );
    const mine = rows[0];
    if (!mine) {
      const game = await findGame(tx, accountId, id);
      return game
        ? { ok: false as const, problem: "not-your-turn" as const }
        : { ok: false as const, problem: "no-such-game" as const };
    }
    if (!heldIn(turn.returned, mine.rack)) {
      return { ok: false as const, problem: "not-your-tiles" as const };
    }
    const filled = refillHand(
      [...mine.deck, ...turn.returned],
      turn.rack,
      data.rackSize,
      rng,
      turn.returned,
    );
    const { rows: theirs } = await tx.query<{
      rack: Rack | null;
      deck: string[] | null;
    }>("SELECT rack, deck FROM game_players WHERE game_id = $1 AND seat = $2", [
      id,
      1 - mine.seat,
    ]);
    const held = [false, false] as [boolean, boolean];
    held[mine.seat] = holding(
      { rack: filled.hand, deck: filled.deck },
      data.keepsPlayerInGame,
    );
    held[1 - mine.seat] = holding(theirs[0]!, data.keepsPlayerInGame);
    const win = winnerOf({
      units: turn.board.units,
      inPool: (unit) => data.victoryUnits.has(unit.typeName),
      holding: held,
      turn: mine.turn_count + 1,
      keepsPlayerInGame: (type) => data.keepsPlayerInGame.has(type),
      useVictoryHealthPool: data.useVictoryHealthPool,
    });
    await tx.query(
      `UPDATE game_players SET rack = $3::jsonb, deck = $4::jsonb
       WHERE game_id = $1 AND seat = $2`,
      [id, mine.seat, JSON.stringify(filled.hand), JSON.stringify(filled.deck)],
    );
    if (win) {
      await tx.query(
        "UPDATE game_players SET notify = true WHERE game_id = $1 AND seat = $2",
        [id, 1 - mine.seat],
      );
    }
    // The last turn's board is where this one began.
    await tx.query(
      `UPDATE games SET current_turn_player = 1 - current_turn_player,
         turn_count = turn_count + 1, last_turn_at = now(),
         change = nextval('game_changes'),
         board_state = jsonb_build_object(
           'seat', $2::int, 'board', $3::jsonb,
           'start', board_state->'board', 'actions', $4::jsonb),
         is_complete = $5::int IS NOT NULL,
         outcome = CASE WHEN $5::int IS NULL THEN NULL ELSE 'won' END,
         winner = $5::int,
         ended_at = CASE WHEN $5::int IS NULL THEN NULL ELSE now() END
       WHERE id = $1`,
      [
        id,
        mine.seat,
        JSON.stringify(turn.board),
        JSON.stringify(turn.actions),
        win?.winner ?? null,
      ],
    );
    return {
      ok: true as const,
      game: (await findGame(tx, accountId, id))!,
      tiles: { rack: filled.hand, deck: filled.deck },
    };
  });
}

/** Whether every tile in `tiles` comes out of `rack`, each at most as often as the rack held it. */
function heldIn(tiles: readonly string[], rack: Rack): boolean {
  const left = rack.filter((tile) => tile !== null);
  return tiles.every((tile) => {
    const at = left.indexOf(tile);
    if (at < 0) return false;
    left.splice(at, 1);
    return true;
  });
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
  const took = await db.transaction(async (tx) => {
    // First, so the game's looked at as whatever held the lock left it: its
    // creator can be resigning it (resignGame).
    await tx.query(`SELECT 1 FROM ${ONE_CHANGE_AT_A_TIME}`);
    // The game changes with it (games.change).
    const { rows } = await tx.query(
      `WITH accepted AS (
         UPDATE game_players p SET team = $3, rack = $4::jsonb, deck = $5::jsonb
         FROM games g WHERE ${INVITED_STILL} RETURNING p.game_id
       )
       UPDATE games SET change = nextval('game_changes')
       WHERE id IN (SELECT game_id FROM accepted) RETURNING id`,
      [
        id,
        accountId,
        team,
        JSON.stringify(tiles.rack),
        JSON.stringify(tiles.deck),
      ],
    );
    return rows.length > 0;
  });
  return answered(db, accountId, id, took);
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
    `UPDATE games SET is_complete = true, outcome = 'declined',
       ended_at = now(), change = nextval('game_changes')
     FROM ${ONE_CHANGE_AT_A_TIME}
     WHERE id = $1 AND EXISTS (
       SELECT 1 FROM game_players p, games g WHERE ${INVITED_STILL}
     ) RETURNING id`,
    [id, accountId],
  );
  return answered(db, accountId, id, rows.length > 0);
}

export type ResignResult =
  | { ok: true; game: Game }
  | { ok: false; problem: "no-such-game" | "not-going" };

/**
 * Resigns game `id` for `accountId`: the original's Resign. It's over, on
 * either player's turn, and the other player's won it - and has still to
 * see it end (Game.notify), as the original told them ("%@ resigned!").
 *
 * Only a game that's going, that both players have a team in: an
 * invitation is declined, or by its creator cancelled (cancelGame), as
 * waiting for a random opponent is. Resigning again a game they've resigned is fine: the first
 * answer may never have reached them.
 */
export async function resignGame(
  db: Database,
  accountId: string,
  id: string,
): Promise<ResignResult> {
  return db.transaction(async (tx) => {
    // First, so the game's looked at as whatever held the lock left it: a
    // turn that won it, or its invitation accepted.
    await tx.query(`SELECT 1 FROM ${ONE_CHANGE_AT_A_TIME}`);
    const { rows } = await tx.query<{ winner: number }>(
      `UPDATE games g SET is_complete = true, outcome = 'resigned',
         winner = them.seat, ended_at = now(), change = nextval('game_changes')
       FROM game_players me, game_players them
       WHERE g.id = $1 AND NOT g.is_complete
         AND me.game_id = g.id AND me.account_id = $2 AND me.team IS NOT NULL
         AND them.game_id = g.id AND them.seat <> me.seat
         AND them.team IS NOT NULL
       RETURNING g.winner`,
      [id, accountId],
    );
    if (rows.length > 0) {
      await tx.query(
        "UPDATE game_players SET notify = true WHERE game_id = $1 AND seat = $2",
        [id, rows[0]!.winner],
      );
    }
    const game = await findGame(tx, accountId, id);
    if (!game) return { ok: false, problem: "no-such-game" };
    const theirs = game.outcome === "resigned" && game.winner === 1 - game.you;
    return theirs ? { ok: true, game } : { ok: false, problem: "not-going" };
  });
}

export type SeenResult = { ok: true } | { ok: false; problem: "no-such-game" };

/**
 * Notes that `accountId` has opened game `id` and seen how it ended
 * (Game.notify), so it goes in with their finished games. Fine to say
 * more than once, and of a game they've nothing to see. Only in one of
 * their own games, as findGame finds them - not one they cancelled.
 *
 * A change to the game (games.change) when it clears the flag, so the
 * player's other lists hear it's moved; their opponent's hear of it too,
 * and find nothing new.
 */
export async function seenEnding(
  db: Database,
  accountId: string,
  id: string,
): Promise<SeenResult> {
  if (!(await findGame(db, accountId, id))) {
    return { ok: false, problem: "no-such-game" };
  }
  await db.query(
    `WITH seen AS (
       UPDATE game_players SET notify = false
       FROM ${ONE_CHANGE_AT_A_TIME}
       WHERE game_id = $1 AND account_id = $2 AND notify RETURNING game_id
     )
     UPDATE games SET change = nextval('game_changes')
     WHERE id IN (SELECT game_id FROM seen)`,
    [id, accountId],
  );
  return { ok: true };
}

/**
 * The invitation to game $1 that account $2 can still answer: they're in
 * it with no team yet - which only the invited player can be, the creator
 * having picked theirs to make it - in a game that hasn't ended.
 */
const INVITED_STILL = `p.game_id = g.id AND g.id = $1 AND p.account_id = $2
  AND p.team IS NULL AND NOT g.is_complete`;

/**
 * How long a player has to take their turn before the game times out - an
 * invitation counting as the invited player's turn, as they move first -
 * and they lose it, or no one does if no turn was ever taken
 * (sweepGames). The user's call (2026-11-17): the original's server set
 * its own, and it's gone; Fan Academy gives a week too.
 */
export const TURN_TIME_LIMIT = "7 days";

/** How long a finished game is kept, from when it ended, before sweepGames deletes it: the user's call (2026-11-17). */
export const FINISHED_KEPT_FOR = "30 days";

/**
 * Tidies the games up, as games-api.ts's startGameSweeps does every so
 * often. A game whose turn has gone untaken for TURN_TIME_LIMIT - counted
 * from its last turn, or from when it was made before the first, so an
 * invitation left unanswered times out too - ends, timed out: lost by the
 * player whose turn it was, if a turn was ever taken; with no winner if not
 * (the user's rule, 2026-11-20). One still waiting for a random opponent
 * (findOpponent) is nobody's turn, and waits on. And a game that ended FINISHED_KEPT_FOR
 * ago is deleted, its players with it. The times are the database's own.
 *
 * Answers the games it timed out, for their players to be told. Deleted
 * games aren't told of: they're long over, and a list fetches its games
 * afresh each time it's shown.
 *
 * A turn being taken as it runs can't be timed out from under it: takeTurn
 * holds the game's row (FOR UPDATE), so the time-out waits, then looks
 * again at the game as the turn left it. A turn sent after it finds the
 * game over and is refused, as any turn in a finished game is.
 */
export async function sweepGames(db: Database): Promise<string[]> {
  const { rows } = await db.query<{ id: string }>(
    `UPDATE games g SET is_complete = true, outcome = 'timed-out',
       winner = CASE WHEN turn_count = 0 THEN NULL
         ELSE 1 - current_turn_player END,
       ended_at = now(),
       change = nextval('game_changes')
     FROM ${ONE_CHANGE_AT_A_TIME}
     WHERE NOT is_complete AND ${HAS_OPPONENT}
       AND coalesce(last_turn_at, created_at) < now() - $1::interval
     RETURNING id`,
    [TURN_TIME_LIMIT],
  );
  // A player's games can stand lower once one's gone (gamesVersion is the
  // highest of theirs), which is no matter: the next change to any of them
  // is still numbered past where they stood before.
  const over = `SELECT id FROM games
    WHERE is_complete AND ended_at < now() - $1::interval`;
  await db.transaction(async (tx) => {
    // Its players first, as they belong to it.
    await tx.query(`DELETE FROM game_players WHERE game_id IN (${over})`, [
      FINISHED_KEPT_FOR,
    ]);
    await tx.query(`DELETE FROM games WHERE id IN (${over})`, [
      FINISHED_KEPT_FOR,
    ]);
  });
  return rows.map((row) => row.id);
}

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
  winner: number | null;
  you: number;
  notify: boolean;
};

type PlayerRow = GamePlayer & { game_id: string };

/**
 * `accountId`'s games: all of them, or just `id`, but for any they
 * cancelled (cancelGame). Never their boards
 * (board_state): each is tens of kilobytes, the list asks for every game
 * at each change, and the database's free plan counts every byte it sends
 * - openGame reads the one board it needs.
 */
async function gamesOf(
  db: Queryable,
  accountId: string,
  id: string | null,
): Promise<Game[]> {
  const { rows: games } = await db.query<GameRow>(
    `SELECT g.id, g.board, g.creation_method, g.created_at,
            g.current_turn_player, g.turn_count, g.last_turn_at,
            g.is_complete, g.outcome, g.winner, me.seat AS you, me.notify
     FROM games g JOIN game_players me ON me.game_id = g.id
     WHERE me.account_id = $1 AND ($2::text IS NULL OR g.id = $2)
       AND g.outcome IS DISTINCT FROM 'cancelled'
     ORDER BY coalesce(g.last_turn_at, g.created_at) DESC, g.id`,
    [accountId, id],
  );
  const { rows: players } = await db.query<PlayerRow>(
    `SELECT p.game_id, p.seat, a.nickname, p.team,
            CASE p.seat WHEN 0 THEN c.home_color ELSE c.away_color END
              AS color,
            c.avatar
     FROM game_players p JOIN accounts a ON a.id = p.account_id
       LEFT JOIN player_customization c ON c.account_id = p.account_id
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
    winner: game.winner,
    you: game.you,
    notify: game.notify,
    players: players
      .filter((player) => player.game_id === game.id)
      .map(({ seat, nickname, team, color, avatar }) => ({
        seat,
        nickname,
        team,
        color,
        avatar,
      })),
  }));
}
