#!/usr/bin/env python3
"""Builds the Wildwood team's art: new parts on the game's own skeletons.

    python3 re/scripts/build_wildwood.py [DATA_DIR]

DATA_DIR defaults to HeroAcademySteam/data in this repo. Everything written is
new and lives under Civ/Wildwood/ or is named UI/WW-* or UI/Avatars/WW-*; no
shipped file is changed. Needs Pillow and numpy.

The team is the forest behind the Academy, woken up. A puppet is a set of flat
pictures hung on named bones, and its clips only move bones, so each hero here
is a shipped hero's .Puppet - its clips, their timing and their sounds - with
other pictures hung on it. Heads, faces, weapons and whatever makes the outline
are drawn from scratch with ink.py; arms, legs and cloth that suit are the
shipped ones dyed. The Sapling and the effects have clips of their own, written
here.
"""

import re
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import ink
from build_shardbound import DATA, blank_card, load, load_mask, on_card, save, save_ui, still, tinted
from ink import SS, Art, glow, leaf, mushroom, oval, ribbon, thorn

OUT = "Civ/Wildwood"
# What this team's files are named by and which script made them: build_sunscour.py
# draws its own team with the same tools, and sets these (and OUT) for itself.
PREFIX = "WW"
SCRIPT = "build_wildwood.py"
BLUE = (80, 150, 230)

# Brightness (0-1) to colour, for dyeing shipped parts. Dark ends stay near
# black, so their drawn outlines survive.
FUR = [(0, "0d0705"), (0.2, "4a2a17"), (0.45, "94572f"), (0.7, "c98d57"), (1, "f8e0b6")]
FOX = [(0, "0f0705"), (0.2, "5c2710"), (0.45, "c4601f"), (0.7, "ee9a48"), (1, "ffe9c0")]
BARK = [(0, "0d0806"), (0.25, "4a3422"), (0.5, "80603d"), (0.75, "b89564"), (1, "f1dfb4")]
STALK = [(0, "100c08"), (0.25, "6d5a3f"), (0.5, "bda67c"), (0.75, "e6d6ad"), (1, "fffaea")]
SPROUT = [(0, "0a0f07"), (0.25, "3d5a28"), (0.5, "7fa04c"), (0.75, "bfd588"), (1, "f8fbdf")]


def dye(image, ramp, only=None):
    """`image` through `ramp` by brightness; `only` keeps it to hues (degrees) from..to."""
    px = np.array(image).astype(float)
    top, low = px[..., :3].max(-1), px[..., :3].min(-1)
    lum = np.clip((px[..., :3] @ [0.299, 0.587, 0.114]) / 255 * 1.08, 0, 1)
    stops = [s for s, _ in ramp]
    colours = np.array([[int(c[i : i + 2], 16) for i in (0, 2, 4)] for _, c in ramp], float)
    out = np.stack([np.interp(lum, stops, colours[:, i]) for i in range(3)], -1)
    share = np.ones(lum.shape)
    if only:
        r, g, b = px[..., 0], px[..., 1], px[..., 2]
        span = np.maximum(top - low, 1e-6)
        hue = np.where(top == r, (g - b) / span % 6, np.where(top == g, (b - r) / span + 2, (r - g) / span + 4)) * 60
        colourful = np.clip((top - low) / np.maximum(top, 1) * 5 - 0.4, 0, 1)
        share = ((hue >= only[0]) & (hue <= only[1])) * colourful
    out = px[..., :3] * (1 - share[..., None]) + out * share[..., None]
    return Image.fromarray(np.dstack([out, px[..., 3]]).round().astype("uint8"), "RGBA")


class Puppet:
    """A shipped hero's puppet, having its pictures swapped one by one."""

    def __init__(self, source, name):
        self.name = name
        self.folder = f"{OUT}/{name}/Textures"
        text = (DATA / f"{source}.Puppet").read_text("utf-8", "replace").replace("\r", "")
        self.xml = re.sub(r"[ \t]*<!--.*?-->[ \t]*\n?", "", text, flags=re.S)
        self.path = f"{OUT}/{name}/{PREFIX}-{name}"

    def looks(self):
        """{attachment: (texture, rotation, x, y)}"""
        found = re.findall(
            r"<Attachment\s+name='([^']*)'\s+textureName='([^']*)'\s+rotation='([^']*)'"
            r"\s+translationX='([^']*)'\s+translationY='([^']*)'",
            self.xml,
        )
        return {n: (t, float(r), float(x), float(y)) for n, t, r, x, y in found}

    def full(self, short):
        """The attachment whose name ends in `_short`."""
        names = [n for n in self.looks() if n == short or n.endswith("_" + short)]
        assert len(names) == 1, (self.name, short, names)
        return names[0]

    def pivot(self, short):
        """Where the bone is in a shipped picture, in its own pixels."""
        tex, rot, x, y = self.looks()[self.full(short)]
        image = load(tex)
        a = np.radians(rot)
        dx, dy = -x, y
        return (
            image.width / 2 + dx * np.cos(a) - dy * np.sin(a),
            image.height / 2 + dx * np.sin(a) + dy * np.cos(a),
        )

    def over(self, short, ramp=None, only=None, pad=0):
        """A shipped picture, dyed, to draw on top of - `pad` more room round it."""
        tex = self.looks()[self.full(short)][0]
        image = load(tex)
        return Art.over(dye(image, ramp, only) if ramp else image, load_mask(tex), pad, self.name + short)

    def put(self, short, art, pivot=None, pad=0):
        """
        Hangs `art` in the place of a shipped picture, at the shipped turn,
        with the bone at `pivot` in the space it was drawn in. Without one,
        it's the shipped picture's own spot, `pad` further in.
        """
        name = self.full(short)
        _, rot, _, _ = self.looks()[name]
        px, py = [c * art.zoom for c in pivot] if pivot else [c + pad for c in self.pivot(short)]
        new = f"{self.folder}/{PREFIX}-{short}.png"
        picture, mask = art.done()
        save(picture, new, mask)
        a = np.radians(-rot)
        dx, dy = px - art.w / 2, py - art.h / 2
        x, y = -(dx * np.cos(a) - dy * np.sin(a)), dx * np.sin(a) + dy * np.cos(a)
        self.xml = re.sub(
            rf"<Attachment\s+name='{re.escape(name)}'[^>]*/>",
            f"<Attachment name='{name}' textureName='{new}' rotation='{rot:g}' translationX='{x:.3f}' translationY='{y:.3f}'/>",
            self.xml,
        )

    def dyed(self, ramp, *shorts, only=None):
        for short in shorts:
            self.put(short, self.over(short, ramp, only))

    def blank(self, *types):
        """Parts of these types come off the puppet altogether."""
        for part in types:
            self.xml, n = re.subn(rf"[ \t]*<Part\s+type='{part}'[^>]*?(/>|>.*?</Part>)[ \t]*\n?", "", self.xml, flags=re.S)
            assert n, (self.name, part)

    def add(self, part, bone, art, pivot, before=None, turn=0):
        """A part no shipped hero has, drawn just before the part `before` (or right on the shadow)."""
        name, new = f"{PREFIX}_{part}", f"{self.folder}/{PREFIX}-{part}.png"
        picture, mask = art.done()
        save(picture, new, mask)
        x, y = art.w / 2 - pivot[0] * art.zoom, pivot[1] * art.zoom - art.h / 2
        tag = f"<Attachment name='{name}' textureName='{new}' rotation='{turn}' translationX='{x:.3f}' translationY='{y:.3f}'/>"
        self.xml = re.sub(r"[ \t]*</Attachments>", lambda m: f"      {tag}\n" + m.group(0), self.xml, 1)
        line = f"   <Part type='{part}' bone='{bone}' defaultAttachment='{name}'/>\n"
        if before:
            anchor = rf"([ \t]*<Part\s+type='{before}')"
            self.xml, n = re.subn(anchor, lambda m: line + m.group(1), self.xml, count=1)
        else:
            self.xml, n = re.subn(r"(<Part\s+type='Shadow'[^>]*/>[ \t]*\n)", lambda m: m.group(1) + line, self.xml, count=1)
        assert n, (self.name, part)

    def sub(self, pattern, new):
        self.xml, n = re.subn(pattern, new, self.xml, flags=re.S)
        assert n, f"{self.name}: nothing matches {pattern}"

    def write(self):
        # What nothing hangs any more goes, so no shipped picture is fetched for it.
        used = set(re.findall(r"(?:defaultAttachment|attachment|Attachment)=['\"]([^'\"]*)", self.xml))
        for name in self.looks():
            if name not in used:
                self.xml = re.sub(rf"[ \t]*<Attachment\s+name='{re.escape(name)}'[^>]*/>[ \t]*\n?", "", self.xml)
        header = (
            f"<!-- Written by re/scripts/{SCRIPT}. The clips are the\n"
            "     shipped hero's own; the pictures are this team's. -->\n"
        )
        path = DATA / f"{self.path}.Puppet"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(header + re.sub(r"\n\s*\n+", "\n", self.xml), "utf-8")


# --- clips ----------------------------------------------------------------

KEYS = {"t": "time", "r": "rotation", "x": "translationX", "y": "translationY", "sx": "scaleX", "sy": "scaleY", "a": "alpha"}
REST = {"t": 0, "r": 0, "x": 0, "y": 0, "sx": 1, "sy": 1, "a": 255}


def read_clip(rel):
    """{bone: [frame]} of a shipped clip, each frame by the short names in KEYS."""
    text = (DATA / f"{rel}.PuppetAnim").read_text("utf-8", "replace")
    out = {}
    for bone, body in re.findall(r"<node name='(\w+)'>(.*?)</node>", text, re.S):
        out[bone] = [
            {k: float(dict(re.findall(r"(\w+)='([^']*)'", f)).get(long, REST[k])) for k, long in KEYS.items()}
            for f in re.findall(r"<frame ([^>]*)/>", body)
        ]
    return {bone: frames for bone, frames in out.items() if frames}


def write_frames(rel, bones):
    path = DATA / f"{rel}.PuppetAnim"
    path.parent.mkdir(parents=True, exist_ok=True)
    rows = []
    for bone, frames in bones.items():
        rows.append(f"   <node name='{bone}'>")
        for f in frames:
            rows.append("      <frame " + " ".join(f"{long}='{f[k]:.4g}'" for k, long in KEYS.items()) + "/>")
        rows.append("   </node>")
    path.write_text(f"<anim name='{rel.rsplit('/', 1)[1]}'>\n" + "\n".join(rows) + "\n</anim>\n", "utf-8")


def write_clip(rel, bones, seconds):
    """
    A new clip from a few poses a bone: {bone: [(time, {changes}), ...]},
    each pose keeping whatever the one before it had. The way between two is
    eased, and written out at the 24 frames a second the shipped clips are.
    """
    done = {}
    for bone, poses in bones.items():
        full, now = [], dict(REST)
        for t, change in poses:
            now = dict(now, **change, t=t)
            full.append(now)
        frames = []
        for i in range(round(seconds * 24) + 1):
            t = i / 24
            after = next((f for f in full if f["t"] >= t - 1e-9), full[-1])
            before = next((f for f in reversed(full) if f["t"] <= t + 1e-9), full[0])
            k = (t - before["t"]) / (after["t"] - before["t"]) if after["t"] > before["t"] else 0
            k = k * k * (3 - 2 * k)
            frames.append(dict({q: before[q] + (after[q] - before[q]) * k for q in REST}, t=t))
        done[bone] = frames
    write_frames(rel, done)


def write_puppet(rel, pictures, parts, anims, corner=(0, 0), scale=None):
    """
    A new puppet. `pictures`: {name: (texture, x, y)}; `parts`: [(name, bone,
    picture)] back to front, or with a {category: picture} of replacements
    fourth; `anims`: {type: clip} or {type: (clip, [(time, sound), ...])}.
    """
    rows = [f"<!-- Written by re/scripts/{SCRIPT}. -->", "<puppet>", "   <SizeX>100</SizeX>", "   <SizeY>120</SizeY>"]
    rows += [f"   <CornerOffsetX>{corner[0]}</CornerOffsetX>", f"   <CornerOffsetY>{corner[1]}</CornerOffsetY>"]
    if scale:
        rows += [f"   <ScaleX>{scale}</ScaleX>", f"   <ScaleY>{scale}</ScaleY>"]
    rows.append("   <Attachments>")
    for name, (tex, x, y) in pictures.items():
        rows.append(f"      <Attachment name='{name}' textureName='{tex}' rotation='0.0' translationX='{x:g}' translationY='{y:g}'/>")
    rows.append("   </Attachments>")
    for name, bone, picture, *swaps in parts:
        head = f"   <Part type='{name}' bone='{bone}' defaultAttachment='{picture}'"
        if swaps:
            rows.append(head + ">")
            rows += [f'      <Replacement category="{c}" attachment="{p}"/>' for c, p in swaps[0].items()]
            rows.append("   </Part>")
        else:
            rows.append(head + "/>")
    for kind, clip in anims.items():
        if isinstance(clip, tuple):
            rows.append(f"   <Anim type='{kind}' name='{clip[0]}'>")
            rows += [f'      <Tag Time="{t}" Type="PlaySound" Filename="{sound}"/>' for t, sound in clip[1]]
            rows.append("   </Anim>")
        else:
            rows.append(f"   <Anim type='{kind}' name='{clip}'/>")
    path = DATA / f"{rel}.Puppet"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join([*rows, "</puppet>", ""]), "utf-8")


def picture(rel, art, foot=None):
    """Saves `art` (an Art or an image) as `rel`, and says how to hang it by `foot` (its middle without one)."""
    image, mask = art.done() if isinstance(art, Art) else (art, None)
    save(image, rel, mask)
    fx, fy = foot or (image.width / 2, image.height / 2)
    return rel, image.width / 2 - fx, fy - image.height / 2


# --- faces ----------------------------------------------------------------


