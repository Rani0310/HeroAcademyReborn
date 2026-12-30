// The games API the game calls:
//
//   GET  /games               the signed-in player's games
//   POST /games               start one: {"opponent": "<nickname>", "team": "<civ>"},
//                             and "rematchOf": "<id>" for a rematch of a
//                             finished game with them
//   GET  /games/<id>          one of their games, with their own tiles
//   POST /games/<id>/accept   accept its invitation: {"team": "<civ>"}
//   POST /games/<id>/decline  decline its invitation
//   POST /games/<id>/cancel   stop waiting in it for an opponent: a
//                             random one, or an invitation's to accept
//   POST /games/<id>/turn     take a turn: {"rack", "returned", "board"}
//   POST /games/<id>/resign   give it up: the other player wins it
//   POST /games/<id>/seen     say the player's opened it and seen how it
//                             ended (its "notify")
//   POST /matchmaking         find a random opponent: {"team": "<civ>"}; a
//                             game with whoever's waiting for one, or a
//                             wait for the next to ask (the original's
//                             Match/matchmake)
//   GET  /players/<nickname>  look a player up before starting a game with
//                             them, as the original's Create Game does
//                             (Game/getUserRecordByNickname)
//   GET  /players/<nickname>/colors
//                             their uniform colours, as GET /colors has
//                             the player's own: the team picker dresses a
//                             new game's opponent in their away one
//   GET  /colors              the player's uniform colours: {"colors":
//                             {"home", "away"}}, each a PlayerColors.xml
//                             name, or null for that side's first
//   PUT  /colors              set them: {"home", "away"}, the same way
//   GET  /avatar              the player's avatar: {"avatar"}, an
//                             AvatarPacks.xml name ("Priestess_v1.jpg"),
//                             or null for the one every player starts with
//   PUT  /avatar              set it: {"avatar"}, the same way
//   GET  /players/<nickname>/avatar
//                             another player's, for the team picker too
//
// Every request carries the access token the game got from signing in
// (Authorization: Bearer <token>), and that alone says who the player is.
// Answers are JSON; a refusal is {"error": "<code>", "message": "..."},
// worded as the original's own alerts where it had one - except where the
// game words a code itself, from the original's string table, so it
// follows the game's language (so far, too-many-games and
// opponent-too-many-games). Only the game's
// own sites may call it from a browser.
import { randomInt } from "node:crypto";
import type { EventEmitter } from "node:events";
import type { IncomingMessage, ServerResponse } from "node:http";
import type Provider from "oidc-provider";
import {
  avatarOf,
  colorsOf,
  findAccountByNickname,
  setAvatar,
  setColors,
  type Colors,
} from "./accounts.js";
import type { Database, Queryable } from "./database.js";
import type { GameData } from "./game-data.js";
import { MAX_ACTIVE_GAMES, type Rng } from "@heroacademy/rules";
import {
  acceptGame,
  activeGameCount,
  dealOpening,
  declineGame,
  cancelGame,
  findOpponent,
  listGames,
  gamesVersion,
  playersOf,
  openGame,
  resignGame,
  startGame,
  seenEnding,
  sweepGames,
  takeTurn,
  type AnswerResult,
  type Turn,
} from "./games.js";

export const GAMES_PATH = "/games";
export const PLAYERS_PATH = "/players";
export const MATCHMAKING_PATH = "/matchmaking";
export const COLORS_PATH = "/colors";
export const AVATAR_PATH = "/avatar";
/** The most a request body may be: a new game's is a few dozen bytes. */
export const MAX_BODY_BYTES = 16 * 1024;
/** The most a turn's body may be: it carries the whole board, a few kilobytes. */
export const MAX_TURN_BYTES = 512 * 1024;
/** The longest a tile's name may be in a turn: civs.xml's are a dozen letters or so. */
export const MAX_TILE_NAME = 64;
/**
 * How long a wait for the player's games to change (`GET /games?after=`)
 * is held open before the answer that nothing has yet, for the game to ask
 * again: under the half-minute or so a proxy leaves a quiet request alone.
 */
