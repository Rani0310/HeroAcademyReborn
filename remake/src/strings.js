// @ts-check
// The original's localized dialog text lives in a compiled (binary plist)
// Localizable.strings we couldn't read as text, so challenge dialog copy
// is not recovered. These are readable placeholders keyed by the same
// string keys the puzzle XML references - swap in real text if it's ever
// found/extracted properly.

/** @type {Object<string, string>} */
const STRINGS = {
  Challenge_Goal_TeamKill: "Knock out all 4 enemy units before you run out of Action Points!",
  Challenge_Defeat_NoAP: "Out of Action Points! Hit Reset to try again.",
};

/** @param {string} key @returns {string} */
export function lookupString(key) {
  return STRINGS[key] ?? `[${key}]`;
}
