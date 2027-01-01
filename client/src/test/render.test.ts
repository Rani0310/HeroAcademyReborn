import { test } from "node:test";
import { deepEqual, equal, ok, throws } from "node:assert/strict";

import type { Board, Unit } from "@heroacademy/rules";
import { measureBitmapText } from "@heroacademy/assets";
import type { BitmapFont } from "@heroacademy/assets";
import { OVER_UNITS, ROW_Z, Renderer } from "../render.js";
import type {
  HudButtonDraw,
  AuraDraw,
  PlayerBannerDraw,
  PlayerBannerSide,
  RenderState,
  UnitBioArt,
  UnitBioDraw,
} from "../render.js";
import type { PuppetPart, PuppetPose } from "../puppet-loader.js";
import {
  CHAIN_LENGTH_SCALE_PER_POINT,
  CHAIN_LIFT_POINTS,
  LAUNCH_SPRITE_ROTATION_DEG,
} from "../chain-visuals.js";
import { BANNER_MARGIN_POINTS } from "../big-attack-banner.js";
import { unitBioContent } from "../unit-bio.js";
import type { BioContent, BioFacts } from "../unit-bio.js";
import { contextFor } from "./test-setup.js";

// Most tests draw on a 1600x1000 canvas over an 8x5 board with no board
// art: the flat grid, where every tile is a 200px square. A puppet on any
// tile is then drawn at 2 canvas pixels per puppet unit, and every point
// below can be worked out by hand. Rows count up from the bottom edge (the
// row nearest the camera), as puzzle files do.

interface Call {
  method: string;
  args: unknown[];
}

/** A loaded image of the given size. `name` only labels failure messages. */
function image(name: string, w = 100, h = 100): HTMLImageElement {
  return {
    name,
    naturalWidth: w,
    naturalHeight: h,
    width: w,
    height: h,
  } as unknown as HTMLImageElement;
}

function pose(
  img: HTMLImageElement,
  over: Partial<PuppetPart> = {},
): PuppetPose {
  return [{ image: img, ops: [], alpha: 1, ...over }];
}

let nextUnitId = 1;
function unit(x: number, y: number, over: Partial<Unit> = {}): Unit {
  return {
    id: nextUnitId++,
    typeName: "test",
    stats: {},
    player: 0,
    x,
    y,
    maxHp: 100,
    hp: 100,
    knockedOut: false,
    buffs: [],
    soulsConsumed: 0,
    charge: 0,
    linkedTo: null,
    ...over,
  } as unknown as Unit;
}

function state(over: Partial<RenderState> = {}): RenderState {
  return {
    units: [],
    moveRange: new Set(),
    attackTargets: [],
    blockedTargets: [],
    healTargets: [],
    allyAbilityTargets: [],
    lungeTargets: [],
    raiseTargets: [],
    bodyDeployTargets: [],
    selectedUnit: null,
    poses: new Map(),
    visualPositions: new Map(),
    tileGlow: new Map(),
    unitOpacity: new Map(),
    facings: new Map(),
    artOffsets: new Map(),
    unitScales: new Map(),
    unitHops: new Map(),
    auraPoses: new Map(),
    boardImage: null,
    moveHighlightImage: null,
    premiumTiles: [],
    premiumTileImages: new Map(),
    deployZone: [],
    deployZoneImage: null,
    deployTargets: new Set(),
    tileRackImage: null,
    hand: [],
    handIsUnit: [],
    handPoses: new Map(),
    handFacing: 1,
    handDrag: null,
    healthBarOpacity: new Map(),
    helperIcons: new Map(),
    helperIconOpacity: 0,
    displayHp: new Map(),
    effectHp: new Map(),
    healthBarImages: {
      background: null,
      main: null,
      effect: null,
      lowWarning: null,
      debuff: null,
    },
    healthBarLoss: new Map(),
    attackTargetRingImage: null,
    healTargetRingImage: null,
    allyTargetRingImage: null,
    raiseTargetRingImage: null,
    blockedTargetImage: null,
    animMs: 0,
    castEffects: [],
    switches: [],
    trains: [],
    smokePuffs: [],
    projectiles: [],
    chainBolts: [],
    linkBeams: [],
    effectFlashes: [],
    flyouts: [],
    healCrosses: [],
    healCrossImage: null,
    banners: [],
    door: null,
    tileFlights: [],
    apWheel: null,
    resetFlash: null,
    hudButtons: [],
    playerBanner: null,
    unitBios: [],
    arrow: null,
    gameOverEffects: [],
    ...over,
  };
}

/** A renderer on a fresh canvas; `draw` renders one frame and returns just that frame's context calls. */
function setup(opts: { width?: number; height?: number; board?: Board } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = opts.width ?? 1600;
  canvas.height = opts.height ?? 1000;
  const renderer = new Renderer(canvas, opts.board ?? { width: 8, height: 5 });
  const ctx = contextFor.get(canvas)!;
  const draw = (over: Partial<RenderState> = {}): Call[] => {
    ctx.calls.length = 0;
    renderer.draw(state(over));
    return ctx.calls;
  };
  return { renderer, draw, ctx };
}

// Where things land on the flat 8x5 grid.
/** Tile (x, y)'s centre. */
const centre = (x: number, y: number) => [
  x * 200 + 100,
  1000 - (y + 0.5) * 200,
];

function near(actual: unknown, expected: number, label = ""): void {
  ok(
    typeof actual === "number" && Math.abs(actual - expected) < 1e-6,
    `${label} ${String(actual)} ≉ ${expected}`,
  );
}

function nearAll(
  actual: readonly unknown[],
  expected: readonly number[],
  label = "",
): void {
  equal(
    actual.length,
    expected.length,
    `${label} ${JSON.stringify(actual)} vs ${JSON.stringify(expected)}`,
  );
  expected.forEach((e, i) =>
    near(actual[i], e, `${label} [${i}] of ${JSON.stringify(actual)}:`),
  );
}

/** The arguments (after the image) of every drawImage of `img`. */
function drawsOf(calls: Call[], img: unknown): unknown[][] {
  return calls
    .filter((c) => c.method === "drawImage" && c.args[0] === img)
    .map((c) => c.args.slice(1));
}

/** Where `img` is first drawn in the frame - for draw-order checks. */
function drawIndex(calls: Call[], img: unknown): number {
  const i = calls.findIndex(
    (c) => c.method === "drawImage" && c.args[0] === img,
  );
  ok(i >= 0, `${(img as { name: string }).name} was never drawn`);
  return i;
}

/**
 * Each draw of a puppet part's image, read back from its save() block:
 * the anchor it was translated to, its facing x scale, and its own ops.
 */
function puppetDraws(calls: Call[], img: unknown) {
  return calls.flatMap((c, i) => {
    if (c.method !== "drawImage" || c.args[0] !== img) return [];
    let start = i;
    while (calls[start]!.method !== "save") start--;
    const block = calls
      .slice(start + 1, i)
      .filter((b) => !b.method.startsWith("set:"));
    return [
      {
        saveIndex: start,
        anchor: block[0]!.args,
        scale: block[1]!.args,
        ops: block.slice(2),
      },
    ];
  });
}

/** Every path traced and then ended by `end`, as its list of points. */
function paths(calls: Call[], end: "fill" | "stroke" | "clip"): unknown[][][] {
  const out: unknown[][][] = [];
  let current: unknown[][] = [];
  for (const c of calls) {
    if (c.method === "beginPath") current = [];
    else if (c.method === "moveTo" || c.method === "lineTo")
      current.push(c.args);
    else if (c.method === end) out.push(current);
  }
  return out;
}

function nearPath(
  actual: unknown[][] | undefined,
  expected: number[][],
  label = "",
): void {
  if (!actual) throw new Error(`${label}: no such path`);
  equal(actual.length, expected.length, label);
  expected.forEach((p, i) => nearAll(actual[i]!, p, `${label} point ${i}`));
}

/** Like deepEqual on a run of calls, but numbers only have to be within rounding of each other. */
function nearCalls(actual: Call[], expected: Call[]): void {
  deepEqual(
    actual.map((c) => c.method),
    expected.map((c) => c.method),
  );
  actual.forEach((c, i) => {
    const want = expected[i]!.args;
    equal(c.args.length, want.length, `${c.method} arity`);
    c.args.forEach((arg, j) => {
      if (typeof want[j] === "number") near(arg, want[j], `${c.method}[${j}]`);
      else equal(arg, want[j], `${c.method}[${j}]`);
    });
  });
}

/** Every value assigned to context property `prop`, in order. */
function sets(calls: Call[], prop: string): unknown[] {
  return calls.filter((c) => c.method === `set:${prop}`).map((c) => c.args[0]);
}

/** Every fillRect, with the fillStyle it was drawn in. */
function rects(calls: Call[]): { style: unknown; args: unknown[] }[] {
  let style: unknown;
  const out: { style: unknown; args: unknown[] }[] = [];
  for (const c of calls) {
    if (c.method === "set:fillStyle") style = c.args[0];
    if (c.method === "fillRect") out.push({ style, args: c.args });
  }
  return out;
}

/** Where the two lines p1-p2 and p3-p4 cross. */
function intersect(
  [x1, y1]: number[],
  [x2, y2]: number[],
  [x3, y3]: number[],
  [x4, y4]: number[],
): number[] {
  const d = (x1! - x2!) * (y3! - y4!) - (y1! - y2!) * (x3! - x4!);
  const a = x1! * y2! - y1! * x2!;
  const b = x3! * y4! - y3! * x4!;
  return [
    (a * (x3! - x4!) - (x1! - x2!) * b) / d,
    (a * (y3! - y4!) - (y1! - y2!) * b) / d,
  ];
}

// --- construction and the board ------------------------------------------

test("Renderer: refuses a canvas with no 2D context", () => {
  const canvas = { getContext: () => null } as unknown as HTMLCanvasElement;
  throws(
    () => new Renderer(canvas, { width: 8, height: 5 }),
    /2D canvas context unavailable/,
  );
});

test("draw: with no board art, clears the canvas and draws a flat checkerboard with grid lines", () => {
  const { draw } = setup();
  const calls = draw();
  deepEqual(calls[0], { method: "clearRect", args: [0, 0, 1600, 1000] });

  const fills = paths(calls, "fill");
  equal(fills.length, 40);
  // Tile (0,0) is bottom-left, (7,4) top-right.
  nearPath(fills[0], [
    [0, 1000],
    [200, 1000],
    [200, 800],
    [0, 800],
  ]);
  nearPath(fills[39], [
    [1400, 200],
    [1600, 200],
    [1600, 0],
    [1400, 0],
  ]);
  const colours = sets(calls, "fillStyle");
  deepEqual(colours.slice(0, 3), ["#2b303c", "#262b36", "#2b303c"]);
  equal(colours[8], "#262b36", "the next row starts on the other colour");

  equal(paths(calls, "stroke").length, 40);
  deepEqual(sets(calls, "strokeStyle"), ["#3a3f4b"]);
  equal(calls.filter((c) => c.method === "drawImage").length, 0);
});

test("draw: real board art fills the whole canvas, with no flat grid over it", () => {
  const { draw } = setup();
  const board = image("board", 1024, 768);
  const calls = draw({ boardImage: board });
  deepEqual(drawsOf(calls, board), [[0, 0, 1600, 1000]]);
  equal(paths(calls, "fill").length, 0);
  equal(paths(calls, "stroke").length, 0);
});

test("draw: board art puts the grid on the art's measured floor, in true perspective", () => {
  // Four rows, so the five-row seam correction below doesn't apply.
  const { draw } = setup({
    width: 1024,
    height: 768,
    board: { width: 9, height: 4 },
  });
  const body = image("body");
  const walker = unit(0, 0);
  const calls = draw({
    boardImage: image("board", 1024, 768),
    // No glow art, so each of these tiles is filled as a plain quad.
    moveRange: new Set(["0,3", "8,3", "0,0", "8,0"]),
    units: [walker],
    poses: new Map([[walker.id, pose(body)]]),
    // Standing so its tile's centre lands on the middle of the board.
    visualPositions: new Map([[walker.id, { x: 4, y: 1.5 }]]),
  });
  const [farLeft, farRight, nearLeft, nearRight] = paths(calls, "fill");
  // Each quad is traced from its grid corner (x, y), then (x+1, y),
  // (x+1, y+1), (x, y+1) - and grid y counts up from the near edge.
  nearAll(farLeft![3]!, [86, 150], "far left corner");
  nearAll(farRight![2]!, [934, 150], "far right corner");
  nearAll(nearLeft![0]!, [50, 588], "near left corner");
  nearAll(nearRight![1]!, [975, 588], "near right corner");

  // The middle of the board is where the floor's diagonals cross - a true
  // projective map. Plain bilinear interpolation would put it at the four
  // corners' average instead, about 10px lower.
  const [sprite] = puppetDraws(calls, body);
  nearAll(
    sprite!.anchor,
    intersect([86, 150], [975, 588], [934, 150], [50, 588]),
    "board middle",
  );
});

test("draw: on a five-row board the art's measured row seams set each row's height", () => {
  const { draw } = setup({
    width: 1024,
    height: 768,
    board: { width: 9, height: 5 },
  });
  const body = image("body");
  const walker = unit(0, 0);
  const calls = draw({
    boardImage: image("board", 1024, 768),
    moveRange: new Set(["0,4", "8,0", "0,2"]),
    units: [walker],
    poses: new Map([[walker.id, pose(body)]]),
    // Mid-walk, past the near edge of the board.
    visualPositions: new Map([[walker.id, { x: 0, y: -0.5 }]]),
  });
  const [farLeft, nearRight, middle] = paths(calls, "fill");
  nearAll(farLeft![3]!, [86, 147], "far edge sits on the top seam");
  nearAll(nearRight![1]!, [975, 590], "near edge sits on the bottom seam");
  // Row 2 lies between the measured seams at 396 and 305 - not the evenly
  // spaced rows a perspective divide alone would give.
  near(middle![0]![1], 396, "row 2 near edge");
  near(middle![3]![1], 305, "row 2 far edge");
  // A point past the board's edge is held to the outermost seam.
  near(puppetDraws(calls, body)[0]!.anchor[1], 590, "walker's feet");
});

test("pixelToTile: finds the tile under a point, counting rows up from the bottom edge", () => {
  const { renderer } = setup();
  deepEqual(renderer.pixelToTile(100, 900), { x: 0, y: 0 });
  deepEqual(renderer.pixelToTile(1500, 100), { x: 7, y: 4 });
  deepEqual(renderer.pixelToTile(300, 500), { x: 1, y: 2 });
});

test("pixelToTile: a point on the line between two tiles goes to the first one checked", () => {
  const { renderer } = setup();
  deepEqual(renderer.pixelToTile(200, 900), { x: 0, y: 0 });
});

test("pixelToTile: a point off the board snaps to the nearest tile, the first one on a tie", () => {
  const { renderer } = setup();
  deepEqual(renderer.pixelToTile(-50, -50), { x: 0, y: 4 });
  deepEqual(renderer.pixelToTile(1700, 1100), { x: 7, y: 0 });
  // Exactly between columns 3 and 4.
  deepEqual(renderer.pixelToTile(800, -10), { x: 3, y: 4 });
});

test("pixelToTile: once board art is drawn, uses the art's floor rather than the flat grid", () => {
  const { renderer, draw } = setup({
    width: 1024,
    height: 768,
    board: { width: 9, height: 5 },
  });
  // On the flat grid this point is in tile (1,3).
  deepEqual(renderer.pixelToTile(130, 185), { x: 1, y: 3 });
  draw({ boardImage: image("board", 1024, 768) });
  deepEqual(renderer.pixelToTile(130, 185), { x: 0, y: 4 });
  deepEqual(renderer.pixelToTile(920, 540), { x: 8, y: 0 });
});

// --- ground layer ----------------------------------------------------------

test("draw: the move-range glow art is warped into each glowing tile at its fade's opacity", () => {
  const { draw } = setup();
  const glow = image("glow", 100, 50);
  const calls = draw({
    moveHighlightImage: glow,
    tileGlow: new Map([["1,2", 0.5]]),
    // The glow map is what's drawn; the bare move range isn't.
    moveRange: new Set(["5,0"]),
  });
  nearPath(paths(calls, "clip")[0], [
    [200, 600],
    [400, 600],
    [400, 400],
    [200, 400],
  ]);
  const transform = calls.find((c) => c.method === "setTransform")!;
  nearAll(transform.args, [2, 0, 0, -4, 200, 600]);
  deepEqual(drawsOf(calls, glow), [[0, 0]]);
  deepEqual(sets(calls, "globalAlpha"), [0.5, 1]);
  equal(paths(calls, "fill").length, 40, "only the checkerboard");
});

test("draw: without glow art, the move range is filled in flat blue instead", () => {
  const { draw } = setup();
  const calls = draw({
    moveRange: new Set(["1,2"]),
    tileGlow: new Map([["5,0", 1]]),
  });
  const fills = paths(calls, "fill");
  equal(fills.length, 41);
  nearPath(fills[40], [
    [200, 600],
    [400, 600],
    [400, 400],
    [200, 400],
  ]);
  equal(sets(calls, "fillStyle").at(-1), "rgba(120, 170, 255, 0.35)");
});

test("draw: premium squares get their type's art centred on the tile, even under a unit", () => {
  const { draw } = setup();
  const power = image("power", 100, 50);
  const stub = image("sendtrain", 2, 2);
  const calls = draw({
    premiumTiles: [
      { type: "Power", x: 2, y: 1 },
      { type: "Unknown", x: 3, y: 1 },
      // A 2x2 placeholder texture is skipped rather than drawn as a speck.
      { type: "SendTrain", x: 4, y: 1 },
    ],
    premiumTileImages: new Map([
      ["power", power],
      ["sendtrain", stub],
    ]),
    units: [unit(2, 1)],
  });
  deepEqual(drawsOf(calls, power), [[408, 654, 184, 92]]);
  deepEqual(drawsOf(calls, stub), []);
});

test("draw: a train runs down its column in a straight line from 1.75 lengths behind row 4 to 1.5 past row 0, at the tile's scale, mirrored for player 1", () => {
  const { draw } = setup();
  const loco = image("loco");
  const at = (progress: number, facing: 1 | -1 = 1) =>
    puppetDraws(
      draw({ trains: [{ column: 3, progress, pose: pose(loco), facing }] }),
      loco,
    )[0]!;
  // Column 3's row 4 centre is (700, 100) and row 0's (700, 900): a run of
  // 800px down the screen.
  nearAll(at(0).anchor, [700, 100 - 1.75 * 800]);
  nearAll(at(1).anchor, [700, 900 + 1.5 * 800]);
  // A steady speed: halfway through, 0.375 lengths past row 4.
  nearAll(at(0.5).anchor, [700, 100 + 0.375 * 800]);
  nearAll(at(0.5).scale, [2, 2]);
  nearAll(at(0.5, -1).scale, [-2, 2]);
});

