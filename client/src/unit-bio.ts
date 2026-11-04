// A piece's bio: the card of its name, class, help text and, for a unit, its
// stats, the original's TooltipLayer. Read out of the Steam binary and checked against
// the iOS one - see re/README.md "The unit bio". Kept free of any DOM/canvas
// dependency so the maths is testable on its own: render.ts draws it,
// game-controller.ts drives it, bootstrap.ts feeds it the pointer.

/** A second press this soon after the last one, on the same piece, opens its bio (iOS's touch began, 0x3b4ac). */
export const BIO_DOUBLE_TAP_SECONDS = 0.4;
/** ...and within this far of it (0x3b4e2). */
export const BIO_DOUBLE_TAP_POINTS = 15;
/** A press or the mouse counts as on the nearest piece within this far of it: FUN_00456590's distance squared of 1600. */
export const BIO_PICK_POINTS = 40;
/** A card sits this far above the screen's bottom, as a fraction of its height (`0.55`, 0x4af74c); so this far from the top. */
export const BIO_CENTRE_Y_FRACTION = 1 - 0.55;
/** Where a card flies in from: this far right of its piece, unless that's a `<VictoryUnit/>` (0x440d90). */
export const BIO_FLY_FROM_POINTS = 15;
/** What a press on the open card plays as it goes (0x4afa1e). Opening it is silent. */
export const BIO_CLOSE_SOUND = "sound/UI_Game_Question_Card_OUT.mp3";

/** The card's fly-in: CCMoveTo, CCScaleTo and CCFadeIn together, each inside a CCEaseOut of rate 2 (0x4af776-0x4af7e7). */
const OPEN_SECONDS = 0.15;
const OPEN_FROM_SCALE = 0.5;
/** Its way out: CCScaleTo(0.15, 0.9) alongside CCFadeOut(0.1), and it's gone once the longer has run (FUN_004af8f0). */
const CLOSE_SECONDS = 0.15;
const CLOSE_TO_SCALE = 0.9;
const CLOSE_FADE_SECONDS = 0.1;

/** Where the desktop's card hangs from its piece: this far to the right and below (0x4859e7). */
const HELD_OFFSET_POINTS = 15;

/** A stat next to its type's own value: raised shows green, lowered red (0x441738-0x441766, and the same for each row). */
export type BioTone = "plain" | "up" | "down";

export function bioTone(value: number, base: number): BioTone {
  return value > base ? "up" : value < base ? "down" : "plain";
}

/** What a card says about one piece, as it stands when the card opens: the builder (0x440e20) reads it once. */
export interface BioFacts {
  name: string;
  className: string;
  help: string;
  /** The localized "Physical" or "Magical", after the Power. */
  damageWord: string;
  magical: boolean;
  /** The localized "Range:". */
  rangeWord: string;
  hp: number;
  /** FUN_0044dbf0, over the type's own (`+0x134`). */
  maxHp: number;
  baseMaxHp: number;
  /** FUN_0044d140, over `+0x140`. */
  power: number;
  basePower: number;
  /** FUN_0044d5d0, as a whole percentage, over `+0x138`. */
  defense: number;
  baseDefense: number;
  /** FUN_0044d7c0, the same, over `+0x13c`. */
  resist: number;
  baseResist: number;
  /** FUN_0044dff0, over `+0x14c`. */
  maxRange: number;
  baseMaxRange: number;
  /** The larger of the type's `<BonusRange>` XMax and YMax (`+0x188`, `+0x190`), which the row counts on top. */
  bonusRange: number;
  /** FUN_0044de70, over `+0x144`. */
  moveRange: number;
  baseMoveRange: number;
}

/** A row's label: its text and tone. */
export interface BioValue {
  text: string;
  tone: BioTone;
}

/** One row of little squares: how many, and the label after them. */
export interface BioTiles {
  count: number;
  label: BioValue;
}

/**
 * A card's rows, laid out. Every `y` is in points down from the card's top:
 * the original counts up from the bottom as `H - y`, so these are its own
 * constants. The rows after the header each move up if one before is left
 * out, so a crystal's card is shorter than a hero's.
 */
