// CLI: pick a board, let the AI play both sides, print the game.
//
//   node sim/run.ts                 # random board from a seed
//   node sim/run.ts --seed=42
//   node sim/run.ts --board=challenge083 --verbose
//   node sim/run.ts --list          # every board the sim can run
//
// Flags: --seed=N  --board=<name|path>  --max-plies=N  --beam=N
//        --aggression=N  --verbose  --list

import { fileURLToPath } from "node:url";
import { basename } from "node:path";
import type { GameState, Move, GameEvent } from "@heroacademy/rules";
import {
  loadSettings,
  loadBuffs,
  loadDatabase,
  loadPuzzleBoard,
  listPuzzles,
} from "./data.ts";
import type { PuzzleBoard } from "./data.ts";
import { makeRng } from "./rng.ts";
import { buildState, runGame, liveUnits } from "./game.ts";
import { DEFAULT_AI } from "./ai.ts";

const DATA_DIR = fileURLToPath(
  new URL("../HeroAcademySteam/data", import.meta.url),
);
const PUZZLE_DIR = fileURLToPath(
  new URL("../HeroAcademySteam/data/Puzzles", import.meta.url),
);

function parseArgs(argv: string[]) {
  const o: Record<string, string | boolean> = {};
  for (const a of argv) {
    const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
    if (m) o[m[1]] = m[2] ?? true;
  }
  return o;
}

function unitLabel(state: GameState, id: number): string {
  const u = state.units.find((x) => x.id === id);
  return u ? `${u.typeName}#${id}` : `#${id}`;
}

function fmtMove(state: GameState, move: Move): string {
  if (move.kind === "move")
    return `${unitLabel(state, move.unitId)} → (${move.x},${move.y})`;
  if (move.kind === "attack")
    return `${unitLabel(state, move.unitId)} ⚔ ${unitLabel(state, move.targetId)}`;
  return "end turn";
}

function fmtEvent(state: GameState, e: GameEvent): string {
  switch (e.type) {
    case "damage":
      return `    dmg ${unitLabel(state, e.unitId)} -${e.amount} (${e.hpBefore}→${e.hpAfter})`;
    case "heal":
      return `    ${e.source} ${unitLabel(state, e.unitId)} +${e.amount} (${e.hpBefore}→${e.hpAfter})`;
    case "knockback":
      return `    knockback ${unitLabel(state, e.unitId)} (${e.from.x},${e.from.y})→(${e.to.x},${e.to.y})`;
    case "ko":
      return `    KO ${unitLabel(state, e.unitId)}`;
    case "blocked":
      return `    blocked ${unitLabel(state, e.unitId)} (barrier)`;
    case "buffAttached":
      return `    +buff ${e.buffName} on ${unitLabel(state, e.unitId)}`;
    case "buffConsumed":
      return `    -buff ${e.buffName} on ${unitLabel(state, e.unitId)}`;
  }
}

function sideSummary(state: GameState, player: number): string {
  const us = liveUnits(state, player);
  const hp = us.reduce((s, u) => s + u.hp, 0);
  return `P${player}: ${us.length} units, ${hp} hp`;
}

