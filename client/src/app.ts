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
} from "./account.js";
import { createGamesScreen, FAILED_TO_RETRIEVE } from "./games.js";
import { createCreateGameScreen } from "./create-game.js";
import {
  activeGamesWith,
  listOnlineGames,
  lookUpPlayer,
  startOnlineGame,
} from "./online.js";
import { createSelectTeamScreen } from "./select-team.js";
import { loadCivs } from "./data-loader.js";
import { lookupString } from "./strings.js";
import { PATHS } from "./config.js";
import { createSettingsScreen } from "./settings.js";
import { createChallengesScreen, loadChallengesMenu } from "./challenges.js";
import { createBoardScreen } from "./board-screen.js";
import type { StartGame } from "./board-screen.js";
import { loadingHud } from "./loading-hud.js";
import { listenForPresses, playPressSound } from "./sound.js";

/**
 * Wires up index.html and shows the screen its address names, with
 * `startBoard` starting each board's game (app-main.ts hands in the real
 * one). Returns the stack, for tests to drive.
 */
export function startApp(startBoard: StartGame): ScreenStack {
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
        return player
          ? createGamesScreen(
              template("games-template"),
              player,
              {
                back: () => void stack.back(),
                createGame: () => void stack.push({ screen: "create-game" }),
                loadGames: async () => {
                  // The indicator's label comes out of the string table,
                  // which loads with the menu.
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
              },
              playPressSound,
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
              },
              playPressSound,
            )
          : createHome();
      case "new-game":
        // The team names come out of the string table, which loads with
        // the menu, and the teams out of civs.xml.
        await menu;
        return player
          ? createSelectTeamScreen(
              template("select-team-template"),
              {
                opponent: route.opponent,
                teams: [...(await loadCivs(PATHS.civs)).values()].map(
                  (civ) => ({
                    name: civ.name,
                    displayName: lookupString(`Civ_${civ.name}_DisplayName`),
                    emblem: PATHS.data(civ.emblem),
                  }),
                ),
                currentGames: listOnlineGames(browserSignInDeps()).then(
                  (answer) =>
                    answer.ok
                      ? activeGamesWith(answer.value, route.opponent)
                      : null,
                ),
              },
              {
                back: () => void stack.back(),
                create: (team) =>
                  hud
                    .during(
                      startOnlineGame(
                        browserSignInDeps(),
                        route.opponent,
                        team,
                      ),
                      "Creating",
                    )
                    .then((answer) => {
                      if (answer.ok) {
                        // As the original's gameCreated: back to the games
                        // list, where the new game is.
                        void stack.backTo({ screen: "games" });
                        return undefined;
                      }
                      signOutIf(answer);
                      return answer.message;
                    }),
              },
              playPressSound,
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
            {
              leave: () => void stack.back(),
              replaceWith: (next) => void stack.replace(next),
            },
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
