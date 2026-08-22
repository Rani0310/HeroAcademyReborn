// @ts-check
// Real localized strings, recovered from the Steam build's
// itactics/en.lproj/Localizable.strings - the iOS build's copy of this
// file is a compiled binary plist, unreadable as text, but the Windows
// build ships the same file as plain UTF-16 text. Full extracted copy at
// re/findings/Localizable_en.strings.txt (1623 entries) if more are
// needed later - these are just the ones currently used.

/** @type {Object<string, string>} */
const STRINGS = {
  Challenge_Goal_TeamKill: "Knock out all the enemy heroes to win!",
  Challenge_Defeat_NoAP: "You've run out of action points! Try again!",
};

/** @param {string} key @returns {string} */
export function lookupString(key) {
  return STRINGS[key] ?? `[${key}]`;
}
