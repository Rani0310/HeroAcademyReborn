import { test, afterEach, beforeEach, mock } from "node:test";
import { deepEqual, equal, match, ok } from "node:assert/strict";

import {
  accessToken,
  browserSignInDeps,
  CLIENT_ID,
  forgetPlayer,
  PLAYER_KEY,
  RENEW_EARLY_MS,
  signInFailedMessage,
  rememberedPlayer,
  rememberedTokens,
  rememberPlayer,
  rememberTokens,
  SIGN_IN_CHANNEL,
  signIn,
  TOKENS_KEY,
  WINDOW_CHECK_MS,
  type SignInDeps,
  type SignInReply,
  type SignInResult,
} from "../account.js";
import { LIVE_ACCOUNTS_SERVER, LOCAL_ACCOUNTS_SERVER } from "../config.js";
import { breakStorage, clearStorage, cutOff, mockFetch } from "./test-utils.js";

const SERVER = "https://auth.example.com";
const RETURN = "https://play.example.com/signed-in.html";
const PLAYER = { sub: "id-1", nickname: "Ada_99" };
/** The stand-in clock's time: every sign-in and renewal happens now. */
const NOW = 1_700_000_000_000;
/** What signing in leaves the game holding, from the stand-in server's /token. */
const SIGNED_IN = {
  access: "at-1",
  refresh: "rt-1",
  expiresAt: NOW + 3600_000,
};

// Every sign-in checks its window on a timer: a real one would keep the
// test process alive after a test that leaves a sign-in unfinished.
beforeEach(() => {
  mock.timers.enable({ apis: ["setInterval"] });
});

afterEach(() => {
  mock.restoreAll();
  mock.timers.reset();
});

/** The raw bytes a URL-safe base64 text holds. */
function decode(text: string): number[] {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  return [...atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4))].map(
    (c) => c.charCodeAt(0),
  );
}

/** The SHA-256 of `text`, worked out separately from account.ts. */
async function sha256(text: string): Promise<number[]> {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
    ),
  ];
}

/**
 * Waits until `check` passes, letting real I/O (crypto.subtle) finish. It
 * gives up by the clock, not after so many turns of the event loop: a
 * thousand turns can pass in a few ms, before a busy machine (GitHub's)
 * has got round to the hash.
 */
async function until(check: () => boolean): Promise<void> {
  const giveUpAt = performance.now() + 10_000;
  while (!check() && performance.now() < giveUpAt) {
    await new Promise((resolve) => setImmediate(resolve));
  }
  ok(check(), "timed out");
}

/** A stand-in browser: the window it opened, the channel, and every request made. */
function fakeBrowser(
  answers: {
    token?: () => Response | Promise<Response>;
    me?: () => Response | Promise<Response>;
  } = {},
) {
  const opened = { location: { href: "" }, closed: false };
  const channel = {
    onmessage: null as ((event: MessageEvent) => void) | null,
    closed: false,
    close() {
      this.closed = true;
    },
  };
  const requests: { url: string; init: RequestInit }[] = [];
  let windowsOpened = 0;
  const deps: SignInDeps = {
    openWindow: () => {
      windowsOpened++;
      return opened;
    },
    listen: () => channel,
    fetch: (async (url: string, init: RequestInit) => {
      requests.push({ url, init });
      if (url === `${SERVER}/token`) {
        return answers.token
          ? answers.token()
          : Response.json({
              access_token: "at-1",
              refresh_token: "rt-1",
              expires_in: 3600,
              token_type: "Bearer",
            });
      }
      return answers.me ? answers.me() : Response.json(PLAYER);
    }) as typeof fetch,
    server: SERVER,
    returnAddress: RETURN,
    now: () => NOW,
  };
  return {
    deps,
    opened,
    channel,
    requests,
    windowsOpened: () => windowsOpened,
    /** The sign-in request the window was sent to, once it has been. */
    async request(): Promise<URLSearchParams> {
      await until(() => opened.location.href !== "");
      return new URL(opened.location.href).searchParams;
    },
    reply(reply: Partial<SignInReply>) {
      channel.onmessage!({
        data: { state: null, code: null, error: null, ...reply },
      } as MessageEvent);
    },
  };
}