def eye(art, x, y, rx, ry, mood, iris="e8a51e", white="fff6dc", lid="7a4424", inward=1, brow=2.4, open_=0.15):
    """
    One eye. `inward` is the side the nose is on (1 for right), which the
    brow slants toward, and `open_` how far a plain look is lifted.
    """
    i = inward
    if mood == "dead":
        for s in (-1, 1):
            art.line([(x - rx * 0.8, y - s * ry * 0.8), (x + rx * 0.8, y + s * ry * 0.8)], 2.2, anywhere=True)
        return
    if mood == "shut":
        art.shape(oval(x, y, rx, ry), lid, ink=0, soft=2, puff=0.6)
        art.line([(x - rx, y), (x, y + ry * 0.75), (x + rx, y)], 1.9, anywhere=True)
        return
    art.shape(oval(x, y, rx, ry), white, ink=1.2, soft=1.8, puff=0.6)
    r = min(rx, ry) * (0.62 if mood != "big" else 0.5)
    cx = x + rx * 0.22 * i
    art.mark(oval(cx, y + ry * 0.05, r, r * 1.08), iris)
    art.mark(oval(cx + 0.2 * i, y + ry * 0.05, r * 0.55, r * 0.7), "120a06")
    art.mark(oval(cx - r * 0.35, y - r * 0.4, r * 0.3, r * 0.3), "ffffff")
    up = {"angry": 0.15, "sad": -0.75, "hurt": -0.35, "big": -1.25, "happy": -0.95}.get(mood, -0.45 - open_)
    down = {"angry": -0.75, "sad": -0.15, "hurt": 0.1, "big": -1.25, "happy": -0.95}.get(mood, -0.45 - open_)
    a, b = (x - i * rx * 1.25, y + down * ry), (x + i * rx * 1.15, y + up * ry)
    if mood not in ("big", "happy"):
        art.shape([(a[0], a[1] - ry * 1.4), a, b, (b[0], b[1] - ry * 1.4)], lid, smooth=False, ink=0, inside=True, puff=0.3)
    art.line([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - ry * 0.35), b], [brow * 0.5, brow, brow * 0.7], anywhere=True)
    if mood == "hurt":
        art.line([(x - rx, y + ry * 1.15), (x, y + ry * 1.5), (x + rx, y + ry * 1.05)], 1.3, "5d2352", 0.8, anywhere=True)


# --- the Thornhart: a stag who fights with a bramble --------------------


def branch(art, points, widths, colour="8d6a42", strokes=8, angle=-90):
    art.shape(ribbon(points, widths), colour, smooth=False, ink=1.6, soft=2)
    return art.strokes(strokes, angle, 6, 0.7, 0.45, 0.35, 14)


def antlers(art, x, y, s, far=False):
    colour = "8a6b45" if far else "cda669"
    f = 1 if far else -1

    def at(points):
        return [(x + px * s * f, y + py * s) for px, py in points]

    for pts, w in (
        ([(5, -16), (13, -21), (17, -31)], [4, 3, 0.9]),
        ([(-1, -29), (-10, -33), (-14, -43)], [4, 3, 0.9]),
        ([(1, -36), (10, -41), (13, -51)], [3.6, 2.6, 0.8]),
        ([(0, 2), (5, -13), (0, -27), (0, -40), (-6, -53)], [7, 5.6, 5, 3.8, 0.8]),
    ):
        branch(art, at(pts), [q * s for q in w], colour, 5)


def stag_head(mouth):
    a = Art(114, 122, "stag", 0.68)
    antlers(a, 62, 54, 0.86, far=True)
    antlers(a, 40, 56, 1.02)
    leaf(a, 34, 40, 15, 205, "d8802c", ink=1.2)
    a.shape([(30, 66), (14, 56), (5, 58), (9, 70), (28, 77)], "8b5330", soft=4)
    a.mark([(27, 69), (14, 61), (10, 62), (15, 69), (26, 73)], "dba07d", 0.85)
    open_ = {"yell": 1.0, "happy": 0.35, "hurt": 0.3}.get(mouth, 0)
    if open_:
        d = 15 * open_
        a.shape([(62, 96), (72, 94), (90, 94 + d * 0.5), (94, 97 + d), (84, 103 + d), (68, 102 + d * 0.6)], "c08a56", soft=4)
        a.mark([(66, 94), (92, 92 + d * 0.4), (91, 95 + d), (70, 97 + d * 0.6)], "3a0f12")
        if mouth == "yell":
            a.mark([(74, 104), (84, 104), (90, 109), (78, 110)], "c8564f")
        if mouth == "hurt":
            for t in (74, 80, 86):
                a.mark([(t, 93), (t + 4, 93), (t + 4, 98), (t, 98)], "f6ecd0", smooth=False)
    # The ruff under his jaw, then the skull and a long muzzle in one.
    a.shape([(24, 80), (20, 98), (28, 112), (40, 106), (46, 117), (56, 107), (66, 108), (66, 90)], "e6cfa2", soft=5)
    a.strokes(34, 75, 8, 0.9, 0.35, 0.2)
    a.shape([(28, 66), (36, 53), (50, 48), (63, 51), (72, 59), (84, 69), (102, 79), (108, 88), (102, 96), (86, 97), (70, 95), (56, 103), (40, 105), (28, 96), (24, 80)], "a5633a", soft=8)
    a.strokes(90, lambda x, y: 150 if x < 52 else 25, 7, 0.9, 0.32, 0.24)
    a.shape([(86, 71), (102, 79), (108, 88), (102, 96), (86, 97), (73, 93), (74, 83)], "ecd0a0", ink=0, soft=5, inside=True)
    for x, y, r in ((37, 66, 2.3), (33, 75, 1.8), (41, 76, 2), (36, 86, 1.9), (46, 86, 1.6)):
        a.mark(oval(x, y, r, r * 0.9), "f3dcb0", 0.85)
    a.shape([(44, 53), (52, 50), (60, 62), (74, 74), (66, 76), (54, 68)], "c78a55", ink=0, soft=4, inside=True, puff=0.5)
    a.mark([(95, 75), (106, 80), (109, 87), (102, 88), (95, 82)], "1c1210")
    a.mark([(98, 78), (102, 79), (99, 81)], "8a7a78")
    lip = {"sad": [(78, 94), (90, 88), (101, 93)], "normal": [(80, 89), (92, 92), (104, 90)], "happy": [(74, 86), (88, 93), (105, 89)]}
    if mouth in lip:
        a.line(lip[mouth], 1.4)
    return a


def stag_eyes(mood):
    a = Art(114, 122, "stageyes", 0.68)
    for (x, y, rx, ry, brow) in ((79, 65, 4, 5.4, 3.2), (61, 69, 6.8, 7.2, 4.2)):
        eye(a, x, y, rx, ry, mood, "f0a81c", lid="8a4d2a", brow=brow)
    return a


def bramble(upgraded):
    """His club: a knotted root wound with thorns; upgraded, an antler set with a blade of leaves."""
    w, h = (46, 92) if upgraded else (36, 66)
    a = Art(w, h, f"bramble{upgraded}")
    c = w / 2
    if upgraded:
        for t, x, y, s in ((-150, c - 4, 38, 14), (-25, c + 5, 30, 15), (-160, c - 4, 22, 12), (-30, c + 4, 48, 12)):
            thorn(a, x, y, s, t, "f0d9a0", 0.5)
        branch(a, [(c, h - 3), (c - 1, h * 0.62), (c + 2, h * 0.36), (c - 1, 4)], [7, 8, 13, 2], "a9743c", 22)
        for y, t in ((56, -150), (47, -28), (36, -145), (27, -35), (17, -120)):
            leaf(a, c + (3 if t > -90 else -3), y, 13, t, "e2932f" if t > -90 else "c8571f", ink=1.1)
        a.shape(oval(c, 45, 4.2, 5), "ffd45a", ink=1.3, soft=2, glow=0.2)
    else:
        for t, x, y, s in ((-160, c - 6, 26, 11), (-20, c + 6, 22, 12), (-140, c - 5, 12, 10), (-55, c + 5, 9, 10), (-8, c + 5, 33, 9)):
            thorn(a, x, y, s, t, "e8cf9c", 0.55)
        branch(a, [(c, h - 3), (c - 1, h * 0.6), (c + 2, h * 0.36), (c, 9), (c + 1, 3)], [5.5, 6, 14, 15, 8], "7d5633", 20)
        a.line([(c - 6, 30), (c + 3, 24), (c + 7, 14)], 1.3, "5e7d2c")
    for i in range(3):
        y = h - 8 - i * 5
        a.shape([(c - 5, y - 1), (c + 5, y - 3), (c + 5, y + 1.5), (c - 5, y + 3.5)], "b8b8b8", smooth=False, ink=1, soft=1.5, team=True)
    return a


def build_thornhart():
    p = Puppet("Civ/Orcs/Warrior/Orc-Warrior", "Thornhart")
    green = (40, 90)
    head = (47, 80)
    for short, mouth in (("HeadNormal", "normal"), ("HeadHappy", "happy"), ("HeadSad", "sad"), ("HeadYell", "yell"), ("HeadHurt", "hurt"), ("HeadEnrage", "yell")):
        p.put(short, stag_head(mouth), head)
    for short, mood in (("EyesHappy", "normal"), ("EyesAngry", "angry"), ("EyesDead", "dead"), ("EyesHurt", "hurt"), ("EyesSad", "sad"), ("EyesSquint", "shut"), ("EyesEnrage", "angry")):
        p.put(short, stag_eyes(mood), head)
    p.dyed(FUR, "LShoulder", "LArm", "RArm", "RArmSpike", "TorsoBottom", only=green)
    for short in ("TorsoTop", "TorsoTopSpike"):
        a = p.over(short, FUR, green)
        # A thatch of chest fur over the shipped strap.
        a.shape([(10, 24), (20, 18), (34, 20), (42, 30), (38, 42), (31, 50), (25, 43), (19, 49), (15, 40), (8, 38)], "e6cfa2", soft=5, ink=1.2)
        a.strokes(30, 80, 8, 0.9, 0.35, 0.2)
        if short == "TorsoTopSpike":
            for x, y, t in ((14, 16, 60), (24, 12, 80), (34, 15, 100)):
                leaf(a, x, y, 16, t, "8f9c3a", ink=1.1)
        p.put(short, a)
    for short, spiked in (("RShoulder", False), ("RShoulderSpike", True)):
        a = p.over(short, FUR, green, pad=8)
        # A mantle of leaves in his side's colour.
        for x, y, l, t in ((22, 40, 20, 120), (48, 38, 20, 70), (30, 44, 22, 105), (40, 44, 22, 82), (26, 32, 19, 135), (50, 30, 18, 50), (34, 34, 22, 98), (42, 32, 20, 75)):
            leaf(a, x, y, l, t, "c4c4c4", team=True, ink=1.3)
        for x, y, s, t in ((26, 30, 17, -115), (38, 24, 20, -88), (50, 28, 15, -60)) if spiked else ((36, 28, 12, -95),):
            thorn(a, x, y, s, t, "ecd6a4", 0.5, 1.4)
        a.shape(ribbon([(20, 34), (32, 27), (46, 27), (55, 34)], [5, 7, 7, 5]), "7a8f35", smooth=False, soft=2.5)
        a.strokes(12, 60, 4, 0.8, 0.4, 0.3)
        p.put(short, a, pad=8)
    p.put("Sword", bramble(False), (18, 56))
    p.put("SwordUpgrade", bramble(True), (23, 80))
    p.write()


# --- the Foxglove: a fox with a living bow ------------------------------


def fox_head(mouth):
    a = Art(92, 84, "fox", 0.78)
    for pts, inner in (
        ([(56, 30), (62, 6), (69, 3), (76, 18), (76, 34)], [(62, 28), (66, 11), (72, 28)]),
        ([(18, 38), (18, 10), (24, 3), (36, 12), (44, 28)], [(24, 32), (24, 13), (36, 28)]),
    ):
        a.shape(pts, "d8692a", soft=5)
        a.mark([(p[0], p[1]) for p in inner], "f3c79a", 0.9)
        top = min(pts, key=lambda q: q[1])
        a.shape(oval(top[0], top[1] + 1, 9, 8), "2a1712", ink=0, soft=3, inside=True)
    open_ = {"angry": 9, "smile": 3, "tongue": 5, "grimace": 4}.get(mouth, 0)
    if open_:
        a.shape([(56, 64), (72, 62), (80, 62 + open_), (70, 69 + open_), (56, 70)], "f4e3c4", soft=3)
        a.mark([(58, 62), (78, 60), (77, 62 + open_ * 0.8), (62, 65 + open_ * 0.7)], "3d1014")
        if mouth == "tongue":
            a.shape([(66, 65), (74, 64), (76, 74), (70, 76)], "e0686a", soft=2, ink=1)
        if mouth in ("grimace", "smile"):
            a.mark([(62, 62), (77, 60), (77, 63), (63, 65.5)], "fff8e6", smooth=False)
    # Cheeks sweep back into tufts.
    a.shape([(24, 30), (36, 21), (54, 20), (70, 26), (78, 40), (88, 53), (90, 60), (82, 65), (66, 68), (54, 77), (44, 72), (36, 80), (28, 71), (16, 74), (18, 62), (8, 58), (16, 46)], "e0742b", soft=8)
    a.strokes(80, lambda x, y: 140 if x < 46 else 30, 7, 0.9, 0.3, 0.25)
    a.shape([(48, 62), (62, 50), (76, 49), (89, 56), (90, 60), (82, 65), (66, 68), (54, 77), (44, 72), (36, 80), (28, 71), (16, 74), (18, 63), (34, 62)], "fbf0d8", ink=0, soft=5, inside=True)
    a.strokes(16, 120, 6, 0.7, 0.18, 0.0)
    a.mark([(82, 50), (90, 53), (91, 58), (86, 59), (80, 54)], "1c1210")
    a.mark([(84, 52), (88, 53), (85, 55)], "8a7a78")
    lip = {"normal": [(62, 63), (72, 64), (84, 61)], "frown": [(62, 66), (72, 61), (82, 63)], "wince": [(62, 65), (68, 61), (74, 65), (82, 61)]}
    if mouth in lip:
        a.line(lip[mouth], 1.3)
    if mouth == "injured":
        a.line([(62, 66), (72, 61), (82, 63)], 1.3)
        a.line([(26, 58), (38, 52)], 1.4, "7a2415")
        a.line([(28, 62), (40, 56)], 1.4, "7a2415")
    return a


