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
function home(playAnswer?: string, customizeAnswer?: string) {
  setBody(TEMPLATE);
  const played: string[] = [];
  let plays = 0;
  let settings = 0;
  let customizes = 0;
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
      customize: () => {
        customizes++;
        return Promise.resolve(customizeAnswer);
      },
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
    customizeOpened: () => customizes,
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

test("createHomeScreen: Customize opens the Customize menu, with the menu's press sound, saying nothing - or what went wrong signing in for it", async () => {
  const { screen, played, customizeOpened, playPressed, click } = home();
  click("customize");
  await flush();
  equal(customizeOpened(), 1);
  equal(playPressed(), 0);
  deepEqual(played, ["sound/UI_Front_End_Select.mp3"]);
  equal(
    screen.element.querySelector(".toast")!.classList.contains("visible"),
    false,
  );

  mock.timers.enable({ apis: ["setTimeout"] });
  const refused = home(undefined, "Sign-in was cancelled.");
  refused.click("customize");
  await flush();
  const toast = refused.screen.element.querySelector(".toast")!;
  equal(toast.textContent, "Sign-in was cancelled.");
  ok(toast.classList.contains("visible"));
  refused.screen.dispose!();
});

test("createHomeScreen: the buttons with nothing behind them yet say so, and the message fades", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, played, opened, customizeOpened, click } = home();
  const toast = screen.element.querySelector(".toast")!;
  click("training");
  equal(toast.textContent, "Training isn't built yet.");
  click("bogus"); // no message of its own: the last one stays
  equal(toast.textContent, "Training isn't built yet.");
  equal(played.length, 2); // every press still sounds
  // A button that isn't one of the menu's does nothing at all.
  (
    screen.element.querySelector("button:not([data-action])") as HTMLElement
  ).click();
  equal(played.length, 2);
  equal(opened(), 0);
  equal(customizeOpened(), 0);

  mock.timers.tick(TOAST_MS);
  ok(!toast.classList.contains("visible"));
  screen.dispose!(); // nothing left pending to fire later
});

test("createHomeScreen: the title theme starts as it's shown, and stops as it's left", () => {
  const { screen, music } = home();
  deepEqual(music, []); // not until the stack shows it
  screen.onShow!();
  screen.onHide!();
  screen.onShow!();
  deepEqual(music, ["start", "stop", "start"]);
});

test("createHomeScreen: left for settings, the theme plays on - as the original's, whose Play and Challenges stop it but not its settings button", () => {
  const { screen, music, click } = home();
  screen.onShow!();
  click("settings");
  screen.onHide!();
  deepEqual(music, ["start"]);
  screen.onShow!(); // back from settings
  click("challenges");
  screen.onHide!();
  screen.onShow!();
  click("play");
  screen.onHide!();
  deepEqual(music, ["start", "start", "stop", "start", "stop"]);
});

test("createHomeScreen: left for Customize, the theme plays on too - the original's storeButtonPressed doesn't stop it either", () => {
  const { screen, music, click } = home();
  screen.onShow!();
  click("customize");
  screen.onHide!();
  deepEqual(music, ["start"]);
  screen.onShow!(); // back from Customize
  click("challenges");
  screen.onHide!();
  deepEqual(music, ["start", "start", "stop"]);
});

test("createHomeScreen: a press on the way to settings doesn't carry over - left later some other way, the theme stops", () => {
  const { screen, music, click } = home();
  screen.onShow!();
  click("settings");
  screen.onHide!();
  screen.onShow!();
  screen.onHide!(); // the browser's forward, say: no press this time
  deepEqual(music, ["start", "start", "stop"]);
});

/**
 * A stand-in for sound.ts's playSound: the theme plays (a handle that
 * records being stopped) once `pressed` says so, and before that nothing
 * does. Records every call, by name and options.
 */
function player() {
  const calls: string[] = [];
  const stops: number[] = [];
  const state = { pressed: false };
  const play = (name: string, options: object) => {
    calls.push(`${name} ${JSON.stringify(options)}`);
    if (!state.pressed) return null;
    const n = calls.length;
    return { stop: () => void stops.push(n), fadeOut: () => {} };
  };
  return { play, calls, stops, state };
}

const THEME_CALL = `sound/Mx_Title_Theme_v4.mp3 {"loop":true}`;

test("menuMusic: start loops the theme through the sound player from the beginning; stop silences it", () => {
  const { play, calls, stops, state } = player();
  state.pressed = true;
  const music = menuMusic(play);
  music.start();
  deepEqual(calls, [THEME_CALL]);
  document.dispatchEvent(new Event("pointerdown")); // no retry was needed
  deepEqual(calls, [THEME_CALL]);
  music.stop();
  deepEqual(stops, [1]);
  music.stop(); // already silent: nothing more to stop
  deepEqual(stops, [1]);
});

test("menuMusic: started again while it's playing, the theme plays on - neither starting over nor doubling up", () => {
  const { play, calls, stops, state } = player();
  state.pressed = true;
  const music = menuMusic(play);
  music.start();
  music.start();
  deepEqual(calls, [THEME_CALL]);
  deepEqual(stops, []);
  music.stop();
  deepEqual(stops, [1]);
  music.start(); // stopped, it starts again from the beginning
  deepEqual(calls, [THEME_CALL, THEME_CALL]);
  music.stop();
});

test("menuMusic: before any press, it tries again on each press or keypress until it plays, then stops trying", () => {
  const { play, calls, state } = player();
  const music = menuMusic(play);
  music.start();
  document.dispatchEvent(new Event("keydown")); // still nothing plays
  equal(calls.length, 2);
  state.pressed = true;
  document.dispatchEvent(new Event("pointerdown"));
  equal(calls.length, 3);
  document.dispatchEvent(new Event("pointerdown")); // playing: no-op
  document.dispatchEvent(new Event("keydown"));
  deepEqual(calls, [THEME_CALL, THEME_CALL, THEME_CALL]);
  music.stop();
});

test("menuMusic: before any press, then left - the press doesn't start it after all", () => {
  const { play, calls, state } = player();
  const music = menuMusic(play);
  music.start();
  music.stop();
  state.pressed = true;
  document.dispatchEvent(new Event("pointerdown"));
  document.dispatchEvent(new Event("keydown"));
  equal(calls.length, 1);
});
