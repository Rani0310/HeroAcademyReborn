import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  checkNewAccount,
  createAccount,
  findAccount,
  findAccountByNickname,
  MAX_PASSWORD_LENGTH,
  signIn,
} from "../accounts.js";
import { openDatabase, type Database } from "../database.js";
import { migrate } from "../migrations.js";
import { verifyPassword } from "../passwords.js";
import { startTestDatabase, type TestDatabase } from "./test-utils.js";

const GOOD = {
  email: "ada@example.com",
  nickname: "Ada_99",
  password: "correct horse",
  confirmPassword: "correct horse",
};

describe("accounts", () => {
  let server: TestDatabase;
  let db: Database;

  before(async () => {
    server = await startTestDatabase();
    db = openDatabase(server.url);
    await migrate(db);
  });

  beforeEach(async () => {
    await db.query("DELETE FROM accounts");
  });

  after(async () => {
    await db.close();
    await server.stop();
  });

  const count = async () =>
    Number(
      (await db.query<{ n: string }>("SELECT count(*) AS n FROM accounts"))
        .rows[0].n,
    );

  describe("checkNewAccount", () => {
    it("accepts a good sign-up", () => {
      assert.deepEqual(checkNewAccount(GOOD), {});
    });

    it("wants something that looks like an email address", () => {
      for (const email of [
        "",
        "ada",
        "ada@",
        "@example.com",
        "ada @example.com",
        `${"a".repeat(243)}@example.com`,
      ]) {
        assert.match(
          checkNewAccount({ ...GOOD, email }).email ?? "",
          /doesn't look like an email/,
          email,
        );
      }
      assert.deepEqual(
        checkNewAccount({ ...GOOD, email: `${"a".repeat(242)}@example.com` }),
        {},
      );
    });

    it("follows the original's nickname rule: 4-16 letters, numbers, - and _", () => {
      for (const nickname of [
        "Ada",
        "a".repeat(17),
        "Ada Lovelace",
        "Ada!",
        "Adä1",
      ]) {
        assert.match(
          checkNewAccount({ ...GOOD, nickname }).nickname ?? "",
          /4 to 16/,
          nickname,
        );
      }
      for (const nickname of ["Ada1", "a".repeat(16), "a-b_c", "1234"]) {
        assert.deepEqual(checkNewAccount({ ...GOOD, nickname }), {}, nickname);
      }
    });

    it(`wants passwords of 8 to ${MAX_PASSWORD_LENGTH} characters, any characters at all`, () => {
      assert.match(
        checkNewAccount({
          ...GOOD,
          password: "1234567",
          confirmPassword: "1234567",
        }).password ?? "",
        /at least 8/,
      );
      assert.match(
        checkNewAccount({
          ...GOOD,
          password: "x".repeat(MAX_PASSWORD_LENGTH + 1),
          confirmPassword: "x".repeat(MAX_PASSWORD_LENGTH + 1),
        }).password ?? "",
        /at most 256/,
      );
      for (const password of [
        "12345678",
        "        ",
        "x".repeat(MAX_PASSWORD_LENGTH),
        "pässwörd 🐉",
      ]) {
        assert.deepEqual(
          checkNewAccount({ ...GOOD, password, confirmPassword: password }),
          {},
          password,
        );
      }
    });

    it("wants the password typed exactly the same twice", () => {
      for (const confirmPassword of [
        "",
        "correct hors",
        "correct horse ",
        "Correct horse",
      ]) {
        assert.deepEqual(
          checkNewAccount({ ...GOOD, confirmPassword }),
          { confirmPassword: "The two passwords don't match." },
          confirmPassword,
        );
      }
    });

    it("reports every field's problem at once", () => {
      assert.deepEqual(
        Object.keys(
          checkNewAccount({
            email: "x",
            nickname: "x",
            password: "x",
            confirmPassword: "y",
          }),
        ).sort(),
        ["confirmPassword", "email", "nickname", "password"],
      );
    });
  });

  describe("createAccount", () => {
    it("makes an account with a new id, storing only a hash of the password", async () => {
      const result = await createAccount(db, GOOD);
      assert.ok(result.ok);
      assert.match(result.account.id, /^[0-9a-f-]{36}$/);
      assert.deepEqual(
        { email: result.account.email, nickname: result.account.nickname },
        { email: GOOD.email, nickname: GOOD.nickname },
      );
      const { rows } = await db.query<{ password_hash: string }>(
        "SELECT password_hash FROM accounts WHERE id = $1",
        [result.account.id],
      );
      assert.doesNotMatch(rows[0].password_hash, /correct horse/);
      assert.ok(await verifyPassword(GOOD.password, rows[0].password_hash));
    });

    it("trims the email and nickname, but keeps the password exactly", async () => {
      const result = await createAccount(db, {
        email: "  ada@example.com ",
        nickname: " Ada_99  ",
        password: " spaced out ",
        confirmPassword: " spaced out ",
      });
      assert.ok(result.ok);
      assert.equal(result.account.email, "ada@example.com");
      assert.equal(result.account.nickname, "Ada_99");
      assert.ok(await signIn(db, "ada@example.com", " spaced out "));
      assert.equal(
        await signIn(db, "ada@example.com", "spaced out"),
        undefined,
      );
    });

    it("stores nothing when a field is wrong", async () => {
      const result = await createAccount(db, { ...GOOD, nickname: "no" });
      assert.deepEqual(result, {
        ok: false,
        problems: {
          nickname: checkNewAccount({ ...GOOD, nickname: "no" }).nickname,
        },
      });
      assert.equal(await count(), 0);
    });

    it("stores nothing when the passwords don't match", async () => {
      const result = await createAccount(db, {
        ...GOOD,
        confirmPassword: "correct hose",
      });
      assert.deepEqual(result, {
        ok: false,
        problems: { confirmPassword: "The two passwords don't match." },
      });
      assert.equal(await count(), 0);
    });

    it("refuses an email that already has an account, ignoring case", async () => {
      await createAccount(db, GOOD);
      const result = await createAccount(db, {
        ...GOOD,
        email: "ADA@Example.com",
        nickname: "Other",
      });
      assert.deepEqual(result, {
        ok: false,
        problems: { email: "There's already an account with that email." },
      });
      assert.equal(await count(), 1);
    });

    it("refuses a nickname someone has, ignoring case", async () => {
      await createAccount(db, GOOD);
      const result = await createAccount(db, {
        ...GOOD,
        email: "other@example.com",
        nickname: "ADA_99",
      });
      assert.deepEqual(result, {
        ok: false,
        problems: { nickname: "That nickname is already taken." },
      });
      assert.equal(await count(), 1);
    });

    it("passes on a database failure that isn't a taken email or nickname", async () => {
      const broken = {
        ...db,
        query: async () => Promise.reject(new Error("database gone")),
      } as Database;
      await assert.rejects(createAccount(broken, GOOD), /database gone/);
    });
  });

  describe("signIn", () => {
    it("finds the account with that email and password", async () => {
      const created = await createAccount(db, GOOD);
      assert.ok(created.ok);
      assert.deepEqual(
        await signIn(db, GOOD.email, GOOD.password),
        created.account,
      );
    });

    it("matches the email ignoring case and surrounding spaces", async () => {
      await createAccount(db, GOOD);
      assert.ok(await signIn(db, " ADA@example.COM ", GOOD.password));
    });

    it("finds nothing for a wrong password or an unknown email", async () => {
      await createAccount(db, GOOD);
      assert.equal(await signIn(db, GOOD.email, "wrong horse"), undefined);
      assert.equal(
        await signIn(db, "nobody@example.com", GOOD.password),
        undefined,
      );
    });

    it("takes as long for an unknown email as for a wrong password", async () => {
      // Otherwise the time taken would reveal which emails have accounts.
      await createAccount(db, GOOD);
      await signIn(db, "warm-up@example.com", "x");
      const time = async (email: string) => {
        let fastest = Infinity;
        for (let i = 0; i < 3; i++) {
          const start = performance.now();
          await signIn(db, email, "wrong horse");
          fastest = Math.min(fastest, performance.now() - start);
        }
        return fastest;
      };
      const wrongPassword = await time(GOOD.email);
      const unknownEmail = await time("nobody@example.com");
      assert.ok(
        unknownEmail > wrongPassword / 2,
        `${unknownEmail}ms vs ${wrongPassword}ms`,
      );
    });
  });

  describe("findAccount", () => {
    it("finds an account by its id, and nothing for any other id", async () => {
      const created = await createAccount(db, GOOD);
      assert.ok(created.ok);
      assert.deepEqual(
        await findAccount(db, created.account.id),
        created.account,
      );
      assert.equal(
        await findAccount(db, "00000000-0000-0000-0000-000000000000"),
        undefined,
      );
      assert.equal(await findAccount(db, "not an id"), undefined);
    });
  });

  describe("findAccountByNickname", () => {
    it("finds an account by its nickname whatever the case, and nothing for a nickname no one has", async () => {
      const created = await createAccount(db, GOOD);
      assert.ok(created.ok);
      for (const nickname of ["Ada_99", "ada_99", "ADA_99"]) {
        assert.deepEqual(
          await findAccountByNickname(db, nickname),
          created.account,
          nickname,
        );
      }
      assert.equal(await findAccountByNickname(db, "Ada_9"), undefined);
      assert.equal(await findAccountByNickname(db, "Ada_99 "), undefined);
    });
  });
});
