// The tile glow's fade: a tile quickly fades in when it becomes one you can
// move to or play a readied tile on, and quickly fades out when it stops
// being one (the unit or tile is deselected, or the action is spent),
// rather than popping on and off. The original's target highlighting
// (FUN_00477d10) shows and hides its highlights with a 0.2s CCFadeIn /
// CCFadeOut (FUN_004772d0 / FUN_004773d0) - see TILE_GLOW_FADE_MS.

/**
 * How long a tile's glow takes to fade fully in or out, in ms: the 0.2s
 * (`0x519ebc`) CCFadeIn/CCFadeOut the original's target highlighting uses.
 * That code fades the highlight it attaches to each target; the square
 * tile glow itself draws through its own class with no fade of its own
 * found, so applying the same timing to it is an inference.
 */
export const TILE_GLOW_FADE_MS = 200;

/** One tile's fade: whether it's lit, and its opacity when that last changed. */
export interface TileGlowFade {
  lit: boolean;
  alphaAtChange: number;
  changedAtMs: number;
}

function alphaAt(fade: TileGlowFade, nowMs: number): number {
  const progress = (nowMs - fade.changedAtMs) / TILE_GLOW_FADE_MS;
  return fade.lit
    ? Math.min(1, fade.alphaAtChange + progress)
    : Math.max(0, fade.alphaAtChange - progress);
}

/**
 * Advances every tile's fade to `nowMs`, given the tiles `lit` right now,
 * and returns the opacity (0..1) to draw each glowing tile at - including
 * tiles that just stopped being lit, still fading out. A tile lit again
 * mid-fade picks up from the opacity it had reached. `fades` is the
 * caller's running state, updated in place; a tile drops out of it once
 * it has faded away.
 */
export function updateTileGlow(
  fades: Map<string, TileGlowFade>,
  lit: ReadonlySet<string>,
  nowMs: number,
): Map<string, number> {
  for (const key of lit) {
    const fade = fades.get(key);
    if (!fade || !fade.lit) {
      fades.set(key, {
        lit: true,
        alphaAtChange: fade ? alphaAt(fade, nowMs) : 0,
        changedAtMs: nowMs,
      });
    }
  }
  const alphas = new Map<string, number>();
  for (const [key, fade] of fades) {
    if (fade.lit && !lit.has(key)) {
      fades.set(key, {
        lit: false,
        alphaAtChange: alphaAt(fade, nowMs),
        changedAtMs: nowMs,
      });
    }
    const alpha = alphaAt(fades.get(key) as TileGlowFade, nowMs);
    if (alpha <= 0 && !lit.has(key)) {
      fades.delete(key);
      continue;
    }
    alphas.set(key, alpha);
  }
  return alphas;
}
