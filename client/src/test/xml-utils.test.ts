import { test, afterEach } from "node:test";
import { equal, deepEqual, ok, throws, rejects } from "node:assert/strict";

import {
  fetchXML,
  children,
  text,
  ownText,
  childText,
  childInt,
  childFloat,
  hasChild,
  attrInt,
  attrFloat,
  attrBool,
  attrsOf,
  requiredAttr,
  requiredChild,
} from "../xml-utils.js";
import { mockFetch, xmlDoc } from "./test-utils.js";

let restoreFetch: (() => void) | undefined;
afterEach(() => restoreFetch?.());

const SAMPLE = `<?xml version="1.0"?>
<entity name="witch" hp="20" speed="2.5">
  <Puppet>base/path
    <Upgrade>tier2/path</Upgrade>
  </Puppet>
  <stat key="power">7</stat>
  <ratio>0.25</ratio>
  <CanHeal/>
  <board><tile/></board>
</entity>`;

function root(): Element {
  return xmlDoc(SAMPLE).documentElement;
}

test("fetchXML: resolves a parsed XML Document on a 2xx response", async () => {
  restoreFetch = mockFetch({ "data/x.xml": "<root><a/></root>" });
  const doc = await fetchXML("data/x.xml");
  equal(doc.documentElement.tagName, "root");
});

test("fetchXML: rejects with url + status when the response is not ok", async () => {
  restoreFetch = mockFetch({ "data/missing.xml": { status: 404 } });
  await rejects(
    () => fetchXML("data/missing.xml"),
    /Failed to fetch data\/missing\.xml: 404 Not Found/,
  );
});

test("children: only direct children of the given tag, not nested ones", () => {
  const board = requiredChild(root(), "board");
  equal(children(root(), "tile").length, 0); // <tile> is under <board>, not root
  equal(children(board, "tile").length, 1);
});

test("ownText: element's own direct text, trimmed, excluding child elements", () => {
  equal(ownText(requiredChild(root(), "Puppet")), "base/path");
});

test("text: an element's trimmed textContent (descendants included)", () => {
  equal(text(requiredChild(root(), "stat")), "7");
  equal(text(requiredChild(root(), "ratio")), "0.25");
});

test("childText: trimmed text of a direct child, else the fallback", () => {
  equal(childText(root(), "stat"), "7");
  equal(childText(root(), "nope"), null);
  equal(childText(root(), "nope", "fallback"), "fallback");
});

test("childInt / childFloat: parse a child's text, or return the fallback when absent", () => {
  equal(childInt(root(), "stat"), 7);
  equal(childInt(root(), "nope"), 0);
  equal(childInt(root(), "nope", 3), 3);
  equal(childFloat(root(), "ratio"), 0.25);
  equal(childFloat(root(), "nope", 1.5), 1.5);
});

test("hasChild: whether a direct child with that tag exists", () => {
  equal(hasChild(root(), "CanHeal"), true);
  equal(hasChild(root(), "CannotHeal"), false);
});

test("attrInt / attrFloat: parse an attribute, or return the fallback when absent", () => {
  equal(attrInt(root(), "hp"), 20);
  equal(attrInt(root(), "nope"), 0);
  equal(attrInt(root(), "nope", 9), 9);
  equal(attrFloat(root(), "speed"), 2.5);
  equal(attrFloat(root(), "nope", 4.2), 4.2);
});

test("attrBool: true/TRUE/1 and false/FALSE/0 as the original reads them; anything else, or nothing, leaves the fallback", () => {
  const el = (value: string) => xmlDoc(`<o flag="${value}"/>`).documentElement;
  for (const value of ["true", "TRUE", "True", "1"]) {
    equal(attrBool(el(value), "flag", false), true, value);
  }
  for (const value of ["false", "FALSE", "0"]) {
    equal(attrBool(el(value), "flag", true), false, value);
  }
  equal(attrBool(el("yes"), "flag", true), true);
  equal(attrBool(el("yes"), "flag", false), false);
  equal(attrBool(root(), "flag", true), true);
});

test("attrsOf: every attribute as a plain string-valued object", () => {
  deepEqual(attrsOf(root()), { name: "witch", hp: "20", speed: "2.5" });
});

test("requiredAttr: returns the value, or throws naming the attribute", () => {
  equal(requiredAttr(root(), "name"), "witch");
  throws(
    () => requiredAttr(root(), "missing"),
    /missing required attribute "missing"/,
  );
});

test("requiredChild: returns the child, or throws naming the tag", () => {
  ok(requiredChild(root(), "board"));
  throws(
    () => requiredChild(root(), "missing"),
    /missing required child <missing>/,
  );
});
