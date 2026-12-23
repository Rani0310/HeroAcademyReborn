// Settings, behind the home screen's gear: the original's
// AccountLandingViewController. Its left column is the account - Create
// Account and Login when signed out, Set Password and Log Out when signed in
// - with Credits and About below it; its right column is the game's options.
// The layout is index.html's (#settings-template, .settings-* styles).
import type { Player, SignInStart } from "./account.js";
import type { Screen } from "./screen-stack.js";
import { lookupString } from "./strings.js";
import { toaster } from "./toast.js";

/**
 * The original's press sounds here. Its own buttons are Button215s, whose
 * setup keeps the home menu's press as theirs (0x26f77a) - the screen never
 * gives them another. Back and News are its NavBar's (re/README.md "iOS
 * challenge-list press sounds"): BackButton2's, and newsButtonPressed's.
 */
const SOUNDS = {
  back: "sound/UI_Front_End_Back_Option.mp3",
  news: "sound/Generic_Push_Button.mp3",
  press: "sound/UI_Front_End_Select.mp3",
};

/** What the buttons with nothing behind them yet say. */
export const NOT_BUILT = new Map([
  ["news", "News isn't built yet."],
  ["set-password", "Changing your password isn't built yet."],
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
  /** Whether sound is on (asked each time the screen shows). */
  soundOn(): boolean;
  /** The Sound button: turns sound on or off. */
  setSoundOn(on: boolean): void;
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

  // As the original's updateSoundButton (0x25be4d): the Sound button says
  // whether sound is on, in the string table's words.
  const soundButton = find('[data-action="sound"]');
  const showSound = () => {
    const label = actions.soundOn() ? "Sound: ON" : "Sound: OFF";
    soundButton.textContent = lookupString(label, label);
  };
  showSound();

  find(".settings-back").addEventListener("click", () => {
    pressSound(SOUNDS.back);
    actions.back();
  });
  for (const button of element.querySelectorAll<HTMLElement>("[data-action]")) {
    // Matched on [data-action], so it's always there.
    const action = button.dataset.action as string;
    button.addEventListener("click", () => {
      if (action === "sound") {
        // Turned over before its press sound, as the original's: its
        // buttons (Button215) play theirs after the nib's action has run
        // (playPressedSound, added in awakeFromNib, 0x26fb36), through the
        // player the sound setting gates. So turning sound off is silent,
        // and turning it on is heard.
        actions.setSoundOn(!actions.soundOn());
        showSound();
        pressSound(SOUNDS.press);
        return;
      }
      pressSound(action === "news" ? SOUNDS.news : SOUNDS.press);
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
    // out on the screens above it, or turned sound off in another tab.
    onShow: () => {
      showAccount();
      showSound();
    },
    dispose: () => toast.dispose(),
  };
}