export const GAMES_WAIT_MS = 25_000;

/**
 * Where each player's games stand (gamesVersion), as last looked up, by the
 * `changes` their changes are told on (the API and the sweeps share one):
 * so a game left open, asking again every GAMES_WAIT_MS, asks the database
 * nothing until something changes - Neon's free plan counts every hour the
 * database is up. Each change told forgets its players' (tellPlayers).
 */
const knownVersions = new WeakMap<EventEmitter, Map<string, number>>();

/** The versions known by `changes`. */
function versionsKnownBy(changes: EventEmitter): Map<string, number> {
  let known = knownVersions.get(changes);
  if (!known) knownVersions.set(changes, (known = new Map()));
  return known;
}

export interface GamesApiOptions {
  provider: Provider;
  db: Database;
  /** The game's sites (scheme, host and port), the only ones a browser may call from. */
  origins: string[];
  data: GameData;
  /**
   * Picks a new game's board from 0 to `count` - 1. At random by default,
   * as the original's game setup does (FUN_00477630 at 0x477651).
   */
  pickBoard?: (count: number) => number;
  /**
   * The randomness a new game's opening rack is dealt with, in [0, 1). The
   * system's own secure source by default: a player who could guess it
   * could work out their opponent's tiles.
   */
  random?: Rng;
  /** How long a wait for the player's games to change is held open - GAMES_WAIT_MS by default. */
  waitMs?: number;
  /**
   * Where a change to a game says so, by each of its players' accounts, to
   * their requests waiting on their games: the same one the sweeps tell
   * (startGameSweeps), so a game timing out reaches them too. This
   * server's own: requests to another copy of it wouldn't hear, nor would
   * it know their games had moved on (knownVersions).
   */
  changes: EventEmitter;
}

/** Whether `url` is the API's: /games, /matchmaking, /colors, /avatar, or something under /games/ or /players/. */
export function isApiRequest(url: string): boolean {
  const path = new URL(url, "http://localhost").pathname;
  return (
    path === GAMES_PATH ||
    path === MATCHMAKING_PATH ||
    path === COLORS_PATH ||
    path === AVATAR_PATH ||
    path.startsWith(`${GAMES_PATH}/`) ||
    path.startsWith(`${PLAYERS_PATH}/`)
  );
}

/** What an API address asks for, or null for one under the API's paths that's nothing. */
type ApiRoute =
  | { kind: "games" }
  | { kind: "matchmaking" }
  | { kind: "colors" | "avatar" }
  | { kind: "game"; id: string }
  | {
      kind: "accept" | "decline" | "cancel" | "turn" | "resign" | "seen";
      id: string;
    }
  | {
      kind: "player" | "player-colors" | "player-avatar";
      nickname: string;
    };

/** `path`, one isApiRequest let through, as what it asks for. */
function apiRoute(path: string): ApiRoute | null {
  if (path === GAMES_PATH) return { kind: "games" };
  if (path === MATCHMAKING_PATH) return { kind: "matchmaking" };
  if (path === COLORS_PATH) return { kind: "colors" };
  if (path === AVATAR_PATH) return { kind: "avatar" };
  const [, top, item, answer, ...rest] = path.split("/");
  if (item === "" || rest.length > 0) return null;
  if (top === "games") {
    // A game, or something to do in it.
    if (answer === undefined) return { kind: "game", id: item };
    if (
      answer === "accept" ||
      answer === "decline" ||
      answer === "cancel" ||
      answer === "turn" ||
      answer === "resign" ||
      answer === "seen"
    ) {
      return { kind: answer, id: item };
    }
    return null;
  }
  // A player, or their colours or avatar.
  if (answer !== undefined && answer !== "colors" && answer !== "avatar") {
    return null;
  }
  try {
    return {
      kind: answer === undefined ? "player" : `player-${answer}`,
      nickname: decodeURIComponent(item),
    };
  } catch {
    // A broken %-escape names no one.
    return null;
  }
}

