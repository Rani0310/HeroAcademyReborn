import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { createPrivateKey } from "node:crypto";
import { parseEnv } from "node:util";
import { readConfig } from "../config.js";
import { generateKeys, printKeys } from "../keys.js";
import { testEnv } from "./test-utils.js";

const DB = "postgres://postgres@127.0.0.1:5433/postgres";

describe("generateKeys", () => {
  it("makes settings the server accepts", () => {
    const { signingKeys, cookieKeys } = generateKeys();
    const config = readConfig(
      testEnv(DB, {
        AUTH_SIGNING_KEYS: signingKeys,
        AUTH_COOKIE_KEYS: cookieKeys,
      }),
    );
    assert.equal(config.signingKeys.length, 1);
    assert.equal(config.cookieKeys.length, 1);
  });

  it("makes a private 2048-bit RSA key for RS256, with an id", () => {
    const [key] = JSON.parse(generateKeys().signingKeys).keys;
    assert.equal(key.kty, "RSA");
    assert.equal(key.alg, "RS256");
    assert.equal(key.use, "sig");
    assert.match(key.kid, /^[0-9a-f-]{36}$/);
    const imported = createPrivateKey({ key, format: "jwk" });
    assert.equal(imported.type, "private");
    assert.equal(imported.asymmetricKeyDetails?.modulusLength, 2048);
  });

  it("makes a 32-byte cookie key", () => {
    assert.equal(
      Buffer.from(generateKeys().cookieKeys, "base64url").length,
      32,
    );
  });

  it("makes different keys every time", () => {
    const first = generateKeys();
    const second = generateKeys();
    assert.notEqual(first.signingKeys, second.signingKeys);
    assert.notEqual(first.cookieKeys, second.cookieKeys);
    assert.notEqual(
      JSON.parse(first.signingKeys).keys[0].kid,
      JSON.parse(second.signingKeys).keys[0].kid,
    );
  });
});

describe("printKeys", () => {
  it("prints .env lines that read back as working settings", () => {
    const lines: string[] = [];
    printKeys((line) => lines.push(line));
    assert.equal(lines.length, 2);
    const parsed = parseEnv(lines.join("\n"));
    assert.deepEqual(Object.keys(parsed).sort(), [
      "AUTH_COOKIE_KEYS",
      "AUTH_SIGNING_KEYS",
    ]);
    const config = readConfig(testEnv(DB, parsed));
    assert.equal(config.signingKeys.length, 1);
  });

  it("prints to the console by default", () => {
    const log = mock.method(console, "log", () => {});
    printKeys();
    assert.equal(log.mock.callCount(), 2);
    assert.match(
      String(log.mock.calls[0].arguments[0]),
      /^AUTH_SIGNING_KEYS='/,
    );
    assert.match(String(log.mock.calls[1].arguments[0]), /^AUTH_COOKIE_KEYS=/);
    log.mock.restore();
  });
});
