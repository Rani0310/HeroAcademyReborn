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
    db: oneQueryAtATime(pglite),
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

/** The extended query protocol's messages before its Sync: Parse, Bind, Describe, Execute, Close, Flush. */
const MID_QUERY = new Set([..."PBDECH"].map((type) => type.charCodeAt(0)));

/**
 * `pglite`, served so one connection's query can't be cut into by
 * another's. PGlite is a single database session that every connection to
 * the socket server shares - its one unnamed prepared statement included
 * - and the server queues each protocol message on its own, keeping one
 * connection's messages together only while a transaction is open. So
 * any query with parameters (Parse, Bind, ..., Sync) could have another
 * connection's Parse land between its own Parse and Bind, and fail with
 * "bind message supplies 7 parameters, but prepared statement "" requires
 * 2" - seen once in the suite, and every time when big queries race. This
 * says PGlite is in a transaction from a query's first message until its
 * Sync as well, which the queue already answers by taking only that
 * connection's messages meanwhile.
 */
function oneQueryAtATime(pglite: PGlite): PGlite {
  let midQuery = false;
  return new Proxy(pglite, {
    get(target, key) {
      if (key === "isInTransaction") {
        return () => midQuery || target.isInTransaction();
      }
      if (key === "execProtocolRawStream") {
        return (
          message: Uint8Array,
          options: Parameters<PGlite["execProtocolRawStream"]>[1],
        ) => {
          midQuery = MID_QUERY.has(message[0]!);
          return target.execProtocolRawStream(message, options);
        };
      }
      // Everything else as PGlite's own, bound to it (it has private fields).
      const value: unknown = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

/** Keys made once per test file: RSA key generation is slow. */
export const TEST_KEYS = generateKeys();

export const TEST_ISSUER = "http://localhost:8430";
export const TEST_REDIRECT_URI = "http://localhost:8420/signed-in.html";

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

/**
 * Just enough of a web browser for walking through a sign-in: it keeps
 * the cookies servers set (sending them all back, whatever their path)
 * and leaves redirects for the test to follow.
 */
export class Browser {
  readonly #cookies = new Map<string, string>();

  constructor(readonly base: string) {}

  async go(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    if (this.#cookies.size > 0) {
      headers.set(
        "cookie",
        [...this.#cookies]
          .map(([name, value]) => `${name}=${value}`)
          .join("; "),
      );
    }
    const response = await fetch(new URL(path, this.base), {
      ...init,
      headers,
      redirect: "manual",
    });
    for (const cookie of response.headers.getSetCookie()) {
      const [pair, ...attributes] = cookie.split(";");
      const at = pair.indexOf("=");
      const name = pair.slice(0, at).trim();
      const value = pair.slice(at + 1);
      const expired = attributes.some((attribute) => {
        const [key, date] = attribute.trim().split("=");
        return key.toLowerCase() === "expires" && new Date(date) < new Date();
      });
      if (expired || value === "") this.#cookies.delete(name);
      else this.#cookies.set(name, value);
    }
    return response;
  }

  /** Submits a form, as a browser does. */
  post(path: string, fields: Record<string, string>): Promise<Response> {
    return this.go(path, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(fields),
    });
  }

  /**
   * Follows `response`'s redirects while they stay on this server, and
   * returns where it finally sends the browser, or the page it stops on.
   */
  async follow(
    response: Response,
  ): Promise<{ leftFor?: URL; page?: Response }> {
    for (let hops = 0; hops < 10; hops++) {
      const location = response.headers.get("location");
      if (!location) return { page: response };
      const next = new URL(location, this.base);
      if (next.origin !== new URL(this.base).origin) return { leftFor: next };
      response = await this.go(next.pathname + next.search);
    }
    throw new Error("Too many redirects");
  }

  cookie(name: string): string | undefined {
    return this.#cookies.get(name);
  }
}
