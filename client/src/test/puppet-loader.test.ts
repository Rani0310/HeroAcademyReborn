import type { Clip, Tag } from "@heroacademy/assets";
import { test, afterEach, mock } from "node:test";
import { equal, deepEqual, ok, rejects } from "node:assert/strict";

import {
  loadTexture,
  loadTextureManifest,
  loadAnimatedPuppet,
  loadEffect,
  loadBitmapFont,
  poseAt,
  bonePointAt,
  cornerPoint,
  artOffset,
  boxCorner,
  reviveSplashPoint,
  auraOffset,
  crossedTags,
  clipDuration,
  tagsByClip,
  crossedSoundTags,
  type AnimatedPuppet,
  type ClipCache,
  helperIconOffset,
} from "../puppet-loader.js";
import { attachmentTransformOps, measureBitmapText } from "@heroacademy/assets";
import { mockFetch, mockImages } from "./test-utils.js";

let restoreFetch: (() => void) | undefined;
let restoreImg: (() => void) | undefined;
afterEach(() => {
  restoreFetch?.();
  restoreImg?.();
  restoreFetch = restoreImg = undefined;
  mock.restoreAll();
});

// --- poseAt / clipDuration / activeOverrides (hand-built puppet) ----------

const k = (o: Partial<Record<string, number>> = {}) => ({
  time: 0,
  rot: 0,
  tx: 0,
  ty: 0,
  sx: 1,
  sy: 1,
  alpha: 256,
  ...o,
});

function clip(
  tracks: Record<string, ReturnType<typeof k>[]>,
  duration = 1,
): Clip {
  return { name: "c", tracks: new Map(Object.entries(tracks)), duration };
}

const image = (w = 10, h = 20) =>
  ({ naturalWidth: w, naturalHeight: h }) as HTMLImageElement;
const att = () => ({
  name: "a",
  texturePath: "a.png",
  rotation: 0,
  tx: 0,
  ty: 0,
});
const overrideTag = (part: string, attachment: string, time: number): Tag => ({
  time,
  type: "OverrideAttachment",
  part,
  attachment,
  bone: "",
  filename: "",
  loop: false,
  replacements: [],
});
const soundTag = (filename: string, time: number): Tag => ({
  time,
  type: "PlaySound",
  part: "",
  attachment: "",
  bone: "",
  filename,
  loop: false,
  replacements: [],
});

function puppet(): AnimatedPuppet {
  return {
    cornerOffset: { x: -50, y: 0 },
    size: { x: 100, y: 120 },
    scale: { x: 1, y: 1 },
    parts: [
      {
        type: "Head",
        bone: "BoneHead",
        defaultAttachment: "face",
        replacements: [],
      },
      {
        type: "Body",
        bone: "BoneBody",
        defaultAttachment: "torso",
        replacements: [{ category: "armor", attachment: "armoredTorso" }],
      },
      {
        type: "Hidden",
        bone: "BoneHidden",
        defaultAttachment: "face",
        replacements: [],
      },
      {
        type: "HiddenAlpha",
        bone: "BoneHiddenAlpha",
        defaultAttachment: "face",
        replacements: [],
      },
      {
        type: "Ghost",
        bone: "BoneGhost",
        defaultAttachment: "nope",
        replacements: [],
      },
      // Equip-only, like the archer's Hat/Feather: invisible (no default
      // attachment loaded) until its category is active.
      {
        type: "Hat",
        bone: "BoneHat",
        defaultAttachment: "",
        replacements: [{ category: "trinket", attachment: "helmet" }],
      },
    ],
    images: new Map([
      // "torso" is the one part with a uniform mask, the way only some of a
      // real costume's parts have a _Color companion - see poseAt's tinting.
      ["face", { attachment: att(), image: image(), colorMask: null }],
      ["torso", { attachment: att(), image: image(), colorMask: image(8, 18) }],
      ["wince", { attachment: att(), image: image(), colorMask: null }],
      ["armoredTorso", { attachment: att(), image: image(), colorMask: null }],
      ["helmet", { attachment: att(), image: image(), colorMask: null }],
    ]),
    clips: {
      Idle: clip(
        {
          BoneRoot: [k()],
          BoneHead: [k()],
          BoneBody: [k()],
          BoneHidden: [k({ sx: 0 })], // ~0 scale -> hidden part
          BoneHiddenAlpha: [k({ alpha: 0 })], // ~0 alpha -> also hidden
        },
        2,
      ),
      Attack: clip({ BoneHead: [k()] }, 1.08),
    },
    overrideTags: {
      Attack: [
        overrideTag("Head", "wince", 0.2),
        overrideTag("Body", "grimace", 0),
      ],
    },
    soundTags: {},
    spawnEffectTags: {},
    attackHitTimes: { Attack: [0.6] },
    abilityTagTimes: {},
    puppets: new Map(),
  };
}

/** An image with its size, for the poses that place one by it. */
const sized = (w: number, h: number) =>
  ({
    width: w,
    height: h,
    naturalWidth: w,
    naturalHeight: h,
  }) as HTMLImageElement;

test("poseAt: a part showing a whole puppet draws that puppet running its Idle loop on the clock it's handed - carried by the part as a sprite would be, from the attachment's point, at the part's alpha - and only while its category's on", () => {
  const glow = sized(6, 6);
  const glint = sized(4, 2);
  const glowAttachment = { ...att(), name: "glow", tx: 1, ty: 2 };
  const glintAttachment = { ...att(), name: "glint", rotation: 90 };
  const muzzle = {
    ...att(),
    name: "muzzle",
    texturePath: "",
    tx: 3,
    ty: 4,
    puppetName: "fx/muzzle",
  };
  const sub: AnimatedPuppet = {
    ...puppet(),
    scale: { x: 2, y: 2 },
    parts: [
      { type: "Glow", bone: "B1", defaultAttachment: "glow", replacements: [] },
      {
        type: "Glint",
        bone: "B2",
        defaultAttachment: "glint",
        replacements: [],
      },
    ],
    images: new Map([
      ["glow", { attachment: glowAttachment, image: glow, colorMask: null }],
      ["glint", { attachment: glintAttachment, image: glint, colorMask: null }],
    ]),
    // A 2s Idle sliding the glow 20 along.
    clips: {
      Idle: clip(
        { B1: [k({ time: 0, tx: 0 }), k({ time: 2, tx: 20 })], B2: [k()] },
        2,
      ),
    },
  };
  const p = puppet();
  p.parts = [
    {
      type: "Muzzle",
      bone: "BoneMuzzle",
      defaultAttachment: "",
      replacements: [{ category: "link", attachment: "muzzle" }],
    },
  ];
  p.puppets.set("muzzle", { attachment: muzzle, puppet: sub });
  const key = k({ tx: 10, ty: 20, rot: 30, sx: 1.5, alpha: 128 });
  p.clips = { Idle: clip({ BoneMuzzle: [key] }) };
  const link = new Set(["link"]);
  const place = attachmentTransformOps(key, muzzle, 0, 0);
  const expected = (glowTx: number) => [
    {
      image: glow,
      ops: [
        ...place,
        { op: "scale", sx: 2, sy: 2 },
        ...attachmentTransformOps(k({ tx: glowTx }), glowAttachment, 6, 6),
      ],
      alpha: 0.5,
    },
    {
      image: glint,
      ops: [
        ...place,
        { op: "scale", sx: 2, sy: 2 },
        ...attachmentTransformOps(k(), glintAttachment, 4, 2),
      ],
      alpha: 0.5,
    },
  ];

  deepEqual(poseAt(p, "Idle", 0), [], "off without its category");
  // Half a second on from a quarter of the way in: 1s into its Idle.
  const pose = poseAt(p, "Idle", 0, link, null, { seconds: 0.5, phase: 0.25 });
  deepEqual(pose, expected(10));
  // Round the loop: 2.5s on from the top is 0.5s in.
  deepEqual(
    poseAt(p, "Idle", 0, link, null, { seconds: 2.5, phase: 0 }),
    expected(5),
  );
  // Handed no clock, it stands at the top.
  deepEqual(poseAt(p, "Idle", 0, link), expected(0));

  // One with a zero-length Idle holds its one frame.
  sub.clips = { Idle: clip({ B1: [k({ tx: 7 })], B2: [k()] }, 0) };
  deepEqual(
    poseAt(p, "Idle", 0, link, null, { seconds: 3, phase: 0.5 }),
    expected(7),
  );
});

