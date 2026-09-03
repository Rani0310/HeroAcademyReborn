// Headless smoke test of the client's versus-mode pieces (gameboards.ts,
// rosters.ts, ai.ts) against the real data files: builds a match state the
// same way main-play.ts does, then plays it AI-vs-AI to completion via the
// rules engine. Doesn't touch GameController/render (no canvas headless) -
// this just proves the data path and the win condition hold up.
//
//   node sim/versus-check.ts [--seed=N] [--board=N] [--games=N]

import { JSDOM } from "jsdom";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createUnit, applyMove } from "@heroacademy/rules";
import type { GameState } from "@heroacademy/rules";

const dom = new JSDOM();
(globalThis as any).DOMParser = dom.window.DOMParser;
(globalThis as any).Node = dom.window.Node;
const REPO = fileURLToPath(new URL("..", import.meta.url));
(globalThis as any).fetch = async (u: string) => {
  const text = await readFile(REPO + u.replace(/^\//, ""), "utf8");
  return {
    ok: true,
    status: 200,
    statusText: "OK",
    async text() {
      return text;
    },
  };
};

const { loadGameBoards } = await import("../client/dist/gameboards.js");
const { loadSettings, loadBuffs, loadDatabase } =
  await import("../client/dist/data-loader.js");
const { ROSTERS, FACTIONS, placeArmy } =
  await import("../client/dist/rosters.js");
const { chooseTurn, DEFAULT_AI } = await import("../client/dist/ai.js");
const { makeRng } = await import("./rng.ts");

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([^=]+)=?(.*)$/.exec(a);
    return [m?.[1] ?? a, m?.[2] ?? ""];
  }),
);

const settings = await loadSettings("Payload/itactics.app/settings.xml");
const buffs = await loadBuffs("Payload/itactics.app/database.xml");
const db = await loadDatabase("Payload/itactics.app/database.xml", buffs);
const boards = await loadGameBoards(
  "Payload/itactics.app/gameboards.xml",
  settings.boardWidth,
);
console.log(`loaded ${boards.length} gameboards, ${db.size} entities`);

function buildState(
  seed: number,
  boardIdx: number,
): {
  state: GameState;
  meta: string;
} {
  const rng = makeRng(seed);
  const board =
    boards[Number.isInteger(boardIdx) ? boardIdx : rng.int(boards.length)];
  const p0 = rng.pick(FACTIONS);
  const p1 = rng.pick(FACTIONS);
  const taken = board.crystals.map((c: any) => ({ x: c.x, y: c.y }));
  const placements = [
    ...board.crystals.map((c: any) => ({ ...c, healthFraction: 1 })),
    ...placeArmy(
      ROSTERS[p0],
      0,
      settings.boardWidth,
      settings.boardHeight,
      taken,
    ),
    ...placeArmy(
      ROSTERS[p1],
      1,
      settings.boardWidth,
      settings.boardHeight,
      taken,
    ),
  ];
  const units = placements.map((p: any) => {
    const stats = db.get(p.name);
    if (!stats) throw new Error(`no entity ${p.name}`);
    return createUnit(p.name, stats, p.player, p.x, p.y, p.healthFraction ?? 1);
  });
  return {
    state: {
      board: { width: settings.boardWidth, height: settings.boardHeight },
      settings,
      premiumTiles: board.premiumTiles,
      units,
      activePlayer: 0,
      ap: settings.actionPointsPerTurn,
      koCount: 0,
      gameOver: null,
    },
    meta: `board ${board.index} (${board.boardArt?.file}) · ${p0} vs ${p1} · ${board.crystals.length} crystals/side`,
  };
}

const crystalsUp = (s: GameState, p: number) =>
  s.units.some(
    (u) =>
      !u.knockedOut && u.player === p && u.stats.cls.startsWith("VictoryUnit"),
  );

const games = Number(args.games || 1);
const baseSeed = Number(args.seed || 1);
for (let g = 0; g < games; g++) {
  const seed = baseSeed + g;
  let { state, meta } = buildState(seed, args.board ? Number(args.board) : NaN);
  const rng = makeRng(seed ^ 0x9e3779b9);
  let ply = 0;
  let outcome = "turn cap";
  for (; ply < 400; ply++) {
    if (!crystalsUp(state, 0)) {
      outcome = "P1 wins";
      break;
    }
    if (!crystalsUp(state, 1)) {
      outcome = "P0 wins";
      break;
    }
    const me = state.activePlayer;
    for (const mv of chooseTurn(state, rng, DEFAULT_AI)) {
      if (state.activePlayer !== me) break;
      state = applyMove(state, mv);
      if (!crystalsUp(state, 0) || !crystalsUp(state, 1)) break;
    }
    if (state.activePlayer === me)
      state = applyMove(state, { kind: "endTurn" });
  }
  console.log(`seed ${seed}: ${meta}\n   -> ${outcome} after ${ply} plies`);
}