export function createGamesApi({
  provider,
  db,
  origins,
  data,
  pickBoard = randomInt,
  random = () => randomInt(2 ** 32) / 2 ** 32,
  waitMs = GAMES_WAIT_MS,
  changes,
}: GamesApiOptions): (
  request: IncomingMessage,
  response: ServerResponse,
) => Promise<void> {
  return async (request, response) => {
    const origin = request.headers.origin;
    const cors: Record<string, string> =
      origin !== undefined && origins.includes(origin)
        ? { "access-control-allow-origin": origin, vary: "Origin" }
        : { vary: "Origin" };
    const send = (
      status: number,
      body: unknown,
      headers: Record<string, string> = {},
    ) => {
      response.writeHead(status, {
        "content-type": "application/json",
        "cache-control": "no-store",
        ...cors,
        ...headers,
      });
      response.end(JSON.stringify(body));
    };
    const refuse = (
      status: number,
      error: string,
      message: string,
      headers?: Record<string, string>,
    ) => send(status, { error, message }, headers);
    // The player asked to play already has the most games going: the
    // user's rule (2026-12-17), which the original didn't have. The game
    // words it itself, from the string table by this code, with the name
    // it asked for; the message is only for logs.
    const opponentTooManyGames = (nickname: string) =>
      refuse(
        409,
        "opponent-too-many-games",
        `${nickname} already has ${MAX_ACTIVE_GAMES} games going, the most a player can have.`,
      );
    // The original's tooManyGames answer (iOS 0x2bdc61). The game words it
    // itself, from the original's string table by this code, so it follows
    // the game's language; the message is only for logs.
    const tooManyGames = () =>
      refuse(
        409,
        "too-many-games",
        `Already ${MAX_ACTIVE_GAMES} games going, the most a player can have.`,
      );
    const tell = (id: string) => tellPlayers(db, changes, id);
    const known = versionsKnownBy(changes);
    /** An invitation to game `id` answered: the game as it now stands (and its players told), or why it couldn't be. */
    const answer = async (result: AnswerResult, id: string) => {
      if (result.ok) {
        send(200, { game: result.game });
        await tell(id);
      } else if (result.problem === "no-such-game") {
        refuse(404, "no-such-game", "That game isn't one of yours.");
      } else {
        refuse(
          409,
          "not-invited",
          "That game isn't an invitation you can answer.",
        );
      }
    };

    try {
      const url = new URL(request.url!, "http://localhost");
      const route = apiRoute(url.pathname);
      if (!route) {
        refuse(404, "not-found", "There's nothing here.");
        return;
      }
      const methods =
        route.kind === "games"
          ? ["GET", "POST"]
          : route.kind === "colors" || route.kind === "avatar"
            ? ["GET", "PUT"]
            : route.kind === "game" ||
                route.kind === "player" ||
                route.kind === "player-colors" ||
                route.kind === "player-avatar"
              ? ["GET"]
              : ["POST"];

      // A browser asks first before sending a token or JSON from the game's
      // site; only the game's sites get a yes (`cors` above).
      if (request.method === "OPTIONS") {
        response.writeHead(204, {
          ...cors,
          "access-control-allow-methods": methods.join(", "),
          "access-control-allow-headers": "authorization, content-type",
          "access-control-max-age": "600",
        });
        response.end();
        return;
      }
      if (!methods.includes(request.method!)) {
        refuse(405, "method-not-allowed", "That can't be done here.", {
          allow: methods.join(", "),
        });
        return;
      }

      const accountId = await signedIn(provider, request.headers.authorization);
      if (!accountId) {
        refuse(401, "not-signed-in", "Not logged in.", {
          "www-authenticate": "Bearer",
        });
        return;
      }

      if (route.kind === "game") {
        // The game, with the asking player's own tiles (null until they've
        // picked a team).
        const opened = await openGame(
          db,
          accountId,
          route.id,
          data.keepsPlayerInGame,
        );
        if (opened) send(200, opened);
        else refuse(404, "no-such-game", "That game isn't one of yours.");
        return;
      }
      if (route.kind === "player") {
        const player = await findAccountByNickname(db, route.nickname);
        if (!player) refuse(404, "no-such-player", "Invalid player name.");
        else if (player.id === accountId) {
          refuse(409, "yourself", "You can't start a game with yourself.");
        } else if ((await activeGameCount(db, player.id)) >= MAX_ACTIVE_GAMES) {
          opponentTooManyGames(route.nickname);
        } else send(200, { player: { nickname: player.nickname } });
        return;
      }
      if (route.kind === "player-colors") {
        const player = await findAccountByNickname(db, route.nickname);
        if (player) send(200, { colors: await colorsOf(db, player.id) });
        else refuse(404, "no-such-player", "Invalid player name.");
        return;
      }
      if (route.kind === "colors" && request.method === "GET") {
        send(200, { colors: await colorsOf(db, accountId) });
        return;
      }
      if (route.kind === "player-avatar") {
        const player = await findAccountByNickname(db, route.nickname);
        if (player) send(200, { avatar: await avatarOf(db, player.id) });
        else refuse(404, "no-such-player", "Invalid player name.");
        return;
      }
      if (route.kind === "avatar" && request.method === "GET") {
        send(200, { avatar: await avatarOf(db, accountId) });
        return;
      }
      if (route.kind === "decline") {
        await answer(await declineGame(db, accountId, route.id), route.id);
        return;
      }
      if (route.kind === "cancel") {
        const result = await cancelGame(db, accountId, route.id);
        if (result.ok) {
          response.writeHead(204, { "cache-control": "no-store", ...cors });
          response.end();
          await tell(route.id);
        } else if (result.problem === "no-such-game") {
          refuse(404, "no-such-game", "That game isn't one of yours.");
        } else {
          // The game words it itself, by this code.
          refuse(409, "not-waiting", "That game has its opponent already.");
        }
        return;
      }
      if (route.kind === "resign") {
        const result = await resignGame(db, accountId, route.id);
        if (result.ok) {
          send(200, { game: result.game });
          await tell(route.id);
        } else if (result.problem === "no-such-game") {
          refuse(404, "no-such-game", "That game isn't one of yours.");
        } else refuse(409, "not-going", "That game can't be resigned.");
        return;
      }
      if (route.kind === "seen") {
        const result = await seenEnding(db, accountId, route.id);
        if (result.ok) {
          response.writeHead(204, { "cache-control": "no-store", ...cors });
          response.end();
          await tell(route.id);
        } else refuse(404, "no-such-game", "That game isn't one of yours.");
        return;
      }
      if (request.method === "GET") {
        // The player's games and where they stand (gamesVersion) - or, with
        // `after`, once they've moved past that: at once if they have, as
        // soon as one of them changes if not, or after waitMs with nothing
        // (204), to ask again. The original heard of a change from a push
        // (iOS handleNotification:foreground:, 0x2a6391; re/README.md
        // "Pushes").
        const after = url.searchParams.get("after");
        if (after !== null && !/^\d+$/.test(after)) {
          refuse(400, "bad-request", "That isn't a point to wait past.");
          return;
        }
        // Where they stand first: the games can only be newer.
        const games = async () => {
          const version = await gamesVersion(db, accountId);
          return { games: await listGames(db, accountId), version };
        };
        if (after === null) {
          send(200, await games());
          return;
        }
        const past = Number(after);
        // Listening before looking, so a change in between isn't missed;
        // and an answer sent now ends the wait with it (waitForChange).
        const wait = waitForChange(changes, accountId, waitMs, response);
        // Known to be no further on, nothing to look up: just wait.
        const standing = known.get(accountId);
        if (standing === undefined || standing > past) {
          const now = await games();
          if (now.version > past) {
            send(200, now);
            return;
          }
          // Not if a change was told while looking: it may not be in it.
          if (!wait.told) known.set(accountId, now.version);
        }
        const ended = await wait.done;
        // The player gave up waiting: nothing to say.
        if (ended === "gone") return;
        if (ended === "changed") {
          const later = await games();
          if (later.version > past) {
            send(200, later);
            return;
          }
        }
        // Nothing told in all that time: nothing's changed.
        response.writeHead(204, { "cache-control": "no-store", ...cors });
        response.end();
        return;
      }

      // Starting a game, finding a random opponent, accepting an
      // invitation, taking a turn, or setting the player's colours or
      // avatar.
      let body: unknown;
      try {
        body = JSON.parse(
          await readBody(
            request,
            route.kind === "turn" ? MAX_TURN_BYTES : MAX_BODY_BYTES,
          ),
        );
      } catch (error) {
        if (error instanceof BodyTooLarge) {
          refuse(413, "too-large", "That request is too large.");
        } else {
          refuse(400, "bad-request", "That request isn't JSON.");
        }
        return;
      }
      if (route.kind === "turn") {
        const turn = asTurn(body, data.rackSize);
        if (!turn) {
          refuse(400, "bad-request", "That isn't a turn.");
          return;
        }
        const result = await takeTurn(
          db,
          accountId,
          route.id,
          turn,
          data,
          random,
        );
        if (result.ok) {
          send(200, { game: result.game, tiles: result.tiles });
          await tell(route.id);
        } else if (result.problem === "no-such-game") {
          refuse(404, "no-such-game", "That game isn't one of yours.");
        } else if (result.problem === "not-your-turn") {
          refuse(409, "not-your-turn", "It isn't your turn in that game.");
        } else {
          refuse(
            409,
            "not-your-tiles",
            "Those tiles weren't in your rack to put back.",
          );
        }
        return;
      }
      if (route.kind === "colors") {
        const colors = asColors(body, data.colors);
        if (!colors) {
          refuse(
            400,
            "no-such-color",
            "Those aren't a home colour and an away colour to wear.",
          );
          return;
        }
        await setColors(db, accountId, colors);
        send(200, { colors });
        return;
      }
      if (route.kind === "avatar") {
        const { avatar } = (body ?? {}) as Record<string, unknown>;
        if (
          avatar !== null &&
          !(typeof avatar === "string" && data.avatars.has(avatar))
        ) {
          refuse(400, "no-such-avatar", "That isn't an avatar to pick.");
          return;
        }
        await setAvatar(db, accountId, avatar);
        send(200, { avatar });
        return;
      }
      const { opponent, team, rematchOf } = (body ?? {}) as Record<
        string,
        unknown
      >;
      if (route.kind === "accept") {
        if (typeof team !== "string") {
          refuse(400, "bad-request", "Accepting a game needs a team.");
        } else if (!data.teams.includes(team)) {
          refuse(400, "no-such-team", "There's no team by that name.");
        } else {
          await answer(
            await acceptGame(
              db,
              accountId,
              route.id,
              team,
              dealOpening(data.decks.get(team)!, data, random),
            ),
            route.id,
          );
        }
        return;
      }
      if (route.kind === "matchmaking") {
        if (typeof team !== "string") {
          refuse(400, "bad-request", "Finding an opponent needs a team.");
          return;
        }
        if (!data.teams.includes(team)) {
          refuse(400, "no-such-team", "There's no team by that name.");
          return;
        }
        const found = await findOpponent(
          db,
          accountId,
          team,
          pickBoard(data.boards),
          dealOpening(data.decks.get(team)!, data, random),
        );
        if (found.ok) {
          send(201, { status: found.status, game: found.game });
          await tell(found.game.id);
        } else tooManyGames();
        return;
      }
      if (
        typeof opponent !== "string" ||
        typeof team !== "string" ||
        (rematchOf !== undefined && typeof rematchOf !== "string")
      ) {
        refuse(
          400,
          "bad-request",
          "A new game needs an opponent's nickname and a team.",
        );
        return;
      }
      if (!data.teams.includes(team)) {
        refuse(400, "no-such-team", "There's no team by that name.");
        return;
      }
      const result = await startGame(
        db,
        accountId,
        opponent,
        team,
        pickBoard(data.boards),
        dealOpening(data.decks.get(team)!, data, random),
        typeof rematchOf === "string" ? rematchOf : null,
      );
      if (result.ok) {
        send(201, { game: result.game });
        await tell(result.game.id);
      } else if (result.problem === "no-such-player") {
        refuse(404, "no-such-player", "Invalid player name.");
      } else if (result.problem === "yourself") {
        refuse(409, "yourself", "You can't start a game with yourself.");
      } else if (result.problem === "too-many-games") {
        tooManyGames();
      } else if (result.problem === "opponent-too-many-games") {
        opponentTooManyGames(opponent);
      } else {
        // The original has no words for this: its client only offers a
        // rematch of a finished game, against that game's opponent.
        refuse(
          409,
          "not-a-rematch",
          "That isn't a finished game of yours with that player.",
        );
      }
    } catch (error) {
      // Something unexpected (the database went away): log it and say so -
      // unless it was telling the players, which comes after the answer.
      // Nothing more can be sent then: trying would throw, out of reach of
      // anything that catches it, and take the whole server down.
      console.error("Games request failed:", error);
      if (!response.headersSent) {
        refuse(500, "server-error", "Something went wrong on the server.");
      }
    }
  };
}

