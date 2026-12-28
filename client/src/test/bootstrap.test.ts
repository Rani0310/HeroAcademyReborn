import { test, before, after, beforeEach, afterEach, mock } from "node:test";
import { deepEqual, equal, ok, rejects } from "node:assert/strict";

import {
  GAME_MENU_NOT_BUILT,
  HUD_NOT_BUILT,
  PUSH_BUTTON_SOUND,
  RESIGN_SOUND,
  SUBMIT_SOUNDS,
  startGame,
} from "../bootstrap.js";
import type { GameOptions, RunningGame, TurnSent } from "../bootstrap.js";
import type { GameController } from "../game-controller.js";
import type { DomUI } from "../dom-ui.js";
import type { PuzzleData } from "../types.js";
import { AP_WHEEL_LONG_PRESS_MS } from "../ap-wheel.js";
import { PATHS } from "../config.js";
import { TOAST_MS } from "../toast.js";
import { GAME_MENU_FADE_MS } from "../dom-ui.js";
import { soundOn } from "../sound.js";
import { contextFor } from "./test-setup.js";
import { mockFetch, setBody, setSearch } from "./test-utils.js";

// --- The page -----------------------------------------------------------

/** A dev rig's page: its own board, dialog and card, and where its back button goes. */
const RIG_PAGE = `
  <canvas id="board" width="960" height="720"></canvas>
  <div id="dialog-overlay">
    <div id="dialog-box"><div id="dialog-text"></div></div>
  </div>
  <div id="ending-choices"></div>
  <template id="ending-choice-template"><button></button></template>
  <div id="submit-confirm">
    <div class="submit-confirm-message"><span class="submit-confirm-text"></span></div>
    <button class="submit-confirm-submit"></button>
    <button class="submit-confirm-cancel"></button>
  </div>`;

/** The app's board screen, shaped like index.html's #board-template: the same, with the Settings button's menu, the reinforcements list and a place for messages. */
function boardScreen(): HTMLElement {
  const element = document.createElement("div");
  element.className = "screen board-screen";
  element.innerHTML = `${RIG_PAGE}
    <div id="game-menu">
      <div class="game-menu-fade"></div>
      <div class="game-menu-buttons"></div>
    </div>
    <div id="reinforcements">
      <div class="reinforcements-title"><span></span></div>
      <div class="reinforcements-tiles"></div>
      <button class="reinforcements-close"></button>
    </div>
    <div class="toast"></div>
    <template id="game-menu-button-template">
      <button><span class="game-menu-label"><span class="game-menu-text"></span></span></button>
    </template>`;
  return element;
}

// --- The data files -----------------------------------------------------

// Just enough of each file for its loader to read - the stand-in
// controller below does nothing with any of it. The categories are the
// menu's own shape (see ending.test.ts): challenge100 has a challenge
// after it, challenge108 doesn't, and puzzle001 is a tutorial with one
// after it.
const FILES: Record<string, string | { body: string }> = {
  [PATHS.database]: `<database>
    <entity name="crystal"><AnchorPoint x="0.5" y="0.22"/></entity>
    <entity name="knight"><LargePortrait>UI/Knight-hd.png</LargePortrait></entity>
    <entity name="archer"><LargePortrait>UI/Archer-hd.png</LargePortrait></entity>
    <entity name="orc"><LargePortrait>UI/Orc-hd.png</LargePortrait></entity>
  </database>`,
  [PATHS.settings]: "<settings/>",
  [PATHS.civs]: "<civs/>",
  [PATHS.playerColors]: "<PlayerColors><home/><away/></PlayerColors>",
  [PATHS.soundSets]: "<SoundSets/>",
  [PATHS.strings]: {
    body: [
      `"Next Challenge" = "Next Challenge";`,
      `"Next Tutorial" = "Next Tutorial";`,
      `"Back" = "Back";`,
      `"Submit Turn" = "Submit Turn";`,
      `"Submit Victory!" = "Submit Victory!";`,
      `"Cancel" = "Cancel";`,
      `"You have unspent action points!" = "You have unspent action points!";`,
      `"Continue" = "Continue";`,
      `"Reinforcements:" = "Reinforcements (table):";`,
      `"Entity_knight_DisplayName" = "Knight (table)";`,
      // Two of the Settings menu's labels as the string table words them
      // here, to show the menu asks it.
      `"Training" = "Training (table)";`,
      `"Sound: OFF" = "Sound: OFF (table)";`,
    ].join("\n"),
  },
  [PATHS.challengeCategories]: `<category name="Challenges">
    <category name="Meet Team Fortress">
      <puzzle filename="challenge100"/>
      <puzzle filename="challenge108"/>
    </category>
  </category>`,
  [PATHS.tutorialCategories]: `<category name="Tutorials">
    <puzzle filename="puzzle001"/>
    <puzzle filename="puzzle002"/>
  </category>`,
  "api/textures": JSON.stringify({ sdOnly: [], colorMasks: [] }),
  // Two boards: a match on the second plays it.
  [PATHS.gameboards]: `<gameboards>
    <board><Art>GameBoard03.pvr</Art></board>
    <board>
      <Art gridOffsetX="-2.0">GameBoard02.pvr</Art>
      <deployZone><tile x="0" y="4"/></deployZone>
      <premiumTiles><premiumTile type="Power" x="2" y="2"/></premiumTiles>
      <preplace name="Crystal" x="7" y="2" player="1" victoryHealthPool="true"/>
    </board>
  </gameboards>`,
};
const PUZZLE = "<puzzle><board/><script/></puzzle>";

/** Every sound file the page asked to play, in order. */
const played: string[] = [];

// jsdom has no Web Audio: this "decodes" a sound file to the address it
// was served from, and notes each one started (see sound.test.ts).
class FakeAudioContext {
  destination = {};
  state = "running";
  resume = async () => {};
  decodeAudioData = async (bytes: ArrayBuffer) => ({
    from: new TextDecoder().decode(bytes),
  });
  createGain() {
    return { gain: { value: 1 }, connect: (node: unknown) => node };
  }
  createBufferSource() {
    const source = {
      buffer: null as { from: string } | null,
      playbackRate: { value: 1 },
      loop: false,
      connect: (node: unknown) => node,
      start: () => played.push(source.buffer!.from),
      stop: () => {},
    };
    return source;
  }
}

// --- The stand-in controller -------------------------------------------

/**
 * Stands in for GameController: records how it was built and everything
 * bootstrap.ts asks of it. Its renderer puts the back button in the top
 * left corner of the canvas, the other top buttons in the top right one
 * (100 pixels each), the players' avatars between them, the
 * action-point wheel bottom right, the
 * dock's slots along the bottom left (100 pixels each), and every other
 * point on a 100-pixel tile.
 */
class FakeController {
  static built: FakeController[] = [];
  readonly calls: string[] = [];
  readonly canvas: HTMLCanvasElement;
  readonly anchorPoints: Map<string, { x: number; y: number }>;
  readonly ui: DomUI;
  readonly challengeId: string;
  readonly puzzle: PuzzleData;
  readonly options: {
    civName?: string;
    rng?: unknown;
    observer?: unknown;
    submit?: "ready" | "waiting";
    player?: number;
    opponentCivName?: string;
    colors?: readonly (string | null)[];
    avatars?: readonly (string | null)[];
    playerName?: string;
    opponentName?: string;
    challenge?: boolean;
  };
  /** start(), dealOpeningHand() and dealTiles(), in the order they were called. */
  readonly lifecycle: string[] = [];
  onGameOver: ((outcome: "victory" | "defeat" | null) => void) | null = null;
  boardLocked = false;
  started = false;
  renders = 0;
  disposed = 0;
  renderer = {
    pixelToHudButton: (x: number, y: number) => {
      if (y >= 100) return null;
      if (x < 100) return "back";
      return (["settings", "help", "chat"] as const)[
        Math.floor((x - 660) / 100)
      ];
    },
    pixelToAvatar: (x: number, y: number) => {
      if (y >= 100) return null;
      if (x >= 300 && x < 400) return 0;
      return x >= 500 && x < 600 ? 1 : null;
    },
    pixelOnApWheel: (x: number, y: number) => x >= 800 && y >= 600,
    pixelOnSubmitButton: (x: number, y: number) =>
      x >= 600 && x < 800 && y >= 600,
    // In Submit's place.
    pixelOnNextGameButton: (x: number, y: number) =>
      x >= 600 && x < 800 && y >= 600,
    // Over Submit's.
    pixelOnRematchButton: (x: number, y: number) =>
      x >= 600 && x < 800 && y >= 500 && y < 600,
    // Where the wheel is: a replay puts the wheel away for it.
    pixelOnFastForward: (x: number, y: number) => x >= 800 && y >= 600,
    pixelToHandSlot: (x: number, y: number) =>
      y >= 600 && x < 600 ? Math.floor(x / 100) : null,
    pixelToTile: (x: number, y: number) => ({
      x: Math.floor(x / 100),
      y: Math.floor(y / 100),
    }),
  };

