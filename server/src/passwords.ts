// Password hashing with Argon2id, built into Node's crypto. A stored hash
// carries its own settings (the standard "$argon2id$v=19$m=...,t=...,p=..."
// text), so the settings below can be raised later without breaking the
// passwords already stored.
import { argon2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

/** OWASP's recommended Argon2id settings: 19 MiB of memory, 2 passes, 1 lane. */
export const ARGON2_SETTINGS = { memory: 19456, passes: 2, parallelism: 1 };
const SALT_BYTES = 16;
const HASH_BYTES = 32;

interface Argon2Run {
  memory: number;
  passes: number;
  parallelism: number;
  salt: Buffer;
  hashBytes: number;
}

const argon2Async = promisify(argon2);

function runArgon2(password: string, run: Argon2Run): Promise<Buffer> {
  return argon2Async("argon2id", {
    message: password,
    nonce: run.salt,
    memory: run.memory,
    passes: run.passes,
    parallelism: run.parallelism,
    tagLength: run.hashBytes,
  });
}

/** Hashes `password` with a fresh random salt, ready to store. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const { memory, passes, parallelism } = ARGON2_SETTINGS;
  const hash = await runArgon2(password, {
    ...ARGON2_SETTINGS,
    salt,
    hashBytes: HASH_BYTES,
  });
  return `$argon2id$v=19$m=${memory},t=${passes},p=${parallelism}$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

const STORED =
  /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([\w-]+)\$([\w-]+)$/;

/**
 * Whether `password` is the one `stored` was made from. A `stored` value
 * that isn't a hash this module made never matches.
 */
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = STORED.exec(stored);
  if (!parts) return false;
  const expected = Buffer.from(parts[5], "base64url");
  const actual = await runArgon2(password, {
    memory: Number(parts[1]),
    passes: Number(parts[2]),
    parallelism: Number(parts[3]),
    salt: Buffer.from(parts[4], "base64url"),
    hashBytes: expected.length,
  });
  // Compared in constant time, so the time taken says nothing about how
  // much of the hash matched.
  return timingSafeEqual(actual, expected);
}
