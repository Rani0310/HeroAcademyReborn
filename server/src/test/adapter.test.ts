import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { AdapterPayload } from "oidc-provider";
import { GRANTABLE_MODELS, postgresAdapter } from "../adapter.js";
import { openDatabase, type Database } from "../database.js";
import { migrate } from "../migrations.js";
import { startTestDatabase, type TestDatabase } from "./test-utils.js";

const TOLERANCE = 15;

describe("postgresAdapter", () => {
  let server: TestDatabase;
  let db: Database;
  let adapter: ReturnType<typeof postgresAdapter>;

  before(async () => {
    server = await startTestDatabase();
    db = openDatabase(server.url);
    await migrate(db);
    adapter = postgresAdapter(db, TOLERANCE);
  });

  beforeEach(async () => {
    await db.query("DELETE FROM oidc_payloads");
  });

  after(async () => {
    await db.close();
    await server.stop();
  });

  it("finds what it stored", async () => {
    const payload: AdapterPayload = {
      jti: "t1",
      kind: "AccessToken",
      scope: "openid",
      exp: 99,
    };
    await adapter("AccessToken").upsert("t1", payload, 60);
    assert.deepEqual(await adapter("AccessToken").find("t1"), payload);
  });

  it("finds nothing for an id it never stored", async () => {
    assert.equal(await adapter("AccessToken").find("nope"), undefined);
  });

  it("keeps each kind of record apart", async () => {
    await adapter("AccessToken").upsert("same", { kind: "AccessToken" }, 60);
    await adapter("RefreshToken").upsert("same", { kind: "RefreshToken" }, 60);
    assert.deepEqual(await adapter("AccessToken").find("same"), {
      kind: "AccessToken",
    });
    assert.deepEqual(await adapter("RefreshToken").find("same"), {
      kind: "RefreshToken",
    });
    assert.equal(await adapter("Session").find("same"), undefined);
  });

  it("replaces a record stored again under the same id", async () => {
    const sessions = adapter("Session");
    await sessions.upsert("s1", { uid: "old", accountId: "a" }, 60);
    await sessions.upsert("s1", { uid: "new", accountId: "b" }, 60);
    assert.deepEqual(await sessions.find("s1"), { uid: "new", accountId: "b" });
    assert.equal(await sessions.findByUid("old"), undefined);
    assert.deepEqual(await sessions.findByUid("new"), {
      uid: "new",
      accountId: "b",
    });
  });

  describe("expiry", () => {
    it(`keeps a record ${TOLERANCE}s past its expiry (the clock tolerance)`, async () => {
      // Expired 10s ago: still within the tolerance.
      await adapter("AuthorizationCode").upsert(
        "c1",
        { kind: "AuthorizationCode" },
        -10,
      );
      assert.ok(await adapter("AuthorizationCode").find("c1"));
    });

    it("forgets a record once the tolerance has passed too", async () => {
      await adapter("AuthorizationCode").upsert(
        "c1",
        { kind: "AuthorizationCode" },
        -(TOLERANCE + 5),
      );
      assert.equal(await adapter("AuthorizationCode").find("c1"), undefined);
    });

    it("never expires a record stored without a lifetime", async () => {
      await adapter("Client").upsert("game", { client_id: "game" });
      const { rows } = await db.query(
        "SELECT expires_at FROM oidc_payloads WHERE id = 'game'",
      );
      assert.deepEqual(rows, [{ expires_at: null }]);
      assert.deepEqual(await adapter("Client").find("game"), {
        client_id: "game",
      });
    });

    it("applies to lookups by uid and user code too", async () => {
      await adapter("Session").upsert("s1", { uid: "u1" }, -(TOLERANCE + 5));
      await adapter("DeviceCode").upsert(
        "d1",
        { userCode: "ABCD" },
        -(TOLERANCE + 5),
      );
      assert.equal(await adapter("Session").findByUid("u1"), undefined);
      assert.equal(
        await adapter("DeviceCode").findByUserCode("ABCD"),
        undefined,
      );
    });
  });

  it("finds a session by its uid", async () => {
    await adapter("Session").upsert("s1", { uid: "u1", accountId: "a" }, 60);
    assert.deepEqual(await adapter("Session").findByUid("u1"), {
      uid: "u1",
      accountId: "a",
    });
    assert.equal(await adapter("Session").findByUid("u2"), undefined);
    assert.equal(await adapter("Interaction").findByUid("u1"), undefined);
  });

  it("finds a device code by its user code", async () => {
    await adapter("DeviceCode").upsert(
      "d1",
      { userCode: "ABCD", kind: "DeviceCode" },
      60,
    );
    assert.deepEqual(await adapter("DeviceCode").findByUserCode("ABCD"), {
      userCode: "ABCD",
      kind: "DeviceCode",
    });
    assert.equal(await adapter("DeviceCode").findByUserCode("WXYZ"), undefined);
  });

  it("marks a consumed record with when it was used, keeping the rest", async () => {
    const codes = adapter("AuthorizationCode");
    await codes.upsert("c1", { kind: "AuthorizationCode", grantId: "g1" }, 60);
    const before = Math.floor(Date.now() / 1000);
    await codes.consume("c1");
    const after = Math.floor(Date.now() / 1000);
    const found = await codes.find("c1");
    assert.equal(found?.kind, "AuthorizationCode");
    assert.equal(found?.grantId, "g1");
    assert.ok(Number.isInteger(found?.consumed), "consumed is whole seconds");
    assert.ok(
      (found?.consumed as number) >= before &&
        (found?.consumed as number) <= after,
    );
  });

  it("consumes only the record named", async () => {
    await adapter("AuthorizationCode").upsert("c1", {}, 60);
    await adapter("AuthorizationCode").upsert("c2", {}, 60);
    await adapter("RefreshToken").upsert("c1", {}, 60);
    await adapter("AuthorizationCode").consume("c1");
    assert.equal(
      (await adapter("AuthorizationCode").find("c2"))?.consumed,
      undefined,
    );
    assert.equal(
      (await adapter("RefreshToken").find("c1"))?.consumed,
      undefined,
    );
  });

  it("destroys only the record named", async () => {
    await adapter("Session").upsert("s1", { uid: "u1" }, 60);
    await adapter("Session").upsert("s2", { uid: "u2" }, 60);
    await adapter("Interaction").upsert("s1", {}, 60);
    await adapter("Session").destroy("s1");
    assert.equal(await adapter("Session").find("s1"), undefined);
    assert.equal(await adapter("Session").findByUid("u1"), undefined);
    assert.ok(await adapter("Session").find("s2"));
    assert.ok(await adapter("Interaction").find("s1"));
  });

  it("revokes every token a grant owns, of every kind, and nothing else", async () => {
    for (const model of GRANTABLE_MODELS) {
      await adapter(model).upsert(`${model}-g1`, { grantId: "g1" }, 60);
      await adapter(model).upsert(`${model}-g2`, { grantId: "g2" }, 60);
    }
    // Records that aren't tokens, even ones that mention the grant, stay.
    await adapter("Interaction").upsert("i1", { grantId: "g1" }, 60);
    await adapter("Grant").upsert("g1", { accountId: "a" }, 60);

    await adapter("AccessToken").revokeByGrantId("g1");

    for (const model of GRANTABLE_MODELS) {
      assert.equal(await adapter(model).find(`${model}-g1`), undefined, model);
      assert.ok(await adapter(model).find(`${model}-g2`), model);
    }
    assert.ok(await adapter("Interaction").find("i1"));
    assert.ok(await adapter("Grant").find("g1"));
  });

  it("lists the same token kinds as oidc-provider's own MemoryAdapter", () => {
    assert.deepEqual([...GRANTABLE_MODELS].sort(), [
      "AccessToken",
      "AuthorizationCode",
      "BackchannelAuthenticationRequest",
      "DeviceCode",
      "PreAuthorizedCode",
      "RefreshToken",
    ]);
  });
});