  constructor(...args: unknown[]) {
    this.canvas = args[0] as HTMLCanvasElement;
    this.anchorPoints = args[5] as Map<string, { x: number; y: number }>;
    this.puzzle = args[6] as PuzzleData;
    this.ui = args[7] as DomUI;
    this.challengeId = args[8] as string;
    this.options = args[15] as FakeController["options"];
    this.submitState = this.options.submit ?? null;
    FakeController.built.push(this);
  }
  /** Submit, as the board shows it, and the AP its confirmation reads. */
  submitState: "ready" | "waiting" | null;
  /** Whether Submit's lit - a test greys it. */
  submitEnabled = true;
  game = { ap: 2 };
  /** What the player holds, and what's behind their door - set by a test. */
  rack: (string | null)[] = [];
  chest: string[] = [];
  /** The turns ended to send, and the racks taken back after. */
  readonly sent: string[] = [];
  setSubmitPressed(pressed: boolean) {
    this.calls.push(`submit ${pressed ? "pressed" : "released"}`);
  }
  /** Whether Next Game is up, as setNextGame left it. */
  nextGameShown = false;
  setNextGame(shown: boolean) {
    this.calls.push(`next game ${shown ? "up" : "down"}`);
    this.nextGameShown = shown;
  }
  setNextGamePressed(pressed: boolean) {
    this.calls.push(`next game ${pressed ? "pressed" : "released"}`);
  }
  /** Whether the turn has something to undo - set by a test. */
  undoable = false;
  canUndo() {
    return this.undoable;
  }
  /** Whether Rematch is up - set by a test. */
  rematchShown = false;
  setRematchPressed(pressed: boolean) {
    this.calls.push(`rematch ${pressed ? "pressed" : "released"}`);
  }
  /** Whether the board has the player winning (GameController.wins) - set by a test - and what each ask of it was given. */
  winning = false;
  readonly winsAsked: [boolean, number][] = [];
  wins(opponentHolding: boolean, turn: number) {
    this.winsAsked.push([opponentHolding, turn]);
    return this.winning;
  }
  endTurnToSend() {
    this.sent.push("turn ended");
    return { rack: ["axe"], returned: [], board: { ap: this.game.ap } };
  }
  turnSent(tiles: unknown) {
    this.sent.push(`sent, then ${JSON.stringify(tiles)}`);
    this.submitState = "waiting";
  }
  /** Told in both lists: a Submit's answer ends it (sent), as does a finished game's opening (lifecycle). */
  endMatch(outcome: string | null) {
    this.sent.push(`ended in ${outcome}`);
    this.lifecycle.push(`ended in ${outcome}`);
  }
  resigned(outcome: string | null) {
    this.sent.push(`resigned in ${outcome}`);
    this.submitState = "waiting";
  }
  async start() {
    this.started = true;
    this.lifecycle.push("start");
  }
  dealOpeningHand() {
    this.lifecycle.push("deal");
  }
  dealTiles(rack: unknown, deck: unknown) {
    this.lifecycle.push(`deal ${JSON.stringify({ rack, deck })}`);
  }
  /** Whether a last turn is playing back - set by a test. */
  replaying = false;
  prepareReplay(turn: unknown) {
    this.lifecycle.push(`replay ${JSON.stringify(turn)}`);
  }
  startReplay() {
    this.lifecycle.push("replay started");
  }
  skipReplay() {
    this.calls.push("replay skipped");
  }
  setFastForwardPressed(pressed: boolean) {
    this.calls.push(`fast-forward ${pressed ? "pressed" : "released"}`);
  }
  render() {
    this.renders++;
  }
  dispose() {
    this.disposed++;
  }
  silenced = 0;
  silenceGameOver() {
    this.silenced++;
  }
  /** The unit bio: whether a card's up to take presses, whether the next press is a double tap, and all the mouse has reported. */
  bioOpen = false;
  doubleTap = false;
  readonly bioCalls: string[] = [];
  dismissUnitBio() {
    this.bioCalls.push("dismiss");
    return this.bioOpen;
  }
  doubleTapUnitBio(x: number, y: number) {
    this.bioCalls.push(`double tap at ${x},${y}`);
    return this.doubleTap;
  }
  mouseOverUnitBio(x: number, y: number, rightHeld: boolean) {
    this.bioCalls.push(`mouse at ${x},${y} ${rightHeld ? "held" : "up"}`);
  }
  /** Each touchBegan and touchEnded, in order - kept apart from `calls` so the press tests read the same. */
  readonly touches: string[] = [];
  touchBegan(slot: number | null, x: number, y: number) {
    this.touches.push(slot === null ? `on tile ${x},${y}` : `on slot ${slot}`);
  }
  touchEnded(tap: boolean) {
    this.touches.push(tap ? "tap" : "let go");
  }
  setHudButtonPressed(button: string | null) {
    this.calls.push(button ? `${button} pressed` : "button released");
  }
  activateApWheel(held: boolean) {
    this.calls.push(held ? "wheel held" : "wheel tapped");
  }
  beginHandDrag(slot: number, x: number, y: number) {
    this.calls.push(`drag slot ${slot} from ${x},${y}`);
  }
  updateHandDrag(x: number, y: number) {
    this.calls.push(`drag to ${x},${y}`);
  }
  endHandDrag(x: number, y: number, moved: boolean) {
    this.calls.push(`drop at ${x},${y}${moved ? "" : " (a tap)"}`);
  }
  handleTileClick(x: number, y: number) {
    this.calls.push(`tile ${x},${y}`);
  }
}
const Controller = FakeController as unknown as typeof GameController;

// --- Helpers ------------------------------------------------------------

/** Every image the page made, and the one way to finish loading each. */
let images: { src: string; onload: (() => void) | null }[] = [];
/** Every other image the page loaded (the end card's art), by address. */
let art: string[] = [];
/** Every file the page fetched, in order. */
const fetched: string[] = [];

/** Every game the current test has started, for the afterEach below to stop. */
const live: Promise<RunningGame>[] = [];

/**
 * startGame with the stand-in controller. Every test starts its game
 * through here, so the game is stopped even when its test fails before
 * stopping it - its frame loop would otherwise keep the run from ever
 * exiting. Noted as it starts, not once it has, so a test that fails
 * while it's still loading doesn't leave it to start its loop later.
 */
function start(options?: GameOptions): Promise<RunningGame> {
  const starting = startGame(Controller, options);
  live.push(starting);
  return starting;
}

/** Starts a game with the stand-in controller, and hands back what came of it. */
async function started(options?: GameOptions) {
  const running = await start(options);
  const game = FakeController.built.at(-1)!;
  return { running, game, input: inputOn(game.canvas) };
}

/**
 * Drives the pointer on `canvas`, in its own 960x720 buffer pixels: it's
 * shown at half that, 10 in and 20 down, so every position has to be
 * rescaled on the way in. Pointer capture is tracked the way a browser
 * does, and `loseCapture` takes it away mid-press.
 */
function inputOn(canvas: HTMLCanvasElement) {
  canvas.getBoundingClientRect = () =>
    ({ left: 10, top: 20, width: 480, height: 360 }) as DOMRect;
  const captured = new Set<number>();
  canvas.setPointerCapture = (id) => void captured.add(id);
  canvas.hasPointerCapture = (id) => captured.has(id);
  canvas.releasePointerCapture = (id) => void captured.delete(id);
  const send = (
    type: string,
    x: number,
    y: number,
    mouse: PointerEventInit = {},
  ) =>
    canvas.dispatchEvent(
      new PointerEvent(type, {
        clientX: 10 + x / 2,
        clientY: 20 + y / 2,
        pointerId: 1,
        bubbles: true,
        ...mouse,
      }),
    );
  return {
    down: (x: number, y: number) => send("pointerdown", x, y),
    move: (x: number, y: number) => send("pointermove", x, y),
    up: (x: number, y: number) => send("pointerup", x, y),
    cancel: (x: number, y: number) => send("pointercancel", x, y),
    /** The same, from a mouse: which button changed, and which are down now. */
    mouse: (
      type: "down" | "move" | "up" | "cancel" | "leave",
      x: number,
      y: number,
      init: { button?: number; buttons?: number } = {},
    ) =>
      send(type === "leave" ? "pointerleave" : `pointer${type}`, x, y, {
        pointerType: "mouse",
        ...init,
      }),
    captured: () => captured.has(1),
    loseCapture: () => captured.clear(),
  };
}

/** Where `location.href` was set, while a stand-in for `location` is in place. */
function watchNavigation(): { sentTo: () => string; restore: () => void } {
  const real = Object.getOwnPropertyDescriptor(globalThis, "location")!;
  const stand = { href: "", search: location.search };
  Object.defineProperty(globalThis, "location", {
    configurable: true,
    writable: true,
    value: stand,
  });
  return {
    sentTo: () => stand.href,
    restore: () => Object.defineProperty(globalThis, "location", real),
  };
}

/** Lets pending fetches, sound loads and promise chains run - without a timer, so mocked timers don't hold it up. */
const settle = async () => {
  for (let i = 0; i < 10; i++) {
    await new Promise((resolve) => setImmediate(resolve));
  }
};

/** The end-of-challenge card's buttons. */
const cardButtons = (root: ParentNode) => [
  ...root.querySelectorAll<HTMLButtonElement>("#ending-choices button"),
];

/** The card's buttons as "label (size)", in order. */
const card = (root: ParentNode) =>
  cardButtons(root).map((b) => `${b.textContent} (${b.className})`);

// --- Setup --------------------------------------------------------------

let restoreFetch: () => void;
before(() => {
  Object.defineProperty(globalThis, "AudioContext", {
    configurable: true,
    writable: true,
    value: FakeAudioContext,
  });
  restoreFetch = mockFetch((url) => {
    fetched.push(url);
    if (url in FILES) return FILES[url];
    if (url.startsWith("HeroAcademySteam/data/Puzzles/")) return PUZZLE;
    if (url.endsWith(".mp3")) return url;
    return undefined;
  });
});
after(() => {
  restoreFetch();
  delete (globalThis as { AudioContext?: unknown }).AudioContext;
});
let restoreImage: PropertyDescriptor | undefined;
beforeEach(() => {
  setBody(RIG_PAGE);
  setSearch("");
  FakeController.built = [];
  played.length = 0;
  images = [];
  art = [];
  fetched.length = 0;
  restoreImage = Object.getOwnPropertyDescriptor(globalThis, "Image");
  Object.defineProperty(globalThis, "Image", {
    configurable: true,
    writable: true,
    // The loading screen arrives when a test says so; anything else loads
    // straight away.
    value: class {
      #src = "";
      onload: (() => void) | null = null;
      get src() {
        return this.#src;
      }
      set src(url: string) {
        this.#src = url;
        if (url === PATHS.loadingScreen) {
          images.push(this);
          return;
        }
        art.push(url);
        queueMicrotask(() => this.onload?.());
      }
      async decode() {}
    },
  });
});
afterEach(async () => {
  // A test that failed part-way never got to stop its game. Stopping one
  // twice is harmless.
  for (const running of await Promise.allSettled(live.splice(0))) {
    if (running.status === "fulfilled") running.value.stop();
  }
  mock.timers.reset();
  mock.restoreAll();
  if (restoreImage) Object.defineProperty(globalThis, "Image", restoreImage);
});

// --- Starting up --------------------------------------------------------

test("a dev rig: the page's own board and dialog, its ?id= puzzle, behind the Steam loading screen", async () => {
  setSearch("id=challenge100");
  const observer = { unitClip: () => {} };
  const starting = start({ civName: "dwarves", observer });
  // The loading screen goes up at once, drawn over the board as it arrives.
  equal(images.length, 1);
  equal(images[0].src, PATHS.loadingScreen);
  const canvas = document.getElementById("board") as HTMLCanvasElement;
  images[0].onload!();
  const drawn = () =>
    contextFor.get(canvas)!.calls.filter((c) => c.method === "drawImage");
  equal(drawn().length, 1);
  deepEqual(drawn()[0].args.slice(1), [0, 0, 960, 720]);

  const { stop } = await starting;
  const game = FakeController.built[0];
  ok(game.started);
  equal(game.canvas, canvas);
  equal(game.challengeId, "challenge100");
  deepEqual(game.anchorPoints, new Map([["crystal", { x: 0.5, y: 0.22 }]]));
  equal(game.ui.overlay, document.getElementById("dialog-overlay"));
  equal(game.options.civName, "dwarves");
  equal(game.options.observer, observer);
  // A puzzle's tiles are its own: nothing is dealt.
  deepEqual(game.lifecycle, ["start"]);
  stop();
});

