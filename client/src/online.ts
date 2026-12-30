// The games server (server/src/games-api.ts) as the game calls it: every
// request carries the signed-in player's access token (account.ts), and
// every way one can go wrong comes back as what the original's own alert
// said for it: the server's words for a refusal, or the game's own (out of
// the string table, so they follow its language) where it words the
// refusal's code itself.
import type { Rack } from "@heroacademy/rules";
import { accessToken, type SignInDeps } from "./account.js";
import {
  failedToQueueText,
  failedToResignText,
  opponentJoinedText,
  opponentTooManyGamesText,
  tooManyGamesText,
} from "./games.js";

/** What talking to the server needs: fetch, its address, and the time (for renewing the token). */
export type ServerDeps = Pick<SignInDeps, "fetch" | "server" | "now">;

export type Answer<T> =
  | { ok: true; value: T }
  | {
      ok: false;
      message: string;
      /** Whether it's because the player isn't signed in any more: only signing in again helps. */
      signedOut: boolean;
    };

/** The original's notLoggedIn alert: no tokens, or the server no longer takes them. */
export const NOT_LOGGED_IN = "Not logged in.";
/** The original's failedRequest alert: the server can't be reached, or failed. */
export const FAILED_TO_CONNECT =
  "Failed to connect to the server.\nPlease try again later.";

/**
 * How long a request gets before it's given up on as lost, its connection
 * dead, so what waits on it ("Loading Game...", "Submitting...") doesn't
 * wait for good: about as long as the server can take to wake (Render's
 * free plan). Only where asking again does no harm: asking for something,
 * sending a turn (submitOnlineTurn), or resigning (resignOnlineGame).
 */
export const REQUEST_LIMIT_MS = 60_000;

/**
 * Looks up the player called `nickname` before a game is started with
 * them, as the original's Create Game does (Game/getUserRecordByNickname):
 * their nickname as they spell it, or why not ("Invalid player name.",
 * "You can't start a game with yourself.", or that they've the most games
 * going).
 */
export function lookUpPlayer(
  deps: ServerDeps,
  nickname: string,
): Promise<Answer<string>> {
  return call(
    deps,
    `/players/${encodeURIComponent(nickname)}`,
    { limited: true },
    (body) => (body as { player: { nickname: string } }).player.nickname,
    nickname,
  );
}

/** A game on the server, as the player asking sees it (server/src/games.ts's Game). */
export interface OnlineGame {
  id: string;
  /** Which of gameboards.xml's boards it's on. */
  board: number;
  /** "custom" for a game against a named opponent, "matchmade" for a random one. */
  method: "custom" | "matchmade";
  createdAt: string;
  /** The seat whose turn it is. */
  turn: number;
  turnCount: number;
  lastTurnAt: string | null;
  complete: boolean;
  /**
   * How a finished game ended: "declined" when the invited player turned
   * it down, "won" when a turn won it, "timed-out" when the player whose
   * turn it was didn't take it in time (the server gives a week),
   * "resigned" when a player gave it up; null while it's going.
   */
  outcome: "declined" | "won" | "timed-out" | "resigned" | null;
  /**
   * The seat that won it, once it's won, or timed out after a turn was
   * taken or resigned (the other seat's); null otherwise - a game timed
   * out before anyone took a turn has none, nor has an invitation its
   * creator withdrew before it was accepted.
   */
  winner: number | null;
  /**
   * Whether the asking player has still to open it to see how it ended:
   * their opponent's turn won it, or their opponent resigned it, and they
   * haven't opened it since (seenOnlineGame). The list keeps it with the games on their turn till
   * then.
   */
  notify: boolean;
  /** The asking player's own seat. */
  you: number;
  /**
   * Both players - or only the player asking, while the game's waiting for
   * a random opponent - each with the uniform colour they wear in it: by
   * its PlayerColors.xml name, their home pick in seat 0 and their away
   * pick in seat 1, or null for that side's first. And their avatar, by its
   * AvatarPacks.xml name, or null for the one every player starts with.
   */
  players: {
    seat: number;
    nickname: string;
    team: string | null;
    color: string | null;
    avatar: string | null;
  }[];
}

/**
 * A player's uniform colours, as the server keeps them on their account:
 * by their PlayerColors.xml names, the one they wear at home and the one
 * away, each null for that side's first.
 */
export interface Colors {
  home: string | null;
  away: string | null;
}

/** The signed-in player's uniform colours. */
export function fetchColors(deps: ServerDeps): Promise<Answer<Colors>> {
  return call(
    deps,
    "/colors",
    {},
    (body) => (body as { colors: Colors }).colors,
  );
}