test("poseAt: Idle pose drops hidden parts and parts whose attachment never loaded", () => {
  const p = puppet();
  const pose = poseAt(p, "Idle", 0);
  equal(pose.length, 2); // Head + Body; Hidden (sx~0), HiddenAlpha (alpha~0) and Ghost (no image) excluded
  ok(pose[0].ops.length > 0);
  equal(pose[0].image, p.images.get("face")!.image);
  equal(pose[1].image, p.images.get("torso")!.image);
});

test("poseAt: BoneRoot is just another bone - it moves, scales and fades only the parts on it", () => {
  const p = {
    ...puppet(),
    parts: [
      {
        type: "Head",
        bone: "BoneHead",
        defaultAttachment: "face",
        replacements: [],
      },
      {
        type: "Base",
        bone: "BoneRoot",
        defaultAttachment: "torso",
        replacements: [],
      },
    ],
    clips: {
      Idle: clip({
        // The authoring tool bakes the root into every bone's keys, so the
        // head is keyed at the root's scale and alpha already.
        BoneRoot: [k({ tx: 10, sx: 2, sy: 2, alpha: 128 })],
        BoneHead: [k({ tx: 3, sx: 2, sy: 2, alpha: 128 })],
      }),
    },
  };
  const [head, base] = poseAt(p, "Idle", 0);
  deepEqual(head!.ops.slice(0, 3), [
    { op: "translate", x: 3, y: -0 },
    { op: "rotate", radians: 0 },
    { op: "scale", sx: 2, sy: 2 },
  ]);
  equal(head!.ops.length, 6, "nothing of the root's ahead of its own");
  equal(head!.alpha, 0.5, "not halved twice");
  deepEqual(base!.ops.slice(0, 3), [
    { op: "translate", x: 10, y: -0 },
    { op: "rotate", radians: 0 },
    { op: "scale", sx: 2, sy: 2 },
  ]);
  equal(base!.alpha, 0.5);
});

test("poseAt: falls back to the Idle clip when the requested clip is missing", () => {
  const p = puppet();
  const pose = poseAt(p, "Move", 0); // no Move clip -> uses Idle
  equal(pose.length, 2);
});

test("poseAt: returns an empty pose when neither the clip nor Idle exists", () => {
  const p = puppet();
  p.clips = {};
  deepEqual(poseAt(p, "Attack", 0), []);
});

test("poseAt: an OverrideAttachment tag applies once its time has passed, not before", () => {
  const p = puppet();

  // t = 0.1: Head override (t=0.2) not yet active -> default "face"
  const early = poseAt(p, "Attack", 0.1);
  equal(
    early.find((_, i) => i === 0) && early[0].image,
    p.images.get("face")!.image,
  );

  // t = 0.5: Head override active -> "wince"; Body override -> "grimace" is not
  // loaded, so it falls back to the default "torso"
  const late = poseAt(p, "Attack", 0.5);
  equal(late[0].image, p.images.get("wince")!.image);
  // Body only has a BoneBody track in Idle, not Attack -> identity key, still drawn
  ok(late.some((part) => part.image === p.images.get("torso")!.image));
});

test("poseAt: a bone with no track in the clip uses the identity key (part still drawn)", () => {
  const p = puppet();
  // Body has no BoneBody track in the Attack clip
  const pose = poseAt(p, "Attack", 0);
  ok(pose.some((part) => part.image === p.images.get("torso")!.image));
});

test("poseAt: no active categories (the default) behaves exactly as before gear-swapping existed", () => {
  const p = puppet();
  const pose = poseAt(p, "Idle", 0);
  // Head (default "face") + Body (default "torso") - Hat stays invisible,
  // same 2-part result as the very first test in this file.
  equal(pose.length, 2);
  ok(pose.some((part) => part.image === p.images.get("torso")!.image));
});

test("poseAt: an active equip category swaps a part's attachment - and can reveal a part with no default look at all", () => {
  const p = puppet();
  const pose = poseAt(p, "Idle", 0, new Set(["armor"]));
  // Body swaps torso -> armoredTorso...
  ok(pose.some((part) => part.image === p.images.get("armoredTorso")!.image));
  ok(!pose.some((part) => part.image === p.images.get("torso")!.image));
  // ...an inactive category (trinket) leaves the Hat part invisible.
  equal(pose.length, 2);
});

test("poseAt: an equipped trinket category makes an otherwise-invisible part (empty defaultAttachment) appear", () => {
  const p = puppet();
  const pose = poseAt(p, "Idle", 0, new Set(["trinket"]));
  equal(pose.length, 3); // Head + Body (unaffected, no armor) + Hat
  ok(pose.some((part) => part.image === p.images.get("helmet")!.image));
});

test("poseAt: an OverrideAttachment tag beats an active equip category", () => {
  const p = puppet();
  // Body's Attack override ("grimace") isn't loaded, so it falls back to
  // resolvePart - armor active would normally swap it to armoredTorso, but
  // this proves the override is even *checked* first (still ends up at the
  // default only because "grimace" itself has no image).
  const pose = poseAt(p, "Attack", 0, new Set(["armor"]));
  ok(!pose.some((part) => part.image === p.images.get("armoredTorso")!.image));
});

test("poseAt: an OverrideAttachment tag takes its own Replacement for a category the unit has on, as V3 does - the knight's wince is his helm's", () => {
  const p = puppet();
  p.images.set("visor", { attachment: att(), image: image(), colorMask: null });
  p.overrideTags.Attack = [
    {
      ...overrideTag("Head", "wince", 0.2),
      replacements: [{ category: "trinket", attachment: "visor" }],
    },
  ];
  const head = (categories?: Set<string>) =>
    poseAt(p, "Attack", 0.5, categories)[0]!.image;
  equal(head(), p.images.get("wince")!.image);
  equal(head(new Set(["trinket"])), p.images.get("visor")!.image);
  equal(head(new Set(["armor"])), p.images.get("wince")!.image);
});

