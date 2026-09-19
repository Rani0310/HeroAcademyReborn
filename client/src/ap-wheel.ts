// The action-point wheel's animation timings - the in-game AP counter in
// the bottom-left corner, which is also the turn undo/reset button. All of
// these are read straight out of the Steam binary (re/HeroAcademy.unpacked.exe)
// rather than picked visually:
//  - gem light-up / go-dark sequences: the AP display update at 0x481a20
//  - the full-screen white flash on activation: 0x484420
//  - the 0.6s long-press: the wheel button class's touch-began handler at
//    0x429300, which schedules the button's secondary callback
// Kept free of any DOM/canvas dependency so the timing math is testable.

/** A newly-lit gem pops in at this scale... */
const GEM_LIGHT_START_SCALE = 2;
/** ...and eases (CCEaseIn, rate 2) back down to 1 over this long. */
const GEM_LIGHT_SECONDS = 0.25;
/** Several gems lit by the same update (an undo/reset) appear one after another, this far apart. */
const GEM_LIGHT_STAGGER_SECONDS = 0.15;
/** A gem going dark swells to GEM_LIGHT_START_SCALE over this long... */
const GEM_DARK_SWELL_SECONDS = 0.1;
/** ...holds for this long... */
const GEM_DARK_HOLD_SECONDS = 0.1;
/** ...then fades out (linear CCFadeTo) over this long and hides. */
const GEM_DARK_FADE_SECONDS = 0.2;

/** Flash opacity the instant the wheel is activated - 222/255, the original's own setOpacity(0xde). */
const FLASH_START_OPACITY = 222 / 255;
/** The flash holds for this long... */
const FLASH_HOLD_SECONDS = 0.05;
/** ...then fades out (CCEaseOut rate 2 over a CCFadeTo) over this long. */
const FLASH_FADE_SECONDS = 0.25;

/** How long the wheel has to be held before it resets the whole turn instead of undoing one action. */
export const AP_WHEEL_LONG_PRESS_MS = 600;

/** One gem's animation state: which way it last changed, and when that change's animation starts (real ms, stagger delay already included). */
export interface GemAnim {
  lit: boolean;
  startMs: number;
}

/** What a gem looks like right now: `opacity` 0 means hidden. */
export interface GemLook {
  scale: number;
  opacity: number;
}

/** Gems for a wheel of `count` slots showing `ap` points, already settled (no entrance animation) - the original's gems are simply created visible. */
export function initialGems(count: number, ap: number): GemAnim[] {
  return Array.from({ length: count }, (_, i) => ({
    lit: i < ap,
    startMs: -Infinity,
  }));
}

/**
 * Updates `gems` in place to show `ap` points as of `nowMs`: every gem at
 * index < ap that isn't already lit starts lighting up (staggered in index
 * order), every lit one at index >= ap starts going dark. Mirrors the
 * original's per-gem loop, except a gem caught mid-fade-out is re-lit
 * rather than skipped - the original checks isVisible(), which is still
 * true mid-fade, so an undo straight after spending AP left that gem dark.
 */
export function syncGems(gems: GemAnim[], ap: number, nowMs: number): void {
  let lighting = 0;
  gems.forEach((gem, i) => {
    if (i < ap && !gem.lit) {
      gem.lit = true;
      gem.startMs = nowMs + lighting * GEM_LIGHT_STAGGER_SECONDS * 1000;
      lighting++;
    } else if (i >= ap && gem.lit) {
      gem.lit = false;
      gem.startMs = nowMs;
    }
  });
}

/** Samples a gem's current scale/opacity - see syncGems. */
export function gemLook(gem: GemAnim, nowMs: number): GemLook {
  const t = (nowMs - gem.startMs) / 1000;
  if (gem.lit) {
    // Hidden until its stagger delay runs out (the original's CCShow).
    if (t < 0) return { scale: GEM_LIGHT_START_SCALE, opacity: 0 };
    const p = Math.min(t / GEM_LIGHT_SECONDS, 1);
    return {
      scale: GEM_LIGHT_START_SCALE + (1 - GEM_LIGHT_START_SCALE) * p * p,
      opacity: 1,
    };
  }
  if (t < GEM_DARK_SWELL_SECONDS) {
    const p = Math.max(t, 0) / GEM_DARK_SWELL_SECONDS;
    return { scale: 1 + (GEM_LIGHT_START_SCALE - 1) * p, opacity: 1 };
  }
  const fadeT = t - GEM_DARK_SWELL_SECONDS - GEM_DARK_HOLD_SECONDS;
  if (fadeT < 0) return { scale: GEM_LIGHT_START_SCALE, opacity: 1 };
  return {
    scale: GEM_LIGHT_START_SCALE,
    opacity: Math.max(1 - fadeT / GEM_DARK_FADE_SECONDS, 0),
  };
}

/** The activation flash's opacity `elapsedMs` after it fired - 0 once it's over (or before it starts). */
export function flashOpacity(elapsedMs: number): number {
  const t = elapsedMs / 1000;
  if (t < 0) return 0;
  if (t < FLASH_HOLD_SECONDS) return FLASH_START_OPACITY;
  const p = (t - FLASH_HOLD_SECONDS) / FLASH_FADE_SECONDS;
  if (p >= 1) return 0;
  return FLASH_START_OPACITY * (1 - Math.sqrt(p));
}
