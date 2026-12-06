// The signed-in player's games: the original's GamesViewController, which
// is where Play leads once they're signed in - the header with
// "<nickname>'s Games" and its four buttons, the side rails, the background,
// and the games list as a player with no games yet sees it: the "Your
// turn" tab with their avatar, "Create Your First Game" and "Start a Game!"
// (index.html's #games-template and .games-* styles). Games themselves need
// a game server to fill the list.
import type { Player } from "./account.js";
import type { Screen } from "./screen-stack.js";
import { toaster } from "./toast.js";

const SOUNDS = {
  back: "sound/UI_Front_End_Back_Option.mp3",
  press: "sound/Generic_Push_Button.mp3",
};

/**
 * What the buttons with nothing behind them yet say. "Create Your First
 * Game" and "Start a Game!"'s Create Game are the header's Create Game
 * (the original's createGameButtonPressed), so they say the same.
 */
export const NOT_BUILT = new Map([
  ["news", "News isn't built yet."],
  ["create-game", "Creating a game isn't built yet."],
  ["quick-game", "Quick games aren't built yet."],
  ["challenge-friends", "Challenging Facebook friends isn't built yet."],
  ["invite-followers", "Inviting Twitter followers isn't built yet."],
  ["avatar", "Changing your avatar isn't built yet."],
]);

/** What the games screen can ask the app's navigation stack to do. */
export interface GamesActions {
  back(): void;
}

/** Builds the games screen for `player` from index.html's #games-template. */
export function createGamesScreen(
  template: HTMLTemplateElement,
  player: Player,
  actions: GamesActions,
  pressSound: (name: string) => void,
): Screen {
  const element = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  const find = <T extends HTMLElement>(selector: string) =>
    element.querySelector<T>(selector)!;
  const toast = toaster(find(".toast"));

  // The original's "%@'s Games" (GamesViewController's reloadTable).
  find(".games-title").textContent = `${player.nickname}'s Games`;

  find(".games-back").addEventListener("click", () => {
    pressSound(SOUNDS.back);
    actions.back();
  });
  for (const button of element.querySelectorAll<HTMLElement>("[data-action]")) {
    // Matched on [data-action], so it's always there.
    const message = NOT_BUILT.get(button.dataset.action as string)!;
    button.addEventListener("click", () => {
      pressSound(SOUNDS.press);
      toast.show(message);
    });
  }

  return { element, dispose: () => toast.dispose() };
}
