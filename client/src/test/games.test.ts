import { test, before, after, afterEach, mock } from "node:test";
import { deepEqual, equal, match, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  createdText,
  createGamesScreen,
  FAILED_TO_LOAD_GAME,
  FAILED_TO_RETRIEVE,
  failedToQueueText,
  lastMoveText,
  listRows,
  matchEnding,
  NOT_BUILT,
  openRoute,
  opponentIn,
  rowArt,
  SECTION_LABELS,
  sectionOf,
  shapeOf,
  statusText,
  isWaiting,
  stillWaitingText,
  timeAgo,
  TOLD_GAMES_TICK_MS,
  UNKNOWN_SYMBOL,
  type GamesList,
  type Shape,
} from "../games.js";
import type { OnlineGame } from "../online.js";
import { loadPlayerColors } from "../player-colors.js";
import { loadStrings } from "../strings.js";
import { mockFetch, setBody } from "./test-utils.js";

const ROOT = new URL("../../../", import.meta.url);

const TEMPLATE = `
  <template id="games-template">
    <div class="screen games-screen">
      <div class="games-list"></div>
      <div class="navbar">
        <div class="navbar-title"></div>
        <button class="navbar-button navbar-back"></button>
        <button class="navbar-button navbar-news" data-action="news"></button>
        <button class="navbar-button games-create" data-action="create-game"></button>
        <button class="navbar-button games-quick" data-action="quick-game"></button>
      </div>
      <div class="games-cancel">
        <div class="games-cancel-message"><span class="games-cancel-text"></span></div>
        <button class="games-cancel-game" data-action="cancel-game"></button>
        <button class="games-cancel-keep" data-action="keep-waiting"></button>
      </div>
      <div class="toast"></div>
    </div>
  </template>`;

/** Every font load asked for, while the stub below stands in for document.fonts. */
const fontLoads: string[] = [];

/** The palettes the avatars are tinted from, as app.ts loads them with the games. */
const PLAYER_COLORS = "PlayerColors.xml";
const PALETTES = `<PlayerColors>
    <home><color name="Blue" red="45" green="130" blue="200"/><color name="Cyan" red="0" green="225" blue="200"/></home>
    <away><color name="Red" red="234" green="50" blue="50"/><color name="Green" red="60" green="150" blue="0"/></away>
  </PlayerColors>`;
const loadPalettes = async (xml: string) => {
  const restore = mockFetch({ [PLAYER_COLORS]: xml });
  await loadPlayerColors(PLAYER_COLORS);
  restore();
};

/** The colour an avatar's _Color companion is tinted (index.html's --team-colour); "" for none. */
const tintOf = (avatar: Element) =>
  (avatar as HTMLElement).style.getPropertyValue("--team-colour");

before(async () => {
  await loadPalettes(PALETTES);
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      load: async (font: string) => {
        fontLoads.push(font);
        return [];
      },
    },
  });
});
after(() => {
  delete (document as Partial<Document> & { fonts?: unknown }).fonts;
});
afterEach(() => {
  mock.timers.reset();
  mock.restoreAll();
  fontLoads.length = 0;
});

/** Lets the screen's fetches and font loads finish. */
const settle = async () => {
  for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
};

const NOW = Date.parse("2026-11-15T12:00:00.000Z");

/** A game of Ada_99's (seat 0, the Tribe) with Bob-the-Brave (no team yet), Ada's turn. */
function game(changes: Partial<OnlineGame> = {}): OnlineGame {
  return {
    id: "g-1",
    board: 2,
    method: "custom",
    createdAt: "2026-11-15T11:00:00.000Z",
    turn: 0,
    turnCount: 0,
    lastTurnAt: null,
    complete: false,
    outcome: null,
    winner: null,
    notify: false,
    you: 0,
    players: [
      { seat: 0, nickname: "Ada_99", team: "orcs", color: null, avatar: null },
      {
        seat: 1,
        nickname: "Bob-the-Brave",
        team: "humans",
        color: null,
        avatar: null,
      },
    ],
    ...changes,
  };
}

const SYMBOLS = new Map([
  ["orcs", "HeroAcademySteam/data/UI/OR-Symbol-hd.png"],
  ["humans", "HeroAcademySteam/data/UI/HUM-Symbol-hd.png"],
]);

/**
 * The games screen for Ada_99, and what it asked for. Each fetch of the
 * games waits until the test answers it.
 */
function gamesScreen() {
  setBody(TEMPLATE);
  const sounds: string[] = [];
  let backed = 0;
  let created = 0;
  let quick = 0;
  let customized = 0;
  let avatars = 0;
  const fetches: ((answer: GamesList | string) => void)[] = [];
  /** Each game asked to be opened, and how to answer it. */
  const opens: { id: string; answer: (problem?: string) => void }[] = [];
  /** Each game asked to be cancelled, and how to answer it. */
  const cancels: { id: string; answer: (problem?: string) => void }[] = [];
  const screen = createGamesScreen(
    document.getElementById("games-template") as HTMLTemplateElement,
    { id: "id-1", nickname: "Ada_99" },
    {
      cancelGame: (id) =>
        new Promise((resolve) => cancels.push({ id, answer: resolve })),
      back: () => backed++,
      createGame: () => created++,
      quickGame: () => quick++,
      customize: () => customized++,
      avatars: () => avatars++,
      loadGames: () => new Promise((resolve) => fetches.push(resolve)),
      openGame: (id) =>
        new Promise((resolve) => opens.push({ id, answer: resolve })),
    },
    (sound) => sounds.push(sound),
    { now: () => NOW },
  );
  document.body.append(screen.element);
  const find = (selector: string) =>
    screen.element.querySelector<HTMLElement>(selector)!;
  const findAll = (selector: string) => [
    ...screen.element.querySelectorAll<HTMLElement>(selector),
  ];
  /** Each section: its tab and the rows' art and shape. */
  const sections = () =>
    findAll(".games-section").map((section) => ({
      tab: section.querySelector(".games-tab")!.className,
      label: section.querySelector(".games-tab-label")!.textContent,
      rows: [...section.querySelectorAll(".games-row")].map(
        (row) =>
          `${row.className.replace("games-row ", "")} ${(row.firstElementChild as HTMLElement).dataset.art}`,
      ),
    }));
  return {
    screen,
    sounds,
    fetches,
    opens,
    cancels,
    backed: () => backed,
    created: () => created,
    quick: () => quick,
    customized: () => customized,
    avatars: () => avatars,
    find,
    findAll,
    sections,
  };
}

// --- Where each game goes, and its rows' shapes and art -------------------

test("sectionOf: the player's turn first, then waiting on the opponent, then finished, whoever's turn it was", () => {
  equal(sectionOf(game()), 0);
  equal(sectionOf(game({ turn: 1 })), 1);
  equal(sectionOf(game({ you: 1 })), 1);
  equal(sectionOf(game({ you: 1, turn: 1 })), 0);
  equal(sectionOf(game({ complete: true })), 2);
  equal(sectionOf(game({ complete: true, turn: 1 })), 2);
});

