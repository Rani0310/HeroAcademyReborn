// The signed-in player's games: the original's GamesViewController, which
// is where Play leads once they're signed in - the header with
// "<nickname>'s Games" and its four buttons, the side rails, the background,
// and the games list (index.html's #games-template and .games-* styles).
// Create Game opens Create Game (create-game.ts).
//
// Each time the screen comes up it fetches the player's games, as the
// original's viewWillAppear: does (getGamesFromServer, behind "Retrieving
// Games"), and lays them out as its GamesViewModel does (refresh:): the
// games whose turn it is the player's, then the ones waiting on their
// opponent, then the finished ones, each section with its tab. The rows are
// drawn as GameListCellContentView's drawRect: draws them. Games that
// change while it's up are shown at its next look for them, every
// TOLD_GAMES_TICK_MS - not one straight after the list was scrolled.
import { MAX_ACTIVE_GAMES } from "@heroacademy/rules";
import type { Player } from "./account.js";
import type { OnlineGame, OpenedGame } from "./online.js";
import { showAvatar } from "./avatars.js";
import { seatColor } from "./player-colors.js";
import type { Route } from "./routes.js";
import type { Screen } from "./screen-stack.js";
import { lookupString } from "./strings.js";
import { toaster } from "./toast.js";

const SOUNDS = {
  back: "sound/UI_Front_End_Back_Option.mp3",
  press: "sound/Generic_Push_Button.mp3",
};

/** What the buttons with nothing behind them yet say. */
export const NOT_BUILT = new Map([
  ["news", "News isn't built yet."],
  ["challenge-friends", "Challenging Facebook friends isn't built yet."],
  ["invite-followers", "Inviting Twitter followers isn't built yet."],
]);

/** The original's failedToFetchGame alert: the game couldn't be fetched. */
export const FAILED_TO_LOAD_GAME =
  "Failed to load game. Please try again later.";

/** The other player in `game`, or undefined while it's waiting for a random one. */
export function opponentIn(
  game: OnlineGame,
): OnlineGame["players"][number] | undefined {
  return game.players.find((player) => player.seat !== game.you);
}

/**
 * Whether the player's still waiting for someone to play `game` with: a
 * random opponent, or the one they've invited to accept (with no team till
 * they do). It's no board to see yet, only the waiting to stop.
 */
export function isWaiting(game: OnlineGame): boolean {
  return !game.complete && (opponentIn(game)?.team ?? null) === null;
}

/**
 * Where an opened game goes, as the original's gotoGame sends it: an
 * invitation the player hasn't answered (no team picked yet) to the team
 * picker to accept it (gotoAcceptScreen), and a game still going to its
 * board - to play on their turn, to look at on the opponent's - as is a
 * finished one, however it ended: its last turn played back, if it had
 * one, and then its ending (matchEnding). Or what stops it: one still
 * waiting for an opponent (isWaiting), random or invited, whose row asks
 * whether to cancel it instead. An invitation has no words of its own for
 * it, as only its address leads here.
 */
export function openRoute({
  game,
  tiles,
}: Pick<OpenedGame, "game" | "tiles">): Route | string {
  if (opponentIn(game) === undefined) return stillWaitingText();
  if (isWaiting(game)) return FAILED_TO_LOAD_GAME;
  if (tiles === null && !game.complete) {
    return { screen: "invitation", id: game.id };
  }
  return { screen: "game", id: game.id };
}

/**
 * How `game` ended for the player asking - won or lost, as the original
 * reads it off the server's game (0x459db0: its end reason for the local
 * player, 2 for "you defeated") - or null for a game no one won: one
 * declined, or withdrawn before its invitation was accepted, or timed out
 * before anyone took a turn. One timed out after was lost by whoever let
 * their turn go, and one resigned by whoever resigned it.
 */
export function matchEnding(game: OnlineGame): "victory" | "defeat" | null {
  if (game.winner === null) return null;
  return game.winner === game.you ? "victory" : "defeat";
}

/**
 * How often a games screen all the way on looks for games told to it
 * (showGames), and shows them: the original's checkForPushNotification, on
 * the repeating 5-second timer viewDidAppear: starts (0x2995d8) and
 * viewDidDisappear: stops, which skips a look if the list was scrolled
 * since the last (mWasScrolled; re/README.md "Pushes").
 */
export const TOLD_GAMES_TICK_MS = 5_000;