test("poseAt: a part a category swaps to an empty name shows nothing - the knight's open helmet under his resistHelm - and so does an override to one", () => {
  const p = puppet();
  p.parts.push({
    type: "Cap",
    bone: "BoneHead",
    defaultAttachment: "face",
    replacements: [{ category: "trinket", attachment: "" }],
  });
  const faces = (categories?: Set<string>) =>
    poseAt(p, "Idle", 0.5, categories).filter(
      (part) => part.image === p.images.get("face")!.image,
    ).length;
  equal(faces(), 2, "Head and Cap");
  equal(faces(new Set(["trinket"])), 1, "the Cap's gone");

  const parts = () => poseAt(p, "Attack", 0.5).length;
  const wincing = parts();
  p.overrideTags.Attack = [overrideTag("Head", "", 0)];
  equal(parts(), wincing - 1, "the Head's gone");
});

test("poseAt: a part with a uniform mask draws a tinted copy right behind itself", () => {
  const p = puppet();
  const plain = poseAt(p, "Idle", 0);
  const tinted = poseAt(p, "Idle", 0, undefined, {
    name: "Blue",
    r: 45,
    g: 130,
    b: 200,
  });

  // One extra part: only "torso" has a mask, and its tint sits immediately
  // after it so it composites over that part and nothing else.
  equal(tinted.length, plain.length + 1);
  const torsoAt = tinted.findIndex(
    (part) => part.image === p.images.get("torso")!.image,
  );
  ok(torsoAt >= 0);
  const tint = tinted[torsoAt + 1];
  ok(tint.image !== p.images.get("torso")!.colorMask); // the tinted copy, not the mask
  equal(tint.alpha, tinted[torsoAt].alpha);
  // Its own transform, sized from the tinted copy rather than reusing the
  // sprite's - the two are rarely the same size.
  ok(tint.ops !== tinted[torsoAt].ops);
});

test("poseAt: no colour (the default) leaves every part untinted", () => {
  const p = puppet();
  equal(poseAt(p, "Idle", 0).length, 2);
});

test("poseAt: a part with no uniform mask is drawn once even with a colour set", () => {
  const p = puppet();
  p.images.get("torso")!.colorMask = null;
  equal(
    poseAt(p, "Idle", 0, undefined, { name: "Red", r: 234, g: 50, b: 50 })
      .length,
    2,
  );
});

test("poseAt: a page with no 2D context draws the part untinted rather than nothing", () => {
  const canvasProto = globalThis.HTMLCanvasElement.prototype as unknown as {
    getContext: () => unknown;
  };
  const real = canvasProto.getContext;
  canvasProto.getContext = () => null;
  try {
    const pose = poseAt(puppet(), "Idle", 0, undefined, {
      name: "Blue",
      r: 45,
      g: 130,
      b: 200,
    });
    equal(pose.length, 2);
  } finally {
    canvasProto.getContext = real;
  }
});

test("poseAt: a puppet's own ScaleX/ScaleY sizes every part, tint included, about its origin", () => {
  const plain = puppet();
  const small = { ...puppet(), scale: { x: 0.85, y: 0.9 } };
  const color = { name: "Blue", r: 45, g: 130, b: 200 };
  const before = poseAt(plain, "Idle", 0, undefined, color);
  const after = poseAt(small, "Idle", 0, undefined, color);
  equal(after.length, before.length);
  after.forEach((part, i) => {
    deepEqual(part.ops, [{ op: "scale", sx: 0.85, sy: 0.9 }, ...before[i].ops]);
  });
});

/** The test puppet with just its head, on BoneHead, and these clips. */
const headOnly = (clips: AnimatedPuppet["clips"]): AnimatedPuppet => ({
  ...puppet(),
  parts: [
    {
      type: "Head",
      bone: "BoneHead",
      defaultAttachment: "face",
      replacements: [],
    },
  ],
  clips,
});

test("poseAt: a clip it's fading out of mixes into each bone's key as current x (1 - weight) + previous x weight - rotation straight across, not the short way round, and a part hidden in the clip shown fading in with it", () => {
  const p = headOnly({
    Idle: clip({
      BoneHead: [k({ rot: 170, tx: 10, ty: 20, sx: 2, sy: 4, alpha: 256 })],
    }),
    Attack: clip({
      BoneHead: [k({ rot: -170, tx: 30, ty: 40, sx: 1, sy: 1, alpha: 0 })],
    }),
  });
  const mixed = headOnly({
    Idle: clip({
      BoneHead: [
        k({ rot: -85, tx: 25, ty: 35, sx: 1.25, sy: 1.75, alpha: 64 }),
      ],
    }),
  });
  deepEqual(
    poseAt(p, "Attack", 0, undefined, null, undefined, {
      name: "Idle",
      t: 0,
      weight: 0.25,
    }),
    poseAt(mixed, "Idle", 0),
  );
});

test("poseAt: the clip it's fading out of is sampled at the fade's own time, and falls back to Idle when it wasn't loaded, as the clip shown does", () => {
  const p = headOnly({
    Idle: clip({ BoneHead: [k({ tx: 0 }), k({ time: 1, tx: 100 })] }),
    Attack: clip({ BoneHead: [k({ tx: 300 })] }),
  });
  deepEqual(
    poseAt(p, "Attack", 0, undefined, null, undefined, {
      name: "Move",
      t: 0.5,
      weight: 1,
    }),
    poseAt(p, "Idle", 0.5),
  );
});

test("poseAt: a bone the clip it's fading out of has no track for mixes in the identity key", () => {
  const p = headOnly({
    Idle: clip({ BoneRoot: [k()] }),
    Attack: clip({ BoneHead: [k({ tx: 8, sx: 3, sy: 3 })] }),
  });
  const mixed = headOnly({
    Idle: clip({ BoneHead: [k({ tx: 4, sx: 2, sy: 2 })] }),
  });
  deepEqual(
    poseAt(p, "Attack", 0, undefined, null, undefined, {
      name: "Idle",
      t: 0,
      weight: 0.5,
    }),
    poseAt(mixed, "Idle", 0),
  );
});

test("clipDuration: the clip's duration, or 0 when it was not loaded", () => {
  const p = puppet();
  equal(clipDuration(p, "Idle"), 2);
  equal(clipDuration(p, "Move"), 0);
});

test("tagsByClip: each clip in a tag table with its tags, and none for an empty table", () => {
  const swing = soundTag("sound/Swing.mp3", 0.5);
  const thud = soundTag("sound/Thud.mp3", 0.1);
  const grunt = soundTag("sound/Grunt.mp3", 0.2);
  deepEqual(tagsByClip({ Attack: [swing, thud], Damaged: [grunt] }), [
    ["Attack", [swing, thud]],
    ["Damaged", [grunt]],
  ]);
  deepEqual(tagsByClip({}), []);
});

// --- bonePointAt ---------------------------------------------------------

test("bonePointAt: a bone's own offset alone - BoneRoot moves no other bone", () => {
  const p = {
    ...puppet(),
    clips: {
      Idle: clip({
        // Doubled along x, turned a quarter turn clockwise, moved (10, 5) up.
        BoneRoot: [k({ tx: 10, ty: 5, rot: 90, sx: 2 })],
        BoneLaunchpoint: [k({ tx: 3, ty: 4 })],
      }),
    },
  };
  deepEqual(bonePointAt(p, "Idle", 0, "BoneLaunchpoint"), { x: 3, y: -4 });
  deepEqual(bonePointAt(p, "Idle", 0, "BoneRoot"), { x: 10, y: -5 });
});

