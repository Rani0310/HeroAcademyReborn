import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";

import {
  parsePuppet,
  parseClip,
  parseBitmapFont,
  measureBitmapText,
} from "../parse.js";
import { xmlRoot } from "./test-helpers.js";

// --- parsePuppet -------------------------------------------------------

test("parsePuppet: size/offset are 0 when the elements are absent, as in the original", () => {
  const p = parsePuppet(xmlRoot("<Puppet/>"));
  equal(p.sizeX, 0);
  equal(p.sizeY, 0);
  equal(p.cornerOffsetX, 0);
  equal(p.cornerOffsetY, 0);
  equal(p.scaleX, 1);
  equal(p.scaleY, 1);
  equal(p.attachments.size, 0);
  deepEqual(p.parts, []);
  deepEqual(p.anims, []);
});

test("parsePuppet: reads size/offset from child elements", () => {
  const p = parsePuppet(
    xmlRoot(
      "<Puppet><SizeX>64</SizeX><SizeY>96</SizeY><CornerOffsetX>-32</CornerOffsetX><CornerOffsetY>8</CornerOffsetY><ScaleX>0.85</ScaleX><ScaleY>0.9</ScaleY></Puppet>",
    ),
  );
  deepEqual(
    [p.sizeX, p.sizeY, p.cornerOffsetX, p.cornerOffsetY, p.scaleX, p.scaleY],
    [64, 96, -32, 8, 0.85, 0.9],
  );
});

test("parsePuppet: an attachment's <text> block, as the victory banner writes it", () => {
  const p = parsePuppet(
    xmlRoot(`<Puppet>
      <Attachment name="banner" translationX="3" translationY="-4">
        <text>
          <font type="config" name="victoryEffectFont" size="victoryEffectFontSize"/>
          <key type="localized">Victory!</key>
          <fillColor r="255" g="255" b="255" a="255"/>
          <fillGradient>
            <entry r="35" g="146" b="203" a="255" pos="0.1"/>
            <entry r="70" g="187" b="237" a="255" pos="0.9"/>
          </fillGradient>
          <outline r="167" g="30" b="30" a="255" width="2"/>
          <dropShadow offsetX="1.5" offsetY="1.5" alpha="1" brightness="0" blur="6"/>
        </text>
      </Attachment>
    </Puppet>`),
  );
  const text = p.attachments.get("banner")!.text!;
  equal(text.key, "Victory!");
  // A picture-less attachment still carries its own placement.
  deepEqual(
    [p.attachments.get("banner")!.texturePath, text.font.config],
    ["", true],
  );
  equal(text.font.name, "victoryEffectFont");
  equal(text.font.size, "victoryEffectFontSize");
  deepEqual(text.fill, { r: 255, g: 255, b: 255, a: 255 });
  deepEqual(text.gradient, [
    { color: { r: 35, g: 146, b: 203, a: 255 }, pos: 0.1 },
    { color: { r: 70, g: 187, b: 237, a: 255 }, pos: 0.9 },
  ]);
  deepEqual(text.outline, { r: 167, g: 30, b: 30, a: 255, width: 2 });
  deepEqual(text.shadow, {
    offsetX: 1.5,
    offsetY: 1.5,
    alpha: 1,
    brightness: 0,
    blur: 6,
  });
});

test("parsePuppet: a bare <text> gets white, unstyled defaults", () => {
  const p = parsePuppet(
    xmlRoot(`<Puppet>
      <Attachment name="plain"><text><font name="Blambot" size="40"/></text></Attachment>
    </Puppet>`),
  );
  const text = p.attachments.get("plain")!.text!;
  equal(text.key, "");
  equal(text.font.config, false);
  deepEqual(text.fill, { r: 255, g: 255, b: 255, a: 255 });
  deepEqual(text.gradient, []);
  equal(text.outline, null);
  equal(text.shadow, null);
});

