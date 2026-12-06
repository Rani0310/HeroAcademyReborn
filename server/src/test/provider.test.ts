import { after, before, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { openDatabase, type Database } from "../database.js";
import { main, type RunningServer } from "../main.js";
import {
  CLOCK_TOLERANCE,
  GAME_CLIENT_ID,
  providerConfiguration,
} from "../provider.js";
import { readConfig } from "../config.js";
import {
  TEST_ISSUER,
  TEST_KEYS,
  TEST_REDIRECT_URI,
  startTestDatabase,
  testEnv,
  type TestDatabase,
} from "./test-utils.js";

const VERIFIER = randomBytes(32).toString("base64url");
const CHALLENGE = createHash("sha256").update(VERIFIER).digest("base64url");

describe("the sign-in server", () => {
  let database: TestDatabase;
  let db: Database;
  let running: RunningServer;
  let base: string;

  before(async () => {
    mock.method(console, "log", () => {});
    database = await startTestDatabase();
    running = await main(testEnv(database.url));
    base = `http://127.0.0.1:${running.port}`;
    db = openDatabase(database.url);
  });

  after(async () => {
    await db.close();
    await running.close();
    await database.stop();
    mock.restoreAll();
  });

  /** The game's sign-in request, with `changes` applied to its query. */
  function signIn(
    changes: Record<string, string | null> = {},
    headers: Record<string, string> = {},
  ) {
    const query = new URLSearchParams({
      client_id: GAME_CLIENT_ID,
      redirect_uri: TEST_REDIRECT_URI,
      response_type: "code",
      scope: "openid",
      state: "s1",
      code_challenge: CHALLENGE,
      code_challenge_method: "S256",
    });
    for (const [name, value] of Object.entries(changes)) {
      if (value === null) query.delete(name);
      else query.set(name, value);
    }
    return fetch(`${base}/auth?${query}`, { redirect: "manual", headers });
  }

  /** The discovery document, as fetched with `headers`. */
  async function discover(headers: Record<string, string> = {}) {
    const response = await fetch(`${base}/.well-known/openid-configuration`, {
      headers,
    });
    assert.equal(response.status, 200);
    return (await response.json()) as Record<string, unknown>;
  }

  it("describes itself at the standard discovery address", async () => {
    const discovery = await discover();
    assert.equal(discovery.issuer, TEST_ISSUER);
    // Endpoints are on whatever address the request arrived at.
    assert.equal(discovery.authorization_endpoint, `${base}/auth`);
    assert.equal(discovery.token_endpoint, `${base}/token`);
    assert.equal(discovery.jwks_uri, `${base}/jwks`);
    assert.deepEqual(discovery.code_challenge_methods_supported, ["S256"]);
  });

  it("gives its public HTTPS address when behind Render's proxy", async () => {
    const discovery = await discover({
      "x-forwarded-proto": "https",
      "x-forwarded-host": "auth.example.com",
    });
    assert.equal(
      discovery.authorization_endpoint,
      "https://auth.example.com/auth",
    );
    assert.equal(discovery.token_endpoint, "https://auth.example.com/token");
  });

  it("publishes the public half of its signing key, and only that", async () => {
    const { keys } = (await (await fetch(`${base}/jwks`)).json()) as {
      keys: Record<string, unknown>[];
    };
    const [ours] = JSON.parse(TEST_KEYS.signingKeys).keys;
    assert.equal(keys.length, 1);
    assert.equal(keys[0].kid, ours.kid);
    assert.equal(keys[0].n, ours.n);
    for (const secret of ["d", "p", "q", "dp", "dq", "qi"]) {
      assert.equal(keys[0][secret], undefined, secret);
    }
  });

  it("takes the game's sign-in request to a sign-in page, and remembers it", async () => {
    const response = await signIn();
    assert.equal(response.status, 303);
    const location = response.headers.get("location")!;
    const [, uid] = location.match(/^\/interaction\/([\w-]+)$/)!;
    const { rows } = await db.query<{
      payload: { params: Record<string, string> };
    }>(
      "SELECT payload FROM oidc_payloads WHERE model = 'Interaction' AND id = $1",
      [uid],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].payload.params.client_id, GAME_CLIENT_ID);
    assert.equal(rows[0].payload.params.code_challenge, CHALLENGE);
  });

  it(`keeps a record ${CLOCK_TOLERANCE}s past the expiry the provider gave it`, async () => {
    const [, uid] = (await signIn()).headers
      .get("location")!
      .match(/([\w-]+)$/)!;
    const { rows } = await db.query<{ extra: number }>(
      `SELECT round(extract(epoch FROM expires_at) - (payload->>'exp')::bigint) AS extra
       FROM oidc_payloads WHERE model = 'Interaction' AND id = $1`,
      [uid],
    );
    // Within a second either way: exp is whole seconds, now() isn't.
    assert.ok(
      Math.abs(Number(rows[0].extra) - CLOCK_TOLERANCE) <= 1,
      String(rows[0].extra),
    );
  });

  it("signs its cookies with the first AUTH_COOKIE_KEYS key", async () => {
    const cookies = new Map(
      (await signIn()).headers.getSetCookie().map((cookie) => {
        const [pair] = cookie.split(";");
        const at = pair.indexOf("=");
        return [pair.slice(0, at), pair.slice(at + 1)];
      }),
    );
    const value = cookies.get("_interaction");
    assert.ok(value);
    // Koa's cookie signature: an HMAC-SHA1 of "name=value".
    const expected = createHmac("sha1", TEST_KEYS.cookieKeys)
      .update(`_interaction=${value}`)
      .digest("base64url");
    assert.equal(cookies.get("_interaction.sig"), expected);
  });

  it("refuses a sign-in request without PKCE, telling the game why", async () => {
    const response = await signIn({
      code_challenge: null,
      code_challenge_method: null,
    });
    assert.equal(response.status, 303);
    const location = new URL(response.headers.get("location")!);
    assert.equal(`${location.origin}${location.pathname}`, TEST_REDIRECT_URI);
    assert.equal(location.searchParams.get("error"), "invalid_request");
    assert.match(
      location.searchParams.get("error_description")!,
      /requires PKCE/,
    );
    assert.equal(location.searchParams.get("state"), "s1");
  });

  it("never sends anyone to an address the game didn't register", async () => {
    const response = await signIn({
      redirect_uri: "https://evil.example.com/",
    });
    assert.equal(response.status, 400);
    assert.equal(response.headers.get("location"), null);
  });

  it("refuses a client it doesn't know", async () => {
    const response = await signIn({ client_id: "someone-else" });
    assert.equal(response.status, 400);
    assert.equal(response.headers.get("location"), null);
  });

  it("has oidc-provider's development login (which signs anyone in as anyone) off", () => {
    // Our router answers /interaction/... before the provider sees it, so
    // this pins the setting itself, in case that ever changes.
    const configuration = providerConfiguration(
      readConfig(testEnv(database.url)),
      db,
    );
    assert.equal(configuration.features?.devInteractions?.enabled, false);
  });

  it("marks its cookies Secure when Render's proxy says the player used HTTPS", async () => {
    const secure = (
      await signIn({}, { "x-forwarded-proto": "https" })
    ).headers.getSetCookie();
    assert.ok(secure.length > 0);
    for (const cookie of secure) assert.match(cookie, /; secure/i, cookie);

    const plain = (await signIn()).headers.getSetCookie();
    for (const cookie of plain)
      assert.doesNotMatch(cookie, /; secure/i, cookie);
  });

  it("finds no account for an id that isn't one (the default would invent one)", async () => {
    const configuration = providerConfiguration(
      readConfig(testEnv(database.url)),
      db,
    );
    assert.equal(
      await configuration.findAccount!({} as never, "anyone"),
      undefined,
    );
  });

  describe("health check", () => {
    it("answers 200 while the database answers", async () => {
      const response = await fetch(`${base}/health`);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.deepEqual(await response.json(), { ok: true });
    });

    it("answers 503 when the database doesn't", async () => {
      const broken = await startTestDatabase();
      const brokenServer = await main(testEnv(broken.url));
      await broken.stop();
      mock.method(console, "error", () => {});
      const response = await fetch(
        `http://127.0.0.1:${brokenServer.port}/health`,
      );
      assert.equal(response.status, 503);
      assert.deepEqual(await response.json(), { ok: false });
      await brokenServer.close();
    });
  });
});
