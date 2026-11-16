import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createAccount, type Account } from "../accounts.js";
import { openDatabase, type Database } from "../database.js";
import { makeRng } from "@heroacademy/rules";
import {
  dealOpening,
  findGame,
  listGames,
  openGame,
  startGame,
  type Game,
  type Tiles,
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
    it("starts a game on the board given: the creator in seat 0 with their team and the first turn, the opponent invited to seat 1", async () => {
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
          turn: 0,
          turnCount: 0,
          lastTurnAt: null,
          complete: false,
          you: 0,
          players: [
            { seat: 0, nickname: "Ada_99", team: "darkelves" },
            { seat: 1, nickname: "Bob-the-Brave", team: null },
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
        { seat: 0, nickname: "Cyrano", team: "humans" },
        { seat: 1, nickname: "Ada_99", team: null },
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
  });

  describe("findGame", () => {
    it("finds a game for either of its players, as that player sees it", async () => {
      const game = await started(ada, "Bob-the-Brave");
      assert.deepEqual(await findGame(db, ada.id, game.id), game);
      assert.deepEqual(await findGame(db, bob.id, game.id), {
        ...game,
        you: 1,
      });
    });

    it("finds nothing for someone not in the game, or for an id that isn't a game", async () => {
      const game = await started(ada, "Bob-the-Brave");
      assert.equal(await findGame(db, cy.id, game.id), undefined);
      assert.equal(await findGame(db, ada.id, "not-a-game"), undefined);
    });
  });

  describe("dealOpening", () => {
    const DECK = ["a", "b", "c", "d", "e", "f", "g", "h"];

    it("deals a rack of the size asked from the deck at random, leaving the rest as the deck", () => {
      const { rack, deck } = dealOpening(DECK, 6, makeRng(7));
      assert.equal(rack.length, 6);
      assert.equal(deck.length, 2);
      assert.deepEqual([...rack, ...deck].sort(), DECK);
      // Not just the first six: the draws are at random.
      assert.notDeepEqual(rack, DECK.slice(0, 6));
      // The same randomness deals the same rack; other randomness, another.
      assert.deepEqual(dealOpening(DECK, 6, makeRng(7)).rack, rack);
      assert.notDeepEqual(dealOpening(DECK, 6, makeRng(8)).rack, rack);
    });

    it("deals what there is of a deck smaller than the rack, leaving the other slots empty", () => {
      assert.deepEqual(dealOpening(["a"], 3, makeRng(1)), {
        rack: ["a", null, null],
        deck: [],
      });
    });
  });

  describe("openGame", () => {
    it("opens a game with the asking player's own tiles: the creator's as dealt, the invited player's none yet", async () => {
      const game = await started(ada, "Bob-the-Brave");
      assert.deepEqual(await openGame(db, ada.id, game.id), {
        game,
        tiles: TILES,
      });
      // Bob hasn't picked a team: no tiles, and never Ada's.
      assert.deepEqual(await openGame(db, bob.id, game.id), {
        game: { ...game, you: 1 },
        tiles: null,
      });
    });

    it("gives each player their own tiles, not the other's", async () => {
      const game = await started(ada, "Bob-the-Brave");
      const bobs: Tiles = { rack: ["orc"], deck: [] };
      await db.query(
        "UPDATE game_players SET rack = $2::jsonb, deck = $3::jsonb WHERE game_id = $1 AND seat = 1",
        [game.id, JSON.stringify(bobs.rack), JSON.stringify(bobs.deck)],
      );
      assert.deepEqual((await openGame(db, bob.id, game.id))!.tiles, bobs);
      assert.deepEqual((await openGame(db, ada.id, game.id))!.tiles, TILES);
    });

    it("opens nothing for someone not in the game, or for an id that isn't a game", async () => {
      const game = await started(ada, "Bob-the-Brave");
      assert.equal(await openGame(db, cy.id, game.id), undefined);
      assert.equal(await openGame(db, ada.id, "not-a-game"), undefined);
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
