import { test, afterEach, mock } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import type { Player } from "../account.js";
import { createSettingsScreen, NOT_BUILT } from "../settings.js";
import { loadStrings } from "../strings.js";
import { mockFetch, setBody } from "./test-utils.js";

const TEMPLATE = `
  <template id="settings-template">
    <div class="screen settings-screen">
      <div class="settings-navbar">
        <div class="settings-title"></div>
        <button class="settings-icon settings-back"></button>
        <button class="settings-icon settings-news" data-action="news"></button>
      </div>
      <button data-action="create-account" data-when="signed-out">Create Account</button>
      <button data-action="set-password" data-when="signed-in">Set Password</button>
      <button data-action="login" data-when="signed-out">Login</button>
      <button data-action="log-out" data-when="signed-in">Log Out</button>
      <button data-action="credits">Credits</button>
      <button data-action="about">About</button>
      <button data-action="sound">Sound: ON</button>
      <button data-action="partial-undo">Partial Undo: OFF</button>
      <button data-action="first-turn-ap">First Turn AP: 5</button>
      <div class="toast"></div>
    </div>
  </template>`;

const ADA: Player = { id: "id-1", nickname: "Ada_99" };
const PRESS = "sound/UI_Front_End_Select.mp3";
const NEWS = "sound/Generic_Push_Button.mp3";

afterEach(() => {
  mock.timers.reset();
});

/**
 * A settings screen, with `player` signed in to begin with, and sound on.
 * Its sign-in signs Ada_99 in, or with `signInProblem`, says that instead.
 */
function settingsScreen(player: Player | null, signInProblem?: string) {
  setBody(TEMPLATE);
  const sounds: string[] = [];
  const asked: string[] = [];
  const state = { player, soundOn: true };
  const screen = createSettingsScreen(
    document.getElementById("settings-template") as HTMLTemplateElement,
    {
      back: () => asked.push("back"),
      player: () => state.player,
      signIn: async (start) => {
        asked.push(start);
        if (signInProblem !== undefined) return signInProblem;
        state.player = ADA;
        return undefined;
      },
      logOut: () => {
        asked.push("log out");
        state.player = null;
      },
      soundOn: () => state.soundOn,
      setSoundOn: (on) => {
        asked.push(`sound ${on ? "on" : "off"}`);
        state.soundOn = on;
      },
    },
    // As sound.ts's player: nothing is heard while sound is off.
    (sound) => void (state.soundOn && sounds.push(sound)),
  );
  const find = (selector: string) =>
    screen.element.querySelector<HTMLElement>(selector)!;
  /** The account buttons showing, by action. */
  const showing = () =>
    [...screen.element.querySelectorAll<HTMLElement>("[data-when]")]
      .filter((button) => !button.hidden)
      .map((button) => button.dataset.action);
  const click = (action: string) => find(`[data-action="${action}"]`).click();
  return { screen, sounds, asked, state, find, showing, click };
}

test('createSettingsScreen: signed out, it\'s "Settings", with Create Account and Login', () => {
  const { screen, find, showing } = settingsScreen(null);
  equal(find(".settings-title").textContent, "Settings");
  deepEqual(showing(), ["create-account", "login"]);
  screen.dispose!();
});

test("createSettingsScreen: signed in, it's \"<nickname>'s Settings\", with Set Password and Log Out", () => {
  const { screen, find, showing } = settingsScreen(ADA);
  equal(find(".settings-title").textContent, "Ada_99's Settings");
  deepEqual(showing(), ["set-password", "log-out"]);
  screen.dispose!();
});

test("createSettingsScreen: Create Account and Login open the sign-in server's page on signing up and signing in, then show you signed in", async () => {
  for (const [action, start] of [
    ["create-account", "sign-up"],
    ["login", "sign-in"],
  ]) {
    const { screen, sounds, asked, find, showing, click } =
      settingsScreen(null);
    click(action);
    deepEqual(asked, [start], action);
    deepEqual(sounds, [PRESS]);
    await new Promise((resolve) => setImmediate(resolve));
    equal(find(".settings-title").textContent, "Ada_99's Settings");
    deepEqual(showing(), ["set-password", "log-out"]);
    equal(find(".toast").classList.contains("visible"), false);
    screen.dispose!();
  }
});

