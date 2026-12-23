// Where a finished challenge can send the player: on to the next one in
// its division, or back to the list it was picked from. Both come out of
// challengesCategories.xml - the same file the menu is built from (see
// challenges.ts), so the running order here is the one the menu shows and
// nothing about it is hardcoded.
import { loadChallengeCategories } from "./data-loader.js";
import { PATHS } from "./config.js";
import type { Route } from "./routes.js";

/**
 * One button on the end-of-challenge card, and what pressing it does.
 * `size` is which of the card's two buttons it is: the large one (the
 * next challenge) or the small one under it (back to the list) - see
 * index.html's #ending-choices.
 */
export interface EndingChoice {
  label: string;
  size: "large" | "small";
  choose(): void;
}

/**
 * The board of the challenge that follows `challengeId` in its own
 * division, the menu screen that division is on, and whether the division
 * is the tutorials.
 *
 * `next` is null for the last challenge of a division (there is nothing to
 * go on to) and for a puzzle that is in no division at all - a sandbox
 * rig's, say. `back` falls back to the menu's top level in that same
 * case, which is never a dead end.
 */
export async function resolveEnding(challengeId: string): Promise<{
  next: Route | null;
  back: Route;
  tutorial: boolean;
}> {
  const categories = await loadChallengeCategories(
    PATHS.challengeCategories,
    PATHS.tutorialCategories,
  );
  for (const category of categories) {
    const index = category.puzzleIds.indexOf(challengeId);
    if (index === -1) continue;
    const next = category.puzzleIds[index + 1];
    return {
      next: next ? { screen: "board", pack: category.id, puzzle: next } : null,
      back: { screen: "challenges", pack: category.id },
      tutorial: category.tutorial,
    };
  }
  return {
    next: null,
    back: { screen: "challenges", pack: null },
    tutorial: false,
  };
}