/**
 * Tells everyone playing in game `id` it's changed - their waits on their
 * games - forgetting where their games stood. If who they are can't be
 * looked up, where everyone's stood is forgotten instead: their next wait
 * looks again rather than wait on a change it was never told of.
 */
async function tellPlayers(
  db: Queryable,
  changes: EventEmitter,
  id: string,
): Promise<void> {
  const known = versionsKnownBy(changes);
  let players: string[];
  try {
    players = await playersOf(db, id);
  } catch (error) {
    known.clear();
    throw error;
  }
  for (const account of players) {
    known.delete(account);
    changes.emit(account);
  }
}

/**
 * How often startGameSweeps tidies the games up: every 6 hours, so a game
 * times out within 6 hours of its time running out. Not more often, as
 * each sweep wakes the database.
 */
export const SWEEP_EVERY_MS = 6 * 60 * 60 * 1000;

export interface GameSweepsOptions {
  db: Database;
  /** Where a timed-out game's players are told: the games API's own `changes`. */
  changes: EventEmitter;
  /** How often - SWEEP_EVERY_MS by default. */
  everyMs?: number;
}

/**
 * Tidies the games up (games.ts's sweepGames) now, then every `everyMs`,
 * telling the players of each game it times out - their waits on their
 * games - so a list or board they have open hears of it at once. One
 * sweep at a time, each after the last. A sweep that fails (the database
 * went away) is logged, and the next goes ahead as usual. Its timer
 * doesn't keep the process going by itself.
 *
 * Answers a stop: no more sweeps, resolving once the one running, if any,
 * is done - so the database can be closed after it.
 */
