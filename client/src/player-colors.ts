// Team (uniform) colours: the tint a player's units are drawn in.
//
// The original ships the palettes in PlayerColors.xml - five for the home
// side (Blue, Purple, Magenta, Cyan, Black) and five for the away side
// (Red, Green, Yellow, Orange, White), the first of each being the default
// pair every match starts from. Nothing is copied into this repo; the file
// is read straight out of the extraction like every other data file, see
// config.ts.
//
// How the tint actually reaches the art: a unit's textures ship in pairs -
// Foo.png plus, for the parts of the costume that take the team's colour,
// a Foo_Color.png companion (516 of them across the shipped art). That
// companion is a greyscale shading mask; the original draws it over the
// base sprite modulated by the player's colour, which is exactly
// `mask RGB x colour RGB`, alpha untouched - see tintPixels() below and
// puppet-loader.ts, which loads the masks and puts the tinted copy into
// the pose right behind the part it belongs to.
//
// Which colour each side wears is the board's to say (ColorPicks): an
// online game's players' own picks, kept on their accounts by the games
// server (the Customize screen sets them). A challenge has none, whoever's
// signed in: a side with no pick wears its palette's first entry, so it's
// always blue against red. Nothing is kept in the browser.

import {
  attrInt,
  children,
  fetchXML,
  requiredAttr,
  requiredChild,
} from "./xml-utils.js";

/** One entry from PlayerColors.xml, e.g. `<color name="Blue" red="45" green="130" blue="200"/>`. */
export interface PlayerColor {
  name: string;
  r: number;
  g: number;
  b: number;
}

// Index 0 is the <home> palette (the player whose side the board is drawn
// from - HUMAN_PLAYER in a challenge), index 1 is <away>. Empty until
// loadPlayerColors() runs, which leaves units untinted rather than
// guessing at a colour.
const palettes: PlayerColor[][] = [[], []];

function readPalette(root: Element, side: string): PlayerColor[] {
  return children(requiredChild(root, side), "color").map((el) => ({
    name: requiredAttr(el, "name"),
    r: attrInt(el, "red"),
    g: attrInt(el, "green"),
    b: attrInt(el, "blue"),
  }));
}

/**
 * Loads the palettes {@link playerColor} and {@link colorChoices} read
 * from. Called once during page start-up (bootstrap.ts), before anything
 * samples a pose.
 */
export async function loadPlayerColors(url: string): Promise<void> {
  const root = (await fetchXML(url)).documentElement;
  palettes[0] = readPalette(root, "home");
  palettes[1] = readPalette(root, "away");
}

/** Every colour `player` is allowed to pick from - the home palette for player 0, the away one for player 1. Empty for any other index (a two-player game has no third side) and before the file has loaded. */
export function colorChoices(player: number): PlayerColor[] {
  return palettes[player] ?? [];
}

/**
 * Each side's uniform pick on a board, by its PlayerColors.xml name
 * ("Cyan"), indexed by side; null, or nothing at all, for the palette's
 * first.
 */
export type ColorPicks = readonly (string | null)[];

/**
 * The colour `player`'s side wears: its pick in `picks`, or the palette's
 * default (its first entry) for none - or for a name the palette doesn't
 * have, so a palette that loses entries later still draws an old pick.
 * Null when there is no palette for that side - poseAt() then draws the
 * art untinted.
 */
export function playerColor(
  player: number,
  picks: ColorPicks = [],
): PlayerColor | null {
  const palette = colorChoices(player);
  if (palette.length === 0) return null;
  return palette.find((c) => c.name === picks[player]) ?? palette[0];
}

/**
 * The colour a player wears in `seat` with their pick for it, `name` (an
 * online game's player's `color`): playerColor() for that seat alone.
 */
export function seatColor(
  seat: number,
  name: string | null,
): PlayerColor | null {
  return playerColor(seat, seat === 0 ? [name] : [null, name]);
}

/**
 * Applies the team colour to one uniform mask's pixels, in place:
 * `mask RGB x colour RGB`, alpha left alone. Straight (non-premultiplied)
 * RGBA, which is both what canvas ImageData holds and what the original's
 * fixed-function texture modulate operates on, so this is the same
 * arithmetic rather than an approximation of it.
 */
export function tintPixels(
  data: Uint8ClampedArray,
  color: PlayerColor,
): Uint8ClampedArray {
  for (let i = 0; i < data.length; i += 4) {
    data[i] = (data[i] * color.r) / 255;
    data[i + 1] = (data[i + 1] * color.g) / 255;
    data[i + 2] = (data[i + 2] * color.b) / 255;
  }
  return data;
}

// One tinted copy per (mask, colour). Keyed off the mask image itself so
// the two players sharing a puppet (poseAt is called once per unit per
// frame, against the same cached AnimatedPuppet) each get their own copy
// without the puppet having to know about either of them.
const tintCache = new WeakMap<
  HTMLImageElement,
  Map<string, HTMLCanvasElement>
>();

/**
 * `mask` drawn in `color`, ready to composite over the part it belongs to.
 * Built once per colour and cached - a pose is sampled every animation
 * frame, so this must not repaint anything. Null if the page has no 2D
 * context to draw with (same as text-attachment.ts).
 */
export function tintedMask(
  mask: HTMLImageElement,
  color: PlayerColor,
): HTMLCanvasElement | null {
  let byColor = tintCache.get(mask);
  if (!byColor) {
    byColor = new Map();
    tintCache.set(mask, byColor);
  }
  const key = `${color.r},${color.g},${color.b}`;
  const cached = byColor.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = mask.width;
  canvas.height = mask.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(mask, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  tintPixels(pixels.data, color);
  ctx.putImageData(pixels, 0, 0);
  byColor.set(key, canvas);
  return canvas;
}