/** The original's failedToGetGames alert: the games couldn't be fetched. */
export const FAILED_TO_RETRIEVE =
  "Failed to retrieve games. Please try again later.";

/** The string table's key for the original's "Too Many Games" alert (iOS 0x2627bc). */
export const TOO_MANY_GAMES_KEY =
  "You may only have %d active games at a time.  Finish off some of your opponents first!";

/**
 * What the player's told with the most games going already (rules'
 * MAX_ACTIVE_GAMES): the original's alert, out of the string table so it
 * follows the game's language, the cap in its %d. Both the games list's
 * own check and the server's too-many-games refusal (online.ts) say it.
 */
export function tooManyGamesText(): string {
  return lookupString(TOO_MANY_GAMES_KEY).replace(
    "%d",
    String(MAX_ACTIVE_GAMES),
  );
}

/**
 * The string table's key for an invitation refused because the opponent
 * has the most games going: the user's rule and words (2026-12-17), added
 * to the game's table, as the original had none.
 */
export const OPPONENT_TOO_MANY_GAMES_KEY =
  "%@ is fighting on too many fronts!  Wait for them to finish off a few opponents first.";

/**
 * What the player's told when the player called `opponent` has the most
 * games going already (the server's opponent-too-many-games refusal,
 * online.ts): out of the string table, so it follows the game's
 * language, their name in its %@.
 */
export function opponentTooManyGamesText(opponent: string): string {
  return lookupString(OPPONENT_TOO_MANY_GAMES_KEY).replace("%@", opponent);
}

/**
 * What stops a game that's still waiting for a random opponent being
 * opened (openRoute): the original's words for asking for one again while
 * waiting (matchmakeAlreadyQueued, iOS 0x2be588), which a player can do
 * here. Out of the string table, as tooManyGamesText is.
 */
export function stillWaitingText(): string {
  return lookupString("You are already waiting for a random opponent.");
}

/**
 * What the player's told when someone joined a game, or accepted its
 * invitation, just before they could cancel it (the server's not-waiting refusal, online.ts): words of our
 * own, added to the game's string table, as the original couldn't cancel.
 */
export function opponentJoinedText(): string {
  return lookupString("Too late to cancel: an opponent has already joined!");
}

/** The original's matchmakeFailed alert (0x2be71c): the server couldn't be asked for an opponent. */
export function failedToQueueText(): string {
  return lookupString(
    "Failed to queue you for matchmaking.  Please try again later.",
  );
}

/** The original's words for a Resign that didn't go through (Steam 0x47f248). */
export function failedToResignText(): string {
  return lookupString("Failed to resign.\nPlease try again later.");
}

/** A team symbol for a player with no team yet, or one civs.xml doesn't know. */
export const UNKNOWN_SYMBOL = "HeroAcademySteam/data/UI/Unknown-Symbol-hd.png";

/** Each section's tab label, in the list's order (GamesListTableView reloadData). */
export const SECTION_LABELS = ["Your turn", "Waiting", "Completed"];

/**
 * A row of the list: one of the player's games, or one of the original's
 * rows that aren't (its GameCellInfo types 4, 3 and 2): "Create Your First
 * Game", "Start a Game!" and "Customize Your Team".
 */
export type Row =
  | { kind: "game"; game: OnlineGame }
  | { kind: "first-game" }
  | { kind: "start-game" }
  | { kind: "customize" };

/**
 * Which section `game` goes in: 0 for the player's turn, 1 for waiting on
 * the opponent, 2 for finished. A game won on the opponent's turn, or
 * that the opponent resigned, stays with the player's turn until they've
 * opened it to see it end (its notify): the user's call (2026-12-22), so
 * the loser doesn't miss how they lost, or the Rematch after.
 */
export function sectionOf(game: OnlineGame): number {
  if (game.notify) return 0;
  if (game.complete) return 2;
  return game.turn === game.you ? 0 : 1;
}

/**
 * The games in the player's turn section (sectionOf), the one left longest
 * first: `games` come from the server the latest turn first, so in reverse.
 * The user's rule (2026-12-30), for the list and Next Game alike: an older
 * game stays ahead of the ones just played, rather than getting lost
 * below them.
 */
export function yourTurnGames(games: OnlineGame[]): OnlineGame[] {
  return games.filter((game) => sectionOf(game) === 0).reverse();
}

