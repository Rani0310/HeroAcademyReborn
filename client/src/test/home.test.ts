import { test, mock } from "node:test";
import { equal, ok } from "node:assert/strict";

import { setBody } from "./test-utils.js";

// setImmediate stays real while mock.timers fakes only setTimeout, so this
// still yields a full turn of the event loop.
const flush = () => new Promise((r) => setImmediate(r));

// home.ts runs everything at import time and can only be imported once, so
// the whole module is exercised in a single ordered test.
test("home.ts: menu background, autoplay fallback, toast actions, navigation", async () => {
  setBody(`
    <img id="cast">
    <audio id="menu-music"></audio>
    <div id="toast"></div>
    <button data-action="challenges">C</button>
    <button data-action="play">P</button>
    <button data-action="customize">U</button>
    <button data-action="training">T</button>
    <button data-action="bogus">B</button>
    <button data-action="">E</button>
  `);

  const realRandom = Math.random;
  Math.random = () => 0; // deterministic background pick

  // First play() (menu music autoplay) rejects; later ones resolve.
  let playMode: "reject" | "resolve" = "reject";
  mock.method(HTMLMediaElement.prototype, "play", () =>
    playMode === "reject"
      ? Promise.reject(new Error("autoplay blocked"))
      : Promise.resolve(),
  );

  // Capture the "ended" listener home.ts attaches to its (DOM-less) select sound.
  const endedHandlers: (() => void)[] = [];
  const realAdd = HTMLMediaElement.prototype.addEventListener;
  mock.method(
    HTMLMediaElement.prototype,
    "addEventListener",
    function (
      this: HTMLMediaElement,
      type: string,
      handler: () => void,
      opts?: unknown,
    ) {
      if (type === "ended") endedHandlers.push(handler);
      return realAdd.call(this, type, handler as EventListener, opts as never);
    },
  );

  mock.timers.enable({ apis: ["setTimeout"] });

  await import("../home.js");
  await flush(); // let the rejected autoplay .catch run

  // pickRandomTeamBackground() set the first background
  const cast = document.getElementById("cast") as HTMLImageElement;
  ok(cast.src.endsWith("HeroAcademySteam/data/UI/MainMenuScreen.png"));

  // Autoplay was rejected -> a gesture listener was registered; firing it retries play()
  playMode = "resolve";
  document.dispatchEvent(new Event("pointerdown"));
  document.dispatchEvent(new Event("pointerdown")); // once:true -> now a no-op

  // Non-navigating actions show a toast
  const toast = document.getElementById("toast")!;
  const click = (sel: string) =>
    (document.querySelector(sel) as HTMLButtonElement).click();

  click('[data-action="play"]');
  equal(
    toast.textContent,
    "Play (live matches) isn't built yet - try Challenges!",
  );
  ok(toast.classList.contains("visible"));
  click('[data-action="training"]');
  equal(toast.textContent, "Training isn't built yet.");
  click('[data-action="bogus"]'); // truthy action, no matching handler
  click('[data-action=""]'); // falsy action

  // showToast's auto-hide timer
  mock.timers.tick(2200);
  ok(!toast.classList.contains("visible"));

  // The two buttons that lead somewhere real -> navigateTo. play() resolves,
  // so each waits for the click sound to end before leaving.
  for (const action of ["challenges", "customize"]) {
    endedHandlers.length = 0;
    click(`[data-action="${action}"]`);
    await flush();
    ok(endedHandlers.length > 0);
    endedHandlers.forEach((h) => h()); // -> window.location.href (jsdom no-ops it)
  }

  // play() rejects -> navigateTo goes straight to navigation, and a
  // non-navigating action's `playing.catch(() => {})` swallows the rejection
  playMode = "reject";
  click('[data-action="challenges"]');
  click('[data-action="play"]');
  await flush();

  Math.random = realRandom;
  mock.timers.reset();
  mock.restoreAll();
});
