import {
  after,
  afterEach,
  before,
  beforeEach,
  describe,
  it,
  mock,
  type TestContext,
} from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../database.js";
import { main, type RunningServer } from "../main.js";
import { MIGRATIONS, migrate } from "../migrations.js";
import {
  eventually,
  startTestDatabase,
  testEnv,
  TEST_ISSUER,
  type TestDatabase,
} from "./test-utils.js";

describe("main", () => {
  let database: TestDatabase;
  let logged: string[];

  before(async () => {
    database = await startTestDatabase();
  });

  beforeEach(() => {
    logged = [];
    mock.method(console, "log", (line: string) => logged.push(line));
  });

  afterEach(() => {
    mock.restoreAll();
  });

  after(async () => {
    await database.stop();
  });

  /** Starts a server that's shut down after the test, even if the test fails. */
  async function start(
    t: TestContext,
    env = testEnv(database.url),
  ): Promise<RunningServer> {
    const running = await main(env);
    t.after(() => running.close());
    return running;
  }

  const listening = (port: number) =>
    fetch(`http://127.0.0.1:${port}/health`).then(
      (response) => response.ok,
      () => false,
    );

  it("brings the database up to date, then serves", async (t) => {
    const running = await start(t);
    assert.ok(await listening(running.port));
    const steps = MIGRATIONS.map((_, index) => index + 1).join(", ");
    assert.deepEqual(logged, [
      `Database updated (steps ${steps}).`,
      `Sign-in server listening on port ${running.port} as ${TEST_ISSUER}`,
    ]);
    const db = openDatabase(database.url);
    const { rows } = await db.query(
      "SELECT to_regclass('oidc_payloads')::text AS sign_ins, to_regclass('accounts')::text AS accounts",
    );
    assert.deepEqual(rows, [
      { sign_ins: "oidc_payloads", accounts: "accounts" },
    ]);
    await db.close();
  });

  it("says nothing about the database when it's already up to date", async (t) => {
    const running = await start(t);
    assert.deepEqual(logged, [
      `Sign-in server listening on port ${running.port} as ${TEST_ISSUER}`,
    ]);
  });

  it("tidies the games up as it starts, before anyone asks: a game whose time ran out while it was down is over", async (t) => {
    const db = openDatabase(database.url);
    await migrate(db);
    await db.query(
      `INSERT INTO accounts (id, email, nickname, password_hash) VALUES
         ('m-a', 'm-a@example.com', 'Maker', 'x'),
         ('m-b', 'm-b@example.com', 'Asked', 'x')`,
    );
    // An invitation made eight days ago and never answered.
    await db.query(
      `INSERT INTO games (id, board, creation_method, current_turn_player, created_at)
       VALUES ('m-old', 0, 'custom', 1, now() - interval '8 days')`,
    );
    await db.query(
      `INSERT INTO game_players (game_id, seat, account_id) VALUES
         ('m-old', 0, 'm-a'), ('m-old', 1, 'm-b')`,
    );
    t.after(async () => {
      await db.query("DELETE FROM game_players WHERE game_id = 'm-old'");
      await db.query("DELETE FROM games WHERE id = 'm-old'");
      await db.query("DELETE FROM accounts WHERE id IN ('m-a', 'm-b')");
      await db.close();
    });
    await start(t);
    const outcome = async () =>
      (
        await db.query<{ outcome: string | null }>(
          "SELECT outcome FROM games WHERE id = 'm-old'",
        )
      ).rows[0]!.outcome;
    const deadline = Date.now() + 2000;
    while ((await outcome()) !== "timed-out") {
      assert.ok(Date.now() < deadline, "timed out as it starts");
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  });

  it("listens on PORT", async (t) => {
    const probe = await start(t);
    const free = probe.port;
    await probe.close();
    const running = await start(
      t,
      testEnv(database.url, { PORT: String(free) }),
    );
    assert.equal(running.port, free);
  });

  describe("close", () => {
    it("stops serving and disconnects from the database", async (t) => {
      const running = await start(t);
      await fetch(`http://127.0.0.1:${running.port}/health`);
      assert.ok(database.connections() > 0);
      await running.close();
      assert.equal(await listening(running.port), false);
      await eventually(() => database.connections() === 0);
    });

    it("lets the games' sweep still going finish before disconnecting", async (t) => {
      const errors = mock.method(console, "error", () => {});
      // Closed at once: the sweep it starts with is still going.
      const running = await start(t);
      await running.close();
      await new Promise((resolve) => setTimeout(resolve, 100));
      assert.deepEqual(
        errors.mock.calls.map((call) => call.arguments),
        [],
      );
    });

    it("can be called again safely", async (t) => {
      const running = await start(t);
      const first = running.close();
      assert.equal(running.close(), first);
      await first;
    });

    for (const signal of ["SIGTERM", "SIGINT"] as const) {
      it(`happens on ${signal} (Render sends SIGTERM before a deploy replaces the server)`, async (t) => {
        const before = process.listenerCount(signal);
        const running = await start(t);
        assert.equal(process.listenerCount(signal), before + 1);
        process.emit(signal, signal);
        await eventually(() => database.connections() === 0);
        assert.equal(await listening(running.port), false);
        assert.equal(process.listenerCount(signal), before);
      });
    }

    it("stops listening for signals", async (t) => {
      const before = [
        process.listenerCount("SIGTERM"),
        process.listenerCount("SIGINT"),
      ];
      const running = await start(t);
      await running.close();
      assert.deepEqual(
        [process.listenerCount("SIGTERM"), process.listenerCount("SIGINT")],
        before,
      );
    });
  });

  it("won't start with wrong settings", async () => {
    const before = process.listenerCount("SIGTERM");
    await assert.rejects(
      main(testEnv(database.url, { AUTH_ISSUER: undefined })),
      /AUTH_ISSUER is not set/,
    );
    assert.equal(process.listenerCount("SIGTERM"), before);
    assert.deepEqual(logged, []);
  });

  it("won't start when the database can't be brought up to date, and disconnects", async () => {
    const clashing = await startTestDatabase();
    const db = openDatabase(clashing.url);
    // A table in the way of step 1.
    await db.query("CREATE TABLE oidc_payloads (x int)");
    await db.close();
    await eventually(() => clashing.connections() === 0);

    const before = process.listenerCount("SIGTERM");
    await assert.rejects(main(testEnv(clashing.url)), /oidc_payloads/);
    await eventually(() => clashing.connections() === 0);
    assert.equal(process.listenerCount("SIGTERM"), before);
    await clashing.stop();
  });
});
