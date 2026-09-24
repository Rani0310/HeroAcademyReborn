// The home screen. Only "Challenges" leads anywhere real right now - see
// README.md for what's actually implemented.
import { mustGetElement } from "./dom-ui.js";

// Home-screen chrome (splash art here, logo/menu buttons/clouds in
// index.html) is byte-identical between the iOS and Steam extractions
// (just living one level deeper, under UI/, on the Steam side) - Steam is
// canonical for anything that exists on both, same as client/src/config.ts.
// Only BlambotFXProHeavyLowerCapsBB.ttf (index.html's menu font) has no
// Steam copy at all and stays on Payload/itactics.app.
const ASSET_ROOT = "HeroAcademySteam/data/UI";
const SOUND_ROOT = "HeroAcademySteam/data/sound";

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
  const cast = mustGetElement("cast") as HTMLImageElement;
  cast.src = `${ASSET_ROOT}/${file}`;
}

pickRandomTeamBackground();

// Autoplay-with-sound is blocked until a user gesture in most browsers, so
// fall back to starting on the first click/keypress if the initial attempt
// is rejected.
const menuMusic = mustGetElement("menu-music") as HTMLAudioElement;
menuMusic.play().catch(() => {
  const startOnGesture = () => {
    menuMusic.play();
    document.removeEventListener("pointerdown", startOnGesture);
    document.removeEventListener("keydown", startOnGesture);
  };
  document.addEventListener("pointerdown", startOnGesture, { once: true });
  document.addEventListener("keydown", startOnGesture, { once: true });
});

const ACTIONS = {
  play: () =>
    showToast("Play (live matches) isn't built yet - try Challenges!"),
  training: () => showToast("Training isn't built yet."),
} as const;

/** Menu buttons that lead to a real screen, by their `data-action`. */
const DESTINATIONS: Record<string, string> = {
  challenges: "challenges.html",
  customize: "customize.html",
};

/**
 * Navigating unloads the page immediately, which cuts off the click sound
 * mid-playback - so wait for it to actually finish before leaving. `playing`
 * resolves once playback has started (not once it's done), so once that
 * settles we know either an "ended" event is coming or it never will be:
 * if `playing` rejects instead (autoplay blocked, decode error, etc.) there's
 * no sound to wait on, so navigate right away rather than hang around
 * forever.
 */
function navigateTo(url: string, playing: Promise<void>) {
  playing.then(
    () =>
      selectSound.addEventListener(
        "ended",
        () => (window.location.href = url),
        { once: true },
      ),
    () => (window.location.href = url),
  );
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

function showToast(message: string) {
  const toast = mustGetElement("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2200);
}

const selectSound = new Audio(`${SOUND_ROOT}/UI_Front_End_Select.mp3`);

function playSelectSound() {
  selectSound.currentTime = 0;
  return selectSound.play();
}

for (const button of document.querySelectorAll("[data-action]")) {
  const action = button.getAttribute("data-action");
  button.addEventListener("click", () => {
    const playing = playSelectSound();
    const destination = action && DESTINATIONS[action];
    if (destination) {
      navigateTo(destination, playing);
      return;
    }
    playing.catch(() => {});
    const handler = action && ACTIONS[action as keyof typeof ACTIONS];
    if (handler) handler();
  });
}
