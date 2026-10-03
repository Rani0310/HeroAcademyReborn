import { test, beforeEach, afterEach, mock } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";

import type { GameSettings, UnitStats } from "@heroacademy/rules";
import { GameController } from "../game-controller.js";
import type { RenderState } from "../render.js";
import type { DomUI } from "../dom-ui.js";
import type { PreplacedUnit, PuzzleData } from "../types.js";
import { mockFetch, mockImages } from "./test-utils.js";

// A real GameController on small made-up data, started the way the app
// starts it, with every piece of art and sound failing to load - the same
// "missing art warns and carries on" path the real board takes. Rows count
// up from the bottom edge, as puzzle files do.

function stats(over: Partial<UnitStats> = {}): UnitStats {
  return {
    name: "test",
    type: "unit",
    cls: "",
    hitpoints: 1000,
    defense: 0,
    resist: 0,
    power: 300,
    moveRange: 2,
    minRange: 1,
    maxRange: 1,
    aoeRadius: 0,
    roleBonus: 1,
    premiumBonus: 1,
    bigAttackMultiplierThreshold: 2.5,
    damageType: "physical",
    actionCost: 1,
    heal: null,
    allyAbility: null,
    diesOnKnockOut: false,
    soulLeech: false,
    deploysOntoBodies: false,
    cantTeleportWith: false,
    inanimate: false,
    victoryUnit: false,
    notEquippable: false,
    ignoresEquipClassRestrictions: false,
    canDualWield: false,
    attack: {
      knockback: 0,
      leechPct: 0,
      radialKnockback: false,
      arcingKnockback: false,
      magnetRange: 0,
      aoeDamageConservation: 0,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      ignoresBlockers: false,
      aoeOnlyAgainstCrystals: false,
      attachOnHit: [],
      chain: null,
      meleeDamageMultiplier: 1,
      rangedDamageMultiplier: 1,
      meleeAnim: undefined,
      rangedAnim: undefined,
    },
    ...over,
  } as UnitStats;
}

const DATABASE = new Map<string, UnitStats>([
  ["knight", stats({ name: "knight", moveRange: 2 })],
  ["archer", stats({ name: "archer", moveRange: 1, minRange: 2, maxRange: 3 })],
  ["orc", stats({ name: "orc" })],
]);

function settings(over: Partial<GameSettings> = {}): GameSettings {
  return {
    boardWidth: 9,
    boardHeight: 5,
    actionPointsPerTurn: 5,
    actionCosts: { Move: 1, Attack: 1, Heal: 1 },
    knockoutDeathThreshold: 1,
    premiumTileAmounts: { power: 100, defense: 20, resist: 20, speed: 2 },
    ...over,
  };
}

function placed(
  name: string,
  x: number,
  y: number,
  player = 0,
  over: Partial<PreplacedUnit> = {},
): PreplacedUnit {
  return {
    name,
    x,
    y,
    player,
    healthFraction: 1,
    knockedOut: false,
    victoryHealthPool: false,
    ...over,
  };
}

function puzzle(preplace: PreplacedUnit[]): PuzzleData {
  return {
    includeTeams: [],
    boardArt: null,
    preplace,
    premiumTiles: [],
    hand: [],
    deployZone: [],
    script: { onStart: [] },
  };
}

/** A knight with an archer behind it and an orc in front - the board most tests play on. */
const STANDARD = [
  placed("knight", 2, 2),
  placed("archer", 2, 3),
  placed("orc", 3, 2, 1),
];

let restore: (() => void)[] = [];
beforeEach(() => {
  restore = [mockFetch(() => ({ status: 404 })), mockImages(() => undefined)];
  // Every missing file warns; that's expected here, not news.
  mock.method(console, "warn", () => {});
});
afterEach(() => {
  for (const undo of restore) undo();
  mock.restoreAll();
});

/** A started board, the log it writes, and every frame it draws. */
async function board(
  preplace: PreplacedUnit[] = STANDARD,
  over: Partial<GameSettings> = {},
) {
  const log: string[] = [];
  const ui = {
    log: (message: string) => log.push(message),
    showDialog: () => {},
    hideDialogs: () => {},
  } as unknown as DomUI;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 768;
  const game = new GameController(
    canvas,
    settings(over),
    DATABASE,
    new Map(),
    new Map(),
    puzzle(preplace),
    ui,
    "test",
    new Map(),
    new Map(),
    new Map(),
    new Map(),
    new Map(),
    new Map(),
    { rng: () => 0 },
  );
  const frames: RenderState[] = [];
  const draw = game.renderer.draw.bind(game.renderer);
  game.renderer.draw = (state) => {
    frames.push(state);
    draw(state);
  };
  await game.start();
  const unit = (typeName: string) =>
    game.game.units.find((u) => u.typeName === typeName)!;
  return { game, log, frames, unit };
}

const keys = (tiles: Iterable<string>) => [...tiles].sort();

// --- setting up the board ----------------------------------------------

