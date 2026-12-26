// Plays a challenge the way the app does - bootstrap.ts's startGame with
// the real GameController, in a board screen built from index.html's own
// #board-template (board-screen.ts) - on the real game data, read straight
// off disk, on a clock the test steps by hand. It records what the player
// would see and hear: the clip each unit shows (GameController's
// BoardObserver), every sound started, the numbers and names that float
// up, the script's notes, the log.
//
// This folder is its own suite (package.json's test:challenges), outside
// the coverage gate: loading GameController would put game-controller.ts
// and render.ts under it. For the same reason no *.test.ts may import
// from here.

import { mock } from "node:test";
import {
  closeSync,
  openSync,
  readFileSync,
  readSync,
  readdirSync,
  statSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { Unit } from "@heroacademy/rules";
import { maxHpOf } from "@heroacademy/rules";
import { clearStorage, mockFetch, mockImages } from "../test/test-utils.js";
import { contextFor } from "../test/test-setup.js";
import { startGame } from "../bootstrap.js";
import type { RunningGame } from "../bootstrap.js";
import { createBoardScreen } from "../board-screen.js";
import { GameController } from "../game-controller.js";
import type { BoardObserver } from "../game-controller.js";
import { Renderer } from "../render.js";
import type { RenderState } from "../render.js";
import { DomUI } from "../dom-ui.js";
import { clipDuration } from "../puppet-loader.js";
import type { AnimatedPuppet, AnimName } from "../puppet-loader.js";
import { parseSoundSets } from "../sound.js";
import type { SoundSet } from "../sound.js";
import type { Route } from "../routes.js";

/** The repo root, which every URL the client asks for is relative to (dist/challenge-tests/ is three below it). */
const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
/** sound.ts's and puppet-loader.ts's ASSET_ROOT: sounds are recorded relative to it, as their tags name them. */
const DATA_ROOT = "HeroAcademySteam/data/";
/** One frame of the fake clock - a 60Hz display. */
const FRAME_MS = 16;
/** How long the board has to stay still to count as settled after an action. */
const SETTLE_QUIET_MS = 1000;
/** How long an action gets to settle before the test gives up on it. */
const SETTLE_LIMIT_MS = 15000;
/** How long after the win the end card gets to come up (bootstrap.ts shows it 2.5s after the celebration starts). */
const END_CARD_LIMIT_MS = 5000;

// --- The game data, off disk ---------------------------------------------

/** Each directory's entries, read once. */
const listings = new Map<string, Set<string>>();

function entriesOf(dir: string): Set<string> {
  let names = listings.get(dir);
  if (!names) {
    try {
      names = new Set(readdirSync(dir));
    } catch {
      names = new Set();
    }
    listings.set(dir, names);
  }
  return names;
}

/**
 * Where `rel` is on disk, or null if it isn't. Matched name by name against
 * the directory listings rather than opened directly: macOS opens a path
 * whose case is wrong, Linux (CI, and every real server) doesn't, so a
 * wrong-case match is served but noted in `caseOnly`.
 */
function findFile(rel: string, caseOnly: string[]): string | null {
  let dir = REPO_ROOT;
  let exact = true;
  for (const name of rel.split("/")) {
    const names = entriesOf(dir);
    let found: string | undefined = names.has(name) ? name : undefined;
    if (!found) {
      found = [...names].find((n) => n.toLowerCase() === name.toLowerCase());
      exact = false;
    }
    if (!found) return null;
    dir = `${dir}${dir.endsWith("/") ? "" : "/"}${found}`;
  }
  try {
    if (!statSync(dir).isFile()) return null;
  } catch {
    return null;
  }
  if (!exact) caseOnly.push(rel);
  return dir;
}

/** A PNG's size, from its IHDR chunk (big-endian width and height at bytes 16 and 20). */
function pngSize(file: string): { w: number; h: number } {
  const header = new Uint8Array(24);
  const fd = openSync(file, "r");
  try {
    readSync(fd, header, 0, 24, 0);
  } finally {
    closeSync(fd);
  }
  const view = new DataView(header.buffer);
  return { w: view.getUint32(16), h: view.getUint32(20) };
}

/** A JPEG's size, from its frame header: walks its segments to the first SOF marker, big-endian height then width after the segment's length and precision. */
function jpegSize(file: string): { w: number; h: number } {
  const bytes = readFileSync(file);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 2; // past the start-of-image marker
  for (;;) {
    const marker = view.getUint8(at + 1);
    const isFrame =
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;
    if (isFrame) {
      return { w: view.getUint16(at + 7), h: view.getUint16(at + 5) };
    }
    at += 2 + view.getUint16(at + 2);
  }
}

/**
 * Asks serve.py itself, so there's no second copy of its rules to drift:
 * `manifest` for the /api/textures answer, `disallowed` for which of
 * `paths` it would refuse to serve. -B keeps it from writing a
 * __pycache__ into the repo.
 */
function askServe(
  what: "manifest" | "disallowed",
  paths: string[] = [],
): unknown {
  const script = [
    "import json, sys",
    "sys.path.insert(0, sys.argv[1])",
    "import serve",
    "paths = json.load(sys.stdin)",
    "print(json.dumps(serve.texture_manifest() if sys.argv[2] == 'manifest'",
    "    else [p for p in paths if not serve.is_allowed(p)]))",
  ].join("\n");
  const run = spawnSync("python3", ["-B", "-c", script, REPO_ROOT, what], {
    input: JSON.stringify(paths),
    encoding: "utf8",
  });
  if (run.error || run.status !== 0) {
    throw new Error(
      `serve.py ${what}: ${run.error?.message ?? ""} ${run.stderr}`.trim(),
    );
  }
  return JSON.parse(run.stdout);
}

let textureManifest: string | undefined;
/** serve.py's paths already asked about, and its answer. */
const allowed = new Map<string, boolean>();

/**
 * By board, what was wrong with its sounds the first time it opened in
 * this run: the files missing, and sound.ts's warnings about them.
 * sound.ts fetches a file once per page, however many boards want it, so
 * a board opened again never asks for it again - but it's no less
 * missing, and later openings report it too.
 */
const soundGaps = new Map<string, string[]>();

/** Which of a board's problems are about its sounds' files - see soundGaps. */
function isSoundGap(problem: string): boolean {
  return (
    /^missing: .*\.mp3$/.test(problem) ||
    /^serve\.py wouldn't serve it: .*\.mp3$/.test(problem) ||
    problem.startsWith('console.warn: Sound "')
  );
}

/** SoundSets.xml's sets, the same file sound.ts plays from - for which files a tag naming a set can play. */
let soundSets: Map<string, SoundSet> | undefined;

function soundSetsFromDisk(): Map<string, SoundSet> {
  soundSets ??= parseSoundSets(
    new DOMParser().parseFromString(
      readFileSync(`${REPO_ROOT}${DATA_ROOT}sound/SoundSets.xml`, "utf8"),
      "application/xml",
    ).documentElement,
  );
  return soundSets;
}

// --- Sound ---------------------------------------------------------------

/** One sound started. */
export interface SoundStart {
  /** Relative to the data folder, as a PlaySound tag names it ("sound/Foo.mp3"). */
  file: string;
  /** Which GameController.render() call it started in (0 = before the first). */
  render: number;
  /** The fake clock when it started. */
  atMs: number;
  loop: boolean;
  stopped: boolean;
  /**
   * Started when nothing was asking for it: neither the board drawing a
   * frame nor the player doing something - so it had to load first, and
   * plays out of step with what it goes with.
   */
  late: boolean;
}

/** The board being played's sounds - sound.ts keeps its one AudioContext for the whole run, so this is swapped per board rather than per context. */
let soundLog: SoundStart[] = [];
let renderCount = 0;
/** How deep in a render() or a player's action the board is - see SoundStart.late. */
let callDepth = 0;
const clock = { now: 1000 };

/** Runs `act` as the player (or the frame loop) asking the board for something - see SoundStart.late. */
function asked<T>(act: () => T): T {
  callDepth++;
  try {
    return act();
  } finally {
    callDepth--;
  }
}

// jsdom has no Web Audio. This "decodes" a file to the address it was
// served from (the fetch below answers a .mp3 with its own path, the same
// trick bootstrap.test.ts uses) and notes each source started.
class FakeAudioContext {
  destination = {};
  state = "running";
  currentTime = 0;
  async resume(): Promise<void> {}
  async decodeAudioData(bytes: ArrayBuffer): Promise<{ from: string }> {
    return { from: new TextDecoder().decode(bytes) };
  }
  createGain() {
    const gain = {
      value: 1,
      setValueAtTime: (value: number) => (gain.value = value),
      linearRampToValueAtTime: () => {},
      cancelScheduledValues: () => {},
    };
    return { gain, connect: (node: unknown) => node };
  }
  createBufferSource() {
    let started: SoundStart | null = null;
    const source = {
      buffer: null as { from: string } | null,
      playbackRate: { value: 1 },
      loop: false,
      connect: (node: unknown) => node,
      start: () => {
        started = {
          file: source.buffer!.from.slice(DATA_ROOT.length),
          render: renderCount,
          atMs: clock.now,
          loop: source.loop,
          stopped: false,
          late: callDepth === 0,
        };
        soundLog.push(started);
      },
      stop: () => {
        if (started) started.stopped = true;
      },
    };
    return source;
  }
}
Object.defineProperty(globalThis, "AudioContext", {
  configurable: true,
  writable: true,
  value: FakeAudioContext,
});

// --- The board -------------------------------------------------------------

/** index.html's #board-template, parsed once. */
let boardTemplate: HTMLTemplateElement | undefined;

function templateFromIndexHtml(): HTMLTemplateElement {
  if (!boardTemplate) {
    const page = new DOMParser().parseFromString(
      readFileSync(`${REPO_ROOT}index.html`, "utf8"),
      "text/html",
    );
    const template = page.getElementById("board-template");
    if (!template) throw new Error("index.html has no #board-template");
    boardTemplate = document.importNode(template, true) as HTMLTemplateElement;
  }
  return boardTemplate;
}

/** A stretch of one clip on one unit, as the observer saw it. */
interface ClipRun {
  name: AnimName;
  /** Undefined for a rest loop. */
  startMs?: number;
  puppet: AnimatedPuppet;
  /** For a one-shot: how far into it each render() that drew it was. */
  samples: { render: number; localT: number }[];
}

/** The clips a unit rests in between actions - anything else is it doing something. */
function isRestClip(name: AnimName): boolean {
  return (
    name === "Idle" ||
    name === "IdleFull" ||
    name === "IdleWeak" ||
    name === "IdleActive" ||
    name === "KnockedOutIdle" ||
    name === "Cheer" ||
    name.startsWith("Defeated")
  );
}

/** A unit as the player sees it. */
export interface UnitView {
  unit: string;
  hp: number;
  maxHp: number;
  knockedOut: boolean;
  /** The clip it's showing. */
  clip: AnimName | undefined;
}

/** The script's note, as shown. */
export interface NoteView {
  text: string;
  /** vAlign="Top" - otherwise centred. */
  top: boolean;
  tappable: boolean;
  /** The bubble art's class ("bubble-TutorialBubble02"), or "" for the default. */
  bubble: string;
}

/** The hint arrow, as drawn. */
export type ArrowView = Pick<
  NonNullable<RenderState["arrow"]>,
  "target" | "orientation"
>;

/** What one thing the player did did, once the board has settled. */
export interface Step {
  /** Before, after. */
  ap: [number, number];
  koCount: [number, number];
  gameOver: "victory" | "defeat" | null;
  /** The units that changed, by label: HP before and after, knocked out, moved from and to. */
  units: Record<
    string,
    {
      hp?: [number, number];
      knockedOut?: boolean;
      at?: [string, string];
      removed?: true;
    }
  >;
  /** By label, the clips each unit started, in order - only units that showed something new. */
  clips: Record<string, AnimName[]>;
  /** The files started, in order. */
  sounds: string[];
  /** The damage and heal numbers, as each floated up: "-250 over knight@2,1". */
  flyouts: string[];
  /** Big attacks' names, as each came up over its attacker. */
  banners: string[];
  /** The note up once it settled. */
  note: NoteView | null;
  /** The arrow drawn once it settled. */
  arrow: ArrowView | null;
}

/** An onGameOver call, with the clip each unit (by label) showed in the frame that made it. */
export interface GameOverSeen {
  outcome: "victory" | "defeat" | null;
  clips: Record<string, AnimName | undefined>;
}

/** One button on the end-of-challenge card. */
export interface EndChoice {
  label: string;
  size: "large" | "small";
}

export interface Board {
  game: GameController;
  ui: DomUI;
  /** Where the end card's buttons sent the board: "leave", or the route it was replaced with. */
  exits: (Route | "leave")[];
  /** What GameController told the ending's interface, in order - and what each unit showed in the frame it came from. */
  gameOvers: GameOverSeen[];
  /** `type@x,y`, where the unit started (or was deployed). */
  label(unit: Unit): string;
  units(): UnitView[];
  /** The note on screen, or null. */
  note(): NoteView | null;
  /** The hint arrow the board last drew, or null. */
  arrow(): ArrowView | null;
  /** Whether the action-point wheel last showed its undo arrow - only while there's something it can take back. */
  wheelCanUndo(): boolean;
  /** Sounds started since the board opened, oldest first. */
  sounds(): SoundStart[];
  /** ui.log lines since the board opened - a developer's play-by-play, not something the player sees, so no Step carries them. */
  log: string[];
  /** Steps the clock `ms` forward, a frame at a time. */
  run(ms: number): Promise<void>;
  /** Taps the note, the way the player dismisses a tappable one. */
  tapNote(): Promise<Step>;
  /**
   * Does what `action` says with the taps a player would use, then runs
   * the board until it settles. Throws if the game doesn't offer it.
   * - `"knight@4,1 attacks knight@2,1"`, `"... heals ..."`, `"... swaps with ..."`
   * - `"knight@4,1 moves to 3,1"`
   * - `"weapon on knight@5,1"` (equip), `"inferno at 4,2"` (cast or deploy)
   */
  act(action: string): Promise<Step>;
  /** Taps the action-point wheel (undo one), or holds it (reset the turn). */
  wheel(hold?: boolean): Promise<Step>;
  /** Runs the clock until the end-of-challenge card is up, and says what's on it. */
  endCard(): Promise<EndChoice[]>;
  /** Presses the end card's `label` button; returns the sounds it started. */
  pressEndChoice(label: string): Promise<string[]>;
  /** Takes the board down, the way leaving its screen does. */
  stop(): void;
  /** Everything wrong with how the board loaded and played so far - see withBoard. */
  problems(): string[];
}

/** Lets pending promise callbacks and setImmediate turns run - loads resolve over several. */
async function settleMicrotasks(): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await new Promise<void>((resolve) => setImmediate(() => resolve()));
  }
}

