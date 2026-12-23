import { test, after } from "node:test";
import { equal, ok } from "node:assert/strict";

import { playSound, preloadSounds } from "../sound.js";
import { mockFetch } from "./test-utils.js";

// A page whose browser starts audio without waiting for a press - Chrome
// on a site that often plays sound, or Safari set to Allow All Auto-Play.
// A file of its own, for a fresh sound.ts (see sound-presses.test.ts).
// These run in order, each carrying on from the last.

// jsdom has no Web Audio. Each of these is running from the start, and
// keeps the sounds started through it.
class FakeAudioContext {
  static made: FakeAudioContext[] = [];
  destination = {};
  state = "running";
  resumes = 0;
  started: string[] = [];
  constructor() {
    FakeAudioContext.made.push(this);
  }
  resume(): Promise<void> {
    this.resumes++;
    return Promise.resolve();
  }
  async decodeAudioData(bytes: ArrayBuffer): Promise<{ decodedFrom: string }> {
    return { decodedFrom: new TextDecoder().decode(bytes) };
  }
  createGain() {
    return { gain: { value: 1 }, connect: (node: unknown) => node };
  }
  createBufferSource() {
    const source = {
      buffer: null as { decodedFrom: string } | null,
      playbackRate: { value: 1 },
      loop: false,
      connect: (node: unknown) => node,
      start: () => void this.started.push(source.buffer!.decodedFrom),
    };
    return source;
  }
}
Object.defineProperty(globalThis, "AudioContext", {
  configurable: true,
  writable: true,
  value: FakeAudioContext,
});

// Every sound is served as its own url, which the fake "decodes" it to.
const restoreFetch = mockFetch((url) => url);
after(() => restoreFetch());

test("audio allowed without a press: sounds play before any press, through the context made as they load", async () => {
  await preloadSounds(["sound/theme.mp3"]);
  ok(playSound("sound/theme.mp3"));
  equal(FakeAudioContext.made.length, 1);
  equal(
    FakeAudioContext.made[0]!.started.join(),
    "HeroAcademySteam/data/sound/theme.mp3",
  );
});

test("audio allowed without a press: the first press keeps that context, already playing, and resumes it", () => {
  const context = FakeAudioContext.made[0]!;
  const resumedBefore = context.resumes;
  window.dispatchEvent(new Event("pointerdown"));
  equal(FakeAudioContext.made.length, 1);
  equal(context.resumes - resumedBefore, 1);
});
