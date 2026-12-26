// The name a big attack flashes up over its attacker - "Fists of the
// Dragon!" - read straight out of the Steam binary: FUN_0042d720 picks the
// name at 0x42f2f0, for an attack only (an ability action skips it), and
// FUN_00483570 draws it as a CCLabelBMFont in BigNotify.fnt. Kept free of
// any DOM/canvas dependency so it's testable; game-controller.ts schedules
// it and render.ts draws it.
//
// The same label tells whoever watches a turn back that a tile went through
// the door - "Swapped an item!" - in the middle of the screen, and for less
// long (0x431252; the iOS build's 0x146e7c is the same).

/** The label's font, a BlambotFX face whose lowercase is small caps. */
export const BANNER_FONT = "BigNotify";

/** The label's setColor (0x4837c3): the font's white-to-grey glyphs multiplied by this light yellow. */
export const BANNER_TINT = { r: 255, g: 255, b: 110 };

/** Where it starts: 5 points below the attacker's position (0x48389c). */
const BANNER_DROP_POINTS = 5;
/** How much farther down it slides, over the first half of its time: a CCMoveBy of (0, -15) (0x4839b8) eased out exponentially. */
const BANNER_SLIDE_POINTS = 15;
/** How close to the edge of the screen it may come (0x52c330). */
export const BANNER_MARGIN_POINTS = 6;

/** The duration FUN_0042d720 passes FUN_00483570 for a big attack's name - see bannerLook. */
export const BIG_ATTACK_BANNER_SECONDS = 1;
/** The one it passes for a swap (0x51f768). */
export const SWAP_BANNER_SECONDS = 0.75;

/** The strings-file key for a swap's label, which is also its English text (0x51d3fc). It never says which tile. */
export const SWAP_BANNER_KEY = "Swapped an item";

/**
 * How long the label is up in all, for a duration of `seconds`: it slides
 * for half of it, holds for the other half, then fades out over a fifth of
 * it (0x48397c - its CCSequence runs show, slide, hold, fade, remove).
 */
export function bannerShownSeconds(seconds: number): number {
  return seconds * 1.2;
}

/**
 * The strings-file key naming `typeName`'s big attack, loaded into its
 * type info at 0x490995/0x490a4d. `alt` picks `AltPowerAttackDisplayName`
 * instead - the archer's "Wasted Scroll", the ninja's "Spinning Heaven" -
 * which the original uses for a melee hit from a unit with a
 * meleeDamageMultiplier other than 1, or for the chieftain's charge
 * (0x42f33d; its <AttackInfo Intercept> isn't modelled here).
 */
export function bannerNameKey(typeName: string, alt: boolean): string {
  return `Entity_${typeName}_${alt ? "Alt" : ""}PowerAttackDisplayName`;
}

/** What the label says: the attack's name and a "!", or "<Big Attack>!" for a unit with no name (0x4835e1). */
export function bannerText(name: string): string {
  return `${name === "" ? "<Big Attack>" : name}!`;
}

/** Where the label is and how visible, this long into it - see bannerLook. */
export interface BannerLook {
  /** How far below the point it's over it sits, in cocos points. */
  dropPoints: number;
  alpha: number;
}

/**
 * The label `t` seconds after its action starts - it shows at once - or
 * null before then or once it has faded out and been removed
 * (bannerShownSeconds). `seconds` is the duration it was given. The slide's
 * easing is cocos2d's CCEaseExponentialOut, `1 - 2^(-10t)`.
 */
export function bannerLook(t: number, seconds: number): BannerLook | null {
  const shown = bannerShownSeconds(seconds);
  if (t < 0 || t >= shown) return null;
  const slide = seconds / 2;
  const eased = t >= slide ? 1 : 1 - 2 ** (-10 * (t / slide));
  return {
    dropPoints: BANNER_DROP_POINTS + BANNER_SLIDE_POINTS * eased,
    alpha: t <= seconds ? 1 : (shown - t) / (shown - seconds),
  };
}
