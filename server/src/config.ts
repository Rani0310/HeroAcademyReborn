// Every setting the server needs, read from environment variables so the
// same build runs locally, on Render, or anywhere else. Nothing here has a
// production default: a missing value stops the server at startup, rather
// than it quietly running with keys that change on every deploy.
import type { JWK } from "oidc-provider";
import { looksLikeEmail } from "./accounts.js";
import type { BrevoSettings } from "./email.js";

export interface Config {
  /**
   * The auth server's public address. Every token names it, so once
   * players depend on it, it can never change.
   */
  issuer: string;
  port: number;
  /** A postgres:// connection string. */
  databaseUrl: string;
  /** Private keys the server signs tokens with; their public halves are published. */
  signingKeys: JWK[];
  /** Keys for signing cookies. The first signs; all of them verify. */
  cookieKeys: string[];
  /** Where the game may ask to be sent back to after signing in. */
  redirectUris: string[];
  /** How emails are sent, or null to write them to the log: only for a server on this machine. */
  email: BrevoSettings | null;
}

export const DEFAULT_PORT = 8430;
/** Shorter cookie keys can be guessed. */
export const MIN_COOKIE_KEY_LENGTH = 32;

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Reads the settings from `env` (normally `process.env`). Throws one error
 * listing every missing or malformed value, so a misconfigured deploy
 * shows everything wrong at once.
 */
export function readConfig(env: Record<string, string | undefined>): Config {
  const problems: string[] = [];
  const required = (name: string): string => {
    const value = env[name]?.trim();
    if (!value) problems.push(`${name} is not set.`);
    return value ?? "";
  };

  const issuer = required("AUTH_ISSUER");
  if (issuer) checkIssuer(issuer, problems);

  const port = readPort(env.PORT, problems);
  const databaseUrl = required("DATABASE_URL");

  const keysText = required("AUTH_SIGNING_KEYS");
  const signingKeys = keysText ? readSigningKeys(keysText, problems) : [];

  const cookieKeys = list(required("AUTH_COOKIE_KEYS"));
  if (cookieKeys.some((key) => key.length < MIN_COOKIE_KEY_LENGTH)) {
    problems.push(
      `AUTH_COOKIE_KEYS needs every key to be at least ${MIN_COOKIE_KEY_LENGTH} characters.`,
    );
  }

  const redirectUris = list(required("GAME_REDIRECT_URIS"));
  for (const uri of redirectUris) {
    if (!URL.canParse(uri)) {
      problems.push(`GAME_REDIRECT_URIS has "${uri}", which isn't a URL.`);
    }
  }

  // checkIssuer only lets a server on this machine be http.
  const logsEmail =
    issuer.startsWith("http://") &&
    !env.BREVO_API_KEY?.trim() &&
    !env.EMAIL_FROM?.trim();
  const email = logsEmail
    ? null
    : { apiKey: required("BREVO_API_KEY"), from: required("EMAIL_FROM") };
  if (email?.from && !looksLikeEmail(email.from)) {
    problems.push(`EMAIL_FROM "${email.from}" isn't an email address.`);
  }

  if (problems.length > 0) {
    throw new Error(
      `The server's settings are wrong:\n- ${problems.join("\n- ")}`,
    );
  }
  return {
    issuer,
    port,
    databaseUrl,
    signingKeys,
    cookieKeys,
    redirectUris,
    email,
  };
}

/** Splits a comma-separated value, dropping blanks. */
function list(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item !== "");
}

function checkIssuer(issuer: string, problems: string[]): void {
  if (!URL.canParse(issuer)) {
    problems.push(`AUTH_ISSUER "${issuer}" isn't a URL.`);
    return;
  }
  const url = new URL(issuer);
  if (url.search || url.hash) {
    problems.push("AUTH_ISSUER can't have a ? query or # fragment.");
  }
  // Plain http only on this machine: anywhere else, sign-in has to be private.
  if (
    url.protocol !== "https:" &&
    !(url.protocol === "http:" && LOCAL_HOSTS.has(url.hostname))
  ) {
    problems.push(
      "AUTH_ISSUER must start with https:// (http:// only for localhost).",
    );
  }
}

function readPort(value: string | undefined, problems: string[]): number {
  if (value === undefined || value.trim() === "") return DEFAULT_PORT;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    problems.push(`PORT "${value}" isn't a port number.`);
  }
  return port;
}

function readSigningKeys(text: string, problems: string[]): JWK[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    problems.push("AUTH_SIGNING_KEYS isn't valid JSON.");
    return [];
  }
  const keys = (parsed as { keys?: unknown } | null)?.keys;
  if (!Array.isArray(keys) || keys.length === 0) {
    problems.push(
      'AUTH_SIGNING_KEYS needs a "keys" list with at least one key.',
    );
    return [];
  }
  // A key without its private part ("d") can check tokens but not sign them.
  if (keys.some((key: JWK | null) => typeof key?.d !== "string")) {
    problems.push("AUTH_SIGNING_KEYS has a key without its private part.");
  }
  return keys as JWK[];
}
