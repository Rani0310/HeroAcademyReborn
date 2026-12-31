import { test, before, after, mock } from "node:test";
import { deepEqual, equal, match, notEqual, ok } from "node:assert/strict";

import {
  clearStorage,
  cutOff,
  mockFetch,
  mockImages,
  setBody,
  setSearch,
} from "./test-utils.js";
import { markCompleted } from "../progress.js";
import { PLAYER_KEY, SIGN_IN_CHANNEL, TOKENS_KEY } from "../account.js";
import { LOCAL_ACCOUNTS_SERVER } from "../config.js";
import { TOLD_GAMES_TICK_MS } from "../games.js";
import type { GameOptions, RunningGame } from "../bootstrap.js";
import type { StartGame } from "../board-screen.js";
import type { ScreenStack } from "../screen-stack.js";

const ROUTES = {
  "Payload/itactics.app/Puzzles/challengesCategories.xml": `<category name="Challenges">
      <category name="Meet the Council"><puzzle filename="challenge001"/></category>
    </category>`,
  "HeroAcademySteam/data/Puzzles/tutorialsCategories.xml": `<category name="Tutorials">
      <puzzle filename="puzzle001"/>
    </category>`,
  "HeroAcademySteam/itactics/en.lproj/Localizable.strings": {
    body: `"Super Challenges" = "Challenges";\n"Civ_humans_DisplayName" = "Council";\n"Civ_orcs_DisplayName" = "The Tribe";\n`,
  },
  // Two teams, for the team picker and the games list.
  "HeroAcademySteam/data/civs.xml": `<civs>
      <civ name="humans" ID="0"><largeEmblemImage>UI/Hum-Emblem-hd.png</largeEmblemImage><emblemImage>UI/HUM-Symbol-hd.png</emblemImage></civ>
      <civ name="orcs" ID="3"><largeEmblemImage>UI/OR-Emblem-hd.png</largeEmblemImage><emblemImage>UI/OR-Symbol-hd.png</emblemImage></civ>
    </civs>`,
  // A pack of avatars.
  "HeroAcademySteam/data/AvatarPacks.xml": `<AvatarPacks>
      <AvatarPack><inventoryID>PACK</inventoryID><icon>UI/Avatars/Spy_v1.jpg</icon><avatar>Spy_v1.jpg</avatar><avatar>Pyro_v1.jpg</avatar></AvatarPack>
    </AvatarPacks>`,
  // Uniform Colors' palettes, two a side.
  "HeroAcademySteam/data/PlayerColors.xml": `<PlayerColors>
      <home><color name="Blue" red="45" green="130" blue="200"/><color name="Cyan" red="0" green="225" blue="200"/></home>
      <away><color name="Red" red="234" green="50" blue="50"/><color name="Green" red="60" green="150" blue="0"/></away>
    </PlayerColors>`,
  // The games server, for a player with no games yet.
  [`${LOCAL_ACCOUNTS_SERVER}/games`]: JSON.stringify({ games: [] }),
  // The menus' press sounds, each served as its own address - what the
  // fake AudioContext below "decodes" it to.
  ...Object.fromEntries(
    [
      "UI_Front_End_Select",
      "UI_Front_End_Back_Option",
      "Generic_Push_Button",
      "UI_Front_End_Begin_Battle",
      "Mx_Title_Theme_v4", // and the home screen's theme
    ].map((name) => {
      const url = `HeroAcademySteam/data/sound/${name}.mp3`;
      return [url, url];
    }),
  ),
};

// Shaped like index.html: the frame with the loading indicator in it, and
// each screen's template.
const PAGE = `
  <div id="frame">
    <div id="loading-hud">
      <div class="loading-label"><span class="loading-text"></span></div>
    </div>
  </div>
  <template id="home-template">
    <div class="screen home-screen">
      <img class="cast" alt="">
      <button data-action="play">Play</button>
      <button data-action="challenges">Challenges</button>
      <button data-action="customize">Customize</button>
      <button class="home-settings" data-action="settings"></button>
      <div class="toast"></div>
    </div>
  </template>
  <template id="settings-template">
    <div class="screen settings-screen">
      <div class="navbar-title"></div>
      <button class="navbar-back"></button>
      <button data-action="create-account" data-when="signed-out"></button>
      <button data-action="login" data-when="signed-out"></button>
      <button data-action="log-out" data-when="signed-in"></button>
      <button data-action="sound"></button>
      <div class="toast"></div>
    </div>
  </template>
  <template id="games-template">
    <div class="screen games-screen">
      <div class="games-list"></div>
      <div class="navbar-title"></div>
      <button class="navbar-back"></button>
      <button data-action="news"></button>
      <button class="games-create" data-action="create-game"></button>
      <button class="games-quick" data-action="quick-game"></button>
      <div class="games-cancel">
        <div class="games-cancel-message"><span class="games-cancel-text"></span></div>
        <button class="games-cancel-game" data-action="cancel-game"></button>
        <button class="games-cancel-keep" data-action="keep-waiting"></button>
      </div>
      <div class="toast"></div>
    </div>
  </template>
  <template id="select-team-template">
    <div class="screen select-team-screen">
      <div class="navbar-title">New Game</div>
      <div class="select-team-avatar left"></div>
      <div class="select-team-avatar right"></div>
      <div class="select-team-heading"></div>
      <div class="select-team-strip"><div class="select-team-track"></div></div>
      <div class="select-team-name"></div>
      <button class="select-team-team-page"></button>
      <div class="select-team-current-games"></div>
      <button class="navbar-back"></button>
      <button class="navbar-news"></button>
      <button class="select-team-cancel"></button>
      <button class="select-team-create"></button>
      <div class="toast"></div>
    </div>
  </template>
  <template id="create-game-template">
    <div class="screen create-game-screen">
      <div class="navbar-title">Create a Game</div>
      <button class="navbar-back"></button>
      <button class="navbar-news"></button>
      <form><input class="create-game-field"></form>
      <button data-action="random"></button>
      <button data-action="facebook"></button>
      <div class="toast"></div>
    </div>
  </template>
  <template id="customize-template">
    <div class="screen customize-screen">
      <button class="navbar-back"></button>
      <button class="navbar-news"></button>
      <div class="navbar-title"></div>
      <div class="customize-sections" hidden></div>
      <div class="navbar-rail" hidden></div>
      <div class="navbar-rail right" hidden></div>
      <div class="customize-pack-list" hidden></div>
      <template class="customize-pack-template">
        <button class="customize-pack">
          <img class="customize-pack-icon">
          <span class="customize-pack-name"></span>
          <span class="customize-pack-description"></span>
        </button>
      </template>
      <div class="customize-avatar-panel" hidden>
        <div class="customize-pack-title"></div>
        <div class="customize-picks"></div>
        <div class="customize-pack-blurb"></div>
      </div>
      <template class="customize-pick-template">
        <button class="customize-pick" role="radio" aria-checked="false">
          <span class="customize-pick-avatar"></span>
        </button>
      </template>
      <div class="customize-avatar-card" hidden>
        <div class="customize-avatar"></div>
        <div class="customize-avatar-caption"></div>
      </div>
      <div class="customize-color-panel" hidden>
        <div class="customize-panel-title"></div>
        <div class="customize-panel-blurb"></div>
        <div class="customize-color-row" data-row="0"><div class="customize-row-label"></div></div>
        <div class="customize-color-row" data-row="1"><div class="customize-row-label"></div></div>
      </div>
      <template class="customize-swatch-template">
        <button class="customize-swatch"><span class="customize-chip"></span></button>
      </template>
      <div class="toast"></div>
    </div>
  </template>
  <template id="challenges-template">
    <div class="screen challenges-screen">
      <button class="btn-back"></button>
      <div class="topbar-title"></div>
      <button class="btn-help"></button>
      <div class="list"></div>
      <template class="row-template">
        <a class="row"><img data-marker><span data-label></span><span data-count></span></a>
      </template>
      <div class="toast"></div>
    </div>
  </template>
  <template id="board-template">
    <div class="screen board-screen">
      <canvas id="board"></canvas>
      <div id="dialog-overlay">
        <div id="dialog-box"><div id="dialog-text"></div></div>
      </div>
      <div id="ending-choices"></div>
      <template id="ending-choice-template"><button></button></template>
    </div>
  </template>`;

/**
 * Every game a board screen started, through startBoard below: what it was
 * asked for, a way to finish its load, how many times it has been stopped
 * and left for another screen, and how many times told the player's games
 * have changed.
 */
const games: {
  options: GameOptions;
  load(): void;
  fail(): void;
  stops: number;
  hides: number;
  changes: number;
}[] = [];

/** Stands in for the real game (app-main.ts's): each one loads, or fails to, when the test says so. */
const startBoard: StartGame = (options) =>
  new Promise((resolve, reject) => {
    const game = {
      options,
      stops: 0,
      hides: 0,
      changes: 0,
      load: () =>
        resolve({
          stop: () => game.stops++,
          hidden: () => game.hides++,
          gamesChanged: () => game.changes++,
        } as unknown as RunningGame),
      fail: () => reject(new Error("no board")),
    };
    games.push(game);
  });

/** Every pause the app has asked for (its milliseconds), each ending when its `end` is called. */
const pauses: { ms: number; end: () => void }[] = [];

/** Stands in for app-main.ts's pause: it lasts until the test ends it. */
const pause = (ms: number) =>
  new Promise<void>((resolve) => pauses.push({ ms, end: resolve }));

/**
 * Lets the stack's queued changes, loads and (instant) slides run - and
 * jsdom's history.back(), whose popstate comes on a timer.
 */
const settle = async () => {
  for (let i = 0; i < 5; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
};

/** What's in the frame, bottom to top: each screen's kind and title, and whether it's covered. */
const frame = () =>
  [...document.querySelectorAll("#frame > .screen")].map((screen) => {
    const kind = screen.classList.contains("home-screen")
      ? "home"
      : screen.classList.contains("board-screen")
        ? "board"
        : screen.classList.contains("games-screen")
          ? "games"
          : screen.classList.contains("create-game-screen")
            ? "create-game"
            : screen.classList.contains("select-team-screen")
              ? "new-game"
              : screen.classList.contains("settings-screen")
                ? "settings"
                : screen.classList.contains("customize-screen")
                  ? "customize"
                  : "menu";
    const title = screen.querySelector(
      ".topbar-title, .screen:not(.select-team-screen) .navbar-title, .select-team-heading",
    )?.textContent;
    const covered = screen.classList.contains("covered") ? " (covered)" : "";
    return `${kind}${title ? ` "${title}"` : ""}${covered}`;
  });

const top = () =>
  document.getElementById("frame")!.lastElementChild as HTMLElement;

const loadingShown = () =>
  document.getElementById("loading-hud")!.classList.contains("visible");

/** How many animations the page has run - two for each slide. */
let animations = 0;

/** How many AudioContexts the page has made, and how often they were resumed. */
const audio = { made: 0, resumes: 0 };

/** Every sound started, by the file it was decoded from, and whether it has been stopped since. */
const sounds: { file: string; stopped: boolean }[] = [];

// jsdom has no Web Audio, and every press on the app reaches sound.ts's
// listener (see the first test). In place for the whole file: the page's
// context, once made inside a press, stays made. It "decodes" a file to the text it
// was served as, and its sounds play until they're stopped.
Object.defineProperty(globalThis, "AudioContext", {
  configurable: true,
  writable: true,
  value: class {
    state = "suspended";
    destination = {};
    constructor() {
      audio.made++;
    }
    resume() {
      audio.resumes++;
      // Started only from inside a press, as Safari does.
      if (window.event) this.state = "running";
      return Promise.resolve();
    }
    async decodeAudioData(bytes: ArrayBuffer) {
      return new TextDecoder().decode(bytes);
    }
    createGain() {
      return { gain: { value: 1 }, connect: (node: unknown) => node };
    }
    createBufferSource() {
      const sound = { file: "", stopped: false };
      const source = {
        buffer: null as string | null,
        playbackRate: { value: 1 },
        loop: false,
        connect: (node: unknown) => node,
        start() {
          sound.file = source.buffer!;
          sounds.push(sound);
        },
        stop() {
          sound.stopped = true;
        },
      };
      return source;
    }
  },
});

let restoreFetch: () => void;
before(() => {
  // A games list up looks for games told to it every 5s (games.ts); a real
  // interval would keep the tests from ever finishing, so all of them run
  // on the mocked clock.
  mock.timers.enable({ apis: ["setInterval"] });
  restoreFetch = mockFetch(ROUTES);
  // jsdom has no Web Animations: every slide finishes at once.
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    value: () => {
      animations++;
      return { finished: Promise.resolve() };
    },
  });
  // Nor a FontFaceSet: every font is in at once.
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { load: async () => [] },
  });
});
after(() => {
  restoreFetch();
  mock.restoreAll();
  mock.timers.reset();
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  delete (document as Partial<Document> & { fonts?: unknown }).fonts;
  setSearch("");
});

// Runs first: no press before it has made the page's AudioContexts.
test("startApp: the first press on the menus makes and resumes the board's AudioContext, before any board loads - Safari only starts audio inside a press", async () => {
  const { startApp } = await import("../app.js");
  setBody(PAGE);
  setSearch("");
  window.history.replaceState(null, "", location.href);
  startApp(startBoard, pause);
  await settle();
  // The home screen's theme asked for one - and asked it to resume, which
  // a real browser refuses without a press.
  equal(audio.made, 1);
  equal(audio.resumes, 1);

  (top().querySelector("[data-action=challenges]") as HTMLElement).click();
  // A fresh one, inside the click itself, not some time after it.
  equal(audio.made, 2);
  equal(audio.resumes, 2);
  equal(games.length, 0);
  await settle();
});

test("startApp: the home screen's theme plays through Web Audio, as the board's sounds do, from the first press - so iOS doesn't pause the phone's own media for it", async () => {
  const { startApp } = await import("../app.js");
  setBody(PAGE);
  setSearch("");
  window.history.replaceState(null, "", location.href);
  sounds.length = 0;
  startApp(startBoard, pause);
  await settle();
  // The press above already let audio start: it plays straight away.
  deepEqual(sounds, [
    {
      file: "HeroAcademySteam/data/sound/Mx_Title_Theme_v4.mp3",
      stopped: false,
    },
  ]);

  // Leaving the home screen silences it.
  (top().querySelector("[data-action=challenges]") as HTMLElement).click();
  await settle();
  deepEqual(
    sounds.map(({ file, stopped }) => `${file} ${stopped}`),
    [
      "HeroAcademySteam/data/sound/Mx_Title_Theme_v4.mp3 true",
      "HeroAcademySteam/data/sound/UI_Front_End_Select.mp3 false",
    ],
  );
});

test("startApp: opens on the home screen, and slides through the menus and back", async () => {
  const { startApp } = await import("../app.js");
  setBody(PAGE);
  setSearch("");
  window.history.replaceState(null, "", location.href);
  startApp(startBoard, pause);
  await settle();
  deepEqual(frame(), ["home"]);

  (top().querySelector("[data-action=challenges]") as HTMLElement).click();
  await settle();
  deepEqual(frame(), ["home (covered)", 'menu "Challenges"']);
  equal(location.search, "?screen=challenges");

  (top().querySelectorAll(".row")[1] as HTMLElement).click(); // the Council
  await settle();
  deepEqual(frame(), [
    "home (covered)",
    'menu "Challenges" (covered)',
    'menu "Meet the Council"',
  ]);
  equal(location.search, "?screen=challenges&pack=meet-the-council");

  // The screen's own back is the browser's back, and its popstate pops it.
  (top().querySelector(".btn-back") as HTMLElement).click();
  await settle();
  deepEqual(frame(), ["home (covered)", 'menu "Challenges"']);
  equal(location.search, "?screen=challenges");
});

/**
 * Stands in for the sign-in window, the sign-in server and signed-in.html:
 * the window opens (unless `blocked`), and `finish` sends the code back on
 * the channel as signed-in.html does, with the server answering the token
 * and player-details requests for Ada_99. Call `restore` when done.
 */
function fakeSignIn(options: { blocked?: boolean } = {}) {
  const realOpen = window.open;
  const realFetch = globalThis.fetch;
  const opened = { location: { href: "" }, closed: false };
  let opens = 0;
  window.open = () => {
    opens++;
    return options.blocked ? null : (opened as unknown as Window);
  };
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    // The test page is at https://localhost/, so sign-in uses the local server.
    if (url === `${LOCAL_ACCOUNTS_SERVER}/token`) {
      return Response.json({
        access_token: "at-1",
        refresh_token: "rt-1",
        expires_in: 3600,
      });
    }
    if (url === `${LOCAL_ACCOUNTS_SERVER}/me`) {
      return Response.json({ sub: "id-1", nickname: "Ada_99" });
    }
    return realFetch(input, init);
  }) as typeof fetch;
  const request = () => new URL(opened.location.href).searchParams;
  return {
    opens: () => opens,
    request,
    async finish() {
      while (opened.location.href === "") await settle();
      const signedInPage = new BroadcastChannel(SIGN_IN_CHANNEL);
      signedInPage.postMessage({
        state: request().get("state"),
        code: "code-1",
        error: null,
      });
      signedInPage.close();
    },
    restore() {
      window.open = realOpen;
      globalThis.fetch = realFetch;
    },
  };
}

/** Tokens good for the next hour, as signing in leaves. */
const freshTokens = () =>
  JSON.stringify({
    access: "at-1",
    refresh: "rt-1",
    expiresAt: Date.now() + 3600_000,
  });

/** Starts the app at `search`, with `player` (or nobody) signed in on this browser, and their tokens. */
async function startSignedIn(
  search: string,
  player: { id: string; nickname: string } | null,
) {
  const { startApp } = await import("../app.js");
  clearStorage();
  if (player) {
    localStorage.setItem(PLAYER_KEY, JSON.stringify(player));
    localStorage.setItem(TOKENS_KEY, freshTokens());
  }
  setBody(PAGE);
  setSearch(search);
  window.history.replaceState(null, "", location.href);
  const stack = startApp(startBoard, pause);
  await settle();
  return stack;
}

