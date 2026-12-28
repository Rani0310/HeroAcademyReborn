import { after, before, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import {
  openDatabase,
  TRANSACTION_IDLE_LIMIT,
  type Database,
} from "../database.js";
import {
  eventually,
  startTestDatabase,
  type TestDatabase,
} from "./test-utils.js";

/** `promise`, or a rejection if it takes longer than `ms`. */
function within<T>(ms: number, promise: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`Still waiting after ${ms}ms`)),
      ms,
    );
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

describe("openDatabase", () => {
  let server: TestDatabase;
  let db: Database;

  before(async () => {
    server = await startTestDatabase();
    db = openDatabase(server.url);
    await db.query("CREATE TABLE notes (text text NOT NULL)");
  });

  after(async () => {
    await db.close();
    await server.stop();
  });

  it("runs a query with parameters and returns its rows", async () => {
    const { rows } = await db.query<{ sum: number }>(
      "SELECT $1::int + $2::int AS sum",
      [2, 3],
    );
    assert.deepEqual(rows, [{ sum: 5 }]);
  });

  it("commits a transaction that finishes, for every connection to see", async () => {
    const result = await db.transaction(async (tx) => {
      await tx.query("INSERT INTO notes VALUES ('one'), ('two')");
      return "done";
    });
    assert.equal(result, "done");
    // Read through a separate pool: the transaction's own connection, if
    // reused, would see its rows even if they were never committed.
    const other = openDatabase(server.url);
    const { rows } = await within(
      2000,
      other.query("SELECT text FROM notes ORDER BY text"),
    );
    assert.deepEqual(rows, [{ text: "one" }, { text: "two" }]);
    await other.close();
    await db.query("DELETE FROM notes");
  });

  it("rolls back a transaction that throws, and rethrows", async () => {
    await assert.rejects(
      db.transaction(async (tx) => {
        await tx.query("INSERT INTO notes VALUES ('lost')");
        throw new Error("changed my mind");
      }),
      /changed my mind/,
    );
    const { rows } = await db.query("SELECT text FROM notes");
    assert.deepEqual(rows, []);
  });

  it("has the database end a transaction left idle for 10 seconds, and only a transaction", async () => {
    // PGlite doesn't end one itself; this pins that it's asked for.
    const asked = "SHOW idle_in_transaction_session_timeout";
    assert.equal(TRANSACTION_IDLE_LIMIT, "10s");
    const within = await db.transaction((tx) => tx.query(asked));
    assert.deepEqual(within.rows, [
      { idle_in_transaction_session_timeout: "10s" },
    ]);
    const after = await db.query(asked);
    assert.deepEqual(after.rows, [
      { idle_in_transaction_session_timeout: "0" },
    ]);
  });

  it("hands each transaction's connection back, even after a failure", async () => {
    // pg's pool holds 10 connections: if a failed transaction kept its
    // connection, the 11th would wait forever.
    for (let i = 0; i < 11; i++) {
      await assert.rejects(
        db.transaction(async () => {
          throw new Error("no");
        }),
      );
    }
    const { rows } = await db.query("SELECT 1 AS one");
    assert.deepEqual(rows, [{ one: 1 }]);
  });
});

describe("a database connection", () => {
  it("is closed by close()", async () => {
    const server = await startTestDatabase();
    const db = openDatabase(server.url);
    await db.query("SELECT 1");
    assert.equal(server.connections(), 1);
    await db.close();
    await eventually(() => server.connections() === 0);
    await assert.rejects(db.query("SELECT 1"));
    await server.stop();
  });

  it("that drops between a transaction's queries is logged, not fatal: the transaction fails, with what went wrong first", async () => {
    const logged = mock.method(console, "error", () => {});
    const server = await startTestDatabase();
    const db = openDatabase(server.url);
    await assert.rejects(
      db.transaction(async (tx) => {
        await tx.query("SELECT 1");
        await server.stop();
        await eventually(() => logged.mock.callCount() > 0);
        throw new Error("what went wrong first");
      }),
      /what went wrong first/,
    );
    assert.match(
      String(logged.mock.calls[0].arguments[0]),
      /Lost a transaction's connection/,
    );
    await db.close();
    logged.mock.restore();
  });

  it("that drops while idle is logged, not fatal", async () => {
    const logged = mock.method(console, "error", () => {});
    const server = await startTestDatabase();
    const db = openDatabase(server.url);
    await db.query("SELECT 1");
    await server.stop();
    await eventually(() => logged.mock.callCount() > 0);
    assert.match(
      String(logged.mock.calls[0].arguments[0]),
      /Lost an idle database connection/,
    );
    await db.close();
    logged.mock.restore();
  });
});
