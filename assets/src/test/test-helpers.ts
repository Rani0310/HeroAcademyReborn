// Test-only helper: parse.ts works on already-parsed DOM Elements (the
// client owns fetching + DOMParser), so tests need a way to turn an XML
// string into an Element. jsdom provides the parser; nothing here touches
// globals, so no --import setup file is needed. Excluded from coverage.

import { JSDOM } from "jsdom";

const parser = new new JSDOM().window.DOMParser();

/** Parses an XML string and returns its root element. */
export function xmlRoot(xml: string): Element {
  return parser.parseFromString(xml, "application/xml").documentElement;
}
