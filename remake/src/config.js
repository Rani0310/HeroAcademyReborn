// @ts-check
// Central place for every path/constant the rest of the app needs.
// Data files are never copied - they're fetched directly from the
// original extracted app bundle, which we treat as a read-only assets
// folder for this project.
const ASSET_ROOT = "../Payload/itactics.app";

export const PATHS = {
  database: `${ASSET_ROOT}/database.xml`,
  civs: `${ASSET_ROOT}/civs.xml`,
  settings: `${ASSET_ROOT}/settings.xml`,
  /** @param {string} name @returns {string} */
  puzzle: (name) => `${ASSET_ROOT}/Puzzles/${name}.xml`,
};

// The puzzle this prototype plays. See remake/README.md for how to add more.
export const ACTIVE_PUZZLE = "challenge000";

// The player index the person playing controls (challenge000 preplaces
// the dark elf side as player 0 - see re/README.md for the DSL this
// comes from).
export const HUMAN_PLAYER = 0;

export const BOARD_PIXEL_WIDTH = 720;
