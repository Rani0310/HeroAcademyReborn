// @ts-check
// Small helpers for reading data out of the original game's XML files.
// The DOM's built-in XML APIs are verbose (querySelector chains, manual
// attribute lookups), so everything data-loader.js needs is wrapped here
// once instead of repeated at every call site.

/** @param {string} url @returns {Promise<Document>} */
export async function fetchXML(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  return new DOMParser().parseFromString(text, "application/xml");
}

/**
 * Direct (non-recursive) children of `el` with the given tag name.
 * @param {Element} el @param {string} tag @returns {Element[]}
 */
export function children(el, tag) {
  return Array.from(el.querySelectorAll(`:scope > ${tag}`));
}

/**
 * Text of a direct child element, or `fallback` if it's missing.
 * @param {Element} el @param {string} tag @param {string | null} [fallback]
 * @returns {string | null}
 */
export function childText(el, tag, fallback = null) {
  const child = el.querySelector(`:scope > ${tag}`);
  return child ? child.textContent.trim() : fallback;
}

/** @param {Element} el @param {string} tag @param {number} [fallback] @returns {number} */
export function childInt(el, tag, fallback = 0) {
  const text = childText(el, tag);
  return text === null ? fallback : parseInt(text, 10);
}

/** @param {Element} el @param {string} tag @param {number} [fallback] @returns {number} */
export function childFloat(el, tag, fallback = 0) {
  const text = childText(el, tag);
  return text === null ? fallback : parseFloat(text);
}

/**
 * Whether `el` has a direct child with the given tag (for XML "flag"
 * elements like `<CanHeal/>`).
 * @param {Element} el @param {string} tag @returns {boolean}
 */
export function hasChild(el, tag) {
  return el.querySelector(`:scope > ${tag}`) !== null;
}

/** @param {Element} el @param {string} name @param {number} [fallback] @returns {number} */
export function attrInt(el, name, fallback = 0) {
  const value = el.getAttribute(name);
  return value === null ? fallback : parseInt(value, 10);
}

/** @param {Element} el @param {string} name @param {number} [fallback] @returns {number} */
export function attrFloat(el, name, fallback = 0) {
  const value = el.getAttribute(name);
  return value === null ? fallback : parseFloat(value);
}

/**
 * All of an element's attributes as a plain object, e.g.
 * `<a x="1" y="2"/>` -> `{x: "1", y: "2"}`.
 * @param {Element} el @returns {Object<string, string>}
 */
export function attrsOf(el) {
  return Object.fromEntries(Array.from(el.attributes).map((a) => [a.name, a.value]));
}

/**
 * An attribute this element must have for the document to make sense
 * (e.g. every `<entity>` needs a `name`). Throws instead of silently
 * continuing with bad data if it's missing.
 * @param {Element} el @param {string} name @returns {string}
 */
export function requiredAttr(el, name) {
  const value = el.getAttribute(name);
  if (value === null) throw new Error(`<${el.tagName}> is missing required attribute "${name}"`);
  return value;
}

/**
 * A direct child element that must exist for the document to make
 * sense (e.g. every puzzle needs a `<board>`). Throws instead of
 * silently continuing with bad data if it's missing.
 * @param {Element} el @param {string} tag @returns {Element}
 */
export function requiredChild(el, tag) {
  const child = el.querySelector(`:scope > ${tag}`);
  if (child === null) throw new Error(`<${el.tagName}> is missing required child <${tag}>`);
  return child;
}
