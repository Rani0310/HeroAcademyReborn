import type {
  Attachment,
  Rgba,
  TextSpec,
  BitmapFont,
  BitmapGlyph,
  AnimRef,
  Clip,
  Key,
  Part,
  Puppet,
  Replacement,
  Tag,
} from "./types.js";

// Ported from PuppetFormat.java's loadPuppet/loadClip. Takes an
// already-parsed XML root element rather than fetching+parsing itself -
// client/xml-utils.ts owns fetching and DOMParser, this package only
// knows the .Puppet/.PuppetAnim schema.

function childElements(parent: Element, tag: string): Element[] {
  const out: Element[] = [];
  for (const node of Array.from(parent.children)) {
    if (node.tagName === tag) out.push(node);
  }
  return out;
}

function elementsByTag(root: Element, tag: string): Element[] {
  return Array.from(root.getElementsByTagName(tag));
}

function attr(el: Element, name: string, fallback: number): number {
  const v = el.getAttribute(name);
  if (v === null || v === "") return fallback;
  const n = parseFloat(v);
  return Number.isNaN(n) ? fallback : n;
}

/**
 * A boolean attribute the way the original's XML reader takes one
 * (0x41d1c0): "true" in any case, or "1". Anything else - absent, "false",
 * "0", or unreadable - is false.
 */
function boolAttr(el: Element, name: string): boolean {
  const v = el.getAttribute(name);
  return v !== null && (v.toLowerCase() === "true" || v === "1");
}

function childNumber(root: Element, tag: string, fallback: number): number {
  for (const el of childElements(root, tag)) {
    // An element's textContent is always a string, never null.
    const n = parseFloat(el.textContent!.trim());
    if (!Number.isNaN(n)) return n;
  }
  return fallback;
}

/** One `<fillColor>`/`<outline>`/`<entry>` colour. Missing channels default to opaque white, the way the shipped puppets' own `<fillColor>` is written. */
function parseRgba(el: Element): Rgba {
  return {
    r: attr(el, "r", 255),
    g: attr(el, "g", 255),
    b: attr(el, "b", 255),
    a: attr(el, "a", 255),
  };
}

/**
 * An attachment's `<text>` block - see TextSpec. Only the pieces the
 * shipped puppets actually use are read; anything else in there is left
 * alone rather than guessed at.
 */
function parseText(el: Element): TextSpec {
  const font = childElements(el, "font")[0];
  const fill = childElements(el, "fillColor")[0];
  const outline = childElements(el, "outline")[0];
  const shadow = childElements(el, "dropShadow")[0];
  const gradient = childElements(el, "fillGradient")[0];
  return {
    key: childElements(el, "key")[0]?.textContent?.trim() ?? "",
    font: {
      config: font?.getAttribute("type") === "config",
      name: font?.getAttribute("name") ?? "",
      size: font?.getAttribute("size") ?? "",
    },
    fill: fill ? parseRgba(fill) : { r: 255, g: 255, b: 255, a: 255 },
    gradient: gradient
      ? childElements(gradient, "entry").map((entry) => ({
          color: parseRgba(entry),
          pos: attr(entry, "pos", 0),
        }))
      : [],
    outline: outline
      ? { ...parseRgba(outline), width: attr(outline, "width", 0) }
      : null,
    shadow: shadow
      ? {
          offsetX: attr(shadow, "offsetX", 0),
          offsetY: attr(shadow, "offsetY", 0),
          alpha: attr(shadow, "alpha", 1),
          brightness: attr(shadow, "brightness", 0),
          blur: attr(shadow, "blur", 0),
        }
      : null,
  };
}

function parseReplacement(el: Element): Replacement {
  return {
    category: el.getAttribute("category") ?? "",
    attachment: el.getAttribute("attachment") ?? "",
  };
}

