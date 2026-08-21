// @ts-check
// The home screen. Only "Challenges" leads anywhere real right now - see
// remake/README.md for what's actually implemented.
import { mustGetElement } from "./dom-ui.js";

const ASSET_ROOT = "../Payload/itactics.app";

// One background art variant per civ - see re/README.md for where the
// civ roster comes from. There's no JiangHu variant in the extracted
// assets, so it's left out here rather than pointing at a missing file.
const TEAM_BACKGROUNDS = [
  "MainMenuScreen.png", // humans/council - the only one with no civ suffix
  "MainMenuScreen_DarkElf.png",
  "MainMenuScreen_Dwarves.png",
  "MainMenuScreen_Orcs.png",
  "MainMenuScreen_Shaolin.png",
  "MainMenuScreen_TF2.png",
];

function pickRandomTeamBackground() {
  const file = TEAM_BACKGROUNDS[Math.floor(Math.random() * TEAM_BACKGROUNDS.length)];
  const cast = /** @type {HTMLImageElement} */ (mustGetElement("cast"));
  cast.src = `${ASSET_ROOT}/${file}`;
}

pickRandomTeamBackground();

const ACTIONS = /** @type {const} */ ({
  challenges: () => { window.location.href = "challenge.html"; },
  play: () => showToast("Play (live matches) isn't built yet - try Challenges!"),
  customize: () => showToast("Customize isn't built yet."),
  training: () => showToast("Training isn't built yet."),
});

let toastTimer = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined);

/** @param {string} message */
function showToast(message) {
  const toast = mustGetElement("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2200);
}

for (const button of document.querySelectorAll("[data-action]")) {
  const action = button.getAttribute("data-action");
  const handler = action && ACTIONS[/** @type {keyof typeof ACTIONS} */ (action)];
  if (handler) button.addEventListener("click", handler);
}
