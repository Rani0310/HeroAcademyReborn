// Node-side XML reading for the sim. The client's data-loader.ts does the
// same job but is written against the browser DOM and `.js` import
// specifiers Node won't resolve to `.ts`; rather than couple the sim to
// client internals, this reimplements just the few readers the rules
// engine needs (unit stats, buffs, a puzzle's board block) on top of
// jsdom's DOMParser. Field lists mirror client/src/data-loader.ts.

import { JSDOM } from "jsdom";
import { readFile } from "node:fs/promises";

const parser = new new JSDOM().window.DOMParser();

export function parseXML(text: string): Document {
  return parser.parseFromString(text, "application/xml");
}

export async function readXML(path: string): Promise<Element> {
  const doc = parseXML(await readFile(path, "utf8"));
  const err = doc.querySelector("parsererror");
  if (err) throw new Error(`XML parse error in ${path}: ${err.textContent}`);
  return doc.documentElement;
}

/** Direct (non-recursive) children of `el` with the given tag name. */
export function kids(el: Element, tag: string): Element[] {
  return Array.from(el.children).filter((c) => c.tagName === tag);
}

export function kid(el: Element, tag: string): Element | null {
  return kids(el, tag)[0] ?? null;
}

export function childText(el: Element, tag: string): string | null {
  const c = kid(el, tag);
  return c ? (c.textContent ?? "").trim() : null;
}

export function childInt(el: Element, tag: string, fallback = 0): number {
  const t = childText(el, tag);
  return t === null || t === "" ? fallback : parseInt(t, 10);
}

export function childFloat(el: Element, tag: string, fallback = 0): number {
  const t = childText(el, tag);
  return t === null || t === "" ? fallback : parseFloat(t);
}

export function hasChild(el: Element, tag: string): boolean {
  return kid(el, tag) !== null;
}

export function attrInt(el: Element, name: string, fallback = 0): number {
  const v = el.getAttribute(name);
  return v === null || v === "" ? fallback : parseInt(v, 10);
}

export function attrFloat(el: Element, name: string, fallback = 0): number {
  const v = el.getAttribute(name);
  return v === null || v === "" ? fallback : parseFloat(v);
}

export function reqAttr(el: Element, name: string): string {
  const v = el.getAttribute(name);
  if (v === null)
    throw new Error(`<${el.tagName}> missing required attribute "${name}"`);
  return v;
}
