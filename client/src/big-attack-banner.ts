// The name a big attack flashes up over its attacker - "Fists of the
// Dragon!" - read straight out of the Steam binary: FUN_0042d720 picks the
// name at 0x42f2f0, for an attack only (an ability action skips it), and
// FUN_00483570 draws it as a CCLabelBMFont in BigNotify.fnt. Kept free of
// any DOM/canvas dependency so it's testable; game-controller.ts schedules
// it and render.ts draws it.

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

/**
 * The duration FUN_0042d720 passes FUN_00483570 (1.0): the label slides for
 * half of it, holds for the other half, then fades out over a fifth of it
 * (0x48397c - its CCSequence runs show, slide, hold, fade, remove).
 */
const BANNER_SECONDS = 1;
const SLIDE_SECONDS = BANNER_SECONDS * 0.5;
const HOLD_SECONDS = BANNER_SECONDS * 0.5;
const FADE_SECONDS = BANNER_SECONDS * 0.2;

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
  /** How far below the attacker's position it sits, in cocos points. */
  dropPoints: number;
  alpha: number;
}

/**
 * The label `t` seconds after the attack starts - it shows at once - or
 * null before then or once it has faded out and been removed. The slide's
 * easing is cocos2d's CCEaseExponentialOut, `1 - 2^(-10t)`.
 */
export function bannerLook(t: number): BannerLook | null {
  if (t < 0 || t >= SLIDE_SECONDS + HOLD_SECONDS + FADE_SECONDS) return null;
  const eased = t >= SLIDE_SECONDS ? 1 : 1 - 2 ** (-10 * (t / SLIDE_SECONDS));
  const faded = t - SLIDE_SECONDS - HOLD_SECONDS;
  return {
    dropPoints: BANNER_DROP_POINTS + BANNER_SLIDE_POINTS * eased,
    alpha: faded <= 0 ? 1 : 1 - faded / FADE_SECONDS,
  };
}
