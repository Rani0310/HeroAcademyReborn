import { test, afterEach } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";

import { rememberTokens, RENEW_EARLY_MS } from "../account.js";
import {
  acceptOnlineGame,
  cancelOnlineGame,
  activeGamesWith,
  declineOnlineGame,
  FAILED_TO_CONNECT,
  fetchColors,
  fetchPlayerColors,
  findRandomOpponent,
  listOnlineGames,
  lookUpPlayer,
  NOT_LOGGED_IN,
  openOnlineGame,
  saveColors,
  waitForGames,
  sendOnlineTurn,
  startOnlineGame,
  type OnlineGame,
  type ServerDeps,
} from "../online.js";
import { TOO_MANY_GAMES_KEY } from "../games.js";
import { loadStrings, lookupString } from "../strings.js";
import { clearStorage, mockFetch } from "./test-utils.js";

const SERVER = "https://api.example.com";
const NOW = 1_700_000_000_000;
const TOKENS = { access: "at-1", refresh: "rt-1", expiresAt: NOW + 3600_000 };

afterEach(() => clearStorage());

/** A stand-in server: each answer in turn, and every request made. */
function server(...answers: (() => Response | Promise<Response>)[]) {
  const requests: { url: string; init: RequestInit }[] = [];
  const deps: ServerDeps = {
    server: SERVER,
    now: () => NOW,
    fetch: (async (url: string, init: RequestInit) => {
      requests.push({ url, init });
      return answers.shift()!();
    }) as typeof fetch,
  };
  return { deps, requests };
}

test("lookUpPlayer: asks the server for the player with the access token, and answers with their own spelling", async () => {
  rememberTokens(TOKENS);
  const { deps, requests } = server(() =>
    Response.json({ player: { nickname: "Bob-the-Brave" } }),
  );
  deepEqual(await lookUpPlayer(deps, "bob-the-brave"), {
    ok: true,
    value: "Bob-the-Brave",
  });
  equal(requests.length, 1);
  equal(requests[0].url, `${SERVER}/players/bob-the-brave`);
  deepEqual(requests[0].init.headers, { authorization: "Bearer at-1" });
});

test("lookUpPlayer: whatever's typed goes in the address escaped", async () => {
  rememberTokens(TOKENS);
  const { deps, requests } = server(() =>
    Response.json(
      { error: "no-such-player", message: "Invalid player name." },
      { status: 404 },
    ),
  );
  await lookUpPlayer(deps, "a b/c?d");
  equal(requests[0].url, `${SERVER}/players/a%20b%2Fc%3Fd`);
});

test("lookUpPlayer: a refusal is the server's own words for it", async () => {
  for (const [status, message] of [
    [404, "Invalid player name."],
    [409, "You can't start a game with yourself."],
  ] as const) {
    rememberTokens(TOKENS);
    const { deps } = server(() =>
      Response.json({ error: "x", message }, { status }),
    );
    deepEqual(await lookUpPlayer(deps, "Someone"), {
      ok: false,
      message,
      signedOut: false,
    });
  }
});

test("lookUpPlayer: not logged in with no tokens, or when the server won't take the token, without asking for the player", async () => {
  const none = server();
  deepEqual(await lookUpPlayer(none.deps, "Bob"), {
    ok: false,
    message: NOT_LOGGED_IN,
    signedOut: true,
  });
  deepEqual(none.requests, []);
  equal(NOT_LOGGED_IN, "Not logged in.");

  rememberTokens(TOKENS);
  // Any 401 means the token's no good, whatever else it says.
  const rejected = server(() =>
    Response.json({ error: "invalid_token" }, { status: 401 }),
  );
  deepEqual(await lookUpPlayer(rejected.deps, "Bob"), {
    ok: false,
    message: NOT_LOGGED_IN,
    signedOut: true,
  });

  // A renewal the server refuses signs the player out too.
  rememberTokens({ ...TOKENS, expiresAt: NOW + RENEW_EARLY_MS });
  const refused = server(() =>
    Response.json({ error: "invalid_grant" }, { status: 400 }),
  );
  deepEqual(await lookUpPlayer(refused.deps, "Bob"), {
    ok: false,
    message: NOT_LOGGED_IN,
    signedOut: true,
  });
  equal(refused.requests.length, 1, "only the renewal");
});

