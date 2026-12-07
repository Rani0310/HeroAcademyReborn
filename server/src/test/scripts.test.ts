// The package's npm scripts, run for real as their own processes, the way
// Render (npm start) and a developer (npm run db, npm run keys) run them.
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer as createNetServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { readConfig } from "../config.js";
import { openDatabase } from "../database.js";
import {
  startTestDatabase,
  testEnv,
  TEST_ISSUER,
  type TestDatabase,
} from "./test-utils.js";

/** server/, where npm runs this package's scripts. */
const PACKAGE_DIR = fileURLToPath(new URL("../../", import.meta.url));

function runScript(
  name: string,
  env: Record<string, string | undefined> = {},
  extraArgs: string[] = [],
) {
  return spawn("npm", ["run", name, "--silent", "--", ...extraArgs], {
    cwd: PACKAGE_DIR,
    env: { ...process.env, ...env },
    // Its own process group, so stop() can end npm's children with it.
    detached: true,
  });
}

/** Everything a script has printed so far, both streams, for failure messages. */
function collectOutput(child: ChildProcess): () => string {
  let output = "";
  child.stdout?.on("data", (chunk: Buffer) => (output += chunk));
  child.stderr?.on("data", (chunk: Buffer) => (output += chunk));
  return () => output;
}

/** A port nothing is listening on right now. */
async function freePort(): Promise<number> {
  const probe = createNetServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address() as AddressInfo;
  probe.close();
  await once(probe, "close");
  return port;
}

/**
 * Stops a script's process if it's still running, then kills anything npm
 * started that outlived it. Tests register this as soon as they start one,
 * so a failed assertion can't leave a process running: one still holding
 * the output pipe or a database connection keeps the test file from ever
 * finishing, and the run then hangs without printing why it failed.
 */
async function stop(child: ChildProcess): Promise<void> {
  if (child.exitCode === null && child.signalCode === null) {
    const exited = once(child, "exit");
    child.kill("SIGTERM");
    await exited;
  }
  try {
    process.kill(-child.pid!, "SIGKILL");
  } catch (error) {
    // ESRCH: nothing left in the group.
    if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error;
  }
}

describe("npm run db", () => {
  it("starts a new local database that takes several connections at once", async (t) => {
    // A folder that doesn't exist yet, as .data doesn't on a fresh
    // checkout. The script's own --db and --port are overridden (the last
    // copy of a flag wins) so a developer's real dev database is never touched.
    const parent = await mkdtemp(join(tmpdir(), "hero-academy-db-"));
    const folder = join(parent, "data");
    const port = await freePort();
    const database = runScript("db", {}, [`--db=${folder}`, `--port=${port}`]);
    t.after(async () => {
      await stop(database);
      await rm(parent, { recursive: true, force: true });
    });
    const output = collectOutput(database);
    await new Promise<void>((resolve, reject) => {
      database.stdout.on("data", () => {
        if (output().includes("listening")) resolve();
      });
      database.on("exit", () =>
        reject(new Error(`exited early:\n${output()}`)),
      );
    });

    // pg opens a connection per query running at the same moment; the
    // database refuses all but one unless --max-connections allows more.
    const db = openDatabase(`postgres://postgres@127.0.0.1:${port}/postgres`);
    t.after(() => db.close());
    const results = await Promise.all(
      [1, 2, 3].map((n) =>
        db.query<{ n: number }>("SELECT $1::int AS n, pg_sleep(0.05)", [n]),
      ),
    );
    assert.deepEqual(
      results.map(({ rows }) => rows[0].n),
      [1, 2, 3],
    );
    assert.ok(existsSync(folder), "made the database folder");
  });
});

describe("npm start", () => {
  let database: TestDatabase;

  before(async () => {
    database = await startTestDatabase();
  });

  after(async () => {
    await database.stop();
  });

  it("serves, and shuts down cleanly on SIGTERM", async (t) => {
    const server = runScript("start", testEnv(database.url));
    t.after(() => stop(server));
    const output = collectOutput(server);
    const port = await new Promise<string>((resolve, reject) => {
      server.stdout.on("data", () => {
        const found = output().match(/listening on port (\d+)/);
        if (found) resolve(found[1]);
      });
      server.on("exit", () => reject(new Error(`exited early:\n${output()}`)));
    });
    assert.match(output(), new RegExp(`as ${TEST_ISSUER}`));

    const health = await fetch(`http://127.0.0.1:${port}/health`);
    assert.deepEqual(await health.json(), { ok: true }, output());

    const exited = new Promise<[number | null, string | null]>((resolve) =>
      server.on("exit", (code, signal) => resolve([code, signal])),
    );
    server.kill("SIGTERM");
    assert.deepEqual(await exited, [0, null], output());
  });
});

describe("npm run keys", () => {
  it("prints settings the server accepts", async () => {
    const keys = runScript("keys");
    let output = "";
    keys.stdout.on("data", (chunk: Buffer) => (output += chunk));
    const code = await new Promise<number | null>((resolve) =>
      keys.on("exit", resolve),
    );
    assert.equal(code, 0);
    const config = readConfig(
      testEnv("postgres://postgres@127.0.0.1:5433/postgres", parseEnv(output)),
    );
    assert.equal(config.signingKeys.length, 1);
    assert.equal(config.cookieKeys.length, 1);
  });
});
