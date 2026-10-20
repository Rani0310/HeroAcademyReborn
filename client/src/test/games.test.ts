import { test, afterEach, mock } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import { createGamesScreen, NOT_BUILT } from "../games.js";
import { setBody } from "./test-utils.js";

const TEMPLATE = `
  <template id="games-template">
    <div class="screen games-screen">
      <div class="games-navbar">
        <div class="games-title"></div>
        <button class="games-button games-back"></button>
        <button class="games-button games-news" data-action="news"></button>
        <button class="games-button games-create" data-action="create-game"></button>
        <button class="games-button games-quick" data-action="quick-game"></button>
      </div>
      <div class="toast"></div>
    </div>
  </template>`;

afterEach(() => {
  mock.timers.reset();
});

/** The games screen for Ada_99, and what it asked for. */
function gamesScreen() {
  setBody(TEMPLATE);
  const sounds: string[] = [];
  let backed = 0;
  const screen = createGamesScreen(
    document.getElementById("games-template") as HTMLTemplateElement,
    { id: "id-1", nickname: "Ada_99" },
    { back: () => backed++ },
    (sound) => sounds.push(sound),
  );
  const find = (selector: string) =>
    screen.element.querySelector<HTMLElement>(selector)!;
  return { screen, sounds, backed: () => backed, find };
}

test("createGamesScreen: is titled with the player's nickname, as the original's \"%@'s Games\"", () => {
  const { screen, find } = gamesScreen();
  equal(find(".games-title").textContent, "Ada_99's Games");
  screen.dispose!();
});

test("createGamesScreen: Back goes back, with the back sound", () => {
  const { screen, sounds, backed, find } = gamesScreen();
  find(".games-back").click();
  equal(backed(), 1);
  deepEqual(sounds, ["sound/UI_Front_End_Back_Option.mp3"]);
  screen.dispose!();
});

test("createGamesScreen: news, Create Game and Quick Game say they aren't built yet, each with the press sound", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, sounds, backed, find } = gamesScreen();
  for (const [action, message] of [
    ["news", "News isn't built yet."],
    ["create-game", "Creating a game isn't built yet."],
    ["quick-game", "Quick games aren't built yet."],
  ]) {
    find(`[data-action="${action}"]`).click();
    equal(find(".toast").textContent, message, action);
    equal(find(".toast").classList.contains("visible"), true);
  }
  deepEqual(sounds, Array(3).fill("sound/Generic_Push_Button.mp3"));
  equal(backed(), 0);
  deepEqual([...NOT_BUILT.keys()], ["news", "create-game", "quick-game"]);
  screen.dispose!();
});

test("createGamesScreen: dispose stops a toast's pending fade", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { screen, find } = gamesScreen();
  find('[data-action="news"]').click();
  screen.dispose!();
  mock.timers.runAll();
  equal(find(".toast").classList.contains("visible"), true);
});