test("createSettingsScreen: a sign-in that didn't work out says why, and stays signed out", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, find, showing, click } = settingsScreen(
    null,
    "Sign-in cancelled.",
  );
  click("login");
  await new Promise((resolve) => setImmediate(resolve));
  equal(find(".toast").textContent, "Sign-in cancelled.");
  equal(find(".toast").classList.contains("visible"), true);
  equal(find(".settings-title").textContent, "Settings");
  deepEqual(showing(), ["create-account", "login"]);
  screen.dispose!();
});
test("createSettingsScreen: Log Out signs this browser out, and the screen shows it at once", () => {
  const { screen, sounds, asked, find, showing, click } = settingsScreen(ADA);
  click("log-out");
  deepEqual(asked, ["log out"]);
  deepEqual(sounds, [PRESS]);
  equal(find(".settings-title").textContent, "Settings");
  deepEqual(showing(), ["create-account", "login"]);
  screen.dispose!();
});

test("createSettingsScreen: shown again, it shows whoever is signed in now", () => {
  const { screen, state, find, showing } = settingsScreen(null);
  state.player = ADA;
  screen.onShow!();
  equal(find(".settings-title").textContent, "Ada_99's Settings");
  deepEqual(showing(), ["set-password", "log-out"]);
  screen.dispose!();
});

test("createSettingsScreen: Back goes back, with the back sound", () => {
  const { screen, sounds, asked, find } = settingsScreen(null);
  find(".settings-back").click();
  deepEqual(asked, ["back"]);
  deepEqual(sounds, ["sound/UI_Front_End_Back_Option.mp3"]);
  screen.dispose!();
});

test("createSettingsScreen: the buttons with nothing behind them yet say so, each with its press sound", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, sounds, asked, find, click } = settingsScreen(ADA);
  const expected = [
    ["news", "News isn't built yet."],
    ["set-password", "Changing your password isn't built yet."],
    ["partial-undo", "Partial Undo isn't built yet."],
    ["first-turn-ap", "First Turn AP isn't built yet."],
    ["credits", "Credits aren't built yet."],
    ["about", "About isn't built yet."],
  ];
  for (const [action, message] of expected) {
    click(action);
    equal(find(".toast").textContent, message, action);
    equal(find(".toast").classList.contains("visible"), true);
  }
  deepEqual([...NOT_BUILT], expected);
  // News is the navbar's, with its own press sound; the rest the screen's.
  deepEqual(sounds, [NEWS, ...Array(expected.length - 1).fill(PRESS)]);
  deepEqual(asked, []);
  screen.dispose!();
});

test("createSettingsScreen: the Sound button turns sound off - silently - and back on - heard - and says which it is", () => {
  const { screen, sounds, asked, find, click } = settingsScreen(null);
  const sound = find('[data-action="sound"]');
  equal(sound.textContent, "Sound: ON");
  // Its press sound comes after the change: unheard going off, heard on.
  click("sound");
  deepEqual(asked, ["sound off"]);
  equal(sound.textContent, "Sound: OFF");
  deepEqual(sounds, []);
  click("sound");
  deepEqual(asked, ["sound off", "sound on"]);
  equal(sound.textContent, "Sound: ON");
  deepEqual(sounds, [PRESS]);
  equal(find(".toast").classList.contains("visible"), false);
  screen.dispose!();
});

test("createSettingsScreen: built and shown again, the Sound button says whether sound is on now - it may have changed in another tab", () => {
  const { screen, state, find } = settingsScreen(null);
  state.soundOn = false;
  screen.onShow!();
  equal(find('[data-action="sound"]').textContent, "Sound: OFF");
  screen.dispose!();
});

test("createSettingsScreen: the Sound button's words come from the string table", async () => {
  const restore = mockFetch({
    "loc.strings": `"Sound: ON" = "Son : ACTIVÉ";\n"Sound: OFF" = "Son : DÉSACTIVÉ";\n`,
  });
  try {
    await loadStrings("loc.strings");
    const { screen, find, click } = settingsScreen(null);
    equal(find('[data-action="sound"]').textContent, "Son : ACTIVÉ");
    click("sound");
    equal(find('[data-action="sound"]').textContent, "Son : DÉSACTIVÉ");
    screen.dispose!();
  } finally {
    restore();
    await loadStrings("data:,"); // back to no table
  }
});

test("createSettingsScreen: dispose stops a toast's pending fade", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, find, click } = settingsScreen(null);
  click("about");
  screen.dispose!();
  mock.timers.runAll();
  equal(find(".toast").classList.contains("visible"), true);
});