test("a match: plays gameboards.xml's board, fielding its team, which is dealt its opening rack once the board's set up", async () => {
  const { running, game } = await started({
    matchBoard: 1,
    civName: "orcs",
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });

  // The board itself, with none of a puzzle's script, tiles or teams.
  deepEqual(game.puzzle, {
    boardArt: { file: "GameBoard02", gridOffsetX: -2, gridOffsetY: 0 },
    deployZone: [{ x: 0, y: 4, player: 0 }],
    premiumTiles: [{ type: "Power", x: 2, y: 2 }],
    preplace: [
      {
        name: "Crystal",
        x: 7,
        y: 2,
        player: 1,
        healthFraction: 1,
        knockedOut: false,
        enraged: false,
        victoryHealthPool: true,
        equip: [],
      },
    ],
    includeTeams: [],
    hand: [],
    script: { onStart: [] },
  });
  equal(game.options.civName, "orcs");
  deepEqual(game.lifecycle, ["start", "deal"]);
  // Not a challenge: named for its board, with no puzzle file and no card
  // (nothing looks up where a win would lead).
  equal(game.challengeId, "gameboards.xml board 1");
  ok(!fetched.some((url) => url.startsWith("HeroAcademySteam/data/Puzzles/")));
  ok(!fetched.includes(PATHS.challengeCategories));
  equal(game.onGameOver, null);

  running.stop();
  equal(game.disposed, 1);
});

test("an online game's match: starts with the tiles its server dealt, rather than dealing its own", async () => {
  const tiles = { rack: ["axe", null, "witch"], deck: ["spear"] };
  const { running, game } = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles,
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  deepEqual(game.lifecycle, ["start", `deal ${JSON.stringify(tiles)}`]);
  running.stop();
});

test("an online game's board: played from the player's own side against the opponent's civ, its last turn set up to play back once the tiles are dealt, and played once the board's on screen - and on the opponent's turn, waiting", async () => {
  const lastTurn = {
    seat: 0,
    start: null,
    actions: [{ kind: "swap" as const, slot: 0 }],
    board: { units: [], ap: 3 } as never,
  };
  const { running, game } = await started({
    matchBoard: 1,
    civName: "orcs",
    opponentCivName: "humans",
    playerName: "Ada_99",
    opponentName: "Bob-the-Brave",
    colors: ["Cyan", null],
    avatars: [null, "Wraith_v2.jpg"],
    player: 1,
    tiles: { rack: ["axe"], deck: [] },
    lastTurn,
    yourTurn: false,
    submit: async () => "never",
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  deepEqual(
    [game.options.player, game.options.opponentCivName, game.options.submit],
    [1, "humans", "waiting"],
  );
  deepEqual(
    [game.options.playerName, game.options.opponentName],
    ["Ada_99", "Bob-the-Brave"],
  );
  // Each side's uniform, for its units and banner.
  deepEqual(game.options.colors, ["Cyan", null]);
  deepEqual(game.options.avatars, [null, "Wraith_v2.jpg"]);
  deepEqual(game.lifecycle, [
    "start",
    'deal {"rack":["axe"],"deck":[]}',
    `replay ${JSON.stringify(lastTurn)}`,
  ]);
  running.shown();
  equal(game.lifecycle.at(-1), "replay started");
  running.stop();

  // No turn yet (the game's first): nothing to play back.
  const fresh = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles: { rack: ["axe"], deck: [] },
    lastTurn: null,
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  deepEqual(fresh.game.lifecycle, ["start", 'deal {"rack":["axe"],"deck":[]}']);
  equal(fresh.game.options.submit, undefined, "and no Submit without one");
  fresh.running.stop();
});

test("a finished online game's board: its ending told once its last turn's set up to play back (which it waits for)", async () => {
  const lastTurn = {
    seat: 1,
    start: null,
    actions: [{ kind: "swap" as const, slot: 0 }],
    board: { units: [], ap: 3 } as never,
  };
  const { running, game } = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles: { rack: ["axe"], deck: [] },
    lastTurn,
    yourTurn: false,
    ending: "defeat",
    submit: async () => "never",
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  deepEqual(game.lifecycle, [
    "start",
    'deal {"rack":["axe"],"deck":[]}',
    `replay ${JSON.stringify(lastTurn)}`,
    "ended in defeat",
  ]);
  running.stop();
});

test("a match on a board the file doesn't have: fails to load, saying which", async () => {
  await rejects(
    start({ matchBoard: 7, civName: "orcs" }),
    new Error("gameboards.xml has no board 7"),
  );
  deepEqual(FakeController.built, []);
});

test("a dev rig: a loading screen that arrives after the board doesn't draw over it", async () => {
  const { running } = await started({ puzzleId: "challenge108" });
  const canvas = document.getElementById("board") as HTMLCanvasElement;
  images[0].onload!();
  equal(
    contextFor.get(canvas)?.calls.filter((c) => c.method === "drawImage")
      .length ?? 0,
    0,
  );
  running.stop();
});

test("a dev rig: a board with no 2D context to draw the loading screen on still starts", async () => {
  const canvas = document.getElementById("board") as HTMLCanvasElement;
  canvas.getContext = (() => null) as typeof canvas.getContext;
  const starting = start();
  images[0].onload!();
  const { stop } = await starting;
  equal(FakeController.built[0].challengeId, "challenge000"); // no ?id=
  stop();
});

test("the app's board: its screen's own canvas and dialog, and no loading screen of its own", async () => {
  const element = boardScreen();
  const { running, game } = await started({
    puzzleId: "challenge100",
    screen: { element, leave: () => {}, replaceWith: () => {} },
  });
  equal(images.length, 0);
  ok(element.contains(game.canvas));
  ok(element.contains(game.ui.overlay));
  running.stop();
});

test("stopping: the frame loop draws every frame until then, and the game is told to silence its celebration", async () => {
  const { running, game } = await started({ puzzleId: "challenge100" });
  await new Promise((resolve) => setTimeout(resolve, 60));
  ok(game.renders > 0);
  equal(game.disposed, 0);
  running.stop();
  equal(game.disposed, 1);
  const after = game.renders;
  await new Promise((resolve) => setTimeout(resolve, 60));
  equal(game.renders, after);
});

test("hidden: a board left for another screen has its game silence its celebration, still running", async () => {
  const { running, game } = await started({ puzzleId: "challenge100" });
  equal(game.silenced, 0);
  running.hidden();
  equal(game.silenced, 1);
  equal(game.disposed, 0);
  running.stop();
});

// --- The back button ----------------------------------------------------

test("the back button: presses with its sound, and on release the app's board leaves", async () => {
  let leaves = 0;
  const { running, game, input } = await started({
    puzzleId: "challenge100",
    screen: {
      element: boardScreen(),
      leave: () => leaves++,
      replaceWith: () => {},
    },
  });
  // Heard the moment it's pressed, not once it has loaded: startGame
  // decoded it along with the board.
  input.down(40, 40);
  ok(input.captured());
  deepEqual(played, [
    "HeroAcademySteam/data/sound/UI_Front_End_Back_Option.mp3",
  ]);
  equal(leaves, 0); // not until it's let go
  input.up(40, 40);
  ok(!input.captured());
  deepEqual(game.calls, ["back pressed", "button released"]);
  equal(leaves, 1);
  running.stop();
});

// --- Submit, on an online game's board -----------------------------------

/** document.fonts, stood in for while a test needs it: every font is in at once. */
function withFonts(): () => void {
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { load: async () => [] },
  });
  return () => {
    delete (document as Partial<Document> & { fonts?: unknown }).fonts;
  };
}

/** An online game's board, its Submit sending each turn through `send`, with `over` its other options. */
async function onlineBoard(
  send: GameOptions["submit"],
  over: Partial<GameOptions> = {},
) {
  const element = boardScreen();
  const b = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles: { rack: ["axe"], deck: [] },
    submit: send,
    screen: { element, leave: () => {}, replaceWith: () => {} },
    ...over,
  });
  const confirm = element.querySelector<HTMLElement>("#submit-confirm")!;
  const find = (selector: string) =>
    confirm.querySelector<HTMLElement>(selector)!;
  return {
    ...b,
    confirm,
    shown: () => confirm.classList.contains("visible"),
    message: () => find(".submit-confirm-text").textContent,
    labels: () => [
      find(".submit-confirm-submit").textContent,
      find(".submit-confirm-cancel").textContent,
    ],
    press: (which: "submit" | "cancel") =>
      find(`.submit-confirm-${which}`).click(),
  };
}

test("Submit: an online game's board has it, and only that; pressed and let go, it sounds and asks to confirm, warning of AP left", async () => {
  const restore = withFonts();
  try {
    const plain = await started({ puzzleId: "challenge100" });
    equal(plain.game.submitState, null);
    plain.running.stop();

    const { running, game, input, shown, message, labels } = await onlineBoard(
      async () => "never",
    );
    equal(game.options.submit, "ready");
    equal(game.submitState, "ready");
    played.length = 0;
    input.down(700, 650);
    ok(input.captured());
    deepEqual(game.calls, ["submit pressed"]);
    equal(shown(), false, "not until it's let go");
    input.up(700, 650);
    ok(!input.captured());
    deepEqual(game.calls, ["submit pressed", "submit released"]);
    deepEqual(played, [
      "HeroAcademySteam/data/sound/UI_Front_End_Begin_Battle.mp3",
    ]);
    ok(shown());
    equal(message(), "You have unspent action points!");
    deepEqual(labels(), ["Submit Turn", "Cancel"]);
    deepEqual(game.sent, [], "nothing sent yet");
    running.stop();
  } finally {
    restore();
  }
});

