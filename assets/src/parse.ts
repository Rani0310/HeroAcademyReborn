import type {
  Attachment,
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

function childNumber(root: Element, tag: string, fallback: number): number {
  for (const el of childElements(root, tag)) {
    // An element's textContent is always a string, never null.
    const n = parseFloat(el.textContent!.trim());
    if (!Number.isNaN(n)) return n;
  }
  return fallback;
}

function parseReplacement(el: Element): Replacement {
  return {
    category: el.getAttribute("category") ?? "",
    attachment: el.getAttribute("attachment") ?? "",
  };
}

export function parsePuppet(root: Element): Puppet {
  const puppet: Puppet = {
    sizeX: childNumber(root, "SizeX", 100),
    sizeY: childNumber(root, "SizeY", 120),
    cornerOffsetX: childNumber(root, "CornerOffsetX", -50),
    cornerOffsetY: childNumber(root, "CornerOffsetY", 0),
    attachments: new Map<string, Attachment>(),
    parts: [],
    anims: [],
  };

  for (const el of elementsByTag(root, "Attachment")) {
    const a: Attachment = {
      name: el.getAttribute("name") ?? "",
      texturePath: el.getAttribute("textureName") ?? "",
      rotation: attr(el, "rotation", 0),
      tx: attr(el, "translationX", 0),
      ty: attr(el, "translationY", 0),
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
