// The app: the home screen, the menus and the board as screens of
// one page, index.html, sliding over one another the way the iPad app's do
// (see screen-stack.ts and routes.ts).
import { mustGetElement } from "./dom-ui.js";
import { ScreenStack, iosSlide } from "./screen-stack.js";
import type { Screen } from "./screen-stack.js";
import { routeFromSearch } from "./routes.js";
import type { Route } from "./routes.js";
import { createHomeScreen, menuMusic } from "./home.js";
import {
  browserSignInDeps,
  forgetPlayer,
  signInFailedMessage,
  type SignInStart,
  rememberedPlayer,
  rememberedTokens,
  rememberPlayer,
  rememberTokens,
  signIn,
  type Player,
} from "./account.js";
import {
  createGamesScreen,
  FAILED_TO_LOAD_GAME,
  FAILED_TO_RETRIEVE,
  matchEnding,
  openRoute,
  resignedText,
  sectionOf,
} from "./games.js";
import { createCreateGameScreen } from "./create-game.js";
import {
  acceptOnlineGame,
  cancelOnlineGame,
  resignOnlineGame,
  seenOnlineGame,
  activeGamesWith,
  declineOnlineGame,
  fetchAvatar,
  fetchColors,
  fetchPlayerAvatar,
  fetchPlayerColors,
  findRandomOpponent,
  listOnlineGames,
  lookUpPlayer,
  openOnlineGame,
  saveAvatar,
  saveColors,
  submitOnlineTurn,
  startOnlineGame,
  waitForGames,
  type Answer,
  type OnlineGame,
  type OpenedGame,
} from "./online.js";
import {
  createSelectTeamScreen,
  type SelectTeamActions,
  type SelectTeamOptions,
} from "./select-team.js";
import { loadCivs } from "./data-loader.js";
import { loadAvatarPacks } from "./avatars.js";
import { loadPlayerColors, seatColor } from "./player-colors.js";
import { lookupString } from "./strings.js";
import { PATHS } from "./config.js";
import { createSettingsScreen } from "./settings.js";
import { createChallengesScreen, loadChallengesMenu } from "./challenges.js";
import {
  createCustomizeScreen,
  loadSelectAvatar,
  loadUniformColors,
  type CustomizeLevel,
  type PlayerPicks,
} from "./customize.js";
import { createBoardScreen } from "./board-screen.js";
import type { LastTurn } from "./game-controller.js";
import type { StartGame } from "./board-screen.js";
import { loadingHud } from "./loading-hud.js";
import {
  listenForPresses,
  playPressSound,
  playSound,
  setSoundOn,
  soundOn,
} from "./sound.js";

/** The battle cry a game's board opens with (the original's gotoGame). */
export const BEGIN_BATTLE_SOUND = "sound/UI_Front_End_Begin_Battle.mp3";

/**
 * How long the watch on the player's games (watchGames) leaves it before
 * asking the server again, after a wait that failed (the server out of
 * reach, say). Ours: the original heard of its games through Apple's
 * pushes.
 */
export const GAMES_WAIT_RETRY_MS = 5_000;

/**
 * How long the watch on the player's games gives a wait before giving up
 * on it as lost: the server answers one within 25 seconds, whatever
 * happens (GAMES_WAIT_MS, games-api.ts), but a connection can die without
 * a word - a laptop asleep, a phone changing networks - and the wait would
 * never end.
 */
export const GAMES_WAIT_LIMIT_MS = 40_000;

/**
 * Wires up index.html and shows the screen its address names, with
 * `startBoard` starting each board's game and `pause` waiting a while
 * (app-main.ts hands in the real ones). Returns the stack, for tests to
 * drive.
 */
