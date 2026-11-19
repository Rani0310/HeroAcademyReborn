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
        "UPDATE games SET is_complete = true, outcome = 'won', winner = 0 WHERE id = $1",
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
        "UPDATE games SET is_complete = true, outcome = 'won', winner = 1 WHERE id = $1",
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
      const after = (await openGame(db, bob.id, game.id, KEEPS))!;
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
      });
      // Bob hasn't picked a team: no tiles, and never Ada's - only that
      // she holds a unit.
      assert.deepEqual(await openGame(db, bob.id, game.id, KEEPS), {
        game: { ...game, you: 1 },
        tiles: null,
        board: null,
        opponentHolding: true,
      });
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
