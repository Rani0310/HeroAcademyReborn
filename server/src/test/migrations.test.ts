import { after, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { openDatabase, type Database, type Queryable } from "../database.js";
import { MIGRATIONS, migrate } from "../migrations.js";
import { startTestDatabase, type TestDatabase } from "./test-utils.js";

const STEP_A = "CREATE TABLE a (x int)";
const STEP_B = "CREATE TABLE b (x int); CREATE TABLE c (x int)";

async function tableExists(db: Database, name: string): Promise<boolean> {
  const { rows } = await db.query<{ found: string | null }>(
    "SELECT to_regclass($1)::text AS found",
    [name],
  );
  return rows[0].found !== null;
}

async function versions(db: Database): Promise<number[]> {
  const { rows } = await db.query<{ version: number }>(
    "SELECT version FROM schema_migrations ORDER BY version",
  );
  return rows.map((row) => row.version);
}

describe("migrate", () => {
  let server: TestDatabase;
  let db: Database;

  beforeEach(async () => {
    await db?.close();
    await server?.stop();
    server = await startTestDatabase();
    db = openDatabase(server.url);
  });

  after(async () => {
    await db.close();
    await server.stop();
  });

  it("runs every step on a new database and records each one", async () => {
    assert.deepEqual(await migrate(db, [STEP_A, STEP_B]), [1, 2]);
    for (const table of ["a", "b", "c"])
      assert.ok(await tableExists(db, table), table);
    assert.deepEqual(await versions(db), [1, 2]);
  });

  it("runs nothing the second time", async () => {
    await migrate(db, [STEP_A]);
    assert.deepEqual(await migrate(db, [STEP_A]), []);
    assert.deepEqual(await versions(db), [1]);
  });

  it("runs only the steps added since last time", async () => {
    await migrate(db, [STEP_A]);
    assert.deepEqual(await migrate(db, [STEP_A, STEP_B]), [2]);
    assert.ok(await tableExists(db, "b"));
  });

  it("applies nothing at all if any step fails", async () => {
    await assert.rejects(migrate(db, [STEP_A, "CREATE TABLE oops ("]));
    assert.equal(await tableExists(db, "a"), false);
    assert.equal(await tableExists(db, "schema_migrations"), false);
  });

  it("takes the migration lock before anything else", async () => {
    // Two servers starting together (an old and a new one, mid-deploy) must
    // not both migrate. PGlite is a single Postgres session, so it can't
    // show one server waiting for the other; this pins that the lock is
    // taken, first thing, inside the migration's transaction.
    const seen: string[] = [];
    const recording: Database = {
      ...db,
      transaction: (work) =>
        db.transaction((tx) =>
          work({
            query: (text, params) => {
              seen.push(text);
              return tx.query(text, params);
            },
          } as Queryable),
        ),
    };
    await migrate(recording, [STEP_A]);
    assert.match(seen[0], /^SELECT pg_advisory_xact_lock\(\$1\)$/);
  });

  describe("the shipped steps", () => {
    it("build the sign-in server's table", async () => {
      assert.deepEqual(
        await migrate(db),
        MIGRATIONS.map((_, index) => index + 1),
      );
      const { rows } = await db.query<{
        column_name: string;
        data_type: string;
        is_nullable: string;
      }>(
        `SELECT column_name, data_type, is_nullable FROM information_schema.columns
         WHERE table_name = 'oidc_payloads' ORDER BY ordinal_position`,
      );
      assert.deepEqual(
        rows.map((row) => [row.column_name, row.data_type, row.is_nullable]),
        [
          ["model", "text", "NO"],
          ["id", "text", "NO"],
          ["payload", "jsonb", "NO"],
          ["grant_id", "text", "YES"],
          ["user_code", "text", "YES"],
          ["uid", "text", "YES"],
          ["expires_at", "timestamp with time zone", "YES"],
        ],
      );
    });

    it("build the games' tables: a game, and its two seats' players", async () => {
      await migrate(db);
      const columns = async (table: string) =>
        (
          await db.query<{
            column_name: string;
            data_type: string;
            is_nullable: string;
            column_default: string | null;
          }>(
            `SELECT column_name, data_type, is_nullable, column_default
             FROM information_schema.columns
             WHERE table_name = $1 ORDER BY ordinal_position`,
            [table],
          )
        ).rows.map((row) => [
          row.column_name,
          row.data_type,
          row.is_nullable,
          row.column_default,
        ]);
      assert.deepEqual(await columns("games"), [
        ["id", "text", "NO", null],
        ["board", "integer", "NO", null],
        ["creation_method", "text", "NO", null],
        ["created_at", "timestamp with time zone", "NO", "now()"],
        ["current_turn_player", "integer", "NO", "0"],
        ["turn_count", "integer", "NO", "0"],
        ["last_turn_at", "timestamp with time zone", "YES", null],
        ["is_complete", "boolean", "NO", "false"],
        // How a finished game ended.
        ["outcome", "text", "YES", null],
        // The board as the last turn left it.
        ["board_state", "jsonb", "YES", null],
        // When it last changed: one sequence for every game.
        ["change", "bigint", "NO", "nextval('game_changes'::regclass)"],
        // The seat that won it.
        ["winner", "integer", "YES", null],
        // The finished game it's a rematch of.
        ["rematch_of", "text", "YES", null],
        // When it ended.
        ["ended_at", "timestamp with time zone", "YES", null],
      ]);
      assert.deepEqual(await columns("game_players"), [
        ["game_id", "text", "NO", null],
        ["seat", "integer", "NO", null],
        ["account_id", "text", "NO", null],
        ["team", "text", "YES", null],
        // Each player's own tiles, none until they've picked a team.
        ["rack", "jsonb", "YES", null],
        ["deck", "jsonb", "YES", null],
        // Whether they've still to open the game to see how it ended.
        ["notify", "boolean", "NO", "false"],
      ]);

      // Only seats 0 and 1, one player each, and only real games and
      // accounts.
      await db.query(
        "INSERT INTO accounts (id, email, nickname, password_hash) VALUES ('a1', 'a@example.com', 'Abel', 'x')",
      );
      await db.query(
        "INSERT INTO games (id, board, creation_method) VALUES ('g1', 0, 'custom')",
      );
      // Each game numbered on from the last, by the same sequence.
      await db.query(
        "INSERT INTO games (id, board, creation_method) VALUES ('g0', 0, 'custom')",
      );
      const changes = (
        await db.query<{ change: string }>(
          "SELECT change FROM games ORDER BY change",
        )
      ).rows.map((row) => Number(row.change));
      assert.equal(changes[1], changes[0]! + 1);
      const seat = (game: string, seat: number, account: string) =>
        db.query(
          "INSERT INTO game_players (game_id, seat, account_id) VALUES ($1, $2, $3)",
          [game, seat, account],
        );
      await seat("g1", 0, "a1");
      await assert.rejects(seat("g1", 2, "a1"), /game_players_seat_check/);
      // Only an ending the server knows.
      await assert.rejects(
        db.query("UPDATE games SET outcome = 'flipped' WHERE id = 'g1'"),
        /games_outcome_check/,
      );
      await db.query("UPDATE games SET outcome = 'declined' WHERE id = 'g1'");
      // Won, by seat 0 or 1 - and a winner only once it's won.
      await assert.rejects(
        db.query("UPDATE games SET outcome = 'won' WHERE id = 'g1'"),
        /games_won_check/,
      );
      await assert.rejects(
        db.query("UPDATE games SET winner = 1 WHERE id = 'g1'"),
        /games_won_check/,
      );
      await assert.rejects(
        db.query(
          "UPDATE games SET outcome = 'won', winner = 2 WHERE id = 'g1'",
        ),
        /games_winner_check/,
      );
      await db.query(
        "UPDATE games SET outcome = 'won', winner = 1 WHERE id = 'g1'",
      );
      await assert.rejects(
        db.query("UPDATE games SET outcome = NULL WHERE id = 'g1'"),
        /games_won_check/,
      );
      await db.query(
        "UPDATE games SET outcome = NULL, winner = NULL WHERE id = 'g1'",
      );
      // Timed out before any turn: no winner.
      await assert.rejects(
        db.query(
          "UPDATE games SET outcome = 'timed-out', winner = 0 WHERE id = 'g1'",
        ),
        /games_won_check/,
      );
      await db.query("UPDATE games SET outcome = 'timed-out' WHERE id = 'g1'");
      await db.query("UPDATE games SET outcome = 'cancelled' WHERE id = 'g1'");
      // Resigned: with a winner, or none.
      await db.query("UPDATE games SET outcome = 'resigned' WHERE id = 'g1'");
      await db.query("UPDATE games SET winner = 0 WHERE id = 'g1'");
      await db.query(
        "UPDATE games SET outcome = 'timed-out', winner = NULL WHERE id = 'g1'",
      );
      // Timed out after one: lost by one seat, the other its winner, as for
      // a game won - and a winner then too.
      await assert.rejects(
        db.query("UPDATE games SET turn_count = 1 WHERE id = 'g1'"),
        /games_won_check/,
      );
      await db.query(
        "UPDATE games SET turn_count = 1, winner = 0 WHERE id = 'g1'",
      );
      await assert.rejects(
        db.query("UPDATE games SET outcome = 'declined' WHERE id = 'g1'"),
        /games_won_check/,
      );
      await db.query(
        "UPDATE games SET outcome = NULL, winner = NULL, turn_count = 0 WHERE id = 'g1'",
      );
      // Over exactly when it has an end, and the other way round.
      await assert.rejects(
        db.query("UPDATE games SET is_complete = true WHERE id = 'g1'"),
        /games_ended_check/,
      );
      await assert.rejects(
        db.query("UPDATE games SET ended_at = now() WHERE id = 'g1'"),
        /games_ended_check/,
      );
      await db.query(
        "UPDATE games SET is_complete = true, ended_at = now() WHERE id = 'g1'",
      );
      // A rematch of a real game only, and of none once that one's gone.
      await assert.rejects(
        db.query("UPDATE games SET rematch_of = 'g2' WHERE id = 'g0'"),
        /games_rematch_of_fkey/,
      );
      await db.query(
        "INSERT INTO games (id, board, creation_method) VALUES ('g3', 0, 'custom')",
      );
      await db.query("UPDATE games SET rematch_of = 'g3' WHERE id = 'g0'");
      await db.query("DELETE FROM games WHERE id = 'g3'");
      assert.deepEqual(
        (await db.query("SELECT rematch_of FROM games WHERE id = 'g0'")).rows,
        [{ rematch_of: null }],
      );
      await assert.rejects(seat("g1", 0, "a1"), /game_players_pkey/);
      await assert.rejects(seat("g2", 1, "a1"), /game_players_game_id_fkey/);
      await assert.rejects(
        seat("g1", 1, "nobody"),
        /game_players_account_id_fkey/,
      );
      const { rows } = await db.query(
        "SELECT indexname FROM pg_indexes WHERE tablename = 'game_players' ORDER BY indexname",
      );
      assert.deepEqual(
        rows.map((row) => row.indexname),
        ["game_players_account_id", "game_players_pkey"],
      );
    });

    it("turn every game's boards into the client's saved units (step 12): no stats, buffs by name - on the board and in either dock, as the last turn left it and as it began - all else as it was, and anything not shaped as a board left alone", async () => {
      await migrate(db, MIGRATIONS.slice(0, 11));
      const stats = {
        name: "knight",
        hitpoints: 800,
        attacks: [{ power: 200 }],
      };
      const sword = { name: "sword", aura: "", effects: [{ value: 1.5 }] };
      const uber = { name: "uber", aura: "Uber", effects: [] };
      /** A unit as the client saves it now, with whatever else it says. */
      const unit = (id: number, more: Record<string, unknown> = {}) => ({
        id,
        typeName: "knight",
        player: 0,
        hp: 700,
        buffs: [
          { name: "sword", sourceUnitId: id },
          { name: "uber", sourceUnitId: 1 },
        ],
        linkedTo: null,
        ...more,
      });
      /** The same unit as a board kept it before. */
      const kept = (id: number, more: Record<string, unknown> = {}) => ({
        ...unit(id, more),
        stats,
        buffs: [
          { spec: sword, sourceUnitId: id },
          { spec: uber, sourceUnitId: 1 },
        ],
      });
      const shape = (
        of: (id: number, more?: Record<string, unknown>) => object,
        first: number,
      ) => ({
        units: [of(first), of(first + 1, { player: 1 }), of(first + 2)],
        ap: 3,
        koCount: 1,
        koCountByType: { knight: 1 },
        gameOver: null,
        victoryPool: [first],
        dockUnits: { 0: [[2, of(first + 3)]], 1: [] },
      });
      const actions = [{ kind: "move", from: [1, 1], to: [2, 1] }];
      const states: [string, unknown][] = [
        [
          "played",
          { seat: 1, board: shape(kept, 10), start: shape(kept, 20), actions },
        ],
        [
          "first",
          { seat: 0, board: shape(kept, 30), start: null, actions: [] },
        ],
        // Kept since: as it is.
        ["since", { seat: 0, board: shape(unit, 50), start: null, actions }],
        ["fresh", null],
        // Not as the client describes a board: left as it is.
        [
          "odd",
          {
            seat: 0,
            board: {
              units: [
                "none",
                { id: 1, buffs: "none" },
                {
                  id: 2,
                  buffs: [
                    "none",
                    { sourceUnitId: 3 },
                    { spec: "sword", sourceUnitId: 3 },
                    { spec: { aura: "" }, sourceUnitId: 3 },
                  ],
                },
              ],
              dockUnits: { 0: "none", 1: [7, [1], [3, kept(40)]] },
              note: { stats },
            },
            start: [kept(41)],
            actions: [{ stats }],
          },
        ],
        ["bare", { seat: 0, board: { ap: 1 } }],
        ["scalar", 5],
      ];
      for (const [id, state] of states) {
        await db.query(
          `INSERT INTO games (id, board, creation_method, board_state)
           VALUES ($1, 0, 'custom', $2::jsonb)`,
          [id, JSON.stringify(state)],
        );
      }
      const { rows: before } = await db.query<{ id: string; change: string }>(
        "SELECT id, change FROM games ORDER BY id",
      );

      assert.deepEqual(await migrate(db, MIGRATIONS.slice(0, 12)), [12]);
      const { rows } = await db.query<{ id: string; board_state: unknown }>(
        "SELECT id, board_state FROM games",
      );
      const now = new Map(rows.map((row) => [row.id, row.board_state]));
      assert.deepEqual(now.get("played"), {
        seat: 1,
        board: shape(unit, 10),
        start: shape(unit, 20),
        actions,
      });
      assert.deepEqual(now.get("first"), {
        seat: 0,
        board: shape(unit, 30),
        start: null,
        actions: [],
      });
      assert.deepEqual(now.get("since"), {
        seat: 0,
        board: shape(unit, 50),
        start: null,
        actions,
      });
      assert.equal(now.get("fresh"), null);
      assert.deepEqual(now.get("odd"), {
        seat: 0,
        board: {
          units: [
            "none",
            { id: 1, buffs: "none" },
            {
              id: 2,
              buffs: [
                "none",
                { sourceUnitId: 3 },
                { spec: "sword", sourceUnitId: 3 },
                { spec: { aura: "" }, sourceUnitId: 3 },
              ],
            },
          ],
          dockUnits: { 0: "none", 1: [7, [1], [3, unit(40)]] },
          note: { stats },
        },
        start: [kept(41)],
        actions: [{ stats }],
      });
      assert.deepEqual(now.get("bare"), { seat: 0, board: { ap: 1 } });
      assert.equal(now.get("scalar"), 5);
      // Nothing the players need hear of: no game's changed.
      const { rows: after } = await db.query<{ id: string; change: string }>(
        "SELECT id, change FROM games ORDER BY id",
      );
      assert.deepEqual(after, before);
      // Its helpers went with it.
      const { rows: helpers } = await db.query(
        "SELECT proname FROM pg_proc WHERE proname LIKE 'saved\\_%'",
      );
      assert.deepEqual(helpers, []);
    });

    it("build the matchmaking queue (step 14): each player waiting, once, with their team and tiles", async () => {
      await migrate(db, MIGRATIONS.slice(0, 14));
      const { rows: columns } = await db.query(
        `SELECT column_name, data_type, is_nullable, column_default
         FROM information_schema.columns
         WHERE table_name = 'matchmaking_queue' ORDER BY ordinal_position`,
      );
      assert.deepEqual(columns.map(Object.values), [
        ["account_id", "text", "NO", null],
        ["team", "text", "NO", null],
        ["rack", "jsonb", "NO", null],
        ["deck", "jsonb", "NO", null],
        ["queued_at", "timestamp with time zone", "NO", "now()"],
      ]);
      const wait = (account: string) =>
        db.query(
          `INSERT INTO matchmaking_queue (account_id, team, rack, deck)
           VALUES ($1, 'humans', '[]', '[]')`,
          [account],
        );
      await assert.rejects(wait("nobody"), /foreign key/);
      await db.query(
        `INSERT INTO accounts (id, email, nickname, password_hash)
         VALUES ('ada', 'ada@example.com', 'Ada', 'x')`,
      );
      await wait("ada");
      await assert.rejects(wait("ada"), /duplicate key/);
    });

    it("turn waiting for a random opponent into a game with no one in seat 1 yet (step 15), whoever was waiting still waiting, since they first asked, and the queue gone", async () => {
      await migrate(db, MIGRATIONS.slice(0, 14));
      for (const id of ["ada", "bob"]) {
        await db.query(
          `INSERT INTO accounts (id, email, nickname, password_hash)
           VALUES ($1, $1 || '@example.com', $1, 'x')`,
          [id],
        );
        await db.query(
          `INSERT INTO matchmaking_queue (account_id, team, rack, deck, queued_at)
           VALUES ($1, 'team-' || $1, $2, '["wizard"]', '2026-12-19T12:00:00Z')`,
          [id, JSON.stringify([id, null])],
        );
      }
      await migrate(db);
      const { rows } = await db.query(
        `SELECT p.account_id, p.seat, p.team, p.rack, p.deck, g.board,
                g.creation_method, g.current_turn_player, g.turn_count,
                g.is_complete, g.created_at
         FROM games g JOIN game_players p ON p.game_id = g.id
         ORDER BY p.account_id`,
      );
      assert.deepEqual(
        rows,
        ["ada", "bob"].map((id) => ({
          account_id: id,
          seat: 0,
          team: `team-${id}`,
          rack: [id, null],
          deck: ["wizard"],
          board: 0,
          creation_method: "matchmade",
          current_turn_player: 1,
          turn_count: 0,
          is_complete: false,
          created_at: new Date("2026-12-19T12:00:00Z"),
        })),
      );
      await assert.rejects(
        db.query("SELECT * FROM matchmaking_queue"),
        /does not exist/,
      );
    });

    it("untie the tokens kept from the browser they were signed in with (step 13), whatever their kind, leaving all else as it was", async () => {
      await migrate(db, MIGRATIONS.slice(0, 12));
      const tied = { expiresWithSession: true, sessionUid: "u1", scope: "x" };
      const untied = { sessionUid: "u1", scope: "x" };
      const session = { uid: "u1", accountId: "ada" };
      for (const [model, [id, payload]] of [
        ["AccessToken", ["a", tied]],
        ["RefreshToken", ["b", tied]],
        ["AuthorizationCode", ["c", tied]],
        ["AccessToken", ["d", untied]],
        ["Session", ["e", session]],
      ] as const) {
        await db.query(
          `INSERT INTO oidc_payloads (model, id, payload, grant_id, expires_at)
           VALUES ($1, $2, $3::jsonb, 'g1', '2030-01-01T00:00:00Z')`,
          [model, id, JSON.stringify(payload)],
        );
      }
      assert.deepEqual(await migrate(db, MIGRATIONS.slice(0, 13)), [13]);
      const { rows } = await db.query<{
        id: string;
        payload: unknown;
        grant_id: string;
        expires_at: Date;
      }>(
        "SELECT id, payload, grant_id, expires_at FROM oidc_payloads ORDER BY id",
      );
      assert.deepEqual(
        rows,
        Object.entries({
          a: untied,
          b: untied,
          c: untied,
          d: untied,
          e: session,
        }).map(([id, payload]) => ({
          id,
          payload,
          grant_id: "g1",
          expires_at: new Date("2030-01-01T00:00:00Z"),
        })),
      );
    });

    it("leaves no one to see the games already over (step 17)", async () => {
      await migrate(db, MIGRATIONS.slice(0, 16));
      await db.query(
        `INSERT INTO accounts (id, email, nickname, password_hash)
         VALUES ('ada', 'ada@example.com', 'Ada', 'x'),
                ('bob', 'bob@example.com', 'Bob', 'x')`,
      );
      await db.query(
        `INSERT INTO games (id, board, creation_method, turn_count,
           is_complete, ended_at, outcome, winner)
         VALUES ('won', 0, 'custom', 3, true, now(), 'won', 1)`,
      );
      await db.query(
        `INSERT INTO game_players (game_id, seat, account_id)
         VALUES ('won', 0, 'ada'), ('won', 1, 'bob')`,
      );
      assert.deepEqual(await migrate(db, MIGRATIONS.slice(0, 17)), [17]);
      const { rows } = await db.query<{ notify: boolean }>(
        "SELECT notify FROM game_players ORDER BY seat",
      );
      assert.deepEqual(
        rows.map((row) => row.notify),
        [false, false],
      );
    });

    it("take the winner from games timed out with no turn taken (step 11): no one won those; one timed out after a turn keeps its winner", async () => {
      await migrate(db, MIGRATIONS.slice(0, 10));
      await db.query(
        `INSERT INTO games (id, board, creation_method, turn_count,
           is_complete, ended_at, outcome, winner)
         VALUES
           ('unplayed', 0, 'custom', 0, true, now(), 'timed-out', 0),
           ('played', 0, 'custom', 2, true, now(), 'timed-out', 1),
           ('won', 0, 'custom', 1, true, now(), 'won', 1)`,
      );
      assert.deepEqual(await migrate(db, MIGRATIONS.slice(0, 11)), [11]);
      const { rows } = await db.query<{ id: string; winner: number | null }>(
        "SELECT id, winner FROM games ORDER BY id",
      );
      assert.deepEqual(
        rows.map((row) => [row.id, row.winner]),
        [
          ["played", 1],
          ["unplayed", null],
          ["won", 1],
        ],
      );
    });

    it("note when the games already over ended (step 10): at their last turn, or when they were made if they never had one - and leave the ones going unended", async () => {
      await migrate(db, MIGRATIONS.slice(0, 9));
      await db.query(
        `INSERT INTO games (id, board, creation_method, created_at,
           last_turn_at, is_complete, outcome, winner)
         VALUES
           ('played', 0, 'custom', '2026-01-01T00:00:00Z',
             '2026-01-05T00:00:00Z', true, 'won', 1),
           ('unplayed', 0, 'custom', '2026-02-01T00:00:00Z',
             NULL, true, 'declined', NULL),
           ('going', 0, 'custom', '2026-03-01T00:00:00Z',
             '2026-03-02T00:00:00Z', false, NULL, NULL)`,
      );
      assert.deepEqual(await migrate(db, MIGRATIONS.slice(0, 10)), [10]);
      const { rows } = await db.query<{ id: string; ended_at: Date | null }>(
        "SELECT id, ended_at FROM games ORDER BY id",
      );
      assert.deepEqual(
        rows.map((row) => [row.id, row.ended_at?.toISOString() ?? null]),
        [
          ["going", null],
          ["played", "2026-01-05T00:00:00.000Z"],
          ["unplayed", "2026-02-01T00:00:00.000Z"],
        ],
      );
    });
  });
});