export function startApp(
  startBoard: StartGame,
  pause: (ms: number) => Promise<void>,
): ScreenStack {
  const template = (id: string) => mustGetElement(id) as HTMLTemplateElement;
  // Loaded once, as the page opens, for every challenge-menu screen to
  // share - by the time Challenges is pressed it's usually in.
  const menu = loadChallengesMenu().catch((error: Error) => error);
  const music = menuMusic(playSound);
  // Safari only lets the board's sounds start inside a press, and the
  // presses that open a board come long before its sounds have loaded.
  listenForPresses();
  const hud = loadingHud(mustGetElement("loading-hud"));
  // Who's signed in, kept here too: a browser that won't store it still
  // gets to its games after signing in, until the page closes. A player
  // remembered without tokens to play online with (signed in before the
  // game kept them, or signed out by the server since) isn't signed in.
  let player = rememberedTokens() ? rememberedPlayer() : null;
  let signingIn = false;

  /**
   * Signs in on the sign-in server's page, straight from the press (Play,
   * or settings' Login and Create Account), and remembers who it was.
   * Answers with what to tell the player if it didn't work out - and does
   * nothing while a sign-in's window is already open.
   */
  const signInHere = async (
    start: SignInStart,
  ): Promise<string | undefined> => {
    if (signingIn) return undefined;
    signingIn = true;
    const result = await signIn(browserSignInDeps(), start);
    signingIn = false;
    if (!result.ok) return signInFailedMessage(result.reason);
    player = result.player;
    rememberPlayer(result.player);
    rememberTokens(result.tokens);
    watchGames();
    learnPicks();
    return undefined;
  };

  /** No picks: every side's first colour, and the avatar every player starts with. */
  const NO_PICKS: PlayerPicks = {
    colors: { home: null, away: null },
    avatar: null,
  };

  /**
   * The signed-in player's uniform colours and avatar as the server last
   * gave them, for the games list and the team pickers: none until it has,
   * and once they've signed out. Asked for as they sign in (learnPicks) and
   * kept up to date by the Customize screens. A challenge's board isn't
   * dressed in them: it's always blue against red.
   */
  let known = NO_PICKS;

  /** The last ask for them (learnPicks), answered or not: the games list waits on it, for the player's avatar. */
  let learning: Promise<unknown> = Promise.resolve();

  /** Asks the server for the signed-in player's picks, and keeps what it says in `known`: both, or what to tell them if it can't say one. */
  const askPicks = async (): Promise<Answer<PlayerPicks>> => {
    const [colors, avatar] = await Promise.all([
      fetchColors(browserSignInDeps()),
      fetchAvatar(browserSignInDeps()),
    ]);
    // Not if they've signed out while it asked.
    if (player) {
      known = {
        colors: colors.ok ? colors.value : known.colors,
        avatar: avatar.ok ? avatar.value : known.avatar,
      };
    }
    if (!colors.ok) {
      signOutIf(colors);
      return colors;
    }
    if (!avatar.ok) {
      signOutIf(avatar);
      return avatar;
    }
    return {
      ok: true,
      value: { colors: colors.value, avatar: avatar.value },
    };
  };
  const learnPicks = () => {
    learning = askPicks();
  };

  /**
   * The games the games list fetched to open, by id, for each one's board
   * to start from without fetching it again. Each is used up by its board:
   * coming back to the board later (forward in the history, say) fetches
   * it afresh.
   */
  const opened = new Map<string, OpenedGame>();

  /**
   * Fetches the game `id` behind "Loading Game...": the game, or what to
   * tell the player.
   */
  const fetchGame = async (id: string): Promise<OpenedGame | string> => {
    const answer = await hud.during(
      openOnlineGame(browserSignInDeps(), id),
      "Loading Game...",
    );
    if (answer.ok) return answer.value;
    signOutIf(answer);
    return answer.signedOut ? answer.message : FAILED_TO_LOAD_GAME;
  };

  /**
   * The game `id`, for `route`'s screen (its board, or its invitation):
   * the one the list just fetched, or - reached by its address - fetched
   * now. Undefined if it can't be fetched, or isn't one that screen shows.
   */
  const gameFor = async (
    route: Extract<Route, { screen: "game" | "invitation" }>,
  ): Promise<OpenedGame | undefined> => {
    const game = opened.get(route.id) ?? (await fetchGame(route.id));
    opened.delete(route.id);
    if (typeof game === "string") return undefined;
    const to = openRoute(game);
    return typeof to !== "string" && to.screen === route.screen
      ? game
      : undefined;
  };

  /**
   * Does `work` behind the indicator labelled `label`, then - as the
   * original's gameCreated and declineSuccessful do - goes back to the
   * games list; or answers with what went wrong.
   */
  const thenGamesList = (work: Promise<Answer<unknown>>, label: string) =>
    hud.during(work, label).then((answer) => {
      if (answer.ok) {
        void stack.backTo({ screen: "games" });
        return undefined;
      }
      signOutIf(answer);
      return answer.message;
    });

  /** The game the games list is to open once it's back up: one they've just been matched in. */
  let matched: string | null = null;

  /**
   * Search!: finds a random opponent behind "Searching", for the player's
   * `team`, then goes back to the games list - which, as the original
   * does, opens the game if there was one waiting (matchmadeGameCreated),
   * or has the one that's now waiting among the others, which says it all:
   * the original's alert for it (matchmakeQueued) is left out, the user's
   * call (2026-12-20). Or answers with what went wrong.
   */
  const searchForOpponent = async (
    team: string,
  ): Promise<string | undefined> => {
    const answer = await hud.during(
      findRandomOpponent(browserSignInDeps(), team),
      "Searching",
    );
    if (!answer.ok) {
      signOutIf(answer);
      return answer.message;
    }
    const search = answer.value;
    if (search.status === "matched") matched = search.game.id;
    void stack.backTo({ screen: "games" });
    return undefined;
  };

  /** A player in a game: their seat, their colour for it and their avatar (as OnlineGame's players have them). */
  type Seat = Pick<OnlineGame["players"][number], "seat" | "color" | "avatar">;

  /** The player in seat 0, where whoever makes a game is: in their home pick. */
  const playerAtHome = (): Seat => ({
    seat: 0,
    color: known.colors.home,
    avatar: known.avatar,
  });

  /**
   * A new game's seats with `opponent`, the player then the opponent, as
   * its team picker shows them: the player making it is home, in their
   * home pick; the opponent away, in their away pick, that and their avatar
   * asked of the server - those of a player who's picked none if it can't
   * say.
   */
  const newGameSeats = async (
    opponent: string,
  ): Promise<readonly [Seat, Seat]> => {
    const [colors, avatar] = await Promise.all([
      fetchPlayerColors(browserSignInDeps(), opponent),
      fetchPlayerAvatar(browserSignInDeps(), opponent),
      learning,
    ]);
    if (!colors.ok) signOutIf(colors);
    if (!avatar.ok) signOutIf(avatar);
    return [
      playerAtHome(),
      {
        seat: 1,
        color: colors.ok ? colors.value.away : null,
        avatar: avatar.ok ? avatar.value : null,
      },
    ];
  };

  /**
   * The team picker against `opponent` (civs.xml's teams, named from the
   * string table), null for a random one: a new game's, an invitation's or
   * a rematch's. With `seats` - the player's, then the opponent's, null
   * for a random one - each is shown as their avatar, in their pick for
   * their seat (PlayerColors.xml, loaded alongside civs.xml).
   */
  const createPicker = async (
    opponent: string | null,
    actions: Omit<SelectTeamActions, "back">,
    kind: Pick<SelectTeamOptions, "invitation" | "rematch"> = {},
    seats?: Promise<readonly [Seat, Seat | null]>,
  ) => {
    const shown = ({ seat, color, avatar }: Seat) => ({
      avatar,
      color: seatColor(seat, color)!,
    });
    const [civs, players] = await Promise.all([
      loadCivs(PATHS.civs),
      seats &&
        Promise.all([seats, loadPlayerColors(PATHS.playerColors)]).then(
          ([both]) => both,
        ),
    ]);
    return createSelectTeamScreen(
      template("select-team-template"),
      {
        opponent,
        ...kind,
        ...(players && {
          players: [
            shown(players[0]),
            players[1] && shown(players[1]),
          ] as const,
        }),
        teams: [...civs.values()].map((civ) => ({
          name: civ.name,
          displayName: lookupString(`Civ_${civ.name}_DisplayName`),
          emblem: PATHS.data(civ.emblem),
        })),
        currentGames:
          opponent === null
            ? Promise.resolve(null)
            : listOnlineGames(browserSignInDeps()).then((answer) =>
                answer.ok ? activeGamesWith(answer.value, opponent) : null,
              ),
      },
      { back: () => void stack.back(), ...actions },
      playPressSound,
    );
  };

  /** Signed out on the server: so here too, and Play will ask to sign in again. */
  const signOutIf = (failure: { signedOut: boolean }) => {
    if (failure.signedOut) {
      player = null;
      forgetPlayer();
      stopWatchingGames();
      known = NO_PICKS;
    }
  };

  const createHome = () =>
    createHomeScreen(
      template("home-template"),
      {
        // Signed out, signing in comes first.
        play: async () => {
          const problem = player ? undefined : await signInHere("sign-in");
          if (player) void stack.push({ screen: "games" });
          return problem;
        },
        openChallenges: () =>
          void stack.push({ screen: "challenges", pack: null }),
        openSettings: () => void stack.push({ screen: "settings" }),
        // The same: what's picked there is kept on the player's account.
        customize: async () => {
          const problem = player ? undefined : await signInHere("sign-in");
          if (player) void stack.push({ screen: "customize", section: null });
          return problem;
        },
      },
      music,
      playPressSound,
    );

  /**
   * The player's games, as the server last gave them to watchGames: null
   * until it has, or once they've signed out.
   */
  let latestGames: OnlineGame[] | null = null;
  /** The screens up that show the player's games, each told as they change. */
  const gamesListeners = new Set<(games: OnlineGame[]) => void>();
  /** Keeps `games` as the player's latest, and tells the screens showing them. */
  const gamesAre = (games: OnlineGame[]) => {
    latestGames = games;
    for (const listener of [...gamesListeners]) listener(games);
  };
  /** The watch on the player's games (watchGames), while it runs. */
  let watching: AbortController | null = null;

  /**
   * One of watchGames's waits, past `version`, given up on once `stop` says
   * so or it's been out for GAMES_WAIT_LIMIT_MS. A device asleep stops its
   * timers too, so that's looked at again by the clock as the page comes
   * back into view, or the network back.
   */
  const waitOnce = async (version: number, stop: AbortSignal) => {
    const wait = new AbortController();
    const asked = Date.now();
    const giveUp = () => wait.abort();
    const back = () => {
      if (Date.now() - asked >= GAMES_WAIT_LIMIT_MS) giveUp();
    };
    stop.addEventListener("abort", giveUp);
    AbortSignal.timeout(GAMES_WAIT_LIMIT_MS).addEventListener("abort", giveUp);
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    const answer = await waitForGames(
      browserSignInDeps(),
      version,
      wait.signal,
    );
    stop.removeEventListener("abort", giveUp);
    document.removeEventListener("visibilitychange", back);
    window.removeEventListener("online", back);
    return answer;
  };

  /**
   * While a player's signed in, keeps their games as the server has them -
   * waited on the server for, each time any of them changes (started,
   * accepted, declined, a turn taken), from before the first - and tells
   * the screens showing them. Ours, for the original's pushes (iOS
   * handleNotification:foreground:, 0x2a6391), whose board opens its game
   * again for a push about it, and whose games list keeps one for its next
   * look (re/README.md "Pushes"; games.ts TOLD_GAMES_TICK_MS). A wait that
   * ran out asks again at once; one that failed, or was given up on
   * (waitOnce), GAMES_WAIT_RETRY_MS later; signed out, it stops (signOutIf).
   */
  const watchGames = () => {
    // Started signed out only: at the start, or signing in.
    const stop = (watching = new AbortController());
    void (async () => {
      let version = 0;
      for (;;) {
        const answer = await waitOnce(version, stop.signal);
        if (stop.signal.aborted) return;
        if (answer.ok) {
          if (answer.value) {
            version = answer.value.version;
            gamesAre(answer.value.games);
          }
          continue;
        }
        signOutIf(answer);
        if (answer.signedOut) return;
        await pause(GAMES_WAIT_RETRY_MS);
        if (stop.signal.aborted) return;
      }
    })();
  };

  /** Stops watching the player's games (watchGames), and forgets them. */
  const stopWatchingGames = () => {
    watching?.abort();
    watching = null;
    latestGames = null;
  };

  /**
   * Next Game, from game `id`'s board on the opponent's turn: the player's
   * first other game on their own turn - one won on their opponent's turn
   * that they've still to see end (its notify) among them, as the list
   * has it (sectionOf) - as the original takes the first
   * in its list (0x419cf0), from the games watchGames last had - an
   * invitation to answer among them - or null if there's none (or none
   * had yet: the board asks again as they come in). Going there fetches it
   * behind "Loading Game..." and opens it in the board's place, as the
   * original swaps its board's game (0x47f490); one that can't be fetched
   * leaves the board as it is. Those games can be behind the server's, so
   * one that turns out not to be on the player's turn any more is never
   * opened (it'd only play their own turn back): it's noted as it now is,
   * and the next is tried.
   */
  const nextGameFrom = (id: string) => {
    const nextGame = () =>
      latestGames?.find((game) => game.id !== id && sectionOf(game) === 0);
    const goToNext = async () => {
      for (let next = nextGame(); next; next = nextGame()) {
        const fetched = await fetchGame(next.id);
        // Nor anywhere to go if they've been signed out meanwhile.
        if (typeof fetched === "string" || !latestGames) return;
        const { game } = fetched;
        if (sectionOf(game) === 0) {
          opened.set(game.id, fetched);
          // On the player's turn, it always has a screen to open.
          void stack.replace(openRoute(fetched) as Route);
          return;
        }
        gamesAre(latestGames.map((one) => (one.id === game.id ? game : one)));
      }
    };
    return async (): Promise<(() => void) | null> =>
      nextGame() ? () => void goToNext() : null;
  };

  /** What a board's own buttons do: back, and Next Challenge's swap. */
  const boardActions = {
    leave: () => void stack.back(),
    replaceWith: (next: Route) => void stack.replace(next),
  };

  /**
   * The games list for `signedIn`, shown the player's games as they change
   * (watchGames) while it's on top.
   */
  const createGames = (signedIn: Player) => {
    const screen = createGamesScreen(
      template("games-template"),
      signedIn,
      {
        back: () => void stack.back(),
        createGame: () => void stack.push({ screen: "create-game" }),
        quickGame: () => void stack.push({ screen: "random-opponent" }),
        // Customize Your Team: the original's StoreViewController, the
        // same screen as the home screen's Customize.
        customize: () =>
          void stack.push({ screen: "customize", section: null }),
        // The player's own avatar goes straight to the packs of them.
        avatars: () =>
          void stack.push({
            screen: "customize",
            section: "avatars",
            pack: null,
          }),
        cancelGame: async (id) => {
          const answer = await hud.during(
            cancelOnlineGame(browserSignInDeps(), id),
            "Canceling",
          );
          if (answer.ok) return undefined;
          signOutIf(answer);
          return answer.message;
        },
        loadGames: async () => {
          // The indicator's label comes out of the string table, which
          // loads with the menu.
          await menu;
          // The avatars are drawn in the players' colours: the palettes,
          // and the player's own picks, asked for as they signed in.
          const [answer, civs, palettes] = await hud.during(
            Promise.all([
              listOnlineGames(browserSignInDeps()),
              loadCivs(PATHS.civs).catch(() => null),
              loadPlayerColors(PATHS.playerColors).then(
                () => true,
                () => false,
              ),
              learning,
            ]),
            "Retrieving Games",
          );
          if (!answer.ok) {
            signOutIf(answer);
            // Only signing in again helps, so it says that.
            if (answer.signedOut) return answer.message;
          }
          if (!answer.ok || !civs || !palettes) return FAILED_TO_RETRIEVE;
          return {
            homeColor: known.colors.home,
            avatar: known.avatar,
            games: answer.value,
            symbols: new Map(
              [...civs.values()].map((civ) => [
                civ.name,
                PATHS.data(civ.symbol),
              ]),
            ),
          };
        },
        // As the original's loadGameButtonPressed: the game fetched behind
        // "Loading Game...", then gotoGame's battle cry and its board.
        openGame: async (id) => {
          await menu;
          const game = await fetchGame(id);
          if (typeof game === "string") return game;
          // Its board, or its invitation to answer.
          const to = openRoute(game);
          if (typeof to === "string") return to;
          opened.set(id, game);
          playPressSound(BEGIN_BATTLE_SOUND);
          void stack.push(to);
          return undefined;
        },
      },
      playPressSound,
    );
    const { onShow, onShown, onHide } = screen;
    // A screen always comes off the top (onHide) before it's let go.
    return {
      ...screen,
      onShow: () => {
        gamesListeners.add(screen.showGames);
        // On its way to a game, it's fetched on the way back instead.
        if (matched === null) onShow();
      },
      onShown: () => {
        onShown();
        if (matched === null) return;
        const id = matched;
        matched = null;
        playPressSound(BEGIN_BATTLE_SOUND);
        void stack.push({ screen: "game", id });
      },
      onHide: () => {
        gamesListeners.delete(screen.showGames);
        onHide();
      },
    };
  };

  const create = async (route: Route): Promise<Screen> => {
    switch (route.screen) {
      case "home":
        return createHome();
      case "settings":
        return createSettingsScreen(
          template("settings-template"),
          {
            back: () => void stack.back(),
            player: () => player,
            signIn: signInHere,
            logOut: () => {
              player = null;
              forgetPlayer();
              stopWatchingGames();
              known = NO_PICKS;
            },
            soundOn,
            // As the original's soundButtonPressed (0x25bd30): off, the
            // theme counts as stopped, and on, it starts again from the
            // beginning there and then (updateBackgroundMusic).
            setSoundOn: (on) => {
              setSoundOn(on);
              if (on) music.start();
              else music.stop();
            },
          },
          playPressSound,
        );
      case "games":
        // Signed out, a games entry in the history (from a page that
        // couldn't remember who signed in) shows the home screen in its
        // place, where Play signs in.
        return player ? createGames(player) : createHome();
      case "game": {
        // Signed out, as for the games: the home screen in its place.
        if (!player) return createHome();
        const signedIn = player;
        // The board's indicator label, and the strings the board itself
        // shows, come out of the string table, which loads with the menu.
        await menu;
        // One that can't be fetched, or can't be played yet, leaves the
        // games list in its place.
        const game = await gameFor(route);
        if (!game) return createGames(signedIn);
        // Opened, a game won on the opponent's turn has been seen to end:
        // the server's told, so the list has it with the finished games.
        // Nothing waits on it; if it fails, it's told again next time.
        if (game.game.notify) {
          void seenOnlineGame(browserSignInDeps(), route.id).then((answer) => {
            if (!answer.ok) signOutIf(answer);
          });
        }
        const { players, you } = game.game;
        const me = players.find((p) => p.seat === you)!;
        const opponent = players.find((p) => p.seat !== you)!;
        const seats = [0, 1].map((seat) =>
          players.find((p) => p.seat === seat)!,
        );
        // Whether the board knows its game's over: opened finished, or
        // ended by its own Submit or Resign - whose answer can come after
        // the watch has heard (the server tells it once the turn's taken),
        // so one still being sent holds the watch's word on it.
        let over = game.game.complete;
        let sending = false;
        const board = await hud.during(
          createBoardScreen(
            template("board-template"),
            {
              matchBoard: game.game.board,
              // Played from the player's own seat (home on the left, away
              // on the right), the last turn played back first.
              player: you,
              civName: me.team!,
              opponentCivName: opponent.team ?? undefined,
              // The banners name the two players.
              playerName: me.nickname,
              opponentName: opponent.nickname,
              // Each in the uniform they picked, home's in seat 0 and
              // away's in seat 1, and with the avatar they did.
              colors: seats.map((p) => p.color),
              avatars: seats.map((p) => p.avatar),
              tiles: game.tiles!,
              lastTurn: game.board as unknown as LastTurn | null,
              // A finished game is nobody's turn (the original's turn
              // check, 0x45a780, asks for the player's status 1, and a
              // finished game's is 2): its last turn, then its ending.
              yourTurn: !over && game.game.turn === game.game.you,
              ending: matchEnding(game.game) ?? undefined,
              // For whether a turn wins ("Submit Victory!"): the one
              // being played, and the server's word on the opponent's
              // tiles.
              turnNumber: game.game.turnCount + 1,
              opponentHolding: game.opponentHolding,
              opponentTiles: game.opponentTiles ?? [],
              nextGame: nextGameFrom(route.id),
              // Why it's the player's victory, if their opponent gave up.
              notice:
                game.game.outcome === "resigned" && game.game.winner === you
                  ? resignedText(opponent.nickname)
                  : undefined,
              // Resign, behind "Resigning..." as the original's is. If it
              // couldn't be, the game may have ended some other way
              // meanwhile, which the watch's word was held on.
              resign: async () => {
                sending = true;
                const answer = await hud.during(
                  resignOnlineGame(browserSignInDeps(), route.id),
                  "Resigning...",
                );
                sending = false;
                if (answer.ok) {
                  over = true;
                  return null;
                }
                signOutIf(answer);
                if (latestGames) reopen(latestGames);
                return answer.message;
              },
              // Rematch, once the game's over: the team picker for a new
              // game with the same opponent, over the board (the
              // original's gotoRematchScreen).
              rematch: () =>
                void stack.push({
                  screen: "rematch",
                  id: route.id,
                  opponent: opponent.nickname,
                }),
              // Submit, behind "Submitting..." as the original's is: the
              // rack topped back up and, for a turn that ended the game,
              // how it went - or what went wrong.
              submit: (turn) => {
                sending = true;
                return hud
                  .during(
                    submitOnlineTurn(browserSignInDeps(), game.game, turn),
                    "Submitting...",
                  )
                  .then((answer) => {
                    sending = false;
                    if (answer.ok) {
                      over = answer.value.game.complete;
                      return {
                        tiles: answer.value.tiles,
                        ending: matchEnding(answer.value.game),
                      };
                    }
                    signOutIf(answer);
                    return answer.message;
                  });
              },
            },
            boardActions,
            startBoard,
          ),
        );
        // As the player's games change (watchGames): once the opponent has
        // taken their turn, or the game's over, the board opens again - the
        // turn played back, then (won) its ending or (declined) the games
        // list in its place - as the original opens its game again when a
        // push for it comes in; otherwise its Next Game may have somewhere
        // to go.
        const reopen = (games: OnlineGame[]) => {
          const listed = games.find((one) => one.id === route.id);
          const moved =
            listed !== undefined &&
            ((listed.complete && !over && !sending) ||
              (listed.turn === listed.you &&
                listed.turnCount > game.game.turnCount));
          if (moved) {
            gamesListeners.delete(changed);
            void stack.replace({ screen: "game", id: route.id });
          }
          return moved;
        };
        const changed = (games: OnlineGame[]) => {
          if (!reopen(games)) board.gamesChanged?.();
        };
        // Games that came in while it was fetched and built count too.
        if (!(latestGames && reopen(latestGames))) gamesListeners.add(changed);
        const { dispose } = board;
        return {
          ...board,
          dispose: () => {
            gamesListeners.delete(changed);
            dispose?.();
          },
        };
      }
      case "invitation": {
        // As for a game's board.
        if (!player) return createHome();
        const signedIn = player;
        await menu;
        const game = await gameFor(route);
        if (!game) return createGames(signedIn);
        const id = route.id;
        const { players, you } = game.game;
        const me = players.find((p) => p.seat === you)!;
        const inviter = players.find((p) => p.seat !== you)!;
        return createPicker(
          inviter.nickname,
          {
            create: (team) =>
              thenGamesList(
                acceptOnlineGame(browserSignInDeps(), id, team),
                "Accepting",
              ),
            decline: () =>
              thenGamesList(
                declineOnlineGame(browserSignInDeps(), id),
                "Declining",
              ),
          },
          { invitation: true },
          // Each avatar in its player's pick for their seat: the player
          // answering is away, the inviter home.
          Promise.resolve([me, inviter]),
        );
      }
      case "rematch":
        // As for a new game, the opponent named in the address - the
        // server checks it's a finished game with them.
        await menu;
        return player
          ? createPicker(
              route.opponent,
              {
                // As the original's createGameRematch: a new game with them,
                // its create request saying which game it's a rematch of;
                // then, as gameCreated does, back to the games list.
                create: (team) =>
                  thenGamesList(
                    startOnlineGame(
                      browserSignInDeps(),
                      route.opponent,
                      team,
                      route.id,
                    ),
                    "Creating",
                  ),
              },
              { rematch: true },
              // The player asking makes the new game, as for a new one.
              newGameSeats(route.opponent),
            )
          : createHome();
      case "create-game":
        // Signed out, as for the games: the home screen in its place.
        return player
          ? createCreateGameScreen(
              template("create-game-template"),
              {
                back: () => void stack.back(),
                lookUp: (nickname) =>
                  hud
                    .during(
                      lookUpPlayer(browserSignInDeps(), nickname),
                      "Validating Nickname...",
                    )
                    .then((answer) => {
                      if (!answer.ok) signOutIf(answer);
                      return answer;
                    }),
                pickTeam: (opponent) =>
                  void stack.push({ screen: "new-game", opponent }),
                findRandom: () =>
                  void stack.push({ screen: "random-opponent" }),
              },
              playPressSound,
            )
          : createHome();
      case "new-game":
        // The team names come out of the string table, which loads with
        // the menu, and the teams out of civs.xml.
        await menu;
        return player
          ? createPicker(
              route.opponent,
              {
                // As the original's gameCreated: back to the games list,
                // where the new game is.
                create: (team) =>
                  thenGamesList(
                    startOnlineGame(browserSignInDeps(), route.opponent, team),
                    "Creating",
                  ),
              },
              {},
              newGameSeats(route.opponent),
            )
          : createHome();
      case "random-opponent":
        // As for a new game.
        await menu;
        return player
          ? createPicker(
              null,
              { create: searchForOpponent },
              {},
              // Which seat the player gets isn't known till they're
              // matched: they're shown in their primary colour, their
              // home pick.
              learning.then(() => [playerAtHome(), null]),
            )
          : createHome();
      case "challenges":
        return createChallengesScreen(
          template("challenges-template"),
          route.pack,
          await menu,
          {
            open: (next) => void stack.push(next),
            back: () => void stack.back(),
          },
          playPressSound,
        );
      case "customize": {
        // Its labels come out of the string table, which loads with the
        // menu.
        await menu;
        // Signed out, as for the games: the home screen in its place.
        if (!player) return createHome();
        // The picks are kept on the player's account, fetched behind
        // "Loading...".
        const fetchPicks = async () => {
          const answer = await askPicks();
          if (answer.ok) return answer.value;
          throw new Error(answer.message);
        };
        const load = <T>(work: Promise<T>): Promise<T | Error> =>
          hud.during(work, "Loading...").catch((error: Error) => error);
        const levelFor = async (): Promise<CustomizeLevel> => {
          if (route.section === null) return { section: null };
          if (route.section !== "avatars") {
            return {
              section: "color",
              loaded: await load(loadUniformColors(fetchPicks)),
            };
          }
          return route.pack === null
            ? {
                section: "avatars",
                loaded: await load(loadAvatarPacks(PATHS.avatarPacks)),
              }
            : {
                section: "avatar-pack",
                loaded: await load(loadSelectAvatar(route.pack, fetchPicks)),
              };
        };
        return createCustomizeScreen(
          template("customize-template"),
          await levelFor(),
          {
            // Signed out since these sections opened (the server said so,
            // on one of them), signing in comes first, as for Play.
            open: async (section) => {
              const problem = player ? undefined : await signInHere("sign-in");
              if (player) {
                void stack.push(
                  section === "avatars"
                    ? { screen: "customize", section, pack: null }
                    : { screen: "customize", section },
                );
              }
              return problem;
            },
            openPack: (pack) =>
              void stack.push({
                screen: "customize",
                section: "avatars",
                pack,
              }),
            saveColors: async (picks) => {
              const answer = await saveColors(browserSignInDeps(), picks);
              if (answer.ok) {
                known = { ...known, colors: answer.value };
                return undefined;
              }
              signOutIf(answer);
              return answer.message;
            },
            saveAvatar: async (avatar) => {
              const answer = await saveAvatar(browserSignInDeps(), avatar);
              if (answer.ok) {
                known = { ...known, avatar: answer.value };
                return undefined;
              }
              signOutIf(answer);
              return answer.message;
            },
            back: () => void stack.back(),
          },
          playPressSound,
        );
      }
      case "board":
      case "match":
        // The indicator's label comes out of the string table, which loads
        // with the menu.
        await menu;
        // Built behind the "Loading Game..." indicator, over whatever was
        // on screen, then slid in finished (see board-screen.ts) - or, for
        // Next Challenge, put in the old board's place. A match's board
        // loads the same way.
        return hud.during(
          createBoardScreen(
            template("board-template"),
            route.screen === "board"
              ? // Always blue against red, whatever uniform the player has
                // picked: their picks are for their games.
                { puzzleId: route.puzzle }
              : { matchBoard: route.board, civName: route.team },
            boardActions,
            startBoard,
          ),
        );
    }
  };

  const stack: ScreenStack = new ScreenStack(
    mustGetElement("frame"),
    create,
    iosSlide,
    window.history,
  );
  window.addEventListener(
    "popstate",
    (event) => void stack.popState(event.state),
  );
  // Signed in from before, the player's games are watched from the start.
  if (player) {
    watchGames();
    learnPicks();
  }
  const first = routeFromSearch(location.search);
  // Signed out, your games' address and Customize's open the home screen,
  // whose Play and Customize sign in: the sign-in window can only open for
  // a press.
  const needsPlayer = first.screen === "games" || first.screen === "customize";
  void stack.start(needsPlayer && !player ? { screen: "home" } : first);
  return stack;
}
