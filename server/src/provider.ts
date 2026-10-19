// The OAuth 2.0 / OpenID Connect sign-in server, built on oidc-provider.
// The game is its one client. It signs players in on this server's own
// pages and gets tokens back; the player's password never passes through
// the game.
import Provider, { type Configuration } from "oidc-provider";
import { postgresAdapter } from "./adapter.js";
import type { Config } from "./config.js";
import type { Database } from "./database.js";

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
        grant_types: ["authorization_code"],
        response_types: ["code"],
      },
    ],
    jwks: { keys: config.signingKeys },
    cookies: { keys: config.cookieKeys },
    features: {
      // oidc-provider's built-in development login signs anyone in as
      // anyone. The real sign-in pages replace it.
      devInteractions: { enabled: false },
    },
    // There are no accounts yet, so no one can be found. The default would
    // make up an account for any id it was asked about.
    findAccount: () => undefined,
  };
}
