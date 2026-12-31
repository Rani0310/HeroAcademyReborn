import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createAccount, type Account } from "../accounts.js";
import { openDatabase, type Database, type Queryable } from "../database.js";
import { makeRng, MAX_ACTIVE_GAMES } from "@heroacademy/rules";
import {
  acceptGame,
  dealOpening,
  type OpeningData,
  declineGame,
  findGame,
  activeGameCount,
  cancelGame,
  findOpponent,
  gamesVersion,
  listGames,
  openGame,
  resignGame,
  seenEnding,
  startGame,
  sweepGames,
  takeTurn,
  FINISHED_KEPT_FOR,
  TURN_TIME_LIMIT,
  type Game,
  type Tiles,
  type TurnData,
} from "../games.js";
import { migrate } from "../migrations.js";
import { startTestDatabase, type TestDatabase } from "./test-utils.js";

describe("games", () => {
  let server: TestDatabase;
  let db: Database;
  let ada: Account;
  let bob: Account;
  let cy: Account;

  /** A player, signed up the way players are. */
  async function player(nickname: string): Promise<Account> {
    const created = await createAccount(db, {
      email: `${nickname}@example.com`,
      nickname,
      password: "correct horse",
      confirmPassword: "correct horse",
    });
    assert.ok(created.ok);
    return created.account;
  }

  before(async () => {
    server = await startTestDatabase();
    db = openDatabase(server.url);
    await migrate(db);
    ada = await player("Ada_99");
    bob = await player("Bob-the-Brave");
    cy = await player("Cyrano");
  });

  beforeEach(async () => {
    await db.query("DELETE FROM game_players");
    await db.query("DELETE FROM games");
  });

  after(async () => {
    await db.close();
    await server.stop();
  });

  /**
   * The game data a turn needs: three-tile racks, a side's crystals its
   * pool, and the heroes that keep a side in.
   */
  const DATA: TurnData = {
    rackSize: 3,
    useVictoryHealthPool: true,
    keepsPlayerInGame: new Set([
      "knight",
      "archer",
      "wizard",
      "cleric",
      "orc",
      "axe",
      "witch",
      "spear",
    ]),
    victoryUnits: new Set(["MediumCrystal"]),
  };
  const KEEPS = DATA.keepsPlayerInGame;

  /** A unit on a turn's board, standing at full health. */
  const unit = (
    id: number,
    player: number,
    typeName: string,
    x: number,
    y: number,
  ) => ({ id, player, typeName, hp: 200, knockedOut: false, x, y });

  /** A creator's tiles: a rack with a gap in it, and a deck. */
  const TILES: Tiles = {
    rack: ["knight", null, "archer"],
    deck: ["wizard", "cleric"],
  };

  /** Starts a game that has to start. */
  async function started(
    creator: Account,
    opponent: string,
    team = "humans",
    board = 3,
    tiles = TILES,
  ): Promise<Game> {
    const result = await startGame(
      db,
      creator.id,
      opponent,
      team,
      board,
      tiles,
    );
    assert.ok(result.ok);
    return result.game;
  }

  describe("startGame", () => {
    it("starts a game on the board given: the creator in seat 0 with their team, the opponent invited to seat 1 with the first turn", async () => {
      const before = Date.now();
      const game = await started(ada, "Bob-the-Brave", "darkelves", 5);
      assert.match(
        game.id,
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
      assert.ok(game.createdAt instanceof Date);
      assert.ok(Math.abs(game.createdAt.getTime() - before) < 60_000);
      assert.deepEqual(
        { ...game, id: undefined, createdAt: undefined },
        {
          id: undefined,
          createdAt: undefined,
          board: 5,
          method: "custom",
          turn: 1,
          turnCount: 0,
          lastTurnAt: null,
          complete: false,
          outcome: null,
          winner: null,
          you: 0,
          // Nothing to see of a game going.
          notify: false,
          players: [
            {
              seat: 0,
              nickname: "Ada_99",
              team: "darkelves",
              color: null,
              avatar: null,
            },
            {
              seat: 1,
              nickname: "Bob-the-Brave",
              team: null,
              color: null,
              avatar: null,
            },
          ],
        },
      );
    });

    it("finds the opponent whatever the case of their nickname", async () => {
      const game = await started(ada, "bOB-THE-bRAVE");
      assert.equal(game.players[1].nickname, "Bob-the-Brave");
    });

    it("refuses a nickname no one has, starting nothing", async () => {
      assert.deepEqual(
        await startGame(db, ada.id, "Nobody", "humans", 0, TILES),
        {
          ok: false,
          problem: "no-such-player",
        },
      );
      assert.deepEqual(await listGames(db, ada.id), []);
    });

    it("refuses a game against yourself, whatever the case", async () => {
      assert.deepEqual(
        await startGame(db, ada.id, "ada_99", "humans", 0, TILES),
        {
          ok: false,
          problem: "yourself",
        },
      );
      assert.deepEqual(await listGames(db, ada.id), []);
    });

    it("starts both seats or neither", async () => {
      // A creator with no account: the players' insert fails, and the
      // game's row goes with it.
      await assert.rejects(
        startGame(db, "no-such-account", "Bob-the-Brave", "humans", 0, TILES),
      );
      assert.deepEqual((await db.query("SELECT * FROM games")).rows, []);
    });

    /** Which game `id` is a rematch of, as it's kept. */
    const rematchOf = async (id: string) =>
      (
        await db.query<{ rematch_of: string | null }>(
          "SELECT rematch_of FROM games WHERE id = $1",
          [id],
        )
      ).rows[0]!.rematch_of;

    it("starts a rematch of a finished game between the same two players, keeping which game it's of - asked by either of them, however it ended", async () => {
      const won = await started(ada, "Bob-the-Brave");
      await db.query(
        "UPDATE games SET is_complete = true, ended_at = now(), outcome = 'won', winner = 0 WHERE id = $1",
        [won.id],
      );
      const declined = await started(cy, "Ada_99");
      assert.equal((await declineGame(db, ada.id, declined.id)).ok, true);

      // Bob asks to play Ada again, and Ada Cyrano: each a new game like
      // any other, the one asking in seat 0.
      const again = await startGame(
        db,
        bob.id,
        "ada_99",
        "orcs",
        2,
        TILES,
        won.id,
      );
      assert.ok(again.ok);
      assert.deepEqual(
        again.game.players.map((p) => [p.seat, p.nickname, p.team]),
        [
          [0, "Bob-the-Brave", "orcs"],
          [1, "Ada_99", null],
        ],
      );
      assert.equal(again.game.complete, false);
      assert.equal(await rematchOf(again.game.id), won.id);
      const back = await startGame(
        db,
        ada.id,
        "Cyrano",
        "humans",
        0,
        TILES,
        declined.id,
      );
      assert.ok(back.ok);
      assert.equal(await rematchOf(back.game.id), declined.id);
      // A game started any other way is a rematch of nothing.
      assert.equal(await rematchOf(won.id), null);
    });

    it("refuses a rematch of a game that isn't over, isn't the player's, wasn't against that opponent, or isn't one at all, starting nothing", async () => {
      const going = await started(ada, "Bob-the-Brave");
      const over = await started(ada, "Bob-the-Brave");
      await db.query(
        "UPDATE games SET is_complete = true, ended_at = now(), outcome = 'won', winner = 1 WHERE id = $1",
        [over.id],
      );
      const cases: [Account, string, string][] = [
        [ada, "Bob-the-Brave", going.id],
        [ada, "Cyrano", over.id],
        [cy, "Ada_99", over.id],
        [ada, "Bob-the-Brave", "no-such-game"],
      ];
      for (const [creator, opponent, id] of cases) {
        assert.deepEqual(
          await startGame(db, creator.id, opponent, "humans", 0, TILES, id),
          { ok: false, problem: "not-a-rematch" },
          `${creator.nickname} v ${opponent}`,
        );
      }
      assert.equal((await listGames(db, ada.id)).length, 2);
      // Who the opponent is still comes first.
      assert.deepEqual(
        await startGame(db, ada.id, "Nobody", "humans", 0, TILES, over.id),
        { ok: false, problem: "no-such-player" },
      );
      assert.deepEqual(
        await startGame(db, ada.id, "Ada_99", "humans", 0, TILES, over.id),
        { ok: false, problem: "yourself" },
      );
    });

    it("lets a player have 100 games going, no more: counted in either seat, invitations included; a game ending makes room", async () => {
      assert.equal(MAX_ACTIVE_GAMES, 100);
      // Ada starts 60 with Bob, and Cyrano invites her to 40 more: the
      // 100th starts like any other.
      const first = await started(ada, "Bob-the-Brave");
      for (let i = 1; i < 60; i++) await started(ada, "Bob-the-Brave");
      for (let i = 0; i < 40; i++) await started(cy, "Ada_99");
      const tooMany = { ok: false, problem: "too-many-games" };
      assert.deepEqual(
        await startGame(db, ada.id, "Cyrano", "humans", 0, TILES),
        tooMany,
      );
      assert.equal((await listGames(db, ada.id)).length, 100);

      // One ends: there's room for one more - a rematch of it as well as
      // any - and then there isn't.
      await db.query(
        "UPDATE games SET is_complete = true, ended_at = now(), outcome = 'won', winner = 0 WHERE id = $1",
        [first.id],
      );
      const again = await startGame(
        db,
        ada.id,
        "Bob-the-Brave",
        "humans",
        0,
        TILES,
        first.id,
      );
      assert.ok(again.ok);
      assert.deepEqual(
        await startGame(
          db,
          ada.id,
          "Bob-the-Brave",
          "humans",
          0,
          TILES,
          first.id,
        ),
        tooMany,
      );
      assert.equal((await listGames(db, ada.id)).length, 101);
    });

    it("won't have a player with 100 games going invited: counted in either seat, invitations included; one of theirs ending makes room", async () => {
      // Ada starts 60 with Cyrano, and Dorothy invites her to 40 more.
      const dorothy = await player("Dorothy");
      const first = await started(ada, "Cyrano");
      for (let i = 1; i < 60; i++) await started(ada, "Cyrano");
      for (let i = 0; i < 40; i++) await started(dorothy, "Ada_99");
      const refused = { ok: false, problem: "opponent-too-many-games" };
      assert.deepEqual(
        await startGame(db, bob.id, "ada_99", "humans", 0, TILES),
        refused,
      );
      // Nor can those already playing her start another with her.
      assert.deepEqual(
        await startGame(db, cy.id, "Ada_99", "humans", 0, TILES),
        refused,
      );
      assert.equal((await listGames(db, ada.id)).length, 100);
      assert.equal((await listGames(db, bob.id)).length, 0);

      // One of hers ends: she can be invited once more, and then can't.
      await db.query(
        "UPDATE games SET is_complete = true, ended_at = now(), outcome = 'won', winner = 0 WHERE id = $1",
        [first.id],
      );
      assert.ok((await startGame(db, bob.id, "Ada_99", "humans", 0, TILES)).ok);
      assert.deepEqual(
        await startGame(db, bob.id, "Ada_99", "humans", 0, TILES),
        refused,
      );
      assert.equal((await listGames(db, ada.id)).length, 101);
    });

    it("tells a creator with 100 games going of their own count first, whoever they invite", async () => {
      for (let i = 0; i < MAX_ACTIVE_GAMES; i++) await started(ada, "Cyrano");
      // Both have 100: Ada hears it's her.
      assert.deepEqual(
        await startGame(db, ada.id, "Cyrano", "humans", 0, TILES),
        { ok: false, problem: "too-many-games" },
      );
      assert.deepEqual(
        await startGame(db, cy.id, "Ada_99", "humans", 0, TILES),
        { ok: false, problem: "too-many-games" },
      );
    });

    it("counts each player's games one at a time: both players' account rows are held first, in id order, inside the game's transaction", async () => {
      // Two games asked for at once must not both find the 100th place,
      // for the creator or for the player invited.
      // PGlite is a single Postgres session, so it can't show one waiting
      // for the other; this pins that the row's held, before the count.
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
      assert.ok(
        (
          await startGame(
            recording,
            ada.id,
            "Bob-the-Brave",
            "humans",
            0,
            TILES,
          )
        ).ok,
      );
      assert.match(
        seen[0]!,
        /^SELECT 1 FROM accounts WHERE id IN \(\$1, \$2\) ORDER BY id FOR UPDATE$/,
      );
      assert.match(seen[1]!, /^SELECT count\(\*\)/);
      assert.match(seen[2]!, /^SELECT count\(\*\)/);
      assert.match(seen[3]!, /^INSERT INTO games/);
    });
  });

  describe("findOpponent", () => {
    const BOBS: Tiles = { rack: ["orc", "axe", null], deck: ["witch"] };
    const find = async (account: Account, team = "humans", tiles = TILES) => {
      const found = await findOpponent(db, account.id, team, 1, tiles);
      assert.ok(found.ok);
      return found;
    };
    /** Sets game `id` back to have been made `ago`. */
    const backdate = (id: string, ago: string) =>
      db.query(
        "UPDATE games SET created_at = now() - $2::interval WHERE id = $1",
        [id, ago],
      );

    it("has the first to ask wait, in a game of their list with no opponent yet, and puts the next in it: the one who waited in seat 0, the other in seat 1 with the first turn, each with the team they picked and the tiles dealt them, on the board it waited on", async () => {
      const queued = await findOpponent(db, ada.id, "humans", 1, TILES);
      assert.ok(queued.ok);
      assert.equal(queued.status, "queued");
      const { id, createdAt, ...waiting } = queued.game;
      assert.ok(Math.abs(createdAt.getTime() - Date.now()) < 60_000);
      const adasSeat = {
        seat: 0,
        nickname: "Ada_99",
        team: "humans",
        color: null,
        avatar: null,
      };
      const game = {
        board: 1,
        method: "matchmade",
        turn: 1,
        turnCount: 0,
        lastTurnAt: null,
        complete: false,
        outcome: null,
        winner: null,
        you: 0,
        notify: false,
        players: [adasSeat],
      };
      assert.deepEqual(waiting, game);
      assert.deepEqual(await listGames(db, ada.id), [queued.game]);
      assert.deepEqual(await openGame(db, ada.id, id, KEEPS), {
        game: queued.game,
        tiles: TILES,
        board: null,
        opponentHolding: false,
        opponentTiles: null,
      });
      const before = await gamesVersion(db, ada.id);

      const found = await findOpponent(db, bob.id, "orcs", 5, BOBS);
      assert.ok(found.ok);
      assert.equal(found.status, "matched");
      const { createdAt: _, ...matched } = found.game;
      assert.deepEqual(matched, {
        ...game,
        id,
        you: 1,
        players: [
          adasSeat,
          {
            seat: 1,
            nickname: "Bob-the-Brave",
            team: "orcs",
            color: null,
            avatar: null,
          },
        ],
      });
      assert.deepEqual(await listGames(db, ada.id), [
        { ...found.game, you: 0 },
      ]);
      assert.ok((await gamesVersion(db, ada.id)) > before);
      assert.deepEqual((await openGame(db, ada.id, id, KEEPS))!.tiles, TILES);
      assert.deepEqual((await openGame(db, bob.id, id, KEEPS))!.tiles, BOBS);

      // The next to ask waits for someone new.
      const next = await find(cy);
      assert.equal(next.status, "queued");
      assert.notEqual(next.game.id, id);
    });

    it("starts a game that's played like any other: the player matched takes the first turn, and there's no invitation to answer; till then it's no one's turn to take", async () => {
      const { id } = (await find(ada)).game;
      const turn = {
        rack: BOBS.rack,
        returned: [],
        board: {
          units: [
            unit(1, 0, "MediumCrystal", 2, 0),
            unit(2, 1, "MediumCrystal", 6, 0),
          ],
        },
        actions: [],
      };
      const adasTurn = () => takeTurn(db, ada.id, id, turn, DATA, makeRng(1));
      const notYours = { ok: false, problem: "not-your-turn" };
      const notInvited = { ok: false, problem: "not-invited" };
      assert.deepEqual(await adasTurn(), notYours);
      assert.deepEqual(await declineGame(db, ada.id, id), notInvited);
      assert.equal((await find(bob, "orcs", BOBS)).game.id, id);
      assert.deepEqual(await declineGame(db, bob.id, id), notInvited);
      assert.deepEqual(await adasTurn(), notYours);
      const taken = await takeTurn(db, bob.id, id, turn, DATA, makeRng(1));
      assert.ok(taken.ok);
      assert.equal(taken.game.turn, 0);
      assert.equal(taken.game.complete, false);
    });

    it("lets a player wait for any number at once, never matched with themselves, each with its own team; the next to ask join the one that's waited longest, one each, and join none of their own", async () => {
      const first = await find(ada, "humans");
      const second = await find(ada, "orcs");
      const third = await find(ada, "humans");
      for (const { status } of [first, second, third]) {
        assert.equal(status, "queued");
      }
      assert.equal((await listGames(db, ada.id)).length, 3);
      await backdate(first.game.id, "1 hour");
      await backdate(second.game.id, "3 hours");
      await backdate(third.game.id, "2 hours");

      const bobs = await find(bob, "orcs");
      assert.equal(bobs.status, "matched");
      assert.equal(bobs.game.id, second.game.id);
      assert.equal(bobs.game.players[0]!.team, "orcs");
      // Cyrano's own wait, the longest of all, isn't one he can join.
      const cys = await find(cy);
      assert.equal(cys.game.id, third.game.id);
      assert.equal((await find(cy)).game.id, first.game.id);
      const waiting = await find(cy);
      assert.equal(waiting.status, "queued");
      await backdate(waiting.game.id, "9 hours");
      const other = await find(cy);
      assert.equal(other.status, "queued");
      assert.equal((await find(bob)).game.id, waiting.game.id);
      assert.equal((await find(ada)).game.id, other.game.id);
    });

    it("joins no game that isn't waiting for one: not an invitation, nor one that's over", async () => {
      await started(ada, "Bob-the-Brave");
      const over = await find(ada);
      await db.query(
        "UPDATE games SET is_complete = true, ended_at = now() WHERE id = $1",
        [over.game.id],
      );
      assert.equal((await find(cy)).status, "queued");
    });

    it("counts each one waiting as a game going: a player with 100 can't ask, even to be matched, nor start another or be invited; their match still comes", async () => {
      const tooMany = { ok: false, problem: "too-many-games" };
      for (let i = 0; i < MAX_ACTIVE_GAMES - 2; i++) {
        await started(ada, "Bob-the-Brave");
      }
      await find(ada);
      const last = await find(ada);
      assert.equal(last.status, "queued");
      const ask = (account: Account) =>
        findOpponent(db, account.id, "humans", 1, TILES);
      assert.deepEqual(await ask(ada), tooMany);
      assert.deepEqual(
        await startGame(db, ada.id, "Cyrano", "humans", 0, TILES),
        tooMany,
      );
      assert.deepEqual(
        await startGame(db, cy.id, "Ada_99", "humans", 0, TILES),
        { ok: false, problem: "opponent-too-many-games" },
      );
      // Bob, with 100 too, isn't matched with either of them.
      await started(bob, "Cyrano");
      await started(bob, "Cyrano");
      assert.deepEqual(await ask(bob), tooMany);
      assert.equal((await find(cy)).status, "matched");
      assert.equal((await listGames(db, ada.id)).length, MAX_ACTIVE_GAMES);
      assert.deepEqual(await ask(ada), tooMany);
    });

    it("stops a player waiting in a game they cancel: it's gone from their games, which have moved on, no one joins it, and there's room for another", async () => {
      for (let i = 0; i < MAX_ACTIVE_GAMES - 2; i++) {
        await started(ada, "Bob-the-Brave");
      }
      const kept = await find(ada);
      const { id } = (await find(ada)).game;
      await backdate(id, "1 hour");
      const before = await gamesVersion(db, ada.id);
      assert.deepEqual(await cancelGame(db, ada.id, id), { ok: true });
      assert.ok((await gamesVersion(db, ada.id)) > before);
      assert.equal(await findGame(db, ada.id, id), undefined);
      assert.equal(await openGame(db, ada.id, id, KEEPS), undefined);
      const left = await listGames(db, ada.id);
      assert.equal(left.length, MAX_ACTIVE_GAMES - 1);
      assert.ok(left.some((game) => game.id === kept.game.id));
      assert.equal(await activeGameCount(db, ada.id), MAX_ACTIVE_GAMES - 1);
      assert.equal((await find(cy)).game.id, kept.game.id);
      assert.equal((await find(ada)).status, "queued");

      // It's deleted in time, as any game that's over is.
      await db.query(
        "UPDATE games SET ended_at = now() - interval '31 days' WHERE id = $1",
        [id],
      );
      await sweepGames(db);
      const { rows } = await db.query("SELECT 1 FROM games WHERE id = $1", [
        id,
      ]);
      assert.deepEqual(rows, []);
    });

    it("cancels only a game the player's waiting in: not anyone else's, one cancelled already, one that's found its opponent, or an invitation to them or accepted", async () => {
      const noSuchGame = { ok: false, problem: "no-such-game" };
      const notWaiting = { ok: false, problem: "not-waiting" };
      const { id } = (await find(ada)).game;
      assert.deepEqual(await cancelGame(db, bob.id, id), noSuchGame);
      assert.deepEqual(await cancelGame(db, ada.id, "not-a-game"), noSuchGame);
      assert.equal((await find(bob)).game.id, id);
      const invitation = await started(ada, "Bob-the-Brave");
      assert.deepEqual(await cancelGame(db, bob.id, invitation.id), notWaiting);
      assert.deepEqual(await cancelGame(db, cy.id, invitation.id), noSuchGame);
      assert.equal(
        (await findGame(db, ada.id, invitation.id))!.complete,
        false,
      );
      const accepted = { rack: ["orc"], deck: ["witch"] };
      assert.ok(
        (await acceptGame(db, bob.id, invitation.id, "orcs", accepted)).ok,
      );
      for (const game of [id, invitation.id]) {
        for (const account of [ada, bob]) {
          assert.deepEqual(await cancelGame(db, account.id, game), notWaiting);
        }
        assert.equal((await findGame(db, ada.id, game))!.complete, false);
      }
      const second = (await find(ada)).game;
      assert.deepEqual(await cancelGame(db, ada.id, second.id), { ok: true });
      assert.deepEqual(await cancelGame(db, ada.id, second.id), noSuchGame);
    });

    it("withdraws an invitation not accepted yet: resigned, won by no one, in both players' games still, with nothing to see or answer and room for another - and cancelling it again, or one declined, changes nothing", async () => {
      const game = await started(ada, "Bob-the-Brave");
      const versions = () =>
        Promise.all([ada, bob].map((one) => gamesVersion(db, one.id)));
      const before = await versions();
      const going = await activeGameCount(db, ada.id);
      assert.deepEqual(await cancelGame(db, ada.id, game.id), { ok: true });
      const over = {
        ...game,
        complete: true,
        outcome: "resigned",
        winner: null,
      };
      const isWithdrawn = async () => {
        assert.deepEqual(await findGame(db, ada.id, game.id), over);
        const bobs = { ...over, you: 1 };
        assert.deepEqual(await findGame(db, bob.id, game.id), bobs);
      };
      await isWithdrawn();
      const after = await versions();
      assert.ok(after[0]! > before[0]! && after[1]! > before[1]!);
      assert.equal(await activeGameCount(db, ada.id), going - 1);
      const orcs = { rack: ["orc"], deck: ["witch"] };
      assert.deepEqual(await acceptGame(db, bob.id, game.id, "orcs", orcs), {
        ok: false,
        problem: "not-invited",
      });
      const declined = await started(ada, "Bob-the-Brave");
      assert.ok((await declineGame(db, bob.id, declined.id)).ok);
      const settled = await versions();
      for (const id of [game.id, declined.id]) {
        assert.deepEqual(await cancelGame(db, ada.id, id), { ok: true });
      }
      assert.deepEqual(await versions(), settled);
      await isWithdrawn();
      const { outcome } = (await findGame(db, ada.id, declined.id))!;
      assert.equal(outcome, "declined");
      // A game played and lost isn't one to cancel.
      const played = await started(ada, "Bob-the-Brave");
      assert.ok((await acceptGame(db, bob.id, played.id, "orcs", orcs)).ok);
      assert.ok((await resignGame(db, ada.id, played.id)).ok);
      assert.deepEqual(await cancelGame(db, ada.id, played.id), {
        ok: false,
        problem: "not-waiting",
      });
    });

    it("cancels under the lock finding an opponent takes, so no one's joining the game meanwhile, then the changes lock accepting takes, before it looks at the game", async () => {
      const { id } = (await find(ada)).game;
      const seen: { text: string; params?: unknown[] }[] = [];
      const recording: Database = {
        ...db,
        transaction: (work) =>
          db.transaction((tx) =>
            work({
              query: (text, params) => {
                seen.push({ text, params });
                return tx.query(text, params);
              },
            } as Queryable),
          ),
      };
      assert.deepEqual(await cancelGame(recording, ada.id, id), { ok: true });
      assert.deepEqual(seen[0], {
        text: "SELECT pg_advisory_xact_lock($1)",
        params: [8_430_002],
      });
      assert.equal(
        seen[1]!.text,
        "SELECT 1 FROM (SELECT pg_advisory_xact_lock(8430003)) AS one_change",
      );
      assert.match(seen[2]!.text, /^UPDATE games g SET is_complete = true/);
    });

    it("finds opponents one at a time: its lock is taken first, then the player's account row is held, before the count and the look for who's waiting", async () => {
      // Two asking at once must not both find no one waiting. PGlite is a
      // single Postgres session, so it can't show one waiting for the
      // other; this pins that the locks are taken, and when.
      const seen: { text: string; params?: unknown[] }[] = [];
      const recording: Database = {
        ...db,
        transaction: (work) =>
          db.transaction((tx) =>
            work({
              query: (text, params) => {
                seen.push({ text, params });
                return tx.query(text, params);
              },
            } as Queryable),
          ),
      };
      assert.ok((await findOpponent(recording, bob.id, "orcs", 1, BOBS)).ok);
      assert.deepEqual(seen[0], {
        text: "SELECT pg_advisory_xact_lock($1)",
        params: [8_430_002],
      });
      assert.deepEqual(seen[1], {
        text: "SELECT 1 FROM accounts WHERE id = $1 FOR UPDATE",
        params: [bob.id],
      });
      assert.match(seen[2]!.text, /^SELECT count\(\*\)/);
      assert.match(seen[3]!.text, /^UPDATE games SET created_at/);
    });
  });

  describe("listGames", () => {
    it("lists a player's games in either seat, each with their own seat, the latest activity first", async () => {
      const first = await started(ada, "Bob-the-Brave");
      const second = await started(cy, "Ada_99");
      const third = await started(bob, "Cyrano");
      // A turn in the first game makes it the latest.
      await db.query(
        "UPDATE games SET last_turn_at = now() + interval '1 minute' WHERE id = $1",
        [first.id],
      );

      const adas = await listGames(db, ada.id);
      assert.deepEqual(
        adas.map((game) => [game.id, game.you]),
        [
          [first.id, 0],
          [second.id, 1],
        ],
      );
      assert.ok(adas[0].lastTurnAt instanceof Date);
      assert.deepEqual(adas[1].players, [
        {
          seat: 0,
          nickname: "Cyrano",
          team: "humans",
          color: null,
          avatar: null,
        },
        { seat: 1, nickname: "Ada_99", team: null, color: null, avatar: null },
      ]);
      // Bob's: the one he started, then the one Ada did, with the newer
      // game ahead of the older.
      assert.deepEqual(
        (await listGames(db, bob.id)).map((game) => [game.id, game.you]),
        [
          [first.id, 1],
          [third.id, 0],
        ],
      );
    });

    it("is empty for a player with no games", async () => {
      await started(ada, "Bob-the-Brave");
      assert.deepEqual(await listGames(db, cy.id), []);
    });

    it("leaves each game's board in the database", async () => {
      const game = await started(ada, "Bob-the-Brave");
      await db.query(
        `UPDATE games SET board_state = '{"seat": 0, "board": {"units": []}}' WHERE id = $1`,
        [game.id],
      );
      const { counted, rows } = rowsSeen(db);
      assert.equal((await listGames(counted, ada.id)).length, 1);
      assert.ok(rows.length > 0);
      assert.ok(rows.every((row) => !("board_state" in row)));
    });
  });

  /** `db`, recording every row its queries give back. */
  function rowsSeen(db: Database): {
    counted: Database;
    rows: Record<string, unknown>[];
  } {
    const rows: Record<string, unknown>[] = [];
    const counted: Database = {
      query: async (text, params) => {
        const result = await db.query(text, params);
        rows.push(...result.rows);
        return result as never;
      },
      transaction: (work) => db.transaction(work),
      close: () => db.close(),
    };
    return { counted, rows };
  }

  describe("findGame", () => {
    it("finds a game for either of its players, as that player sees it", async () => {
      const game = await started(ada, "Bob-the-Brave");
      assert.deepEqual(await findGame(db, ada.id, game.id), game);
      assert.deepEqual(await findGame(db, bob.id, game.id), {
        ...game,
        you: 1,
      });
    });

    it("leaves the game's board in the database", async () => {
      const game = await started(ada, "Bob-the-Brave");
      await db.query(
        `UPDATE games SET board_state = '{"seat": 0, "board": {"units": []}}' WHERE id = $1`,
        [game.id],
      );
      const { counted, rows } = rowsSeen(db);
      assert.ok(await findGame(counted, ada.id, game.id));
      assert.ok(rows.length > 0);
      assert.ok(rows.every((row) => !("board_state" in row)));
    });

    it("finds nothing for someone not in the game, or for an id that isn't a game", async () => {
      const game = await started(ada, "Bob-the-Brave");
      assert.equal(await findGame(db, cy.id, game.id), undefined);
      assert.equal(await findGame(db, ada.id, "not-a-game"), undefined);
    });
  });

  describe("dealOpening", () => {
    const DECK = ["a", "b", "c", "d", "e", "f", "g", "h"];
    /** Six-tile racks, two units forced in, and the units being g and h. */
    const OPENING: OpeningData = {
      rackSize: 6,
      initialUnitWeighting: 2,
      units: new Set(["g", "h"]),
    };

    it("deals a rack of the size asked from the deck at random, leaving the rest as the deck", () => {
      const { rack, deck } = dealOpening(DECK, OPENING, makeRng(7));
      assert.equal(rack.length, 6);
      assert.equal(deck.length, 2);
      assert.deepEqual([...rack, ...deck].sort(), DECK);
      // Not just the first six: the draws are at random.
      assert.notDeepEqual(rack.slice(2), DECK.slice(0, 4));
      // The same randomness deals the same rack; other randomness, another.
      assert.deepEqual(dealOpening(DECK, OPENING, makeRng(7)).rack, rack);
      assert.notDeepEqual(dealOpening(DECK, OPENING, makeRng(8)).rack, rack);
    });

    it("forces the data's units into the rack, then shuffles it", () => {
      const unitSlots = new Set<number>();
      for (let seed = 0; seed < 20; seed++) {
        const { rack } = dealOpening(DECK, OPENING, makeRng(seed));
        assert.ok(rack.includes("g") && rack.includes("h"), `seed ${seed}`);
        unitSlots.add(rack.indexOf("g")).add(rack.indexOf("h"));
      }
      // Not just the first two slots: the rack is shuffled once dealt.
      assert.ok([...unitSlots].some((slot) => slot >= 2));
    });

    it("forces only as many units as the data says: none at all is a plain deal", () => {
      // Each draw takes the first of the tiles it may: a to f. Then the
      // shuffle, which with randomness of 0 moves the first slot's tile to
      // the end.
      assert.deepEqual(
        dealOpening(DECK, { ...OPENING, initialUnitWeighting: 0 }, () => 0)
          .rack,
        ["b", "c", "d", "e", "f", "a"],
      );
    });

    it("deals what there is of a deck smaller than the rack, leaving the other slots empty", () => {
      // Shuffled with randomness of 0, as above: the empty slots move too.
      assert.deepEqual(
        dealOpening(["a"], { ...OPENING, rackSize: 3 }, () => 0),
        { rack: [null, null, "a"], deck: [] },
      );
    });
  });

  describe("answering an invitation", () => {
    const BOBS: Tiles = { rack: ["orc", null], deck: ["potion"] };

    it("accepts it for the invited player: their team and their tiles, still their move", async () => {
      const game = await started(ada, "Bob-the-Brave");
      const result = await acceptGame(db, bob.id, game.id, "orcs", BOBS);
      assert.ok(result.ok);
      assert.deepEqual(result.game, {
        ...game,
        you: 1,
        players: [
          {
            seat: 0,
            nickname: "Ada_99",
            team: "humans",
            color: null,
            avatar: null,
          },
          {
            seat: 1,
            nickname: "Bob-the-Brave",
            team: "orcs",
            color: null,
            avatar: null,
          },
        ],
      });
      assert.equal(result.game.turn, 1);
      assert.deepEqual(
        (await openGame(db, bob.id, game.id, KEEPS))!.tiles,
        BOBS,
      );
      // Ada's are her own still.
      assert.deepEqual(
        (await openGame(db, ada.id, game.id, KEEPS))!.tiles,
        TILES,
      );
    });

    it("declines it for the invited player: the game ends, declined, for both of them", async () => {
      const game = await started(ada, "Bob-the-Brave");
      const result = await declineGame(db, bob.id, game.id);
      assert.ok(result.ok);
      assert.deepEqual(result.game, {
        ...game,
        you: 1,
        complete: true,
        outcome: "declined",
      });
      assert.deepEqual(await findGame(db, ada.id, game.id), {
        ...game,
        complete: true,
        outcome: "declined",
      });
      // Bob's seat is left without a team or tiles.
      assert.equal((await openGame(db, bob.id, game.id, KEEPS))!.tiles, null);
    });

    it("answers only once: after accepting or declining, neither can be done", async () => {
      const accepted = await started(ada, "Bob-the-Brave");
      assert.ok((await acceptGame(db, bob.id, accepted.id, "orcs", BOBS)).ok);
      const declined = await started(ada, "Bob-the-Brave");
      assert.ok((await declineGame(db, bob.id, declined.id)).ok);
      for (const id of [accepted.id, declined.id]) {
        assert.deepEqual(await acceptGame(db, bob.id, id, "orcs", BOBS), {
          ok: false,
          problem: "not-invited",
        });
        assert.deepEqual(await declineGame(db, bob.id, id), {
          ok: false,
          problem: "not-invited",
        });
      }
      // Declining a game Bob had accepted changes nothing.
      assert.equal((await findGame(db, bob.id, accepted.id))!.complete, false);
    });

    it("lets only the invited player answer: not the one who made it, nor anyone else", async () => {
      const game = await started(ada, "Bob-the-Brave");
      assert.deepEqual(await acceptGame(db, ada.id, game.id, "orcs", BOBS), {
        ok: false,
        problem: "not-invited",
      });
      assert.deepEqual(await declineGame(db, ada.id, game.id), {
        ok: false,
        problem: "not-invited",
      });
      for (const result of [
        await acceptGame(db, cy.id, game.id, "orcs", BOBS),
        await declineGame(db, cy.id, game.id),
        await acceptGame(db, bob.id, "not-a-game", "orcs", BOBS),
      ]) {
        assert.deepEqual(result, { ok: false, problem: "no-such-game" });
      }
      // Nothing changed.
      assert.deepEqual(await findGame(db, ada.id, game.id), game);
      assert.equal((await openGame(db, bob.id, game.id, KEEPS))!.tiles, null);
    });

    it("answers only an invitation to that game, not another's", async () => {
      const one = await started(ada, "Bob-the-Brave");
      const two = await started(ada, "Bob-the-Brave");
      assert.ok((await declineGame(db, bob.id, one.id)).ok);
      assert.equal((await findGame(db, bob.id, two.id))!.complete, false);
      assert.ok((await acceptGame(db, bob.id, two.id, "orcs", BOBS)).ok);
      assert.equal((await findGame(db, bob.id, one.id))!.players[1].team, null);
    });
  });

  describe("takeTurn", () => {
    const BOBS: Tiles = {
      rack: ["orc", "axe", "orc"],
      deck: ["witch", "spear", "meat", "typhoon"],
    };
    /** Each side's crystal, and the axe Bob deployed. */
    const BOARD = {
      units: [
        unit(1, 0, "MediumCrystal", 2, 0),
        unit(2, 1, "MediumCrystal", 6, 0),
        unit(3, 1, "axe", 2, 3),
      ],
      ap: 0,
    };
    const ACTIONS = [
      { kind: "deploy", slot: 1, tile: "axe", at: [2, 3] },
      { kind: "swap", slot: 0 },
    ];

    /** Ada's game with Bob, which Bob has accepted: his turn first. */
    async function accepted(): Promise<Game> {
      const game = await started(ada, "Bob-the-Brave");
      assert.ok((await acceptGame(db, bob.id, game.id, "orcs", BOBS)).ok);
      return game;
    }

    it("takes the player's turn: what they put back goes back in their deck, their rack's topped back up from it at random, the board is kept, and it's the other player's turn", async () => {
      const game = await accepted();
      const before = Date.now();
      // Bob played the axe and put an orc back through the door.
      const result = await takeTurn(
        db,
        bob.id,
        game.id,
        {
          rack: [null, null, "orc"],
          returned: ["orc"],
          board: BOARD,
          actions: ACTIONS,
        },
        DATA,
        () => 0,
      );
      assert.ok(result.ok);
      // Drawn from the front, as the randomness says: witch, then spear.
      assert.deepEqual(result.tiles, {
        rack: ["witch", "spear", "orc"],
        deck: ["meat", "typhoon", "orc"],
      });
      assert.equal(result.game.turn, 0);
      assert.equal(result.game.turnCount, 1);
      assert.ok(result.game.lastTurnAt instanceof Date);
      assert.ok(Math.abs(result.game.lastTurnAt.getTime() - before) < 60_000);
      // Kept for both players, with whose turn it was and what was done -
      // on the fresh board, the game's first turn; Bob's new tiles are his.
      const last = { seat: 1, board: BOARD, start: null, actions: ACTIONS };
      const bobs = (await openGame(db, bob.id, game.id, KEEPS))!;
      assert.deepEqual(bobs.tiles, result.tiles);
      assert.deepEqual(bobs.board, last);
      const adas = (await openGame(db, ada.id, game.id, KEEPS))!;
      assert.deepEqual(adas.board, last);
      assert.deepEqual(adas.tiles, TILES);
      assert.equal(adas.game.turn, 0);

      // Then Ada's turn, which hands it back.
      const next = await takeTurn(
        db,
        ada.id,
        game.id,
        {
          rack: TILES.rack,
          returned: [],
          board: { ...BOARD, ap: 5 },
          actions: [],
        },
        DATA,
        () => 0,
      );
      assert.ok(next.ok);
      assert.equal(next.game.turn, 1);
      assert.equal(next.game.turnCount, 2);
      // Ada's empty slot filled from her deck.
      assert.deepEqual(next.tiles, {
        rack: ["knight", "wizard", "archer"],
        deck: ["cleric"],
      });
      // Her turn began on the board his left, and did nothing.
      assert.deepEqual((await openGame(db, bob.id, game.id, KEEPS))!.board, {
        seat: 0,
        board: { ...BOARD, ap: 5 },
        start: BOARD,
        actions: [],
      });
    });

    it("takes a turn only on the player's own turn, with a team, in a game still going; and nobody else's", async () => {
      const turn = {
        rack: [null, null, null],
        returned: [],
        board: BOARD,
        actions: [],
      };
      const take = (who: Account, id: string) =>
        takeTurn(db, who.id, id, turn, DATA, () => 0);
      // Before Bob has accepted: no tiles yet.
      const invited = await started(ada, "Bob-the-Brave");
      assert.deepEqual(await take(bob, invited.id), {
        ok: false,
        problem: "not-your-turn",
      });
      // On Bob's turn, Ada can't.
      const game = await accepted();
      assert.deepEqual(await take(ada, game.id), {
        ok: false,
        problem: "not-your-turn",
      });
      // A declined game is over.
      const declined = await started(ada, "Bob-the-Brave");
      assert.ok((await declineGame(db, bob.id, declined.id)).ok);
      assert.deepEqual(await take(bob, declined.id), {
        ok: false,
        problem: "not-your-turn",
      });
      // A game that's ended, even on a turn the player still has tiles for.
      const ended = await accepted();
      await db.query(
        "UPDATE games SET is_complete = true, ended_at = now() WHERE id = $1",
        [ended.id],
      );
      assert.deepEqual(await take(bob, ended.id), {
        ok: false,
        problem: "not-your-turn",
      });
      // Someone not in it, or a game that isn't one.
      for (const result of [await take(cy, game.id), await take(bob, "nope")]) {
        assert.deepEqual(result, { ok: false, problem: "no-such-game" });
      }
      // None of it changed Bob's game.
      const after = (await openGame(db, bob.id, game.id, KEEPS))!;
      assert.equal(after.game.turnCount, 0);
      assert.equal(after.board, null);
      assert.deepEqual(after.tiles, BOBS);
    });

    it("doesn't top the rack back up with the tiles just put back, unless nothing else is left", async () => {
      const game = await accepted();
      // Bob put an orc back. The randomness takes the last tile it may:
      // the orc, if it weren't skipped.
      const result = await takeTurn(
        db,
        bob.id,
        game.id,
        {
          rack: [null, "axe", "orc"],
          returned: ["orc"],
          board: BOARD,
          actions: ACTIONS,
        },
        DATA,
        () => 0.99,
      );
      assert.ok(result.ok);
      assert.deepEqual(result.tiles, {
        rack: ["typhoon", "axe", "orc"],
        deck: ["witch", "spear", "meat", "orc"],
      });
    });

    it("refuses tiles put back that the rack didn't hold - each no more often than it held it - changing nothing", async () => {
      const game = await accepted();
      for (const returned of [
        ["knight"],
        ["axe", "axe"],
        ["orc", "orc", "orc"],
      ]) {
        assert.deepEqual(
          await takeTurn(
            db,
            bob.id,
            game.id,
            { rack: [null, null, null], returned, board: BOARD, actions: [] },
            DATA,
            () => 0,
          ),
          { ok: false, problem: "not-your-tiles" },
          returned.join(),
        );
      }
      const after = (await openGame(db, bob.id, game.id, KEEPS))!;
      assert.equal(after.game.turn, 1);
      assert.deepEqual(after.tiles, BOBS);
      // Both orcs is fine: the rack held two.
      assert.ok(
        (
          await takeTurn(
            db,
            bob.id,
            game.id,
            {
              rack: [null, "axe", null],
              returned: ["orc", "orc"],
              board: BOARD,
              actions: [],
            },
            DATA,
            () => 0,
          )
        ).ok,
      );
    });
  });

  describe("winning", () => {
    const BOBS: Tiles = {
      rack: ["orc", "axe", null],
      deck: ["witch", "spear"],
    };
    /** Each side's two crystals, Ada's knight and Bob's axe. */
    const units = () => [
      unit(1, 0, "MediumCrystal", 2, 0),
      unit(2, 0, "MediumCrystal", 2, 4),
      unit(3, 1, "MediumCrystal", 6, 0),
      unit(4, 1, "MediumCrystal", 6, 4),
      unit(5, 0, "knight", 3, 2),
      unit(6, 1, "axe", 5, 2),
    ];
    const without = (...ids: number[]) =>
      units().filter((one) => !ids.includes(one.id));

    /** Ada's game with Bob, which Bob has accepted: his turn first. */
    async function accepted(): Promise<Game> {
      const game = await started(ada, "Bob-the-Brave");
      assert.ok((await acceptGame(db, bob.id, game.id, "orcs", BOBS)).ok);
      return game;
    }
    /** `who` takes their turn in `game`, leaving the board with `board`'s units. */
    const turn = (
      who: Account,
      game: Game,
      board: ReturnType<typeof units>,
      rack: (string | null)[],
      data = DATA,
    ) =>
      takeTurn(
        db,
        who.id,
        game.id,
        { rack, returned: [], board: { units: board, ap: 0 }, actions: [] },
        data,
        () => 0,
      );

    it("a turn that leaves the opponent's crystals gone wins the game, from the first: it's over, won by the player, for both of them - the turn kept as any is", async () => {
      const game = await accepted();
      const won = await turn(bob, game, without(1, 2), ["orc", "axe", null]);
      assert.ok(won.ok);
      assert.equal(won.game.complete, true);
      assert.equal(won.game.outcome, "won");
      assert.equal(won.game.winner, 1);
      assert.equal(won.game.turnCount, 1);
      // His rack still topped up.
      assert.deepEqual(won.tiles.rack, ["orc", "axe", "witch"]);
      const adas = (await openGame(db, ada.id, game.id, KEEPS))!;
      assert.deepEqual(
        {
          complete: adas.game.complete,
          outcome: adas.game.outcome,
          winner: adas.game.winner,
        },
        { complete: true, outcome: "won", winner: 1 },
      );
      assert.deepEqual(adas.board!.board, { units: without(1, 2), ap: 0 });
      assert.deepEqual(
        (await listGames(db, ada.id)).map((one) => one.winner),
        [1],
      );
      // It's over: no more turns, for either of them.
      for (const who of [ada, bob]) {
        assert.deepEqual(await turn(who, game, units(), TILES.rack), {
          ok: false,
          problem: "not-your-turn",
        });
      }
    });

    it("the player's own crystals gone loses it for them, on their own turn", async () => {
      const game = await accepted();
      const lost = await turn(bob, game, without(3, 4), ["orc", "axe", null]);
      assert.ok(lost.ok);
      assert.equal(lost.game.winner, 0);
    });

    it("a game with both sides' crystals and units goes on", async () => {
      const game = await accepted();
      const result = await turn(bob, game, units(), ["orc", "axe", null]);
      assert.ok(result.ok);
      assert.deepEqual(
        {
          complete: result.game.complete,
          outcome: result.game.outcome,
          winner: result.game.winner,
        },
        { complete: false, outcome: null, winner: null },
      );
    });

    it("from the second turn, a side with no unit standing and none in its rack or deck has lost - whoever's turn it was", async () => {
      const game = await accepted();
      // Ada's tiles are items only.
      await db.query(
        `UPDATE game_players SET rack = '["potion", null, "potion"]'::jsonb,
           deck = '["meat"]'::jsonb WHERE game_id = $1 AND seat = 0`,
        [game.id],
      );
      // Bob's knocks out her knight on the first turn: not yet.
      const knockedOut = units().map((one) =>
        one.id === 5 ? { ...one, hp: 0, knockedOut: true } : one,
      );
      const first = await turn(bob, game, knockedOut, ["orc", "axe", null]);
      assert.ok(first.ok);
      assert.equal(first.game.complete, false);
      // Her turn, the second, leaves her as she was: she's lost.
      const second = await turn(ada, game, knockedOut, [
        "potion",
        null,
        "potion",
      ]);
      assert.ok(second.ok);
      assert.equal(second.game.outcome, "won");
      assert.equal(second.game.winner, 1);
    });

    it("from the second turn, a turn that leaves the opponent with no unit standing and none in their rack or deck wins it", async () => {
      const game = await accepted();
      // Bob's tiles are items only.
      await db.query(
        `UPDATE game_players SET rack = '["potion", null, "potion"]'::jsonb,
           deck = '["meat"]'::jsonb WHERE game_id = $1 AND seat = 1`,
        [game.id],
      );
      const first = await turn(bob, game, units(), ["potion", null, "potion"]);
      assert.ok(first.ok);
      assert.equal(first.game.complete, false);
      // Ada knocks out his axe.
      const knockedOut = units().map((one) =>
        one.id === 6 ? { ...one, hp: 0, knockedOut: true } : one,
      );
      const won = await turn(ada, game, knockedOut, TILES.rack);
      assert.ok(won.ok);
      assert.deepEqual([won.game.outcome, won.game.winner], ["won", 0]);
    });

    it("a unit held in the rack or deck, as the server has them, keeps a side in", async () => {
      const game = await accepted();
      // Ada's rack holds only items, but her deck a knight, though none of
      // hers stands.
      await db.query(
        `UPDATE game_players SET rack = '["potion", "potion", "potion"]'::jsonb,
           deck = '["knight"]'::jsonb WHERE game_id = $1 AND seat = 0`,
        [game.id],
      );
      const first = await turn(bob, game, without(5), ["orc", "axe", null]);
      assert.ok(first.ok);
      const second = await turn(ada, game, without(5), [
        "potion",
        "potion",
        "potion",
      ]);
      assert.ok(second.ok);
      assert.equal(second.game.complete, false);
      // And Bob's own rack keeps him in: his orc and axe, with none of his standing.
      const third = await turn(bob, game, without(5, 6), ["orc", "axe", null]);
      assert.ok(third.ok);
      assert.equal(third.game.complete, false);
    });

    it("decides from the board's units and its own tiles and data only: a client's say on the winner, its crystals or its units' stats doesn't count", async () => {
      const game = await accepted();
      const result = await takeTurn(
        db,
        bob.id,
        game.id,
        {
          rack: ["orc", "axe", null],
          returned: [],
          board: {
            units: units().map((one) => ({
              ...one,
              stats: { keepsPlayerInGame: false, victoryUnit: false },
            })),
            victoryPool: [],
            gameOver: "victory",
            winner: 1,
          },
          actions: [],
        },
        DATA,
        () => 0,
      );
      assert.ok(result.ok);
      assert.equal(result.game.complete, false);
      // What the game data calls a crystal is: here, nothing - so neither
      // side has a pool left, and the last looked at (Bob's) decides.
      const none = await turn(ada, game, units(), TILES.rack, {
        ...DATA,
        victoryUnits: new Set(),
      });
      assert.ok(none.ok);
      assert.equal(none.game.winner, 0);
    });

    it("with useVictoryHealthPool off, nobody wins", async () => {
      const game = await accepted();
      const result = await turn(
        bob,
        game,
        without(1, 2, 5),
        ["orc", "axe", null],
        {
          ...DATA,
          useVictoryHealthPool: false,
        },
      );
      assert.ok(result.ok);
      assert.equal(result.game.complete, false);
    });
  });

  describe("timing out and deleting (sweepGames)", () => {
    const BOBS: Tiles = {
      rack: ["orc", "axe", null],
      deck: ["witch", "spear"],
    };
    /** Each side's crystal, Ada's knight and Bob's axe: both sides still in. */
    const BOTH_IN = [
      unit(1, 0, "MediumCrystal", 2, 0),
      unit(3, 1, "MediumCrystal", 6, 0),
      unit(5, 0, "knight", 3, 2),
      unit(6, 1, "axe", 5, 2),
    ];

    /** Ada's game with Bob, which Bob has accepted: his turn first. */
    async function accepted(): Promise<Game> {
      const game = await started(ada, "Bob-the-Brave");
      assert.ok((await acceptGame(db, bob.id, game.id, "orcs", BOBS)).ok);
      return game;
    }
    /** Bob takes his turn in `game`, leaving the board with `units`. */
    const bobsTurn = (game: Game, units = BOTH_IN) =>
      takeTurn(
        db,
        bob.id,
        game.id,
        { rack: BOBS.rack, returned: [], board: { units, ap: 0 }, actions: [] },
        DATA,
        () => 0,
      );
    /** Sets game `id`'s times back: each column given to that long before now. */
    const backdate = (
      id: string,
      times: Partial<
        Record<"created_at" | "last_turn_at" | "ended_at", string>
      >,
    ) =>
      db.query(
        `UPDATE games SET ${Object.keys(times)
          .map((column, at) => `${column} = now() - $${at + 2}::interval`)
          .join(", ")} WHERE id = $1`,
        [id, ...Object.values(times)],
      );
    /** What only the table holds of game `id`: its change and when it ended (null while it's going). */
    const stored = async (id: string) =>
      (
        await db.query<{ change: string; ended_at: Date | null }>(
          "SELECT change, ended_at FROM games WHERE id = $1",
          [id],
        )
      ).rows[0];
    /** Whether `at` is within a minute of now. */
    const justNow = (at: Date | null | undefined) =>
      at instanceof Date && Math.abs(at.getTime() - Date.now()) < 60_000;

    it("gives a player a week to take their turn, and keeps a finished game a month", () => {
      assert.equal(TURN_TIME_LIMIT, "7 days");
      assert.equal(FINISHED_KEPT_FOR, "30 days");
    });

    it("leaves a game waiting for a random opponent waiting, however long it's been; matched, its first turn has the whole week from then", async () => {
      const ask = async (account: Account) => {
        const found = await findOpponent(db, account.id, "humans", 1, TILES);
        assert.ok(found.ok);
        return found.game;
      };
      const { id } = await ask(ada);
      await backdate(id, { created_at: "60 days" });
      assert.deepEqual(await sweepGames(db), []);
      assert.equal((await findGame(db, ada.id, id))!.complete, false);

      const matched = await ask(bob);
      assert.equal(matched.id, id);
      assert.ok(justNow(matched.createdAt));
      assert.deepEqual(await sweepGames(db), []);
      await backdate(id, { created_at: "7 days 1 minute" });
      assert.deepEqual(await sweepGames(db), [id]);
    });

    it("times out a game whose turn has gone untaken for a week since the last one: it's over, lost by the player whose turn it was, for both of them - and says it timed it out", async () => {
      const game = await accepted();
      assert.ok((await bobsTurn(game)).ok);
      // Ada's turn, a week and a minute since Bob's.
      await backdate(game.id, {
        created_at: "8 days",
        last_turn_at: "7 days 1 minute",
      });
      const before = Number((await stored(game.id))!.change);

      assert.deepEqual(await sweepGames(db), [game.id]);
      const adas = (await findGame(db, ada.id, game.id))!;
      assert.deepEqual(
        {
          complete: adas.complete,
          outcome: adas.outcome,
          winner: adas.winner,
          turn: adas.turn,
          turnCount: adas.turnCount,
        },
        {
          complete: true,
          outcome: "timed-out",
          winner: 1,
          turn: 0,
          turnCount: 1,
        },
      );
      assert.deepEqual(await findGame(db, bob.id, game.id), {
        ...adas,
        you: 1,
      });
      const after = (await stored(game.id))!;
      assert.ok(justNow(after.ended_at), "ended just now");
      assert.ok(
        Number(after.change) > before,
        "a change, for its players' lists",
      );
      // It's over: Ada can't take that turn now.
      assert.deepEqual(
        await takeTurn(
          db,
          ada.id,
          game.id,
          {
            rack: TILES.rack,
            returned: [],
            board: { units: BOTH_IN, ap: 0 },
            actions: [],
          },
          DATA,
          () => 0,
        ),
        { ok: false, problem: "not-your-turn" },
      );
      // And a sweep after finds nothing more to do with it.
      assert.deepEqual(await sweepGames(db), []);
      assert.deepEqual(await stored(game.id), after);
    });

    it("counts the week from the last turn, not from when the game was made: a game a month old with a turn just taken goes on, as does one a minute short of a week", async () => {
      const recent = await accepted();
      assert.ok((await bobsTurn(recent)).ok);
      await backdate(recent.id, {
        created_at: "30 days",
        last_turn_at: "1 hour",
      });
      const nearly = await accepted();
      assert.ok((await bobsTurn(nearly)).ok);
      await backdate(nearly.id, {
        created_at: "8 days",
        last_turn_at: "6 days 23 hours 59 minutes",
      });
      const was = [await stored(recent.id), await stored(nearly.id)];

      assert.deepEqual(await sweepGames(db), []);
      for (const game of [recent, nearly]) {
        assert.equal((await findGame(db, ada.id, game.id))!.complete, false);
      }
      assert.deepEqual([await stored(recent.id), await stored(nearly.id)], was);
    });

    it("counts an untaken first turn from when the game was made: an invitation left unanswered for a week times out, as does a game accepted but never played - with no winner, as no turn was taken - and can't be answered or played after", async () => {
      const unanswered = await started(ada, "Bob-the-Brave");
      await backdate(unanswered.id, { created_at: "7 days 1 minute" });
      const unplayed = await accepted();
      await backdate(unplayed.id, { created_at: "7 days 1 minute" });
      const fresh = await started(ada, "Bob-the-Brave");
      await backdate(fresh.id, { created_at: "6 days 23 hours 59 minutes" });

      assert.deepEqual(
        new Set(await sweepGames(db)),
        new Set([unanswered.id, unplayed.id]),
      );
      for (const game of [unanswered, unplayed]) {
        for (const who of [ada, bob]) {
          const now = (await findGame(db, who.id, game.id))!;
          assert.deepEqual(
            [now.complete, now.outcome, now.winner, now.turnCount],
            [true, "timed-out", null, 0],
          );
        }
      }
      assert.equal((await findGame(db, ada.id, fresh.id))!.complete, false);
      assert.deepEqual(
        await acceptGame(db, bob.id, unanswered.id, "orcs", BOBS),
        { ok: false, problem: "not-invited" },
      );
      assert.deepEqual(await declineGame(db, bob.id, unanswered.id), {
        ok: false,
        problem: "not-invited",
      });
      // Bob's unplayed turn can't be taken either.
      assert.deepEqual(await bobsTurn(unplayed), {
        ok: false,
        problem: "not-your-turn",
      });
    });

    it("leaves a game that's already over as it ended, however long ago: declined, won or timed out", async () => {
      const declined = await started(ada, "Bob-the-Brave");
      assert.ok((await declineGame(db, bob.id, declined.id)).ok);
      const won = await accepted();
      const winning = await bobsTurn(
        won,
        BOTH_IN.filter((one) => one.id !== 1),
      );
      assert.ok(winning.ok && winning.game.outcome === "won");
      const timedOut = await started(ada, "Bob-the-Brave");
      await backdate(timedOut.id, { created_at: "8 days" });
      assert.deepEqual(await sweepGames(db), [timedOut.id]);
      const ids = [declined.id, won.id, timedOut.id];
      for (const id of ids) {
        await backdate(id, { created_at: "20 days", last_turn_at: "20 days" });
      }
      const was = await Promise.all(ids.map((id) => findGame(db, ada.id, id)));
      const kept = await Promise.all(ids.map(stored));

      assert.deepEqual(await sweepGames(db), []);
      assert.deepEqual(
        await Promise.all(ids.map((id) => findGame(db, ada.id, id))),
        was,
      );
      assert.deepEqual(await Promise.all(ids.map(stored)), kept);
      assert.deepEqual(
        was.map((game) => [game!.outcome, game!.winner]),
        [
          ["declined", null],
          ["won", 1],
          ["timed-out", null],
        ],
      );
    });

    it("deletes a game a month after it ended, its players with it; one that ended less long ago stays, as does one going, however old", async () => {
      const old = await started(ada, "Bob-the-Brave");
      assert.ok((await declineGame(db, bob.id, old.id)).ok);
      await backdate(old.id, { ended_at: "30 days 1 minute" });
      const newer = await started(ada, "Cyrano");
      assert.ok((await declineGame(db, cy.id, newer.id)).ok);
      await backdate(newer.id, { ended_at: "29 days 23 hours 59 minutes" });
      const going = await accepted();
      assert.ok((await bobsTurn(going)).ok);
      await backdate(going.id, {
        created_at: "60 days",
        last_turn_at: "1 day",
      });
      // Made two months ago and timed out by this sweep: it ended now, so
      // it has its month still.
      const stale = await started(ada, "Bob-the-Brave");
      await backdate(stale.id, { created_at: "60 days" });

      assert.deepEqual(await sweepGames(db), [stale.id]);
      for (const who of [ada, bob]) {
        assert.equal(await findGame(db, who.id, old.id), undefined);
      }
      const { rows } = await db.query(
        "SELECT seat FROM game_players WHERE game_id = $1",
        [old.id],
      );
      assert.deepEqual(rows, []);
      assert.deepEqual(
        (await listGames(db, ada.id)).map((game) => game.id).sort(),
        [newer.id, going.id, stale.id].sort(),
      );
      assert.equal((await listGames(db, cy.id)).length, 1);
    });

    it("notes when a game ends, as it ends: declined, or won by a turn - and not for a turn that doesn't win it", async () => {
      const declined = await started(ada, "Bob-the-Brave");
      assert.ok((await declineGame(db, bob.id, declined.id)).ok);
      assert.ok(justNow((await stored(declined.id))!.ended_at));
      const going = await accepted();
      assert.ok((await bobsTurn(going)).ok);
      assert.equal((await stored(going.id))!.ended_at, null);
      const won = await accepted();
      assert.ok(
        (
          await bobsTurn(
            won,
            BOTH_IN.filter((one) => one.id !== 1),
          )
        ).ok,
      );
      assert.ok(justNow((await stored(won.id))!.ended_at));
    });
  });

  it("gives every change to a game its number under one lock, held till it's saved: so numbers are saved in order, and a list told of one can't have missed a lower one", async () => {
    // PGlite is a single Postgres session, so it can't show one change
    // saved while another's under way; this pins that the lock's taken by
    // the query that gives each number, or first thing in its transaction
    // (but for matchmaking's own lock).
    const BOBS: Tiles = { rack: ["orc", "axe", null], deck: ["witch"] };
    const locks = (text: string) =>
      text.includes("(SELECT pg_advisory_xact_lock(8430003)) AS one_change");
    let numbered = 0;
    const checked = (queryable: Queryable): Queryable => {
      const before: string[] = [];
      const first = () =>
        before.find((text) => text !== "SELECT pg_advisory_xact_lock($1)");
      return {
        query: (text, params) => {
          if (/nextval\('game_changes'\)|INSERT INTO games /.test(text)) {
            numbered++;
            assert.ok(locks(text) || locks(first() ?? ""), text);
          }
          before.push(text);
          return queryable.query(text, params);
        },
      };
    };
    const recording: Database = {
      ...db,
      query: (text, params) => checked(db).query(text, params),
      transaction: (work) => db.transaction((tx) => work(checked(tx))),
    };
    const once = async <T>(what: string, change: () => Promise<T>) => {
      numbered = 0;
      const result = await change();
      assert.equal(numbered, 1, what);
      return result;
    };

    const start = () =>
      startGame(recording, ada.id, "Bob-the-Brave", "humans", 0, TILES);
    const game = await once("starting", start);
    assert.ok(game.ok);
    const { id } = game.game;
    await once("accepting", () =>
      acceptGame(recording, bob.id, id, "orcs", BOBS),
    );
    const units = [unit(3, 1, "MediumCrystal", 6, 0)];
    const won = await once("a turn", () =>
      takeTurn(
        recording,
        bob.id,
        id,
        {
          rack: BOBS.rack,
          returned: [],
          board: { units, ap: 0 },
          actions: [],
        },
        DATA,
        () => 0,
      ),
    );
    assert.ok(won.ok && won.game.complete);
    await once("seeing it end", () => seenEnding(recording, ada.id, id));

    const invitation = await start();
    assert.ok(invitation.ok);
    await once("declining", () =>
      declineGame(recording, bob.id, invitation.game.id),
    );
    // Looks for one waiting, then starts one: a number each, if it's used.
    const waiting = await findOpponent(recording, ada.id, "humans", 1, TILES);
    assert.ok(waiting.ok);
    assert.equal(waiting.status, "queued");
    await once("joining", () =>
      findOpponent(recording, bob.id, "orcs", 1, BOBS),
    );
    const given = await findOpponent(db, ada.id, "humans", 1, TILES);
    assert.ok(given.ok);
    const resigned = await start();
    assert.ok(resigned.ok);
    await acceptGame(db, bob.id, resigned.game.id, "orcs", BOBS);
    await once("resigning", () =>
      resignGame(recording, ada.id, resigned.game.id),
    );
    await once("giving up", () => cancelGame(recording, ada.id, given.game.id));
    await once("timing out", () => sweepGames(recording));
  });

  describe("resignGame", () => {
    const BOBS: Tiles = { rack: ["orc", "axe", null], deck: ["witch"] };
    async function accepted(): Promise<Game> {
      const game = await started(ada, "Bob-the-Brave");
      const answer = await acceptGame(db, bob.id, game.id, "orcs", BOBS);
      assert.ok(answer.ok);
      return (await findGame(db, ada.id, game.id))!;
    }

    it("ends a game going for either player, on their turn or not: resigned, won by the other, who's still to see it end - and it's no longer one of the games they've going", async () => {
      // Bob's turn: Ada resigns off hers, Bob on his.
      for (const [who, other, winner] of [
        [ada, bob, 1],
        [bob, ada, 0],
      ] as const) {
        const game = await accepted();
        const going = await activeGameCount(db, who.id);
        const versions = () =>
          Promise.all([ada, bob].map((one) => gamesVersion(db, one.id)));
        const before = await versions();
        const result = await resignGame(db, who.id, game.id);
        assert.ok(result.ok);
        const over = { ...game, complete: true, outcome: "resigned", winner };
        assert.deepEqual(result.game, { ...over, you: 1 - winner });
        assert.deepEqual(await findGame(db, other.id, game.id), {
          ...over,
          you: winner,
          notify: true,
        });
        assert.equal(await activeGameCount(db, who.id), going - 1);
        const after = await versions();
        assert.ok(after[0]! > before[0]! && after[1]! > before[1]!);
        const { rows } = await db.query<{ ended: boolean }>(
          "SELECT ended_at > now() - '1 minute'::interval AS ended FROM games WHERE id = $1",
          [game.id],
        );
        assert.equal(rows[0]!.ended, true);
        // Its board opens for them both still.
        for (const one of [ada, bob]) {
          assert.ok((await openGame(db, one.id, game.id, KEEPS))!.tiles);
        }
      }
    });

    it("answers the same to the player who resigned it asking again, changing nothing; the other can't resign it after", async () => {
      const game = await accepted();
      const first = await resignGame(db, ada.id, game.id);
      assert.ok(first.ok);
      assert.deepEqual(await seenEnding(db, bob.id, game.id), { ok: true });
      const version = await gamesVersion(db, bob.id);
      assert.deepEqual(await resignGame(db, ada.id, game.id), first);
      assert.equal(await gamesVersion(db, bob.id), version);
      assert.equal((await findGame(db, bob.id, game.id))!.notify, false);
      assert.deepEqual(await resignGame(db, bob.id, game.id), {
        ok: false,
        problem: "not-going",
      });
      assert.equal((await findGame(db, bob.id, game.id))!.winner, 1);
    });

    it("refuses any other game: an invitation, whether to answer or to cancel, one waiting for an opponent, one already over, someone else's, none at all", async () => {
      const invited = await started(ada, "Bob-the-Brave");
      const waiting = await findOpponent(db, ada.id, "humans", 1, TILES);
      assert.ok(waiting.ok);
      const declined = await started(ada, "Bob-the-Brave");
      assert.ok((await declineGame(db, bob.id, declined.id)).ok);
      for (const [who, id, problem] of [
        [bob, invited.id, "not-going"],
        [ada, invited.id, "not-going"],
        [ada, waiting.game.id, "not-going"],
        [ada, declined.id, "not-going"],
        [cy, invited.id, "no-such-game"],
        [ada, "not-a-game", "no-such-game"],
      ] as const) {
        const before = await findGame(db, ada.id, id);
        assert.deepEqual(await resignGame(db, who.id, id), {
          ok: false,
          problem,
        });
        assert.deepEqual(await findGame(db, ada.id, id), before);
      }
    });

    it("lets no turn be taken in it after, and it can be played again as a rematch", async () => {
      const game = await accepted();
      assert.ok((await resignGame(db, ada.id, game.id)).ok);
      const turn = { rack: BOBS.rack, returned: [], actions: [] };
      assert.deepEqual(
        await takeTurn(
          db,
          bob.id,
          game.id,
          { ...turn, board: { units: [] } },
          DATA,
          () => 0,
        ),
        { ok: false, problem: "not-your-turn" },
      );
      const again = await startGame(
        db,
        bob.id,
        "Ada_99",
        "orcs",
        0,
        BOBS,
        game.id,
      );
      assert.ok(again.ok);
    });

    it("looks at the game only once it has the changes lock, as accepting does: what held it can have changed the game", async () => {
      const game = await started(ada, "Bob-the-Brave");
      const queries: string[] = [];
      const recording: Database = {
        ...db,
        transaction: (work) =>
          db.transaction((tx) =>
            work({
              query: (text, params) => {
                queries.push(text);
                return tx.query(text, params);
              },
            }),
          ),
      };
      const lock =
        "SELECT 1 FROM (SELECT pg_advisory_xact_lock(8430003)) AS one_change";
      await acceptGame(recording, bob.id, game.id, "orcs", BOBS);
      assert.equal(queries.length, 2);
      assert.equal(queries[0], lock);
      queries.length = 0;
      await resignGame(recording, ada.id, game.id);
      assert.equal(queries[0], lock);
    });
  });

  describe("seeing how a game ended (notify, seenEnding)", () => {
    const BOBS: Tiles = {
      rack: ["orc", "axe", null],
      deck: ["witch", "spear"],
    };
    /** Each side's crystal, Ada's knight and Bob's axe: both sides still in. */
    const BOTH_IN = [
      unit(1, 0, "MediumCrystal", 2, 0),
      unit(3, 1, "MediumCrystal", 6, 0),
      unit(5, 0, "knight", 3, 2),
      unit(6, 1, "axe", 5, 2),
    ];
    const without = (id: number) => BOTH_IN.filter((one) => one.id !== id);

    /** Ada's game with Bob, which Bob has accepted: his turn first. */
    async function accepted(): Promise<Game> {
      const game = await started(ada, "Bob-the-Brave");
      assert.ok((await acceptGame(db, bob.id, game.id, "orcs", BOBS)).ok);
      return game;
    }
    /** `who` takes their turn in `game`, leaving the board with `units`. */
    const turn = (who: Account, game: Game, units = BOTH_IN) =>
      takeTurn(
        db,
        who.id,
        game.id,
        {
          rack: who === bob ? BOBS.rack : TILES.rack,
          returned: [],
          board: { units, ap: 0 },
          actions: [],
        },
        DATA,
        () => 0,
      );
    /** Whether Ada and Bob each have still to see how `game` ended, as each sees it. */
    const toSee = async (game: Game) =>
      Promise.all(
        [ada, bob].map(
          async (who) => (await findGame(db, who.id, game.id))!.notify,
        ),
      );

    it("leaves the other player to see a turn that wins the game, whoever it's won by - not the one who sent it, who saw it end", async () => {
      const bobWins = await accepted();
      const won = await turn(bob, bobWins, without(1));
      assert.ok(won.ok);
      assert.equal(won.game.winner, 1);
      assert.equal(won.game.notify, false, "Bob sent it");
      assert.deepEqual(await toSee(bobWins), [true, false]);
      assert.equal(
        (await listGames(db, ada.id)).find((one) => one.id === bobWins.id)!
          .notify,
        true,
      );
      assert.equal(
        (await openGame(db, ada.id, bobWins.id, KEEPS))!.game.notify,
        true,
      );

      // Bob's turn leaves his own crystal gone: Ada won, and she's to see it.
      const bobLoses = await accepted();
      const lost = await turn(bob, bobLoses, without(3));
      assert.ok(lost.ok);
      assert.equal(lost.game.winner, 0);
      assert.deepEqual(await toSee(bobLoses), [true, false]);

      // And Ada's winning turn leaves Bob to see it.
      const adaWins = await accepted();
      assert.ok((await turn(bob, adaWins)).ok);
      assert.ok((await turn(ada, adaWins, without(3))).ok);
      assert.deepEqual(await toSee(adaWins), [false, true]);
    });

    it("leaves nothing to see of a game going, a turn that doesn't win it, one declined or one timed out", async () => {
      const game = await accepted();
      assert.deepEqual(await toSee(game), [false, false]);
      assert.ok((await turn(bob, game)).ok);
      assert.ok((await turn(ada, game)).ok);
      assert.deepEqual(await toSee(game), [false, false]);

      const declined = await started(ada, "Bob-the-Brave");
      assert.ok((await declineGame(db, bob.id, declined.id)).ok);
      assert.deepEqual(await toSee(declined), [false, false]);

      const timedOut = await accepted();
      assert.ok((await turn(bob, timedOut)).ok);
      await db.query(
        "UPDATE games SET last_turn_at = now() - '8 days'::interval WHERE id = $1",
        [timedOut.id],
      );
      assert.deepEqual(await sweepGames(db), [timedOut.id]);
      assert.equal((await findGame(db, ada.id, timedOut.id))!.winner, 1);
      assert.deepEqual(await toSee(timedOut), [false, false]);
    });

    it("notes once a player's seen it: only them, as often as they say so - a change to the game the first time, for their lists to hear it's moved, and none after", async () => {
      const game = await accepted();
      assert.ok((await turn(bob, game, without(1))).ok);
      const versions = async () =>
        Promise.all([ada, bob].map((who) => gamesVersion(db, who.id)));
      const before = await versions();

      assert.deepEqual(await seenEnding(db, ada.id, game.id), { ok: true });
      assert.deepEqual(await toSee(game), [false, false]);
      const after = await versions();
      assert.ok(after[0]! > before[0]!, "Ada's games moved on");
      assert.deepEqual(await seenEnding(db, ada.id, game.id), { ok: true });
      assert.deepEqual(await versions(), after);

      // One with nothing to see is fine too, and stays so, with no change.
      const going = await accepted();
      const at = await gamesVersion(db, bob.id);
      assert.deepEqual(await seenEnding(db, bob.id, going.id), { ok: true });
      assert.deepEqual(await toSee(going), [false, false]);
      assert.equal(await gamesVersion(db, bob.id), at);
    });

    it("clears only the player's own: their opponent's still to see theirs", async () => {
      const game = await accepted();
      assert.ok((await turn(bob, game, without(1))).ok);
      // Both left to see it, as nothing else does.
      await db.query(
        "UPDATE game_players SET notify = true WHERE game_id = $1",
        [game.id],
      );
      assert.deepEqual(await seenEnding(db, bob.id, game.id), { ok: true });
      assert.deepEqual(await toSee(game), [true, false]);
    });

    it("refuses a game that isn't the player's: someone else's, one that isn't a game, or one they cancelled - changing nothing", async () => {
      const game = await accepted();
      assert.ok((await turn(bob, game, without(1))).ok);
      for (const [who, id] of [
        [cy, game.id],
        [ada, "no-such-game"],
      ] as const) {
        assert.deepEqual(await seenEnding(db, who.id, id), {
          ok: false,
          problem: "no-such-game",
        });
      }
      assert.deepEqual(await toSee(game), [true, false]);

      const found = await findOpponent(db, cy.id, "humans", 1, TILES);
      assert.ok(found.ok);
      assert.ok((await cancelGame(db, cy.id, found.game.id)).ok);
      assert.deepEqual(await seenEnding(db, cy.id, found.game.id), {
        ok: false,
        problem: "no-such-game",
      });
    });
  });

  describe("openGame", () => {
    it("opens a game with the asking player's own tiles: the creator's as dealt, the invited player's none yet", async () => {
      const game = await started(ada, "Bob-the-Brave");
      // No turn yet: no board.
      assert.deepEqual(await openGame(db, ada.id, game.id, KEEPS), {
        game,
        tiles: TILES,
        board: null,
        // Bob has no tiles to hold anything.
        opponentHolding: false,
        opponentTiles: null,
      });
      // Bob hasn't picked a team: no tiles, and of Ada's, only that she
      // holds a unit and what she has left altogether.
      assert.deepEqual(await openGame(db, bob.id, game.id, KEEPS), {
        game: { ...game, you: 1 },
        tiles: null,
        board: null,
        opponentHolding: true,
        opponentTiles: ["archer", "cleric", "knight", "wizard"],
      });
    });

    it("lists what the opponent has left, rack and deck together and sorted, whichever of them they hold", async () => {
      const game = await started(ada, "Bob-the-Brave");
      const bobHas = async (rack: (string | null)[], deck: string[]) => {
        await db.query(
          "UPDATE game_players SET rack = $2::jsonb, deck = $3::jsonb WHERE game_id = $1 AND seat = 1",
          [game.id, JSON.stringify(rack), JSON.stringify(deck)],
        );
        return (await openGame(db, ada.id, game.id, KEEPS))!.opponentTiles;
      };
      const left = ["axe", "orc", "orc", "witch"];
      assert.deepEqual(
        await bobHas(["witch", null, "orc"], ["orc", "axe"]),
        left,
      );
      assert.deepEqual(
        await bobHas(["orc", "axe", null], ["witch", "orc"]),
        left,
      );
      assert.deepEqual(await bobHas([null, null], []), []);
    });

    it("says whether the opponent holds a unit that keeps them in, in their rack or their deck - not an item", async () => {
      const game = await started(ada, "Bob-the-Brave");
      const bobHolds = async (rack: (string | null)[], deck: string[]) => {
        await db.query(
          "UPDATE game_players SET rack = $2::jsonb, deck = $3::jsonb WHERE game_id = $1 AND seat = 1",
          [game.id, JSON.stringify(rack), JSON.stringify(deck)],
        );
        return (await openGame(db, ada.id, game.id, KEEPS))!.opponentHolding;
      };
      assert.equal(await bobHolds(["axe", null, "potion"], []), true);
      assert.equal(await bobHolds([null, "potion", null], ["witch"]), true);
      assert.equal(await bobHolds([null, "potion", null], ["meat"]), false);
      // Whatever the game data says keeps a side in.
      assert.equal(
        (await openGame(db, bob.id, game.id, new Set(["cleric"])))!
          .opponentHolding,
        true,
      );
      assert.equal(
        (await openGame(db, bob.id, game.id, new Set(["ogre"])))!
          .opponentHolding,
        false,
      );
    });

    it("gives each player their own tiles, not the other's", async () => {
      const game = await started(ada, "Bob-the-Brave");
      const bobs: Tiles = { rack: ["orc"], deck: [] };
      await db.query(
        "UPDATE game_players SET rack = $2::jsonb, deck = $3::jsonb WHERE game_id = $1 AND seat = 1",
        [game.id, JSON.stringify(bobs.rack), JSON.stringify(bobs.deck)],
      );
      assert.deepEqual(
        (await openGame(db, bob.id, game.id, KEEPS))!.tiles,
        bobs,
      );
      assert.deepEqual(
        (await openGame(db, ada.id, game.id, KEEPS))!.tiles,
        TILES,
      );
    });

    it("opens nothing for someone not in the game, or for an id that isn't a game", async () => {
      const game = await started(ada, "Bob-the-Brave");
      assert.equal(await openGame(db, cy.id, game.id, KEEPS), undefined);
      assert.equal(await openGame(db, ada.id, "not-a-game", KEEPS), undefined);
    });
  });

  it("keeps a game's players apart from another game's", async () => {
    const one = await started(ada, "Bob-the-Brave", "orcs");
    const two = await started(ada, "Cyrano", "tf2a");
    const games = await listGames(db, ada.id);
    assert.deepEqual(
      games.map((game) => game.players.map((p) => p.nickname)).sort(),
      [
        ["Ada_99", "Bob-the-Brave"],
        ["Ada_99", "Cyrano"],
      ],
    );
    assert.deepEqual(
      games.map((game) => [game.id, game.players[0].team]).sort(),
      [
        [one.id, "orcs"],
        [two.id, "tf2a"],
      ].sort(),
    );
  });
});
