// A player's reinforcements: every tile they've still to play, the rack's
// and the chest's together, as the original's ReinforcementsLayer lists
// them (Steam 0x4a4850, iOS 0x337638 - see re/README.md "The
// reinforcements list"). Kept free of the DOM so it's testable on its own:
// bootstrap.ts opens the list, dom-ui.ts shows it.
import type { UnitStats } from "@heroacademy/rules";

/** One tile in the list. */
export interface Reinforcement {
  typeName: string;
  /** Its picture: the type's `<LargePortrait>`, under data/. */
  art: string;
}

/**
 * `tiles` as the list shows them: in database.xml's order (the original
 * sorts them by type id, 0x4a5330), one entry a tile. The rack and the
 * chest go in together, so the list never says which tiles are in hand.
 * An empty slot, and a type with no picture, have no place in it.
 */
export function reinforcements(
  tiles: readonly (string | null)[],
  database: ReadonlyMap<string, UnitStats>,
): Reinforcement[] {
  const held = tiles.filter((tile) => tile !== null);
  return [...database.values()].flatMap(({ name, largePortrait }) =>
    largePortrait === ""
      ? []
      : held
          .filter((tile) => tile === name)
          .map((typeName) => ({ typeName, art: largePortrait })),
  );
}
