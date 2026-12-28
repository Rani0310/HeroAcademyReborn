// Where oidc-provider keeps its records: sign-in sessions, half-finished
// sign-ins, one-time codes, tokens and grants, all in Postgres's
// oidc_payloads table (see migrations.ts), so a restart or deploy signs
// no one out. It does what the library's own development-only
// MemoryAdapter (oidc-provider/lib/adapters/memory_adapter.js) does,
// record for record.
//
// Access tokens it has found are remembered too, so the games API's check
// of the token on each request (a waiting game asks every 25s) doesn't
// keep the database awake: Neon's free plan counts every hour it's up. That
// takes this server being the only one writing the table - every change to
// a record goes through here and forgets what's remembered of it - which
// it is: Render runs one copy.
import type { Adapter, AdapterFactory, AdapterPayload } from "oidc-provider";
import type { Database, Queryable } from "./database.js";

/**
 * The kinds of record a grant owns. Revoking a grant removes all of
 * them, whichever kind it's revoked through, as the MemoryAdapter does.
 */
export const GRANTABLE_MODELS: readonly string[] = [
  "AccessToken",
  "AuthorizationCode",
  "RefreshToken",
  "DeviceCode",
  "BackchannelAuthenticationRequest",
  "PreAuthorizedCode",
];

/** Seconds since 1970, which is how oidc-provider stamps a used record. */
function epochTime(): number {
  return Math.floor(Date.now() / 1000);
}

/** The kind of record remembered once found: the one every games request looks up. */
export const REMEMBERED_MODEL = "AccessToken";

/** The access tokens found, shared by every kind's adapter (a grant can be revoked through any of them). */
class RememberedTokens {
  /** Each by its id, with when the database stops finding it (ms since 1970; null for never). */
  readonly #tokens = new Map<
    string,
    { payload: AdapterPayload; expiresAt: number | null }
  >();
  /** How many changes there have been, for a find to tell if one landed while it looked. */
  #changes = 0;

  get size(): number {
    return this.#tokens.size;
  }

  /** A copy of token `id`, if it's remembered and hasn't run out. */
  find(id: string): AdapterPayload | undefined {
    const token = this.#tokens.get(id);
    if (!token) return undefined;
    if (token.expiresAt !== null && token.expiresAt <= Date.now()) {
      this.#tokens.delete(id);
      return undefined;
    }
    return structuredClone(token.payload);
  }

  /** Where the changes stand now, to hand back to `remember`. */
  get changes(): number {
    return this.#changes;
  }

  /**
   * Remembers token `id` as found - unless something changed since
   * `changes` (taken before looking), which could have been to it. Those
   * that have run out are let go meanwhile, as most are never asked for
   * again once renewed.
   */
  remember(
    id: string,
    payload: AdapterPayload,
    expiresAt: Date | null,
    changes: number,
  ): void {
    if (changes !== this.#changes) return;
    const now = Date.now();
    for (const [other, token] of this.#tokens) {
      if (token.expiresAt !== null && token.expiresAt <= now) {
        this.#tokens.delete(other);
      }
    }
    this.#tokens.set(id, {
      payload: structuredClone(payload),
      expiresAt: expiresAt?.getTime() ?? null,
    });
  }

  /** Forgets token `id`, which is changing. */
  forget(id: string): void {
    this.#changes++;
    this.#tokens.delete(id);
  }

  /** Forgets every token grant `grantId` owns, which is being revoked. */
  forgetGrant(grantId: string): void {
    this.#changes++;
    for (const [id, token] of this.#tokens) {
      if (token.payload.grantId === grantId) this.#tokens.delete(id);
    }
  }
}

class PostgresAdapter implements Adapter {
  readonly #db: Database;
  readonly #model: string;
  readonly #clockTolerance: number;
  readonly #remembered: RememberedTokens;

  constructor(
    db: Database,
    model: string,
    clockTolerance: number,
    remembered: RememberedTokens,
  ) {
    this.#db = db;
    this.#model = model;
    this.#clockTolerance = clockTolerance;
    this.#remembered = remembered;
  }

  /** Forgets record `id`, if it's of the kind remembered: it's changing. */
  #forget(id: string): void {
    if (this.#model === REMEMBERED_MODEL) this.#remembered.forget(id);
  }

