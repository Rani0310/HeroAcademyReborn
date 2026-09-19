// Data model for the .Puppet / .PuppetAnim XML formats, ported from
// puppetLogic/PuppetFormat.java (see re/README.md for how that format was
// reverse-engineered). .Puppet is a character definition: attachments
// (sprites), parts (slots bound to bones), and a table of named animation
// states. .PuppetAnim is one clip: per-bone keyframe tracks of
// (rotation, translation, scale).

export interface Attachment {
  name: string;
  texturePath: string;
  rotation: number;
  tx: number;
  ty: number;
}

export interface Replacement {
  /** "armor" | "weapon" | "trinket" */
  category: string;
  attachment: string;
}

export interface Part {
  /** Torso, Head, MainHand... */
  type: string;
  /** BoneRobeTop, BoneHead... */
  bone: string;
  defaultAttachment: string;
  replacements: Replacement[];
}

/** Attachment to show for `part` given the set of active upgrade categories. */
export function resolvePart(
  part: Part,
  activeCategories: ReadonlySet<string>,
): string {
  for (const r of part.replacements) {
    if (activeCategories.has(r.category)) return r.attachment;
  }
  return part.defaultAttachment;
}

export interface Tag {
  time: number;
  /** OverrideAttachment | PlaySound | Attack | SpawnEffectGroup */
  type: string;
  part: string;
  attachment: string;
  bone: string;
  filename: string;
  replacements: Replacement[];
}

export function resolveTag(
  tag: Tag,
  activeCategories: ReadonlySet<string>,
): string {
  for (const r of tag.replacements) {
    if (activeCategories.has(r.category)) return r.attachment;
  }
  return tag.attachment;
}

export interface AnimRef {
  /** Idle, Attack, KnockedOut... */
  type: string;
  /** Civ/Dwarf/Annihilator/Idle01 - an asset-root-relative path, no extension */
  name: string;
  tags: Tag[];
}

export interface Puppet {
  sizeX: number;
  sizeY: number;
  cornerOffsetX: number;
  cornerOffsetY: number;
  attachments: Map<string, Attachment>;
  /** file order == draw order */
  parts: Part[];
  anims: AnimRef[];
}

export function findAnim(puppet: Puppet, type: string): AnimRef | null {
  return puppet.anims.find((a) => a.type === type) ?? null;
}

/** One keyframe of one bone. Values are as authored: +Y up, degrees, CCW. */
export interface Key {
  time: number;
  rot: number;
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  /**
   * Per-bone opacity, as authored: 0..256 (256 = fully opaque, the
   * default when the `alpha` attribute is absent). Effects like the
   * premium-square ring use alpha-0 keyframes to hide parts and an
   * alpha ramp to pulse the ring - see client/render.ts's #drawPuppet.
   * `tintRed/Green/Blue` in the same frames aren't modeled.
   */
  alpha: number;
}

export interface Clip {
  name: string;
  tracks: Map<string, Key[]>;
  duration: number;
}

/** One glyph in a bitmap font's page texture - a `char` line of a .fnt file. */
export interface BitmapGlyph {
  /** Source rect in the page texture. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Offset from the pen position to the top-left of that rect. */
  xoffset: number;
  yoffset: number;
  /** How far the pen advances after drawing this glyph. */
  xadvance: number;
}

/**
 * An AngelCode BMFont (`.fnt`) - the format cocos2d's CCLabelBMFont reads,
 * which is what the original draws its floating damage/heal numbers with
 * (`damageflyout.fnt`, `healingflyout.fnt`, `scoreflyout.fnt`, ...). Only
 * the single-page case is modeled; every font shipped with the game has
 * `pages=1`.
 */
export interface BitmapFont {
  /** `common lineHeight` - the baseline-to-baseline distance, in font pixels. */
  lineHeight: number;
  /** `common base` - distance from the top of a line down to the baseline. */
  base: number;
  /** The page texture's filename, relative to the .fnt's own directory. */
  pageFile: string;
  glyphs: Map<number, BitmapGlyph>;
  /** Extra advance for a specific pair, keyed "first,second" - real fonts here use up to 500 of these. */
  kernings: Map<string, number>;
}
