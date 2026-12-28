// The player banners across the top of the board: a blue and a red ribbon
// meeting at the VS badge, each with its side's name, a bar for its
// crystals' health and, while the screen is touched, a number. Read out of
// the Steam binary and checked against the iOS one - see re/README.md "The
// player banners". Kept free of any DOM/canvas dependency so the maths is
// testable on its own: render.ts draws it, game-controller.ts drives it.

/** How long the numbers take to fade in when the screen is touched, and out again when it's let go (`FadeTo(0.075, ...)`, FUN_0047ced0 / FUN_0047cf80). */
export const NUMBER_FADE_SECONDS = 0.075;

/**
 * One fade: from `from` to `to` opacity (0-1), over `seconds` from
 * `startMs`. The numbers' take NUMBER_FADE_SECONDS; the same touch fades
 * the units' health bars too, over their own 0.1s (see game-controller.ts).
 */
export interface Fade {
  from: number;
  to: number;
  startMs: number;
  seconds: number;
}

/** A fade's opacity at `nowMs` - linear, like the original's CCFadeTo. */
export function fadeOpacity(fade: Fade, nowMs: number): number {
  const t = (nowMs - fade.startMs) / 1000 / fade.seconds;
  const done = Math.min(1, Math.max(0, t));
  return fade.from + (fade.to - fade.from) * done;
}

/**
 * A new fade toward `to`, as long as `fade`, starting at `nowMs` from
 * wherever `fade` has got to by then: each touch stops the last fade
 * (`stopAllActions`) and a CCFadeTo starts from the current opacity.
 */
export function fadeTo(fade: Fade, to: number, nowMs: number): Fade {
  return {
    from: fadeOpacity(fade, nowMs),
    to,
    startMs: nowMs,
    seconds: fade.seconds,
  };
}

/**
 * A side's victory pool, added up: the HP its crystals have left
 * (FUN_004882e0) and the max HP of every one it started with, those off
 * the board included (FUN_00488330). Both 0 for a side with none.
 */
export interface VictoryPool {
  hp: number;
  maxHp: number;
}

/**
 * A side's victory pool as a fraction: its HP over its max HP
 * (FUN_00429e70). With no pool that's 0 / 0, NaN, as in the original -
 * whose `clampf` then draws the bar full.
 */
export function poolFraction(pool: VictoryPool): number {
  return pool.hp / pool.maxHp;
}

/**
 * The number on a side's banner (FUN_00480f00). With the victory pool on
 * and the side holding any of it, the pool as a whole percentage -
 * trunc(100 x f + 0.5) - where anything left above 0 shows at least 1%.
 * Otherwise how many units the side still has (see unitCount).
 */
export function bannerNumber(
  pool: VictoryPool,
  useVictoryHealthPool: boolean,
  units: number,
): string {
  if (!useVictoryHealthPool || pool.maxHp <= 0) return String(units);
  const fraction = poolFraction(pool);
  const percent = Math.trunc(fraction * 100 + 0.5);
  return `${fraction > 0 && percent === 0 ? 1 : percent}%`;
}

/**
 * How many units `player` still has (FUN_00488260): standing on the board,
 * in their rack and in their chest - every tile in `tiles`. Only types with
 * `<KeepsPlayerInGame/>` count, so not a crystal, a TF2 building or an
 * item, and nothing knocked out (FUN_00454880).
 */
export function unitCount(
  board: readonly {
    player: number;
    knockedOut: boolean;
    stats: { keepsPlayerInGame: boolean };
  }[],
  player: number,
  tiles: readonly (string | null)[],
  keepsPlayerInGame: (typeName: string) => boolean,
): number {
  const onBoard = board.filter(
    (u) => u.player === player && !u.knockedOut && u.stats.keepsPlayerInGame,
  ).length;
  const held = tiles.filter((t) => t !== null && keepsPlayerInGame(t)).length;
  return onBoard + held;
}

/**
 * How full a bar is drawn for `fraction`: clamped to 0-1 the way cocos's
 * `clampf` (0x1004e200) clamps a CCProgressTimer's percentage, which turns
 * a NaN - a side with no pool - into a full bar.
 */
export function barFill(fraction: number): number {
  return fraction < 0 ? 0 : fraction < 1 ? fraction : 1;
}

/**
 * Whether a banner's bar is low enough to pulse its red warning: below 25%
 * (FUN_00486eb0's `fcomp 25`, which exactly 25 and NaN both miss).
 */
export function isLow(fraction: number): boolean {
  return fraction * 100 < 25;
}

/** The low warning's pulse, from FUN_004870f0: down to nothing over this long... */
const LOW_WARNING_OUT_SECONDS = 0.95;
/** ...then back up to LOW_WARNING_PEAK over this long, each under CCEaseSineInOut, forever. */
const LOW_WARNING_IN_SECONDS = 0.75;
/** Its brightest: opacity 178 of 255. */
const LOW_WARNING_PEAK = 178 / 255;

/** CCEaseSineInOut. */
function sineInOut(t: number): number {
  return -0.5 * (Math.cos(Math.PI * t) - 1);
}

/**
 * The low warning's opacity `elapsed` seconds after it was shown. It
 * starts from 0, so its first fade down has nowhere to go: it stays dark
 * for the first 0.95s, then pulses between dark and LOW_WARNING_PEAK.
 */
export function lowWarningOpacity(elapsed: number): number {
  if (elapsed < 0) return 0;
  const period = LOW_WARNING_OUT_SECONDS + LOW_WARNING_IN_SECONDS;
  const cycle = Math.floor(elapsed / period);
  const t = elapsed - cycle * period;
  if (t < LOW_WARNING_OUT_SECONDS) {
    const from = cycle === 0 ? 0 : LOW_WARNING_PEAK;
    return from * (1 - sineInOut(t / LOW_WARNING_OUT_SECONDS));
  }
  return (
    LOW_WARNING_PEAK *
    sineInOut((t - LOW_WARNING_OUT_SECONDS) / LOW_WARNING_IN_SECONDS)
  );
}

/**
 * The font size a name is drawn at: its full size, stepped down a pixel at
 * a time until `widthAt(size)` fits `boxWidth`, but never below `smallest`
 * (the DLL's text renderer, 0x100467b0, for a CCLabelTTF given a box and a
 * minimum size).
 */
export function fitFontSize(
  widthAt: (size: number) => number,
  largest: number,
  smallest: number,
  boxWidth: number,
): number {
  let size = largest;
  while (size > smallest && widthAt(size) > boxWidth) size--;
  return size;
}