test("startApp: Play, signed in, opens your games; back from them goes home", async () => {
  await startSignedIn("", { id: "id-1", nickname: "Ada_99" });
  (top().querySelector("[data-action=play]") as HTMLElement).click();
  await settle();
  deepEqual(frame(), ["home (covered)", `games "Ada_99's Games"`]);
  equal(location.search, "?screen=games");

  (top().querySelector(".games-screen .navbar-back") as HTMLElement).click();
  await settle();
  deepEqual(frame(), ["home"]);
  clearStorage();
  setSearch("");
});

test("startApp: Play, signed out, brings up the sign-in window straight away, then opens your games", async () => {
  await startSignedIn("", null);
  const signIn = fakeSignIn();
  try {
    (top().querySelector("[data-action=play]") as HTMLElement).click();
    equal(signIn.opens(), 1, "the window opens in the press itself");
    await signIn.finish();
    equal(signIn.request().get("prompt"), "login", "on signing in");
    while (!top().classList.contains("games-screen")) await settle();
  } finally {
    signIn.restore();
  }
  deepEqual(frame(), ["home (covered)", `games "Ada_99's Games"`]);
  deepEqual(JSON.parse(localStorage.getItem(PLAYER_KEY)!), {
    id: "id-1",
    nickname: "Ada_99",
  });
  // With the tokens to play online with.
  const tokens = JSON.parse(localStorage.getItem(TOKENS_KEY)!);
  equal(tokens.access, "at-1");
  equal(tokens.refresh, "rt-1");
  ok(Math.abs(tokens.expiresAt - (Date.now() + 3600_000)) < 60_000);

  // Remembered: back home, Play goes straight to the games.
  (top().querySelector(".games-screen .navbar-back") as HTMLElement).click();
  await settle();
  const again = fakeSignIn();
  (top().querySelector("[data-action=play]") as HTMLElement).click();
  await settle();
  again.restore();
  equal(again.opens(), 0);
  deepEqual(frame(), ["home (covered)", `games "Ada_99's Games"`]);
  clearStorage();
  setSearch("");
});

test("startApp: Play, signed out, says so on the home screen when the sign-in window is blocked, and the next press tries again", async () => {
  await startSignedIn("", null);
  const signIn = fakeSignIn({ blocked: true });
  (top().querySelector("[data-action=play]") as HTMLElement).click();
  await settle();
  signIn.restore();
  deepEqual(frame(), ["home"]);
  equal(
    top().querySelector(".toast")!.textContent,
    "Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.",
  );

  const again = fakeSignIn({ blocked: true });
  (top().querySelector("[data-action=play]") as HTMLElement).click();
  await settle();
  again.restore();
  equal(again.opens(), 1, "a sign-in that's over doesn't hold up the next");
  setSearch("");
});

test("startApp: pressing again while the sign-in window is open opens no second one", async () => {
  await startSignedIn("", null);
  const signIn = fakeSignIn();
  try {
    (top().querySelector("[data-action=play]") as HTMLElement).click();
    (top().querySelector("[data-action=play]") as HTMLElement).click();
    equal(signIn.opens(), 1);
    await signIn.finish();
    while (!top().classList.contains("games-screen")) await settle();
  } finally {
    signIn.restore();
  }
  deepEqual(frame(), ["home (covered)", `games "Ada_99's Games"`]);
  clearStorage();
  setSearch("");
});

test("startApp: your games' address, signed out, opens the home screen instead, whose Play signs in", async () => {
  await startSignedIn("?screen=games", null);
  deepEqual(frame(), ["home"]);
  equal(location.search, "");

  await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
  deepEqual(frame(), [`games "Ada_99's Games"`]);
  clearStorage();
  setSearch("");
});

test("startApp: a games entry in the history, with nobody remembered, shows the home screen in its place", async () => {
  // As after signing in on a browser that wouldn't store it, then
  // reloading and going back and forward.
  const stack = await startSignedIn("", null);
  await stack.popState({ depth: 1, route: { screen: "games" } });
  await settle();
  deepEqual(frame(), ["home (covered)", "home"]);
  setSearch("");
});

test("startApp: the theme plays on through settings, whose Sound button turns the app's sound off - the theme stops, presses go quiet, its own too - and back on, the theme starting there and then; kept on this browser", async () => {
  const isTheme = (played: { file: string }) =>
    played.file === "HeroAcademySteam/data/sound/Mx_Title_Theme_v4.mp3";
  sounds.length = 0;
  window.dispatchEvent(new Event("pointerdown")); // audio may start
  await startSignedIn("", null);
  const homeTheme = sounds.filter(isTheme).at(-1)!;
  (top().querySelector("[data-action=settings]") as HTMLElement).click();
  await settle();
  deepEqual(frame(), ["home (covered)", 'settings "Settings"']);
  equal(homeTheme.stopped, false); // as the original's: it plays on
  const sound = top().querySelector("[data-action=sound]") as HTMLElement;
  equal(sound.textContent, "Sound: ON");

  const before = sounds.length;
  sound.click();
  await settle();
  equal(sound.textContent, "Sound: OFF");
  equal(localStorage.getItem("SoundsEnabled"), "false");
  // Every sound so far stopped, the theme too, and its own press sound
  // never played: as the original's, it comes after sound has gone off.
  equal(sounds.length, before);
  ok(sounds.every((played) => played.stopped));

  sound.click(); // sound back on: the theme from the beginning, and the press
  await settle();
  equal(sound.textContent, "Sound: ON");
  equal(localStorage.getItem("SoundsEnabled"), "true");
  deepEqual(
    sounds.slice(before).map(({ file, stopped }) => `${file} ${stopped}`),
    [
      "HeroAcademySteam/data/sound/Mx_Title_Theme_v4.mp3 false",
      "HeroAcademySteam/data/sound/UI_Front_End_Select.mp3 false",
    ],
  );
  const settingsTheme = sounds[before]!;

  // Back home, Back's sound is heard, and the theme plays on rather than
  // starting over.
  const heard = sounds.length;
  (top().querySelector(".settings-screen .navbar-back") as HTMLElement).click();
  await settle();
  ok(
    sounds
      .slice(heard)
      .some(
        ({ file, stopped }) =>
          file === "HeroAcademySteam/data/sound/UI_Front_End_Back_Option.mp3" &&
          !stopped,
      ),
  );
  equal(settingsTheme.stopped, false);
  clearStorage();
  setSearch("");
});

test("startApp: the gear opens settings, whose Login and Create Account open the sign-in server's page on signing in and signing up, then show you signed in", async () => {
  for (const [action, prompt] of [
    ["login", "login"],
    ["create-account", "create"],
  ]) {
    await startSignedIn("", null);
    (top().querySelector("[data-action=settings]") as HTMLElement).click();
    await settle();
    deepEqual(frame(), ["home (covered)", 'settings "Settings"']);
    equal(location.search, "?screen=settings");

    const signIn = fakeSignIn();
    try {
      (top().querySelector(`[data-action=${action}]`) as HTMLElement).click();
      equal(signIn.opens(), 1, action);
      await signIn.finish();
      equal(signIn.request().get("prompt"), prompt, action);
      while (
        top().querySelector(".settings-screen .navbar-title")!.textContent ===
        "Settings"
      ) {
        await settle();
      }
    } finally {
      signIn.restore();
    }
    deepEqual(frame(), ["home (covered)", `settings "Ada_99's Settings"`]);
    clearStorage();
    setSearch("");
  }
});

test("startApp: Create Game opens from your games; Go looks the nickname up on the games server behind Validating Nickname..., and says why when there's no such player", async () => {
  await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
  (top().querySelector("[data-action=create-game]") as HTMLElement).click();
  await settle();
  deepEqual(frame(), [
    `games "Ada_99's Games" (covered)`,
    'create-game "Create a Game"',
  ]);

  const realFetch = globalThis.fetch;
  const asked: { url: string; authorization: string | null }[] = [];
  let answer!: (response: Response) => void;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    asked.push({
      url: String(input),
      authorization: new Headers(init?.headers).get("authorization"),
    });
    return new Promise<Response>((resolve) => (answer = resolve));
  }) as typeof fetch;
  try {
    (top().querySelector(".create-game-field") as HTMLInputElement).value =
      "bob-the-brave";
    (top().querySelector("form") as HTMLFormElement).requestSubmit();
    await settle();
    ok(loadingShown(), "the indicator is up while it asks");
    // Looked up in the string table (this page's has no entry for it, so
    // it shows the key in brackets).
    equal(
      document.querySelector("#loading-hud .loading-text")!.textContent,
      "[Validating Nickname...]",
    );
    deepEqual(asked, [
      {
        url: `${LOCAL_ACCOUNTS_SERVER}/players/bob-the-brave`,
        authorization: "Bearer at-1",
      },
    ]);
    answer(
      Response.json(
        { error: "no-such-player", message: "Invalid player name." },
        { status: 404 },
      ),
    );
    await settle();
  } finally {
    globalThis.fetch = realFetch;
  }
  ok(!loadingShown());
  equal(top().querySelector(".toast")!.textContent, "Invalid player name.");

  (
    top().querySelector(".create-game-screen .navbar-back") as HTMLElement
  ).click();
  await settle();
  deepEqual(frame(), [`games "Ada_99's Games"`]);
  clearStorage();
});

test("startApp: a player remembered without tokens to play online with isn't signed in: Play brings up the sign-in window", async () => {
  // As someone who signed in before the game kept its tokens.
  const { startApp } = await import("../app.js");
  clearStorage();
  localStorage.setItem(
    PLAYER_KEY,
    JSON.stringify({ id: "id-1", nickname: "Ada_99" }),
  );
  setBody(PAGE);
  setSearch("");
  window.history.replaceState(null, "", location.href);
  startApp(startBoard, pause);
  await settle();
  const signIn = fakeSignIn({ blocked: true });
  (top().querySelector("[data-action=play]") as HTMLElement).click();
  await settle();
  signIn.restore();
  equal(signIn.opens(), 1);
  deepEqual(frame(), ["home"]);
  clearStorage();
});

test("startApp: Create Game, told by the server the player isn't signed in any more, says so and forgets them, so Play asks again", async () => {
  await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
  (top().querySelector("[data-action=create-game]") as HTMLElement).click();
  await settle();
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    Response.json(
      { error: "not-signed-in", message: "Not logged in." },
      { status: 401 },
    )) as typeof fetch;
  try {
    (top().querySelector(".create-game-field") as HTMLInputElement).value =
      "Bob";
    (top().querySelector("form") as HTMLFormElement).requestSubmit();
    await settle();
  } finally {
    globalThis.fetch = realFetch;
  }
  equal(top().querySelector(".toast")!.textContent, "Not logged in.");
  equal(localStorage.getItem(PLAYER_KEY), null);
  equal(localStorage.getItem(TOKENS_KEY), null);

  // Back through the games to the home screen, where Play signs in again.
  (
    top().querySelector(".create-game-screen .navbar-back") as HTMLElement
  ).click();
  await settle();
  (top().querySelector(".games-screen .navbar-back") as HTMLElement).click();
  await settle();
  const signIn = fakeSignIn({ blocked: true });
  (top().querySelector("[data-action=play]") as HTMLElement).click();
  await settle();
  signIn.restore();
  equal(signIn.opens(), 1);
  setSearch("");
});

test("startApp: Create Game's other problems leave the player signed in", async () => {
  await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
  (top().querySelector("[data-action=create-game]") as HTMLElement).click();
  await settle();
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    Response.json(
      { error: "no-such-player", message: "Invalid player name." },
      { status: 404 },
    )) as typeof fetch;
  try {
    (top().querySelector(".create-game-field") as HTMLInputElement).value =
      "Nobody";
    (top().querySelector("form") as HTMLFormElement).requestSubmit();
    await settle();
  } finally {
    globalThis.fetch = realFetch;
  }
  equal(top().querySelector(".toast")!.textContent, "Invalid player name.");
  deepEqual(JSON.parse(localStorage.getItem(PLAYER_KEY)!), {
    id: "id-1",
    nickname: "Ada_99",
  });
  clearStorage();
  setSearch("");
});

/**
 * Stands in for the games server: each request's method, address and body,
 * answered by `answer` - but for the waits on the player's games
 * (`/games?after=`, the app's watch on them), each kept apart with what
 * it waits past and answered by `wait`: never, until it's given up on, by
 * default; and for the player's colours and avatar (`/colors` and
 * `/avatar`, asked for as they sign in and by the Customize screens), each
 * kept apart with its method and body and answered by `colors` and
 * `avatar`: no picks, by default. Another player's are the same, answered
 * by `playerColors` and `playerAvatar`.
 */
function fakeGamesServer(
  answer: (method: string, url: string) => Response | Promise<Response>,
  wait: (after: number) => Response | Promise<Response> = () =>
    new Promise<Response>(() => {}),
  colors: (
    method: string,
    body: unknown,
  ) => Response | Promise<Response> = () =>
    Response.json({ colors: { home: null, away: null } }),
  playerColors: (nickname: string) => Response | Promise<Response> = () =>
    Response.json({ colors: { home: null, away: null } }),
  avatar: (
    method: string,
    body: unknown,
  ) => Response | Promise<Response> = () => Response.json({ avatar: null }),
  playerAvatar: (nickname: string) => Response | Promise<Response> = () =>
    Response.json({ avatar: null }),
) {
  const realFetch = globalThis.fetch;
  const requests: {
    method: string;
    url: string;
    body: unknown;
  }[] = [];
  const waits: { after: number; signal: AbortSignal }[] = [];
  const colorRequests: { method: string; body: unknown }[] = [];
  /** Each player whose colours were asked for, by the nickname asked with. */
  const playerColorRequests: string[] = [];
  const avatarRequests: { method: string; body: unknown }[] = [];
  /** Each player whose avatar was asked for. */
  const playerAvatarRequests: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (!url.startsWith(LOCAL_ACCOUNTS_SERVER)) return realFetch(input, init);
    const method = init?.method ?? "GET";
    const path = url.slice(LOCAL_ACCOUNTS_SERVER.length);
    if (path === "/colors") {
      const body =
        init?.body === undefined ? undefined : JSON.parse(String(init.body));
      colorRequests.push({ method, body });
      return colors(method, body);
    }
    if (path === "/avatar") {
      const body =
        init?.body === undefined ? undefined : JSON.parse(String(init.body));
      avatarRequests.push({ method, body });
      return avatar(method, body);
    }
    const theirs = /^\/players\/([^/]+)\/(colors|avatar)$/.exec(path);
    if (theirs) {
      const nickname = decodeURIComponent(theirs[1]!);
      if (theirs[2] === "avatar") {
        playerAvatarRequests.push(nickname);
        return playerAvatar(nickname);
      }
      playerColorRequests.push(nickname);
      return playerColors(nickname);
    }
    const after = /^\/games\?after=(\d+)$/.exec(path);
    if (after) waits.push({ after: Number(after[1]), signal: init!.signal! });
    else {
      requests.push({
        method,
        url: path,
        body:
          init?.body === undefined ? undefined : JSON.parse(String(init.body)),
      });
    }
    const answered = after ? wait(Number(after[1])) : answer(method, path);
    // Given up on, it fails, as a real fetch does.
    const signal = init?.signal;
    if (!signal) return answered;
    return new Promise<Response>((resolve, reject) => {
      signal.addEventListener("abort", () =>
        reject(new DOMException("Given up", "AbortError")),
      );
      Promise.resolve(answered).then(resolve, reject);
    });
  }) as typeof fetch;
  return {
    requests,
    waits,
    colorRequests,
    playerColorRequests,
    avatarRequests,
    playerAvatarRequests,
    restore: () => (globalThis.fetch = realFetch),
  };
}

const BOBS_GAME = {
  id: "g-1",
  board: 2,
  method: "custom",
  createdAt: "2026-11-15T00:00:00.000Z",
  turn: 0,
  turnCount: 0,
  lastTurnAt: null,
  complete: false,
  outcome: null,
  winner: null,
  you: 0,
  players: [
    { seat: 0, nickname: "Ada_99", team: "orcs", color: null, avatar: null },
    {
      seat: 1,
      nickname: "Bob-the-Brave",
      team: "humans",
      color: null,
      avatar: null,
    },
  ],
};

/** Signed in on your games, through Create Game and Go to the team picker for Bob-the-Brave. */
async function openTeamPicker(
  answer: (method: string, url: string) => Response | Promise<Response>,
  // One game going with Bob, one finished with him, and one with someone
  // else: only the first counts as an active game with him.
  games: () => Response = () =>
    Response.json({
      games: [
        BOBS_GAME,
        { ...BOBS_GAME, id: "g-2", complete: true },
        {
          ...BOBS_GAME,
          id: "g-3",
          players: [
            {
              seat: 0,
              nickname: "Ada_99",
              team: "orcs",
              color: null,
              avatar: null,
            },
            {
              seat: 1,
              nickname: "Cyrano",
              team: null,
              color: null,
              avatar: null,
            },
          ],
        },
      ],
    }),
) {
  await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
  const server = fakeGamesServer((method, url) => {
    if (url.startsWith("/players/")) {
      return Response.json({ player: { nickname: "Bob-the-Brave" } });
    }
    if (method === "GET" && url === "/games") return games();
    return answer(method, url);
  });
  (top().querySelector("[data-action=create-game]") as HTMLElement).click();
  await settle();
  (top().querySelector(".create-game-field") as HTMLInputElement).value =
    "bob-the-brave";
  (top().querySelector("form") as HTMLFormElement).requestSubmit();
  await settle();
  return server;
}

