// The database's shape, built up one numbered step at a time. Each step
// runs exactly once per database, and steps are only ever added to the end
// of the list, never edited or removed: a deployed database has already
// run them. To change a table, add a new step that changes it.
import type { Database } from "./database.js";

export const MIGRATIONS: readonly string[] = [
  // 1: what the sign-in server keeps between requests: sign-in sessions,
  // half-finished sign-ins, one-time codes, tokens and grants. Each row is
  // one of oidc-provider's records (`model` names which kind), stored as
  // the JSON it hands over, with the fields it looks records up by copied
  // into columns.
  `CREATE TABLE oidc_payloads (
     model text NOT NULL,
     id text NOT NULL,
     payload jsonb NOT NULL,
     grant_id text,
     user_code text,
     uid text,
     expires_at timestamptz,
     PRIMARY KEY (model, id)
   );
   CREATE INDEX oidc_payloads_grant_id ON oidc_payloads (grant_id);
   CREATE INDEX oidc_payloads_user_code ON oidc_payloads (model, user_code);
   CREATE INDEX oidc_payloads_uid ON oidc_payloads (model, uid);`,

  // 2: players' accounts. Emails and nicknames are unique ignoring case,
  // but kept as the player typed them.
  `CREATE TABLE accounts (
     id text PRIMARY KEY,
     email text NOT NULL,
     nickname text NOT NULL,
     password_hash text NOT NULL,
     created_at timestamptz NOT NULL DEFAULT now()
   );
   CREATE UNIQUE INDEX accounts_email ON accounts (lower(email));
   CREATE UNIQUE INDEX accounts_nickname ON accounts (lower(nickname));`,

  // 3: games between two players, after the original's game records
  // (creation_method, current_turn_player, turn_count, last_turn_datetime,
  // is_complete) and their players (one per seat, with their civ_name).
  // Seat 0 started the game and moves first; seat 1's team is chosen when
  // they accept, so it starts out empty.
  `CREATE TABLE games (
     id text PRIMARY KEY,
     board integer NOT NULL,
     creation_method text NOT NULL,
     created_at timestamptz NOT NULL DEFAULT now(),
     current_turn_player integer NOT NULL DEFAULT 0,
     turn_count integer NOT NULL DEFAULT 0,
     last_turn_at timestamptz,
     is_complete boolean NOT NULL DEFAULT false
   );
   CREATE TABLE game_players (
     game_id text NOT NULL REFERENCES games (id),
     seat integer NOT NULL CHECK (seat IN (0, 1)),
     account_id text NOT NULL REFERENCES accounts (id),
     team text,
     PRIMARY KEY (game_id, seat)
   );
   CREATE INDEX game_players_account_id ON game_players (account_id);`,
  // 4: each player's tiles, kept here so only they see them: their rack (a
  // JSON array, null in an empty slot) and what's left of their deck. Both
  // null until they've picked a team.
  `ALTER TABLE game_players ADD COLUMN rack jsonb, ADD COLUMN deck jsonb;`,
  // 5: how a finished game ended, null while it's going: 'declined' when
  // the invited player turned it down.
  `ALTER TABLE games ADD COLUMN outcome text CHECK (outcome IN ('declined'));`,
  // 6: the board as the last turn left it, and whose turn that was:
  // {"seat": 0 or 1, "board": the client's own description of it}. Null
  // before the first turn.
  `ALTER TABLE games ADD COLUMN board_state jsonb;`,
  // 7: when a game last changed - started, accepted, declined, a turn
  // taken - as a number that only goes up, from one sequence for every
  // game: a player's games stand at the highest of theirs, so a wait for
  // their list can tell when it's moved on.
  `CREATE SEQUENCE game_changes;
   ALTER TABLE games ADD COLUMN change bigint NOT NULL
     DEFAULT nextval('game_changes');`,
  // 8: a game can end won, by the seat in winner - set when it is, and
  // only then.
  `ALTER TABLE games DROP CONSTRAINT games_outcome_check,
     ADD CONSTRAINT games_outcome_check
       CHECK (outcome IN ('declined', 'won')),
     ADD COLUMN winner integer CHECK (winner IN (0, 1)),
     ADD CONSTRAINT games_won_check
       CHECK ((outcome IS NOT DISTINCT FROM 'won') = (winner IS NOT NULL));`,
  // 9: the finished game a new game is a rematch of, null for any other -
  // the original's create request says so (wasRematch, rematchGameID).
  `ALTER TABLE games ADD COLUMN rematch_of text
     REFERENCES games (id) ON DELETE SET NULL;`,
  // 10: a game can end timed out - the player whose turn it was let it go
  // longer than games.ts's TURN_TIME_LIMIT, and lost it: the other seat is
  // its winner, as for a game won. And when a game ended (ended_at), set
  // exactly when it's over, for it to be deleted a while after
  // (FINISHED_KEPT_FOR). Games already over count from their last turn,
  // or from when they were made if they never had one.
  `ALTER TABLE games DROP CONSTRAINT games_outcome_check,
     ADD CONSTRAINT games_outcome_check
       CHECK (outcome IN ('declined', 'won', 'timed-out')),
     DROP CONSTRAINT games_won_check,
     ADD CONSTRAINT games_won_check
       CHECK (coalesce(outcome IN ('won', 'timed-out'), false)
              = (winner IS NOT NULL)),
     ADD COLUMN ended_at timestamptz;
   UPDATE games SET ended_at = coalesce(last_turn_at, created_at)
     WHERE is_complete;
   ALTER TABLE games ADD CONSTRAINT games_ended_check
     CHECK (is_complete = (ended_at IS NOT NULL));`,
  // 11: a game that timed out before anyone took a turn has no winner (the
  // user's rule, 2026-11-20); one that timed out after still has, as step
  // 10 says. Any already timed out with no turns lose the winner step 10
  // gave them.
  `ALTER TABLE games DROP CONSTRAINT games_won_check;
   UPDATE games SET winner = NULL
     WHERE outcome = 'timed-out' AND turn_count = 0;
   ALTER TABLE games ADD CONSTRAINT games_won_check
     CHECK ((winner IS NOT NULL) = coalesce(outcome = 'won'
            OR (outcome = 'timed-out' AND turn_count > 0), false));`,
  // 12: the boards kept (step 6) into the client's SavedUnit: each unit
  // without its type's stats, and each of its buffs by name -
  // {"name", "sourceUnitId"} for {"spec": the whole buff, "sourceUnitId"} -
  // on the board and waiting in either side's dock, in the board as the
  // last turn left it and as it began. The client reads only that, so
  // without this a board kept before couldn't be opened. All else stays
  // as it was, and so does anything not shaped as the client describes
  // it (the server checks only a board's units), rather than stop the
  // server starting. The helpers are this connection's own (pg_temp),
  // dropped once done.
  `CREATE FUNCTION pg_temp.saved_buff(buff jsonb) RETURNS jsonb
     LANGUAGE sql IMMUTABLE AS $$
       SELECT CASE WHEN jsonb_typeof(buff -> 'spec' -> 'name') = 'string'
                   THEN (buff - 'spec')
                        || jsonb_build_object('name', buff -> 'spec' -> 'name')
                   ELSE buff END $$;
   CREATE FUNCTION pg_temp.saved_unit(unit jsonb) RETURNS jsonb
     LANGUAGE sql IMMUTABLE AS $$
       SELECT CASE WHEN jsonb_typeof(unit) = 'object' THEN
         (unit - 'stats')
         || CASE WHEN jsonb_typeof(unit -> 'buffs') = 'array' THEN
              jsonb_build_object('buffs',
                (SELECT coalesce(jsonb_agg(pg_temp.saved_buff(buff) ORDER BY n),
                                 '[]')
                 FROM jsonb_array_elements(unit -> 'buffs')
                      WITH ORDINALITY AS b (buff, n)))
            ELSE '{}' END
       ELSE unit END $$;
   CREATE FUNCTION pg_temp.saved_units(units jsonb) RETURNS jsonb
     LANGUAGE sql IMMUTABLE AS $$
       SELECT CASE WHEN jsonb_typeof(units) = 'array' THEN
         (SELECT coalesce(jsonb_agg(pg_temp.saved_unit(unit) ORDER BY n), '[]')
          FROM jsonb_array_elements(units) WITH ORDINALITY AS u (unit, n))
       ELSE units END $$;
   CREATE FUNCTION pg_temp.saved_docked(docked jsonb) RETURNS jsonb
     LANGUAGE sql IMMUTABLE AS $$
       SELECT CASE WHEN jsonb_typeof(docked) = 'array' THEN
         (SELECT coalesce(jsonb_agg(
            CASE WHEN jsonb_typeof(entry) = 'array'
                      AND jsonb_array_length(entry) = 2
                 THEN jsonb_build_array(entry -> 0, pg_temp.saved_unit(entry -> 1))
                 ELSE entry END ORDER BY n), '[]')
          FROM jsonb_array_elements(docked) WITH ORDINALITY AS d (entry, n))
       ELSE docked END $$;
   CREATE FUNCTION pg_temp.saved_board(board jsonb) RETURNS jsonb
     LANGUAGE sql IMMUTABLE AS $$
       SELECT CASE WHEN jsonb_typeof(board) = 'object' THEN
         board
         || CASE WHEN board ? 'units' THEN jsonb_build_object(
              'units', pg_temp.saved_units(board -> 'units'))
            ELSE '{}' END
         || CASE WHEN jsonb_typeof(board -> 'dockUnits') = 'object' THEN
              jsonb_build_object('dockUnits',
                (SELECT coalesce(jsonb_object_agg(
                   side, pg_temp.saved_docked(docked)), '{}')
                 FROM jsonb_each(board -> 'dockUnits') AS s (side, docked)))
            ELSE '{}' END
       ELSE board END $$;
   UPDATE games SET board_state = board_state
     || CASE WHEN board_state ? 'board' THEN jsonb_build_object(
          'board', pg_temp.saved_board(board_state -> 'board'))
        ELSE '{}' END
     || CASE WHEN board_state ? 'start' THEN jsonb_build_object(
          'start', pg_temp.saved_board(board_state -> 'start'))
        ELSE '{}' END
     WHERE jsonb_typeof(board_state) = 'object';
   DROP FUNCTION pg_temp.saved_board(jsonb), pg_temp.saved_docked(jsonb),
     pg_temp.saved_units(jsonb), pg_temp.saved_unit(jsonb),
     pg_temp.saved_buff(jsonb);`,
  // 13: the tokens kept no longer tied to the browser session they came
  // from, as new ones aren't (provider.ts's expiresWithSession): a token
  // renewed from a tied one would be tied too.
  `UPDATE oidc_payloads SET payload = payload - 'expiresWithSession'
     WHERE payload ? 'expiresWithSession';`,
  // 14: the players waiting for a random opponent (games.ts's
  // findOpponent): once each, with the team they picked and the tiles
  // dealt from it, as their seat in the game will have them.
  `CREATE TABLE matchmaking_queue (
     account_id text PRIMARY KEY REFERENCES accounts (id),
     team text NOT NULL,
     rack jsonb NOT NULL,
     deck jsonb NOT NULL,
     queued_at timestamptz NOT NULL DEFAULT now()
   );`,
  // 15: waiting for a random opponent is a game with no one in seat 1 yet
  // (games.ts's findOpponent), so a player can have any number of them,
  // among their games. Whoever was waiting in step 14's table goes on
  // waiting, on the first board.
  `WITH waits AS (
     SELECT gen_random_uuid()::text AS id, * FROM matchmaking_queue
   ), made AS (
     INSERT INTO games (id, board, creation_method, current_turn_player,
                        created_at)
     SELECT id, 0, 'matchmade', 1, queued_at FROM waits
   )
   INSERT INTO game_players (game_id, seat, account_id, team, rack, deck)
   SELECT id, 0, account_id, team, rack, deck FROM waits;
   DROP TABLE matchmaking_queue;`,
  // 16: a game can end cancelled, by the player waiting in it for a random
  // opponent (games.ts's cancelGame).
  `ALTER TABLE games DROP CONSTRAINT games_outcome_check,
     ADD CONSTRAINT games_outcome_check
       CHECK (outcome IN ('declined', 'won', 'timed-out', 'cancelled'));`,
  // 17: a player still to open a game that was won on their opponent's
  // turn, to see it end (games.ts's takeTurn), as the original's player
  // records said (notify_own_status_change, iOS 0x2ed5a2); cleared once
  // they've opened it (seenEnding). Games that ended before this have no
  // one still to see them.
  `ALTER TABLE game_players ADD COLUMN notify boolean NOT NULL DEFAULT false;`,
  // 18: what each player has picked on the game's Customize screen, a row
  // once they've picked anything: so far their uniform colours out of
  // PlayerColors.xml, the one they wear at home (in seat 0) and the one
  // away (in seat 1), each by its name ("Cyan"). No row, or null, is the
  // palette's first, the colour every player starts with. Kept apart from
  // their account, which is who they are and how they sign in.
  `CREATE TABLE player_customization (
     account_id text PRIMARY KEY REFERENCES accounts (id),
     home_color text,
     away_color text
   );`,
  // 19: the avatar each player has picked there, by its AvatarPacks.xml
  // name ("Priestess_v1.jpg"): null, the knight every player starts with.
  `ALTER TABLE player_customization ADD COLUMN avatar text;`,
  // 20: a game can end resigned, by either player (games.ts's resignGame).
  // The other seat is its winner, unless its invitation was never accepted:
  // then no one is.
  `ALTER TABLE games DROP CONSTRAINT games_outcome_check,
     ADD CONSTRAINT games_outcome_check
       CHECK (outcome IN
         ('declined', 'won', 'timed-out', 'cancelled', 'resigned')),
     DROP CONSTRAINT games_won_check,
     ADD CONSTRAINT games_won_check
       CHECK (outcome IS NOT DISTINCT FROM 'resigned'
              OR (winner IS NOT NULL) = coalesce(outcome = 'won'
                 OR (outcome = 'timed-out' AND turn_count > 0), false));`,
];

/**
 * An arbitrary number every copy of the server agrees on: whoever holds
 * this lock is the only one migrating. During a deploy the new server
 * starts while the old one is still running.
 */
const MIGRATION_LOCK = 8_430_001;

/**
 * Brings the database up to date with `migrations`, returning the step
 * numbers it ran (1-based). It's all one transaction, so if any step
 * fails, nothing is applied.
 */
export async function migrate(
  db: Database,
  migrations: readonly string[] = MIGRATIONS,
): Promise<number[]> {
  return db.transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock($1)", [MIGRATION_LOCK]);
    await tx.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         version integer PRIMARY KEY,
         applied_at timestamptz NOT NULL DEFAULT now()
       )`,
    );
    const { rows } = await tx.query<{ version: number }>(
      "SELECT version FROM schema_migrations",
    );
    const done = new Set(rows.map((row) => row.version));

    const applied: number[] = [];
    for (const [index, sql] of migrations.entries()) {
      const version = index + 1;
      if (done.has(version)) continue;
      await tx.query(sql);
      await tx.query("INSERT INTO schema_migrations (version) VALUES ($1)", [
        version,
      ]);
      applied.push(version);
    }
    return applied;
  });
}
