// Signing in to a Hero Academy account, over OAuth 2.0 with PKCE against
// the sign-in server (server/ in this repo). Connect! opens the server's
// sign-in page in a window of its own; when the player is done, that window
// lands on signed-in.html, which hands the result back here (signed-in.ts)
// and closes. The game then trades the one-time code for tokens and asks
// who the player is. Nothing in the game waits on this: it only ever starts
// from a press of Connect!, so playing offline is never affected.
//
// The tokens are kept, for the games the player plays online: an access
// token for each request to the server (good for a day), and a refresh
// token that trades for a fresh pair when it runs out (good for 14 days,
// and only once each) - see accessToken.
import { accountsServer, SIGN_IN_RETURN_PAGE } from "./config.js";

/** The game's name with the sign-in server (its GAME_CLIENT_ID). */
export const CLIENT_ID = "hero-academy";
/** What the game asks to learn about the player: who they are, and their nickname. */
export const SCOPE = "openid profile";
/** Where signed-in.html posts the result, for the game's window to hear. */
export const SIGN_IN_CHANNEL = "hero-academy-sign-in";
/** How often the game checks whether the player closed the sign-in window. */
export const WINDOW_CHECK_MS = 500;

export interface Player {
  /** Never changes, unlike the nickname. */
  id: string;
  nickname: string;
}

/** Where this browser remembers who's signed in. */
export const PLAYER_KEY = "heroacademy:player";
/** Where it keeps their tokens. */
export const TOKENS_KEY = "heroacademy:tokens";

/** What signing in leaves the game holding, to play online with. */
export interface Tokens {
  /** Sent with each request to the games server. */
  access: string;
  /** Trades for a fresh pair once `access` runs out; good once. */
  refresh: string;
  /** When `access` runs out, in milliseconds since 1970. */
  expiresAt: number;
}

/**
 * How long before its access token runs out the game trades it in, so a
 * token never runs out on the way to the server.
 */
export const RENEW_EARLY_MS = 60_000;

/**
 * How long a renewal gets before it's given up on as lost, its connection
 * dead: every request waits on it, so one that never ended would stop them
 * all. Long, as the server can take a minute to wake (Render's free plan),
 * and a renewal that got there after all has spent its refresh token: the
 * player would have to sign in again.
 */
export const RENEW_LIMIT_MS = 120_000;

/**
 * The player signed in on this browser, or null. Anything stored that
 * isn't a player (or storage the browser won't let us read) counts as
 * nobody.
 */
export function rememberedPlayer(): Player | null {
  let saved: Partial<Player> | null;
  try {
    saved = JSON.parse(localStorage.getItem(PLAYER_KEY) ?? "null");
  } catch {
    return null;
  }
  return typeof saved?.id === "string" && typeof saved.nickname === "string"
    ? { id: saved.id, nickname: saved.nickname }
    : null;
}

/** Forgets who's signed in on this browser, and their tokens (Log Out), if it can. */
export function forgetPlayer(): void {
  unstoredTokens = null;
  try {
    localStorage.removeItem(PLAYER_KEY);
    localStorage.removeItem(TOKENS_KEY);
  } catch {
    // No storage, so nothing was remembered.
  }
}

/**
 * The tokens, for a browser that won't store them: kept until the page
 * closes, as the app keeps the player.
 */
let unstoredTokens: Tokens | null = null;

/** Keeps `tokens` on this browser, if it can, and until the page closes either way. */
export function rememberTokens(tokens: Tokens): void {
  unstoredTokens = tokens;
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
  } catch {
    // No storage: the page's own copy will do.
  }
}

/**
 * The tokens this browser holds, or null. Read afresh each time, so a
 * renewal in another tab is picked up; anything stored that isn't tokens
 * counts as none.
 */
export function rememberedTokens(): Tokens | null {
  let stored: string | null;
  try {
    stored = localStorage.getItem(TOKENS_KEY);
  } catch {
    // A browser that won't let us read storage: the page's own copy.
    return unstoredTokens;
  }
  let saved: Partial<Tokens> | null;
  try {
    saved = JSON.parse(stored ?? "null");
  } catch {
    return null;
  }
  return typeof saved?.access === "string" &&
    typeof saved.refresh === "string" &&
    typeof saved.expiresAt === "number"
    ? {
        access: saved.access,
        refresh: saved.refresh,
        expiresAt: saved.expiresAt,
      }
    : null;
}

/** Remembers `player` as signed in on this browser, if it can. */
export function rememberPlayer(player: Player): void {
  try {
    localStorage.setItem(
      PLAYER_KEY,
      JSON.stringify({ id: player.id, nickname: player.nickname }),
    );
  } catch {
    // No storage (private browsing, say): signed in until the page closes.
  }
}

