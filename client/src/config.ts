// Central place for every path/constant the rest of the app needs.
// Data files are never copied - they're fetched directly from the
// original extracted app bundle, which we treat as a read-only assets
// folder for this project.
const ASSET_ROOT = "Payload/itactics.app";

export const PATHS = {
  database: `${ASSET_ROOT}/database.xml`,
  civs: `${ASSET_ROOT}/civs.xml`,
  settings: `${ASSET_ROOT}/settings.xml`,
  gameboards: `${ASSET_ROOT}/gameboards.xml`,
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