test("signIn opens the sign-in window straight away, inside the press, before anything is awaited", () => {
  const browser = fakeBrowser();
  void signIn(browser.deps, "sign-in");
  equal(browser.windowsOpened(), 1);
});

test("signIn says the window was blocked when the browser wouldn't open it, and goes no further", async () => {
  const browser = fakeBrowser();
  let listened = false;
  const result = await signIn(
    {
      ...browser.deps,
      openWindow: () => null,
      listen: () => {
        listened = true;
        return browser.channel;
      },
    },
    "sign-in",
  );
  deepEqual(result, { ok: false, reason: "blocked" });
  equal(listened, false);
  deepEqual(browser.requests, []);
});

test("signIn sends the window to the server's sign-in page: return address, PKCE and a state", async () => {
  const browser = fakeBrowser();
  void signIn(browser.deps, "sign-in");
  const params = await browser.request();
  const url = new URL(browser.opened.location.href);
  equal(`${url.origin}${url.pathname}`, `${SERVER}/auth`);
  equal(params.get("client_id"), CLIENT_ID);
  equal(params.get("redirect_uri"), RETURN);
  equal(params.get("response_type"), "code");
  equal(params.get("scope"), "openid profile");
  // Always asks for the password, even if the sign-in server still
  // remembers a player who has since logged out here.
  equal(params.get("prompt"), "login");
  equal(params.get("code_challenge_method"), "S256");
  // 32 bytes of SHA-256, and 16 random bytes, as URL-safe base64.
  match(params.get("code_challenge")!, /^[\w-]{43}$/);
  match(params.get("state")!, /^[\w-]{22}$/);
});

test("signIn for Create Account opens on signing up: OpenID's prompt=create", async () => {
  const browser = fakeBrowser();
  void signIn(browser.deps, "sign-up");
  const params = await browser.request();
  equal(params.get("prompt"), "create");
});

test("signIn makes a fresh state and challenge every time", async () => {
  const first = fakeBrowser();
  const second = fakeBrowser();
  void signIn(first.deps, "sign-in");
  void signIn(second.deps, "sign-in");
  const [a, b] = [await first.request(), await second.request()];
  ok(a.get("state") !== b.get("state"));
  ok(a.get("code_challenge") !== b.get("code_challenge"));
});

test("signIn trades the code with the verifier its challenge was made from, then asks who the player is", async () => {
  const browser = fakeBrowser();
  const pending = signIn(browser.deps, "sign-in");
  const params = await browser.request();
  browser.reply({ state: params.get("state"), code: "code-1" });

  // And the tokens to play online with: the access token runs out an hour
  // (the server's expires_in) from now.
  deepEqual(await pending, {
    ok: true,
    player: { id: "id-1", nickname: "Ada_99" },
    tokens: SIGNED_IN,
  });
  ok(browser.channel.closed, "stops listening");

  const [token, me] = browser.requests;
  equal(token.url, `${SERVER}/token`);
  equal(token.init.method, "POST");
  const body = token.init.body as URLSearchParams;
  equal(body.get("grant_type"), "authorization_code");
  equal(body.get("code"), "code-1");
  equal(body.get("redirect_uri"), RETURN);
  equal(body.get("client_id"), CLIENT_ID);
  deepEqual(
    decode(params.get("code_challenge")!),
    await sha256(body.get("code_verifier")!),
  );

  equal(me.url, `${SERVER}/me`);
  deepEqual(me.init.headers, { authorization: "Bearer at-1" });
  equal(browser.requests.length, 2);
});