test("bonePointAt: a missing clip falls back to Idle", () => {
  const p = {
    ...puppet(),
    clips: { Idle: clip({ BoneLaunchpoint: [k({ tx: 72, ty: 74 })] }) },
  };
  deepEqual(bonePointAt(p, "Attack", 0.5, "BoneLaunchpoint"), {
    x: 72,
    y: -74,
  });
});

test("bonePointAt/cornerPoint: sized by the puppet's own scale, like what's drawn", () => {
  const p = {
    ...puppet(),
    scale: { x: 2, y: 0.5 },
    cornerOffset: { x: 10, y: 20 },
    clips: { Idle: clip({ BoneLaunchpoint: [k({ tx: 72, ty: 74 })] }) },
  };
  deepEqual(bonePointAt(p, "Idle", 0, "BoneLaunchpoint"), { x: 144, y: -37 });
  deepEqual(cornerPoint(p), { x: 20, y: -10 });
});

test("bonePointAt: null for a bone the clip doesn't track, or a puppet with no clip at all", () => {
  equal(bonePointAt(puppet(), "Idle", 0, "BoneLaunchpoint"), null);
  equal(bonePointAt({ ...puppet(), clips: {} }, "Idle", 0, "BoneRoot"), null);
});

// --- cornerPoint -------------------------------------------------------

test("cornerPoint: the puppet's CornerOffset as authored, whatever its clips' BoneRoot does", () => {
  const p = {
    ...puppet(),
    // The challenge celebration's: 130 below its origin, its clips keying
    // BoneRoot at 2 and somewhere else.
    cornerOffset: { x: 0, y: -130 },
    clips: {
      Idle: clip({ BoneRoot: [k({ sx: 2, sy: 2 })] }),
      Play: clip({ BoneRoot: [k({ tx: 10, ty: 5, sx: 2, sy: 2 })] }),
    },
  };
  // 130 down, +y down here.
  deepEqual(cornerPoint(p), { x: 0, y: 130 });
});

// --- artOffset ---------------------------------------------------------------

function near(actual: number, expected: number, label = ""): void {
  ok(Math.abs(actual - expected) < 1e-9, `${label} ${actual} != ${expected}`);
}

test("artOffset: the anchor's share of the box sits on the tile's centre, the art its corner offset in from the box", () => {
  // The board crystal's: a 100x120 box whose corner is 50 left of and 20
  // below the art, hung 0.22 of the way up.
  const crystal = {
    ...puppet(),
    size: { x: 100, y: 120 },
    cornerOffset: { x: -50, y: -20 },
  };
  const anchor = { x: 0.5, y: 0.22 };
  const { x, y } = artOffset(crystal, anchor, 1);
  near(x, 0);
  // 26.4 of the box below the centre, the art 20 above the box's bottom.
  near(y, 6.4);
  near(
    artOffset(crystal, anchor, -1).x,
    0,
    "centred, so facing changes nothing",
  );
});

test("artOffset: facing left mirrors the art about the tile's centre, not within its box", () => {
  // The engineer's: the box 35 left of the centre to 65 right of it, and
  // the art 30 in from its left edge - 5 left of the centre.
  const engineer = {
    ...puppet(),
    size: { x: 100, y: 120 },
    cornerOffset: { x: -30, y: 0 },
  };
  const anchor = { x: 0.35, y: 0.22 };
  deepEqual(artOffset(engineer, anchor, 1), { x: -5, y: 26.4 });
  // 5 right of it, as the mirrored art is - not 35, where mirroring within
  // the box (a flat sprite's flip) would put it.
  deepEqual(artOffset(engineer, anchor, -1), { x: 5, y: 26.4 });
});

test("boxCorner: the anchor's share of the box back from the tile's centre, mirrored facing left, whatever the corner offset", () => {
  const engineer = {
    ...puppet(),
    size: { x: 100, y: 120 },
    cornerOffset: { x: -30, y: 7 },
  };
  const anchor = { x: 0.35, y: 0.22 };
  const corner = boxCorner(engineer, anchor, 1);
  near(corner.x, -35);
  near(corner.y, 26.4);
  near(boxCorner(engineer, anchor, -1).x, 35);
});

test("reviveSplashPoint: (anchor - 0.5) of the box from the tile's centre, the same either way the unit faces", () => {
  const chieftain = {
    ...puppet(),
    size: { x: 100, y: 120 },
    cornerOffset: { x: -30, y: 0 },
  };
  const point = reviveSplashPoint(chieftain, { x: 0.3, y: 0.22 });
  near(point.x, -20);
  // 0.28 of the box below the centre (+y down).
  near(point.y, 33.6);
});

// --- auraOffset --------------------------------------------------------------

test("helperIconOffset: from the middle of the unit's box by points, then the item's art at the icon's scale", () => {
  // A knight's box, hung 0.22 up: its bottom-left corner 50 left of and 26.4
  // below the tile's centre, its middle 33.6 above it.
  const unit = { ...puppet(), size: { x: 100, y: 120 } };
  const anchor = { x: 0.5, y: 0.22 };
  // The weapon's: a 37x36 sword hung 0.5, 0.2 - its art 13.5 left of and 37.8
  // above its own position.
  const sword = {
    ...puppet(),
    size: { x: 37, y: 36 },
    cornerOffset: { x: -5, y: -45 },
  };
  const swordAnchor = { x: 0.5, y: 0.2 };
  const icon = { offsetX: -22, offsetY: 2, scale: 0.5 };
  const { x, y } = helperIconOffset(unit, anchor, sword, swordAnchor, icon, 1);
  // 44 left of the box's middle, half of the art's 13.5.
  near(x, -44 - 6.75);
  // 33.6 + 4 above the centre, half of the art's 37.8 above that.
  near(y, -37.6 - 18.9);
});

test("helperIconOffset: facing left mirrors the icon's place about the tile's centre, but not its art's own offset", () => {
  // Hung off-centre, so the box's middle is 15 right of the tile's centre,
  // and 15 left of it when mirrored.
  const unit = { ...puppet(), size: { x: 100, y: 120 } };
  const anchor = { x: 0.35, y: 0.5 };
  const sword = {
    ...puppet(),
    size: { x: 40, y: 40 },
    cornerOffset: { x: -5, y: 0 },
  };
  const swordAnchor = { x: 0.5, y: 0.5 };
  const icon = { offsetX: 22, offsetY: 0, scale: 0.5 };
  // Its art 15 left of its position, wherever that is: half is 7.5.
  const right = helperIconOffset(unit, anchor, sword, swordAnchor, icon, 1);
  near(right.x, 15 + 44 - 7.5);
  const left = helperIconOffset(unit, anchor, sword, swordAnchor, icon, -1);
  near(left.x, -15 - 44 - 7.5);
  near(left.y, right.y);
});

test("auraOffset: an aura hangs from the bottom edge of the unit's box under its position, raised OffsetY points, its art its own corner offset in", () => {
  // The paladin's box: 120 high, hung 0.22 of the way up - its bottom
  // edge 26.4 below the tile's centre. Her art's own corner offset plays
  // no part.
  const paladin = {
    ...puppet(),
    size: { x: 100, y: 120 },
    cornerOffset: { x: -30, y: 0 },
  };
  // PaladinAura01's: its art 5 left of and 15 below its node.
  const defiance = { ...puppet(), cornerOffset: { x: 5, y: 15 } };
  const anchor = { x: 0.35, y: 0.22 };
  // Raised 10 points - 20 puppet units: 26.4 - 20 + 15.
  const { x, y } = auraOffset(paladin, anchor, defiance, 10, 1);
  near(x, -5);
  near(y, 21.4);
  // Facing left, it turns with her.
  near(auraOffset(paladin, anchor, defiance, 10, -1).x, 5);
});