export function parsePuppet(root: Element): Puppet {
  const puppet: Puppet = {
    // A puppet that leaves these out gets 0 for all four, as the original's
    // puppet constructor sets them (0x49328e-0x4932ab).
    sizeX: childNumber(root, "SizeX", 0),
    sizeY: childNumber(root, "SizeY", 0),
    cornerOffsetX: childNumber(root, "CornerOffsetX", 0),
    cornerOffsetY: childNumber(root, "CornerOffsetY", 0),
    scaleX: childNumber(root, "ScaleX", 1),
    scaleY: childNumber(root, "ScaleY", 1),
    attachments: new Map<string, Attachment>(),
    parts: [],
    anims: [],
  };

  for (const el of elementsByTag(root, "Attachment")) {
    const text = childElements(el, "text")[0];
    const puppetName = el.getAttribute("puppetName");
    const a: Attachment = {
      name: el.getAttribute("name") ?? "",
      texturePath: el.getAttribute("textureName") ?? "",
      rotation: attr(el, "rotation", 0),
      tx: attr(el, "translationX", 0),
      ty: attr(el, "translationY", 0),
      ...(text ? { text: parseText(text) } : {}),
      ...(puppetName ? { puppetName } : {}),
    };
    puppet.attachments.set(a.name, a);
  }

  // Direct children only, so document order is preserved as draw order.
  for (const el of childElements(root, "Part")) {
    const part: Part = {
      type: el.getAttribute("type") ?? "",
      bone: el.getAttribute("bone") ?? "",
      defaultAttachment: el.getAttribute("defaultAttachment") ?? "",
      replacements: childElements(el, "Replacement").map(parseReplacement),
    };
    puppet.parts.push(part);
  }

  for (const el of childElements(root, "Anim")) {
    const tags: Tag[] = childElements(el, "Tag").map((t) => ({
      time: attr(t, "Time", 0),
      type: t.getAttribute("Type") ?? "",
      part: t.getAttribute("Part") ?? "",
      attachment: t.getAttribute("Attachment") ?? "",
      bone: t.getAttribute("Bone") ?? "",
      filename: t.getAttribute("Filename") ?? "",
      loop: boolAttr(t, "loop"),
      replacements: childElements(t, "Replacement").map(parseReplacement),
    }));
    tags.sort((x, y) => x.time - y.time);

    puppet.anims.push({
      type: el.getAttribute("type") ?? "",
      name: el.getAttribute("name") ?? "",
      tags,
    });
  }

  return puppet;
}

export function parseClip(root: Element): Clip {
  const clip: Clip = {
    name: root.getAttribute("name") ?? "",
    tracks: new Map<string, Key[]>(),
    duration: 0,
  };

  for (const node of childElements(root, "node")) {
    const bone = node.getAttribute("name") ?? "";
    const keys: Key[] = childElements(node, "frame").map((f) => ({
      time: attr(f, "time", 0),
      rot: attr(f, "rotation", 0),
      tx: attr(f, "translationX", 0),
      ty: attr(f, "translationY", 0),
      sx: attr(f, "scaleX", 1),
      sy: attr(f, "scaleY", 1),
      alpha: attr(f, "alpha", 256),
    }));
    keys.sort((a, b) => a.time - b.time);

    if (keys.length > 0) {
      clip.tracks.set(bone, keys);
      clip.duration = Math.max(clip.duration, keys[keys.length - 1].time);
    }
  }

  return clip;
}

/**
 * Reads one `key=value` pair out of a .fnt line. Values are bare numbers or
 * double-quoted strings (`face="BlambotFXProHeavyBB"`, `letter="{"`), so a
 * naive split on whitespace/`=` would break on quoted values - this scans
 * for the key at a word boundary instead.
 */
function fntValue(line: string, key: string): string | null {
  const m = new RegExp(`(?:^|\\s)${key}=("[^"]*"|\\S+)`).exec(line);
  if (!m) return null;
  return m[1].startsWith('"') ? m[1].slice(1, -1) : m[1];
}

function fntNumber(line: string, key: string, fallback = 0): number {
  const raw = fntValue(line, key);
  if (raw === null) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Parses an AngelCode BMFont `.fnt` file (the text flavour - the only one
 * shipped here) into a `BitmapFont`. Takes the file's text rather than
 * fetching it, same split as parsePuppet: this package knows the format,
 * the client owns fetching.
 */
export function parseBitmapFont(text: string): BitmapFont {
  const glyphs = new Map<number, BitmapGlyph>();
  const kernings = new Map<string, number>();
  let lineHeight = 0;
  let base = 0;
  let pageFile = "";

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("common ")) {
      lineHeight = fntNumber(line, "lineHeight");
      base = fntNumber(line, "base");
    } else if (line.startsWith("page ")) {
      pageFile = fntValue(line, "file") ?? "";
    } else if (line.startsWith("char ")) {
      glyphs.set(fntNumber(line, "id", -1), {
        x: fntNumber(line, "x"),
        y: fntNumber(line, "y"),
        width: fntNumber(line, "width"),
        height: fntNumber(line, "height"),
        xoffset: fntNumber(line, "xoffset"),
        yoffset: fntNumber(line, "yoffset"),
        xadvance: fntNumber(line, "xadvance"),
      });
    } else if (line.startsWith("kerning ")) {
      const first = fntNumber(line, "first", -1);
      const second = fntNumber(line, "second", -1);
      kernings.set(`${first},${second}`, fntNumber(line, "amount"));
    }
  }
  return { lineHeight, base, pageFile, glyphs, kernings };
}

/**
 * Total advance width of `text` in this font, in font pixels (before any
 * draw-time scale) - what a caller needs to centre a label horizontally.
 * Characters the font has no glyph for contribute nothing, same as
 * `drawBitmapText` skipping them.
 */
export function measureBitmapText(font: BitmapFont, text: string): number {
  let width = 0;
  let prev = -1;
  for (const ch of text) {
    // for..of yields whole code points, so this is never undefined.
    const code = ch.codePointAt(0) as number;
    const glyph = font.glyphs.get(code);
    if (glyph) {
      width += glyph.xadvance + (font.kernings.get(`${prev},${code}`) ?? 0);
    }
    prev = code;
  }
  return width;
}