test("during a replay only fast-forward answers a press (and back): held, then let go on it, it sounds and skips the rest", async () => {
  const { running, game, input } = await onlineBoard(async () => "never");
  game.replaying = true;
  played.length = 0;
  input.down(850, 650);
  ok(input.captured());
  deepEqual(game.calls, ["fast-forward pressed"]);
  input.up(850, 650);
  ok(!input.captured());
  deepEqual(game.calls, [
    "fast-forward pressed",
    "fast-forward released",
    "replay skipped",
  ]);
  deepEqual(played, ["HeroAcademySteam/data/sound/Generic_Push_Button.mp3"]);
  // Nothing else on the board does a thing: Submit, the dock, a tile.
  game.calls.length = 0;
  for (const [x, y] of [
    [700, 650],
    [150, 650],
    [350, 250],
  ]) {
    input.down(x!, y!);
    input.up(x!, y!);
  }
  deepEqual(game.calls, []);
  deepEqual(game.touches, []);
  // Back still leaves.
  input.down(50, 50);
  input.up(50, 50);
  deepEqual(game.calls, ["back pressed", "button released"]);
  running.stop();
});

test("fast-forward slid off before it's let go, or the press taken away, skips nothing", async () => {
  const { running, game, input } = await onlineBoard(async () => "never");
  game.replaying = true;
  input.down(850, 650);
  input.move(860, 660);
  deepEqual(game.calls, ["fast-forward pressed"], "still on it");
  input.move(500, 650);
  input.up(500, 650);
  input.down(850, 650);
  input.cancel(850, 650);
  deepEqual(game.calls, [
    "fast-forward pressed",
    "fast-forward released",
    "fast-forward pressed",
    "fast-forward released",
  ]);
  ok(!input.captured());
  running.stop();
});

test("an online board opened on the opponent's turn asks whether there's a next game: with one, Next Game goes up in Submit's place, and pressed and let go on it, it sounds and goes there", async () => {
  let goes = 0;
  const asked: string[] = [];
  const { running, game, input } = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles: { rack: ["axe"], deck: [] },
    yourTurn: false,
    submit: async () => "never",
    nextGame: async () => {
      asked.push("asked");
      return () => goes++;
    },
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  await settle();
  deepEqual(asked, ["asked"]);
  deepEqual(game.calls, ["next game up"]);
  game.calls.length = 0;
  played.length = 0;
  input.down(700, 650);
  ok(input.captured());
  deepEqual(game.calls, ["next game pressed"]);
  equal(goes, 0, "not on the press");
  input.up(700, 650);
  ok(!input.captured());
  deepEqual(game.calls, ["next game pressed", "next game released"]);
  deepEqual(played, ["HeroAcademySteam/data/sound/Generic_Push_Button.mp3"]);
  equal(goes, 1);
  running.stop();
});

test("once the game's over, Rematch is up over Submit: pressed and let go on it, it sounds and asks for a rematch; before then, a press there does nothing", async () => {
  let asked = 0;
  const { running, game, input } = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles: { rack: ["axe"], deck: [] },
    yourTurn: false,
    ending: "victory",
    submit: async () => "never",
    rematch: () => asked++,
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  await settle();
  game.calls.length = 0;
  input.down(700, 550);
  input.up(700, 550);
  deepEqual(game.calls, [], "not up yet");
  // Nobody's turn: Submit's waiting, so nothing on the board answers.
  deepEqual(game.touches, []);
  game.rematchShown = true;
  played.length = 0;
  input.down(700, 550);
  ok(input.captured());
  deepEqual(game.calls, ["rematch pressed"]);
  equal(asked, 0, "not on the press");
  input.up(700, 550);
  ok(!input.captured());
  deepEqual(game.calls, ["rematch pressed", "rematch released"]);
  deepEqual(played, ["HeroAcademySteam/data/sound/Generic_Push_Button.mp3"]);
  equal(asked, 1);
  deepEqual(game.touches, [], "nothing to the board");
  running.stop();
});

test("Rematch slid off before it's let go, or the press taken away, asks nothing; on a board with nothing to ask, it only sounds", async () => {
  let asked = 0;
  const { running, game, input } = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles: { rack: ["axe"], deck: [] },
    yourTurn: false,
    submit: async () => "never",
    rematch: () => asked++,
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  await settle();
  game.rematchShown = true;
  game.calls.length = 0;
  input.down(700, 550);
  input.move(710, 560);
  deepEqual(game.calls, ["rematch pressed"], "still on it");
  input.move(300, 300);
  input.up(300, 300);
  input.down(700, 550);
  input.cancel(700, 550);
  deepEqual(game.calls, [
    "rematch pressed",
    "rematch released",
    "rematch pressed",
    "rematch released",
  ]);
  equal(asked, 0);
  running.stop();

  const bare = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles: { rack: ["axe"], deck: [] },
    yourTurn: false,
    submit: async () => "never",
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  await settle();
  bare.game.rematchShown = true;
  played.length = 0;
  bare.input.down(700, 550);
  bare.input.up(700, 550);
  deepEqual(played, ["HeroAcademySteam/data/sound/Generic_Push_Button.mp3"]);
  bare.running.stop();
});

test("Next Game slid off before it's let go, or the press taken away, goes nowhere", async () => {
  let goes = 0;
  const { running, game, input } = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles: { rack: ["axe"], deck: [] },
    yourTurn: false,
    submit: async () => "never",
    nextGame: async () => () => goes++,
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  await settle();
  game.calls.length = 0;
  input.down(700, 650);
  input.move(710, 660);
  deepEqual(game.calls, ["next game pressed"], "still on it");
  input.move(300, 300);
  input.up(300, 300);
  input.down(700, 650);
  input.cancel(700, 650);
  deepEqual(game.calls, [
    "next game pressed",
    "next game released",
    "next game pressed",
    "next game released",
  ]);
  equal(goes, 0);
  running.stop();
});

test("on the player's own turn, a next game is asked about once their turn's sent; with none to go to - or an answer after the board's gone - nothing goes up", async () => {
  const restore = withFonts();
  try {
    let answers: ((() => void) | null)[] = [null];
    let asks = 0;
    const element = boardScreen();
    const { running, game, input } = await started({
      matchBoard: 1,
      civName: "orcs",
      tiles: { rack: ["axe"], deck: [] },
      submit: async () => ({
        tiles: { rack: ["axe"], deck: [] },
        ending: null,
      }),
      nextGame: async () => {
        asks++;
        return answers.shift()!;
      },
      screen: { element, leave: () => {}, replaceWith: () => {} },
    });
    await settle();
    equal(asks, 0, "her turn: not asked");
    input.down(700, 650);
    input.up(700, 650);
    element.querySelector<HTMLElement>(".submit-confirm-submit")!.click();
    await settle();
    equal(asks, 1, "asked once it's sent");
    ok(!game.calls.includes("next game up"), "none to go to");
    running.stop();

    // Answered after the board's stopped: nothing.
    let answer!: (open: () => void) => void;
    const late = await started({
      matchBoard: 1,
      civName: "orcs",
      tiles: { rack: ["axe"], deck: [] },
      yourTurn: false,
      submit: async () => "never",
      nextGame: () => new Promise((resolve) => (answer = resolve)),
      screen: {
        element: boardScreen(),
        leave: () => {},
        replaceWith: () => {},
      },
    });
    late.running.stop();
    answer(() => {});
    await settle();
    ok(!late.game.calls.includes("next game up"));
    answers = [];
  } finally {
    restore();
  }
});

test("told the player's games have changed, a board on the opponent's turn asks again whether there's a next one, and Next Game goes up or down with the answer; not on the player's own turn", async () => {
  const answers: ((() => void) | null)[] = [null, () => {}, null];
  let asks = 0;
  const { running, game } = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles: { rack: ["axe"], deck: [] },
    yourTurn: false,
    submit: async () => "never",
    nextGame: async () => {
      asks++;
      return answers.shift()!;
    },
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  await settle();
  equal(asks, 1);
  equal(game.nextGameShown, false, "none to go to yet");
  running.gamesChanged();
  await settle();
  equal(asks, 2);
  equal(game.nextGameShown, true);
  // It's gone since: Next Game goes down again.
  running.gamesChanged();
  await settle();
  equal(asks, 3);
  equal(game.nextGameShown, false);
  running.stop();

  let mine = 0;
  const own = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles: { rack: ["axe"], deck: [] },
    submit: async () => "never",
    nextGame: async () => {
      mine++;
      return () => {};
    },
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  own.running.gamesChanged();
  await settle();
  equal(mine, 0);
  own.running.stop();
});

test("a board with no Next Game to ask about (a challenge's) asks nothing on the opponent's turn either", async () => {
  const { running, game } = await started({
    matchBoard: 1,
    civName: "orcs",
    tiles: { rack: ["axe"], deck: [] },
    yourTurn: false,
    submit: async () => "never",
    screen: { element: boardScreen(), leave: () => {}, replaceWith: () => {} },
  });
  await settle();
  deepEqual(game.calls, []);
  running.stop();
});

test("Submit greyed on the player's turn (nothing done yet) takes a press and does nothing - not even to the board behind it", async () => {
  const { running, game, input, shown } = await onlineBoard(
    async () => "never",
  );
  game.submitEnabled = false;
  input.down(700, 650);
  input.up(700, 650);
  ok(!input.captured());
  deepEqual(game.calls, []);
  deepEqual(game.touches, []);
  equal(shown(), false);
  running.stop();
});

test("Submit with no AP left asks with no warning", async () => {
  const restore = withFonts();
  try {
    const { running, game, input, message } = await onlineBoard(
      async () => "never",
    );
    game.game.ap = 0;
    input.down(700, 650);
    input.up(700, 650);
    equal(message(), "");
    running.stop();
  } finally {
    restore();
  }
});

test("Submit Turn ends the turn and sends it, with its sound; the rack that comes back goes on the board", async () => {
  const restore = withFonts();
  try {
    let answer!: (sent: TurnSent | string) => void;
    const turns: unknown[] = [];
    const { running, game, input, shown, press } = await onlineBoard((turn) => {
      turns.push(turn);
      return new Promise((resolve) => (answer = resolve));
    });
    input.down(700, 650);
    input.up(700, 650);
    played.length = 0;
    press("submit");
    deepEqual(played, ["HeroAcademySteam/data/sound/Game_Submit_Round.mp3"]);
    equal(shown(), false);
    deepEqual(game.sent, ["turn ended"]);
    deepEqual(turns, [{ rack: ["axe"], returned: [], board: { ap: 2 } }]);
    answer({ tiles: { rack: ["axe", "witch"], deck: [] }, ending: null });
    await settle();
    deepEqual(game.sent, [
      "turn ended",
      'sent, then {"rack":["axe","witch"],"deck":[]}',
    ]);
    running.stop();
  } finally {
    restore();
  }
});

