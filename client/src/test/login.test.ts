import { test, afterEach, mock } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import type { Player, SignInResult } from "../account.js";
import { createLoginScreen, signInFailedMessage } from "../login.js";
import { setBody } from "./test-utils.js";

const TEMPLATE = `
  <template id="login-template">
    <div class="screen login-screen">
      <button class="btn-back"></button>
      <button class="btn-help"></button>
      <form class="login-form">
        <input class="login-email" type="email" required>
        <button type="submit">Connect!</button>
      </form>
      <div class="toast"></div>
    </div>
  </template>`;

const PRESS = "sound/Generic_Push_Button.mp3";

afterEach(() => {
  mock.restoreAll();
  mock.timers.reset();
});

/** The login screen, with a sign-in each test settles itself. */
function loginScreen() {
  setBody(TEMPLATE);
  const sounds: string[] = [];
  const signIns: string[] = [];
  const signedIn: Player[] = [];
  let finish: (result: SignInResult) => void = () => {};
  let backed = 0;
  const screen = createLoginScreen(
    document.getElementById("login-template") as HTMLTemplateElement,
    {
      back: () => backed++,
      signIn: (email) => {
        signIns.push(email);
        return new Promise((resolve) => (finish = resolve));
      },
      signedIn: (player) => signedIn.push(player),
    },
    (sound) => sounds.push(sound),
  );
  const find = <T extends HTMLElement>(selector: string) =>
    screen.element.querySelector<T>(selector)!;
  return {
    screen,
    sounds,
    signIns,
    signedIn,
    backed: () => backed,
    toast: find(".toast"),
    email: find<HTMLInputElement>(".login-email"),
    connect: find<HTMLButtonElement>('button[type="submit"]'),
    find,
    submit: () =>
      find<HTMLFormElement>(".login-form").dispatchEvent(
        new Event("submit", { cancelable: true }),
      ),
    finish: (result: SignInResult) => finish(result),
  };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

test("createLoginScreen: Back and Help do their game actions, with their sounds", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const login = loginScreen();
  login.find(".btn-back").click();
  equal(login.backed(), 1);
  login.find(".btn-help").click();
  equal(
    login.toast.textContent,
    "Enter your email to create or connect your Hero Academy account.",
  );
  deepEqual(login.sounds, ["sound/UI_Front_End_Back_Option.mp3", PRESS]);
  login.screen.dispose!();
});

test("createLoginScreen: Connect! asks for a valid email before signing in", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const login = loginScreen();
  login.submit();
  equal(login.toast.textContent, "Enter a valid Hero Academy email.");
  deepEqual(login.signIns, []);
  equal(login.connect.disabled, false);
  deepEqual(login.sounds, [PRESS]);
  login.screen.dispose!();
});

test("createLoginScreen: Connect! signs in from the email, one sign-in at a time, then hands over the player", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const login = loginScreen();
  // An email field strips spaces itself, as browsers' do.
  login.email.value = "  hero@example.com ";
  login.submit();
  deepEqual(login.signIns, ["hero@example.com"]);
  equal(login.connect.disabled, true);

  // A second press while the first is still going does nothing at all.
  login.submit();
  deepEqual(login.signIns, ["hero@example.com"]);
  deepEqual(login.sounds, [PRESS]);

  login.finish({ ok: true, player: { id: "id-1", nickname: "Ada_99" } });
  await settle();
  equal(login.connect.disabled, false);
  // On to their games (the app's job), with nothing to say here.
  deepEqual(login.signedIn, [{ id: "id-1", nickname: "Ada_99" }]);
  equal(login.toast.classList.contains("visible"), false);

  login.submit();
  deepEqual(login.signIns, ["hero@example.com", "hero@example.com"]);
  login.screen.dispose!();
});

test("createLoginScreen: a sign-in that didn't work says why, and lets the player try again", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const login = loginScreen();
  login.email.value = "hero@example.com";
  login.submit();
  login.finish({ ok: false, reason: "cancelled" });
  await settle();
  equal(login.toast.textContent, "Sign-in cancelled.");
  equal(login.toast.classList.contains("visible"), true);
  deepEqual(login.signedIn, []);
  equal(login.connect.disabled, false);
  login.screen.dispose!();
});

test("signInFailedMessage: tells the player why a sign-in didn't work", () => {
  equal(
    signInFailedMessage("blocked"),
    "Your browser blocked the sign-in window. Allow pop-ups for this site, then press Connect! again.",
  );
  equal(signInFailedMessage("cancelled"), "Sign-in cancelled.");
  equal(
    signInFailedMessage("unreachable"),
    "Can't reach the Hero Academy servers right now. You can still play offline.",
  );
  equal(
    signInFailedMessage("failed"),
    "Signing in didn't work. Please try again.",
  );
});
