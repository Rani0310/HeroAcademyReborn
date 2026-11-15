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
  /** A label the game types out itself instead of showing a texture - see TextSpec. Absent on every ordinary attachment. */
  text?: TextSpec;
  /**
   * `puppetName`: a whole puppet drawn in this attachment's place instead
   * of a texture - the TF2 medic's and pyro's muzzle glows, the spy's
   * haze. Absent on every ordinary attachment.
   */
  puppetName?: string;
}

/** One of the puppets' `<fillColor>`/`<outline>`/gradient-entry colours, 0-255 per channel. */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * An attachment whose picture is a line of text rather than a file: the
 * `<text>` block in the Effects/*TextProgrammatic*.Puppet files, which is
 * how the original draws a localized victory/defeat banner rather than
 * shipping one image per language.
 */
export interface TextSpec {
  /** What to say, as a Localizable.strings key (`<key type="localized">`). */
  key: string;
  /**
   * The `<font>` tag. `config` means `name` and `size` are names of config
   * values rather than a font and a number - the shipped puppets all use
   * that form, and the extraction has no file defining those values, so it
   * is up to the caller what they resolve to (see client/puppet-loader.ts).
   */
  font: { config: boolean; name: string; size: string };
  /** Flat colour for the glyphs; `gradient` overrides it when present. */
  fill: Rgba;
  /** Top-to-bottom gradient down the glyphs, by `pos` (0 = top, 1 = bottom). Empty when the label is flat. */
  gradient: { color: Rgba; pos: number }[];
  /** Outline around the glyphs, or null for none. */
  outline: (Rgba & { width: number }) | null;
  /** Drop shadow under the glyphs, or null for none. `brightness` 0 is black. */
  shadow: {
    offsetX: number;
    offsetY: number;
    alpha: number;
    brightness: number;
    blur: number;
  } | null;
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
  /** A PlaySound tag's `loop` attribute: the sound repeats until its puppet goes away (only the win/lose themes set it). */
  loop: boolean;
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
  /**
   * `<ScaleX>`/`<ScaleY>`: the whole puppet's size, 1 when absent. The
   * original's pose composer multiplies every part's position and scale by
   * them (0x499ed6), so they scale the puppet about its own origin - the
   * wraith growing 0.85 -> 1.0 across its four tiers, the small crystal at
   * 0.6.
   */
  scaleX: number;
  scaleY: number;
  attachments: Map<string, Attachment>;
  /** file order == draw order */
  parts: Part[];
  anims: AnimRef[];
}

/**
 * `puppet`'s clip of animation type `type`. The type is matched ignoring
 * case, as the original's type table does (`_stricmp`, FUN_00404120): the
 * Shaolin combo wisps name their exit `death`, every other puppet `Death`.
 */
export function findAnim(puppet: Puppet, type: string): AnimRef | null {
  const wanted = type.toLowerCase();
  return puppet.anims.find((a) => a.type.toLowerCase() === wanted) ?? null;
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
