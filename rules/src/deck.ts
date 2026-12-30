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

/**
 * A seeded random source (mulberry32): the same `seed` always replays the
 * same sequence, so a deal can be reproduced exactly - which is what makes
 * the deck test rig (deck-sandbox.html) and any future AI search or replay
 * checkable rather than "run it again and hope".
 */
export function makeRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A dock rack: one entry per slot, `null` where the slot is empty. Slots
 * are fixed - playing the leftmost tile leaves a gap where it was rather
 * than sliding the others down, and that gap is what the next refill
 * fills.
 */
export type Rack = (string | null)[];

/** The deck and rack after tiles moved between them. */
export interface DeckDraw {
  /** What's left of the pile, in its original order minus what was taken. */
  deck: string[];
  /** The rack, with drawn tiles in their slots. */
  hand: Rack;
  /** What was drawn this time, and which slot each tile went into. */
  drawn: { slot: number; tile: string }[];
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
  // The deck isn't empty and `index` is inside it, so this always yields a
  // tile - asserted rather than defended against, which would leave a
  // branch nothing can ever take.
  const tile = remaining.splice(index, 1)[0] as string;
  return { deck: remaining, tile };
}

/**
 * Fills every empty slot in `rack` from `deck`, up to `rackSize` - what
 * happens at the end of a turn. Gaps are filled left to right, so a tile
 * played out of the middle is replaced where it stood. Stops early when
 * the deck runs out, leaving the remaining slots empty.
 *
 * `swapped` names the tiles put back through the door this turn, each as
 * often as it went back. The original's fill (0x4592c0) skips them: its
 * skip list takes the tile of every Swap in the turn's actions (Game+0x50,
 * 0x4593b8). So a tile swapped away doesn't come straight back out. The
 * chest only holds names, so one copy of the deck's per swapped tile is
 * left out of each draw - which copy can't matter. When a draw finds
 * nothing else left, the original clears its list and draws again, and
 * so does this, for the rest of the fill.
 */
export function refillHand(
  deck: readonly string[],
  rack: Rack,
  rackSize: number,
  rng: Rng,
  swapped: readonly string[] = [],
): DeckDraw {
  let remaining = [...deck];
  let skipping = swapped;
  const filled: Rack = [...rack];
  while (filled.length < rackSize) filled.push(null);
  const drawn: { slot: number; tile: string }[] = [];
  for (let slot = 0; slot < rackSize; slot++) {
    if (filled[slot] != null) continue;
    let drawable = notSkipped(remaining, skipping);
    if (drawable.length === 0 && skipping.length > 0) {
      skipping = [];
      drawable = notSkipped(remaining, skipping);
    }
    if (drawable.length === 0) break;
    const pick = Math.min(
      Math.floor(rng() * drawable.length),
      drawable.length - 1,
    );
    // `pick` is inside `drawable`, and each entry is an index of a tile
    // still in `remaining` - asserted, as drawTile does.
    const tile = remaining.splice(drawable[pick] as number, 1)[0] as string;
    filled[slot] = tile;
    drawn.push({ slot, tile });
  }
  return { deck: remaining, hand: filled, drawn };
}

/**
 * The indices of `deck`'s tiles a draw may take: all but one copy per
 * entry in `skipped` (the first copies - they're all alike).
 */
function notSkipped(
  deck: readonly string[],
  skipped: readonly string[],
): number[] {
  const left = [...skipped];
  return deck.flatMap((tile, index) => {
    const at = left.indexOf(tile);
    if (at < 0) return [index];
    left.splice(at, 1);
    return [];
  });
}

/**
 * The tiles kept out of an opening rack, by name: the Shaolin's bamboo
 * blocker, the only one in the original, and the remake's own two, the
 * Shardbound's Crystal Spire and the Wildwood's Sapling. Each is a `<Type>unit</Type>` like any hero, but
 * the opening deal (rack fill 0x4592c0, with its "initial" flag set)
 * puts every bamboo tile in the deck on a skip list before it draws.
 */
export const OPENING_RACK_SKIPPED: readonly string[] = [
  "bamboo",
  "sb-spire",
  "ww-sapling",
];

