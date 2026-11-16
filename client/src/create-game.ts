// Create Game, behind the games screen's Create Game: the original's
// SelectGameTypeViewController, where the player says how to find an
// opponent - by typing their nickname, at random, or among Facebook
// friends. The layout is index.html's (#create-game-template,
// .create-game-* styles).
//
// By nickname is the one built so far. As in the original, the nickname is
// sent with the keyboard's Go (textFieldShouldReturn, which does nothing
// with the field empty), and the server is asked whether there's such a
// player (validateUsernameWorker) before the team picker opens for a game
// with them, under their own spelling of their nickname.
import type { Answer } from "./online.js";
import type { Screen } from "./screen-stack.js";
import { toaster } from "./toast.js";

const SOUNDS = {
  back: "sound/UI_Front_End_Back_Option.mp3",
  press: "sound/Generic_Push_Button.mp3",
};

/** What the buttons with nothing behind them yet say. */
export const NOT_BUILT = new Map([
  ["news", "News isn't built yet."],
  ["random", "Random opponents aren't built yet."],
  ["facebook", "Challenging Facebook friends isn't built yet."],
]);

/** What Create Game can ask the rest of the app to do. */
export interface CreateGameActions {
  back(): void;
  /**
   * Asks the server about the player called `nickname`: their nickname as
   * they spell it, or what to tell the player instead. The app shows the
   * "Validating Nickname..." indicator while it asks.
   */
  lookUp(nickname: string): Promise<Answer<string>>;
  /**
   * Opens the team picker for a game against `opponent`, or answers with
   * what to tell the player instead (while the team picker isn't built).
   */
  pickTeam(opponent: string): string | undefined;
}

/** Builds Create Game from index.html's #create-game-template. */
export function createCreateGameScreen(
  template: HTMLTemplateElement,
  actions: CreateGameActions,
  pressSound: (name: string) => void,
): Screen {
  const element = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  const find = <T extends HTMLElement>(selector: string) =>
    element.querySelector<T>(selector)!;
  const toast = toaster(find(".toast"));
  const field = find<HTMLInputElement>(".create-game-field");
  let asking = false;

  find(".create-game-back").addEventListener("click", () => {
    pressSound(SOUNDS.back);
    actions.back();
  });
  find(".create-game-news").addEventListener("click", () => {
    pressSound(SOUNDS.press);
    toast.show(NOT_BUILT.get("news")!);
  });
  // The original's MediumButtons here are given no sound, so they're silent.
  for (const button of element.querySelectorAll<HTMLElement>(
    ".create-game-button",
  )) {
    button.addEventListener("click", () => {
      toast.show(NOT_BUILT.get(button.dataset.action as string)!);
    });
  }

  // Go, from the keyboard (a form's submit, so Enter does it too).
  find("form").addEventListener("submit", (event) => {
    event.preventDefault();
    // As typed: the original only checks the field isn't empty.
    const nickname = field.value;
    if (nickname === "" || asking) return;
    asking = true;
    field.blur();
    void actions.lookUp(nickname).then((answer) => {
      asking = false;
      const message = answer.ok ? actions.pickTeam(answer.value) : answer.message;
      if (message !== undefined) toast.show(message);
    });
  });

  return { element, dispose: () => toast.dispose() };
}