export type SignInResult =
  | { ok: true; player: Player; tokens: Tokens }
  | {
      ok: false;
      /**
       * blocked: the browser wouldn't open the sign-in window.
       * cancelled: the player closed it, or pressed Cancel.
       * unreachable: the sign-in server couldn't be reached.
       * failed: the server refused, or answered strangely.
       */
      reason: "blocked" | "cancelled" | "unreachable" | "failed";
    };

/** What the player is told when a sign-in didn't work out. */
export function signInFailedMessage(
  reason: Extract<SignInResult, { ok: false }>["reason"],
): string {
  switch (reason) {
    case "blocked":
      return "Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.";
    case "cancelled":
      return "Sign-in cancelled.";
    case "unreachable":
      return "Can't reach the Hero Academy servers right now. You can still play offline.";
    case "failed":
      return "Signing in didn't work. Please try again.";
  }
}

/** What signed-in.html passes back: the address's own parameters. */
export interface SignInReply {
  state: string | null;
  code: string | null;
  error: string | null;
}

/** The sign-in window, as far as the game needs it. */
export interface SignInWindow {
  location: { href: string };
  readonly closed: boolean;
}

/** Where replies from signed-in.html arrive (a BroadcastChannel). */
export interface ReplyChannel {
  onmessage: ((event: MessageEvent) => void) | null;
  close(): void;
}

/** The browser features a sign-in uses, passed in so tests can stand in for them. */
export interface SignInDeps {
  /** Opens the sign-in window, blank; null if the browser blocked it. */
  openWindow(): SignInWindow | null;
  listen(): ReplyChannel;
  fetch: typeof fetch;
  /** The sign-in server's address. */
  server: string;
  /** signed-in.html's full address, which must be one the server allows. */
  returnAddress: string;
  /** The time, in milliseconds since 1970 (Date.now). */
  now(): number;
}

/** The real browser's. */
export function browserSignInDeps(): SignInDeps {
  return {
    openWindow: () =>
      window.open("", "hero-academy-sign-in", "popup,width=480,height=720"),
    listen: () => new BroadcastChannel(SIGN_IN_CHANNEL),
    fetch: (input, init) => fetch(input, init),
    server: accountsServer(location.hostname),
    returnAddress: new URL(SIGN_IN_RETURN_PAGE, location.href).href,
    now: () => Date.now(),
  };
}

/** Which of the sign-in server's pages a sign-in opens on. */
export type SignInStart = "sign-in" | "sign-up";

/**
 * Signs a player in on the sign-in server's own page, opening on signing
 * in or, for Create Account, signing up (each page links to the other).
 * Call it straight from the press: browsers only open a window for a
 * press, so the window opens before anything is awaited.
 */
export async function signIn(
  deps: SignInDeps,
  start: SignInStart,
): Promise<SignInResult> {
  const signInWindow = deps.openWindow();
  if (!signInWindow) return { ok: false, reason: "blocked" };

  // PKCE: the server only hands out tokens to whoever proves they made this
  // request, by knowing `verifier`. `state` ties the reply to this request.
  const verifier = randomText(32);
  const state = randomText(16);
  const reply = waitForReply(deps.listen(), signInWindow, state);
  signInWindow.location.href = `${deps.server}/auth?${new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: deps.returnAddress,
    response_type: "code",
    scope: SCOPE,
    state,
    code_challenge: await sha256Text(verifier),
    code_challenge_method: "S256",
    // Always ask: the sign-in server may still remember a player who has
    // since logged out here, and signing in here means signing in afresh,
    // perhaps as someone else. Signing up is OpenID's prompt=create, which
    // always asks too.
    prompt: start === "sign-up" ? "create" : "login",
  })}`;

  const answer = await reply;
  if (!answer?.code) {
    // No answer means the window was closed; access_denied is Cancel.
    const cancelled = !answer || answer.error === "access_denied";
    return { ok: false, reason: cancelled ? "cancelled" : "failed" };
  }

  const tokens = await call(deps, `${deps.server}/token`, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: answer.code,
      redirect_uri: deps.returnAddress,
      client_id: CLIENT_ID,
      code_verifier: verifier,
    }),
  });
  if (!tokens.ok) return { ok: false, reason: tokens.reason };
  const held = tokensFrom(await tokens.response.json(), deps.now());

  const details = await call(deps, `${deps.server}/me`, {
    headers: { authorization: `Bearer ${held.access}` },
  });
  if (!details.ok) return { ok: false, reason: details.reason };
  const { sub, nickname } = (await details.response.json()) as {
    sub: string;
    nickname: string;
  };
  return { ok: true, player: { id: sub, nickname }, tokens: held };
}