/**
 * Deals a game's opening rack of `rackSize` tiles from a team's whole
 * `deck`, the way the original's rack fill (0x4592c0) does it at the start
 * of a match:
 *
 * - The first `forcedUnits` draws (settings.xml's
 *   `<initialUnitWeighting>`, 3) only take tiles `isUnit` says are units
 *   (`<Type>unit</Type>`). A forced draw that finds no unit is just used
 *   up: the slot is filled by the next draw instead.
 * - The rest take any tile.
 * - No draw takes OPENING_RACK_SKIPPED, until a free draw finds
 *   nothing else left. Then the original clears its skip list and draws
 *   again, and so does this.
 * - The rack fills from slot 0 up, so the units are dealt into the
 *   leftmost slots, and then the whole rack is shuffled (shuffleRack, the
 *   original's 0x4596a8). So the units end up anywhere on it.
 *
 * The original takes the topmost matching tile of a shuffled deck. Here
 * each draw is one uniform pick among the matching tiles, which comes out
 * the same.
 *
 * Only an opening deal is like this: the end-of-turn fill (refillHand)
 * draws any tile but the ones swapped away that turn.
 */
export function dealOpeningRack(
  deck: readonly string[],
  rackSize: number,
  forcedUnits: number,
  isUnit: (tile: string) => boolean,
  rng: Rng,
): DeckDraw {
  let remaining = [...deck];
  const dealt: Rack = Array.from({ length: rackSize }, () => null);
  let forced = forcedUnits;
  let skipping = true;
  let slot = 0;
  while (slot < rackSize) {
    const unitsOnly = forced > 0;
    if (unitsOnly) forced--;
    const matching = remaining.flatMap((tile, index) =>
      (skipping && OPENING_RACK_SKIPPED.includes(tile)) ||
      (unitsOnly && !isUnit(tile))
        ? []
        : [index],
    );
    if (matching.length === 0) {
      if (unitsOnly) continue;
      if (!skipping) break;
      skipping = false;
      continue;
    }
    const pick = Math.min(
      Math.floor(rng() * matching.length),
      matching.length - 1,
    );
    // `pick` is inside `matching`, and each entry is an index of a tile
    // still in `remaining` - asserted, as drawTile does.
    dealt[slot] = remaining.splice(matching[pick] as number, 1)[0] as string;
    slot++;
  }
  const hand = shuffleRack(dealt, rng);
  const drawn = hand.flatMap((tile, at) =>
    tile === null ? [] : [{ slot: at, tile }],
  );
  return { deck: remaining, hand, drawn };
}

/**
 * Shuffles a rack's slots, empty ones too, the way the original does the
 * opening rack (FUN_00454910): from the last slot down to the second, each
 * swaps places with a slot picked uniformly from the first up to itself
 * (Fisher-Yates). Returns a new rack; `rack` is left as it was.
 */
export function shuffleRack(rack: Rack, rng: Rng): Rack {
  const shuffled = [...rack];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.min(Math.floor(rng() * (i + 1)), i);
    [shuffled[i], shuffled[j]] = [
      shuffled[j] as string | null,
      shuffled[i] as string | null,
    ];
  }
  return shuffled;
}

/**
 * Puts the hand tile at `handIndex` back into the chest - dropping a dock
 * tile into the door, which costs settings.xml's `<defaultActionCost
 * type='Swap'>` (1 AP; charging it is the caller's job).
 *
 * No replacement is drawn here. The slot simply sits empty for the rest
 * of the turn: the door holds the tile, and only when the turn ends does
 * the rack refill (refillHand), tiles flying back out of the door into
 * the gaps.
 * That refill doesn't take the tiles swapped away this turn, unless
 * nothing else is left (refillHand's `swapped`). On a later turn they can
 * come back out, since they went back into the same pile everything else
 * is drawn from.
 *
 * A slot that isn't on the rack, or is already empty, changes nothing.
 */
export function returnTileToChest(
  deck: readonly string[],
  rack: Rack,
  slot: number,
): { deck: string[]; hand: Rack; returned: string | null } {
  const returned = rack[slot];
  if (slot < 0 || slot >= rack.length || returned == null) {
    return { deck: [...deck], hand: [...rack], returned: null };
  }
  // The slot stays, empty, until the turn ends and it's filled again.
  const kept: Rack = [...rack];
  kept[slot] = null;
  return { deck: [...deck, returned], hand: kept, returned };
}
