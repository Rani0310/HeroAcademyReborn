import { test, afterEach, mock } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import { createHomeScreen, menuMusic } from "../home.js";
import { TOAST_MS } from "../toast.js";
import { setBody } from "./test-utils.js";

// Shaped like index.html's #home-template.
const TEMPLATE = `
  <template id="home-template">
    <div class="screen home-screen">
      <img class="cast" alt="">
      <nav class="menu">
        <button data-action="play">P</button>
        <button data-action="challenges">C</button>
        <button data-action="customize">U</button>
        <button data-action="training">T</button>
        <button class="home-settings" data-action="settings"></button>
        <button data-action="bogus">B</button>
        <button>unwired</button>
      </nav>
      <div class="toast"></div>
    </div>
  </template>`;

const flush = () => new Promise((resolve) => setImmediate(resolve));

afterEach(() => {
  mock.restoreAll();
  mock.timers.reset();
});

/** A home screen, its opened destinations, the press sounds it asked for, and its theme's starts and stops. */
function home(playAnswer?: string) {
  setBody(TEMPLATE);
  const played: string[] = [];
  let plays = 0;
  let settings = 0;
  let opened = 0;
  const music: string[] = [];
  const screen = createHomeScreen(
    document.getElementById("home-template") as HTMLTemplateElement,
    {
      play: () => {
        plays++;
        return Promise.resolve(playAnswer);
      },
      openChallenges: () => opened++,
      openSettings: () => settings++,
    },
    { start: () => music.push("start"), stop: () => music.push("stop") },
    (name) => played.push(name),
  );
  const click = (action: string) =>
    (
      screen.element.querySelector(
        `[data-action="${action}"]`,
      ) as HTMLButtonElement
    ).click();
  return {
    screen,
    played,
    music,
    playPressed: () => plays,
    settingsOpened: () => settings,
    opened: () => opened,
    click,
  };
}

test("createHomeScreen: a team's splash art, picked at random afresh each time it's shown", () => {
  const rolls = [0.99, 0, 0.5];
  mock.method(Math, "random", () => rolls.shift());
  const { screen } = home();
  const cast = screen.element.querySelector(".cast") as HTMLImageElement;
  const shows = () => {
    screen.onShow!();
    return cast.getAttribute("src");
  };
  equal(cast.getAttribute("src"), null); // not until the stack shows it
  equal(shows(), "HeroAcademySteam/data/UI/MainMenuScreen_TF2.png");
  screen.onHide!(); // off to the menus...
  equal(shows(), "HeroAcademySteam/data/UI/MainMenuScreen.png"); // ...and back
  screen.onHide!();
  equal(shows(), "HeroAcademySteam/data/UI/MainMenuScreen_Orcs.png");
});

test("createHomeScreen: Challenges opens the challenge menu, with the menu's press sound", () => {
  const { played, opened, click } = home();
  click("challenges");
  equal(opened(), 1);
  deepEqual(played, ["sound/UI_Front_End_Select.mp3"]);
});

test("createHomeScreen: Play asks the app to play (your games, or sign-in first), with the menu's press sound", () => {
  const { played, playPressed, click } = home();
  click("play");
  equal(playPressed(), 1);
  deepEqual(played, ["sound/UI_Front_End_Select.mp3"]);
});

test("createHomeScreen: Play shows whatever the app says about it - a sign-in that didn't work out", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, click } = home("Sign-in cancelled.");
  click("play");
  await new Promise((resolve) => setImmediate(resolve));
  const toast = screen.element.querySelector(".toast")!;
  equal(toast.textContent, "Sign-in cancelled.");
  equal(toast.classList.contains("visible"), true);
  mock.timers.reset();
});

test("createHomeScreen: Play with nothing to say shows nothing", async () => {
  const { screen, click } = home();
  click("play");
  await new Promise((resolve) => setImmediate(resolve));
  equal(
    screen.element.querySelector(".toast")!.classList.contains("visible"),
    false,
  );
});

test("createHomeScreen: the gear opens settings, with the menu's press sound", () => {
  const { played, settingsOpened, playPressed, click } = home();
  click("settings");
  equal(settingsOpened(), 1);
  equal(playPressed(), 0);
  deepEqual(played, ["sound/UI_Front_End_Select.mp3"]);
});

test("createHomeScreen: the buttons with nothing behind them yet say so, and the message fades", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, played, opened, click } = home();
  const toast = screen.element.querySelector(".toast")!;
  click("customize");
  equal(toast.textContent, "Customize isn't built yet.");
  click("training");
  equal(toast.textContent, "Training isn't built yet.");
  click("bogus"); // no message of its own: the last one stays
  equal(toast.textContent, "Training isn't built yet.");
  equal(played.length, 3); // every press still sounds
  // A button that isn't one of the menu's does nothing at all.
  (
    screen.element.querySelector("button:not([data-action])") as HTMLElement
  ).click();
  equal(played.length, 3);
  equal(opened(), 0);

  mock.timers.tick(TOAST_MS);
  ok(!toast.classList.contains("visible"));
  screen.dispose!(); // nothing left pending to fire later
});

test("createHomeScreen: the title theme plays while it's the screen showing, and only then", () => {
  const { screen, music } = home();
  deepEqual(music, []); // not until the stack shows it
  screen.onShow!();
  screen.onHide!();
  screen.onShow!();
  deepEqual(music, ["start", "stop", "start"]);
});

/** An <audio> for the theme, and a play() that resolves or refuses as asked. */
function theme(refuse: boolean) {
  setBody(`<audio id="music"></audio>`);
  const audio = document.getElementById("music") as HTMLAudioElement;
  const play = mock.fn(() =>
    refuse ? Promise.reject(new Error("autoplay blocked")) : Promise.resolve(),
  );
  mock.method(HTMLMediaElement.prototype, "play", play);
  const pause = mock.fn();
  mock.method(HTMLMediaElement.prototype, "pause", pause);
  return { audio, play, pause };
}

test("menuMusic: start plays the theme from the beginning; stop silences it", async () => {
  const { audio, play, pause } = theme(false);
  const music = menuMusic(audio);
  audio.currentTime = 12;
  music.start();
  equal(audio.currentTime, 0);
  equal(play.mock.callCount(), 1);
  await flush();
  document.dispatchEvent(new Event("pointerdown")); // no retry was needed
  equal(play.mock.callCount(), 1);
  music.stop();
  equal(pause.mock.callCount(), 1);
});

test("menuMusic: refused, it tries again on the first press or keypress, once", async () => {
  // Refused every time - the retry can be refused too, without complaint.
  const { audio, play } = theme(true);
  menuMusic(audio).start();
  await flush();
  document.dispatchEvent(new Event("keydown"));
  document.dispatchEvent(new Event("pointerdown")); // already retried: no-op
  await flush();
  equal(play.mock.callCount(), 2);
});

test("menuMusic: refused, then left before any press - the press doesn't start it after all", async () => {
  const { audio, play } = theme(true);
  const music = menuMusic(audio);
  music.start();
  await flush();
  music.stop();
  document.dispatchEvent(new Event("pointerdown"));
  equal(play.mock.callCount(), 1);
});
