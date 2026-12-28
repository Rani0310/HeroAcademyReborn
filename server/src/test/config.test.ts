import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PORT, MIN_COOKIE_KEY_LENGTH, readConfig } from "../config.js";
import { TEST_KEYS, testEnv } from "./test-utils.js";

const DB = "postgres://postgres@127.0.0.1:5433/postgres";

/** The error readConfig throws for `env`. */
function problemsWith(env: Record<string, string | undefined>): string {
  try {
    readConfig(env);
  } catch (error) {
    return (error as Error).message;
  }
  assert.fail("readConfig accepted the settings");
}

describe("readConfig", () => {
  it("reads every setting", () => {
    const config = readConfig(
      testEnv(DB, {
        AUTH_ISSUER: "https://auth.example.com",
        PORT: "10000",
        AUTH_COOKIE_KEYS: `${"a".repeat(32)},${"b".repeat(40)}`,
        GAME_REDIRECT_URIS:
          "https://play.example.com/,http://localhost:8420/index.html",
        BREVO_API_KEY: "key-1",
        EMAIL_FROM: "game@example.com",
      }),
    );
    assert.equal(config.issuer, "https://auth.example.com");
    assert.equal(config.port, 10000);
    assert.equal(config.databaseUrl, DB);
    assert.deepEqual(
      config.signingKeys,
      JSON.parse(TEST_KEYS.signingKeys).keys,
    );
    assert.deepEqual(config.cookieKeys, ["a".repeat(32), "b".repeat(40)]);
    assert.deepEqual(config.redirectUris, [
      "https://play.example.com/",
      "http://localhost:8420/index.html",
    ]);
    assert.deepEqual(config.email, {
      apiKey: "key-1",
      from: "game@example.com",
    });
  });

  it("trims the values and drops blank list entries", () => {
    const key = "k".repeat(32);
    const config = readConfig(
      testEnv(DB, {
        AUTH_ISSUER: "  http://localhost:8430  ",
        AUTH_COOKIE_KEYS: ` ${key} , ,`,
        GAME_REDIRECT_URIS: ", http://localhost:8420/ ,",
      }),
    );
    assert.equal(config.issuer, "http://localhost:8430");
    assert.deepEqual(config.cookieKeys, [key]);
    assert.deepEqual(config.redirectUris, ["http://localhost:8420/"]);
  });

  it(`listens on ${DEFAULT_PORT} when PORT isn't set`, () => {
    assert.equal(
      readConfig(testEnv(DB, { PORT: undefined })).port,
      DEFAULT_PORT,
    );
    assert.equal(readConfig(testEnv(DB, { PORT: " " })).port, DEFAULT_PORT);
  });

  it("names every missing setting in one error", () => {
    const message = problemsWith({});
    for (const name of [
      "AUTH_ISSUER",
      "DATABASE_URL",
      "AUTH_SIGNING_KEYS",
      "AUTH_COOKIE_KEYS",
      "GAME_REDIRECT_URIS",
      "BREVO_API_KEY",
      "EMAIL_FROM",
    ]) {
      assert.match(message, new RegExp(`${name} is not set`));
    }
    assert.doesNotMatch(message, /PORT/);
  });

  it("counts a blank setting as missing", () => {
    assert.match(
      problemsWith(testEnv(DB, { DATABASE_URL: "   " })),
      /DATABASE_URL is not set/,
    );
  });

  describe("AUTH_ISSUER", () => {
    for (const issuer of [
      "https://auth.example.com",
      "http://localhost:8430",
      "http://127.0.0.1:8430",
      "http://[::1]:8430",
    ]) {
      it(`accepts ${issuer}`, () => {
        assert.equal(
          readConfig(
            testEnv(DB, {
              AUTH_ISSUER: issuer,
              BREVO_API_KEY: "key-1",
              EMAIL_FROM: "game@example.com",
            }),
          ).issuer,
          issuer,
        );
      });
    }

    it("must be a URL", () => {
      assert.match(
        problemsWith(testEnv(DB, { AUTH_ISSUER: "auth" })),
        /"auth" isn't a URL/,
      );
    });

    it("must be https:// anywhere but this machine", () => {
      for (const issuer of ["http://auth.example.com", "ftp://localhost"]) {
        assert.match(
          problemsWith(testEnv(DB, { AUTH_ISSUER: issuer })),
          /AUTH_ISSUER must start with https:\/\//,
        );
      }
    });

    it("can't have a query or a fragment", () => {
      for (const issuer of [
        "https://auth.example.com?x=1",
        "https://auth.example.com#x",
      ]) {
        assert.match(
          problemsWith(testEnv(DB, { AUTH_ISSUER: issuer })),
          /can't have a \? query or # fragment/,
        );
      }
    });
  });

  it("rejects a PORT that isn't a port number", () => {
    for (const port of ["http", "1.5", "-1", "65536"]) {
      assert.match(
        problemsWith(testEnv(DB, { PORT: port })),
        new RegExp(`PORT "${port}"`),
      );
    }
    assert.equal(readConfig(testEnv(DB, { PORT: "65535" })).port, 65535);
  });

  describe("AUTH_SIGNING_KEYS", () => {
    it("must be JSON", () => {
      assert.match(
        problemsWith(testEnv(DB, { AUTH_SIGNING_KEYS: "{keys" })),
        /isn't valid JSON/,
      );
    });

    it("needs at least one key", () => {
      for (const keys of ['{"keys":[]}', '{"keys":{}}', "{}", "null", "[]"]) {
        assert.match(
          problemsWith(testEnv(DB, { AUTH_SIGNING_KEYS: keys })),
          /needs a "keys" list with at least one key/,
          keys,
        );
      }
    });

    it("needs every key's private part", () => {
      const [key] = JSON.parse(TEST_KEYS.signingKeys).keys;
      const { d: _private, ...publicHalf } = key;
      for (const keys of [[publicHalf], [key, publicHalf], [key, null]]) {
        assert.match(
          problemsWith(
            testEnv(DB, { AUTH_SIGNING_KEYS: JSON.stringify({ keys }) }),
          ),
          /has a key without its private part/,
        );
      }
    });
  });

  it(`needs every cookie key to be ${MIN_COOKIE_KEY_LENGTH}+ characters`, () => {
    const short = "s".repeat(MIN_COOKIE_KEY_LENGTH - 1);
    assert.match(
      problemsWith(
        testEnv(DB, { AUTH_COOKIE_KEYS: `${"k".repeat(32)},${short}` }),
      ),
      /at least 32 characters/,
    );
  });

  it("needs every redirect URI to be a URL", () => {
    assert.match(
      problemsWith(
        testEnv(DB, {
          GAME_REDIRECT_URIS: "http://localhost:8420/,index.html",
        }),
      ),
      /"index.html", which isn't a URL/,
    );
  });

  describe("sending email", () => {
    it("can be left out on this machine, for emails to go to the log", () => {
      assert.equal(readConfig(testEnv(DB)).email, null);
      assert.equal(
        readConfig(testEnv(DB, { BREVO_API_KEY: " ", EMAIL_FROM: "" })).email,
        null,
      );
    });

    it("has to be set up anywhere else: codes mustn't quietly go to a log", () => {
      const message = problemsWith(
        testEnv(DB, { AUTH_ISSUER: "https://auth.example.com" }),
      );
      assert.match(message, /BREVO_API_KEY is not set/);
      assert.match(message, /EMAIL_FROM is not set/);
    });

    it("needs both settings, or neither", () => {
      assert.match(
        problemsWith(testEnv(DB, { BREVO_API_KEY: "key-1" })),
        /EMAIL_FROM is not set/,
      );
      assert.match(
        problemsWith(testEnv(DB, { EMAIL_FROM: "game@example.com" })),
        /BREVO_API_KEY is not set/,
      );
    });

    it("needs EMAIL_FROM to be an email address", () => {
      assert.match(
        problemsWith(
          testEnv(DB, { BREVO_API_KEY: "key-1", EMAIL_FROM: "the game" }),
        ),
        /EMAIL_FROM "the game" isn't an email address/,
      );
    });
  });

  it("lists several problems together", () => {
    const message = problemsWith(testEnv(DB, { PORT: "x", AUTH_ISSUER: "y" }));
    assert.match(message, /PORT "x"/);
    assert.match(message, /AUTH_ISSUER "y"/);
  });
});
