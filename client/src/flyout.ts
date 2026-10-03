// A floating damage/heal number's motion and fade over its life. Kept free
// of any DOM/canvas dependency so it's testable; game-controller.ts
// schedules each number and render.ts draws it.
//
// A floating number's life: it fades in while drifting up, overshoots its
// resting height slightly, bounces back and settles - all ONE continuous
// motion, not a rise that stops and a bounce that starts afterwards - then
// sits still and fades out. The rise/bounce is a damped harmonic settle,
//     rise(e) = RISE * (1 - exp(-DECAY*e) * cos(2*PI*HZ*e))
// which starts at 0 with the drift already underway, crosses its target a
// quarter-cycle in, overshoots by however much the decay has left by then,
// and converges on RISE with no discontinuity anywhere.
//
// Its SIZE never changes - the motion is purely vertical, and the one scale
// it has (render.ts's FLYOUT_FONT_SCALE, the original's own 0.6) stays fixed
// relative to the tile it sits on, so it scales with the board like
// everything else.
//
// Matched by eye to how the original reads - cocos2d's CCAction classes
// carry no RTTI in the binary, so there was no action sequence to recover.

const FLYOUT_SECONDS = 1.7;
/** Resting height above the unit the drift settles at, in tile heights. */
const FLYOUT_RISE_TILES = 0.45;
/** The settle's frequency (Hz) and how fast it damps out - together these set how far it overshoots and how many bounces show. */
const FLYOUT_SETTLE_HZ = 0.75;
const FLYOUT_SETTLE_DECAY = 3;
/** Fractions of the life spent fading in at the start and out at the end. */
const FLYOUT_FADE_IN = 0.14;
const FLYOUT_FADE_OUT = 0.16;

/** How high a number has drifted and how visible it is, this long into it - see flyoutLook. */
export interface FlyoutLook {
  /** How far above the unit's head it has drifted, in tile heights. */
  rise: number;
  alpha: number;
}

/**
 * The number `elapsed` seconds after its hit lands, or null before then or
 * once its life is over and it should be dropped.
 */
export function flyoutLook(elapsed: number): FlyoutLook | null {
  if (elapsed < 0 || elapsed >= FLYOUT_SECONDS) return null;
  const t = elapsed / FLYOUT_SECONDS;

  // One continuous damped settle: up, slight overshoot, bounce back,
  // come to rest - see FLYOUT_SETTLE_HZ.
  const rise =
    FLYOUT_RISE_TILES *
    (1 -
      Math.exp(-FLYOUT_SETTLE_DECAY * elapsed) *
        Math.cos(2 * Math.PI * FLYOUT_SETTLE_HZ * elapsed));

  const fadeOutFrom = 1 - FLYOUT_FADE_OUT;
  const alpha =
    t < FLYOUT_FADE_IN
      ? t / FLYOUT_FADE_IN
      : t < fadeOutFrom
        ? 1
        : 1 - (t - fadeOutFrom) / FLYOUT_FADE_OUT;

  return { rise, alpha };
}
