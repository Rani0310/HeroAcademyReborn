import { test, after } from "node:test";
import { equal, ok } from "node:assert/strict";

import { playSound, preloadSounds } from "../sound.js";
import { mockFetch } from "./test-utils.js";

// A page opened straight onto a board - reloaded on one, or a link to one.
// No press comes before its sounds load, so the AudioContext they decode on
// is made outside a press, and Safari won't ever start that one, however
// much the page is pressed after. A file of its own, for a fresh sound.ts
// (see sound-presses.test.ts). These run in order, each carrying on from
// the last.

// jsdom has no Web Audio. Each of these stays suspended, the way Safari's
// does until a press starts it, and keeps the sounds started through it.
class FakeAudioContext {
  static made: FakeAudioContext[] = [];
  destination = {};
  state = "suspended";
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

test("opened onto a board: its sounds decode before any press, on a context made then, and nothing plays", async () => {
  await preloadSounds(["sound/select.mp3"]);
  equal(FakeAudioContext.made.length, 1);
  equal(playSound("sound/select.mp3"), null);
  equal(FakeAudioContext.made[0]!.started.length, 0);
});

test("opened onto a board: the first press makes another context, inside the press, and starts that one - Safari won't start one made outside a press", () => {
  const early = FakeAudioContext.made[0]!;
  const resumedBefore = early.resumes;
  window.dispatchEvent(new Event("pointerdown"));
  equal(FakeAudioContext.made.length, 2);
  equal(FakeAudioContext.made[1]!.resumes, 1);
  equal(early.resumes, resumedBefore); // the press leaves it be
});

test("opened onto a board: sounds decoded before the press play through the press's context", () => {
  const [early, pressed] = FakeAudioContext.made;
  ok(playSound("sound/select.mp3"));
  equal(pressed!.started.join(), "HeroAcademySteam/data/sound/select.mp3");
  equal(early!.started.length, 0);
});

test("opened onto a board: a later press only resumes the press's context, even when it has stopped running - it's never replaced", () => {
  const pressed = FakeAudioContext.made[1]!;
  pressed.state = "suspended"; // as if interrupted
  const resumedBefore = pressed.resumes;
  window.dispatchEvent(new Event("pointerdown"));
  equal(FakeAudioContext.made.length, 2);
  equal(pressed.resumes - resumedBefore, 1);
});
