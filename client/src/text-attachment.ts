// Draws a puppet's `<text>` attachment - see @heroacademy/assets' TextSpec.
//
// The original ships two banners for each ending: a pre-rendered English
// texture, and a puppet that types the line out itself from a
// Localizable.strings key (Effects/VictoryTextProgrammaticChallenge and
// friends). The typed one is the real thing - it is what a non-English
// build shows, and it is the only place the *challenge* wording ("Victory!"
// rather than a live game's "You are victorious") exists at all. So this
// renders the label into a canvas that the puppet pipeline then treats as
// any other attachment picture: centred on its bone, scaled and animated by
// the same clip.
import type { TextSpec } from "@heroacademy/assets";

/**
 * How many canvas pixels one point of the spec's font size is drawn at.
 * The textures in these same effect puppets are the -hd set, 2 pixels per
 * design pixel, so the lettering is rasterized at 2x to match them - see
 * render.ts's GAME_OVER_EFFECT_SCALE, which halves the pair back down
 * together.
 */
const PIXELS_PER_POINT = 2;

/**
 * The font a `type="config"` `<font>` resolves to. The config values those
 * tags name (victoryEffectFont / victoryEffectFontSize) are not in the
 * extraction - not in settings.xml, not in Game.cfg - but the line above
 * them in the puppet files is the artists' own commented-out literal
 * version of the same tag:
 *
 *     <!--font name="BlambotFXProHeavyLowerCapsBB" size="75"/-->
 *
 * which is the menu font this project already loads, at the size the
 * banner was authored with. The page has to declare that family under that
 * name for this to pick it up (see challenge.html).
 */
const CONFIG_FONT = { name: "BlambotFXProHeavyLowerCapsBB", size: 75 };

/**
 * Line spacing as a multiple of the font size, for the keys that are two
 * lines ("You have been\ndefeated"). Picked visually rather than taken
 * from the data, which says nothing about it: this is an all-caps display
 * face whose glyphs fill much less than their em box, so a full em of
 * leading leaves the two lines looking unrelated.
 */
const LINE_HEIGHT = 0.9;

function rgba({
  r,
  g,
  b,
  a,
}: {
  r: number;
  g: number;
  b: number;
  a: number;
}): string {
  return `rgba(${r}, ${g}, ${b}, ${a / 255})`;
}

/**
 * Renders `text` per `spec` into a canvas sized to fit it, or null if the
 * page has no 2D context to draw with. `text` is the already-looked-up
 * localized line, not the key - this module does no string lookup.
 */
export function renderTextAttachment(
  spec: TextSpec,
  text: string,
): HTMLCanvasElement | null {
  const size =
    (spec.font.config ? CONFIG_FONT.size : Number(spec.font.size) || 0) *
    PIXELS_PER_POINT;
  const family = spec.font.config ? CONFIG_FONT.name : spec.font.name;
  if (size <= 0 || text === "") return null;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const font = `${size}px "${family}", sans-serif`;
  ctx.font = font;
  const lines = text.split("\n");
  const lineHeight = size * LINE_HEIGHT;
  const width = Math.max(...lines.map((l) => ctx.measureText(l).width));

  // Room for everything drawn outside the glyphs themselves, so nothing is
  // clipped by the canvas edge: the outline spreads `width` each way, and
  // the shadow reaches its blur plus its offset.
  const outline = spec.outline ? spec.outline.width * PIXELS_PER_POINT : 0;
  const shadow = spec.shadow
    ? spec.shadow.blur * PIXELS_PER_POINT +
      Math.max(Math.abs(spec.shadow.offsetX), Math.abs(spec.shadow.offsetY)) *
        PIXELS_PER_POINT
    : 0;
  const pad = Math.ceil(outline + shadow);
  canvas.width = Math.ceil(width) + pad * 2;
  canvas.height = Math.ceil(lineHeight * lines.length) + pad * 2;

  // Sizing the canvas above resets the context's state, so everything it
  // was told before that has to be said again.
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Top-to-bottom down the whole block of text, which is what the puppets'
  // `pos` entries are relative to.
  let fill: string | CanvasGradient = rgba(spec.fill);
  if (spec.gradient.length > 0) {
    const gradient = ctx.createLinearGradient(0, pad, 0, canvas.height - pad);
    for (const entry of spec.gradient) {
      gradient.addColorStop(
        Math.min(1, Math.max(0, entry.pos)),
        rgba(entry.color),
      );
    }
    fill = gradient;
  }

  const centerX = canvas.width / 2;
  lines.forEach((line, i) => {
    const y = pad + lineHeight * (i + 0.5);
    if (spec.outline && spec.outline.width > 0) {
      // A stroke straddles the glyph edge, so the visible outline is half
      // the line width - doubled here to get the width the file asks for.
      // Drawn under the fill, and carrying the shadow, so the shadow falls
      // from the outline's edge rather than from inside it.
      ctx.save();
      if (spec.shadow) {
        ctx.shadowColor = `rgba(${spec.shadow.brightness}, ${spec.shadow.brightness}, ${spec.shadow.brightness}, ${spec.shadow.alpha})`;
        ctx.shadowBlur = spec.shadow.blur * PIXELS_PER_POINT;
        ctx.shadowOffsetX = spec.shadow.offsetX * PIXELS_PER_POINT;
        ctx.shadowOffsetY = spec.shadow.offsetY * PIXELS_PER_POINT;
      }
      ctx.lineJoin = "round";
      ctx.lineWidth = outline * 2;
      ctx.strokeStyle = rgba(spec.outline);
      ctx.strokeText(line, centerX, y);
      ctx.restore();
    }
    ctx.fillStyle = fill;
    ctx.fillText(line, centerX, y);
  });

  return canvas;
}
