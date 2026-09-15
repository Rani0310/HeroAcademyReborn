// Central place for every path/constant the rest of the app needs.
// Data files are never copied - they're fetched directly from the
// original extracted app bundle, which we treat as a read-only assets
// folder for this project. This is the Steam extraction (same root
// puppet-loader.ts already uses for all character/board art) - it's
// byte-identical to the iOS one for database.xml/civs.xml/settings.xml/
// every puzzle, so there's no reason to keep two copies of the game data;
// only the iOS-exclusive home/challenge-select screen chrome (Steam never
// shipped equivalent art for those two screens) still comes from
// Payload/itactics.app - see home.ts/challenges.ts/index.html.
const ASSET_ROOT = "HeroAcademySteam/data";

export const PATHS = {
  database: `${ASSET_ROOT}/database.xml`,
  civs: `${ASSET_ROOT}/civs.xml`,
  settings: `${ASSET_ROOT}/settings.xml`,
  puzzle: (name: string) => `${ASSET_ROOT}/Puzzles/${name}.xml`,
};

// Which puzzle challenge.html plays when its URL has no `?id=`
// (bookmarks/links predating multi-challenge support, and the "Challenge
// Collection" row in challenges.html, which still links bare). See
// activePuzzleId() below and challenge-list.html for picking a specific one.
export const DEFAULT_PUZZLE = "challenge000";

/**
 * The puzzle challenge.html should load: challenge.html?id=challenge042's
 * "challenge042", or DEFAULT_PUZZLE for a bare link. This is the one place
 * that reads the URL - everything downstream (data-loader.ts's loadPuzzle,
 * progress.ts's completion key) just takes the resulting id as a plain
 * string, the same as when only challenge000 existed.
 */
export function activePuzzleId(): string {
  return new URLSearchParams(location.search).get("id") ?? DEFAULT_PUZZLE;
}

// The player index the person playing controls (challenge000 preplaces
// the dark elf side as player 0 - see re/README.md for the DSL this
// comes from).
export const HUMAN_PLAYER = 0;