test("Submit on a turn that wins the game asks to confirm with Submit Victory! and Cancel, warning of nothing (the base popup) - the board asked with the turn's number and the server's word on the opponent's tiles - and sends it as Submit Turn does", async () => {
  const restore = withFonts();
  try {
    const turns: unknown[] = [];
    const { running, game, input, shown, message, labels, press } =
      await onlineBoard(
        async (turn) => {
          turns.push(turn);
          return { tiles: { rack: ["axe"], deck: [] }, ending: "victory" };
        },
        { turnNumber: 7, opponentHolding: false },
      );
    game.winning = true;
    input.down(700, 650);
    input.up(700, 650);
    ok(shown());
    deepEqual(game.winsAsked, [[false, 7]]);
    equal(message(), "", "AP left or not");
    deepEqual(labels(), ["Submit Victory!", "Cancel"]);
    played.length = 0;
    press("submit");
    deepEqual(played, ["HeroAcademySteam/data/sound/Game_Submit_Round.mp3"]);
    await settle();
    // The server's word that it won: the board's ending, once the rack's
    // come back.
    deepEqual(game.sent, [
      "turn ended",
      'sent, then {"rack":["axe"],"deck":[]}',
      "ended in victory",
    ]);
    equal(turns.length, 1);
    running.stop();

    // Not said: the first turn, and the opponent holding units - so only
    // crystals could win it.
    const plain = await onlineBoard(async () => "never");
    plain.input.down(700, 650);
    plain.input.up(700, 650);
    deepEqual(plain.game.winsAsked, [[true, 1]]);
    deepEqual(plain.labels(), ["Submit Turn", "Cancel"]);
    plain.running.stop();
  } finally {
    restore();
  }
});

test("a turn that can't be sent asks again, saying why", async () => {
  const restore = withFonts();
  try {
    const answers: (string | TurnSent)[] = [
      "Failed to connect to the server.\nPlease try again later.",
      { tiles: { rack: ["axe"], deck: [] }, ending: null },
    ];
    const { running, game, input, shown, message, press } = await onlineBoard(
      async () => answers.shift()!,
    );
    input.down(700, 650);
    input.up(700, 650);
    press("submit");
    await settle();
    ok(shown());
    equal(
      message(),
      "Failed to connect to the server.\nPlease try again later.",
    );
    press("submit");
    await settle();
    equal(shown(), false);
    deepEqual(game.sent, [
      "turn ended",
      "turn ended",
      'sent, then {"rack":["axe"],"deck":[]}',
    ]);
    running.stop();
  } finally {
    restore();
  }
});

test("Cancel takes the confirmation away with its sound, sending nothing", async () => {
  const restore = withFonts();
  try {
    const { running, game, input, shown, press } = await onlineBoard(
      async () => "never",
    );
    input.down(700, 650);
    input.up(700, 650);
    played.length = 0;
    press("cancel");
    deepEqual(played, [
      "HeroAcademySteam/data/sound/Game_Cancel_Submission.mp3",
    ]);
    equal(shown(), false);
    deepEqual(game.sent, []);
    running.stop();
  } finally {
    restore();
  }
});

test("Submit: sliding off it, or a cancelled press, lets it go without asking", async () => {
  const { running, game, input, shown } = await onlineBoard(
    async () => "never",
  );
  input.down(700, 650);
  input.move(750, 700); // still on it
  input.move(300, 300); // off it
  input.up(300, 300);
  input.down(700, 650);
  input.cancel(700, 650);
  deepEqual(game.calls, [
    "submit pressed",
    "submit released",
    "submit pressed",
    "submit released",
  ]);
  equal(shown(), false);
  deepEqual(
    played.filter((file) => file.includes("Begin_Battle")),
    [],
  );
  running.stop();
});

test("once the turn's sent, the board only looks: Submit, the wheel, the dock and the board take no presses - but back still leaves", async () => {
  let leaves = 0;
  const element = boardScreen();
  const { running, game, input } = await started({
    matchBoard: 1,
    civName: "orcs",
    submit: async () => "never",
    screen: { element, leave: () => leaves++, replaceWith: () => {} },
  });
  game.submitState = "waiting";
  for (const [x, y] of [
    [700, 650],
    [850, 650],
    [150, 650],
    [350, 250],
  ] as const) {
    input.down(x, y);
    input.up(x, y);
  }
  deepEqual(game.calls, []);
  deepEqual(game.touches, []);
  input.down(40, 40);
  input.up(40, 40);
  equal(leaves, 1);
  running.stop();
});

test("the back button: on a dev rig, release loads the page's data-back", async () => {
  document.body.dataset.back = "index.html";
  const { running, input } = await started({ puzzleId: "challenge100" });
  const nav = watchNavigation();
  try {
    input.down(40, 40);
    input.up(40, 40);
    equal(nav.sentTo(), "index.html");
  } finally {
    nav.restore();
    delete document.body.dataset.back;
    running.stop();
  }
});

test("the back button: sliding off it lets it go without leaving", async () => {
  let leaves = 0;
  const { running, game, input } = await started({
    puzzleId: "challenge100",
    screen: {
      element: boardScreen(),
      leave: () => leaves++,
      replaceWith: () => {},
    },
  });
  input.down(40, 40);
  input.move(60, 60); // still on it
  input.move(300, 300); // off it
  input.up(300, 300);
  deepEqual(game.calls, ["back pressed", "button released"]);
  equal(leaves, 0);
  running.stop();
});

test("the back button: a cancelled press, or one whose capture is gone, goes nowhere", async () => {
  let leaves = 0;
  const { running, game, input } = await started({
    puzzleId: "challenge100",
    screen: {
      element: boardScreen(),
      leave: () => leaves++,
      replaceWith: () => {},
    },
  });
  input.down(40, 40);
  input.cancel(40, 40);
  input.down(40, 40);
  input.loseCapture();
  input.cancel(40, 40);
  deepEqual(game.calls, [
    "back pressed",
    "button released",
    "back pressed",
    "button released",
  ]);
  equal(leaves, 0);
  running.stop();
});

// --- Settings, Help and Chat --------------------------------------------

test("a puzzle's board is told it's a challenge, and a match's that it isn't", async () => {
  const puzzle = await started({ puzzleId: "challenge100" });
  equal(puzzle.game.options.challenge, true);
  const match = await started({ matchBoard: 1, civName: "orcs" });
  equal(match.game.options.challenge, false);
});

/** Where the stand-in renderer has each. */
const UNBUILT = [
  ["help", 800, "Help isn't built yet."],
  ["chat", 900, "Chat isn't built yet."],
] as const;

test("help and chat: each presses, and on release sounds and says it isn't built yet - the board stays", async () => {
  let leaves = 0;
  const element = boardScreen();
  const { running, game, input } = await started({
    puzzleId: "challenge100",
    screen: { element, leave: () => leaves++, replaceWith: () => {} },
  });
  const toast = element.querySelector(".toast")!;
  for (const [button, x, message] of UNBUILT) {
    game.calls.length = 0;
    played.length = 0;
    input.down(x, 50);
    ok(input.captured());
    deepEqual(played, [], "not until it's let go");
    input.up(x, 50);
    ok(!input.captured());
    deepEqual(game.calls, [`${button} pressed`, "button released"]);
    // Decoded with the board, so heard at once.
    deepEqual(played, ["HeroAcademySteam/data/sound/Generic_Push_Button.mp3"]);
    equal(toast.textContent, message);
    equal(HUD_NOT_BUILT[button], message);
    ok(toast.classList.contains("visible"));
  }
  deepEqual(game.touches, [], "no touch reaches the board");
  equal(leaves, 0);
  running.stop();
});

test("help and chat: sliding off onto the next one, or a cancelled press, does nothing", async () => {
  const element = boardScreen();
  const { running, game, input } = await started({
    puzzleId: "challenge100",
    screen: { element, leave: () => {}, replaceWith: () => {} },
  });
  input.down(800, 50);
  input.move(810, 60); // still on it
  input.move(900, 50); // onto Chat
  input.up(900, 50);
  input.down(800, 50);
  input.cancel(800, 50);
  deepEqual(game.calls, [
    "help pressed",
    "button released",
    "help pressed",
    "button released",
  ]);
  equal(element.querySelector(".toast")!.textContent, "");
  deepEqual(played, []);
  running.stop();
});

test("help and chat: they answer while a turn plays back, as Back does", async () => {
  const element = boardScreen();
  const { running, game, input } = await started({
    puzzleId: "challenge100",
    screen: { element, leave: () => {}, replaceWith: () => {} },
  });
  game.replaying = true;
  input.down(900, 50);
  input.up(900, 50);
  equal(element.querySelector(".toast")!.textContent, "Chat isn't built yet.");
  running.stop();
});

test("a board that stops takes its message's pending fade with it", async () => {
  const element = boardScreen();
  const { running, input } = await started({
    puzzleId: "challenge100",
    screen: { element, leave: () => {}, replaceWith: () => {} },
  });
  mock.timers.enable({ apis: ["setTimeout"] });
  input.down(900, 50);
  input.up(900, 50);
  running.stop();
  mock.timers.tick(TOAST_MS);
  ok(element.querySelector(".toast")!.classList.contains("visible"));
});

test("on a dev rig, whose page has no place for messages and no Settings menu, Settings and Help still press", async () => {
  const { running, game, input } = await started({ puzzleId: "challenge100" });
  // An error in a listener is the window's to hear about, not the press's.
  const errors: string[] = [];
  const heard = (event: ErrorEvent) => {
    event.preventDefault();
    errors.push(event.message);
  };
  window.addEventListener("error", heard);
  played.length = 0;
  input.down(700, 50);
  input.up(700, 50);
  input.down(800, 50);
  input.up(800, 50);
  window.removeEventListener("error", heard);
  deepEqual(errors, []);
  deepEqual(game.calls, [
    "settings pressed",
    "button released",
    "help pressed",
    "button released",
  ]);
  deepEqual(played, [
    "HeroAcademySteam/data/sound/Generic_Push_Button.mp3",
    "HeroAcademySteam/data/sound/Generic_Push_Button.mp3",
  ]);
  running.stop();
});

// --- The Settings button's menu -----------------------------------------

/** Every press in the menu: Generic_Push_Button, as served. */
const PUSH = `HeroAcademySteam/data/${PUSH_BUTTON_SOUND}`;

/**
 * A board on the app's screen, `options` its game, with its Settings menu
 * to look at: whether it's up (or fading out), its labels, and a press of
 * the button with a label.
 */
