import { test, after } from "node:test";
import { equal, ok } from "node:assert/strict";

import { listenForPresses, playSound, preloadSounds } from "../sound.js";
import { mockFetch } from "./test-utils.js";

// listenForPresses, which the app calls as the page opens (app.ts), so the
// press that opens a board has already let its sounds start. A file of its
// own: sound.ts keeps one AudioContext per page, and sound.test.ts's first
// test has made it before any of its tests could press. These run in
// order, each carrying on from the last.

/** Every sound started, by the file it was decoded from. */
const started: string[] = [];

// jsdom has no Web Audio. This one stays suspended throughout, the way
// Safari's does until a press resumes it.
class FakeAudioContext {
  static made: FakeAudioContext[] = [];
  destination = {};
  state = "suspended";
  resumes = 0;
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
      start: () => void started.push(source.buffer!.decodedFrom),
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

test("listenForPresses: listening alone makes no AudioContext", () => {
  listenForPresses();
  equal(FakeAudioContext.made.length, 0);
});

test("listenForPresses: a press makes the AudioContext then and there, and resumes it - Safari only lets audio start inside a press", () => {
  window.dispatchEvent(new Event("pointerdown"));
  equal(FakeAudioContext.made.length, 1);
  equal(FakeAudioContext.made[0]!.resumes, 1);
});

test("listenForPresses: after that press, a board's first sound plays though the context hasn't said it's running", async () => {
  await preloadSounds(["sound/opening.mp3"]);
  ok(playSound("sound/opening.mp3"));
  equal(FakeAudioContext.made.length, 1); // the press's context, not another
  equal(FakeAudioContext.made[0]!.state, "suspended");
  equal(started.join(), "HeroAcademySteam/data/sound/opening.mp3");
});

test("listenForPresses: listening again adds nothing - every kind of press resumes the context once", () => {
  listenForPresses();
  listenForPresses();
  const context = FakeAudioContext.made[0]!;
  const before = context.resumes;
  for (const type of [
    "pointerdown",
    "pointerup",
    "touchend",
    "click",
    "keydown",
  ]) {
    window.dispatchEvent(new Event(type));
  }
  equal(context.resumes - before, 5);
});