/** Another player's uniform colours, by their nickname: for a new game's team picker, which dresses them in their away one. */
export function fetchPlayerColors(
  deps: ServerDeps,
  nickname: string,
): Promise<Answer<Colors>> {
  return call(
    deps,
    `/players/${encodeURIComponent(nickname)}/colors`,
    {},
    (body) => (body as { colors: Colors }).colors,
  );
}

/** Sets the signed-in player's uniform colours, both at once: what the server kept, or why not. */
export function saveColors(
  deps: ServerDeps,
  colors: Colors,
): Promise<Answer<Colors>> {
  return call(
    deps,
    "/colors",
    {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(colors),
    },
    (body) => (body as { colors: Colors }).colors,
  );
}

/** The signed-in player's avatar, as the server keeps it on their account: by its AvatarPacks.xml name, null for the one every player starts with. */
export function fetchAvatar(deps: ServerDeps): Promise<Answer<string | null>> {
  return call(deps, "/avatar", {}, avatarIn);
}

/** Another player's avatar, by their nickname, for a new game's team picker. */
export function fetchPlayerAvatar(
  deps: ServerDeps,
  nickname: string,
): Promise<Answer<string | null>> {
  return call(
    deps,
    `/players/${encodeURIComponent(nickname)}/avatar`,
    {},
    avatarIn,
  );
}

/** Sets the signed-in player's avatar: what the server kept, or why not. */
export function saveAvatar(
  deps: ServerDeps,
  avatar: string,
): Promise<Answer<string | null>> {
  return call(
    deps,
    "/avatar",
    {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ avatar }),
    },
    avatarIn,
  );
}

const avatarIn = (body: unknown) => (body as { avatar: string | null }).avatar;

/** The player's games, the latest turn (or newest game) first. */
export function listOnlineGames(
  deps: ServerDeps,
): Promise<Answer<OnlineGame[]>> {
  return call(
    deps,
    "/games",
    { limited: true },
    (body) => (body as { games: OnlineGame[] }).games,
  );
}

/** The player's own tiles in a game: their rack (null in an empty slot) and what's left of their deck. */
export interface Tiles {
  rack: Rack;
  deck: string[];
}

/**
 * The last turn: whose it was (their seat), and - as their game described
 * them (GameController's endTurnToSend) - the board as it left it, the
 * board as it began (null on the game's first turn, which began on the
 * fresh board), and what was done on it, in order.
 */
export interface BoardState {
  seat: number;
  board: Record<string, unknown>;
  start: Record<string, unknown> | null;
  actions: Record<string, unknown>[];
}

/** A game opened: it, the player's own tiles in it (null until they've picked a team), and the board as the last turn left it (null before the first). */
export interface OpenedGame {
  game: OnlineGame;
  tiles: Tiles | null;
  board: BoardState | null;
  /**
   * Whether the opponent still holds a unit that keeps them in the game in
   * their rack or chest, which only the server knows: for telling whether
   * a turn wins (GameController.wins).
   */
  opponentHolding: boolean;
  /**
   * The opponent's tiles still to play, their rack's and their deck's
   * together and sorted, so nothing says which they hold: for their
   * reinforcements list. Null until they've picked a team.
   */
  opponentTiles: string[] | null;
}

/** A turn, as the board sends it (GameController's endTurnToSend). */
export interface Turn {
  /** The rack as the turn left it (null in an empty slot). */
  rack: Rack;
  /** The tiles put back into the chest through the door. */
  returned: string[];
  /** The board as the turn left it. */
  board: Record<string, unknown>;
  /** What the turn did, in order. */
  actions: Record<string, unknown>[];
}

/** A turn taken: the game, now the opponent's turn, and the player's rack topped back up. */
export interface TurnTaken {
  game: OnlineGame;
  tiles: Tiles;
}

/**
 * Sends the player's turn in game `id`: the original's Submit, once
 * confirmed. The server tops their rack back up from their deck and makes
 * it the opponent's turn.
 */
export function sendOnlineTurn(
  deps: ServerDeps,
  id: string,
  turn: Turn,
): Promise<Answer<TurnTaken>> {
  return call(
    deps,
    `/games/${encodeURIComponent(id)}/turn`,
    {
      limited: true,
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(turn),
    },
    (body) => body as TurnTaken,
  );
}

/**
 * Sends the player's turn in `game`, as it was opened (sendOnlineTurn),
 * and makes sure of how it went. A send that fails can have reached the
 * server all the same, only its answer lost: so the game's looked at, and
 * if the turn's in, it's answered as taken. If it isn't, or that can't be
 * told either, it's the failure, and it can be sent again: the server
 * takes it once only, and a second send's refusal is looked into the same
 * way.
 */
