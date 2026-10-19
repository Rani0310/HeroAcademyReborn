// Shared test helpers (test code, so outside the coverage gate).
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { generateKeys } from "../keys.js";

export interface TestDatabase {
  /** A postgres:// URL for it, as DATABASE_URL would hold. */
  url: string;
  /** How many connections are open to it right now. */
  connections(): number;
  stop(): Promise<void>;
}

/**
 * A fresh, empty Postgres for one test file: PGlite (real Postgres,
 * compiled to run inside Node) in memory, served over a local socket like
 * a real database server, so the code under test goes through the same
 * `pg` driver it uses on Render.
 */
export async function startTestDatabase(): Promise<TestDatabase> {
  const pglite = await PGlite.create();
  const server = new PGLiteSocketServer({
    db: pglite,
    port: 0,
    maxConnections: 50,
  });
  await server.start();
  return {
    url: `postgres://postgres@${server.getServerConn()}/postgres`,
    connections: () => server.getStats().activeConnections,
    async stop() {
      await server.stop();
      await pglite.close();
    },
  };
}

/** Keys made once per test file: RSA key generation is slow. */
export const TEST_KEYS = generateKeys();

export const TEST_ISSUER = "http://localhost:8430";
export const TEST_REDIRECT_URI = "http://localhost:8420/index.html";

/** A complete, valid set of server settings, with `overrides` on top. */
export function testEnv(
  databaseUrl: string,
  overrides: Record<string, string | undefined> = {},
): Record<string, string | undefined> {
  return {
    AUTH_ISSUER: TEST_ISSUER,
    PORT: "0",
    DATABASE_URL: databaseUrl,
    AUTH_SIGNING_KEYS: TEST_KEYS.signingKeys,
    AUTH_COOKIE_KEYS: TEST_KEYS.cookieKeys,
    GAME_REDIRECT_URIS: TEST_REDIRECT_URI,
    ...overrides,
  };
}

/** Waits until `check` passes, retrying every 10ms for up to `ms`. */
export async function eventually(
  check: () => boolean,
  ms = 2000,
): Promise<void> {
  const deadline = Date.now() + ms;
  while (!check()) {
    if (Date.now() > deadline) throw new Error("Timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