test("parsePuppet: a <text> with nothing in it at all still parses", () => {
  const p = parsePuppet(
    xmlRoot(`<Puppet>
      <Attachment name="empty"><text/></Attachment>
      <Attachment name="loose">
        <text>
          <fillGradient><entry r="1" g="2" b="3"/></fillGradient>
          <outline/>
        </text>
      </Attachment>
    </Puppet>`),
  );
  const empty = p.attachments.get("empty")!.text!;
  deepEqual(empty.font, { config: false, name: "", size: "" });
  equal(empty.key, "");

  // Unstated channels are opaque white, an unstated stop sits at the top,
  // and an outline with no width is no outline once it's drawn.
  const loose = p.attachments.get("loose")!.text!;
  deepEqual(loose.gradient, [{ color: { r: 1, g: 2, b: 3, a: 255 }, pos: 0 }]);
  deepEqual(loose.outline, { r: 255, g: 255, b: 255, a: 255, width: 0 });
});

test("parsePuppet: an ordinary attachment has no text at all", () => {
  const p = parsePuppet(
    xmlRoot(
      '<Puppet><Attachment name="face" textureName="face.png"/></Puppet>',
    ),
  );
  equal(p.attachments.get("face")!.text, undefined);
});

test("parsePuppet: childNumber skips a non-numeric element and uses the next numeric one", () => {
  const p = parsePuppet(
    xmlRoot("<Puppet><SizeX>oops</SizeX><SizeX>77</SizeX></Puppet>"),
  );
  equal(p.sizeX, 77);
});

test("parsePuppet: childNumber falls back when every candidate is non-numeric", () => {
  const p = parsePuppet(xmlRoot("<Puppet><SizeY>nope</SizeY></Puppet>"));
  equal(p.sizeY, 0);
});

test("parsePuppet: attachment attributes parse, with per-attribute fallbacks", () => {
  const p = parsePuppet(
    xmlRoot(`<Puppet>
      <Attachment name="head" textureName="Head.png" rotation="90" translationX="3" translationY="-4"/>
      <Attachment name="bare"/>
      <Attachment name="blank" rotation="" translationX="x"/>
      <Attachment name="glow" puppetName="Effects/Glow" translationY="5"/>
    </Puppet>`),
  );
  deepEqual(p.attachments.get("head"), {
    name: "head",
    texturePath: "Head.png",
    rotation: 90,
    tx: 3,
    ty: -4,
  });
  // missing attrs -> "" / 0
  deepEqual(p.attachments.get("bare"), {
    name: "bare",
    texturePath: "",
    rotation: 0,
    tx: 0,
    ty: 0,
  });
  // empty string attr and NaN attr both -> fallback 0
  const blank = p.attachments.get("blank")!;
  equal(blank.rotation, 0);
  equal(blank.tx, 0);
  // a whole puppet in the attachment's place, with no texture
  deepEqual(p.attachments.get("glow"), {
    name: "glow",
    texturePath: "",
    rotation: 0,
    tx: 0,
    ty: 5,
    puppetName: "Effects/Glow",
  });
});

test("parsePuppet: attachments are found at any depth, parts only as direct children", () => {
  const p = parsePuppet(
    xmlRoot(`<Puppet>
      <Part type="Torso" bone="BoneTop" defaultAttachment="robe">
        <Replacement category="armor" attachment="plate"/>
        <Attachment name="nested" textureName="N.png"/>
      </Part>
      <Wrapper><Part type="Nope" bone="x" defaultAttachment="y"/></Wrapper>
    </Puppet>`),
  );
  equal(p.attachments.has("nested"), true); // getElementsByTagName reaches it
  equal(p.parts.length, 1); // the <Wrapper>'d Part is not a direct child
  deepEqual(p.parts[0].replacements, [
    { category: "armor", attachment: "plate" },
  ]);
});

test("parsePuppet: parts keep document order (== draw order)", () => {
  const p = parsePuppet(
    xmlRoot(`<Puppet>
      <Part type="A" bone="a" defaultAttachment=""/>
      <Part type="B" bone="b" defaultAttachment=""/>
      <Part type="C" bone="c" defaultAttachment=""/>
    </Puppet>`),
  );
  deepEqual(
    p.parts.map((x) => x.type),
    ["A", "B", "C"],
  );
});

