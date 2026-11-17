// The app: the home screen, the challenge menus and the board as screens of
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
  openRoute,
} from "./games.js";
import { createCreateGameScreen } from "./create-game.js";
import {
  acceptOnlineGame,
  activeGamesWith,
  declineOnlineGame,
  listOnlineGames,
  lookUpPlayer,
  openOnlineGame,
  sendOnlineTurn,
  waitForTurn,
  startOnlineGame,
  type Answer,
  type OpenedGame,
} from "./online.js";
import {
  createSelectTeamScreen,
  type SelectTeamActions,
} from "./select-team.js";
import { loadCivs } from "./data-loader.js";
import { lookupString } from "./strings.js";
import { PATHS } from "./config.js";
import { createSettingsScreen } from "./settings.js";
import { createChallengesScreen, loadChallengesMenu } from "./challenges.js";
import { createBoardScreen } from "./board-screen.js";
import type { LastTurn } from "./game-controller.js";
import type { StartGame } from "./board-screen.js";
import { loadingHud } from "./loading-hud.js";
import { listenForPresses, playPressSound } from "./sound.js";

/** The battle cry a game's board opens with (the original's gotoGame). */
export const BEGIN_BATTLE_SOUND = "sound/UI_Front_End_Begin_Battle.mp3";

/**
 * How long a board waiting for its opponent's turn leaves it before asking
 * the server again, after a wait that failed (the server out of reach,
 * say). Ours: the original heard of a turn through Apple's pushes.
 */