test("signIn ignores replies meant for another sign-in", async () => {
  const browser = fakeBrowser();
  let result: SignInResult | undefined;
  void signIn(browser.deps, "sign-in").then((r) => (result = r));
  const params = await browser.request();
  browser.reply({ state: "someone-elses", code: "not-ours" });
  await new Promise((resolve) => setImmediate(resolve));
  equal(result, undefined);
  equal(browser.requests.length, 0);

  browser.reply({ state: params.get("state"), code: "ours" });
  await until(() => result !== undefined);
  equal((browser.requests[0].init.body as URLSearchParams).get("code"), "ours");
});

test("signIn counts the window being closed without a reply as cancelled, after one more check", async () => {
  const browser = fakeBrowser();
  let result: SignInResult | undefined;
  void signIn(browser.deps, "sign-in").then((r) => (result = r));
  await browser.request();

  mock.timers.tick(WINDOW_CHECK_MS);
  browser.opened.closed = true;
  mock.timers.tick(WINDOW_CHECK_MS);
  await new Promise((resolve) => setImmediate(resolve));
  equal(result, undefined, "a reply may still be on its way");

  mock.timers.tick(WINDOW_CHECK_MS);
  await until(() => result !== undefined);
  deepEqual(result, { ok: false, reason: "cancelled" });
  ok(browser.channel.closed);
  deepEqual(browser.requests, []);
});

test("signIn takes a reply that arrives just after the window closed", async () => {
  const browser = fakeBrowser();
  const pending = signIn(browser.deps, "sign-in");
  const params = await browser.request();
  browser.opened.closed = true;
  mock.timers.tick(WINDOW_CHECK_MS);
  browser.reply({ state: params.get("state"), code: "code-1" });
  deepEqual(await pending, {
    ok: true,
    player: { id: "id-1", nickname: "Ada_99" },
    tokens: SIGNED_IN,
  });
});

test("signIn counts the sign-in page's Cancel as cancelled, and any other refusal as failed", async () => {
  for (const [error, reason] of [
    ["access_denied", "cancelled"],
    ["server_error", "failed"],
    ["invalid_request", "failed"],
  ]) {
    const browser = fakeBrowser();
    const pending = signIn(browser.deps, "sign-in");
    const params = await browser.request();
    browser.reply({ state: params.get("state"), error });
    deepEqual(await pending, { ok: false, reason }, error);
    deepEqual(browser.requests, []);
  }
});

test("signIn tells an unreachable server apart from one that refuses", async () => {
  const unreachable = () => Promise.reject(new TypeError("Failed to fetch"));
  for (const [answers, reason, requests] of [
    [{ token: unreachable }, "unreachable", 1],
    [{ me: unreachable }, "unreachable", 2],
    [
      {
        token: () => Response.json({ error: "invalid_grant" }, { status: 400 }),
      },
      "failed",
      1,
    ],
    [
      { me: () => Response.json({ error: "invalid_token" }, { status: 401 }) },
      "failed",
      2,
    ],
  ] as const) {
    const browser = fakeBrowser(answers);
    const pending = signIn(browser.deps, "sign-in");
    const params = await browser.request();
    browser.reply({ state: params.get("state"), code: "code-1" });
    deepEqual(await pending, { ok: false, reason }, reason);
    equal(browser.requests.length, requests);
  }
});

test("browserSignInDeps uses the browser's window, a BroadcastChannel, fetch, and the configured server", async () => {
  const opened: unknown[][] = [];
  const window_ = {} as Window;
  mock.method(window, "open", (...args: unknown[]) => {
    opened.push(args);
    return window_;
  });
  const deps = browserSignInDeps();

  equal(deps.openWindow(), window_);
  deepEqual(opened, [
    ["", "hero-academy-sign-in", "popup,width=480,height=720"],
  ]);

  const channel = deps.listen() as BroadcastChannel;
  ok(channel instanceof BroadcastChannel);
  equal(channel.name, SIGN_IN_CHANNEL);
  channel.close();

  const restore = mockFetch({ "https://example.com/x": "fetched" });
  equal(await (await deps.fetch("https://example.com/x")).text(), "fetched");
  restore();

  // The test page is at https://localhost/.
  equal(deps.server, LOCAL_ACCOUNTS_SERVER);
  equal(deps.returnAddress, new URL("signed-in.html", location.href).href);
  mock.method(Date, "now", () => 1234);
  equal(deps.now(), 1234);
});