test("draw: on the board's art a train grows as it comes toward the camera, sized by the row it's over", () => {
  const { draw } = setup({ width: 1024, height: 768 });
  const board = image("board", 1024, 768);
  const loco = image("loco");
  const scaleAt = (progress: number) =>
    puppetDraws(
      draw({
        boardImage: board,
        trains: [{ column: 3, progress, pose: pose(loco), facing: 1 }],
      }),
      loco,
    )[0]!.scale[0] as number;
  // Over row 4 (1.75 of the 4.25 lengths in) and over row 0 (2.75 in).
  const far = scaleAt(1.75 / 4.25);
  const nearer = scaleAt(2.75 / 4.25);
  ok(nearer > far * 1.05, `${nearer} vs ${far}`);
});

test("draw: a train goes over the board but under the squares' overlays and every unit", () => {
  const { draw } = setup({ width: 1024, height: 768 });
  const board = image("board", 1024, 768);
  const loco = image("loco");
  const power = image("power", 200, 100);
  const body = image("body");
  const walker = unit(3, 2);
  const calls = draw({
    boardImage: board,
    trains: [{ column: 3, progress: 0.5, pose: pose(loco), facing: 1 }],
    premiumTiles: [{ type: "Power", x: 2, y: 1 }],
    premiumTileImages: new Map([["power", power]]),
    units: [walker],
    poses: new Map([[walker.id, pose(body)]]),
  });
  ok(drawIndex(calls, board) < drawIndex(calls, loco));
  ok(drawIndex(calls, loco) < drawIndex(calls, power));
  ok(drawIndex(calls, power) < drawIndex(calls, body));
});

test("draw: a SendTrain square's switch stands 14 points below its centre, behind a unit on its own square and in front of one a row back", () => {
  const { draw } = setup();
  const lamp = image("lamp");
  const onIt = image("onIt");
  const behind = image("behind");
  const inFront = image("inFront");
  const units = [unit(2, 1), unit(2, 2), unit(2, 0)];
  const calls = draw({
    switches: [{ x: 2, y: 1, pose: pose(lamp) }],
    units,
    poses: new Map([
      [units[0]!.id, pose(onIt)],
      [units[1]!.id, pose(behind)],
      [units[2]!.id, pose(inFront)],
    ]),
  });
  // 14 points = 28 -hd pixels = 28 units, at 2px a unit on this grid.
  const [cx, cy] = centre(2, 1);
  nearAll(puppetDraws(calls, lamp)[0]!.anchor, [cx!, cy! + 56]);
  nearAll(puppetDraws(calls, lamp)[0]!.scale, [2, 2]);
  ok(drawIndex(calls, behind) < drawIndex(calls, lamp));
  ok(drawIndex(calls, lamp) < drawIndex(calls, onIt));
  ok(drawIndex(calls, onIt) < drawIndex(calls, inFront));
});

test("draw: deploy chevrons mark each empty deploy tile, mirrored on the far side's", () => {
  const { draw } = setup();
  const chevron = image("chevron", 100, 50);
  const walker = unit(5, 3);
  const calls = draw({
    deployZoneImage: chevron,
    deployZone: [
      { x: 0, y: 0, player: 0 },
      { x: 1, y: 0, player: 0 },
      { x: 2, y: 0, player: 0 },
      { x: 3, y: 0, player: 0 },
      { x: 7, y: 4, player: 1 },
    ],
    units: [unit(1, 0), unit(2, 0, { knockedOut: true }), walker],
    // Mid-walk, close enough to tile (3,0) to cover it.
    visualPositions: new Map([[walker.id, { x: 2.6, y: 0 }]]),
  });
  deepEqual(drawsOf(calls, chevron), [
    [15, 857.5, 170, 85],
    // A knocked-out unit doesn't cover its tile's chevron.
    [415, 857.5, 170, 85],
    [-85, -42.5, 170, 85],
  ]);
  const mirrored = calls.findIndex((c) => c.method === "scale");
  nearAll(calls[mirrored - 1]!.args, [1500, 100]);
  deepEqual(calls[mirrored]!.args, [-1, 1]);
});

test("draw: with no chevron art the deploy zone is simply not marked", () => {
  const { draw } = setup();
  const calls = draw({ deployZone: [{ x: 0, y: 0, player: 0 }] });
  equal(calls.filter((c) => c.method === "drawImage").length, 0);
});

test("draw: the selected unit's tile is outlined in gold, wherever it is mid-walk", () => {
  const { draw } = setup();
  const selected = unit(0, 0);
  const calls = draw({
    units: [selected],
    selectedUnit: selected,
    visualPositions: new Map([[selected.id, { x: 2.4, y: 1.2 }]]),
  });
  const gold = calls.findIndex(
    (c) => c.method === "set:strokeStyle" && c.args[0] === "#ffd75e",
  );
  ok(gold > 0);
  deepEqual(calls[gold + 1], { method: "set:lineWidth", args: [3] });
  nearPath(paths(calls.slice(gold), "stroke")[0], [
    [400, 800],
    [600, 800],
    [600, 600],
    [400, 600],
  ]);
});

// --- units -----------------------------------------------------------------

test("draw: a unit's puppet stands its art offset from its tile's centre, scaled to the tile and facing its way", () => {
  const { draw } = setup();
  const body = image("body");
  const u = unit(1, 2);
  const calls = draw({
    artOffsets: new Map([[u.id, { x: 5, y: 6.4 }]]),
    units: [u],
    poses: new Map([
      [
        u.id,
        pose(body, {
          ops: [
            { op: "translate", x: 3, y: 4 },
            { op: "rotate", radians: 0.5 },
            { op: "scale", sx: 2, sy: 3 },
          ],
        }),
      ],
    ]),
    facings: new Map<number, 1 | -1>([[u.id, -1]]),
  });
  const [sprite] = puppetDraws(calls, body);
  // 5 units right of the centre and 6.4 below it, at 2px a unit.
  const [cx, cy] = centre(1, 2) as [number, number];
  nearAll(sprite!.anchor, [cx + 10, cy + 12.8]);
  nearAll(sprite!.scale, [-2, 2]);
  deepEqual(sprite!.ops, [
    { method: "translate", args: [3, 4] },
    { method: "rotate", args: [0.5] },
    { method: "scale", args: [2, 3] },
  ]);
  deepEqual(drawsOf(calls, body), [[0, 0]]);
});

test("draw: a unit faces right and is fully opaque by default, and has no sprite until its art loads", () => {
  const { draw } = setup();
  const body = image("body");
  const shown = unit(1, 2);
  const loading = unit(3, 3);
  const blank = unit(4, 3);
  const calls = draw({
    units: [shown, loading, blank],
    poses: new Map([
      [shown.id, pose(body)],
      [blank.id, []],
    ]),
  });
  nearAll(puppetDraws(calls, body)[0]!.scale, [2, 2]);
  nearAll(puppetDraws(calls, body)[0]!.anchor, centre(1, 2), "no offset yet");
  deepEqual(sets(calls, "globalAlpha"), [1, 1, 1]);
  equal(calls.filter((c) => c.method === "drawImage").length, 1);
});

test("draw: a fading unit's parts multiply into its opacity, and a vanished one draws nothing", () => {
  const { draw } = setup();
  const body = image("body");
  const fading = unit(1, 2);
  const gone = unit(3, 3);
  const calls = draw({
    units: [fading, gone],
    poses: new Map([
      [fading.id, pose(body, { alpha: 0.5 })],
      [gone.id, pose(image("gone"))],
    ]),
    unitOpacity: new Map([
      [fading.id, 0.5],
      [gone.id, 0],
    ]),
    // Bars up, as a solid unit would show them - these don't.
    healthBarOpacity: new Map([
      [fading.id, 1],
      [gone.id, 1],
    ]),
  });
  deepEqual(sets(calls, "globalAlpha"), [0.5, 0.25]);
  equal(calls.filter((c) => c.method === "drawImage").length, 1);
  deepEqual(rects(calls), []);
});

test("draw: a unit's auras go behind or in front of it by zOrder, each where its own offset puts it", () => {
  const { draw } = setup();
  const body = image("body");
  const behind = image("behind");
  const front = image("front");
  const top = image("top");
  const u = unit(1, 2);
  const auras: AuraDraw[] = [
    { pose: pose(top), zOrder: 2, at: { x: 0, y: 0 } },
    { pose: [], zOrder: 1, at: { x: 0, y: 0 } },
    { pose: pose(behind), zOrder: -1, at: { x: -3, y: 20 } },
    { pose: pose(front), zOrder: 0, at: { x: 0, y: 0 } },
  ];
  const calls = draw({
    units: [u],
    poses: new Map([[u.id, pose(body)]]),
    artOffsets: new Map([[u.id, { x: 5, y: 6.4 }]]),
    auraPoses: new Map([[u.id, auras]]),
    facings: new Map<number, 1 | -1>([[u.id, -1]]),
  });
  const order = [behind, body, front, top].map((img) => drawIndex(calls, img));
  deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
  // Each from the tile's centre, not from the art's origin, at 2px a unit.
  const [cx, cy] = centre(1, 2) as [number, number];
  nearAll(puppetDraws(calls, body)[0]!.anchor, [cx + 10, cy + 12.8], "the art");
  nearAll(puppetDraws(calls, behind)[0]!.anchor, [cx - 6, cy + 40]);
  nearAll(puppetDraws(calls, front)[0]!.anchor, [cx, cy]);
  nearAll(puppetDraws(calls, top)[0]!.scale, [-2, 2], "auras face with it");
});

test("draw: an aura's squash scales it about its node, leaving the rest of the unit alone", () => {
  const { draw } = setup();
  const u = unit(1, 2);
  const [body, glow] = [image("body"), image("glow")];
  const calls = draw({
    units: [u],
    poses: new Map([[u.id, pose(body)]]),
    artOffsets: new Map([[u.id, { x: 0, y: 0 }]]),
    auraPoses: new Map([
      [
        u.id,
        [
          {
            pose: pose(glow),
            zOrder: 1,
            at: { x: 3, y: 4 },
            squash: { x: 0.5, y: 2, about: { x: 5, y: -15 } },
          },
        ],
      ],
    ]),
  });
  const [cx, cy] = centre(1, 2) as [number, number];
  const part = puppetDraws(calls, glow)[0]!;
  const before = calls
    .slice(0, part.saveIndex)
    .filter((c) => !c.method.startsWith("set:"));
  // At 2px a unit: its position 10 right of and 30 above the art's origin.
  const [nodeX, nodeY] = [cx + 6 + 10, cy + 8 - 30];
  equal(before.at(-1)!.method, "translate");
  nearAll(before.at(-1)!.args as number[], [-nodeX, -nodeY]);
  deepEqual(before.at(-2), { method: "scale", args: [0.5, 2] });
  nearAll(before.at(-3)!.args as number[], [nodeX, nodeY]);
  equal(before.at(-4)!.method, "save");
  // Only the aura's: the body drew with none of it.
  deepEqual(puppetDraws(calls, body)[0]!.scale, [2, 2]);
});

test("draw: a unit's helper icons go over its health bar, at their opacity and scale, each where its offset puts it, unmirrored", () => {
  const { draw } = setup();
  const blade = image("blade");
  const scroll = image("scroll");
  const art = healthBarArt();
  const u = unit(1, 2);
  const calls = draw({
    units: [u],
    poses: new Map([[u.id, pose(image("body"))]]),
    healthBarOpacity: new Map([[u.id, 1]]),
    healthBarImages: art,
    facings: new Map<number, 1 | -1>([[u.id, -1]]),
    helperIcons: new Map([
      [
        u.id,
        [
          { pose: pose(blade), at: { x: -44, y: -8 }, scale: 0.5 },
          { pose: pose(scroll), at: { x: 44, y: 10 }, scale: 0.7 },
        ],
      ],
    ]),
    helperIconOpacity: 0.25,
  });
  ok(drawIndex(calls, blade) > drawIndex(calls, art.main));
  ok(drawIndex(calls, scroll) > drawIndex(calls, art.main));
  ok(sets(calls, "globalAlpha").includes(0.25));
  // From the tile's centre at 2px a unit, and their art at their scale.
  const [cx, cy] = centre(1, 2) as [number, number];
  const bladeDraw = puppetDraws(calls, blade)[0]!;
  nearAll(bladeDraw.anchor, [cx - 88, cy - 16]);
  nearAll(bladeDraw.scale, [1, 1], "not mirrored, though the unit faces left");
  const scrollDraw = puppetDraws(calls, scroll)[0]!;
  nearAll(scrollDraw.anchor, [cx + 88, cy + 20]);
  nearAll(scrollDraw.scale, [1.4, 1.4]);
});

test("draw: a unit's helper icons grow with it", () => {
  const { draw } = setup();
  const blade = image("blade");
  const u = unit(1, 2);
  const calls = draw({
    units: [u],
    unitScales: new Map([[u.id, 2]]),
    helperIcons: new Map([
      [u.id, [{ pose: pose(blade), at: { x: 10, y: 5 }, scale: 0.5 }]],
    ]),
    helperIconOpacity: 1,
  });
  const [cx, cy] = centre(1, 2) as [number, number];
  const draws = puppetDraws(calls, blade)[0]!;
  nearAll(draws.anchor, [cx + 40, cy + 20]);
  nearAll(draws.scale, [2, 2]);
});

test("draw: a fading unit's helper icons wait until it's solid again, as its health bar does", () => {
  const { draw } = setup();
  const blade = image("blade");
  const u = unit(1, 2);
  const calls = draw({
    units: [u],
    unitOpacity: new Map([[u.id, 0.5]]),
    helperIcons: new Map([
      [u.id, [{ pose: pose(blade), at: { x: 0, y: 0 }, scale: 0.5 }]],
    ]),
    helperIconOpacity: 1,
  });
  equal(puppetDraws(calls, blade).length, 0);
});

test("draw: a hopping unit is lifted and turned about its position, its auras and health bar with it", () => {
  const { draw } = setup();
  const body = image("body");
  const ring = image("ring");
  const art = healthBarArt();
  const u = unit(1, 2);
  const calls = draw({
    units: [u],
    poses: new Map([[u.id, pose(body)]]),
    auraPoses: new Map([
      [u.id, [{ pose: pose(ring), zOrder: -1, at: { x: 0, y: 0 } }]],
    ]),
    unitHops: new Map([[u.id, { lift: 30, spin: 0.5 }]]),
    healthBarOpacity: new Map([[u.id, 1]]),
    healthBarImages: art,
  });
  // 30 puppet units at 2px a unit: 60px up, turned 0.5 about there.
  const [cx, cy] = centre(1, 2) as [number, number];
  const turn = calls.findIndex((c) => c.method === "rotate");
  equal(calls[turn - 2]!.method, "save");
  nearAll(calls[turn - 1]!.args, [cx, cy - 60]);
  deepEqual(calls[turn]!.args, [0.5]);
  nearAll(calls[turn + 1]!.args, [-cx, -cy]);
  // Everything of the unit's is drawn before that turn is restored.
  let depth = 0;
  let end = turn - 2;
  do {
    if (calls[end]!.method === "save") depth++;
    if (calls[end]!.method === "restore") depth--;
    end++;
  } while (depth > 0);
  for (const img of [ring, body, art.background]) {
    const i = drawIndex(calls, img);
    ok(i > turn && i < end, (img as { name: string }).name);
  }
});

test("draw: a unit popping in is drawn bigger about its tile's centre, its auras with it, its health bar not", () => {
  const { draw } = setup();
  const body = image("body");
  const ring = image("ring");
  const art = healthBarArt();
  const u = unit(1, 2);
  const calls = draw({
    units: [u],
    poses: new Map([[u.id, pose(body)]]),
    artOffsets: new Map([[u.id, { x: 5, y: 6.4 }]]),
    unitScales: new Map([[u.id, 1.2]]),
    auraPoses: new Map([
      [u.id, [{ pose: pose(ring), zOrder: 1, at: { x: 2, y: 30 } }]],
    ]),
    healthBarOpacity: new Map([[u.id, 1]]),
    healthBarImages: art,
  });
  // 2px a unit, 1.2x: the art's offset from the centre grows with it.
  const [cx, cy] = centre(1, 2) as [number, number];
  const [sprite] = puppetDraws(calls, body);
  nearAll(sprite!.anchor, [cx + 5 * 2.4, cy + 6.4 * 2.4]);
  nearAll(sprite!.scale, [2.4, 2.4]);
  const [aura] = puppetDraws(calls, ring);
  nearAll(aura!.anchor, [cx + 2 * 2.4, cy + 30 * 2.4]);
  nearAll(aura!.scale, [2.4, 2.4]);
  // The bar keeps to its usual place and size (see the health bar tests).
  nearAll(drawsOf(calls, art.background)[0]!, [230, 340, 140, BAR_HEIGHT]);
});

test("draw: units are painted back to front by where they're drawn, so nearer rows cover farther ones", () => {
  const { draw } = setup();
  const [a, b, c] = [image("a"), image("b"), image("c")];
  const walker = unit(0, 0);
  const far = unit(1, 3);
  const near = unit(2, 1);
  const calls = draw({
    units: [near, walker, far],
    poses: new Map([
      [walker.id, pose(a)],
      [far.id, pose(b)],
      [near.id, pose(c)],
    ]),
    // Walking, currently farther back than row 3.
    visualPositions: new Map([[walker.id, { x: 0, y: 3.5 }]]),
  });
  ok(drawIndex(calls, a) < drawIndex(calls, b));
  ok(drawIndex(calls, b) < drawIndex(calls, c));
});

