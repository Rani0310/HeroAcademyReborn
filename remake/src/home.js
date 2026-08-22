// @ts-check
// The home screen. Only "Challenges" leads anywhere real right now - see
// remake/README.md for what's actually implemented.
import { mustGetElement } from "./dom-ui.js";
import { navigateWithTransition } from "./page-transition.js";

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
  const file =
    TEAM_BACKGROUNDS[Math.floor(Math.random() * TEAM_BACKGROUNDS.length)];
  const cast = /** @type {HTMLImageElement} */ (mustGetElement("cast"));
  cast.src = `${ASSET_ROOT}/${file}`;
}

pickRandomTeamBackground();

// Autoplay-with-sound is blocked until a user gesture in most browsers, so
// fall back to starting on the first click/keypress if the initial attempt
// is rejected.
const menuMusic = /** @type {HTMLAudioElement} */ (
  mustGetElement("menu-music")
);
menuMusic.play().catch(() => {
  const startOnGesture = () => {
    menuMusic.play();
    document.removeEventListener("pointerdown", startOnGesture);
    document.removeEventListener("keydown", startOnGesture);
  };
  document.addEventListener("pointerdown", startOnGesture, { once: true });
  document.addEventListener("keydown", startOnGesture, { once: true });
});

const ACTIONS = /** @type {const} */ ({
  play: () =>
    showToast("Play (live matches) isn't built yet - try Challenges!"),
  customize: () => showToast("Customize isn't built yet."),
  training: () => showToast("Training isn't built yet."),
});

/**
 * Navigating unloads the page immediately, which cuts off the click sound
 * mid-playback - so wait for it to actually finish before leaving. `playing`
 * resolves once playback has started (not once it's done), so once that
 * settles we know either an "ended" event is coming or it never will be:
 * if `playing` rejects instead (autoplay blocked, decode error, etc.) there's
 * no sound to wait on, so navigate right away rather than hang around
 * forever.
 * @param {string} url
 * @param {Promise<void>} playing
 */
function navigateTo(url, playing) {
  playing.then(
    () =>
      selectSound.addEventListener(
        "ended",
        () => navigateWithTransition(url),
        { once: true },
      ),
    () => navigateWithTransition(url),
  );
}

let toastTimer = /** @type {ReturnType<typeof setTimeout> | undefined} */ (
  undefined
);

/** @param {string} message */
function showToast(message) {
  const toast = mustGetElement("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2200);
}

const selectSound = new Audio(
  `${ASSET_ROOT}/data/sound/UI_Front_End_Select.mp3`,
);

function playSelectSound() {
  selectSound.currentTime = 0;
  return selectSound.play();
}

for (const button of document.querySelectorAll("[data-action]")) {
  const action = button.getAttribute("data-action");
  button.addEventListener("click", () => {
    const playing = playSelectSound();
    if (action === "challenges") {
      navigateTo("challenges.html", playing);
      return;
    }
    playing.catch(() => {});
    const handler =
      action && ACTIONS[/** @type {keyof typeof ACTIONS} */ (action)];
    if (handler) handler();
  });
}