def fox_eyes(mood):
    a = Art(92, 84, "foxeyes", 0.78)
    for x, y, rx, ry, brow in ((70, 41, 4.4, 5.6, 2.8), (50, 44, 6.6, 7, 3.6)):
        eye(a, x, y, rx, ry, mood, "7fb82e", lid="b4541d", brow=brow, open_=0.35)
    return a


def fox_tail():
    a = Art(70, 66, "tail")
    a.shape([(64, 50), (52, 60), (34, 60), (18, 48), (8, 28), (10, 10), (18, 4), (26, 12), (34, 28), (46, 38), (60, 40)], "df7029", soft=8)
    a.strokes(60, lambda x, y: 200 if x > 34 else 250, 9, 1.0, 0.32, 0.28)
    a.shape([(0, 26), (10, 24), (16, 30), (22, 20), (28, 22), (30, 8), (18, 0), (4, 4)], "fbf0d8", ink=0, soft=5, inside=True)
    return a


def living_bow(upgraded):
    """Strung end to end across the top, as the Archer's is, its grip at the bottom."""
    w, h = (92, 48) if upgraded else (74, 42)
    a = Art(w, h, f"bow{upgraded}")
    m, wood = w / 2, "c08a2e" if upgraded else "7f5c34"
    pts = [(4, 8), (8, 17), (m * 0.55, h - 14), (m, h - 9), (w - m * 0.55, h - 14), (w - 8, 17), (w - 4, 8)]
    branch(a, pts, [2, 5, 6.5, 8, 6.5, 5, 2] if upgraded else [2, 4, 5, 6, 5, 4, 2], wood, 24, 0)
    for x, y, t in ((12, 20, 150), (w - 12, 20, 30), (m * 0.6, h - 12, 110), (w - m * 0.6, h - 12, 70)):
        leaf(a, x, y, 13 if upgraded else 10, t, "e2932f" if upgraded else "8fa63c", ink=1.1)
    if upgraded:
        for x, y, t in ((10, 14, -150), (w - 10, 14, -30)):
            thorn(a, x, y, 12, t, "f0d9a0")
    a.shape([(m - 5, h - 14), (m + 5, h - 14), (m + 5, h - 5), (m - 5, h - 5)], "c0c0c0", smooth=False, ink=1.1, soft=2, team=True)
    return a


def flower(a, x, y, r, petals=6, colour="f4a7c0", heart="ffd45a", team=False, spin=0, ink=1.2):
    for i in range(petals):
        t = np.radians(i * 360 / petals + spin)
        a.shape(oval(x + np.cos(t) * r * 0.62, y + np.sin(t) * r * 0.62, r * 0.46, r * 0.32, np.degrees(t)), colour, ink=ink, soft=1.8, team=team)
    a.shape(oval(x, y, r * 0.32, r * 0.3), heart, ink=ink * 0.8, soft=1.5)
    return a


def build_foxglove():
    p = Puppet("Civ/Human/Archer/Human-Archer", "Foxglove")
    head = (40, 66)
    for short, mouth in (("HeadBase01", "normal"), ("HeadAngry01", "angry"), ("HeadFrown01", "frown"), ("HeadGrimace01", "grimace"), ("HeadInjured01", "injured"), ("HeadSmile01", "smile"), ("HeadTaunt01", "tongue"), ("HeadWince01", "wince")):
        p.put(short, fox_head(mouth), head)
    for short, mood in (("EyesStandard01", "normal"), ("EyesAngry01", "angry"), ("EyesBig01", "big"), ("EyesDead01", "dead"), ("EyesSquint01", "shut")):
        p.put(short, fox_eyes(mood), head)
    skin = (8, 32)
    p.dyed(FOX, "RForearm", "LForearm", "LForearm02", only=skin)
    p.put("Bow", living_bow(False), (38, 28))
    p.put("Bow2", living_bow(True), (47, 33))
    p.add("Tail", "BoneRobeBot", fox_tail(), (64, 46))
    p.blank("Headband", "Feather")
    # Her trinket is a crown of foxgloves, on the head rather than the hat's own bone.
    crown = Art(92, 84, "crown", 0.78)
    crown.shape(ribbon([(26, 32), (40, 23), (56, 21), (70, 28)], [5, 7, 7, 5]), "7a8f35", smooth=False, soft=2)
    for x, y, r in ((30, 28, 8), (43, 21, 10), (57, 19, 10), (68, 26, 7)):
        flower(crown, x, y, r, 5, "c9c9c9", team=True, spin=x)
    p.put("Hat", crown, head)
    p.sub(r"(<Part type='Hat' bone=')BoneHat", r"\1BoneHead")
    p.write()


# --- the Sporecap: a toadstool sage ---------------------------------------


def spore_head(mouth):
    a = Art(100, 108, "spore", 0.88)
    # A beard of moss, then the face, then the cap over both.
    droop = 6 if mouth in ("sad", "hurt") else 0
    a.shape([(30, 62), (28, 78), (34, 92), (42, 88), (48, 104 + droop), (56, 94), (62, 101), (66, 88), (74, 86), (76, 66)], "7f9440", soft=6)
    a.strokes(60, 88, 9, 1.0, 0.4, 0.3)
    a.shape([(26, 44), (30, 66), (40, 78), (56, 80), (70, 76), (78, 64), (80, 44)], "ead9b0", soft=7)
    a.strokes(14, 90, 7, 0.7, 0.2, 0.0)
    a.shape([(64, 58), (74, 56), (82, 62), (79, 69), (68, 69)], "d9bd8c", soft=3, ink=1.3)
    if mouth in ("angry", "happy", "hurt", "taunt"):
        deep = {"angry": 9, "happy": 5, "hurt": 5, "taunt": 6}[mouth]
        a.shape([(50, 73), (62, 71), (73, 73), (70, 74 + deep), (56, 75 + deep)], "3a1012", ink=1.2, puff=0.2)
        if mouth == "taunt":
            a.shape([(62, 77), (69, 77), (69, 88), (63, 87)], "df6a68", soft=2, ink=1)
        elif mouth != "angry":
            a.mark([(52, 73), (72, 73), (71, 76), (54, 76)], "fbf3da", smooth=False)
    else:
        a.line([(52, 76), (62, 73 if mouth == "sad" else 77), (72, 75)], 1.4, anywhere=True)
    # Whiskers of moss either side of the nose.
    a.shape([(66, 69), (54, 69), (42, 76), (38, 84), (50, 81), (62, 76)], "93a94c", soft=3, ink=1.2)
    a.shape([(68, 69), (78, 70), (84, 78), (76, 78)], "93a94c", soft=3, ink=1.2)
    a.shape([(4, 44), (20, 38), (52, 36), (84, 38), (97, 44), (86, 53), (54, 56), (18, 53)], "d8c39a", soft=4)
    for i in range(15):
        x = 12 + i * 5.6
        a.line([(x, 52 - abs(x - 51) * 0.06), (51 + (x - 51) * 0.82, 41)], 1.0, "6d5230", 0.75)
    a.shape([(3, 44), (6, 28), (20, 12), (40, 3), (62, 4), (82, 14), (95, 30), (98, 44), (84, 41), (50, 38), (18, 41)], "c9c9c9", team=True, soft=9, ink=2)
    for x, y, rx, ry, t in ((28, 20, 8, 6, -25), (52, 13, 8, 5, 0), (74, 23, 7, 6, 25), (44, 29, 6, 4.4, 0), (15, 34, 5, 4, -30), (64, 33, 5, 3.6, 5), (87, 36, 4.4, 3.6, 25)):
        a.shape(oval(x, y, rx, ry, t), "fdf5dc", ink=0.9, soft=2, puff=0.7)
    if mouth == "hurt":
        a.mark([(60, 3), (66, 14), (62, 20), (72, 10), (70, 5)], "2a1712", smooth=False)
    return a


def spore_eyes(mood):
    a = Art(100, 108, "sporeeyes", 0.88)
    for x, y, rx, ry, brow in ((73, 57, 4.6, 5.4, 2.8), (56, 59, 6, 6.6, 3.2)):
        eye(a, x, y, rx, ry, mood, "5f8a2a", lid="c8b080", brow=brow)
    return a


def spore_staff(upgraded):
    a = Art(56, 74, f"staff{upgraded}")
    branch(a, [(6, 70), (16, 52), (27, 38), (34, 24)], [4, 5, 5.5, 5], "80603d", 16, -55)
    branch(a, [(30, 32), (42, 32), (48, 23)], [3.5, 3, 0.8], "80603d", 4, -30)
    if upgraded:
        for x, y, s, t in ((26, 24, 18, -35), (48, 26, 17, 30)):
            mushroom(a, x, y, s, "e2932f", turn=t)
    mushroom(a, 36, 32, 30 if upgraded else 26, "c9c9c9", team=True, turn=18)
    for x, y, r in ((52, 8, 2), (14, 16, 1.7), (50, 46, 1.5)):
        a.shape(oval(x, y, r, r), "d9f07a", ink=0.8, soft=1, glow=0.3)
    return a


def build_sporecap():
    p = Puppet("Civ/Shaolin/Taoist/Chn-Taoist", "Sporecap")
    head = (47, 58)
    for short, mouth in (("HeadNormal", "normal"), ("HeadHappy", "happy"), ("HeadTaunt", "taunt"), ("HeadSad", "sad"), ("HeadHurt", "hurt"), ("HeadAngry", "angry")):
        p.put(short, spore_head(mouth), head)
    for short, mood in (("EyesNormal", "normal"), ("EyesHappy", "happy"), ("EyesSad", "sad"), ("EyesHurt", "hurt"), ("EyesDead", "dead"), ("EyesClosed", "shut"), ("EyesAngry", "angry")):
        p.put(short, spore_eyes(mood), head)

    # His robe is bark, hemmed in his side's colour, with moss and small caps on it.
    def robe(short, gold):
        tex = p.looks()[p.full(short)][0]
        whole = Art.over(load(tex), None, 0, short)
        a = Art(whole.w, whole.h, short)
        body = (whole.px[..., 3] > 0.5).astype(float)
        a.shape(body, "8a6540", soft=8, ink=0)
        a.strokes(70, 88, 11, 1.0, 0.42, 0.26, 8)
        return a

    for short in ("TorsoBottom", "TorsoBottomUpgrade"):
        up = short.endswith("Upgrade")
        a = robe(short, up)
        a.shape([(0, 45), (12, 48), (30, 49), (52, 47), (52, 58), (0, 58)], "bfbfbf", smooth=False, ink=1.4, soft=3, team=True, inside=True)
        a.line([(36, 3), (38, 24), (37, 46)], 1.5)
        a.shape([(0, 20), (8, 24), (16, 20), (24, 26), (34, 22), (34, 30), (0, 32)], "e2932f" if up else "7f9440", ink=1.2, soft=3, inside=True)
        for x, y, s in ((14, 45, 12), (23, 47, 9)) if not up else ((13, 45, 14), (24, 47, 11), (43, 46, 10)):
            mushroom(a, x, y, s, "e2932f")
        # The rim the bare shape goes without, all round.
        p.put(short, rimmed(a))
    for short in ("TorsoTop", "TorsoTopUpgrade"):
        up = short.endswith("Upgrade")
        a = robe(short, up)
        a.shape([(6, 22), (14, 10), (28, 6), (42, 12), (46, 24), (38, 20), (32, 27), (24, 20), (16, 28)], "e2932f" if up else "7f9440", ink=1.3, soft=4)
        a.strokes(26, 85, 6, 0.9, 0.4, 0.3)
        p.put(short, rimmed(a))
    p.dyed(BARK, "RShoulder", "LShoulder", "RShoulderUpgrade")
    for short in ("LArm", "RArm", "LArmUpgrade", "RArmUpgrade"):
        p.put(short, p.over(short, STALK, (5, 40)))
    p.put("Weapon", spore_staff(False), (17, 52))
    p.put("WeaponUpgrade", spore_staff(True), (17, 52))
    ring = Art(100, 122, "ring", 0.88)
    for x, y, s, t in ((20, 14, 20, -30), (36, 6, 23, -12), (54, 4, 26, 4), (72, 9, 22, 18), (86, 19, 18, 34)):
        mushroom(ring, x, y + 23, s, "f0b13a", turn=t)
    p.put("Hat", ring, (47, 72))
    p.sub(r"(<Part type='Hat' bone=')BoneHat", r"\1BoneHead")
    p.write()


def rimmed(art, width=1.7):
    """`art` with an ink rim put on round the whole of it, kept inside its own picture."""
    area = (art.px[..., 3] > 0.5).astype(float)
    small = 1 - art._grow(1 - area, width)
    edge = np.clip(area - small, 0, 1)
    art._over(art.px, np.array((17, 11, 8), float), edge)
    art.mask[..., 3] *= 1 - edge
    return art


# --- the Petalmender: a dryad with a flower for hair --------------------