test("draw: a smoke puff's back half goes just behind its row's unit, its front half over every unit", () => {
  const { draw } = setup();
  const [farBody, body] = [image("far"), image("body")];
  const back = image("back", 40, 60);
  const front = image("front", 40, 60);
  const far = unit(0, 3);
  const u = unit(1, 2);
  const calls = draw({
    units: [u, far],
    poses: new Map([
      [far.id, pose(farBody)],
      [u.id, pose(body)],
    ]),
    smokePuffs: [
      { image: front, layer: "front", x: 0, y: 3, scale: 1, opacity: 1 },
      { image: back, layer: "back", x: 1, y: 2, scale: 1.5, opacity: 0.7 },
    ],
  });
  const order = [farBody, back, body, front].map((img) =>
    drawIndex(calls, img),
  );
  deepEqual(
    order,
    [...order].sort((p, q) => p - q),
  );
  // 12 points (48px here) below the tile's centre (300, 500), its anchor a
  // tenth of the way up the sprite, at the art's size x 2px a unit x scale.
  nearAll(drawsOf(calls, back)[0]!, [240, 386, 120, 180]);
  const at = drawIndex(calls, back);
  deepEqual(calls[at - 1], { method: "set:globalAlpha", args: [0.7] });
});

test("draw: a heal cross sits its offset in points from its unit's position, at its own size x its scale, over every unit", () => {
  const { draw } = setup();
  const body = image("body");
  const cross = image("cross", 30, 30);
  const nearer = unit(1, 0);
  const calls = draw({
    units: [nearer],
    poses: new Map([[nearer.id, pose(body)]]),
    healCrossImage: cross,
    healCrosses: [
      { x: 1, y: 2, offsetPoints: { x: -15, y: 10 }, scale: 0.5, alpha: 0.6 },
    ],
  });
  ok(drawIndex(calls, cross) > drawIndex(calls, body), "over the nearer unit");
  // From the tile's centre, 15 points (60px) left and 10 (40px) up; the
  // 30px art at 2px a unit, halved.
  const [cx, cy] = centre(1, 2);
  nearAll(drawsOf(calls, cross)[0]!, [cx! - 60 - 15, cy! - 40 - 15, 30, 30]);
  const at = drawIndex(calls, cross);
  deepEqual(calls[at - 1], { method: "set:globalAlpha", args: [0.6] });
});

test("draw: with no cross art, no heal cross is drawn", () => {
  const { draw } = setup();
  const calls = draw({
    healCrosses: [
      { x: 1, y: 2, offsetPoints: { x: 0, y: 0 }, scale: 1, alpha: 1 },
    ],
  });
  equal(calls.filter((c) => c.method === "drawImage").length, 0);
});

// --- health bars -----------------------------------------------------------

function healthBarArt() {
  return {
    background: image("background", 154, 18),
    main: image("main", 154, 18),
    effect: image("effect", 154, 18),
    lowWarning: image("low", 154, 18),
    debuff: image("debuff", 78, 11),
  };
}
// A unit on tile (1,2) gets a 140px bar, 230px above its feet.
const BAR_HEIGHT = 140 / (154 / 18);

test("draw: a health bar floats over its unit, filled to its health", () => {
  const { draw } = setup();
  const art = healthBarArt();
  const u = unit(1, 2, { hp: 60 });
  const calls = draw({
    units: [u],
    // Wherever its art stands, the bar keeps to the tile's feet point.
    artOffsets: new Map([[u.id, { x: 30, y: -40 }]]),
    healthBarOpacity: new Map([[u.id, 1]]),
    healthBarImages: art,
  });
  nearAll(drawsOf(calls, art.background)[0]!, [230, 340, 140, BAR_HEIGHT]);
  nearAll(drawsOf(calls, art.main)[0]!, [
    0,
    0,
    92.4,
    18,
    230,
    340,
    84,
    BAR_HEIGHT,
  ]);
  // No hit draining, so no trail.
  deepEqual(drawsOf(calls, art.effect), []);
  deepEqual(drawsOf(calls, art.lowWarning), []);
});

test("draw: a health bar shows only for a unit with an opacity for it - being selected doesn't", () => {
  const { draw } = setup();
  const art = healthBarArt();
  const hit = unit(1, 2);
  const idle = unit(3, 2);
  const calls = draw({
    units: [hit, idle],
    selectedUnit: idle,
    healthBarOpacity: new Map([[hit.id, 1]]),
    healthBarImages: art,
  });
  equal(drawsOf(calls, art.background).length, 1);
});

test("draw: a health bar fading in or out is drawn at its opacity, and one at 0 not at all", () => {
  const { draw } = setup();
  const art = healthBarArt();
  const fading = unit(1, 2);
  const gone = unit(3, 2);
  const calls = draw({
    units: [fading, gone],
    healthBarOpacity: new Map([
      [fading.id, 0.4],
      [gone.id, 0],
    ]),
    healthBarImages: art,
  });
  equal(drawsOf(calls, art.background).length, 1);
  const at = drawIndex(calls, art.background);
  deepEqual(calls[at - 1], { method: "set:globalAlpha", args: [0.4] });
});

test("draw: a health bar is filled against the max HP the unit's gear gives it, its trail too", () => {
  const { draw } = setup();
  const art = healthBarArt();
  // 100 HP grown to 120 by its gear: 60 of 120, and 90 just lost from.
  const u = unit(1, 2, {
    hp: 60,
    stats: { hitpoints: 100 } as Unit["stats"],
    buffs: [
      {
        spec: {
          name: "gear",
          effects: [
            {
              kind: "modifyStat",
              stat: "maxHitpoints",
              mode: "multiply",
              value: 1.2,
            },
          ],
        } as Unit["buffs"][number]["spec"],
        sourceUnitId: 0,
      },
    ],
  });
  const calls = draw({
    units: [u],
    healthBarOpacity: new Map([[u.id, 1]]),
    healthBarImages: art,
    displayHp: new Map([[u.id, 60]]),
    effectHp: new Map([[u.id, 90]]),
  });
  nearAll(drawsOf(calls, art.main)[0]!, [
    0,
    0,
    77,
    18,
    230,
    340,
    70,
    BAR_HEIGHT,
  ]);
  nearAll(drawsOf(calls, art.effect)[0]!, [
    0,
    0,
    115.5,
    18,
    230,
    340,
    105,
    BAR_HEIGHT,
  ]);
});

test("draw: a health bar fills against the max HP without what lowers it, and draws the share a lowered max took at its end", () => {
  const { draw } = setup();
  const art = healthBarArt();
  // 100 HP, halved by a debuff to 50: 40 of 100 on the bar, not 80.
  const u = unit(1, 2, {
    hp: 40,
    stats: { hitpoints: 100 } as Unit["stats"],
    buffs: [
      {
        spec: {
          name: "debuff",
          effects: [
            {
              kind: "modifyStat",
              stat: "maxHitpoints",
              mode: "multiply",
              value: 0.5,
            },
          ],
        } as Unit["buffs"][number]["spec"],
        sourceUnitId: 0,
      },
    ],
  });
  const calls = draw({
    units: [u],
    healthBarOpacity: new Map([[u.id, 1]]),
    healthBarImages: art,
    healthBarLoss: new Map([[u.id, 0.5]]),
  });
  nearAll(drawsOf(calls, art.main)[0]!, [
    0,
    0,
    61.6,
    18,
    230,
    340,
    56,
    BAR_HEIGHT,
  ]);
  // The other half, from the far end, stretched to the bar - over the fill.
  nearAll(drawsOf(calls, art.debuff)[0]!, [
    39,
    0,
    39,
    11,
    300,
    340,
    70,
    BAR_HEIGHT,
  ]);
  ok(drawIndex(calls, art.debuff) > drawIndex(calls, art.main));
});

test("draw: no share lost, or no art for it, draws no striped end", () => {
  const { draw } = setup();
  const art = healthBarArt();
  const u = unit(1, 2, { hp: 60 });
  const bar = (over: Partial<RenderState>) =>
    draw({
      units: [u],
      healthBarOpacity: new Map([[u.id, 1]]),
      healthBarImages: art,
      ...over,
    });
  equal(drawsOf(bar({}), art.debuff).length, 0);
  equal(
    drawsOf(
      bar({
        healthBarImages: { ...art, debuff: null },
        healthBarLoss: new Map([[u.id, 0.25]]),
      }),
      art.debuff,
    ).length,
    0,
  );
});

test("draw: mid-drain, a yellow trail shows the health just lost behind the shrinking fill", () => {
  const { draw } = setup();
  const art = healthBarArt();
  const u = unit(1, 2, { hp: 40 });
  const calls = draw({
    units: [u],
    healthBarOpacity: new Map([[u.id, 1]]),
    healthBarImages: art,
    displayHp: new Map([[u.id, 40]]),
    effectHp: new Map([[u.id, 70]]),
  });
  nearAll(drawsOf(calls, art.effect)[0]!, [
    0,
    0,
    107.8,
    18,
    230,
    340,
    98,
    BAR_HEIGHT,
  ]);
  nearAll(drawsOf(calls, art.main)[0]!, [
    0,
    0,
    61.6,
    18,
    230,
    340,
    56,
    BAR_HEIGHT,
  ]);
  ok(drawIndex(calls, art.background) < drawIndex(calls, art.effect));
  ok(drawIndex(calls, art.effect) < drawIndex(calls, art.main));
});

test("draw: at a quarter health or less the fill swaps to the low-health art, and at none there's no fill", () => {
  const { draw } = setup();
  const art = healthBarArt();
  const low = unit(1, 2, { hp: 20 });
  let calls = draw({
    units: [low],
    healthBarOpacity: new Map([[low.id, 1]]),
    healthBarImages: art,
  });
  nearAll(drawsOf(calls, art.lowWarning)[0]!, [
    0,
    0,
    30.8,
    18,
    230,
    340,
    28,
    BAR_HEIGHT,
  ]);
  deepEqual(drawsOf(calls, art.main), []);

  const dead = unit(1, 2, { hp: -5 });
  calls = draw({
    units: [dead],
    healthBarOpacity: new Map([[dead.id, 1]]),
    healthBarImages: art,
  });
  equal(drawsOf(calls, art.background).length, 1);
  deepEqual(drawsOf(calls, art.lowWarning), []);
});

test("draw: without health-bar art, the bar is drawn in flat colours", () => {
  const { draw } = setup();
  const mid = unit(1, 2, { hp: 40 });
  const high = unit(4, 2, { hp: 60 });
  const low = unit(6, 2, { hp: 20 });
  const calls = draw({
    units: [mid, high, low],
    healthBarOpacity: new Map([mid, high, low].map((u) => [u.id, 1])),
    effectHp: new Map([[mid.id, 70]]),
  });
  const bars = rects(calls);
  deepEqual(
    bars.map((r) => r.style),
    [
      "#12151a",
      "#e8d24a",
      "#e0c23c",
      "#12151a",
      "#5cd65c",
      "#12151a",
      "#e2493d",
    ],
  );
  nearAll(bars[0]!.args, [230, 340, 140, BAR_HEIGHT], "background");
  nearAll(bars[1]!.args, [230, 340, 98, BAR_HEIGHT], "trail");
  nearAll(bars[2]!.args, [230, 340, 56, BAR_HEIGHT], "fill");
});

// --- targets ---------------------------------------------------------------

test("draw: an attack target gets a spinning reticle centred on its body", () => {
  const { draw } = setup();
  const ring = image("ring");
  const target = unit(1, 2);
  const calls = draw({
    units: [target],
    attackTargets: [target],
    attackTargetRingImage: ring,
    animMs: 1000,
  });
  const at = drawIndex(calls, ring);
  nearCalls(calls.slice(at - 3, at + 2), [
    { method: "save", args: [] },
    { method: "translate", args: [300, 460] },
    { method: "rotate", args: [-0.6] },
    { method: "drawImage", args: [ring, -150, -150, 300, 300] },
    { method: "restore", args: [] },
  ]);
});

test("draw: heal and ally rings draw at their own art's size next to the attack ring's", () => {
  const { draw } = setup();
  const ring = image("ring", 100, 100);
  const ally = image("ally", 120, 120);
  const heal = image("heal", 100, 100);
  const target = unit(1, 2);
  let calls = draw({
    units: [target],
    allyAbilityTargets: [target],
    attackTargetRingImage: ring,
    allyTargetRingImage: ally,
  });
  deepEqual(drawsOf(calls, ally), [[-180, -180, 360, 360]]);

  // Measured against itself when the attack ring didn't load.
  calls = draw({
    units: [target],
    healTargets: [target],
    healTargetRingImage: heal,
  });
  deepEqual(drawsOf(calls, heal), [[-150, -150, 300, 300]]);
});

test("draw: a raise target takes the second attack reticle, a body a tile can land on the ally ring", () => {
  const { draw } = setup();
  const ring = image("ring", 100, 100);
  const raise = image("raise", 100, 100);
  const ally = image("ally", 120, 120);
  const body = unit(1, 2);
  let calls = draw({
    units: [body],
    raiseTargets: [body],
    attackTargetRingImage: ring,
    raiseTargetRingImage: raise,
  });
  deepEqual(drawsOf(calls, raise), [[-150, -150, 300, 300]]);
  deepEqual(drawsOf(calls, ring), []);

  calls = draw({
    units: [body],
    bodyDeployTargets: [body],
    attackTargetRingImage: ring,
    allyTargetRingImage: ally,
  });
  deepEqual(drawsOf(calls, ally), [[-180, -180, 360, 360]]);

  // A unit the chieftain would lunge at takes the same ability ring.
  calls = draw({
    units: [body],
    lungeTargets: [body],
    attackTargetRingImage: ring,
    allyTargetRingImage: ally,
  });
  deepEqual(drawsOf(calls, ally), [[-180, -180, 360, 360]]);
  deepEqual(drawsOf(calls, ring), []);
});

test("draw: a reticle whose art didn't load is not drawn at all", () => {
  const { draw } = setup();
  const target = unit(1, 2);
  const calls = draw({
    units: [target],
    attackTargets: [target],
    healTargets: [target],
    allyAbilityTargets: [target],
    raiseTargets: [target],
    bodyDeployTargets: [target],
  });
  equal(calls.filter((c) => c.method === "drawImage").length, 0);
  equal(calls.filter((c) => c.method === "rotate").length, 0);
});

test("draw: a reticle follows its target mid-walk, and is drawn over every unit", () => {
  const { draw } = setup();
  const ring = image("ring");
  const body = image("body");
  const target = unit(1, 2);
  const nearer = unit(3, 0);
  const calls = draw({
    units: [target, nearer],
    poses: new Map([[nearer.id, pose(body)]]),
    attackTargets: [target],
    attackTargetRingImage: ring,
    visualPositions: new Map([[target.id, { x: 3, y: 2 }]]),
  });
  const at = drawIndex(calls, ring);
  nearAll(calls[at - 2]!.args, [700, 460]);
  ok(drawIndex(calls, body) < at);
});

test("draw: a blocked target gets the pulsing 'no' icon", () => {
  const { draw } = setup();
  const no = image("no");
  const target = unit(1, 2);
  let calls = draw({
    units: [target],
    blockedTargets: [target],
    blockedTargetImage: no,
  });
  nearAll(drawsOf(calls, no)[0]!, [215, 375, 170, 170]);

  // A quarter of the way through the pulse: at its biggest, 1.12x.
  calls = draw({
    units: [target],
    blockedTargets: [target],
    blockedTargetImage: no,
    animMs: (Math.PI / 6) * 1000,
  });
  nearAll(drawsOf(calls, no)[0]!, [204.8, 364.8, 190.4, 190.4]);
});

test("draw: without its art, a blocked target is marked with a red circle and slash", () => {
  const { draw } = setup();
  const target = unit(1, 2);
  const calls = draw({ units: [target], blockedTargets: [target] });
  const red = calls.findIndex(
    (c) => c.method === "set:strokeStyle" && c.args[0] === "#e2493d",
  );
  nearCalls(calls.slice(red, red + 7), [
    { method: "set:strokeStyle", args: ["#e2493d"] },
    { method: "set:lineWidth", args: [8] },
    { method: "beginPath", args: [] },
    { method: "arc", args: [300, 460, 85, 0, Math.PI * 2] },
    { method: "moveTo", args: [215, 545] },
    { method: "lineTo", args: [385, 375] },
    { method: "stroke", args: [] },
  ]);
});

// --- effects ---------------------------------------------------------------

test("draw: cast effects go behind or in front of the units by depth, at their scale and offset from their tile's centre", () => {
  const { draw } = setup();
  const backFx = image("backFx");
  const frontFx = image("frontFx");
  const unitFx = image("unitFx");
  const body = image("body");
  const u = unit(1, 2);
  const calls = draw({
    units: [u],
    poses: new Map([[u.id, pose(body)]]),
    castEffects: [
      {
        z: OVER_UNITS,
        pose: pose(frontFx),
        x: 3,
        y: 1,
        scale: 1,
        offsetUnits: { x: 10, y: -20 },
        facing: -1,
      },
      {
        z: -10,
        pose: pose(backFx),
        x: 1,
        y: 2,
        scale: 0.5,
        offsetUnits: { x: 0, y: 0 },
      },
      {
        z: 0,
        pose: [],
        x: 0,
        y: 0,
        scale: 1,
        offsetUnits: { x: 0, y: 0 },
      },
      {
        z: 0,
        pose: pose(unitFx),
        x: 5,
        y: 3,
        scale: 1,
        offsetUnits: { x: 10, y: -20 },
      },
    ],
  });
  ok(drawIndex(calls, backFx) < drawIndex(calls, body));
  ok(drawIndex(calls, body) < drawIndex(calls, frontFx));
  const [back] = puppetDraws(calls, backFx);
  // On its tile's centre - no by-eye feet point.
  nearAll(back!.anchor, [300, 500]);
  nearAll(back!.scale, [1, 1]);
  const [front] = puppetDraws(calls, frontFx);
  // 10 units right of and 20 up from (3, 1)'s centre (700, 700), at 2px a
  // unit.
  nearAll(front!.anchor, [720, 660]);
  nearAll(front!.scale, [-2, 2]);
  nearAll(puppetDraws(calls, unitFx)[0]!.anchor, [1120, 260]);
  equal(calls.filter((c) => c.method === "drawImage").length, 4);
});