/**
 * The list's three sections, as GamesViewModel's refresh: fills them: the
 * games on the player's turn the oldest first (yourTurnGames), the others
 * in the order they came (the server's: the latest turn first), then in
 * the first section "Create Your First Game" for a
 * player with no games, "Start a Game!" always, and "Customize Your Team"
 * for a player with games. (The original also counts a player as new until
 * they've played a game at all, which nothing keeps yet; and adds ads,
 * which this doesn't.)
 */
export function listRows(games: OnlineGame[]): Row[][] {
  const row = (game: OnlineGame): Row => ({ kind: "game", game });
  const inSection = (section: number) =>
    games.filter((game) => sectionOf(game) === section).map(row);
  const sections = [yourTurnGames(games).map(row), inSection(1), inSection(2)];
  const first = games.length === 0;
  if (first) sections[0]!.push({ kind: "first-game" });
  sections[0]!.push({ kind: "start-game" });
  if (!first) sections[0]!.push({ kind: "customize" });
  return sections;
}

/** Where a row sits in its section, which sets its art and height. */
export type Shape = "single" | "top" | "mid" | "bottom";

/** The shape of row `index` of `count` (initWithShape:reuseIdentifier:). */
export function shapeOf(index: number, count: number): Shape {
  if (count <= 1) return "single";
  if (index === 0) return "top";
  if (index === count - 1) return "bottom";
  return "mid";
}

/**
 * A row's background, GamesList-<this>-hd.png (setCellInfoType:playersTurn:):
 * by its shape, whether its section is the player's turn (the NA- art for
 * the others), and whether it's "Start a Game!" (the NoGames art). A
 * first-game row on top has its own.
 */
export function rowArt(
  shape: Shape,
  yourTurn: boolean,
  kind: Row["kind"],
): string {
  const noGames = kind === "start-game" ? "NoGames" : "";
  const na = yourTurn ? "" : "NA-";
  switch (shape) {
    case "single":
      return `${na}TopBar${noGames}`;
    case "top":
      if (!yourTurn) {
        // There's no NA-TopListBarNoGames: the original falls back to the
        // single row's art for it.
        return noGames ? "NA-TopBarNoGames" : "NA-TopListBar";
      }
      return kind === "first-game" ? "FirstGame" : `TopListBar${noGames}`;
    case "mid":
      return `${na}MidBar${noGames}`;
    case "bottom":
      return `${na}BotBar${noGames}`;
  }
}

/**
 * The line over the opponent's name. A finished game says how it ended,
 * in the original's words for its end reasons: won (2, "you defeated") or
 * lost (3, "you were defeated by"), and a declined invitation. A game
 * timed out is given up (4, "you gave up against") by the player who let
 * their turn run out, and won by the other - unless no turn was ever
 * taken, when no one won it: "timed out with" for both, words of our own
 * (the user's, 2026-11-20; the original had no such ending). A game
 * resigned is given up by the player who resigned it, in the original too
 * (its end reason 4 is "resigned", Steam 0x40d640), and won by the other -
 * unless no one won it, when it was an invitation its creator withdrew
 * before it was accepted: words of our own again. Any other ending has the original's words for
 * one it doesn't know.
 */
export function statusText(game: OnlineGame): string {
  if (game.outcome === "won") {
    return game.winner === game.you ? "you defeated" : "you were defeated by";
  }
  if (game.outcome === "timed-out") {
    if (game.winner === null) return "timed out with";
    return game.winner === game.you ? "you defeated" : "you gave up against";
  }
  if (game.outcome === "resigned") {
    if (game.winner === game.you) return "you defeated";
    if (game.winner !== null) return "you gave up against";
    // Only its creator, seat 0, can withdraw it.
    return game.you === 0
      ? "you withdrew your invitation to"
      : "invitation withdrawn by";
  }
  if (game.outcome === "declined") {
    // Only the invited player, seat 1, can decline.
    return game.you === 1
      ? "you declined to compete with"
      : "your invitation was declined by";
  }
  if (game.complete) return "not sure what happened with";
  return game.turn === game.you ? "ready to attack" : "impatiently awaiting";
}

const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(undefined, options).format(date);

/**
 * How long ago `then` was at `now` (milliseconds), in the original's words
 * (0xc05e8): each count rounded, and past four weeks, the date.
 */
