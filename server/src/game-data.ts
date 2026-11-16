// The few facts about the game itself that the server needs, read from the
// repo's copy of the original's data rather than copied in here: which
// teams there are (civs.xml) and how many boards a match can be played on
// (gameboards.xml). The deploy has the whole repo, as for the art.
import { readFile } from "node:fs/promises";
import { REPO_ROOT } from "./art.js";

export interface GameData {
  /** Every team's civs.xml name ("humans", "darkelves", ...), in the file's order. */
  teams: string[];
  /** How many boards gameboards.xml has: a match's board is one of 0 to boards - 1. */
  boards: number;
}

export const CIVS_FILE = "HeroAcademySteam/data/civs.xml";
export const GAMEBOARDS_FILE = "HeroAcademySteam/data/gameboards.xml";

/**
 * Reads the game data from `root` (the repo by default). A missing file
 * rejects, so a server deployed without them stops at startup instead of
 * starting games it can't describe.
 */
export async function readGameData(root: URL = REPO_ROOT): Promise<GameData> {
  const [civs, gameboards] = await Promise.all(
    [CIVS_FILE, GAMEBOARDS_FILE].map(async (file) =>
      withoutComments(await readFile(new URL(file, root), "utf8")),
    ),
  );
  return {
    teams: [...civs.matchAll(/<civ\s+name="([^"]+)"/g)].map((m) => m[1]),
    boards: [...gameboards.matchAll(/<board\b/g)].length,
  };
}

/** The file with its <!-- comments --> taken out: gameboards.xml comments some squares out. */
function withoutComments(xml: string): string {
  return xml.replace(/<!--[\s\S]*?-->/g, "");
}