test("draw: an effect goes among the units at its depth: a nearer row's cover it, until it's a row in front itself", () => {
  const { draw } = setup();
  const names = ["far", "own", "near", "nearest"] as const;
  const bodies = names.map((name) => image(name));
  const units = names.map((_, i) => unit(1, 3 - i));
  /** Who an effect at `z` on the second unit's tile is drawn after. */
  const over = (z: number) => {
    const fx = image(`fx${z}`);
    const calls = draw({
      units,
      poses: new Map(units.map((u, i) => [u.id, pose(bodies[i]!)])),
      castEffects: [
        {
          z,
          pose: pose(fx),
          x: 1,
          y: 2,
          scale: 1,
          offsetUnits: { x: 0, y: 0 },
        },
      ],
    });
    equal(puppetDraws(calls, fx).length, 1);
    return names.filter(
      (_, i) => drawIndex(calls, bodies[i]!) < drawIndex(calls, fx),
    );
  };
  deepEqual(over(-10), ["far"]);
  deepEqual(over(-1), ["far"]);
  deepEqual(over(0), ["far", "own"]);
  deepEqual(over(1), ["far", "own"]);
  deepEqual(over(ROW_Z), ["far", "own", "near"]);
  deepEqual(over(OVER_UNITS), [...names]);
});

test("draw: an aimed launch effect is turned to face past its target, its emitting point on the launch point", () => {
  const { draw } = setup();
  const flame = image("flame");
  const plain = image("plain");
  const calls = draw({
    castEffects: [
      {
        z: OVER_UNITS,
        pose: pose(flame),
        x: 1,
        y: 2,
        scale: 1,
        offsetUnits: { x: 10, y: -20 },
        aimAt: { x: 4, y: 2 },
        aimOrigin: { x: 150, y: 10 },
      },
      {
        z: OVER_UNITS,
        pose: pose(plain),
        x: 1,
        y: 2,
        scale: 1,
        offsetUnits: { x: 10, y: -20 },
        aimAt: { x: 4, y: 2 },
      },
    ],
  });
  const [aimed] = puppetDraws(calls, flame);
  // 10 right of and 20 up from (1, 2)'s centre (300, 500).
  nearAll(calls[aimed!.saveIndex - 2]!.args, [320, 460], "launch point");
  // From there toward (800, 600), plus half a turn.
  nearAll(calls[aimed!.saveIndex - 1]!.args, [Math.atan2(140, 480) + Math.PI]);
  nearAll(aimed!.anchor, [-300, 20]);
  nearAll(aimed!.scale, [2, 2]);
  nearAll(puppetDraws(calls, plain)[0]!.anchor, [0, 0], "no origin given");
});

test("draw: a hit's burst is turned along the blow, by the two tiles' centres, about its point over the unit", () => {
  const { draw } = setup();
  const burst = image("burst");
  const calls = draw({
    castEffects: [
      {
        z: 1,
        pose: pose(burst),
        x: 3,
        y: 1,
        scale: 1,
        offsetUnits: { x: 0, y: -16 },
        struckFrom: { x: 1, y: 2 },
        aimOrigin: { x: 150, y: 10 },
      },
    ],
  });
  const [turned] = puppetDraws(calls, burst);
  // 16 units, at 2px each, over (3, 1)'s centre (700, 700).
  nearAll(calls[turned!.saveIndex - 2]!.args, [700, 668]);
  // From (1, 2)'s centre (300, 500) toward that one, plus half a turn.
  nearAll(calls[turned!.saveIndex - 1]!.args, [Math.atan2(200, 400) + Math.PI]);
  nearAll(turned!.anchor, [-300, 20]);
  nearAll(turned!.scale, [2, 2]);
});

test("draw: a projectile flies from its tile's centre to just above its target, raised by its arc", () => {
  const { draw } = setup();
  const shot = image("shot", 30, 10);
  const calls = draw({
    projectiles: [
      {
        image: shot,
        from: { x: 0, y: 0 },
        to: { x: 4, y: 0 },
        launchOffsetUnits: null,
        fraction: 0.5,
        liftUnits: 10,
        orient: "direction",
        spinAngle: 9,
      },
    ],
  });
  const at = drawIndex(calls, shot);
  // Lands 8 points (32px here) above the target's centre: (900, 868).
  nearAll(calls[at - 3]!.args, [500, 864], "halfway, 20px up");
  nearAll(calls[at - 2]!.args, [Math.atan2(-32, 800)], "faces along its path");
  nearAll(calls[at - 1]!.args, [2, 2]);
  deepEqual(calls[at]!.args, [shot, -15, -5]);
});

test("draw: a spinning projectile uses its spin angle, and leaves from the attacker's launch bone", () => {
  const { draw } = setup();
  const axe = image("axe", 30, 10);
  const calls = draw({
    projectiles: [
      {
        image: axe,
        from: { x: 0, y: 0 },
        to: { x: 4, y: 0 },
        launchOffsetUnits: { x: 20, y: -40 },
        fraction: 0,
        liftUnits: 0,
        orient: "spin",
        spinAngle: 1.25,
      },
    ],
  });
  const at = drawIndex(calls, axe);
  // The bone is 20 units right of and 40 above the tile's centre, (100, 900).
  nearAll(calls[at - 3]!.args, [140, 820]);
  deepEqual(calls[at - 2]!.args, [1.25]);
});

test("draw: a chain bolt is stretched between its two links, above each one's centre", () => {
  const { draw } = setup();
  const bolt = image("bolt", 64, 16);
  const flippedBolt = image("flipped", 64, 16);
  const lift = CHAIN_LIFT_POINTS * 4;
  const calls = draw({
    chainBolts: [
      {
        image: bolt,
        from: { x: 0, y: 0 },
        to: { x: 2, y: 0 },
        thickness: 0.5,
        flipped: false,
        opacity: 0.8,
      },
      {
        image: flippedBolt,
        from: { x: 0, y: 0 },
        to: { x: 2, y: 0 },
        thickness: 1,
        flipped: true,
        opacity: 1,
      },
    ],
  });
  const at = drawIndex(calls, bolt);
  deepEqual(calls[at - 4], { method: "set:globalAlpha", args: [0.8] });
  nearAll(calls[at - 3]!.args, [300, 900 - lift], "midpoint");
  nearAll(calls[at - 2]!.args, [0]);
  // 400px apart is 100 points at this tile size.
  nearAll(calls[at - 1]!.args, [2 * 100 * CHAIN_LENGTH_SCALE_PER_POINT, 1]);
  deepEqual(calls[at]!.args, [bolt, -32, -8]);
  const flipped = drawIndex(calls, flippedBolt);
  nearAll(calls[flipped - 2]!.args, [Math.PI], "turned end over end");
});

test("draw: a link beam - each layer's art tiled along a strip from end to end and 10 points past each, scrolled along, masked, at the beam's opacity; every beam's first layer before any second one", () => {
  const { draw } = setup();
  const back = image("back", 128, 64);
  const front = image("front", 128, 64);
  const other = image("other", 128, 64);
  const mask = image("mask", 128, 64);
  const ends = {
    from: { tile: { x: 0, y: 0 }, offsetUnits: { x: 0, y: 0 } },
    to: { tile: { x: 2, y: 0 }, offsetUnits: { x: 0, y: 0 } },
  };
  const calls = draw({
    linkBeams: [
      {
        ...ends,
        layers: [
          { image: back, scroll: 1.25 },
          { image: front, scroll: 0 },
        ],
        mask,
        opacity: 0.5,
      },
      {
        // Straight up from (0,0), with no mask and no second layer.
        from: ends.from,
        to: { tile: { x: 0, y: 1 }, offsetUnits: { x: 0, y: 0 } },
        layers: [{ image: other, scroll: 0 }, null],
        mask: null,
        opacity: 1,
      },
    ],
  });
  const strips = calls.filter(
    (c) => c.method === "drawImage" && c.args[0] instanceof HTMLCanvasElement,
  );
  equal(strips.length, 3, "two first layers, one second");
  const strip = strips[0]!.args[0] as HTMLCanvasElement;
  // 400px between the ends, and 10 points (40px here) past each.
  deepEqual(strips[0]!.args.slice(1), [-240, -64]);
  const at = calls.indexOf(strips[0]!);
  deepEqual(calls[at - 3], { method: "set:globalAlpha", args: [0.5] });
  nearAll(calls[at - 2]!.args, centre(1, 0), "midway");
  nearAll(calls[at - 1]!.args, [0], "lying along the row");
  // The second beam points up the screen.
  const up = calls.indexOf(strips[1]!);
  nearAll(calls[up - 1]!.args, [-Math.PI / 2]);
  deepEqual(strips[1]!.args.slice(1), [-140, -64]);

  // What went onto the strip, in order: the back art from a quarter of a
  // tile (256px) back, the mask cutting it, the other beam's art unmasked,
  // then the front art from the start.
  const sctx = contextFor.get(strip)!;
  deepEqual(
    sctx.calls
      .filter(
        (c) =>
          c.method === "drawImage" ||
          c.method === "set:globalCompositeOperation",
      )
      .map((c) =>
        c.method === "drawImage"
          ? [
              (c.args[0] as { name?: string }).name ?? c.args[0],
              ...c.args.slice(1),
            ]
          : c.args,
      ),
    [
      [back.name, -192, 0, 256, 128],
      [back.name, 64, 0, 256, 128],
      [back.name, 320, 0, 256, 128],
      ["destination-in"],
      [mask.name, 0, 0, 480, 128],
      ["source-over"],
      [other.name, -256, 0, 256, 128],
      [other.name, 0, 0, 256, 128],
      [other.name, 256, 0, 256, 128],
      [front.name, -256, 0, 256, 128],
      [front.name, 0, 0, 256, 128],
      [front.name, 256, 0, 256, 128],
      ["destination-in"],
      [mask.name, 0, 0, 480, 128],
      ["source-over"],
    ],
  );
});

test("draw: a chain burst is centred above its unit, a launch flash sits on it turned toward its aim", () => {
  const { draw } = setup();
  const burst = image("burst", 40, 40);
  const flash = image("flash", 40, 40);
  const still = image("still", 40, 40);
  const calls = draw({
    effectFlashes: [
      {
        image: burst,
        at: { x: 1, y: 2 },
        anchor: "center",
        aimAt: null,
        scale: 1.5,
        opacity: 0.6,
      },
      {
        image: flash,
        at: { x: 1, y: 2 },
        anchor: "bottomLeft",
        aimAt: { x: 3, y: 2 },
        scale: 1,
        opacity: 1,
      },
      {
        image: still,
        at: { x: 1, y: 2 },
        anchor: "bottomLeft",
        aimAt: null,
        scale: 1,
        opacity: 1,
      },
    ],
  });
  const b = drawIndex(calls, burst);
  deepEqual(calls[b - 3], { method: "set:globalAlpha", args: [0.6] });
  nearAll(calls[b - 2]!.args, [300, 500 - CHAIN_LIFT_POINTS * 4]);
  nearAll(calls[b - 1]!.args, [3, 3]);
  deepEqual(calls[b]!.args, [burst, -20, -20]);

  const f = drawIndex(calls, flash);
  nearAll(calls[f - 3]!.args, centre(1, 2));
  // Aimed straight right, plus the art's own up-right lean.
  nearAll(calls[f - 2]!.args, [(LAUNCH_SPRITE_ROTATION_DEG * Math.PI) / 180]);
  deepEqual(calls[f]!.args, [flash, 0, -40]);

  const s = drawIndex(calls, still);
  equal(calls[s - 2]!.method, "translate", "not turned");
});

// --- text ------------------------------------------------------------------

function font(): BitmapFont {
  return {
    lineHeight: 30,
    base: 20,
    pageFile: "font.png",
    glyphs: new Map([
      [
        49,
        {
          x: 0,
          y: 0,
          width: 10,
          height: 20,
          xoffset: 1,
          yoffset: 2,
          xadvance: 12,
        },
      ],
      [
        50,
        {
          x: 10,
          y: 0,
          width: 12,
          height: 20,
          xoffset: 0,
          yoffset: 3,
          xadvance: 14,
        },
      ],
      [
        32,
        {
          x: 0,
          y: 0,
          width: 0,
          height: 0,
          xoffset: 0,
          yoffset: 0,
          xadvance: 6,
        },
      ],
    ]),
    kernings: new Map([["49,50", -2]]),
  };
}

test("draw: a damage number is laid out glyph by glyph like CCLabelBMFont, centred over its unit", () => {
  const { draw } = setup();
  const page = image("page");
  const f = font();
  // "1" then "2" kerned 2px closer, a space that only advances, another
  // "2", and an "x" the font has no glyph for.
  const text = "12 2x";
  const calls = draw({
    flyouts: [{ text, font: f, page, x: 1, y: 2, rise: 0.5, alpha: 0.9 }],
  });
  // 0.6 of the font's size, at 2px a unit: 1.2px a font pixel; the label's
  // top sits (1.35 + rise) tiles above the feet.
  equal(measureBitmapText(f, text), 44);
  const left = 300 - (44 * 1.2) / 2;
  const top = 570 - 200 * 1.85;
  const glyphs = drawsOf(calls, page);
  equal(glyphs.length, 3);
  nearAll(glyphs[0]!, [0, 0, 10, 20, left + 1.2, top + 2.4, 12, 24]);
  nearAll(glyphs[1]!, [10, 0, 12, 20, left + 14.4 - 2.4, top + 3.6, 14.4, 24]);
  nearAll(glyphs[2]!, [
    10,
    0,
    12,
    20,
    left + 14.4 - 2.4 + 16.8 + 7.2,
    top + 3.6,
    14.4,
    24,
  ]);
  deepEqual(calls[drawIndex(calls, page) - 1], {
    method: "set:globalAlpha",
    args: [0.9],
  });
});

test("draw: a big attack's name is centred below its attacker, kept inside the screen's margin", () => {
  const { draw } = setup();
  const page = image("bannerPage");
  const clampedPage = image("clampedPage");
  const calls = draw({
    banners: [
      // 10 points (40px) below the centre of (3,2): (700, 540).
      {
        text: "12",
        font: font(),
        page,
        over: { x: 3, y: 2 },
        dropPoints: 10,
        alpha: 1,
      },
      // Too wide to centre on (0,0), and pushed below the bottom edge.
      {
        text: "1".repeat(13),
        font: font(),
        page: clampedPage,
        over: { x: 0, y: 0 },
        dropPoints: 20,
        alpha: 1,
      },
    ],
  });
  // 2px a font pixel: the label is 48x60.
  deepEqual(drawsOf(calls, page), [
    [0, 0, 10, 20, 678, 514, 20, 40],
    [10, 0, 12, 20, 696, 516, 24, 40],
  ]);
  const margin = BANNER_MARGIN_POINTS * 4;
  nearAll(drawsOf(calls, clampedPage)[0]!, [
    0,
    0,
    10,
    20,
    margin + 2,
    1000 - margin - 60 + 4,
    20,
    40,
  ]);
});

test("draw: a swap's label is centred below the middle of the screen, at the screen's own scale", () => {
  const { draw, ctx } = setup();
  const { canvas } = ctx;
  const page = image("bannerPage");
  const calls = draw({
    banners: [
      { text: "12", font: font(), page, over: null, dropPoints: 20, alpha: 1 },
    ],
  });
  // One font pixel is one of the 1024-wide screen's, and a point is two.
  const scale = canvas.width / 1024;
  const left = canvas.width / 2 - (24 * scale) / 2;
  const top = canvas.height / 2 + 40 * scale - (30 * scale) / 2;
  const [one, two] = drawsOf(calls, page);
  nearAll(one!, [
    0,
    0,
    10,
    20,
    left + scale,
    top + 2 * scale,
    10 * scale,
    20 * scale,
  ]);
  nearAll(two!, [
    10,
    0,
    12,
    20,
    left + 10 * scale,
    top + 3 * scale,
    12 * scale,
    20 * scale,
  ]);
});

// --- the dock, the door and the HUD ----------------------------------------

const RACK = () => image("rack", 600, 150);

test("draw: the tile rack sits centred on the bottom edge, its hand tiles standing in their slots", () => {
  const { draw } = setup();
  const rack = RACK();
  const [unitTile, gearTile, loading, lastTile] = [
    image("unit"),
    image("gear"),
    image("loading"),
    image("last"),
  ];
  const calls = draw({
    tileRackImage: rack,
    hand: ["Knight", "Sword", "Archer", "Wizard", "Cleric", null],
    handIsUnit: [true, false],
    handPoses: new Map([
      [0, pose(unitTile)],
      [1, pose(gearTile)],
      [3, []],
      [4, pose(lastTile)],
    ]),
  });
  deepEqual(drawsOf(calls, rack), [[500, 850, 600, 150]]);
  // Slots are 100px wide; tiles are 0.9 of that, feet 12% up the rack, and
  // gear/buff tiles lifted 0.6 of a tile since their art floats.
  const at = (img: HTMLImageElement) => puppetDraws(calls, img)[0]!;
  nearAll(at(unitTile).anchor, [550, 982]);
  nearAll(at(unitTile).scale, [0.9, 0.9]);
  nearAll(at(gearTile).anchor, [650, 928]);
  nearAll(at(lastTile).anchor, [950, 982], "a slot with no unit flag stands");
  deepEqual(drawsOf(calls, loading), []);
});

test("draw: a hand facing left is mirrored where it stands, resting, thrown or dragged, but an effect on it isn't", () => {
  const { draw } = setup();
  const [unitTile, gearTile, thrown, dragged, fx] = [
    image("unit"),
    image("gear"),
    image("thrown"),
    image("dragged"),
    image("fx"),
  ];
  const calls = draw({
    tileRackImage: RACK(),
    hand: ["Knight", "Sword", "Archer"],
    handIsUnit: [true, false, true],
    handFacing: -1,
    handPoses: new Map([
      [0, pose(unitTile)],
      [1, pose(gearTile)],
    ]),
    tileFlights: [
      {
        pose: pose(thrown),
        slot: 2,
        progress: 0.5,
        lift: 10,
        rotation: 0.3,
        scale: 1.2,
      },
    ],
    handDrag: { pose: pose(dragged), x: 300, y: 570 },
    castEffects: [
      {
        z: 0,
        pose: pose(fx),
        x: 4,
        y: 4,
        scale: 1,
        offsetUnits: { x: 0, y: 0 },
        dock: { slot: 0, art: { x: 0, y: 0 } },
      },
    ],
  });
  const at = (img: HTMLImageElement) => puppetDraws(calls, img)[0]!;
  nearAll(at(unitTile).anchor, [550, 982]);
  nearAll(at(unitTile).scale, [-0.9, 0.9]);
  nearAll(at(gearTile).anchor, [650, 928]);
  nearAll(at(gearTile).scale, [-0.9, 0.9], "an item too");
  nearAll(at(thrown).scale, [-1.08, 1.08]);
  nearAll(at(dragged).anchor, [300, 570]);
  nearAll(at(dragged).scale, [-2, 2]);
  nearAll(at(fx).scale, [0.9, 0.9]);
});