async function withMenu(options: GameOptions) {
  const element = boardScreen();
  const b = await started({
    ...options,
    screen: { element, leave: () => {}, replaceWith: () => {} },
  });
  const menu = element.querySelector<HTMLElement>("#game-menu")!;
  const buttons = () => [...menu.querySelectorAll("button")];
  return {
    ...b,
    element,
    toast: () => element.querySelector(".toast")!,
    open: () => {
      b.input.down(700, 50);
      b.input.up(700, 50);
    },
    shown: () => menu.classList.contains("visible"),
    closing: () => menu.classList.contains("closing"),
    labels: () => buttons().map((button) => button.textContent!.trim()),
    press: (label: string) =>
      buttons()
        .find((button) => button.textContent!.trim() === label)!
        .click(),
  };
}

/** An online game, with `over` its other options. */
const ONLINE: GameOptions = {
  matchBoard: 1,
  civName: "orcs",
  tiles: { rack: ["axe"], deck: [] },
  submit: async () => "never",
};

test("Settings opens its menu, sounding as it's let go: a challenge's is Training, Sound, Partial Undo and Close, its labels the string table's", async () => {
  const restore = withFonts();
  try {
    const { running, game, open, shown, labels } = await withMenu({
      puzzleId: "challenge100",
    });
    ok(!shown());
    open();
    deepEqual(game.calls, ["settings pressed", "button released"]);
    deepEqual(played, [PUSH]);
    ok(shown());
    deepEqual(labels(), [
      "Training (table)",
      "Sound: ON",
      "Partial Undo: OFF",
      "Close",
    ]);
    deepEqual(game.touches, [], "no touch reaches the board");
    running.stop();
  } finally {
    restore();
  }
});

test("an online game's menu while it's going: Replay, then Resign - Replay warning that it resets the turn once there's something to undo", async () => {
  const restore = withFonts();
  try {
    const { running, game, open, labels } = await withMenu(ONLINE);
    open();
    deepEqual(labels(), [
      "Replay",
      "Resign",
      "Training (table)",
      "Sound: ON",
      "Partial Undo: OFF",
      "Close",
    ]);
    // Made afresh each time it opens.
    game.undoable = true;
    open();
    deepEqual(labels().slice(0, 2), ["Replay (Resets Actions)", "Resign"]);
    running.stop();
  } finally {
    restore();
  }
});

test("an online game's menu once it's over - opened finished, or won from this board - has Delete and Rematch in Resign's place", async () => {
  const restore = withFonts();
  try {
    const finished = await withMenu({ ...ONLINE, ending: "defeat" });
    finished.open();
    deepEqual(finished.labels(), [
      "Replay",
      "Delete",
      "Rematch",
      "Training (table)",
      "Sound: ON",
      "Partial Undo: OFF",
      "Close",
    ]);
    finished.running.stop();

    // A turn that won it, sent from this board.
    const won = await withMenu({
      ...ONLINE,
      submit: async () => ({
        tiles: { rack: [], deck: [] },
        ending: "victory",
      }),
    });
    won.game.winning = true;
    won.open();
    deepEqual(won.labels().slice(0, 2), ["Replay", "Resign"]);
    won.press("Close");
    won.input.down(700, 650);
    won.input.up(700, 650);
    won.element.querySelector<HTMLElement>(".submit-confirm-submit")!.click();
    await settle();
    deepEqual(won.game.sent.slice(-1), ["ended in victory"]);
    won.open();
    deepEqual(won.labels().slice(0, 3), ["Replay", "Delete", "Rematch"]);
    won.running.stop();
  } finally {
    restore();
  }
});

test("a finished game no one won opens told so, its menu's Delete and Rematch as any finished game's", async () => {
  const restore = withFonts();
  try {
    const b = await withMenu({ ...ONLINE, yourTurn: false, ending: null });
    deepEqual(b.game.sent, ["ended in null"]);
    b.open();
    deepEqual(b.labels().slice(0, 3), ["Replay", "Delete", "Rematch"]);
    b.running.stop();
  } finally {
    restore();
  }
});

test("Rematch: sounds, takes the menu away at once, and asks for the rematch - with no rematch to ask for, it only goes", async () => {
  const restore = withFonts();
  try {
    let asked = 0;
    const board = await withMenu({
      ...ONLINE,
      ending: "victory",
      rematch: () => asked++,
    });
    board.open();
    played.length = 0;
    board.press("Rematch");
    deepEqual(played, [PUSH]);
    ok(!board.shown());
    ok(!board.closing(), "no fade");
    equal(asked, 1);
    board.running.stop();

    const none = await withMenu({ ...ONLINE, ending: "victory" });
    none.open();
    none.press("Rematch");
    ok(!none.shown());
    none.running.stop();
  } finally {
    restore();
  }
});

test("Sound turns the home screen's sound setting over and says so: off silently, on heard", async () => {
  const restore = withFonts();
  try {
    const { running, open, press, labels } = await withMenu({
      puzzleId: "challenge100",
    });
    open();
    played.length = 0;
    press("Sound: ON");
    equal(soundOn(), false);
    equal(localStorage.getItem("SoundsEnabled"), "false");
    deepEqual(played, [], "turned off before its sound");
    deepEqual(labels()[1], "Sound: OFF (table)");

    // Opened again, it reads the setting afresh.
    open();
    deepEqual(labels()[1], "Sound: OFF (table)");
    deepEqual(played, [], "Settings is silent too, with sound off");
    press("Sound: OFF (table)");
    equal(soundOn(), true);
    deepEqual(played, [PUSH], "turned on before its sound");
    deepEqual(labels()[1], "Sound: ON");
    running.stop();
  } finally {
    localStorage.removeItem("SoundsEnabled");
    restore();
  }
});

/** Resign's confirmation, on `element`'s board: whether it's up, what it says, and a press of a button. */
const resignPopup = (element: HTMLElement) => {
  const box = element.querySelector<HTMLElement>("#submit-confirm")!;
  const find = (part: string) =>
    box.querySelector<HTMLElement>(`.submit-confirm-${part}`)!;
  return {
    shown: () => box.classList.contains("visible"),
    says: () =>
      ["text", "submit", "cancel"].map((part) => find(part).textContent),
    press: (which: "submit" | "cancel") => find(which).click(),
  };
};

test("Resign: sounds, takes the menu away at once and asks to confirm it; Cancel resigns nothing, and confirmed it's over as the server says - the player's defeat, or no one's - with the menu's Delete and Rematch and a Next Game to go to", async () => {
  const restore = withFonts();
  try {
    for (const ending of ["defeat", null] as const) {
      let asked = 0;
      let answer!: (resigned: { ending: "defeat" | null }) => void;
      const b = await withMenu({
        ...ONLINE,
        resign: () => {
          asked++;
          return new Promise((resolve) => (answer = resolve));
        },
        nextGame: async () => () => {},
      });
      const popup = resignPopup(b.element);
      b.open();
      played.length = 0;
      b.press("Resign");
      ok(!b.shown());
      ok(!b.closing(), "no fade");
      ok(popup.shown());
      deepEqual(popup.says(), ["", "Resign", "Cancel"]);
      popup.press("cancel");
      ok(!popup.shown());
      equal(asked, 0);
      deepEqual(played, [
        PUSH,
        `HeroAcademySteam/data/${SUBMIT_SOUNDS.cancel}`,
      ]);

      b.open();
      b.press("Resign");
      played.length = 0;
      popup.press("submit");
      deepEqual(played, [`HeroAcademySteam/data/${RESIGN_SOUND}`]);
      ok(!popup.shown());
      equal(asked, 1);
      await settle();
      deepEqual(b.game.sent, [], "not until the server's said so");
      answer({ ending });
      await settle();
      deepEqual(b.game.sent, [`resigned in ${ending}`]);
      ok(!popup.shown());
      ok(b.game.nextGameShown);
      b.open();
      deepEqual(b.labels().slice(0, 3), ["Replay", "Delete", "Rematch"]);
      b.running.stop();
    }
  } finally {
    restore();
  }
});

test("Resign that couldn't be says why on its confirmation, the game going on, and can be tried again", async () => {
  const restore = withFonts();
  try {
    const answers = ["Failed to resign.", { ending: "defeat" as const }];
    const b = await withMenu({
      ...ONLINE,
      resign: async () => answers.shift()!,
    });
    const popup = resignPopup(b.element);
    b.open();
    b.press("Resign");
    popup.press("submit");
    await settle();
    ok(popup.shown());
    deepEqual(popup.says(), ["Failed to resign.", "Resign", "Cancel"]);
    deepEqual(b.game.sent, []);
    b.open();
    equal(b.labels()[1], "Resign");
    popup.press("submit");
    await settle();
    deepEqual(b.game.sent, ["resigned in defeat"]);
    b.running.stop();
  } finally {
    restore();
  }
});

test("Replay, Delete, Training and Partial Undo sound and say they aren't built yet, leaving the menu up", async () => {
  const restore = withFonts();
  try {
    const going = await withMenu(ONLINE);
    going.open();
    for (const [label, message] of [
      ["Replay", GAME_MENU_NOT_BUILT.replay],
      ["Training (table)", GAME_MENU_NOT_BUILT.training],
      ["Partial Undo: OFF", GAME_MENU_NOT_BUILT.partialUndo],
    ] as const) {
      played.length = 0;
      going.press(label);
      deepEqual(played, [PUSH], label);
      equal(going.toast().textContent, message);
      ok(going.toast().classList.contains("visible"));
      ok(going.shown(), label);
    }
    going.running.stop();

    const over = await withMenu({ ...ONLINE, ending: "defeat" });
    over.open();
    over.press("Delete");
    equal(over.toast().textContent, GAME_MENU_NOT_BUILT.delete);
    ok(over.shown());
    over.running.stop();
    deepEqual(GAME_MENU_NOT_BUILT, {
      replay: "Replay isn't built yet.",
      delete: "Deleting a game isn't built yet.",
      training: "Training isn't built yet.",
      partialUndo: "Partial Undo isn't built yet.",
    });
  } finally {
    restore();
  }
});

test("Close sounds and fades the menu out over 0.15s, then it's gone; opened again mid-fade, it stays", async () => {
  const restore = withFonts();
  try {
    const { running, open, press, shown, closing } = await withMenu({
      puzzleId: "challenge100",
    });
    mock.timers.enable({ apis: ["setTimeout"] });
    open();
    played.length = 0;
    press("Close");
    deepEqual(played, [PUSH]);
    ok(shown() && closing(), "fading");
    mock.timers.tick(GAME_MENU_FADE_MS - 1);
    ok(shown());
    mock.timers.tick(1);
    ok(!shown() && !closing());

    open();
    press("Close");
    open();
    ok(shown() && !closing());
    mock.timers.tick(GAME_MENU_FADE_MS);
    ok(shown(), "the fade that was under way doesn't take it");
    running.stop();
  } finally {
    restore();
  }
});

