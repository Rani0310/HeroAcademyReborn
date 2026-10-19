import {
  after,
  afterEach,
  before,
  beforeEach,
  describe,
  it,
  mock,
} from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../database.js";
import { main } from "../main.js";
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

  const listening = (port: number) =>
    fetch(`http://127.0.0.1:${port}/health`).then(
      (response) => response.ok,
      () => false,
    );

  it("brings the database up to date, then serves", async () => {
    const running = await main(testEnv(database.url));
    assert.ok(await listening(running.port));
    assert.deepEqual(logged, [
      "Database updated (steps 1).",
      `Sign-in server listening on port ${running.port} as ${TEST_ISSUER}`,
    ]);
    const db = openDatabase(database.url);
    const { rows } = await db.query(
      "SELECT to_regclass('oidc_payloads')::text AS found",
    );
    assert.deepEqual(rows, [{ found: "oidc_payloads" }]);
    await db.close();
    await running.close();
  });

  it("says nothing about the database when it's already up to date", async () => {
    const running = await main(testEnv(database.url));
    assert.deepEqual(logged, [
      `Sign-in server listening on port ${running.port} as ${TEST_ISSUER}`,
    ]);
    await running.close();
  });

  it("listens on PORT", async () => {
    const probe = await main(testEnv(database.url));
    const free = probe.port;
    await probe.close();
    const running = await main(testEnv(database.url, { PORT: String(free) }));
    assert.equal(running.port, free);
    await running.close();
  });

  describe("close", () => {
    it("stops serving and disconnects from the database", async () => {
      const running = await main(testEnv(database.url));
      await fetch(`http://127.0.0.1:${running.port}/health`);
      assert.ok(database.connections() > 0);
      await running.close();
      assert.equal(await listening(running.port), false);
      await eventually(() => database.connections() === 0);
    });

    it("can be called again safely", async () => {
      const running = await main(testEnv(database.url));
      const first = running.close();
      assert.equal(running.close(), first);
      await first;
    });

    for (const signal of ["SIGTERM", "SIGINT"] as const) {
      it(`happens on ${signal} (Render sends SIGTERM before a deploy replaces the server)`, async () => {
        const before = process.listenerCount(signal);
        const running = await main(testEnv(database.url));
        assert.equal(process.listenerCount(signal), before + 1);
        process.emit(signal, signal);
        await eventually(() => database.connections() === 0);
        assert.equal(await listening(running.port), false);
        assert.equal(process.listenerCount(signal), before);
      });
    }

    it("stops listening for signals", async () => {
      const before = [
        process.listenerCount("SIGTERM"),
        process.listenerCount("SIGINT"),
      ];
      const running = await main(testEnv(database.url));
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