test("draw: an effect on a dock tile hangs from its slot's piece at the rack's size, behind or over the tiles by depth, unmirrored", () => {
  const { draw } = setup();
  const tile = image("tile");
  const backFx = image("dockBack");
  const frontFx = image("dockFront");
  const calls = draw({
    tileRackImage: RACK(),
    hand: ["Knight"],
    handIsUnit: [true],
    handPoses: new Map([[0, pose(tile)]]),
    castEffects: [
      {
        z: -1,
        pose: pose(backFx),
        x: 4,
        y: 4,
        scale: 1,
        offsetUnits: { x: 10, y: -20 },
        facing: -1,
        dock: { slot: 0, art: { x: 10, y: 20 } },
      },
      {
        z: OVER_UNITS,
        pose: pose(frontFx),
        x: 4,
        y: 4,
        scale: 0.5,
        offsetUnits: { x: 0, y: 0 },
        dock: { slot: 0, art: { x: 0, y: 0 } },
      },
    ],
  });
  ok(drawIndex(calls, backFx) < drawIndex(calls, tile));
  ok(drawIndex(calls, tile) < drawIndex(calls, frontFx));
  // The slot's piece stands its art's (10, 20) back from (550, 982), at
  // 0.9px a unit, and the effect 10 right of and 20 up from that.
  const back = puppetDraws(calls, backFx);
  equal(back.length, 1, "not on the board too");
  nearAll(back[0]!.anchor, [550, 946]);
  nearAll(back[0]!.scale, [0.9, 0.9], "never mirrored");
  const front = puppetDraws(calls, frontFx);
  equal(front.length, 1);
  nearAll(front[0]!.anchor, [550, 982]);
  nearAll(front[0]!.scale, [0.45, 0.45]);
});

test("draw: with no rack art there's no rack and no hand", () => {
  const { draw } = setup();
  const tile = image("tile");
  const calls = draw({
    hand: ["Knight"],
    handPoses: new Map([[0, pose(tile)]]),
  });
  deepEqual(drawsOf(calls, tile), []);
});

test("pixelToHandSlot: which filled rack slot a point is over", () => {
  const { renderer, draw } = setup();
  equal(renderer.pixelToHandSlot(550, 900), null, "no rack drawn yet");
  draw({ tileRackImage: RACK(), hand: ["Knight", null, "Archer"] });
  equal(renderer.pixelToHandSlot(550, 900), 0);
  equal(renderer.pixelToHandSlot(650, 900), null, "an emptied slot");
  equal(renderer.pixelToHandSlot(750, 900), 2);
  equal(renderer.pixelToHandSlot(850, 900), null, "past the end of the hand");
  equal(renderer.pixelToHandSlot(499, 900), null);
  equal(renderer.pixelToHandSlot(1101, 900), null);
  equal(renderer.pixelToHandSlot(550, 849), null);
  equal(renderer.pixelToHandSlot(550, 1001), null);
  draw();
  equal(renderer.pixelToHandSlot(550, 900), null, "the rack went away");
});

test("draw: the door stands on the bottom edge with its deck count on the banner", () => {
  const { draw } = setup();
  const door = image("door");
  const calls = draw({ door: { pose: pose(door), deckCount: 17 } });
  const [sprite] = puppetDraws(calls, door);
  nearAll(sprite!.anchor, [93, 1000]);
  nearAll(sprite!.scale, [1, 1]);
  const label = calls.findIndex((c) => c.method === "fillText");
  deepEqual(calls.slice(label - 4, label + 1), [
    { method: "set:fillStyle", args: ["#191919"] },
    {
      method: "set:font",
      args: ['38px "Arial Rounded MT Bold", system-ui, sans-serif'],
    },
    { method: "set:textAlign", args: ["center"] },
    { method: "set:textBaseline", args: ["middle"] },
    { method: "fillText", args: ["17", 36, 980] },
  ]);
});

test("pixelOnDoor: the door's drop box, only while a door is drawn", () => {
  const { renderer, draw } = setup();
  equal(renderer.pixelOnDoor(43, 950), false, "no door drawn yet");
  draw({ door: { pose: pose(image("door")), deckCount: 0 } });
  equal(renderer.pixelOnDoor(43, 950), true);
  equal(renderer.pixelOnDoor(-2, 845), true, "top-left corner");
  equal(renderer.pixelOnDoor(78, 990), true, "bottom-right corner");
  equal(renderer.pixelOnDoor(-3, 950), false);
  equal(renderer.pixelOnDoor(79, 950), false);
  equal(renderer.pixelOnDoor(43, 844), false);
  equal(renderer.pixelOnDoor(43, 991), false);
  draw({ door: { pose: [], deckCount: 0 } });
  equal(renderer.pixelOnDoor(43, 950), false, "a door with no art isn't drawn");
  draw();
  equal(renderer.pixelOnDoor(43, 950), false);
});

test("draw: tiles thrown from the door arc and tumble toward their rack slots", () => {
  const { draw } = setup();
  const [tumbling, landed, blank] = [
    image("tumbling"),
    image("landed"),
    image("blank"),
  ];
  const calls = draw({
    tileRackImage: RACK(),
    handIsUnit: [true, false],
    tileFlights: [
      {
        pose: pose(tumbling),
        slot: 2,
        progress: 0.5,
        lift: 10,
        rotation: 0.3,
        scale: 1.2,
      },
      {
        pose: pose(landed),
        slot: 1,
        progress: 1.5,
        lift: 0,
        rotation: 0,
        scale: 1,
      },
      { pose: [], slot: 0, progress: 0.5, lift: 0, rotation: 0, scale: 1 },
    ],
  });
  // Halfway from the doorway (36, 930) to slot 2's feet (750, 982), 10px
  // up, spun about the tile's middle (45px above its feet).
  const [mid] = puppetDraws(calls, tumbling);
  nearCalls(calls.slice(mid!.saveIndex - 4, mid!.saveIndex), [
    { method: "save", args: [] },
    { method: "translate", args: [393, 901] },
    { method: "rotate", args: [0.3] },
    { method: "translate", args: [0, 45] },
  ]);
  nearAll(mid!.scale, [1.08, 1.08], "1.2x a rack tile's size");
  // Done (progress held at 1), in slot 1 - a gear tile, so lifted like one.
  const [done] = puppetDraws(calls, landed);
  nearAll(calls[done!.saveIndex - 3]!.args, [650, 883]);
  deepEqual(drawsOf(calls, blank), []);
});

test("draw: a thrown tile with no rack to land in isn't drawn", () => {
  const { draw } = setup();
  const tile = image("tile");
  const calls = draw({
    tileFlights: [
      {
        pose: pose(tile),
        slot: 0,
        progress: 0.5,
        lift: 0,
        rotation: 0,
        scale: 1,
      },
    ],
  });
  deepEqual(drawsOf(calls, tile), []);
});

test("draw: the action-point wheel, its undo arrow while there's something to undo, and a gem per point", () => {
  const { draw } = setup();
  const wheel = image("wheel", 100, 80);
  const arrow = image("arrow", 20, 30);
  const gem = image("gem", 10, 40);
  const calls = draw({
    apWheel: {
      background: wheel,
      arrow,
      gem,
      arrowVisible: true,
      effects: [],
      gems: [
        { scale: 1, opacity: 1 },
        { scale: 0.5, opacity: 0.4 },
        { scale: 1, opacity: 0 },
      ],
    },
  });
  // Centred 75 points in and 26 up, at 2px a point: (150, 948).
  deepEqual(drawsOf(calls, wheel), [[100, 908]]);
  deepEqual(drawsOf(calls, arrow), [[108, 928]]);
  const gems = calls.flatMap((c, i) =>
    c.method === "drawImage" && c.args[0] === gem ? [i] : [],
  );
  equal(gems.length, 2, "an empty slot has no gem");
  const deg = (d: number) => (d * Math.PI) / 180;
  deepEqual(calls.slice(gems[0]! - 4, gems[0]! + 1), [
    { method: "set:globalAlpha", args: [1] },
    { method: "translate", args: [150, 948] },
    { method: "rotate", args: [deg(-91)] },
    { method: "scale", args: [1, 1] },
    { method: "drawImage", args: [gem, 0, -40] },
  ]);
  deepEqual(calls.slice(gems[1]! - 4, gems[1]! - 1), [
    { method: "set:globalAlpha", args: [0.4] },
    { method: "translate", args: [150, 948] },
    { method: "rotate", args: [deg(-163)] },
  ]);
});

test("draw: an effect on the wheel turns about its centre, over the gems, its art hung from its offset at a pixel a unit", () => {
  const { draw } = setup();
  const gem = image("gem", 10, 40);
  const spark = image("spark");
  const calls = draw({
    apWheel: {
      background: image("wheel", 100, 80),
      arrow: null,
      gem,
      arrowVisible: false,
      gems: [{ scale: 1, opacity: 1 }],
      effects: [
        { pose: pose(spark), rotationDeg: -144, offsetUnits: { x: -6, y: 20 } },
      ],
    },
  });
  const [sprite] = puppetDraws(calls, spark);
  nearAll(sprite!.anchor, [-6, 20]);
  nearAll(sprite!.scale, [1, 1]);
  deepEqual(calls.slice(sprite!.saveIndex - 3, sprite!.saveIndex), [
    { method: "save", args: [] },
    { method: "translate", args: [150, 948] },
    { method: "rotate", args: [(-144 * Math.PI) / 180] },
  ]);
  ok(drawIndex(calls, spark) > drawIndex(calls, gem), "over the gems");
});

test("draw: the wheel's effects show even with no gem art", () => {
  const { draw } = setup();
  const spark = image("spark");
  const calls = draw({
    apWheel: {
      background: image("wheel", 100, 80),
      arrow: null,
      gem: null,
      arrowVisible: false,
      gems: [],
      effects: [
        { pose: pose(spark), rotationDeg: 0, offsetUnits: { x: 0, y: 0 } },
      ],
    },
  });
  equal(puppetDraws(calls, spark).length, 1);
});

test("draw: the wheel's arrow hides with nothing to undo, and missing arrow or gem art is skipped", () => {
  const { draw } = setup();
  const wheel = image("wheel", 100, 80);
  const arrow = image("arrow", 20, 30);
  let calls = draw({
    apWheel: {
      background: wheel,
      arrow,
      gem: null,
      arrowVisible: false,
      effects: [],
      gems: [{ scale: 1, opacity: 1 }],
    },
  });
  deepEqual(drawsOf(calls, arrow), []);
  equal(calls.filter((c) => c.method === "drawImage").length, 1);
  calls = draw({
    apWheel: {
      background: wheel,
      arrow: null,
      gem: null,
      arrowVisible: true,
      effects: [],
      gems: [],
    },
  });
  equal(calls.filter((c) => c.method === "drawImage").length, 1);
});

test("pixelOnApWheel: the wheel art's box, only while it's drawn", () => {
  const { renderer, draw } = setup();
  equal(renderer.pixelOnApWheel(150, 948), false, "no wheel drawn yet");
  draw({
    apWheel: {
      background: image("wheel", 100, 80),
      arrow: null,
      gem: null,
      arrowVisible: false,
      effects: [],
      gems: [],
    },
  });
  equal(renderer.pixelOnApWheel(150, 948), true);
  equal(renderer.pixelOnApWheel(200, 988), true, "corner");
  equal(renderer.pixelOnApWheel(100, 908), true, "opposite corner");
  equal(renderer.pixelOnApWheel(201, 948), false);
  equal(renderer.pixelOnApWheel(99, 948), false);
  equal(renderer.pixelOnApWheel(150, 989), false);
  equal(renderer.pixelOnApWheel(150, 907), false);
  draw();
  equal(renderer.pixelOnApWheel(150, 948), false);
});

test("draw: the wheel's reset flash covers the whole screen at its opacity", () => {
  const { draw } = setup();
  const flash = image("flash", 16, 16);
  let calls = draw({ resetFlash: { image: flash, opacity: 0.6 } });
  const at = drawIndex(calls, flash);
  deepEqual(calls[at - 1], { method: "set:globalAlpha", args: [0.6] });
  deepEqual(calls[at]!.args, [flash, 0, 0, 1600, 1000]);
  calls = draw({ resetFlash: { image: flash, opacity: 0 } });
  deepEqual(drawsOf(calls, flash), []);
});

/** The four buttons along the top, each with its own art at its real size. */
const HUD_ART = {
  back: image("back", 136, 150),
  settings: image("settings", 136, 150),
  help: image("help", 136, 150),
  chat: image("chat", 136, 150),
};
const HUD_BUTTONS: HudButtonDraw[] = (
  ["back", "settings", "help", "chat"] as const
).map((button) => ({ button, image: HUD_ART[button] }));

test("draw: the top buttons sit where the iPad's 1024-wide screen has them, each at its art's own size there", () => {
  const { draw } = setup({ width: 960, height: 720 });
  const calls = draw({ hudButtons: HUD_BUTTONS });
  // Centred 22 and 64 points in from the left and 65 and 23 from the right
  // of 512, all 18 down: the art's corner is 68 left of and 75 over that.
  // Then all of it is scaled from 1024 wide to the canvas's 960.
  deepEqual(
    Object.values(HUD_ART).map((art) => drawsOf(calls, art)),
    [-24, 60, 826, 910].map((x) => [
      [x * 0.9375, -39 * 0.9375, 136 * 0.9375, 150 * 0.9375],
    ]),
  );
});

test("draw: Submit sits 41 points in from the right edge and 25 up from the bottom, at its art's own size, its glow over it at its opacity", () => {
  const { draw } = setup();
  const submit = image("submit", 256, 180);
  const glow = image("glow", 256, 180);
  // Centred on (1600 - 82, 1000 - 50).
  let calls = draw({ submitButton: { image: submit, overlay: null } });
  deepEqual(drawsOf(calls, submit), [[1390, 860]]);
  calls = draw({
    submitButton: { image: submit, overlay: { image: glow, alpha: 0.7 } },
  });
  const at = drawIndex(calls, glow);
  ok(at > drawIndex(calls, submit), "over the button");
  deepEqual(calls[at - 1], { method: "set:globalAlpha", args: [0.7] });
  deepEqual(calls[at]!.args, [glow, 1390, 860]);
  // No button, nothing drawn.
  calls = draw({ submitButton: null });
  deepEqual(drawsOf(calls, submit), []);
});

test("pixelOnSubmitButton: its plate only - not the art's empty edges - and only while it's drawn", () => {
  const { renderer, draw } = setup();
  equal(renderer.pixelOnSubmitButton(1518, 950), false, "nothing drawn yet");
  draw({ submitButton: { image: image("submit", 256, 180), overlay: null } });
  // The plate is (63, 45) to (194, 136) of the art at (1390, 860).
  equal(renderer.pixelOnSubmitButton(1518, 950), true);
  equal(renderer.pixelOnSubmitButton(1453, 905), true, "top-left corner");
  equal(renderer.pixelOnSubmitButton(1584, 996), true, "bottom-right corner");
  equal(renderer.pixelOnSubmitButton(1452, 950), false);
  equal(renderer.pixelOnSubmitButton(1585, 950), false);
  equal(renderer.pixelOnSubmitButton(1518, 904), false);
  equal(renderer.pixelOnSubmitButton(1518, 997), false);
  equal(renderer.pixelOnSubmitButton(1400, 870), false, "the art's edge");
  draw();
  equal(renderer.pixelOnSubmitButton(1518, 950), false);
});

test("draw: a replay's film strip sits centred 245 points in and 25 up, fast-forward over it 76 in and 26 up, each at its art's own size - and a piece that didn't load isn't drawn", () => {
  const { draw } = setup();
  const bar = image("bar", 734, 102);
  const fastForward = image("ff", 136, 150);
  // Centred on (490, 1000 - 50) and (152, 1000 - 52).
  let calls = draw({ replay: { bar, fastForward } });
  deepEqual(drawsOf(calls, bar), [[123, 899]]);
  deepEqual(drawsOf(calls, fastForward), [[84, 873]]);
  ok(drawIndex(calls, fastForward) > drawIndex(calls, bar), "over the strip");
  calls = draw({ replay: { bar: null, fastForward } });
  deepEqual(drawsOf(calls, fastForward), [[84, 873]]);
  calls = draw({ replay: { bar, fastForward: null } });
  deepEqual(drawsOf(calls, bar), [[123, 899]]);
  // No replay, nothing drawn.
  calls = draw({ replay: null });
  deepEqual([drawsOf(calls, bar), drawsOf(calls, fastForward)], [[], []]);
});

test("pixelOnFastForward: its plate only - not the art's empty edges - and only while it's drawn", () => {
  const { renderer, draw } = setup();
  const fastForward = image("ff", 136, 150);
  equal(renderer.pixelOnFastForward(152, 948), false, "nothing drawn yet");
  draw({ replay: { bar: null, fastForward } });
  // The plate is (36, 42) to (100, 106) of the art at (84, 873).
  equal(renderer.pixelOnFastForward(152, 948), true);
  equal(renderer.pixelOnFastForward(120, 915), true, "top-left corner");
  equal(renderer.pixelOnFastForward(184, 979), true, "bottom-right corner");
  equal(renderer.pixelOnFastForward(119, 948), false);
  equal(renderer.pixelOnFastForward(185, 948), false);
  equal(renderer.pixelOnFastForward(152, 914), false);
  equal(renderer.pixelOnFastForward(152, 980), false);
  equal(renderer.pixelOnFastForward(90, 880), false, "the art's edge");
  draw({ replay: { bar: image("bar", 734, 102), fastForward: null } });
  equal(renderer.pixelOnFastForward(152, 948), false, "a strip, no button");
  draw();
  equal(renderer.pixelOnFastForward(152, 948), false);
});

test("draw: Next Game stands in Submit's place, at its own art's size, its two lines centred over it in the header font and their colour", () => {
  const { draw } = setup();
  const next = image("next", 142, 100);
  const calls = draw({
    nextGameButton: { image: next, label: "Next\nGame" },
  });
  // Centred on (1600 - 82, 1000 - 50), as Submit is.
  deepEqual(drawsOf(calls, next), [[1447, 900]]);
  // Two 20-pixel lines (16 up, 4 down) round the plate's middle, 950.
  const [first, second] = [textDraw(calls, "Next"), textDraw(calls, "Game")];
  deepEqual(
    [first.at, second.at],
    [
      [1518, 946],
      [1518, 966],
    ],
  );
  equal(first.font, '64px "BlambotFXProHeavyLowerCapsBB", sans-serif');
  deepEqual(
    [first.fill, first.align, first.baseline],
    ["rgb(210, 220, 210)", "center", "alphabetic"],
  );
  ok(drawIndex(calls, next) < calls.findIndex((c) => c.args[0] === "Next"));
});

