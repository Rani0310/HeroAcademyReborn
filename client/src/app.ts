// The app: the home screen, the challenge menus and the board as screens of
// one page, index.html, sliding over one another the way the iPad app's do
// (see screen-stack.ts and routes.ts).
import { mustGetElement } from "./dom-ui.js";
import { ScreenStack, iosSlide } from "./screen-stack.js";
import type { Screen } from "./screen-stack.js";
import { routeFromSearch } from "./routes.js";
import type { Route } from "./routes.js";
import { createHomeScreen, menuMusic } from "./home.js";
import { createLoginScreen } from "./login.js";
import {
  browserSignInDeps,
  forgetPlayer,
  signInFailedMessage,
  rememberedPlayer,
  rememberPlayer,
  signIn,
} from "./account.js";
import { createGamesScreen } from "./games.js";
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
  // gets to its games after signing in, until the page closes.
  let player = rememberedPlayer();
  let signingIn = false;

  /**
   * Signs in on the sign-in server's page, straight from the press (Play,
   * or settings' Login and Create Account), and remembers who it was.
   * Answers with what to tell the player if it didn't work out - and does
   * nothing while a sign-in's window is already open.
   */
  const signInHere = async (): Promise<string | undefined> => {
    if (signingIn) return undefined;
    signingIn = true;
    const result = await signIn(undefined, browserSignInDeps());
    signingIn = false;
    if (!result.ok) return signInFailedMessage(result.reason);
    player = result.player;
    rememberPlayer(result.player);
    return undefined;
  };

  const createLogin = () =>
    createLoginScreen(
      template("login-template"),
      {
        back: () => void stack.back(),
        signIn: (email) => signIn(email, browserSignInDeps()),
        // On to their games, in the welcome screen's place: back from them
        // goes home, not to signing in again.
        signedIn: (signedIn) => {
          player = signedIn;
          rememberPlayer(signedIn);
          void stack.replace({ screen: "games" });
        },
      },
      playPressSound,
    );

  const create = async (route: Route): Promise<Screen> => {
    switch (route.screen) {
      case "home":
        return createHomeScreen(
          template("home-template"),
          {
            // Signed out, signing in comes first.
            play: async () => {
              const problem = player ? undefined : await signInHere();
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
      case "login":
        return createLogin();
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
        // couldn't remember who signed in) shows the welcome screen.
        return player
          ? createGamesScreen(
              template("games-template"),
              player,
              { back: () => void stack.back() },
              playPressSound,
            )
          : createLogin();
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
        // The indicator's label comes out of the string table, which loads
        // with the menu.
        await menu;
        // Built behind the "Loading Game..." indicator, over whatever was
        // on screen, then slid in finished (see board-screen.ts) - or, for
        // Next Challenge, put in the old board's place.
        return hud.during(
          createBoardScreen(
            template("board-template"),
            route.puzzle,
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
  void stack.start(
    first.screen === "games" && !player ? { screen: "login" } : first,
  );
  return stack;
}