export async function submitOnlineTurn(
  deps: ServerDeps,
  game: OnlineGame,
  turn: Turn,
): Promise<Answer<TurnTaken>> {
  const sent = await sendOnlineTurn(deps, game.id, turn);
  if (sent.ok || sent.signedOut) return sent;
  const opened = await openOnlineGame(deps, game.id);
  if (!opened.ok) return sent;
  const { game: now, tiles, board } = opened.value;
  const since = now.turnCount - game.turnCount;
  // The last turn's theirs only if it did the same: they could have taken
  // another on another device. With the opponent's in as well, theirs is
  // no longer there to tell, and the board opens again for it (app.ts).
  const taken =
    since > 1 || (since === 1 && sameJson(board!.actions, turn.actions));
  return taken ? { ok: true, value: { game: now, tiles: tiles! } } : sent;
}

/** Whether `a` and `b` say the same as JSON, whatever order their keys are in: the database keeps its own. */
function sameJson(a: unknown, b: unknown): boolean {
  const sorted = (_key: string, value: unknown) =>
    typeof value === "object" && value !== null && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort())
      : value;
  return JSON.stringify(a, sorted) === JSON.stringify(b, sorted);
}

/**
 * Fetches the game `id` to play it, as the original's loadGameButtonPressed
 * does (fetchGameWorker): the game and the player's own tiles.
 */
export function openOnlineGame(
  deps: ServerDeps,
  id: string,
): Promise<Answer<OpenedGame>> {
  return call(
    deps,
    `/games/${encodeURIComponent(id)}`,
    { limited: true },
    (body) => body as OpenedGame,
  );
}

/** The player's games, and where they stand: a number that goes up as any of them changes. */
export interface GamesAt {
  games: OnlineGame[];
  version: number;
}

/**
 * The player's games and where they stand, once they've moved past
 * `after` (any of them started, accepted, declined or had a turn) - at
 * once for 0, before any game, if the player has any: null if the
 * server's wait ran out with none (ask again). `signal` gives up waiting -
 * the answer is then a failure, to be ignored.
 */
export function waitForGames(
  deps: ServerDeps,
  after: number,
  signal: AbortSignal,
): Promise<Answer<GamesAt | null>> {
  return call(
    deps,
    `/games?after=${after}`,
    { signal },
    (body) => body as GamesAt | null,
  );
}

/**
 * How many of `games` the player has going with `opponent` (any case): the
 * team picker's "You have one active game with ..." line.
 */
export function activeGamesWith(games: OnlineGame[], opponent: string): number {
  const name = opponent.toLowerCase();
  return games.filter(
    (game) =>
      !game.complete &&
      game.players.some(
        (player) =>
          player.seat !== game.you && player.nickname.toLowerCase() === name,
      ),
  ).length;
}

/**
 * Starts a game against `opponent` with the player fielding `team` (a
 * civs.xml name): the original's Create! (createGameWorker). With
 * `rematchOf`, it's a rematch of that finished game with them, and the
 * server's told so, as the original's rematch request tells it
 * (createGameRematch: wasRematch and rematchGameID).
 */
export function startOnlineGame(
  deps: ServerDeps,
  opponent: string,
  team: string,
  rematchOf?: string,
): Promise<Answer<OnlineGame>> {
  return call(
    deps,
    "/games",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ opponent, team, rematchOf }),
    },
    (body) => (body as { game: OnlineGame }).game,
    opponent,
  );
}

/**
 * How asking for a random opponent went: matched with one, in a game
 * that's now going; or waiting for one, in a game with no opponent yet.
 */
export interface OpponentSearch {
  status: "matched" | "queued";
  game: OnlineGame;
}

/**
 * Asks for a random opponent, the player fielding `team` (a civs.xml
 * name): the original's Search! (matchmakeWorker). The server being out of
 * reach, or failing, has its own words here (matchmakeFailed).
 */
export async function findRandomOpponent(
  deps: ServerDeps,
  team: string,
): Promise<Answer<OpponentSearch>> {
  const answer = await call(
    deps,
    "/matchmaking",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ team }),
    },
    (body) => body as OpponentSearch,
  );
  return !answer.ok && answer.message === FAILED_TO_CONNECT
    ? { ...answer, message: failedToQueueText() }
    : answer;
}

/**
 * Accepts the invitation to game `id`, playing `team` (a civs.xml name):
 * the original's Accept! (acceptGameWorker). The server deals the
 * player's rack from that team's deck.
 */
export function acceptOnlineGame(
  deps: ServerDeps,
  id: string,
  team: string,
): Promise<Answer<OnlineGame>> {
  return call(
    deps,
    `/games/${encodeURIComponent(id)}/accept`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ team }),
    },
    (body) => (body as { game: OnlineGame }).game,
  );
}