test("parsePuppet: anim tags parse and sort by time; Time falls back to 0", () => {
  const p = parsePuppet(
    xmlRoot(`<Puppet>
      <Anim type="Attack" name="Civ/Dwarf/Attack01">
        <Tag Time="5" Type="PlaySound" Filename="hit.wav"/>
        <Tag Type="Attack" Part="MainHand" Attachment="axe" Bone="BoneHand">
          <Replacement category="weapon" attachment="mace"/>
        </Tag>
      </Anim>
    </Puppet>`),
  );
  equal(p.anims.length, 1);
  const [anim] = p.anims;
  equal(anim.type, "Attack");
  equal(anim.name, "Civ/Dwarf/Attack01");
  deepEqual(
    anim.tags.map((t) => t.time),
    [0, 5],
  ); // sorted, missing Time -> 0
  deepEqual(anim.tags[0].replacements, [
    { category: "weapon", attachment: "mace" },
  ]);
  equal(anim.tags[1].filename, "hit.wav");
});

test("parsePuppet: Anim without type/name yields empty strings", () => {
  const p = parsePuppet(xmlRoot("<Puppet><Anim/></Puppet>"));
  deepEqual([p.anims[0].type, p.anims[0].name], ["", ""]);
});

test("parsePuppet: every optional string attribute falls back to empty string when omitted", () => {
  const p = parsePuppet(
    xmlRoot(`<Puppet>
      <Attachment/>
      <Part>
        <Replacement/>
      </Part>
      <Anim><Tag/></Anim>
    </Puppet>`),
  );
  // <Attachment> with no name -> stored under ""
  deepEqual(p.attachments.get("")!.texturePath, "");
  // <Part> with no type/bone/defaultAttachment
  deepEqual(
    [p.parts[0].type, p.parts[0].bone, p.parts[0].defaultAttachment],
    ["", "", ""],
  );
  // <Replacement> with no category/attachment
  deepEqual(p.parts[0].replacements[0], { category: "", attachment: "" });
  // <Tag> with no Type/Part/Attachment/Bone/Filename, and no loop
  const tag = p.anims[0].tags[0];
  deepEqual(
    [tag.type, tag.part, tag.attachment, tag.bone, tag.filename, tag.loop],
    ["", "", "", "", "", false],
  );
});

test("parsePuppet: a tag's loop reads like the original's bool attributes - 'true' in any case or '1'", () => {
  const p = parsePuppet(
    xmlRoot(`<Puppet>
      <Anim type="Play" name="Effects/Victory01">
        <Tag Time="0" loop="true"/>
        <Tag Time="1" loop="TRUE"/>
        <Tag Time="2" loop="1"/>
        <Tag Time="3" loop="false"/>
        <Tag Time="4" loop="0"/>
        <Tag Time="5" loop="yes"/>
      </Anim>
    </Puppet>`),
  );
  deepEqual(
    p.anims[0].tags.map((t) => t.loop),
    [true, true, true, false, false, false],
  );
});

// --- parseClip --------------------------------------------------------

test("parseClip: name from attribute, or empty string when absent", () => {
  equal(parseClip(xmlRoot('<clip name="Idle01"/>')).name, "Idle01");
  equal(parseClip(xmlRoot("<clip/>")).name, "");
});

test("parseClip: frame attributes parse with fallbacks (scale defaults to 1)", () => {
  const clip = parseClip(
    xmlRoot(`<clip name="c">
      <node name="BoneRoot">
        <frame time="0" rotation="10" translationX="1" translationY="2" scaleX="0.5" scaleY="0.25"/>
        <frame time="0.5"/>
      </node>
    </clip>`),
  );
  const keys = clip.tracks.get("BoneRoot")!;
  deepEqual(keys[0], {
    time: 0,
    rot: 10,
    tx: 1,
    ty: 2,
    sx: 0.5,
    sy: 0.25,
    alpha: 256,
  });
  deepEqual(keys[1], {
    time: 0.5,
    rot: 0,
    tx: 0,
    ty: 0,
    sx: 1,
    sy: 1,
    alpha: 256,
  });
});

test("parseClip: keys sort by time and duration is the max last-key time across tracks", () => {
  const clip = parseClip(
    xmlRoot(`<clip>
      <node name="A"><frame time="9"/><frame time="1"/><frame time="4"/></node>
      <node name="B"><frame time="0"/><frame time="12"/></node>
    </clip>`),
  );
  deepEqual(
    clip.tracks.get("A")!.map((k) => k.time),
    [1, 4, 9],
  );
  equal(clip.duration, 12);
});