test("lookUpPlayer: an unreachable or failing server is the original's failed-to-connect", async () => {
  equal(
    FAILED_TO_CONNECT,
    "Failed to connect to the server.\nPlease try again later.",
  );
  for (const answer of [
    () => Promise.reject(new TypeError("Failed to fetch")),
    () =>
      Response.json(
        { error: "server-error", message: "boom" },
        { status: 500 },
      ),
    () => new Response("<html>Bad Gateway</html>", { status: 502 }),
    () => new Response("<html>Not Found</html>", { status: 404 }),
    () => Response.json({ error: "x" }, { status: 400 }),
  ]) {
    rememberTokens(TOKENS);
    const { deps } = server(answer);
    deepEqual(await lookUpPlayer(deps, "Bob"), {
      ok: false,
      message: FAILED_TO_CONNECT,
      signedOut: false,
    });
  }

  // So is a renewal that can't get through.
  rememberTokens({ ...TOKENS, expiresAt: NOW });
  const { deps, requests } = server(() =>
    Promise.reject(new TypeError("Failed to fetch")),
  );
  deepEqual(await lookUpPlayer(deps, "Bob"), {
    ok: false,
    message: FAILED_TO_CONNECT,
    signedOut: false,
  });
  equal(requests.length, 1, "only the renewal");
});

const GAME: OnlineGame = {
  id: "g-1",
  board: 4,
  method: "custom",
  createdAt: "2026-11-15T00:00:00.000Z",
  turn: 0,
  turnCount: 0,
  lastTurnAt: null,
  complete: false,
  outcome: null,
  winner: null,
  you: 0,
  players: [
    { seat: 0, nickname: "Ada_99", team: "orcs", color: null },
    { seat: 1, nickname: "Bob-the-Brave", team: null, color: null },
  ],
};

test("listOnlineGames: the player's games, with the access token", async () => {
  rememberTokens(TOKENS);
  const { deps, requests } = server(() => Response.json({ games: [GAME] }));
  deepEqual(await listOnlineGames(deps), { ok: true, value: [GAME] });
  equal(requests[0]!.url, `${SERVER}/games`);
  deepEqual(requests[0]!.init.headers, { authorization: "Bearer at-1" });
  equal(requests[0]!.init.method, undefined);
});

test("openOnlineGame: one game by its id (escaped), with the player's own tiles, with the access token", async () => {
  rememberTokens(TOKENS);
  const tiles = { rack: ["axe", null, "witch"], deck: ["spear"] };
  const { deps, requests } = server(() => Response.json({ game: GAME, tiles }));
  deepEqual(await openOnlineGame(deps, "g 1/2"), {
    ok: true,
    value: { game: GAME, tiles },
  });
  equal(requests[0]!.url, `${SERVER}/games/g%201%2F2`);
  deepEqual(requests[0]!.init.headers, { authorization: "Bearer at-1" });
});

test("openOnlineGame: a game that isn't the player's is the server's own words for it", async () => {
  rememberTokens(TOKENS);
  const { deps } = server(() =>
    Response.json(
      { error: "no-such-game", message: "That game isn't one of yours." },
      { status: 404 },
    ),
  );
  deepEqual(await openOnlineGame(deps, "g-9"), {
    ok: false,
    message: "That game isn't one of yours.",
    signedOut: false,
  });
});

test("waitForGames: the player's games and where they stand once they've moved past a point, giving up on the signal; nothing (204) if the wait ran out", async () => {
  rememberTokens(TOKENS);
  const { deps, requests } = server(
    () => Response.json({ games: [GAME], version: 7 }),
    () => Response.json({ games: [GAME], version: 9 }),
    () => new Response(null, { status: 204 }),
  );
  const signal = new AbortController().signal;
  deepEqual(await waitForGames(deps, 0, signal), {
    ok: true,
    value: { games: [GAME], version: 7 },
  });
  equal(requests[0]!.url, `${SERVER}/games?after=0`);
  equal(requests[0]!.init.signal, signal);
  deepEqual(requests[0]!.init.headers, { authorization: "Bearer at-1" });
  deepEqual(await waitForGames(deps, 7, signal), {
    ok: true,
    value: { games: [GAME], version: 9 },
  });
  equal(requests[1]!.url, `${SERVER}/games?after=7`);
  deepEqual(await waitForGames(deps, 9, signal), { ok: true, value: null });
});