test("browserSignInDeps: the page's own host picks the server; the live site comes back to its own signed-in.html", () => {
  const testPage = globalThis.location;
  const livePage = (url: string) =>
    Object.defineProperty(globalThis, "location", {
      configurable: true,
      writable: true,
      value: new URL(url),
    });
  try {
    livePage("https://heroacademyreborn.pages.dev/index.html?screen=games");
    const deps = browserSignInDeps();
    equal(deps.server, LIVE_ACCOUNTS_SERVER);
    // must match GAME_REDIRECT_URIS on the live server
    equal(
      deps.returnAddress,
      "https://heroacademyreborn.pages.dev/signed-in.html",
    );
    // serve.py's page, port and all, is still this machine
    livePage("http://localhost:8000/index.html");
    equal(browserSignInDeps().server, LOCAL_ACCOUNTS_SERVER);
  } finally {
    Object.defineProperty(globalThis, "location", {
      configurable: true,
      writable: true,
      value: testPage,
    });
  }
});

test("rememberPlayer and rememberedPlayer: this browser remembers who's signed in (who, not tokens)", () => {
  clearStorage();
  equal(rememberedPlayer(), null);
  rememberPlayer({ id: "id-1", nickname: "Ada_99" });
  deepEqual(rememberedPlayer(), { id: "id-1", nickname: "Ada_99" });
  deepEqual(JSON.parse(localStorage.getItem(PLAYER_KEY)!), {
    id: "id-1",
    nickname: "Ada_99",
  });
  rememberPlayer({ id: "id-2", nickname: "Bea" });
  deepEqual(rememberedPlayer(), { id: "id-2", nickname: "Bea" });
  clearStorage();
});

test("rememberedPlayer: anything stored that isn't a player counts as nobody", () => {
  for (const stored of [
    "not json",
    "5",
    "null",
    '"Ada"',
    "{}",
    '{"id":"id-1"}',
    '{"nickname":"Ada_99"}',
    '{"id":1,"nickname":"Ada_99"}',
    '{"id":"id-1","nickname":["Ada_99"]}',
  ]) {
    localStorage.setItem(PLAYER_KEY, stored);
    equal(rememberedPlayer(), null, stored);
  }
  localStorage.setItem(
    PLAYER_KEY,
    '{"id":"id-1","nickname":"Ada_99","token":"x"}',
  );
  deepEqual(
    rememberedPlayer(),
    { id: "id-1", nickname: "Ada_99" },
    "only who, nothing more",
  );
  clearStorage();
});

test("rememberPlayer and rememberedPlayer: a browser that won't let us store anything means nobody, without failing", () => {
  const restore = breakStorage();
  try {
    rememberPlayer({ id: "id-1", nickname: "Ada_99" });
    equal(rememberedPlayer(), null);
  } finally {
    restore();
  }
});

test("forgetPlayer: Log Out - this browser forgets who was signed in, and their tokens", () => {
  rememberPlayer({ id: "id-1", nickname: "Ada_99" });
  rememberTokens(SIGNED_IN);
  forgetPlayer();
  equal(rememberedPlayer(), null);
  equal(rememberedTokens(), null);
  equal(localStorage.getItem(PLAYER_KEY), null);
  equal(localStorage.getItem(TOKENS_KEY), null);
  forgetPlayer();
  equal(rememberedPlayer(), null);
});

// --- Tokens -------------------------------------------------------------

test("rememberTokens and rememberedTokens: this browser keeps the tokens, apart from who it is", () => {
  clearStorage();
  equal(rememberedTokens(), null);
  rememberTokens(SIGNED_IN);
  deepEqual(rememberedTokens(), SIGNED_IN);
  deepEqual(JSON.parse(localStorage.getItem(TOKENS_KEY)!), SIGNED_IN);
  equal(localStorage.getItem(PLAYER_KEY), null);
  clearStorage();
});