export function startGameSweeps({
  db,
  changes,
  everyMs = SWEEP_EVERY_MS,
}: GameSweepsOptions): () => Promise<void> {
  let running = Promise.resolve();
  const sweep = () => {
    running = running.then(async () => {
      try {
        for (const id of await sweepGames(db)) {
          await tellPlayers(db, changes, id);
        }
      } catch (error) {
        console.error("Games sweep failed:", error);
      }
    });
  };
  sweep();
  const timer = setInterval(sweep, everyMs).unref();
  return () => {
    clearInterval(timer);
    return running;
  };
}

/**
 * Waits for a change to `accountId`'s games to be told on `changes`, or
 * `ms` to pass: `done` resolves "changed" or "timed-out" then, or "gone"
 * if `response` closes first - the player stopped waiting, or it was
 * answered some other way (a response closes once it's sent). `told` says,
 * as soon as it's so, that a change was told.
 */
function waitForChange(
  changes: EventEmitter,
  accountId: string,
  ms: number,
  response: ServerResponse,
): { done: Promise<WaitEnd>; readonly told: boolean } {
  let finish!: (how: WaitEnd) => void;
  const done = new Promise<WaitEnd>((resolve) => (finish = resolve));
  let told = false;
  const end = (how: WaitEnd) => {
    told = how === "changed";
    clearTimeout(timer);
    changes.off(accountId, woken);
    response.off("close", gone);
    finish(how);
  };
  const woken = () => end("changed");
  const gone = () => end("gone");
  const timer = setTimeout(() => end("timed-out"), ms);
  changes.on(accountId, woken);
  response.on("close", gone);
  return {
    done,
    get told() {
      return told;
    },
  };
}

