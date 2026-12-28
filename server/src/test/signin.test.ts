// Signing in from start to finish over HTTP, as the game and a browser
// will: the game's request, the sign-in pages, the code coming back, and
// the code traded for signed tokens.
import { after, before, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import {
  createHash,
  createPublicKey,
  randomBytes,
  verify,
  type webcrypto,
} from "node:crypto";
import { EventEmitter, once } from "node:events";
import { request as httpRequest } from "node:http";
import type { AddressInfo } from "node:net";
import { createAccount, type Account } from "../accounts.js";
import { createApp } from "../app.js";
import { BREVO_URL, logEmail, type SendEmail } from "../email.js";
import { readConfig } from "../config.js";
import { openDatabase, type Database } from "../database.js";
import { readGameData } from "../game-data.js";
import { createGamesApi } from "../games-api.js";
import { MAX_FORM_BYTES } from "../interactions.js";
import { escapeHtml } from "../pages.js";
import { MAX_TRIES } from "../try-limit.js";
import { main, type RunningServer } from "../main.js";
import { createProvider, GAME_CLIENT_ID } from "../provider.js";
import {
  Browser,
  eventually,
  startTestDatabase,
  testEnv,
  TEST_ISSUER,
  TEST_REDIRECT_URI,
  type TestDatabase,
} from "./test-utils.js";

const ADA = {
  email: "ada@example.com",
  nickname: "Ada_99",
  password: "correct horse",
  confirmPassword: "correct horse",
};
const WRONG = "That email and password don't match an account.";

describe("signing in", () => {
  let database: TestDatabase;
  let db: Database;
  let running: RunningServer;
  let base: string;
  let ada: Account;
  /** What the server's logged, the emails it would have sent included. */
  let logged: string[];

  before(async () => {
    logged = [];
    mock.method(console, "log", (line: string) => logged.push(line));
    database = await startTestDatabase();
    running = await main(testEnv(database.url));
    base = `http://127.0.0.1:${running.port}`;
    db = openDatabase(database.url);
    const created = await createAccount(db, ADA);
    assert.ok(created.ok);
    ada = created.account;
  });

  after(async () => {
    await db.close();
    await running.close();
    await database.stop();
    mock.restoreAll();
  });

  /** Starts the game's sign-in in `browser`, as the game does. */
  async function connect(
    browser: Browser,
    options: { email?: string; scope?: string; prompt?: string } = {},
  ) {
    const verifier = randomBytes(32).toString("base64url");
    const query = new URLSearchParams({
      client_id: GAME_CLIENT_ID,
      redirect_uri: TEST_REDIRECT_URI,
      response_type: "code",
      scope: options.scope ?? "openid profile",
      state: "s1",
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256",
      ...(options.email === undefined ? {} : { login_hint: options.email }),
      ...(options.prompt === undefined ? {} : { prompt: options.prompt }),
    });
    return { verifier, response: await browser.go(`/auth?${query}`) };
  }

  /** Starts a sign-in and opens its sign-in page. */
  async function signInPage(
    browser: Browser,
    options: { email?: string } = {},
  ) {
    const { verifier, response } = await connect(browser, options);
    assert.equal(response.status, 303);
    const address = response.headers.get("location")!;
    assert.match(address, /^\/interaction\/[\w-]+$/);
    const page = await browser.go(address);
    return { verifier, address, page };
  }

  /** Trades the code the game was sent back with for its tokens, as the game will. */
  async function tokensFor(leftFor: URL | undefined, verifier: string) {
    assert.ok(leftFor, "sent back to the game");
    assert.equal(`${leftFor.origin}${leftFor.pathname}`, TEST_REDIRECT_URI);
    assert.equal(leftFor.searchParams.get("state"), "s1");
    const response = await fetch(`${base}/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: leftFor.searchParams.get("code")!,
        redirect_uri: TEST_REDIRECT_URI,
        client_id: GAME_CLIENT_ID,
        code_verifier: verifier,
      }),
    });
    assert.equal(response.status, 200);
    return (await response.json()) as {
      id_token: string;
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };
  }

  /** An ID token's claims, once its signature checks out against the published keys. */
  async function verifiedClaims(
    idToken: string,
  ): Promise<Record<string, unknown>> {
    const [header, payload, signature] = idToken.split(".");
    const { kid, alg } = JSON.parse(
      Buffer.from(header, "base64url").toString(),
    );
    assert.equal(alg, "RS256");
    const { keys } = (await (await fetch(`${base}/jwks`)).json()) as {
      keys: { kid: string }[];
    };
    const key = createPublicKey({
      key: keys.find((jwk) => jwk.kid === kid)! as webcrypto.JsonWebKey,
      format: "jwk",
    });
    assert.ok(
      verify(
        "RSA-SHA256",
        Buffer.from(`${header}.${payload}`),
        key,
        Buffer.from(signature, "base64url"),
      ),
      "signed with the server's published key",
    );
    return JSON.parse(Buffer.from(payload, "base64url").toString());
  }

  /** What the game can learn about the player with its access token. */
  async function userinfo(
    accessToken: string,
  ): Promise<Record<string, unknown>> {
    const response = await fetch(`${base}/me`, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    assert.equal(response.status, 200);
    return (await response.json()) as Record<string, unknown>;
  }

  it("opens the sign-in page, with the email filled in when the sign-in starts with one (login_hint)", async () => {
    const { page } = await signInPage(new Browser(base), {
      email: "ada@example.com",
    });
    assert.equal(page.status, 200);
    assert.equal(page.headers.get("x-frame-options"), "DENY");
    assert.match(
      page.headers.get("content-security-policy")!,
      /frame-ancestors 'none'/,
    );
    const html = await page.text();
    assert.match(html, /<title>Sign in to Hero Academy<\/title>/);
    assert.match(
      html,
      /name="email" type="email" autocomplete="username" required value="ada@example.com"/,
    );
  });

  it("serves the game art its pages use", async () => {
    const response = await fetch(`${base}/art/HeaderBar-hd.png`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/png");
    assert.equal((await fetch(`${base}/art/nope.png`)).status, 404);
  });

  it("escapes whatever the sign-in request put in the email", async () => {
    const { page } = await signInPage(new Browser(base), {
      email: `"><script>alert(1)</script>`,
    });
    const html = await page.text();
    assert.doesNotMatch(html, /<script/);
    assert.match(
      html,
      /value="&quot;&gt;&lt;script&gt;alert\(1\)&lt;\/script&gt;"/,
    );
  });

  it("signs a player in, and the game gets a code it trades for signed tokens naming them", async () => {
    const browser = new Browser(base);
    const { verifier, address } = await signInPage(browser);
    const submitted = await browser.post(`${address}/sign-in`, {
      email: ADA.email,
      password: ADA.password,
    });
    assert.equal(submitted.status, 303);
    const tokens = await tokensFor(
      (await browser.follow(submitted)).leftFor,
      verifier,
    );

    const claims = await verifiedClaims(tokens.id_token);
    assert.equal(claims.iss, TEST_ISSUER);
    assert.equal(claims.aud, GAME_CLIENT_ID);
    assert.equal(claims.sub, ada.id);
    // "openid profile": the nickname, but not the email.
    assert.deepEqual(await userinfo(tokens.access_token), {
      sub: ada.id,
      nickname: "Ada_99",
    });
  });

  it("gives the game an access token that opens the player's games, from the game's own site", async () => {
    const browser = new Browser(base);
    const { verifier, address } = await signInPage(browser);
    const submitted = await browser.post(`${address}/sign-in`, {
      email: ADA.email,
      password: ADA.password,
    });
    const tokens = await tokensFor(
      (await browser.follow(submitted)).leftFor,
      verifier,
    );
    const response = await fetch(`${base}/games`, {
      headers: {
        authorization: `Bearer ${tokens.access_token}`,
        origin: new URL(TEST_REDIRECT_URI).origin,
      },
    });
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("access-control-allow-origin"),
      new URL(TEST_REDIRECT_URI).origin,
    );
    assert.deepEqual(await response.json(), { games: [], version: 0 });

    // And starts one, against another player, with one of civs.xml's
    // teams, on one of gameboards.xml's seven boards.
    const opponent = await createAccount(db, {
      email: "grace@example.com",
      nickname: "Grace_H",
      password: "correct horse",
      confirmPassword: "correct horse",
    });
    assert.ok(opponent.ok);
    const started = await fetch(`${base}/games`, {
      method: "POST",
      headers: { authorization: `Bearer ${tokens.access_token}` },
      body: JSON.stringify({ opponent: "Grace_H", team: "shaolin" }),
    });
    assert.equal(started.status, 201);
    const { game } = (await started.json()) as {
      game: { board: number; players: unknown[] };
    };
    assert.ok(
      Number.isInteger(game.board) && game.board >= 0 && game.board < 7,
    );
    assert.deepEqual(game.players, [
      { seat: 0, nickname: "Ada_99", team: "shaolin" },
      { seat: 1, nickname: "Grace_H", team: null },
    ]);
  });

  it("lets the game learn the email, marked unverified, when it asks", async () => {
    const browser = new Browser(base);
    const { verifier, response } = await connect(browser, {
      scope: "openid profile email",
    });
    const address = response.headers.get("location")!;
    const submitted = await browser.post(`${address}/sign-in`, {
      email: ADA.email,
      password: ADA.password,
    });
    const tokens = await tokensFor(
      (await browser.follow(submitted)).leftFor,
      verifier,
    );
    assert.deepEqual(await userinfo(tokens.access_token), {
      sub: ada.id,
      nickname: "Ada_99",
      email: ADA.email,
      email_verified: false,
    });
  });

  it("signs up a new player and signs them in as the new account", async () => {
    const browser = new Browser(base);
    const { verifier, address } = await signInPage(browser, {
      email: "new@example.com",
    });
    const form = await browser.go(`${address}/sign-up`);
    assert.equal(form.status, 200);
    assert.match(
      await form.text(),
      /name="email" type="email" autocomplete="username" required value="new@example.com"/,
    );

    const submitted = await browser.post(`${address}/sign-up`, {
      email: "new@example.com",
      nickname: "Newbie",
      password: "brand new horse",
      "confirm-password": "brand new horse",
    });
    assert.equal(submitted.status, 303);
    const tokens = await tokensFor(
      (await browser.follow(submitted)).leftFor,
      verifier,
    );
    const { rows } = await db.query<{ id: string }>(
      "SELECT id FROM accounts WHERE email = 'new@example.com'",
    );
    assert.equal((await verifiedClaims(tokens.id_token)).sub, rows[0].id);
    assert.equal((await userinfo(tokens.access_token)).nickname, "Newbie");
  });

  it("answers a wrong password and an unknown email alike, and lets the player try again", async () => {
    const browser = new Browser(base);
    const { verifier, address } = await signInPage(browser);
    for (const attempt of [
      { email: ADA.email, password: "wrong horse" },
      { email: "nobody@example.com", password: ADA.password },
    ]) {
      const page = await browser.post(`${address}/sign-in`, attempt);
      assert.equal(page.status, 401);
      const html = await page.text();
      assert.ok(html.includes(escapeHtml(WRONG)));
      assert.ok(html.includes(`value="${attempt.email}"`), "keeps the email");
      assert.ok(!html.includes(attempt.password), "never echoes the password");
    }
    const submitted = await browser.post(`${address}/sign-in`, {
      email: ADA.email,
      password: ADA.password,
    });
    await tokensFor((await browser.follow(submitted)).leftFor, verifier);
  });

  it(`takes no more passwords at an email after ${MAX_TRIES} wrong ones, even the right one, whether or not it has an account - and stops no one else`, async () => {
    const made = await createAccount(db, {
      ...ADA,
      email: "guessed@example.com",
      nickname: "Guessed",
    });
    assert.ok(made.ok);
    const browser = new Browser(base);
    const { address } = await signInPage(browser);
    for (const email of ["guessed@example.com", "no-one@example.com"]) {
      for (let tries = 0; tries < MAX_TRIES; tries++) {
        const wrong = await browser.post(`${address}/sign-in`, {
          email,
          password: "wrong horse",
        });
        assert.equal(wrong.status, 401);
      }
      const stopped = await browser.post(`${address}/sign-in`, {
        email: email.toUpperCase(),
        password: ADA.password,
      });
      assert.equal(stopped.status, 429);
      assert.match(await stopped.text(), /Too many tries with that email/);
    }
    // Someone else, on the same browser even, signs in as ever.
    const other = await browser.post(`${address}/sign-in`, {
      email: ADA.email,
      password: ADA.password,
    });
    assert.equal(other.status, 303);
  });

  it("starts the count of wrong passwords afresh once the player's in", async () => {
    const browser = new Browser(base);
    const { address } = await signInPage(browser);
    for (let round = 0; round < 2; round++) {
      for (let tries = 1; tries < MAX_TRIES; tries++) {
        await browser.post(`${address}/sign-in`, {
          email: ADA.email,
          password: "wrong horse",
        });
      }
      const right = await browser.post(`${address}/sign-in`, {
        email: ADA.email,
        password: ADA.password,
      });
      assert.equal(right.status, 303, `round ${round}`);
    }
  });

  describe("resetting a forgotten password", () => {
    /** A player of the test's own, and an email to them so far. */
    async function player(name: string) {
      const email = `${name.toLowerCase()}@example.com`;
      const made = await createAccount(db, { ...ADA, email, nickname: name });
      assert.ok(made.ok);
      return { email, id: made.account.id };
    }

    /** The code in the newest email to `email`. */
    function codeFor(email: string): string {
      const sent = logged.filter((line) =>
        line.startsWith(`Email to ${email}:`),
      );
      return /password is (\d{6})$/m.exec(sent.at(-1)!)![1];
    }

    const NEW = {
      password: "fresh new horse",
      "confirm-password": "fresh new horse",
    };

    /** Every step of it: the code sent for, typed in, and the new password. */
    async function reset(browser: Browser, address: string, email: string) {
      await browser.post(`${address}/forgot`, { email });
      const code = codeFor(email);
      const right = await browser.post(`${address}/code`, { email, code });
      assert.equal(right.status, 200);
      return browser.post(`${address}/reset`, { email, ...NEW });
    }

    const renew = (refreshToken: string) =>
      fetch(`${base}/token`, {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: refreshToken,
          client_id: GAME_CLIENT_ID,
        }),
      });
    const games = (accessToken: string) =>
      fetch(`${base}/games`, {
        headers: { authorization: `Bearer ${accessToken}` },
      });

    /** Signs in with `password`, all the way to the game's tokens. */
    async function signedIn(browser: Browser, email: string, password: string) {
      const { verifier, address } = await signInPage(browser);
      const submitted = await browser.post(`${address}/sign-in`, {
        email,
        password,
      });
      assert.equal(submitted.status, 303);
      return tokensFor((await browser.follow(submitted)).leftFor, verifier);
    }

    it("emails a code that sets a new password and carries on into the game", async () => {
      const { email, id } = await player("Forgetful");
      const browser = new Browser(base);
      const { verifier, address } = await signInPage(browser, { email });
      const asking = await browser.go(`${address}/forgot`);
      assert.equal(asking.status, 200);
      assert.ok((await asking.text()).includes(`required value="${email}"`));

      const sent = await browser.post(`${address}/forgot`, { email });
      assert.equal(sent.status, 200);
      const entering = await sent.text();
      assert.match(entering, /Check your spam folder/);
      assert.doesNotMatch(entering, /type="password"/, "the code comes first");

      const right = await browser.post(`${address}/code`, {
        email,
        code: codeFor(email),
      });
      assert.equal(right.status, 200);
      const choosing = await right.text();
      assert.match(choosing, /<h1>New Password<\/h1>/);
      assert.ok(choosing.includes(`value="${email}"`));

      const done = await browser.post(`${address}/reset`, { email, ...NEW });
      assert.equal(done.status, 303);
      const tokens = await tokensFor(
        (await browser.follow(done)).leftFor,
        verifier,
      );
      assert.equal((await verifiedClaims(tokens.id_token)).sub, id);

      // The new password works from now on, and the old one doesn't.
      await signedIn(new Browser(base), email, "fresh new horse");
      const old = new Browser(base);
      const { address: again } = await signInPage(old);
      const refused = await old.post(`${again}/sign-in`, {
        email,
        password: ADA.password,
      });
      assert.equal(refused.status, 401);
    });

    it("signs the player out everywhere else, and no one else", async () => {
      const { email } = await player("Everywhere");
      const elsewhere = new Browser(base);
      const theirs = await signedIn(elsewhere, email, ADA.password);
      const adas = await signedIn(new Browser(base), ADA.email, ADA.password);
      // Used, so the server remembers them without asking the database.
      assert.equal((await games(theirs.access_token)).status, 200);
      assert.equal((await games(adas.access_token)).status, 200);

      const browser = new Browser(base);
      const { address } = await signInPage(browser);
      const done = await reset(browser, address, email);
      assert.equal(done.status, 303);

      assert.equal((await games(theirs.access_token)).status, 401);
      assert.equal((await renew(theirs.refresh_token)).status, 400);
      const back = await elsewhere.follow((await connect(elsewhere)).response);
      assert.ok(back.page, "asked to sign in again");
      assert.equal((await games(adas.access_token)).status, 200);
      assert.equal((await renew(adas.refresh_token)).status, 200);
    });

    it("works in a browser already signed in as the player, whose session it carries on in", async () => {
      const { email, id } = await player("Same_One");
      const browser = new Browser(base);
      await signedIn(browser, email, ADA.password);
      const { verifier, response } = await connect(browser, {
        prompt: "login",
      });
      const address = response.headers.get("location")!;
      const done = await reset(browser, address, email);
      assert.equal(done.status, 303);
      const tokens = await tokensFor(
        (await browser.follow(done)).leftFor,
        verifier,
      );
      assert.equal((await verifiedClaims(tokens.id_token)).sub, id);
    });

    it("lets a player stopped for too many wrong passwords back in", async () => {
      const { email } = await player("Stopped");
      const browser = new Browser(base);
      const { address } = await signInPage(browser);
      for (let tries = 0; tries <= MAX_TRIES; tries++) {
        await browser.post(`${address}/sign-in`, { email, password: "wrong" });
      }
      const done = await reset(browser, address, email);
      assert.equal(done.status, 303);
      await signedIn(new Browser(base), email, "fresh new horse");
    });

    it("answers alike with no account, sending nothing", async () => {
      const { email } = await player("Alike_1");
      const browser = new Browser(base);
      const { address } = await signInPage(browser);
      const pageFor = async (address: string, asked: string) => {
        const page = await browser.post(address, { email: asked });
        assert.equal(page.status, 200);
        return (await page.text()).replaceAll(asked, "EMAIL");
      };
      const before = logged.length;
      const unknown = await pageFor(`${address}/forgot`, "nobody@example.com");
      assert.equal(logged.length, before, "nothing sent");
      assert.equal(unknown, await pageFor(`${address}/forgot`, email));
      assert.equal(logged.length, before + 1);
    });

    it("asks again for an email that couldn't be one", async () => {
      const browser = new Browser(base);
      const { address } = await signInPage(browser);
      const page = await browser.post(`${address}/forgot`, { email: "ada" });
      assert.equal(page.status, 400);
      const html = await page.text();
      assert.match(html, /look like an email address/);
      assert.ok(html.includes('value="ada"'));
    });

    it("says when the code's no good, without going on to the password", async () => {
      const { email } = await player("Slippery");
      const browser = new Browser(base);
      const { address } = await signInPage(browser);
      await browser.post(`${address}/forgot`, { email });
      const blank = await browser.post(`${address}/code`, { email });
      assert.equal(blank.status, 400);
      const html = await blank.text();
      assert.ok(html.includes(escapeHtml("That code isn't right")));
      assert.ok(html.includes(`type="hidden" value="${email}"`));
      assert.doesNotMatch(html, /type="password"/);
    });

    it("sets no password for a browser that skips the code, or types it into another's sign-in", async () => {
      const { email } = await player("Skipped");
      const right = new Browser(base);
      const { address } = await signInPage(right);
      await right.post(`${address}/forgot`, { email });
      await right.post(`${address}/code`, { email, code: codeFor(email) });

      const other = new Browser(base);
      const { address: theirs } = await signInPage(other);
      const skipped = await other.post(`${theirs}/reset`, { email, ...NEW });
      assert.equal(skipped.status, 400);
      const html = await skipped.text();
      assert.match(html, /Please send another code/);
      assert.ok(!html.includes(NEW.password));
      // At the right browser's own address, it has no such sign-in.
      const borrowed = await other.post(`${address}/reset`, { email, ...NEW });
      assert.equal(borrowed.status, 400);
      assert.match(await borrowed.text(), /This sign-in has expired/);
      await signedIn(new Browser(base), email, ADA.password);
    });

    it("asks again for a new password that won't do, without needing the code again", async () => {
      const { email } = await player("Shorty");
      const browser = new Browser(base);
      const { address } = await signInPage(browser);
      await browser.post(`${address}/forgot`, { email });
      await browser.post(`${address}/code`, { email, code: codeFor(email) });
      const short = await browser.post(`${address}/reset`, {
        email,
        password: "short",
        "confirm-password": "shirt",
      });
      assert.equal(short.status, 400);
      const html = await short.text();
      assert.match(html, /at least 8 characters\./);
      assert.ok(html.includes(escapeHtml("The two passwords don't match.")));
      const done = await browser.post(`${address}/reset`, { email, ...NEW });
      assert.equal(done.status, 303);
    });

    it("goes through Brevo once the server's set up with it, and not to the log", async () => {
      const { email } = await player("By_Brevo");
      const posted: RequestInit[] = [];
      const real = globalThis.fetch;
      const mocked = mock.method(
        globalThis,
        "fetch",
        async (...[url, init]: Parameters<typeof fetch>) => {
          if (url !== BREVO_URL) return real(url, init);
          posted.push(init!);
          return new Response("{}", { status: 201 });
        },
      );
      const server = await main(
        testEnv(database.url, {
          BREVO_API_KEY: "key-1",
          EMAIL_FROM: "game@example.com",
        }),
      );
      try {
        const browser = new Browser(`http://127.0.0.1:${server.port}`);
        const { address } = await signInPage(browser);
        await browser.post(`${address}/forgot`, { email });
        await eventually(() => posted.length > 0);
        const body = JSON.parse(posted[0].body as string);
        assert.deepEqual(body.to, [{ email }]);
        assert.match(body.textContent, /password is \d{6}$/m);
        assert.ok(!logged.some((line) => line.includes(email)));
      } finally {
        mocked.mock.restore();
        await server.close();
      }
    });

    it("shows the same page when the email can't be sent, logging why but not to whom", async () => {
      const { email } = await player("Undelivered");
      const provider = createProvider(readConfig(testEnv(database.url)), db);
      const failing: SendEmail = () =>
        Promise.reject(new Error("Brevo answered 400: not_enough_credits"));
      const server = createApp(
        provider,
        db,
        () => Promise.resolve(),
        failing,
      ).listen(0);
      await once(server, "listening");
      const errors = mock.method(console, "error", () => {});
      try {
        const { port } = server.address() as AddressInfo;
        const browser = new Browser(`http://127.0.0.1:${port}`);
        const { address } = await signInPage(browser);
        const page = await browser.post(`${address}/forgot`, { email });
        assert.equal(page.status, 200);
        assert.match(await page.text(), /Check your spam folder/);
        await eventually(() => errors.mock.callCount() > 0);
        const line = errors.mock.calls[0].arguments.map(String).join(" ");
        assert.match(line, /password reset email.*not_enough_credits/);
        assert.ok(!line.includes(email));
      } finally {
        errors.mock.restore();
        server.close();
        await once(server, "close");
      }
    });
  });

  it("shows sign-up problems on the page, keeping the email and nickname but not the password", async () => {
    const browser = new Browser(base);
    const { address } = await signInPage(browser);
    const page = await browser.post(`${address}/sign-up`, {
      email: "someone@example.com",
      nickname: "ada_99",
      password: "secret horse",
      "confirm-password": "secret horse",
    });
    assert.equal(page.status, 400);
    const html = await page.text();
    assert.ok(html.includes("That nickname is already taken."));
    assert.ok(html.includes('value="someone@example.com"'));
    assert.ok(html.includes('value="ada_99"'));
    assert.ok(!html.includes("secret horse"));
  });

  it("makes no account when the two passwords don't match, and says so", async () => {
    const browser = new Browser(base);
    const { address } = await signInPage(browser);
    const page = await browser.post(`${address}/sign-up`, {
      email: "typo@example.com",
      nickname: "Typo_99",
      password: "brand new horse",
      "confirm-password": "brand new hose",
    });
    assert.equal(page.status, 400);
    const html = await page.text();
    assert.ok(html.includes(escapeHtml("The two passwords don't match.")));
    assert.ok(!html.includes("brand new ho"), "never echoes either password");
    const { rows } = await db.query(
      "SELECT id FROM accounts WHERE email = 'typo@example.com'",
    );
    assert.equal(rows.length, 0);
  });

  it("sends a player already signed in on this browser straight back to the game", async () => {
    const browser = new Browser(base);
    const first = await signInPage(browser);
    const submitted = await browser.post(`${first.address}/sign-in`, {
      email: ADA.email,
      password: ADA.password,
    });
    await tokensFor((await browser.follow(submitted)).leftFor, first.verifier);

    const again = await connect(browser);
    const { leftFor, page } = await browser.follow(again.response);
    assert.equal(page, undefined, "no page shown");
    assert.equal(
      (
        await verifiedClaims(
          (await tokensFor(leftFor, again.verifier)).id_token,
        )
      ).sub,
      ada.id,
    );
  });

  it("asks for the password again when the game says to (prompt=login), even signed in on this browser", async () => {
    // The game always does, so signing in after logging out of the game
    // can't quietly sign back in as whoever the sign-in server still
    // remembers.
    const browser = new Browser(base);
    const first = await signInPage(browser);
    const submitted = await browser.post(`${first.address}/sign-in`, {
      email: ADA.email,
      password: ADA.password,
    });
    await tokensFor((await browser.follow(submitted)).leftFor, first.verifier);

    const again = await connect(browser, { prompt: "login" });
    const { page } = await browser.follow(again.response);
    assert.ok(page, "a page is shown");
    assert.equal(page.status, 200);
    assert.match(await page.text(), /<title>Sign in to Hero Academy<\/title>/);
  });

  it("starts at the sign-up page when the game asks to (prompt=create), and signing up finishes the sign-in", async () => {
    const browser = new Browser(base);
    const { verifier, response } = await connect(browser, {
      prompt: "create",
    });
    const address = response.headers.get("location")!;
    const page = await browser.go(address);
    assert.equal(page.status, 200);
    assert.match(
      await page.text(),
      /<title>Create your Hero Academy account<\/title>/,
    );

    const submitted = await browser.post(`${address}/sign-up`, {
      email: "created@example.com",
      nickname: "Created_1",
      password: "brand new horse",
      "confirm-password": "brand new horse",
    });
    const tokens = await tokensFor(
      (await browser.follow(submitted)).leftFor,
      verifier,
    );
    assert.equal((await userinfo(tokens.access_token)).nickname, "Created_1");
  });

  it("lets a player sent to sign up sign in instead, with the account they have", async () => {
    const browser = new Browser(base);
    const { verifier, response } = await connect(browser, {
      prompt: "create",
    });
    const address = response.headers.get("location")!;
    // The sign-up page's "Sign in" link.
    const page = await browser.go(`${address}/sign-in`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /<title>Sign in to Hero Academy<\/title>/);

    const submitted = await browser.post(`${address}/sign-in`, {
      email: ADA.email,
      password: ADA.password,
    });
    // Back to the game, not round to the sign-up page again.
    const tokens = await tokensFor(
      (await browser.follow(submitted)).leftFor,
      verifier,
    );
    assert.equal((await verifiedClaims(tokens.id_token)).sub, ada.id);
  });

  it("gives the game more than it had before without asking the player", async () => {
    const browser = new Browser(base);
    const first = await signInPage(browser);
    const submitted = await browser.post(`${first.address}/sign-in`, {
      email: ADA.email,
      password: ADA.password,
    });
    await tokensFor((await browser.follow(submitted)).leftFor, first.verifier);

    const more = await connect(browser, { scope: "openid profile email" });
    const { leftFor, page } = await browser.follow(more.response);
    assert.equal(page, undefined, "no page shown");
    // Added to what the game had, not swapped for it.
    assert.deepEqual(
      await userinfo((await tokensFor(leftFor, more.verifier)).access_token),
      {
        sub: ada.id,
        nickname: "Ada_99",
        email: ADA.email,
        email_verified: false,
      },
    );
  });

  it("keeps sign-ins, sessions, grants and tokens for the lifetimes chosen", async () => {
    const HOUR = 60 * 60;
    const DAY = 24 * HOUR;
    /** Seconds from now until a cookie this browser was just sent expires. */
    const cookieLife = (response: Response, name: string) => {
      const cookie = response.headers
        .getSetCookie()
        .find((c) => c.startsWith(`${name}=`))!;
      const expires = /expires=([^;]+)/i.exec(cookie)![1];
      return (new Date(expires).getTime() - Date.now()) / 1000;
    };
    const near = (actual: number, expected: number) =>
      assert.ok(Math.abs(actual - expected) < 5, `${actual} vs ${expected}`);

    const browser = new Browser(base);
    const { verifier, response } = await connect(browser);
    near(cookieLife(response, "_interaction"), HOUR);

    const submitted = await browser.post(
      `${response.headers.get("location")}/sign-in`,
      {
        email: ADA.email,
        password: ADA.password,
      },
    );
    const resumed = await browser.go(submitted.headers.get("location")!);
    near(cookieLife(resumed, "_session"), 14 * DAY);
    const { leftFor } = await browser.follow(resumed);
    const tokens = await tokensFor(leftFor, verifier);

    const claims = await verifiedClaims(tokens.id_token);
    assert.equal((claims.exp as number) - (claims.iat as number), HOUR);
    assert.equal((tokens as unknown as { expires_in: number }).expires_in, DAY);
    const { rows } = await db.query<{ life: number }>(
      `SELECT extract(epoch FROM expires_at - now()) AS life FROM oidc_payloads
       WHERE model = 'Grant' AND payload->>'accountId' = $1 ORDER BY expires_at DESC LIMIT 1`,
      [ada.id],
    );
    // Stored for the clock tolerance past the grant's own expiry.
    near(Number(rows[0].life), 14 * DAY + 15);
    const refresh = await db.query<{ life: number }>(
      `SELECT extract(epoch FROM expires_at - now()) AS life FROM oidc_payloads
       WHERE model = 'RefreshToken' AND id = $1`,
      [tokens.refresh_token],
    );
    near(Number(refresh.rows[0].life), 14 * DAY + 15);
  });

  it("lets the database sleep while a signed-in game's left open: once it knows the player's token and where their games stand, each wait asks it nothing - with a token renewed from the first, too", async () => {
    // A server of its own, top to bottom, with every lookup counted, and
    // waits that are quickly over.
    let queries = 0;
    const counting: Database = {
      ...db,
      query: (text, params) => {
        queries++;
        return db.query(text, params);
      },
    };
    const config = readConfig(testEnv(database.url));
    const provider = createProvider(config, counting);
    const games = createGamesApi({
      provider,
      db: counting,
      origins: [],
      data: await readGameData(),
      changes: new EventEmitter().setMaxListeners(0),
      waitMs: 50,
    });
    const server = createApp(provider, counting, games, logEmail).listen(0);
    await once(server, "listening");
    const signedInTo = base;
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      // Signed in as a player is, for a token just like theirs.
      const idle = await createAccount(db, {
        email: "idle@example.com",
        nickname: "Idle_Ida",
        password: "correct horse",
        confirmPassword: "correct horse",
      });
      assert.ok(idle.ok);
      const browser = new Browser(base);
      const { verifier, address } = await signInPage(browser);
      const submitted = await browser.post(`${address}/sign-in`, {
        email: "idle@example.com",
        password: "correct horse",
      });
      const first = await tokensFor(
        (await browser.follow(submitted)).leftFor,
        verifier,
      );
      const renewed = await fetch(`${base}/token`, {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: first.refresh_token,
          client_id: GAME_CLIENT_ID,
        }),
      });
      assert.equal(renewed.status, 200);
      const second = (await renewed.json()) as { access_token: string };

      for (const token of [first.access_token, second.access_token]) {
        const wait = async () =>
          (
            await fetch(`${base}/games?after=0`, {
              headers: { authorization: `Bearer ${token}` },
            })
          ).status;
        assert.equal(await wait(), 204);
        const looked = queries;
        assert.equal(await wait(), 204);
        assert.equal(queries, looked, "the second wait asked nothing");
      }
    } finally {
      base = signedInTo;
      server.close();
      await once(server, "close");
    }
  });

  it("keeps the game signed in: a refresh token trades for a fresh pair, each one only once", async () => {
    const browser = new Browser(base);
    const { verifier, address } = await signInPage(browser);
    const submitted = await browser.post(`${address}/sign-in`, {
      email: ADA.email,
      password: ADA.password,
    });
    const first = await tokensFor(
      (await browser.follow(submitted)).leftFor,
      verifier,
    );
    assert.equal(typeof first.refresh_token, "string");

    /** Trades `refreshToken` at /token from the game's site, as the game does. */
    const renew = (refreshToken: string) =>
      fetch(`${base}/token`, {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          origin: new URL(TEST_REDIRECT_URI).origin,
        },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: refreshToken,
          client_id: GAME_CLIENT_ID,
        }),
      });
    const renewed = await renew(first.refresh_token);
    assert.equal(renewed.status, 200);
    assert.equal(
      renewed.headers.get("access-control-allow-origin"),
      new URL(TEST_REDIRECT_URI).origin,
    );
    const second = (await renewed.json()) as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };
    assert.equal(second.expires_in, 24 * 60 * 60);
    assert.notEqual(second.access_token, first.access_token);
    assert.notEqual(second.refresh_token, first.refresh_token);
    assert.deepEqual(await userinfo(second.access_token), {
      sub: ada.id,
      nickname: "Ada_99",
    });

    // The old one's spent. Using it again, as someone who stole it would,
    // ends the whole sign-in: the new one stops working too.
    const replayed = await renew(first.refresh_token);
    assert.equal(replayed.status, 400);
    assert.equal(
      ((await replayed.json()) as { error: string }).error,
      "invalid_grant",
    );
    assert.equal((await renew(second.refresh_token)).status, 400);
  });

  it("sends the player back to the game, refused, when they cancel", async () => {
    const browser = new Browser(base);
    const { address } = await signInPage(browser);
    const { leftFor } = await browser.follow(
      await browser.post(`${address}/cancel`, {}),
    );
    assert.ok(leftFor);
    assert.equal(`${leftFor.origin}${leftFor.pathname}`, TEST_REDIRECT_URI);
    assert.equal(leftFor.searchParams.get("error"), "access_denied");
    assert.equal(
      leftFor.searchParams.get("error_description"),
      "The player cancelled signing in.",
    );
    assert.equal(leftFor.searchParams.get("state"), "s1");
    assert.equal(leftFor.searchParams.get("code"), null);
  });

  it("says a sign-in has expired when this browser isn't in the middle of it", async () => {
    const stranger = await new Browser(base).go("/interaction/abc123");
    assert.equal(stranger.status, 400);
    assert.match(await stranger.text(), /This sign-in has expired/);

    // A browser in the middle of one sign-in, at another's address.
    const browser = new Browser(base);
    await signInPage(browser);
    const elsewhere = await browser.go("/interaction/abc123");
    assert.equal(elsewhere.status, 400);
    assert.match(await elsewhere.text(), /This sign-in has expired/);
  });

  it("answers each address only the way its page or form uses it", async () => {
    const browser = new Browser(base);
    const { address } = await signInPage(browser);
    for (const [method, path] of [
      ["POST", address],
      ["DELETE", `${address}/sign-in`],
      ["GET", `${address}/cancel`],
      ["PUT", `${address}/sign-up`],
    ]) {
      assert.equal(
        (await browser.go(path, { method })).status,
        405,
        `${method} ${path}`,
      );
    }
  });

  it("has nothing at other addresses under /interaction/", async () => {
    for (const path of [
      "/interaction/",
      "/interaction/a/b/c",
      "/interaction/a/nowhere",
    ]) {
      assert.equal((await new Browser(base).go(path)).status, 404, path);
    }
  });

  it("treats a form posted without its fields as left blank", async () => {
    const browser = new Browser(base);
    const { address } = await signInPage(browser);

    const signInAttempt = await browser.post(`${address}/sign-in`, {});
    assert.equal(signInAttempt.status, 401);
    assert.ok((await signInAttempt.text()).includes(escapeHtml(WRONG)));

    const signUpAttempt = await browser.post(`${address}/sign-up`, {});
    assert.equal(signUpAttempt.status, 400);
    const html = await signUpAttempt.text();
    for (const problem of ["look like an email", "4 to 16", "at least 8"]) {
      assert.ok(html.includes(problem), problem);
    }
  });

  it(`refuses a form over ${MAX_FORM_BYTES / 1024} KB`, async () => {
    const browser = new Browser(base);
    const { address } = await signInPage(browser);
    const page = await browser.post(`${address}/sign-in`, {
      email: ADA.email,
      password: "x".repeat(MAX_FORM_BYTES),
    });
    assert.equal(page.status, 413);
  });

  it("logs an upload cut off midway, and carries on", async () => {
    const browser = new Browser(base);
    const { address } = await signInPage(browser);
    const logged = mock.method(console, "error", () => {});
    const upload = httpRequest(`${base}${address}/sign-in`, {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "content-length": "1000",
        cookie: `_interaction=${browser.cookie("_interaction")}; _interaction.sig=${browser.cookie("_interaction.sig")}`,
      },
    });
    upload.on("error", () => {});
    upload.write("email=ada");
    await new Promise((resolve) => setTimeout(resolve, 100));
    upload.destroy();
    await eventually(() =>
      logged.mock.calls.some(
        (call) => call.arguments[0] === "Sign-in page failed:",
      ),
    );
    logged.mock.restore();
    assert.equal((await fetch(`${base}/health`)).status, 200);
  });

  it("shows an error page, and logs it, when the database fails mid-sign-in", async (t) => {
    const failing = await startTestDatabase();
    const server = await main(testEnv(failing.url));
    t.after(() => server.close());
    const browser = new Browser(`http://127.0.0.1:${server.port}`);
    const { address } = await signInPage(browser);
    // (Stopping the database also logs its dropped idle connections.)
    const logged = mock.method(console, "error", () => {});
    t.after(() => logged.mock.restore());
    await failing.stop();
    const page = await browser.go(address);
    assert.equal(page.status, 500);
    assert.match(await page.text(), /Something went wrong/);
    assert.ok(
      logged.mock.calls.some(
        (call) => call.arguments[0] === "Sign-in page failed:",
      ),
    );
  });

  it("shows its own page for the provider's errors", async () => {
    const page = await new Browser(base).go(
      `/auth?client_id=someone-else&response_type=code&scope=openid`,
      { headers: { accept: "text/html" } },
    );
    assert.equal(page.status, 400);
    assert.equal(page.headers.get("x-frame-options"), "DENY");
    const html = await page.text();
    assert.match(html, /<h1>Couldn&#39;t sign in<\/h1>/);
    assert.match(
      html,
      /Please go back to the game and try again\. \(invalid_client\)/,
    );
  });

  describe("from a browser (CORS)", () => {
    const GAME_SITE = new URL(TEST_REDIRECT_URI).origin;

    /** A fresh code, traded at /token by a page on `origin`. */
    async function tradeFrom(origin: string) {
      const browser = new Browser(base);
      const { verifier, address } = await signInPage(browser);
      const submitted = await browser.post(`${address}/sign-in`, {
        email: ADA.email,
        password: ADA.password,
      });
      const { leftFor } = await browser.follow(submitted);
      return fetch(`${base}/token`, {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          origin,
        },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code: leftFor!.searchParams.get("code")!,
          redirect_uri: TEST_REDIRECT_URI,
          client_id: GAME_CLIENT_ID,
          code_verifier: verifier,
        }),
      });
    }

    it("lets the game's own pages trade a code and read the player's details", async () => {
      const traded = await tradeFrom(GAME_SITE);
      assert.equal(traded.status, 200);
      assert.equal(
        traded.headers.get("access-control-allow-origin"),
        GAME_SITE,
      );
      const { access_token } = (await traded.json()) as {
        access_token: string;
      };
      const me = await fetch(`${base}/me`, {
        headers: { authorization: `Bearer ${access_token}`, origin: GAME_SITE },
      });
      assert.equal(me.status, 200);
      assert.equal(me.headers.get("access-control-allow-origin"), GAME_SITE);
    });

    it("refuses any other site, and a page that reports no site at all", async () => {
      for (const origin of [
        "https://evil.example.com",
        "http://localhost:9999",
        "null",
      ]) {
        const traded = await tradeFrom(origin);
        assert.equal(traded.status, 400, origin);
        assert.equal(
          traded.headers.get("access-control-allow-origin"),
          null,
          origin,
        );
        assert.match(
          ((await traded.json()) as { error_description: string })
            .error_description,
          /not allowed/,
        );
      }
    });
  });

  it("won't trade a code for tokens without the PKCE verifier", async () => {
    const browser = new Browser(base);
    const { address } = await signInPage(browser);
    const submitted = await browser.post(`${address}/sign-in`, {
      email: ADA.email,
      password: ADA.password,
    });
    const { leftFor } = await browser.follow(submitted);
    const response = await fetch(`${base}/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: leftFor!.searchParams.get("code")!,
        redirect_uri: TEST_REDIRECT_URI,
        client_id: GAME_CLIENT_ID,
        code_verifier: randomBytes(32).toString("base64url"),
      }),
    });
    assert.equal(response.status, 400);
    assert.equal(
      ((await response.json()) as { error: string }).error,
      "invalid_grant",
    );
  });
});