// --- crossedTags ---------------------------------------------------------

test("crossedTags: the crossed tags themselves, bone and all", () => {
  const flash = { ...soundTag("FX-Muzzle", 0.2), bone: "BoneLaunchpoint" };
  deepEqual(crossedTags([flash], 0, 0.3), [flash]);
  deepEqual(crossedTags(undefined, 0, 0.3), []);
});

// --- crossedSoundTags ----------------------------------------------------

test("crossedSoundTags: no tags -> nothing crossed", () => {
  deepEqual(crossedSoundTags(undefined, 0, 1), []);
});

test("crossedSoundTags: fires a tag once toT reaches it, not before", () => {
  const tags = [soundTag("sound/whoosh.mp3", 0.6)];
  deepEqual(crossedSoundTags(tags, 0, 0.5), []);
  deepEqual(crossedSoundTags(tags, 0.5, 0.6), ["sound/whoosh.mp3"]);
  // Already fired last frame (fromT is now past it) - doesn't fire again.
  deepEqual(crossedSoundTags(tags, 0.6, 0.8), []);
});

test("crossedSoundTags: undefined fromT (a just-started instance) still fires a Time=0 tag on the first frame", () => {
  const tags = [soundTag("sound/step.mp3", 0)];
  deepEqual(crossedSoundTags(tags, undefined, 0), ["sound/step.mp3"]);
});

test("crossedSoundTags: a looped clip fires a tag once per lap, including right after the wrap", () => {
  // Move's walk cycle re-samples via modulo - see #currentAnim. Simulates
  // three consecutive frames straddling one wrap of a ~1.08s clip.
  const tags = [
    soundTag("sound/step-a.mp3", 0.05),
    soundTag("sound/step-b.mp3", 1.0),
  ];
  // Still within the first lap: crosses step-b (1.0), not step-a (already
  // passed on an earlier frame, out of this window).
  deepEqual(crossedSoundTags(tags, 0.9, 1.06), ["sound/step-b.mp3"]);
  // Wraps (1.06 -> 0.08): only step-a is newly reached; step-b already
  // fired last frame and isn't re-triggered.
  deepEqual(crossedSoundTags(tags, 1.06, 0.08), ["sound/step-a.mp3"]);
  // Next frame, no wrap: neither tag is between 0.08 and 0.2.
  deepEqual(crossedSoundTags(tags, 0.08, 0.2), []);
});

// --- loadTexture --------------------------------------------------------

test("loadTexture: prefers -hd, falls back to the base texture, else null", async () => {
  restoreImg = mockImages({
    "HeroAcademySteam/data/hero-hd.png": { w: 2, h: 2 }, // dot >= 0 -> insert -hd
    "HeroAcademySteam/data/sdonly.png": { w: 4, h: 4 }, // -hd missing -> base
    "HeroAcademySteam/data/plain-hd": { w: 1, h: 1 }, // dot < 0 -> append -hd
    "HeroAcademySteam/data/ready-hd.png": { w: 9, h: 9 }, // already has -hd.
  });
  equal((await loadTexture("hero.png"))?.naturalWidth, 2);
  equal((await loadTexture("sdonly.png"))?.naturalWidth, 4);
  equal((await loadTexture("plain"))?.naturalWidth, 1);
  equal((await loadTexture("ready-hd.png"))?.naturalWidth, 9);
  equal(await loadTexture("missing.png"), null);
});

test("loadTexture: an image is decoded before it's handed over, not on the frame it's first drawn", async () => {
  restoreImg = mockImages({
    "HeroAcademySteam/data/hero-hd.png": { w: 2, h: 2 },
  });
  const image = await loadTexture("hero.png");
  equal((image as unknown as { decoded: boolean }).decoded, true);
});

test("loadTexture: an image that won't decode ahead is still handed over, to decode as it's drawn", async () => {
  restoreImg = mockImages({
    "HeroAcademySteam/data/hero-hd.png": { w: 2, h: 2 },
  });
  (Image.prototype as { decode(): Promise<void> }).decode = () =>
    Promise.reject(new Error("EncodingError"));
  equal((await loadTexture("hero.png"))?.naturalWidth, 2);
});

// --- loadAnimatedPuppet -----------------------------------------------

const PUPPET_XML = `<Puppet>
  <Attachment name="face" textureName="face.png"/>
  <Attachment name="wince" textureName="wince.png"/>
  <Attachment name="empty" textureName=""/>
  <Attachment name="brokentex" textureName="broken.png"/>
  <Attachment name="helmet" textureName="helmet.png"/>
  <Attachment name="visor" textureName="visor.png"/>
  <Part type="Head" bone="BoneHead" defaultAttachment="face"/>
  <Part type="Body" bone="BoneBody" defaultAttachment="brokentex"/>
  <Part type="Acc" bone="BoneAcc" defaultAttachment="empty"/>
  <Part type="Missing" bone="BoneMissing" defaultAttachment="ghost"/>
  <Part type="Hat" bone="BoneHat" defaultAttachment="">
    <Replacement category="trinket" attachment="helmet"/>
  </Part>
  <Anim type="Idle" name="a/Idle"/>
  <Anim type="Attack" name="a/Attack">
    <Tag Type="Attack" Time="0.6"/>
    <Tag Type="OverrideAttachment" Time="0.2" Part="Head" Attachment="wince">
      <Replacement category="trinket" attachment="visor"/>
    </Tag>
    <Tag Type="PlaySound" Time="0.6" Filename="sound/Attack.mp3"/>
    <Tag Type="PlaySound" Time="0.7" Filename="Mx_Stinger_Random"/>
    <Tag Type="SpawnEffectGroup" Time="0.1" Filename="Effects/FX-Glow"/>
    <Tag Type="SpawnEffectGroup" Time="0.2" Bone="BoneLaunchpoint" Filename="Effects/FX-Beam"/>
    <Tag Type="Ability" Time="1.0"/>
    <Tag Type="Ability" Time="1.2"/>
  </Anim>
  <Anim type="AttackMelee" name="a/AttackMelee">
    <Tag Type="Attack" Time="0.53"/>
    <Tag Type="Attack" Time="0.9"/>
  </Anim>
  <Anim type="Move" name="a/Move"/>
</Puppet>`;

const CLIP_XML =
  '<clip name="c"><node name="BoneRoot"><frame time="0" scaleX="1" scaleY="1"/></node></clip>';

