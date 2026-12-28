import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createAccount, signIn } from "../accounts.js";
import { openDatabase, type Database } from "../database.js";
import type { Email } from "../email.js";
import { migrate } from "../migrations.js";
import {
  checkCode,
  finishReset,
  MAX_CODE_TRIES,
  MAX_CODES_A_DAY,
  startReset,
} from "../password-resets.js";
import { startTestDatabase, type TestDatabase } from "./test-utils.js";

const OLD = "correct horse";
const NEW = "fresh new horse";

describe("resetting a password", () => {
  let server: TestDatabase;
  let db: Database;
  let count = 0;
  let email: string;
  let id: string;

  before(async () => {
    server = await startTestDatabase();
    db = openDatabase(server.url);
    await migrate(db);
  });

  after(async () => {
    await db.close();
    await server.stop();
  });

  beforeEach(async () => {
    count++;
    email = `Player${count}@example.com`;
    const made = await createAccount(db, {
      email,
      nickname: `Player${count}`,
      password: OLD,
      confirmPassword: OLD,
    });
    assert.ok(made.ok);
    id = made.account.id;
  });

  const codeIn = (sent: Email | undefined) =>
    /password is (\d{6})$/m.exec(sent!.text)![1];
  /** A code that isn't `code`. */
  const notCode = (code: string) => (code === "000000" ? "111111" : "000000");
  const UID = "sign-in-1";
  const check = (code: string, uid = UID) =>
    checkCode(db, { email, code, uid });
  /** Both steps: the code, then (if it's right) the new password. */
  const finish = async (code: string, password = NEW) =>
    (await check(code))
      ? finishReset(db, { email, uid: UID, password })
      : undefined;
  /** Makes everything sent to the account `interval` older. */
  const age = (interval: string) =>
    db.query(
      `UPDATE password_resets SET sent_at = sent_at - $2::interval
       WHERE account_id = $1`,
      [id, interval],
    );

  it("emails a code to the account's own address, found whatever the case typed, and keeps only its hash", async () => {
    const sent = await startReset(db, ` ${email.toUpperCase()} `);
    assert.equal(sent!.to, email);
    assert.match(sent!.subject, /password reset code/);
    assert.match(sent!.text, /works for 15 minutes/);
    const { rows } = await db.query<{ code_hash: string }>(
      "SELECT code_hash FROM password_resets WHERE account_id = $1",
      [id],
    );
    assert.equal(rows.length, 1);
    assert.match(rows[0].code_hash, /^\$argon2id\$/);
    assert.ok(!rows[0].code_hash.includes(codeIn(sent)));
  });

  it("sends nothing when there's no such account", async () => {
    assert.equal(await startReset(db, "nobody@example.com"), undefined);
  });

  it("sets the new password with the code, spaces and all, once", async () => {
    const code = codeIn(await startReset(db, email));
    const typed = ` ${code.slice(0, 3)} ${code.slice(3)}`;
    assert.deepEqual(await finish(typed), { accountId: id, grantIds: [] });
    assert.equal((await signIn(db, email, NEW))?.id, id);
    assert.equal(await signIn(db, email, OLD), undefined);
    assert.equal(await finish(code, "another new horse"), undefined);
    assert.equal((await signIn(db, email, NEW))?.id, id);
  });

  it("works once even when the code's sent twice at the same moment", async () => {
    const code = codeIn(await startReset(db, email));
    const both = await Promise.all([finish(code), finish(code)]);
    assert.equal(both.filter((reset) => reset).length, 1);
  });

  it("sets nothing without the code got right first, in the same sign-in, for the same account", async () => {
    const code = codeIn(await startReset(db, email));
    const set = (uid: string, whose = email) =>
      finishReset(db, { email: whose, uid, password: NEW });
    assert.equal(await set(UID), undefined, "no code yet");
    assert.equal(await check(notCode(code)), false);
    assert.equal(await set(UID), undefined, "a wrong code");
    assert.equal(await check(code), true);
    assert.equal(await set("sign-in-2"), undefined, "another sign-in");
    assert.equal(await set(UID, "nobody@example.com"), undefined);
    assert.equal((await signIn(db, email, OLD))?.id, id);
    assert.equal((await set(UID))?.accountId, id);
  });

  it("lets only the sign-in that got the code right use it, as often as its page is reloaded", async () => {
    const code = codeIn(await startReset(db, email));
    assert.equal(await check(code), true);
    assert.equal(await check(code), true);
    assert.equal(await check(code, "sign-in-2"), false);
    assert.ok(await finishReset(db, { email, uid: UID, password: NEW }));
  });

  it("gives 15 minutes to choose the password, whatever's left of the code's own", async () => {
    const wait = (interval: string) =>
      db.query(
        `UPDATE password_resets SET sent_at = sent_at - $2::interval,
           checked_at = checked_at - $2::interval WHERE account_id = $1`,
        [id, interval],
      );
    const first = codeIn(await startReset(db, email));
    await age("14 minutes");
    assert.ok(await check(first));
    await wait("15 minutes");
    assert.equal(
      await finishReset(db, { email, uid: UID, password: NEW }),
      undefined,
    );
    const second = codeIn(await startReset(db, email));
    await age("14 minutes");
    assert.ok(await check(second));
    await wait("14 minutes");
    assert.ok(await finishReset(db, { email, uid: UID, password: NEW }));
  });

  it("still takes the password once another code's been sent for", async () => {
    const code = codeIn(await startReset(db, email));
    assert.ok(await check(code));
    await startReset(db, email);
    assert.ok(await finishReset(db, { email, uid: UID, password: NEW }));
  });

  it("changes nothing for a wrong code, or another player's", async () => {
    const theirs = codeIn(await startReset(db, email));
    assert.equal(await finish(notCode(theirs)), undefined);
    assert.equal(
      await checkCode(db, {
        email: "nobody@example.com",
        code: theirs,
        uid: UID,
      }),
      false,
    );
    assert.equal((await signIn(db, email, OLD))?.id, id);
  });

  it(`stops a code after ${MAX_CODE_TRIES} tries, even all at once`, async () => {
    const code = codeIn(await startReset(db, email));
    await Promise.all(
      Array.from({ length: MAX_CODE_TRIES }, () => finish(notCode(code))),
    );
    assert.equal(await finish(code), undefined);
    assert.equal((await signIn(db, email, OLD))?.id, id);
  });

  it("still takes the right code on the last try", async () => {
    const code = codeIn(await startReset(db, email));
    for (let tries = 1; tries < MAX_CODE_TRIES; tries++) {
      await finish(notCode(code));
    }
    assert.ok(await finish(code));
  });

  it("stops a code after 15 minutes", async () => {
    const code = codeIn(await startReset(db, email));
    await age("14 minutes");
    await age("1 minute");
    assert.equal(await finish(code), undefined);
    const next = codeIn(await startReset(db, email));
    await age("14 minutes");
    assert.ok(await finish(next));
  });

  it("only takes the newest code", async () => {
    const first = codeIn(await startReset(db, email));
    let second = codeIn(await startReset(db, email));
    // One time in a million they're the same.
    while (second === first) second = codeIn(await startReset(db, email));
    assert.equal(await finish(first), undefined);
    assert.ok(await finish(second));
  });

  it(`sends ${MAX_CODES_A_DAY} codes a day, even asked for all at once, and starts again the next`, async () => {
    const asked = await Promise.all(
      Array.from({ length: MAX_CODES_A_DAY + 2 }, () => startReset(db, email)),
    );
    assert.equal(asked.filter((sent) => sent).length, MAX_CODES_A_DAY);
    await age("23 hours");
    assert.equal(await startReset(db, email), undefined);
    await age("1 hour");
    assert.ok(await startReset(db, email));
    const { rows } = await db.query(
      "SELECT id FROM password_resets WHERE account_id = $1",
      [id],
    );
    assert.equal(rows.length, 1, "the old ones are gone");
  });

  it("locks the account while its codes are counted, before counting them", async () => {
    // Seen in the queries: the test database runs one transaction at a
    // time, so two counting at once can't happen here as on a real one.
    const asked: string[] = [];
    const watched: Database = {
      ...db,
      transaction: (work) =>
        db.transaction((tx) =>
          work({
            query: (text, params) => {
              asked.push(text);
              return tx.query(text, params);
            },
          }),
        ),
    };
    await startReset(watched, email);
    const locked = asked.findIndex((text) => /FOR NO KEY UPDATE/.test(text));
    const counted = asked.findIndex((text) => /SELECT 1 FROM/.test(text));
    assert.ok(locked >= 0 && locked < counted);
  });

  it("ends the account's sign-ins and grants, keeping the session it's done in, and everyone else's", async () => {
    const record = (
      model: string,
      name: string,
      payload: object,
      grant: string | null = null,
      uid: string | null = null,
    ) =>
      db.query(
        `INSERT INTO oidc_payloads (model, id, payload, grant_id, uid)
         VALUES ($1, $2, $3::jsonb, $4, $5)`,
        [model, `${name}-${count}`, JSON.stringify(payload), grant, uid],
      );
    const mine = { accountId: id };
    await record("Session", "here", mine, null, "uid-here");
    await record("Session", "there", mine, null, "uid-there");
    await record("Grant", "grant", mine);
    await record("AccessToken", "access", mine, "g1");
    await record("RefreshToken", "refresh", mine, "g1");
    await record("AuthorizationCode", "code", mine, "g2");
    // A sign-in as them submitted, but not carried on with yet.
    await record("Interaction", "held", { result: { login: mine } });
    await record("Interaction", "other", { params: {} });
    await record("Session", "theirs", { accountId: "x" }, null, "uid-theirs");
    await record("AccessToken", "theirs", { accountId: "x" }, "g3");

    const code = codeIn(await startReset(db, email));
    assert.ok(await check(code));
    const reset = await finishReset(db, {
      email,
      uid: UID,
      password: NEW,
      keepSession: "uid-here",
    });
    assert.deepEqual([...reset!.grantIds].sort(), ["g1", "g2"]);
    const { rows } = await db.query<{ name: string }>(
      "SELECT model || ' ' || id AS name FROM oidc_payloads ORDER BY 1",
    );
    assert.deepEqual(
      rows.map((row) => row.name),
      [
        `AccessToken theirs-${count}`,
        `Interaction other-${count}`,
        `Session here-${count}`,
        `Session theirs-${count}`,
      ],
    );
  });
});