test("rememberedTokens: anything stored that isn't tokens counts as none, and it's read afresh each time", () => {
  for (const stored of [
    "not json",
    "null",
    "{}",
    '{"access":"a","refresh":"r"}',
    '{"access":"a","refresh":"r","expiresAt":"soon"}',
    '{"access":1,"refresh":"r","expiresAt":5}',
    '{"access":"a","refresh":null,"expiresAt":5}',
  ]) {
    localStorage.setItem(TOKENS_KEY, stored);
    equal(rememberedTokens(), null, stored);
  }
  // Another tab renewing them shows up here at once.
  localStorage.setItem(
    TOKENS_KEY,
    '{"access":"a","refresh":"r","expiresAt":5,"extra":true}',
  );
  deepEqual(rememberedTokens(), { access: "a", refresh: "r", expiresAt: 5 });
  clearStorage();
});

test("rememberTokens: a browser that won't store them keeps them until the page closes, and Log Out drops them", () => {
  const restore = breakStorage();
  try {
    rememberTokens(SIGNED_IN);
    deepEqual(rememberedTokens(), SIGNED_IN);
    forgetPlayer();
    equal(rememberedTokens(), null);
  } finally {
    restore();
  }
});

/** A stand-in server's /token for renewals: each answer in turn, and every request made. */
function renewals(...answers: (() => Response | Promise<Response>)[]) {
  const requests: { url: string; init: RequestInit }[] = [];
  let time = NOW;
  return {
    requests,
    setTime: (t: number) => (time = t),
    deps: {
      server: SERVER,
      now: () => time,
      fetch: (async (url: string, init: RequestInit) => {
        requests.push({ url, init });
        return answers.shift()!();
      }) as typeof fetch,
    },
  };
}

const RENEWED = () =>
  Response.json({
    access_token: "at-2",
    refresh_token: "rt-2",
    expires_in: 3600,
    token_type: "Bearer",
  });

test("accessToken: the access token held, until a minute before it runs out", async () => {
  clearStorage();
  rememberTokens(SIGNED_IN);
  const server = renewals();
  server.setTime(SIGNED_IN.expiresAt - RENEW_EARLY_MS - 1);
  deepEqual(await accessToken(server.deps), { ok: true, token: "at-1" });
  deepEqual(server.requests, []);
  equal(RENEW_EARLY_MS, 60_000);
  clearStorage();
});

test("accessToken: then trades the refresh token for a fresh pair, and keeps them", async () => {
  clearStorage();
  rememberTokens(SIGNED_IN);
  const server = renewals(RENEWED);
  const at = SIGNED_IN.expiresAt - RENEW_EARLY_MS;
  server.setTime(at);
  deepEqual(await accessToken(server.deps), { ok: true, token: "at-2" });
  deepEqual(rememberedTokens(), {
    access: "at-2",
    refresh: "rt-2",
    expiresAt: at + 3600_000,
  });
  const [request] = server.requests;
  equal(request.url, `${SERVER}/token`);
  equal(request.init.method, "POST");
  const body = request.init.body as URLSearchParams;
  deepEqual(Object.fromEntries(body), {
    grant_type: "refresh_token",
    refresh_token: "rt-1",
    client_id: CLIENT_ID,
  });
  // The fresh one is good from here.
  deepEqual(await accessToken(server.deps), { ok: true, token: "at-2" });
  equal(server.requests.length, 1);
  clearStorage();
});

test("accessToken: requests that need a renewal at once share one, as a refresh token works once", async () => {
  clearStorage();
  rememberTokens(SIGNED_IN);
  const server = renewals(RENEWED, RENEWED);
  server.setTime(SIGNED_IN.expiresAt);
  const [a, b] = await Promise.all([
    accessToken(server.deps),
    accessToken(server.deps),
  ]);
  deepEqual(a, { ok: true, token: "at-2" });
  deepEqual(b, { ok: true, token: "at-2" });
  equal(server.requests.length, 1);
  // Once it's done, a later renewal is a new one.
  server.setTime(NOW + 10 * 3600_000);
  await accessToken(server.deps);
  equal(server.requests.length, 2);
  clearStorage();
});

