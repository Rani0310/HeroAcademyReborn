#!/usr/bin/env python3
"""Builds the Shardbound team's art out of the game's own.

    python3 re/scripts/build_shardbound.py [DATA_DIR]

DATA_DIR defaults to HeroAcademySteam/data in this repo. Everything written
is new and lives under Civ/Shardbound/ or is named UI/SB-* or
UI/Avatars/SB-*; no shipped file is changed. Needs Pillow and numpy.

The team is heroes turned to crystal, one from each older academy, and a
golem made of crystals. A puppet is a set of flat pictures hung on named
bones, and its clips only move bones, so each unit here is:

- a .Puppet copied from a shipped hero's, still naming that hero's own clip
  files (no clip is copied; the one new clip is their Resonance glow's);
- that hero's textures, recoloured to crystal, their `_Color` team-colour
  masks untouched;
- some parts swapped for, or grown over with, pieces of the shipped
  Crystal-*.png art. Those pieces keep their own `_Color` masks, so they
  take the player's colour the way the crystals on the board do.

The random facets are seeded by file name, so a rerun writes the same
pixels.
"""

import re
import sys
import zlib
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

REPO = Path(__file__).resolve().parents[2]
DATA = Path(sys.argv[1]) if len(sys.argv) > 1 else REPO / "HeroAcademySteam/data"
OUT = "Civ/Shardbound"

# Brightness (0-1) to colour. Dark ends stay near black, so the shipped
# art's drawn outlines survive.
SKIN = [(0, "070d16"), (0.16, "0d2b38"), (0.42, "1f7f80"), (0.68, "6fd6c0"), (1, "f4fffb")]
SLATE = [(0, "07080f"), (0.3, "262b47"), (0.6, "5a6592"), (1, "d5dcf4")]
GLASS = [(0, "08121f"), (0.25, "256a8a"), (0.55, "7fdbe6"), (1, "ffffff")]


def rgb(code):
    return np.array([int(code[i : i + 2], 16) for i in (0, 2, 4)], float)


def load(rel):
    """A shipped texture by the name data files use: its -hd twin if it has one."""
    path = DATA / rel
    hd = path.with_name(path.stem + "-hd" + path.suffix)
    for candidate in (hd, path):
        if candidate.exists():
            return Image.open(candidate).convert("RGBA")
    # The puppet XML doesn't always match the files' case.
    for candidate in path.parent.iterdir():
        if candidate.name.lower() in (hd.name.lower(), path.name.lower()):
            return Image.open(candidate).convert("RGBA")
    raise FileNotFoundError(rel)


def load_mask(rel):
    try:
        return load(rel.replace(".png", "_Color.png"))
    except FileNotFoundError:
        return None