/** How a wait for a change ended. */
type WaitEnd = "changed" | "timed-out" | "gone";

/**
 * The account an `Authorization: Bearer <token>` header's access token was
 * issued to, if it's one this server issued and it's still good (not
 * expired, not revoked); undefined otherwise.
 */
async function signedIn(
  provider: Provider,
  header: string | undefined,
): Promise<string | undefined> {
  const match = /^Bearer (\S+)$/.exec(header ?? "");
  if (!match) return undefined;
  const token = await provider.AccessToken.find(match[1]);
  return token?.accountId;
}

class BodyTooLarge extends Error {}

/**
 * `body` as a player's uniform colours, if it is them: a home and an away,
 * each one of that side's colour names in `palettes` (PlayerColors.xml's),
 * or null for its first.
 */
function asColors(
  body: unknown,
  palettes: { home: string[]; away: string[] },
): Colors | null {
  const { home, away } = (body ?? {}) as Record<string, unknown>;
  const pick = (value: unknown, names: string[]) =>
    value === null || (typeof value === "string" && names.includes(value));
  return pick(home, palettes.home) && pick(away, palettes.away)
    ? { home: home as string | null, away: away as string | null }
    : null;
}

/**
 * `body` as a turn, if it is one: a rack of `rackSize` slots, each a tile's
 * name or null; the tiles put back, each a name; the board, an object with
 * its units (each a seat's, a type's, with its HP and whether it's knocked
 * out - what tells who's won); and the actions, each an object.
 */
