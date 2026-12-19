import type { Unit } from "./state.js";

// Who has won a match: the original's winner check, Game's FUN_0045ba00 in
// the Steam build (re/README.md "Winning a match"). Its Submit asks it
// whether the turn wins ("Submit Victory!"), and once the turn's ended, it
// says how the game ended for the player who sent it. The remake's server
// asks it of every turn sent, and the board of the turn about to be sent.

/**
 * How a match was won (the check's out-parameter): the loser's crystals
 * gone (1), or the loser out of units (2).
 */
export type WonBy = "crystals" | "units";

/** A match's winner (a seat, 0 or 1) and how they won. */
export interface Win {
  winner: number;
  by: WonBy;
}

/** A unit, as far as the check needs one. */
export type StandingUnit = Pick<
  Unit,
  "player" | "typeName" | "hp" | "knockedOut"
>;

/** What the check looks at. */
export interface Standing<U extends StandingUnit = StandingUnit> {
  /** The units on the board. */
  units: readonly U[];
  /**
   * Whether `unit` is in its side's victory pool: the crystals a board
   * places with `victoryHealthPool="true"`.
   */
  inPool(unit: U): boolean;
  /**
   * Whether each seat still holds a unit that keeps it in the game (see
   * keepsPlayerInGame) in its rack or its chest - which only the server
   * knows of the opponent's.
   */
  holding: readonly [boolean, boolean];
  /** Which turn of the match it is, from 1 (Game `+0xa80`). */
  turn: number;
  /** Whether a type keeps its player in the game: `<KeepsPlayerInGame/>`, which every hero has. */
  keepsPlayerInGame(typeName: string): boolean;
  /** settings.xml's `<useVictoryHealthPool>`. */
  useVictoryHealthPool: boolean;
}

/**
 * Who has won, if anyone, as FUN_0045ba00 works it out. Only with
 * `useVictoryHealthPool` on (with it off, nobody ever does). A side whose
 * pool's HP - its crystals still on the board, added up (FUN_004882e0) -
 * is down to 0 has lost, by its crystals; when both are, the last seat
 * looked at decides, as the original's loop does. Otherwise, from the
 * match's second turn (FUN_0045a7d0 skips the first), a side is out of
 * units when it has none that keep it in the game standing on the board
 * (knocked out doesn't count) and holds none in its rack or chest
 * (FUN_004881b0); with exactly one side left with units, it has won.
 *
 * Not ported: the units check's guard for a chest the two sides share
 * (settings.xml's `<splitTileChest>` is on, and every game deals each
 * side its own).
 */
export function winnerOf<U extends StandingUnit>(
  standing: Standing<U>,
): Win | null {
  if (!standing.useVictoryHealthPool) return null;
  let crystals: Win | null = null;
  for (const seat of SEATS) {
    const pool = standing.units
      .filter((unit) => unit.player === seat && standing.inPool(unit))
      .reduce((sum, unit) => sum + unit.hp, 0);
    if (pool <= 0) crystals = { winner: 1 - seat, by: "crystals" };
  }
  if (crystals) return crystals;
  if (standing.turn <= 1) return null;
  const left = SEATS.filter(
    (seat) =>
      standing.holding[seat] ||
      standing.units.some(
        (unit) =>
          unit.player === seat &&
          !unit.knockedOut &&
          standing.keepsPlayerInGame(unit.typeName),
      ),
  );
  return left.length === 1 ? { winner: left[0]!, by: "units" } : null;
}

const SEATS = [0, 1] as const;