test("loadAnimatedPuppet: loads present clips, preloads attachments, warns on failures", async () => {
  mock.method(console, "warn", () => {});
  restoreImg = mockImages({
    "HeroAcademySteam/data/face-hd.png": { w: 8, h: 8 },
    "HeroAcademySteam/data/wince-hd.png": { w: 8, h: 8 },
    "HeroAcademySteam/data/helmet-hd.png": { w: 8, h: 8 },
    "HeroAcademySteam/data/visor-hd.png": { w: 8, h: 8 },
    // broken.png resolves to nothing (neither -hd nor base) -> warn + skip
  });
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/u.Puppet": PUPPET_XML,
    "HeroAcademySteam/data/a/Idle.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/a/Attack.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/a/AttackMelee.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/a/Move.PuppetAnim": { status: 404 }, // clip load fails -> caught
  });

  const p = await loadAnimatedPuppet("u");

  // Head (its own default loaded) + Hat (default is "" - never loads - but
  // its trinket Replacement's "helmet" texture did, so it's still kept,
  // invisible until that category is active - see poseAt()). Body/Acc/
  // Missing are dropped: neither their default nor any replacement loaded.
  equal(p.parts.length, 2);
  equal(p.parts[0].type, "Head");
  const hat = p.parts.find((part) => part.type === "Hat")!;
  deepEqual(hat.replacements, [{ category: "trinket", attachment: "helmet" }]);
  // Captured per clip - the archer-style split between a plain Attack and a
  // distinct AttackMelee's own impact timing (see game-controller.ts's
  // #attack() picking between them) - and every tag of a multi-hit clip,
  // in clip order.
  deepEqual(p.attackHitTimes.Attack, [0.6]);
  deepEqual(p.attackHitTimes.AttackMelee, [0.53, 0.9]);
  // The first Ability tag of a clip that has any - the impaler's yank -
  // and none for a clip without one.
  deepEqual(p.abilityTagTimes, { Attack: 1.0 });
  // Every PlaySound tag is kept: a file path, and a cue name (a
  // SoundSets.xml set, or a file named as-is - see sound.ts's playSound).
  deepEqual(p.soundTags.Attack, [
    {
      time: 0.6,
      type: "PlaySound",
      part: "",
      attachment: "",
      bone: "",
      filename: "sound/Attack.mp3",
      loop: false,
      replacements: [],
    },
    {
      time: 0.7,
      type: "PlaySound",
      part: "",
      attachment: "",
      bone: "",
      filename: "Mx_Stinger_Random",
      loop: false,
      replacements: [],
    },
  ]);
  // Spawn tags are kept whether at the unit's feet or pinned to a bone.
  deepEqual(p.spawnEffectTags.Attack, [
    {
      time: 0.1,
      type: "SpawnEffectGroup",
      part: "",
      attachment: "",
      bone: "",
      filename: "Effects/FX-Glow",
      loop: false,
      replacements: [],
    },
    {
      time: 0.2,
      type: "SpawnEffectGroup",
      part: "",
      attachment: "",
      bone: "BoneLaunchpoint",
      filename: "Effects/FX-Beam",
      loop: false,
      replacements: [],
    },
  ]);
  equal(p.overrideTags.Attack?.length, 1);
  ok(p.clips.Idle && p.clips.Attack);
  // No <CornerOffsetX>/<CornerOffsetY> or <SizeX>/<SizeY> in this puppet:
  // the format's defaults, all 0.
  deepEqual(p.cornerOffset, { x: 0, y: 0 });
  deepEqual(p.size, { x: 0, y: 0 });
  ok(!p.clips.Move); // the 404 was swallowed
  ok(p.images.has("face") && p.images.has("wince") && p.images.has("helmet"));
  // An override's look under a category loads with the rest: the knight's
  // wince under his resistHelm is the helm's.
  ok(p.images.has("visor"));
  ok(!p.images.has("brokentex"));
});