def petal_head(mouth):
    a = Art(108, 112, "petal", 0.86)
    cx, cy = 58, 62
    for ring, n, r, l, w, spin in ((0, 9, 30, 25, 15, 10), (1, 9, 24, 21, 13, 30)):
        for i in range(n):
            t = i * 360 / n + spin
            q = np.radians(t)
            if hurt_gap(mouth, ring, i):
                continue
            x, y = cx + np.cos(q) * r, cy + np.sin(q) * r
            a.shape(oval(x, y, l * 0.78, w, t), "b4b4b4" if ring == 0 else "f7dfc0", team=ring == 0, soft=6, ink=1.7)
            root, tip = (cx + np.cos(q) * (r - 12), cy + np.sin(q) * (r - 12)), (cx + np.cos(q) * (r + l * 0.6), cy + np.sin(q) * (r + l * 0.6))
            a.shade(ribbon([root, tip], [2, 0.3], smooth=False), -0.35, smooth=False)
    a.shape([(38, 60), (42, 44), (54, 37), (70, 38), (82, 48), (84, 62), (78, 76), (67, 86), (56, 84), (44, 74)], "b9cf86", soft=7)
    # A fringe of leaves, parted off the brow.
    for x, y, l, t in ((62, 37, 25, 155), (62, 36, 23, 28), (60, 36, 18, 128), (64, 36, 16, 62)):
        leaf(a, x, y, l, t, "6f8f34", ink=1.3)
    a.mark(oval(49, 72, 5, 3), "e58f7c", 0.45, anywhere=True)
    a.mark(oval(76, 71, 3.4, 2.6), "e58f7c", 0.45, anywhere=True)
    a.line([(71, 62), (75, 67), (71, 69)], 1.1, "4f6a2c", anywhere=True)
    if mouth in ("yell", "grimace", "tongue"):
        deep = {"yell": 8, "grimace": 5, "tongue": 4}[mouth]
        a.shape([(62, 74), (74, 73), (73, 75 + deep), (64, 76 + deep)], "3a1012", ink=1.1, puff=0.2)
        if mouth == "grimace":
            a.mark([(62, 74), (74, 73), (74, 76), (63, 77)], "fbf3da", smooth=False)
        if mouth == "tongue":
            a.shape([(66, 77), (72, 77), (72, 84), (67, 84)], "e0686a", soft=2, ink=1)
    else:
        way = {"frown": -2.5, "smile": 3.5, "injured": -2}.get(mouth, 1)
        a.line([(62, 76), (68, 76 + way), (75, 75)], 1.7, "6d2530", anywhere=True)
    if mouth == "injured":
        a.line([(44, 60), (52, 56)], 1.2, "4f6a2c", anywhere=True)
        a.line([(45, 64), (53, 60)], 1.2, "4f6a2c", anywhere=True)
    return a


def hurt_gap(mouth, ring, i):
    """The petals she's lost when she's badly hurt."""
    return mouth == "injured" and ((ring == 0 and i in (6, 7)) or (ring == 1 and i == 6))


def petal_eyes(mood):
    a = Art(108, 112, "petaleyes", 0.86)
    for x, y, rx, ry, brow in ((77, 60, 4.6, 6, 2.2), (60, 61, 6.4, 7.2, 2.6)):
        eye(a, x, y, rx, ry, mood, "b0562f", lid="8fae58", brow=brow)
        if mood in ("normal", "big", "sad", "angry"):
            a.line([(x - rx, y - ry * 0.3), (x - rx * 1.5, y - ry * 0.9)], 1.2, anywhere=True)
    return a


def petal_skirt(up):
    a = Art(92, 52, f"skirt{up}")
    colours = ("b4b4b4", "f7dfc0")
    for i, (x, t, l) in enumerate(((36, 128, 34), (56, 52, 34), (40, 112, 33), (52, 68, 33), (46, 90, 32))):
        q = np.radians(t)
        a.shape(
            [(x - 4, 8), (x + np.cos(q) * l * 0.5 - 9, 8 + np.sin(q) * l * 0.55), (x + np.cos(q) * l - 7, 6 + np.sin(q) * l), (x + np.cos(q) * l, 11 + np.sin(q) * l), (x + np.cos(q) * l + 7, 6 + np.sin(q) * l), (x + np.cos(q) * l * 0.5 + 9, 8 + np.sin(q) * l * 0.55), (x + 4, 8)],
            colours[i % 2], team=i % 2 == 0, soft=5, ink=1.5,
        )
        a.shade(ribbon([(x, 10), (x + np.cos(q) * l * 0.85, 8 + np.sin(q) * l * 0.85)], [1.4, 0.3], smooth=False), -0.35, smooth=False)
    for x, t in ((38, 140), (46, 95), (54, 40)):
        leaf(a, x, 6, 19, t, "e2932f" if up else "7a9a38", ink=1.3)
    a.shape([(37, 3), (55, 3), (57, 11), (35, 11)], "ffd45a" if up else "8a6540", smooth=False, ink=1.4, soft=2)
    return a


def bloom_staff(up):
    w, h = (48, 104) if up else (38, 62)
    a = Art(w, h, f"bloom{up}")
    c = w / 2
    branch(a, [(c, h - 3), (c + 2, h * 0.7), (c - 1, h * 0.45), (c, 18)], [3.5, 4.5, 4.5, 4], "6f8f34", 14)
    leaf(a, c, h * 0.55, 14, -25, "8fae45")
    leaf(a, c, h * 0.66, 13, -155, "8fae45")
    flower(a, c, 19 if up else 15, 19 if up else 14, 8 if up else 6, "ffe9b0" if up else "fdf5dc", "f0a020", ink=1.3)
    if up:
        flower(a, c, 19, 9, 6, "cfcfcf", "ffd45a", team=True, spin=20, ink=1.1)
    return a


def build_petalmender():
    p = Puppet("Civ/DarkElf/Heretic/DE-Heretic", "Petalmender")
    head = (50, 88)
    for short, mouth in (("HeadBase01", "normal"), ("HeadFrown01", "frown"), ("HeadGrimace01", "grimace"), ("HeadInjured01", "injured"), ("HeadSmile01", "smile"), ("HeadTongue01", "tongue"), ("HeadYell01", "yell")):
        p.put(short, petal_head(mouth), head)
    for short, mood in (("EyesBase01", "normal"), ("EyesShut", "shut"), ("EyesAngry01", "angry"), ("EyesBrowsRaised01", "big"), ("EyesDead01", "dead"), ("EyesSad01", "sad")):
        p.put(short, petal_eyes(mood), head)
    blue = (200, 262)
    p.dyed(SPROUT, "TorsoTop01", "TorsoTopUpgrade01", only=blue)
    for short in ("LShoulder01", "LArm01", "RShoulder01", "RArm01", "RShoulderUpgrade01"):
        p.put(short, green_glove(p, short))
    p.put("TorsoBottom01", petal_skirt(False), (47, 14))
    p.put("TorsoBottomUpgrade01", petal_skirt(True), (47, 14))
    p.put("Staff01", bloom_staff(False), (19, 40))
    p.put("StaffUpgrade01", bloom_staff(True), (24, 64))
    p.blank("HairKnot")
    crown = Art(108, 112, "stamens", 0.86)
    for t, l in ((-140, 25), (-115, 32), (-90, 36), (-65, 32), (-40, 25)):
        q = np.radians(t)
        tip = (60 + np.cos(q) * l, 40 + np.sin(q) * l)
        branch(crown, [(60 + np.cos(q) * 8, 42 + np.sin(q) * 6), tip], [3, 2.4], "e8b93e", 0)
        crown.shape(oval(*tip, 4.6, 4.6), "ffd45a", ink=1.4, soft=2, glow=0.15)
    crown.shape(ribbon([(42, 46), (52, 39), (66, 38), (78, 45)], [5, 7, 7, 5]), "e8b93e", smooth=False, soft=2)
    crown.shape(oval(63, 40, 4.6, 4.6), "c9c9c9", team=True, ink=1.3, soft=2)
    p.put("Crown01", crown, head)
    p.sub(r"Effects/FX-HereticAtkBig01", f"{OUT}/Effects/FX-PetalCastBig")
    p.sub(r"Effects/FX-HereticAtk01", f"{OUT}/Effects/FX-PetalCast")
    # The shipped puppet names a clip there's no file for.
    p.sub(r"Heretic/Attention01", "Heretic/Attention")
    p.write()


def green_glove(p, short):
    """The priestess's black sleeves, as leafy green ones: lifted out of the black, then dyed."""
    art = p.over(short)
    lum = art.px[..., :3] @ [0.299, 0.587, 0.114]
    solid = (art.px[..., 3] > 0.5).astype(float)
    out = Art(art.w, art.h, "glove" + short)
    out.shape(solid, "7f9f45", soft=4, ink=0, puff=1.0)
    out.strokes(12, 60, 5, 0.8, 0.35, 0.3)
    keep = np.clip((lum - 60) / 60, 0, 1) * solid
    out._over(out.px, art.px[..., :3], keep * 0.75)
    out.mask = art.mask.copy()
    return rimmed(out, 1.5)


# --- Elder Oak -------------------------------------------------------------


def oak_head(mouth):
    a = Art(130, 128, "oak", 0.86)
    # Boughs and leaves behind.
    for pts, w in (([(44, 64), (30, 44), (16, 36), (8, 22)], [9, 7, 5, 1]), ([(30, 46), (30, 30), (22, 14)], [5, 4, 1]), ([(66, 60), (74, 38), (88, 28), (94, 12)], [9, 7, 5, 1]), ([(76, 38), (68, 22), (70, 6)], [5, 4, 1]), ([(54, 58), (52, 34), (46, 18)], [8, 5, 1])):
        branch(a, pts, w, "7a5836", 6)
    rng = np.random.RandomState(4)
    for i in range(46):
        t = rng.uniform(-184, 4)
        r = 38 - i * 0.62
        x, y = 60 + np.cos(np.radians(t)) * r * 1.12, 58 + np.sin(np.radians(t)) * r
        leaf(a, x, y, rng.uniform(15, 20), t + rng.uniform(-35, 35), ["d8802c", "c8571f", "e8a63a", "b8441f", "e8a63a"][i % 5], ink=1.2)
    open_ = {"open": 13, "injured": 5, "base": 5}.get(mouth, 0)
    # The face is the front of a trunk.
    a.shape([(30, 62), (36, 50), (52, 45), (72, 47), (88, 56), (93, 72), (88, 88), (84, 100 + open_), (74, 112 + open_), (62, 107 + open_), (52, 113 + open_), (44, 100 + open_ * 0.6), (34, 92), (29, 78)], "8b6540", soft=9, ink=2)
    a.strokes(80, 88, 12, 1.1, 0.5, 0.26, 9)
    a.line([(40, 54), (38, 72), (42, 92)], 1.6, alpha=0.8)
    a.line([(86, 60), (85, 78), (80, 98)], 1.4, alpha=0.7)
    # Mouth: a split in the bark with the light of him behind it.
    if open_:
        o = open_
        a.shape([(46, 90), (54, 88), (60, 92), (68, 88), (76, 91), (85, 87), (82, 94 + o), (75, 91 + o), (69, 99 + o), (62, 94 + o), (56, 99 + o), (50, 93 + o * 0.7)], "3a1406", smooth=False, ink=1.6, puff=0.2)
        a.shape([(56, 95), (76, 94), (74, 93 + o * 0.7), (60, 95 + o * 0.7)], "ff9a2a", ink=0, inside=True, soft=3, glow=0.2)
    else:
        dip = -4 if mouth == "sad" else 3
        a.line([(46, 92), (56, 92 + dip), (64, 90 + dip), (74, 93 + dip), (85, 89)], [2, 3, 2.4, 3, 1.4])
    a.shape([(66, 70), (74, 66), (80, 74), (82, 84), (74, 88), (66, 84)], "a87c4e", soft=4, ink=1.5)
    a.strokes(8, 80, 7, 0.9, 0.45, 0.3)
    # Brow, shaggy with moss.
    a.shape([(36, 66), (46, 57), (62, 61), (72, 66), (82, 60), (92, 62), (88, 70), (74, 73), (60, 70), (46, 69)], "7f9440", soft=3.5, ink=1.5)
    a.strokes(26, 80, 6, 0.9, 0.42, 0.3)
    if mouth == "injured":
        a.line([(70, 48), (66, 60), (72, 70)], 2, "2a1508")
        a.line([(66, 60), (58, 64)], 1.6, "2a1508")
    mushroom(a, 34, 80, 13, "e2932f", turn=-60)
    return a


def oak_eyes(mood):
    a = Art(130, 128, "oakeyes", 0.86)
    for x, y, r in ((82, 75, 5), (58, 77, 6.6)):
        a.shape(oval(x, y, r * 1.15, r), "1d0d06", ink=1.3, puff=0.1)
        if mood == "dead":
            continue
        ry = {"squint": 0.3, "injured": 0.45, "angry": 0.7}.get(mood, 0.8 if mood != "big" else 1.0)
        a.shape(oval(x + 0.6, y, r * 0.85, r * ry), "ffb52e", ink=0, soft=2.4, glow=0.25)
        a.mark(oval(x + 1.2, y, r * 0.36, r * ry * 0.75), "fff6cf")
        if mood == "angry":
            i = 1 if x < 70 else -1
            a.shape([(x - i * r * 1.6, y - r * 1.6), (x + i * r * 1.6, y - r * 0.2), (x + i * r * 1.4, y - r * 1.8)], "5f7030", ink=1.2, soft=2)
        if mood == "sad":
            i = 1 if x < 70 else -1
            a.shape([(x + i * r * 1.6, y - r * 1.7), (x - i * r * 1.6, y - r * 0.2), (x - i * r * 1.4, y - r * 1.9)], "5f7030", ink=1.2, soft=2)
    return a


def oak_trunk():
    a = Art(96, 92, "trunk")
    # Roots he stands on, spread where the wraith trails off.
    for pts, w in (
        ([(42, 58), (28, 70), (13, 76), (4, 84)], [14, 10, 6, 1.5]),
        ([(56, 58), (71, 69), (84, 75), (93, 83)], [14, 10, 6, 1.5]),
        ([(45, 60), (36, 75), (27, 87)], [13, 9, 2]),
        ([(53, 60), (62, 75), (70, 87)], [13, 9, 2]),
        ([(49, 60), (48, 75), (46, 89)], [13, 9, 3]),
    ):
        branch(a, pts, w, "76542f", 10, 60)
    a.shape([(24, 26), (30, 13), (46, 7), (62, 11), (72, 24), (68, 38), (62, 48), (62, 60), (67, 69), (32, 70), (37, 58), (34, 46), (27, 38)], "84603a", soft=10, ink=2)
    a.strokes(90, 90, 14, 1.2, 0.5, 0.26, 8)
    # A knot-hole with a warm light in it.
    a.shape(oval(50, 36, 8, 9.5, 8), "5a3d22", soft=3, ink=1.5)
    a.shape(oval(50.5, 36.5, 5.4, 7, 8), "1f0e06", ink=0, puff=0.1)
    a.shape(oval(51, 38, 3.8, 4.8), "ff9f2c", ink=0, soft=3, glow=0.2)
    a.shape([(26, 24), (34, 12), (48, 6), (62, 11), (71, 23), (62, 21), (56, 27), (48, 20), (40, 26), (34, 20)], "7f9440", soft=4, ink=1.4)
    a.strokes(40, 80, 7, 1.0, 0.42, 0.3)
    mushroom(a, 34, 58, 14, "e2932f", turn=-25)
    a.shape(ribbon([(36, 48), (48, 52), (62, 46)], [6, 7, 6]), "bdbdbd", smooth=False, team=True, soft=2.5, ink=1.4)
    a.shape([(45, 50), (54, 50), (55, 67), (49.5, 63), (45, 68)], "bdbdbd", smooth=False, team=True, soft=3, ink=1.4)
    return a