test("accessToken: signed out with no tokens, or once the server refuses to renew them - which forgets them, but not who it was", async () => {
  clearStorage();
  const none = renewals();
  deepEqual(await accessToken(none.deps), { ok: false, reason: "signed-out" });
  deepEqual(none.requests, []);

  rememberPlayer({ id: "id-1", nickname: "Ada_99" });
  rememberTokens(SIGNED_IN);
  const refused = renewals(() =>
    Response.json({ error: "invalid_grant" }, { status: 400 }),
  );
  refused.setTime(SIGNED_IN.expiresAt);
  deepEqual(await accessToken(refused.deps), {
    ok: false,
    reason: "signed-out",
  });
  equal(rememberedTokens(), null);
  deepEqual(rememberedPlayer(), { id: "id-1", nickname: "Ada_99" });
  clearStorage();
});

test("accessToken: an unreachable or failing server keeps the tokens for another try", async () => {
  for (const answer of [
    () => Promise.reject(new TypeError("Failed to fetch")),
    () => new Response("down", { status: 503 }),
    () => new Response("oops", { status: 500 }),
    cutOff,
  ]) {
    clearStorage();
    rememberTokens(SIGNED_IN);
    const server = renewals(answer);
    server.setTime(SIGNED_IN.expiresAt);
    deepEqual(await accessToken(server.deps), {
      ok: false,
      reason: "unreachable",
    });
    deepEqual(rememberedTokens(), SIGNED_IN);
  }
  clearStorage();
});

test("accessToken: a renewal that never ends is given up on after 2 minutes, keeping the tokens for another try", async () => {
  const limit = new AbortController();
  const limits: number[] = [];
  mock.method(AbortSignal, "timeout", (ms: number) => {
    limits.push(ms);
    return limit.signal;
  });
  clearStorage();
  rememberTokens(SIGNED_IN);
  const lost = renewals(
    () =>
      new Promise((_, reject) =>
        limit.signal.addEventListener("abort", () =>
          reject(limit.signal.reason),
        ),
      ),
    RENEWED,
  );
  lost.setTime(SIGNED_IN.expiresAt);
  const renewing = accessToken(lost.deps);
  equal(lost.requests[0]!.init.signal, limit.signal);
  deepEqual(limits, [120_000]);
  limit.abort();
  deepEqual(await renewing, { ok: false, reason: "unreachable" });
  deepEqual(rememberedTokens(), SIGNED_IN);
  deepEqual(await accessToken(lost.deps), { ok: true, token: "at-2" });
  clearStorage();
});

test("accessToken: a renewal refused on a browser that won't store anything drops the page's copy", async () => {
  const restore = breakStorage();
  try {
    rememberTokens(SIGNED_IN);
    const server = renewals(() =>
      Response.json({ error: "invalid_grant" }, { status: 400 }),
    );
    server.setTime(SIGNED_IN.expiresAt);
    await accessToken(server.deps);
    equal(rememberedTokens(), null);
  } finally {
    restore();
  }
});

test("forgetPlayer: a browser that won't let us touch storage doesn't make it fail", () => {
  const restore = breakStorage();
  try {
    forgetPlayer();
    equal(rememberedPlayer(), null);
  } finally {
    restore();
  }
});

test("signInFailedMessage: tells the player why a sign-in didn't work", () => {
  equal(
    signInFailedMessage("blocked"),
    "Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.",
  );
  equal(signInFailedMessage("cancelled"), "Sign-in cancelled.");
  equal(
    signInFailedMessage("unreachable"),
    "Can't reach the Hero Academy servers right now. You can still play offline.",
  );
  equal(
    signInFailedMessage("failed"),
    "Signing in didn't work. Please try again.",
  );
});