export interface UnitBioContent {
  kind: "unit";
  name: string;
  className: string;
  help: string;
  /** "800/": the first half of the HP, right-aligned up to the second. */
  hp: string;
  /** The HP's second half, in its own label so it can take a tone alone. */
  maxHp: BioValue;
  /** How full the bar is, 0-1. */
  fill: number;
  /** The Power row, for a unit that has an attack. */
  attack: { y: number; value: BioValue; magical: boolean } | null;
  defenseY: number;
  defense: BioValue;
  resist: BioValue;
  /** The range rows, for a unit that can attack at range or move at all. */
  ranges: {
    y: number;
    word: string;
    attack: BioTiles;
    move: BioTiles;
  } | null;
  /** The wide rule, and the top of the help text's box under it. */
  footerY: number;
}

/**
 * An item's card: its header and its help, and nothing between. The builder
 * leaves any non-unit type's card (type `+8`, 0x441300) at the header's rule,
 * for its own help label (0x442f6f-0x443161).
 */
export interface ItemBioContent {
  kind: "item";
  name: string;
  className: string;
  help: string;
}

/** What any card says. */
export type BioContent = UnitBioContent | ItemBioContent;

/** Where the rows fall (0x4418c5, 0x441c34, 0x44233e, 0x4423ae, 0x442c73). */
const FIRST_ROW_Y = 87;
const ROW_POINTS = 20;
const RANGE_GAP_POINTS = 10;

/** Lays a card out from what it says - the builder's choices, 0x4418d6-0x442c7d. */
export function unitBioContent(facts: BioFacts): UnitBioContent {
  // A row's only there for a unit that has the stat at all, by both its
  // current value and its type's (0x4418e1-0x441901, 0x442378-0x44239d).
  const hasAttack =
    (facts.power > 0 || facts.basePower > 0) && facts.maxRange > 0;
  const defenseY = hasAttack ? FIRST_ROW_Y + ROW_POINTS : FIRST_ROW_Y;
  const attackCount = facts.maxRange + facts.bonusRange;
  const hasRanges =
    (attackCount > 0 && facts.baseMaxRange > 0) ||
    (facts.moveRange > 0 && facts.baseMoveRange > 0);
  const afterDefense = defenseY + ROW_POINTS;
  const rangesY = afterDefense + RANGE_GAP_POINTS;
  return {
    kind: "unit",
    name: facts.name,
    className: facts.className,
    help: facts.help,
    hp: `${facts.hp}/`,
    maxHp: {
      text: String(facts.maxHp),
      tone: bioTone(facts.maxHp, facts.baseMaxHp),
    },
    fill: facts.maxHp > 0 ? facts.hp / facts.maxHp : 0,
    attack: hasAttack
      ? {
          y: FIRST_ROW_Y,
          value: {
            text: `${facts.power} ${facts.damageWord}`,
            tone: bioTone(facts.power, facts.basePower),
          },
          magical: facts.magical,
        }
      : null,
    defenseY,
    defense: {
      text: `${facts.defense}%`,
      tone: bioTone(facts.defense, facts.baseDefense),
    },
    resist: {
      text: `${facts.resist}%`,
      tone: bioTone(facts.resist, facts.baseResist),
    },
    ranges: hasRanges
      ? {
          y: rangesY,
          word: facts.rangeWord,
          attack: {
            count: attackCount,
            label: {
              text: String(attackCount),
              tone: bioTone(facts.maxRange, facts.baseMaxRange),
            },
          },
          move: {
            count: facts.moveRange,
            label: {
              text: String(facts.moveRange),
              tone: bioTone(facts.moveRange, facts.baseMoveRange),
            },
          },
        }
      : null,
    footerY: hasRanges ? rangesY + ROW_POINTS : afterDefense,
  };
}

/**
 * Breaks `text` into lines no wider than `maxWidth` by `widthOf`, at spaces
 * and at its own line breaks. A single word wider than that keeps its line
 * rather than being cut.
 */
export function wrapBioText(
  text: string,
  widthOf: (line: string) => number,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(" ")) {
      const longer = line === "" ? word : `${line} ${word}`;
      if (line !== "" && widthOf(longer) > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = longer;
      }
    }
    lines.push(line);
  }
  return lines;
}

/**
 * A label's font size, by the iOS build's fit (`fontSizeForRect:fontName:
 * desiredSize:minSize:outHeight:autoScale:`, 0x2b9bec, asked at 0x230986):
 * down from `largest` a pixel at a time, to `smallest`, until the text,
 * word-wrapped to the box's width, is no taller than the box. `box` should
 * already be less its label's drop shadow (bioLabelBox). A word wider than the
 * box wraps by the letter, so it counts for as many lines as it would fill.
 * UIKit's measure of a line (`sizeWithFont:constrainedToSize:lineBreakMode:`,
 * 0x2b9c9c) isn't in the binary: rounding its font's ascent and descent up
 * separately is what gives the size the user's screenshots of the original
 * show, 49 for a 52 in a 52-tall box.
 */
