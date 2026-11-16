import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createAccount, type Account } from "../accounts.js";
import { openDatabase, type Database } from "../database.js";
import { makeRng } from "@heroacademy/rules";
import {
  acceptGame,
  dealOpening,
  declineGame,
  findGame,
  listGames,
  openGame,
  startGame,
  takeTurn,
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
          { seat: 0, nickname: "Ada_99", team: "humans" },
          { seat: 1, nickname: "Bob-the-Brave", team: "orcs" },
        ],
      });
      assert.equal(result.game.turn, 1);
      assert.deepEqual((await openGame(db, bob.id, game.id))!.tiles, BOBS);
      // Ada's are her own still.
      assert.deepEqual((await openGame(db, ada.id, game.id))!.tiles, TILES);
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
      assert.equal((await openGame(db, bob.id, game.id))!.tiles, null);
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
      assert.equal((await openGame(db, bob.id, game.id))!.tiles, null);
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
    const BOARD = { units: [{ id: 1, x: 2, y: 3 }], ap: 0 };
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
        3,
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
      const bobs = (await openGame(db, bob.id, game.id))!;
      assert.deepEqual(bobs.tiles, result.tiles);
      assert.deepEqual(bobs.board, last);
      const adas = (await openGame(db, ada.id, game.id))!;
      assert.deepEqual(adas.board, last);
      assert.deepEqual(adas.tiles, TILES);
      assert.equal(adas.game.turn, 0);

      // Then Ada's turn, which hands it back.
      const next = await takeTurn(
        db,
        ada.id,
        game.id,
        { rack: TILES.rack, returned: [], board: { ap: 5 }, actions: [] },
        3,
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
      assert.deepEqual((await openGame(db, bob.id, game.id))!.board, {
        seat: 0,
        board: { ap: 5 },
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
        takeTurn(db, who.id, id, turn, 3, () => 0);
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
      await db.query("UPDATE games SET is_complete = true WHERE id = $1", [
        ended.id,
      ]);
      assert.deepEqual(await take(bob, ended.id), {
        ok: false,
        problem: "not-your-turn",
      });
      // Someone not in it, or a game that isn't one.
      for (const result of [await take(cy, game.id), await take(bob, "nope")]) {
        assert.deepEqual(result, { ok: false, problem: "no-such-game" });
      }
      // None of it changed Bob's game.
      const after = (await openGame(db, bob.id, game.id))!;
      assert.equal(after.game.turnCount, 0);
      assert.equal(after.board, null);
      assert.deepEqual(after.tiles, BOBS);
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
            3,
            () => 0,
          ),
          { ok: false, problem: "not-your-tiles" },
          returned.join(),
        );
      }
      const after = (await openGame(db, bob.id, game.id))!;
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
            3,
            () => 0,
          )
        ).ok,
      );
    });
  });

  describe("openGame", () => {
    it("opens a game with the asking player's own tiles: the creator's as dealt, the invited player's none yet", async () => {
      const game = await started(ada, "Bob-the-Brave");
      // No turn yet: no board.
      assert.deepEqual(await openGame(db, ada.id, game.id), {
        game,
        tiles: TILES,
        board: null,
      });
      // Bob hasn't picked a team: no tiles, and never Ada's.
      assert.deepEqual(await openGame(db, bob.id, game.id), {
        game: { ...game, you: 1 },
        tiles: null,
        board: null,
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