export function timeAgo(then: Date, now: number): string {
  const seconds = (now - then.getTime()) / 1000;
  if (seconds < 60) return "Moments ago";
  if (seconds < 96) return "About a minute ago";
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes ago`;
  if (seconds < 5760) return "About an hour ago";
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours ago`;
  if (seconds < 138240) return "A day ago";
  if (seconds < 2419200) return `${Math.round(seconds / 86400)} days ago`;
  return format(then, { dateStyle: "short" });
}

/** A game's last-move line: when its last turn was, or when it finished. */
export function lastMoveText(game: OnlineGame, now: number): string {
  if (game.lastTurnAt === null) return "Last move: none yet";
  const ago = timeAgo(new Date(game.lastTurnAt), now);
  return game.complete ? `Completed: ${ago}` : `Last move: ${ago}`;
}

/**
 * A game's created line (0xc0808): the time of day within a day, the
 * weekday within six, otherwise the date.
 */
export function createdText(game: OnlineGame, now: number): string {
  const created = new Date(game.createdAt);
  const seconds = (now - created.getTime()) / 1000;
  const when =
    seconds > 0 && seconds < 86400
      ? format(created, { timeStyle: "short" })
      : seconds > 0 && seconds < 518400
        ? format(created, { weekday: "long" })
        : format(created, { dateStyle: "short" });
  return `Created: ${when}`;
}

/** The player's games, and what the list needs to show them. */
export interface GamesList {
  games: OnlineGame[];
  /** Each team's symbol (civs.xml's emblemImage, under data/), by its civs.xml name. */
  symbols: ReadonlyMap<string, string>;
  /**
   * The player's own home pick (Uniform Colors), which their avatar in the
   * tab wears; null for none, the home palette's first.
   */
  homeColor: string | null;
  /** The player's own avatar, which their tab shows; null for the one every player starts with. */
  avatar: string | null;
}

/**
 * Tints an avatar's _Color companion (index.html's --team-colour) in the
 * colour `seat` wears with the pick `name`: the avatar shown in its
 * player's home colour, or their away one (the original's mHomeColor,
 * mAwayColor and mShowAvatarInAwayColor). Untinted until PlayerColors.xml
 * has loaded, which it has once the games are in (the games' fetch loads
 * it): only the list shown before them has none.
 */
function tint(avatar: HTMLElement, seat: number, name: string | null): void {
  const colour = seatColor(seat, name);
  if (colour === null) return;
  avatar.style.setProperty(
    "--team-colour",
    `rgb(${colour.r}, ${colour.g}, ${colour.b})`,
  );
}

/** What the games screen can ask the app to do. */
export interface GamesActions {
  back(): void;
  /**
   * Opens Create Game: the header's Create Game, "Create Your First Game"
   * and "Start a Game!"'s Create Game all do (the original's
   * createGameButtonPressed).
   */
  createGame(): void;
  /**
   * Opens the team picker for a random opponent: the header's Quick Game
   * (the original's quickGameButtonPressed).
   */
  quickGame(): void;
  /**
   * Opens Customize: the "Customize Your Team" row does (the original's
   * StoreViewController, which its home screen's Customize opens too).
   */
  customize(): void;
  /** Opens Customize's Avatars: the player's own avatar, in every tab, does (avatarPressed, iOS 0x295be0). */
  avatars(): void;
  /** Fetches the player's games: the list, or what to tell the player if it couldn't. */
  loadGames(): Promise<GamesList | string>;
  /**
   * Opens the game `id`'s board: the original's loadGameButtonPressed,
   * which fetches it first. Answers with what to tell the player if it
   * can't.
   */
  openGame(id: string): Promise<string | undefined>;
  /**
   * Cancels the game `id`, still waiting for an opponent (isWaiting).
   * Answers with what to tell the player if it can't.
   */
  cancelGame(id: string): Promise<string | undefined>;
}

export interface GamesOptions {
  /** The time in milliseconds, for how long ago things were: Date.now by default. */
  now?: () => number;
}

/** The opponent's name at full size, as index.html's .games-opponent sets it. */
const NAME_SIZE = 44;
/** The smallest the name shrinks to: the original's minimum of 6 points. */
const NAME_MIN_SIZE = 12;
const NAME_FONT = `${NAME_SIZE}px "Blambot Heavy"`;