test("draw: Next Game's label comes down from 32 points until both lines fit inside the plate less 4 points each side and 7 top and bottom - but no further than 8", () => {
  const { draw, ctx } = setup();
  const next = image("next", 142, 100);
  // A line as tall as the font's size: two fit the 72-pixel box at 36.
  (ctx as unknown as Record<string, unknown>).fontMetricsPerPixel = {
    ascent: 0.75,
    descent: 0.25,
    letter: 0.5,
  };
  let calls = draw({ nextGameButton: { image: next, label: "Next\nGame" } });
  equal(
    textDraw(calls, "Game").font,
    '36px "BlambotFXProHeavyLowerCapsBB", sans-serif',
  );
  (ctx as unknown as Record<string, unknown>).fontMetricsPerPixel = {
    ascent: 7.5,
    descent: 2.5,
    letter: 0.5,
  };
  calls = draw({ nextGameButton: { image: next, label: "Next\nGame" } });
  equal(
    textDraw(calls, "Game").font,
    '16px "BlambotFXProHeavyLowerCapsBB", sans-serif',
  );
});

test("pixelOnNextGameButton: its plate only, and only while it's drawn", () => {
  const { renderer, draw } = setup();
  equal(renderer.pixelOnNextGameButton(1518, 950), false, "nothing drawn yet");
  draw({
    nextGameButton: { image: image("next", 142, 100), label: "Next\nGame" },
  });
  // The plate is (5, 4) to (136, 95) of the art at (1447, 900).
  equal(renderer.pixelOnNextGameButton(1518, 950), true);
  equal(renderer.pixelOnNextGameButton(1452, 904), true, "top-left corner");
  equal(renderer.pixelOnNextGameButton(1583, 995), true, "bottom-right corner");
  equal(renderer.pixelOnNextGameButton(1451, 950), false);
  equal(renderer.pixelOnNextGameButton(1584, 950), false);
  equal(renderer.pixelOnNextGameButton(1518, 903), false);
  equal(renderer.pixelOnNextGameButton(1518, 996), false);
  draw();
  equal(renderer.pixelOnNextGameButton(1518, 950), false);
});

test("draw: Rematch sits centred 41 points in and 65 up, over Submit's spot, at its own art's size, its word fitted over it inside 1 point each side and 4 top and bottom, then its glow centred on it at its opacity", () => {
  const { draw, ctx } = setup();
  const rematch = image("rematch", 142, 50);
  const glow = image("glow", 256, 90);
  // A line as tall as the font's size, each letter half as wide: "Rematch"
  // fits the 138x34-pixel box at 33, its ascent and descent each rounded
  // up (25 + 9) - at 34 they'd come to 35.
  (ctx as unknown as Record<string, unknown>).fontMetricsPerPixel = {
    ascent: 0.75,
    descent: 0.25,
    letter: 0.5,
  };
  let calls = draw({
    rematchButton: {
      image: rematch,
      label: "Rematch",
      overlay: { image: glow, alpha: 0.25 },
    },
  });
  // Centred on (1600 - 82, 1000 - 130).
  deepEqual(drawsOf(calls, rematch), [[1447, 845]]);
  deepEqual(drawsOf(calls, glow), [[1390, 825]]);
  const word = textDraw(calls, "Rematch");
  equal(word.font, '33px "BlambotFXProHeavyLowerCapsBB", sans-serif');
  // Its 33-pixel line round the art's middle, 870: 24.75 up from the
  // baseline, 8.25 down.
  deepEqual(word.at, [1518, 878.25]);
  deepEqual(
    [word.fill, word.align, word.baseline],
    ["rgb(210, 220, 210)", "center", "alphabetic"],
  );
  const wordAt = calls.findIndex((c) => c.args[0] === "Rematch");
  ok(drawIndex(calls, rematch) < wordAt);
  ok(wordAt < drawIndex(calls, glow), "the glow over its word");
  const glowAt = drawIndex(calls, glow);
  deepEqual(calls[glowAt - 1], { method: "set:globalAlpha", args: [0.25] });
  // With no glow, just the button.
  calls = draw({
    rematchButton: { image: rematch, label: "Rematch", overlay: null },
  });
  deepEqual(drawsOf(calls, rematch), [[1447, 845]]);
  deepEqual(drawsOf(calls, glow), []);
  calls = draw({ rematchButton: null });
  deepEqual(drawsOf(calls, rematch), []);
});

test("pixelOnRematchButton: its plate only, and only while it's drawn", () => {
  const { renderer, draw } = setup();
  equal(renderer.pixelOnRematchButton(1518, 870), false, "nothing drawn yet");
  draw({
    rematchButton: {
      image: image("rematch", 142, 50),
      label: "Rematch",
      overlay: null,
    },
  });
  // The plate is (5, 2) to (136, 47) of the art at (1447, 845).
  equal(renderer.pixelOnRematchButton(1518, 870), true);
  equal(renderer.pixelOnRematchButton(1452, 847), true, "top-left corner");
  equal(renderer.pixelOnRematchButton(1583, 892), true, "bottom-right corner");
  equal(renderer.pixelOnRematchButton(1451, 870), false);
  equal(renderer.pixelOnRematchButton(1584, 870), false);
  equal(renderer.pixelOnRematchButton(1518, 846), false);
  equal(renderer.pixelOnRematchButton(1518, 893), false);
  draw();
  equal(renderer.pixelOnRematchButton(1518, 870), false);
});

test("pixelToHudButton: each top button's plate only - not its art's empty edges, which reach over the next one - and only while it's drawn", () => {
  const { renderer, draw } = setup({ width: 960, height: 720 });
  /** The button under a point of the 1024-wide screen. */
  const at = (x: number, y: number) =>
    renderer.pixelToHudButton(x * 0.9375, y * 0.9375);
  equal(at(44, 36), null, "nothing drawn yet");
  draw({ hudButtons: HUD_BUTTONS });
  // Each plate is (36, 42) to (100, 106) of its art.
  for (const [button, left] of [
    ["back", 12],
    ["settings", 96],
    ["help", 862],
    ["chat", 946],
  ] as const) {
    equal(at(left + 32, 36), button);
    equal(at(left, 3), button, "top-left corner");
    equal(at(left + 64, 67), button, "bottom-right corner");
    equal(at(left - 1, 36), null);
    equal(at(left + 65, 36), null);
    equal(at(left + 32, 2), null);
    equal(at(left + 32, 68), null);
  }
  // One that's hidden gives way to what's behind it; the rest still answer.
  draw({ hudButtons: HUD_BUTTONS.filter((b) => b.button !== "settings") });
  equal(at(128, 36), null);
  equal(at(44, 36), "back");
});

test("draw: a dragged hand tile follows the pointer at the size of the tile under it", () => {
  const { draw } = setup();
  const dragged = image("dragged");
  let calls = draw({ handDrag: { pose: pose(dragged), x: 300, y: 570 } });
  const [sprite] = puppetDraws(calls, dragged);
  nearAll(sprite!.anchor, [300, 570]);
  nearAll(sprite!.scale, [2, 2]);
  calls = draw({ handDrag: { pose: [], x: 300, y: 570 } });
  equal(calls.filter((c) => c.method === "save").length, 0);
});

test("draw: the hint arrow sits beside its target tile, pointing at it, bobbing in and out", () => {
  const { draw } = setup();
  const arrow = image("arrow", 128, 128);
  // 64 design pixels on a 1024-wide screen is 100px here; it sits 20px plus
  // half its size back from the target, (500, 700) - the centre of (2,1).
  const placed = (
    orientation: "Up" | "Down" | "Left" | "Right",
    animMs = 0,
  ) => {
    const calls = draw({
      arrow: {
        image: arrow,
        target: { kind: "tile", x: 2, y: 1 },
        orientation,
        animMs,
      },
    });
    const at = drawIndex(calls, arrow);
    deepEqual(calls[at]!.args, [arrow, -50, -50, 100, 100]);
    return [...calls[at - 2]!.args, ...calls[at - 1]!.args];
  };
  nearAll(placed("Right"), [430, 700, 0]);
  nearAll(placed("Left"), [570, 700, Math.PI]);
  nearAll(placed("Down"), [500, 630, Math.PI / 2]);
  nearAll(placed("Up"), [500, 770, Math.PI * 1.5]);
  // Half a bob later it's 7px further out.
  nearAll(placed("Right", 1000 / 2.2), [423, 700, 0]);
});

test("draw: the hint arrow can point at the wheel or a rack slot, but only while they're on screen", () => {
  const { draw } = setup();
  const arrow = image("arrow", 128, 128);
  const wheel = {
    background: image("wheel", 100, 80),
    arrow: null,
    gem: null,
    arrowVisible: false,
    effects: [],
    gems: [],
  };
  const translateBefore = (calls: Call[]) =>
    calls[drawIndex(calls, arrow) - 2]!.args;

  let calls = draw({
    apWheel: wheel,
    arrow: {
      image: arrow,
      target: { kind: "apWheel" },
      orientation: "Right",
      animMs: 0,
    },
  });
  nearAll(translateBefore(calls), [80, 948]);
  calls = draw({
    arrow: {
      image: arrow,
      target: { kind: "apWheel" },
      orientation: "Right",
      animMs: 0,
    },
  });
  deepEqual(drawsOf(calls, arrow), []);

  calls = draw({
    tileRackImage: RACK(),
    arrow: {
      image: arrow,
      target: { kind: "handSlot", slot: 1 },
      orientation: "Right",
      animMs: 0,
    },
  });
  nearAll(translateBefore(calls), [580, 925]);
  calls = draw({
    arrow: {
      image: arrow,
      target: { kind: "handSlot", slot: 1 },
      orientation: "Right",
      animMs: 0,
    },
  });
  deepEqual(drawsOf(calls, arrow), []);
});

test("draw: the victory celebration is centred on the screen by its corner point, a canvas pixel a unit", () => {
  const { draw } = setup();
  const [burst, banner] = [image("burst"), image("banner")];
  const calls = draw({
    gameOverEffects: [
      { pose: pose(burst), corner: { x: 0, y: 0 } },
      { pose: pose(banner), corner: { x: 20, y: 130 } },
      { pose: [], corner: { x: 0, y: 0 } },
    ],
  });
  nearAll(puppetDraws(calls, burst)[0]!.anchor, [800, 500]);
  nearAll(puppetDraws(calls, burst)[0]!.scale, [1, 1]);
  // Its corner, 20 right of and 130 below its origin, on the middle.
  nearAll(puppetDraws(calls, banner)[0]!.anchor, [780, 370]);
  equal(calls.filter((c) => c.method === "drawImage").length, 2);
});

test("draw: every layer is painted in order, from the board up to the top buttons", () => {
  const { draw } = setup();
  const img = (name: string, w = 100, h = 100) => image(name, w, h);
  const layers = {
    board: img("board", 1024, 768),
    premium: img("premium"),
    glow: img("glow"),
    chevron: img("chevron"),
    ribbon: img("ribbon", 318, 78),
    rack: img("rack", 600, 150),
    handTile: img("handTile"),
    backFx: img("backFx"),
    body: img("body"),
    puff: img("puff"),
    ring: img("ring"),
    frontFx: img("frontFx"),
    shot: img("shot"),
    bolt: img("bolt"),
    burst: img("burst"),
    damage: img("damage"),
    bigAttack: img("bigAttack"),
    door: img("door"),
    thrown: img("thrown"),
    wheel: img("wheel", 100, 80),
    dragged: img("dragged"),
    flash: img("flash"),
    victory: img("victory"),
    rematch: img("rematch"),
    arrow: img("arrow"),
    back: img("back"),
    bio: img("bio"),
  };
  const u = unit(1, 2);
  const calls = draw({
    boardImage: layers.board,
    premiumTiles: [{ type: "power", x: 0, y: 0 }],
    premiumTileImages: new Map([["power", layers.premium]]),
    moveHighlightImage: layers.glow,
    tileGlow: new Map([["1,1", 1]]),
    deployZoneImage: layers.chevron,
    deployZone: [{ x: 2, y: 0, player: 0 }],
    playerBanner: {
      banner: layers.ribbon,
      vsBadge: null,
      numberOpacity: 0,
      sides: [bannerSide(), bannerSide()],
    },
    tileRackImage: layers.rack,
    hand: ["Knight"],
    handPoses: new Map([[0, pose(layers.handTile)]]),
    castEffects: [
      {
        z: OVER_UNITS,
        pose: pose(layers.frontFx),
        x: 3,
        y: 3,
        scale: 1,
        offsetUnits: { x: 0, y: 0 },
      },
      {
        z: -1,
        pose: pose(layers.backFx),
        x: 3,
        y: 3,
        scale: 1,
        offsetUnits: { x: 0, y: 0 },
      },
    ],
    units: [u],
    poses: new Map([[u.id, pose(layers.body)]]),
    smokePuffs: [
      { image: layers.puff, layer: "front", x: 1, y: 2, scale: 1, opacity: 1 },
    ],
    attackTargets: [u],
    attackTargetRingImage: layers.ring,
    projectiles: [
      {
        image: layers.shot,
        from: { x: 0, y: 0 },
        to: { x: 2, y: 0 },
        launchOffsetUnits: null,
        fraction: 0.5,
        liftUnits: 0,
        orient: "direction",
        spinAngle: 0,
      },
    ],
    chainBolts: [
      {
        image: layers.bolt,
        from: { x: 0, y: 0 },
        to: { x: 2, y: 0 },
        thickness: 1,
        flipped: false,
        opacity: 1,
      },
    ],
    effectFlashes: [
      {
        image: layers.burst,
        at: { x: 1, y: 1 },
        anchor: "center",
        aimAt: null,
        scale: 1,
        opacity: 1,
      },
    ],
    flyouts: [
      {
        text: "1",
        font: font(),
        page: layers.damage,
        x: 1,
        y: 2,
        rise: 0,
        alpha: 1,
      },
    ],
    banners: [
      {
        text: "1",
        font: font(),
        page: layers.bigAttack,
        over: { x: 1, y: 2 },
        dropPoints: 0,
        alpha: 1,
      },
    ],
    door: { pose: pose(layers.door), deckCount: 3 },
    tileFlights: [
      {
        pose: pose(layers.thrown),
        slot: 0,
        progress: 0.5,
        lift: 0,
        rotation: 0,
        scale: 1,
      },
    ],
    apWheel: {
      background: layers.wheel,
      arrow: null,
      gem: null,
      arrowVisible: false,
      effects: [],
      gems: [],
    },
    handDrag: { pose: pose(layers.dragged), x: 300, y: 500 },
    resetFlash: { image: layers.flash, opacity: 0.5 },
    gameOverEffects: [{ pose: pose(layers.victory), corner: { x: 0, y: 0 } }],
    rematchButton: { image: layers.rematch, label: "Rematch", overlay: null },
    arrow: {
      image: layers.arrow,
      target: { kind: "tile", x: 0, y: 0 },
      orientation: "Right",
      animMs: 0,
    },
    hudButtons: [{ button: "back", image: layers.back }],
    unitBios: [bioDraw({ art: { ...BIO_ART, background: layers.bio } })],
  });
  const order = Object.values(layers).map((layer) => drawIndex(calls, layer));
  deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
});

// --- the unit bio card ------------------------------------------------------

/** A bio card's art, at its real sizes. Each image stays the same across calls, so a test can look for it. */
const BIO_ART: UnitBioArt = {
  background: image("bioBackground", 418, 441),
  separator: image("bioSeparator", 293, 53),
  wideSeparator: image("bioWideSeparator", 381, 53),
  hpInset: image("bioInset", 125, 31),
  hpBar: image("bioBar", 114, 22),
  hpIcon: image("bioHeart", 56, 56),
  bullet: image("bioBullet", 12, 11),
  physicalDamage: image("bioPhysical", 44, 44),
  magicalDamage: image("bioMagical", 44, 45),
  defense: image("bioDefense", 44, 44),
  resist: image("bioResist", 44, 43),
  rangeIcon: image("bioRange", 44, 44),
  rangeTile: image("bioRangeTile", 24, 23),
  moveIcon: image("bioMove", 44, 46),
  moveTile: image("bioMoveTile", 24, 23),
};
const BIO_PORTRAIT = image("bioPortrait", 256, 256);

/** The same art, with only the background: the rest is left off. */
const BARE_BIO_ART: UnitBioArt = {
  background: BIO_ART.background,
  separator: null,
  wideSeparator: null,
  hpInset: null,
  hpBar: null,
  hpIcon: null,
  bullet: null,
  physicalDamage: null,
  magicalDamage: null,
  defense: null,
  resist: null,
  rangeIcon: null,
  rangeTile: null,
  moveIcon: null,
  moveTile: null,
};

/** What a knight's card says, unless told otherwise. */
function bioFacts(over: Partial<BioFacts> = {}): BioFacts {
  return {
    name: "Knight",
    className: "Fighter",
    help: "Heavily armored and an excellent defender.",
    damageWord: "Physical",
    magical: false,
    rangeWord: "Range:",
    hp: 500,
    maxHp: 1000,
    baseMaxHp: 1000,
    power: 200,
    basePower: 200,
    defense: 20,
    baseDefense: 20,
    resist: 0,
    baseResist: 0,
    maxRange: 1,
    baseMaxRange: 1,
    bonusRange: 0,
    moveRange: 2,
    baseMoveRange: 2,
    ...over,
  };
}

function bioDraw(over: Partial<UnitBioDraw> = {}): UnitBioDraw {
  return {
    art: BIO_ART,
    portrait: BIO_PORTRAIT,
    content: unitBioContent(bioFacts()),
    x: 480,
    y: 324,
    scale: 1,
    opacity: 1,
    ...over,
  };
}

/** A card on the board's own 960x720 canvas. */
function drawBio(over: Partial<UnitBioDraw> = {}): Call[] {
  return setup({ width: 960, height: 720 }).draw({ unitBios: [bioDraw(over)] });
}

/** Where `img` is drawn on the card, as x, y; once per draw. */
const bioPlaces = (calls: Call[], img: unknown) =>
  drawsOf(calls, img).map((args) => args.slice(0, 2));

