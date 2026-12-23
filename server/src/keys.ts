// Makes the server's two secret settings. `npm run keys -w server` prints
// fresh ones, ready to paste into server/.env or Render's environment
// settings. Make them once per place the server runs and keep them:
// new signing keys sign every player out.
import { generateKeyPairSync, randomBytes, randomUUID } from "node:crypto";

export interface GeneratedKeys {
  /** AUTH_SIGNING_KEYS: one RSA key (RS256, what OpenID Connect assumes) as a private JWKS. */
  signingKeys: string;
  /** AUTH_COOKIE_KEYS: 32 random bytes. */
  cookieKeys: string;
}

export function generateKeys(): GeneratedKeys {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const key = {
    ...privateKey.export({ format: "jwk" }),
    kid: randomUUID(),
    alg: "RS256",
    use: "sig",
  };
  return {
    signingKeys: JSON.stringify({ keys: [key] }),
    cookieKeys: randomBytes(32).toString("base64url"),
  };
}

/** Prints new keys as .env lines (Render takes the part after `=`, without the quotes). */
export function printKeys(log: (line: string) => void = console.log): void {
  const { signingKeys, cookieKeys } = generateKeys();
  log(`AUTH_SIGNING_KEYS='${signingKeys}'`);
  log(`AUTH_COOKIE_KEYS=${cookieKeys}`);
}
