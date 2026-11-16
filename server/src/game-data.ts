// The few facts about the game itself that the server needs, read from the
// repo's copy of the original's data rather than copied in here: which
// teams there are and the tiles each one's deck holds (civs.xml), how many
// tiles a rack holds (settings.xml), and how many boards a match can be
// played on (gameboards.xml). The deploy has the whole repo, as for the art.
import { readFile } from "node:fs/promises";
import { buildDeck } from "@heroacademy/rules";
import { REPO_ROOT } from "./art.js";

export interface GameData {
  /** Every team's civs.xml name ("humans", "darkelves", ...), in the file's order. */
  teams: string[];
  /**
   * Each team's whole deck, by its name: its `<tileAllocation>` with a
   * tile per entry ("knight", "knight", "knight", "archer", ...).
   */
  decks: ReadonlyMap<string, string[]>;
  /** How many tiles a rack holds: settings.xml's `<tileRackWidth>`. */
  rackSize: number;
  /** How many boards gameboards.xml has: a match's board is one of 0 to boards - 1. */
  boards: number;
}

export const CIVS_FILE = "HeroAcademySteam/data/civs.xml";
export const SETTINGS_FILE = "HeroAcademySteam/data/settings.xml";
export const GAMEBOARDS_FILE = "HeroAcademySteam/data/gameboards.xml";

/**
 * Reads the game data from `root` (the repo by default). A missing file,
 * or a settings.xml with no rack width, rejects, so a server deployed
 * without them stops at startup instead of starting games it can't deal.
 */
export async function readGameData(root: URL = REPO_ROOT): Promise<GameData> {
  const [civs, settings, gameboards] = await Promise.all(
    [CIVS_FILE, SETTINGS_FILE, GAMEBOARDS_FILE].map(async (file) =>
      withoutComments(await readFile(new URL(file, root), "utf8")),
    ),
  );
  const decks = new Map<string, string[]>();
  // A civ is <civ name="...">...</civ>, or <civ name="..."/> with nothing in it.
  for (const [, name, body] of civs.matchAll(
    /<civ\s+name="([^"]+)"[^>]*?(?:\/>|>([\s\S]*?)<\/civ>)/g,
  )) {
    const allocation = /<tileAllocation>([\s\S]*?)<\/tileAllocation>/.exec(
      body ?? "",
    )?.[1];
    decks.set(
      name!,
      buildDeck(
        [
          ...(allocation ?? "").matchAll(
            /<tile\s+name="([^"]+)"\s*>\s*(\d+)\s*<\/tile>/g,
          ),
        ].map(([, tile, count]) => [tile!, Number(count)] as const),
      ),
    );
  }
  const rackSize = /<tileRackWidth>\s*(\d+)\s*<\/tileRackWidth>/.exec(
    settings,
  )?.[1];
  if (rackSize === undefined) {
    throw new Error(`${SETTINGS_FILE} has no <tileRackWidth>.`);
  }
  return {
    teams: [...decks.keys()],
    decks,
    rackSize: Number(rackSize),
    boards: [...gameboards.matchAll(/<board\b/g)].length,
  };
}

/** The file with its <!-- comments --> taken out: gameboards.xml comments some squares out. */
function withoutComments(xml: string): string {
  return xml.replace(/<!--[\s\S]*?-->/g, "");
}