// --- The reinforcements list ---------------------------------------------

const LIST_OPENS = "HeroAcademySteam/data/sound/UI_Game_UI_Select_Generic.mp3";
const LIST_CLOSES = "HeroAcademySteam/data/sound/UI_PlayerCard_Dismiss.mp3";

/** An online game's board, Ada's against Bob, and its reinforcements list. */
async function withList(over: Partial<GameOptions> = {}) {
  const element = boardScreen();
  const b = await onlineBoard(async () => "never", {
    screen: { element, leave: () => {}, replaceWith: () => {} },
    playerName: "Ada_99",
    opponentName: "Bob",
    tiles: { rack: ["knight"], deck: ["archer"] },
    opponentTiles: ["orc", "orc"],
    ...over,
  });
  b.game.rack = ["knight", null];
  b.game.chest = ["archer", "knight"];
  const list = element.querySelector<HTMLElement>("#reinforcements")!;
  return {
    ...b,
    list,
    open: () => list.classList.contains("visible"),
    title: () => list.querySelector(".reinforcements-title")!.textContent,
    pictures: () =>
      [...list.querySelectorAll("img")].map((img) => [
        img.getAttribute("src"),
        img.alt,
      ]),
  };
}
const MINE = [
  ["HeroAcademySteam/data/UI/Knight-hd.png", "Knight (table)"],
  ["HeroAcademySteam/data/UI/Knight-hd.png", "Knight (table)"],
  ["HeroAcademySteam/data/UI/Archer-hd.png", "archer"],
];
const THEIRS = [
  ["HeroAcademySteam/data/UI/Orc-hd.png", "orc"],
  ["HeroAcademySteam/data/UI/Orc-hd.png", "orc"],
];

test("an avatar tapped opens its player's reinforcements with a sound: the player's own rack and door as they are now, the opponent's as the server sent them, side 1's turned round; the X closes it with its own sound", async () => {
  const restore = withFonts();
  try {
    const { running, game, input, list, open, title, pictures } =
      await withList();
    played.length = 0;
    input.down(350, 50);
    ok(input.captured());
    ok(!open(), "not until it's let go");
    input.move(360, 60);
    input.up(360, 60);
    ok(!input.captured());
    ok(open());
    equal(title(), "Reinforcements (table): Ada_99");
    deepEqual(pictures(), MINE);
    ok(!list.classList.contains("mirrored"));
    deepEqual(played, [LIST_OPENS]);

    list.querySelector<HTMLElement>(".reinforcements-close")!.click();
    deepEqual(played, [LIST_OPENS, LIST_CLOSES]);
    ok(list.classList.contains("closing"));

    input.down(550, 50);
    input.up(550, 50);
    equal(title(), "Reinforcements (table): Bob");
    deepEqual(pictures(), THEIRS);
    ok(list.classList.contains("mirrored"));
    // The board heard none of it.
    deepEqual(game.calls, []);
    deepEqual(game.touches, []);
    running.stop();
  } finally {
    restore();
  }
});

test("from the away side, the player's own avatar is the right one, and the opponent's the left", async () => {
  const restore = withFonts();
  try {
    const { running, input, list, title, pictures } = await withList({
      player: 1,
    });
    input.down(550, 50);
    input.up(550, 50);
    equal(title(), "Reinforcements (table): Ada_99");
    deepEqual(pictures(), MINE);
    ok(list.classList.contains("mirrored"));
    input.down(350, 50);
    input.up(350, 50);
    equal(title(), "Reinforcements (table): Bob");
    deepEqual(pictures(), THEIRS);
    ok(!list.classList.contains("mirrored"));
    running.stop();
  } finally {
    restore();
  }
});

test("an avatar held 0.6s opens the list with no sound, and its release does nothing more", async () => {
  const restore = withFonts();
  try {
    const { running, input, open, pictures } = await withList();
    mock.timers.enable({ apis: ["setTimeout"] });
    played.length = 0;
    input.down(550, 50);
    mock.timers.tick(599);
    ok(!open());
    mock.timers.tick(1);
    ok(open());
    deepEqual(pictures(), THEIRS);
    input.up(550, 50);
    ok(!input.captured());
    deepEqual(played, []);
    running.stop();
  } finally {
    restore();
  }
});

test("an avatar slid off, or its press taken away, opens nothing", async () => {
  const restore = withFonts();
  try {
    const { running, input, open } = await withList();
    mock.timers.enable({ apis: ["setTimeout"] });
    played.length = 0;
    // Off it - even onto the other one, or back again.
    input.down(350, 50);
    input.move(550, 50);
    input.move(350, 50);
    mock.timers.tick(600);
    input.up(350, 50);
    ok(!open());
    input.down(350, 50);
    input.loseCapture();
    input.cancel(350, 50);
    mock.timers.tick(600);
    ok(!open());
    deepEqual(played, []);
    running.stop();
  } finally {
    restore();
  }
});

test("the lists open on the opponent's turn and once the game's over, but not while a turn plays back", async () => {
  const restore = withFonts();
  try {
    for (const over of [
      { yourTurn: false },
      { yourTurn: false, ending: "defeat" },
    ] as const) {
      const { running, input, open } = await withList(over);
      input.down(350, 50);
      input.up(350, 50);
      ok(open());
      running.stop();
    }
    const { running, game, input, open } = await withList();
    game.replaying = true;
    input.down(350, 50);
    input.up(350, 50);
    ok(!open());
    running.stop();
  } finally {
    restore();
  }
});

test("both players' pictures are in before the board is, each once; an opponent with no team yet has an empty list", async () => {
  const restore = withFonts();
  try {
    const { running } = await withList();
    deepEqual(art.filter((url) => /Knight|Archer|Orc/.test(url)).sort(), [
      "HeroAcademySteam/data/UI/Archer-hd.png",
      "HeroAcademySteam/data/UI/Knight-hd.png",
      "HeroAcademySteam/data/UI/Orc-hd.png",
    ]);
    running.stop();
    const none = await withList({ opponentTiles: undefined });
    none.input.down(550, 50);
    none.input.up(550, 50);
    ok(none.open());
    deepEqual(none.pictures(), []);
    none.running.stop();
  } finally {
    restore();
  }
});

// --- The action-point wheel ---------------------------------------------

test("the wheel: a tap undoes one action; a hold resets the turn, and its release does nothing more", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { running, game, input } = await started({ puzzleId: "challenge100" });
  input.down(850, 650);
  ok(input.captured());
  input.up(850, 650);
  ok(!input.captured());
  input.down(850, 650);
  mock.timers.tick(AP_WHEEL_LONG_PRESS_MS);
  input.up(850, 650);
  deepEqual(game.calls, ["wheel tapped", "wheel held"]);
  running.stop();
});

test("the wheel: sliding off, or a cancelled press, does neither", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { running, game, input } = await started({ puzzleId: "challenge100" });
  input.down(850, 650);
  input.move(860, 660); // still on it
  input.move(500, 300); // off it
  input.up(500, 300);
  input.down(850, 650);
  input.loseCapture();
  input.cancel(850, 650);
  mock.timers.tick(AP_WHEEL_LONG_PRESS_MS);
  deepEqual(game.calls, []);
  running.stop();
});

// --- The dock and the board ---------------------------------------------

test("the dock: a tile dragged out follows the pointer once it's moved far enough, and drops where it's let go", async () => {
  const { running, game, input } = await started({ puzzleId: "challenge100" });
  input.down(250, 650); // slot 2
  ok(input.captured());
  input.move(252, 652); // too little to be a drag
  input.move(250, 500);
  input.up(260, 400);
  ok(!input.captured());
  deepEqual(game.calls, [
    "drag slot 2 from 250,650",
    "drag to 250,500",
    "drop at 260,400",
  ]);
  running.stop();
});

test("the dock: a tile pressed and let go without moving is a tap on it", async () => {
  const { running, game, input } = await started({ puzzleId: "challenge100" });
  input.down(150, 650);
  input.up(150, 650);
  deepEqual(game.calls, [
    "drag slot 1 from 150,650",
    "drop at 150,650 (a tap)",
  ]);
  running.stop();
});

test("the board: a tap clicks the tile under it; a drag across it clicks nothing", async () => {
  const { running, game, input } = await started({ puzzleId: "challenge100" });
  input.move(450, 250); // hovering, nothing pressed
  input.up(450, 250); // a release with no press
  input.down(450, 250);
  ok(!input.captured());
  input.up(450, 250);
  input.down(450, 250);
  input.move(650, 250);
  input.up(650, 250);
  deepEqual(game.calls, ["tile 4,2"]);
  running.stop();
});

test("the board and the dock: a press is a touch where it began, ending as a tap, a drag, or cancelled", async () => {
  const { running, game, input } = await started({ puzzleId: "challenge100" });
  input.down(450, 250); // the board
  deepEqual(game.touches, ["on tile 4,2"]);
  input.move(650, 250);
  input.up(650, 250);
  input.down(250, 650); // the dock
  input.up(250, 650);
  input.down(450, 250);
  input.cancel(450, 250);
  deepEqual(game.touches, [
    "on tile 4,2",
    "let go",
    "on slot 2",
    "tap",
    "on tile 4,2",
    "let go",
  ]);
  running.stop();
});

test("once the board is locked by a win, no press starts anything: not the back button, the wheel, the board or the dock", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { running, game, input } = await started({ puzzleId: "challenge100" });
  game.boardLocked = true;
  // A tap on each, then a long hold on the wheel; the back button last,
  // since it would leave.
  for (const [x, y] of [
    [850, 650], // the wheel
    [450, 250], // the board
    [250, 650], // the dock
    [700, 50], // Settings
    [50, 50], // the back button
  ] as const) {
    input.down(x, y);
    ok(!input.captured());
    input.up(x, y);
  }
  input.down(850, 650);
  mock.timers.tick(5000);
  input.up(850, 650);
  deepEqual(game.calls, []);
  deepEqual(game.touches, []);
  running.stop();
});

test("the back button and the wheel keep their presses to themselves: no touch", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { running, game, input } = await started({ puzzleId: "challenge100" });
  input.down(850, 650); // the wheel
  input.up(850, 650);
  input.down(50, 50); // the back button
  input.cancel(50, 50);
  deepEqual(game.touches, []);
  running.stop();
});

// --- The end-of-challenge card ------------------------------------------