test("sectionOf: a game won on the opponent's turn stays with the player's turn till they've opened it to see it end, whoever's turn it was - lost or won", () => {
  const won = (winner: number) =>
    game({ complete: true, outcome: "won", winner, turn: 1, notify: true });
  equal(sectionOf(won(1)), 0);
  equal(sectionOf(won(0)), 0);
  equal(sectionOf({ ...won(1), notify: false }), 2);
  deepEqual(
    listRows([won(1), { ...won(1), id: "g-2", notify: false }]).map((rows) =>
      rows.flatMap((row) => (row.kind === "game" ? [row.game.id] : [])),
    ),
    [["g-1"], [], ["g-2"]],
  );
});

test("listRows: a new player's list is Create Your First Game and Start a Game!", () => {
  deepEqual(listRows([]), [
    [{ kind: "first-game" }, { kind: "start-game" }],
    [],
    [],
  ]);
});

test("listRows: each game in its section - the player's turns the oldest first, the others the latest first, as they came - then Start a Game! and Customize Your Team after the player's turns", () => {
  // As the server sends them: the latest turn first.
  const waiting = game({ id: "waiting", turn: 1 });
  const mine = game({ id: "mine" });
  const done = game({ id: "done", complete: true });
  const olderMine = game({ id: "older-mine" });
  const olderWaiting = game({ id: "older-waiting", turn: 1 });
  const olderDone = game({ id: "older-done", complete: true });
  const oldestMine = game({ id: "oldest-mine" });
  const games = [
    waiting,
    mine,
    done,
    olderMine,
    olderWaiting,
    olderDone,
    oldestMine,
  ];
  const asSent = [...games];
  deepEqual(listRows(games), [
    [
      { kind: "game", game: oldestMine },
      { kind: "game", game: olderMine },
      { kind: "game", game: mine },
      { kind: "start-game" },
      { kind: "customize" },
    ],
    [
      { kind: "game", game: waiting },
      { kind: "game", game: olderWaiting },
    ],
    [
      { kind: "game", game: done },
      { kind: "game", game: olderDone },
    ],
  ]);
  deepEqual(games, asSent, "the games themselves left in their order");
  // No first-game row once there are games, even none of them the player's turn.
  deepEqual(listRows([waiting])[0], [
    { kind: "start-game" },
    { kind: "customize" },
  ]);
});

test("shapeOf: a row alone, or the top, middle and bottom of a section", () => {
  equal(shapeOf(0, 1), "single");
  deepEqual(
    [0, 1].map((i) => shapeOf(i, 2)),
    ["top", "bottom"],
  );
  deepEqual(
    [0, 1, 2, 3].map((i) => shapeOf(i, 4)),
    ["top", "mid", "mid", "bottom"],
  );
});

test("rowArt: by shape, whether it's the player's turn (NA- otherwise) and whether it's Start a Game! (NoGames), as setCellInfoType:playersTurn: picks", () => {
  const table = (shape: Shape, yourTurn: boolean) =>
    (["game", "start-game", "customize", "first-game"] as const).map((kind) =>
      rowArt(shape, yourTurn, kind),
    );
  deepEqual(table("single", true), [
    "TopBar",
    "TopBarNoGames",
    "TopBar",
    "TopBar",
  ]);
  deepEqual(table("single", false), [
    "NA-TopBar",
    "NA-TopBarNoGames",
    "NA-TopBar",
    "NA-TopBar",
  ]);
  deepEqual(table("top", true), [
    "TopListBar",
    "TopListBarNoGames",
    "TopListBar",
    "FirstGame",
  ]);
  // There's no NA-TopListBarNoGames: the single row's art stands in.
  deepEqual(table("top", false), [
    "NA-TopListBar",
    "NA-TopBarNoGames",
    "NA-TopListBar",
    "NA-TopListBar",
  ]);
  deepEqual(table("mid", true), [
    "MidBar",
    "MidBarNoGames",
    "MidBar",
    "MidBar",
  ]);
  deepEqual(table("mid", false), [
    "NA-MidBar",
    "NA-MidBarNoGames",
    "NA-MidBar",
    "NA-MidBar",
  ]);
  deepEqual(table("bottom", true), [
    "BotBar",
    "BotBarNoGames",
    "BotBar",
    "BotBar",
  ]);
  deepEqual(table("bottom", false), [
    "NA-BotBar",
    "NA-BotBarNoGames",
    "NA-BotBar",
    "NA-BotBar",
  ]);
});

// --- What a game's row says ----------------------------------------------

test("statusText: ready to attack on the player's turn, impatiently awaiting otherwise, a won game, a timed-out one and a declined invitation as the original says them to each side, and its words for an ending it doesn't know", () => {
  equal(statusText(game()), "ready to attack");
  equal(statusText(game({ turn: 1 })), "impatiently awaiting");
  const declined = { complete: true, outcome: "declined" } as const;
  equal(
    statusText(game({ ...declined, you: 1 })),
    "you declined to compete with",
  );
  equal(
    statusText(game({ ...declined, you: 0 })),
    "your invitation was declined by",
  );
  // Won: the winner defeated the opponent; the loser was defeated by them
  // - whoever's turn the game was left on.
  for (const turn of [0, 1]) {
    const won = { complete: true, outcome: "won", turn } as const;
    equal(statusText(game({ ...won, winner: 0 })), "you defeated");
    equal(statusText(game({ ...won, winner: 1 })), "you were defeated by");
    equal(statusText(game({ ...won, winner: 1, you: 1 })), "you defeated");
    equal(
      statusText(game({ ...won, winner: 0, you: 1 })),
      "you were defeated by",
    );
  }
  // Timed out: the one who let their turn run out (whose turn it was)
  // gave up against the other, who defeated them.
  for (const you of [0, 1]) {
    const lost = 1 - you;
    const timedOut = (winner: number) =>
      game({
        complete: true,
        outcome: "timed-out",
        winner,
        turn: 1 - winner,
        you,
      });
    equal(statusText(timedOut(you)), "you defeated");
    equal(statusText(timedOut(lost)), "you gave up against");
    // Timed out before anyone took a turn: no one won it.
    equal(
      statusText(
        game({
          complete: true,
          outcome: "timed-out",
          winner: null,
          turnCount: 0,
          you,
        }),
      ),
      "timed out with",
    );
  }
  equal(statusText(game({ complete: true })), "not sure what happened with");
});

test("statusText: a resigned game was given up by whoever resigned it and won by the other, as the original says; an invitation resigned before it was accepted, with no winner, was withdrawn", () => {
  const resigned = (you: number, winner: number | null) =>
    statusText(game({ complete: true, outcome: "resigned", winner, you }));
  for (const you of [0, 1]) {
    equal(resigned(you, you), "you defeated");
    equal(resigned(you, 1 - you), "you gave up against");
  }
  equal(resigned(0, null), "you withdrew your invitation to");
  equal(resigned(1, null), "invitation withdrawn by");
});

