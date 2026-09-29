// The home screen, a screen of the app (see app.ts). Only "Challenges" leads
// anywhere real right now - see README.md for what's actually implemented.
import type { Screen } from "./screen-stack.js";
import { toaster } from "./toast.js";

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

/** The buttons that don't lead anywhere yet, and what they say instead. */
const NOT_BUILT = new Map([
  ["play", "Play (live matches) isn't built yet - try Challenges!"],
  ["customize", "Customize isn't built yet."],
  ["training", "Training isn't built yet."],
]);

let selectSound: HTMLAudioElement | null = null;

/** The menu's button press, played from the start each time. */
function playSelectSound(): void {
  selectSound ??= new Audio(`${SOUND_ROOT}/UI_Front_End_Select.mp3`);
  selectSound.currentTime = 0;
  selectSound.play().catch(() => {});
}

/** What the home screen's buttons lead to. */
export interface HomeActions {
  openChallenges(): void;
}

/** The title theme, started and stopped with the home screen. */
export interface MenuMusic {
  start(): void;
  stop(): void;
}

/**
 * Builds the home screen from `template` (index.html's #home-template), over
 * a team's splash art picked at random - afresh each time it's shown. Every
 * button plays the menu's press sound; "Challenges" opens the challenge
 * menu, and the rest say they aren't built yet. The title theme plays while
 * it's the screen showing, and only then.
 */
export function createHomeScreen(
  template: HTMLTemplateElement,
  actions: HomeActions,
  music: MenuMusic,
): Screen {
  const element = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  const cast = element.querySelector<HTMLImageElement>(".cast")!;
  // Each visit to the home screen got its own pick when it was a page of
  // its own. Now it's kept on the stack while the menus are open, so going
  // back to it picks again - before it slides in, so it arrives showing
  // the new team.
  const pickCast = () => {
    const background =
      TEAM_BACKGROUNDS[Math.floor(Math.random() * TEAM_BACKGROUNDS.length)];
    cast.src = `${ASSET_ROOT}/${background}`;
  };
  const toast = toaster(element.querySelector<HTMLElement>(".toast")!);

  for (const button of element.querySelectorAll<HTMLElement>("[data-action]")) {
    // Matched on [data-action], so it's always there.
    const action = button.dataset.action as string;
    button.addEventListener("click", () => {
      playSelectSound();
      if (action === "challenges") {
        actions.openChallenges();
        return;
      }
      const message = NOT_BUILT.get(action);
      if (message) toast.show(message);
    });
  }
  return {
    element,
    onShow: () => {
      pickCast();
      music.start();
    },
    onHide: () => music.stop(),
    dispose: () => toast.dispose(),
  };
}

/**
 * The title theme in `audio`, which plays on the home screen only: `start`
 * plays it from the beginning, the way each visit to the home screen used
 * to when it was a page of its own, and `stop` silences it as the screen
 * is left. Autoplay-with-sound is blocked until a user gesture in most
 * browsers, so a refused start tries again on the first click or keypress
 * - unless the screen has been left by then.
 */
export function menuMusic(audio: HTMLAudioElement): MenuMusic {
  const retry = () => {
    audio.play().catch(() => {});
    cancelRetry();
  };
  const cancelRetry = () => {
    document.removeEventListener("pointerdown", retry);
    document.removeEventListener("keydown", retry);
  };
  return {
    start() {
      audio.currentTime = 0;
      audio.play().catch(() => {
        document.addEventListener("pointerdown", retry);
        document.addEventListener("keydown", retry);
      });
    },
    stop() {
      cancelRetry();
      audio.pause();
    },
  };
}
