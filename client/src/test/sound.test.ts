import { test, afterEach } from "node:test";
import { deepEqual } from "node:assert/strict";

import { playSound } from "../sound.js";

const realAudio = globalThis.Audio;
// jsdom's globals land on globalThis as getters, so they're replaced the
// same way test-setup.ts installs them rather than by plain assignment.
function setAudio(value: unknown): void {
  Object.defineProperty(globalThis, "Audio", {
    configurable: true,
    writable: true,
    value,
  });
}
afterEach(() => setAudio(realAudio));

/** Swaps in a fake Audio, returning the srcs it was asked to play. */
function captureAudio(play: () => Promise<void>): string[] {
  const played: string[] = [];
  setAudio(
    class {
      constructor(src?: string) {
        played.push(src ?? "");
      }
      play = play;
    },
  );
  return played;
}

test("playSound: plays the file under the asset root", () => {
  const played = captureAudio(() => Promise.resolve());
  playSound("sound/Game_Tile_Land_InRack.mp3");
  deepEqual(played, ["HeroAcademySteam/data/sound/Game_Tile_Land_InRack.mp3"]);
});

test("playSound: a fresh element per call, so overlapping cues don't cut each other off", () => {
  const played = captureAudio(() => Promise.resolve());
  playSound("sound/a.mp3");
  playSound("sound/a.mp3");
  deepEqual(played, [
    "HeroAcademySteam/data/sound/a.mp3",
    "HeroAcademySteam/data/sound/a.mp3",
  ]);
});

test("playSound: swallows a refused playback (autoplay policy, missing file)", async () => {
  captureAudio(() => Promise.reject(new Error("NotAllowedError")));
  playSound("sound/nope.mp3"); // throwing here would fail the test outright
  // The rejection is handled, not left dangling as an unhandled rejection -
  // node --test fails the run if one escapes, so reaching the next tick
  // cleanly is the assertion.
  await new Promise((resolve) => setImmediate(resolve));
});