test("timeAgo: the original's words for how long ago, each count rounded, and the date past four weeks", () => {
  const ago = (seconds: number) => timeAgo(new Date(NOW - seconds * 1000), NOW);
  const expected: [number, string][] = [
    [-30, "Moments ago"],
    [0, "Moments ago"],
    [59.9, "Moments ago"],
    [60, "About a minute ago"],
    [95.9, "About a minute ago"],
    [96, "2 minutes ago"],
    [149, "2 minutes ago"],
    [150, "3 minutes ago"],
    [3599, "60 minutes ago"],
    [3600, "About an hour ago"],
    [5759, "About an hour ago"],
    [5760, "2 hours ago"],
    [9000, "3 hours ago"],
    [86399, "24 hours ago"],
    [86400, "A day ago"],
    [138239, "A day ago"],
    [138240, "2 days ago"],
    [216000, "3 days ago"],
    [2419199, "28 days ago"],
  ];
  for (const [seconds, words] of expected)
    equal(ago(seconds), words, String(seconds));
  const old = new Date(NOW - 2419200 * 1000);
  equal(
    timeAgo(old, NOW),
    new Intl.DateTimeFormat(undefined, { dateStyle: "short" }).format(old),
  );
});

test("lastMoveText: none yet before the first turn; when the last was, or when it finished", () => {
  equal(lastMoveText(game(), NOW), "Last move: none yet");
  const lastTurnAt = new Date(NOW - 7200 * 1000).toISOString();
  equal(lastMoveText(game({ lastTurnAt }), NOW), "Last move: 2 hours ago");
  equal(
    lastMoveText(game({ lastTurnAt, complete: true }), NOW),
    "Completed: 2 hours ago",
  );
  equal(lastMoveText(game({ complete: true }), NOW), "Last move: none yet");
});

test("createdText: the time of day within a day, the weekday within six, otherwise (or for a time ahead of now) the date", () => {
  const created = (seconds: number) => {
    const at = new Date(NOW - seconds * 1000);
    return [
      createdText(game({ createdAt: at.toISOString() }), NOW),
      at,
    ] as const;
  };
  const as = (at: Date, options: Intl.DateTimeFormatOptions) =>
    `Created: ${new Intl.DateTimeFormat(undefined, options).format(at)}`;
  for (const seconds of [1, 86399]) {
    const [text, at] = created(seconds);
    equal(text, as(at, { timeStyle: "short" }), String(seconds));
  }
  for (const seconds of [86400, 518399]) {
    const [text, at] = created(seconds);
    equal(text, as(at, { weekday: "long" }), String(seconds));
  }
  for (const seconds of [518400, 0, -60]) {
    const [text, at] = created(seconds);
    equal(text, as(at, { dateStyle: "short" }), String(seconds));
  }
});

// --- The screen ------------------------------------------------------------

test("createGamesScreen: is titled with the player's nickname, as the original's \"%@'s Games\"", () => {
  const { screen, find } = gamesScreen();
  equal(find(".navbar-title").textContent, "Ada_99's Games");
  screen.dispose!();
});

test("createGamesScreen: until the games come in, shows a new player's list: Create Your First Game over Start a Game!, under the Your turn tab", () => {
  const { screen, sections, find, findAll } = gamesScreen();
  deepEqual(sections(), [
    {
      tab: "games-tab",
      label: "Your turn",
      rows: ["top FirstGame", "bottom BotBarNoGames"],
    },
  ]);
  equal(find(".games-first-game").textContent, "Create Your First Game");
  equal(
    find(".games-start-game .games-cell-title").textContent,
    "Start a Game!",
  );
  deepEqual(
    findAll(".games-start-label").map((label) => label.textContent),
    ["Challenge Friends", "Create Game", "Invite Followers"],
  );
  equal(findAll(".games-divider").length, 2);
  equal(findAll(".games-start-icon").length, 3);
  screen.dispose!();
});