function asTurn(body: unknown, rackSize: number): Turn | null {
  const { rack, returned, board, actions } = (body ?? {}) as Record<
    string,
    unknown
  >;
  const tile = (name: unknown) =>
    typeof name === "string" && name.length > 0 && name.length <= MAX_TILE_NAME;
  const object = (value: unknown) =>
    typeof value === "object" && value !== null && !Array.isArray(value);
  const unit = (value: unknown) => {
    if (!object(value)) return false;
    const { player, typeName, hp, knockedOut } = value as Record<
      string,
      unknown
    >;
    return (
      (player === 0 || player === 1) &&
      tile(typeName) &&
      // JSON's numbers are all finite.
      typeof hp === "number" &&
      typeof knockedOut === "boolean"
    );
  };
  if (
    !Array.isArray(rack) ||
    rack.length !== rackSize ||
    !rack.every((slot) => slot === null || tile(slot)) ||
    !Array.isArray(returned) ||
    !returned.every(tile) ||
    !object(board) ||
    !Array.isArray((board as Record<string, unknown>).units) ||
    !((board as Record<string, unknown>).units as unknown[]).every(unit) ||
    !Array.isArray(actions) ||
    !actions.every(object)
  ) {
    return null;
  }
  return {
    rack: rack as Turn["rack"],
    returned: returned as string[],
    board: board as Turn["board"],
    actions: actions as Turn["actions"],
  };
}

/** Reads a request's body as text, refusing anything over `limit` bytes. */
async function readBody(
  request: IncomingMessage,
  limit: number,
): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > limit) throw new BodyTooLarge();
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}
