// Starting armies for versus mode.
//
// The real game has no fixed army per board - each player drafts a hand of
// tiles and deploys them over the match. There's no hand/deploy system in
// the rules engine yet, so versus mode instead drops a fixed 6-unit
// faction roster onto each side's back tiles at the start. Rosters are a
// reasonable "one of each role" spread, no items (items aren't modelled).

export type Faction =
  "humans" | "darkelves" | "dwarves" | "orcs" | "shaolin" | "tf2";

export const FACTIONS: Faction[] = [
  "humans",
  "darkelves",
  "dwarves",
  "orcs",
  "shaolin",
  "tf2",
];

/** database.xml entity names, 6 per faction. */
export const ROSTERS: Record<Faction, string[]> = {
  humans: ["knight", "knight", "archer", "ninja", "wizard", "cleric"],
  darkelves: [
    "wraith",
    "wraith",
    "voidmonk",
    "impaler",
    "necromancer",
    "priestess",
  ],
  dwarves: ["paladin", "paladin", "gunner", "grenadier", "bazooka", "engineer"],
  orcs: ["warrior", "warrior", "axethrower", "chieftain", "shaman", "witch"],
  shaolin: [
    "sh-sword",
    "sh-sword",
    "sh-shadow",
    "sh-poisoner",
    "sh-taoist",
    "sh-monk",
  ],
  tf2: [
    "tf2a-soldier",
    "tf2a-heavy",
    "tf2a-demoman",
    "tf2a-pyro",
    "tf2a-sniper",
    "tf2a-medic",
  ],
};

export interface Placement {
  name: string;
  x: number;
  y: number;
  player: number;
}

/**
 * Places `roster` on `player`'s side of the board: player 0 fills the two
 * left columns, player 1 the two right columns (mirrored). Tiles already
 * taken (by a crystal) are skipped. Falls back to scanning inward if the
 * back columns can't hold everyone.
 */
export function placeArmy(
  roster: string[],
  player: number,
  boardWidth: number,
  boardHeight: number,
  taken: { x: number; y: number }[],
): Placement[] {
  const isTaken = (x: number, y: number) =>
    taken.some((t) => t.x === x && t.y === y);
  const columns =
    player === 0
      ? [1, 0, 2, 3]
      : [boardWidth - 2, boardWidth - 1, boardWidth - 3, boardWidth - 4];

  const slots: { x: number; y: number }[] = [];
  for (const x of columns) {
    for (let y = 0; y < boardHeight; y++) {
      if (x >= 0 && x < boardWidth && !isTaken(x, y)) slots.push({ x, y });
    }
  }

  return roster.slice(0, slots.length).map((name, i) => ({
    name,
    x: slots[i].x,
    y: slots[i].y,
    player,
  }));
}