test("unit bio: the card's laid out with its centre at (x, y), scaled and faded as a whole", () => {
  const calls = setup({ width: 960, height: 720 }).draw({
    unitBios: [bioDraw({ x: 400, y: 300, scale: 0.5, opacity: 0.25 })],
  });
  const at = drawIndex(calls, BIO_ART.background);
  equal(setBefore(calls, at, "globalAlpha"), 0.25);
  const transforms = calls
    .slice(0, at)
    .filter((c) => c.method === "translate" || c.method === "scale")
    .slice(-3);
  deepEqual(transforms, [
    { method: "translate", args: [400, 300] },
    { method: "scale", args: [0.5, 0.5] },
    { method: "translate", args: [-209, -220.5] },
  ]);
  deepEqual(bioPlaces(calls, BIO_ART.background), [[0, 0]]);
  equal(
    setBefore(
      calls,
      calls.findIndex((c) => c.method === "fillText"),
      "globalAlpha",
    ),
    0.25,
    "and the words with it",
  );
});

test("unit bio: the portrait's in the top-left corner, 7pt in, at 0.3906 of its size", () => {
  const [drawn] = drawsOf(drawBio(), BIO_PORTRAIT);
  deepEqual(drawn!.slice(0, 2), [14, 14]);
  near(drawn![2], 256 * 0.3906);
  near(drawn![3], 256 * 0.3906);
});

test("unit bio: the title and class are centred in what the portrait leaves, 18pt and 37pt down", () => {
  const calls = drawBio();
  const left = 256 * 0.3906 + 14;
  const mid = left + (418 - left) / 2;
  const title = textDraw(calls, "Knight");
  near(title.at[0], mid);
  near(title.at[1], 36 - 10 + 16, "a 20-tall line with a 16 ascent");
  equal(title.font, '52px "BlambotFXProLightBB", sans-serif');
  equal(title.align, "center");
  equal(title.baseline, "alphabetic");
  equal(title.fill, "rgb(255, 255, 220)");
  deepEqual(title.shadow, ["rgba(0, 0, 0, 0.75)", 1.8, 1.8, 3]);

  const className = textDraw(calls, "Fighter");
  near(className.at[0], mid);
  near(className.at[1], 74 - 10 + 16);
  equal(className.font, '28px "BlambotFXProLightBB", sans-serif');
  equal(className.align, "center");
  equal(className.fill, "rgb(220, 220, 220)");
  deepEqual(className.shadow, ["rgba(0, 0, 0, 0.75)", 0.8, 1.2, 3]);
});

test("unit bio: with no portrait, the header leaves 50pt for one", () => {
  const calls = drawBio({ portrait: null });
  equal(drawsOf(calls, BIO_PORTRAIT).length, 0);
  near(textDraw(calls, "Knight").at[0], 114 + (418 - 114) / 2);
  deepEqual(bioPlaces(calls, BIO_ART.separator), [[114, 100 - 26.5]]);
});

test("unit bio: the rule under the header starts past the portrait, 50pt down", () => {
  const [[x, y]] = bioPlaces(drawBio(), BIO_ART.separator) as [number[]];
  near(x!, 256 * 0.3906 + 14);
  near(y!, 100 - 26.5);
});

test("unit bio: a long title and class shrink once they wrap past their boxes, to their 12pt and 8pt floors", () => {
  // The test canvas measures 6 pixels a letter and 20 a line, whatever the
  // size. The title's 284 wide, less 1.8 of shadow, and 52 tall, less 1.8: two
  // lines fit, three don't.
  const fontOf = (name: string, className: string, text: string) =>
    textDraw(
      drawBio({ content: unitBioContent(bioFacts({ name, className })) }),
      text,
    ).font;
  const twoLines = "x".repeat(94);
  const threeLines = "x".repeat(95);
  equal(
    fontOf(twoLines, "Fighter", twoLines),
    '52px "BlambotFXProLightBB", sans-serif',
  );
  equal(
    fontOf(threeLines, "Fighter", threeLines),
    '24px "BlambotFXProLightBB", sans-serif',
  );
  // The class's 36 tall, less 1.2: only the one line fits.
  const oneLine = "x".repeat(47);
  const wrapped = "x".repeat(48);
  equal(
    fontOf("Knight", oneLine, oneLine),
    '28px "BlambotFXProLightBB", sans-serif',
  );
  equal(
    fontOf("Knight", wrapped, wrapped),
    '16px "BlambotFXProLightBB", sans-serif',
  );
});

test("unit bio: a label's width loses its shadow too: text that only fits the whole box has to come down", () => {
  const { draw, ctx } = setup({ width: 960, height: 720 });
  // 283.6 wide at 28: over the class's 284 less its shadow's 0.8, but under 284.
  (ctx as unknown as Record<string, unknown>).fontMetricsPerPixel = {
    ascent: 0.75,
    descent: 0.25,
    letter: 283.6 / (4 * 28),
  };
  const calls = draw({
    unitBios: [
      bioDraw({ content: unitBioContent(bioFacts({ className: "xxxx" })) }),
    ],
  });
  equal(textDraw(calls, "xxxx").font, '27px "BlambotFXProLightBB", sans-serif');
});

test("unit bio: by the real font's metrics, the title comes down to 49 pixels to clear its box and shadow, and the class stays put", () => {
  const { draw, ctx } = setup({ width: 960, height: 720 });
  (ctx as unknown as Record<string, unknown>).fontMetricsPerPixel = {
    ascent: 0.75,
    descent: 0.25,
    letter: 0.5,
  };
  const calls = draw({ unitBios: [bioDraw()] });
  equal(
    textDraw(calls, "Knight").font,
    '49px "BlambotFXProLightBB", sans-serif',
  );
  equal(
    textDraw(calls, "Fighter").font,
    '28px "BlambotFXProLightBB", sans-serif',
  );
  equal(
    textDraw(calls, "Range:").font,
    '32px "BlambotFXProLightBB", sans-serif',
  );
});

test("unit bio: the HP row: the heart and bullet, the bar in its inset, 67pt down", () => {
  const calls = drawBio();
  deepEqual(bioPlaces(calls, BIO_ART.hpIcon), [[14, 134 - 28]]);
  deepEqual(bioPlaces(calls, BIO_ART.hpInset), [[90, 134 - 15.5]]);
  deepEqual(drawsOf(calls, BIO_ART.hpBar), [[0, 0, 57, 22, 95.5, 123, 57, 22]]);
  ok(
    drawIndex(calls, BIO_ART.hpInset) < drawIndex(calls, BIO_ART.hpBar),
    "the bar over its inset",
  );
  deepEqual(bioPlaces(calls, BIO_ART.bullet)[0], [70, 134 - 5.5]);
});

test("unit bio: the HP's two halves meet 20pt past the inset's length after its middle, the first ending there, the second starting", () => {
  const calls = drawBio();
  const hp = textDraw(calls, "500/");
  deepEqual(hp.at, [317.5, 134 - 10 + 16]);
  equal(hp.align, "right");
  equal(hp.fill, "rgb(255, 255, 255)");
  equal(hp.font, '32px "BlambotFXProLightBB", sans-serif');
  const max = textDraw(calls, "1000");
  deepEqual(max.at, [317.5, 134 - 10 + 16]);
  equal(max.align, "left");
});

test("unit bio: the attack row: its icon and bullet, its label 45pt in, 87pt down", () => {
  const calls = drawBio();
  deepEqual(bioPlaces(calls, BIO_ART.physicalDamage), [[14, 174 - 22]]);
  equal(drawsOf(calls, BIO_ART.magicalDamage).length, 0);
  deepEqual(bioPlaces(calls, BIO_ART.bullet)[1], [70, 174 - 5.5]);
  const label = textDraw(calls, "200 Physical");
  deepEqual(label.at, [90, 174 - 10 + 16]);
  equal(label.align, "left");
  equal(label.fill, "rgb(255, 255, 255)");
});

test("unit bio: a magic attack shows the magic icon", () => {
  const calls = drawBio({
    content: unitBioContent(bioFacts({ magical: true, damageWord: "Magical" })),
  });
  deepEqual(bioPlaces(calls, BIO_ART.magicalDamage), [[14, 174 - 22.5]]);
  equal(drawsOf(calls, BIO_ART.physicalDamage).length, 0);
});

test("unit bio: with no attack, there's no attack row", () => {
  const calls = drawBio({
    content: unitBioContent(bioFacts({ power: 0, basePower: 0 })),
  });
  equal(drawsOf(calls, BIO_ART.physicalDamage).length, 0);
  equal(drawsOf(calls, BIO_ART.magicalDamage).length, 0);
  equal(
    calls.some((c) => c.method === "fillText" && c.args[0] === "0 Physical"),
    false,
  );
  deepEqual(bioPlaces(calls, BIO_ART.defense), [[14, 174 - 22]], "it moves up");
});

test("unit bio: the Defense and Resist row, side by side 107pt down", () => {
  const calls = drawBio();
  deepEqual(bioPlaces(calls, BIO_ART.defense), [[14, 214 - 22]]);
  deepEqual(bioPlaces(calls, BIO_ART.resist), [[214, 214 - 21.5]]);
  const bullets = bioPlaces(calls, BIO_ART.bullet);
  deepEqual(bullets[2], [70, 214 - 5.5]);
  deepEqual(bullets[3], [270, 214 - 5.5]);
  deepEqual(textDraw(calls, "20%").at, [90, 214 - 10 + 16]);
  deepEqual(textDraw(calls, "0%").at, [290, 214 - 10 + 16]);
});

test("unit bio: a raised stat's label is green, a lowered one red", () => {
  const calls = drawBio({
    content: unitBioContent(bioFacts({ maxHp: 1200, power: 100 })),
  });
  equal(textDraw(calls, "1200").fill, "rgb(50, 255, 50)");
  equal(textDraw(calls, "100 Physical").fill, "rgb(255, 100, 100)");
  equal(textDraw(calls, "500/").fill, "rgb(255, 255, 255)", "only the max");
});

test("unit bio: the range rows: the word ending 67pt in, each row's icon then its squares, then the count", () => {
  const calls = drawBio();
  const word = textDraw(calls, "Range:");
  deepEqual(word.at, [134, 274 - 10 + 16]);
  equal(word.align, "right");
  equal(word.font, '32px "BlambotFXProLightBB", sans-serif');
  deepEqual(bioPlaces(calls, BIO_ART.rangeIcon), [[144, 257 - 22]]);
  deepEqual(bioPlaces(calls, BIO_ART.rangeTile), [[186, 257 - 11.5]]);
  deepEqual(bioPlaces(calls, BIO_ART.moveIcon), [[144, 291 - 23]]);
  deepEqual(bioPlaces(calls, BIO_ART.moveTile), [
    [186, 291 - 11.5],
    [210, 291 - 11.5],
  ]);
  const attack = textDraw(calls, "1");
  deepEqual(attack.at, [186 + 24 + 10, 257 - 10 + 16]);
  equal(attack.font, '24px "BlambotFXProLightBB", sans-serif');
  equal(attack.align, "left");
  deepEqual(textDraw(calls, "2").at, [186 + 48 + 10, 291 - 10 + 16]);
});

test("unit bio: a row of no squares has its count where the first would be", () => {
  const calls = drawBio({
    content: unitBioContent(bioFacts({ moveRange: 0, baseMoveRange: 0 })),
  });
  equal(drawsOf(calls, BIO_ART.moveTile).length, 0);
  deepEqual(textDraw(calls, "0%").at, [290, 214 - 10 + 16]);
  const zero = calls.filter(
    (c) => c.method === "fillText" && c.args[0] === "0",
  );
  deepEqual(zero[0]!.args.slice(1), [186, 291 - 10 + 16]);
});

test("unit bio: a long 'Range:' shrinks to its 58pt box, down to 8pt", () => {
  const font = (rangeWord: string) =>
    textDraw(
      drawBio({ content: unitBioContent(bioFacts({ rangeWord })) }),
      rangeWord,
    ).font;
  equal(font("x".repeat(19)), '32px "BlambotFXProLightBB", sans-serif');
  equal(font("x".repeat(20)), '16px "BlambotFXProLightBB", sans-serif');
});

test("unit bio: the wide rule's at the footer, 7pt in", () => {
  deepEqual(bioPlaces(drawBio(), BIO_ART.wideSeparator), [[14, 314 - 26.5]]);
});

test("unit bio: the help text wraps to its 180pt box, centred down its 60pt", () => {
  // 6 pixels a letter: 60 letters to the 360-pixel line.
  const help = `${"a".repeat(40)} ${"b".repeat(30)}`;
  const calls = drawBio({ content: unitBioContent(bioFacts({ help })) });
  // A 20-tall line twice over, in the middle of a 120-tall box from 314.
  const first = textDraw(calls, "a".repeat(40));
  deepEqual(first.at, [34, 314 + 40 + 16]);
  equal(first.font, '24px "BlambotFXProLightBB", sans-serif');
  equal(first.align, "left");
  equal(first.fill, "rgb(255, 255, 255)");
  deepEqual(textDraw(calls, "b".repeat(30)).at, [34, 314 + 40 + 20 + 16]);
});

/** What a Runemetal's card says. */
const ITEM_CONTENT: BioContent = {
  kind: "item",
  name: "Runemetal",
  className: "Gear: Weapon",
  help: "Permanently increases an ally's Power by 50%.",
};

test("item bio: the header's a unit's, title, class, portrait and rule", () => {
  const calls = drawBio({ content: ITEM_CONTENT });
  equal(bioPlaces(calls, BIO_ART.background).length, 1);
  equal(drawsOf(calls, BIO_PORTRAIT).length, 1);
  const [[x, y]] = bioPlaces(calls, BIO_ART.separator) as [number[]];
  near(x!, 256 * 0.3906 + 14);
  near(y!, 100 - 26.5);
  const title = textDraw(calls, "Runemetal");
  equal(title.fill, "rgb(255, 255, 220)");
  near(title.at[1], 36 - 10 + 16, "18pt down");
  const cls = textDraw(calls, "Gear: Weapon");
  equal(cls.fill, "rgb(220, 220, 220)");
  near(cls.at[1], 74 - 10 + 16, "37pt down");
});

test("item bio: none of a unit's rows, and no wide rule", () => {
  const calls = drawBio({ content: ITEM_CONTENT });
  for (const piece of [
    BIO_ART.wideSeparator,
    BIO_ART.hpInset,
    BIO_ART.hpBar,
    BIO_ART.hpIcon,
    BIO_ART.bullet,
    BIO_ART.physicalDamage,
    BIO_ART.magicalDamage,
    BIO_ART.defense,
    BIO_ART.resist,
    BIO_ART.rangeIcon,
    BIO_ART.rangeTile,
    BIO_ART.moveIcon,
    BIO_ART.moveTile,
  ]) {
    deepEqual(bioPlaces(calls, piece), []);
  }
  deepEqual(
    calls.filter((c) => c.method === "fillText").map((c) => c.args[0]),
    ["Runemetal", "Gear: Weapon", ITEM_CONTENT.help],
  );
});

test("item bio: the help text's larger and starts at its box's top, 17pt in and 67pt down, wrapping to the same 180pt", () => {
  // 6 pixels a letter: 60 letters to the 360-pixel line.
  const help = `${"a".repeat(40)} ${"b".repeat(30)}`;
  const calls = drawBio({ content: { ...ITEM_CONTENT, help } });
  const first = textDraw(calls, "a".repeat(40));
  // The stub's ascent of 16 under the top, and its 20 a line.
  deepEqual(first.at, [34, 134 + 16]);
  equal(first.font, '32px "BlambotFXProLightBB", sans-serif');
  equal(first.align, "left");
  equal(first.fill, "rgb(255, 255, 255)");
  deepEqual(textDraw(calls, "b".repeat(30)).at, [34, 134 + 20 + 16]);
});

test("item bio: its text has the same drop shadow as a unit's", () => {
  const calls = drawBio({ content: ITEM_CONTENT });
  deepEqual(
    textDraw(calls, ITEM_CONTENT.help).shadow,
    textDraw(drawBio(), bioFacts().help).shadow,
  );
});

test("unit bio: help text that exactly fits its 180pt keeps to one line", () => {
  const fits = `${"a".repeat(30)} ${"b".repeat(29)}`; // 60 letters: 360 pixels
  const fitting = drawBio({
    content: unitBioContent(bioFacts({ help: fits })),
  });
  deepEqual(textDraw(fitting, fits).at, [34, 314 + 50 + 16]);
  const over = `${"a".repeat(30)} ${"b".repeat(30)}`;
  const wrapped = drawBio({
    content: unitBioContent(bioFacts({ help: over })),
  });
  textDraw(wrapped, "a".repeat(30));
  textDraw(wrapped, "b".repeat(30));
});

test("unit bio: a crystal's card leaves the attack and range rows out", () => {
  const calls = drawBio({
    content: unitBioContent(
      bioFacts({
        power: 0,
        basePower: 0,
        maxRange: 0,
        baseMaxRange: 0,
        moveRange: 0,
        baseMoveRange: 0,
      }),
    ),
  });
  equal(drawsOf(calls, BIO_ART.rangeIcon).length, 0);
  equal(drawsOf(calls, BIO_ART.moveIcon).length, 0);
  equal(
    calls.some((c) => c.method === "fillText" && c.args[0] === "Range:"),
    false,
  );
  deepEqual(bioPlaces(calls, BIO_ART.wideSeparator), [[14, 214 - 26.5]]);
});

test("unit bio: an empty bar draws nothing", () => {
  const calls = drawBio({ content: unitBioContent(bioFacts({ hp: 0 })) });
  equal(drawsOf(calls, BIO_ART.hpBar).length, 0);
  ok(drawsOf(calls, BIO_ART.hpInset).length === 1, "its inset's still there");
});

test("unit bio: only the background loaded: the words still draw, without the art", () => {
  const calls = drawBio({ art: BARE_BIO_ART, portrait: null });
  const drawn = calls.filter((c) => c.method === "drawImage");
  deepEqual(
    drawn.map((c) => c.args[0]),
    [BIO_ART.background],
  );
  // No inset to measure from, or squares to count past.
  deepEqual(textDraw(calls, "500/").at, [130, 134 - 10 + 16]);
  deepEqual(textDraw(calls, "1").at, [186, 257 - 10 + 16]);
  textDraw(calls, "Heavily armored and an excellent defender.");
});

test("unit bio: no cards, nothing drawn", () => {
  const calls = setup({ width: 960, height: 720 }).draw({ unitBios: [] });
  equal(drawsOf(calls, BIO_ART.background).length, 0);
});