test("a win: a large Next Challenge over a small Back arrive with the sting; on the app's board, Back leaves", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  let leaves = 0;
  const element = boardScreen();
  const { running, game } = await started({
    puzzleId: "challenge100",
    screen: { element, leave: () => leaves++, replaceWith: () => {} },
  });
  game.onGameOver!("victory");
  mock.timers.tick(2499);
  await settle();
  deepEqual(cardButtons(element), []);
  mock.timers.tick(1);
  await settle();
  deepEqual(card(element), ["Next Challenge (large)", "Back (small)"]);

  // Heard the moment it's pressed, not once it has loaded: startGame
  // decoded it along with the board.
  cardButtons(element)[1].click();
  equal(leaves, 1);
  deepEqual(played, ["HeroAcademySteam/data/sound/UI_Front_End_Select.mp3"]);
  running.stop();
});

test("the card needs nothing loaded as it comes up: its art and where it leads come in with the board", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const element = boardScreen();
  const { running, game } = await started({
    puzzleId: "challenge100",
    screen: { element, leave: () => {}, replaceWith: () => {} },
  });
  deepEqual(art, [
    "HeroAcademySteam/data/UI/Button-290-hd.png",
    "HeroAcademySteam/data/UI/Button-290-Glow-hd.png",
    "HeroAcademySteam/data/UI/Button-186-hd.png",
    "HeroAcademySteam/data/UI/Button-186-Glow-hd.png",
  ]);
  ok(fetched.includes(PATHS.challengeCategories));
  ok(fetched.includes(PATHS.tutorialCategories));
  fetched.length = 0;
  game.onGameOver!("victory");
  mock.timers.tick(2500);
  await settle();
  deepEqual(card(element), ["Next Challenge (large)", "Back (small)"]);
  deepEqual(fetched, []);
  running.stop();
});

test("a win: on the app's board, Next Challenge has the next board put in its place, with its own press sound", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const element = boardScreen();
  const replacedWith: unknown[] = [];
  const { running, game } = await started({
    puzzleId: "challenge100",
    screen: {
      element,
      leave: () => {},
      replaceWith: (route) => replacedWith.push(route),
    },
  });
  game.onGameOver!("victory");
  mock.timers.tick(2500);
  await settle();
  const nav = watchNavigation();
  try {
    cardButtons(element)[0].click();
    deepEqual(replacedWith, [
      { screen: "board", pack: "meet-team-fortress", puzzle: "challenge108" },
    ]);
    equal(nav.sentTo(), ""); // no page load
    // Heard the moment it's pressed: decoded along with the board too.
    deepEqual(played, ["HeroAcademySteam/data/sound/Game_Submit_Round.mp3"]);
  } finally {
    nav.restore();
    running.stop();
  }
});

test("a win: on a dev rig, Next Challenge loads the next board's page", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { running, game } = await started({ puzzleId: "challenge100" });
  game.onGameOver!("victory");
  mock.timers.tick(2500);
  await settle();
  const nav = watchNavigation();
  try {
    cardButtons(document)[0].click();
    equal(
      nav.sentTo(),
      "index.html?screen=board&pack=meet-team-fortress&id=challenge108",
    );
  } finally {
    nav.restore();
    running.stop();
  }
});

test("a win: in the tutorials, the large button says Next Tutorial", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { running, game } = await started({ puzzleId: "puzzle001" });
  game.onGameOver!("victory");
  mock.timers.tick(2500);
  await settle();
  deepEqual(card(document), ["Next Tutorial (large)", "Back (small)"]);
  running.stop();
});

test("a win: the last of a division has only a small Continue - which on a dev rig loads the list", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { running, game } = await started({ puzzleId: "challenge108" });
  game.onGameOver!("victory");
  mock.timers.tick(2500);
  await settle();
  deepEqual(card(document), ["Continue (small)"]);
  const nav = watchNavigation();
  try {
    cardButtons(document)[0].click();
    equal(nav.sentTo(), "index.html?screen=challenges&pack=meet-team-fortress");
  } finally {
    nav.restore();
    running.stop();
  }
});

test("the card: a loss brings none, an undo takes it away, and one still to come is called off", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { running, game } = await started({ puzzleId: "challenge100" });
  game.onGameOver!("defeat");
  game.onGameOver!("victory");
  mock.timers.tick(2500);
  await settle();
  equal(cardButtons(document).length, 2);

  game.onGameOver!(null); // undone, back in play
  equal(cardButtons(document).length, 0);

  game.onGameOver!("victory");
  game.onGameOver!(null); // undone before the card came
  mock.timers.tick(2500);
  await settle();
  equal(cardButtons(document).length, 0);

  game.onGameOver!("victory");
  running.stop(); // the board left before the card came
  mock.timers.tick(2500);
  await settle();
  equal(cardButtons(document).length, 0);
});

// --- The unit bio -------------------------------------------------------

test("a touch that isn't a double tap goes on to the board, having been checked for one", async () => {
  const { game, input } = await started();
  input.down(300, 200);
  deepEqual(game.bioCalls, ["dismiss", "double tap at 300,200"]);
  deepEqual(game.touches, ["on tile 3,2"]);
  input.up(300, 200);
  deepEqual(game.calls, ["tile 3,2"]);
  deepEqual(
    game.bioCalls,
    ["dismiss", "double tap at 300,200"],
    "a touch doesn't report as the mouse",
  );
});

test("a double tap takes its press: nothing on the board or the rack hears it, nor its release", async () => {
  const { game, input } = await started();
  game.doubleTap = true;
  input.down(300, 200);
  input.up(300, 200);
  input.down(100, 700);
  input.up(100, 700);
  deepEqual(game.touches, []);
  deepEqual(game.calls, []);
});

for (const won of [false, true]) {
  test(`an open bio takes a press ahead of everything${won ? ", even on a won board" : ""}, and it isn't a double tap`, async () => {
    const { game, input } = await started();
    game.bioOpen = true;
    game.boardLocked = won;
    for (const [x, y] of [
      [50, 50], // the back button
      [850, 650], // the wheel
      [300, 200], // the board
      [100, 700], // the rack
    ] as const) {
      input.down(x, y);
      input.up(x, y);
    }
    deepEqual(game.bioCalls, ["dismiss", "dismiss", "dismiss", "dismiss"]);
    deepEqual(game.touches, []);
    deepEqual(game.calls, []);
  });
}

test("a won board with no bio open doesn't check for a double tap", async () => {
  const { game, input } = await started();
  game.boardLocked = true;
  input.down(300, 200);
  deepEqual(game.bioCalls, ["dismiss"]);
});

test("the back button and the wheel keep their presses from the double tap", async () => {
  const { game, input } = await started();
  input.down(50, 50);
  input.up(50, 900);
  input.down(850, 650);
  input.up(850, 650);
  deepEqual(game.bioCalls, ["dismiss", "dismiss"]);
});

test("a mouse's left press is a touch, but never a double tap", async () => {
  const { game, input } = await started();
  input.mouse("down", 300, 200, { button: 0, buttons: 1 });
  deepEqual(game.bioCalls, ["mouse at 300,200 up", "dismiss"]);
  deepEqual(game.touches, ["on tile 3,2"]);
  input.mouse("up", 300, 200, { button: 0, buttons: 0 });
  deepEqual(game.calls, ["tile 3,2"]);
});

test("a mouse's right press isn't a touch: it only reports, and keeps hold of the mouse for its release", async () => {
  const { game, input } = await started();
  input.mouse("down", 300, 200, { button: 2, buttons: 2 });
  deepEqual(game.bioCalls, ["mouse at 300,200 held", "dismiss"]);
  deepEqual(game.touches, []);
  equal(input.captured(), true);
  input.mouse("up", 300, 200, { button: 2, buttons: 0 });
  deepEqual(game.calls, []);
  equal(game.bioCalls.at(-1), "mouse at 300,200 up");
});

test("on a won board neither button takes hold of the mouse or touches anything", async () => {
  const { game, input } = await started();
  game.boardLocked = true;
  input.mouse("down", 300, 200, { button: 2, buttons: 2 });
  equal(input.captured(), false);
  input.mouse("up", 300, 200, { button: 2, buttons: 0 });
  input.mouse("down", 300, 200, { button: 0, buttons: 1 });
  equal(input.captured(), false);
  input.mouse("up", 300, 200, { button: 0, buttons: 0 });
  deepEqual(game.touches, []);
  deepEqual(game.calls, []);
});

test("a right press from before the win keeps reporting until it's let go, wherever the mouse has got to", async () => {
  const { game, input } = await started();
  input.mouse("down", 300, 200, { button: 2, buttons: 2 });
  equal(input.captured(), true);
  game.boardLocked = true;
  input.mouse("move", 500, 200, { buttons: 2 });
  equal(game.bioCalls.at(-1), "mouse at 500,200 held");
  input.mouse("up", 900, 900, { button: 2, buttons: 0 });
  equal(game.bioCalls.at(-1), "mouse at 900,900 up");
});

test("the middle button isn't a touch either", async () => {
  const { game, input } = await started();
  input.mouse("down", 300, 200, { button: 1, buttons: 4 });
  deepEqual(game.touches, []);
  deepEqual(game.bioCalls, ["mouse at 300,200 up", "dismiss"]);
});

test("every mouse move reports where it is and whether the right button's down, in or out of a press", async () => {
  const { game, input } = await started();
  input.mouse("move", 100, 100);
  input.mouse("move", 200, 100, { buttons: 2 });
  input.mouse("down", 200, 100, { button: 0, buttons: 3 });
  input.mouse("move", 200, 300, { buttons: 3 });
  deepEqual(game.bioCalls, [
    "mouse at 100,100 up",
    "mouse at 200,100 held",
    "mouse at 200,100 held",
    "dismiss",
    "mouse at 200,300 held",
  ]);
});

test("a touch moving reports nothing", async () => {
  const { game, input } = await started();
  input.move(100, 100);
  deepEqual(game.bioCalls, []);
});

test("the mouse leaving the board reports its buttons, and a cancelled press its own", async () => {
  const { game, input } = await started();
  input.mouse("leave", 950, 100);
  equal(game.bioCalls.at(-1), "mouse at 950,100 up");
  input.mouse("cancel", 300, 200);
  equal(game.bioCalls.at(-1), "mouse at 300,200 up");
});

test("the browser's own right-click menu stays out of the way on the board", async () => {
  const { game } = await started();
  const menu = new Event("contextmenu", { cancelable: true, bubbles: true });
  game.canvas.dispatchEvent(menu);
  equal(menu.defaultPrevented, true);
});
