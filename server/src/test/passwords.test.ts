import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { argon2Sync, randomBytes } from "node:crypto";
import { ARGON2_SETTINGS, hashPassword, verifyPassword } from "../passwords.js";

describe("hashPassword", () => {
  it("stores Argon2id with OWASP's settings, a 16-byte salt and a 32-byte hash", async () => {
    const stored = await hashPassword("correct horse");
    const parts =
      /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([\w-]+)\$([\w-]+)$/.exec(
        stored,
      );
    assert.ok(parts, stored);
    assert.deepEqual(parts.slice(1, 4).map(Number), [
      ARGON2_SETTINGS.memory,
      ARGON2_SETTINGS.passes,
      ARGON2_SETTINGS.parallelism,
    ]);
    assert.deepEqual(ARGON2_SETTINGS, {
      memory: 19456,
      passes: 2,
      parallelism: 1,
    });
    assert.equal(Buffer.from(parts[4], "base64url").length, 16);
    assert.equal(Buffer.from(parts[5], "base64url").length, 32);
    assert.doesNotMatch(stored, /correct horse/);
  });

  it("salts every hash differently, so equal passwords don't look equal", async () => {
    assert.notEqual(await hashPassword("same"), await hashPassword("same"));
  });
});

describe("verifyPassword", () => {
  it("matches the password a hash was made from, and nothing else", async () => {
    const stored = await hashPassword("correct horse");
    assert.equal(await verifyPassword("correct horse", stored), true);
    assert.equal(await verifyPassword("correct horsE", stored), false);
    assert.equal(await verifyPassword("", stored), false);
  });

  it("reads the settings from the stored hash, so old hashes still work after a change", async () => {
    const salt = randomBytes(16);
    const hash = argon2Sync("argon2id", {
      message: "older",
      nonce: salt,
      memory: 8192,
      passes: 1,
      parallelism: 1,
      tagLength: 24,
    });
    const stored = `$argon2id$v=19$m=8192,t=1,p=1$${salt.toString("base64url")}$${hash.toString("base64url")}`;
    assert.equal(await verifyPassword("older", stored), true);
    assert.equal(await verifyPassword("newer", stored), false);
  });

  it("never matches something that isn't one of its hashes", async () => {
    for (const stored of [
      "",
      "correct horse",
      "$2b$12$abcdefghijklmnopqrstuuabcdefghijklmnopqrstuvwxyz01234",
      "$argon2i$v=19$m=19456,t=2,p=1$c2FsdA$aGFzaA",
      "$argon2id$v=16$m=19456,t=2,p=1$c2FsdA$aGFzaA",
    ]) {
      assert.equal(
        await verifyPassword("correct horse", stored),
        false,
        stored,
      );
    }
  });

  it("fails loudly on a hash with impossible settings", async () => {
    await assert.rejects(
      verifyPassword(
        "x",
        "$argon2id$v=19$m=1,t=2,p=1$c2FsdHNhbHRzYWx0$aGFzaGhhc2hoYXNo",
      ),
    );
  });
});