export function fitBioFontSize(
  text: string,
  largest: number,
  smallest: number,
  box: { w: number; h: number },
  measureAt: (size: number) => {
    widthOf: (line: string) => number;
    ascent: number;
    descent: number;
  },
): number {
  for (let size = largest; size > smallest; size--) {
    const { widthOf, ascent, descent } = measureAt(size);
    const lines = wrapBioText(text, widthOf, box.w).reduce(
      (count, line) => count + Math.max(1, Math.ceil(widthOf(line) / box.w)),
      0,
    );
    if (lines * (Math.ceil(ascent) + Math.ceil(descent)) <= box.h) return size;
  }
  return smallest;
}

/** The box a label's text is fitted to: its own, each way less its drop shadow's offset (0x23089a-0x2308e8), all in the same units. */
export function bioLabelBox(
  w: number,
  h: number,
  shadow: { x: number; y: number },
): { w: number; h: number } {
  return { w: w - Math.abs(shadow.x), h: h - Math.abs(shadow.y) };
}

/** A point on the canvas. */
export interface BioPoint {
  x: number;
  y: number;
}

/** How a card is moving. `held` is the desktop's card: there at once, no fly-in. */
export interface BioMotion {
  held: boolean;
  /** Where the card's centre starts, and ends up. */
  from: BioPoint;
  to: BioPoint;
  /** On the board's animation clock: the original's actions run on the scheduler the knockout slow motion slows. */
  startMs: number;
  /** When it was told to go, or null while it's staying. */
  closeMs: number | null;
  /** How big it was then. */
  closeFromScale: number;
}

/** A card's look at a moment. */
export interface BioPose {
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

/** A card's look at `nowMs`, or null once it's gone. Fading one applies to all of its contents: this build's CCSprite::setOpacity passes down to its children (0x100485c0). */
export function bioPose(motion: BioMotion, nowMs: number): BioPose | null {
  const closing =
    motion.closeMs === null ? null : (nowMs - motion.closeMs) / 1000;
  const faded = closing === null ? 1 : 1 - closing / CLOSE_FADE_SECONDS;
  if (motion.held) {
    if (faded <= 0) return null;
    return { ...motion.to, scale: 1, opacity: faded };
  }
  if (closing !== null && closing >= CLOSE_SECONDS) return null;
  const linear = Math.min(1, (nowMs - motion.startMs) / 1000 / OPEN_SECONDS);
  const eased = Math.sqrt(linear);
  const x = motion.from.x + (motion.to.x - motion.from.x) * eased;
  const y = motion.from.y + (motion.to.y - motion.from.y) * eased;
  if (closing === null) {
    return {
      x,
      y,
      scale: OPEN_FROM_SCALE + (1 - OPEN_FROM_SCALE) * eased,
      opacity: eased,
    };
  }
  return {
    x,
    y,
    scale:
      motion.closeFromScale +
      ((CLOSE_TO_SCALE - motion.closeFromScale) * closing) / CLOSE_SECONDS,
    opacity: Math.max(0, faded),
  };
}

/**
 * Where the desktop's card sits, as its top-left corner, in canvas pixels
 * (y down): hanging down and to the right of its piece, and pulled back on
 * screen at the right edge and the bottom (FUN_00485890, 0x485a38-0x485ab8).
 * Off to the right alone, it's pushed in flush with that edge; off both, it
 * goes to the piece's left instead. Off the bottom, it rests on it.
 */
export function heldBioTopLeft(
  piece: BioPoint,
  card: { w: number; h: number },
  screen: { w: number; h: number },
  pxPerPoint: number,
): BioPoint {
  const offset = HELD_OFFSET_POINTS * pxPerPoint;
  const overRight = screen.w - piece.x < offset + card.w;
  const overBottom = card.h + offset > screen.h - piece.y;
  const y = overBottom ? screen.h - card.h : piece.y + offset;
  if (!overRight) return { x: piece.x + offset, y };
  return {
    x: overBottom ? piece.x - card.w - offset : screen.w - card.w,
    y,
  };
}