export const TURN_WAIT_RETRY_MS = 5_000;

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
  const music = menuMusic(mustGetElement("menu-music") as HTMLAudioElement);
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
    return undefined;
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

  /**
   * The team picker against `opponent` (civs.xml's teams, named from the
   * string table): a new game's, or an invitation's.
   */
  const createPicker = async (
    opponent: string,
    actions: Omit<SelectTeamActions, "back">,
    invitation = false,
  ) =>
    createSelectTeamScreen(
      template("select-team-template"),
      {
        opponent,
        invitation,
        teams: [...(await loadCivs(PATHS.civs)).values()].map((civ) => ({
          name: civ.name,
          displayName: lookupString(`Civ_${civ.name}_DisplayName`),
          emblem: PATHS.data(civ.emblem),
        })),
        currentGames: listOnlineGames(browserSignInDeps()).then((answer) =>
          answer.ok ? activeGamesWith(answer.value, opponent) : null,
        ),
      },
      { back: () => void stack.back(), ...actions },
      playPressSound,
    );

  /** Signed out on the server: so here too, and Play will ask to sign in again. */
  const signOutIf = (failure: { signedOut: boolean }) => {
    if (failure.signedOut) {
      player = null;
      forgetPlayer();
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
      },
      music,
      playPressSound,
    );

  /**
   * While game `id`'s board is up on the opponent's turn: waits on the
   * server for theirs - a turn past `after` - and once it's in, opens the
   * game again in the board's place, with no slide, so the turn plays
   * back: what the original's board does when a push says the game it
   * shows has had a turn (iOS handleNotification:foreground:, 0x2a6391,
   * calling gotoGame). A wait that ran out asks again at once; one that
   * failed, TURN_WAIT_RETRY_MS later; signed out, it stops, and the player
   * is forgotten. Answers a function that stops waiting.
   */
  const watchForTurn = (id: string, after: number): (() => void) => {
    const stop = new AbortController();
    const watch = async () => {
      for (;;) {
        const answer = await waitForTurn(
          browserSignInDeps(),
          id,
          after,
          stop.signal,
        );
        if (stop.signal.aborted) return;
        if (answer.ok && answer.value) {
          opened.set(id, answer.value);
          void stack.replace({ screen: "game", id });
          return;
        }
        if (!answer.ok) {
          signOutIf(answer);
          if (answer.signedOut) return;
          await pause(TURN_WAIT_RETRY_MS);
          if (stop.signal.aborted) return;
        }
      }
    };
    void watch();
    return () => stop.abort();
  };

  /**
   * Next Game, from a board on the opponent's turn: the player's first game
   * on their own turn, as the original takes the first in its list
   * (0x419cf0), from the server's list of their games - an invitation to
   * answer among them; the board's own isn't, being on the opponent's - or
   * null if there's none, or no list to be had. Going there fetches it
   * behind "Loading Game..." and opens it in the board's place, as the
   * original swaps its board's game (0x47f490); one that can't be fetched,
   * or is over by then, leaves the board as it is.
   */
  const nextGame = async (): Promise<(() => void) | null> => {
    const answer = await listOnlineGames(browserSignInDeps());
    if (!answer.ok) {
      signOutIf(answer);
      return null;
    }
    const next = answer.value.find(
      (game) => !game.complete && game.turn === game.you,
    );
    if (!next) return null;
    return () =>
      void (async () => {
        const game = await fetchGame(next.id);
        if (typeof game === "string") return;
        const to = openRoute(game);
        if (typeof to === "string") return;
        opened.set(next.id, game);
        void stack.replace(to);
      })();
  };

  /** What a board's own buttons do: back, and Next Challenge's swap. */
  const boardActions = {
    leave: () => void stack.back(),
    replaceWith: (next: Route) => void stack.replace(next),
  };

  const createGames = (signedIn: Player) =>
    createGamesScreen(
      template("games-template"),
      signedIn,
      {
        back: () => void stack.back(),
        createGame: () => void stack.push({ screen: "create-game" }),
        loadGames: async () => {
          // The indicator's label comes out of the string table, which
          // loads with the menu.
          await menu;
          const [answer, civs] = await hud.during(
            Promise.all([
              listOnlineGames(browserSignInDeps()),
              loadCivs(PATHS.civs).catch(() => null),
            ]),
            "Retrieving Games",
          );
          if (!answer.ok) {
            signOutIf(answer);
            // Only signing in again helps, so it says that.
            if (answer.signedOut) return answer.message;
          }
          if (!answer.ok || !civs) return FAILED_TO_RETRIEVE;
          return {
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
        // On the opponent's turn the board waits for theirs (watchForTurn):
        // from the start, if it opens on it, or from the turn it sends.
        let stopWatching = () => {};
        const watchFrom = (turnCount: number) => {
          stopWatching = watchForTurn(route.id, turnCount);
        };
        const board = await hud.during(
          createBoardScreen(
            template("board-template"),
            {
              matchBoard: game.game.board,
              // Played from the player's own seat (home on the left, away
              // on the right), the last turn played back first.
              player: game.game.you,
              civName: game.game.players.find((p) => p.seat === game.game.you)!
                .team!,
              opponentCivName:
                game.game.players.find((p) => p.seat !== game.game.you)!.team ??
                undefined,
              tiles: game.tiles!,
              lastTurn: game.board as unknown as LastTurn | null,
              yourTurn: game.game.turn === game.game.you,
              nextGame,
              // Submit, behind "Submitting..." as the original's is: the
              // rack topped back up, or what went wrong.
              submit: (turn) =>
                hud
                  .during(
                    sendOnlineTurn(browserSignInDeps(), route.id, turn),
                    "Submitting...",
                  )
                  .then((answer) => {
                    if (answer.ok) {
                      watchFrom(answer.value.game.turnCount);
                      return answer.value.tiles;
                    }
                    signOutIf(answer);
                    return answer.message;
                  }),
            },
            boardActions,
            startBoard,
          ),
        );
        if (game.game.turn !== game.game.you) watchFrom(game.game.turnCount);
        const { dispose } = board;
        return {
          ...board,
          dispose: () => {
            stopWatching();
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
        return createPicker(
          game.game.players.find((p) => p.seat !== game.game.you)!.nickname,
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
          true,
        );
      }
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
              },
              playPressSound,
            )
          : createHome();
      case "new-game":
        // The team names come out of the string table, which loads with
        // the menu, and the teams out of civs.xml.
        await menu;
        return player
          ? createPicker(route.opponent, {
              // As the original's gameCreated: back to the games list,
              // where the new game is.
              create: (team) =>
                thenGamesList(
                  startOnlineGame(browserSignInDeps(), route.opponent, team),
                  "Creating",
                ),
            })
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
              ? { puzzleId: route.puzzle }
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
  const first = routeFromSearch(location.search);
  // Signed out, your games' address opens the home screen, whose Play
  // signs in: the sign-in window can only open for a press.
  void stack.start(
    first.screen === "games" && !player ? { screen: "home" } : first,
  );
  return stack;
}
