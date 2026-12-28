// A board - a challenge's, or a two-player match's - as a screen of the app
// (see app.ts). The iPad app pushes
// its board onto the same navigation stack as its menus, fully built before
// it slides in (see re/README.md "iOS board loading"): so this resolves only
// once the game is loaded and its first frame drawn, and the stack slides
// it in after that. Everything the player sees on it is drawn by the game
// itself - see bootstrap.ts.
import type { BoardScreen, GameOptions, RunningGame } from "./bootstrap.js";
import { DomUI } from "./dom-ui.js";
import type { Screen } from "./screen-stack.js";

/** Starts a game in a board screen - bootstrap.ts's startGame, which the app loads only once it's needed. */
export type StartGame = (options: GameOptions) => Promise<RunningGame>;

/** A board screen: a screen whose game can be told the player's games have changed (RunningGame.gamesChanged) - none for a board that never loaded. */
export interface BoardScreenOf extends Screen {
  gamesChanged?(): void;
}

/** Where a board screen can go: back, or on to another board in its place. */
export type BoardActions = Omit<BoardScreen, "element">;

/** Which game a board screen plays: a puzzle, or a match on a game board, and the team fielded - see GameOptions. */
export type BoardGame = Pick<
  GameOptions,
  | "puzzleId"
  | "matchBoard"
  | "civName"
  | "tiles"
  | "submit"
  | "resign"
  | "notice"
  | "yourTurn"
  | "player"
  | "opponentCivName"
  | "colors"
  | "avatars"
  | "playerName"
  | "opponentName"
  | "turnNumber"
  | "opponentHolding"
  | "opponentTiles"
  | "lastTurn"
  | "ending"
  | "nextGame"
  | "rematch"
>;

/**
 * Builds `game`'s board from `template` (index.html's #board-template)
 * and starts it with `start`. Its back button, and the "Back" on the
 * card a win brings up, both `leave`; the card's "Next Challenge" has it
 * `replaceWith` the next board. Leaving the stack stops the game.
 *
 * A game that won't load still gives a screen, showing why in its dialog
 * box - a tap on which leaves, since there's no board to draw a back
 * button on.
 */
export async function createBoardScreen(
  template: HTMLTemplateElement,
  game: BoardGame,
  actions: BoardActions,
  start: StartGame,
): Promise<BoardScreenOf> {
  const element = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  try {
    const { stop, shown, hidden, gamesChanged } = await start({
      ...game,
      screen: { element, ...actions },
    });
    return {
      element,
      dispose: stop,
      onShown: shown,
      onHide: hidden,
      gamesChanged,
    };
  } catch (error) {
    console.error(error);
    new DomUI(element).showDialog(
      `Failed to load: ${(error as Error).message}`,
      { vAlign: "Center", background: null, tapToClose: true },
      () => actions.leave(),
    );
    return { element };
  }
}
