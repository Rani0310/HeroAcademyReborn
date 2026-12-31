// The games API over HTTP, with real access tokens: minted through the
// sign-in server's own token model (signin.test.ts gets one by signing in
// for real), so the API's sign-in check is the real one.
import {
  after,
  afterEach,
  before,
  beforeEach,
  describe,
  it,
  mock,
} from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { EventEmitter, once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type Provider from "oidc-provider";
import { createAccount, type Account } from "../accounts.js";
import { createApp } from "../app.js";
import { readConfig } from "../config.js";
import { openDatabase, type Database, type Row } from "../database.js";
import {
  createGamesApi,
  isApiRequest,
  MAX_BODY_BYTES,
  MAX_TURN_BYTES,
  GAMES_WAIT_MS,
  startGameSweeps,
  SWEEP_EVERY_MS,
  type GamesApiOptions,
} from "../games-api.js";
import { migrate } from "../migrations.js";
import { createProvider, GAME_CLIENT_ID } from "../provider.js";
import { startTestDatabase, testEnv, type TestDatabase } from "./test-utils.js";

const GAME_SITE = "http://localhost:8420";
const DATA = {
  teams: ["humans", "orcs"],
  decks: new Map([
    // Mostly gear, so only the opening deal's forcing puts units first.
    ["humans", ["potion", "knight", "sword", "potion", "archer", "armor"]],
    ["orcs", ["potion", "potion", "axe", "potion", "witch", "potion"]],
  ]),
  rackSize: 3,
  boards: 7,
  useVictoryHealthPool: true,
  keepsPlayerInGame: new Set([
    "knight",
    "archer",
    "wizard",
    "cleric",
    "axe",
    "witch",
    "spear",
  ]),
  victoryUnits: new Set(["MediumCrystal"]),
  initialUnitWeighting: 2,
  units: new Set([
    "knight",
    "archer",
    "wizard",
    "cleric",
    "axe",
    "witch",
    "spear",
  ]),
  colors: { home: ["Blue", "Cyan"], away: ["Red", "Green"] },
  avatars: new Set(["Knight_v0.jpg", "Priestess_v1.jpg"]),
};

/** A unit on a turn's board, standing at full health. */
const unit = (player: number, typeName: string, x: number, y: number) => ({
  player,
  typeName,
  hp: 200,
  knockedOut: false,
  x,
  y,
});
/** Each side's crystal: a board both sides are still in. */
const CRYSTALS = [
  unit(0, "MediumCrystal", 2, 0),
  unit(1, "MediumCrystal", 6, 0),
];

describe("the games API", () => {
  let database: TestDatabase;
  let db: Database;
  let provider: Provider;
  let base: string;
  let ada: Account;
  let bob: Account;
  let cy: Account;
  /** The board count each new game's board was picked from. */
  let picks: number[];
  const servers: Server[] = [];

  /** Serves `createApp` with a games API made from `options` on top of the real ones. */
  async function serve(
    options: Partial<GamesApiOptions> = {},
  ): Promise<string> {
    const api = createGamesApi({
      provider,
      db,
      origins: [GAME_SITE],
      data: DATA,
      changes: new EventEmitter().setMaxListeners(0),
      pickBoard: (count) => {
        picks.push(count);
        return 4;
      },
      ...options,
    });
    const server = createApp(provider, db, api).listen(0);
    await once(server, "listening");
    servers.push(server);
    return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  }

  async function player(nickname: string): Promise<Account> {
    const created = await createAccount(db, {
      email: `${nickname}@example.com`,
      nickname,
      password: "correct horse",
      confirmPassword: "correct horse",
    });
    assert.ok(created.ok);
    return created.account;
  }

  /** An access token for `account`, as signing in to the game (`by` this provider) gives one. */
  async function tokenFor(
    account: Account,
    exp?: number,
    by: Provider = provider,
  ): Promise<string> {
    const client = await by.Client.find(GAME_CLIENT_ID);
    // What signing in leaves behind: the player's grant to the game, and
    // a token under it.
    const grant = new by.Grant({
      accountId: account.id,
      clientId: GAME_CLIENT_ID,
    });
    grant.addOIDCScope("openid profile");
    const token = new by.AccessToken({
      accountId: account.id,
      client: client!,
      grantId: await grant.save(),
      gty: "authorization_code",
      scope: "openid profile",
    });
    if (exp !== undefined) token.exp = exp;
    return token.save();
  }

  /** A request to the API as `account` (or no one), from the game's site. */
  async function call(
    path: string,
    account: Account | null,
    init: RequestInit = {},
  ): Promise<{ status: number; body: any; headers: Headers }> {
    const headers = new Headers(init.headers);
    headers.set("origin", GAME_SITE);
    if (account)
      headers.set("authorization", `Bearer ${await tokenFor(account)}`);
    const response = await fetch(`${base}${path}`, { ...init, headers });
    const text = await response.text();
    return {
      status: response.status,
      body: text === "" ? undefined : JSON.parse(text),
      headers: response.headers,
    };
  }

  const start = (account: Account, body: unknown) =>
    call("/games", account, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });

  before(async () => {
    database = await startTestDatabase();
    db = openDatabase(database.url);
    await migrate(db);
    provider = createProvider(readConfig(testEnv(database.url)), db);
    ada = await player("Ada_99");
    bob = await player("Bob-the-Brave");
    cy = await player("Cyrano");
    base = await serve();
  });

  beforeEach(async () => {
    picks = [];
    await db.query("DELETE FROM game_players");
    await db.query("DELETE FROM games");
    await db.query("DELETE FROM player_customization");
  });

  afterEach(() => mock.restoreAll());

  after(async () => {
    for (const server of servers) {
      server.close();
      await once(server, "close");
    }
    await db.close();
    await database.stop();
  });

  it("starts a game against a nickname: the board picked from all of gameboards.xml's, the creator in seat 0, the opponent in seat 1 to move first", async () => {
    const { status, body, headers } = await start(ada, {
      opponent: "bob-the-brave",
      team: "orcs",
    });
    assert.equal(status, 201);
    assert.equal(headers.get("content-type"), "application/json");
    assert.equal(headers.get("cache-control"), "no-store");
    assert.deepEqual(picks, [7]);
    const { id, createdAt, ...rest } = body.game;
    assert.equal(typeof id, "string");
    assert.ok(Math.abs(Date.parse(createdAt) - Date.now()) < 60_000);
    assert.deepEqual(rest, {
      board: 4,
      method: "custom",
      turn: 1,
      turnCount: 0,
      lastTurnAt: null,
      complete: false,
      outcome: null,
      winner: null,
      you: 0,
      notify: false,
      players: [
        {
          seat: 0,
          nickname: "Ada_99",
          team: "orcs",
          color: null,
          avatar: null,
        },
        {
          seat: 1,
          nickname: "Bob-the-Brave",
          team: null,
          color: null,
          avatar: null,
        },
      ],
    });
  });

  it("lists a player's games and shows one, each as that player sees it - and nobody else's", async () => {
    const { body } = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "humans",
    });
    const game = body.game;

    const adas = await call("/games", ada);
    assert.equal(adas.status, 200);
    assert.deepEqual(adas.body.games, [game]);
    // And where they stand, which a game's change moves on (see below).
    assert.equal(typeof adas.body.version, "number");
    assert.ok(adas.body.version > 0);

    const bobs = await call("/games", bob);
    assert.deepEqual(bobs.body, {
      games: [{ ...game, you: 1 }],
      version: adas.body.version,
    });
    // One game comes with the asking player's own tiles: a rack of
    // settings.xml's width dealt from their team's deck, and the rest of
    // the deck. Bob hasn't picked a team, so has none.
    const adasOne = await call(`/games/${game.id}`, ada);
    assert.equal(adasOne.status, 200);
    const { tiles, ...adasRest } = adasOne.body;
    // Bob has no tiles yet, so none that keep him in.
    assert.deepEqual(adasRest, {
      game,
      board: null,
      opponentHolding: false,
      opponentTiles: null,
    });
    assert.equal(tiles.rack.length, 3);
    assert.deepEqual(
      [...tiles.rack, ...tiles.deck].sort(),
      [...DATA.decks.get("humans")!].sort(),
    );
    // DATA's initialUnitWeighting units come first, as the original deals.
    assert.ok(tiles.rack.includes("archer") && tiles.rack.includes("knight"));
    const bobsOne = await call(`/games/${game.id}`, bob);
    assert.equal(bobsOne.status, 200);
    // Only whether Ada holds a unit that keeps her in: she does.
    assert.deepEqual(bobsOne.body, {
      game: { ...game, you: 1 },
      tiles: null,
      board: null,
      opponentHolding: true,
      // And all she has left, in one sorted list: not which she holds.
      opponentTiles: [...DATA.decks.get("humans")!].sort(),
    });
    // The list carries nobody's tiles.
    assert.ok(!JSON.stringify(adas.body).includes("rack"));

    // With no games, they stand at 0.
    assert.deepEqual((await call("/games", cy)).body, {
      games: [],
      version: 0,
    });
    const cys = await call(`/games/${game.id}`, cy);
    assert.equal(cys.status, 404);
    assert.deepEqual(cys.body, {
      error: "no-such-game",
      message: "That game isn't one of yours.",
    });
    // A query string doesn't change what's asked for.
    assert.deepEqual((await call("/games?all=1", ada)).body, adas.body);
  });

  it("refuses the opponents the original refused, starting nothing", async () => {
    const nobody = await start(ada, { opponent: "Nobody", team: "humans" });
    assert.equal(nobody.status, 404);
    assert.deepEqual(nobody.body, {
      error: "no-such-player",
      message: "Invalid player name.",
    });
    const yourself = await start(ada, { opponent: "ADA_99", team: "humans" });
    assert.equal(yourself.status, 409);
    assert.deepEqual(yourself.body, {
      error: "yourself",
      message: "You can't start a game with yourself.",
    });
    assert.deepEqual((await call("/games", ada)).body, {
      games: [],
      version: 0,
    });
  });

  it("starts a rematch of a finished game, against the same opponent, keeping which game it's of", async () => {
    const first = (
      await start(ada, { opponent: "Bob-the-Brave", team: "orcs" })
    ).body.game;
    await db.query(
      "UPDATE games SET is_complete = true, ended_at = now(), outcome = 'won', winner = 0 WHERE id = $1",
      [first.id],
    );
    const { status, body } = await start(bob, {
      opponent: "Ada_99",
      team: "humans",
      rematchOf: first.id,
    });
    assert.equal(status, 201);
    assert.deepEqual(body.game.players, [
      {
        seat: 0,
        nickname: "Bob-the-Brave",
        team: "humans",
        color: null,
        avatar: null,
      },
      { seat: 1, nickname: "Ada_99", team: null, color: null, avatar: null },
    ]);
    const { rows } = await db.query(
      "SELECT rematch_of FROM games WHERE id = $1",
      [body.game.id],
    );
    assert.deepEqual(rows, [{ rematch_of: first.id }]);
    // And Ada hears of it, as of any game started with her.
    assert.deepEqual(
      (await call("/games", ada)).body.games.map((g: { id: string }) => g.id),
      [body.game.id, first.id],
    );
  });

  it("refuses a rematch of a game that isn't a finished one with that opponent, starting nothing", async () => {
    const going = (
      await start(ada, { opponent: "Bob-the-Brave", team: "orcs" })
    ).body.game;
    const refused = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "orcs",
      rematchOf: going.id,
    });
    assert.equal(refused.status, 409);
    assert.deepEqual(refused.body, {
      error: "not-a-rematch",
      message: "That isn't a finished game of yours with that player.",
    });
    assert.equal((await call("/games", ada)).body.games.length, 1);
  });

  it("refuses a player with 100 games going another, by its code (the game words it), starting nothing", async () => {
    for (let i = 0; i < 100; i++) {
      assert.equal(
        (await start(ada, { opponent: "Bob-the-Brave", team: "orcs" })).status,
        201,
      );
    }
    const refused = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "orcs",
    });
    assert.equal(refused.status, 409);
    assert.deepEqual(refused.body, {
      error: "too-many-games",
      message: "Already 100 games going, the most a player can have.",
    });
    assert.equal((await call("/games", ada)).body.games.length, 100);
  });

  it("refuses to look up, or start a game with, a player with 100 games going, by its code (the game words it, with the name asked for), starting nothing", async () => {
    for (let i = 0; i < 100; i++) {
      assert.equal(
        (await start(cy, { opponent: "Bob-the-Brave", team: "orcs" })).status,
        201,
      );
    }
    const refusal = {
      error: "opponent-too-many-games",
      message:
        "bob-the-brave already has 100 games going, the most a player can have.",
    };
    const looked = await call("/players/bob-the-brave", ada);
    assert.equal(looked.status, 409);
    assert.deepEqual(looked.body, refusal);
    const refused = await start(ada, {
      opponent: "bob-the-brave",
      team: "orcs",
    });
    assert.equal(refused.status, 409);
    assert.deepEqual(refused.body, refusal);
    assert.equal((await call("/games", ada)).body.games.length, 0);
    assert.equal((await call("/games", bob)).body.games.length, 100);
  });

  const find = (account: Account | null, body: unknown) =>
    call("/matchmaking", account, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  it("finds a random opponent: the first to ask waits, for as many as they ask for, hearing of each at once; the next is matched with one, both hearing of the game at once, with a board picked and a rack dealt each from their own team's deck", async () => {
    const soon = () => new Promise((resolve) => setTimeout(resolve, 50));
    const heard = call("/games?after=0", ada);
    await soon();
    let asked = Date.now();
    const queued = await find(ada, { team: "humans" });
    assert.equal(queued.status, 201);
    assert.equal(queued.body.status, "queued");
    const waiting = queued.body.game;
    assert.equal(waiting.board, 4);
    assert.equal(picks.at(-1), 7);
    assert.deepEqual(waiting.players, [
      {
        seat: 0,
        nickname: "Ada_99",
        team: "humans",
        color: null,
        avatar: null,
      },
    ]);
    assert.deepEqual((await heard).body.games, [waiting]);
    assert.ok(Date.now() - asked < 1000, "as soon as it's waiting");
    const again = await find(ada, { team: "humans" });
    assert.equal(again.status, 201);
    assert.equal(again.body.status, "queued");
    const { games, version } = (await call("/games?after=0", ada)).body;
    assert.deepEqual(
      games.map((one: { id: string }) => one.id).sort(),
      [waiting.id, again.body.game.id].sort(),
    );

    const adas = call(`/games?after=${version}`, ada);
    const bobs = call("/games?after=0", bob);
    await soon();
    asked = Date.now();
    const matched = await find(bob, { team: "orcs" });
    assert.equal(matched.status, 201);
    const { status, game } = matched.body;
    assert.equal(status, "matched");
    assert.equal(game.method, "matchmade");
    assert.equal(game.id, waiting.id);
    assert.equal(game.board, 4);
    assert.equal(game.you, 1);
    assert.equal(game.turn, 1);
    assert.deepEqual(game.players, [
      {
        seat: 0,
        nickname: "Ada_99",
        team: "humans",
        color: null,
        avatar: null,
      },
      {
        seat: 1,
        nickname: "Bob-the-Brave",
        team: "orcs",
        color: null,
        avatar: null,
      },
    ]);
    assert.deepEqual((await adas).body.games, [
      { ...game, you: 0 },
      again.body.game,
    ]);
    assert.deepEqual((await bobs).body.games, [game]);
    assert.ok(Date.now() - asked < 1000, "as soon as they're matched");
    for (const [account, team] of [
      [ada, "humans"],
      [bob, "orcs"],
    ] as const) {
      const { tiles } = (await call(`/games/${game.id}`, account)).body;
      assert.equal(tiles.rack.length, 3);
      assert.deepEqual(
        [...tiles.rack, ...tiles.deck].sort(),
        [...DATA.decks.get(team)!].sort(),
      );
      assert.equal(
        tiles.rack.filter((t: string) => DATA.units.has(t)).length,
        2,
      );
    }
  });

  it("cancels a game still waiting for a random opponent, their other lists hearing of it at once; not one that's found them, nor anyone else's", async () => {
    const { game } = (await find(ada, { team: "humans" })).body;
    const cancel = (account: Account | null, id = game.id) =>
      call(`/games/${id}/cancel`, account, { method: "POST" });
    assert.equal((await cancel(null)).status, 401);
    const bobs = await cancel(bob);
    assert.equal(bobs.status, 404);
    assert.equal(bobs.body.error, "no-such-game");

    const { version } = (await call("/games?after=0", ada)).body;
    const heard = call(`/games?after=${version}`, ada);
    await new Promise((resolve) => setTimeout(resolve, 50));
    const asked = Date.now();
    const cancelled = await cancel(ada);
    assert.equal(cancelled.status, 204);
    assert.equal(cancelled.headers.get("cache-control"), "no-store");
    assert.deepEqual((await heard).body.games, []);
    assert.ok(Date.now() - asked < 1000, "as soon as it's cancelled");
    assert.equal((await cancel(ada)).status, 404);
    assert.equal((await call(`/games/${game.id}`, ada)).status, 404);

    const next = (await find(ada, { team: "humans" })).body.game;
    assert.equal((await find(bob, { team: "orcs" })).body.game.id, next.id);
    for (const account of [ada, bob]) {
      const late = await cancel(account, next.id);
      assert.equal(late.status, 409);
      assert.equal(late.body.error, "not-waiting");
    }
    assert.equal((await call("/games", ada)).body.games[0].complete, false);
  });

  it("cancels an invitation not accepted yet, the invited player's lists hearing at once that it's withdrawn; not once it's accepted", async () => {
    const invite = async () =>
      (await start(ada, { opponent: "Bob-the-Brave", team: "humans" })).body
        .game.id as string;
    const cancel = (id: string) =>
      call(`/games/${id}/cancel`, ada, { method: "POST" });
    const id = await invite();
    const { version } = (await call("/games?after=0", bob)).body;
    const heard = call(`/games?after=${version}`, bob);
    await new Promise((resolve) => setTimeout(resolve, 50));
    const asked = Date.now();
    assert.equal((await cancel(id)).status, 204);
    const { games } = (await heard).body;
    assert.ok(Date.now() - asked < 1000, "as soon as it's withdrawn");
    const { complete, outcome, winner } = games.find(
      (game: { id: string }) => game.id === id,
    );
    assert.deepEqual([complete, outcome, winner], [true, "resigned", null]);

    const accepted = await invite();
    const answer = await call(`/games/${accepted}/accept`, bob, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ team: "orcs" }),
    });
    assert.equal(answer.status, 200);
    const late = await cancel(accepted);
    assert.equal(late.status, 409);
    assert.equal(late.body.error, "not-waiting");
  });

  it("refuses to find an opponent without one of civs.xml's teams, for a player with 100 games going (by its code: the game words it), or for no one signed in, starting nothing", async () => {
    for (const [body, error] of [
      [{}, "bad-request"],
      [{ team: 3 }, "bad-request"],
      [null, "bad-request"],
      [{ team: "pirates" }, "no-such-team"],
    ] as const) {
      const refused = await find(ada, body);
      assert.equal(refused.status, 400, JSON.stringify(body));
      assert.equal(refused.body.error, error, JSON.stringify(body));
    }
    assert.equal((await find(null, { team: "humans" })).status, 401);
    assert.deepEqual((await call("/games", ada)).body.games, []);
    for (let i = 0; i < 100; i++) {
      await start(ada, { opponent: "Bob-the-Brave", team: "humans" });
    }
    const tooMany = await find(ada, { team: "humans" });
    assert.equal(tooMany.status, 409);
    assert.equal(tooMany.body.error, "too-many-games");
    assert.equal((await call("/games", ada)).body.games.length, 100);
  });

  it("refuses a team that isn't one of civs.xml's, and requests that aren't a new game, starting nothing", async () => {
    const cases: [unknown, number, string][] = [
      [{ opponent: "Bob-the-Brave", team: "pirates" }, 400, "no-such-team"],
      [{ opponent: "Bob-the-Brave" }, 400, "bad-request"],
      [{ opponent: 7, team: "humans" }, 400, "bad-request"],
      [
        { opponent: "Bob-the-Brave", team: "humans", rematchOf: 7 },
        400,
        "bad-request",
      ],
      ["null", 400, "bad-request"],
      ["{not json", 400, "bad-request"],
      ["x".repeat(MAX_BODY_BYTES + 1), 413, "too-large"],
    ];
    for (const [body, status, error] of cases) {
      const response = await start(ada, body);
      assert.equal(response.status, status, String(body).slice(0, 40));
      assert.equal(response.body.error, error);
    }
    assert.deepEqual(picks, []);
    assert.deepEqual((await call("/games", ada)).body, {
      games: [],
      version: 0,
    });
  });

  it("takes a body right up to the limit", async () => {
    const body = JSON.stringify({ opponent: "Bob-the-Brave", team: "humans" });
    const padded = body.padEnd(MAX_BODY_BYTES, " ");
    assert.equal(padded.length, MAX_BODY_BYTES);
    assert.equal((await start(ada, padded)).status, 201);
  });

  it("answers no one who isn't signed in: no token, another scheme, a token it never issued, a revoked or expired one", async () => {
    const token = await tokenFor(ada);
    const revoked = await tokenFor(ada);
    await (await provider.AccessToken.find(revoked))!.destroy();
    const expired = await tokenFor(ada, Math.floor(Date.now() / 1000) - 60);
    for (const authorization of [
      undefined,
      `Basic ${token}`,
      "Bearer",
      `Bearer ${token} extra`,
      "Bearer not-a-token",
      `Bearer ${revoked}`,
      `Bearer ${expired}`,
    ]) {
      for (const [path, method] of [
        ["/games", "GET"],
        ["/games", "POST"],
        ["/games/some-game", "GET"],
      ]) {
        const response = await fetch(`${base}${path}`, {
          method,
          headers: authorization ? { authorization } : {},
          body:
            method === "POST"
              ? '{"opponent":"Bob-the-Brave","team":"humans"}'
              : undefined,
        });
        assert.equal(
          response.status,
          401,
          `${authorization} ${method} ${path}`,
        );
        assert.equal(response.headers.get("www-authenticate"), "Bearer");
        assert.deepEqual(await response.json(), {
          error: "not-signed-in",
          message: "Not logged in.",
        });
      }
    }
    // The same token, sent properly, is good.
    const good = await fetch(`${base}/games`, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(good.status, 200);
    assert.deepEqual(picks, []);
  });

  it("lets the game's own site call it from a browser, and no other site", async () => {
    for (const [path, methods] of [
      ["/games", "GET, POST"],
      ["/games/some-game", "GET"],
    ]) {
      const asked = await fetch(`${base}${path}`, {
        method: "OPTIONS",
        headers: {
          origin: GAME_SITE,
          "access-control-request-method": "POST",
          "access-control-request-headers": "authorization, content-type",
        },
      });
      assert.equal(asked.status, 204);
      assert.equal(asked.headers.get("access-control-allow-origin"), GAME_SITE);
      assert.equal(asked.headers.get("access-control-allow-methods"), methods);
      assert.equal(
        asked.headers.get("access-control-allow-headers"),
        "authorization, content-type",
      );
      assert.equal(asked.headers.get("access-control-max-age"), "600");
      assert.equal(asked.headers.get("vary"), "Origin");
    }
    const elsewhere = await fetch(`${base}/games`, {
      method: "OPTIONS",
      headers: { origin: "https://evil.example" },
    });
    assert.equal(elsewhere.status, 204);
    assert.equal(elsewhere.headers.get("access-control-allow-origin"), null);

    // Answers carry the same: the game's site may read them, others not.
    const fromGame = await call("/games", ada);
    assert.equal(
      fromGame.headers.get("access-control-allow-origin"),
      GAME_SITE,
    );
    assert.equal(fromGame.headers.get("vary"), "Origin");
    const fromElsewhere = await fetch(`${base}/games`, {
      headers: {
        origin: "https://evil.example",
        authorization: `Bearer ${await tokenFor(ada)}`,
      },
    });
    assert.equal(
      fromElsewhere.headers.get("access-control-allow-origin"),
      null,
    );
    assert.equal(fromElsewhere.headers.get("vary"), "Origin");
    const noSite = await fetch(`${base}/games`, {
      headers: { authorization: `Bearer ${await tokenFor(ada)}` },
    });
    assert.equal(noSite.headers.get("access-control-allow-origin"), null);
  });

  it("does only what each address offers, whoever asks", async () => {
    for (const [path, method, allow] of [
      ["/games", "PUT", "GET, POST"],
      ["/games", "DELETE", "GET, POST"],
      ["/games/some-game", "POST", "GET"],
      ["/games/some-game/accept", "GET", "POST"],
      ["/games/some-game/decline", "PUT", "POST"],
      ["/games/some-game/cancel", "GET", "POST"],
      ["/games/some-game/turn", "GET", "POST"],
      ["/games/some-game/seen", "GET", "POST"],
      ["/games/some-game/resign", "GET", "POST"],
      ["/matchmaking", "GET", "POST"],
      ["/colors", "POST", "GET, PUT"],
      ["/colors", "DELETE", "GET, PUT"],
      ["/players/Bob-the-Brave/colors", "PUT", "GET"],
      ["/avatar", "POST", "GET, PUT"],
      ["/avatar", "DELETE", "GET, PUT"],
      ["/players/Bob-the-Brave/avatar", "PUT", "GET"],
    ]) {
      const response = await call(path, ada, { method });
      assert.equal(response.status, 405, `${method} ${path}`);
      assert.equal(response.headers.get("allow"), allow);
      assert.equal(response.body.error, "method-not-allowed");
    }
    for (const path of ["/games/", "/games/a/b", "/games/a/accept/c"]) {
      const response = await call(path, ada);
      assert.equal(response.status, 404, path);
      assert.deepEqual(response.body, {
        error: "not-found",
        message: "There's nothing here.",
      });
    }
  });

  it("accepts an invitation for the invited player: their team, and a rack dealt from its deck", async () => {
    const { body } = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "humans",
    });
    const accepted = await call(`/games/${body.game.id}/accept`, bob, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ team: "orcs" }),
    });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.headers.get("cache-control"), "no-store");
    assert.deepEqual(accepted.body, {
      game: {
        ...body.game,
        you: 1,
        players: [
          {
            seat: 0,
            nickname: "Ada_99",
            team: "humans",
            color: null,
            avatar: null,
          },
          {
            seat: 1,
            nickname: "Bob-the-Brave",
            team: "orcs",
            color: null,
            avatar: null,
          },
        ],
      },
    });
    const { tiles } = (await call(`/games/${body.game.id}`, bob)).body;
    assert.equal(tiles.rack.length, 3);
    assert.deepEqual(
      [...tiles.rack, ...tiles.deck].sort(),
      [...DATA.decks.get("orcs")!].sort(),
    );
    assert.ok(tiles.rack.includes("axe") && tiles.rack.includes("witch"));
    // Once only.
    const again = await call(`/games/${body.game.id}/accept`, bob, {
      method: "POST",
      body: JSON.stringify({ team: "orcs" }),
    });
    assert.equal(again.status, 409);
    assert.deepEqual(again.body, {
      error: "not-invited",
      message: "That game isn't an invitation you can answer.",
    });
  });

  it("declines an invitation for the invited player: the game ends, declined, for both", async () => {
    const { body } = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "humans",
    });
    const declined = await call(`/games/${body.game.id}/decline`, bob, {
      method: "POST",
    });
    assert.equal(declined.status, 200);
    assert.deepEqual(declined.body, {
      game: { ...body.game, you: 1, complete: true, outcome: "declined" },
    });
    assert.deepEqual((await call("/games", ada)).body.games[0], {
      ...body.game,
      complete: true,
      outcome: "declined",
    });
    const again = await call(`/games/${body.game.id}/decline`, bob, {
      method: "POST",
    });
    assert.equal(again.status, 409);
    assert.equal(again.body.error, "not-invited");
  });

  it("refuses answers that can't be given: from the one who made it, to a game not theirs, without a team or with one civs.xml hasn't", async () => {
    const { body } = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "humans",
    });
    const id = body.game.id;
    const post = (path: string, account: Account, data?: string) =>
      call(path, account, { method: "POST", body: data });
    const cases: [
      Promise<{ status: number; body: any }>,
      number,
      string,
      string,
    ][] = [
      [
        post(`/games/${id}/accept`, ada, JSON.stringify({ team: "orcs" })),
        409,
        "not-invited",
        "That game isn't an invitation you can answer.",
      ],
      [
        post(`/games/${id}/decline`, ada),
        409,
        "not-invited",
        "That game isn't an invitation you can answer.",
      ],
      [
        post(`/games/${id}/accept`, cy, JSON.stringify({ team: "orcs" })),
        404,
        "no-such-game",
        "That game isn't one of yours.",
      ],
      [
        post(`/games/${id}/decline`, cy),
        404,
        "no-such-game",
        "That game isn't one of yours.",
      ],
      [
        post(`/games/${id}/accept`, bob, JSON.stringify({})),
        400,
        "bad-request",
        "Accepting a game needs a team.",
      ],
      [
        post(`/games/${id}/accept`, bob, JSON.stringify({ team: "pirates" })),
        400,
        "no-such-team",
        "There's no team by that name.",
      ],
      [
        post(`/games/${id}/accept`, bob, "{"),
        400,
        "bad-request",
        "That request isn't JSON.",
      ],
    ];
    for (const [response, status, error, message] of cases) {
      const { status: got, body: refusal } = await response;
      assert.equal(got, status, message);
      assert.deepEqual(refusal, { error, message });
    }
    // None of it touched the invitation: Bob can still accept.
    const accepted = await post(
      `/games/${id}/accept`,
      bob,
      JSON.stringify({ team: "orcs" }),
    );
    assert.equal(accepted.status, 200);
  });

  it("answers an invitation only for someone signed in, and lets the game's site ask first", async () => {
    const response = await call("/games/some-game/accept", null, {
      method: "POST",
      body: JSON.stringify({ team: "orcs" }),
    });
    assert.equal(response.status, 401);
    const asked = await fetch(`${base}/games/some-game/decline`, {
      method: "OPTIONS",
      headers: { origin: GAME_SITE },
    });
    assert.equal(asked.status, 204);
    assert.equal(asked.headers.get("access-control-allow-methods"), "POST");
  });

  /** Ada's game with Bob, accepted by Bob with the Tribe: his turn, his tiles. */
  async function acceptedByBob(): Promise<{
    id: string;
    rack: (string | null)[];
  }> {
    const { body } = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "humans",
    });
    await call(`/games/${body.game.id}/accept`, bob, {
      method: "POST",
      body: JSON.stringify({ team: "orcs" }),
    });
    const { tiles } = (await call(`/games/${body.game.id}`, bob)).body;
    return { id: body.game.id, rack: tiles.rack };
  }

  const sendTurn = (id: string, account: Account, turn: unknown) =>
    call(`/games/${id}/turn`, account, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof turn === "string" ? turn : JSON.stringify(turn),
    });

  /** A turn that does nothing: Bob's rack as it stands, nothing put back. */
  const nothing = (rack: (string | null)[]) => ({
    rack,
    returned: [],
    board: { units: CRYSTALS, ap: 5 },
    actions: [],
  });

  /** Where `account`'s games stand. */
  const versionOf = async (account: Account): Promise<number> =>
    (await call("/games", account)).body.version;

  it("every change to a game moves its players' games on - started with them, accepted, a turn taken, declined - and nobody else's", async () => {
    const before = await versionOf(ada);
    const { body } = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "humans",
    });
    const started = await versionOf(ada);
    assert.ok(started > before);
    assert.equal(await versionOf(bob), started, "the same for both");
    assert.equal(await versionOf(cy), 0);
    await call(`/games/${body.game.id}/accept`, bob, {
      method: "POST",
      body: JSON.stringify({ team: "orcs" }),
    });
    const accepted = await versionOf(ada);
    assert.ok(accepted > started);
    const { rack } = (await call(`/games/${body.game.id}`, bob)).body.tiles;
    await sendTurn(body.game.id, bob, nothing(rack));
    const turned = await versionOf(bob);
    assert.ok(turned > accepted);
    const declined = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "humans",
    });
    const offered = await versionOf(bob);
    await call(`/games/${declined.body.game.id}/decline`, bob, {
      method: "POST",
    });
    assert.ok((await versionOf(ada)) > offered);
    assert.equal(await versionOf(cy), 0);
    // Refused, nothing moves.
    const now = await versionOf(ada);
    await call(`/games/${body.game.id}/accept`, bob, {
      method: "POST",
      body: JSON.stringify({ team: "orcs" }),
    });
    assert.equal(await versionOf(ada), now);
  });

  it("waiting past where the player's games stand: already past, it answers at once; held open, it answers as soon as one changes - an invitation to them, the opponent's turn - with them as they now are; a wait lasts 25s", async () => {
    await start(ada, { opponent: "Bob-the-Brave", team: "humans" });
    const offered = await versionOf(bob);
    const started = Date.now();
    const atOnce = await call(`/games?after=${offered - 1}`, bob);
    assert.ok(Date.now() - started < 1000);
    assert.deepEqual(atOnce.body, (await call("/games", bob)).body);

    // Bob waits; Ada invites him.
    const waiting = call(`/games?after=${offered}`, bob);
    await new Promise((resolve) => setTimeout(resolve, 50));
    const { body } = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "humans",
    });
    const invited = Date.now();
    const answered = await waiting;
    assert.ok(Date.now() - invited < 1000, "as soon as it's made");
    assert.equal(answered.status, 200);
    assert.equal(answered.headers.get("cache-control"), "no-store");
    assert.equal(
      answered.headers.get("access-control-allow-origin"),
      GAME_SITE,
    );
    assert.deepEqual(answered.body.games[0], { ...body.game, you: 1 });
    assert.ok(answered.body.version > offered);

    // Ada waits; Bob accepts.
    const adas = call(`/games?after=${await versionOf(ada)}`, ada);
    await new Promise((resolve) => setTimeout(resolve, 50));
    await call(`/games/${body.game.id}/accept`, bob, {
      method: "POST",
      body: JSON.stringify({ team: "orcs" }),
    });
    const accepted = Date.now();
    const withBob = (answered: { body: { games: { id: string }[] } }) =>
      answered.body.games.find((game) => game.id === body.game.id) as any;
    assert.equal(withBob(await adas).players[1].team, "orcs");
    assert.ok(Date.now() - accepted < 1000, "as soon as it's accepted");

    // Ada waits; Bob takes his turn.
    const { rack } = (await call(`/games/${body.game.id}`, bob)).body.tiles;
    const adasTurn = call(`/games?after=${await versionOf(ada)}`, ada);
    await new Promise((resolve) => setTimeout(resolve, 50));
    await sendTurn(body.game.id, bob, nothing(rack));
    const moved = Date.now();
    assert.equal(withBob(await adasTurn).turnCount, 1);
    assert.ok(Date.now() - moved < 1000, "as soon as it's taken");

    // Ada waits on another invitation of hers; Bob turns it down.
    const turnedDown = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "humans",
    });
    const adasDecline = call(`/games?after=${await versionOf(ada)}`, ada);
    await new Promise((resolve) => setTimeout(resolve, 50));
    await call(`/games/${turnedDown.body.game.id}/decline`, bob, {
      method: "POST",
    });
    const declined = Date.now();
    const { body: last } = await adasDecline;
    assert.equal(
      last.games.find((game: any) => game.id === turnedDown.body.game.id)
        .outcome,
      "declined",
    );
    assert.ok(Date.now() - declined < 1000, "as soon as it's turned down");
    assert.equal(GAMES_WAIT_MS, 25_000);
  });

  it("a wait with nothing happening ends with nothing to say (204), for the game to ask again; a change to someone else's games doesn't end it", async () => {
    base = await serve({ waitMs: 300 });
    const started = Date.now();
    const waiting = call(`/games?after=${await versionOf(cy)}`, cy);
    await new Promise((resolve) => setTimeout(resolve, 50));
    const { id, rack } = await acceptedByBob();
    await sendTurn(id, bob, nothing(rack));
    const answered = await waiting;
    const held = Date.now() - started;
    assert.ok(held >= 290 && held < 1500, "held for the wait, and no longer");
    assert.equal(answered.status, 204);
    assert.equal(answered.headers.get("cache-control"), "no-store");
    assert.equal(
      answered.headers.get("access-control-allow-origin"),
      GAME_SITE,
    );
  });

  it("a wait past a point that isn't one is refused; a player who stops waiting leaves nothing listening, and one answered at once doesn't either", async () => {
    for (const after of ["", "-1", "1.5", "one"]) {
      const refused = await call(`/games?after=${after}`, ada);
      assert.equal(refused.status, 400, after);
      assert.deepEqual(refused.body, {
        error: "bad-request",
        message: "That isn't a point to wait past.",
      });
    }
    const changes = new EventEmitter();
    let queries = 0;
    base = await serve({
      changes,
      db: {
        ...db,
        query: <R extends Row>(text: string, params?: unknown[]) => {
          queries++;
          return db.query<R>(text, params);
        },
      },
    });
    const giveUp = new AbortController();
    const waiting = call(`/games?after=${await versionOf(ada)}`, ada, {
      signal: giveUp.signal,
    }).catch((error: Error) => error.name);
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(changes.listenerCount(ada.id), 1, "listening while it waits");
    const asked = queries;
    giveUp.abort();
    assert.equal(await waiting, "AbortError");
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(changes.listenerCount(ada.id), 0);
    assert.equal(queries, asked, "nothing looked up for a player who's gone");
    // Past it already: answered, and nothing left listening.
    await start(ada, { opponent: "Bob-the-Brave", team: "humans" });
    assert.equal((await call("/games?after=0", ada)).status, 200);
    assert.equal(changes.listenerCount(ada.id), 0);
  });

  describe("a game left open, waiting (the database's hours)", () => {
    /** `db`, counting what's asked of it, and failing whatever `fails` picks out. */
    const counted = (fails: (text: string) => boolean = () => false) => {
      const seen = { queries: 0 };
      const counting: Database = {
        ...db,
        query: async <R extends Row>(text: string, params?: unknown[]) => {
          seen.queries++;
          if (fails(text)) throw new Error("The database went away");
          return db.query<R>(text, params);
        },
      };
      return { seen, db: counting };
    };
    /** A wait past `after` with `token`, as the game sends it. */
    const waitWith = async (token: string, after: number) => {
      const response = await fetch(`${base}/games?after=${after}`, {
        headers: { origin: GAME_SITE, authorization: `Bearer ${token}` },
      });
      const text = await response.text();
      return {
        status: response.status,
        body: text === "" ? undefined : JSON.parse(text),
      };
    };

    it("asks the database nothing, not even about the player's token, once it knows where their games stand - until a change to them is told, which it looks up once", async () => {
      const { seen, db: counting } = counted();
      // A server of its own, top to bottom, so every lookup is counted.
      const own = createProvider(readConfig(testEnv(database.url)), counting);
      base = await serve({ provider: own, db: counting, waitMs: 200 });
      const token = await tokenFor(ada, undefined, own);
      assert.equal((await waitWith(token, 0)).status, 204, "Ada has no games");
      const looked = seen.queries;
      assert.equal((await waitWith(token, 0)).status, 204);
      assert.equal(seen.queries, looked, "the second wait asked nothing");

      // Bob invites her while she waits: told, so looked up.
      const waiting = waitWith(token, 0);
      await new Promise((resolve) => setTimeout(resolve, 50));
      await start(bob, { opponent: "Ada_99", team: "humans" });
      const told = await waiting;
      assert.equal(told.status, 200);
      assert.equal(told.body.games.length, 1);
      // Waiting on from there: looked up once, then nothing again.
      assert.equal((await waitWith(token, told.body.version)).status, 204);
      const again = seen.queries;
      assert.equal((await waitWith(token, told.body.version)).status, 204);
      assert.equal(seen.queries, again);

      // Between her waits, Bob invites her again: her next wait looks, and
      // answers at once.
      await start(bob, { opponent: "Ada_99", team: "orcs" });
      // Told once its answer's sent: let the telling finish first.
      await new Promise((resolve) => setTimeout(resolve, 100));
      const between = await waitWith(token, told.body.version);
      assert.equal(between.status, 200, "looked, not left to time out");
      assert.equal(between.body.games.length, 2);
    });

    it("doesn't take where the games stood for where they stand when a change is told while it looks: a wait from before the change still answers at once", async () => {
      let racing = true;
      base = await serve({
        waitMs: 3000,
        db: {
          ...db,
          query: async <R extends Row>(text: string, params?: unknown[]) => {
            const result = await db.query<R>(text, params);
            // Just after Ada's wait has seen where her games stand, Bob
            // invites her.
            if (racing && /max\(g\.change\)/.test(text)) {
              racing = false;
              await start(bob, { opponent: "Ada_99", team: "humans" });
            }
            return result;
          },
        },
      });
      const token = await tokenFor(ada);
      assert.equal((await waitWith(token, 0)).status, 200);
      const started = Date.now();
      const behind = await waitWith(token, 0);
      assert.equal(behind.status, 200);
      assert.ok(Date.now() - started < 1000, "at once");
    });

    it("forgets where everyone's games stood if a change's players can't be looked up, so their next waits look again", async () => {
      const changes = new EventEmitter();
      base = await serve({ changes, waitMs: 200 });
      const { body } = await start(ada, {
        opponent: "Bob-the-Brave",
        team: "humans",
      });
      await db.query(
        "UPDATE games SET created_at = now() - interval '8 days' WHERE id = $1",
        [body.game.id],
      );
      const token = await tokenFor(ada);
      const before = await versionOf(ada);
      assert.equal((await waitWith(token, before)).status, 204);
      // The sweep times the game out, but can't say who's playing it.
      const failed = mock.method(console, "error", () => {});
      const failing = counted((text) => text.includes("SELECT account_id"));
      await startGameSweeps({ db: failing.db, changes })();
      assert.equal(failed.mock.callCount(), 1);
      const after = await waitWith(token, before);
      assert.equal(after.status, 200, "looked again, and it's moved on");
      assert.equal(after.body.games[0].outcome, "timed-out");
    });
  });

  describe("sweeping the games (startGameSweeps)", () => {
    /** Sets game `id` back to having been made `ago` (an interval) before now. */
    const madeAgo = (id: string, ago: string) =>
      db.query(
        "UPDATE games SET created_at = now() - $2::interval WHERE id = $1",
        [id, ago],
      );
    /** Whether game `id` is over. */
    const over = async (id: string) =>
      (
        await db.query<{ is_complete: boolean }>(
          "SELECT is_complete FROM games WHERE id = $1",
          [id],
        )
      ).rows[0]!.is_complete;
    /** Waits until `check` passes, asking every 10ms for up to 2s. */
    const until = async (check: () => boolean | Promise<boolean>) => {
      const deadline = Date.now() + 2000;
      while (!(await check())) {
        if (Date.now() > deadline) throw new Error("Timed out waiting");
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    };
    const pause = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms));
    /**
     * The database, counting the sweeps that reach it (by their time-out),
     * each held up by `onSweep` - given which sweep it is, from 1 - before
     * it goes ahead, or failed if that fails.
     */
    const watched = (onSweep: (sweep: number) => Promise<void>) => {
      const seen = { sweeps: 0 };
      const watching: Database = {
        ...db,
        query: async <R extends Row>(text: string, params?: unknown[]) => {
          if (text.includes("outcome = 'timed-out'")) {
            await onSweep(++seen.sweeps);
          }
          return db.query<R>(text, params);
        },
      };
      return { seen, db: watching };
    };

    it("sweeps at once, telling both players of each game it times out: their waits answer as soon as it's done, with the game over - and then every 6 hours", async () => {
      const changes = new EventEmitter();
      base = await serve({ changes, waitMs: 3000 });
      const { body } = await start(ada, {
        opponent: "Bob-the-Brave",
        team: "humans",
      });
      await madeAgo(body.game.id, "8 days");
      const waits = [ada, bob].map(async (who) =>
        call(`/games?after=${await versionOf(who)}`, who),
      );
      await pause(50);
      const swept = Date.now();
      const stop = startGameSweeps({ db, changes });
      try {
        const answered = await Promise.all(waits);
        assert.ok(Date.now() - swept < 1000, "as soon as it's swept");
        answered.forEach((one, you) => {
          assert.equal(one.status, 200);
          const game = one.body.games.find(
            (game: { id: string }) => game.id === body.game.id,
          );
          assert.deepEqual(
            [game.complete, game.outcome, game.winner, game.you],
            // An invitation never answered: no turn, so no winner.
            [true, "timed-out", null, you],
          );
        });
      } finally {
        await stop();
      }
      assert.equal(SWEEP_EVERY_MS, 6 * 60 * 60 * 1000);
    });

    it("sweeps again every so often, one sweep at a time: the next waits for the one still going", async () => {
      let release!: () => void;
      const held = new Promise<void>((resolve) => (release = resolve));
      const { seen, db: slow } = watched((sweep) =>
        sweep === 1 ? held : Promise.resolve(),
      );
      const stop = startGameSweeps({
        db: slow,
        changes: new EventEmitter(),
        everyMs: 40,
      });
      try {
        await pause(150);
        assert.equal(seen.sweeps, 1, "none alongside the one held up");
        release();
        await until(() => seen.sweeps >= 4);
      } finally {
        await stop();
      }
    });

    it("logs a sweep that fails, and the next goes ahead", async () => {
      const logged = mock.method(console, "error", () => {});
      const failure = new Error("The database went away");
      const { db: failing } = watched((sweep) =>
        sweep === 1 ? Promise.reject(failure) : Promise.resolve(),
      );
      const { body } = await start(ada, {
        opponent: "Bob-the-Brave",
        team: "humans",
      });
      await madeAgo(body.game.id, "8 days");
      const stop = startGameSweeps({
        db: failing,
        changes: new EventEmitter(),
        everyMs: 40,
      });
      try {
        await until(() => over(body.game.id));
      } finally {
        await stop();
      }
      assert.deepEqual(
        logged.mock.calls.map((call) => call.arguments),
        [["Games sweep failed:", failure]],
      );
    });

    it("stops: once the sweep still going is done - the database can be closed after - and then no more", async () => {
      let release!: () => void;
      const held = new Promise<void>((resolve) => (release = resolve));
      const { seen, db: slow } = watched(() => held);
      const stop = startGameSweeps({
        db: slow,
        changes: new EventEmitter(),
        everyMs: 40,
      });
      await until(() => seen.sweeps === 1);
      let stopped = false;
      const stopping = stop().then(() => (stopped = true));
      await pause(100);
      assert.equal(stopped, false, "not while it's still sweeping");
      release();
      await stopping;
      const swept = seen.sweeps;
      await pause(150);
      assert.equal(seen.sweeps, swept, "none after");
    });

    it("keeps nothing going by itself: a process done with everything else ends, sweeps and all", async () => {
      const script = `
        import { EventEmitter } from "node:events";
        import { startGameSweeps } from ${JSON.stringify(
          new URL("../games-api.js", import.meta.url).href,
        )};
        const none = async () => ({ rows: [] });
        startGameSweeps({
          db: { query: none, transaction: (work) => work({ query: none }) },
          changes: new EventEmitter(),
        });`;
      const child = spawn(
        process.execPath,
        ["--input-type=module", "--eval", script],
        { stdio: "ignore" },
      );
      const kill = setTimeout(() => child.kill(), 10_000);
      const [code] = await once(child, "exit");
      clearTimeout(kill);
      assert.equal(code, 0, "it ended by itself");
    });
  });

  it("a wait answered by a change leaves no timer running", async () => {
    base = await serve();
    const timers = () =>
      process.getActiveResourcesInfo().filter((kind) => kind === "Timeout")
        .length;
    const idle = timers();
    const waiting = call(`/games?after=${await versionOf(bob)}`, bob);
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(timers(), idle + 1, "its timer while it waits");
    await start(ada, { opponent: "Bob-the-Brave", team: "humans" });
    assert.equal((await waiting).status, 200);
    assert.equal(timers(), idle, "stopped once it's answered");
  });

  it("looks up where the player's games stand before the games themselves: a change landing between the two is in the games, and past the version, so asking again answers at once", async () => {
    const { id } = await acceptedByBob();
    // Just before the second of the two lookups, Bob's game moves on.
    let lookups = 0;
    base = await serve({
      db: {
        ...db,
        query: async <R extends Row>(text: string, params?: unknown[]) => {
          if (/max\(g\.change\)|me\.seat AS you/.test(text)) {
            if (++lookups === 2) {
              await db.query(
                `UPDATE games SET turn_count = turn_count + 1,
                   change = nextval('game_changes') WHERE id = $1`,
                [id],
              );
            }
          }
          return db.query<R>(text, params);
        },
      },
    });
    const { body } = await call("/games", ada);
    assert.equal(body.games[0].turnCount, 1, "the change is in the games");
    const again = await call(`/games?after=${body.version}`, ada);
    assert.equal(again.status, 200, "and past the version");
    assert.ok(again.body.version > body.version);
  });

  it("takes a turn: the rack topped back up, the board kept for both players, and the other player's turn", async () => {
    const { id, rack } = await acceptedByBob();
    // Bob played his first tile and put his second back through the door.
    const board = { units: [...CRYSTALS, { id: 7, ...unit(1, "axe", 1, 2) }] };
    const actions = [
      { kind: "deploy", slot: 0, tile: rack[0], at: [1, 2] },
      { kind: "swap", slot: 1 },
    ];
    const sent = await sendTurn(id, bob, {
      rack: [null, null, rack[2]],
      returned: [rack[1]],
      board,
      actions,
    });
    assert.equal(sent.status, 200);
    assert.equal(sent.headers.get("cache-control"), "no-store");
    assert.equal(sent.body.game.turn, 0);
    assert.equal(sent.body.game.turnCount, 1);
    assert.equal(sent.body.tiles.rack.length, 3);
    assert.equal(sent.body.tiles.rack[2], rack[2]);
    assert.ok(!sent.body.tiles.rack.includes(null));
    // His rack and deck now hold every tile of his team's but the one he
    // played: the one he put back is in there to be drawn again.
    const left = [...DATA.decks.get("orcs")!];
    left.splice(left.indexOf(rack[0]!), 1);
    assert.deepEqual(
      [...sent.body.tiles.rack, ...sent.body.tiles.deck].sort(),
      left.sort(),
    );
    // With what he did, from the fresh board (the game's first turn).
    const adas = await call(`/games/${id}`, ada);
    assert.deepEqual(adas.body.board, { seat: 1, board, start: null, actions });
    assert.equal(adas.body.game.turn, 0);
    // His turn is over.
    const again = await sendTurn(id, bob, {
      rack: [null, null, null],
      returned: [],
      board,
      actions: [],
    });
    assert.equal(again.status, 409);
    assert.deepEqual(again.body, {
      error: "not-your-turn",
      message: "It isn't your turn in that game.",
    });
  });

  it("refuses a turn that isn't one, tiles not in the rack, and a game not theirs", async () => {
    const { id, rack } = await acceptedByBob();
    const good = {
      rack: [null, null, null],
      returned: [],
      board: { units: CRYSTALS },
      actions: [{ kind: "swap", slot: 0 }],
    };
    const crystal = CRYSTALS[0]!;
    for (const turn of [
      "{",
      "null",
      {},
      { ...good, rack: [null, null] },
      { ...good, rack: "abc" },
      { ...good, rack: [null, null, 5] },
      { ...good, rack: [null, null, ""] },
      { ...good, rack: [null, null, "x".repeat(65)] },
      { ...good, returned: "axe" },
      { ...good, returned: [7] },
      { ...good, board: null },
      { ...good, board: [] },
      { ...good, board: "board" },
      // Its units, each a seat's and a type's, with its HP and whether
      // it's knocked out.
      { ...good, board: {} },
      { ...good, board: { units: {} } },
      { ...good, board: { units: [null] } },
      { ...good, board: { units: [[]] } },
      { ...good, board: { units: [{ ...crystal, player: 2 }] } },
      { ...good, board: { units: [{ ...crystal, player: "0" }] } },
      { ...good, board: { units: [{ ...crystal, typeName: "" }] } },
      { ...good, board: { units: [{ ...crystal, typeName: "x".repeat(65) }] } },
      { ...good, board: { units: [{ ...crystal, hp: "200" }] } },
      { ...good, board: { units: [{ ...crystal, hp: null }] } },
      { ...good, board: { units: [{ ...crystal, hp: undefined }] } },
      { ...good, board: { units: [{ ...crystal, knockedOut: 0 }] } },
      { ...good, actions: undefined },
      { ...good, actions: {} },
      { ...good, actions: [null] },
      { ...good, actions: [[]] },
      { ...good, actions: ["swap"] },
    ]) {
      const refused = await sendTurn(id, bob, turn);
      assert.equal(refused.status, 400, JSON.stringify(turn));
      assert.equal(refused.body.error, "bad-request");
    }
    const notHis = await sendTurn(id, bob, { ...good, returned: ["knight"] });
    assert.equal(notHis.status, 409);
    assert.deepEqual(notHis.body, {
      error: "not-your-tiles",
      message: "Those tiles weren't in your rack to put back.",
    });
    const cys = await sendTurn(id, cy, good);
    assert.equal(cys.status, 404);
    assert.equal(cys.body.error, "no-such-game");
    // A tile name right at the limit is still one.
    const longest = await sendTurn(id, bob, {
      ...good,
      rack: [null, null, "x".repeat(64)],
    });
    assert.equal(longest.status, 200);
    assert.equal(rack.length, 3);
  });

  it("a turn that wins the game ends it, won by the player, as the server works it out from the board and the tiles it keeps - and both players hear of it", async () => {
    const { id, rack } = await acceptedByBob();
    const adas = call(`/games?after=${await versionOf(ada)}`, ada);
    await new Promise((resolve) => setTimeout(resolve, 50));
    // Ada's crystal gone.
    const sent = await sendTurn(id, bob, {
      rack,
      returned: [],
      board: { units: [CRYSTALS[1]!, unit(1, "axe", 2, 0)] },
      actions: [],
    });
    assert.equal(sent.status, 200);
    assert.deepEqual(
      [sent.body.game.complete, sent.body.game.outcome, sent.body.game.winner],
      [true, "won", 1],
    );
    const told = (await adas).body.games.find((game: any) => game.id === id);
    assert.deepEqual(
      [told.complete, told.outcome, told.winner],
      [true, "won", 1],
    );
    // Over: no more turns.
    const again = await sendTurn(id, ada, nothing([null, null, null]));
    assert.equal(again.status, 409);
    // A turn whose board says it won, but doesn't, wins nothing.
    const other = await acceptedByBob();
    const claimed = await sendTurn(other.id, bob, {
      ...nothing(other.rack),
      board: { units: CRYSTALS, gameOver: "victory", winner: 1 },
    });
    assert.equal(claimed.body.game.complete, false);
    assert.equal(claimed.body.game.winner, null);
  });

  it("leaves the loser of a winning turn to see how it ended, till they say they've seen it (204), their lists hearing at once; not in someone else's game, nor for no one signed in", async () => {
    const { id, rack } = await acceptedByBob();
    const sent = await sendTurn(id, bob, {
      rack,
      returned: [],
      board: { units: [CRYSTALS[1]!, unit(1, "axe", 2, 0)] },
      actions: [],
    });
    assert.equal(sent.body.game.notify, false, "Bob sent it");
    const notify = async (account: Account) =>
      (await call("/games", account)).body.games[0].notify;
    assert.equal(await notify(ada), true);
    assert.equal((await call(`/games/${id}`, ada)).body.game.notify, true);

    const seen = (account: Account | null, gameId = id) =>
      call(`/games/${gameId}/seen`, account, { method: "POST" });
    assert.equal((await seen(null)).status, 401);
    const cys = await seen(cy);
    assert.equal(cys.status, 404);
    assert.equal(cys.body.error, "no-such-game");
    assert.equal((await seen(ada, "no-such-game")).status, 404);
    assert.equal(await notify(ada), true);

    const heard = call(`/games?after=${await versionOf(ada)}`, ada);
    await new Promise((resolve) => setTimeout(resolve, 50));
    const asked = Date.now();
    const done = await seen(ada);
    assert.equal(done.status, 204);
    assert.equal(done.body, undefined);
    assert.equal(done.headers.get("cache-control"), "no-store");
    assert.equal(done.headers.get("access-control-allow-origin"), GAME_SITE);
    assert.equal((await heard).body.games[0].notify, false);
    assert.ok(Date.now() - asked < 1000, "as soon as it's seen");
    assert.equal((await seen(ada)).status, 204, "as often as they like");
  });

  it("resigns a game for the player asking, the other's lists hearing at once that they've won; not one that's over, someone else's, nor for no one signed in", async () => {
    const { id } = await acceptedByBob();
    const resign = (account: Account | null, gameId = id) =>
      call(`/games/${gameId}/resign`, account, { method: "POST" });
    assert.equal((await resign(null)).status, 401);
    for (const refused of [await resign(cy), await resign(ada, "no-game")]) {
      assert.equal(refused.status, 404);
      assert.equal(refused.body.error, "no-such-game");
    }
    const heard = call(`/games?after=${await versionOf(bob)}`, bob);
    await new Promise((resolve) => setTimeout(resolve, 50));
    const asked = Date.now();
    const resigned = await resign(ada);
    assert.equal(resigned.status, 200);
    const { outcome, winner, complete, you } = resigned.body.game;
    assert.deepEqual(
      [outcome, winner, complete, you],
      ["resigned", 1, true, 0],
    );
    const bobs = (await heard).body.games[0];
    assert.ok(Date.now() - asked < 1000, "as soon as it's resigned");
    assert.deepEqual(
      [bobs.outcome, bobs.winner, bobs.notify],
      ["resigned", 1, true],
    );
    const late = await resign(bob);
    assert.equal(late.status, 409);
    assert.equal(late.body.error, "not-going");
  });

  it("takes a turn's body up to its own, larger limit", async () => {
    const { id } = await acceptedByBob();
    // Past a new game's 16 KB, well within a turn's 512.
    const big = { units: CRYSTALS, padding: "x".repeat(MAX_BODY_BYTES * 2) };
    const taken = await sendTurn(id, bob, {
      rack: [null, null, null],
      returned: [],
      board: big,
      actions: [],
    });
    assert.equal(taken.status, 200);
    const { id: other } = await acceptedByBob();
    const tooBig = await sendTurn(other, bob, {
      rack: [null, null, null],
      returned: [],
      board: { units: CRYSTALS, padding: "x".repeat(MAX_TURN_BYTES) },
      actions: [],
    });
    assert.equal(tooBig.status, 413);
    assert.equal(tooBig.body.error, "too-large");
  });

  it("looks a player up by nickname, whatever its case, answering with how they spell it", async () => {
    const found = await call("/players/bob-THE-brave", ada);
    assert.equal(found.status, 200);
    assert.equal(found.headers.get("access-control-allow-origin"), GAME_SITE);
    assert.deepEqual(found.body, { player: { nickname: "Bob-the-Brave" } });
    // An escaped name is read unescaped.
    assert.deepEqual((await call("/players/%43yrano", ada)).body, {
      player: { nickname: "Cyrano" },
    });
  });

  it("refuses to look up a nickname no one has, or the player's own, as the original's Create Game did", async () => {
    const nobody = await call("/players/Nobody", ada);
    assert.equal(nobody.status, 404);
    assert.deepEqual(nobody.body, {
      error: "no-such-player",
      message: "Invalid player name.",
    });
    const yourself = await call("/players/ada_99", ada);
    assert.equal(yourself.status, 409);
    assert.deepEqual(yourself.body, {
      error: "yourself",
      message: "You can't start a game with yourself.",
    });
  });

  it("looks no one up for someone not signed in, and only answers GET there", async () => {
    const response = await call("/players/Bob-the-Brave", null);
    assert.equal(response.status, 401);
    assert.equal(response.body.error, "not-signed-in");
    const posted = await call("/players/Bob-the-Brave", ada, {
      method: "POST",
    });
    assert.equal(posted.status, 405);
    assert.equal(posted.headers.get("allow"), "GET");
    const asked = await fetch(`${base}/players/Bob-the-Brave`, {
      method: "OPTIONS",
      headers: { origin: GAME_SITE },
    });
    assert.equal(asked.headers.get("access-control-allow-methods"), "GET");
  });

  /** Sets `account`'s colours to `body` (a string sent as it is). */
  const putColors = (account: Account | null, body: unknown) =>
    call("/colors", account, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });

  it("keeps each player's uniform colours: none picked to start with, then whatever they set, each side from its own PlayerColors.xml palette - null back to its first", async () => {
    const fresh = await call("/colors", ada);
    assert.equal(fresh.status, 200);
    assert.equal(fresh.headers.get("access-control-allow-origin"), GAME_SITE);
    assert.deepEqual(fresh.body, { colors: { home: null, away: null } });

    const set = await putColors(ada, { home: "Cyan", away: "Green" });
    assert.equal(set.status, 200);
    assert.deepEqual(set.body, { colors: { home: "Cyan", away: "Green" } });
    assert.deepEqual((await call("/colors", ada)).body, {
      colors: { home: "Cyan", away: "Green" },
    });
    // Only theirs.
    assert.deepEqual((await call("/colors", bob)).body, {
      colors: { home: null, away: null },
    });

    await putColors(ada, { home: null, away: "Green" });
    assert.deepEqual((await call("/colors", ada)).body, {
      colors: { home: null, away: "Green" },
    });
    // Kept in player_customization: a row for Ada, made by her first pick
    // and changed by the next - and none for Bob, who's picked nothing.
    const { rows } = await db.query(
      "SELECT account_id, home_color, away_color FROM player_customization",
    );
    assert.deepEqual(rows, [
      { account_id: ada.id, home_color: null, away_color: "Green" },
    ]);
  });

  it("refuses colours that aren't a home one and an away one - one from the other side's palette, none by that name, one left out - changing nothing", async () => {
    await putColors(ada, { home: "Cyan", away: "Green" });
    for (const body of [
      { home: "Red", away: "Green" },
      { home: "Cyan", away: "Blue" },
      { home: "Gold", away: "Green" },
      { home: "Cyan" },
      { home: 1, away: "Green" },
      null,
    ]) {
      const refused = await putColors(ada, body);
      assert.equal(refused.status, 400, JSON.stringify(body));
      assert.deepEqual(refused.body, {
        error: "no-such-color",
        message: "Those aren't a home colour and an away colour to wear.",
      });
    }
    const garbled = await putColors(ada, "{not json");
    assert.equal(garbled.status, 400);
    assert.equal(garbled.body.error, "bad-request");
    assert.deepEqual((await call("/colors", ada)).body, {
      colors: { home: "Cyan", away: "Green" },
    });
  });

  it("keeps no one's colours who isn't signed in, and lets the game's site ask first", async () => {
    assert.equal((await call("/colors", null)).status, 401);
    const refused = await putColors(null, { home: "Cyan", away: "Green" });
    assert.equal(refused.status, 401);
    assert.equal(refused.body.error, "not-signed-in");
    const asked = await fetch(`${base}/colors`, {
      method: "OPTIONS",
      headers: { origin: GAME_SITE },
    });
    assert.equal(asked.status, 204);
    assert.equal(asked.headers.get("access-control-allow-methods"), "GET, PUT");
    assert.equal(asked.headers.get("access-control-allow-origin"), GAME_SITE);
  });

  it("tells anyone signed in another player's colours, by their nickname whatever its case - for a new game's team picker - but no one's who doesn't exist", async () => {
    await putColors(bob, { home: "Cyan", away: "Green" });
    const found = await call("/players/bob-THE-brave/colors", ada);
    assert.equal(found.status, 200);
    assert.equal(found.headers.get("access-control-allow-origin"), GAME_SITE);
    assert.deepEqual(found.body, { colors: { home: "Cyan", away: "Green" } });
    // None picked yet.
    assert.deepEqual((await call("/players/Ada_99/colors", bob)).body, {
      colors: { home: null, away: null },
    });
    const nobody = await call("/players/Nobody/colors", ada);
    assert.equal(nobody.status, 404);
    assert.deepEqual(nobody.body, {
      error: "no-such-player",
      message: "Invalid player name.",
    });
    assert.equal(
      (await call("/players/Bob-the-Brave/colors", null)).status,
      401,
    );
    const asked = await fetch(`${base}/players/Bob-the-Brave/colors`, {
      method: "OPTIONS",
      headers: { origin: GAME_SITE },
    });
    assert.equal(asked.status, 204);
    assert.equal(asked.headers.get("access-control-allow-methods"), "GET");
  });

  it("a game's players each wear their own colour: seat 0 their home pick, seat 1 their away pick, as they have them now", async () => {
    const { body } = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "humans",
    });
    await putColors(ada, { home: "Cyan", away: "Green" });
    await putColors(bob, { home: "Cyan", away: "Green" });
    const colorsIn = async (account: Account) =>
      (await call(`/games/${body.game.id}`, account)).body.game.players.map(
        (p: { seat: number; color: string | null }) => [p.seat, p.color],
      );
    // Ada made the game: home. Bob was invited: away.
    const both = [
      [0, "Cyan"],
      [1, "Green"],
    ];
    assert.deepEqual(await colorsIn(ada), both);
    assert.deepEqual(await colorsIn(bob), both);
    // In the list too.
    const listed = await call("/games", bob);
    assert.deepEqual(
      listed.body.games[0].players.map(
        (p: { color: string | null }) => p.color,
      ),
      ["Cyan", "Green"],
    );
    // Changed mid-game, it shows at once.
    await putColors(bob, { home: "Cyan", away: null });
    assert.deepEqual(await colorsIn(ada), [
      [0, "Cyan"],
      [1, null],
    ]);
  });

  /** Sets `account`'s avatar with `body`. */
  const putAvatar = (account: Account | null, body: unknown) =>
    call("/avatar", account, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  it("keeps each player's avatar: none picked to start with, then whichever of AvatarPacks.xml's they set - null back to the first - apart from their colours", async () => {
    const fresh = await call("/avatar", ada);
    assert.equal(fresh.status, 200);
    assert.equal(fresh.headers.get("access-control-allow-origin"), GAME_SITE);
    assert.deepEqual(fresh.body, { avatar: null });

    const set = await putAvatar(ada, { avatar: "Priestess_v1.jpg" });
    assert.equal(set.status, 200);
    assert.deepEqual(set.body, { avatar: "Priestess_v1.jpg" });
    assert.deepEqual((await call("/avatar", ada)).body, {
      avatar: "Priestess_v1.jpg",
    });
    // Only theirs.
    assert.deepEqual((await call("/avatar", bob)).body, { avatar: null });

    // Picking colours leaves it alone, and it leaves them.
    await putColors(ada, { home: "Cyan", away: null });
    assert.deepEqual((await call("/avatar", ada)).body, {
      avatar: "Priestess_v1.jpg",
    });
    await putAvatar(ada, { avatar: "Knight_v0.jpg" });
    assert.deepEqual((await call("/colors", ada)).body, {
      colors: { home: "Cyan", away: null },
    });
    await putAvatar(ada, { avatar: null });
    assert.deepEqual((await call("/avatar", ada)).body, { avatar: null });
  });

  it("refuses an avatar that isn't one of AvatarPacks.xml's, changing nothing", async () => {
    await putAvatar(ada, { avatar: "Priestess_v1.jpg" });
    for (const body of [
      { avatar: "Knight_v2.jpg" },
      { avatar: "../secret" },
      { avatar: 1 },
      {},
      null,
    ]) {
      const refused = await putAvatar(ada, body);
      assert.equal(refused.status, 400, JSON.stringify(body));
      assert.deepEqual(refused.body, {
        error: "no-such-avatar",
        message: "That isn't an avatar to pick.",
      });
    }
    assert.deepEqual((await call("/avatar", ada)).body, {
      avatar: "Priestess_v1.jpg",
    });
  });

  it("tells anyone signed in another player's avatar, by their nickname whatever its case - but no one's who doesn't exist, and nothing to anyone signed out", async () => {
    await putAvatar(bob, { avatar: "Priestess_v1.jpg" });
    const found = await call("/players/bob-THE-brave/avatar", ada);
    assert.equal(found.status, 200);
    assert.deepEqual(found.body, { avatar: "Priestess_v1.jpg" });
    const nobody = await call("/players/Nobody/avatar", ada);
    assert.equal(nobody.status, 404);
    assert.deepEqual(nobody.body, {
      error: "no-such-player",
      message: "Invalid player name.",
    });
    for (const path of ["/avatar", "/players/Bob-the-Brave/avatar"]) {
      assert.equal((await call(path, null)).status, 401, path);
    }
    const refused = await putAvatar(null, { avatar: "Knight_v0.jpg" });
    assert.equal(refused.status, 401);
  });

  it("a game's players each have their own avatar, as they have it now, in the game and in the list", async () => {
    const { body } = await start(ada, {
      opponent: "Bob-the-Brave",
      team: "humans",
    });
    await putAvatar(bob, { avatar: "Priestess_v1.jpg" });
    const avatarsOf = (game: { players: { avatar: string | null }[] }) =>
      game.players.map(({ avatar }) => avatar);
    const opened = await call(`/games/${body.game.id}`, ada);
    assert.deepEqual(avatarsOf(opened.body.game), [null, "Priestess_v1.jpg"]);
    const listed = await call("/games", ada);
    assert.deepEqual(avatarsOf(listed.body.games[0]), [
      null,
      "Priestess_v1.jpg",
    ]);
  });

  it("finds nothing at a players address that names no one", async () => {
    for (const path of [
      "/players/",
      "/players/a/b",
      "/players/%E0%A4%A",
      "/players/a/colors/b",
      "/players/%E0%A4%A/colors",
      "/players/a/avatar/b",
      "/players/%E0%A4%A/avatar",
      "/players/a/taunts",
    ]) {
      const response = await call(path, ada);
      assert.equal(response.status, 404, path);
      assert.equal(response.body.error, "not-found", path);
    }
  });

  it("says when something goes wrong on the server, and logs it", async () => {
    const failure = new Error("the database went away");
    const logged = mock.method(console, "error", () => {});
    const broken = await serve({
      provider: {
        AccessToken: {
          find: async () => {
            throw failure;
          },
        },
      } as unknown as Provider,
    });
    const response = await fetch(`${broken}/games`, {
      headers: { authorization: "Bearer anything" },
    });
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
      error: "server-error",
      message: "Something went wrong on the server.",
    });
    assert.deepEqual(logged.mock.calls[0].arguments, [
      "Games request failed:",
      failure,
    ]);
  });

  it("only logs something going wrong in telling the players, which comes after the answer: nothing more is sent, nothing escapes, and the server stays up", async () => {
    const failure = new Error("the database went away");
    let failing = true;
    base = await serve({
      db: {
        ...db,
        query: async <R extends Row>(text: string, params?: unknown[]) => {
          if (failing && text.includes("SELECT account_id")) throw failure;
          return db.query<R>(text, params);
        },
      },
    });
    const logged = mock.method(console, "error", () => {});
    // What would otherwise take the whole server down.
    const escaped: unknown[] = [];
    const escape = (reason: unknown) => escaped.push(reason);
    process.on("unhandledRejection", escape);
    try {
      const { status } = await start(ada, {
        opponent: "Bob-the-Brave",
        team: "humans",
      });
      assert.equal(status, 201, "answered before the telling");
      const deadline = Date.now() + 2000;
      while (logged.mock.callCount() === 0 && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
      assert.deepEqual(
        logged.mock.calls.map((call) => call.arguments),
        [["Games request failed:", failure]],
      );
      assert.deepEqual(escaped, []);
      failing = false;
      assert.equal((await call("/games", ada)).status, 200, "still up");
    } finally {
      process.off("unhandledRejection", escape);
    }
  });

  it("deals a new game's rack, the accepting player's and a matched player's, with the randomness given, from each one's team's deck", async () => {
    // Each draw takes the first of the tiles it may.
    const firstBase = await serve({ random: () => 0 });
    let id = "";
    const dealt = async (team: string) => {
      const response = await fetch(`${firstBase}/games`, {
        method: "POST",
        headers: { authorization: `Bearer ${await tokenFor(ada)}` },
        body: JSON.stringify({ opponent: "Bob-the-Brave", team }),
      });
      ({
        game: { id },
      } = (await response.json()) as { game: { id: string } });
      const one = await fetch(`${firstBase}/games/${id}`, {
        headers: { authorization: `Bearer ${await tokenFor(ada)}` },
      });
      return ((await one.json()) as { tiles: unknown }).tiles;
    };
    // The first two units, then the first tile of all; then the rack's
    // shuffle, which with randomness of 0 moves the first slot's tile to
    // the end.
    assert.deepEqual(await dealt("orcs"), {
      rack: ["witch", "potion", "axe"],
      deck: ["potion", "potion", "potion"],
    });
    assert.deepEqual(await dealt("humans"), {
      rack: ["archer", "potion", "knight"],
      deck: ["sword", "potion", "armor"],
    });
    const accepted = await fetch(`${firstBase}/games/${id}/accept`, {
      method: "POST",
      headers: { authorization: `Bearer ${await tokenFor(bob)}` },
      body: JSON.stringify({ team: "orcs" }),
    });
    assert.equal(accepted.status, 200);
    const bobs = await fetch(`${firstBase}/games/${id}`, {
      headers: { authorization: `Bearer ${await tokenFor(bob)}` },
    });
    assert.deepEqual(((await bobs.json()) as { tiles: unknown }).tiles, {
      rack: ["witch", "potion", "axe"],
      deck: ["potion", "potion", "potion"],
    });
    const queued = await fetch(`${firstBase}/matchmaking`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${await tokenFor(ada)}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ team: "orcs" }),
    });
    assert.equal(queued.status, 201);
    const { game } = (await queued.json()) as { game: { id: string } };
    const waiting = await fetch(`${firstBase}/games/${game.id}`, {
      headers: { authorization: `Bearer ${await tokenFor(ada)}` },
    });
    assert.deepEqual(((await waiting.json()) as { tiles: unknown }).tiles, {
      rack: ["witch", "potion", "axe"],
      deck: ["potion", "potion", "potion"],
    });
  });

  it("deals at random by default: the same deck comes out in different orders", async () => {
    const racks = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const { body } = await start(ada, {
        opponent: "Bob-the-Brave",
        team: "humans",
      });
      const one = await call(`/games/${body.game.id}`, ada);
      assert.equal(one.body.tiles.rack.length, 3);
      for (const tile of one.body.tiles.rack) {
        assert.ok(DATA.decks.get("humans")!.includes(tile));
      }
      racks.add(JSON.stringify(one.body.tiles.rack));
    }
    assert.ok(racks.size > 1);
  });

  it("picks boards at random by default, from 0 to one less than the count", async () => {
    const seen = new Set<number>();
    const randomBase = await serve({
      pickBoard: undefined,
      data: { ...DATA, boards: 2 },
    });
    for (let i = 0; i < 40; i++) {
      const response = await fetch(`${randomBase}/games`, {
        method: "POST",
        headers: { authorization: `Bearer ${await tokenFor(ada)}` },
        body: JSON.stringify({ opponent: "Bob-the-Brave", team: "humans" }),
      });
      const { game } = (await response.json()) as { game: { board: number } };
      seen.add(game.board);
    }
    assert.deepEqual([...seen].sort(), [0, 1]);
  });
});

describe("isApiRequest", () => {
  it("is /games, /matchmaking, and what's under /games/ and /players/, with or without a query", () => {
    for (const url of [
      "/games",
      "/games?x=1",
      "/games/",
      "/games/abc",
      "/games/a/b",
      "/matchmaking",
      "/matchmaking?x=1",
      "/players/",
      "/players/Ada_99",
      "/players/Ada_99?x=1",
      "/colors",
      "/colors?x=1",
      "/avatar",
      "/avatar?x=1",
    ]) {
      assert.equal(isApiRequest(url), true, url);
    }
    for (const url of [
      "/gamesx",
      "/game",
      "/matchmaking/",
      "/matchmakingx",
      "/players",
      "/playersx/Ada",
      "/colors/",
      "/colors/home",
      "/avatar/",
      "/avatars",
      "/",
      "/me",
      "/interaction/games",
      "/art/games",
    ]) {
      assert.equal(isApiRequest(url), false, url);
    }
  });
});