/** The server's /token answer, as the tokens the game keeps, received at `now`. */
function tokensFrom(
  answer: { access_token: string; refresh_token: string; expires_in: number },
  now: number,
): Tokens {
  return {
    access: answer.access_token,
    refresh: answer.refresh_token,
    expiresAt: now + answer.expires_in * 1000,
  };
}

export type AccessResult =
  | { ok: true; token: string }
  | {
      ok: false;
      /**
       * signed-out: no tokens, or the server refused to renew them (spent,
       * expired, or signed out elsewhere) - only signing in again helps.
       * unreachable: the server couldn't be reached, or failed; the tokens
       * are kept for another try.
       */
      reason: "signed-out" | "unreachable";
    };

/** A renewal under way, which every request waiting on one shares: a refresh token works only once. */
let renewing: Promise<AccessResult> | null = null;

/**
 * An access token to send to the games server: the one held, or, once it's
 * about to run out, a fresh one traded for with the refresh token.
 */
export function accessToken(
  deps: Pick<SignInDeps, "fetch" | "server" | "now">,
): Promise<AccessResult> {
  const held = rememberedTokens();
  if (!held) return Promise.resolve({ ok: false, reason: "signed-out" });
  if (deps.now() < held.expiresAt - RENEW_EARLY_MS) {
    return Promise.resolve({ ok: true, token: held.access });
  }
  renewing ??= renew(deps, held).finally(() => {
    renewing = null;
  });
  return renewing;
}

/** Trades `held`'s refresh token for a fresh pair, and keeps them. */
async function renew(
  deps: Pick<SignInDeps, "fetch" | "server" | "now">,
  held: Tokens,
): Promise<AccessResult> {
  let response: Response;
  try {
    response = await deps.fetch(`${deps.server}/token`, {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: held.refresh,
        client_id: CLIENT_ID,
      }),
      signal: AbortSignal.timeout(RENEW_LIMIT_MS),
    });
  } catch {
    return { ok: false, reason: "unreachable" };
  }
  // A 400 is the server saying no (invalid_grant): the refresh token is
  // spent or expired, so these tokens are no good to anyone now. Anything
  // else that isn't a yes is the server having trouble.
  if (response.status === 400) {
    forgetTokens();
    return { ok: false, reason: "signed-out" };
  }
  if (!response.ok) return { ok: false, reason: "unreachable" };
  // Cut off part way, it's as good as never having got through.
  const answer = await response.json().catch(() => null);
  if (!answer) return { ok: false, reason: "unreachable" };
  const fresh = tokensFrom(answer, deps.now());
  rememberTokens(fresh);
  return { ok: true, token: fresh.access };
}

/** Forgets the tokens, but not who was signed in: their games list can still say whose it is. */
function forgetTokens(): void {
  unstoredTokens = null;
  try {
    localStorage.removeItem(TOKENS_KEY);
  } catch {
    // No storage, so only the page's copy was held.
  }
}

/**
 * The reply carrying `state`, or undefined once the sign-in window has been
 * closed without one. A closed window gets one more check, as its reply
 * can still be on its way.
 */
function waitForReply(
  channel: ReplyChannel,
  signInWindow: SignInWindow,
  state: string,
): Promise<SignInReply | undefined> {
  return new Promise((resolve) => {
    let closedChecks = 0;
    const finish = (reply?: SignInReply) => {
      clearInterval(timer);
      channel.close();
      resolve(reply);
    };
    channel.onmessage = (event) => {
      // Replies to an earlier attempt, from a window left open, don't count.
      if ((event.data as SignInReply).state === state) finish(event.data);
    };
    const timer = setInterval(() => {
      if (signInWindow.closed && ++closedChecks > 1) finish();
    }, WINDOW_CHECK_MS);
  });
}

/** Fetches `url`: a failure to reach the server and a refusal are told apart. */
async function call(
  deps: SignInDeps,
  url: string,
  init: RequestInit,
): Promise<
  | { ok: true; response: Response }
  | { ok: false; reason: "unreachable" | "failed" }
> {
  let response: Response;
  try {
    response = await deps.fetch(url, init);
  } catch {
    return { ok: false, reason: "unreachable" };
  }
  return response.ok ? { ok: true, response } : { ok: false, reason: "failed" };
}

/** `bytes` random bytes, as URL-safe base64 text. */
function randomText(bytes: number): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

/** The SHA-256 of `text`, as URL-safe base64: PKCE's S256 challenge. */
async function sha256Text(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return base64Url(new Uint8Array(digest));
}

function base64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