def save(image, rel, mask=None):
    """Writes `rel` as the -hd and half-size pair every shipped sprite is."""
    for img, name in ((image, rel), (mask, rel.replace(".png", "_Color.png"))):
        if img is None:
            continue
        path = DATA / name
        path.parent.mkdir(parents=True, exist_ok=True)
        img.save(path.with_name(path.stem + "-hd.png"), optimize=True)
        half = (max(1, img.width // 2), max(1, img.height // 2))
        img.resize(half, Image.LANCZOS).save(path, optimize=True)


def facets(shape, seed, cell):
    """Flat-shaded random polygons: (shade -1..1, edge 0..1) per pixel."""
    h, w = shape
    rng = np.random.RandomState(seed)
    count = max(4, int(w * h / cell**2))
    pts = rng.rand(count, 2) * [w, h]
    shade = rng.rand(count) * 2 - 1
    yy, xx = np.mgrid[0:h, 0:w]
    dist = (xx[..., None] - pts[:, 0]) ** 2 + (yy[..., None] - pts[:, 1]) ** 2
    order = np.argsort(dist, axis=2)[..., :2]
    near = np.sqrt(np.take_along_axis(dist, order, axis=2))
    return shade[order[..., 0]], np.clip(1.3 - (near[..., 1] - near[..., 0]), 0, 1)


def crystallise(image, ramp, seed, cell=11, depth=0.13):
    """`image` recoloured along `ramp`, cut into facets, outline and alpha kept."""
    px = np.array(image).astype(float)
    lum = (px[..., :3] @ [0.299, 0.587, 0.114]) / 255
    shade, edge = facets(lum.shape, seed, cell)
    inside = np.clip((lum - 0.12) / 0.2, 0, 1)
    lum = np.clip(lum * 1.12 + inside * (shade * depth + edge * 0.16), 0, 1)
    stops = [s for s, _ in ramp]
    colours = np.array([rgb(c) for _, c in ramp])
    out = np.stack([np.interp(lum, stops, colours[:, i]) for i in range(3)], -1)
    return Image.fromarray(
        np.dstack([out, px[..., 3]]).round().astype("uint8"), "RGBA"
    )


# --- pieces cut from the shipped crystals -------------------------------


def piece(name, size, turn=0, flip=False):
    """
    Crystal-<name>, its picture and its colour mask, turned, stretched to
    `size` and given the dark outline the heroes are drawn with.
    """
    base, mask = load(f"Crystal-{name}.png"), load_mask(f"Crystal-{name}.png")
    # The two aren't always the same size to the pixel.
    canvas = Image.new("RGBA", base.size)
    canvas.paste(mask, (0, 0))
    box = base.getchannel("A").getbbox()
    pair = []
    for img in (base, canvas):
        img = img.crop(box)
        if flip:
            img = img.transpose(Image.FLIP_TOP_BOTTOM)
        pair.append(img.rotate(turn, expand=True, resample=Image.BICUBIC))
    # The whole crystals' masks are thin, the broken ones' nearly solid.
    thin = name.endswith("01") and not name.startswith("Lg")
    pair[1] = richer(pair[1], *((1.45, 1.9) if thin else (1.5, 1.0)))
    tight = pair[0].getchannel("A").getbbox()
    inner = (max(2, size[0] - 4), max(2, size[1] - 4))
    base, mask = (i.crop(tight).resize(inner, Image.LANCZOS) for i in pair)
    return outlined(base, mask, size)


def richer(mask, light, alpha):
    """
    A colour mask with its paint lightened and laid on thicker. On the board
    a crystal is mostly white with a light tint, which at a shard's size
    reads as plain white.
    """
    r, g, b, a = mask.split()
    lit = [c.point(lambda v: min(255, int(v * light))) for c in (r, g, b)]
    return Image.merge("RGBA", (*lit, a.point(lambda v: min(255, int(v * alpha)))))


def shard(size):
    """
    A straight-sided crystal spike, point up, filled with the big crystal's
    own facets: lit down its left face, dark down its right.
    """
    w, h = size[0] - 4, size[1] - 4
    scale = 4
    outline = [(0.42, 0), (0.98, 0.3), (0.86, 1), (0.14, 1), (0.02, 0.24)]
    ridge = [(0.42, 0), (0.98, 0.3), (0.86, 1), (0.5, 1), (0.55, 0.34)]

    def drawn(points):
        big = Image.new("L", (w * scale, h * scale))
        ImageDraw.Draw(big).polygon([(x * w * scale, y * h * scale) for x, y in points], fill=255)
        return big.resize((w, h), Image.LANCZOS)

    shape, dark = drawn(outline), np.array(drawn(ridge)) / 255
    box = (22, 14, 76, 68)
    paint = np.array(load("Crystal-Lg01_Color.png").crop(box).resize((w, h), Image.LANCZOS)).astype(float)
    paint[..., :3] = np.clip(paint[..., :3] * 1.5, 0, 255) * (1 - 0.35 * dark[..., None])
    paint[..., 3] = np.minimum(np.clip(paint[..., 3] * 1.7 + 40 * dark, 0, 235), np.array(shape))
    base = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    base.putalpha(shape)
    return outlined(base, Image.fromarray(paint.round().astype("uint8"), "RGBA"), size)


def outlined(base, mask, size):
    """`base` and `mask` centred in `size` with a 2px dark rim under them."""
    full = Image.new("RGBA", size)
    at = ((size[0] - base.width) // 2, (size[1] - base.height) // 2)
    full.paste(base, at)
    full_mask = Image.new("RGBA", size)
    full_mask.paste(mask, at)
    rim = full.getchannel("A").filter(ImageFilter.MaxFilter(5))
    # The picture under the mask is plain white; shade it so an untinted
    # one (a portrait, a dock tile) still reads as cut glass.
    out = Image.new("RGBA", size, (8, 16, 28, 0))
    out.putalpha(rim)
    out.alpha_composite(full)
    return out, full_mask


def blade(size):
    """A long crystal, point up, on what's left of the handle's length."""
    w, h = size
    top, mask = shard((max(11, int(w * 0.8)), int(h * 0.8)))
    img, col = Image.new("RGBA", size), Image.new("RGBA", size)
    grip = ImageDraw.Draw(img)
    cx = w // 2
    grip.rectangle([cx - 4, int(h * 0.7), cx + 3, h - 1], fill=(8, 16, 28, 255))
    grip.rectangle([cx - 2, int(h * 0.7), cx + 1, h - 3], fill=(70, 80, 120, 255))
    at = ((w - top.width) // 2, 0)
    img.alpha_composite(top, at)
    col.alpha_composite(mask, at)
    return img, col


def fitted(original, name, turn=0, flip=False, grow=1.0):
    """
    Crystal-<name> in place of `original`: same canvas, over the same part
    of it, so the puppet's attachment offsets still hold.
    """
    x0, y0, x1, y1 = original.getchannel("A").getbbox()
    w, h = x1 - x0, y1 - y0
    gw, gh = int(w * grow), int(h * grow)
    img, mask = piece(name, (gw, gh), turn, flip)
    # Grown past the canvas: widen it evenly, which keeps its centre.
    pad = max(0, gw - original.width, gh - original.height) + 4
    size = (original.width + 2 * pad, original.height + 2 * pad)
    at = (pad + (x0 + x1 - gw) // 2, pad + (y0 + y1 - gh) // 2)
    out, col = Image.new("RGBA", size), Image.new("RGBA", size)
    out.paste(img, at)
    col.paste(mask, at)
    return out, col


# --- puppets ------------------------------------------------------------


class Puppet:
    def __init__(self, source, name):
        self.name = name
        self.folder = f"{OUT}/{name}/Textures"
        text = (DATA / f"{source}.Puppet").read_text("utf-8", "replace")
        self.xml = re.sub(r"[ \t]*<!--.*?-->[ \t]*\n?", "", text, flags=re.S)
        self.path = f"{OUT}/{name}/SB-{name}"

    def textures(self):
        """(attachment name, texture path) for each of the hero's own pictures."""
        found = re.findall(
            r"<Attachment\s+name='([^']*)'\s+textureName='([^']*)'", self.xml
        )
        return [(n, t) for n, t in found if "/" in t]

    def retexture(self, name, old, image, mask):
        new = f"{self.folder}/SB-{re.sub(r'^[A-Za-z]+-', '', name)}.png"
        save(image, new, mask)
        self.xml = re.sub(
            rf"(name='{re.escape(name)}'\s+textureName=')[^']*", rf"\g<1>{new}", self.xml
        )

    def recolour(self, ramp_of, swaps):
        """Every texture through crystallise(), or whatever `swaps` makes for it."""
        for name, tex in self.textures():
            image = load(tex)
            for pattern, make in swaps:
                if re.search(pattern, name):
                    self.retexture(name, tex, *make(image))
                    break
            else:
                ramp = ramp_of(name)
                seed = zlib.crc32(name.encode())
                self.retexture(
                    name, tex, crystallise(image, ramp, seed), load_mask(tex)
                )

    def grow(self, part, bone, shards, before=None):
        """
        Hangs crystal shards on `bone`, drawn just before the part type
        `before` (behind everything when None is given: after the shadow).
        `shards`: (size, turn, x, y) each, in puppet units, y up.
        """
        attachments, parts = "", ""
        for i, (size, turn, x, y) in enumerate(shards):
            name = f"SB_{part}{i + 1}"
            tex = f"{self.folder}/SB-{part}{i + 1}.png"
            picture, mask = shard(size)
            save(picture, tex, mask)
            attachments += (
                f"      <Attachment name='{name}' textureName='{tex}' "
                f"rotation='{turn}' translationX='{x}' translationY='{y}'/>\n"
            )
            parts += f"   <Part type='{part}{i + 1}' bone='{bone}' defaultAttachment='{name}'/>\n"
        self.xml = re.sub(r"[ \t]*</Attachments>", lambda m: attachments + m.group(0), self.xml, 1)
        if before is None:
            anchor = r"(<Part type='Shadow'[^>]*/>[ \t]*\n)"
            self.xml = re.sub(anchor, lambda m: m.group(1) + parts, self.xml, 1)
        else:
            anchor = rf"([ \t]*<Part type='{before}')"
            assert re.search(anchor, self.xml), before
            self.xml = re.sub(anchor, lambda m: parts + m.group(1), self.xml, 1)

    def sub(self, pattern, new):
        self.xml, n = re.subn(pattern, new, self.xml)
        assert n, f"{self.name}: nothing matches {pattern}"

    def write(self):
        # Crystal rings when it's hit; the voice under it was the old hero's.
        self.xml = re.sub(r'(Type="PlaySound" Filename=")(?:Game_Damage_Opponent|ORC_Damage|DWF_Damage)"', r'\1Damage_Crystal"', self.xml)
        header = (
            "<!-- Written by re/scripts/build_shardbound.py. The clips are the\n"
            "     shipped hero's own; only the pictures are this team's. -->\n"
        )
        path = DATA / f"{self.path}.Puppet"
        path.write_text(header + re.sub(r"\n\s*\n+", "\n", self.xml.replace("\r", "")), "utf-8")


def ramp_by(skin, glass):
    def pick(name):
        if re.search(glass, name):
            return GLASS
        return SKIN if re.search(skin, name) else SLATE

    return pick


def build_guard():
    p = Puppet("Civ/Human/Fighter/Hum-Fi", "Guard")
    p.recolour(
        ramp_by(r"Head|Eyes(?!Helm)|Forearm", r"Shield"),
        [(r"Sword", lambda im: blade(im.size))],
    )
    p.grow("Spine", "BoneRobeTop", [((30, 74), 34, -36, 34), ((26, 58), 62, -44, 8), ((24, 58), 10, -16, 46)])
    p.grow("Pauldron", "BoneRArm", [((18, 40), 24, -14, 20)], before="RForearm")
    p.write()


def build_lancer():
    p = Puppet("Civ/DarkElf/Impaler/DE-Impaler", "Lancer")
    p.recolour(ramp_by(r"Head|Eyes(?!Helm)|Arm|Shoulder", r"Helm"), [(r"Harpoon", lambda im: blade(im.size))])
    p.grow("Crest", "BoneHead", [((18, 50), 6, -6, 56), ((16, 42), 32, -26, 46), ((14, 36), -20, 12, 52)], before="Head")
    p.sub(r"Effects/FX-ImpalerAtk", f"{OUT}/Effects/FX-LancerAtk")
    p.write()


def build_caller():
    p = Puppet("Civ/Orcs/Witch/Orc-Witch", "Caller")
    p.recolour(ramp_by(r"Head|Eyes|Arm|Shoulder(?!Spike)", r"Staff"), [])
    p.sub("spikearmor", "armor")
    p.sub(r"Civ/Orcs/Effects/FX-WitchGlow", f"{OUT}/Effects/FX-CallerGlow")
    p.grow("Mantle", "BoneRobeTop", [((28, 78), 34, -38, 40), ((24, 60), 60, -46, 12), ((22, 62), 12, -22, 50)])
    p.write()


def build_resonator():
    p = Puppet("Civ/Dwarf/Engineer/Dwf-Engineer", "Resonator")
    p.recolour(ramp_by(r"Head|Eyes|Arm|Shoulder", r"Wrench|Goggles"), [])
    p.grow("Tiara", "BoneHead", [((18, 50), 0, 2, 52), ((15, 38), 24, -18, 44), ((15, 38), -24, 22, 44)], before="Head")
    p.write()


def build_colossus():
    p = Puppet("Civ/Orcs/Chieftain/Orc-Chieftain", "Colossus")

    def use(name, **kw):
        return lambda im: fitted(im, name, **kw)

    p.recolour(
        lambda name: GLASS,
        [
            (r"Sword", lambda im: blade(im.size)),
            (r"Hairtie", lambda im: (Image.new("RGBA", im.size), None)),
            (r"Banner", lambda im: shard(im.size)),
            (r"TorsoTop", use("LgDmg01", grow=1.12)),
            (r"TorsoBottom", use("LgBreak02", grow=1.05)),
            (r"RShoulder", use("LgBreak04", turn=-25)),
            (r"LShoulder", use("LgBreak03")),
            (r"RArm", use("LgBreak04", turn=15)),
            (r"LArm", use("LgBreak02", turn=30)),
            (r"Leg", use("LgBreak05")),
            (r"Head(Hurt|Sad)", use("LgDmg03", grow=0.95)),
            (r"Head(Yell|Enrage)", use("LgDmg02", grow=0.95)),
            (r"Head", use("Med01", grow=0.95)),
        ],
    )
    p.sub("spikearmor", "armor")
    p.grow("Ridge", "BoneRobeTop", [((34, 88), 32, -36, 42), ((28, 70), 8, -10, 58), ((28, 64), 60, -46, 12)])
    p.write()


# --- effects, the spire and the items ------------------------------------

CYAN = (92, 214, 214)


def tinted(image, mask, colour=CYAN):
    """`image` with its colour mask painted in for good, as the client does it live."""
    px = np.array(mask).astype(float)
    px[..., :3] *= np.array(colour) / 255
    out = image.copy()
    out.alpha_composite(Image.fromarray(px.round().astype("uint8"), "RGBA"))
    return out


def recoloured_effect(source, name, scale=None):
    """A shipped effect puppet on its own clip, with its pictures through GLASS."""
    text = (DATA / f"{source}.Puppet").read_text("utf-8", "replace")
    xml = re.sub(r"[ \t]*<!--.*?-->[ \t]*\n?", "", text, flags=re.S)
    for tex in sorted(set(re.findall(r"textureName='([^']+/[^']+)'", xml))):
        new = f"{OUT}/Effects/Textures/SB-{tex.rsplit('/', 1)[1]}"
        picture = load(tex)
        # No facets: these are glows, not solid things.
        save(crystallise(picture, GLASS, 1, cell=400, depth=0), new)
        xml = xml.replace(f"'{tex}'", f"'{new}'")
    if scale:
        xml = re.sub(r"[ \t]*<Scale[XY]>[^<]*</Scale[XY]>[ \t]*\n?", "", xml)
        size = f"   <ScaleX>{scale}</ScaleX>\n   <ScaleY>{scale}</ScaleY>\n"
        xml = re.sub(r"[ \t]*<Attachments>", lambda m: size + m.group(0), xml, 1)
    folder = DATA / OUT / "Effects"
    (folder / f"{name}.Puppet").write_text(xml.replace("\r", ""), "utf-8")
    (folder / f"FX-{name}.EffectGroup").write_text(
        f'<EffectGroup>\n   <Puppet Filename="{OUT}/Effects/{name}"/>\n</EffectGroup>\n', "utf-8"
    )


def build_resonance():
    """The glow under a unit Resonance is helping: the paladin's, in teal, on a clip of its own.

    Hers fades out for most of its loop. This one has to say at a glance
    whether the bonus is on, so it only dims.
    """
    tex = f"{OUT}/Effects/Textures/SB-ResonanceGlow.png"
    shape = np.array(load("Civ/Dwarf/Effects/Textures/PaladinAura_Glow.png"))
    shape[..., :3] = (40, 235, 215)
    save(Image.fromarray(shape, "RGBA"), tex)
    folder = DATA / OUT / "Effects"
    clip = f"{OUT}/Effects/Resonance"
    (folder / "Resonance.Puppet").write_text(
        f"""<puppet>
   <SizeX>100</SizeX>
   <SizeY>120</SizeY>
   <CornerOffsetX>5</CornerOffsetX>
   <CornerOffsetY>15</CornerOffsetY>
   <Attachments>
      <Attachment name='Glow' textureName='{tex}' rotation='0.0' translationX='0.0' translationY='0.0'/>
   </Attachments>
   <Part type='Glow' bone='BoneGlow' defaultAttachment='Glow'/>
   <Anim type='Play' name='{clip}'/>
   <Anim type='Idle' name='{clip}'/>
</puppet>
""",
        "utf-8",
    )
    # Two seconds, there and back, eased: (time, how bright).
    frames = [(i / 10, (1 - np.cos(np.pi * i / 10)) / 2) for i in range(21)]
    rows = "\n".join(
        f"      <frame time='{t:.1f}' rotation='0.0' translationX='0.0' translationY='12.842'"
        f" scaleX='{0.88 + 0.08 * k:.3f}' scaleY='{0.36 + 0.04 * k:.3f}' alpha='{round(120 + 110 * k)}'"
        " tintRed='255' tintGreen='255' tintBlue='255'/>"
        for t, k in frames
    )
    (folder / "Resonance.PuppetAnim").write_text(
        f"<anim name='Resonance'>\n   <node name='BoneGlow'>\n{rows}\n   </node>\n</anim>\n", "utf-8"
    )


def build_effects():
    recoloured_effect(
        "Effects/PhantomSpawn01",
        "Implosion",
        scale=2.6,
    )
    build_resonance()
    for name in ("ImpalerAtk01", "ImpalerAtkBig01", "ImpalerAtkImpact01"):
        recoloured_effect(f"Effects/{name}", name.replace("Impaler", "Lancer"))
    for name in ("WitchAtk01", "WitchAtkBig01", "WitchGlowAtk01", "WitchGlowAtkBig01"):
        recoloured_effect(f"Civ/Orcs/Effects/{name}", name.replace("Witch", "Caller"))


def cluster(size, shards):
    """Several shards in one picture. `shards`: (w, h, turn, x, y) - x, y the foot, as shares of `size`."""
    img, col = Image.new("RGBA", size), Image.new("RGBA", size)
    for w, h, turn, x, y in shards:
        for part, target in zip(shard((w, h)), (img, col)):
            # Turned about its foot: rotate on a canvas centred there.
            r = int(np.hypot(w, h)) + 2
            room = Image.new("RGBA", (2 * r, 2 * r))
            room.paste(part, (r - w // 2, r - h))
            room = room.rotate(turn, resample=Image.BICUBIC)
            at = (int(x * size[0]) - r, int(y * size[1]) - r)
            layer = Image.new("RGBA", size)
            layer.paste(room, at)
            if target is col:
                # A shard in front hides the paint of those behind it.
                col.paste(Image.new("RGBA", size), mask=solid)
            else:
                solid = layer.getchannel("A")
            target.alpha_composite(layer)
    return img, col


WHOLE = [
    (26, 62, 40, 0.4, 0.92),
    (26, 60, -42, 0.6, 0.92),
    (30, 82, 20, 0.42, 0.94),
    (30, 76, -22, 0.6, 0.94),
    (40, 104, 0, 0.5, 0.97),
]
CRACKED = [
    (26, 34, 40, 0.4, 0.92),
    (26, 60, -42, 0.6, 0.92),
    (30, 44, 20, 0.42, 0.94),
    (40, 70, 0, 0.5, 0.97),
]


def build_spire():
    """The small board crystal's puppet with a cluster of shards in its cup."""
    source = "Civ/Human/Crystal/CrystalSmall"
    xml = (DATA / f"{source}.Puppet").read_text("utf-8", "replace").replace("\r", "")
    xml = re.sub(r"[ \t]*<!--.*?-->[ \t]*\n?", "", xml, flags=re.S)
    for name, old, shards in (("Whole", "Crystal-Lg01", WHOLE), ("Cracked", "Crystal-LgDmg02", CRACKED)):
        tex = f"{OUT}/Spire/Textures/SB-Spire{name}.png"
        img, col = cluster((150, 118), shards)
        save(img, tex, col)
        xml = xml.replace(f"textureName='{old}.png'", f"textureName='{tex}'")
    # Bigger than the small crystal, and up on the line the heroes' feet are
    # on: that crystal never lies in a dock, where it would hang below it.
    for tag, value in (("ScaleX", 0.75), ("ScaleY", 0.75), ("CornerOffsetY", 16)):
        xml = re.sub(f"<{tag}>[^<]*<", f"<{tag}>{value}<", xml)
    (DATA / OUT / "Spire").mkdir(parents=True, exist_ok=True)
    (DATA / OUT / "Spire/SB-Spire.Puppet").write_text(xml, "utf-8")


def gear(name, image):
    """A dock tile's one-picture puppet, on the clip every one of them uses."""
    tex = f"{OUT}/Gear/Textures/SB-{name}.png"
    save(image, tex)
    (DATA / OUT / f"Gear/SB-{name}.Puppet").write_text(
        f"""<puppet>
   <SizeX>30</SizeX>
   <SizeY>40</SizeY>
   <CornerOffsetX>-5</CornerOffsetX>
   <CornerOffsetY>-40</CornerOffsetY>
   <Attachments>
      <Attachment name='SB_{name}' textureName='{tex}' rotation='0.0' translationX='0.0' translationY='8.0'/>
   </Attachments>
   <Part type='SB_{name}' bone='BoneGear' defaultAttachment='SB_{name}'/>
   <Anim type='Idle' name='Gear/Gear01'/>
   <Anim type='IdleFull' name='Gear/Gear01'/>
   <Anim type='IdleWeak' name='Gear/Gear01'/>
</puppet>
""",
        "utf-8",
    )
    return image


def lodestone():
    """A crystal with the four arrows of its pull around it."""
    img = Image.new("RGBA", (92, 92))
    gem = tinted(*piece("Med01", (56, 52)))
    img.alpha_composite(gem, (18, 20))
    draw = ImageDraw.Draw(img)
    for sx in (-1, 1):
        for sy in (-1, 1):
            tip, tail = (46 + sx * 29, 46 + sy * 27), (46 + sx * 42, 46 + sy * 40)
            head = [tip, (tip[0] + sx * 13, tip[1]), (tip[0], tip[1] + sy * 13)]
            draw.line([tip, tail], fill=(8, 16, 28, 255), width=9)
            draw.polygon(head, fill=(8, 16, 28, 255), outline=(8, 16, 28, 255))
            draw.line([(tip[0] + sx * 3, tip[1] + sy * 3), tail], fill=(190, 255, 246, 255), width=4)
            inset = [(tip[0] + sx * 2, tip[1] + sy * 2), (tip[0] + sx * 9, tip[1] + sy * 2), (tip[0] + sx * 2, tip[1] + sy * 9)]
            draw.polygon(inset, fill=(190, 255, 246, 255))
    return img


def build_items():
    lance = tinted(*shard((22, 76))).rotate(-90, expand=True)
    save(lance, f"{OUT}/Lancer/Textures/SB-LanceProjectile.png")
    plate = crystallise(load("Civ/Orcs/SpikeArmor.png"), GLASS, 3, cell=14, depth=0.18)
    draught = crystallise(load("Civ/Shaolin/ShaolinPotion.png"), GLASS, 5, cell=400, depth=0)
    return {
        "PrismPlate": gear("PrismPlate", plate),
        "Draught": gear("Draught", draught),
        "Lodestone": gear("Lodestone", lodestone()),
    }


# --- cards, portraits and the emblem ------------------------------------


def still(puppet, scale=1.0, colour=(70, 150, 200)):
    """The first frame of a puppet's Idle, drawn as the client's poseAt does."""
    xml = (DATA / f"{puppet}.Puppet").read_text("utf-8")
    clip = re.search(r"<Anim type='Idle' name='([^']*)'", xml).group(1)
    anim = (DATA / f"{clip}.PuppetAnim").read_text("utf-8", "replace")
    bones = {}
    for bone, frame in re.findall(r"<node name='(\w+)'>\s*<frame ([^>]*)/>", anim):
        bones[bone] = {k: float(v) for k, v in re.findall(r"(\w+)='([^']*)'", frame)}
    looks = {
        n: (t, float(r), float(x), float(y))
        for n, t, r, x, y in re.findall(
            r"<Attachment\s+name='([^']*)'\s+textureName='([^']*)'\s+rotation='([^']*)'"
            r"\s+translationX='([^']*)'\s+translationY='([^']*)'",
            xml,
        )
    }
    side = int(400 * scale)
    out = Image.new("RGBA", (side, side))

    def matrix(*rows):
        return np.array([*rows, [0, 0, 1]], float)

    def turn(deg):
        a = np.radians(deg)
        return matrix([np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0])

    for bone, name in re.findall(r"<Part type='[^']*' bone='(\w+)' defaultAttachment='([^']+)'", xml):
        if name == "Shadow" or bone not in bones or not bones[bone]["scaleX"] * bones[bone]["scaleY"] * bones[bone].get("alpha", 255):
            continue
        key, (tex, rot, ax, ay) = bones[bone], looks[name]
        picture, mask = load(tex), load_mask(tex)
        for layer in filter(None, (picture, mask and tinted(Image.new("RGBA", mask.size), mask, colour))):
            full = (
                matrix([scale, 0, side / 2], [0, scale, side * 0.8])
                @ matrix([1, 0, key["translationX"]], [0, 1, -key["translationY"]])
                @ turn(key["rotation"])
                @ matrix([key["scaleX"], 0, 0], [0, key["scaleY"], 0])
                @ matrix([1, 0, ax], [0, 1, -ay])
                @ turn(-rot)
                @ matrix([1, 0, -layer.width / 2], [0, 1, -layer.height / 2])
            )
            back = np.linalg.inv(full)
            drawn = layer.transform((side, side), Image.AFFINE, back[:2].flatten(), Image.BICUBIC)
            out.alpha_composite(drawn)
    return out.crop(out.getchannel("A").getbbox())


def blank_card():
    """The stone-plinth card behind every shipped unit's picture: what most of them agree on."""
    cards = [
        np.array(Image.open(f).convert("RGBA"))
        for f in sorted((DATA / "UI").glob("*RaceStats*-hd.png"))
        if not f.name.startswith(("SB-", "WW-", "SC-"))
    ]
    cards = [c for c in cards if c.shape == (150, 150, 4)]
    card = np.median(cards, axis=0)
    # What is left of the figures: a smudge over the wall, and the plinth's
    # back edge. Each row there is even across, so its clean ends fill it.
    card[25:97, 37:106] = card[25:97, 36:37]
    share = np.linspace(0, 1, 57)[None, :, None]
    card[97:108, 47:104] = card[97:108, 46:47] * (1 - share) + card[97:108, 104:105] * share
    return Image.fromarray(card.astype("uint8"), "RGBA")


def save_ui(image, rel):
    """UI art: its -hd at full size, and the plain name at half of it."""
    path = DATA / "UI" / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    kw = {"quality": 92} if path.suffix == ".jpg" else {}
    half = image.resize((image.width // 2, image.height // 2), Image.LANCZOS)
    for img, target in ((image, path.with_name(path.stem + "-hd" + path.suffix)), (half, path)):
        (img.convert("RGB") if path.suffix == ".jpg" else img).save(target, **kw)


def on_card(card, figure, foot=118, tallest=100):
    out = card.copy()
    if figure.height > tallest or figure.width > 118:
        k = min(tallest / figure.height, 118 / figure.width)
        figure = figure.resize((int(figure.width * k), int(figure.height * k)), Image.LANCZOS)
    out.alpha_composite(figure, (max(0, 77 - figure.width // 2), foot - figure.height))
    return out


def framed(figure, side=256):
    """`figure` on the avatars' blue-grey backdrop inside their black frame."""
    yy, xx = np.mgrid[0:side, 0:side]
    glow = np.clip(1 - np.hypot(xx - side / 2, yy - side * 0.55) / (side * 0.75), 0, 1)[..., None]
    back = rgb("16232f") * (1 - glow) + rgb("6fb7bd") * glow
    out = Image.fromarray(back.astype("uint8"), "RGB").convert("RGBA")
    out.alpha_composite(figure, ((side - figure.width) // 2, side - 14 - figure.height))
    ImageDraw.Draw(out).rectangle([0, 0, side - 1, side - 1], outline=(0, 0, 0, 255), width=6)
    return out


def build_ui(items):
    card = blank_card()
    units = ("Guard", "Lancer", "Caller", "Resonator", "Colossus")
    for unit in units:
        save_ui(on_card(card, still(f"{OUT}/{unit}/SB-{unit}")), f"SB-RaceStats_{unit}.png")
    # The shipped portraits are painted at four times a puppet's size, so
    # the four turned heroes' are recoloured rather than blown up from it.
    for unit, hero in (("Guard", "Knight"), ("Lancer", "Impaler"), ("Caller", "Witch"), ("Resonator", "Engineer")):
        portrait = load(f"UI/Avatars/{hero}_v1.jpg")
        save_ui(crystallise(portrait, SKIN, zlib.crc32(unit.encode()), cell=34), f"Avatars/SB-{unit}.jpg")
    colossus = still(f"{OUT}/Colossus/SB-Colossus", 1.75)
    save_ui(framed(colossus.crop(colossus.getbbox())), "Avatars/SB-Colossus.jpg")

    spire = tinted(*cluster((150, 118), WHOLE))
    for name, picture in {**items, "Spire": spire}.items():
        picture = picture.crop(picture.getchannel("A").getbbox())
        save_ui(on_card(card, picture, foot=112, tallest=84), f"SB-RaceStats_{name}.png")
        k = 190 / max(picture.size)
        big = picture.resize((int(picture.width * k), int(picture.height * k)), Image.LANCZOS)
        save_ui(framed(big), f"Avatars/SB-{name}.jpg")

    emblem = Image.new("RGBA", (256, 256))
    mark = tinted(*cluster((256, 230), [(w * 2 - 6, int(h * 1.95), t, x, y) for w, h, t, x, y in WHOLE]))
    mark = mark.crop(mark.getchannel("A").getbbox())
    mark.thumbnail((190, 190), Image.LANCZOS)
    emblem.alpha_composite(mark, ((256 - mark.width) // 2, (256 - mark.height) // 2))
    save_ui(emblem, "SB-Emblem.png")
    save_ui(emblem.resize((78, 78), Image.LANCZOS), "SB-Symbol.png")
    save_ui(on_card(card, emblem.resize((96, 96), Image.LANCZOS), foot=120), "SB-RaceStats_Resonance.png")
    save_ui(framed(emblem.resize((230, 230), Image.LANCZOS)).resize((128, 128), Image.LANCZOS), "SB-RaceIcon.png")


def main():
    for build in (build_guard, build_lancer, build_caller, build_resonator, build_colossus):
        build()
    build_effects()
    build_spire()
    build_ui(build_items())


if __name__ == "__main__":
    main()