/** The cancel panel's message at full size, and the smallest it shrinks to: the board's Submit message's (dom-ui.ts), whose layout it has. */
const CANCEL_MESSAGE_SIZE = 72;
const CANCEL_MESSAGE_MIN_SIZE = 32;
const CANCEL_MESSAGE_FONT = `${CANCEL_MESSAGE_SIZE}px "Blambot Heavy"`;

/** The games screen: a screen that can be shown the player's games as they change. */
export interface GamesScreen extends Screen {
  /** Fetches the games afresh (GamesActions.loadGames) and shows them. */
  onShow(): void;
  /** Starts looking for games told to it (TOLD_GAMES_TICK_MS). */
  onShown(): void;
  /** Stops looking for games told to it (TOLD_GAMES_TICK_MS). */
  onHide(): void;
  /**
   * Shows `games` in place of the list's, with no fetch, at its next look
   * for them (TOLD_GAMES_TICK_MS): they've changed (app.ts's watchGames).
   * Each team's symbol is the one the screen last loaded.
   */
  showGames(games: OnlineGame[]): void;
}

/** Builds the games screen for `player` from index.html's #games-template. */
export function createGamesScreen(
  template: HTMLTemplateElement,
  player: Player,
  actions: GamesActions,
  pressSound: (name: string) => void,
  options: GamesOptions = {},
): GamesScreen {
  const now = options.now ?? Date.now;
  const element = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  const find = <T extends HTMLElement>(selector: string) =>
    element.querySelector<T>(selector)!;
  const toast = toaster(find(".toast"));
  const list = find(".games-list");

  // The original's "%@'s Games" (GamesViewController's reloadTable).
  find(".navbar-title").textContent = `${player.nickname}'s Games`;

  /**
   * The original draws a name too long for its box smaller until it fits,
   * down to 6 points: measured at full size once the font is in. (Before
   * the screen is on the page, there's nothing to measure, and nothing
   * changes.)
   */
  const fitNames = () => {
    for (const name of list.querySelectorAll<HTMLElement>(".games-opponent")) {
      fitText(name, "--name-size", NAME_SIZE, NAME_MIN_SIZE);
    }
  };

  // What the list shows: the games told to it later keep its symbols.
  let shown: GamesList = {
    games: [],
    symbols: new Map(),
    homeColor: null,
    avatar: null,
  };
  const render = (next: GamesList) => {
    shown = next;
    const { games, symbols } = next;
    const symbol = (team: string | null) =>
      (team === null ? undefined : symbols.get(team)) ?? UNKNOWN_SYMBOL;
    list.replaceChildren(
      ...listRows(games).flatMap((rows, section) =>
        rows.length === 0
          ? []
          : [sectionElement(rows, section, symbol, next, now())],
      ),
    );
    void document.fonts.load(NAME_FONT).then(fitNames);
  };
  // What the list shows until the games come in: a new player's.
  render(shown);

  /**
   * Games told to the list (showGames) and not shown yet: the original's
   * push, kept for its timer's next look (checkForPushNotification).
   */
  let waiting: OnlineGame[] | null = null;
  /** Whether the list has been scrolled since the last look (mWasScrolled). */
  let scrolled = false;
  list.addEventListener("scroll", () => {
    scrolled = true;
  });
  const look = () => {
    if (scrolled) {
      scrolled = false;
      return;
    }
    if (waiting === null) return;
    render({ ...shown, games: waiting });
    waiting = null;
  };
  let looking: ReturnType<typeof setInterval> | undefined;

  let fetching = false;
  let disposed = false;
  /**
   * Whether games have been told to the list (showGames) since its fetch
   * went out: as new as the fetched ones or newer - anything newer than
   * them is told too - so only the fetch's symbols are taken, with the
   * newest games told, shown or not.
   */
  let told = false;
  const refresh = () => {
    if (fetching) return;
    fetching = true;
    told = false;
    void actions.loadGames().then((answer) => {
      fetching = false;
      if (disposed) return;
      if (typeof answer === "string") {
        toast.show(answer);
        return;
      }
      // Games still waiting were told after the fetch went out, and are the
      // newest, or before it, and are no newer than its.
      render(told ? { ...answer, games: waiting ?? shown.games } : answer);
      waiting = null;
    });
  };

  find(".navbar-back").addEventListener("click", () => {
    pressSound(SOUNDS.back);
    actions.back();
  });
  /** Opening a game, one at a time. */
  let opening = false;
  const open = (id: string) => {
    if (opening) return;
    opening = true;
    void actions.openGame(id).then((problem) => {
      opening = false;
      if (problem !== undefined && !disposed) toast.show(problem);
    });
  };

  /** The buttons that start a game. */
  const starts = new Map([
    ["create-game", () => actions.createGame()],
    ["quick-game", () => actions.quickGame()],
  ]);
  /**
   * The panel asking whether to cancel a game still waiting for an
   * opponent - a random one, or the one invited - opened by its row. Ours, as the original had no way to: laid
   * out as the board's Submit confirmation is, in words added to the
   * game's string table.
   */
  const cancelPanel = find(".games-cancel");
  /** The game it's asking about. */
  let canceling = "";
  const askToCancel = (id: string, invitation: boolean) => {
    canceling = id;
    find(".games-cancel-text").textContent = lookupString(
      invitation
        ? "Withdraw your invitation?"
        : "Stop looking for an opponent?",
    );
    find(".games-cancel-game").textContent = lookupString("Cancel Game");
    find(".games-cancel-keep").textContent = lookupString("Keep Waiting");
    cancelPanel.classList.add("visible");
    void document.fonts.load(CANCEL_MESSAGE_FONT).then(() => {
      fitText(
        find(".games-cancel-message"),
        "--message-size",
        CANCEL_MESSAGE_SIZE,
        CANCEL_MESSAGE_MIN_SIZE,
      );
    });
  };
  const hideCancel = () => cancelPanel.classList.remove("visible");
  const cancel = () => {
    hideCancel();
    void actions.cancelGame(canceling).then((problem) => {
      if (disposed) return;
      // Gone, or withdrawn, so the list's fetched again.
      if (problem === undefined) refresh();
      else toast.show(problem);
    });
  };

  // The header's buttons and the list's, which come and go with the list.
  element.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-action]",
    );
    if (!button) return;
    const action = button.dataset.action as string;
    // A game's row makes no sound of its own (loadGameButtonPressed).
    if (action === "open-game") open(button.dataset.game!);
    else if (action === "ask-to-cancel") {
      askToCancel(button.dataset.game!, "invitation" in button.dataset);
    } else {
      pressSound(SOUNDS.press);
      if (action === "cancel-game") return cancel();
      if (action === "keep-waiting") return hideCancel();
      // Not a new game, so no cap on games going holds it back.
      if (action === "store") return actions.customize();
      if (action === "avatar") return actions.avatars();
      const start = starts.get(action);
      if (!start) toast.show(NOT_BUILT.get(action)!);
      // As the original's createGameButtonPressed (0x29deee) and
      // quickGameButtonPressed (0x29e330): with the most games going already (rules' MAX_ACTIVE_GAMES: not over yet,
      // either side's turn), by the list it has, its alert (0x2627bc) in
      // their place.
      else if (
        shown.games.filter((game) => !game.complete).length >= MAX_ACTIVE_GAMES
      ) {
        toast.show(tooManyGamesText());
      } else start();
    }
  });

  return {
    element,
    onShow: refresh,
    onShown: () => {
      looking = setInterval(look, TOLD_GAMES_TICK_MS);
    },
    onHide: () => {
      clearInterval(looking);
      hideCancel();
    },
    showGames: (games) => {
      told = true;
      waiting = games;
    },
    dispose: () => {
      disposed = true;
      toast.dispose();
    },
  };
}