def build_elder():
    p = Puppet("Civ/DarkElf/Wraith/DE-Wraith1", "Elder")
    head = (42, 70)
    for short, mouth in (("HeadBase01", "base"), ("HeadInjured01", "injured"), ("HeadMouthClosed01", "closed"), ("HeadMouthOpen01", "open"), ("HeadSad01", "sad")):
        p.put(short, oak_head(mouth), head)
    for short, mood in (("EyesBase01", "normal"), ("EyesAngry01", "angry"), ("EyesDead01", "dead"), ("EyesSad01", "sad"), ("EyesSquint01", "squint"), ("EyesSurprised01", "big")):
        p.put(short, oak_eyes(mood), head)
    p.put("Torso01", oak_trunk(), (47, 45))
    for short in ("LArm01", "LForearm01", "RArm01", "RForearm01"):
        # The wraith's own limbs in outline, turned to wood.
        limb = Art.over(load(p.looks()[p.full(short)][0].replace("01.png", "04.png")), None, 0, short)
        solid = (limb.px[..., 3] > 0.5).astype(float)
        a = Art(limb.w, limb.h, "wood" + short)
        a.shape(solid, "80603d", soft=5, ink=0, puff=1.1)
        a.strokes(30, 60 if short.startswith("R") else 85, 9, 1.1, 0.5, 0.3, 14)
        p.put(short, rimmed(a, 1.6))
    # The shoulder is a bough in leaf, in his side's colour.
    for short, gem in (("RShoulder01", False), ("RShoulderGem01", True)):
        a = Art(92, 92, "bough", 0.8)
        for x, y, l, t in ((22, 48, 21, 150), (30, 52, 22, 125), (42, 54, 22, 100), (54, 52, 21, 70), (62, 46, 19, 35), (24, 40, 20, 185), (32, 34, 21, 215), (44, 30, 22, 255), (56, 34, 20, 300), (62, 40, 18, 345), (36, 44, 20, 160), (50, 44, 20, 20), (43, 46, 19, 90)):
            leaf(a, x + 3, y + 5, l, t, "cacaca", team=True, ink=1.4, wide=0.46)
        if gem:
            flower(a, 46, 47, 14, 6, "ffe9b0", "f0a020")
        else:
            mushroom(a, 46, 54, 19, "e2932f")
        p.put(short, a, (62, 44))
    for short, w, h, up in (("LWeapon01", 34, 32, 0), ("RWeapon01", 36, 48, 0), ("LWeaponUpgrade01", 34, 32, 1), ("RWeaponUpgrade01", 36, 48, 1)):
        whole = Art.over(load(p.looks()[p.full(short)][0]), None, 6, short)
        solid = (whole.px[..., 3] > 0.5).astype(float)
        a = Art(whole.w, whole.h, "cuff" + short)
        a.shape(solid, "b07a34" if up else "6b4a2a", soft=4, ink=0, puff=1.2)
        a.strokes(26, 45, 7, 1.1, 0.5, 0.35)
        rimmed(a, 1.6)
        p.put(short, a, pad=6)
    for short in ("1Glow01", "1Glow02"):
        a = Art(44, 56, short)
        for x, y, l, t in ((8, 14, 11, 20), (26, 8, 10, 100), (34, 28, 12, 60), (12, 34, 10, -30), (24, 46, 11, 10)) if short.endswith("1") else ((10, 8, 10, 70), (30, 16, 12, 10), (14, 26, 11, 140), (30, 38, 10, -20), (10, 46, 11, 40)):
            leaf(a, x, y, l, t, "c6c6c6", team=True, ink=1)
        p.put(short, a, (22, 28))
    crown = Art(130, 128, "oakcrown", 0.86)
    crown.shape(ribbon([(32, 60), (48, 50), (70, 50), (90, 60)], [7, 10, 10, 7]), "d9a032", smooth=False, soft=3)
    for x, y, l, t in ((36, 54, 26, -125), (48, 48, 31, -105), (60, 46, 35, -90), (72, 48, 31, -75), (84, 54, 26, -55)):
        leaf(crown, x, y, l, t, "f0bb45", wide=0.36, ink=1.5)
    crown.shape(oval(61, 52, 6, 6.6), "cacaca", team=True, soft=3, ink=1.5)
    p.put("HelmUpgrade01", crown, head)
    p.blank("ChestGem")
    # He's rooted, so he sways where a wraith bobs, and walks where it flies.
    for was in ("Idle01", "IdleActive01", "IdleWeak01"):
        source = f"Civ/DarkElf/Wraith/{was}"
        if source not in p.xml:
            continue
        clip = read_clip(source)
        for frames in clip.values():
            for frame in frames:
                frame["y"] = frames[0]["y"] + (frame["y"] - frames[0]["y"]) * 0.18 if frame is not frames[0] else frame["y"]
        write_frames(f"{OUT}/Elder/{was}", clip)
        p.xml = p.xml.replace(f"'{source}'", f"'{OUT}/Elder/{was}'")
    write_frames(f"{OUT}/Elder/Walk01", walk(read_clip("Civ/DarkElf/Wraith/Idle01")))
    write_frames(f"{OUT}/Elder/Birth01", risen(read_clip("Civ/DarkElf/Wraith/Idle01")))
    p.sub(r"<Anim type='Birth'.*?</Anim>", f"<Anim type='Birth' name='{OUT}/Elder/Birth01'/>")
    p.sub(
        r"<Anim type='Move' name='[^']*'/>",
        f"""<Anim type='Move' name='{OUT}/Elder/Walk01'>
      <Tag Time="0.0" Type="PlaySound" Filename="sound/Character_Movement_Steps.mp3"/>
   </Anim>""",
    )
    p.write()


def walk(rest):
    """His standing pose rocked from root to root: two heavy steps, each with a hop."""
    seconds, out = 1.0, {bone: [] for bone in rest}
    for i in range(25):
        t = i / 24 * seconds
        lean = 9 * np.sin(2 * np.pi * t / seconds) + 5
        hop = 7 * abs(np.sin(2 * np.pi * t / seconds)) ** 0.8
        a = np.radians(lean)
        for bone, frames in rest.items():
            f = dict(frames[0], t=t)
            if bone != "BoneShadow":
                x, y = f["x"], f["y"]
                f["x"], f["y"] = x * np.cos(a) + y * np.sin(a), y * np.cos(a) - x * np.sin(a) + hop
                f["r"] += lean
            out[bone].append(f)
    return out


# --- the sapling --------------------------------------------------------


def sapling_trunk(weak):
    a = Art(64, 58, f"saptrunk{weak}")
    # Turned earth, then a stubby trunk with a face asleep on it.
    a.shape([(5, 50), (12, 42), (24, 38), (40, 38), (53, 42), (60, 50), (50, 55), (32, 56), (14, 55)], "7a4f2e", soft=5)
    for x, y, r in ((14, 48, 3), (24, 52, 2.4), (46, 47, 3.2), (52, 51, 2.2)):
        a.shape(oval(x, y, r, r * 0.8), "9a6a40", ink=0.9, soft=1.5)
    for pts, w in (([(28, 40), (20, 45), (15, 48)], [7, 4, 1]), ([(37, 40), (44, 45), (50, 47)], [7, 4, 1])):
        branch(a, pts, w, "8d6a42", 3)
    a.shape([(22, 46), (24, 30), (21, 14), (27, 6), (38, 6), (43, 14), (40, 30), (43, 46), (32, 49)], "a97f4f" if not weak else "93795a", soft=7)
    a.strokes(22, 90, 8, 0.8, 0.42, 0.28, 8)
    if weak:
        for x in (28, 37):
            a.line([(x - 3, 23), (x, 20.5), (x + 3, 23)], 1.4)
        a.line([(29, 32), (33, 29.5), (37, 32)], 1.5)
        a.line([(24, 12), (29, 17), (27, 21)], 1.2, alpha=0.7)
    else:
        for x in (28, 37):
            a.line([(x - 3, 21), (x, 24), (x + 3, 21)], 1.5)
        a.line([(29, 29), (33, 31.5), (37, 29)], 1.5)
        a.mark(oval(24.5, 27.5, 2.6, 1.6), "e58f6c", 0.6)
        a.mark(oval(40, 27.5, 2.2, 1.6), "e58f6c", 0.6)
    leaf(a, 23, 50, 10, 200, "8aa23c", ink=1.1)
    mushroom(a, 53, 50, 11, "e2932f", turn=12)
    return a


def sapling_crown(weak):
    a = Art(92, 70, f"sapcrown{weak}")
    branch(a, [(46, 66), (44, 52), (36, 40)], [7, 5, 2], "8d6a42", 3)
    branch(a, [(46, 66), (50, 50), (58, 40)], [6, 4, 2], "8d6a42", 3)
    if weak:
        for x, y, l, t in ((36, 42, 21, 150), (58, 42, 20, 35), (40, 40, 19, 235), (54, 40, 19, 300), (46, 50, 16, 95)):
            leaf(a, x, y, l, t, "b98a4a" if l < 20 else "b8b8b8", team=l >= 20, ink=1.4)
        return a
    ring = ((22, 42, 25, 170), (70, 42, 25, 10), (26, 50, 22, 140), (66, 50, 22, 40), (28, 32, 25, 205), (64, 32, 25, -25), (36, 26, 25, 238), (56, 26, 25, -58), (46, 24, 25, -90), (38, 50, 20, 110), (54, 50, 20, 70), (36, 40, 22, 190), (56, 40, 22, -10), (40, 34, 22, 235), (52, 34, 22, -55), (46, 42, 20, 90), (46, 40, 21, -90))
    for x, y, l, t in ring:
        leaf(a, 46 + (x - 46) * 0.75, y, l * 0.92, t, "c4c4c4", team=True, ink=1.4, wide=0.48)
    flower(a, 28, 34, 9, 5, "fff0c4", "f0a020")
    flower(a, 62, 28, 8, 5, "fff0c4", "f0a020", spin=20)
    a.shape(oval(48, 46, 5, 6), "c98a3c", soft=2, ink=1.2)
    a.shape([(42, 43), (48, 38), (54, 43), (48, 46)], "7a4f2e", soft=1.5, ink=1.1)
    return a


