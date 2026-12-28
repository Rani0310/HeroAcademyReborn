// Players' accounts: making one, checking an email and password, and
// looking one up. Passwords are only ever stored hashed (passwords.ts).
import { randomUUID } from "node:crypto";
import type { Database } from "./database.js";
import { hashPassword, verifyPassword } from "./passwords.js";

export type Account = {
  /** Never changes, unlike the email or nickname: tokens name the player by it. */
  id: string;
  email: string;
  nickname: string;
};

/** The original's rule: 4-16 letters, numbers, hyphens and underscores. */
export const NICKNAME = /^[A-Za-z0-9_-]{4,16}$/;
export const MIN_PASSWORD_LENGTH = 8;
/** Long enough for any passphrase; a cap so no one can make hashing slow. */
export const MAX_PASSWORD_LENGTH = 256;
/** The longest an email address can be. */
const MAX_EMAIL_LENGTH = 254;
/** Loose on purpose: whether an address really works is for an emailed link to show. */
const EMAIL = /^[^\s@]+@[^\s@]+$/;

export interface NewAccount {
  email: string;
  nickname: string;
  password: string;
  /** The password typed again, so a typo can't become the only way in. */
  confirmPassword: string;
}

/** Whether `email` could be an email address. */
export function looksLikeEmail(email: string): boolean {
  return email.length <= MAX_EMAIL_LENGTH && EMAIL.test(email);
}

/** What's wrong with a new password and it typed again, in words for the player. */
export type PasswordProblems = Partial<
  Record<"password" | "confirmPassword", string>
>;

export function checkNewPassword(
  password: string,
  confirmPassword: string,
): PasswordProblems {
  const problems: PasswordProblems = {};
  if (password.length < MIN_PASSWORD_LENGTH) {
    problems.password = `Passwords need at least ${MIN_PASSWORD_LENGTH} characters.`;
  } else if (password.length > MAX_PASSWORD_LENGTH) {
    problems.password = `Passwords can be at most ${MAX_PASSWORD_LENGTH} characters.`;
  }
  if (confirmPassword !== password) {
    problems.confirmPassword = "The two passwords don't match.";
  }
  return problems;
}

/** What's wrong with each field of a sign-up, in words for the player. */
export type SignUpProblems = Partial<Record<keyof NewAccount, string>>;

export type SignUpResult =
  { ok: true; account: Account } | { ok: false; problems: SignUpProblems };

/** Checks a sign-up's fields, without looking at the database. */
export function checkNewAccount({
  email,
  nickname,
  password,
  confirmPassword,
}: NewAccount): SignUpProblems {
  const problems: SignUpProblems = {};
  if (!looksLikeEmail(email)) {
    problems.email = "That doesn't look like an email address.";
  }
  if (!NICKNAME.test(nickname)) {
    problems.nickname =
      "Nicknames are 4 to 16 letters, numbers, hyphens and underscores.";
  }
  return { ...problems, ...checkNewPassword(password, confirmPassword) };
}

/**
 * Makes an account, or says what's wrong. The email and nickname are
 * trimmed; the password is kept exactly as typed.
 */
export async function createAccount(
  db: Database,
  fields: NewAccount,
): Promise<SignUpResult> {
  const email = fields.email.trim();
  const nickname = fields.nickname.trim();
  const problems = checkNewAccount({
    email,
    nickname,
    password: fields.password,
    confirmPassword: fields.confirmPassword,
  });
  if (Object.keys(problems).length > 0) return { ok: false, problems };

  const account = { id: randomUUID(), email, nickname };
  try {
    await db.query(
      "INSERT INTO accounts (id, email, nickname, password_hash) VALUES ($1, $2, $3, $4)",
      [account.id, email, nickname, await hashPassword(fields.password)],
    );
  } catch (error) {
    // The unique indexes decide "already taken", so two sign-ups racing for
    // the same nickname can't both win.
    const taken = (error as { constraint?: string }).constraint;
    if (taken === "accounts_email") {
      return {
        ok: false,
        problems: { email: "There's already an account with that email." },
      };
    }
    if (taken === "accounts_nickname") {
      return {
        ok: false,
        problems: { nickname: "That nickname is already taken." },
      };
    }
    throw error;
  }
  return { ok: true, account };
}

/**
 * Checked against when there's no account with the email, so a wrong
 * email takes as long as a wrong password and the time taken doesn't
 * reveal who has an account. (Made once, on first use.)
 */
let standIn: Promise<string> | undefined;

export function standInHash(): Promise<string> {
  return (standIn ??= hashPassword(randomUUID()));
}

/** The account with this email and password, if there is one. */
export async function signIn(
  db: Database,
  email: string,
  password: string,
): Promise<Account | undefined> {
  const { rows } = await db.query<Account & { password_hash: string }>(
    "SELECT id, email, nickname, password_hash FROM accounts WHERE lower(email) = lower($1)",
    [email.trim()],
  );
  const found = rows[0];
  const matches = await verifyPassword(
    password,
    found?.password_hash ?? (await standInHash()),
  );
  if (!found || !matches) return undefined;
  return { id: found.id, email: found.email, nickname: found.nickname };
}

export async function findAccount(
  db: Database,
  id: string,
): Promise<Account | undefined> {
  const { rows } = await db.query<Account>(
    "SELECT id, email, nickname FROM accounts WHERE id = $1",
    [id],
  );
  return rows[0];
}

/** The account whose nickname is `nickname`, whatever its case (nicknames are unique ignoring it). */
export async function findAccountByNickname(
  db: Database,
  nickname: string,
): Promise<Account | undefined> {
  const { rows } = await db.query<Account>(
    "SELECT id, email, nickname FROM accounts WHERE lower(nickname) = lower($1)",
    [nickname],
  );
  return rows[0];
}