/**
 * Shrinks the text in `box` (its one child) to fit its width, as the
 * original's labels do: from `size` down to `min`, set on the box as
 * `property`. One that fits is left at full size.
 */
function fitText(
  box: HTMLElement,
  property: string,
  size: number,
  min: number,
): void {
  const scale =
    box.getBoundingClientRect().width /
    box.firstElementChild!.getBoundingClientRect().width;
  if (scale < 1) {
    box.style.setProperty(property, String(Math.max(size * scale, min)));
  }
}

/** A new element of `tag` with `className`, and `text` in it if given. */
function make(tag: string, className: string, text?: string): HTMLElement {
  const made = document.createElement(tag);
  made.className = className;
  if (text !== undefined) made.textContent = text;
  return made;
}

/** A button of the list's that does `action`. */
function actionButton(className: string, action: string, label?: string) {
  const button = make("button", className);
  button.dataset.action = action;
  if (label !== undefined) button.setAttribute("aria-label", label);
  return button;
}

/** One section of the list: its rows, and its tab over them. */
function sectionElement(
  rows: Row[],
  section: number,
  symbol: (team: string | null) => string,
  own: Pick<GamesList, "homeColor" | "avatar">,
  now: number,
): HTMLElement {
  const element = make("div", "games-section");
  rows.forEach((row, index) => {
    const shape = shapeOf(index, rows.length);
    const rowElement = make("div", `games-row ${shape}`);
    rowElement.append(...rowContents(row, symbol, now));
    const cell = rowElement.firstElementChild as HTMLElement;
    cell.dataset.art = rowArt(shape, section === 0, row.kind);
    element.append(rowElement);
  });
  // A section of one row has the shorter tab.
  const tab = make(
    "div",
    rows.length === 1 ? "games-tab one-row" : "games-tab",
  );
  // The player's own avatar, in their home colour.
  const avatar = actionButton("games-avatar", "avatar", "Your avatar");
  showAvatar(avatar, own.avatar);
  tint(avatar, 0, own.homeColor);
  tab.append(avatar, make("span", "games-tab-label", SECTION_LABELS[section]));
  element.append(tab);
  return element;
}

