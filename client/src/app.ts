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
import { browserSignInDeps, signIn } from "./account.js";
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

  const create = async (route: Route): Promise<Screen> => {
    switch (route.screen) {
      case "home":
        return createHomeScreen(
          template("home-template"),
          {
            openLogin: () => void stack.push({ screen: "login" }),
            openChallenges: () =>
              void stack.push({ screen: "challenges", pack: null }),
          },
          music,
          playPressSound,
        );
      case "login":
        return createLoginScreen(
          template("login-template"),
          {
            back: () => void stack.back(),
            signIn: (email) => signIn(email, browserSignInDeps()),
          },
          playPressSound,
        );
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
  void stack.start(routeFromSearch(location.search));
  return stack;
}
