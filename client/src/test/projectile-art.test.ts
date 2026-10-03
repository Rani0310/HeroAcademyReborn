import { test } from "node:test";
import { equal, notEqual } from "node:assert/strict";

import {
  flattenToImage,
  launchPuppetPath,
  upgradedProjectileKey,
} from "../projectile-art.js";
import type { AnimatedPuppet } from "../puppet-loader.js";

const image = (name: string) => ({ name }) as unknown as HTMLImageElement;

/** A puppet with these parts, and a loaded image for each named attachment. */
function puppet(
  parts: {
    defaultAttachment: string;
    replacements?: { category: string; attachment: string }[];
  }[],
  loaded: Record<string, HTMLImageElement>,
): AnimatedPuppet {
  return {
    parts: parts.map((p) => ({
      type: "Body",
      bone: "BoneRoot",
      replacements: [],
      ...p,
    })),
    images: new Map(
      Object.entries(loaded).map(([name, img]) => [name, { image: img }]),
    ),
  } as unknown as AnimatedPuppet;
}

// --- launchPuppetPath --------------------------------------------------

test("launchPuppetPath: a .Puppet launch art names an effect puppet, without the extension", () => {
  equal(
    launchPuppetPath("Civ/TF2/Effects/PyroImpact.Puppet"),
    "Civ/TF2/Effects/PyroImpact",
  );
});

test("launchPuppetPath: any other launch art is a plain sprite", () => {
  equal(launchPuppetPath("Effects/MuzzleFlash01.png"), null);
  equal(launchPuppetPath("Effects/Odd.Puppet.png"), null);
  equal(launchPuppetPath("Effects/Lower.puppet"), null);
});

// --- flattenToImage ----------------------------------------------------

test("flattenToImage: a projectile puppet flattens to its first part's default image", () => {
  const grenade = image("grenade");
  const p = puppet(
    [
      {
        defaultAttachment: "Grenade",
        replacements: [{ category: "weapon", attachment: "GrenadeUp" }],
      },
      { defaultAttachment: "Fuse" },
    ],
    { Grenade: grenade, GrenadeUp: image("upgraded"), Fuse: image("fuse") },
  );
  equal(flattenToImage(p), grenade);
});

test("flattenToImage: with a category, the part's matching replacement is used instead", () => {
  const upgraded = image("upgraded");
  const p = puppet(
    [
      {
        defaultAttachment: "Axe",
        replacements: [
          { category: "armor", attachment: "AxeArmor" },
          { category: "weapon", attachment: "AxeUp" },
        ],
      },
    ],
    { Axe: image("axe"), AxeArmor: image("armor"), AxeUp: upgraded },
  );
  equal(flattenToImage(p, "weapon"), upgraded);
});

test("flattenToImage: a category the part has no replacement for keeps the default", () => {
  const rocket = image("rocket");
  const p = puppet([{ defaultAttachment: "Rocket" }], { Rocket: rocket });
  equal(flattenToImage(p, "weapon"), rocket);
});

test("flattenToImage: null for a puppet with no parts, or whose image never loaded", () => {
  equal(flattenToImage(puppet([], {})), null);
  equal(flattenToImage(puppet([{ defaultAttachment: "Missing" }], {})), null);
});

// --- upgradedProjectileKey ---------------------------------------------

test("upgradedProjectileKey: the upgraded flattening gets its own cache key beside the plain one", () => {
  equal(
    upgradedProjectileKey("Civ/Dwarves/Grenade"),
    "Civ/Dwarves/Grenade::weapon",
  );
  notEqual(upgradedProjectileKey("Civ/Dwarves/Grenade"), "Civ/Dwarves/Grenade");
});
