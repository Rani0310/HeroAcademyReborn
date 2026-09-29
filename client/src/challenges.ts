// The Challenges menu, in two levels, each a screen of the app (see app.ts
// and routes.ts):
//
//   the divisions       - one row per division ("Meet the Dark Elves",
//                         ...), each with how many of its challenges are
//                         beaten; picking one opens it
//   one division        - its challenges, in the order the game ships them;
//                         picking one opens its board
//
// Both levels are the same PuzzleBar row art, so they share one row
// <template> in index.html. The divisions and their contents are not
// hardcoded here - they come from challengesCategories.xml, the same file
// the original game groups its challenge menu with (see data-loader.ts's
// loadChallengeCategories).
import { isCompleted } from "./progress.js";
import { loadChallengeCategories } from "./data-loader.js";
import { loadStrings, lookupString } from "./strings.js";
import { PATHS } from "./config.js";
import { routeUrl } from "./routes.js";
import type { Route } from "./routes.js";
import type { Screen } from "./screen-stack.js";
import { toaster } from "./toast.js";
import type { ChallengeCategory } from "./types.js";

// Byte-identical to the iOS copy, just one level deeper - see config.ts.
const ASSET_ROOT = "HeroAcademySteam/data/UI";
const MARKER = {
  checked: `${ASSET_ROOT}/PuzzleMarker-checked-hd.png`,
  unchecked: `${ASSET_ROOT}/PuzzleMarker-unchecked-hd.png`,
};

/**
 * Loads what the menu shows: its divisions and their challenges, and the
 * string table that names them.
 */
export async function loadChallengesMenu(): Promise<ChallengeCategory[]> {
  const [categories] = await Promise.all([
    loadChallengeCategories(
      PATHS.challengeCategories,
      PATHS.tutorialCategories,
    ),
    loadStrings(PATHS.strings),
  ]);
  return categories;
}

/** Where the menu's rows and back button lead. */
export interface ChallengesActions {
  open(route: Route): void;
  back(): void;
}

/** Whether a click on a link is a plain one - not one asking for a new tab or window. */
function plainClick(event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/**
 * Builds a challenge-menu screen from `template` (index.html's
 * #challenges-template): the divisions when `pack` is null (or names none -
 * a stale bookmark falls back to them rather than an empty screen), else
 * that division's challenges. `menu` is what loadChallengesMenu loaded, or
 * the error it failed with, which the screen then shows.
 */
export function createChallengesScreen(
  template: HTMLTemplateElement,
  pack: string | null,
  menu: ChallengeCategory[] | Error,
  actions: ChallengesActions,
): Screen {
  const element = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  const find = <T extends HTMLElement>(selector: string) =>
    element.querySelector<T>(selector)!;
  const toast = toaster(find(".toast"));
  const title = find(".topbar-title");
  const list = find(".list");
  const rowTemplate = find<HTMLTemplateElement>("template.row-template");
  let help = "Pick a challenge pack to see the challenges inside it.";

  find(".btn-back").addEventListener("click", () => actions.back());
  find(".btn-help").addEventListener("click", () => toast.show(help));

  /**
   * Appends one row. Rows are plain links (the whole bar is the hit target
   * either way, and this keeps middle-click/open-in-new-tab working) -
   * `count` is the "3/7" tally on the right, left blank on a challenge's
   * row. `opens` makes a plain click slide that screen in instead of
   * leaving the page.
   *
   * `bonus` only adds a class: the bought-separately packs swap the plain
   * PuzzleBar art for PuzzleBarPaid (the original's own gold-framed variant
   * for exactly this), which is the same row shape, so the completion
   * marker and tally sit where they do on every other row.
   */
  const addRow = (row: {
    href: string;
    label: string;
    count: string;
    completed: boolean;
    bonus?: boolean;
    opens?: Route;
  }): void => {
    const link = rowTemplate.content.firstElementChild!.cloneNode(
      true,
    ) as HTMLElement;
    link.setAttribute("href", row.href);
    if (row.bonus) link.classList.add("bonus");
    link
      .querySelector("[data-marker]")!
      .setAttribute("src", row.completed ? MARKER.checked : MARKER.unchecked);
    link.querySelector("[data-label]")!.textContent = row.label;
    link.querySelector("[data-count]")!.textContent = row.count;
    const opens = row.opens;
    if (opens) {
      link.addEventListener("click", (event) => {
        if (!plainClick(event)) return;
        event.preventDefault();
        actions.open(opens);
      });
    }
    list.append(link);
  };

  if (menu instanceof Error) {
    toast.show(`Failed to load the challenge list: ${menu.message}`);
    return { element, dispose: () => toast.dispose() };
  }

  const division = menu.find((category) => category.id === pack);
  if (division) {
    // One division's challenges, in the file's own order - which is the
    // intended difficulty ramp, not numeric filename order. A puzzle with
    // no `Puzzle_<id>_DisplayName` string (only puzzleX, an unused
    // leftover) is labelled with its bare filename rather than an invented
    // title.
    title.textContent = lookupString(division.name, division.name);
    help = "Pick a challenge to play it. Beaten ones get a checkmark.";
    for (const puzzleId of division.puzzleIds) {
      const opens: Route = {
        screen: "board",
        pack: division.id,
        puzzle: puzzleId,
      };
      addRow({
        href: routeUrl(opens),
        label: lookupString(`Puzzle_${puzzleId}_DisplayName`, puzzleId),
        count: "",
        completed: isCompleted(puzzleId),
        opens,
      });
    }
  } else {
    // Every division, checked off once all of its challenges are beaten.
    // The category `name` in the XML doubles as its Localizable.strings
    // key, which is how "Meet Team Fortress" renders as "Meet Team Fortress
    // 2"; the two combined names the file uses ("Tutorial & Meet the
    // Council", "Meet the Shaolin & Super Challenge Pack") have no entry of
    // their own and show as written.
    title.textContent = lookupString("Super Challenges");
    for (const category of menu) {
      const beaten = category.puzzleIds.filter(isCompleted).length;
      const opens: Route = { screen: "challenges", pack: category.id };
      addRow({
        href: routeUrl(opens),
        label: lookupString(category.name, category.name),
        count: `${beaten}/${category.puzzleIds.length}`,
        completed: beaten === category.puzzleIds.length,
        bonus: category.bonus,
        opens,
      });
    }
  }
  return { element, dispose: () => toast.dispose() };
}
