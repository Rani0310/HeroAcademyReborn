// Entry point for play.html: a human-vs-AI match on one of the original
// game's real multiplayer boards (gameboards.xml - board art, crystals,
// premium tiles, deploy zones). The board and both factions are picked
// from ?seed=; ?board= and ?p0=/?p1= override.
//
// Since the rules engine has no hand/deploy system, each side gets a fixed
// 6-unit faction roster dropped onto its back tiles (see rosters.ts). Win
// when the other side has no crystal standing.

import {
  loadAuras,
  loadBuffs,
  loadDatabase,
  loadPremiumTileOverlays,
  loadPuppetPaths,
  loadSettings,
} from "./data-loader.js";
import { loadGameBoards } from "./gameboards.js";
import { GameController } from "./game-controller.js";
import { DomUI, mustGetElement } from "./dom-ui.js";
import { PATHS, HUMAN_PLAYER } from "./config.js";
import { makeRng } from "./rng.js";
import { FACTIONS, ROSTERS, placeArmy, type Faction } from "./rosters.js";
import type { PuzzleData, PreplacedUnit } from "./types.js";

const AI_PLAYER = 1 - HUMAN_PLAYER;

function param(name: string): string | null {
  return new URLSearchParams(location.search).get(name);
}

export async function main() {
  const ui = new DomUI();
  const canvas = mustGetElement("board") as HTMLCanvasElement;

  const seed = Number(param("seed") ?? Math.floor(Math.random() * 1e9));
  const rng = makeRng(seed);

  const buffs = await loadBuffs(PATHS.database);
  const [database, puppetPaths, settings, auras, premiumTileOverlays] =
    await Promise.all([
      loadDatabase(PATHS.database, buffs),
      loadPuppetPaths(PATHS.database),
      loadSettings(PATHS.settings),
      loadAuras(PATHS.settings),
      loadPremiumTileOverlays(PATHS.settings),
    ]);

  const boards = await loadGameBoards(PATHS.gameboards, settings.boardWidth);
  const boardIndex = param("board")
    ? Math.max(0, Math.min(boards.length - 1, Number(param("board"))))
    : rng.int(boards.length);
  const board = boards[boardIndex];

  const factionOf = (raw: string | null): Faction =>
    raw && (FACTIONS as string[]).includes(raw)
      ? (raw as Faction)
      : rng.pick(FACTIONS);
  const p0Faction = factionOf(param("p0"));
  const p1Faction = factionOf(param("p1"));

  const crystals: PreplacedUnit[] = board.crystals.map((c) => ({
    name: c.name,
    x: c.x,
    y: c.y,
    player: c.player,
    healthFraction: 1,
  }));
  const taken = crystals.map((c) => ({ x: c.x, y: c.y }));
  const armies = [
    ...placeArmy(
      ROSTERS[p0Faction],
      HUMAN_PLAYER,
      settings.boardWidth,
      settings.boardHeight,
      taken,
    ),
    ...placeArmy(
      ROSTERS[p1Faction],
      AI_PLAYER,
      settings.boardWidth,
      settings.boardHeight,
      taken,
    ),
  ].map((p) => ({ ...p, healthFraction: 1 }));

  const puzzle: PuzzleData = {
    includeTeams: [],
    boardArt: board.boardArt,
    preplace: [...crystals, ...armies],
    premiumTiles: board.premiumTiles,
    hand: [],
    deployZone: board.deployZone,
    script: { onStart: [] },
  };

  const game = new GameController(
    canvas,
    settings,
    database,
    puppetPaths,
    puzzle,
    ui,
    "versus",
    auras,
    premiumTileOverlays,
    { rng, aiPlayer: AI_PLAYER },
  );

  canvas.addEventListener("click", (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    const handSlot = game.renderer.pixelToHandSlot(px, py);
    if (handSlot !== null) {
      game.handleHandClick(handSlot);
      return;
    }
    const tile = game.renderer.pixelToTile(px, py);
    game.handleTileClick(tile.x, tile.y);
  });

  ui.undoButton.addEventListener("click", () => game.undo());
  mustGetElement("btn-endturn").addEventListener("click", () => {
    void game.endTurn();
  });
  mustGetElement("btn-reset").addEventListener("click", () =>
    location.reload(),
  );

  await game.start();
  ui.log(
    `Board ${boardIndex} (${board.boardArt?.file ?? "?"}) · you: ${p0Faction} · AI: ${p1Faction} · seed ${seed}`,
  );
  ui.log("Your turn. Move/attack with clicks; End Turn hands play to the AI.");

  requestAnimationFrame(function loop(now) {
    game.render(now);
    requestAnimationFrame(loop);
  });
}

main().catch((error) => {
  console.error(error);
  mustGetElement("log").textContent = `Failed to load: ${error.message}`;
});
