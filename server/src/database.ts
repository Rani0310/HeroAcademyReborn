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
   */
  transaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T>;
  /** Waits for queries in flight, then closes every connection. */
  close(): Promise<void>;
}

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
      // Returned after the try, not inside it: V8's coverage counts a
      // phantom, unreachable branch for a return inside a try that has
      // both catch and finally.
      let result: T;
      try {
        await client.query("BEGIN");
        result = await work(client);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
      return result;
    },
    close: () => pool.end(),
  };
}