  async upsert(
    id: string,
    payload: AdapterPayload,
    expiresIn?: number,
  ): Promise<void> {
    // Kept for `clockTolerance` past its expiry, as the provider still
    // accepts a record that late; with no `expiresIn` it never expires.
    const lifetime =
      expiresIn === undefined ? null : expiresIn + this.#clockTolerance;
    // Forgotten once the write's done, whether or not it went through: a
    // find that started before it may have read what it replaces.
    await this.#db
      .query(
        `INSERT INTO oidc_payloads (model, id, payload, grant_id, user_code, uid, expires_at)
         VALUES ($1, $2, $3::jsonb, $4, $5, $6, now() + make_interval(secs => $7))
         ON CONFLICT (model, id) DO UPDATE SET
           payload = excluded.payload,
           grant_id = excluded.grant_id,
           user_code = excluded.user_code,
           uid = excluded.uid,
           expires_at = excluded.expires_at`,
        [
          this.#model,
          id,
          JSON.stringify(payload),
          payload.grantId ?? null,
          payload.userCode ?? null,
          payload.uid ?? null,
          lifetime,
        ],
      )
      .finally(() => this.#forget(id));
  }

  async find(id: string): Promise<AdapterPayload | undefined> {
    if (this.#model !== REMEMBERED_MODEL) return this.#findWhere("id", id);
    const remembered = this.#remembered.find(id);
    if (remembered) return remembered;
    const changes = this.#remembered.changes;
    const found = await this.#findRow("id", id);
    if (found) {
      this.#remembered.remember(id, found.payload, found.expires_at, changes);
    }
    return found?.payload;
  }

  findByUid(uid: string): Promise<AdapterPayload | undefined> {
    return this.#findWhere("uid", uid);
  }

  findByUserCode(userCode: string): Promise<AdapterPayload | undefined> {
    return this.#findWhere("user_code", userCode);
  }

  async consume(id: string): Promise<void> {
    await this.#db
      .query(
        `UPDATE oidc_payloads SET payload = payload || jsonb_build_object('consumed', $3::bigint)
         WHERE model = $1 AND id = $2`,
        [this.#model, id, epochTime()],
      )
      .finally(() => this.#forget(id));
  }

  async destroy(id: string): Promise<void> {
    await this.#db
      .query("DELETE FROM oidc_payloads WHERE model = $1 AND id = $2", [
        this.#model,
        id,
      ])
      .finally(() => this.#forget(id));
  }

  async revokeByGrantId(grantId: string): Promise<void> {
    await this.#db
      .query(
        "DELETE FROM oidc_payloads WHERE grant_id = $1 AND model = ANY($2::text[])",
        [grantId, GRANTABLE_MODELS],
      )
      .finally(() => this.#remembered.forgetGrant(grantId));
  }

  /** The unexpired record of this kind whose `column` is `value`. */
  async #findWhere(
    column: "id" | "uid" | "user_code",
    value: string,
  ): Promise<AdapterPayload | undefined> {
    return (await this.#findRow(column, value))?.payload;
  }

  /** The unexpired record of this kind whose `column` is `value`, with when it runs out. */
  async #findRow(
    column: "id" | "uid" | "user_code",
    value: string,
  ): Promise<{ payload: AdapterPayload; expires_at: Date | null } | undefined> {
    const { rows } = await this.#db.query<{
      payload: AdapterPayload;
      expires_at: Date | null;
    }>(
      `SELECT payload, expires_at FROM oidc_payloads
       WHERE model = $1 AND ${column} = $2 AND (expires_at IS NULL OR expires_at > now())`,
      [this.#model, value],
    );
    return rows[0];
  }
}

/**
 * Signs account `accountId` out everywhere: every browser session but
 * `keepSession`, and every grant with its tokens, along with any sign-in
 * as them still to be carried on with. Returns the grants' ids, for the
 * provider to revoke once `tx` is committed: the access tokens remembered
 * (above) are only forgotten through it.
 */
export async function deleteSignIns(
  tx: Queryable,
  accountId: string,
  keepSession: string | undefined,
): Promise<string[]> {
  const { rows } = await tx.query<{ grant_id: string | null }>(
    `DELETE FROM oidc_payloads
     WHERE (payload ->> 'accountId' = $1
            OR payload #>> '{result,login,accountId}' = $1)
       AND NOT (model = 'Session' AND uid IS NOT DISTINCT FROM $2)
     RETURNING grant_id`,
    [accountId, keepSession ?? null],
  );
  return [...new Set(rows.flatMap((row) => row.grant_id ?? []))];
}

/**
 * The `adapter` setting for oidc-provider: one adapter per kind of record,
 * all sharing `db` and the access tokens remembered. `clockTolerance` must
 * be the provider's own setting. `remembered()` says how many tokens are
 * remembered right now.
 */
export function postgresAdapter(
  db: Database,
  clockTolerance: number,
): AdapterFactory & { remembered(): number } {
  const remembered = new RememberedTokens();
  return Object.assign(
    (model: string) =>
      new PostgresAdapter(db, model, clockTolerance, remembered),
    { remembered: () => remembered.size },
  );
}