test("acceptOnlineGame: posts the team as JSON to the game's accept address (id escaped), and answers with the game", async () => {
  rememberTokens(TOKENS);
  const { deps, requests } = server(() => Response.json({ game: GAME }));
  deepEqual(await acceptOnlineGame(deps, "g 1", "orcs"), {
    ok: true,
    value: GAME,
  });
  equal(requests[0]!.url, `${SERVER}/games/g%201/accept`);
  equal(requests[0]!.init.method, "POST");
  deepEqual(requests[0]!.init.headers, {
    "content-type": "application/json",
    authorization: "Bearer at-1",
  });
  deepEqual(JSON.parse(requests[0]!.init.body as string), { team: "orcs" });
});

test("declineOnlineGame: posts to the game's decline address (id escaped), and answers with the game; a refusal is the server's words", async () => {
  rememberTokens(TOKENS);
  const declined = { ...GAME, complete: true, outcome: "declined" as const };
  const { deps, requests } = server(
    () => Response.json({ game: declined }),
    () =>
      Response.json(
        {
          error: "not-invited",
          message: "That game isn't an invitation you can answer.",
        },
        { status: 409 },
      ),
  );
  deepEqual(await declineOnlineGame(deps, "g 1"), {
    ok: true,
    value: declined,
  });
  equal(requests[0]!.url, `${SERVER}/games/g%201/decline`);
  equal(requests[0]!.init.method, "POST");
  deepEqual(requests[0]!.init.headers, { authorization: "Bearer at-1" });
  deepEqual(await declineOnlineGame(deps, "g 1"), {
    ok: false,
    message: "That game isn't an invitation you can answer.",
    signedOut: false,
  });
});

test("cancelOnlineGame: posts to the game's cancel address (id escaped), answered with nothing; once someone's joined it, says so in the string table's words, which every language has", async () => {
  const languages = ["de", "en", "es", "fr", "ja", "ko", "ru"];
  const said = new Set<string>();
  for (const language of languages) {
    const table = `HeroAcademySteam/itactics/${language}.lproj/Localizable.strings`;
    const restore = mockFetch({
      [table]: {
        body: readFileSync(
          decodeURIComponent(
            new URL(`../../../${table}`, import.meta.url).pathname,
          ),
          "utf8",
        ),
      },
    });
    await loadStrings(table);
    restore();
    for (const key of [
      "Stop looking for an opponent?",
      "Cancel Game",
      "Keep Waiting",
      "Canceling",
    ]) {
      ok(!lookupString(key).startsWith("["), `${language}: ${key}`);
    }
    rememberTokens(TOKENS);
    const { deps, requests } = server(
      () => new Response(null, { status: 204 }),
      () =>
        Response.json(
          { error: "not-waiting", message: "The server's own words." },
          { status: 409 },
        ),
    );
    deepEqual(await cancelOnlineGame(deps, "g 1"), { ok: true, value: null });
    equal(requests[0]!.url, `${SERVER}/games/g%201/cancel`);
    equal(requests[0]!.init.method, "POST");
    const late = await cancelOnlineGame(deps, "g 1");
    if (late.ok) throw new Error("it was cancelled");
    equal(late.signedOut, false);
    ok(!late.message.startsWith("["), language);
    if (language === "en") {
      equal(
        late.message,
        "Too late to cancel: an opponent has already joined!",
      );
    }
    said.add(late.message);
  }
  equal(said.size, languages.length);
});

test("sendOnlineTurn: posts the turn as JSON to the game's turn address (id escaped), and answers with the game and the rack topped back up", async () => {
  rememberTokens(TOKENS);
  const tiles = { rack: ["axe", "witch"], deck: ["spear"] };
  const { deps, requests } = server(() =>
    Response.json({ game: { ...GAME, turn: 1 }, tiles }),
  );
  const turn = {
    rack: ["axe", null],
    returned: ["orc"],
    board: { ap: 0 },
    actions: [{ kind: "swap", slot: 1 }],
  };
  deepEqual(await sendOnlineTurn(deps, "g 1", turn), {
    ok: true,
    value: { game: { ...GAME, turn: 1 }, tiles },
  });
  equal(requests[0]!.url, `${SERVER}/games/g%201/turn`);
  equal(requests[0]!.init.method, "POST");
  deepEqual(requests[0]!.init.headers, {
    "content-type": "application/json",
    authorization: "Bearer at-1",
  });
  deepEqual(JSON.parse(requests[0]!.init.body as string), turn);
});

