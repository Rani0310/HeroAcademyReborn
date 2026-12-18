// Real localized text, read straight out of the game's own
// en.lproj/Localizable.strings (973 entries: UI labels, puzzle display
// names, the challenge goal/defeat dialog lines). Nothing is copied into
// this repo - same rule as every other data file, see config.ts.
//
// The Steam build ships it as a plain-text .strings file; the iOS build's
// copy of the same file is a compiled binary plist, unreadable as text, so
// Steam is the canonical one here (as it is for the rest of the game
// data). It shipped as UTF-16LE (Apple's genstrings writes that); the
// repo's copies are converted to UTF-8, text unchanged, so git can show
// changes to them.

const strings = new Map<string, string>();

// One `"key" = "value";` entry. `[^"]*` on the value side spans newlines,
// which a handful of long civ descriptions genuinely contain; anchoring the
// key to the start of a line is what skips the /* ... */ comment before
// every entry. No entry in the file escapes a quote, so there is no
// backslash handling to do.
const ENTRY = /^"([^"]*)"\s*=\s*"([^"]*)";/gm;

/** Parses an Apple `.strings` file body into key -> localized text. */
export function parseStrings(text: string): Map<string, string> {
  const parsed = new Map<string, string>();
  for (const [, key, value] of text.matchAll(ENTRY)) {
    // The original's code asks for a key with its line break in it
    // ("Next\nGame", 0x5214ec), which the file escapes as it does a value's.
    parsed.set(key.replaceAll("\\n", "\n"), value.replaceAll("\\n", "\n"));
  }
  return parsed;
}

/**
 * Loads the string table {@link lookupString} reads from. Called once
 * during page start-up (bootstrap.ts for the board pages, challenges.ts
 * for the challenge menu) before anything asks for a string.
 */
export async function loadStrings(url: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${url}: ${response.status} ${response.statusText}`,
    );
  }
  const text = await response.text();
  strings.clear();
  for (const [key, value] of parseStrings(text)) strings.set(key, value);
}

/**
 * The localized text for `key`. `fallback` is for the places where the key
 * is itself already English prose that may or may not have an entry -
 * challengesCategories.xml names its categories that way ("Meet the Tribe"
 * has an entry, "Tutorial & Meet the Council" doesn't). Everywhere else the
 * default `[key]` makes a missing string obvious on screen instead of
 * silently rendering as empty.
 */
export function lookupString(key: string, fallback = `[${key}]`): string {
  return strings.get(key) ?? fallback;
}