test("constructor: places the puzzle's units with their stats, health and side", async () => {
  const { game, log } = await board([
    placed("knight", 2, 2),
    placed("orc", 6, 2, 1, { healthFraction: 0.5 }),
    placed("orc", 7, 1, 1, { knockedOut: true }),
    placed("ghost", 4, 4),
  ]);
  const [knight, orc, body] = game.game.units;
  equal(game.game.units.length, 3, "the unknown type isn't placed");
  deepEqual(
    [knight!.typeName, knight!.player, knight!.x, knight!.y, knight!.hp],
    ["knight", 0, 2, 2, 1000],
  );
  equal(knight!.stats, DATABASE.get("knight"));
  deepEqual([orc!.player, orc!.hp, orc!.maxHp], [1, 500, 1000]);
  deepEqual([body!.hp, body!.knockedOut], [0, true]);
  equal(game.game.koCount, 1);
  equal(game.game.ap, 5);
  ok(log.includes('(warning: no database entry for "ghost")'));
});

test("start: with no art or sound to be had, the board still comes up and draws", async () => {
  const { frames } = await board();
  ok(frames.length > 0);
  const first = frames[0]!;
  equal(first.units.length, 3);
  equal(first.boardImage, null);
  equal(first.tileRackImage, null);
  equal(first.apWheel, null);
  equal(first.poses.size, 0, "no unit art, so no sprites");
});

// --- selecting -----------------------------------------------------------

test("clicking your own unit selects it, with the tiles it can walk to and the enemy it can hit", async () => {
  const { game, frames, unit } = await board();
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, unit("knight"));
  // Two steps in any straight-line direction, through units but not onto
  // them: the archer's and the orc's tiles are left out, the tiles past
  // them aren't.
  deepEqual(
    keys(game.moveRange),
    keys([
      "0,2",
      "1,2",
      "4,2",
      "2,0",
      "2,1",
      "2,4",
      "1,1",
      "1,3",
      "3,1",
      "3,3",
    ]),
  );
  deepEqual(game.attackTargets, [unit("orc")]);
  deepEqual(game.blockedTargets, []);
  const shown = frames.at(-1)!;
  equal(shown.selectedUnit, unit("knight"));
  deepEqual(keys(shown.moveRange), keys(game.moveRange));
  deepEqual(shown.attackTargets, [unit("orc")]);
});

test("clicking an enemy or an empty tile with nothing selected selects nothing", async () => {
  const { game } = await board();
  game.handleTileClick(3, 2);
  equal(game.selectedUnit, null);
  game.handleTileClick(5, 0);
  equal(game.selectedUnit, null);
  equal(game.moveRange.size, 0);
});

test("clicking the selected unit again drops it; clicking another of yours switches to it", async () => {
  const { game, unit } = await board();
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, null);
  equal(game.moveRange.size, 0);
  deepEqual(game.attackTargets, []);

  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(game.selectedUnit, unit("archer"));
  // One step, and not onto the knight.
  deepEqual(keys(game.moveRange), keys(["1,3", "3,3", "2,4"]));
});

test("clicking a tile the selected unit can't reach drops the selection and moves nothing", async () => {
  const { game, unit } = await board();
  game.handleTileClick(2, 2);
  game.handleTileClick(8, 4);
  equal(game.selectedUnit, null);
  deepEqual([unit("knight").x, unit("knight").y], [2, 2]);
  equal(game.game.ap, 5);
});

// --- moving --------------------------------------------------------------

test("clicking a reachable tile moves the unit there for 1 AP, and it stays selected to act again", async () => {
  const { game, log, unit } = await board();
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  const knight = unit("knight");
  deepEqual([knight.x, knight.y], [1, 1]);
  equal(game.game.ap, 4);
  ok(log.includes("knight moves to (1,1). AP: 4"));
  equal(game.selectedUnit, knight);
  // Where it can walk now is worked out again from its new tile.
  deepEqual(
    keys(game.moveRange),
    keys([
      "0,1",
      "2,1",
      "3,1",
      "1,0",
      "1,2",
      "1,3",
      "0,0",
      "0,2",
      "2,0",
      "2,2",
    ]),
  );
  // Out of the orc's reach now, so nothing to hit.
  deepEqual(game.attackTargets, []);
  ok(game.canUndo());
});

test("a move costs whatever the settings price it at", async () => {
  const { game } = await board(STANDARD, {
    actionCosts: { Move: 2, Attack: 1, Heal: 1 },
  });
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 2);
  equal(game.game.ap, 3);
});

test("with too little AP left to move, a selected unit shows nowhere to walk but can still attack", async () => {
  const { game, unit } = await board(STANDARD, {
    actionPointsPerTurn: 1,
    actionCosts: { Move: 2, Attack: 1, Heal: 1 },
  });
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, unit("knight"));
  equal(game.moveRange.size, 0);
  deepEqual(game.attackTargets, [unit("orc")]);
  game.handleTileClick(1, 2);
  deepEqual([unit("knight").x, unit("knight").y], [2, 2], "didn't move");
});

test("spending the last AP drops the selection, and then nothing can be selected", async () => {
  const { game, unit } = await board(STANDARD, { actionPointsPerTurn: 1 });
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  equal(game.game.ap, 0);
  deepEqual([unit("knight").x, unit("knight").y], [1, 1]);
  equal(game.selectedUnit, null);
  game.handleTileClick(1, 1);
  equal(game.selectedUnit, null);
});

test("clicks off the board, or once the challenge is over, do nothing", async () => {
  const { game } = await board();
  game.handleTileClick(9, 0);
  game.handleTileClick(-1, 2);
  game.handleTileClick(2, 5);
  equal(game.selectedUnit, null);
  game.game.gameOver = "defeat";
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, null);
});
