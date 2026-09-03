// Loads gameboards.xml - the original game's real multiplayer board
// layouts (board art + grid offset, deploy zones, premium/special tiles,
// and crystal placements with victoryHealthPool). This is the same
// <board> schema the puzzle files use, minus the <script>, so it reuses
// data-loader.ts's parsing shape. Used by main-play.ts for versus mode.

import { fetchXML, children, text, attrInt, attrFloat } from "./xml-utils.js";
import type { BoardArt } from "./types.js";

export interface CrystalPlacement {
  name: string;
  x: number;
  y: number;
  player: number;
}

export interface GameBoardLayout {
  /** 0-based index of this board in gameboards.xml. */
  index: number;
  boardArt: BoardArt | null;
  /** Deploy tiles for both sides - player 1's are the file's (player-0) tiles mirrored across the vertical centre line. */
  deployZone: { x: number; y: number; player: number }[];
  premiumTiles: { type: string; x: number; y: number }[];
  crystals: CrystalPlacement[];
}

function parseBoardArt(boardEl: Element): BoardArt | null {
  const artEl = boardEl.querySelector(":scope > Art");
  if (!artEl) return null;
  const path = text(artEl);
  const dot = path.lastIndexOf(".");
  return {
    file: dot < 0 ? path : path.slice(0, dot),
    gridOffsetX: attrFloat(artEl, "gridOffsetX", 0),
    gridOffsetY: attrFloat(artEl, "gridOffsetY", 0),
  };
}

/**
 * @param boardWidth from settings.xml - needed to mirror the deploy zone
 *   for player 1 (gameboards.xml only lists player 0's tiles).
 */
export async function loadGameBoards(
  url: string,
  boardWidth: number,
): Promise<GameBoardLayout[]> {
  const doc = await fetchXML(url);
  return children(doc.documentElement, "board").map((boardEl, index) => {
    const deployZoneEl = boardEl.querySelector(":scope > deployZone");
    const own = (deployZoneEl ? children(deployZoneEl, "tile") : []).map(
      (el) => ({ x: attrInt(el, "x"), y: attrInt(el, "y"), player: 0 }),
    );
    const mirrored = own.map((t) => ({
      x: boardWidth - 1 - t.x,
      y: t.y,
      player: 1,
    }));

    const premiumTilesEl =
      boardEl.querySelector(":scope > premiumTiles") ?? boardEl;
    const premiumTiles = children(premiumTilesEl, "premiumTile").map((el) => ({
      type: el.getAttribute("type") ?? "",
      x: attrInt(el, "x"),
      y: attrInt(el, "y"),
    }));

    const crystals = children(boardEl, "preplace").map((el) => ({
      name: el.getAttribute("name") ?? "Crystal",
      x: attrInt(el, "x"),
      y: attrInt(el, "y"),
      player: attrInt(el, "player"),
    }));

    return {
      index,
      boardArt: parseBoardArt(boardEl),
      deployZone: [...own, ...mirrored],
      premiumTiles,
      crystals,
    };
  });
}
