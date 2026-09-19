// The tile deck a player draws their dock/hand from.
//
// Each civ ships a fixed allocation of tiles in civs.xml - the humans get
// 3 knights, 3 archers, 3 wizards, 3 clerics, 1 ninja, 2 infernos and a
// spread of gear, 28 in all - and a player's hand (settings.xml's
// <tileRackWidth>, 6) is topped back up from what's left of that pile.
// Tiles come out at random and the pile is never replenished: the
// original's own tutorial line for this screen is "Receive tiles randomly
// until empty".
//
// Everything here is pure - each function returns new arrays rather than
// touching what it's given - so a caller (and a future AI search) can hold
// on to earlier states. Randomness is injected, never reached for
// directly, so a game can be replayed from a seed and the tests can pin
// exact draws.

/** A source of randomness in [0, 1), e.g. `Math.random`. */
export type Rng = () => number;

/** The deck and hand after tiles moved between them. */
export interface DeckDraw {
  /** What's left of the pile, in its original order minus what was taken. */
  deck: string[];
  /** The hand, with any drawn tiles appended. */
  hand: string[];
  /** Tile type names drawn this time, in the order they came out. */
  drawn: string[];
}

/**
 * Expands a civ's `<tileAllocation>` into the flat pile it describes:
 * `[["knight", 3], ["ninja", 1]]` -> `["knight", "knight", "knight",
 * "ninja"]`. A count below 1 contributes nothing.
 */
export function buildDeck(
  allocation: Iterable<readonly [string, number]>,
): string[] {
  const deck: string[] = [];
  for (const [name, count] of allocation) {
    for (let i = 0; i < count; i++) deck.push(name);
  }
  return deck;
}

/** Takes one tile from a random position in `deck`. Returns nulls when the deck is empty. */
export function drawTile(
  deck: readonly string[],
  rng: Rng,
): { deck: string[]; tile: string | null } {
  if (deck.length === 0) return { deck: [...deck], tile: null };
  const index = Math.min(Math.floor(rng() * deck.length), deck.length - 1);
  const remaining = [...deck];
  const [tile] = remaining.splice(index, 1);
  return { deck: remaining, tile: tile ?? null };
}

/**
 * Tops `hand` back up to `handSize` from `deck` - what happens at the end
 * of a turn. Stops early when the deck runs out, so a late-game hand just
 * gets smaller; a hand already at (or over) `handSize` draws nothing.
 */
export function refillHand(
  deck: readonly string[],
  hand: readonly string[],
  handSize: number,
  rng: Rng,
): DeckDraw {
  let remaining = [...deck];
  const filled = [...hand];
  const drawn: string[] = [];
  while (filled.length < handSize) {
    const result = drawTile(remaining, rng);
    if (result.tile === null) break;
    remaining = result.deck;
    filled.push(result.tile);
    drawn.push(result.tile);
  }
  return { deck: remaining, hand: filled, drawn };
}

/**
 * Swaps the hand tile at `handIndex` for another - dropping a dock tile
 * into the door, which costs settings.xml's `<defaultActionCost
 * type='Swap'>` (1 AP; charging it is the caller's job). The discarded
 * tile goes back into the deck before the replacement is drawn, so it can
 * come back out again.
 *
 * UNVERIFIED: that the tile returns to the deck (rather than being binned)
 * isn't something the binary has been read for yet - it's what "swap"
 * implies and it keeps the deck's tile counts honest, but treat it as a
 * guess until someone checks. `returned` is that tile either way.
 *
 * A `handIndex` that isn't in the hand changes nothing.
 */
export function swapTile(
  deck: readonly string[],
  hand: readonly string[],
  handIndex: number,
  rng: Rng,
): DeckDraw & { returned: string | null } {
  if (handIndex < 0 || handIndex >= hand.length) {
    return { deck: [...deck], hand: [...hand], drawn: [], returned: null };
  }
  const kept = [...hand];
  const [returned] = kept.splice(handIndex, 1);
  const result = drawTile([...deck, returned as string], rng);
  return {
    deck: result.deck,
    // The replacement lands in the slot the swapped tile just left, rather
    // than at the end - the dock is a fixed row of slots, not a queue.
    hand:
      result.tile === null
        ? kept
        : [...kept.slice(0, handIndex), result.tile, ...kept.slice(handIndex)],
    drawn: result.tile === null ? [] : [result.tile],
    returned: returned ?? null,
  };
}