/**
 * Opens `puzzleId`'s board, runs `play` on it, then checks it's healthy
 * against `knownGaps` - real gaps in the data, listed exactly, so fixing one
 * fails the test until it's taken off the list. Healthy means:
 * - every file the board asked for is there, in that exact case, and
 *   serve.py would serve it;
 * - nothing warned or errored;
 * - every clip a unit showed exists in its puppet;
 * - every PlaySound tag a clip got to played, in the frame it got there,
 *   and none sits past its clip's end where it can never play;
 * - no sound started late (it wasn't preloaded);
 * - every HP is one the original could show.
 */
export async function withBoard(
  puzzleId: string,
  play: (board: Board) => Promise<void>,
  knownGaps: string[] = [],
): Promise<void> {
  const { board, close } = await openBoard(puzzleId);
  try {
    await play(board);
    const problems = board.problems();
    const unexpected = problems.filter((p) => !knownGaps.includes(p));
    const fixed = knownGaps.filter((p) => !problems.includes(p));
    if (unexpected.length || fixed.length) {
      throw new Error(
        [
          ...unexpected.map((p) => `problem: ${p}`),
          ...fixed.map((p) => `known gap no longer happens: ${p}`),
        ].join("\n"),
      );
    }
  } finally {
    close();
  }
}

