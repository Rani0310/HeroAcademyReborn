import { test, afterEach, mock } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createCreateGameScreen, NOT_BUILT } from "../create-game.js";
import type { Answer } from "../online.js";
import { setBody } from "./test-utils.js";

/** The repo's root, where index.html is (this file runs from client/dist/test/). */
const ROOT = new URL("../../../", import.meta.url);

/** index.html's own #create-game-template, so the tests use the real markup. */
function realTemplate(): string {
  const html = readFileSync(
    decodeURIComponent(new URL("index.html", ROOT).pathname),
    "utf8",
  );
  const start = html.indexOf('<template id="create-game-template">');
  const end = html.indexOf("</template>", start) + "</template>".length;
  return html.slice(start, end);
}

afterEach(() => {
  mock.timers.reset();
});

/** Create Game, with stand-in actions: what it asked for, and what lookUp answers. */
function createGame(
  answer: (nickname: string) => Promise<Answer<string>> = async (n) => ({
    ok: true,
    value: n,
  }),
  picked: string | undefined = undefined,
) {
  mock.timers.enable({ apis: ["setTimeout"] });
  setBody(realTemplate());
  const sounds: string[] = [];
  const asked: string[] = [];
  const teams: string[] = [];
  let backed = 0;
  const screen = createCreateGameScreen(
    document.getElementById("create-game-template") as HTMLTemplateElement,
    {
      back: () => backed++,
      lookUp: (nickname) => {
        asked.push(nickname);
        return answer(nickname);
      },
      pickTeam: (opponent) => {
        teams.push(opponent);
        return picked;
      },
    },
    (sound) => sounds.push(sound),
  );
  document.body.append(screen.element);
  const find = <T extends HTMLElement>(selector: string) =>
    screen.element.querySelector<T>(selector)!;
  const field = find<HTMLInputElement>(".create-game-field");
  /** Types `text` and presses Go. */
  const go = (text: string) => {
    field.value = text;
    find<HTMLFormElement>("form").requestSubmit();
  };
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  return {
    screen,
    sounds,
    asked,
    teams,
    backed: () => backed,
    find,
    field,
    go,
    settle,
    toast: () => find(".toast").textContent,
  };
}

test("Create Game: titled as the original's, with its three rows - By Username's field, Random Opponent and Facebook - and no Pass and Play", () => {
  const { screen, find } = createGame();
  equal(find(".create-game-title").textContent, "Create a Game");
  deepEqual(
    [...screen.element.querySelectorAll(".create-game-label")].map((l) =>
      l.textContent!.trim(),
    ),
    ["By Username:", "Search:", "Friends:"],
  );
  deepEqual(
    [...screen.element.querySelectorAll(".create-game-button")].map((b) =>
      b.textContent!.trim(),
    ),
    ["Random Opponent", "Facebook"],
  );
  deepEqual(
    [...screen.element.querySelectorAll("img")].map((img) =>
      img.getAttribute("src"),
    ),
    [
      "HeroAcademySteam/data/UI/Avatars/Avatar_Invite-hd.jpg",
      "HeroAcademySteam/data/UI/Avatars/Avatar_Search-hd.jpg",
      "HeroAcademySteam/data/UI/Avatars/Avatar_Social-hd.jpg",
    ],
  );
  equal(screen.element.textContent!.includes("Pass and Play"), false);
  // The field: the keyboard says Go, and nothing corrects what's typed.
  const field = find<HTMLInputElement>(".create-game-field");
  equal(field.getAttribute("enterkeyhint"), "go");
  equal(field.getAttribute("autocorrect"), "off");
  equal(field.getAttribute("autocapitalize"), "off");
  equal(field.getAttribute("spellcheck"), "false");
  screen.dispose!();
});

