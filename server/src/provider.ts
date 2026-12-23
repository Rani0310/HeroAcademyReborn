// The OAuth 2.0 / OpenID Connect sign-in server, built on oidc-provider.
// The game is its one client. It signs players in on this server's own
// pages and gets tokens back; the player's password never passes through
// the game.
import Provider, { interactionPolicy, type Configuration } from "oidc-provider";
import { postgresAdapter } from "./adapter.js";
import { findAccount } from "./accounts.js";
import type { Config } from "./config.js";
import type { Database } from "./database.js";
import { messagePage, PAGE_HEADERS } from "./pages.js";

/**
 * How many seconds apart the server's clock and a token's can be
 * (oidc-provider's own default, set here so the adapter keeps records
 * exactly as long as the provider will still accept them).
 */
export const CLOCK_TOLERANCE = 15;

/** The game's name with the sign-in server: every sign-in request carries it. */
export const GAME_CLIENT_ID = "hero-academy";

export function createProvider(config: Config, db: Database): Provider {
  const provider = new Provider(
    config.issuer,
    providerConfiguration(config, db),
  );
  // On Render, HTTPS ends at Render's proxy, which tells the server the
  // original address in X-Forwarded-* headers. Trusting them is what
  // marks the sign-in cookies Secure.
  provider.proxy = true;
  return provider;
}

/** oidc-provider's settings for this server. */
export function providerConfiguration(
  config: Config,
  db: Database,
): Configuration {
  return {
    adapter: postgresAdapter(db, CLOCK_TOLERANCE),
    clockTolerance: CLOCK_TOLERANCE,
    clients: [
      {
        client_id: GAME_CLIENT_ID,
        client_name: "Hero Academy",
        // A public client: the game ships to players, so it can't keep a
        // secret. That makes PKCE compulsory (oidc-provider requires it
        // for every client that has no secret).
        token_endpoint_auth_method: "none",
        redirect_uris: config.redirectUris,
        // Refresh tokens let the game stay signed in past an access
        // token's day without asking for the password again.
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
      },
    ],
    jwks: { keys: config.signingKeys },
    cookies: { keys: config.cookieKeys },
    features: {
      // oidc-provider's built-in development login signs anyone in as
      // anyone. Our own pages (interactions.ts) replace it.
      devInteractions: { enabled: false },
    },
    interactions: { policy: signInSteps() },
    // The game is our own, so it always gets a refresh token (rather than
    // only when it asks for offline_access, oidc-provider's default, which
    // would also mean a consent step). A public client's refresh token is
    // swapped for a new one each time it's used (oidc-provider's default
    // rotateRefreshToken), and one used twice ends the whole sign-in.
    async issueRefreshToken(_ctx, client) {
      return client.grantTypeAllowed("refresh_token");
    },
    // The game's tokens last their own lifetimes, not just as long as the
    // sign-in server's session in the browser they came from
    // (oidc-provider's default without offline_access). Tied to it, every
    // check of a token looks that session up as well - so a game left open,
    // asking every 25s, kept the database awake round the clock (2026-12-18;
    // adapter.ts remembers the tokens, not the sessions).
    expiresWithSession: () => false,
    // Only the game's own pages (the sites its return addresses are on)
    // may call the token and player-info endpoints from a browser. (The
    // game's client only takes http(s) return addresses, so none is on the
    // "null" site a sandboxed page reports. Native apps, with their own
    // address schemes, will need a client of their own.)
    clientBasedCORS(_ctx, origin, client) {
      return client.redirectUris!.some((uri) => new URL(uri).origin === origin);
    },
    // What each scope lets the game learn about the player.
    claims: {
      openid: ["sub"],
      profile: ["nickname"],
      email: ["email", "email_verified"],
    },
    async findAccount(_ctx, id) {
      const account = await findAccount(db, id);
      return (
        account && {
          accountId: account.id,
          claims: () => ({
            sub: account.id,
            nickname: account.nickname,
            email: account.email,
            // Nothing proves a player owns their email until verification
            // emails exist.
            email_verified: false,
          }),
        }
      );
    },
    // Lifetimes in seconds. These are oidc-provider's defaults (but for
    // AccessToken), set here so they're a decision rather than a warning at
    // startup.
    ttl: {
      /** How long a player has to finish signing in. */
      Interaction: HOUR,
      /** How long this browser stays signed in to the sign-in server. */
      Session: 14 * DAY,
      /** How long the game keeps what it was allowed without asking again. */
      Grant: 14 * DAY,
      /**
       * A day, not the default hour: every game left open renews its token
       * as it runs out, and each renewal wakes the database.
       */
      AccessToken: DAY,
      IdToken: HOUR,
      /** How long the game can stay signed in without the password: as long as its grant. */
      RefreshToken: 14 * DAY,
    },
    // Errors the provider shows itself (a bad link, say) get our page.
    // (The provider has already set the status.)
    renderError(ctx, out) {
      ctx.set(PAGE_HEADERS);
      ctx.body = messagePage(
        "Couldn't sign in",
        `Please go back to the game and try again. (${out.error})`,
      );
    },
  };
}

/**
 * The steps of a sign-in: oidc-provider's own (sign in, then consent), with
 * a "create" step ahead of them that the game can ask for - prompt=create,
 * OpenID's way to start a sign-in at signing up (its Create Account). Asked
 * for, it's always shown, as the sign-up page (interactions.ts).
 */
function signInSteps() {
  const steps = interactionPolicy.base();
  steps.add(
    new interactionPolicy.Prompt({ name: "create", requestable: true }),
    0,
  );
  return steps;
}

const HOUR = 60 * 60;
const DAY = 24 * HOUR;