def build_sapling():
    tex = f"{OUT}/Sapling/Textures"
    drift = Art(22, 18, "sapleaf")
    leaf(drift, 2, 9, 17, 0, "c8c8c8", team=True, ink=1.2)
    looks = {
        "Shadow": picture(f"{tex}/WW-SaplingShadow.png", shadow(74, 26)),
        "Glow": picture(f"{tex}/WW-SaplingGlow.png", glow(150, 120, "9be04c", 1.6)),
        "Trunk": picture(f"{tex}/WW-SaplingTrunk.png", sapling_trunk(False), (32, 50)),
        "TrunkWeak": picture(f"{tex}/WW-SaplingTrunkWeak.png", sapling_trunk(True), (32, 50)),
        "Crown": picture(f"{tex}/WW-SaplingCrown.png", sapling_crown(False), (46, 66)),
        "CrownWeak": picture(f"{tex}/WW-SaplingCrownWeak.png", sapling_crown(True), (46, 66)),
        "Leaf": picture(f"{tex}/WW-SaplingLeaf.png", drift),
    }
    parts = [
        ("Shadow", "BoneShadow", "Shadow"),
        ("Glow", "BoneGlow", "Glow"),
        ("Crown", "BoneCrown", "Crown", {"HealthWeak": "CrownWeak"}),
        ("Trunk", "BoneTrunk", "Trunk", {"HealthWeak": "TrunkWeak"}),
        *(("Leaf", f"BoneLeaf{i}", "Leaf") for i in (1, 2, 3)),
    ]
    top = 42  # how far up the trunk the crown grows from
    clip = f"{OUT}/Sapling"
    off = {"a": 0}

    def swayed(turns, size=1.0):
        """The crown's poses for a trunk leaning by each (time, degrees)."""
        out = []
        for t, d in turns:
            q = np.radians(d)
            out.append((t, {"x": np.sin(q) * top, "y": np.cos(q) * top, "r": d * 2.2, "sx": size, "sy": size}))
        return out

    still_bones = {"BoneShadow": [(0, {})], "BoneGlow": [(0, {"y": 34, **off})]}
    lean = [(0, 0), (0.75, 2.6), (1.5, 0), (2.25, -2.6), (3, 0)]
    fall = lambda x, y, at, side: [
        (0, {"x": x, "y": y, "r": 20 * side, **off}),
        (at, {}),
        (at + 0.2, {"a": 255}),
        (at + 0.7, {"x": x + side * 16, "y": y - 26, "r": -30 * side}),
        (at + 1.2, {"x": x + side * 4, "y": y - 50, "r": 35 * side}),
        (at + 1.5, {"x": x + side * 12, "y": y - 62, "r": 10 * side, "a": 0}),
    ]
    write_clip(f"{clip}/Idle01", {
        **still_bones,
        "BoneTrunk": [(t, {"r": d}) for t, d in lean],
        "BoneCrown": swayed(lean),
        "BoneLeaf1": fall(22, 70, 0.2, 1),
        "BoneLeaf2": fall(-24, 66, 1.2, -1),
        "BoneLeaf3": [(0, off)],
    }, 3)
    # It comes up out of the ground: the earth first, then the trunk
    # stretching past itself and the crown popping open.
    write_clip(f"{clip}/Grow01", {
        "BoneShadow": [(0, {"sx": 0.2, "sy": 0.2, "a": 0}), (0.5, {"sx": 1, "sy": 1, "a": 255})],
        "BoneGlow": [(0, {"y": 14, "sx": 0.3, "sy": 0.3, **off}), (0.25, {"a": 255, "sx": 0.8, "sy": 0.8}), (0.9, {"y": 40, "sx": 1.2, "sy": 1.2, "a": 0})],
        "BoneTrunk": [(0, {"sx": 0.4, "sy": 0.05}), (0.3, {"sx": 0.8, "sy": 1.3}), (0.45, {"sx": 1.12, "sy": 0.9}), (0.6, {"sx": 1, "sy": 1})],
        "BoneCrown": [(0, {"y": 2, "sx": 0.02, "sy": 0.02}), (0.2, {"y": 30, "sx": 0.1, "sy": 0.2}), (0.42, {"y": 46, "sx": 1.3, "sy": 1.25, "r": -8}), (0.6, {"y": 40, "sx": 0.92, "sy": 0.95, "r": 5}), (0.8, {"y": top, "sx": 1, "sy": 1, "r": 0})],
        "BoneLeaf1": [(0, {"y": 30, **off}), (0.35, {"y": 60}), (0.4, {"a": 255}), (0.7, {"x": 42, "y": 84, "r": 160}), (1, {"x": 50, "y": 50, "r": 260, "a": 0})],
        "BoneLeaf2": [(0, {"y": 30, **off}), (0.35, {"y": 60}), (0.4, {"a": 255}), (0.7, {"x": -44, "y": 80, "r": -160}), (1, {"x": -54, "y": 48, "r": -260, "a": 0})],
        "BoneLeaf3": [(0, {"y": 30, **off}), (0.35, {"y": 70}), (0.4, {"a": 255}), (0.7, {"x": -6, "y": 104, "r": 90}), (1, {"x": 8, "y": 78, "r": 200, "a": 0})],
    }, 1)
    shake = [(0, 0), (0.08, -9), (0.2, 7), (0.32, -5), (0.45, 3), (0.6, 0)]
    write_clip(f"{clip}/Damaged01", {
        **still_bones,
        "BoneTrunk": [(t, {"r": d}) for t, d in shake],
        "BoneCrown": swayed([(t, d * 1.3) for t, d in shake]),
        "BoneLeaf1": [(0, {"x": 14, "y": 62, "a": 255}), (0.6, {"x": 40, "y": 20, "r": 150, "a": 0})],
        "BoneLeaf2": [(0, {"x": -14, "y": 66, "a": 255}), (0.6, {"x": -42, "y": 26, "r": -170, "a": 0})],
        "BoneLeaf3": [(0, {"x": 2, "y": 74, "a": 255}), (0.6, {"x": 14, "y": 34, "r": 90, "a": 0})],
    }, 0.6)
    # What it does for its neighbours: a stretch, and a light round it.
    write_clip(f"{clip}/Bloom01", {
        "BoneShadow": [(0, {})],
        "BoneGlow": [(0, {"y": 34, "sx": 0.6, "sy": 0.6, **off}), (0.35, {"a": 255, "sx": 1.2, "sy": 1.2}), (1, {"sx": 2, "sy": 1.8, "a": 0})],
        "BoneTrunk": [(0, {}), (0.2, {"sx": 1.12, "sy": 0.88}), (0.45, {"sx": 0.92, "sy": 1.14}), (0.75, {"sx": 1, "sy": 1})],
        "BoneCrown": [(0, {"y": top}), (0.2, {"y": 36, "sx": 1.1, "sy": 0.9}), (0.45, {"y": 48, "sx": 1.2, "sy": 1.2}), (0.75, {"y": top, "sx": 1, "sy": 1})],
        "BoneLeaf1": [(0, off)], "BoneLeaf2": [(0, off)], "BoneLeaf3": [(0, off)],
    }, 1)
    write_clip(f"{clip}/Death01", {
        "BoneShadow": [(0, {}), (0.5, {"sx": 0.6, "sy": 0.6, "a": 0})],
        "BoneGlow": [(0, off)],
        "BoneTrunk": [(0, {}), (0.12, {"r": -8}), (0.45, {"r": 74, "sy": 0.9}), (0.7, {"a": 0})],
        "BoneCrown": [(0, {"y": top}), (0.12, {"x": -6, "y": 41, "r": -14}), (0.45, {"x": 40, "y": 12, "r": 80, "sx": 0.9, "sy": 0.9}), (0.7, {"y": 8, "a": 0})],
        "BoneLeaf1": [(0, {"x": 20, "y": 60, "a": 255}), (0.9, {"x": 66, "y": 4, "r": 300, "a": 0})],
        "BoneLeaf2": [(0, {"x": -10, "y": 64, "a": 255}), (0.9, {"x": -36, "y": 6, "r": -240, "a": 0})],
        "BoneLeaf3": [(0, {"x": 8, "y": 74, "a": 255}), (0.9, {"x": 30, "y": 10, "r": 200, "a": 0})],
    }, 0.9)
    write_clip(f"{clip}/DeathIdle01", {bone: [(0, off)] for bone in ("BoneShadow", "BoneGlow", "BoneTrunk", "BoneCrown", "BoneLeaf1", "BoneLeaf2", "BoneLeaf3")}, 0.5)
    idle = f"{clip}/Idle01"
    write_puppet(f"{clip}/WW-Sapling", looks, parts, {
        **{kind: idle for kind in ("PickedUp", "Sleep", "Select", "Idle", "IdleActive", "IdleFull", "IdleWeak")},
        "Deploy": f"{clip}/Grow01",
        "Damaged": (f"{clip}/Damaged01", [(0, "Game_Damage_Opponent")]),
        "Ability": f"{clip}/Bloom01",
        "KnockedOut": (f"{clip}/Death01", [(0, "sound/JiangHu_Bamboo_Drop.mp3")]),
        "KnockedOutIdle": f"{clip}/DeathIdle01",
        "Death": f"{clip}/DeathIdle01",
    }, corner=(-55, 0))


def shadow(w, h):
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.hypot((xx + 0.5 - w / 2) / (w / 2), (yy + 0.5 - h / 2) / (h / 2))
    out = np.zeros((h, w, 4), "uint8")
    out[..., 3] = np.clip((1 - d) * 2, 0, 1) * 130
    return Image.fromarray(out, "RGBA")


# --- effects and auras --------------------------------------------------


def one_leaf(name, colour, length=20, team=False):
    a = Art(length + 8, length, name)
    leaf(a, 3, length / 2, length, 0, colour, team=team, ink=1.2)
    return a


def one_petal(name, colour):
    a = Art(24, 18, name)
    a.shape([(3, 9), (9, 3), (18, 3), (21, 9), (18, 15), (9, 15)], colour, ink=1.3, soft=3)
    a.shade(ribbon([(5, 9), (17, 9)], [1.2, 0.3], smooth=False), -0.35, smooth=False)
    return a


def puff(name, colour, size=60):
    """A lumpy cartoon cloud with specks in it."""
    a = Art(size, size * 0.86, name)
    c = np.array([size / 2, size * 0.43])
    lumps = [(np.cos(t) * size * 0.24, np.sin(t) * size * 0.18, size * 0.17) for t in np.linspace(0, 2 * np.pi, 7, endpoint=False)]
    whole = np.zeros_like(a.last)
    for x, y, q in [*lumps, (0, 0, size * 0.22)]:
        there, area = a._area(oval(c[0] + x, c[1] + y, q, q))
        whole[there] = np.maximum(whole[there], area)
    a.shape(whole, colour, soft=6, ink=1.7)
    for i in range(9):
        x, y = a.rng.uniform(-0.28, 0.28) * size, a.rng.uniform(-0.22, 0.22) * size
        q = a.rng.uniform(1, 2.2)
        a.mark(oval(c[0] + x, c[1] + y, q, q), "fdf6c0", 0.9)
    return a


def root(name, w=46, h=108, bend=1):
    """A thorny root standing up out of the ground, its foot at the bottom."""
    a = Art(w, h, name)
    m = w / 2
    line = [(m - 2 * bend, h - 6), (m + 6 * bend, h * 0.7), (m - 5 * bend, h * 0.42), (m + 7 * bend, h * 0.2), (m + 1 * bend, 5)]
    for x, y, t in ((m + 6 * bend, h * 0.66, 10), (m - 7 * bend, h * 0.46, 190), (m + 4 * bend, h * 0.3, -10), (m - 1 * bend, h * 0.78, 175)):
        thorn(a, x, y, 13, t if bend > 0 else 180 - t, "d8b680")
    branch(a, line, [17, 15, 12, 8, 1.5], "80603d", 26)
    leaf(a, m + 6 * bend, h * 0.24, 15, -40 if bend > 0 else 220, "8aa23c", ink=1.2)
    leaf(a, m - 5 * bend, h * 0.56, 13, 215 if bend > 0 else -35, "d8802c", ink=1.2)
    return a


def clod(name):
    a = Art(20, 18, name)
    a.shape([(3, 9), (7, 3), (14, 3), (17, 9), (13, 15), (6, 15)], "7a4f2e", ink=1.3, soft=3)
    return a


def group(name):
    path = DATA / OUT / f"Effects/FX-{name}.EffectGroup"
    path.write_text(f'<EffectGroup>\n   <Puppet Filename="{OUT}/Effects/{name}"/>\n</EffectGroup>\n', "utf-8")


class Effect:
    """A one-shot (or an aura) put together from flying bits: `bit` adds one, on a bone of its own."""

    def __init__(self, name, seconds):
        self.name, self.seconds = name, seconds
        self.looks, self.parts, self.bones = {}, [], {}

    def bit(self, look, *poses):
        key = look[0].rsplit("/", 1)[1][:-4].replace(f"{PREFIX}-", "")
        bone = f"Bone{len(self.parts) + 1}"
        self.looks[key] = look
        self.parts.append((f"Bit{len(self.parts) + 1}", bone, key))
        self.bones[bone] = list(poses)

    def write(self, corner=(0, 0), sounds=None, kinds=("Play",), scale=None):
        clip = f"{OUT}/Effects/{self.name}"
        write_clip(clip, self.bones, self.seconds)
        write_puppet(clip, self.looks, self.parts, {k: (clip, sounds) if sounds and k == "Play" else clip for k in kinds}, corner, scale)


def thrown(t0, t1, x, y, turn, start=(0, 10), high=40, size=1.0):
    """The poses of something flung from `start` to (x, y), over a hump `high` up."""
    mid = (t0 + t1) / 2
    first = {"x": start[0], "y": start[1], "a": 0, "sx": size * 0.5, "sy": size * 0.5}
    return (
        (0, first), (t0, {}), (t0 + 0.04, {"a": 255}),
        (mid, {"x": (start[0] + x) / 2, "y": (start[1] + y) / 2 + high, "r": turn / 2, "sx": size, "sy": size}),
        (t1 - 0.12, {"x": start[0] + (x - start[0]) * 0.88, "y": y + high * 0.25, "r": turn * 0.9}),
        (t1, {"x": x, "y": y, "r": turn, "a": 0}),
    )