test("parseClip: a node with no frames is not added as a track", () => {
  const clip = parseClip(
    xmlRoot(
      '<clip><node name="Empty"/><node name="Real"><frame time="2"/></node></clip>',
    ),
  );
  equal(clip.tracks.has("Empty"), false);
  equal(clip.tracks.has("Real"), true);
  equal(clip.duration, 2);
});

test("parseClip: a node without a name key is stored under the empty string", () => {
  const clip = parseClip(
    xmlRoot('<clip><node><frame time="1"/></node></clip>'),
  );
  equal(clip.tracks.has(""), true);
});

// --- bitmap fonts (.fnt) --------------------------------------------------

const FNT = `info face="BlambotFXProHeavyBB" size=96 bold=0 padding=0,0,0,0 spacing=1,1
common lineHeight=97 base=72 scaleW=512 scaleH=256 pages=1 packed=0
page id=0 file="damageflyout-hd.png"
chars count=3
char id=52 x=10 y=20 width=30 height=40 xoffset=1 yoffset=17 xadvance=28 page=0 chnl=0 letter="4"
char id=50 x=40 y=20 width=26 height=40 xoffset=2 yoffset=17 xadvance=24 page=0 chnl=0 letter="2"
char id=32 x=0 y=0 width=0 height=0 xoffset=0 yoffset=0 xadvance=15 page=0 chnl=0 letter="space"
kernings count=1
kerning first=52 second=50 amount=-3
`;

test("parseBitmapFont: reads metrics, the page file, glyphs and kerning pairs", () => {
  const font = parseBitmapFont(FNT);
  equal(font.lineHeight, 97);
  equal(font.base, 72);
  // Quoted values survive intact - a naive split on "=" would keep the quotes.
  equal(font.pageFile, "damageflyout-hd.png");
  equal(font.glyphs.size, 3);
  deepEqual(font.glyphs.get(50), {
    x: 40,
    y: 20,
    width: 26,
    height: 40,
    xoffset: 2,
    yoffset: 17,
    xadvance: 24,
  });
  equal(font.kernings.get("52,50"), -3);
  // "kernings count=1" is a header, not a pair - only the real one is stored.
  equal(font.kernings.size, 1);
});

test("parseBitmapFont: tolerates a font with no page/common/kerning lines", () => {
  const font = parseBitmapFont(
    "char id=65 x=1 y=2 width=3 height=4 xadvance=5\n",
  );
  equal(font.lineHeight, 0);
  equal(font.base, 0);
  equal(font.pageFile, "");
  equal(font.kernings.size, 0);
  equal(font.glyphs.get(65)?.xadvance, 5);
  // Absent numeric attributes fall back to 0 rather than NaN.
  equal(font.glyphs.get(65)?.xoffset, 0);
});

test("parseBitmapFont: malformed page/char/kerning lines don't throw", () => {
  const font = parseBitmapFont(
    ["page id=0", "char x=1 y=2", "kerning amount=-3"].join("\n"),
  );
  // <page> with no file= -> empty page name rather than undefined.
  equal(font.pageFile, "");
  // A char with no id= lands under -1, keeping it out of every real lookup.
  equal(font.glyphs.has(-1), true);
  // Likewise a kerning pair with neither side named.
  equal(font.kernings.get("-1,-1"), -3);
});

test("parseBitmapFont: a non-numeric value falls back rather than becoming NaN", () => {
  const font = parseBitmapFont(
    "common lineHeight=huge base=72\nchar id=65 xadvance=nope\n",
  );
  equal(font.lineHeight, 0);
  equal(font.base, 72);
  equal(font.glyphs.get(65)?.xadvance, 0);
});

test("measureBitmapText: sums advances, applies kerning, skips unknown glyphs", () => {
  const font = parseBitmapFont(FNT);
  equal(measureBitmapText(font, ""), 0);
  equal(measureBitmapText(font, "4"), 28);
  equal(measureBitmapText(font, "42"), 49); // 28 + 24 - 3
  equal(measureBitmapText(font, "24"), 52); // no pair the other way round
  equal(measureBitmapText(font, "4Z2"), 52); // Z has no glyph; the pair breaks
});