async function collectRunnableBoards(
  db: Awaited<ReturnType<typeof loadDatabase>>,
  settings: Awaited<ReturnType<typeof loadSettings>>,
): Promise<PuzzleBoard[]> {
  const out: PuzzleBoard[] = [];
  for (const path of await listPuzzles(PUZZLE_DIR)) {
    let board: PuzzleBoard;
    try {
      board = await loadPuzzleBoard(path);
      buildState(board, db, settings); // validates rosters
    } catch {
      // Unparseable, scripted, or lopsided board - not something the
      // team-kill sim can run. Skip it.
      continue;
    }
    out.push(board);
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const seed = Number(args.seed ?? Math.floor(Math.random() * 1e9));
  const rng = makeRng(seed);

  const settings = await loadSettings(DATA_DIR);
  const buffs = await loadBuffs(DATA_DIR);
  const db = await loadDatabase(DATA_DIR, buffs);

  const runnable = await collectRunnableBoards(db, settings);

  if (args.list) {
    console.log(`${runnable.length} runnable boards:`);
    for (const b of runnable) {
      const p0 = b.preplace.filter((p) => p.player === 0).map((p) => p.name);
      const p1 = b.preplace.filter((p) => p.player === 1).map((p) => p.name);
      console.log(
        `  ${basename(b.file).padEnd(20)} P0 [${p0.join(", ")}]  vs  P1 [${p1.join(", ")}]`,
      );
    }
    return;
  }

  let board: PuzzleBoard;
  if (typeof args.board === "string") {
    const want = args.board.replace(/\.xml$/, "");
    const found = runnable.find(
      (b) => basename(b.file).replace(/\.xml$/, "") === want,
    );
    if (!found) {
      console.error(`No runnable board "${args.board}". Try --list.`);
      process.exit(1);
    }
    board = found;
  } else {
    board = rng.pick(runnable);
  }

  const ai = {
    beam: args.beam ? Number(args.beam) : DEFAULT_AI.beam,
    aggression: args.aggression
      ? Number(args.aggression)
      : DEFAULT_AI.aggression,
  };
  const verbose = Boolean(args.verbose);
  const state = buildState(board, db, settings);

  console.log("=".repeat(64));
  console.log(
    `board   : ${basename(board.file)}   teams: ${board.includeTeams.join(" vs ") || "n/a"}`,
  );
  console.log(
    `seed    : ${seed}    beam: ${ai.beam}    aggression: ${ai.aggression}`,
  );
  for (const player of [0, 1]) {
    const roster = board.preplace
      .filter((p) => p.player === player)
      .map(
        (p) =>
          `${p.name}@(${p.x},${p.y})${p.healthFraction < 1 ? ` ${Math.round(p.healthFraction * 100)}%` : ""}`,
      );
    console.log(`P${player}      : ${roster.join(", ")}`);
  }
  if (board.premiumTiles.length)
    console.log(
      `premium : ${board.premiumTiles.map((t) => `${t.type}(${t.x},${t.y})`).join(", ")}`,
    );
  console.log("=".repeat(64));

  let lastPly = -1;
  const result = runGame(state, {
    rng,
    ai,
    maxPlies: args["max-plies"] ? Number(args["max-plies"]) : 400,
    onMove: verbose
      ? ({ ply, player, move, events, state: s }) => {
          if (ply !== lastPly) {
            console.log(`\n-- ply ${ply}  (P${player}'s turn) --`);
            lastPly = ply;
          }
          console.log(`  ${fmtMove(s, move)}`);
          for (const e of events) console.log(fmtEvent(s, e));
        }
      : undefined,
  });

  if (!verbose) {
    for (const rec of result.history) {
      const counts = rec.moves.reduce<Record<string, number>>((m, x) => {
        m[x.move.kind] = (m[x.move.kind] ?? 0) + 1;
        return m;
      }, {});
      const kos = rec.moves
        .flatMap((x) => x.events)
        .filter((e) => e.type === "ko").length;
      const acts =
        Object.entries(counts)
          .map(([k, n]) => `${k}×${n}`)
          .join(" ") || "pass";
      console.log(
        `ply ${String(rec.ply).padStart(3)}  P${rec.player}  ${acts.padEnd(22)}${kos ? `  ${kos} KO` : ""}`,
      );
    }
  }

  console.log("=".repeat(64));
  const w = result.outcome;
  const verdict =
    w === "draw"
      ? `draw (${result.reason})`
      : `player ${w} wins by ${result.reason}`;
  console.log(`result  : ${verdict} after ${result.plies} plies`);
  console.log(
    `final   : ${sideSummary(result.finalState, 0)}   |   ${sideSummary(result.finalState, 1)}`,
  );
  const survivors = (p: number) =>
    liveUnits(result.finalState, p)
      .map((u) => `${u.typeName}#${u.id}(${u.hp}/${u.maxHp})`)
      .join(", ") || "—";
  console.log(`  P0 left: ${survivors(0)}`);
  console.log(`  P1 left: ${survivors(1)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