async function openBoard(
  puzzleId: string,
): Promise<{ board: Board; close: () => void }> {
  clearStorage();
  document.body.replaceChildren();
  soundLog = [];
  renderCount = 0;

  // --- What the board asks the server and the page for
  const requested = new Set<string>();
  const misses: string[] = [];
  const caseOnly: string[] = [];
  const restoreFetch = mockFetch((url) => {
    const rel = decodeURIComponent(url.replace(/^\.?\//, ""));
    if (rel === "api/textures") {
      textureManifest ??= JSON.stringify(askServe("manifest"));
      return textureManifest;
    }
    requested.add(rel);
    const file = findFile(rel, caseOnly);
    if (!file) {
      misses.push(rel);
      return { status: 404 };
    }
    // The fake AudioContext decodes a sound to the address it came from.
    if (rel.endsWith(".mp3")) return rel;
    const bytes = readFileSync(file).slice();
    return { body: new TextDecoder().decode(bytes), bytes };
  });
  const restoreImages = mockImages((url) => {
    const rel = decodeURIComponent(url.replace(/^\.?\//, ""));
    requested.add(rel);
    const file = findFile(rel, caseOnly);
    if (!file) {
      misses.push(rel);
      return undefined;
    }
    const lower = rel.toLowerCase();
    if (lower.endsWith(".jpg")) return jpegSize(file);
    if (!lower.endsWith(".png")) {
      misses.push(`${rel} (not a PNG or JPEG, so its size isn't read)`);
      return undefined;
    }
    return pngSize(file);
  });

  // Stand-ins go in with patch() rather than node:test's mock.method, which
  // keeps every call's arguments - every frame's whole RenderState, here.
  const restores: (() => void)[] = [];
  const patch = <T extends object, K extends keyof T>(
    target: T,
    key: K,
    value: T[K],
  ) => {
    const own = Object.getOwnPropertyDescriptor(target, key);
    Object.defineProperty(target, key, {
      configurable: true,
      writable: true,
      value,
    });
    restores.push(() => {
      if (own) Object.defineProperty(target, key, own);
      else delete target[key];
    });
  };

  // --- The clock: performance.now(), frames and timeouts all step together
  clock.now = 1000;
  patch(performance, "now", () => clock.now);
  // Chance picks the same way every run: a sound set's variant and its
  // volume and pitch (sound.ts), and - since GameController keeps hold of
  // Math.random when it's built, below - a loser's Defeated variant.
  patch(Math, "random", () => 0);
  mock.timers.enable({ apis: ["setTimeout"] });
  let frames: { id: number; callback: (now: number) => void }[] = [];
  let nextFrameId = 0;
  patch(
    globalThis,
    "requestAnimationFrame",
    (callback: FrameRequestCallback) => {
      frames.push({ id: ++nextFrameId, callback });
      return nextFrameId;
    },
  );
  patch(globalThis, "cancelAnimationFrame", (id: number) => {
    frames = frames.filter((f) => f.id !== id);
  });

  // --- What the player sees and hears
  const warnings: string[] = [];
  const say = (args: unknown[]) =>
    args.map((a) => (a instanceof Error ? a.message : String(a))).join(" ");
  patch(console, "warn", (...args: unknown[]) => {
    warnings.push(`console.warn: ${say(args)}`);
  });
  patch(console, "error", (...args: unknown[]) => {
    warnings.push(`console.error: ${say(args)}`);
  });
  const log: string[] = [];
  patch(DomUI.prototype, "log", (message: string) => {
    log.push(message);
  });
  /** The fake clock at each render() - for when a sound set was last allowed to play. */
  const renderTimes: number[] = [];
  /** Set by an onGameOver call, for the render() it came from to finish (see GameOverSeen). */
  let announced: (() => void) | null = null;
  const render = GameController.prototype.render;
  patch(
    GameController.prototype,
    "render",
    function (this: GameController, nowMs: number) {
      renderTimes[++renderCount] = clock.now;
      asked(() => render.call(this, nowMs));
      announced?.();
      announced = null;
    },
  );
  // Where a number or name drawn at a tile floats: filled in once the
  // board's units are known (nothing floats up while it loads).
  let labelAt = (x: number, y: number) => `${x},${y}`;
  const appeared = { flyouts: [] as string[], banners: [] as string[] };
  let showing = { flyouts: new Map<string, number>(), banners: new Map() };
  let lastDrawn: RenderState | null = null;
  const draw = Renderer.prototype.draw;
  patch(
    Renderer.prototype,
    "draw",
    function (this: Renderer, state: RenderState) {
      lastDrawn = state;
      showing = {
        flyouts: noteAppearances(
          state.flyouts.map((f) => `${f.text} over ${labelAt(f.x, f.y)}`),
          showing.flyouts,
          appeared.flyouts,
        ),
        banners: noteAppearances(
          state.banners.map((b) =>
            b.over ? `${b.text} over ${labelAt(b.over.x, b.over.y)}` : b.text,
          ),
          showing.banners,
          appeared.banners,
        ),
      };
      draw.call(this, state);
    },
  );
  const clips = new Map<number, ClipRun[]>();
  const seenUnits = new Map<number, Unit>();
  const observer: BoardObserver = {
    unitClip(unit, clip, _animMs, puppet) {
      seenUnits.set(unit.id, unit);
      let runs = clips.get(unit.id);
      if (!runs) clips.set(unit.id, (runs = []));
      let run = runs.at(-1);
      if (
        !run ||
        run.name !== clip.name ||
        run.startMs !== clip.startMs ||
        run.puppet !== puppet
      ) {
        run = { name: clip.name, startMs: clip.startMs, puppet, samples: [] };
        runs.push(run);
      }
      if (run.startMs !== undefined) {
        run.samples.push({ render: renderCount, localT: clip.localT });
      }
    },
  };

  // --- The board itself, built the way the app builds it
  const exits: (Route | "leave")[] = [];
  let running: RunningGame | undefined;
  const screen = await createBoardScreen(
    templateFromIndexHtml(),
    { puzzleId },
    {
      leave: () => exits.push("leave"),
      replaceWith: (route) => exits.push(route),
    },
    async (options) =>
      (running = await startGame(GameController, { ...options, observer })),
  );
  document.body.append(screen.element);
  let stopped = false;
  const stop = () => {
    if (!stopped) screen.dispose?.();
    stopped = true;
  };
  const close = () => {
    stop();
    mock.timers.reset();
    for (const restore of restores.reverse()) restore();
    restoreFetch();
    restoreImages();
  };
  if (!running) {
    close();
    throw new Error(`${puzzleId} didn't load:\n${warnings.join("\n")}`);
  }
  const { game, ui } = running;
  const canvas = screen.element.querySelector("canvas")!;
  const gameOvers: GameOverSeen[] = [];
  const announce = game.onGameOver;
  game.onGameOver = (outcome) => {
    // Called at the top of a frame, before its units are drawn - so what
    // they show is read once that frame is done.
    announced = () =>
      gameOvers.push({
        outcome,
        clips: Object.fromEntries(
          game.game.units.map((u) => [label(u), clips.get(u.id)?.at(-1)?.name]),
        ),
      });
    announce?.(outcome);
  };

  // --- Naming units
  const labels = new Map<number, string>();
  const labelNewUnits = () => {
    for (const u of game.game.units) {
      if (!labels.has(u.id)) labels.set(u.id, `${u.typeName}@${u.x},${u.y}`);
    }
  };
  labelNewUnits();
  const label = (unit: Unit) =>
    labels.get(unit.id) ?? `${unit.typeName}#${unit.id}`;
  const labelOfId = (id: number) => {
    const unit = seenUnits.get(id);
    return labels.get(id) ?? (unit ? label(unit) : `#${id}`);
  };
  labelAt = (x, y) => {
    const here = game.game.units.filter((u) => u.x === x && u.y === y);
    // A unit that dies rather than being knocked out (a phantom) has left
    // the rules state before its number comes up: it's still fading out
    // where it stood.
    const gone = [...seenUnits.values()].filter(
      (u) =>
        u.x === x &&
        u.y === y &&
        !game.game.units.some((live) => live.id === u.id),
    );
    const unit = here.find((u) => !u.knockedOut) ?? here[0] ?? gone[0];
    return unit ? label(unit) : `${x},${y}`;
  };
  const unitNamed = (name: string): Unit => {
    const unit = game.game.units.find((u) => label(u) === name);
    if (!unit) {
      throw new Error(
        `no ${name} on the board (there's ${game.game.units.map(label).join(", ")})`,
      );
    }
    return unit;
  };
  const tileOf = (at: { x: number; y: number }) => `${at.x},${at.y}`;
  const parseTile = (text: string) => {
    const [x, y] = text.split(",").map(Number);
    return { x, y };
  };

  // --- Time passing
  const frame = async () => {
    clock.now += FRAME_MS;
    mock.timers.tick(FRAME_MS);
    const due = frames;
    frames = [];
    for (const f of due) f.callback(clock.now);
    // The stub context records every call; nothing reads a whole run's.
    contextFor.get(canvas)?.calls.splice(0);
    await settleMicrotasks();
  };
  /** Nothing moving: every unit resting, nothing in the air, and a finished game's ending under way. */
  const still = () => {
    const s = lastDrawn as RenderState | null;
    if (!s) return false;
    if (
      s.flyouts.length ||
      s.banners.length ||
      s.projectiles.length ||
      s.castEffects.length ||
      s.chainBolts.length ||
      s.effectFlashes.length ||
      s.smokePuffs.length ||
      s.tileFlights.length ||
      s.handDrag ||
      // Drawn at nothing once it has faded, for good after the first undo.
      (s.resetFlash && s.resetFlash.opacity > 0)
    ) {
      return false;
    }
    if (game.game.gameOver && !gameOvers.length) return false;
    return s.units.every((u) => {
      const run = clips.get(u.id)?.at(-1);
      return !run || isRestClip(run.name);
    });
  };
  const settle = async () => {
    let stillMs = 0;
    for (let t = 0; stillMs < SETTLE_QUIET_MS; t += FRAME_MS) {
      if (t >= SETTLE_LIMIT_MS) {
        throw new Error(
          `the board was still moving after ${SETTLE_LIMIT_MS / 1000}s`,
        );
      }
      await frame();
      stillMs = still() ? stillMs + FRAME_MS : 0;
    }
  };

  // --- The player's taps
  /** Picks `unit` up, the way a player would: a tap on it, after putting down a unit the tap would otherwise act on. */
  const select = (unit: Unit) => {
    const selected = game.selectedUnit;
    if (selected?.id === unit.id) return;
    if (selected) {
      const here = tileOf(unit);
      const tapWouldAct =
        game.attackTargets.some((t) => tileOf(t) === here) ||
        game.healTargets.some((t) => tileOf(t) === here) ||
        game.allyAbilityTargets.some((t) => t.id === unit.id);
      if (tapWouldAct) game.handleTileClick(selected.x, selected.y);
    }
    game.handleTileClick(unit.x, unit.y);
    if (game.selectedUnit?.id !== unit.id) {
      throw new Error(`tapping ${label(unit)} didn't pick it up`);
    }
  };
  /** Taps the dock slot holding `item`, readying it. */
  const ready = (item: string) => {
    const slot = game.rack.indexOf(item);
    if (slot < 0) {
      throw new Error(`no ${item} on the dock (${game.rack.join(", ")})`);
    }
    game.beginHandDrag(slot, 0, 0);
    game.endHandDrag(0, 0, false);
  };
  const perform = (action: string) => {
    let at: { x: number; y: number };
    const unitAction =
      /^(\S+@\S+) (attacks|heals|swaps with|moves to) (\S+)$/.exec(action);
    const itemAction = /^([^\s@]+) (on|at) (\S+)$/.exec(action);
    if (unitAction) {
      const [, who, verb, target] = unitAction;
      select(unitNamed(who));
      if (verb === "moves to") {
        at = parseTile(target);
        if (!game.moveRange.has(target)) {
          throw new Error(`${action}: can't go there`);
        }
      } else {
        const targetUnit = unitNamed(target);
        const offered =
          verb === "attacks"
            ? game.attackTargets
            : verb === "heals"
              ? game.healTargets
              : game.allyAbilityTargets;
        if (!offered.some((u) => u.id === targetUnit.id)) {
          throw new Error(`${action}: not offered`);
        }
        at = targetUnit;
      }
    } else if (itemAction) {
      const [, item, verb, target] = itemAction;
      ready(item);
      at = verb === "on" ? unitNamed(target) : parseTile(target);
      if (!game.deployTargets.has(tileOf(at))) {
        throw new Error(`${action}: can't be played there`);
      }
    } else {
      throw new Error(`don't know how to "${action}"`);
    }
    const before = game.history.length;
    game.handleTileClick(at.x, at.y);
    if (game.history.length !== before + 1) {
      throw new Error(`${action}: nothing happened`);
    }
  };

  /** Does `todo`, lets the board settle, and says what changed. */
  const record = async (todo: () => void): Promise<Step> => {
    const before = new Map(
      game.game.units.map((u) => [
        u.id,
        { hp: u.hp, knockedOut: u.knockedOut, at: tileOf(u) },
      ]),
    );
    const ap = game.game.ap;
    const koCount = game.game.koCount;
    const from = {
      sounds: soundLog.length,
      flyouts: appeared.flyouts.length,
      banners: appeared.banners.length,
      runs: new Map([...clips].map(([id, runs]) => [id, runs.length])),
    };
    asked(todo);
    await settleMicrotasks();
    await settle();
    labelNewUnits();

    const units: Step["units"] = {};
    for (const u of game.game.units) {
      const was = before.get(u.id);
      const change: Step["units"][string] = {};
      if (!was) {
        change.at = ["", tileOf(u)];
      } else {
        if (was.hp !== u.hp) change.hp = [was.hp, u.hp];
        if (was.knockedOut !== u.knockedOut) change.knockedOut = u.knockedOut;
        if (was.at !== tileOf(u)) change.at = [was.at, tileOf(u)];
      }
      if (Object.keys(change).length) units[label(u)] = change;
    }
    for (const id of before.keys()) {
      if (!game.game.units.some((u) => u.id === id)) {
        units[labelOfId(id)] = { removed: true };
      }
    }
    const shown: Step["clips"] = {};
    for (const [id, runs] of clips) {
      const started = runs.slice(from.runs.get(id) ?? 0);
      if (started.length) shown[labelOfId(id)] = started.map((r) => r.name);
    }
    return {
      ap: [ap, game.game.ap],
      koCount: [koCount, game.game.koCount],
      gameOver: game.game.gameOver,
      units,
      clips: shown,
      sounds: soundLog.slice(from.sounds).map((s) => s.file),
      flyouts: appeared.flyouts.slice(from.flyouts),
      banners: appeared.banners.slice(from.banners),
      note: board.note(),
      arrow: board.arrow(),
    };
  };

  const board: Board = {
    game,
    ui,
    exits,
    gameOvers,
    label,
    units: () =>
      game.game.units.map((u) => ({
        unit: label(u),
        hp: u.hp,
        maxHp: maxHpOf(u),
        knockedOut: u.knockedOut,
        clip: clips.get(u.id)?.at(-1)?.name,
      })),
    note: () =>
      ui.overlay.classList.contains("visible")
        ? {
            text: ui.dialogText.textContent ?? "",
            top: ui.overlay.classList.contains("top"),
            tappable: ui.overlay.classList.contains("tappable"),
            bubble: ui.dialogBox.className,
          }
        : null,
    arrow: () => {
      const arrow = (lastDrawn as RenderState | null)?.arrow;
      return arrow
        ? { target: arrow.target, orientation: arrow.orientation }
        : null;
    },
    wheelCanUndo: () =>
      (lastDrawn as RenderState | null)?.apWheel?.arrowVisible ?? false,
    sounds: () => soundLog,
    log,
    async run(ms) {
      for (let t = 0; t < ms; t += FRAME_MS) await frame();
    },
    tapNote: () => record(() => ui.overlay.click()),
    act: (action) => record(() => perform(action)),
    wheel: (hold = false) => record(() => game.activateApWheel(hold)),
    async endCard() {
      for (let t = 0; !ui.endingChoices.classList.contains("visible");) {
        if (t >= END_CARD_LIMIT_MS) {
          throw new Error(
            `no end card ${END_CARD_LIMIT_MS / 1000}s after the ending`,
          );
        }
        await frame();
        t += FRAME_MS;
      }
      return [...ui.endingChoices.querySelectorAll("button")].map((b) => ({
        label: b.textContent ?? "",
        size: b.classList.contains("large") ? "large" : "small",
      }));
    },
    async pressEndChoice(text) {
      const button = [...ui.endingChoices.querySelectorAll("button")].find(
        (b) => b.textContent === text,
      );
      if (!button) throw new Error(`no "${text}" on the end card`);
      const from = soundLog.length;
      asked(() => button.click());
      await frame();
      return soundLog.slice(from).map((s) => s.file);
    },
    stop,
    problems: () => [
      ...new Set([
        ...missesNotProbes(misses, requested),
        ...caseOnly.map(
          (rel) => `only matches on disk in another case: ${rel}`,
        ),
        ...disallowed(requested).map(
          (rel) => `serve.py wouldn't serve it: ${rel}`,
        ),
        ...warnings,
        ...(soundGaps.get(puzzleId) ?? []),
        ...clipProblems(clips, labelOfId),
        ...soundTagProblems(clips, labelOfId, seenUnits, renderTimes),
        ...lateSounds(),
        ...hpProblems(game.game.units, label),
      ]),
    ],
  };
  if (!soundGaps.has(puzzleId)) {
    soundGaps.set(
      puzzleId,
      [
        ...missesNotProbes(misses, requested),
        ...disallowed(requested).map(
          (rel) => `serve.py wouldn't serve it: ${rel}`,
        ),
        ...warnings,
      ].filter(isSoundGap),
    );
  }
  return { board, close };
}

/**
 * Adds to `appeared` every key drawn this frame more times than last frame
 * - a number or name that has just come up - and returns this frame's
 * counts, for the next frame to compare against.
 */
function noteAppearances(
  keys: string[],
  before: Map<string, number>,
  appeared: string[],
): Map<string, number> {
  const now = new Map<string, number>();
  for (const key of keys) now.set(key, (now.get(key) ?? 0) + 1);
  for (const [key, count] of now) {
    for (let i = before.get(key) ?? 0; i < count; i++) appeared.push(key);
  }
  return now;
}

// --- Health checks -----------------------------------------------------------

/**
 * Every file the board asked for and didn't get, less the two the loaders
 * probe for on purpose and do without: an effect's `.EffectGroup` wrapper
 * when the `.Puppet` at the same path is the real thing (puppet-loader.ts's
 * loadEffect), and a font's `-hd.fnt` when there's only the `.fnt`
 * (loadBitmapFont).
 */
function missesNotProbes(misses: string[], requested: Set<string>): string[] {
  const got = (rel: string) => requested.has(rel) && !misses.includes(rel);
  return misses
    .filter(
      (rel) =>
        !(
          (rel.endsWith(".EffectGroup") &&
            got(rel.replace(/\.EffectGroup$/, ".Puppet"))) ||
          (rel.endsWith("-hd.fnt") && got(rel.replace(/-hd\.fnt$/, ".fnt")))
        ),
    )
    .map((rel) => `missing: ${rel}`);
}

/** Which of `requested` serve.py wouldn't serve, asking it only about paths it hasn't been asked about yet. */
function disallowed(requested: Set<string>): string[] {
  const fresh = [...requested].filter((rel) => !allowed.has(rel));
  if (fresh.length) {
    const refused = new Set(askServe("disallowed", fresh) as string[]);
    for (const rel of fresh) allowed.set(rel, !refused.has(rel));
  }
  return [...requested].filter((rel) => !allowed.get(rel));
}

/** A clip shown that its puppet doesn't have - poseAt() would quietly draw Idle instead. */
function clipProblems(
  clips: Map<number, ClipRun[]>,
  labelOfId: (id: number) => string,
): string[] {
  const problems = new Set<string>();
  for (const [id, runs] of clips) {
    for (const run of runs) {
      if (!run.puppet.clips[run.name]) {
        problems.add(
          `${labelOfId(id)} showed ${run.name}, which it has no clip for`,
        );
      }
    }
  }
  return [...problems];
}

/**
 * A PlaySound tag a clip got to that didn't play in the frame it got there
 * - unless it names a set that had just played (its minTimeBetweenPlays,
 * as when one blast hits several units at once) - and a tag that never
 * can, because it sits past the end of a clip that played right through.
 */
function soundTagProblems(
  clips: Map<number, ClipRun[]>,
  labelOfId: (id: number) => string,
  units: Map<number, Unit>,
  renderTimes: number[],
): string[] {
  const sets = soundSetsFromDisk();
  const filesOf = (name: string) =>
    sets.get(name)?.variants.map((v) => v.filename) ?? [name];
  const unclaimed = [...soundLog];
  const problems = new Set<string>();
  for (const [id, runs] of clips) {
    runs.forEach((run, i) => {
      // A rest loop plays no sounds, and Move's walk cycle loops.
      if (run.startMs === undefined || run.name === "Move") return;
      const reached = Math.max(...run.samples.map((s) => s.localT));
      const duration = clipDuration(run.puppet, run.name);
      const playedThrough =
        i < runs.length - 1 && reached >= duration - FRAME_MS / 1000;
      // The same clip carrying on in another puppet (a look swapped
      // mid-clip, as Bloodrage's calming does to a falling warrior): the
      // tags it had already passed were the run before's to play.
      const before = runs[i - 1];
      const carriedOnFrom =
        before?.name === run.name && before.startMs === run.startMs
          ? Math.min(...run.samples.map((s) => s.localT))
          : -Infinity;
      for (const tag of run.puppet.soundTags[run.name] ?? []) {
        if (tag.time < carriedOnFrom) continue;
        const crossing = run.samples.find((s) => s.localT >= tag.time);
        if (!crossing) {
          if (playedThrough) {
            problems.add(
              `${units.get(id)!.typeName}'s ${run.name} ends at ${duration}s, before its ${tag.filename} tag at ${tag.time}s, so that never plays`,
            );
          }
          continue;
        }
        const files = filesOf(tag.filename);
        const claimed = unclaimed.findIndex(
          (s) => s.render === crossing.render && files.includes(s.file),
        );
        if (claimed >= 0) {
          unclaimed.splice(claimed, 1);
          continue;
        }
        const set = sets.get(tag.filename);
        const at = renderTimes[crossing.render];
        const heldOff =
          set &&
          soundLog.some(
            (s) =>
              files.includes(s.file) &&
              s.atMs <= at &&
              at - s.atMs < set.minTimeBetweenPlays * 1000,
          );
        if (!heldOff) {
          problems.add(
            `${labelOfId(id)}'s ${run.name} reached its ${tag.filename} tag (${tag.time}s) but it didn't play`,
          );
        }
      }
    });
  }
  return [...problems];
}

/** Sounds that only started once they'd loaded - see SoundStart.late. */
function lateSounds(): string[] {
  return [
    ...new Set(
      soundLog
        .filter((s) => s.late)
        .map((s) => `${s.file} started late (it wasn't preloaded)`),
    ),
  ];
}

/** HP the original could never show: always a multiple of 5 (re/README.md "Damage formula"), within 0..max (with what the unit carries - rules' maxHpOf), and 0 when knocked out. */
function hpProblems(units: Unit[], label: (unit: Unit) => string): string[] {
  return units.flatMap((u) => {
    const maxHp = maxHpOf(u);
    const bad =
      u.hp % 5 !== 0 ||
      u.hp < 0 ||
      u.hp > maxHp ||
      (u.knockedOut && u.hp !== 0);
    return bad
      ? [
          `${label(u)} has ${u.hp}/${maxHp} HP${u.knockedOut ? " (knocked out)" : ""}`,
        ]
      : [];
  });
}