test("createGamesScreen: each time it comes up it fetches the games, and lays them out in their sections, each with its tab", async () => {
  const { screen, fetches, sections } = gamesScreen();
  equal(fetches.length, 0);
  screen.onShow!();
  equal(fetches.length, 1);
  fetches[0]!({
    games: [
      game({ id: "mine" }),
      game({ id: "waiting", turn: 1 }),
      game({ id: "waiting-2", turn: 1 }),
      game({ id: "waiting-3", turn: 1 }),
    ],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  deepEqual(sections(), [
    {
      tab: "games-tab",
      label: "Your turn",
      rows: ["top TopListBar", "mid MidBarNoGames", "bottom BotBar"],
    },
    {
      tab: "games-tab",
      label: "Waiting",
      rows: ["top NA-TopListBar", "mid NA-MidBar", "bottom NA-BotBar"],
    },
  ]);

  // Back on top later, it fetches them again; a section of one row has the
  // shorter tab, and an empty one isn't there.
  screen.onShow!();
  equal(fetches.length, 2);
  fetches[1]!({
    games: [game({ id: "done", complete: true })],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  deepEqual(sections(), [
    {
      tab: "games-tab",
      label: "Your turn",
      rows: ["top TopListBarNoGames", "bottom BotBar"],
    },
    {
      tab: "games-tab one-row",
      label: "Completed",
      rows: ["single NA-TopBar"],
    },
  ]);
  deepEqual(SECTION_LABELS, ["Your turn", "Waiting", "Completed"]);
  screen.dispose!();
});

test("createGamesScreen: a game's row shows both teams' symbols, VS, the opponent, how the game stands, its last move and when it was made", async () => {
  const { screen, fetches, find, findAll } = gamesScreen();
  screen.onShow!();
  fetches[0]!({
    games: [
      game({
        id: "g-7",
        you: 1,
        turn: 0,
        lastTurnAt: new Date(NOW - 90 * 1000).toISOString(),
        players: [
          {
            seat: 0,
            nickname: "Cyrano",
            team: "humans",
            color: "Cyan",
            avatar: null,
          },
          {
            seat: 1,
            nickname: "Ada_99",
            team: "dwarves",
            color: "Green",
            avatar: null,
          },
        ],
      }),
      game({ id: "g-8" }),
    ],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  const rows = findAll(".games-game");
  equal(rows.length, 2);
  // Ada's turn in g-8, so it's first; then g-7, waiting on Cyrano.
  deepEqual(
    rows.map((row) => row.dataset.game),
    ["g-8", "g-7"],
  );
  const [mine, waiting] = rows as [HTMLElement, HTMLElement];
  const text = (row: HTMLElement, selector: string) =>
    row.querySelector(selector)!.textContent;
  const src = (row: HTMLElement, selector: string) =>
    row.querySelector(selector)!.getAttribute("src");

  equal(text(mine, ".games-opponent"), "Bob-the-Brave");
  equal(text(mine, ".games-status"), "ready to attack");
  equal(text(mine, ".games-vs"), "VS");
  equal(text(mine, ".games-last-move"), "Last move: none yet");
  equal(
    text(mine, ".games-created"),
    `Created: ${new Intl.DateTimeFormat(undefined, { timeStyle: "short" }).format(new Date("2026-11-15T11:00:00.000Z"))}`,
  );
  equal(
    src(mine, ".games-symbol.local"),
    "HeroAcademySteam/data/UI/OR-Symbol-hd.png",
  );
  equal(src(mine, ".games-symbol.remote"), SYMBOLS.get("humans"));
  // Each opponent in their own pick for their seat: Bob, away, has none,
  // so the away side's first, Red; Cyrano, who made his game, is home, in
  // his home pick, Cyan.
  equal(
    tintOf(mine.querySelector(".games-opponent-avatar")!),
    "rgb(234, 50, 50)",
  );

  equal(text(waiting, ".games-opponent"), "Cyrano");
  equal(
    tintOf(waiting.querySelector(".games-opponent-avatar")!),
    "rgb(0, 225, 200)",
  );
  equal(text(waiting, ".games-status"), "impatiently awaiting");
  equal(text(waiting, ".games-last-move"), "Last move: About a minute ago");
  // A team civs.xml doesn't know has the unknown symbol too.
  equal(src(waiting, ".games-symbol.local"), UNKNOWN_SYMBOL);
  equal(
    src(waiting, ".games-symbol.remote"),
    "HeroAcademySteam/data/UI/HUM-Symbol-hd.png",
  );

  // The opponent's name is drawn first, everything else over it, VS last.
  deepEqual(
    [...mine.children].map((child) => child.className),
    [
      "games-cell-title games-opponent",
      "games-symbol local",
      "games-symbol remote",
      "games-opponent-avatar",
      "games-status",
      "games-last-move",
      "games-created",
      "games-vs",
    ],
  );
  equal(find(".games-customize").textContent, "Customize Your Team");
  ok(find(".games-customize .games-customize-picture"));
  screen.dispose!();
});

test("createGamesScreen: the player's avatar, in any tab, opens the avatars to pick from, with the press sound and no message", async () => {
  const { screen, sounds, fetches, avatars, find, findAll } = gamesScreen();
  screen.onShow!();
  fetches[0]!({
    games: [game({ id: "mine" }), game({ id: "waiting", turn: 1 })],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  const tabs = findAll(".games-avatar");
  equal(tabs.length, 2);
  tabs.forEach((avatar, i) => {
    avatar.click();
    equal(avatars(), i + 1);
  });
  deepEqual(sounds, Array(2).fill("sound/Generic_Push_Button.mp3"));
  ok(!find(".toast").classList.contains("visible"));
  screen.dispose!();
});

test("createGamesScreen: every tab shows the player's own avatar, and each game its opponent's; none picked is the one every player starts with", async () => {
  const { screen, fetches, findAll } = gamesScreen();
  const pictures = (selector: string) =>
    findAll(selector).map((box) => [
      box.style.getPropertyValue("--avatar"),
      box.style.getPropertyValue("--avatar-color"),
    ]);
  const drawn = (name: string) => [
    `url("HeroAcademySteam/data/UI/Avatars/${name}-hd.jpg")`,
    `url("HeroAcademySteam/data/UI/Avatars/${name}_Color-hd.png")`,
  ];
  const [ada, bob] = game().players;
  screen.onShow!();
  fetches[0]!({
    games: [
      game({ id: "a", players: [ada!, { ...bob!, avatar: "Spy_v1.jpg" }] }),
      game({ id: "b", turn: 1 }),
    ],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: "Necro_v1.jpg",
  });
  await settle();
  deepEqual(pictures(".games-avatar"), [drawn("Necro_v1"), drawn("Necro_v1")]);
  deepEqual(pictures(".games-opponent-avatar"), [
    drawn("Spy_v1"),
    drawn("Knight_v0"),
  ]);
  screen.dispose!();
});

test("createGamesScreen: the player's avatar in every tab wears their home pick - the home side's first with none; before PlayerColors.xml has loaded, no avatar is tinted", async () => {
  const { screen, fetches, findAll } = gamesScreen();
  const tabs = () => findAll(".games-avatar").map(tintOf);
  screen.onShow!();
  fetches[0]!({
    games: [game({ id: "mine" }), game({ id: "waiting", turn: 1 })],
    symbols: SYMBOLS,
    homeColor: "Cyan",
    avatar: null,
  });
  await settle();
  deepEqual(tabs(), ["rgb(0, 225, 200)", "rgb(0, 225, 200)"]);

  screen.onShow!();
  fetches[1]!({
    games: [game({ id: "mine" })],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  deepEqual(tabs(), ["rgb(45, 130, 200)"]);
  screen.dispose!();

  // No palettes yet: the list shown before the games come in.
  await loadPalettes("<PlayerColors><home/><away/></PlayerColors>");
  try {
    const before = gamesScreen();
    deepEqual(before.findAll(".games-avatar").map(tintOf), [""]);
    before.screen.onShow!();
    before.fetches[0]!({
      games: [game()],
      symbols: SYMBOLS,
      homeColor: "Cyan",
      avatar: null,
    });
    await settle();
    deepEqual(before.findAll(".games-avatar").map(tintOf), [""]);
    equal(tintOf(before.find(".games-opponent-avatar")), "");
    before.screen.dispose!();
  } finally {
    await loadPalettes(PALETTES);
  }
});

test("createGamesScreen: an opponent's name too long for its box shrinks to fit, down to 6 points, once the font is in", async () => {
  const { screen, fetches, findAll } = gamesScreen();
  // The name's box is 310 wide; its text, 20 a letter at full size. One
  // that nearly fills it, one a little too long, and one far too long.
  mock.method(
    HTMLElement.prototype,
    "getBoundingClientRect",
    function (this: HTMLElement) {
      const width = this.classList.contains("games-opponent")
        ? 310
        : (this.textContent?.length ?? 0) * 20;
      return { width } as DOMRect;
    },
  );
  screen.onShow!();
  fetches[0]!({
    games: ["W".repeat(80), "Bob_the_Brave_31", "Bob_the_Brave15"].map(
      (nickname, i) =>
        game({
          id: `g-${i}`,
          players: [
            {
              seat: 0,
              nickname: "Ada_99",
              team: "orcs",
              color: null,
              avatar: null,
            },
            { seat: 1, nickname, team: null, color: null, avatar: null },
          ],
        }),
    ),
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  deepEqual(fontLoads.at(-1), '44px "Blambot Heavy"');
  deepEqual(
    findAll(".games-opponent").map((name) =>
      name.style.getPropertyValue("--name-size"),
    ),
    ["", String((44 * 310) / 320), "12"],
  );
  screen.dispose!();
});

test("createGamesScreen: a fetch still going isn't asked for again", async () => {
  const { screen, fetches } = gamesScreen();
  screen.onShow!();
  screen.onShow!();
  equal(fetches.length, 1);
  fetches[0]!({ games: [], symbols: SYMBOLS, homeColor: null, avatar: null });
  await settle();
  screen.onShow!();
  equal(fetches.length, 2);
  screen.dispose!();
});

/** Each game row's opponent and its own team's symbol, in the list's order. */
const shownRows = (findAll: (selector: string) => HTMLElement[]) =>
  findAll(".games-game").map((row) => [
    row.querySelector(".games-opponent")!.textContent,
    row.querySelector(".games-symbol.local")!.getAttribute("src"),
  ]);

const ORCS = "HeroAcademySteam/data/UI/OR-Symbol-hd.png";
const HUMANS = "HeroAcademySteam/data/UI/HUM-Symbol-hd.png";

/** Ada_99's game (the Humans) with Cyrano (no team yet), her turn: newer than Bob's, so sent before it and shown after. */
const cyrano = (team = "humans") =>
  game({
    id: "g-2",
    players: [
      { seat: 0, nickname: "Ada_99", team, color: null, avatar: null },
      { seat: 1, nickname: "Cyrano", team: null, color: null, avatar: null },
    ],
  });

/** A games screen all the way on, showing Ada's game with Bob, fetched. */
async function gamesScreenUp() {
  mock.timers.enable({ apis: ["setInterval"] });
  const made = gamesScreen();
  made.screen.onShow();
  made.fetches[0]!({
    games: [game()],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  made.screen.onShown!();
  return made;
}

test("createGamesScreen: games it's shown (showGames) take the list's place at its next look for them - every 5s once it's all the way on (checkForPushNotification) - with no fetch, each team's symbol the one it last loaded; a look with none waiting leaves it be", async () => {
  const { screen, fetches, findAll } = await gamesScreenUp();
  screen.showGames([cyrano(), game()]);
  mock.timers.tick(TOLD_GAMES_TICK_MS - 1);
  deepEqual(shownRows(findAll), [["Bob-the-Brave", ORCS]]);
  mock.timers.tick(1);
  deepEqual(shownRows(findAll), [
    ["Bob-the-Brave", ORCS],
    ["Cyrano", HUMANS],
  ]);
  equal(fetches.length, 1);

  // Nothing waiting: the rows stay as they are.
  const [row] = findAll(".games-game");
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  equal(findAll(".games-game")[0], row);

  // Told twice before a look: the newest.
  screen.showGames([cyrano()]);
  screen.showGames([game()]);
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  deepEqual(shownRows(findAll), [["Bob-the-Brave", ORCS]]);
  equal(TOLD_GAMES_TICK_MS, 5000);
  screen.onHide();
  screen.dispose!();
});

test("createGamesScreen: a look straight after the list was scrolled is skipped (mWasScrolled), its games left for the next; a skipped look forgets the scroll, games waiting or not", async () => {
  const { screen, find, findAll } = await gamesScreenUp();
  const scroll = () => find(".games-list").dispatchEvent(new Event("scroll"));
  screen.showGames([cyrano(), game()]);
  scroll();
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  deepEqual(shownRows(findAll), [["Bob-the-Brave", ORCS]]);
  // Scrolled again before the next: that one's skipped too.
  scroll();
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  deepEqual(shownRows(findAll), [["Bob-the-Brave", ORCS]]);
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  deepEqual(shownRows(findAll), [
    ["Bob-the-Brave", ORCS],
    ["Cyrano", HUMANS],
  ]);

  // Scrolled with nothing waiting: the look after is skipped, and forgets it.
  scroll();
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  screen.showGames([game()]);
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  deepEqual(shownRows(findAll), [["Bob-the-Brave", ORCS]]);
  screen.onHide();
  screen.dispose!();
});

test("createGamesScreen: covered or leaving (onHide), it stops looking; all the way on again, it looks every 5s from then", async () => {
  const { screen, findAll } = await gamesScreenUp();
  mock.timers.tick(2000);
  screen.showGames([cyrano(), game()]);
  screen.onHide();
  mock.timers.tick(TOLD_GAMES_TICK_MS * 3);
  deepEqual(shownRows(findAll), [["Bob-the-Brave", ORCS]]);
  screen.onShown!();
  mock.timers.tick(TOLD_GAMES_TICK_MS - 1);
  deepEqual(shownRows(findAll), [["Bob-the-Brave", ORCS]]);
  mock.timers.tick(1);
  deepEqual(shownRows(findAll), [
    ["Bob-the-Brave", ORCS],
    ["Cyrano", HUMANS],
  ]);
  screen.onHide();
  screen.dispose!();
});

test("createGamesScreen: games it's shown while a fetch is out are as new as the fetch's, or newer - so the fetch brings only its symbols, and shows them then; the next fetch's games count again, over any told before it", async () => {
  mock.timers.enable({ apis: ["setInterval"] });
  const { screen, fetches, findAll } = gamesScreen();
  screen.onShow();
  screen.showGames([cyrano("orcs"), game()]);
  // Not yet: a new player's list.
  deepEqual(shownRows(findAll), []);
  fetches[0]!({
    games: [game()],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  deepEqual(shownRows(findAll), [
    ["Bob-the-Brave", ORCS],
    ["Cyrano", ORCS],
  ]);
  // They aren't still waiting.
  screen.onShown!();
  const [row] = findAll(".games-game");
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  equal(findAll(".games-game")[0], row);
  screen.onHide();

  // Told before the next fetch went out: the fetch's games are newer.
  screen.showGames([cyrano("orcs"), game()]);
  screen.onShow();
  fetches[1]!({
    games: [game()],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  deepEqual(shownRows(findAll), [["Bob-the-Brave", ORCS]]);
  screen.onShown!();
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  deepEqual(shownRows(findAll), [["Bob-the-Brave", ORCS]]);
  screen.onHide();
  screen.dispose!();
});

test("createGamesScreen: games it's shown while a fetch is out, and shown at a look before the fetch is in, stay - with the fetch's symbols", async () => {
  mock.timers.enable({ apis: ["setInterval"] });
  const { screen, fetches, findAll } = gamesScreen();
  screen.onShow();
  screen.onShown!();
  screen.showGames([cyrano(), game()]);
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  deepEqual(shownRows(findAll), [
    ["Bob-the-Brave", UNKNOWN_SYMBOL],
    ["Cyrano", UNKNOWN_SYMBOL],
  ]);
  fetches[0]!({
    games: [game()],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  deepEqual(shownRows(findAll), [
    ["Bob-the-Brave", ORCS],
    ["Cyrano", HUMANS],
  ]);
  screen.onHide();
  screen.dispose!();
});

test("createGamesScreen: games it's shown are still shown at the next look when the fetch fails", async () => {
  const { screen, fetches, findAll } = await gamesScreenUp();
  screen.onHide();
  screen.onShow();
  screen.showGames([cyrano(), game()]);
  fetches[1]!(FAILED_TO_RETRIEVE);
  await settle();
  deepEqual(shownRows(findAll), [["Bob-the-Brave", ORCS]]);
  screen.onShown!();
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  deepEqual(shownRows(findAll), [
    ["Bob-the-Brave", ORCS],
    ["Cyrano", HUMANS],
  ]);
  screen.onHide();
  screen.dispose!();
});

test("createGamesScreen: games that couldn't be fetched say why, and leave the list as it was", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, fetches, find, sections } = gamesScreen();
  const before = sections();
  screen.onShow!();
  fetches[0]!(FAILED_TO_RETRIEVE);
  // Its answer, then the toast.
  await Promise.resolve();
  await Promise.resolve();
  equal(
    find(".toast").textContent,
    "Failed to retrieve games. Please try again later.",
  );
  ok(find(".toast").classList.contains("visible"));
  deepEqual(sections(), before);
  screen.dispose!();
});

test("stillWaitingText, failedToQueueText: the original's alerts, out of its own string table", async () => {
  const table = "HeroAcademySteam/itactics/en.lproj/Localizable.strings";
  const restore = mockFetch({
    [table]: {
      body: readFileSync(
        decodeURIComponent(new URL(table, ROOT).pathname),
        "utf8",
      ),
    },
  });
  await loadStrings(table);
  restore();
  equal(stillWaitingText(), "You are already waiting for a random opponent.");
  equal(
    failedToQueueText(),
    "Failed to queue you for matchmaking.  Please try again later.",
  );
});

test("createGamesScreen: an answer that comes after the screen is gone is let go", async () => {
  const { screen, fetches, find, sections } = gamesScreen();
  const before = sections();
  screen.onShow!();
  screen.dispose!();
  fetches[0]!("Not logged in.");
  await settle();
  equal(find(".toast").textContent, "");
  screen.onShow!();
  fetches[1]!({
    games: [game()],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  deepEqual(sections(), before);
});

test("createGamesScreen: Back goes back, with the back sound", () => {
  const { screen, sounds, backed, find } = gamesScreen();
  find(".navbar-back").click();
  equal(backed(), 1);
  deepEqual(sounds, ["sound/UI_Front_End_Back_Option.mp3"]);
  screen.dispose!();
});

test("createGamesScreen: the header's and the list's other buttons say they aren't built yet, each with the press sound", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, sounds, backed, created, fetches, find } = gamesScreen();
  screen.onShow!();
  fetches[0]!({
    games: [game()],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await Promise.resolve();
  await Promise.resolve();
  const expected = [
    [".navbar-news", "News isn't built yet."],
    [
      ".games-start-button.facebook",
      "Challenging Facebook friends isn't built yet.",
    ],
    [
      ".games-start-button.twitter",
      "Inviting Twitter followers isn't built yet.",
    ],
  ];
  for (const [selector, message] of expected) {
    find(selector).click();
    equal(find(".toast").textContent, message, selector);
    equal(find(".toast").classList.contains("visible"), true);
  }
  deepEqual(
    sounds,
    Array(expected.length).fill("sound/Generic_Push_Button.mp3"),
  );
  // A press on the list that isn't on a button does nothing - nor goes
  // wrong.
  const errors: unknown[] = [];
  const onError = (event: ErrorEvent) => errors.push(event.error);
  window.addEventListener("error", onError);
  find(".games-start-game .games-cell-title").click();
  find(".games-list").click();
  window.removeEventListener("error", onError);
  deepEqual(errors, []);
  equal(sounds.length, expected.length);
  equal(backed(), 0);
  equal(created(), 0);
  deepEqual(
    [...NOT_BUILT.values()],
    expected.map(([, message]) => message),
  );
  screen.dispose!();
});

test("createGamesScreen: a game's row opens that game, with no sound of its own (loadGameButtonPressed), one at a time; what stops it is said", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, sounds, fetches, opens, find, findAll } = gamesScreen();
  screen.onShow!();
  fetches[0]!({
    games: [game({ id: "g-2" }), game({ id: "g-1" })],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await Promise.resolve();
  await Promise.resolve();
  const [first, second] = findAll(".games-game") as [HTMLElement, HTMLElement];
  first.querySelector<HTMLElement>(".games-status")!.click();
  deepEqual(
    opens.map((open) => open.id),
    ["g-1"],
  );
  deepEqual(sounds, []);
  // While it's opening, another press opens nothing more.
  second.click();
  equal(opens.length, 1);
  opens[0]!.answer();
  await Promise.resolve();
  await Promise.resolve();
  equal(find(".toast").textContent, "");

  second.click();
  deepEqual(
    opens.map((open) => open.id),
    ["g-1", "g-2"],
  );
  opens[1]!.answer("Failed to load game. Please try again later.");
  await Promise.resolve();
  await Promise.resolve();
  equal(
    find(".toast").textContent,
    "Failed to load game. Please try again later.",
  );
  deepEqual(sounds, []);
  screen.dispose!();
});

test("createGamesScreen: what stops a game opening, said after the screen is gone, isn't", async () => {
  const { screen, fetches, opens, find } = gamesScreen();
  screen.onShow!();
  fetches[0]!({
    games: [game()],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  find(".games-game").click();
  screen.dispose!();
  opens[0]!.answer("Failed to load game. Please try again later.");
  await settle();
  equal(find(".toast").textContent, "");
});

test("openRoute, opponentIn: a game still waiting for a random opponent has none, and opens nowhere: the original's words for waiting already", () => {
  const players = [
    { seat: 0, nickname: "Ada_99", team: "orcs", color: null, avatar: null },
  ];
  const waiting = game({ method: "matchmade", turn: 1, players });
  equal(opponentIn(waiting), undefined);
  equal(
    openRoute({ game: waiting, tiles: { rack: ["axe"], deck: [] } }),
    stillWaitingText(),
  );
  equal(opponentIn(game())!.nickname, "Bob-the-Brave");
  equal(opponentIn(game({ you: 1 }))!.nickname, "Ada_99");
});

/** Ada's game `id`, Bob invited to it and yet to accept. */
const invitedGame = (id: string, overrides: Partial<OnlineGame> = {}) => {
  const [ada, bob] = game().players;
  return game({
    id,
    turn: 1,
    turnCount: 0,
    lastTurnAt: null,
    players: [ada!, { ...bob!, team: null }],
    ...overrides,
  });
};

test("isWaiting, openRoute: the player who sent an invitation has no board to see until it's accepted, or it's over; the one invited is to answer it", () => {
  const tiles = { rack: ["axe"], deck: [] };
  const invited = invitedGame("g-3");
  ok(isWaiting(invited));
  equal(openRoute({ game: invited, tiles }), FAILED_TO_LOAD_GAME);
  const board = { screen: "game", id: "g-3" };
  for (const outcome of ["declined", "resigned", "timed-out"] as const) {
    const over = invitedGame("g-3", { complete: true, outcome });
    ok(!isWaiting(over));
    deepEqual(openRoute({ game: over, tiles }), board);
  }
  ok(!isWaiting(game({ id: "g-3" })));
  deepEqual(openRoute({ game: game({ id: "g-3" }), tiles }), board);
  ok(!isWaiting({ ...invited, you: 1 }));
});

test("createGamesScreen: each game waiting for a random opponent has its row under Waiting - no name, team or colour of anyone's - till the opponent's found", async () => {
  mock.timers.enable({ apis: ["setInterval"] });
  const { screen, fetches, find, findAll } = gamesScreen();
  const players = [
    { seat: 0, nickname: "Ada_99", team: "orcs", color: null, avatar: null },
  ];
  const waiting = (id: string) =>
    game({ id, method: "matchmade", turn: 1, players });
  screen.onShow!();
  screen.onShown!();
  fetches[0]!({
    games: [waiting("g-1"), waiting("g-2")],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  const section = findAll(".games-section")[1]!;
  equal(section.querySelector(".games-tab-label")!.textContent, "Waiting");
  const rows = [...section.querySelectorAll<HTMLElement>(".games-game")];
  deepEqual(
    rows.map((row) => row.dataset.game),
    ["g-1", "g-2"],
  );
  for (const row of rows) {
    const text = (selector: string) => row.querySelector(selector)!.textContent;
    const src = (selector: string) =>
      row.querySelector(selector)!.getAttribute("src");
    equal(text(".games-status"), "impatiently awaiting");
    equal(text(".games-opponent"), "Random Opponent");
    equal(text(".games-last-move"), "Last move: none yet");
    equal(src(".games-symbol.local"), SYMBOLS.get("orcs"));
    equal(src(".games-symbol.remote"), UNKNOWN_SYMBOL);
    const avatar = row.querySelector(".games-opponent-avatar.unknown")!;
    equal(tintOf(avatar), "");
  }
  // Bob turns up for the second.
  const bob = {
    seat: 1,
    nickname: "Bob-the-Brave",
    team: "humans",
    color: null,
    avatar: null,
  };
  const matched = { ...waiting("g-2"), players: [...players, bob] };
  screen.showGames([matched, waiting("g-1")]);
  mock.timers.tick(TOLD_GAMES_TICK_MS);
  deepEqual(
    findAll(".games-opponent").map((name) => name.textContent),
    ["Bob-the-Brave", "Random Opponent"],
  );
  equal(tintOf(find(".games-opponent-avatar")), "rgb(234, 50, 50)");
  screen.onHide!();
  screen.dispose!();
});

/** Ada's game `id`, still waiting for a random opponent. */
const waitingGame = (id: string) =>
  game({
    id,
    method: "matchmade",
    turn: 1,
    players: game().players.slice(0, 1),
  });

test("createGamesScreen: tapping a game waiting for a random opponent asks whether to cancel it, opening nothing; Keep Waiting leaves it, Cancel Game cancels that one and fetches the games without it", async () => {
  const { screen, sounds, fetches, opens, cancels, find, findAll } =
    gamesScreen();
  const asking = () => find(".games-cancel").classList.contains("visible");
  screen.onShow();
  fetches[0]!({
    games: [waitingGame("g-1"), waitingGame("g-2")],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  ok(!asking());
  findAll(".games-game")[0]!.click();
  ok(asking());
  // This page's string table has no entries for them, or others' (above).
  match(
    find(".games-cancel-text").textContent!,
    /Stop looking for an opponent/,
  );
  match(find(".games-cancel-game").textContent!, /Cancel Game/);
  match(find(".games-cancel-keep").textContent!, /Keep Waiting/);
  deepEqual(sounds, []);
  find(".games-cancel-keep").click();
  ok(!asking());
  equal(cancels.length, 0);

  findAll(".games-game")[1]!.click();
  find(".games-cancel-game").click();
  ok(!asking());
  deepEqual(
    cancels.map(({ id }) => id),
    ["g-2"],
  );
  equal(opens.length, 0);
  deepEqual(sounds, Array(2).fill("sound/Generic_Push_Button.mp3"));
  equal(fetches.length, 1);
  cancels[0]!.answer();
  await settle();
  equal(fetches.length, 2);
  fetches[1]!({
    games: [waitingGame("g-1")],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  deepEqual(
    findAll(".games-game").map((row) => row.dataset.game),
    ["g-1"],
  );
  equal(find(".toast").textContent, "");
  screen.dispose!();
});

test("createGamesScreen: tapping an invitation not accepted yet asks whether to withdraw it, with the same Cancel Game and Keep Waiting, and opens nothing; accepted, answered or yours to answer, it opens", async () => {
  const { screen, fetches, opens, cancels, find, findAll } = gamesScreen();
  const asking = () => find(".games-cancel").classList.contains("visible");
  screen.onShow();
  fetches[0]!({
    games: [
      invitedGame("g-1"),
      waitingGame("g-2"),
      game({ id: "g-3" }),
      invitedGame("g-4", { complete: true, outcome: "declined" }),
      invitedGame("g-5", { you: 1 }),
    ],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  const tap = (id: string) =>
    findAll(".games-game")
      .find((row) => row.dataset.game === id)!
      .click();
  // Bob hasn't picked a team yet.
  equal(
    find('[data-game="g-1"] .games-symbol.remote').getAttribute("src"),
    UNKNOWN_SYMBOL,
  );
  tap("g-1");
  ok(asking());
  match(find(".games-cancel-text").textContent!, /Withdraw your invitation/);
  match(find(".games-cancel-game").textContent!, /Cancel Game/);
  match(find(".games-cancel-keep").textContent!, /Keep Waiting/);
  find(".games-cancel-keep").click();
  ok(!asking());
  equal(cancels.length, 0);
  // The random one's own words, still.
  tap("g-2");
  match(find(".games-cancel-text").textContent!, /Stop looking for/);
  find(".games-cancel-keep").click();

  tap("g-1");
  find(".games-cancel-game").click();
  deepEqual(
    cancels.map(({ id }) => id),
    ["g-1"],
  );
  cancels[0]!.answer();
  await settle();
  equal(fetches.length, 2, "fetched again, withdrawn");
  equal(opens.length, 0);

  for (const id of ["g-3", "g-4", "g-5"]) {
    tap(id);
    ok(!asking(), id);
    equal(opens.at(-1)!.id, id);
    opens.at(-1)!.answer();
    await settle();
  }
  screen.dispose!();
});

test("createGamesScreen: a game that can't be cancelled says why, and stays; nothing's said or fetched once the screen's gone", async () => {
  const { screen, fetches, cancels, find, findAll } = gamesScreen();
  screen.onShow();
  fetches[0]!({
    games: [waitingGame("g-1")],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  const cancel = () => {
    find(".games-game").click();
    find(".games-cancel-game").click();
  };
  cancel();
  cancels[0]!.answer("Too late.");
  await settle();
  equal(find(".toast").textContent, "Too late.");
  equal(findAll(".games-game").length, 1);
  equal(fetches.length, 1);

  cancel();
  screen.dispose!();
  cancels[1]!.answer();
  await settle();
  equal(fetches.length, 1);
});

test("createGamesScreen: the cancel panel's message shrinks to fit its box once the font is in, down to 16 points; leaving the screen puts the panel away", async () => {
  let letter = 20;
  mock.method(
    HTMLElement.prototype,
    "getBoundingClientRect",
    function (this: HTMLElement) {
      const width = this.classList.contains("games-cancel-message")
        ? 290
        : (this.textContent?.length ?? 0) * letter;
      return { width } as DOMRect;
    },
  );
  const { screen, fetches, find } = gamesScreen();
  screen.onShow();
  fetches[0]!({
    games: [waitingGame("g-1")],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  const size = async () => {
    find(".games-game").click();
    await settle();
    return find(".games-cancel-message").style.getPropertyValue(
      "--message-size",
    );
  };
  const shrunk = await size();
  const { length } = find(".games-cancel-text").textContent!;
  equal(shrunk, String(72 * (290 / (length * 20))));
  equal(fontLoads.at(-1), '72px "Blambot Heavy"');
  letter = 200;
  equal(await size(), "32");
  screen.onHide();
  ok(!find(".games-cancel").classList.contains("visible"));
  screen.dispose!();
});

test("openRoute: a game still going goes to its board - to play on the player's turn, to look at on the opponent's - once they've a team, as does a finished one, however it ended; an invitation they haven't answered, to the team picker", () => {
  const tiles = { rack: ["axe"], deck: [] };
  for (const turn of [0, 1]) {
    deepEqual(openRoute({ game: game({ id: "g-5", turn }), tiles }), {
      screen: "game",
      id: "g-5",
    });
  }
  // Invited, on their turn or not: answering it comes first.
  for (const turn of [0, 1]) {
    deepEqual(
      openRoute({ game: game({ id: "g-6", you: 1, turn }), tiles: null }),
      { screen: "invitation", id: "g-6" },
    );
  }
  // Over: its board, however it ended, for whoever's asking - with no team
  // too, for an invitation declined, withdrawn, or left till it timed out.
  for (const outcome of ["won", "timed-out", "resigned", "declined"] as const) {
    for (const you of [0, 1]) {
      for (const tilesNow of [tiles, null]) {
        deepEqual(
          openRoute({
            game: game({ id: "g-7", you, complete: true, outcome }),
            tiles: tilesNow,
          }),
          { screen: "game", id: "g-7" },
        );
      }
    }
  }
  equal(FAILED_TO_LOAD_GAME, "Failed to load game. Please try again later.");
});

test("matchEnding: a game won, timed out or resigned is the player's victory if they're its winner, their defeat if not; one no one won - an invitation withdrawn too, for either player - has no ending, nor has one still going", () => {
  for (const you of [0, 1]) {
    for (const outcome of ["won", "timed-out", "resigned"] as const) {
      const over = (winner: number) =>
        matchEnding(game({ you, complete: true, outcome, winner }));
      equal(over(you), "victory");
      equal(over(1 - you), "defeat");
    }
    for (const outcome of ["timed-out", "declined", "resigned"] as const) {
      const over = { you, complete: true, outcome, winner: null };
      equal(matchEnding(game(over)), null);
    }
  }
  equal(matchEnding(game({})), null);
});

test('createGamesScreen: the header\'s Create Game, "Create Your First Game" and "Start a Game!"\'s Create Game all open Create Game, with the press sound', () => {
  const { screen, sounds, created, find } = gamesScreen();
  for (const [i, selector] of [
    ".games-create",
    ".games-first-game .games-cell-title",
    ".games-start-button.create",
  ].entries()) {
    find(selector).click();
    equal(created(), i + 1, selector);
  }
  equal(find(".toast").textContent, "");
  deepEqual(sounds, Array(3).fill("sound/Generic_Push_Button.mp3"));
  screen.dispose!();
});

test("createGamesScreen: with 100 games going on the list - either side's turn, or waiting for a random opponent - Create Game and Quick Game say there are too many in their place, in the original's words out of its string table, with the press sound; finished ones don't count", async () => {
  // The game's own table, read off the disk, so its key is seen to be
  // there.
  const table = "HeroAcademySteam/itactics/en.lproj/Localizable.strings";
  const restore = mockFetch({
    [table]: {
      body: readFileSync(
        decodeURIComponent(new URL(table, ROOT).pathname),
        "utf8",
      ),
    },
  });
  await loadStrings(table);
  restore();
  const { screen, sounds, created, quick, fetches, find } = gamesScreen();
  const games = (going: number) => [
    ...Array.from({ length: going }, (_, i) =>
      game({
        id: `going-${i}`,
        turn: i % 2,
        players: game().players.slice(0, i === 1 ? 1 : 2),
      }),
    ),
    game({ id: "over", complete: true, outcome: "won", winner: 0 }),
  ];
  screen.onShow!();
  fetches[0]!({
    games: games(99),
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  find(".games-create").click();
  equal(created(), 1);
  equal(quick(), 0);
  find(".games-quick").click();
  equal(created(), 1);
  equal(quick(), 1);
  equal(find(".toast").textContent, "");

  screen.onShow!();
  fetches[1]!({
    games: games(100),
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  for (const selector of [
    ".games-create",
    ".games-start-button.create",
    ".games-quick",
  ]) {
    find(selector).click();
    equal(created(), 1, selector);
    equal(quick(), 1, selector);
    equal(
      find(".toast").textContent,
      "You may only have 100 active games at a time.  Finish off some of your opponents first!",
      selector,
    );
    ok(find(".toast").classList.contains("visible"), selector);
  }
  deepEqual(sounds, Array(5).fill("sound/Generic_Push_Button.mp3"));
  screen.dispose!();
});

test("createGamesScreen: Customize Your Team opens Customize (the original's StoreViewController), with the press sound - however many games are going, as it starts none", async () => {
  const { screen, sounds, created, customized, fetches, find } = gamesScreen();
  screen.onShow!();
  fetches[0]!({
    games: Array.from({ length: 100 }, (_, i) => game({ id: `going-${i}` })),
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  find(".games-customize").click();
  equal(customized(), 1);
  find(".games-customize-picture").click();
  equal(customized(), 2);
  equal(created(), 0);
  equal(find(".toast").textContent, "");
  deepEqual(sounds, Array(2).fill("sound/Generic_Push_Button.mp3"));
  screen.dispose!();
});

test("createGamesScreen: dispose stops a toast's pending fade", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, find } = gamesScreen();
  find('[data-action="news"]').click();
  screen.dispose!();
  mock.timers.runAll();
  equal(find(".toast").classList.contains("visible"), true);
});

test("createGamesScreen: how long ago things were is reckoned from the clock, by default", async () => {
  setBody(TEMPLATE);
  const fetches: ((answer: GamesList | string) => void)[] = [];
  const screen = createGamesScreen(
    document.getElementById("games-template") as HTMLTemplateElement,
    { id: "id-1", nickname: "Ada_99" },
    {
      back: () => {},
      createGame: () => {},
      quickGame: () => {},
      customize: () => {},
      avatars: () => {},
      loadGames: () => new Promise((resolve) => fetches.push(resolve)),
      openGame: async () => undefined,
      cancelGame: async () => undefined,
    },
    () => {},
  );
  screen.onShow!();
  fetches[0]!({
    games: [game({ lastTurnAt: new Date(Date.now() - 5000).toISOString() })],
    symbols: SYMBOLS,
    homeColor: null,
    avatar: null,
  });
  await settle();
  equal(
    screen.element.querySelector(".games-last-move")!.textContent,
    "Last move: Moments ago",
  );
  screen.dispose!();
});
