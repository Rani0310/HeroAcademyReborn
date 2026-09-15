// The Challenges menu: one row per civ (currently just a "coming soon"
// toast - there's no per-civ intro pack wired up yet, only the single
// challenge under "Challenge Collection") plus the entry into the
// actual playable challenge.
import { mustGetElement } from "./dom-ui.js";
import { isCompleted } from "./progress.js";

// Byte-identical to the iOS copy, just one level deeper - see config.ts.
const ASSET_ROOT = "HeroAcademySteam/data/UI";
const MARKER = {
  checked: `${ASSET_ROOT}/PuzzleMarker-checked-hd.png`,
  unchecked: `${ASSET_ROOT}/PuzzleMarker-unchecked-hd.png`,
};

/**
 * Wires up challenges.html: the per-civ rows and the "Challenge Collection"
 * entry. Split out from module scope (and called once, below) so tests can
 * drive it against different DOM / progress states.
 */
export function initChallengesMenu(): void {
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  function showToast(message: string) {
    const toast = mustGetElement("toast");
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2200);
  }

  // Icons: the original leaves these as plain placeholder-box art (see
  // GamesListTab-1Row-hd.png in the HTML) rather than a per-civ portrait -
  // matches the reference screenshot, not a loading glitch.
  //
  // Marker: each civ row is meant to check off once every challenge in that
  // civ's puzzle series is beaten (mirrors how "Challenge Collection" checks
  // off challenge000) - see progress.ts. There's no per-civ series wired up
  // yet, only challenge000, so every civ row honestly has nothing completed
  // yet and shows unchecked; this isn't a placeholder value, it's the same
  // real isCompleted() check these rows will use once a series exists for
  // them, just always false for now.
  for (const row of document.querySelectorAll(".row[data-civ]")) {
    const marker = row.querySelector("[data-marker]");
    if (marker) marker.setAttribute("src", MARKER.unchecked);

    row.addEventListener("click", () => {
      showToast(`${row.querySelector("span")?.textContent} isn't built yet.`);
    });
  }

  const collectionRow = mustGetElement("row-collection");
  const collectionMarker = collectionRow.querySelector("[data-marker]");
  const challengeId = collectionRow.getAttribute("data-challenge-id");
  if (collectionMarker && challengeId) {
    collectionMarker.setAttribute(
      "src",
      isCompleted(challengeId) ? MARKER.checked : MARKER.unchecked,
    );
  }

  collectionRow.addEventListener("click", () => {
    window.location.href = "challenge.html";
  });

  mustGetElement("btn-back").addEventListener("click", () => {
    window.location.href = "index.html";
  });

  mustGetElement("btn-help").addEventListener("click", () => {
    showToast(
      "Pick “Challenge Collection” to play the one challenge that's implemented so far.",
    );
  });
}

initChallengesMenu();