/** Declines the invitation to game `id`: the original's Decline (declineGameWorker). */
export function declineOnlineGame(
  deps: ServerDeps,
  id: string,
): Promise<Answer<OnlineGame>> {
  return call(
    deps,
    `/games/${encodeURIComponent(id)}/decline`,
    { method: "POST" },
    (body) => (body as { game: OnlineGame }).game,
  );
}

/**
 * Stops waiting in game `id` for an opponent: ours, as the original
 * couldn't. One waiting for a random opponent is gone from the player's
 * games, and an invitation is withdrawn - unless someone's joined it, or
 * accepted, in time.
 */
export function cancelOnlineGame(
  deps: ServerDeps,
  id: string,
): Promise<Answer<unknown>> {
  return call(
    deps,
    `/games/${encodeURIComponent(id)}/cancel`,
    { method: "POST" },
    (body) => body,
  );
}

/**
 * Resigns game `id`: the original's Resign, whose failure has its own
 * words. The server takes it as well a second time as the first, so it can
 * be asked again if its answer's lost.
 */
export async function resignOnlineGame(
  deps: ServerDeps,
  id: string,
): Promise<Answer<OnlineGame>> {
  const answer = await call(
    deps,
    `/games/${encodeURIComponent(id)}/resign`,
    { limited: true, method: "POST" },
    (body) => (body as { game: OnlineGame }).game,
  );
  return answer.ok || answer.signedOut
    ? answer
    : { ...answer, message: failedToResignText() };
}

/**
 * Says the player has opened game `id` and seen how it ended (its
 * notify), so it goes in with their finished games.
 */
export function seenOnlineGame(
  deps: ServerDeps,
  id: string,
): Promise<Answer<unknown>> {
  return call(
    deps,
    `/games/${encodeURIComponent(id)}/seen`,
    { method: "POST" },
    (body) => body,
  );
}

/**
 * One request to the server, with the token, its answer read by `read` -
 * given up on after REQUEST_LIMIT_MS, if it's `limited`.
 * `opponent` is the player a request about one asked for, by the name it
 * used, for the words of a refusal that names them.
 */
async function call<T>(
  deps: ServerDeps,
  path: string,
  { limited = false, ...init }: RequestInit & { limited?: boolean },
  read: (body: unknown) => T,
  opponent?: string,
): Promise<Answer<T>> {
  const token = await accessToken(deps);
  if (!token.ok) {
    return token.reason === "signed-out"
      ? signedOut()
      : { ok: false, message: FAILED_TO_CONNECT, signedOut: false };
  }
  let response: Response;
  try {
    response = await deps.fetch(`${deps.server}${path}`, {
      ...init,
      // From when it's sent: a token renewed first has its own limit.
      ...(limited ? { signal: AbortSignal.timeout(REQUEST_LIMIT_MS) } : {}),
      headers: {
        ...(init.headers as Record<string, string>),
        authorization: `Bearer ${token.token}`,
      },
    });
  } catch {
    return { ok: false, message: FAILED_TO_CONNECT, signedOut: false };
  }
  // No content: an answer with nothing to say (a wait that saw nothing).
  if (response.status === 204) return { ok: true, value: read(null) };
  if (response.ok) {
    // An answer cut off part way is the server out of reach, too: thrown,
    // it would end the watch on the player's games for good (app.ts).
    const answer = (await response.json().catch(() => null)) as unknown;
    return answer === null
      ? { ok: false, message: FAILED_TO_CONNECT, signedOut: false }
      : { ok: true, value: read(answer) };
  }
  if (response.status === 401) return signedOut();
  // A refusal carries the server's words for it, or a code the game words
  // itself; anything else (a server error, or a page that isn't the API's)
  // is the server failing.
  const body = (await response.json().catch(() => null)) as {
    error?: unknown;
    message?: unknown;
  } | null;
  if (body?.error === "too-many-games") {
    return { ok: false, message: tooManyGamesText(), signedOut: false };
  }
  if (body?.error === "not-waiting") {
    return { ok: false, message: opponentJoinedText(), signedOut: false };
  }
  if (body?.error === "opponent-too-many-games" && opponent !== undefined) {
    return {
      ok: false,
      message: opponentTooManyGamesText(opponent),
      signedOut: false,
    };
  }
  return {
    ok: false,
    message:
      response.status < 500 && typeof body?.message === "string"
        ? body.message
        : FAILED_TO_CONNECT,
    signedOut: false,
  };
}

/** The original's notLoggedIn: the player isn't signed in any more. */
function signedOut(): { ok: false; message: string; signedOut: true } {
  return { ok: false, message: NOT_LOGGED_IN, signedOut: true };
}