test("loadAnimatedPuppet: the puppet's box - its size, and its corner from the art's origin", async () => {
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/crystal.Puppet": `<Puppet>
      <SizeX>90</SizeX><SizeY>130</SizeY>
      <CornerOffsetX>-45</CornerOffsetX><CornerOffsetY>-20</CornerOffsetY>
      <Anim type="Idle" name="c/Idle"/>
    </Puppet>`,
    "HeroAcademySteam/data/c/Idle.PuppetAnim": CLIP_XML,
  });
  const p = await loadAnimatedPuppet("crystal");
  deepEqual(p.size, { x: 90, y: 130 });
  deepEqual(p.cornerOffset, { x: -45, y: -20 });
});

test("loadAnimatedPuppet: puppets sharing a clip cache fetch a clip they share once", async () => {
  const tier = `<Puppet><Anim type="Idle" name="w/Idle"/></Puppet>`;
  const routes: Record<string, string> = {
    "HeroAcademySteam/data/w1.Puppet": tier,
    "HeroAcademySteam/data/w2.Puppet": tier,
    "HeroAcademySteam/data/w/Idle.PuppetAnim": CLIP_XML,
  };
  const fetched: string[] = [];
  restoreFetch = mockFetch((url) => {
    fetched.push(url);
    return routes[url];
  });
  const clips: ClipCache = new Map();
  const [a, b] = await Promise.all([
    loadAnimatedPuppet("w1", clips),
    loadAnimatedPuppet("w2", clips),
  ]);
  equal(a.clips.Idle, b.clips.Idle);
  equal(fetched.filter((u) => u.endsWith("w/Idle.PuppetAnim")).length, 1);
});

test("loadAnimatedPuppet: an attachment's _Color companion is loaded when the art ships one", async () => {
  mock.method(console, "warn", () => {});
  restoreImg = mockImages({
    "HeroAcademySteam/data/face-hd.png": { w: 8, h: 8 },
    // Only "face" has a uniform mask, and it's the -hd one - matching the
    // variant the sprite itself came from.
    "HeroAcademySteam/data/face_Color-hd.png": { w: 7, h: 8 },
    "HeroAcademySteam/data/wince-hd.png": { w: 8, h: 8 },
    "HeroAcademySteam/data/helmet-hd.png": { w: 8, h: 8 },
  });
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/u.Puppet": PUPPET_XML,
    "HeroAcademySteam/data/a/Idle.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/a/Attack.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/a/AttackMelee.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/a/Move.PuppetAnim": { status: 404 },
  });

  const p = await loadAnimatedPuppet("u");
  equal(p.images.get("face")!.colorMask?.naturalWidth, 7);
  // The majority have none; a miss is expected, not warned about.
  equal(p.images.get("wince")!.colorMask, null);
});

test("loadAnimatedPuppet: an SD-only sprite looks for the SD mask, not the -hd one", async () => {
  mock.method(console, "warn", () => {});
  restoreImg = mockImages({
    // No face-hd.png, so the sprite falls back to SD - and its mask has to
    // follow, or the two would composite at different resolutions.
    "HeroAcademySteam/data/face.png": { w: 4, h: 4 },
    "HeroAcademySteam/data/face_Color.png": { w: 4, h: 4 },
    "HeroAcademySteam/data/face_Color-hd.png": { w: 8, h: 8 },
    "HeroAcademySteam/data/wince-hd.png": { w: 8, h: 8 },
    "HeroAcademySteam/data/helmet-hd.png": { w: 8, h: 8 },
  });
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/u.Puppet": PUPPET_XML,
    "HeroAcademySteam/data/a/Idle.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/a/Attack.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/a/AttackMelee.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/a/Move.PuppetAnim": { status: 404 },
  });

  const p = await loadAnimatedPuppet("u");
  equal(p.images.get("face")!.colorMask?.naturalWidth, 4);
});

// --- the texture manifest (serve.py's /api/textures) --------------------

/** Loads `body` as the texture manifest - or none, for null. Module state, so every test that sets one clears it again in a finally: the rest of this file probes. */
async function setManifest(
  body: { sdOnly: string[]; colorMasks: string[] } | null,
): Promise<void> {
  mock.method(console, "warn", () => {});
  const restore = mockFetch({
    "api/textures": body ? JSON.stringify(body) : { status: 404 },
  });
  try {
    await loadTextureManifest();
  } finally {
    restore();
  }
}

/** mockImages over `table`, also recording every URL asked for. */
function recordImages(table: Record<string, { w: number; h: number }>) {
  const requested: string[] = [];
  restoreImg = mockImages((url) => {
    requested.push(url);
    return table[url];
  });
  return requested;
}

test("loadTexture: with the manifest, one request, for the variant that exists", async () => {
  try {
    // Listed in a different case than it's asked for: the puppet XML's
    // names don't always match the files' (Hum-Wiz_Headtaunt01).
    await setManifest({ sdOnly: ["SDonly.png"], colorMasks: [] });
    const requested = recordImages({
      "HeroAcademySteam/data/hero-hd.png": { w: 2, h: 2 },
      "HeroAcademySteam/data/sdonly.png": { w: 4, h: 4 },
    });
    equal((await loadTexture("hero.png"))?.naturalWidth, 2);
    equal((await loadTexture("sdonly.png"))?.naturalWidth, 4);
    equal(await loadTexture("missing.png"), null);
    deepEqual(requested, [
      "HeroAcademySteam/data/hero-hd.png",
      "HeroAcademySteam/data/sdonly.png",
      "HeroAcademySteam/data/missing-hd.png",
    ]);
  } finally {
    await setManifest(null);
  }
});

test("loadAnimatedPuppet: with the manifest, a _Color mask is only asked for where one ships", async () => {
  try {
    await setManifest({
      sdOnly: ["helmet.png"],
      colorMasks: ["FACE_Color-hd.png", "helmet_Color.png"],
    });
    const requested = recordImages({
      "HeroAcademySteam/data/face-hd.png": { w: 8, h: 8 },
      "HeroAcademySteam/data/face_Color-hd.png": { w: 7, h: 8 },
      "HeroAcademySteam/data/wince-hd.png": { w: 8, h: 8 },
      // SD-only, so its mask is the SD one too.
      "HeroAcademySteam/data/helmet.png": { w: 4, h: 4 },
      "HeroAcademySteam/data/helmet_Color.png": { w: 3, h: 4 },
    });
    restoreFetch = mockFetch({
      "HeroAcademySteam/data/u.Puppet": PUPPET_XML,
      "HeroAcademySteam/data/a/Idle.PuppetAnim": CLIP_XML,
      "HeroAcademySteam/data/a/Attack.PuppetAnim": CLIP_XML,
      "HeroAcademySteam/data/a/AttackMelee.PuppetAnim": CLIP_XML,
      "HeroAcademySteam/data/a/Move.PuppetAnim": { status: 404 },
    });

    const p = await loadAnimatedPuppet("u");
    equal(p.images.get("face")!.colorMask?.naturalWidth, 7);
    equal(p.images.get("helmet")!.colorMask?.naturalWidth, 3);
    equal(p.images.get("wince")!.colorMask, null);
    deepEqual(
      requested.filter((url) => url.includes("_Color")),
      [
        "HeroAcademySteam/data/face_Color-hd.png",
        "HeroAcademySteam/data/helmet_Color.png",
      ],
    );
  } finally {
    await setManifest(null);
  }
});

test("loadTextureManifest: a server without the endpoint leaves the loader probing", async () => {
  await setManifest(null);
  equal(
    (
      console.warn as unknown as { mock: { callCount(): number } }
    ).mock.callCount(),
    1,
  );
  const requested = recordImages({
    "HeroAcademySteam/data/sdonly.png": { w: 4, h: 4 },
  });
  equal((await loadTexture("sdonly.png"))?.naturalWidth, 4);
  deepEqual(requested, [
    "HeroAcademySteam/data/sdonly-hd.png",
    "HeroAcademySteam/data/sdonly.png",
  ]);
});

// The shape of the shipped banner puppets (Effects/VictoryText*), whose
// picture is a line of text rather than a file - see text-attachment.ts.
const TEXT_PUPPET_XML = `<Puppet>
  <Attachment name="banner">
    <text>
      <font type="config" name="victoryEffectFont" size="victoryEffectFontSize"/>
      <key type="localized">Victory!</key>
      <fillColor r="255" g="255" b="255" a="255"/>
      <outline r="255" g="255" b="255" a="255" width="3"/>
    </text>
  </Attachment>
  <Attachment name="blank"><text><key type="localized">Nothing</key></text></Attachment>
  <Part type="Text" bone="BoneText" defaultAttachment="banner"/>
  <Part type="Blank" bone="BoneBlank" defaultAttachment="blank"/>
  <Anim type="Idle" name="a/Idle"/>
</Puppet>`;

test("loadAnimatedPuppet: an attachment that's a whole puppet is loaded as one, and keeps a part that shows only it; one that won't load warns and is left out", async () => {
  const warnings: string[] = [];
  mock.method(console, "warn", (message: unknown) => {
    warnings.push(String(message));
  });
  restoreImg = mockImages({
    "HeroAcademySteam/data/face-hd.png": { w: 8, h: 8 },
    "HeroAcademySteam/data/glow-hd.png": { w: 6, h: 6 },
  });
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/medic.Puppet": `<Puppet>
      <Attachment name="face" textureName="face.png"/>
      <Attachment name="muzzle" puppetName="fx/muzzle"/>
      <Attachment name="haze" puppetName="fx/missing"/>
      <Part type="Head" bone="BoneHead" defaultAttachment="face"/>
      <Part type="01" bone="BoneLaunchpoint" defaultAttachment="">
        <Replacement category="link" attachment="muzzle"/>
      </Part>
      <Part type="02" bone="BoneHaze" defaultAttachment="haze"/>
      <Anim type="Idle" name="a/Idle"/>
    </Puppet>`,
    "HeroAcademySteam/data/fx/muzzle.Puppet": `<Puppet>
      <Attachment name="glow" textureName="glow.png"/>
      <Part type="Glow" bone="BoneGlow" defaultAttachment="glow"/>
      <Anim type="Idle" name="fx/Muzzle"/>
    </Puppet>`,
    "HeroAcademySteam/data/a/Idle.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/fx/Muzzle.PuppetAnim": CLIP_XML,
  });
  const p = await loadAnimatedPuppet("medic");
  deepEqual(
    p.parts.map((part) => part.type),
    ["Head", "01"],
  );
  deepEqual([...p.puppets.keys()], ["muzzle"]);
  const muzzle = p.puppets.get("muzzle")!;
  equal(muzzle.attachment.puppetName, "fx/muzzle");
  deepEqual(
    muzzle.puppet.parts.map((part) => part.type),
    ["Glow"],
  );
  ok(warnings.some((w) => w.includes('attachment "haze" (fx/missing)')));
});

test("loadAnimatedPuppet: a text attachment is typed out instead of fetched", async () => {
  mock.method(console, "warn", () => {});
  restoreImg = mockImages({});
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/banner.Puppet": TEXT_PUPPET_XML,
    "HeroAcademySteam/data/a/Idle.PuppetAnim": CLIP_XML,
  });

  const p = await loadAnimatedPuppet("banner");

  // The banner part is kept with a drawn canvas for its picture; the one
  // whose <text> has no font at all can't be drawn, so it's dropped the
  // same way a missing texture is.
  deepEqual(
    p.parts.map((part) => part.type),
    ["Text"],
  );
  const image = p.images.get("banner")!.image;
  ok(image instanceof HTMLCanvasElement);
  ok(image.width > 0 && image.height > 0);
});

test("loadAnimatedPuppet: rejects when the puppet has neither an Idle nor a Play animation", async () => {
  restoreImg = mockImages({});
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/x.Puppet":
      '<Puppet><Anim type="Move" name="a/Move"/></Puppet>',
  });
  await rejects(() => loadAnimatedPuppet("x"), /no Idle or Play animation/);
});

test("loadAnimatedPuppet: a Play-only puppet (no Idle at all) loads fine - a pure one-shot effect", async () => {
  restoreImg = mockImages({});
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/playonly.Puppet":
      '<Puppet><Anim type="Play" name="a/Play"/></Puppet>',
    "HeroAcademySteam/data/a/Play.PuppetAnim": CLIP_XML,
  });
  const p = await loadAnimatedPuppet("playonly");
  ok(p.clips.Play);
  ok(!p.clips.Idle);
});

test("loadAnimatedPuppet: loads the second set of clips, Play2, Idle2 and Death2 (the crystal debuff's)", async () => {
  restoreImg = mockImages({});
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/debuff.Puppet": `<Puppet>
      <Anim type="Idle" name="d/Idle"/>
      <Anim type="Play2" name="d/Play2"/>
      <Anim type="Idle2" name="d/Idle2"/>
      <Anim type="Death2" name="d/Death2"/>
    </Puppet>`,
    "HeroAcademySteam/data/d/Idle.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/d/Play2.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/d/Idle2.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/d/Death2.PuppetAnim": CLIP_XML,
  });
  const p = await loadAnimatedPuppet("debuff");
  ok(p.clips.Play2 && p.clips.Idle2 && p.clips.Death2);
});

// --- loadEffect ----------------------------------------------------------

test("loadEffect: follows an .EffectGroup wrapper's <Puppet Filename> to the real puppet", async () => {
  restoreImg = mockImages({});
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/Effects/FX-Inferno.EffectGroup":
      '<EffectGroup><Puppet Filename="Effects/Inferno01"/></EffectGroup>',
    "HeroAcademySteam/data/Effects/Inferno01.Puppet":
      '<Puppet><Anim type="Play" name="a/Play"/></Puppet>',
    "HeroAcademySteam/data/a/Play.PuppetAnim": CLIP_XML,
  });
  const p = await loadEffect("Effects/FX-Inferno");
  ok(p.clips.Play);
});

test("loadEffect: no .EffectGroup at that path - treats it as a direct .Puppet path instead", async () => {
  restoreImg = mockImages({});
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/Effects/KO01.EffectGroup": { status: 404 },
    "HeroAcademySteam/data/Effects/KO01.Puppet":
      '<Puppet><Anim type="Idle" name="a/Idle"/></Puppet>',
    "HeroAcademySteam/data/a/Idle.PuppetAnim": CLIP_XML,
  });
  const p = await loadEffect("Effects/KO01");
  ok(p.clips.Idle);
});

test("loadAnimatedPuppet: attackHitTimes.Attack is undefined when the Attack clip has no Attack tag", async () => {
  mock.method(console, "warn", () => {});
  restoreImg = mockImages({ "HeroAcademySteam/data/f-hd.png": { w: 1, h: 1 } });
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/y.Puppet": `<Puppet>
      <Attachment name="f" textureName="f.png"/>
      <Part type="Head" bone="BoneHead" defaultAttachment="f"/>
      <Anim type="Idle" name="a/Idle"/>
      <Anim type="Attack" name="a/Attack">
        <Tag Type="OverrideAttachment" Time="0" Part="Head" Attachment="f"/>
      </Anim>
    </Puppet>`,
    "HeroAcademySteam/data/a/Idle.PuppetAnim": CLIP_XML,
    "HeroAcademySteam/data/a/Attack.PuppetAnim": CLIP_XML,
  });
  const p = await loadAnimatedPuppet("y");
  equal(p.attackHitTimes.Attack, undefined);
});

// --- bitmap fonts (the floating damage/heal numbers) -----------------------

const FNT = `info face="Test" size=96
common lineHeight=97 base=72 scaleW=512 scaleH=256 pages=1 packed=0
page id=0 file="flyout-hd.png"
chars count=3
char id=52 x=10 y=20 width=30 height=40 xoffset=1 yoffset=17 xadvance=28 page=0 chnl=0 letter="4"
char id=50 x=40 y=20 width=26 height=40 xoffset=2 yoffset=17 xadvance=24 page=0 chnl=0 letter="2"
char id=32 x=0 y=0 width=0 height=0 xoffset=0 yoffset=0 xadvance=15 page=0 chnl=0 letter="space"
kernings count=1
kerning first=52 second=50 amount=-3
`;

test("loadBitmapFont: prefers the -hd .fnt and loads the page texture it names", async () => {
  restoreImg = mockImages({
    "HeroAcademySteam/data/flyout-hd.png": { w: 512, h: 256 },
  });
  restoreFetch = mockFetch({ "HeroAcademySteam/data/flyout-hd.fnt": FNT });

  const { font, page } = await loadBitmapFont("flyout");
  equal(font.lineHeight, 97);
  equal(font.base, 72);
  equal(font.pageFile, "flyout-hd.png");
  equal(page.naturalWidth, 512);
  deepEqual(font.glyphs.get(52), {
    x: 10,
    y: 20,
    width: 30,
    height: 40,
    xoffset: 1,
    yoffset: 17,
    xadvance: 28,
  });
  equal(font.kernings.get("52,50"), -3);
  // "42" = 28 + 24, less the 3px kern between them.
  equal(measureBitmapText(font, "42"), 49);
  // A character the font has no glyph for adds no advance of its own, but
  // it still sits between its neighbours, so the 4->2 kerning pair no
  // longer applies - kerning is looked up per adjacent string character,
  // the same way cocos2d's CCLabelBMFont does it (and the same way
  // render.ts's #drawFlyouts walks the string, so centring stays in step).
  equal(measureBitmapText(font, "4Z2"), 52);
});

test("loadBitmapFont: falls through to the non-hd .fnt when there's no -hd one", async () => {
  restoreImg = mockImages({
    "HeroAcademySteam/data/flyout-hd.png": { w: 8, h: 8 },
  });
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/flyout-hd.fnt": { status: 404 },
    "HeroAcademySteam/data/flyout.fnt": FNT,
  });
  const { font } = await loadBitmapFont("flyout");
  equal(font.base, 72);
});

test("loadBitmapFont: rejects (no fallback font) when the .fnt or its page is missing", async () => {
  restoreImg = mockImages({});
  restoreFetch = mockFetch({
    "HeroAcademySteam/data/gone-hd.fnt": { status: 404 },
    "HeroAcademySteam/data/gone.fnt": { status: 404 },
  });
  await rejects(() => loadBitmapFont("gone"), /bitmap font not found/);

  // .fnt loads, but the page texture it names doesn't resolve.
  restoreFetch = mockFetch({ "HeroAcademySteam/data/flyout-hd.fnt": FNT });
  await rejects(() => loadBitmapFont("flyout"), /page not found/);
});
