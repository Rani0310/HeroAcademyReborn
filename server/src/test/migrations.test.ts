import { after, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { openDatabase, type Database, type Queryable } from "../database.js";
import { MIGRATIONS, migrate } from "../migrations.js";
import { startTestDatabase, type TestDatabase } from "./test-utils.js";

const STEP_A = "CREATE TABLE a (x int)";
const STEP_B = "CREATE TABLE b (x int); CREATE TABLE c (x int)";

async function tableExists(db: Database, name: string): Promise<boolean> {
  const { rows } = await db.query<{ found: string | null }>(
    "SELECT to_regclass($1)::text AS found",
    [name],
  );
  return rows[0].found !== null;
}

async function versions(db: Database): Promise<number[]> {
  const { rows } = await db.query<{ version: number }>(
    "SELECT version FROM schema_migrations ORDER BY version",
  );
  return rows.map((row) => row.version);
}

describe("migrate", () => {
  let server: TestDatabase;
  let db: Database;

  beforeEach(async () => {
    await db?.close();
    await server?.stop();
    server = await startTestDatabase();
    db = openDatabase(server.url);
  });

  after(async () => {
    await db.close();
    await server.stop();
  });

  it("runs every step on a new database and records each one", async () => {
    assert.deepEqual(await migrate(db, [STEP_A, STEP_B]), [1, 2]);
    for (const table of ["a", "b", "c"])
      assert.ok(await tableExists(db, table), table);
    assert.deepEqual(await versions(db), [1, 2]);
  });

  it("runs nothing the second time", async () => {
    await migrate(db, [STEP_A]);
    assert.deepEqual(await migrate(db, [STEP_A]), []);
    assert.deepEqual(await versions(db), [1]);
  });

  it("runs only the steps added since last time", async () => {
    await migrate(db, [STEP_A]);
    assert.deepEqual(await migrate(db, [STEP_A, STEP_B]), [2]);
    assert.ok(await tableExists(db, "b"));
  });

  it("applies nothing at all if any step fails", async () => {
    await assert.rejects(migrate(db, [STEP_A, "CREATE TABLE oops ("]));
    assert.equal(await tableExists(db, "a"), false);
    assert.equal(await tableExists(db, "schema_migrations"), false);
  });

  it("takes the migration lock before anything else", async () => {
    // Two servers starting together (an old and a new one, mid-deploy) must
    // not both migrate. PGlite is a single Postgres session, so it can't
    // show one server waiting for the other; this pins that the lock is
    // taken, first thing, inside the migration's transaction.
    const seen: string[] = [];
    const recording: Database = {
      ...db,
      transaction: (work) =>
        db.transaction((tx) =>
          work({
            query: (text, params) => {
              seen.push(text);
              return tx.query(text, params);
            },
          } as Queryable),
        ),
    };
    await migrate(recording, [STEP_A]);
    assert.match(seen[0], /^SELECT pg_advisory_xact_lock\(\$1\)$/);
  });

  describe("the shipped steps", () => {
    it("build the sign-in server's table", async () => {
      assert.deepEqual(
        await migrate(db),
        MIGRATIONS.map((_, index) => index + 1),
      );
      const { rows } = await db.query<{
        column_name: string;
        data_type: string;
        is_nullable: string;
      }>(
        `SELECT column_name, data_type, is_nullable FROM information_schema.columns
         WHERE table_name = 'oidc_payloads' ORDER BY ordinal_position`,
      );
      assert.deepEqual(
        rows.map((row) => [row.column_name, row.data_type, row.is_nullable]),
        [
          ["model", "text", "NO"],
          ["id", "text", "NO"],
          ["payload", "jsonb", "NO"],
          ["grant_id", "text", "YES"],
          ["user_code", "text", "YES"],
          ["uid", "text", "YES"],
          ["expires_at", "timestamp with time zone", "YES"],
        ],
      );
    });
  });
});
