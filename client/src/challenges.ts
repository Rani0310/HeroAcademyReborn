// The Challenges menu, in two levels driven by one page:
//
//   challenges.html            - one row per division ("Meet the Dark
//                                Elves", ...), each with how many of its
//                                challenges are beaten
//   challenges.html?pack=<id>  - that division's challenges, in the order
//                                the game ships them, linking into
//                                challenge.html?id=<puzzle>
//
// Both levels are the same PuzzleBar row art, so they share one <template>
// in challenges.html rather than each having their own markup. The
// divisions and their contents are not hardcoded here - they come from
// challengesCategories.xml, the same file the original game groups its
// challenge menu with (see data-loader.ts's loadChallengeCategories).
import { mustGetElement } from "./dom-ui.js";
import { isCompleted } from "./progress.js";
import { loadChallengeCategories } from "./data-loader.js";
import { loadStrings, lookupString } from "./strings.js";
import { PATHS } from "./config.js";
import type { ChallengeCategory } from "./types.js";

// Byte-identical to the iOS copy, just one level deeper - see config.ts.
const ASSET_ROOT = "HeroAcademySteam/data/UI";
const MARKER = {
  checked: `${ASSET_ROOT}/PuzzleMarker-checked-hd.png`,
  unchecked: `${ASSET_ROOT}/PuzzleMarker-unchecked-hd.png`,
};

/** The division whose challenges to show, or null for the top-level list. */
export function activePackId(): string | null {
  return new URLSearchParams(location.search).get("pack");
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

function showToast(message: string) {
  const toast = mustGetElement("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2200);
}

/**
 * Appends one row to #list. Rows are plain links (the whole bar is the hit
 * target either way, and this keeps middle-click/open-in-new-tab working) -
 * `count` is the "3/7" tally on the right, left blank on rows that are a
 * single challenge rather than a division of them.
 *
 * `bonus` only adds a class: the bought-separately packs swap the plain
 * PuzzleBar art for PuzzleBarPaid (the original's own gold-framed variant
 * for exactly this), which is the same row shape, so the completion marker
 * and tally sit where they do on every other row.
 */
function addRow(options: {
  href: string;
  label: string;
  count: string;
  completed: boolean;
  bonus?: boolean;
}): void {
  const template = mustGetElement("row-template") as HTMLTemplateElement;
  const row = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;

  row.setAttribute("href", options.href);
  if (options.bonus) row.classList.add("bonus");
  row
    .querySelector("[data-marker]")!
    .setAttribute("src", options.completed ? MARKER.checked : MARKER.unchecked);
  row.querySelector("[data-label]")!.textContent = options.label;
  row.querySelector("[data-count]")!.textContent = options.count;

  mustGetElement("list").append(row);
}

/**
 * The top level: every division, checked off once all of its challenges
 * are beaten. The category `name` in the XML doubles as its
 * Localizable.strings key, which is how "Meet Team Fortress" renders as
 * "Meet Team Fortress 2"; the two combined names the file uses ("Tutorial
 * & Meet the Council", "Meet the Shaolin & Super Challenge Pack") have no
 * entry of their own and show as written.
 */
function showPackList(categories: ChallengeCategory[]): void {
  mustGetElement("topbar-title").textContent = lookupString("Super Challenges");

  for (const category of categories) {
    const beaten = category.puzzleIds.filter(isCompleted).length;
    addRow({
      href: `challenges.html?pack=${encodeURIComponent(category.id)}`,
      label: lookupString(category.name, category.name),
      count: `${beaten}/${category.puzzleIds.length}`,
      completed: beaten === category.puzzleIds.length,
      bonus: category.bonus,
    });
  }

  mustGetElement("btn-back").addEventListener("click", () => {
    window.location.href = "index.html";
  });
  mustGetElement("btn-help").addEventListener("click", () => {
    showToast("Pick a challenge pack to see the challenges inside it.");
  });
}

/**
 * One division's challenges, in the file's own order - which is the
 * intended difficulty ramp, not numeric filename order. A puzzle with no
 * `Puzzle_<id>_DisplayName` string (only puzzleX, an unused leftover) is
 * labelled with its bare filename rather than an invented title.
 */
function showPack(category: ChallengeCategory): void {
  mustGetElement("topbar-title").textContent = lookupString(
    category.name,
    category.name,
  );

  for (const puzzleId of category.puzzleIds) {
    addRow({
      href: `challenge.html?id=${encodeURIComponent(puzzleId)}`,
      label: lookupString(`Puzzle_${puzzleId}_DisplayName`, puzzleId),
      count: "",
      completed: isCompleted(puzzleId),
    });
  }

  mustGetElement("btn-back").addEventListener("click", () => {
    window.location.href = "challenges.html";
  });
  mustGetElement("btn-help").addEventListener("click", () => {
    showToast("Pick a challenge to play it. Beaten ones get a checkmark.");
  });
}

/**
 * Wires up challenges.html. Split out from module scope (and called once,
 * below) so tests can drive it against different DOM / progress / URL
 * states.
 */
export async function initChallengesMenu(): Promise<void> {
  const [categories] = await Promise.all([
    loadChallengeCategories(
      PATHS.challengeCategories,
      PATHS.tutorialCategories,
    ),
    loadStrings(PATHS.strings),
  ]);

  const packId = activePackId();
  const pack = categories.find((category) => category.id === packId);
  // An unknown ?pack= (a stale bookmark, a typo) falls back to the list of
  // divisions rather than rendering an empty screen with no way out.
  if (pack) showPack(pack);
  else showPackList(categories);
}

initChallengesMenu().catch((error) => {
  console.error(error);
  showToast(`Failed to load the challenge list: ${error.message}`);
});