test("unit bio: each card up draws, the one fading out and its replacement", () => {
  const calls = setup({ width: 960, height: 720 }).draw({
    unitBios: [bioDraw({ opacity: 0.5 }), bioDraw({ x: 100 })],
  });
  equal(drawsOf(calls, BIO_ART.background).length, 2);
});

test("the middle of a tile, on the flat grid", () => {
  const { renderer } = setup({ width: 1600, height: 1000 });
  renderer.draw(state());
  deepEqual(renderer.tileCentrePixel(0, 0), { x: 100, y: 900 });
  deepEqual(renderer.tileCentrePixel(3, 2), { x: 700, y: 500 });
});

test("the point a rack slot's piece stands on: its art's offset back from the slot's middle, on the rack's front ledge", () => {
  const { renderer } = setup({ width: 960, height: 720 });
  const none = { x: 0, y: 0 };
  equal(renderer.handSlotPoint(0, none), null, "no rack drawn yet");
  const rack = RACK();
  renderer.draw(state({ tileRackImage: rack, hand: ["a", "b"] }));
  // 600 wide and 150 tall, on the bottom edge, in the middle of 960.
  const first = renderer.handSlotPoint(0, none)!;
  near(first.x, 180 + 50);
  near(first.y, 570 + 150 * (1 - 0.12));
  near(renderer.handSlotPoint(1, none)!.x, 180 + 150);
  // At the rack's own size: slots 100 wide, tiles 0.9 of that, 100 a tile.
  const offset = renderer.handSlotPoint(0, { x: 10, y: 20 })!;
  near(offset.x, 180 + 50 - 9);
  near(offset.y, 570 + 150 * (1 - 0.12) - 18);
});

test("the point a rack slot's item stands on is lifted with its art, and a unit's isn't", () => {
  const { renderer } = setup({ width: 960, height: 720 });
  renderer.draw(
    state({
      tileRackImage: RACK(),
      hand: ["a", "b"],
      handIsUnit: [true, false],
    }),
  );
  const none = { x: 0, y: 0 };
  near(renderer.handSlotPoint(0, none)!.y, 570 + 150 * (1 - 0.12));
  // 0.6 of a tile 90 across.
  near(renderer.handSlotPoint(1, none)!.y, 570 + 150 * (1 - 0.12) - 54);
});

// --- the player banners ----------------------------------------------------

/** One side of the banners, full and quiet unless told otherwise. */
function bannerSide(over: Partial<PlayerBannerSide> = {}): PlayerBannerSide {
  return {
    tint: null,
    avatar: null,
    name: "You",
    number: "100%",
    fill: 1,
    trail: 1,
    lowWarning: 0,
    ...over,
  };
}

const RIBBON = image("ribbon", 350, 78);
const VS = image("vs", 101, 69);
const BAR = {
  background: image("barBackground", 154, 18),
  main: image("barMain", 154, 18),
  effect: image("barTrail", 154, 18),
  lowWarning: image("barLow", 154, 18),
  debuff: image("barDebuff", 78, 11),
};

/** The banners drawn on a canvas as wide as the screen they're laid out on: its middle is x 512, and a point is 2 pixels. */
function drawBanners(
  over: Partial<PlayerBannerDraw> = {},
  stateOver: Partial<RenderState> = {},
): Call[] {
  const { draw } = setup({ width: 1024, height: 768 });
  return draw({
    playerBanner: {
      banner: RIBBON,
      vsBadge: VS,
      numberOpacity: 0,
      sides: [bannerSide(), bannerSide({ name: "Opponent" })],
      ...over,
    },
    healthBarImages: BAR,
    ...stateOver,
  });
}

/** Where `img` is last drawn in the frame. */
function lastDrawIndex(calls: Call[], img: unknown): number {
  let last = -1;
  calls.forEach((c, i) => {
    if (c.method === "drawImage" && c.args[0] === img) last = i;
  });
  return last;
}

/** The value `prop` was last set to before call `at`. */
function setBefore(calls: Call[], at: number, prop: string): unknown {
  for (let i = at - 1; i >= 0; i--) {
    if (calls[i]!.method === `set:${prop}`) return calls[i]!.args[0];
  }
  return undefined;
}

/** Where `text` is filled, and the font, alignment and look it's filled in. */
function textDraw(calls: Call[], text: string) {
  const at = calls.findIndex(
    (c) => c.method === "fillText" && c.args[0] === text,
  );
  ok(at >= 0, `"${text}" was never drawn`);
  const look = (prop: string) => setBefore(calls, at, prop);
  return {
    at: calls[at]!.args.slice(1),
    font: look("font"),
    align: look("textAlign"),
    baseline: look("textBaseline"),
    fill: look("fillStyle"),
    alpha: look("globalAlpha"),
    shadow: [
      look("shadowColor"),
      look("shadowOffsetX"),
      look("shadowOffsetY"),
      look("shadowBlur"),
    ],
  };
}

test("player banners: both ribbons meet in the middle 20pt down, the left one mirrored, each with its colour laid over it", () => {
  const blue = { name: "blueTint" } as unknown as HTMLCanvasElement;
  const red = { name: "redTint" } as unknown as HTMLCanvasElement;
  const calls = drawBanners({
    sides: [bannerSide({ tint: blue }), bannerSide({ tint: red })],
  });
  const ribbons = calls
    .map((c, i) => [c, i] as const)
    .filter(([c]) => c.method === "drawImage" && c.args[0] === RIBBON)
    .map(([, i]) => i);
  equal(ribbons.length, 2);
  // Each in its own save() block: moved to the middle, 39px up from its
  // 40px middle line, and the left one flipped about it.
  const block = (i: number) => {
    let start = i;
    while (calls[start]!.method !== "save") start--;
    let end = i;
    while (calls[end]!.method !== "restore") end++;
    return calls
      .slice(start + 1, end)
      .filter((c) => !c.method.startsWith("set:"))
      .map((c) => [c.method, ...c.args]);
  };
  deepEqual(block(ribbons[0]!), [
    ["translate", 512, 1],
    ["scale", -1, 1],
    ["drawImage", RIBBON, 0, 0],
    ["drawImage", blue, 0, 0],
  ]);
  deepEqual(block(ribbons[1]!), [
    ["translate", 512, 1],
    ["drawImage", RIBBON, 0, 0],
    ["drawImage", red, 0, 0],
  ]);
});

test("player banners: a side with no colour is just the grey ribbon", () => {
  const calls = drawBanners();
  equal(drawsOf(calls, RIBBON).length, 2);
  equal(
    calls.filter((c) => c.method === "drawImage").length,
    2 + 1 + 2 * 2, // the ribbons, the badge, each bar's background and fill
  );
});

test("player banners: the VS badge is centred 16pt down, over both ribbons", () => {
  const calls = drawBanners();
  deepEqual(drawsOf(calls, VS), [[512 - 50.5, 32 - 34.5]]);
  ok(drawIndex(calls, VS) > lastDrawIndex(calls, RIBBON));
});

test("player banners: each avatar is three eighths of its size, 25pt down outside its name, with its colour laid over it - the right one mirrored to face the left", () => {
  const picture = image("avatar", 256, 256);
  const blue = { name: "blueTint" } as unknown as HTMLCanvasElement;
  const calls = drawBanners({
    sides: [
      bannerSide({ avatar: { picture, tint: blue } }),
      bannerSide({ name: "Opponent", avatar: { picture, tint: null } }),
    ],
  });
  const blocks = calls.flatMap((c, i) => {
    if (c.method !== "drawImage" || c.args[0] !== picture) return [];
    let start = i;
    while (calls[start]!.method !== "save") start--;
    const end = calls.findIndex((d, j) => j > i && d.method === "restore");
    return [calls.slice(start + 1, end).map((d) => [d.method, ...d.args])];
  });
  deepEqual(blocks, [
    [
      ["translate", 512 - 262, 50],
      ["drawImage", picture, -48, -48, 96, 96],
      ["drawImage", blue, -48, -48, 96, 96],
    ],
    [
      ["translate", 512 + 264, 50],
      ["scale", -1, 1],
      ["drawImage", picture, -48, -48, 96, 96],
    ],
  ]);
  // Over the ribbons, under the bars.
  ok(drawIndex(calls, picture) > lastDrawIndex(calls, RIBBON));
  ok(lastDrawIndex(calls, picture) < drawIndex(calls, BAR.background));
});

test("pixelToAvatar: each side's whole avatar, and only one that's drawn", () => {
  const { renderer, draw } = setup({ width: 960, height: 720 });
  /** Whose avatar is under a point of the 1024-wide screen. */
  const at = (x: number, y: number) =>
    renderer.pixelToAvatar(x * 0.9375, y * 0.9375);
  equal(at(250, 50), null, "nothing drawn yet");
  const avatar = { picture: image("avatar", 256, 256), tint: null };
  const banners = (home: PlayerBannerSide, away: PlayerBannerSide) =>
    draw({
      playerBanner: {
        banner: RIBBON,
        vsBadge: VS,
        numberOpacity: 0,
        sides: [home, away],
      },
      healthBarImages: BAR,
    });
  banners(bannerSide({ avatar }), bannerSide({ name: "Opponent", avatar }));
  // 96 across: centred 131 points left of the middle, 132 right of it, and
  // 25 down.
  for (const [side, x] of [
    [0, 250],
    [1, 776],
  ] as const) {
    equal(at(x, 50), side);
    equal(at(x - 47, 3), side, "top-left corner");
    equal(at(x + 47, 97), side, "bottom-right corner");
    equal(at(x - 49, 50), null);
    equal(at(x + 49, 50), null);
    equal(at(x, 1), null);
    equal(at(x, 99), null);
  }
  // A side with no avatar has none to press; the other still answers.
  banners(bannerSide(), bannerSide({ name: "Opponent", avatar }));
  equal(at(250, 50), null);
  equal(at(776, 50), 1);
  // Nor has a board with no banners.
  draw();
  equal(at(776, 50), null);
});

test("player banners: no badge art, no badge - the rest still draws", () => {
  const calls = drawBanners({ vsBadge: null });
  equal(drawsOf(calls, VS).length, 0);
  equal(drawsOf(calls, RIBBON).length, 2);
  ok(calls.some((c) => c.method === "fillText" && c.args[0] === "You"));
});

test("player banners: the names sit 20pt down in their boxes, from the outer edges, in white with their drop shadow", () => {
  const calls = drawBanners();
  const you = textDraw(calls, "You");
  const them = textDraw(calls, "Opponent");
  // The left box starts 105pt left of the middle; the right one ends 106pt
  // right of it.
  deepEqual([you.at, you.align], [[302, 40], "left"]);
  deepEqual([them.at, them.align], [[724, 40], "right"]);
  for (const name of [you, them]) {
    equal(name.font, '32px "BlambotFXProLightBB", sans-serif');
    equal(name.baseline, "middle");
    equal(name.fill, "#ffffff");
    deepEqual(name.shadow, ["rgba(0, 0, 0, 0.75)", 2, 2, 3]);
  }
  // Over the badge.
  ok(
    calls.indexOf(calls.find((c) => c.args[0] === "You")!) >
      drawIndex(calls, VS),
  );
});

test("player banners: a name too wide for its 84pt box shrinks, but not below 8pt", () => {
  // The test canvas measures every character 6px wide at any size, so a
  // name either fits the 168px box at full size or never does.
  const fits = "x".repeat(28);
  const tooWide = "x".repeat(29);
  const calls = drawBanners({
    sides: [bannerSide({ name: fits }), bannerSide({ name: tooWide })],
  });
  equal(textDraw(calls, fits).font, '32px "BlambotFXProLightBB", sans-serif');
  equal(
    textDraw(calls, tooWide).font,
    '16px "BlambotFXProLightBB", sans-serif',
  );
});

test("player banners: each bar hangs 4pt down from its outer corner, the left filling from the left, the right from the right", () => {
  const calls = drawBanners({
    sides: [
      bannerSide({ fill: 0.5, trail: 0.5 }),
      bannerSide({ fill: 0.25, trail: 0.25 }),
    ],
  });
  // The left bar starts 107pt left of the middle; the right ends 108pt
  // right of it.
  deepEqual(drawsOf(calls, BAR.background), [
    [298, 8],
    [574, 8],
  ]);
  deepEqual(drawsOf(calls, BAR.main), [
    [0, 0, 77, 18, 298, 8, 77, 18],
    [115.5, 0, 38.5, 18, 689.5, 8, 38.5, 18],
  ]);
});

test("player banners: the trail shows behind the fill only while it's ahead of it", () => {
  const calls = drawBanners({
    sides: [
      bannerSide({ fill: 0.5, trail: 0.75 }),
      bannerSide({ fill: 0.5, trail: 0.5 }),
    ],
  });
  deepEqual(drawsOf(calls, BAR.effect), [[0, 0, 115.5, 18, 298, 8, 115.5, 18]]);
  ok(drawIndex(calls, BAR.effect) < drawIndex(calls, BAR.main));
  ok(drawIndex(calls, BAR.background) < drawIndex(calls, BAR.effect));
});

test("player banners: the right bar's trail runs in from the right too", () => {
  const calls = drawBanners({
    sides: [bannerSide(), bannerSide({ fill: 0.25, trail: 0.5 })],
  });
  deepEqual(drawsOf(calls, BAR.effect), [[77, 0, 77, 18, 651, 8, 77, 18]]);
});

test("player banners: the red low warning shows under the trail at its own opacity, and not at all at 0", () => {
  const calls = drawBanners({
    sides: [
      bannerSide({ fill: 0.2, trail: 0.4, lowWarning: 0.3 }),
      bannerSide(),
    ],
  });
  deepEqual(drawsOf(calls, BAR.lowWarning), [[298, 8]]);
  const at = drawIndex(calls, BAR.lowWarning);
  equal(setBefore(calls, at, "globalAlpha"), 0.3);
  ok(drawIndex(calls, BAR.background) < at);
  ok(at < drawIndex(calls, BAR.effect));
});

test("player banners: no fill art, no bars - nothing stands in for them", () => {
  const calls = drawBanners(
    {},
    {
      healthBarImages: { ...BAR, main: null },
    },
  );
  for (const piece of [BAR.background, BAR.effect, BAR.lowWarning]) {
    equal(drawsOf(calls, piece).length, 0);
  }
  ok(calls.some((c) => c.method === "fillText" && c.args[0] === "You"));
});

test("player banners: the bars' other pieces each draw only when loaded", () => {
  const calls = drawBanners(
    {
      sides: [
        bannerSide({ fill: 0.2, trail: 0.4, lowWarning: 0.3 }),
        bannerSide(),
      ],
    },
    {
      healthBarImages: {
        background: null,
        main: BAR.main,
        effect: null,
        lowWarning: null,
        debuff: null,
      },
    },
  );
  equal(drawsOf(calls, BAR.main).length, 2);
  equal(calls.filter((c) => c.method === "drawImage").length, 2 + 1 + 2);
});

test("player banners: the numbers are hidden until they've some opacity", () => {
  const calls = drawBanners({ numberOpacity: 0 });
  ok(!calls.some((c) => c.method === "fillText" && c.args[0] === "100%"));
});

test("player banners: the numbers sit 8pt down, out from either side of the badge, over the bars", () => {
  const calls = drawBanners({
    numberOpacity: 0.5,
    sides: [bannerSide({ number: "75%" }), bannerSide({ number: "3" })],
  });
  const ours = textDraw(calls, "75%");
  const theirs = textDraw(calls, "3");
  // The left one ends 25pt left of the middle, the right starts 28pt right.
  deepEqual([ours.at, ours.align], [[462, 16], "right"]);
  deepEqual([theirs.at, theirs.align], [[568, 16], "left"]);
  for (const n of [ours, theirs]) {
    equal(n.font, '44px "BlambotFXProHeavyLowerCapsBB", sans-serif');
    equal(n.fill, "rgb(240, 240, 240)");
    equal(n.alpha, 0.5);
    equal(n.baseline, "middle");
    deepEqual(n.shadow, ["rgba(0, 0, 0, 0.75)", 1.8, 3.4, 1]);
  }
  ok(
    calls.indexOf(calls.find((c) => c.args[0] === "75%")!) >
      lastDrawIndex(calls, BAR.main),
  );
});

test("player banners: none at all without them", () => {
  const { draw } = setup({ width: 1024, height: 768 });
  const calls = draw({ healthBarImages: BAR });
  equal(drawsOf(calls, BAR.main).length, 0);
  ok(!calls.some((c) => c.method === "fillText"));
});

test("player banners: under the units, which stand on the same scene above them", () => {
  const sprite = image("sprite");
  const u = unit(1, 4);
  const calls = drawBanners(
    {},
    {
      units: [u],
      poses: new Map([[u.id, pose(sprite)]]),
    },
  );
  ok(drawIndex(calls, RIBBON) < drawIndex(calls, sprite));
});

test("player banners: on the board's 960-wide canvas the whole strip is drawn to scale, its shadows with it", () => {
  const { draw } = setup({ width: 960, height: 720 });
  const calls = draw({
    playerBanner: {
      banner: RIBBON,
      vsBadge: VS,
      numberOpacity: 1,
      sides: [bannerSide(), bannerSide({ name: "Opponent", number: "3" })],
    },
    healthBarImages: BAR,
    hudButtons: HUD_BUTTONS,
  });
  // Scaled once, before any of it, and put back once it's all drawn.
  const scaled = calls.findIndex(
    (c) => c.method === "scale" && c.args[0] === 0.9375,
  );
  ok(scaled >= 0 && scaled < drawIndex(calls, RIBBON));
  deepEqual(calls[scaled]!.args, [0.9375, 0.9375]);
  let depth = 0;
  let end = scaled;
  while (depth >= 0) {
    end++;
    if (calls[end]!.method === "save") depth++;
    if (calls[end]!.method === "restore") depth--;
  }
  const lastNumber = calls.findIndex(
    (c) => c.method === "fillText" && c.args[0] === "3",
  );
  ok(end > lastNumber);
  ok(end < drawIndex(calls, HUD_ART.back));
  // The same places as on the 1024-wide screen.
  const you = textDraw(calls, "You");
  deepEqual(you.at, [302, 40]);
  // A canvas's shadow doesn't follow its scale.
  deepEqual(you.shadow, ["rgba(0, 0, 0, 0.75)", 1.875, 1.875, 2.8125]);
  deepEqual(textDraw(calls, "3").shadow, [
    "rgba(0, 0, 0, 0.75)",
    0.9 * 1.875,
    1.7 * 1.875,
    0.9375,
  ]);
});
