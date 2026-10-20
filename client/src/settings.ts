// Settings, behind the home screen's gear: the original's
// AccountLandingViewController. Its left column is the account - Create
// Account and Login when signed out, Set Password and Log Out when signed in
// - with Credits and About below it; its right column is the game's options.
// The layout is index.html's (#settings-template, .settings-* styles).
import type { Player, SignInStart } from "./account.js";
import type { Screen } from "./screen-stack.js";
import { toaster } from "./toast.js";

const SOUNDS = {
  back: "sound/UI_Front_End_Back_Option.mp3",
  press: "sound/Generic_Push_Button.mp3",
};

/** What the buttons with nothing behind them yet say. */
export const NOT_BUILT = new Map([
  ["news", "News isn't built yet."],
  ["set-password", "Changing your password isn't built yet."],
  ["sound", "Turning the sound off isn't built yet."],
  ["partial-undo", "Partial Undo isn't built yet."],
  ["first-turn-ap", "First Turn AP isn't built yet."],
  ["credits", "Credits aren't built yet."],
  ["about", "About isn't built yet."],
]);

/** What the settings screen can ask the rest of the app to do. */
export interface SettingsActions {
  back(): void;
  /** Who's signed in right now (asked each time the screen shows). */
  player(): Player | null;
  /**
   * Create Account and Login: signs in on the sign-in server's page,
   * opening on signing up or signing in. Answers with anything the player
   * should be told.
   */
  signIn(start: SignInStart): Promise<string | undefined>;
  /** Log Out: this browser forgets who was signed in. */
  logOut(): void;
}

/** Builds the settings screen from index.html's #settings-template. */
export function createSettingsScreen(
  template: HTMLTemplateElement,
  actions: SettingsActions,
  pressSound: (name: string) => void,
): Screen {
  const element = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  const find = <T extends HTMLElement>(selector: string) =>
    element.querySelector<T>(selector)!;
  const toast = toaster(find(".toast"));
  const title = find(".settings-title");

  // As the original's setButtonsLoggedIn / setButtonsNotLoggedIn: the title
  // and which account buttons show follow who's signed in.
  const showAccount = () => {
    const player = actions.player();
    title.textContent = player ? `${player.nickname}'s Settings` : "Settings";
    for (const button of element.querySelectorAll<HTMLElement>("[data-when]")) {
      button.hidden =
        (button.dataset.when === "signed-in") !== (player !== null);
    }
  };
  showAccount();

  find(".settings-back").addEventListener("click", () => {
    pressSound(SOUNDS.back);
    actions.back();
  });
  for (const button of element.querySelectorAll<HTMLElement>("[data-action]")) {
    // Matched on [data-action], so it's always there.
    const action = button.dataset.action as string;
    button.addEventListener("click", () => {
      pressSound(SOUNDS.press);
      if (action === "create-account" || action === "login") {
        const start = action === "create-account" ? "sign-up" : "sign-in";
        void actions.signIn(start).then((message) => {
          if (message !== undefined) toast.show(message);
          showAccount();
        });
      } else if (action === "log-out") {
        actions.logOut();
        showAccount();
      } else {
        toast.show(NOT_BUILT.get(action)!);
      }
    });
  }

  return {
    element,
    // A covered settings screen is reused: someone may have signed in or
    // out on the screens above it.
    onShow: showAccount,
    dispose: () => toast.dispose(),
  };
}
