// Working out which civ (team) the player is fielding.
//
// A live game knows this outright - you pick a team before the match. A
// challenge or sandbox doesn't: its units and dock come from a puzzle file
// that never names a civ. So we recognise the team from what's on the
// board, by matching tile type names ("voidmonk", "knight", ...) against
// each civ's own <tileAllocation> in civs.xml.
//
// The civ decides the door art (Effects/DoorTF201 for the TF2 team,
// Effects/Door01 for everyone else), the dock art, and which deck the
// player's tiles are dealt from.

import type { CivInfo } from "./types.js";

/**
 * The civ whose deck best matches `typeNames` (a puzzle's units and dock
 * tiles), or null when nothing matches at all.
 *
 * Scored on distinct names, not every copy, so six knights don't outvote a
 * board full of different dark elves. Generic gear ("weapon", "scroll",
 * "resistHelm") appears in several civs' decks and so pulls every civ's
 * score up evenly - it's the civ-specific units that decide it. A tie goes
 * to whichever civ civs.xml lists first, keeping this deterministic.
 */
export function inferCiv(
  civs: Iterable<CivInfo>,
  typeNames: Iterable<string>,
): CivInfo | null {
  const wanted = new Set(typeNames);
  let best: CivInfo | null = null;
  let bestScore = 0;
  for (const civ of civs) {
    const deck = new Set(civ.deck);
    let score = 0;
    for (const name of wanted) if (deck.has(name)) score++;
    if (score > bestScore) {
      best = civ;
      bestScore = score;
    }
  }
  return best;
}

/** civs.xml's name for the TF2 team - the one civ with its own door and dock art. */
export const TF2_CIV = "tf2a";

/** The door puppet `civ` opens its tiles through - see loadAnimatedPuppet. */
export function doorPuppetPath(civ: CivInfo | null): string {
  return civ?.name === TF2_CIV ? "Effects/DoorTF201" : "Effects/Door01";
}

/** The dock/parapet art `civ` rests its tiles on. */
export function tileRackTexture(civ: CivInfo | null): string {
  return civ?.name === TF2_CIV ? "TileRackTF2.png" : "TileRack.png";
}