test("startOnlineGame: posts the opponent and the team as JSON, and answers with the game", async () => {
  rememberTokens(TOKENS);
  const { deps, requests } = server(() =>
    Response.json({ game: GAME }, { status: 201 }),
  );
  deepEqual(await startOnlineGame(deps, "Bob-the-Brave", "orcs"), {
    ok: true,
    value: GAME,
  });
  equal(requests[0]!.url, `${SERVER}/games`);
  equal(requests[0]!.init.method, "POST");
  deepEqual(requests[0]!.init.headers, {
    "content-type": "application/json",
    authorization: "Bearer at-1",
  });
  deepEqual(JSON.parse(requests[0]!.init.body as string), {
    opponent: "Bob-the-Brave",
    team: "orcs",
  });
});

test("startOnlineGame: a rematch says which finished game it's a rematch of", async () => {
  rememberTokens(TOKENS);
  const { deps, requests } = server(() =>
    Response.json({ game: GAME }, { status: 201 }),
  );
  deepEqual(await startOnlineGame(deps, "Bob-the-Brave", "orcs", "g-1"), {
    ok: true,
    value: GAME,
  });
  equal(requests[0]!.url, `${SERVER}/games`);
  deepEqual(JSON.parse(requests[0]!.init.body as string), {
    opponent: "Bob-the-Brave",
    team: "orcs",
    rematchOf: "g-1",
  });
});

test("startOnlineGame: a refusal is the server's own words for it", async () => {
  rememberTokens(TOKENS);
  const { deps } = server(() =>
    Response.json(
      { error: "no-such-team", message: "There's no team by that name." },
      { status: 400 },
    ),
  );
  deepEqual(await startOnlineGame(deps, "Bob", "pirates"), {
    ok: false,
    message: "There's no team by that name.",
    signedOut: false,
  });
});

test("startOnlineGame: too many games going is the game's own words for it, out of the string table with the cap in them - not the server's", async () => {
  const restore = mockFetch({
    "loc.strings": {
      body: `"${TOO_MANY_GAMES_KEY}" = "Only %d games at once!";\n`,
    },
  });
  await loadStrings("loc.strings");
  restore();
  rememberTokens(TOKENS);
  const { deps } = server(() =>
    Response.json(
      { error: "too-many-games", message: "The server's own words." },
      { status: 409 },
    ),
  );
  deepEqual(await startOnlineGame(deps, "Bob", "humans"), {
    ok: false,
    message: "Only 50 games at once!",
    signedOut: false,
  });
});

test("lookUpPlayer, startOnlineGame: an opponent with too many games going is the game's own words for it, out of its string table with the name asked for in them - not the server's; a request about no opponent keeps the server's words", async () => {
  // The game's own table, read off the disk, so the line is seen to be
  // there.
  const table = "HeroAcademySteam/itactics/en.lproj/Localizable.strings";
  const restore = mockFetch({
    [table]: {
      body: readFileSync(
        decodeURIComponent(
          new URL(`../../../${table}`, import.meta.url).pathname,
        ),
        "utf8",
      ),
    },
  });
  await loadStrings(table);
  restore();
  rememberTokens(TOKENS);
  const refusal = () =>
    Response.json(
      { error: "opponent-too-many-games", message: "The server's own words." },
      { status: 409 },
    );
  const { deps } = server(refusal, refusal, refusal);
  const words = (name: string) => ({
    ok: false,
    message: `${name} is fighting on too many fronts!  Wait for them to finish off a few opponents first.`,
    signedOut: false,
  });
  deepEqual(await lookUpPlayer(deps, "bob-the-brave"), words("bob-the-brave"));
  deepEqual(
    await startOnlineGame(deps, "Bob-the-Brave", "humans"),
    words("Bob-the-Brave"),
  );
  deepEqual(await acceptOnlineGame(deps, "g-1", "humans"), {
    ok: false,
    message: "The server's own words.",
    signedOut: false,
  });
});

test("findRandomOpponent: posts the team as JSON, and answers with the game matched, or the one that's waiting", async () => {
  const answers = [
    { status: "matched", game: { id: "g-1" } },
    { status: "queued", game: { id: "g-2" } },
  ];
  for (const body of answers) {
    rememberTokens(TOKENS);
    const { deps, requests } = server(() => Response.json(body));
    deepEqual(await findRandomOpponent(deps, "orcs"), {
      ok: true,
      value: body,
    });
    equal(requests.length, 1);
    equal(requests[0].url, `${SERVER}/matchmaking`);
    equal(requests[0].init.method, "POST");
    deepEqual(requests[0].init.headers, {
      "content-type": "application/json",
      authorization: "Bearer at-1",
    });
    deepEqual(JSON.parse(String(requests[0].init.body)), { team: "orcs" });
  }
});