/** What's in a row: its content view (drawRect:'s), then any buttons over it. */
function rowContents(
  row: Row,
  symbol: (team: string | null) => string,
  now: number,
): HTMLElement[] {
  switch (row.kind) {
    case "first-game": {
      const cell = actionButton("games-cell games-first-game", "create-game");
      cell.append(make("span", "games-cell-title", "Create Your First Game"));
      return [cell];
    }
    case "start-game": {
      const cell = make("div", "games-cell games-start-game");
      cell.append(
        make("span", "games-cell-title", "Start a Game!"),
        make("span", "games-divider first"),
        make("span", "games-divider second"),
        make("span", "games-start-icon facebook"),
        make("span", "games-start-icon create"),
        make("span", "games-start-icon twitter"),
        make("span", "games-start-label facebook", "Challenge Friends"),
        make("span", "games-start-label create", "Create Game"),
        make("span", "games-start-label twitter", "Invite Followers"),
      );
      return [
        cell,
        actionButton(
          "games-start-button facebook",
          "challenge-friends",
          "Challenge Friends",
        ),
        actionButton("games-start-button create", "create-game", "Create Game"),
        actionButton(
          "games-start-button twitter",
          "invite-followers",
          "Invite Followers",
        ),
      ];
    }
    case "customize": {
      // It opens the store (StoreViewController).
      const cell = actionButton("games-cell games-customize", "store");
      cell.append(
        make("span", "games-cell-title", "Customize Your Team"),
        make("span", "games-customize-picture"),
      );
      return [cell];
    }
    case "game": {
      const { game } = row;
      const you = game.players.find((p) => p.seat === game.you)!;
      // No one yet, waiting for a random opponent: the original's name for
      // one, its picture for a player it doesn't know, and no team.
      const opponent = opponentIn(game);
      // There's no board to open yet: only the waiting to stop.
      const cell = actionButton(
        "games-cell games-game",
        isWaiting(game) ? "ask-to-cancel" : "open-game",
      );
      cell.dataset.game = game.id;
      if (opponent && isWaiting(game)) cell.dataset.invitation = "";
      const name = make("span", "games-cell-title games-opponent");
      name.append(
        make(
          "span",
          "games-opponent-text",
          opponent?.nickname ?? "Random Opponent",
        ),
      );
      const local = make("img", "games-symbol local") as HTMLImageElement;
      local.alt = "";
      local.src = symbol(you.team);
      const remote = make("img", "games-symbol remote") as HTMLImageElement;
      remote.alt = "";
      remote.src = symbol(opponent?.team ?? null);
      // In the opponent's own pick for their seat: their home colour if
      // they made the game, their away one if they joined it.
      const avatar = make(
        "span",
        opponent ? "games-opponent-avatar" : "games-opponent-avatar unknown",
      );
      if (opponent) {
        showAvatar(avatar, opponent.avatar);
        tint(avatar, opponent.seat, opponent.color);
      }
      // In drawRect:'s order: what's drawn later is over what's drawn first.
      cell.append(
        name,
        local,
        remote,
        avatar,
        make("span", "games-status", statusText(game)),
        make("span", "games-last-move", lastMoveText(game, now)),
        make("span", "games-created", createdText(game, now)),
        make("span", "games-vs", "VS"),
      );
      return [cell];
    }
  }
}
