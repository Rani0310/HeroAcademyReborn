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
// Which colour a player gets is a per-browser choice for now (localStorage,
// same as progress.ts), defaulting to the palette's first entry. That is
// the seam a real account is meant to replace: once players log in,
// setPlayerColorName() becomes a write to the profile instead.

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

const STORAGE_PREFIX = "heroacademy:color:";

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

/** The colour `player` has picked, or the palette's default (its first entry). Null when there is no palette for that player - poseAt() then draws the art untinted. */
export function playerColor(player: number): PlayerColor | null {
  const palette = colorChoices(player);
  if (palette.length === 0) return null;
  const chosen = storedName(player);
  return palette.find((c) => c.name === chosen) ?? palette[0];
}

/**
 * Remembers `player`'s pick by its PlayerColors.xml name ("Cyan"). A name
 * that isn't in that player's palette is simply never matched by
 * playerColor(), which falls back to the default - no validation here, so
 * a palette that gains entries later still resolves an old pick.
 */
export function setPlayerColorName(player: number, name: string): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + player, name);
  } catch {
    // no persistence available - the pick just won't outlive the page
  }
}

function storedName(player: number): string | null {
  try {
    return localStorage.getItem(STORAGE_PREFIX + player);
  } catch {
    return null; // private browsing etc. can throw on storage access
  }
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
