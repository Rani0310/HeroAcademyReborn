// Small helpers for reading data out of the original game's XML files.
// The DOM's built-in XML APIs are verbose (querySelector chains, manual
// attribute lookups), so everything data-loader.ts needs is wrapped here
// once instead of repeated at every call site.

export async function fetchXML(url: string): Promise<Document> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${url}: ${response.status} ${response.statusText}`,
    );
  }
  const text = await response.text();
  return new DOMParser().parseFromString(text, "application/xml");
}

/** Direct (non-recursive) children of `el` with the given tag name. */
export function children(el: Element, tag: string): Element[] {
  return Array.from(el.querySelectorAll(`:scope > ${tag}`));
}

/**
 * An element's trimmed text content. Unlike {@link childText} this takes the
 * element itself, for when you already hold it. An element's `textContent`
 * is always a string (never `null`, which only happens for the document
 * node), so this never has to fall back.
 */
export function text(el: Element): string {
  return el.textContent!.trim();
}

/**
 * `el`'s own direct text, ignoring any child elements' text - unlike
 * `.textContent`, which recurses into descendants. Needed for elements
 * like database.xml's `<Puppet>`, which some entities (e.g. wraith) nest
 * per-upgrade-tier `<Upgrade>` children inside; `.textContent` there
 * concatenates the upgrade paths onto the base one.
 */
export function ownText(el: Element): string {
  let text = "";
  for (const node of Array.from(el.childNodes)) {
    // A text node's textContent is always a string, never null.
    if (node.nodeType === Node.TEXT_NODE) text += node.textContent;
  }
  return text.trim();
}

/** Text of a direct child element, or `fallback` if it's missing. */
export function childText(
  el: Element,
  tag: string,
  fallback: string | null = null,
): string | null {
  const child = el.querySelector(`:scope > ${tag}`);
  // An element's textContent is always a string, never null.
  return child ? child.textContent!.trim() : fallback;
}

export function childInt(el: Element, tag: string, fallback = 0): number {
  const text = childText(el, tag);
  return text === null ? fallback : parseInt(text, 10);
}

export function childFloat(el: Element, tag: string, fallback = 0): number {
  const text = childText(el, tag);
  return text === null ? fallback : parseFloat(text);
}

/** Whether `el` has a direct child with the given tag (for XML "flag" elements like `<CanHeal/>`). */
export function hasChild(el: Element, tag: string): boolean {
  return el.querySelector(`:scope > ${tag}`) !== null;
}

export function attrInt(el: Element, name: string, fallback = 0): number {
  const value = el.getAttribute(name);
  return value === null ? fallback : parseInt(value, 10);
}

export function attrFloat(el: Element, name: string, fallback = 0): number {
  const value = el.getAttribute(name);
  return value === null ? fallback : parseFloat(value);
}

/**
 * A true/false attribute, read the way the original's parser reads one
 * (FUN_0041d1c0): "true" in any case or "1" is true, "false" in any case
 * or "0" false, and anything else - or no attribute - leaves `fallback`.
 */
export function attrBool(
  el: Element,
  name: string,
  fallback: boolean,
): boolean {
  const value = el.getAttribute(name)?.toLowerCase();
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  return fallback;
}

/** All of an element's attributes as a plain object, e.g. `<a x="1" y="2"/>` -> `{x: "1", y: "2"}`. */
export function attrsOf(el: Element): Record<string, string> {
  return Object.fromEntries(
    Array.from(el.attributes).map((a) => [a.name, a.value]),
  );
}

/**
 * An attribute this element must have for the document to make sense
 * (e.g. every `<entity>` needs a `name`). Throws instead of silently
 * continuing with bad data if it's missing.
 */
export function requiredAttr(el: Element, name: string): string {
  const value = el.getAttribute(name);
  if (value === null)
    throw new Error(`<${el.tagName}> is missing required attribute "${name}"`);
  return value;
}

/**
 * A direct child element that must exist for the document to make sense
 * (e.g. every puzzle needs a `<board>`). Throws instead of silently
 * continuing with bad data if it's missing.
 */
export function requiredChild(el: Element, tag: string): Element {
  const child = el.querySelector(`:scope > ${tag}`);
  if (child === null)
    throw new Error(`<${el.tagName}> is missing required child <${tag}>`);
  return child;
}