test("Create Game: each view sits at its nib frame: left, top, width and height in points", () => {
  const { screen } = createGame();
  const frames = [...screen.element.querySelectorAll<HTMLElement>(".nib")].map(
    (view) =>
      ["--l", "--t", "--w", "--h"].map((name) =>
        Number(view.style.getPropertyValue(name)),
      ),
  );
  // The nib's centres less half the sizes: labels 110x21 at x 85, the field
  // and buttons 191 wide at x 240.5, pictures 50x50 at x 397.
  deepEqual(frames, [
    [30, 75, 110, 21],
    [145, 70, 191, 31],
    [372, 61, 50, 50],
    [30, 156, 110, 21],
    [145, 147, 191, 40],
    [372, 142, 50, 50],
    [30, 237, 110, 21],
    [145, 228, 191, 40],
    [372, 223, 50, 50],
  ]);
  screen.dispose!();
});

test("Create Game: Back goes back with the back sound; News isn't built yet, with the press sound", () => {
  const { screen, sounds, backed, find, toast } = createGame();
  find(".create-game-back").click();
  equal(backed(), 1);
  find(".create-game-news").click();
  equal(toast(), "News isn't built yet.");
  deepEqual(sounds, [
    "sound/UI_Front_End_Back_Option.mp3",
    "sound/Generic_Push_Button.mp3",
  ]);
  screen.dispose!();
});

test("Create Game: Random Opponent and Facebook aren't built yet, and make no sound, as the original's give them none", () => {
  const { screen, sounds, find, toast } = createGame();
  find('[data-action="random"]').click();
  equal(toast(), "Random opponents aren't built yet.");
  find('[data-action="facebook"]').click();
  equal(toast(), "Challenging Facebook friends isn't built yet.");
  deepEqual(sounds, []);
  deepEqual(
    [...NOT_BUILT.values()],
    [
      "News isn't built yet.",
      "Random opponents aren't built yet.",
      "Challenging Facebook friends isn't built yet.",
    ],
  );
  screen.dispose!();
});

test("Create Game: Go asks about the nickname exactly as typed, then opens the team picker for that player under their spelling", async () => {
  const { screen, asked, teams, go, settle, toast } = createGame(async () => ({
    ok: true,
    value: "Bob-the-Brave",
  }));
  go(" bob-the-brave");
  await settle();
  deepEqual(asked, [" bob-the-brave"]);
  deepEqual(teams, ["Bob-the-Brave"]);
  equal(toast(), "", "nothing to say");
  screen.dispose!();
});

test("Create Game: Go with nothing typed does nothing", async () => {
  const { screen, asked, go, settle } = createGame();
  go("");
  await settle();
  deepEqual(asked, []);
  screen.dispose!();
});

test("Create Game: Go leaves the field, so the keyboard goes away", () => {
  const { screen, field, go } = createGame();
  field.focus();
  equal(document.activeElement, field);
  go("Bob");
  ok(document.activeElement !== field);
  screen.dispose!();
});

test("Create Game: a player who can't be found, or any other problem, is said, and the team picker stays shut", async () => {
  const { screen, teams, go, settle, toast } = createGame(async () => ({
    ok: false,
    message: "Invalid player name.",
    signedOut: false,
  }));
  go("Nobody");
  await settle();
  equal(toast(), "Invalid player name.");
  deepEqual(teams, []);
  screen.dispose!();
});

test("Create Game: what the team picker answers is said", async () => {
  const { screen, go, settle, toast } = createGame(
    async (n) => ({ ok: true, value: n }),
    "Picking a team isn't built yet.",
  );
  go("Bob");
  await settle();
  equal(toast(), "Picking a team isn't built yet.");
  screen.dispose!();
});

test("Create Game: a second Go while the first is still being asked about asks nothing more, and the next one after does", async () => {
  let answer!: (a: Answer<string>) => void;
  const { screen, asked, go, settle } = createGame(
    () => new Promise((resolve) => (answer = resolve)),
  );
  go("Bob");
  go("Bob");
  deepEqual(asked, ["Bob"]);
  answer({ ok: false, message: "Invalid player name.", signedOut: false });
  await settle();
  go("Bob");
  deepEqual(asked, ["Bob", "Bob"]);
  screen.dispose!();
});

test("Create Game: dispose stops a toast's pending fade", () => {
  const { screen, find } = createGame();
  find(".create-game-news").click();
  screen.dispose!();
  mock.timers.runAll();
  equal(find(".toast").classList.contains("visible"), true);
});