test("findRandomOpponent: a server out of reach, or failing, has the original's words for it, out of the string table; a refusal keeps its own, and so does not being signed in", async () => {
  const restore = mockFetch({
    "loc.strings": {
      body: `"${TOO_MANY_GAMES_KEY}" = "Only %d games at once!";\n"Failed to queue you for matchmaking.  Please try again later." = "No luck.";\n`,
    },
  });
  await loadStrings("loc.strings");
  restore();
  const cases: [() => Response | Promise<Response>, string, boolean][] = [
    [() => Promise.reject(new TypeError("Failed to fetch")), "No luck.", false],
    [() => new Response("down", { status: 503 }), "No luck.", false],
    [
      () => Response.json({ error: "too-many-games" }, { status: 409 }),
      "Only 50 games at once!",
      false,
    ],
    [() => new Response("", { status: 401 }), NOT_LOGGED_IN, true],
  ];
  for (const [answer, message, signedOut] of cases) {
    rememberTokens(TOKENS);
    const { deps } = server(answer);
    deepEqual(await findRandomOpponent(deps, "orcs"), {
      ok: false,
      message,
      signedOut,
    });
  }
});

test("activeGamesWith: the unfinished games against that opponent, whatever the case of their name", () => {
  const games: OnlineGame[] = [
    GAME,
    { ...GAME, id: "g-2", complete: true },
    { ...GAME, id: "g-3" },
    // The player in the other seat: still a game with Bob.
    {
      ...GAME,
      id: "g-4",
      you: 1,
      players: [
        { seat: 0, nickname: "bob-the-brave", team: "humans", color: null },
        { seat: 1, nickname: "Ada_99", team: "orcs", color: null },
      ],
    },
    // Against someone else.
    {
      ...GAME,
      id: "g-5",
      players: [
        { seat: 0, nickname: "Ada_99", team: "orcs", color: null },
        { seat: 1, nickname: "Cyrano", team: null, color: null },
      ],
    },
  ];
  equal(activeGamesWith(games, "BOB-THE-BRAVE"), 3);
  equal(activeGamesWith(games, "Cyrano"), 1);
  // The player's own nickname isn't an opponent.
  equal(activeGamesWith(games, "Ada_99"), 0);
  equal(activeGamesWith([], "Bob"), 0);
});

test("fetchColors: asks the server for the player's colours with the access token", async () => {
  rememberTokens(TOKENS);
  const { deps, requests } = server(() =>
    Response.json({ colors: { home: "Cyan", away: null } }),
  );
  deepEqual(await fetchColors(deps), {
    ok: true,
    value: { home: "Cyan", away: null },
  });
  equal(requests[0]!.url, `${SERVER}/colors`);
  equal(requests[0]!.init.method, undefined);
  deepEqual(requests[0]!.init.headers, { authorization: "Bearer at-1" });
});

test("saveColors: puts both colours as JSON, and answers with what the server kept - or its words for a refusal", async () => {
  rememberTokens(TOKENS);
  const { deps, requests } = server(
    () => Response.json({ colors: { home: "Cyan", away: "Green" } }),
    () =>
      Response.json(
        {
          error: "no-such-color",
          message: "Those aren't a home colour and an away colour to wear.",
        },
        { status: 400 },
      ),
  );
  deepEqual(await saveColors(deps, { home: "Cyan", away: "Green" }), {
    ok: true,
    value: { home: "Cyan", away: "Green" },
  });
  equal(requests[0]!.url, `${SERVER}/colors`);
  equal(requests[0]!.init.method, "PUT");
  deepEqual(requests[0]!.init.headers, {
    "content-type": "application/json",
    authorization: "Bearer at-1",
  });
  deepEqual(JSON.parse(String(requests[0]!.init.body)), {
    home: "Cyan",
    away: "Green",
  });
  deepEqual(await saveColors(deps, { home: "Red", away: null }), {
    ok: false,
    message: "Those aren't a home colour and an away colour to wear.",
    signedOut: false,
  });
});

test("fetchPlayerColors: asks for another player's colours by their nickname, escaped", async () => {
  rememberTokens(TOKENS);
  const { deps, requests } = server(() =>
    Response.json({ colors: { home: null, away: "Green" } }),
  );
  deepEqual(await fetchPlayerColors(deps, "Bob the/Brave"), {
    ok: true,
    value: { home: null, away: "Green" },
  });
  equal(requests[0]!.url, `${SERVER}/players/Bob%20the%2FBrave/colors`);
  deepEqual(requests[0]!.init.headers, { authorization: "Bearer at-1" });
});