test("startApp: a new game's team picker, and a rematch's, dress you in your home pick and the opponent in their away pick, asked of the server; one that can't say leaves them in the away side's first - told you're signed out, it forgets you; a random opponent's dresses you in your home pick", async () => {
  const tints = () =>
    [".select-team-avatar.left", ".select-team-avatar.right"].map((selector) =>
      top()
        .querySelector<HTMLElement>(selector)!
        .style.getPropertyValue("--team-colour"),
    );
  let theirs: () => Response = () =>
    Response.json({ colors: { home: "Cyan", away: "Green" } });
  const ADAS = { colors: { home: "Cyan", away: null } };
  let answerAda: ((response: Response) => void) | null = null;
  let adaAsked = 0;
  const server = fakeGamesServer(
    () => Response.json({ games: [] }),
    undefined,
    // Ada's own, asked for as she signs in: the first time, slow.
    () =>
      ++adaAsked === 1
        ? new Promise((resolve) => (answerAda = resolve))
        : Response.json(ADAS),
    () => theirs(),
  );
  const ada = { id: "id-1", nickname: "Ada_99" };
  try {
    // The picker waits for Ada's own colours.
    await startSignedIn("?screen=new-game&opponent=Bob-the-Brave", ada);
    await settle();
    ok(!document.querySelector(".select-team-screen"), "waiting for Ada's");
    answerAda!(Response.json(ADAS));
    await settle();
    deepEqual(tints(), ["rgb(0, 225, 200)", "rgb(60, 150, 0)"]);

    await startSignedIn("?screen=rematch&id=g-1&opponent=Bob-the-Brave", ada);
    await settle();
    deepEqual(tints(), ["rgb(0, 225, 200)", "rgb(60, 150, 0)"]);
    deepEqual(server.playerColorRequests, ["Bob-the-Brave", "Bob-the-Brave"]);

    // Finding a random opponent, Ada's seat isn't known yet: she's in her
    // primary colour, her home pick, and the opponent unknown - and no one's
    // colours are asked for.
    await startSignedIn("?screen=random-opponent", ada);
    await settle();
    deepEqual(tints(), ["rgb(0, 225, 200)", ""]);
    deepEqual(server.playerColorRequests, ["Bob-the-Brave", "Bob-the-Brave"]);

    theirs = () => new Response("down", { status: 503 });
    await startSignedIn("?screen=new-game&opponent=Bob-the-Brave", ada);
    await settle();
    deepEqual(tints(), ["rgb(0, 225, 200)", "rgb(234, 50, 50)"]);
    ok(localStorage.getItem(PLAYER_KEY), "still signed in");

    theirs = () =>
      Response.json(
        { error: "not-signed-in", message: "Not logged in." },
        { status: 401 },
      );
    await startSignedIn("?screen=new-game&opponent=Bob-the-Brave", ada);
    await settle();
    deepEqual(tints(), ["rgb(45, 130, 200)", "rgb(234, 50, 50)"]);
    equal(localStorage.getItem(PLAYER_KEY), null);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: Go opens the team picker for the player found, with civs.xml's teams and how many games you have with them; Create! starts the game behind Creating, then goes back to your games", async () => {
  mock.method(Math, "random", () => 0);
  let created!: (response: Response) => void;
  const server = await openTeamPicker(
    () => new Promise((resolve) => (created = resolve)),
  );
  try {
    deepEqual(frame(), [
      `games "Ada_99's Games" (covered)`,
      'create-game "Create a Game" (covered)',
      'new-game "Start game with Bob-the-Brave"',
    ]);
    equal(location.search, "?screen=new-game&opponent=Bob-the-Brave");
    // Two teams: Random between them, and the strip starts on it.
    deepEqual(
      [...top().querySelectorAll(".select-team-emblem")].map((img) =>
        img.getAttribute("src"),
      ),
      [
        "HeroAcademySteam/data/UI/Hum-Emblem-hd.png",
        "HeroAcademySteam/data/UI/Random-Emblem-hd.png",
        "HeroAcademySteam/data/UI/OR-Emblem-hd.png",
      ],
    );
    equal(top().querySelector(".select-team-name")!.textContent, "Random");
    equal(
      top().querySelector(".select-team-current-games")!.textContent,
      "You have one active game with Bob-the-Brave.",
    );

    // Create!, with Random picked: a team at random (Math.random 0: the first).
    (top().querySelector(".select-team-create") as HTMLElement).click();
    await settle();
    ok(loadingShown());
    equal(
      document.querySelector("#loading-hud .loading-text")!.textContent,
      "[Creating]",
    );
    deepEqual(server.requests.at(-1), {
      method: "POST",
      url: "/games",
      body: { opponent: "Bob-the-Brave", team: "humans" },
    });
    created(Response.json({ game: BOBS_GAME }, { status: 201 }));
    await settle();
    await settle();
  } finally {
    server.restore();
  }
  ok(!loadingShown());
  deepEqual(frame(), [`games "Ada_99's Games"`]);
  equal(location.search, "?screen=games");
  // Back on the games list, it fetches them again: the new one's there.
  deepEqual(server.requests.at(-1), {
    method: "GET",
    url: "/games",
    body: undefined,
  });
  deepEqual(
    [...top().querySelectorAll(".games-opponent")].map(
      (name) => name.textContent,
    ),
    ["Cyrano", "Bob-the-Brave", "Bob-the-Brave"],
  );
  clearStorage();
});

const MATCHED_GAME = {
  ...BOBS_GAME,
  id: "g-9",
  method: "matchmade",
  turn: 1,
  winner: null,
  you: 1,
  players: [
    {
      seat: 0,
      nickname: "Bob-the-Brave",
      team: "orcs",
      color: null,
      avatar: null,
    },
    { seat: 1, nickname: "Ada_99", team: "humans", color: null, avatar: null },
  ],
};

/** Ada's game still waiting for a random opponent. */
const WAITING_GAME = {
  ...MATCHED_GAME,
  id: "g-10",
  you: 0,
  players: [
    { seat: 0, nickname: "Ada_99", team: "humans", color: null, avatar: null },
  ],
};

/** Signed in on your games, through Create Game and Random Opponent to the team picker; `found` answers Search!, and `one` a fetch of a game. */
async function openRandomPicker(
  found: () => Response | Promise<Response>,
  one: () => Response = () => new Response("", { status: 404 }),
) {
  await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
  const server = fakeGamesServer((_method, url) =>
    url === "/matchmaking"
      ? found()
      : url === "/games"
        ? Response.json({ games: [BOBS_GAME] })
        : one(),
  );
  (top().querySelector("[data-action=create-game]") as HTMLElement).click();
  await settle();
  (top().querySelector("[data-action=random]") as HTMLElement).click();
  await settle();
  return server;
}

const pressSearch = () =>
  (top().querySelector(".select-team-create") as HTMLElement).click();

test("startApp: Random Opponent opens the team picker for one, asking the server nothing; Search! asks for one behind Searching, and with no one waiting goes back to your games, the new one among them, and no more said", async () => {
  let answer!: (response: Response) => void;
  const server = await openRandomPicker(
    () => new Promise((resolve) => (answer = resolve)),
  );
  try {
    deepEqual(frame(), [
      `games "Ada_99's Games" (covered)`,
      'create-game "Create a Game" (covered)',
      'new-game "Find a random opponent"',
    ]);
    equal(location.search, "?screen=random-opponent");
    deepEqual(server.requests, []);

    pressSearch();
    await settle();
    ok(loadingShown());
    equal(
      document.querySelector("#loading-hud .loading-text")!.textContent,
      "[Searching]",
    );
    equal(server.requests.length, 1);
    equal(server.requests[0]!.method, "POST");
    equal(server.requests[0]!.url, "/matchmaking");
    ok(
      ["humans", "orcs"].includes(
        (server.requests[0]!.body as { team: string }).team,
      ),
    );
    answer(
      Response.json({ status: "queued", game: WAITING_GAME }, { status: 201 }),
    );
    await settle();
    await settle();
    ok(!loadingShown());
    deepEqual(frame(), [`games "Ada_99's Games"`]);
    equal(server.requests.at(-1)!.url, "/games");
    equal(top().querySelectorAll(".games-game").length, 1);
    equal(top().querySelector(".toast")!.textContent, "");
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: Quick Game opens the random opponent's team picker straight over your games, where Cancel goes back", async () => {
  await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
  const server = fakeGamesServer(() => Response.json({ games: [] }));
  try {
    (top().querySelector("[data-action=quick-game]") as HTMLElement).click();
    await settle();
    deepEqual(frame(), [
      `games "Ada_99's Games" (covered)`,
      'new-game "Find a random opponent"',
    ]);
    equal(location.search, "?screen=random-opponent");
    deepEqual(server.requests, []);
    (top().querySelector(".select-team-cancel") as HTMLElement).click();
    await settle();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games"`]);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

/** Stands in for the swatch art, which Uniform Colors tints: it loads. */
const swatchArt = () =>
  mockImages({
    "HeroAcademySteam/data/UI/ColorSwatch_Color-hd.png": { w: 50, h: 50 },
  });

/** Uniform Colors' swatch for `name` on `side`'s row (0 home, 1 away), and whether it's lit. */
const swatch = (side: number, name: string) =>
  top().querySelector<HTMLElement>(
    `.customize-color-row[data-row="${side}"] .customize-swatch[aria-label="${name}"]`,
  )!;
const lit = (side: number, name: string) =>
  swatch(side, name).getAttribute("aria-checked") === "true";

test("startApp: Customize opens from the home screen, the theme playing on; signed in, Uniform Color opens Uniform Colors behind Loading..., lit from the picks the server keeps, and a pick is kept there - nowhere in the browser; back goes back each step", async () => {
  const restoreImages = swatchArt();
  let answerLoad!: (response: Response) => void;
  let loads = 0;
  const server = fakeGamesServer(
    () => Response.json({ games: [] }),
    undefined,
    (method, body) =>
      method === "PUT"
        ? Response.json({ colors: body })
        : // The first ask is the one signing in makes; the second, Uniform
          // Colors' own.
          ++loads === 1
          ? Response.json({ colors: { home: null, away: null } })
          : new Promise<Response>((resolve) => (answerLoad = resolve)),
  );
  try {
    await startSignedIn("", { id: "id-1", nickname: "Ada_99" });
    sounds.length = 0;
    (top().querySelector("[data-action=customize]") as HTMLElement).click();
    await settle();
    deepEqual(frame(), ["home (covered)", 'customize "[Customize]"']);
    equal(location.search, "?screen=customize");
    // The original's storeButtonPressed leaves the title theme playing.
    ok(
      !sounds.some(
        ({ file, stopped }) =>
          file.endsWith("Mx_Title_Theme_v4.mp3") && stopped,
      ),
    );

    (top().querySelectorAll(".customize-section")[2] as HTMLElement).click();
    await settle();
    ok(loadingShown(), "the indicator is up while it asks");
    equal(
      document.querySelector("#loading-hud .loading-text")!.textContent,
      "[Loading...]",
    );
    answerLoad(Response.json({ colors: { home: "Cyan", away: null } }));
    await settle();
    ok(!loadingShown());
    deepEqual(frame(), [
      "home (covered)",
      'customize "[Customize]" (covered)',
      'customize "Uniform Colors"',
    ]);
    equal(location.search, "?screen=customize&section=color");
    ok(lit(0, "Cyan") && lit(1, "Red"), "the server's picks");

    swatch(1, "Green").click();
    await settle();
    ok(lit(1, "Green"));
    deepEqual(server.colorRequests, [
      { method: "GET", body: undefined },
      { method: "GET", body: undefined },
      { method: "PUT", body: { home: "Cyan", away: "Green" } },
    ]);
    deepEqual(
      Object.keys(localStorage).filter(
        (key) => !key.includes("player") && !key.includes("tokens"),
      ),
      [],
      "nothing kept in the browser",
    );

    (
      top().querySelector(".customize-screen .navbar-back") as HTMLElement
    ).click();
    await settle();
    deepEqual(frame(), ["home (covered)", 'customize "[Customize]"']);
    (
      top().querySelector(".customize-screen .navbar-back") as HTMLElement
    ).click();
    await settle();
    deepEqual(frame(), ["home"]);
  } finally {
    server.restore();
    restoreImages();
  }
  clearStorage();
  setSearch("");
});

test("startApp: Customize, signed out, brings up the sign-in window straight away, then opens it; a sign-in that doesn't work out says so on the home screen, and doesn't", async () => {
  const server = fakeGamesServer(() => Response.json({ games: [] }));
  const customize = () =>
    (top().querySelector("[data-action=customize]") as HTMLElement).click();
  const blocked = fakeSignIn({ blocked: true });
  try {
    await startSignedIn("", null);
    customize();
    equal(blocked.opens(), 1, "in the press itself");
    await settle();
    deepEqual(frame(), ["home"]);
    ok(top().querySelector(".toast")!.classList.contains("visible"));
  } finally {
    blocked.restore();
  }
  const signIn = fakeSignIn();
  try {
    sounds.length = 0;
    customize();
    await settle();
    deepEqual(frame(), ["home"], "not until they've signed in");
    await signIn.finish();
    await settle();
    await settle();
    equal(signIn.opens(), 1);
    deepEqual(frame(), ["home (covered)", 'customize "[Customize]"']);
    equal(location.search, "?screen=customize");
  } finally {
    signIn.restore();
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: signed out, none of Customize's addresses opens it, nor does going forward to it after logging out: the home screen's in its place", async () => {
  for (const search of [
    "?screen=customize",
    "?screen=customize&section=color",
    "?screen=customize&section=avatars",
    "?screen=customize&section=avatars&pack=PACK",
  ]) {
    await startSignedIn(search, null);
    deepEqual(frame(), ["home"], search);
    equal(location.search, "", search);
  }

  // Opened, back out of, and logged out: Customize is still ahead in the
  // browser's history.
  const server = fakeGamesServer(() => Response.json({ games: [] }));
  try {
    const stack = await startSignedIn("", { id: "id-1", nickname: "Ada_99" });
    await stack.push({ screen: "settings" });
    await stack.push({ screen: "customize", section: null });
    await settle();
    equal(frame().at(-1), 'customize "[Customize]"');
    await stack.back();
    await settle();
    (top().querySelector("[data-action=log-out]") as HTMLElement).click();
    window.history.forward();
    await settle();
    ok(!document.querySelector(".customize-screen"), "signed out");
    equal(frame().at(-1), "home");
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: the server saying you're signed out on Uniform Colors leaves the sections behind it, whose Uniform Color signs in first; one that doesn't work out says so there", async () => {
  const restoreImages = swatchArt();
  let signedOut = false;
  const server = fakeGamesServer(
    () => Response.json({ games: [] }),
    undefined,
    () =>
      signedOut
        ? Response.json({ error: "x", message: "x" }, { status: 401 })
        : Response.json({ colors: { home: null, away: null } }),
  );
  const uniformColor = () =>
    (top().querySelectorAll(".customize-section")[2] as HTMLElement).click();
  const blocked = fakeSignIn({ blocked: true });
  try {
    await startSignedIn("?screen=customize", {
      id: "id-1",
      nickname: "Ada_99",
    });
    signedOut = true;
    uniformColor();
    await settle();
    equal(
      top().querySelector(".toast")!.textContent,
      "Failed to load the customize screen: Not logged in.",
    );
    (
      top().querySelector(".customize-screen .navbar-back") as HTMLElement
    ).click();
    await settle();
    uniformColor();
    await settle();
    equal(blocked.opens(), 1);
    deepEqual(frame(), ['customize "[Customize]"']);
    ok(top().querySelector(".toast")!.classList.contains("visible"));
  } finally {
    blocked.restore();
  }
  signedOut = false;
  const signIn = fakeSignIn();
  try {
    uniformColor();
    await signIn.finish();
    await settle();
    await settle();
    equal(signIn.opens(), 1);
    deepEqual(frame(), [
      'customize "[Customize]" (covered)',
      'customize "Uniform Colors"',
    ]);
    ok(lit(0, "Blue") && lit(1, "Red"), "no picks yet");
  } finally {
    signIn.restore();
    server.restore();
    restoreImages();
  }
  clearStorage();
  setSearch("");
});

test("startApp: Customize Your Team opens Customize over your games, whose back goes back to them", async () => {
  const server = fakeGamesServer(() => Response.json({ games: [BOBS_GAME] }));
  try {
    await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
    await settle();
    (top().querySelector(".games-customize") as HTMLElement).click();
    await settle();
    deepEqual(frame(), [
      `games "Ada_99's Games" (covered)`,
      'customize "[Customize]"',
    ]);
    equal(location.search, "?screen=customize");
    (
      top().querySelector(".customize-screen .navbar-back") as HTMLElement
    ).click();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games"`]);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: Uniform Colors' address opens it, its back going up to the sections; with no swatch art it says why", async () => {
  // No image loads.
  const restoreImages = mockImages({});
  const server = fakeGamesServer(() => Response.json({ games: [] }));
  try {
    await startSignedIn("?screen=customize&section=color", {
      id: "id-1",
      nickname: "Ada_99",
    });
  } finally {
    restoreImages();
  }
  try {
    deepEqual(frame(), ['customize "Uniform Colors"']);
    equal(
      top().querySelector(".toast")!.textContent,
      "Failed to load the customize screen: swatch art not found: HeroAcademySteam/data/UI/ColorSwatch_Color-hd.png",
    );
    (
      top().querySelector(".customize-screen .navbar-back") as HTMLElement
    ).click();
    await settle();
    deepEqual(frame(), ['customize "[Customize]"']);
    equal(location.search, "?screen=customize");
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: Uniform Colors whose picks the server won't give says why; one that won't keep a pick says why and goes back to the picks it kept - told you're signed out, either way it forgets you, and the picks it knew", async () => {
  for (const [status, message, signedOut] of [
    [500, "Failed to connect to the server.\nPlease try again later.", false],
    [401, "Not logged in.", true],
  ] as const) {
    // Fetching the picks.
    const restoreImages = swatchArt();
    let refuse: number | null = null;
    const server = fakeGamesServer(
      () => Response.json({ games: [] }),
      undefined,
      () =>
        refuse !== null
          ? Response.json({ error: "x", message: "x" }, { status: refuse })
          : Response.json({ colors: { home: "Cyan", away: null } }),
    );
    try {
      const stack = await startSignedIn("?screen=customize", {
        id: "id-1",
        nickname: "Ada_99",
      });
      refuse = status;
      await stack.push({ screen: "customize", section: "color" });
      await settle();
      equal(
        top().querySelector(".toast")!.textContent,
        `Failed to load the customize screen: ${message}`,
      );
      equal(localStorage.getItem(PLAYER_KEY) === null, signedOut, message);
      // The avatar on their games says which picks are known: signed in
      // again, with the picks not to be had, none are.
      if (signedOut) {
        refuse = 500;
        await signInAgain(stack);
      } else {
        await stack.push({ screen: "games" });
        await settle();
      }
      equal(ownAvatar(), signedOut ? BLUE : CYAN, message);

      // Keeping a pick.
      clearStorage();
      refuse = null;
      await startSignedIn("?screen=customize&section=color", {
        id: "id-1",
        nickname: "Ada_99",
      });
      refuse = status;
      swatch(0, "Blue").click();
      await settle();
      equal(top().querySelector(".toast")!.textContent, message);
      ok(lit(0, "Cyan"), "back to the kept pick");
      equal(localStorage.getItem(PLAYER_KEY) === null, signedOut, message);
    } finally {
      server.restore();
      restoreImages();
    }
    clearStorage();
  }
  setSearch("");
});

/** A challenge board's route. */
const CHALLENGE = {
  screen: "board",
  pack: "meet-the-council",
  puzzle: "challenge001",
} as const;

/** The colour the player's own avatar on the games list wears. */
const ownAvatar = () =>
  top()
    .querySelector<HTMLElement>(".games-screen .games-avatar")!
    .style.getPropertyValue("--team-colour");
const BLUE = "rgb(45, 130, 200)";
const CYAN = "rgb(0, 225, 200)";

/** Ada, signed out, signs in again from the home screen's Play, which opens her games. */
async function signInAgain(stack: ScreenStack) {
  if (!top().classList.contains("home-screen")) {
    await stack.push({ screen: "home" });
    await settle();
  }
  const signIn = fakeSignIn();
  try {
    (top().querySelector("[data-action=play]") as HTMLElement).click();
    await signIn.finish();
    while (!top().classList.contains("games-screen")) await settle();
    await settle();
  } finally {
    signIn.restore();
  }
}

test("startApp: a challenge's board is never dressed in the player's picks - signed in or out, it's left in the defaults, blue against red", async () => {
  const server = fakeGamesServer(
    () => Response.json({ games: [] }),
    undefined,
    () => Response.json({ colors: { home: "Cyan", away: "Green" } }),
  );
  const ADA = { id: "id-1", nickname: "Ada_99" };
  try {
    for (const player of [ADA, null]) {
      const stack = await startSignedIn("?screen=games", player);
      await settle();
      if (player) equal(ownAvatar(), CYAN, "the picks are known");
      void stack.push(CHALLENGE);
      await settle();
      const game = games.at(-1)!;
      game.load();
      await settle();
      equal(game.options.puzzleId, CHALLENGE.puzzle);
      equal(game.options.colors, undefined);
      equal(game.options.avatars, undefined);
      await stack.back();
      await settle();
    }
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

/** The avatar `box` on the screen on top shows, by its picture's name. */
const pictureOf = (box: string) =>
  /Avatars\/(\w+)-hd\.jpg/.exec(
    top().querySelector<HTMLElement>(box)!.style.getPropertyValue("--avatar"),
  )?.[1];

test("startApp: Customize's Avatars opens the packs, a pack its avatars behind Loading..., the one the server keeps lit, and a pick is kept there; back goes back each step", async () => {
  let kept: string | null = "Pyro_v1.jpg";
  let answerLoad: (() => void) | null = null;
  let asked = 0;
  const server = fakeGamesServer(
    () => Response.json({ games: [] }),
    undefined,
    () => Response.json({ colors: { home: "Cyan", away: null } }),
    undefined,
    (method, body) => {
      if (method === "PUT") kept = (body as { avatar: string }).avatar;
      // The first ask is the one signing in makes; the second, the pack's.
      const answer = () => Response.json({ avatar: kept });
      return ++asked === 2
        ? new Promise((resolve) => (answerLoad = () => resolve(answer())))
        : answer();
    },
  );
  const back = async () => {
    (
      top().querySelector(".customize-screen .navbar-back") as HTMLElement
    ).click();
    await settle();
  };
  try {
    await startSignedIn("?screen=customize", {
      id: "id-1",
      nickname: "Ada_99",
    });
    (top().querySelectorAll(".customize-section")[1] as HTMLElement).click();
    await settle();
    equal(location.search, "?screen=customize&section=avatars");
    equal(frame().at(-1), 'customize "[Avatars]"');

    (top().querySelector(".customize-pack") as HTMLElement).click();
    await settle();
    ok(loadingShown(), "the indicator is up while it asks");
    answerLoad!();
    await settle();
    ok(!loadingShown());
    equal(location.search, "?screen=customize&section=avatars&pack=PACK");
    equal(frame().at(-1), 'customize "[Select Avatar]"');
    equal(pictureOf(".customize-avatar"), "Pyro_v1");
    equal(
      top()
        .querySelector<HTMLElement>(".customize-avatar")!
        .style.getPropertyValue("--team-colour"),
      CYAN,
    );

    (
      top().querySelector('.customize-pick[aria-label="Spy"]') as HTMLElement
    ).click();
    await settle();
    equal(pictureOf(".customize-avatar"), "Spy_v1");
    deepEqual(server.avatarRequests, [
      { method: "GET", body: undefined },
      { method: "GET", body: undefined },
      { method: "PUT", body: { avatar: "Spy_v1.jpg" } },
    ]);

    await back();
    equal(frame().at(-1), 'customize "[Avatars]"');
    await back();
    deepEqual(frame(), ['customize "[Customize]"']);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: your avatar on your games opens Avatars, and back on them it's the one you've just picked", async () => {
  const server = fakeGamesServer(
    () => Response.json({ games: [] }),
    undefined,
    undefined,
    undefined,
    (method, body) =>
      Response.json(method === "PUT" ? body : { avatar: "Pyro_v1.jpg" }),
  );
  try {
    const stack = await startSignedIn("?screen=games", {
      id: "id-1",
      nickname: "Ada_99",
    });
    await settle();
    equal(pictureOf(".games-avatar"), "Pyro_v1");
    (top().querySelector(".games-avatar") as HTMLElement).click();
    await settle();
    equal(location.search, "?screen=customize&section=avatars");
    (top().querySelector(".customize-pack") as HTMLElement).click();
    await settle();
    (
      top().querySelector('.customize-pick[aria-label="Spy"]') as HTMLElement
    ).click();
    await settle();
    await stack.back();
    await settle();
    await stack.back();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games"`]);
    equal(pictureOf(".games-avatar"), "Spy_v1");
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: a pack whose picks the server won't give says why; an avatar it won't keep says why and goes back - told you're signed out, either way it forgets you", async () => {
  for (const [status, message, signedOut] of [
    [500, "Failed to connect to the server.\nPlease try again later.", false],
    [401, "Not logged in.", true],
  ] as const) {
    let refuse = false;
    const server = fakeGamesServer(
      () => Response.json({ games: [] }),
      undefined,
      undefined,
      undefined,
      () =>
        refuse
          ? Response.json({ error: "x", message: "x" }, { status })
          : Response.json({ avatar: "Pyro_v1.jpg" }),
    );
    const ada = { id: "id-1", nickname: "Ada_99" };
    const pack = {
      screen: "customize",
      section: "avatars",
      pack: "PACK",
    } as const;
    try {
      const stack = await startSignedIn("?screen=customize", ada);
      refuse = true;
      await stack.push(pack);
      await settle();
      equal(
        top().querySelector(".toast")!.textContent,
        `Failed to load the customize screen: ${message}`,
      );
      equal(localStorage.getItem(PLAYER_KEY) === null, signedOut, message);

      refuse = false;
      await startSignedIn("?screen=customize&section=avatars&pack=PACK", ada);
      refuse = true;
      (
        top().querySelector('.customize-pick[aria-label="Spy"]') as HTMLElement
      ).click();
      await settle();
      equal(top().querySelector(".toast")!.textContent, message);
      equal(pictureOf(".customize-avatar"), "Pyro_v1", "back to the kept one");
      equal(localStorage.getItem(PLAYER_KEY) === null, signedOut, message);
    } finally {
      server.restore();
    }
    clearStorage();
  }
  setSearch("");
});

test("startApp: a new game's team picker shows your avatar and the opponent's, asked of the server; one that can't say leaves them the one every player starts with - told you're signed out, it forgets you; a random opponent's shows yours alone", async () => {
  let theirs = () => Response.json({ avatar: "Spy_v1.jpg" });
  const server = fakeGamesServer(
    () => Response.json({ games: [] }),
    undefined,
    undefined,
    undefined,
    () => Response.json({ avatar: "Pyro_v1.jpg" }),
    () => theirs(),
  );
  const ada = { id: "id-1", nickname: "Ada_99" };
  const shown = () => [
    pictureOf(".select-team-avatar.left"),
    pictureOf(".select-team-avatar.right"),
  ];
  const open = async (search: string) => {
    await startSignedIn(search, ada);
    await settle();
  };
  try {
    await open("?screen=new-game&opponent=Bob-the-Brave");
    deepEqual(shown(), ["Pyro_v1", "Spy_v1"]);
    deepEqual(server.playerAvatarRequests, ["Bob-the-Brave"]);
    await open("?screen=random-opponent");
    deepEqual(shown(), ["Pyro_v1", undefined]);
    equal(server.playerAvatarRequests.length, 1);

    theirs = () => Response.json({ error: "x" }, { status: 503 });
    await open("?screen=new-game&opponent=Bob-the-Brave");
    deepEqual(shown(), ["Pyro_v1", "Knight_v0"]);
    ok(localStorage.getItem(PLAYER_KEY), "still signed in");
    theirs = () => Response.json({ error: "x", message: "x" }, { status: 401 });
    await open("?screen=new-game&opponent=Bob-the-Brave");
    equal(localStorage.getItem(PLAYER_KEY), null);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: your avatar wears the picks Uniform Colors fetched, and one it's just kept, back on your games", async () => {
  const restoreImages = swatchArt();
  let home: string | null = null;
  const server = fakeGamesServer(
    () => Response.json({ games: [] }),
    undefined,
    (method, body) =>
      Response.json({
        colors: method === "PUT" ? body : { home, away: null },
      }),
  );
  try {
    const stack = await startSignedIn("?screen=games", {
      id: "id-1",
      nickname: "Ada_99",
    });
    await settle();
    equal(ownAvatar(), BLUE, "none picked");

    // Changed somewhere else since signing in.
    home = "Cyan";
    await stack.push({ screen: "customize", section: "color" });
    await settle();
    await stack.back();
    await settle();
    equal(ownAvatar(), CYAN);

    await stack.push({ screen: "customize", section: "color" });
    await settle();
    swatch(0, "Blue").click();
    await settle();
    await stack.back();
    await settle();
    equal(ownAvatar(), BLUE);
  } finally {
    server.restore();
    restoreImages();
  }
  clearStorage();
  setSearch("");
});

test("startApp: cancelling a game waiting for a random opponent asks the server behind Canceling, then shows your games without it; refused, says why - told you're signed out, it forgets you", async () => {
  let games: unknown[] = [WAITING_GAME];
  let answer!: (response: Response) => void;
  const server = fakeGamesServer((_method, url) =>
    url === "/games"
      ? Response.json({ games })
      : new Promise((resolve) => (answer = resolve)),
  );
  const toast = () => top().querySelector(".toast")!.textContent;
  const cancel = async (response: Response) => {
    (top().querySelector(".games-game") as HTMLElement).click();
    (top().querySelector(".games-cancel-game") as HTMLElement).click();
    await settle();
    ok(loadingShown());
    equal(
      document.querySelector("#loading-hud .loading-text")!.textContent,
      "[Canceling]",
    );
    const { method, url } = server.requests.at(-1)!;
    equal(`${method} ${url}`, `POST /games/${WAITING_GAME.id}/cancel`);
    answer(response);
    await settle();
    await settle();
    ok(!loadingShown());
  };
  try {
    await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
    await settle();
    await cancel(Response.json({ error: "not-waiting" }, { status: 409 }));
    equal(toast(), "[Too late to cancel: an opponent has already joined!]");
    equal(top().querySelectorAll(".games-game").length, 1);
    await cancel(new Response("", { status: 401 }));
    equal(toast(), "Not logged in.");
    equal(localStorage.getItem(PLAYER_KEY), null);
    clearStorage();

    await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
    await settle();
    games = [];
    await cancel(new Response(null, { status: 204 }));
    equal(server.requests.at(-1)!.url, "/games");
    equal(top().querySelectorAll(".games-game").length, 0);
    equal(toast(), "");
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: Search! that finds someone waiting goes back to your games and straight on to the game's board, with the battle cry; its back goes to your games, fetched afresh", async () => {
  const server = await openRandomPicker(
    () =>
      Response.json({ status: "matched", game: MATCHED_GAME }, { status: 201 }),
    () =>
      Response.json({
        game: MATCHED_GAME,
        tiles: { rack: ["knight"], deck: [] },
        board: null,
        opponentHolding: true,
        opponentTiles: ["orc"],
      }),
  );
  try {
    sounds.length = 0;
    pressSearch();
    await settle();
    await settle();
    await settle();
    // The list isn't fetched on the way through.
    deepEqual(
      server.requests.map(({ method, url }) => `${method} ${url}`),
      ["POST /matchmaking", "GET /games/g-9"],
    );
    deepEqual(
      sounds.map((sound) => sound.file),
      ["HeroAcademySteam/data/sound/UI_Front_End_Begin_Battle.mp3"],
    );
    equal(location.search, "?screen=game&id=g-9");
    const board = games.at(-1)!;
    equal(board.options.player, 1);
    equal(board.options.civName, "humans");
    equal(board.options.opponentCivName, "orcs");
    equal(board.options.yourTurn, true);
    board.load();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games" (covered)`, "board"]);

    window.history.back();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games"`]);
    equal(server.requests.at(-1)!.url, "/games");
    equal(location.search, "?screen=games");
    equal(top().querySelector(".toast")!.textContent, "");
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: Search! that fails says why on the picker, and stays there; told you're signed out, it forgets you", async () => {
  const cases: [() => Response, string, boolean][] = [
    [
      () => new Response("down", { status: 503 }),
      "[Failed to queue you for matchmaking.  Please try again later.]",
      true,
    ],
    [() => new Response("", { status: 401 }), "Not logged in.", false],
  ];
  for (const [response, message, stillSignedIn] of cases) {
    const server = await openRandomPicker(response);
    try {
      pressSearch();
      await settle();
    } finally {
      server.restore();
    }
    equal(frame().at(-1), 'new-game "Find a random opponent"');
    equal(top().querySelector(".toast")!.textContent, message);
    equal(localStorage.getItem(PLAYER_KEY) !== null, stillSignedIn, message);
    clearStorage();
  }
  setSearch("");
});

test("startApp: the random opponent picker's address, signed out, is the home screen", async () => {
  await startSignedIn("?screen=random-opponent", null);
  deepEqual(frame(), ["home"]);
  setSearch("");
});

test("startApp: your games come from the games server behind Retrieving Games, each with its teams' symbols from civs.xml", async () => {
  let answer!: (response: Response) => void;
  const server = fakeGamesServer(
    () => new Promise((resolve) => (answer = resolve)),
  );
  try {
    await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
    await settle();
    ok(loadingShown(), "the indicator is up while it asks");
    // Looked up in the string table (this page's has no entry for it).
    equal(
      document.querySelector("#loading-hud .loading-text")!.textContent,
      "[Retrieving Games]",
    );
    deepEqual(server.requests, [
      { method: "GET", url: "/games", body: undefined },
    ]);
    answer(Response.json({ games: [BOBS_GAME] }));
    await settle();
  } finally {
    server.restore();
  }
  ok(!loadingShown());
  const row = top().querySelector(".games-game")!;
  equal(row.querySelector(".games-opponent")!.textContent, "Bob-the-Brave");
  deepEqual(
    [...row.querySelectorAll(".games-symbol")].map((img) =>
      img.getAttribute("src"),
    ),
    [
      "HeroAcademySteam/data/UI/OR-Symbol-hd.png",
      "HeroAcademySteam/data/UI/HUM-Symbol-hd.png",
    ],
  );
  clearStorage();
  setSearch("");
});

test("startApp: your games wait for your colours, asked for as you signed in: your avatar wears your home pick, and each opponent's theirs for their seat", async () => {
  let answerColors!: (response: Response) => void;
  const server = fakeGamesServer(
    () =>
      Response.json({
        games: [
          {
            ...BOBS_GAME,
            players: [
              {
                seat: 0,
                nickname: "Ada_99",
                team: "orcs",
                color: "Cyan",
                avatar: null,
              },
              {
                seat: 1,
                nickname: "Bob-the-Brave",
                team: null,
                color: "Green",
                avatar: null,
              },
            ],
          },
        ],
      }),
    undefined,
    () => new Promise((resolve) => (answerColors = resolve)),
  );
  try {
    await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
    await settle();
    ok(loadingShown(), "still waiting on the colours");
    ok(!top().querySelector(".games-game"));
    answerColors(Response.json({ colors: { home: "Cyan", away: "Green" } }));
    await settle();
  } finally {
    server.restore();
  }
  ok(!loadingShown());
  const tint = (selector: string) =>
    top()
      .querySelector<HTMLElement>(selector)!
      .style.getPropertyValue("--team-colour");
  equal(tint(".games-avatar"), "rgb(0, 225, 200)");
  equal(tint(".games-opponent-avatar"), "rgb(60, 150, 0)");
  clearStorage();
  setSearch("");
});

test("startApp: your games that can't be fetched say so on the games screen; told you're signed out, it says that and forgets you", async () => {
  const cases: [() => Response, string, boolean][] = [
    [
      () => new Response("down", { status: 503 }),
      "Failed to retrieve games. Please try again later.",
      true,
    ],
    [
      () =>
        Response.json(
          { error: "not-signed-in", message: "Not logged in." },
          { status: 401 },
        ),
      "Not logged in.",
      false,
    ],
  ];
  for (const [response, message, stillSignedIn] of cases) {
    const server = fakeGamesServer(response);
    try {
      await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
      await settle();
    } finally {
      server.restore();
    }
    equal(top().querySelector(".toast")!.textContent, message);
    equal(localStorage.getItem(PLAYER_KEY) !== null, stillSignedIn, message);
    // Signed out, the watch on their games stops too.
    equal(server.waits[0]!.signal.aborted, !stillSignedIn, message);
    clearStorage();
  }
  setSearch("");
});

const ADAS_TILES = { rack: ["axe", null, "witch"], deck: ["spear"] };

/** Signed in on your games, with Bob's game listed, and the server answering a fetch of it with `one`. */
async function gamesWithBob(one: () => Response | Promise<Response>) {
  const server = fakeGamesServer((method, url) =>
    url === "/games"
      ? Response.json({ games: [BOBS_GAME] })
      : url === "/games/g-1"
        ? one()
        : new Response("", { status: 404 }),
  );
  const stack = await startSignedIn("?screen=games", {
    id: "id-1",
    nickname: "Ada_99",
  });
  await settle();
  return Object.assign(server, { stack });
}

test("startApp: a game's row fetches the game behind Loading Game..., then opens its board with the battle cry - the board, your team and the tiles the server dealt you; its back goes back to your games", async () => {
  let answer!: (response: Response) => void;
  const server = await gamesWithBob(
    () => new Promise((resolve) => (answer = resolve)),
  );
  try {
    sounds.length = 0;
    (top().querySelector(".games-game") as HTMLElement).click();
    await settle();
    ok(loadingShown());
    equal(
      document.querySelector("#loading-hud .loading-text")!.textContent,
      "[Loading Game...]",
    );
    deepEqual(server.requests.at(-1), {
      method: "GET",
      url: "/games/g-1",
      body: undefined,
    });
    answer(
      Response.json({
        game: BOBS_GAME,
        tiles: ADAS_TILES,
        board: null,
        opponentHolding: false,
        opponentTiles: null,
      }),
    );
    await settle();
    // The board loads behind the indicator, over the list.
    ok(loadingShown());
    deepEqual(
      sounds.map((sound) => sound.file),
      ["HeroAcademySteam/data/sound/UI_Front_End_Begin_Battle.mp3"],
    );
    equal(location.search, "?screen=game&id=g-1");
    const game = games.at(-1)!;
    const { screen, submit, nextGame, rematch, resign, ...options } =
      game.options;
    equal(typeof resign, "function");
    equal(typeof nextGame, "function");
    equal(typeof rematch, "function");
    // Ada made the game: home, on the left, her turn; Bob's team isn't
    // picked yet, and there's no turn to play back before the first. For
    // whether a turn wins: the game's first, and the server's word that
    // Bob holds no units - nor anything else yet, for his list.
    deepEqual(options, {
      matchBoard: 2,
      player: 0,
      civName: "orcs",
      opponentCivName: "humans",
      playerName: "Ada_99",
      opponentName: "Bob-the-Brave",
      colors: [null, null],
      avatars: [null, null],
      tiles: ADAS_TILES,
      lastTurn: null,
      yourTurn: true,
      ending: undefined,
      turnNumber: 1,
      opponentHolding: false,
      opponentTiles: [],
    });
    equal(typeof submit, "function", "with Submit");
    game.load();
    await settle();
    ok(!loadingShown());
    deepEqual(frame(), [`games "Ada_99's Games" (covered)`, "board"]);
    const boardEntry = window.history.state;

    screen!.leave();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games"`]);
    equal(game.stops, 1);

    // Forward to it again (this app's stack told of the entry, as the
    // browser's forward would): the game is fetched afresh, not taken from
    // the list's earlier fetch.
    void server.stack.popState(boardEntry);
    await settle();
    equal(
      server.requests.filter((request) => request.url === "/games/g-1").length,
      2,
    );
    answer(Response.json({ game: BOBS_GAME, tiles: ADAS_TILES, board: null }));
    await settle();
    games.at(-1)!.load();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games" (covered)`, "board"]);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: a game's Submit sends the turn to the games server behind Submitting..., answering with the rack topped back up - or what went wrong, signed out forgetting you", async () => {
  let answer!: (response: Response) => void;
  const server = fakeGamesServer((method, url) =>
    url === "/games"
      ? Response.json({ games: [BOBS_GAME] })
      : url === "/games/g-1"
        ? Response.json({ game: BOBS_GAME, tiles: ADAS_TILES, board: null })
        : new Promise((resolve) => (answer = resolve)),
  );
  try {
    await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
    await settle();
    (top().querySelector(".games-game") as HTMLElement).click();
    await settle();
    const game = games.at(-1)!;
    game.load();
    await settle();
    const turn = {
      rack: ["axe", null, null],
      returned: [],
      board: { ap: 0 },
      actions: [],
    };
    const sent = game.options.submit!(turn);
    await settle();
    ok(loadingShown());
    equal(
      document.querySelector("#loading-hud .loading-text")!.textContent,
      "[Submitting...]",
    );
    deepEqual(server.requests.at(-1), {
      method: "POST",
      url: "/games/g-1/turn",
      body: turn,
    });
    const tiles = { rack: ["axe", "witch", "spear"], deck: [] };
    answer(Response.json({ game: { ...BOBS_GAME, turn: 1 }, tiles }));
    // The game goes on: no ending.
    deepEqual(await sent, { tiles, ending: null });
    await settle();
    ok(!loadingShown());

    // The server's words when it refuses; signed out, those words too, and
    // forgotten.
    const refused = game.options.submit!(turn);
    await settle();
    answer(
      Response.json(
        { error: "not-your-turn", message: "It isn't your turn in that game." },
        { status: 409 },
      ),
    );
    equal(await refused, "It isn't your turn in that game.");
    ok(localStorage.getItem(PLAYER_KEY));
    const signedOut = game.options.submit!(turn);
    await settle();
    answer(
      Response.json(
        { error: "not-signed-in", message: "Not logged in." },
        { status: 401 },
      ),
    );
    equal(await signedOut, "Not logged in.");
    equal(localStorage.getItem(PLAYER_KEY), null);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: a turn sent, or a game opened, whose answer never comes is given up on after 60s: the turn's looked for on the server, and goes on as sent if it's in", async () => {
  // Put back by hand: this file's mocks last till its end.
  const { timeout } = AbortSignal;
  let limits: { ms: number; end: () => void }[] = [];
  AbortSignal.timeout = (ms) => {
    const limit = new AbortController();
    limits.push({ ms, end: () => limit.abort() });
    return limit.signal;
  };
  /** The connection's dead: the request out is given up on once its limit's up. */
  const runOut = async () => {
    const { ms, end } = limits.at(-1)!;
    equal(ms, 60_000);
    ok(loadingShown());
    end();
    await settle();
  };
  const turn = {
    rack: ["axe", null, null],
    returned: [],
    board: { ap: 0 },
    actions: [{ kind: "swap", slot: 1 }],
  };
  const tiles = { rack: ["axe", "witch", "spear"], deck: [] };
  const opened = { game: BOBS_GAME, tiles: ADAS_TILES, board: null };
  const dead = () => new Promise<Response>(() => {});
  const opens: (() => Response | Promise<Response>)[] = [
    dead,
    () => Response.json(opened),
    // Looked at after the first send: not in. After the second: in.
    () => Response.json(opened),
    () =>
      Response.json({
        game: { ...BOBS_GAME, turn: 1, turnCount: 1 },
        tiles,
        board: { seat: 0, board: {}, start: null, actions: turn.actions },
      }),
  ];
  const server = fakeGamesServer((_method, url) =>
    url === "/games"
      ? Response.json({ games: [BOBS_GAME] })
      : url === "/games/g-1"
        ? opens.shift()!()
        : dead(),
  );
  try {
    await startSignedIn("?screen=games", ADA);
    await settle();
    const row = () => top().querySelector(".games-game") as HTMLElement;
    row().click();
    await settle();
    await runOut();
    ok(!loadingShown(), "Loading Game... is down");
    deepEqual(frame(), [`games "Ada_99's Games"`]);

    // Pressed again, it opens.
    row().click();
    await settle();
    const game = games.at(-1)!;
    game.load();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games" (covered)`, "board"]);
    const lost = game.options.submit!(turn);
    await settle();
    await runOut();
    equal(
      await lost,
      "Failed to connect to the server.\nPlease try again later.",
    );
    ok(!loadingShown(), "Submitting... is down");
    const sent = game.options.submit!(turn);
    await settle();
    await runOut();
    deepEqual(await sent, { tiles, ending: null });
    ok(!loadingShown());
  } finally {
    server.restore();
    AbortSignal.timeout = timeout;
  }
  clearStorage();
  setSearch("");
});

test("startApp: a game on the opponent's turn opens its board to look at, Submit waiting", async () => {
  const server = await gamesWithBob(() =>
    Response.json({
      game: { ...BOBS_GAME, turn: 1 },
      tiles: ADAS_TILES,
      board: null,
    }),
  );
  try {
    (top().querySelector(".games-game") as HTMLElement).click();
    await settle();
    const game = games.at(-1)!;
    equal(game.options.yourTurn, false);
    equal(typeof game.options.submit, "function");
    game.load();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games" (covered)`, "board"]);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: a game that can't be opened says why on your games: the server failing, still waiting for an opponent, random or invited, signed out (which forgets you)", async () => {
  const cases: [() => Response, string, boolean][] = [
    [
      () => new Response("down", { status: 503 }),
      "Failed to load game. Please try again later.",
      true,
    ],
    [
      () =>
        Response.json({
          game: { ...BOBS_GAME, players: BOBS_GAME.players.slice(0, 1) },
          tiles: ADAS_TILES,
          board: null,
        }),
      "[You are already waiting for a random opponent.]",
      true,
    ],
    // An invitation the opponent hasn't accepted: no board to see yet.
    [
      () =>
        Response.json({
          game: {
            ...BOBS_GAME,
            players: [
              BOBS_GAME.players[0]!,
              { ...BOBS_GAME.players[1]!, team: null },
            ],
          },
          tiles: ADAS_TILES,
          board: null,
        }),
      "Failed to load game. Please try again later.",
      true,
    ],
    [
      () =>
        Response.json(
          { error: "not-signed-in", message: "Not logged in." },
          { status: 401 },
        ),
      "Not logged in.",
      false,
    ],
  ];
  for (const [one, message, stillSignedIn] of cases) {
    const server = await gamesWithBob(one);
    try {
      const started = games.length;
      (top().querySelector(".games-game") as HTMLElement).click();
      await settle();
      equal(games.length, started, "no board");
    } finally {
      server.restore();
    }
    deepEqual(frame(), [`games "Ada_99's Games"`]);
    equal(top().querySelector(".toast")!.textContent, message);
    equal(localStorage.getItem(PLAYER_KEY) !== null, stillSignedIn, message);
    clearStorage();
  }
  setSearch("");
});

/** Bob's last turn: he walked a unit, on the game's fresh board. */
const LAST_TURN = {
  seat: 0,
  board: { units: [], ap: 2 },
  start: null,
  actions: [{ kind: "move", from: [1, 1], to: [2, 1] }],
};

test("startApp: a game's address fetches the game and opens its board, fielding your own seat's team; one that can't be opened shows your games in its place; signed out, the home screen", async () => {
  // Bob's game, from Ada's side in seat 1, on her turn.
  const fromSeatOne = {
    ...BOBS_GAME,
    you: 1,
    turn: 1,
    turnCount: 4,
    // Listed away first, to show it's by seat: Bob's home pick, Cyan, and
    // Ada's away pick, Green.
    players: [
      {
        seat: 1,
        nickname: "Ada_99",
        team: "humans",
        color: "Green",
        avatar: "Spy_v1.jpg",
      },
      {
        seat: 0,
        nickname: "Bob-the-Brave",
        team: "orcs",
        color: "Cyan",
        avatar: null,
      },
    ],
  };
  const server = fakeGamesServer((method, url) =>
    url === "/games/g-1"
      ? Response.json({
          game: fromSeatOne,
          tiles: ADAS_TILES,
          board: LAST_TURN,
          opponentHolding: true,
          opponentTiles: ["axe", "orc"],
        })
      : url === "/games"
        ? Response.json({ games: [BOBS_GAME] })
        : new Response("", { status: 404 }),
  );
  try {
    await startSignedIn("?screen=game&id=g-1", {
      id: "id-1",
      nickname: "Ada_99",
    });
    await settle();
    const game = games.at(-1)!;
    const { screen, submit, nextGame, rematch, resign, ...options } =
      game.options;
    equal(typeof resign, "function");
    equal(typeof nextGame, "function");
    equal(typeof rematch, "function");
    // Away, on the right, against Bob's orcs, his last turn played back:
    // four turns in, so this is the fifth. Each side in its player's pick.
    deepEqual(options, {
      matchBoard: 2,
      player: 1,
      civName: "humans",
      opponentCivName: "orcs",
      playerName: "Ada_99",
      opponentName: "Bob-the-Brave",
      colors: ["Cyan", "Green"],
      avatars: [null, "Spy_v1.jpg"],
      tiles: ADAS_TILES,
      lastTurn: LAST_TURN,
      yourTurn: true,
      ending: undefined,
      turnNumber: 5,
      opponentHolding: true,
      opponentTiles: ["axe", "orc"],
    });
    equal(typeof submit, "function");
    game.load();
    await settle();
    deepEqual(frame(), ["board"]);
    // Back from it goes up to your games.
    screen!.leave();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games"`]);

    const started = games.length;
    await startSignedIn("?screen=game&id=g-9", {
      id: "id-1",
      nickname: "Ada_99",
    });
    await settle();
    equal(games.length, started, "no board");
    deepEqual(frame(), [`games "Ada_99's Games"`]);
  } finally {
    server.restore();
  }
  await startSignedIn("?screen=game&id=g-1", null);
  deepEqual(frame(), ["home"]);
  clearStorage();
  setSearch("");
});

/** Bob's game from Ada's side (seat 1), on his turn: she's had the game's first. */
const WAITING_ON_BOB = {
  ...BOBS_GAME,
  you: 1,
  turn: 0,
  turnCount: 1,
  players: [
    {
      seat: 0,
      nickname: "Bob-the-Brave",
      team: "orcs",
      color: null,
      avatar: null,
    },
    { seat: 1, nickname: "Ada_99", team: "humans", color: null, avatar: null },
  ],
};
/** The same game opened again once Bob's had his turn: hers, with his to play back. */
const BOBS_TURN_TAKEN = {
  game: { ...WAITING_ON_BOB, turn: 1, turnCount: 2 },
  tiles: ADAS_TILES,
  board: LAST_TURN,
};
const ADA = { id: "id-1", nickname: "Ada_99" };
/**
 * Answers for the watch's waits, each held until the test sends it, in
 * the order they were asked for.
 */
function heldWaits() {
  const held: ((response: Response) => void)[] = [];
  return {
    wait: () => new Promise<Response>((resolve) => held.push(resolve)),
    /** Answers the oldest wait still out: the player's `games`, at `version`. */
    send: (games: unknown[], version: number) =>
      held.shift()!(Response.json({ games, version })),
    /** How many waits are out. */
    out: () => held.length,
  };
}

/** Bob's game g-1 for its board, from each fetch of it in turn. */
const fetchesOfG1 =
  (...answers: unknown[]) =>
  (method: string, url: string) =>
    url === "/games/g-1"
      ? Response.json(answers.shift())
      : new Response("", { status: 404 });

test("startApp: signed in, the player's games are watched on the server from the start - from before the first, then past each change; a wait that runs out asks again at once, one that fails 5s later; signed out, it stops and forgets the player", async () => {
  const answers: (() => Response)[] = [
    () => Response.json({ games: [BOBS_GAME], version: 7 }),
    () => new Response(null, { status: 204 }),
    () => new Response("", { status: 500 }),
    () => new Response("", { status: 401 }),
  ];
  const server = fakeGamesServer(
    () => new Response("", { status: 404 }),
    () => answers.shift()!(),
  );
  pauses.length = 0;
  try {
    await startSignedIn("", ADA);
    await settle();
    deepEqual(
      server.waits.map((wait) => wait.after),
      [0, 7, 7],
    );
    deepEqual(
      pauses.map((p) => p.ms),
      [5000],
    );
    equal((await import("../app.js")).GAMES_WAIT_RETRY_MS, 5000);
    pauses[0]!.end();
    await settle();
    deepEqual(
      server.waits.map((wait) => wait.after),
      [0, 7, 7, 7],
    );
    equal(pauses.length, 1, "signed out: no pause");
    equal(localStorage.getItem(PLAYER_KEY), null);
    deepEqual(server.requests, [], "nothing else asked");
  } finally {
    server.restore();
  }
  clearStorage();
});

test("startApp: signing in starts the watch on the player's games; Log Out stops it - a wait given up on, a pause going nowhere - and forgets them, for Next Game too", async () => {
  // Her games: one on her turn to go to next. Then a wait that fails.
  const answers: (() => Response)[] = [
    () =>
      Response.json({
        games: [WAITING_ON_BOB, { ...WAITING_ON_BOB, id: "g-2", turn: 1 }],
        version: 1,
      }),
    () => new Response("", { status: 500 }),
  ];
  const server = fakeGamesServer(
    (method, url) =>
      url === "/games/g-1"
        ? Response.json({
            game: WAITING_ON_BOB,
            tiles: ADAS_TILES,
            board: null,
          })
        : new Response("", { status: 404 }),
    () => (answers.shift() ?? (() => new Promise<Response>(() => {})))(),
  );
  pauses.length = 0;
  const logIn = async () => {
    const signIn = fakeSignIn();
    try {
      (top().querySelector("[data-action=login]") as HTMLElement).click();
      await signIn.finish();
      while (
        top().querySelector(".settings-screen .navbar-title")!.textContent ===
        "Settings"
      ) {
        await settle();
      }
    } finally {
      signIn.restore();
    }
  };
  const logOut = async () => {
    (top().querySelector("[data-action=log-out]") as HTMLElement).click();
    await settle();
  };
  try {
    const stack = await startSignedIn("?screen=game&id=g-1", ADA);
    games.at(-1)!.load();
    await settle();
    ok(await games.at(-1)!.options.nextGame!(), "g-2's there to go to");
    equal(server.waits.length, 2);
    equal(pauses.length, 1, "the second wait failed");

    // Logged out while it's paused, then in again: watched from before
    // the first again, and the old pause goes nowhere.
    await stack.push({ screen: "settings" });
    await settle();
    await logOut();
    await logIn();
    pauses[0]!.end();
    await settle();
    deepEqual(
      server.waits.map((wait) => wait.after),
      [0, 1, 0],
    );
    // Its games not in yet, and the last ones forgotten: no Next Game.
    void stack.push({ screen: "game", id: "g-1" });
    await settle();
    games.at(-1)!.load();
    await settle();
    equal(await games.at(-1)!.options.nextGame!(), null);

    // Logged out while it waits: the wait's given up on, with no pause.
    await stack.back();
    await settle();
    equal(server.waits[2]!.signal.aborted, false);
    await logOut();
    equal(server.waits[2]!.signal.aborted, true);
    equal(pauses.length, 1);
    equal(server.waits.length, 3);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: a board on the opponent's turn opens again in its place once the player's games have their turn in - no slide - to play it back; other changes are told to the board, for its Next Game", async () => {
  const watch = heldWaits();
  const server = fakeGamesServer(
    fetchesOfG1(
      { game: WAITING_ON_BOB, tiles: ADAS_TILES, board: null },
      BOBS_TURN_TAKEN,
    ),
    watch.wait,
  );
  try {
    await startSignedIn("?screen=game&id=g-1", ADA);
    await settle();
    const waiting = games.at(-1)!;
    equal(waiting.options.yourTurn, false);
    waiting.load();
    await settle();
    // Another game's changed: g-1's as it opened.
    watch.send([WAITING_ON_BOB, ADAS_OTHER_GAMES[2]], 3);
    await settle();
    equal(waiting.changes, 1, "told");
    equal(games.at(-1), waiting, "not opened again");

    const entries = window.history.length;
    const slides = animations;
    watch.send([BOBS_TURN_TAKEN.game, ADAS_OTHER_GAMES[2]], 4);
    await settle();
    const replayed = games.at(-1)!;
    notEqual(replayed, waiting);
    deepEqual(
      [replayed.options.lastTurn, replayed.options.yourTurn],
      [LAST_TURN, true],
    );
    // Told again before it's in: it's opened just the once.
    watch.send([BOBS_TURN_TAKEN.game], 5);
    await settle();
    equal(games.at(-1), replayed);
    replayed.load();
    await settle();
    deepEqual(frame(), ["board"]);
    equal(waiting.stops, 1, "the old board's game stopped");
    equal(waiting.changes, 1, "and not told of it");
    equal(window.history.length, entries, "in its place");
    equal(animations, slides, "no slide");

    // The same turn again is nothing new to the new board.
    watch.send([BOBS_TURN_TAKEN.game], 6);
    await settle();
    equal(games.at(-1), replayed);
    equal(replayed.changes, 1);
    equal(waiting.changes, 1, "the old board isn't told any more");
    equal(server.requests.filter((r) => r.url === "/games/g-1").length, 2);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: the player's own turn sent doesn't open their board again - it's told, for its Next Game - nor does a list without its game", async () => {
  const watch = heldWaits();
  const server = fakeGamesServer(
    fetchesOfG1({ game: BOBS_GAME, tiles: ADAS_TILES, board: null }),
    watch.wait,
  );
  try {
    await startSignedIn("?screen=game&id=g-1", ADA);
    await settle();
    const board = games.at(-1)!;
    equal(board.options.yourTurn, true);
    board.load();
    await settle();
    // Her turn in: a turn on, Bob's to take.
    watch.send([{ ...BOBS_GAME, turn: 1, turnCount: 1 }], 2);
    await settle();
    watch.send([], 3);
    await settle();
    equal(games.at(-1), board);
    equal(board.changes, 2);
    deepEqual(frame(), ["board"]);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: once a board's game is over - turned down, say - it opens again, over; a board that never loaded too", async () => {
  const over = {
    ...WAITING_ON_BOB,
    complete: true,
    outcome: "declined",
    winner: null,
  };
  for (const loads of [true, false]) {
    const watch = heldWaits();
    const server = fakeGamesServer(
      fetchesOfG1(
        { game: WAITING_ON_BOB, tiles: ADAS_TILES, board: null },
        { game: over, tiles: ADAS_TILES, board: null },
      ),
      watch.wait,
    );
    const logError = console.error;
    console.error = () => {};
    const started = games.length;
    try {
      await startSignedIn("?screen=game&id=g-1", ADA);
      await settle();
      if (loads) games.at(-1)!.load();
      else games.at(-1)!.fail();
      await settle();
      // A change that isn't one for it: a board that never loaded has
      // nothing to tell.
      watch.send([WAITING_ON_BOB], 1);
      await settle();
      deepEqual(frame(), ["board"]);
      watch.send([over], 2);
      await settle();
      const { options } = games.at(-1)!;
      deepEqual([options.yourTurn, options.ending], [false, null]);
      equal(games.length, started + 2, String(loads));
    } finally {
      console.error = logError;
      server.restore();
    }
  }
  clearStorage();
  setSearch("");
});

test("startApp: an invitation of yours that was declined, or that you withdrew, opens its board from its row once it's over: no team for the opponent, and no ending", async () => {
  for (const outcome of ["declined", "resigned"]) {
    const [ada, bob] = BOBS_GAME.players;
    const over = {
      ...BOBS_GAME,
      complete: true,
      outcome,
      players: [ada!, { ...bob!, team: null }],
    };
    const server = await gamesWithBob(() =>
      Response.json({ game: over, tiles: ADAS_TILES, board: null }),
    );
    try {
      (top().querySelector(".games-game") as HTMLElement).click();
      await settle();
      const game = games.at(-1)!;
      game.load();
      await settle();
      const { yourTurn, ending, civName, opponentCivName } = game.options;
      deepEqual(
        { yourTurn, ending, civName, opponentCivName },
        {
          yourTurn: false,
          ending: null,
          civName: "orcs",
          opponentCivName: undefined,
        },
      );
    } finally {
      server.restore();
    }
    clearStorage();
  }
  setSearch("");
});

test("startApp: a game that ended before you'd picked a team opens its board all the same, from its row: no team, no tiles, and no ending, no one having won it", async () => {
  for (const outcome of ["declined", "timed-out", "resigned"]) {
    const over = {
      ...BOBS_GAME,
      you: 1,
      complete: true,
      outcome,
      winner: null,
      players: [
        { ...WAITING_ON_BOB.players[0]! },
        { ...WAITING_ON_BOB.players[1]!, team: null },
      ],
    };
    const server = await gamesWithBob(() =>
      Response.json({ game: over, tiles: null, board: null }),
    );
    try {
      (top().querySelector(".games-game") as HTMLElement).click();
      await settle();
      const game = games.at(-1)!;
      game.load();
      await settle();
      const { yourTurn, ending, civName, opponentCivName, tiles } =
        game.options;
      deepEqual(
        { yourTurn, ending, civName, opponentCivName, tiles },
        {
          yourTurn: false,
          ending: null,
          civName: undefined,
          opponentCivName: "orcs",
          tiles: { rack: [], deck: [] },
        },
      );
      equal(top().querySelector(".toast")?.textContent ?? "", "");
    } finally {
      server.restore();
    }
    clearStorage();
  }
  setSearch("");
});

/** Bob's game from Ada's side, won - by `winner` - on Bob's second turn. */
const wonBy = (winner: number) => ({
  ...WAITING_ON_BOB,
  turn: 1,
  turnCount: 2,
  complete: true,
  outcome: "won",
  winner,
});

test("startApp: a won game opens its board on nobody's turn, its last turn played back, then its ending - the player's victory or defeat - and the watch's word that it's over doesn't open it again", async () => {
  for (const [winner, ending] of [
    [1, "victory"],
    [0, "defeat"],
  ] as const) {
    const watch = heldWaits();
    const won = wonBy(winner);
    const server = fakeGamesServer(
      fetchesOfG1({ game: won, tiles: ADAS_TILES, board: LAST_TURN }),
      watch.wait,
    );
    try {
      await startSignedIn("?screen=game&id=g-1", ADA);
      await settle();
      const game = games.at(-1)!;
      deepEqual(
        [game.options.yourTurn, game.options.ending, game.options.lastTurn],
        [false, ending, LAST_TURN],
      );
      game.load();
      await settle();
      watch.send([won], 1);
      await settle();
      equal(games.at(-1), game, ending);
      deepEqual(frame(), ["board"]);
    } finally {
      server.restore();
    }
  }
  clearStorage();
  setSearch("");
});

test("startApp: a game won on the opponent's turn, still to be seen, tells the server it's been seen as its board opens - nothing waiting on it - played back and ended as any won game; told the player's signed out, it forgets them", async () => {
  for (const [seen, signedIn] of [
    [new Response(null, { status: 204 }), true],
    [new Response("", { status: 500 }), true],
    [new Response("", { status: 401 }), false],
  ] as const) {
    const won = { ...wonBy(1), notify: true };
    let answer!: (response: Response) => void;
    const server = fakeGamesServer((method, url) =>
      url === "/games/g-1"
        ? Response.json({ game: won, tiles: ADAS_TILES, board: LAST_TURN })
        : new Promise((resolve) => (answer = resolve)),
    );
    try {
      await startSignedIn("?screen=game&id=g-1", ADA);
      await settle();
      const game = games.at(-1)!;
      deepEqual(
        [game.options.yourTurn, game.options.ending, game.options.lastTurn],
        [false, "victory", LAST_TURN],
      );
      deepEqual(
        server.requests.map((r) => `${r.method} ${r.url}`),
        ["GET /games/g-1", "POST /games/g-1/seen"],
      );
      game.load();
      await settle();
      deepEqual(frame(), ["board"]);
      answer(seen);
      await settle();
      equal(localStorage.getItem(PLAYER_KEY) !== null, signedIn);
    } finally {
      server.restore();
    }
    clearStorage();
  }
  setSearch("");
});

test("startApp: a game with nothing to be seen tells the server nothing as its board opens: won and seen, or going", async () => {
  for (const one of [{ ...wonBy(0), notify: false }, WAITING_ON_BOB]) {
    const server = fakeGamesServer(
      fetchesOfG1({ game: one, tiles: ADAS_TILES, board: null }),
    );
    try {
      await startSignedIn("?screen=game&id=g-1", ADA);
      await settle();
      games.at(-1)!.load();
      await settle();
      deepEqual(
        server.requests.map((r) => `${r.method} ${r.url}`),
        ["GET /games/g-1"],
      );
    } finally {
      server.restore();
    }
    clearStorage();
  }
  setSearch("");
});

test("startApp: a finished game's Rematch, from your games, opens the team picker for a rematch with its opponent over the board, fetching only the games line; Cancel goes back to the board as it was; Rematch! starts a game with them behind Creating, saying which game it's a rematch of, then goes back to your games", async () => {
  mock.method(Math, "random", () => 0);
  let created!: (response: Response) => void;
  const fetchG1 = fetchesOfG1({
    game: wonBy(1),
    tiles: ADAS_TILES,
    board: LAST_TURN,
  });
  const server = fakeGamesServer((method, url) =>
    method === "POST" && url === "/games"
      ? new Promise<Response>((resolve) => (created = resolve))
      : url === "/games"
        ? Response.json({ games: [wonBy(1)], version: 1 })
        : fetchG1(method, url),
  );
  try {
    const stack = await startSignedIn("?screen=games", ADA);
    void stack.push({ screen: "game", id: "g-1" });
    await settle();
    const game = games.at(-1)!;
    game.load();
    await settle();
    const asked = server.requests.length;
    equal(game.hides, 0);
    game.options.rematch!();
    await settle();
    deepEqual(frame(), [
      `games "Ada_99's Games" (covered)`,
      "board (covered)",
      'new-game "Invite Bob-the-Brave to play again"',
    ]);
    // Left for the picker: its win/lose theme stops.
    equal(game.hides, 1);
    equal(location.search, "?screen=rematch&id=g-1&opponent=Bob-the-Brave");
    equal(
      top().querySelector(".select-team-screen .navbar-title")!.textContent,
      "Rematch",
    );
    equal(top().querySelector(".select-team-create")!.textContent, "Rematch!");
    // The finished game isn't an active one.
    equal(
      top().querySelector(".select-team-current-games")!.textContent,
      "You have no active games with Bob-the-Brave.",
    );
    deepEqual(
      server.requests.slice(asked).map((r) => `${r.method} ${r.url}`),
      ["GET /games"],
    );

    (top().querySelector(".select-team-cancel") as HTMLElement).click();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games" (covered)`, "board"]);
    equal(games.at(-1), game);
    equal(game.stops, 0);

    game.options.rematch!();
    await settle();
    (top().querySelector(".select-team-create") as HTMLElement).click();
    await settle();
    ok(loadingShown());
    equal(
      document.querySelector("#loading-hud .loading-text")!.textContent,
      "[Creating]",
    );
    deepEqual(server.requests.at(-1), {
      method: "POST",
      url: "/games",
      body: { opponent: "Bob-the-Brave", team: "humans", rematchOf: "g-1" },
    });
    created(Response.json({ game: BOBS_GAME }, { status: 201 }));
    await settle();
    await settle();
    ok(!loadingShown());
    deepEqual(frame(), [`games "Ada_99's Games"`]);
    equal(location.search, "?screen=games");
    equal(game.stops, 1);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: a Rematch! from a finished game's board opened by its address leaves no board behind - it's stopped, and your games are all that's on the page", async () => {
  mock.method(Math, "random", () => 0);
  const fetchG1 = fetchesOfG1({
    game: wonBy(1),
    tiles: ADAS_TILES,
    board: LAST_TURN,
  });
  const server = fakeGamesServer((method, url) =>
    method === "POST" && url === "/games"
      ? Response.json({ game: BOBS_GAME }, { status: 201 })
      : url === "/games"
        ? Response.json({ games: [wonBy(1)], version: 1 })
        : fetchG1(method, url),
  );
  try {
    await startSignedIn("?screen=game&id=g-1", ADA);
    const game = games.at(-1)!;
    game.load();
    await settle();
    game.options.rematch!();
    await settle();
    deepEqual(frame(), [
      "board (covered)",
      'new-game "Invite Bob-the-Brave to play again"',
    ]);
    (top().querySelector(".select-team-create") as HTMLElement).click();
    await settle();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games"`]);
    equal(location.search, "?screen=games");
    equal(game.stops, 1);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: a rematch's address opens its team picker for the opponent it names, with no fetch of the game; its back goes to that game's board; signed out, the home screen", async () => {
  const server = fakeGamesServer(
    fetchesOfG1({ game: wonBy(0), tiles: ADAS_TILES, board: LAST_TURN }),
  );
  try {
    await startSignedIn("?screen=rematch&id=g-1&opponent=Bob-the-Brave", ADA);
    deepEqual(frame(), ['new-game "Invite Bob-the-Brave to play again"']);
    ok(!server.requests.some((request) => request.url === "/games/g-1"));
    (top().querySelector(".select-team-cancel") as HTMLElement).click();
    await settle();
    games.at(-1)!.load();
    await settle();
    deepEqual(frame(), ["board"]);
    equal(location.search, "?screen=game&id=g-1");
  } finally {
    server.restore();
  }
  await startSignedIn("?screen=rematch&id=g-1&opponent=Bob-the-Brave", null);
  deepEqual(frame(), ["home"]);
  clearStorage();
  setSearch("");
});

test("startApp: a Submit that wins answers with the player's victory, and the board stays up for it - the watch's word that the game's over, before the answer or after, doesn't open it again", async () => {
  const watch = heldWaits();
  let answer!: (response: Response) => void;
  const server = fakeGamesServer(
    (method, url) =>
      url === "/games/g-1"
        ? Response.json({
            game: BOBS_TURN_TAKEN.game,
            tiles: ADAS_TILES,
            board: LAST_TURN,
          })
        : new Promise((resolve) => (answer = resolve)),
    watch.wait,
  );
  try {
    await startSignedIn("?screen=game&id=g-1", ADA);
    await settle();
    const game = games.at(-1)!;
    equal(game.options.yourTurn, true);
    game.load();
    await settle();
    const sent = game.options.submit!({
      rack: ["axe", null, null],
      returned: [],
      board: { ap: 0 },
      actions: [],
    });
    await settle();
    // Told before the answer's in, as it can be.
    const won = { ...wonBy(1), turn: 0, turnCount: 3 };
    watch.send([won], 1);
    await settle();
    equal(games.at(-1), game, "not while it's sending");
    answer(Response.json({ game: won, tiles: ADAS_TILES }));
    deepEqual(await sent, { tiles: ADAS_TILES, ending: "victory" });
    watch.send([won], 2);
    await settle();
    equal(games.at(-1), game, "nor once it's sent");
    deepEqual(frame(), ["board"]);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

/** Bob's game from Ada's side, resigned: won by `winner`. */
const resignedTo = (winner: number) => ({
  ...WAITING_ON_BOB,
  complete: true,
  outcome: "resigned",
  winner,
});

test("startApp: Resign asks the server behind Resigning..., and the board stays up for its defeat - the watch's word that the game's over, before the answer or after, doesn't open it again", async () => {
  const watch = heldWaits();
  let answer!: (response: Response) => void;
  const server = fakeGamesServer(
    (method, url) =>
      url === "/games/g-1"
        ? Response.json({ ...BOBS_TURN_TAKEN })
        : new Promise((resolve) => (answer = resolve)),
    watch.wait,
  );
  try {
    await startSignedIn("?screen=game&id=g-1", ADA);
    await settle();
    const game = games.at(-1)!;
    game.load();
    await settle();
    const resigning = game.options.resign!();
    await settle();
    const { method, url } = server.requests.at(-1)!;
    deepEqual([method, url], ["POST", "/games/g-1/resign"]);
    ok(
      document
        .getElementById("loading-hud")!
        .textContent!.includes("Resigning..."),
    );
    watch.send([resignedTo(0)], 1);
    await settle();
    equal(games.at(-1), game, "not while it's asking");
    answer(Response.json({ game: resignedTo(0) }));
    equal(await resigning, null);
    watch.send([resignedTo(0)], 2);
    await settle();
    equal(games.at(-1), game, "nor once it's resigned");
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: a Resign that fails says so, the board staying up - unless the game's over all the same, when it opens again to show how; told you're signed out, it forgets you", async () => {
  for (const [response, over, signedIn] of [
    [() => new Response("", { status: 500 }), false, true],
    [() => new Response("", { status: 409 }), true, true],
    [() => new Response("", { status: 401 }), false, false],
  ] as const) {
    const watch = heldWaits();
    let answer!: (response: Response) => void;
    const opened = [
      BOBS_TURN_TAKEN,
      { game: wonBy(0), tiles: ADAS_TILES, board: LAST_TURN },
    ];
    const server = fakeGamesServer(
      (method, url) =>
        url === "/games/g-1"
          ? Response.json(opened.shift())
          : new Promise((resolve) => (answer = resolve)),
      watch.wait,
    );
    try {
      await startSignedIn("?screen=game&id=g-1", ADA);
      await settle();
      const game = games.at(-1)!;
      game.load();
      await settle();
      const resigning = game.options.resign!();
      await settle();
      if (over) {
        watch.send([wonBy(0)], 1);
        await settle();
        equal(games.at(-1), game, "not while it's asking");
      }
      answer(response());
      const failed = await resigning;
      if (signedIn) match(failed!, /Failed to resign\./);
      else equal(failed, "Not logged in.");
      await settle();
      equal(localStorage.getItem(PLAYER_KEY) !== null, signedIn);
      if (over) {
        notEqual(games.at(-1), game);
        equal(games.at(-1)!.options.ending, "defeat");
      } else equal(games.at(-1), game);
    } finally {
      server.restore();
    }
    clearStorage();
  }
  setSearch("");
});

test("startApp: a game the opponent resigned opens on nobody's turn as the player's victory; one they resigned themselves is their defeat - and a board that's up when it happens opens again for it", async () => {
  for (const [winner, ending] of [
    [1, "victory"],
    [0, "defeat"],
  ] as const) {
    const watch = heldWaits();
    const over = { game: resignedTo(winner), tiles: ADAS_TILES, board: null };
    const server = fakeGamesServer(
      fetchesOfG1(
        { game: WAITING_ON_BOB, tiles: ADAS_TILES, board: null },
        over,
      ),
      watch.wait,
    );
    try {
      await startSignedIn("?screen=game&id=g-1", ADA);
      await settle();
      const before = games.at(-1)!;
      before.load();
      await settle();
      watch.send([over.game], 1);
      await settle();
      const { options } = games.at(-1)!;
      notEqual(options, before.options);
      deepEqual([options.yourTurn, options.ending], [false, ending]);
    } finally {
      server.restore();
    }
    clearStorage();
  }
  setSearch("");
});

test("startApp: a board on the opponent's turn whose game they win opens again: the winning turn played back, then the player's defeat - opened on their turn, or come to it by the player's own Submit", async () => {
  for (const submits of [false, true]) {
    const watch = heldWaits();
    const g1 = fetchesOfG1(
      submits
        ? { game: BOBS_TURN_TAKEN.game, tiles: ADAS_TILES, board: LAST_TURN }
        : { game: WAITING_ON_BOB, tiles: ADAS_TILES, board: null },
      { game: wonBy(0), tiles: ADAS_TILES, board: LAST_TURN },
    );
    const server = fakeGamesServer(
      (method, url) =>
        url === "/games/g-1/turn"
          ? Response.json({
              game: { ...WAITING_ON_BOB, turnCount: 3 },
              tiles: ADAS_TILES,
            })
          : g1(method, url),
      watch.wait,
    );
    try {
      await startSignedIn("?screen=game&id=g-1", ADA);
      await settle();
      const waiting = games.at(-1)!;
      waiting.load();
      await settle();
      if (submits) {
        const sent = await waiting.options.submit!({
          rack: ["axe", null, null],
          returned: [],
          board: { ap: 0 },
          actions: [],
        });
        deepEqual(sent, { tiles: ADAS_TILES, ending: null });
      }
      watch.send([wonBy(0)], 1);
      await settle();
      const lost = games.at(-1)!;
      notEqual(lost, waiting, String(submits));
      deepEqual(
        [lost.options.yourTurn, lost.options.ending, lost.options.lastTurn],
        [false, "defeat", LAST_TURN],
      );
    } finally {
      server.restore();
    }
  }
  clearStorage();
  setSearch("");
});

test("startApp: a board built once its game has moved on opens again at once; one built before still watches it", async () => {
  const watch = heldWaits();
  const g1 = fetchesOfG1(
    { game: WAITING_ON_BOB, tiles: ADAS_TILES, board: null },
    BOBS_TURN_TAKEN,
    // Fetched as it was, after the list had Bob's turn in.
    { game: WAITING_ON_BOB, tiles: ADAS_TILES, board: null },
    BOBS_TURN_TAKEN,
  );
  const server = fakeGamesServer(
    (method, url) =>
      url === "/games"
        ? Response.json({ games: [WAITING_ON_BOB] })
        : g1(method, url),
    watch.wait,
  );
  try {
    await startSignedIn("?screen=games", ADA);
    watch.send([WAITING_ON_BOB], 1);
    await settle();
    (top().querySelector(".games-game") as HTMLElement).click();
    await settle();
    const waiting = games.at(-1)!;
    waiting.load();
    await settle();
    watch.send([BOBS_TURN_TAKEN.game], 2);
    await settle();
    const replayed = games.at(-1)!;
    notEqual(replayed, waiting);
    equal(replayed.options.yourTurn, true);
    replayed.load();
    await settle();

    // Back on the list, and into the game again from a fetch behind the list.
    (replayed.options.screen as { leave(): void }).leave();
    await settle();
    (top().querySelector(".games-game") as HTMLElement).click();
    await settle();
    const stale = games.at(-1)!;
    equal(stale.options.yourTurn, false);
    stale.load();
    await settle();
    const again = games.at(-1)!;
    notEqual(again, stale);
    equal(again.options.yourTurn, true);
    again.load();
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games" (covered)`, "board"]);
    equal(stale.stops, 1);
    equal(stale.changes, 0);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: your games list shows the player's games as they change while it's up, at its next look for them, keeping its teams' symbols", async () => {
  const watch = heldWaits();
  const cyranos = {
    ...BOBS_GAME,
    id: "g-2",
    players: [
      { seat: 0, nickname: "Ada_99", team: "orcs", color: null, avatar: null },
      { seat: 1, nickname: "Cyrano", team: null, color: null, avatar: null },
    ],
  };
  const server = fakeGamesServer(
    (method, url) =>
      url === "/games"
        ? Response.json({ games: [BOBS_GAME] })
        : url === "/games/g-1"
          ? Response.json({ game: BOBS_GAME, tiles: ADAS_TILES, board: null })
          : new Response("", { status: 404 }),
    watch.wait,
  );
  const names = (screen: Element) =>
    [...screen.querySelectorAll(".games-opponent")].map(
      (name) => name.textContent,
    );
  try {
    await startSignedIn("?screen=games", ADA);
    await settle();
    const list = top();
    deepEqual(names(list), ["Bob-the-Brave"]);
    watch.send([cyranos, BOBS_GAME], 1);
    await settle();
    deepEqual(names(list), ["Bob-the-Brave"]);
    mock.timers.tick(TOLD_GAMES_TICK_MS);
    deepEqual(names(list), ["Bob-the-Brave", "Cyrano"]);
    equal(
      list.querySelector(".games-symbol")!.getAttribute("src"),
      "HeroAcademySteam/data/UI/OR-Symbol-hd.png",
    );

    // Covered by a game's board: left as it is.
    (list.querySelector(".games-game") as HTMLElement).click();
    await settle();
    const board = games.at(-1)!;
    board.load();
    await settle();
    watch.send([{ ...cyranos, id: "g-3" }, cyranos, BOBS_GAME], 2);
    await settle();
    mock.timers.tick(2000);
    deepEqual(names(list), ["Bob-the-Brave", "Cyrano"]);
    equal(board.changes, 1, "the board is told instead");

    // Back on it, it fetches them again, and is told again.
    (games.at(-1)!.options.screen as { leave(): void }).leave();
    await settle();
    equal(top(), list);
    deepEqual(names(list), ["Bob-the-Brave"]);
    watch.send([cyranos, BOBS_GAME], 3);
    await settle();
    // Looking every 5s from when it came back, and only then.
    mock.timers.tick(TOLD_GAMES_TICK_MS - 1);
    deepEqual(names(list), ["Bob-the-Brave"]);
    mock.timers.tick(1);
    deepEqual(names(list), ["Bob-the-Brave", "Cyrano"]);
    equal(board.changes, 1, "the board that's gone isn't");

    // Gone: no more.
    (list.querySelector(".games-screen .navbar-back") as HTMLElement).click();
    await settle();
    deepEqual(frame(), ["home"]);
    watch.send([BOBS_GAME], 4);
    await settle();
    mock.timers.tick(TOLD_GAMES_TICK_MS);
    deepEqual(names(list), ["Bob-the-Brave", "Cyrano"]);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

/** Bob's invitation to Ada: his game, from her side in seat 1, her move, her team not yet picked. */
const BOBS_INVITATION = {
  ...BOBS_GAME,
  you: 1,
  turn: 1,
  players: [
    {
      seat: 0,
      nickname: "Bob-the-Brave",
      team: "orcs",
      color: "Cyan",
      avatar: null,
    },
    { seat: 1, nickname: "Ada_99", team: null, color: "Green", avatar: null },
  ],
};

/** Ada's other games, as the server lists them, the latest turn first: finished, on its opponent's turn, then two on hers, g-5 the older. */
const ADAS_OTHER_GAMES = [
  { ...WAITING_ON_BOB, id: "g-3", turn: 1, complete: true },
  { ...WAITING_ON_BOB, id: "g-4", turn: 0 },
  { ...WAITING_ON_BOB, id: "g-2", turn: 1 },
  { ...WAITING_ON_BOB, id: "g-5", turn: 1 },
];

/**
 * Ada's board for g-1, on Bob's turn, with her games as the watch has
 * them - `list`, or none yet for null - and the server answering the rest
 * with `answer`; and its Next Game asked about.
 */
async function waitingWithNextGame(
  list: unknown[] | null,
  answer: (url: string) => Response | Promise<Response> = () =>
    new Response("", { status: 404 }),
) {
  let answered = false;
  const server = fakeGamesServer(
    (method, url) =>
      url === "/games/g-1"
        ? Response.json({
            game: WAITING_ON_BOB,
            tiles: ADAS_TILES,
            board: null,
          })
        : answer(url),
    // Answering its first wait only.
    () => {
      if (!list || answered) return new Promise<Response>(() => {});
      answered = true;
      return Response.json({ games: list, version: 1 });
    },
  );
  await startSignedIn("?screen=game&id=g-1", ADA);
  await settle();
  const board = games.at(-1)!;
  board.load();
  await settle();
  return { server, board, next: await board.options.nextGame!() };
}

test("startApp: a board's Next Game is the player's oldest game on their own turn but this one, from their games as last watched; going there fetches it behind Loading Game... and opens it in the board's place", async () => {
  let fetched!: (response: Response) => void;
  const { server, board, next } = await waitingWithNextGame(
    // g-1 as it was before her turn was in: hers, and the oldest of all.
    [...ADAS_OTHER_GAMES, { ...WAITING_ON_BOB, turn: 1, turnCount: 0 }],
    (url) =>
      url === "/games/g-5"
        ? new Promise<Response>((resolve) => (fetched = resolve))
        : new Response("", { status: 404 }),
  );
  try {
    ok(next);
    const entries = window.history.length;
    next!();
    await settle();
    ok(loadingShown());
    // Never g-1 itself, fetched only for its own board.
    deepEqual(
      server.requests.map((r) => r.url).filter((url) => url !== "/games"),
      ["/games/g-1", "/games/g-5"],
    );
    fetched(
      Response.json({
        game: { ...WAITING_ON_BOB, id: "g-5", turn: 1, board: 4 },
        tiles: ADAS_TILES,
        board: null,
      }),
    );
    await settle();
    const nextBoard = games.at(-1)!;
    notEqual(nextBoard, board);
    deepEqual(
      [nextBoard.options.matchBoard, nextBoard.options.yourTurn],
      [4, true],
    );
    nextBoard.load();
    await settle();
    deepEqual(frame(), ["board"]);
    equal(board.stops, 1);
    equal(window.history.length, entries, "in its place");
    ok(location.search.includes("id=g-5"));
    equal(
      server.requests.filter((r) => r.url === "/games/g-5").length,
      1,
      "fetched once, for its board too",
    );
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: with no other game on the player's turn there's no Next Game; nor before their games are in", async () => {
  const none = await waitingWithNextGame([
    WAITING_ON_BOB,
    ADAS_OTHER_GAMES[0],
    ADAS_OTHER_GAMES[1],
  ]);
  none.server.restore();
  equal(none.next, null);
  const notYet = await waitingWithNextGame(null);
  notYet.server.restore();
  equal(notYet.next, null);
  deepEqual(
    notYet.server.requests.map((r) => r.url),
    ["/games/g-1"],
    "nothing fetched for it",
  );
  clearStorage();
  setSearch("");
});

test("startApp: a board's Next Game goes to a game won on the opponent's turn that's still to be seen, as the list has it with the player's turn; not to one seen", async () => {
  const seen = await waitingWithNextGame([
    WAITING_ON_BOB,
    { ...ADAS_OTHER_GAMES[0], outcome: "won", winner: 1, notify: false },
    ADAS_OTHER_GAMES[1],
  ]);
  seen.server.restore();
  equal(seen.next, null);
  const toSee = await waitingWithNextGame([
    WAITING_ON_BOB,
    { ...ADAS_OTHER_GAMES[0], outcome: "won", winner: 1, notify: true },
    ADAS_OTHER_GAMES[1],
  ]);
  try {
    ok(toSee.next);
    toSee.next!();
    await settle();
    equal(toSee.server.requests.at(-1)!.url, "/games/g-3");
  } finally {
    toSee.server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: Next Game passes over a game that's over by the time it's fetched, and one that won't fetch leaves the board as it is; to an invitation, it opens the invitation", async () => {
  const fetches: Response[] = [
    Response.json({
      game: { ...WAITING_ON_BOB, id: "g-5", turn: 1, complete: true },
      tiles: ADAS_TILES,
      board: null,
    }),
    // Then g-2, the next on her turn, each time it's pressed.
    new Response("", { status: 500 }),
    new Response("", { status: 500 }),
  ];
  const { server, next } = await waitingWithNextGame(
    [WAITING_ON_BOB, ...ADAS_OTHER_GAMES],
    () => fetches.shift()!,
  );
  try {
    const started = games.length;
    next!();
    await settle();
    next!();
    await settle();
    equal(games.length, started, "no new board");
    deepEqual(frame(), ["board"]);
  } finally {
    server.restore();
  }
  const invited = await waitingWithNextGame(
    [WAITING_ON_BOB, { ...BOBS_INVITATION, id: "g-6" }],
    (url) =>
      url === "/games"
        ? Response.json({ games: [] })
        : Response.json({
            game: { ...BOBS_INVITATION, id: "g-6" },
            tiles: null,
            board: null,
          }),
  );
  try {
    invited.next!();
    await settle();
    deepEqual(frame(), [`new-game "Bob-the-Brave has invited you to play"`]);
  } finally {
    invited.server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: Next Game never opens a game that's no longer the player's turn, whatever their games as last watched say: it goes on to one that is, or - with none left - stays, and the board's told", async () => {
  // Out of date: g-2 has been played since, and g-3's ending seen.
  const lost = { ...ADAS_OTHER_GAMES[0], outcome: "won", winner: 0 };
  const stale = [
    WAITING_ON_BOB,
    { ...lost, notify: true },
    { ...ADAS_OTHER_GAMES[2], notify: false },
  ];
  const now: Record<string, unknown> = {
    "/games/g-3": { ...lost, notify: false },
    "/games/g-2": { ...WAITING_ON_BOB, id: "g-2", turn: 0, turnCount: 2 },
    "/games/g-5": { ...WAITING_ON_BOB, id: "g-5", turn: 1, board: 4 },
  };
  const answer = (url: string) =>
    Response.json({ game: now[url], tiles: ADAS_TILES, board: LAST_TURN });

  const one = await waitingWithNextGame(
    // The latest of them, so the last tried.
    [ADAS_OTHER_GAMES[3], ...stale],
    answer,
  );
  try {
    one.next!();
    // Each game's fetched after the one before.
    await settle();
    await settle();
    const opened = games.at(-1)!;
    notEqual(opened, one.board);
    deepEqual(
      [opened.options.matchBoard, opened.options.yourTurn],
      [4, true],
      "g-5, the only one still hers",
    );
    opened.load();
    await settle();
    ok(location.search.includes("id=g-5"));
  } finally {
    one.server.restore();
  }

  const none = await waitingWithNextGame(stale, answer);
  try {
    const { changes } = none.board;
    none.next!();
    // Each game's fetched after the one before.
    await settle();
    await settle();
    equal(games.at(-1), none.board, "no board opened");
    ok(location.search.includes("id=g-1"));
    ok(none.board.changes > changes, "told");
    equal(await none.board.options.nextGame!(), null, "none left to go to");
  } finally {
    none.server.restore();
  }
  clearStorage();
  setSearch("");
});

test("startApp: a wait on the player's games that never ends - its connection dead - is given up on after 40s, or as soon as the page or the network's back from a sleep that long, and asked again 5s later; one not out that long is left be", async () => {
  const { GAMES_WAIT_LIMIT_MS } = await import("../app.js");
  const limits: { ms: number; end: () => void }[] = [];
  // Put back by hand: this file's mocks last till its end.
  const { timeout } = AbortSignal;
  AbortSignal.timeout = (ms) => {
    const limit = new AbortController();
    limits.push({ ms, end: () => limit.abort() });
    return limit.signal;
  };
  const { now: realNow } = Date;
  let now = 1_000_000;
  Date.now = () => now;
  const server = fakeGamesServer(() => new Response("", { status: 404 }));
  const back = [
    () => document.dispatchEvent(new Event("visibilitychange")),
    () => window.dispatchEvent(new Event("online")),
  ];
  pauses.length = 0;
  /** The wait out, the `count`th, given up on by `how`: another follows a pause. */
  const givenUp = async (count: number, how: () => void) => {
    equal(server.waits.length, count);
    how();
    await settle();
    ok(server.waits[count - 1]!.signal.aborted);
    equal(pauses.length, count);
    equal(pauses[count - 1]!.ms, 5000);
    pauses[count - 1]!.end();
    await settle();
    equal(server.waits.length, count + 1);
    ok(!server.waits[count]!.signal.aborted);
  };
  try {
    await startSignedIn("", ADA);
    await settle();
    equal(GAMES_WAIT_LIMIT_MS, 40_000);
    deepEqual(
      limits.map((limit) => limit.ms),
      [40_000],
    );
    await givenUp(1, limits[0]!.end);
    let count = 2;
    for (const come of back) {
      now += 39_999;
      come();
      await settle();
      ok(!server.waits[count - 1]!.signal.aborted, "not out that long");
      now += 1;
      await givenUp(count++, come);
    }
    // One that's over doesn't end the next.
    limits[0]!.end();
    await settle();
    ok(!server.waits.at(-1)!.signal.aborted);
  } finally {
    server.restore();
    AbortSignal.timeout = timeout;
    Date.now = realNow;
  }
  clearStorage();
});

test("startApp: an answer cut off part way doesn't end the watch on the player's games: it asks again 5s later, and Next Game follows what it hears", async () => {
  const answers: (() => Response)[] = [
    () =>
      Response.json({
        games: [WAITING_ON_BOB, ADAS_OTHER_GAMES[2]],
        version: 1,
      }),
    cutOff,
    // g-2 played since.
    () =>
      Response.json({
        games: [WAITING_ON_BOB, { ...ADAS_OTHER_GAMES[2], turn: 0 }],
        version: 2,
      }),
  ];
  const server = fakeGamesServer(
    fetchesOfG1({ game: WAITING_ON_BOB, tiles: ADAS_TILES, board: null }),
    () => answers.shift()?.() ?? new Promise<Response>(() => {}),
  );
  pauses.length = 0;
  try {
    await startSignedIn("?screen=game&id=g-1", ADA);
    await settle();
    const board = games.at(-1)!;
    board.load();
    await settle();
    ok(await board.options.nextGame!(), "g-2's there to go to");
    deepEqual(
      pauses.map((p) => p.ms),
      [5000],
    );
    pauses[0]!.end();
    await settle();
    deepEqual(
      server.waits.map((wait) => wait.after),
      [0, 1, 1, 2],
    );
    equal(await board.options.nextGame!(), null);
  } finally {
    server.restore();
  }
  clearStorage();
  setSearch("");
});

/**
 * Signed in on your games, with the games server answering for Bob's
 * invitation (g-1) - and `answer` for the rest - and its row pressed.
 */
async function invitedByBob(
  answer: (method: string, url: string) => Response | Promise<Response>,
) {
  const server = fakeGamesServer((method, url) => {
    if (url === "/games") return Response.json({ games: [BOBS_INVITATION] });
    if (url === "/games/g-1") {
      return Response.json({ game: BOBS_INVITATION, tiles: null });
    }
    return answer(method, url);
  });
  await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
  await settle();
  sounds.length = 0;
  (top().querySelector(".games-game") as HTMLElement).click();
  await settle();
  return server;
}

test("startApp: an invitation's row opens the team picker to answer it, with the battle cry: Accept! sends the team picked behind Accepting, then goes back to your games", async () => {
  mock.method(Math, "random", () => 0);
  let accepted!: (response: Response) => void;
  const server = await invitedByBob(
    () => new Promise((resolve) => (accepted = resolve)),
  );
  try {
    deepEqual(frame(), [
      `games "Ada_99's Games" (covered)`,
      'new-game "Bob-the-Brave has invited you to play"',
    ]);
    equal(location.search, "?screen=invitation&id=g-1");
    equal(
      top().querySelector(".select-team-screen .navbar-title")!.textContent,
      "Invitation",
    );
    // Ada answers in her away pick, Green; Bob invited her in his home
    // pick, Cyan.
    deepEqual(
      [".select-team-avatar.left", ".select-team-avatar.right"].map(
        (selector) =>
          top()
            .querySelector<HTMLElement>(selector)!
            .style.getPropertyValue("--team-colour"),
      ),
      ["rgb(60, 150, 0)", "rgb(0, 225, 200)"],
    );
    equal(
      top().querySelector(".select-team-current-games")!.textContent,
      "You have no other active games with Bob-the-Brave.",
    );
    deepEqual(
      sounds.map((sound) => sound.file),
      ["HeroAcademySteam/data/sound/UI_Front_End_Begin_Battle.mp3"],
    );

    // Random, picked at random (Math.random 0: the first team).
    (top().querySelector(".select-team-create") as HTMLElement).click();
    await settle();
    ok(loadingShown());
    equal(
      document.querySelector("#loading-hud .loading-text")!.textContent,
      "[Accepting]",
    );
    deepEqual(server.requests.at(-1), {
      method: "POST",
      url: "/games/g-1/accept",
      body: { team: "humans" },
    });
    accepted(Response.json({ game: BOBS_INVITATION }));
    await settle();
    await settle();
  } finally {
    server.restore();
  }
  ok(!loadingShown());
  deepEqual(frame(), [`games "Ada_99's Games"`]);
  clearStorage();
  setSearch("");
});

test("startApp: an invitation's Decline turns it down behind Declining, then goes back to your games", async () => {
  let declined!: (response: Response) => void;
  const server = await invitedByBob(
    () => new Promise((resolve) => (declined = resolve)),
  );
  try {
    (top().querySelector(".select-team-cancel") as HTMLElement).click();
    await settle();
    ok(loadingShown());
    equal(
      document.querySelector("#loading-hud .loading-text")!.textContent,
      "[Declining]",
    );
    deepEqual(server.requests.at(-1), {
      method: "POST",
      url: "/games/g-1/decline",
      body: undefined,
    });
    declined(
      Response.json({
        game: { ...BOBS_INVITATION, complete: true, outcome: "declined" },
      }),
    );
    await settle();
    await settle();
  } finally {
    server.restore();
  }
  deepEqual(frame(), [`games "Ada_99's Games"`]);
  clearStorage();
  setSearch("");
});

test("startApp: an answer the server refuses says why and stays on the invitation", async () => {
  const server = await invitedByBob(() =>
    Response.json(
      {
        error: "not-invited",
        message: "That game isn't an invitation you can answer.",
      },
      { status: 409 },
    ),
  );
  try {
    (top().querySelector(".select-team-cancel") as HTMLElement).click();
    await settle();
  } finally {
    server.restore();
  }
  equal(
    top().querySelector(".toast")!.textContent,
    "That game isn't an invitation you can answer.",
  );
  ok(top().classList.contains("select-team-screen"));
  clearStorage();
  setSearch("");
});

test("startApp: an invitation's address opens the team picker for it; a game that isn't one shows your games in its place", async () => {
  let one: unknown = { game: BOBS_INVITATION, tiles: null };
  const server = fakeGamesServer((method, url) =>
    url === "/games/g-1"
      ? Response.json(one)
      : url === "/games"
        ? Response.json({ games: [] })
        : new Response("", { status: 404 }),
  );
  // Every address asked for, to see the picker load the palettes it tints
  // the avatars from.
  const asked: string[] = [];
  const serverFetch = globalThis.fetch;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    asked.push(String(input));
    return serverFetch(input, init);
  }) as typeof fetch;
  try {
    await startSignedIn("?screen=invitation&id=g-1", {
      id: "id-1",
      nickname: "Ada_99",
    });
    await settle();
    deepEqual(frame(), ['new-game "Bob-the-Brave has invited you to play"']);
    ok(asked.includes("HeroAcademySteam/data/PlayerColors.xml"));

    // Already answered: Ada has a team and tiles now.
    one = { game: BOBS_GAME, tiles: ADAS_TILES };
    await startSignedIn("?screen=invitation&id=g-1", {
      id: "id-1",
      nickname: "Ada_99",
    });
    await settle();
    deepEqual(frame(), [`games "Ada_99's Games"`]);
  } finally {
    globalThis.fetch = serverFetch;
    server.restore();
  }
  await startSignedIn("?screen=invitation&id=g-1", null);
  deepEqual(frame(), ["home"]);
  clearStorage();
  setSearch("");
});

test("startApp: your games can't be shown without civs.xml's teams, or PlayerColors.xml's colours", async () => {
  for (const missing of ["civs.xml", "PlayerColors.xml"]) {
    restoreFetch();
    restoreFetch = mockFetch((url) =>
      url.endsWith(missing)
        ? { status: 404 }
        : (ROUTES as Record<string, (typeof ROUTES)[keyof typeof ROUTES]>)[url],
    );
    try {
      await startSignedIn("?screen=games", { id: "id-1", nickname: "Ada_99" });
      await settle();
    } finally {
      restoreFetch();
      restoreFetch = mockFetch(ROUTES);
    }
    equal(
      top().querySelector(".toast")!.textContent,
      "Failed to retrieve games. Please try again later.",
      missing,
    );
    ok(top().querySelector(".games-first-game"), "the list is as it was");
    clearStorage();
  }
  setSearch("");
});

test("startApp: Create! that the server refuses says why and stays on the picker; signed out, it forgets the player too", async () => {
  const refused = await openTeamPicker(() =>
    Response.json(
      { error: "yourself", message: "You can't start a game with yourself." },
      { status: 409 },
    ),
  );
  try {
    (top().querySelector(".select-team-create") as HTMLElement).click();
    await settle();
  } finally {
    refused.restore();
  }
  equal(
    top().querySelector(".toast")!.textContent,
    "You can't start a game with yourself.",
  );
  ok(top().classList.contains("select-team-screen"));
  ok(localStorage.getItem(PLAYER_KEY));
  // Its back goes back to Create Game.
  (
    top().querySelector(".select-team-screen .navbar-back") as HTMLElement
  ).click();
  await settle();
  ok(top().classList.contains("create-game-screen"));

  const signedOut = await openTeamPicker(() =>
    Response.json(
      { error: "not-signed-in", message: "Not logged in." },
      { status: 401 },
    ),
  );
  try {
    (top().querySelector(".select-team-create") as HTMLElement).click();
    await settle();
  } finally {
    signedOut.restore();
  }
  equal(top().querySelector(".toast")!.textContent, "Not logged in.");
  equal(localStorage.getItem(PLAYER_KEY), null);
  setSearch("");
});

test("startApp: the team picker's current-games line stays empty when your games can't be fetched", async () => {
  const server = await openTeamPicker(
    () => new Response("", { status: 500 }),
    () => new Response("down", { status: 503 }),
  );
  server.restore();
  ok(top().classList.contains("select-team-screen"));
  equal(top().querySelector(".select-team-current-games")!.textContent, "");
  clearStorage();
  setSearch("");
});

test("startApp: the team picker's address, signed out, opens the home screen in its place", async () => {
  await startSignedIn("?screen=new-game&opponent=Bob", null);
  deepEqual(frame(), ["home"]);
  setSearch("");
});

test("startApp: Create Game's address, signed out, opens the home screen in its place", async () => {
  await startSignedIn("?screen=create-game", null);
  deepEqual(frame(), ["home"]);
  setSearch("");
});

test("startApp: Log Out in settings signs this browser out, so Play brings up the sign-in window again, and forgets your colours", async () => {
  const server = fakeGamesServer(
    () => Response.json({ games: [] }),
    undefined,
    () =>
      server.colorRequests.length === 1
        ? Response.json({ colors: { home: "Cyan", away: null } })
        : Response.json({ error: "x", message: "x" }, { status: 500 }),
  );
  const stack = await startSignedIn("", { id: "id-1", nickname: "Ada_99" });
  equal(server.colorRequests.length, 1, "the picks are known");
  localStorage.setItem(
    TOKENS_KEY,
    JSON.stringify({ access: "at-1", refresh: "rt-1", expiresAt: 1 }),
  );
  (top().querySelector("[data-action=settings]") as HTMLElement).click();
  await settle();
  deepEqual(frame(), ["home (covered)", `settings "Ada_99's Settings"`]);

  (top().querySelector("[data-action=log-out]") as HTMLElement).click();
  await settle();
  deepEqual(frame(), ["home (covered)", 'settings "Settings"']);
  equal(localStorage.getItem(PLAYER_KEY), null);
  equal(localStorage.getItem(TOKENS_KEY), null);

  (top().querySelector(".settings-screen .navbar-back") as HTMLElement).click();
  await settle();
  const signIn = fakeSignIn({ blocked: true });
  (top().querySelector("[data-action=play]") as HTMLElement).click();
  await settle();
  signIn.restore();
  equal(signIn.opens(), 1);
  deepEqual(frame(), ["home"]);

  // Signed in again, with the picks not to be had: the old ones are gone.
  await signInAgain(stack);
  equal(server.colorRequests.length, 2);
  equal(ownAvatar(), BLUE);
  server.restore();
  clearStorage();
  setSearch("");
});

test("startApp: pressing quickly through the menus, each press sounds, cutting off the one before", async () => {
  const { startApp } = await import("../app.js");
  setBody(PAGE);
  setSearch("");
  window.history.replaceState(null, "", location.href);
  startApp(startBoard, pause);
  await settle();
  sounds.length = 0;

  // None of these sounds has finished by the next press.
  (top().querySelector("[data-action=challenges]") as HTMLElement).click();
  await settle();
  (top().querySelectorAll(".row")[1] as HTMLElement).click(); // the Council
  await settle();
  (top().querySelector(".btn-back") as HTMLElement).click();
  await settle();
  deepEqual(sounds, [
    {
      file: "HeroAcademySteam/data/sound/UI_Front_End_Select.mp3",
      stopped: true,
    },
    {
      file: "HeroAcademySteam/data/sound/Generic_Push_Button.mp3",
      stopped: true,
    },
    {
      file: "HeroAcademySteam/data/sound/UI_Front_End_Back_Option.mp3",
      stopped: false,
    },
  ]);
});

test("startApp: opened straight onto a division, back goes up to the divisions", async () => {
  const { startApp } = await import("../app.js");
  setBody(PAGE);
  setSearch("screen=challenges&pack=tutorials");
  window.history.replaceState(null, "", location.href);
  startApp(startBoard, pause);
  await settle();
  deepEqual(frame(), ['menu "Tutorials"']);

  (top().querySelector(".btn-back") as HTMLElement).click();
  await settle();
  deepEqual(frame(), ['menu "Challenges"']);
  equal(location.search, "?screen=challenges");
  ok(!document.getElementById("frame")!.classList.contains("sliding"));
});

test("a challenge's board: built behind the loading indicator, then slid in; its back slides it out and stops it", async () => {
  const { startApp } = await import("../app.js");
  setBody(PAGE);
  setSearch("screen=challenges&pack=tutorials");
  window.history.replaceState(null, "", location.href);
  startApp(startBoard, pause);
  await settle();
  deepEqual(frame(), ['menu "Tutorials"']);

  (top().querySelector(".row") as HTMLElement).click(); // puzzle001
  await settle();
  // Loading: the list is still what's on screen, under the indicator.
  ok(loadingShown());
  deepEqual(frame(), ['menu "Tutorials"']);
  equal(location.search, "?screen=board&pack=tutorials&id=puzzle001");
  const game = games.at(-1)!;
  equal(game.options.puzzleId, "puzzle001");

  game.load();
  await settle();
  ok(!loadingShown());
  deepEqual(frame(), ['menu "Tutorials" (covered)', "board"]);
  equal(game.options.screen!.element, top());

  // Beaten, then left by its back button (or its end-of-challenge Back):
  // the list it slides back to has it checked off.
  markCompleted("puzzle001");
  game.options.screen!.leave();
  await settle();
  deepEqual(frame(), ['menu "Tutorials"']);
  equal(location.search, "?screen=challenges&pack=tutorials");
  equal(game.stops, 1);
  equal(
    top().querySelector("[data-marker]")!.getAttribute("src"),
    "HeroAcademySteam/data/UI/PuzzleMarker-checked-hd.png",
  );
  clearStorage();
});

test("Next Challenge: the next board loads behind the indicator, then takes this one's place with no slide", async () => {
  const { startApp } = await import("../app.js");
  setBody(PAGE);
  setSearch("screen=challenges&pack=tutorials");
  window.history.replaceState(null, "", location.href);
  startApp(startBoard, pause);
  await settle();
  (top().querySelector(".row") as HTMLElement).click(); // puzzle001
  await settle();
  const first = games.at(-1)!;
  first.load();
  await settle();
  const firstBoard = top();
  const entries = window.history.length;

  first.options.screen!.replaceWith({
    screen: "board",
    pack: "tutorials",
    puzzle: "puzzle002",
  });
  await settle();
  // Loading: the finished board is still what's on screen, under the indicator.
  ok(loadingShown());
  equal(top(), firstBoard);
  const second = games.at(-1)!;
  equal(second.options.puzzleId, "puzzle002");

  const slid = animations;
  second.load();
  await settle();
  ok(!loadingShown());
  deepEqual(frame(), ['menu "Tutorials" (covered)', "board"]);
  ok(top() !== firstBoard);
  equal(second.options.screen!.element, top());
  equal(first.stops, 1);
  equal(animations, slid); // no slide
  equal(location.search, "?screen=board&pack=tutorials&id=puzzle002");
  equal(window.history.length, entries); // no new history entry

  // So back from the new board goes to the list, not the board it replaced.
  second.options.screen!.leave();
  await settle();
  deepEqual(frame(), ['menu "Tutorials"']);
  equal(location.search, "?screen=challenges&pack=tutorials");
  equal(second.stops, 1);
});

test("startApp: opened straight onto a board, it loads behind the indicator, and back goes to its division", async () => {
  const { startApp } = await import("../app.js");
  setBody(PAGE);
  setSearch("screen=board&pack=tutorials&id=puzzle001");
  window.history.replaceState(null, "", location.href);
  startApp(startBoard, pause);
  await settle();
  ok(loadingShown());
  deepEqual(frame(), []);

  const game = games.at(-1)!;
  game.load();
  await settle();
  ok(!loadingShown());
  deepEqual(frame(), ["board"]);

  game.options.screen!.leave();
  await settle();
  deepEqual(frame(), ['menu "Tutorials"']);
  equal(location.search, "?screen=challenges&pack=tutorials");
  equal(game.stops, 1);
});

test("startApp: a match's address plays its board with its team, loading behind the indicator, and back goes home", async () => {
  const { startApp } = await import("../app.js");
  setBody(PAGE);
  setSearch("screen=match&board=2&team=dwarves");
  window.history.replaceState(null, "", location.href);
  startApp(startBoard, pause);
  await settle();
  ok(loadingShown());
  deepEqual(frame(), []);

  const game = games.at(-1)!;
  const { screen, ...options } = game.options;
  deepEqual(options, { matchBoard: 2, civName: "dwarves" });
  game.load();
  await settle();
  ok(!loadingShown());
  deepEqual(frame(), ["board"]);

  screen!.leave();
  await settle();
  deepEqual(frame(), ["home"]);
  equal(location.search, "");
  equal(game.stops, 1);
});

test("startApp: a menu that won't load still opens, saying why", async () => {
  const { startApp } = await import("../app.js");
  restoreFetch();
  restoreFetch = mockFetch({}); // every file fails
  setBody(PAGE);
  setSearch("screen=challenges");
  window.history.replaceState(null, "", location.href);
  startApp(startBoard, pause);
  await settle();
  ok(
    top()
      .querySelector(".toast")!
      .textContent!.startsWith("Failed to load the challenge list:"),
  );
});
