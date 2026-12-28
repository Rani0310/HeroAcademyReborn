// The few facts about the game itself that the server needs, read from the
// repo's copy of the original's data rather than copied in here: which
// teams there are and the tiles each one's deck holds (civs.xml), how many
// tiles a rack holds and whether a side's crystals are one pool
// (settings.xml), how many boards a match can be played on
// (gameboards.xml), which units count toward who's won (database.xml), and
// the uniform colours and avatars a player can pick (PlayerColors.xml and
// AvatarPacks.xml).
// The deploy has the whole repo, as for the art.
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
  /**
   * settings.xml's `<useVictoryHealthPool>`: whether a side's crystals are
   * one health pool, which it loses with - on unless it says false, as the
   * original reads it (0x4a87e9).
   */
  useVictoryHealthPool: boolean;
  /** The types that keep their side in the game: database.xml's entities with `<KeepsPlayerInGame/>`, every hero. */
  keepsPlayerInGame: ReadonlySet<string>;
  /**
   * The types in a side's victory pool: database.xml's `<VictoryUnit/>`
   * entities, the crystals. Every board places each side's crystals in its
   * pool (gameboards.xml's `victoryHealthPool="true"`), and no deck deals
   * one, so a side's crystals are its pool.
   */
  victoryUnits: ReadonlySet<string>;
  /**
   * settings.xml's `<initialUnitWeighting>`: how many units are forced
   * into each player's opening rack (rules' dealOpeningRack) - 3 when it
   * doesn't say, as the original takes it (0x4a87f6).
   */
  initialUnitWeighting: number;
  /** The types that count as units for that: database.xml's `<Type>unit</Type>` entities (or with no `<Type>`, as the client reads it), heroes and bamboo. */
  units: ReadonlySet<string>;
  /**
   * The names of the uniform colours a player can wear: PlayerColors.xml's
   * `<home>` ones at home (seat 0) and its `<away>` ones away (seat 1), in
   * the file's order - the first of each being the one every player starts
   * with.
   */
  colors: { home: string[]; away: string[] };
  /** Every avatar a player can pick, by its AvatarPacks.xml name ("Priestess_v1.jpg"): every pack's, as there's no store. */
  avatars: ReadonlySet<string>;
}

export const CIVS_FILE = "HeroAcademySteam/data/civs.xml";
export const SETTINGS_FILE = "HeroAcademySteam/data/settings.xml";
export const GAMEBOARDS_FILE = "HeroAcademySteam/data/gameboards.xml";
export const DATABASE_FILE = "HeroAcademySteam/data/database.xml";
export const PLAYER_COLORS_FILE = "HeroAcademySteam/data/PlayerColors.xml";
export const AVATAR_PACKS_FILE = "HeroAcademySteam/data/AvatarPacks.xml";

/**
 * Reads the game data from `root` (the repo by default). A missing file,
 * or a settings.xml with no rack width, rejects, so a server deployed
 * without them stops at startup instead of starting games it can't deal.
 */
export async function readGameData(root: URL = REPO_ROOT): Promise<GameData> {
  const [civs, settings, gameboards, database, playerColors, avatarPacks] =
    await Promise.all(
      [
        CIVS_FILE,
        SETTINGS_FILE,
        GAMEBOARDS_FILE,
        DATABASE_FILE,
        PLAYER_COLORS_FILE,
        AVATAR_PACKS_FILE,
      ].map(async (file) =>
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
  // Each <entity name="...">...</entity>, by the flags in it.
  const keepsPlayerInGame = new Set<string>();
  const victoryUnits = new Set<string>();
  const units = new Set<string>();
  for (const [, name, body] of database.matchAll(
    /<entity\s+name="([^"]+)"[^>]*>([\s\S]*?)<\/entity>/g,
  )) {
    if (/<KeepsPlayerInGame\s*\/>/.test(body!)) keepsPlayerInGame.add(name!);
    if (/<VictoryUnit\s*\/>/.test(body!)) victoryUnits.add(name!);
    if ((/<Type>\s*([^<]*?)\s*<\/Type>/.exec(body!)?.[1] ?? "unit") === "unit")
      units.add(name!);
  }
  return {
    teams: [...decks.keys()],
    decks,
    rackSize: Number(rackSize),
    boards: [...gameboards.matchAll(/<board\b/g)].length,
    useVictoryHealthPool:
      /<useVictoryHealthPool>\s*([^<]*?)\s*<\/useVictoryHealthPool>/.exec(
        settings,
      )?.[1] !== "false",
    keepsPlayerInGame,
    victoryUnits,
    initialUnitWeighting: Number(
      /<initialUnitWeighting>\s*(\d+)\s*<\/initialUnitWeighting>/.exec(
        settings,
      )?.[1] ?? 3,
    ),
    units,
    colors: {
      home: colorNames(playerColors, "home"),
      away: colorNames(playerColors, "away"),
    },
    avatars: new Set(
      [...avatarPacks.matchAll(/<avatar>\s*([^<]*?)\s*<\/avatar>/g)].map(
        ([, name]) => name!,
      ),
    ),
  };
}

/** The names of PlayerColors.xml's `side` colours, in order: none if it has no such side. */
function colorNames(xml: string, side: "home" | "away"): string[] {
  const block = new RegExp(`<${side}>([\\s\\S]*?)</${side}>`).exec(xml)?.[1];
  return [...(block ?? "").matchAll(/<color\s+name="([^"]+)"/g)].map(
    ([, name]) => name!,
  );
}

/** The file with its <!-- comments --> taken out: gameboards.xml comments some squares out. */
function withoutComments(xml: string): string {
  return xml.replace(/<!--[\s\S]*?-->/g, "");
}
