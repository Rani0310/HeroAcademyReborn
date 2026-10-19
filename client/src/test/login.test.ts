import { test, afterEach, mock } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import { createLoginScreen } from "../login.js";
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

afterEach(() => {
  mock.restoreAll();
  mock.timers.reset();
});

test("createLoginScreen: Back, Help, and Connect use their game actions and give clear account status", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  setBody(TEMPLATE);
  const sounds: string[] = [];
  let backed = 0;
  const screen = createLoginScreen(
    document.getElementById("login-template") as HTMLTemplateElement,
    { back: () => backed++ },
    (sound) => sounds.push(sound),
  );
  const find = <T extends HTMLElement>(selector: string) =>
    screen.element.querySelector<T>(selector)!;
  const toast = find(".toast");
  const form = find<HTMLFormElement>(".login-form");
  const email = find<HTMLInputElement>(".login-email");

  find(".btn-back").click();
  equal(backed, 1);

  find(".btn-help").click();
  equal(
    toast.textContent,
    "Enter your email to create or connect your Hero Academy account.",
  );

  form.dispatchEvent(new Event("submit", { cancelable: true }));
  equal(toast.textContent, "Enter a valid Hero Academy email.");

  email.value = "hero@example.com";
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  equal(toast.textContent, "Online account sign-in isn't connected yet.");
  ok(toast.classList.contains("visible"));
  deepEqual(sounds, [
    "sound/UI_Front_End_Back_Option.mp3",
    "sound/Generic_Push_Button.mp3",
    "sound/Generic_Push_Button.mp3",
    "sound/Generic_Push_Button.mp3",
  ]);

  screen.dispose!();
});