def build_effects():
    tex = f"{OUT}/Effects/Textures"
    at = lambda name, art, foot=None: picture(f"{tex}/WW-{name}.png", art, foot)
    (DATA / OUT / "Effects").mkdir(parents=True, exist_ok=True)
    leaves = [at(f"Leaf{i}", one_leaf(f"leaf{i}", c)) for i, c in enumerate(("d8802c", "8aa23c", "e8a63a", "b8441f"))]
    petals = [at(f"Petal{i}", one_petal(f"petal{i}", c)) for i, c in enumerate(("f7a8c4", "fdf0d8", "f07f9d"))]
    light = at("Light", glow(120, 100, "a6e34f", 1.5))
    warm = at("Warm", glow(120, 100, "ffd45a", 1.5))
    pink = at("Pink", glow(120, 100, "ff9fc0", 1.5))
    hoop = at("Hoop", glow(200, 130, "a6e34f", 1.4, ring=0.8))
    earth = at("Clod", clod("clod"))
    spore = [at(f"Spore{i}", puff(f"spore{i}", c)) for i, c in enumerate(("a6b43c", "c4c257", "8d8fb8"))]
    mote = at("Mote", glow(16, 16, "f4f58a", 1.0))
    roots = [at(f"Root{i}", root(f"root{i}", bend=b), (23, 100)) for i, b in enumerate((1, -1))]
    crack = Art(120, 60, "crack")
    crack.shape(oval(60, 30, 56, 26, n=14), "5a3a22", soft=6, puff=0.5)
    for i in range(9):
        t = np.radians(i * 40 + 12)
        crack.line([(60, 30), (60 + np.cos(t) * 24, 30 + np.sin(t) * 11), (60 + np.cos(t + 0.2) * 50, 30 + np.sin(t + 0.2) * 23)], [4, 3, 0.5], "1d0f08")
    crack = at("Crack", crack)

    # A sapling coming up: earth thrown aside and leaves whirled into the air.
    e = Effect("Sprout", 1.0)
    e.bit(hoop, (0, {"y": 4, "sx": 0.1, "sy": 0.1, "a": 255}), (0.5, {"sx": 1, "sy": 1, "a": 160}), (0.7, {"sx": 1.15, "sy": 1.15, "a": 0}))
    e.bit(light, (0, {"y": 20, "sx": 0.4, "sy": 0.4, "a": 0}), (0.15, {"a": 255, "sx": 1.1, "sy": 1.1}), (0.8, {"sx": 1.5, "sy": 1.7, "a": 0}))
    for i in range(7):
        x = -52 + i * 17
        e.bit(earth, *thrown(0.02 * i, 0.55 + 0.02 * i, x, -4 + (i % 3) * 4, 200 - i * 60, high=34 + (i % 3) * 14, size=0.7 + 0.15 * (i % 3)))
    for i in range(8):
        x = (-1) ** i * (22 + i * 6)
        e.bit(leaves[i % 4], *thrown(0.1 + 0.03 * i, 0.8 + 0.02 * i, x, 26 + (i * 29) % 60, 420 * (-1) ** i, high=46, size=0.8))
    e.write(sounds=[(0, "sound/JiangHu_Bamboo_Deploy.mp3")])

    # A Foxglove trading places with a Sapling: gone in a twist of leaves.
    e = Effect("LeafSwirl", 0.8)
    e.bit(light, (0, {"y": 30, "sx": 0.4, "sy": 0.6, "a": 0}), (0.2, {"sx": 0.9, "sy": 1.3, "a": 200}), (0.8, {"a": 0}))
    for i in range(12):
        poses = [(0, {"a": 0})]
        for k in range(11):
            f = k / 10
            q = i * 2.4 + f * 2.6 * np.pi
            r = 14 + 34 * np.sin(np.pi * min(1, f * 0.8 + 0.2))
            poses.append((0.01 + (i % 4) * 0.05 + f * 0.62, {"x": np.cos(q) * r, "y": -6 + (i % 4) * 8 + f * 92 + np.sin(q) * r * 0.3, "r": f * 420 + i * 30, "sx": 0.8, "sy": 0.8, "a": 0 if k in (0, 10) else 255}))
        e.bit(leaves[i % 4], *poses)
    e.write()

    # Wild Growth: the ground over the nine squares glows and splits, and at
    # 0.7s, when a spell lands, the roots are through it.
    e = Effect("WildGrowth", 1.6)
    e.bit(hoop, (0, {"y": 0, "sx": 0.2, "sy": 0.2, "a": 0}), (0.2, {"a": 255}), (0.7, {"sx": 1.75, "sy": 2.3}), (1.0, {"sx": 1.95, "sy": 2.5, "a": 0}))
    e.bit(light, (0, {"sx": 0.5, "sy": 0.5, "a": 0}), (0.6, {"sx": 2.6, "sy": 2.8, "a": 230}), (1.3, {"sx": 3.0, "sy": 3.2, "a": 0}))
    spots = [(-92, 78), (6, 88), (96, 74), (-52, 38), (54, 34), (-98, 4), (0, -2), (100, -6), (-50, -44), (48, -50), (-96, -84), (4, -92), (94, -86)]
    for i, (x, y) in enumerate(spots):
        t = 0.36 + 0.035 * ((i * 5) % 7)
        e.bit(crack, (0, {"x": x, "y": y, "sx": 0.1, "sy": 0.1, "a": 0}), (t - 0.2, {"a": 255}), (t + 0.05, {"sx": 0.62, "sy": 0.62}), (1.25, {}), (1.5, {"a": 0}))
        size = 0.8 + 0.3 * ((i * 7) % 5) / 4
        e.bit(
            roots[i % 2],
            (0, {"x": x, "y": y, "r": (-1) ** i * 6, "sx": 0.5, "sy": 0.0, "a": 0}), (t - 0.01, {}), (t, {"a": 255}),
            (t + 0.14, {"sx": size * 0.85, "sy": size * 1.3}), (t + 0.24, {"sx": size * 1.1, "sy": size * 0.92}), (t + 0.34, {"sx": size, "sy": size}),
            (1.2, {"r": (-1) ** i * -5}), (1.42, {"sx": size * 0.7, "sy": 0.05}), (1.44, {"a": 0}),
        )
    for i in range(16):
        x, y = spots[(i * 3) % 13]
        e.bit(leaves[i % 4], *thrown(0.45 + 0.02 * (i % 6), 1.3 + 0.02 * (i % 7), x + (-1) ** i * 40, y + 10, 500 * (-1) ** i, start=(x, y + 20), high=74))
    for i in range(10):
        x, y = spots[(i * 5) % 13]
        e.bit(earth, *thrown(0.4 + 0.02 * (i % 6), 0.95 + 0.02 * (i % 5), x + (-1) ** i * 34, y, 260 * (-1) ** i, start=(x, y + 6), high=48))
    e.write(sounds=[(0.1, "sound/DWF_Teleport_Core.mp3"), (0.42, "sound/Orc_Thorn_Fire.mp3"), (0.5, "sound/JiangHu_Bamboo_Deploy.mp3")])
    group("WildGrowth")

    # The Sporecap's cloud over the diamond he hits.
    for name, big in (("Spores", 0), ("SporesBig", 1)):
        e = Effect(name, 1.0 + 0.2 * big)
        spread = 78 + 14 * big
        e.bit(at("SporeLight", glow(120, 100, "d6e35a", 1.5)), (0, {"sx": 0.3, "sy": 0.3, "a": 0}), (0.2, {"sx": 1.8, "sy": 1.7, "a": 220}), (0.8, {"a": 0}))
        puffs = [(0, 0)] + [(np.cos(t), np.sin(t)) for t in np.linspace(0, 2 * np.pi, 6 + 3 * big, endpoint=False)]
        for i, (dx, dy) in enumerate(puffs):
            t = 0.03 * i
            size = 1.25 if not i else 0.95 + 0.12 * (i % 3)
            size *= 1 + 0.15 * big
            e.bit(
                spore[2 if big and i % 3 == 0 else i % 2],
                (0, {"y": 8, "sx": 0.1, "sy": 0.1, "a": 0}), (t, {}), (t + 0.05, {"a": 255}),
                (t + 0.28, {"x": dx * spread, "y": 10 + dy * spread * 0.85, "sx": size, "sy": size, "r": 20 * (-1) ** i}),
                (t + 0.55, {"y": 22 + dy * spread * 0.85, "sx": size * 1.1, "sy": size * 1.1, "a": 200}),
                (min(t + 0.85, 1.0), {"y": 40 + dy * spread * 0.85, "sx": size * 1.3, "sy": size * 1.3, "a": 0}),
            )
        for i in range(10 + 6 * big):
            q = i * 2.4
            x, y = np.cos(q) * spread * (0.5 + (i % 4) / 6), np.sin(q) * spread * (0.4 + (i % 3) / 5)
            e.bit(mote, (0, {"y": 10, "a": 0}), (0.1, {"a": 255}), (0.45, {"x": x, "y": 14 + y}), (0.95, {"y": 60 + y, "a": 0}))
        e.write()
        group(name)

    # The Petalmender's: petals thrown off the one she hits, and round her hands before.
    for name, big in (("Petals", 0), ("PetalsBig", 1)):
        e = Effect(name, 0.8 + 0.2 * big)
        e.bit(pink, (0, {"y": 0, "sx": 0.3, "sy": 0.3, "a": 0}), (0.1, {"sx": 1.0 + 0.5 * big, "sy": 1.1 + 0.5 * big, "a": 255}), (0.5, {"a": 0}))
        n = 12 + 8 * big
        for i in range(n):
            q = i * 2 * np.pi / n + (i % 2) * 0.2
            d = (46 + 14 * (i % 2)) * (1 + 0.45 * big)
            e.bit(
                petals[i % 3],
                (0, {"r": -np.degrees(q), "sx": 0.4, "sy": 0.4, "a": 255}),
                (0.22, {"x": np.cos(q) * d * 0.8, "y": np.sin(q) * d * 0.8, "sx": 1.1, "sy": 1.1}),
                (0.8, {"x": np.cos(q + 0.5) * d, "y": np.sin(q + 0.5) * d - 18, "r": -np.degrees(q) + 150, "sx": 0.8, "sy": 0.8, "a": 0}),
            )
        e.write()
        group(name)
    for name, seconds in (("PetalCast", 0.85), ("PetalCastBig", 1.9)):
        e = Effect(name, seconds)
        for i in range(9):
            poses, turns = [(0, {"a": 0, "sx": 0.6, "sy": 0.6})], seconds * 1.1
            for k in range(13):
                f = k / 12
                q = i * 2 * np.pi / 9 + f * turns * 2 * np.pi
                r = 48 * (1 - f * 0.75)
                poses.append((0.04 + f * (seconds - 0.08), {"x": np.cos(q) * r + 8 * f, "y": 6 + f * 78 + np.sin(q) * r * 0.32, "r": f * 360, "sx": 0.6 + 0.3 * f, "sy": 0.6 + 0.3 * f, "a": 255 if 0 < k < 12 else 0}))
            e.bit(petals[i % 3], *poses)
        e.write()
        group(name)

    # Auras. The Thornhart's is thorns in a hoop at the feet of whoever has it.
    briar = Art(116, 58, "briar")
    hoop_line = [(58 + np.cos(t) * 50, 29 + np.sin(t) * 21) for t in np.linspace(0, 2 * np.pi, 17)[:-1]]
    for i, (x, y) in enumerate(hoop_line):
        t = np.degrees(np.arctan2(y - 29, x - 58)) + (18 if i % 2 else -18)
        thorn(briar, x, y, 9, t, "d8b680", ink=1)
    for k, c in ((0, "6d5a2c"), (1, "8a7a3c")):
        line = [(58 + np.cos(t) * (50 + 2.6 * np.sin(t * 6 + k * np.pi)), 29 + np.sin(t) * (21 + 2.6 * np.sin(t * 6 + k * np.pi))) for t in np.linspace(0, 2 * np.pi, 80)]
        briar.shape(ribbon(line, [4, 4], smooth=False), c, smooth=False, ink=1, soft=1.4)
    for i in (1, 6, 9, 13):
        x, y = hoop_line[i]
        leaf(briar, x, y, 11, i * 40, "8aa23c", ink=1)
    briar = at("Briar", briar)
    e = Effect("Briar", 4.0)
    e.bit(light, (0, {"y": 12.84, "sx": 0.95, "sy": 0.5, "a": 70}), (2, {"a": 130}), (4, {"a": 70}))
    e.bit(briar, (0, {"y": 12.84, "sx": 0.95, "sy": 0.95, "a": 235}), (2, {"sx": 1.0, "sy": 1.0, "a": 255}), (4, {"sx": 0.95, "sy": 0.95, "a": 235}))
    e.write(corner=(5, 15), kinds=("Play", "Idle"))

    # Spores drifting off somebody who's infested, over a toadstool taking root on them.
    cap = Art(28, 28, "badcap")
    mushroom(cap, 13, 25, 19, "8d8fb8", turn=-8)
    cap = at("BadCap", cap, (13, 25))
    e = Effect("SporeDebuff", 2.0)
    for i, (x, y, t) in enumerate(((-22, 24, 0), (20, 40, 0.5), (-8, 58, 1.0), (16, 14, 1.45))):
        q = 0.34
        spell = []
        for back in (-2.0, 0.0):
            spell += [(t + back, {"x": x, "y": y, "sx": q * 0.4, "sy": q * 0.4, "a": 0}), (t + back + 0.4, {"y": y + 10, "sx": q, "sy": q, "a": 215}), (t + back + 1.5, {"x": x + (-1) ** i * 9, "y": y + 34, "sx": q * 1.35, "sy": q * 1.35, "a": 0})]
        e.bit(spore[i % 2], *spell)
    e.bit(cap, (0, {"x": 30, "y": 70, "r": -5}), (1, {"r": 7, "sx": 1.08, "sy": 1.08}), (2, {"r": -5, "sx": 1, "sy": 1}))
    e.write(corner=(0, 0), kinds=("Play", "Idle"))

    # Bark over an ally: leaves circling them, and a plate of it at their side.
    plate = Art(34, 38, "plate")
    plate.shape([(5, 5), (17, 2), (29, 5), (30, 20), (17, 36), (4, 20)], "95704a", ink=1.8, soft=5)
    plate.strokes(16, 90, 8, 1.0, 0.45, 0.35, 8)
    plate.line([(12, 6), (15, 18), (13, 28)], 1.5)
    leaf(plate, 12, 26, 14, -55, "8aa23c", ink=1.2)
    plate = at("BarkPlate", plate)
    e = Effect("Barkskin", 2.0)
    for i in range(4):
        poses = []
        for k in range(17):
            q = i * np.pi / 2 + k / 16 * 2 * np.pi
            poses.append((k / 8, {"x": np.cos(q) * 40, "y": 48 + np.sin(q) * 12 + 5 * np.sin(q * 2 + i), "r": -np.degrees(q) + 90, "sx": 0.75, "sy": 0.75, "a": 255 if np.sin(q) < 0.25 else 70}))
        e.bit(leaves[1 if i % 2 else 0], *poses)
    e.bit(plate, (0, {"x": -32, "y": 82}), (1, {"y": 87}), (2, {"y": 82}))
    e.write(kinds=("Play", "Idle"))

    # Wild honey: a warm light, with golden drops coming off it.
    drop = Art(16, 20, "drop")
    drop.shape([(8, 2), (13, 11), (8, 18), (3, 11)], "f5b52e", ink=1.2, soft=3)
    drop.mark(oval(6.5, 11, 1.3, 2.2), "fff6cf")
    drop = at("Drop", drop)
    e = Effect("Honey", 2.0)
    e.bit(warm, (0, {"y": 30, "sx": 0.8, "sy": 0.9, "a": 90}), (1, {"a": 170, "sx": 0.9, "sy": 1.0}), (2, {"a": 90, "sx": 0.8, "sy": 0.9}))
    for i, x in enumerate((-26, 24, -10, 34, 8)):
        poses = []
        for back in (-2.0, 0.0):
            t = i * 0.4 + back
            poses += [(t, {"x": x, "y": 12, "sx": 0.5, "sy": 0.5, "a": 0}), (t + 0.3, {"y": 26, "sx": 0.85, "sy": 0.85, "a": 255}), (t + 1.2, {"x": x + (-1) ** i * 5, "y": 78, "a": 0})]
        e.bit(drop, *poses)
    e.write(kinds=("Play", "Idle"))

    # An arrow fletched with leaves, nose to the right as the shipped ones fly.
    arrow = Art(76, 24, "arrow")
    arrow.shape([(14, 10.6), (60, 10.6), (60, 13.4), (14, 13.4)], "a97f4f", smooth=False, ink=1.2, soft=1.5)
    for y, t in ((11, 205), (13, 155), (12, 180)):
        leaf(arrow, 20, y, 16, t, "8aa23c" if t != 180 else "d8802c", ink=1.1)
    thorn(arrow, 58, 12, 16, 0, "f1dfb4", base=0.75, ink=1.3)
    picture(f"{OUT}/Foxglove/Textures/WW-Arrow.png", arrow)


# --- gear, cards and portraits ------------------------------------------


