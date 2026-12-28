// The server's one way into Postgres. Everything that has to outlive a
// restart or a deploy lives in the database, never in memory or on disk:
// Render wipes both every time the server starts.
import pg from "pg";

export type Row = Record<string, unknown>;

export interface Queryable {
  query<R extends Row = Row>(
    text: string,
    params?: unknown[],
  ): Promise<{ rows: R[] }>;
}

export interface Database extends Queryable {
  /**
   * Runs `work` on one connection inside BEGIN/COMMIT, rolling back if it
   * throws. Queries that must succeed or fail together go through `tx`.
   * One left waiting for its next query for TRANSACTION_IDLE_LIMIT is
   * ended by the database, and nothing it did is kept.
   */
  transaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T>;
  /** Waits for queries in flight, then closes every connection. */
  close(): Promise<void>;
}

/**
 * How long the database lets a transaction sit between two of its queries
 * before ending it, and letting go of whatever it holds: its server can be
 * gone without a word (the connection between them dead), and others can
 * be waiting on it - every change to a game waits its turn on one lock
 * (games.ts's ONE_CHANGE_AT_A_TIME). Ours are milliseconds apart.
 */
export const TRANSACTION_IDLE_LIMIT = "10s";

/** Connects to the Postgres at `url` (connections open on first use). */
export function openDatabase(url: string): Database {
  const pool = new pg.Pool({ connectionString: url });
  // An idle connection can drop (say, the database restarts for
  // maintenance). Without a listener, pg's error would end the process.
  pool.on("error", (error) => {
    console.error("Lost an idle database connection:", error.message);
  });

  return {
    query: <R extends Row>(text: string, params?: unknown[]) =>
      pool.query<R>(text, params),
    async transaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      // The pool only listens to idle connections: one lost in here, with
      // no query out to fail, would end the process.
      const lost = (error: Error) => {
        console.error("Lost a transaction's connection:", error.message);
      };
      client.on("error", lost);
      // Returned after the try, not inside it: V8's coverage counts a
      // phantom, unreachable branch for a return inside a try that has
      // both catch and finally.
      let result: T;
      try {
        await client.query(
          `BEGIN; SET LOCAL idle_in_transaction_session_timeout = '${TRANSACTION_IDLE_LIMIT}'`,
        );
        result = await work(client);
        await client.query("COMMIT");
      } catch (error) {
        // With its connection lost there's nothing to roll back, and what
        // went wrong first is what's worth telling.
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        client.off("error", lost);
        client.release();
      }
      return result;
    },
    close: () => pool.end(),
  };
}
