// Resetting a forgotten password: a code emailed to the player, typed in,
// and then a new password. A code rather than a link, because a sign-in only
// carries on in the browser it was started in, and a link can open in
// another. Six digits are few enough to guess, so a code only lasts a
// while, takes a few tries, and there are only so many a day.
import { randomInt } from "node:crypto";
import { standInHash } from "./accounts.js";
import { deleteSignIns } from "./adapter.js";
import type { Database } from "./database.js";
import type { Email } from "./email.js";
import { hashPassword, verifyPassword } from "./passwords.js";

export const CODE_DIGITS = 6;
export const CODE_LIFETIME_MINUTES = 15;
/** How long there is to choose the new password once the code's been typed in. */
export const PASSWORD_MINUTES = 15;
export const MAX_CODE_TRIES = 5;
export const MAX_CODES_A_DAY = 5;

/**
 * Makes a code for the account with this email, returning the email to
 * send it in. Nothing when there's no such account, or it's had its codes
 * for the day - and the player isn't told which, so the page doesn't
 * reveal who has an account. Only the newest code works.
 */
export async function startReset(
  db: Database,
  email: string,
): Promise<Email | undefined> {
  const code = String(randomInt(10 ** CODE_DIGITS)).padStart(CODE_DIGITS, "0");
  // Before looking the account up, so having none takes as long.
  const codeHash = await hashPassword(code);
  return db.transaction(async (tx) => {
    // Locked, so codes asked for all at once are counted one by one.
    const { rows } = await tx.query<{ id: string; email: string }>(
      `SELECT id, email FROM accounts WHERE lower(email) = lower($1)
       FOR NO KEY UPDATE`,
      [email.trim()],
    );
    const account = rows[0];
    if (!account) return undefined;
    await tx.query(
      "DELETE FROM password_resets WHERE sent_at <= now() - interval '1 day'",
    );
    const sent = await tx.query(
      "SELECT 1 FROM password_resets WHERE account_id = $1",
      [account.id],
    );
    if (sent.rows.length >= MAX_CODES_A_DAY) return undefined;
    await tx.query(
      "INSERT INTO password_resets (account_id, code_hash) VALUES ($1, $2)",
      [account.id, codeHash],
    );
    return resetEmail(account.email, code);
  });
}

function resetEmail(to: string, code: string): Email {
  return {
    to,
    subject: "Your Hero Academy password reset code",
    text: `Your code to reset your Hero Academy password is ${code}

Type it into the page you asked for it on. It works for ${CODE_LIFETIME_MINUTES} minutes.

If you didn't ask for this, you can ignore it: your password hasn't changed. Don't give the code to anyone.`,
  };
}

/**
 * Whether `code` is the newest one of the account with this email, not run
 * out or used up. If so, the sign-in it was typed into (`uid`, which only
 * its own browser can carry on with) can set a new password, and no other
 * can use the code. The same answer whatever's wrong with it.
 */
export async function checkCode(
  db: Database,
  { email, code, uid }: { email: string; code: string; uid: string },
): Promise<boolean> {
  // The try's counted before the code's checked, so guesses sent all at
  // once can't slip through together.
  const { rows } = await db.query<{ id: string; code_hash: string }>(
    `UPDATE password_resets SET tries = tries + 1
     WHERE id = (SELECT resets.id FROM password_resets AS resets
                 JOIN accounts ON accounts.id = resets.account_id
                 WHERE lower(accounts.email) = lower($1)
                 ORDER BY resets.id DESC LIMIT 1)
       AND tries < $2 AND sent_at > now() - make_interval(mins => $3)
     RETURNING id, code_hash`,
    [email.trim(), MAX_CODE_TRIES, CODE_LIFETIME_MINUTES],
  );
  const reset = rows[0];
  const matches = await verifyPassword(
    // However it was typed or pasted: "123 456" is the same code.
    code.replace(/\s/g, ""),
    reset?.code_hash ?? (await standInHash()),
  );
  if (!reset || !matches) return false;
  // The same sign-in can send it again: its page reloaded, say.
  const checked = await db.query(
    `UPDATE password_resets SET checked_by = $2, checked_at = now()
     WHERE id = $1 AND (checked_by IS NULL OR checked_by = $2)
     RETURNING id`,
    [reset.id, uid],
  );
  return checked.rows.length > 0;
}

export interface Reset {
  accountId: string;
  /** The grants ended with it, for whatever's remembered of them to be forgotten too. */
  grantIds: string[];
}

/**
 * Sets the password of the account with this email to `password` (already
 * checked), if sign-in `uid` got its code right (checkCode) no more than
 * PASSWORD_MINUTES ago, and signs it out everywhere but `keepSession`, the
 * browser session it's being done in. Nothing otherwise.
 */
export async function finishReset(
  db: Database,
  {
    email,
    uid,
    password,
    keepSession,
  }: { email: string; uid: string; password: string; keepSession?: string },
): Promise<Reset | undefined> {
  const passwordHash = await hashPassword(password);
  return db.transaction(async (tx) => {
    // Whoever deletes the code is the one using it: it works once.
    const { rows } = await tx.query<{ account_id: string }>(
      `DELETE FROM password_resets USING accounts
       WHERE accounts.id = account_id AND lower(accounts.email) = lower($1)
         AND checked_by = $2
         AND checked_at > now() - make_interval(mins => $3)
       RETURNING account_id`,
      [email.trim(), uid, PASSWORD_MINUTES],
    );
    if (rows.length === 0) return undefined;
    const accountId = rows[0].account_id;
    await tx.query("DELETE FROM password_resets WHERE account_id = $1", [
      accountId,
    ]);
    await tx.query("UPDATE accounts SET password_hash = $2 WHERE id = $1", [
      accountId,
      passwordHash,
    ]);
    return {
      accountId,
      grantIds: await deleteSignIns(tx, accountId, keepSession),
    };
  });
}