def moss_cloak():
    a = Art(76, 78, "cloak")
    a.shape([(26, 10), (38, 6), (50, 10), (60, 24), (68, 50), (70, 70), (58, 66), (50, 74), (38, 67), (26, 74), (18, 66), (6, 70), (8, 50), (16, 24)], "7f9440", ink=2.2, soft=9)
    a.strokes(120, 90, 9, 1.2, 0.42, 0.34, 14)
    a.shape([(30, 20), (38, 16), (46, 20), (47, 40), (38, 60), (29, 40)], "3f4a1c", ink=1.6, soft=5, puff=0.6)
    a.shape([(22, 16), (30, 7), (38, 5), (46, 7), (54, 16), (47, 24), (38, 19), (29, 24)], "9cb150", ink=1.8, soft=4)
    a.strokes(24, 80, 6, 1.0, 0.4, 0.3)
    flower(a, 26, 21, 9, 5, "fff0c4", "f0a020")
    flower(a, 50, 21, 9, 5, "fff0c4", "f0a020", spin=30)
    a.line([(29, 24), (38, 29), (48, 24)], [3.2, 3.2, 3.2], "8d6a42", anywhere=True)
    for x, y, t in ((16, 48, 110), (58, 46, 70), (22, 60, 100), (54, 60, 80)):
        leaf(a, x, y, 13, t, "d8802c" if y < 50 else "e8a63a", ink=1.3)
    mushroom(a, 13, 42, 15, "c2462f", turn=-20)
    return a


def honey_jar():
    a = Art(70, 78, "jar")
    a.shape([(16, 26), (12, 40), (14, 62), (24, 72), (46, 72), (56, 62), (58, 40), (54, 26)], "f0a828", ink=2.2, soft=9, glow=0.08)
    for x, y, rx, ry in ((22, 44, 3, 11), (27, 62, 2, 4)):
        a.mark(oval(x, y, rx, ry, 8), "fff3c0", 0.85)
    a.shape([(26, 40), (35, 36), (46, 40), (47, 54), (36, 60), (25, 54)], "fff0c4", ink=1.4, soft=3)
    leaf(a, 28, 53, 18, -38, "8aa23c", ink=1.2)
    a.shape([(14, 27), (16, 17), (34, 13), (54, 17), (56, 27), (52, 33), (48, 28), (44, 42), (39, 29), (30, 31), (26, 38), (21, 29)], "ffcf4a", ink=1.8, soft=4)
    a.shape([(18, 16), (22, 7), (36, 4), (50, 7), (53, 16), (36, 20)], "8d6a42", ink=2, soft=4)
    a.strokes(14, 0, 9, 1, 0.45, 0.3, 6)
    # A dipper left in it.
    a.shape(ribbon([(44, 10), (62, 1)], [4, 3]), "b98d5a", ink=1.3, soft=1.4)
    return a


def growth_scroll():
    """A seed cracked open with the roots of the spell already out of it."""
    a = Art(84, 80, "seed")
    for pts, w in (
        ([(36, 54), (22, 58), (14, 50), (6, 56), (5, 68)], [9, 7, 5, 3, 1]),
        ([(48, 54), (62, 58), (70, 50), (78, 56), (79, 68)], [9, 7, 5, 3, 1]),
        ([(37, 58), (27, 68), (19, 66), (15, 76)], [9, 6, 4, 1]),
        ([(47, 58), (57, 68), (65, 66), (69, 76)], [9, 6, 4, 1]),
        ([(42, 60), (40, 70), (44, 78)], [9, 5, 1]),
    ):
        branch(a, pts, w, "80603d", 10)
    for x, y, t in ((14, 50, -100), (70, 50, -80), (24, 67, 100), (60, 67, 80)):
        thorn(a, x, y, 8, t, "d8b680", ink=1.1)
    a.shape([(42, 18), (58, 28), (62, 46), (54, 62), (42, 68), (30, 62), (22, 46), (26, 28)], "b9743a", ink=2.2, soft=8)
    a.shape([(24, 34), (30, 20), (42, 14), (54, 20), (60, 34), (50, 38), (42, 33), (34, 38)], "7a4f2e", ink=1.8, soft=4)
    a.strokes(26, 30, 5, 1, 0.45, 0.35, 40)
    a.shape([(41, 36), (47, 44), (43, 50), (48, 60), (40, 54), (42, 47), (37, 42)], "d9ff7a", smooth=False, ink=1.4, soft=2, glow=0.3)
    branch(a, [(42, 16), (43, 8)], [4, 3], "8aa23c", 0)
    leaf(a, 43, 10, 18, -30, "9cc23e", ink=1.4)
    leaf(a, 43, 10, 17, 205, "8aa23c", ink=1.4)
    return a


def gear(name, art):
    look = picture(f"{OUT}/Gear/Textures/{PREFIX}-{name}.png", art)
    path = f"{OUT}/Gear/{PREFIX}-{name}"
    write_puppet(path, {name: (look[0], 0, 8)}, [(name, "BoneGear", name)], {k: "Gear/Gear01" for k in ("Idle", "IdleFull", "IdleWeak")}, (-5, -40))
    full = DATA / f"{path}.Puppet"
    full.write_text(full.read_text("utf-8").replace("<SizeX>100<", "<SizeX>30<").replace("<SizeY>120<", "<SizeY>40<"), "utf-8")


def build_gear():
    gear("MossCloak", moss_cloak())
    gear("Honey", honey_jar())
    gear("WildGrowth", growth_scroll())


def flat(art):
    image, mask = art.done()
    return tinted(image, mask, BLUE) if mask else image


def grown(k, build):
    """`build()` painted `k` times as big, line and all: for the portraits, which are close-ups."""
    ink.SCALE, ink.SS = k, 2
    try:
        return build()
    finally:
        ink.SCALE, ink.SS = 1.0, 6


def glade(side=256, seed=1):
    """What's behind a portrait: light through a wood."""
    yy, xx = np.mgrid[0:side, 0:side]
    lit = np.clip(1 - np.hypot(xx - side * 0.5, yy - side * 0.42) / (side * 0.72), 0, 1)[..., None]
    out = Image.fromarray((ink.rgb("152417") * (1 - lit) + ink.rgb("a9bf5e") * lit).astype("uint8"), "RGB").convert("RGBA")
    rng = np.random.RandomState(seed)
    for deep in (0, 1):
        trees = Image.new("RGBA", (side, side))
        q = ImageDraw.Draw(trees)
        for i in range(5):
            x, w = rng.uniform(-10, side), rng.uniform(12, 26) * (1 + deep * 0.6)
            q.polygon([(x, 0), (x + w, 0), (x + w * 1.1, side * 0.8), (x + w * 1.7, side), (x - w * 0.7, side), (x - w * 0.1, side * 0.8)], fill=(20, 34, 20, 70 + 60 * deep))
        out.alpha_composite(trees.filter(ImageFilter.GaussianBlur(5 - 3 * deep)))
    return out


def portrait(name, figure, seed, foot=0, behind=glade):
    out = behind(seed=seed)
    out.alpha_composite(figure, ((256 - figure.width) // 2, 256 - figure.height + foot)) if figure.width <= 256 and figure.height <= 256 else out.alpha_composite(
        figure.crop((max(0, (figure.width - 256) // 2), max(0, figure.height - foot - 256), max(0, (figure.width - 256) // 2) + min(256, figure.width), figure.height - foot)),
        (max(0, (256 - figure.width) // 2), max(0, 256 - figure.height + foot)),
    )
    ImageDraw.Draw(out).rectangle([0, 0, 255, 255], outline=(0, 0, 0, 255), width=6)
    save_ui(out, f"Avatars/{PREFIX}-{name}.jpg")


def layered(*arts):
    """Pictures drawn on canvases of one size, as one."""
    pics = [flat(a) for a in arts]
    out = pics[0]
    for p in pics[1:]:
        out.alpha_composite(p)
    return out


FACES = {
    "Thornhart": (2.75, 4, lambda: layered(stag_head("normal"), stag_eyes("normal"))),
    "Foxglove": (2.75, 4, lambda: layered(fox_head("smile"), fox_eyes("normal"))),
    "Sporecap": (2.6, 6, lambda: layered(spore_head("normal"), spore_eyes("normal"))),
    "Petalmender": (2.6, 4, lambda: layered(petal_head("smile"), petal_eyes("normal"))),
    "Elder": (2.3, 6, lambda: layered(oak_head("base"), oak_eyes("normal"))),
}


def build_face(name):
    k, foot, build = FACES[name]
    figure = grown(k, build)
    portrait(name, figure.crop(figure.getchannel("A").getbbox()), len(name), foot)


def emblem():
    """The team's mark: an oak leaf between antlers, in a hoop of briar."""
    a = Art(128, 128, "emblem", 2)
    a.pen = 2
    line = [(64 + np.cos(t) * (52 + 2 * np.sin(t * 9)), 64 + np.sin(t) * (52 + 2 * np.sin(t * 9))) for t in np.linspace(0, 2 * np.pi, 120)]
    for i in range(14):
        t = np.radians(i * 360 / 14 + 8)
        thorn(a, 64 + np.cos(t) * 53, 64 + np.sin(t) * 53, 11, np.degrees(t) + 22, "e9cf9c", ink=1.3)
    a.shape(ribbon(line, [8, 8], smooth=False), "7a5836", smooth=False, ink=1.8, soft=2.4)
    a.strokes(60, lambda x, y: np.degrees(np.arctan2(y - 64, x - 64)) + 90, 9, 1, 0.45, 0.35, 8)
    for flip in (1, -1):
        def at(points):
            return [(64 + flip * x, y) for x, y in points]
        for pts, w in ((at([(7, 72), (22, 60), (30, 44), (26, 26)]), [8, 7, 5, 1.5]), (at([(25, 54), (38, 48), (41, 36)]), [6, 4, 1]), (at([(29, 42), (18, 34), (17, 24)]), [5, 4, 1])):
            branch(a, pts, w, "d9b680", 5)
    half = [(3, 30), (11, 36), (9, 44), (20, 48), (16, 58), (25, 66), (18, 74), (20, 84), (8, 86), (3, 94)]
    a.shape([(64 - x, y) for x, y in half] + [(64 + x, y) for x, y in half[::-1]], "d0702a", ink=2.2, soft=8)
    a.shade(ribbon([(64, 34), (64, 100)], [2, 3], smooth=False), -0.6, smooth=False)
    for y in (50, 64, 78):
        for f in (1, -1):
            a.shade(ribbon([(64, y + 6), (64 + f * 14, y - 4)], [1.8, 0.4], smooth=False), -0.5, smooth=False)
    a.shape(ribbon([(64, 92), (65, 106)], [5, 4]), "7a4f2e", ink=1.6, soft=1.6)
    return a


def whole_sapling():
    crown, trunk = flat(sapling_crown(False)), flat(sapling_trunk(False))
    k = ink.SCALE
    # The crown's foot stands 42 up the trunk, as in its puppet.
    out = Image.new("RGBA", (crown.width, round(120 * k)))
    out.alpha_composite(crown, (0, round(4 * k)))
    out.alpha_composite(trunk, ((crown.width - trunk.width) // 2, round((4 + 66 + 42 - 50) * k)))
    return out.crop(out.getchannel("A").getbbox())


def build_ui():
    card = blank_card()
    for unit in FACES:
        save_ui(on_card(card, still(f"{OUT}/{unit}/WW-{unit}", colour=BLUE), tallest=104), f"WW-RaceStats_{unit}.png")
    portrait("Sapling", grown(2.15, whole_sapling), 3, 0)
    young = whole_sapling()
    save_ui(on_card(card, young, foot=116), "WW-RaceStats_Sapling.png")
    for name, build in (("MossCloak", moss_cloak), ("Honey", honey_jar), ("WildGrowth", growth_scroll)):
        save_ui(on_card(card, flat(build()), foot=112, tallest=84), f"WW-RaceStats_{name}.png")
        portrait(name, grown(2.7, lambda: flat(build())), len(name), -20)
    mark = flat(emblem())
    save_ui(mark, "WW-Emblem.png")
    save_ui(mark.resize((78, 78), Image.LANCZOS), "WW-Symbol.png")
    save_ui(on_card(card, mark.resize((96, 96), Image.LANCZOS), foot=118), "WW-RaceStats_SecondGrowth.png")
    badge = glade(seed=9)
    badge.alpha_composite(mark.resize((226, 226), Image.LANCZOS), (15, 15))
    ImageDraw.Draw(badge).rectangle([0, 0, 255, 255], outline=(0, 0, 0, 255), width=6)
    save_ui(badge.resize((128, 128), Image.LANCZOS), "WW-RaceIcon.png")


def risen(rest):
    """Him coming up out of a Sapling: a shoot that swells, sways and spreads into his standing pose."""
    sizes = [(0, 0.12), (0.25, 0.4), (0.5, 0.62), (0.75, 1.16), (0.95, 0.95), (1.2, 1.0)]
    leans = [(0, 0), (0.25, 7), (0.5, -7), (0.75, 3), (0.95, -1), (1.2, 0)]
    out = {bone: [] for bone in rest}
    for i in range(30):
        t = i / 24
        size = np.interp(t, *zip(*sizes))
        a = np.radians(np.interp(t, *zip(*leans)))
        for bone, frames in rest.items():
            f = dict(frames[0], t=t)
            x, y = f["x"] * size, f["y"] * size
            f["x"], f["y"] = x * np.cos(a) + y * np.sin(a), y * np.cos(a) - x * np.sin(a)
            f["sx"], f["sy"] = f["sx"] * size, f["sy"] * size
            if bone != "BoneShadow":
                f["r"] += np.degrees(a)
            out[bone].append(f)
    return out


HEROES = {
    "Thornhart": build_thornhart,
    "Foxglove": build_foxglove,
    "Sporecap": build_sporecap,
    "Petalmender": build_petalmender,
    "Elder": build_elder,
    "Sapling": build_sapling,
}


def run(job):
    kind, name = job
    if kind == "hero":
        HEROES[name]()
    elif kind == "face":
        build_face(name)
    else:
        name()


def main():
    with Pool() as pool:
        jobs = [("hero", n) for n in HEROES] + [("face", n) for n in FACES]
        pool.map(run, jobs + [("other", build_effects), ("other", build_gear)], chunksize=1)
    # The cards are taken from the finished puppets.
    build_ui()


if __name__ == "__main__":
    main()
