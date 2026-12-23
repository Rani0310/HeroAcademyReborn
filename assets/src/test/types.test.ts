import { test } from "node:test";
import { equal } from "node:assert/strict";

import { resolvePart, resolveTag, findAnim } from "../types.js";
import type { AnimRef, Part, Puppet, Tag } from "../types.js";

function part(replacements: Part["replacements"], def = "base"): Part {
  return {
    type: "Torso",
    bone: "BoneRobeTop",
    defaultAttachment: def,
    replacements,
  };
}

test("resolvePart: returns the first replacement whose category is active", () => {
  const p = part([
    { category: "armor", attachment: "plate" },
    { category: "trinket", attachment: "amulet" },
  ]);
  equal(resolvePart(p, new Set(["armor"])), "plate");
  equal(resolvePart(p, new Set(["trinket"])), "amulet");
  equal(resolvePart(p, new Set(["armor", "trinket"])), "plate"); // file order wins
});

test("resolvePart: falls back to defaultAttachment when nothing matches", () => {
  equal(
    resolvePart(part([{ category: "armor", attachment: "plate" }]), new Set()),
    "base",
  );
  equal(resolvePart(part([]), new Set(["armor"])), "base");
});

function tag(replacements: Tag["replacements"], attachment = "default"): Tag {
  return {
    time: 0,
    type: "OverrideAttachment",
    part: "MainHand",
    attachment,
    bone: "",
    filename: "",
    loop: false,
    replacements,
  };
}

test("resolveTag: first active replacement, else the tag's own attachment", () => {
  const t = tag([{ category: "weapon", attachment: "axe" }], "fist");
  equal(resolveTag(t, new Set(["weapon"])), "axe");
  equal(resolveTag(t, new Set(["armor"])), "fist");
  equal(resolveTag(tag([], "fist"), new Set()), "fist");
});

test("findAnim: returns the matching AnimRef, or null when absent", () => {
  const idle: AnimRef = { type: "Idle", name: "Civ/Dwarf/Idle01", tags: [] };
  const attack: AnimRef = {
    type: "Attack",
    name: "Civ/Dwarf/Attack01",
    tags: [],
  };
  const puppet = { anims: [idle, attack] } as Puppet;
  equal(findAnim(puppet, "Attack"), attack);
  equal(findAnim(puppet, "KnockedOut"), null);
});

test("findAnim: matches the type ignoring case, as the original's table does - the combo wisps' 'death'", () => {
  const death: AnimRef = {
    type: "death",
    name: "Civ/Shaolin/Effects/ComboWispDeath",
    tags: [],
  };
  equal(findAnim({ anims: [death] } as Puppet, "Death"), death);
});
