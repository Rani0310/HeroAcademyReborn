// Where oidc-provider keeps its records: sign-in sessions, half-finished
// sign-ins, one-time codes, tokens and grants, all in Postgres's
// oidc_payloads table (see migrations.ts), so a restart or deploy signs
// no one out. It does what the library's own development-only
// MemoryAdapter (oidc-provider/lib/adapters/memory_adapter.js) does,
// record for record.
import type { Adapter, AdapterFactory, AdapterPayload } from "oidc-provider";
import type { Database } from "./database.js";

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

class PostgresAdapter implements Adapter {
  readonly #db: Database;
  readonly #model: string;
  readonly #clockTolerance: number;

  constructor(db: Database, model: string, clockTolerance: number) {
    this.#db = db;
    this.#model = model;
    this.#clockTolerance = clockTolerance;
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
    await this.#db.query(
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
    );
  }

  find(id: string): Promise<AdapterPayload | undefined> {
    return this.#findWhere("id", id);
  }

  findByUid(uid: string): Promise<AdapterPayload | undefined> {
    return this.#findWhere("uid", uid);
  }

  findByUserCode(userCode: string): Promise<AdapterPayload | undefined> {
    return this.#findWhere("user_code", userCode);
  }

  async consume(id: string): Promise<void> {
    await this.#db.query(
      `UPDATE oidc_payloads SET payload = payload || jsonb_build_object('consumed', $3::bigint)
       WHERE model = $1 AND id = $2`,
      [this.#model, id, epochTime()],
    );
  }

  async destroy(id: string): Promise<void> {
    await this.#db.query(
      "DELETE FROM oidc_payloads WHERE model = $1 AND id = $2",
      [this.#model, id],
    );
  }

  async revokeByGrantId(grantId: string): Promise<void> {
    await this.#db.query(
      "DELETE FROM oidc_payloads WHERE grant_id = $1 AND model = ANY($2::text[])",
      [grantId, GRANTABLE_MODELS],
    );
  }

  /** The unexpired record of this kind whose `column` is `value`. */
  async #findWhere(
    column: "id" | "uid" | "user_code",
    value: string,
  ): Promise<AdapterPayload | undefined> {
    const { rows } = await this.#db.query<{ payload: AdapterPayload }>(
      `SELECT payload FROM oidc_payloads
       WHERE model = $1 AND ${column} = $2 AND (expires_at IS NULL OR expires_at > now())`,
      [this.#model, value],
    );
    return rows[0]?.payload;
  }
}

/**
 * The `adapter` setting for oidc-provider: one adapter per kind of record,
 * all sharing `db`. `clockTolerance` must be the provider's own setting.
 */
export function postgresAdapter(
  db: Database,
  clockTolerance: number,
): AdapterFactory {
  return (model) => new PostgresAdapter(db, model, clockTolerance);
}
