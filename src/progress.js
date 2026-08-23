// @ts-check
// Tracks which challenges the player has actually beaten, in localStorage
// (per-browser, not synced anywhere - fine for a local prototype with no
// accounts yet). Keyed by challenge id, e.g. "challenge000" (matches
// config.js's ACTIVE_PUZZLE / the puzzle XML's filename).

const STORAGE_PREFIX = "heroacademy:completed:";

/** @param {string} challengeId @returns {boolean} */
export function isCompleted(challengeId) {
  try {
    return localStorage.getItem(STORAGE_PREFIX + challengeId) === "1";
  } catch {
    return false; // private browsing etc. can throw on storage access
  }
}

/** @param {string} challengeId */
export function markCompleted(challengeId) {
  try {
    localStorage.setItem(STORAGE_PREFIX + challengeId, "1");
  } catch {
    // no persistence available - completion just won't be remembered
  }
}
