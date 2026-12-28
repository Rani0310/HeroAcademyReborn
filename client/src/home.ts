// The home screen, a screen of the app (see app.ts). Training is the one
// button that leads nowhere yet - see README.md for what's implemented.
import type { Screen } from "./screen-stack.js";
import type { PlaySoundOptions, SoundHandle } from "./sound.js";
import { toaster } from "./toast.js";

// Home-screen chrome (splash art here, logo/menu buttons/clouds in
// index.html) is byte-identical between the iOS and Steam extractions
// (just living one level deeper, under UI/, on the Steam side) - Steam is
// canonical for anything that exists on both, same as client/src/config.ts.
// Only BlambotFXProHeavyLowerCapsBB.ttf (index.html's menu font) has no
// Steam copy at all and stays on Payload/itactics.app.
const ASSET_ROOT = "HeroAcademySteam/data/UI";

/** The title theme (the original's, as the Steam build ships it). */
const THEME = "sound/Mx_Title_Theme_v4.mp3";

/** The menu's button press (MainMenuButton's, see re/README.md "iOS challenge-list press sounds"). */
const SELECT_SOUND = "sound/UI_Front_End_Select.mp3";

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
const NOT_BUILT = new Map([["training", "Training isn't built yet."]]);

/** What the home screen's buttons lead to. */
export interface HomeActions {
  /**
   * "Play!": the player's games, signing in first if they aren't signed in.
   * Answers with anything the player should be told (a sign-in that didn't
   * work out).
   */
  play(): Promise<string | undefined>;
  openChallenges(): void;
  /** The gear: settings. */
  openSettings(): void;
  /**
   * Customize (the original's storeButtonPressed), signing in first and
   * answering as `play` does - which the original's doesn't ask for.
   */
  customize(): Promise<string | undefined>;
}

/** The title theme: started with the home screen, stopped as it's left for anywhere but settings and Customize, and by settings' Sound button. */
export interface MenuMusic {
  start(): void;
  stop(): void;
}

/**
 * Builds the home screen from `template` (index.html's #home-template), over
 * a team's splash art picked at random - afresh each time it's shown. Every
 * button plays the menu's press sound through `pressSound` (app.ts hands in
 * sound.ts's playPressSound); "Play!" leads to the player's games (or to
 * sign-in first), the gear to settings, "Challenges" opens the challenge
 * menu, "Customize" the Customize menu (or sign-in first, too), and the
 * rest say they aren't built yet. The title theme starts as it's shown, and stops as it's left -
 * except for settings and Customize, which it plays on through, as the
 * original's does: its Play, Tutorial and Challenges stop the music
 * (0x19d450, at 0x2afe86, 0x2b00d4, 0x2b0854 - its only three calls) where
 * its settings button (accountButtonPressed) and Customize
 * (storeButtonPressed, 0x2b0348) don't.
 */
export function createHomeScreen(
  template: HTMLTemplateElement,
  actions: HomeActions,
  music: MenuMusic,
  pressSound: (name: string) => void,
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
  /** The button last pressed, for leaving: off to settings or Customize, the theme plays on. */
  let pressed: string | null = null;

  for (const button of element.querySelectorAll<HTMLElement>("[data-action]")) {
    // Matched on [data-action], so it's always there.
    const action = button.dataset.action as string;
    button.addEventListener("click", () => {
      pressSound(SELECT_SOUND);
      pressed = action;
      if (action === "play" || action === "customize") {
        void actions[action]().then((message) => {
          if (message !== undefined) toast.show(message);
        });
        return;
      }
      if (action === "challenges") {
        actions.openChallenges();
        return;
      }
      if (action === "settings") {
        actions.openSettings();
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
    onHide: () => {
      if (pressed !== "settings" && pressed !== "customize") music.stop();
      pressed = null;
    },
    dispose: () => toast.dispose(),
  };
}

/**
 * The title theme, for the home screen and settings: `start` plays it from
 * the beginning unless it's playing already, as the original's
 * updateBackgroundMusic (0x2b0e48) plays it only while its "music started"
 * flag is clear, and `stop` silences it and clears that flag. It plays through `play` (app.ts hands in sound.ts's playSound), the Web
 * Audio every other sound goes through, not an <audio> element: iOS takes
 * an element's sound for media playback and pauses the phone's own (a
 * video, say) for it, where Web Audio plays alongside. Nothing plays
 * before the page has had a press (see sound.ts's listenForPresses), so a
 * start that comes too soon tries again on each click or keypress until
 * the theme plays - unless it has been stopped by then.
 */
export function menuMusic(
  play: (name: string, options: PlaySoundOptions) => SoundHandle | null,
): MenuMusic {
  let playing: SoundHandle | null = null;
  const attempt = () => {
    playing = play(THEME, { loop: true });
    if (playing) cancelRetry();
  };
  const cancelRetry = () => {
    document.removeEventListener("pointerdown", attempt);
    document.removeEventListener("keydown", attempt);
  };
  return {
    start() {
      if (playing) return;
      attempt();
      if (!playing) {
        document.addEventListener("pointerdown", attempt);
        document.addEventListener("keydown", attempt);
      }
    },
    stop() {
      cancelRetry();
      playing?.stop();
      playing = null;
    },
  };
}
