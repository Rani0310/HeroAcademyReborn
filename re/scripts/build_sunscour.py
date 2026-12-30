#!/usr/bin/env python3
"""Builds the Sunscour team's art: desert animals, a wyrm and its drum.

    python3 re/scripts/build_sunscour.py [DATA_DIR]

DATA_DIR defaults to HeroAcademySteam/data in this repo. Everything written is
new and lives under Civ/Sunscour/ or is named UI/SC-* or UI/Avatars/SC-*; no
shipped file is changed. Needs Pillow and numpy.

Made the way build_wildwood.py makes the Wildwood, with its tools: each hero is
a shipped hero's .Puppet with other pictures hung on it, heads and weapons
drawn with ink.py and the rest dyed. The wyrm, the drum and the effects have
clips of their own.

Every hero's puppet has one part more, `Glint`: nothing at all until its buff's
<EquipCategory>Glint</EquipCategory> swaps it for a pair of burning gold eyes.
"""

import re
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import build_wildwood as ww
import ink
from build_shardbound import DATA, blank_card, on_card, save_ui, still
from build_wildwood import Effect, Puppet, eye, flat, gear, group, grown, layered, picture, portrait, rimmed, shadow, thrown, write_clip, write_puppet
from ink import Art, glow, leaf, oval, ribbon, thorn

OUT = ww.OUT = "Civ/Sunscour"
ww.PREFIX, ww.SCRIPT = "SC", "build_sunscour.py"
BLUE = ww.BLUE

CLOTH = [(0, "0e0906"), (0.2, "4d3522"), (0.45, "9a7448"), (0.7, "d3ae74"), (1, "fbecc4")]
SCALES = [(0, "0c0a06"), (0.2, "4a3a16"), (0.45, "97792c"), (0.7, "cdb058"), (1, "f8edb8")]
FEATHER = [(0, "0b0808"), (0.2, "31262a"), (0.45, "65525a"), (0.7, "a58f92"), (1, "f0e2dc")]
PLATE = [(0, "0e0808"), (0.2, "55302a"), (0.45, "a3634f"), (0.7, "d69a7c"), (1, "fbe3cd")]
WOOL = [(0, "100a06"), (0.2, "59391d"), (0.45, "a87440"), (0.7, "dcae74"), (1, "fdeccb")]
COBRA = [(0, "08070c"), (0.2, "2a2238"), (0.45, "5b4a78"), (0.7, "9a86b4"), (1, "eee4f6")]
SAND = "d9ab63"
GOLD = "ffc93a"


# --- the glint -----------------------------------------------------------


class Pic:
    """A finished picture, where the tools want an Art."""

    def __init__(self, image, zoom=1.0):
        self.image, self.w, self.h, self.zoom = image, image.width, image.height, zoom

    def done(self):
        return self.image, None


ROOM = np.array((8, 12))


class Room(Art):
    """An Art with ROOM to spare on every side of the space it's drawn in, for horns and beaks that stick out of it."""

    def __init__(self, w, h, name="art", zoom=1.0):
        self.shift = ROOM
        super().__init__(w + 2 * ROOM[0], h + 2 * ROOM[1], name, zoom)

    def _area(self, points, margin=1):
        return super()._area(np.array(points, float) + self.shift, margin)

    def strokes(self, *args, **kw):
        # These start from the finished pixels, which are shifted already.
        self.shift = np.zeros(2)
        super().strokes(*args, **kw)
        self.shift = ROOM
        return self


def roomy(x, y):
    """A spot in a Room's space, in its picture's."""
    return x + ROOM[0], y + ROOM[1]


def burning(w, h, zoom, eyes):
    """Two eyes lit from inside, with a trail of light off each: (x, y, rx, ry) in a head's own space."""
    k = zoom * ink.SCALE
    a = Room(w, h, "burning", zoom)
    out = Image.new("RGBA", (a.w, a.h))
    for x, y, rx, ry in eyes:
        x, y = roomy(x, y)
        halo = glow(round(rx * 6.4 * k), round(ry * 5.4 * k), "ff9a1f", 1.5, strength=0.95)
        out.alpha_composite(halo, (max(0, round(x * k - halo.width / 2)), max(0, round(y * k - halo.height / 2))))
    for x, y, rx, ry in eyes:
        a.shape([(x + rx, y - ry * 0.2), (x - rx * 0.6, y - ry), (x - rx * 2.6, y - ry * 1.9), (x - rx * 1.2, y - ry * 0.1), (x - rx * 0.6, y + ry * 0.8)], GOLD, ink=0, soft=2, glow=0.25)
        a.shape(oval(x, y, rx, ry), "ffe27a", ink=0.8, soft=2, puff=0.4, glow=0.45)
    out.alpha_composite(a.done()[0])
    return Pic(out, k)


def glint(p, eyes, size, zoom, pivot, before):
    """The part a glinting hero's eyes burn on, drawn just before `before`."""
    p.add("Unlit", "BoneHead", Pic(Image.new("RGBA", (4, 4))), (2, 2), before)
    p.add("Glint", "BoneHead", burning(*size, zoom, eyes), pivot, before)
    p.sub(
        r"[ \t]*<Part type='Unlit'[^>]*/>\n[ \t]*<Part type='Glint' bone='BoneHead' defaultAttachment='SC_Glint'/>",
        "   <Part type='Glint' bone='BoneHead' defaultAttachment='SC_Unlit'>\n"
        "      <Replacement category=\"Glint\" attachment=\"SC_Glint\"/>\n   </Part>",
    )


def mouthful(a, points, mood, deep="4a1216"):
    """An open mouth, in a head's own space."""
    a.shape(points, deep, ink=1.2, puff=0.2)


# --- the Siltblade: a horned lizard with two bone sickles ----------------

LIZARD = (104, 84)
LIZARD_EYES = ((66, 42, 7, 6.4),)


def lizard_head(mood):
    a = Room(*LIZARD, "lizard", 0.8)
    for x, y, l, t in ((22, 40, 24, 196), (25, 28, 27, 218), (34, 20, 26, 240), (46, 16, 20, 262)):
        thorn(a, x, y, l, t, "e6d2a2", 0.5, 1.5)
    gape = {"shout": 11, "grimace": 5, "injured": 5, "smile": 4, "taunt": 7}.get(mood, 0)
    if gape:
        a.shape([(46, 60), (74, 60), (95, 58 + gape), (84, 66 + gape), (58, 72 + gape * 0.6)], "c9ab58", soft=4)
        mouthful(a, [(54, 58), (94, 56), (90, 58 + gape * 0.9), (62, 62 + gape * 0.6)], mood)
        for x in range(62, 92, 7):
            thorn(a, x, 58, 5, 90, "fff6dc", 0.8, 0.8)
        if mood == "taunt":
            a.shape([(80, 60), (100, 64), (102, 70), (98, 67), (78, 66)], "d8506a", soft=2, ink=1)
    a.shape([(18, 46), (24, 30), (42, 20), (60, 22), (74, 32), (92, 42), (101, 50), (98, 59), (80, 63), (58, 66), (44, 74), (26, 70), (17, 58)], "b8963c", soft=8)
    a.shape([(20, 58), (44, 62), (70, 58), (98, 55), (96, 60), (78, 64), (58, 67), (44, 74), (26, 70)], "ecdcaa", ink=0, soft=4, inside=True)
    for x, y, r in ((34, 32, 3), (44, 28, 2.6), (30, 44, 3.2), (40, 42, 2.4), (52, 30, 2.2), (28, 55, 2.4), (39, 53, 2.8), (80, 44, 1.8), (50, 54, 2.2)):
        a.shape(oval(x, y, r, r * 0.8), "8a6a22", ink=0, soft=1.4, inside=True)
    a.strokes(40, 20, 4, 0.8, 0.3, 0.3)
    for x, l, t in ((56, 13, -112), (66, 11, -92)):
        thorn(a, x, 31, l, t, "e6d2a2", 0.7, 1.3)
    a.mark(oval(95, 48, 1.8, 1.4), "1d1208")
    if not gape:
        dip = {"sad": -3}.get(mood, 2)
        a.line([(54, 61), (74, 59 + dip), (95, 55)], 1.6)
    if mood == "injured":
        a.line([(28, 36), (40, 48)], 1.6, "7a2415")
    return a


def lizard_eyes(mood):
    a = Room(*LIZARD, "lizeyes", 0.8)
    for x, y, rx, ry in LIZARD_EYES:
        eye(a, x, y, rx, ry, mood, "d9661c", lid="8a6a22", brow=4, open_=0.2)
    return a


def sickle(up):
    """A hooked blade of bone; upgraded, of glass."""
    a = Art(60, 70, f"sickle{up}")
    c = "f2e4bf" if not up else "ffb648"
    a.shape([(15, 50), (25, 36), (38, 26), (40, 14), (31, 4), (47, 8), (55, 22), (48, 38), (32, 48), (21, 56)], c, soft=4, ink=2, glow=0.1 if up else 0)
    a.shade(ribbon([(20, 50), (36, 38), (46, 24), (42, 11)], [1, 2.4, 2, 0.5]), -0.35, smooth=False)
    a.shape(ribbon([(4, 66), (11, 58), (20, 49)], [7, 7, 8]), "6d4a2a", smooth=False, soft=2)
    for i in range(3):
        x, y = 7 + i * 5, 63 - i * 5
        a.shape(ribbon([(x - 3, y - 3), (x + 3, y + 3)], [3, 3]), "c0c0c0", smooth=False, ink=0.9, soft=1, team=True)
    return a


def tail(name, ramp_colour, tip, bands):
    a = Art(84, 60, name)
    a.shape([(80, 26), (66, 42), (44, 52), (22, 48), (6, 30), (3, 14), (14, 30), (32, 36), (52, 30), (66, 14)], ramp_colour, soft=7)
    a.strokes(20, 200, 6, 0.9, 0.35, 0.3)
    for x, y, t in bands:
        thorn(a, x, y, 9, t, tip, 0.8, 1.1)
    return a


def build_siltblade():
    p = Puppet("Civ/Human/Ninja/Human-Ninja", "Siltblade")
    head = roomy(42, 66)
    for short, mood in (("HeadBase01", "normal"), ("HeadGrimace01", "grimace"), ("HeadInjured01", "injured"), ("HeadSad01", "sad"), ("HeadShout01", "shout"), ("HeadSmile01", "smile"), ("HeadTaunt01", "taunt")):
        p.put(short, lizard_head(mood), head)
    for short, mood in (("EyesBase01", "normal"), ("EyesAngry01", "angry"), ("EyesBig01", "big"), ("EyesDead01", "dead"), ("EyesHappy01", "happy"), ("EyesSad01", "sad"), ("EyesSquint01", "shut"), ("EyesWorried01", "hurt")):
        p.put(short, lizard_eyes(mood), head)
    p.dyed(CLOTH, "Shoulder", "Shoulder02", "LShoulder", "TorsoTop", "TorsoTop02", "TorsoBottom")
    p.dyed(SCALES, "RForearm", "LForearm", "LArm")
    p.put("Sword", sickle(False), (13, 57))
    p.put("Sword2", sickle(True), (13, 57))
    p.add("Tail", "BoneRobeBot", tail("liztail", "b8963c", "e6d2a2", ((60, 38, 60), (44, 46, 85), (28, 45, 110), (14, 34, 140))), (74, 24))
    p.blank("SwordBack")
    veil = Room(*LIZARD, "veil", 0.8)
    veil.shape([(16, 42), (26, 25), (44, 15), (62, 18), (75, 29), (62, 30), (44, 28), (30, 38), (24, 60), (12, 76), (8, 60)], "c6c6c6", team=True, soft=6)
    veil.strokes(16, 150, 10, 1, 0.3, 0.25)
    veil.shape(oval(64, 24, 5, 5), GOLD, ink=1.4, soft=2)
    p.put("Hat", veil, head)
    p.sub(r"(<Part type='Hat' bone=')BoneHat", r"\1BoneHead")
    glint(p, LIZARD_EYES, LIZARD, 0.8, head, "Hat")
    p.write()


# --- the Kiterider: a vulture with a long bow ----------------------------

VULTURE = (100, 92)
VULTURE_EYES = ((60, 34, 6.4, 6.4),)


def vulture_head(mood):
    a = Room(*VULTURE, "vulture", 0.78)
    gape = {"angry": 9, "smile": 3, "tongue": 8, "grimace": 6, "injured": 4}.get(mood, 0)
    if gape:
        a.shape([(64, 48), (80, 48), (88, 52 + gape), (78, 57 + gape), (62, 55 + gape * 0.5)], "b98a35", soft=3)
        mouthful(a, [(64, 46), (86, 46), (84, 50 + gape * 0.8), (68, 52 + gape * 0.5)], mood)
        if mood == "tongue":
            a.shape([(70, 50), (84, 54), (86, 62), (76, 58)], "e0686a", soft=2, ink=1)
    a.shape([(34, 30), (42, 17), (56, 12), (69, 18), (74, 30), (74, 44), (64, 54), (52, 62), (50, 80), (30, 80), (30, 50)], "e39a86", soft=7)
    for x, y in ((38, 50), (42, 58), (37, 66), (44, 71)):
        a.line([(x - 6, y), (x + 1, y + 2), (x + 8, y)], 1.3, "9a4a42", 0.8)
    a.shape([(68, 26), (80, 27), (93, 36), (98, 50), (94, 63), (89, 52), (78, 48), (67, 47)], "e8b645", soft=5)
    a.mark(oval(78, 34, 2.4, 1.6), "3b210c")
    if not gape:
        a.line([(68, 45), (79, 46), (89, 51)], 1.4)
    for x, y, l, t in ((44, 17, 14, -140), (52, 13, 16, -112), (60, 13, 13, -84)):
        leaf(a, x, y, l, t, "e9dcd0", wide=0.24, ink=1.2)
    # A ruff of white feathers at the foot of the neck.
    a.shape([(22, 72), (30, 65), (42, 68), (54, 64), (64, 71), (71, 80), (62, 82), (59, 90), (50, 85), (43, 94), (35, 86), (25, 90), (23, 82), (12, 80)], "f1e7db", soft=6)
    a.strokes(50, lambda x, y: 90 - (x - 42) * 1.8, 7, 1, 0.35, 0.35)
    if mood == "injured":
        a.line([(48, 22), (58, 26)], 1.5, "7a2415")
    return a


def vulture_eyes(mood):
    a = Room(*VULTURE, "vulteyes", 0.78)
    for x, y, rx, ry in VULTURE_EYES:
        eye(a, x, y, rx, ry, mood, "c23a1e", lid="b86a5c", brow=4, open_=0.2)
    return a


def rib_bow(up):
    """Two ribs bound at the grip, strung end to end across the top."""
    w, h = (92, 48) if up else (74, 42)
    a = Art(w, h, f"ribbow{up}")
    m = w / 2
    for f in (-1, 1):
        a.shape(ribbon([(m, h - 9), (m + f * m * 0.45, h - 13), (m + f * (m - 8), 17), (m + f * (m - 4), 7)], [8, 7, 5, 1.6]), "ffb648" if up else "efe0b8", smooth=False, soft=2.4, ink=1.6)
        if up:
            thorn(a, m + f * (m - 12), 20, 12, -90 + f * 60, GOLD)
    for i in range(3):
        a.shape([(m - 7 + i * 5, h - 15), (m - 3 + i * 5, h - 15), (m - 3 + i * 5, h - 4), (m - 7 + i * 5, h - 4)], "c0c0c0", smooth=False, ink=1, soft=1.4, team=True)
    return a


def folded_wing():
    """The wings on the Kiterider's back, half folded."""
    a = Art(96, 84, "wing")
    for i, (t, l) in enumerate(((152, 48), (163, 58), (174, 64), (186, 64), (198, 58), (210, 48))):
        leaf(a, 78 - i * 1.5, 34 + i * 4 - 8, l, t, "54434a" if i % 2 else "6d5a60", wide=0.17, ink=1.6)
    for i, (t, l) in enumerate(((160, 28), (178, 32), (196, 30), (214, 26))):
        leaf(a, 82, 32 + i * 5, l, t, "a58f92", wide=0.3, ink=1.4)
    return a


def build_kiterider():
    p = Puppet("Civ/Human/Archer/Human-Archer", "Kiterider")
    head = roomy(40, 76)
    for short, mood in (("HeadBase01", "normal"), ("HeadAngry01", "angry"), ("HeadFrown01", "normal"), ("HeadGrimace01", "grimace"), ("HeadInjured01", "injured"), ("HeadSmile01", "smile"), ("HeadTaunt01", "tongue"), ("HeadWince01", "grimace")):
        p.put(short, vulture_head(mood), head)
    for short, mood in (("EyesStandard01", "normal"), ("EyesAngry01", "angry"), ("EyesBig01", "big"), ("EyesDead01", "dead"), ("EyesSquint01", "shut")):
        p.put(short, vulture_eyes(mood), head)
    p.dyed(FEATHER, "RForearm", "LForearm", "LForearm02", "LArm", "LShoulder")
    p.dyed(CLOTH, "TorsoTop", "TorsoTop02", "TorsoBottom", "TorsoBottom02", "Shoulder", "Shoulder02", "Quiver")
    p.put("Bow", rib_bow(False), (38, 28))
    p.put("Bow2", rib_bow(True), (47, 33))
    p.add("Wing", "BoneRobeTop", folded_wing(), (74, 46))
    p.blank("Headband", "Feather")
    goggles = Room(*VULTURE, "goggles", 0.78)
    goggles.shape(ribbon([(33, 30), (46, 24), (62, 20), (72, 24)], [6, 7, 7, 6]), "c4c4c4", smooth=False, team=True, soft=2)
    for x, y, r in ((52, 21, 8), (67, 20, 7)):
        goggles.shape(oval(x, y, r, r), "8a5a26", soft=2.4)
        goggles.shape(oval(x, y, r * 0.66, r * 0.66), "ffb648", ink=1.2, soft=2.4, glow=0.15)
    p.put("Hat", goggles, head)
    p.sub(r"(<Part type='Hat' bone=')BoneHat", r"\1BoneHead")
    glint(p, VULTURE_EYES, VULTURE, 0.78, head, "Hat")
    p.write()


# --- the Drummer: an armadillo ------------------------------------------

DILLO = (108, 78)
DILLO_EYES = ((74, 44, 5.4, 6), (57, 46, 6.4, 6.8))


def dillo_head(mood):
    a = Room(*DILLO, "dillo", 0.84)
    for pts in ([(56, 24), (54, 6), (62, 1), (70, 10), (68, 26)], [(36, 28), (26, 10), (32, 3), (43, 9), (50, 24)]):
        a.shape(pts, "d69a7c", soft=4)
        q = np.array(pts, float)
        a.mark(q.mean(0) + (q - q.mean(0)) * 0.55, "8f4a44", 0.8)
    gape = {"yell": 9, "happy": 5, "hurt": 4, "angry": 5}.get(mood, 0)
    a.shape([(30, 40), (40, 26), (58, 22), (76, 30), (90, 48), (100, 56), (100, 63), (88, 66), (70, 70), (52, 72), (36, 66)], "e6b594", soft=7)
    if gape:
        mouthful(a, [(68, 62), (88, 60), (84, 62 + gape), (72, 64 + gape)], mood)
    else:
        a.line([(70, 64), (80, 65), (90, 61)], 1.4)
    a.mark([(93, 53), (101, 55), (102, 60), (96, 61)], "5a2a2a")
    # The shell comes down over the brow in bands.
    for i, (w, y) in enumerate(((32, 40), (28, 32), (22, 25))):
        a.shape([(50 - w, y + 14), (50 - w * 0.9, y), (52, y - 9), (50 + w * 0.82, y - 2), (50 + w * 0.8, y + 4), (52, y - 1), (50 - w * 0.6, y + 8)], ("a3634f", "b8775e", "c98a70")[i], soft=4, ink=1.7)
        a.strokes(7, 90, 5, 1, 0.45, 0.3)
    a.mark(oval(66, 58, 4.4, 2.6), "e07a62", 0.5, anywhere=True)
    if mood == "hurt":
        a.line([(40, 24), (48, 32)], 1.6, "4a1512")
    return a


def dillo_eyes(mood):
    a = Room(*DILLO, "dilloeyes", 0.84)
    for x, y, rx, ry in DILLO_EYES:
        eye(a, x, y, rx, ry, mood, "4a8f86", lid="b8775e", brow=2.6, open_=0.4)
    return a


def mallet(up):
    w, h = (40, 66) if up else (32, 46)
    a = Art(w, h, f"mallet{up}")
    c = w / 2
    a.shape(ribbon([(c, h - 3), (c, 16)], [4.5, 4.5], smooth=False), "8a5a30", smooth=False, soft=1.6)
    a.shape(oval(c, 14, c - 4, 11), GOLD if up else "efe0b8", soft=4, ink=1.9)
    a.shape(ribbon([(c - (c - 5), 14), (c, 17), (c + (c - 5), 14)], [5, 5, 5]), "c0c0c0", team=True, smooth=False, ink=1.1, soft=1.4)
    if up:
        for t in (-150, -90, -30):
            thorn(a, c + np.cos(np.radians(t)) * 13, 14 + np.sin(np.radians(t)) * 8, 7, t, "fff0b8")
    return a


def build_drummer():
    p = Puppet("Civ/Dwarf/Engineer/Dwf-Engineer", "Drummer")
    head = roomy(48, 64)
    for short, mood in (("HeadYell", "yell"), ("HeadNormal", "normal"), ("HeadHurt", "hurt"), ("HeadHappy", "happy"), ("HeadAngry", "angry")):
        p.put(short, dillo_head(mood), head)
    for short, mood in (("EyesWorried", "sad"), ("EyesShut", "shut"), ("EyesHappy", "normal"), ("EyesDead", "dead"), ("EyesAngry", "angry")):
        p.put(short, dillo_eyes(mood), head)
    for up in ("", "Upgrade"):
        p.dyed(PLATE, "LShoulder" + up, "LArm" + up, "RArm" + up, "RForearm" + up)
        p.dyed(CLOTH, "TorsoBottom" + up)
        a = p.over("TorsoTop" + up, CLOTH)
        for i in range(3):
            a.shape(ribbon([(5, 12 + i * 7), (16, 15 + i * 7), (28, 11 + i * 7)], [5, 6, 5]), GOLD if up else "b8775e", ink=1.1, soft=2, inside=True)
        p.put("TorsoTop" + up, a)
    p.put("Wrench", mallet(False), (16, 38))
    p.put("WrenchUpgrade", mallet(True), (20, 50))
    band = Room(*DILLO, "band", 0.84)
    band.shape(ribbon([(24, 42), (38, 33), (56, 30), (76, 34)], [6, 7, 7, 6]), "c6c6c6", team=True, smooth=False, soft=2.2)
    p.put("Bandana", band, head)
    bells = Room(*DILLO, "bells", 0.84)
    bells.shape(ribbon([(24, 42), (38, 33), (56, 30), (76, 34)], [6, 7, 7, 6]), "c6c6c6", team=True, smooth=False, soft=2.2)
    for x, y in ((28, 42), (41, 36), (55, 34), (70, 36)):
        bells.shape(oval(x, y + 3, 5, 5.4), GOLD, ink=1.3, soft=2.4)
        bells.line([(x, y + 4), (x, y + 8)], 1.2)
    p.put("Goggles", bells, head)
    # A plated back, where the engineer's hair was.
    shell = Art(76, 84, "shell")
    for i in range(5):
        y = 14 + i * 13
        shell.shape([(56, y - 8), (30, y - 9), (10 + abs(i - 2) * 4, y + 2), (12 + abs(i - 2) * 4, y + 12), (34, y + 6), (58, y + 8)], "a3634f" if i % 2 else "bd7d63", soft=4, ink=1.8)
        shell.strokes(8, 100, 6, 1, 0.45, 0.3)
    p.add("Shell", "BoneRobeTop", shell, (46, 48))
    p.blank("Hairties")
    glint(p, DILLO_EYES, DILLO, 0.84, head, "Helm")
    p.write()


# --- the Glasswright: a camel -------------------------------------------

CAMEL = (112, 104)
CAMEL_EYES = ((74, 38, 5, 6), (57, 41, 6.6, 6.8))


def camel_head(mood):
    a = Room(*CAMEL, "camel", 0.84)
    for pts in ([(38, 32), (24, 24), (16, 28), (20, 38), (36, 42)], [(66, 24), (66, 12), (72, 10), (76, 18), (74, 28)]):
        a.shape(pts, "b98450", soft=4)
    # A beard of wool, and the long lip over it.
    a.shape([(34, 62), (32, 80), (42, 96), (50, 90), (58, 101), (64, 88), (74, 88), (72, 66)], "8a5a2c", soft=6)
    a.strokes(50, 88, 9, 1, 0.4, 0.3)
    gape = {"yell": 10, "grimace": 5, "taunt": 6, "smile": 4, "injured": 5}.get(mood, 0)
    if gape:
        a.shape([(62, 70), (84, 72), (98, 70 + gape), (88, 78 + gape), (66, 78 + gape * 0.6)], "c99a62", soft=4)
        mouthful(a, [(64, 70), (98, 69), (92, 72 + gape * 0.8), (70, 74 + gape * 0.6)], mood)
        for x in (76, 83, 90):
            a.mark([(x, 69), (x + 6, 69), (x + 6, 74), (x, 74)], "f7ecc6", smooth=False)
    a.shape([(32, 44), (38, 28), (54, 20), (72, 24), (84, 38), (98, 48), (108, 58), (107, 69), (94, 74), (76, 72), (60, 78), (42, 72), (32, 60)], "cf9a5c", soft=8)
    a.strokes(60, lambda x, y: 150 if x < 52 else 25, 6, 0.9, 0.3, 0.25)
    a.shape([(86, 48), (100, 50), (108, 58), (107, 69), (94, 74), (80, 70), (80, 58)], "ecc792", ink=0, soft=5, inside=True)
    a.line([(97, 55), (102, 58), (99, 61)], 1.8)
    if not gape:
        a.line([(78, 69), (90, 66 if mood == "sad" else 71), (105, 67)], 1.6)
    # Wool in his eyes.
    a.shape([(30, 42), (28, 32), (35, 27), (34, 18), (43, 17), (46, 9), (54, 13), (61, 7), (66, 14), (73, 15), (71, 23), (75, 29), (67, 29), (65, 35), (58, 30), (52, 37), (47, 31), (41, 42), (37, 37)], "8a5a2c", soft=6)
    a.strokes(60, lambda x, y: 200 + (x - 30) * 2.4, 7, 1, 0.45, 0.35)
    for curl in ([(38, 33), (39, 25), (46, 22), (50, 27), (46, 30)], [(54, 26), (55, 17), (63, 15), (67, 21), (62, 24)]):
        a.line(curl, 1.3, "4d2f14", 0.8)
    if mood == "injured":
        a.line([(40, 50), (50, 56)], 1.5, "5a1a10")
    return a


def camel_eyes(mood):
    a = Room(*CAMEL, "cameleyes", 0.84)
    for x, y, rx, ry in CAMEL_EYES:
        eye(a, x, y, rx, ry, mood, "6b3a16", lid="b07a42", brow=3, open_=-0.1)
        if mood not in ("dead", "shut"):
            for q in (0.2, 0.7):
                a.line([(x - rx * q, y - ry * 0.5), (x - rx * (q + 0.7), y - ry * 1.3)], 1.1, anywhere=True)
    return a


def blowpipe(up):
    """A glassblower's pipe with a gather of hot glass on it."""
    w, h = (48, 92) if up else (38, 62)
    a = Art(w, h, f"pipe{up}")
    c = w / 2
    a.shape(ribbon([(c, h - 3), (c, 22)], [4, 4.4], smooth=False), "7d6a5c", smooth=False, soft=1.6)
    r = 17 if up else 13
    a.shape(oval(c, r + 4, r, r * 1.05), "ff9a2e", soft=6, ink=1.9, glow=0.15)
    a.shape(oval(c - 1, r + 7, r * 0.55, r * 0.55), "ffe58a", ink=0, soft=4, inside=True, glow=0.3)
    a.mark(oval(c - r * 0.4, r * 0.7 + 2, r * 0.16, r * 0.3, 25), "ffffff", 0.9)
    if up:
        a.shape(ribbon([(c - 15, 30), (c, 40), (c + 15, 30)], [4, 6, 4]), GOLD, ink=1.4, soft=2)
    for i in range(3):
        y = h - 9 - i * 6
        a.shape([(c - 5, y - 1), (c + 5, y - 3), (c + 5, y + 1.5), (c - 5, y + 3.5)], "bcbcbc", smooth=False, ink=1, soft=1.4, team=True)
    return a


def build_glasswright():
    p = Puppet("Civ/Human/Wizard/Human-Wizard", "Glasswright")
    head = roomy(52, 52)
    for short, mood in (("HeadBase01", "normal"), ("HeadGrimace01", "grimace"), ("HeadInjured01", "injured"), ("HeadSad01", "sad"), ("HeadSmile01", "smile"), ("HeadTaunt01", "taunt"), ("HeadWince01", "grimace"), ("HeadYell01", "yell")):
        p.put(short, camel_head(mood), head)
    for short, mood in (("EyesBase01", "normal"), ("EyesAngry01", "angry"), ("EyesBrowsDown01", "angry"), ("EyesDead01", "dead"), ("EyesSquint01", "shut"), ("EyesSurprised01", "big"), ("EyesWorried01", "sad")):
        p.put(short, camel_eyes(mood), head)
    p.dyed(WOOL, "RForearm01", "RForearm02", "LForearm01", "LArm01", "LLeg01", "RLeg01")
    p.dyed(CLOTH, "Shoulder02", "Shoulder03", "RobeTop02", "RobeTop03", "RobeBottom01", "RobeBottom02")
    p.put("Staff01", blowpipe(False), (19, 40))
    p.put("Staff02", blowpipe(True), (24, 56))
    # The hump he keeps under his cape, which is only cloth now.
    hump = Art(80, 72, "hump")
    hump.shape([(74, 60), (56, 66), (28, 62), (8, 44), (8, 22), (24, 8), (44, 12), (60, 28), (76, 38)], "cf9a5c", soft=9, ink=2)
    hump.strokes(60, 220, 9, 1.1, 0.4, 0.3)
    hump.shape([(8, 40), (26, 30), (52, 34), (74, 46), (72, 58), (50, 52), (28, 50), (12, 56)], "c4c4c4", team=True, soft=4, ink=1.6, inside=True)
    p.add("Hump", "BoneRobeTop", hump, (62, 56))
    p.blank("CapeDownEnd", "CapeDownStart", "CapeOutEnd", "CapeOutStart", "HatTop")
    fez = Room(*CAMEL, "fez", 0.84)
    fez.shape([(44, 24), (47, 4), (67, 3), (72, 21), (58, 26)], "c6c6c6", team=True, soft=5)
    fez.shape(ribbon([(43, 23), (58, 27), (73, 21)], [5, 6, 5]), GOLD, ink=1.3, soft=2)
    fez.line([(57, 4), (44, 8), (38, 20)], 1.8, GOLD, anywhere=True)
    fez.shape(oval(38, 23, 3.4, 5), GOLD, ink=1.2, soft=1.6)
    p.put("Hat03", fez, head)
    p.sub(r"(<Part type='Hat' bone=')BoneHat", r"\1BoneHead")
    glint(p, CAMEL_EYES, CAMEL, 0.84, head, "Hat")
    p.write()


# --- the Whisperer: a hooded cobra --------------------------------------

SNAKE = (116, 122)
SNAKE_EYES = ((80, 46, 5, 5.6), (62, 48, 6.6, 6.6))


def snake_head(mood):
    a = Room(*SNAKE, "snake", 0.9)
    a.shape([(56, 14), (30, 20), (12, 42), (10, 66), (24, 88), (42, 102), (60, 108), (78, 100), (92, 84), (96, 62), (90, 36), (76, 20)], "5b4a78", soft=11, ink=2.1)
    a.strokes(60, 90, 8, 1, 0.3, 0.25)
    a.shape([(54, 26), (34, 32), (22, 48), (22, 66), (34, 84), (54, 96), (72, 88), (84, 68), (84, 44), (72, 30)], "c2c2c2", team=True, soft=7, ink=1.5, inside=True)
    # The mark on the hood: two spirals, one either side.
    for x, f in ((30, -1), (84, 1)):
        q = np.linspace(0, 3.4 * np.pi, 40)
        a.line([(x + f * np.cos(t) * (1 + t * 0.85), 62 + np.sin(t) * (1 + t * 0.95)) for t in q], 1.8, GOLD, anywhere=True)
    for i in range(5):
        a.shape([(46, 70 + i * 8), (74, 70 + i * 8), (71, 78 + i * 8), (49, 78 + i * 8)], "e9dcc0", smooth=False, ink=1.1, soft=2.4)
    gape = {"yell": 11, "grimace": 5, "injured": 4, "smile": 3, "angry": 7}.get(mood, 0)
    if gape:
        a.shape([(54, 64), (76, 66), (92, 64 + gape), (82, 70 + gape), (60, 72 + gape * 0.6)], "8a78a6", soft=4)
        mouthful(a, [(58, 62), (92, 62), (88, 64 + gape * 0.9), (64, 66 + gape * 0.6)], mood)
        for x in (74, 86):
            thorn(a, x, 62, 5 + gape * 0.6, 92, "fff6dc", 0.6, 0.8)
    a.shape([(42, 50), (46, 34), (62, 27), (80, 32), (94, 46), (102, 56), (98, 65), (80, 69), (62, 69), (48, 64)], "8a78a6", soft=7)
    a.shape([(58, 62), (78, 62), (101, 57), (98, 65), (80, 69), (62, 69)], "d9cde6", ink=0, soft=3, inside=True)
    a.strokes(26, 25, 5, 0.8, 0.3, 0.3)
    a.mark(oval(97, 54, 1.7, 1.2), "160f1e")
    if not gape:
        a.line([(62, 65), (82, 64), (100, 59)], 1.4)
        a.shape([(99, 60), (110, 64), (115, 61), (111, 66), (114, 71), (107, 67), (98, 63)], "d8506a", ink=0.9, soft=1)
    a.shape([(62, 29), (70, 36), (64, 44), (57, 37)], GOLD, smooth=False, ink=1.3, soft=2)
    if mood == "injured":
        a.line([(48, 42), (56, 54)], 1.5, "3a1020")
    return a


def snake_eyes(mood):
    a = Room(*SNAKE, "snakeeyes", 0.9)
    for x, y, rx, ry in SNAKE_EYES:
        eye(a, x, y, rx, ry, mood, "b04be0", lid="6d5a8c", brow=3, open_=0.1)
        if mood in ("normal", "angry", "sad", "big", "hurt"):
            a.mark(oval(x + rx * 0.24, y, 0.9, ry * 0.62), "0c0612", anywhere=True)
    return a


def build_whisperer():
    p = Puppet("Civ/DarkElf/VoidMonk/DE-VoidMonk", "Whisperer")
    head = roomy(56, 88)
    for short, mood in (("HeadBase01", "normal"), ("HeadAngry01", "angry"), ("HeadGrimace01", "grimace"), ("HeadInjured01", "injured"), ("HeadSmile01", "smile"), ("HeadWince01", "grimace"), ("HeadYell01", "yell")):
        p.put(short, snake_head(mood), head)
    for short, mood in (("EyesBase01", "normal"), ("EyesAttack01", "angry"), ("EyesDead01", "dead"), ("EyesInjured01", "hurt"), ("EyesSad01", "sad"), ("EyesSquint01", "shut"), ("EyesSurprised01", "big"), ("EyesWink01", "shut")):
        p.put(short, snake_eyes(mood), head)
    p.dyed(COBRA, "LShoulder01", "LArm01", "RShoulder01", "RArm01", "LShoulderUpgrade01", "RShoulderUpgrade01", "TorsoTop01", "TorsoTopUpgrade01")
    # She stands on her own coils: robes to the ground over them.
    for short, up in (("TorsoBottom01", 0), ("TorsoBottomUpgrade01", 1)):
        a = Art(84, 62, f"coils{up}")
        a.shape([(76, 48), (60, 58), (30, 60), (8, 52), (4, 42), (22, 36), (58, 36)], "8a78a6", soft=6, ink=1.9)
        a.strokes(26, 0, 6, 0.9, 0.35, 0.3)
        a.shape([(24, 6), (56, 6), (66, 28), (70, 46), (58, 42), (50, 50), (40, 43), (30, 50), (22, 42), (12, 46), (16, 26)], "c4c4c4", team=True, soft=6, ink=1.8)
        a.strokes(18, 90, 10, 1, 0.35, 0.25, 8)
        a.shape(ribbon([(22, 9), (40, 13), (58, 9)], [6, 7, 6]), GOLD if up else "b08a4a", ink=1.4, soft=2)
        a.shape(oval(40, 13, 5, 5), "b04be0", ink=1.3, soft=2, glow=0.15)
        p.put(short, a, (40, 14))
    p.blank("LLeg", "RLeg", "Bandana")
    crown = Room(*SNAKE, "snakecrown", 0.9)
    crown.shape(ribbon([(40, 42), (50, 32), (66, 28), (82, 32)], [6, 8, 8, 6]), GOLD, smooth=False, soft=2)
    for x, y, l, t in ((44, 37, 16, -125), (56, 30, 22, -100), (68, 28, 22, -78), (79, 31, 15, -55)):
        thorn(crown, x, y, l, t, "ffe08a", 0.5, 1.4)
        crown.shape(oval(x, y, 2.8, 2.8), "b04be0", ink=1, soft=1.2)
    p.put("HelmUpgrade01", crown, head)
    glint(p, SNAKE_EYES, SNAKE, 0.9, head, "Helm")
    p.write()


# --- the wyrm ------------------------------------------------------------


def wyrm_head(gape):
    """A blunt beaked snout under a rack of three horns, with a lantern eye either side."""
    a = Room(128, 104, f"wyrm{gape}")
    for pts, w in (([(40, 40), (22, 26), (6, 26)], [15, 10, 1]), ([(52, 30), (40, 10), (24, 2)], [15, 10, 1]), ([(68, 28), (68, 10), (58, 0)], [12, 8, 1])):
        a.shape(ribbon(pts, w), "e8d5a6", soft=3, ink=1.8)
        a.strokes(6, 40, 5, 1, 0.4, 0.2)
    d = gape * 20
    a.shape([(52, 70), (80, 68), (112, 72 + d), (102, 86 + d), (70, 90 + d * 0.5), (46, 86)], "7a4a5c", soft=6, ink=2)
    if gape:
        a.shape([(62, 64), (114, 62), (106, 70 + d), (74, 78 + d * 0.5)], "4a1020", soft=4, ink=1.4, puff=0.4)
        a.shape([(74, 72), (98, 74 + d * 0.5), (92, 80 + d * 0.6), (74, 80)], "e0607a", soft=2.5, ink=1)
        for x in (74, 86, 98):
            thorn(a, x, 78 + d * 0.62 + (x - 74) * 0.12, 9, -88, "fff2d0", 0.7, 1)
    a.shape([(26, 52), (36, 34), (58, 25), (82, 30), (104, 44), (124, 62), (119, 73), (98, 71), (74, 74), (52, 82), (32, 74)], "a0607a", soft=9, ink=2.2)
    a.strokes(50, 20, 8, 1.1, 0.35, 0.3)
    a.shape([(100, 42), (118, 54), (127, 68), (116, 80), (112, 70), (96, 66)], "e8d5a6", soft=4, ink=1.8)
    if gape:
        for x in (76, 88):
            thorn(a, x, 72, 10, 92, "fff2d0", 0.7, 1)
    a.shape([(46, 42), (62, 32), (84, 36), (96, 46), (78, 44), (60, 48)], "c4c4c4", team=True, soft=3.4, ink=1.6)
    for x, y, r in ((78, 54, 7), (62, 60, 4.6), (50, 62, 3.4)):
        a.shape(oval(x, y, r, r * 0.86), "7df0d0", soft=3, ink=1.7, glow=0.2)
    a.mark(oval(80, 54, 2, 4.8), "0b1c20", anywhere=True)
    return a


def wyrm_ring(i):
    """One ring of its body: a plated back in its side's colour over a pale belly, glowing down the seam."""
    w = (62, 70, 78)[i]
    a = Art(w + 14, 50, f"ring{i}")
    c = (w + 14) / 2
    for f in (-1, 1):
        thorn(a, c + f * w * 0.4, 26, 15, 90 - f * 62, "e8d5a6", 0.7, 1.5)
    a.shape(oval(c, 25, w * 0.46, 20), "a0607a", soft=8, ink=2.1)
    a.shape([(c + w * 0.02, 6), (c + w * 0.42, 15), (c + w * 0.44, 32), (c + w * 0.1, 45)], "f0d2b4", soft=5, ink=0, inside=True)
    a.shape([(c - w * 0.46, 30), (c - w * 0.36, 10), (c, 4), (c + w * 0.14, 9), (c - w * 0.1, 22), (c - w * 0.22, 40)], "c4c4c4", team=True, soft=5, ink=1.6, inside=True)
    for k in range(3):
        a.shape(oval(c + w * 0.05 - k * 1.5, 14 + k * 10, 2.6, 3), "7df0d0", ink=1, soft=1.4, glow=0.25)
    return a


def mound(w, h, name):
    a = Art(w, h, name)
    a.shape([(4, h - 6), (w * 0.14, h * 0.5), (w * 0.34, h * 0.2), (w * 0.56, h * 0.14), (w * 0.8, h * 0.42), (w - 4, h - 6), (w * 0.7, h - 3), (w * 0.3, h - 3)], SAND, soft=7, ink=1.9)
    a.strokes(round(w / 4), 8, 12, 1.1, 0.3, 0.35, 10)
    return a


def grain(name, size=12):
    a = Art(size, size, name)
    a.shape(oval(size / 2, size / 2, size * 0.32, size * 0.28), SAND, ink=1.1, soft=2)
    return a


def build_wyrm():
    tex, clip = f"{OUT}/Wyrm/Textures", f"{OUT}/Wyrm"
    looks = {
        "Shadow": picture(f"{tex}/SC-WyrmShadow.png", shadow(110, 34)),
        "Head": picture(f"{tex}/SC-WyrmHead.png", wyrm_head(0), roomy(48, 74)),
        "HeadOpen": picture(f"{tex}/SC-WyrmHeadOpen.png", wyrm_head(1), roomy(48, 74)),
        "Mound": picture(f"{tex}/SC-WyrmMound.png", mound(122, 44, "wyrmmound"), (61, 38)),
        "Grain": picture(f"{tex}/SC-WyrmGrain.png", grain("wyrmgrain")),
        **{f"Ring{i}": picture(f"{tex}/SC-WyrmRing{i}.png", wyrm_ring(i)) for i in range(3)},
    }
    grains = [f"BoneGrain{i}" for i in range(4)]
    parts = [
        ("Shadow", "BoneShadow", "Shadow"),
        ("Ring2", "BoneRing2", "Ring2"), ("Ring1", "BoneRing1", "Ring1"), ("Ring0", "BoneRing0", "Ring0"),
        ("Head", "BoneHead", "Head"), ("HeadOpen", "BoneHeadOpen", "HeadOpen"),
        ("Mound", "BoneMound", "Mound"),
        *((f"Grain{i}", b, "Grain") for i, b in enumerate(grains)),
    ]
    off = {"a": 0}

    def posed(steps, spray=()):
        """
        Clips by the shape of the neck: (time, how far out of the sand 0-1,
        lean forward, mouth open). The rings string out along it.
        """
        bones = {b: [] for b in ("BoneShadow", "BoneRing2", "BoneRing1", "BoneRing0", "BoneHead", "BoneHeadOpen", "BoneMound")}
        for t, out, lean, gape in steps:
            seen = 255 if out > 0.12 else 0
            for b, up, push, size in (("BoneRing2", 22, 0.0, 1), ("BoneRing1", 46, 0.22, 1), ("BoneRing0", 68, 0.52, 1)):
                bones[b].append((t, {"x": -8 + lean * push, "y": 6 + (up - 6) * out - abs(lean) * push * 0.22, "r": lean * 0.32 * push * 2, "sy": size, "a": seen}))
            top = {"x": -4 + lean, "y": 8 + 78 * out - abs(lean) * 0.42, "r": lean * 0.3}
            bones["BoneHead"].append((t, dict(top, a=0 if gape else seen)))
            bones["BoneHeadOpen"].append((t, dict(top, a=seen if gape else 0)))
            bones["BoneMound"].append((t, {"y": 0, "sx": 0.8 + 0.2 * out, "sy": 0.7 + 0.3 * out}))
            bones["BoneShadow"].append((t, {}))
        for i, b in enumerate(grains):
            bones[b] = [(0, off)]
            for at in spray:
                x = (-1) ** i * (34 + 14 * i)
                bones[b] += [(at, {"x": x * 0.3, "y": 12, "a": 0}), (at + 0.03, {"a": 255}), (at + 0.2, {"x": x * 0.7, "y": 54 + 9 * i}), (at + 0.45, {"x": x, "y": 4, "a": 0})]
        return bones

    write_clip(f"{clip}/Idle01", posed([(0, 1, 0, 0), (0.8, 0.95, 5, 0), (1.6, 1, 0, 0), (2.4, 1.04, -5, 0), (3.2, 1, 0, 0)]), 3.2)
    write_clip(f"{clip}/IdleActive01", posed([(0, 1, 0, 0), (0.25, 1.14, -8, 0), (0.3, 1.14, -8, 1), (0.7, 1.1, 8, 1), (0.75, 1.08, 8, 0), (1.2, 1, 0, 0)]), 1.2)
    write_clip(f"{clip}/IdleWeak01", posed([(0, 0.62, 12, 0), (1, 0.55, 16, 0), (2, 0.62, 12, 0)]), 2)
    write_clip(f"{clip}/Rise01", posed([(0, 0, 0, 0), (0.12, 0.1, 0, 0), (0.16, 0.2, 0, 1), (0.42, 1.36, -6, 1), (0.7, 0.92, 10, 1), (0.75, 0.92, 10, 0), (1.0, 1, 0, 0)], (0.1, 0.5)), 1.0)
    # It goes under and travels as a moving heap of sand.
    write_clip(f"{clip}/Move01", posed([(0, 1, 0, 0), (0.16, 0.05, 10, 0), (0.7, 0.05, 10, 0), (0.86, 1.12, -4, 0), (1.0, 1, 0, 0)], (0.1, 0.5)), 1.0)
    write_clip(f"{clip}/Bite01", posed([(0, 1, 0, 0), (0.22, 1.16, -22, 0), (0.26, 1.16, -22, 1), (0.42, 0.86, 62, 1), (0.52, 0.8, 66, 1), (0.55, 0.8, 66, 0), (0.9, 1, 0, 0)], (0.4,)), 0.95)
    write_clip(f"{clip}/BiteBig01", posed([(0, 1, 0, 0), (0.2, 0.05, 0, 0), (0.5, 0.05, 0, 0), (0.54, 0.3, 10, 1), (0.72, 1.4, 34, 1), (0.92, 0.7, 72, 1), (1.05, 0.7, 72, 0), (1.45, 1, 0, 0)], (0.1, 0.55, 0.88)), 1.5)
    write_clip(f"{clip}/Damaged01", posed([(0, 1, 0, 1), (0.1, 0.9, -26, 1), (0.28, 0.96, 10, 1), (0.32, 0.98, 8, 0), (0.5, 1, 0, 0)]), 0.5)
    down = posed([(0, 1, 0, 1), (0.2, 1.2, -18, 1), (0.6, 0.5, 40, 1), (0.9, 0.0, 30, 0)], (0.6,))
    down["BoneMound"] += [(1.2, {"sx": 0.6, "sy": 0.1, "a": 0})]
    down["BoneShadow"] += [(1.2, {"a": 0})]
    write_clip(f"{clip}/Sink01", down, 1.2)
    gone = {b: [(0, off)] for b in ("BoneShadow", "BoneRing2", "BoneRing1", "BoneRing0", "BoneHead", "BoneHeadOpen", "BoneMound", *grains)}
    write_clip(f"{clip}/Gone01", gone, 0.5)
    write_puppet(f"{clip}/SC-Wyrm", looks, parts, {
        **{k: f"{clip}/Idle01" for k in ("PickedUp", "Sleep", "Select", "Idle", "IdleFull", "Bored")},
        **{k: f"{clip}/IdleActive01" for k in ("IdleActive", "Cheer", "Taunt", "Ability")},
        "IdleWeak": f"{clip}/IdleWeak01",
        "Defeated": f"{clip}/IdleWeak01",
        "Deploy": (f"{clip}/Rise01", [(0.1, ROAR)]),
        "Move": (f"{clip}/Move01", [(0.0, DIG)]),
        "Attack": (f"{clip}/Bite01", [(0.3, ROAR)]),
        "AttackBig": (f"{clip}/BiteBig01", [(0.0, DIG), (0.55, ROAR)]),
        "Damaged": (f"{clip}/Damaged01", [(0, "Game_Damage_Opponent")]),
        "KnockedOut": (f"{clip}/Sink01", [(0, ROAR)]),
        "KnockedOutIdle": f"{clip}/Gone01",
        "Death": f"{clip}/Gone01",
    }, corner=(-50, 0))
    path = DATA / f"{clip}/SC-Wyrm.Puppet"
    text = path.read_text("utf-8")
    for name, at in (("Bite01", 0.44), ("BiteBig01", 0.9)):
        text = text.replace(f"name='{clip}/{name}'>\n", f"name='{clip}/{name}'>\n      <Tag Time=\"{at}\" Type=\"Attack\"/>\n")
    path.write_text(text, "utf-8")


# Shipped sounds that suit: the ground giving way, and something big in it.
DIG = "sound/DWF_Teleport_Core.mp3"
ROAR = "sound/Orc_Thorn_Fire.mp3"


# --- the drum -------------------------------------------------------------


def drum_body(weak):
    a = Art(92, 84, f"drum{weak}")
    for x, f in ((20, -1), (72, 1)):
        a.shape(ribbon([(x, 48), (x + f * 12, 62), (x + f * 9, 80)], [9, 8, 3]), "e8d5a6", soft=2.4, ink=1.7)
    a.shape([(12, 22), (16, 54), (30, 70), (62, 70), (76, 54), (80, 22)], "8a4f34", soft=8, ink=2.2)
    a.strokes(30, 88, 9, 1, 0.45, 0.3, 8)
    a.shape([(13, 34), (46, 44), (79, 34), (77, 46), (46, 57), (15, 46)], "c4c4c4", team=True, smooth=False, soft=3, ink=1.6)
    for x in (22, 38, 54, 70):
        a.line([(x, 26), (x + 5, 52)], 2, "f0dfb4", anywhere=True)
    a.shape(oval(46, 20, 36, 14), "e8d5a6", soft=5, ink=2.2)
    a.shape(oval(46, 20, 28, 9.6), "f7ebc8", soft=5, ink=1.2)
    q = np.linspace(0, 4 * np.pi, 50)
    a.line([(46 + np.cos(t) * t * 1.6, 20 + np.sin(t) * t * 0.55) for t in q], 1.8, "a0607a", anywhere=True)
    if weak:
        a.line([(26, 14), (38, 22), (34, 28), (50, 30)], 2.4)
        a.line([(60, 40), (56, 52), (64, 62)], 2.4)
    return a


def beater():
    a = Art(28, 62, "beater")
    a.shape(ribbon([(14, 58), (14, 20)], [4.6, 4.6], smooth=False), "8a5a30", smooth=False, soft=1.5)
    a.shape(oval(14, 13, 10, 10), "e8d5a6", soft=3, ink=1.8)
    a.shape(ribbon([(5, 14), (14, 17), (23, 14)], [4, 4, 4]), "c4c4c4", team=True, ink=1, soft=1.2)
    return a


def build_drum():
    tex, clip = f"{OUT}/Drum/Textures", f"{OUT}/Drum"
    looks = {
        "Shadow": picture(f"{tex}/SC-DrumShadow.png", shadow(90, 30)),
        "Ripple": picture(f"{tex}/SC-DrumRipple.png", glow(190, 100, GOLD, 1.5, ring=0.85)),
        "Drum": picture(f"{tex}/SC-DrumBody.png", drum_body(False), (46, 76)),
        "DrumWeak": picture(f"{tex}/SC-DrumBodyWeak.png", drum_body(True), (46, 76)),
        "Beater": picture(f"{tex}/SC-DrumBeater.png", beater(), (14, 56)),
        "Mound": picture(f"{tex}/SC-DrumMound.png", mound(104, 30, "drummound"), (52, 24)),
    }
    parts = [("Shadow", "BoneShadow", "Shadow"), ("Ripple1", "BoneRipple1", "Ripple"), ("Ripple2", "BoneRipple2", "Ripple"), ("Beater", "BoneBeater", "Beater"), ("Drum", "BoneDrum", "Drum", {"HealthWeak": "DrumWeak"}), ("Mound", "BoneMound", "Mound")]
    still_ = {"BoneShadow": [(0, {})], "BoneMound": [(0, {"y": -2})]}
    off = {"a": 0}
    up, hit = {"x": 34, "y": 66, "r": 24}, {"x": 26, "y": 62, "r": -52}
    beats = (0.4, 0.75)

    def ripple(at, end):
        return [(0, {"y": 4, "sx": 0.3, "sy": 0.3, "a": 0}), (at, {}), (at + 0.03, {"a": 230}), (min(at + 0.8, end), {"sx": 1.5, "sy": 1.5, "a": 0})]

    write_clip(f"{clip}/Beat01", {
        **still_,
        "BoneDrum": [(0, {})] + [x for t in beats for x in ((t, {"sx": 1, "sy": 1}), (t + 0.06, {"sx": 1.07, "sy": 0.9}), (t + 0.2, {"sx": 1, "sy": 1}))],
        "BoneBeater": [(0, up)] + [x for t in beats for x in ((t - 0.12, up), (t, hit), (t + 0.16, up))] + [(1.6, up)],
        "BoneRipple1": ripple(beats[0], 1.6), "BoneRipple2": ripple(beats[1], 1.6),
    }, 1.6)
    write_clip(f"{clip}/Plant01", {
        "BoneShadow": [(0, off), (0.25, {"a": 255})],
        "BoneMound": [(0, {"y": -2, "sx": 0.2, "sy": 0.1}), (0.24, {}), (0.36, {"sx": 1.25, "sy": 1.5}), (0.55, {"sx": 1, "sy": 1})],
        "BoneDrum": [(0, {"y": 70, "a": 0}), (0.05, {"a": 255}), (0.24, {"y": -4}), (0.32, {"y": -2, "sx": 1.14, "sy": 0.8}), (0.5, {"y": 0, "sx": 1, "sy": 1})],
        "BoneBeater": [(0, dict(up, a=0)), (0.4, {}), (0.45, {"a": 255}), (0.6, hit), (0.75, up)],
        "BoneRipple1": ripple(0.24, 0.9), "BoneRipple2": [(0, off)],
    }, 0.9)
    write_clip(f"{clip}/Damaged01", {**still_, "BoneDrum": [(0, {}), (0.06, {"r": -9}), (0.18, {"r": 7}), (0.32, {"r": -3}), (0.45, {"r": 0})], "BoneBeater": [(0, up)], "BoneRipple1": [(0, off)], "BoneRipple2": [(0, off)]}, 0.45)
    write_clip(f"{clip}/Break01", {
        "BoneShadow": [(0, {}), (0.6, off)], "BoneMound": [(0, {"y": -2}), (0.7, {"sy": 0.1, "a": 0})],
        "BoneDrum": [(0, {}), (0.12, {"r": 8, "sx": 1.1}), (0.5, {"y": -16, "r": 24, "sy": 0.5}), (0.7, off)],
        "BoneBeater": [(0, up), (0.3, {"x": 54, "y": 80, "r": 200}), (0.7, {"x": 74, "y": 6, "r": 380, "a": 0})],
        "BoneRipple1": [(0, off)], "BoneRipple2": [(0, off)],
    }, 0.75)
    write_clip(f"{clip}/Gone01", {b: [(0, off)] for b in ("BoneShadow", "BoneMound", "BoneDrum", "BoneBeater", "BoneRipple1", "BoneRipple2")}, 0.5)
    write_puppet(f"{clip}/SC-Drum", looks, parts, {
        **{k: f"{clip}/Beat01" for k in ("PickedUp", "Sleep", "Select", "Idle", "IdleActive", "IdleFull", "IdleWeak")},
        "Deploy": f"{clip}/Plant01",
        "Damaged": (f"{clip}/Damaged01", [(0, "Game_Damage_Opponent")]),
        "KnockedOut": (f"{clip}/Break01", [(0, "sound/JiangHu_Bamboo_Drop.mp3")]),
        "KnockedOutIdle": f"{clip}/Gone01",
        "Death": f"{clip}/Break01",
    }, corner=(-50, 0))


# --- effects and auras ----------------------------------------------------


def dust(name, colour):
    """A gust of blown sand: a long curl, a shorter one under it, and what they shed."""
    a = Art(84, 48, name)
    a.shape([(2, 31), (14, 17), (32, 8), (52, 8), (68, 17), (72, 28), (64, 33), (58, 28), (62, 24), (54, 17), (38, 16), (20, 23)], colour, soft=4, ink=1)
    a.shape([(18, 41), (32, 30), (48, 28), (60, 38), (47, 35), (34, 37)], colour, soft=3, ink=1)
    for x, y, r in ((76, 14, 2.2), (80, 26, 1.6), (70, 40, 2), (8, 40, 1.6), (24, 6, 1.6)):
        a.shape(oval(x, y, r, r), colour, ink=0.7, soft=1)
    return a


def sliver(name, colour, length=26):
    a = Art(length + 6, 16, name)
    a.shape([(3, 8), (length * 0.4, 2.5), (length + 3, 8), (length * 0.45, 13.5)], colour, smooth=False, ink=1.2, soft=2.4, glow=0.1)
    return a


def build_effects():
    tex = f"{OUT}/Effects/Textures"
    at = lambda name, art, foot=None: picture(f"{tex}/SC-{name}.png", art, foot)
    (DATA / OUT / "Effects").mkdir(parents=True, exist_ok=True)
    sands = [at(f"Dust{i}", dust(f"dust{i}", c)) for i, c in enumerate(("d9ab63", "eac98c", "b98745"))]
    bit = at("Grain", grain("grain", 14))
    warm = at("Warm", glow(130, 110, "ffb02e", 1.5))
    violet = at("Violet", glow(130, 110, "b04be0", 1.5))
    hoop = at("Hoop", glow(210, 130, GOLD, 1.4, ring=0.82))
    glass = [at(f"Glass{i}", sliver(f"glass{i}", c)) for i, c in enumerate(("ff9a2e", "ffd76a", "f26a1f"))]
    mote = at("Mote", glow(16, 16, "ffd76a", 1.0))
    heap = at("Heap", mound(116, 52, "heap"), (58, 44))

    # A wyrm coming up: a ring runs out over the nine squares and sand is thrown off all of them.
    e = Effect("Erupt", 1.4)
    e.bit(hoop, (0, {"y": 2, "sx": 0.2, "sy": 0.2, "a": 0}), (0.1, {"a": 255}), (0.5, {"sx": 1.7, "sy": 2.2}), (0.8, {"sx": 1.95, "sy": 2.5, "a": 0}))
    e.bit(warm, (0, {"y": 20, "sx": 0.6, "sy": 0.5, "a": 0}), (0.3, {"sx": 2.0, "sy": 2.0, "a": 210}), (0.9, {"a": 0}))
    for i in range(16):
        q = i * 2.4
        d = 40 + 22 * (i % 4)
        x, y = np.cos(q) * d * 1.15, np.sin(q) * d
        t = 0.12 + 0.02 * (i % 6)
        size = 1.0 + 0.2 * (i % 3)
        e.bit(sands[i % 3], (0, {"x": x * 0.3, "y": y * 0.3, "sx": 0.2, "sy": 0.2, "a": 0}), (t, {}), (t + 0.05, {"a": 255}), (t + 0.32, {"x": x, "y": y + 34, "sx": size, "sy": size, "r": 30 * (-1) ** i}), (t + 0.85, {"x": x * 1.12, "y": y + 6, "sx": size * 1.3, "sy": size * 1.1, "a": 0}))
    for i in range(18):
        x = (-1) ** i * (20 + i * 6)
        e.bit(bit, *thrown(0.12 + 0.02 * (i % 7), 0.85 + 0.03 * (i % 6), x, -30 + (i * 23) % 70, 200, high=80 + (i % 4) * 16, size=1.0))
    e.write(sounds=[(0, DIG), (0.2, "sound/JiangHu_Bamboo_Deploy.mp3")])

    # A Kiterider and a wyrm trading places: a twist of sand.
    e = Effect("SandSwirl", 0.8)
    e.bit(warm, (0, {"y": 30, "sx": 0.4, "sy": 0.6, "a": 0}), (0.2, {"sx": 0.9, "sy": 1.3, "a": 180}), (0.8, {"a": 0}))
    for i in range(11):
        poses = [(0, {"a": 0})]
        for k in range(11):
            f = k / 10
            q = i * 2.4 + f * 2.8 * np.pi
            r = 12 + 34 * np.sin(np.pi * min(1, f * 0.8 + 0.2))
            poses.append((0.01 + (i % 4) * 0.05 + f * 0.62, {"x": np.cos(q) * r, "y": -6 + (i % 4) * 8 + f * 88 + np.sin(q) * r * 0.3, "r": f * 90, "sx": 0.6, "sy": 0.55, "a": 0 if k in (0, 10) else 240}))
        e.bit(sands[i % 3], *poses)
    e.write()

    # Sandstorm: walls of it blown left to right over the nine squares; it lands at 0.7s.
    e = Effect("Sandstorm", 1.7)
    e.bit(warm, (0, {"sx": 1.6, "sy": 1.6, "a": 0}), (0.5, {"sx": 2.7, "sy": 2.7, "a": 170}), (1.5, {"a": 0}))
    for i in range(26):
        y = -100 + (i * 47) % 205
        t = 0.05 * (i % 11)
        size = 1.1 + 0.25 * (i % 4)
        e.bit(sands[i % 3], (0, {"x": -170, "y": y, "sx": size, "sy": size * 0.8, "a": 0}), (t, {}), (t + 0.12, {"x": -120, "a": 245}), (t + 0.62, {"x": 60, "y": y + 16 * (-1) ** i, "r": -10}), (t + 0.95, {"x": 165, "y": y, "r": 8, "a": 0}))
    for i in range(16):
        y = -95 + (i * 61) % 195
        t = 0.1 + 0.05 * (i % 9)
        e.bit(bit, (0, {"x": -150, "y": y, "a": 0}), (t, {"a": 255}), (t + 0.6, {"x": 150, "y": y + 20 * (-1) ** i, "a": 0}))
    e.write(sounds=[(0.05, DIG), (0.5, "sound/JiangHu_Bamboo_Deploy.mp3")])
    group("Sandstorm")

    # The Glasswright's hot glass bursting, and the Whisperer's voice.
    for name, big in (("Shatter", 0), ("ShatterBig", 1)):
        e = Effect(name, 0.9 + 0.2 * big)
        e.bit(warm, (0, {"sx": 0.4, "sy": 0.4, "a": 0}), (0.1, {"sx": 1.5 + 0.7 * big, "sy": 1.5 + 0.7 * big, "a": 255}), (0.6, {"a": 0}))
        n = 14 + 8 * big
        for i in range(n):
            q = i * 2 * np.pi / n + 0.15 * (i % 3)
            d = (56 + 20 * (i % 3)) * (1 + 0.3 * big)
            e.bit(glass[i % 3], (0, {"r": -np.degrees(q), "sx": 0.5, "sy": 0.5, "a": 255}), (0.24, {"x": np.cos(q) * d * 0.8, "y": np.sin(q) * d * 0.8 + 10, "sx": 1.15, "sy": 1.15}), (0.8, {"x": np.cos(q) * d, "y": np.sin(q) * d - 26, "r": -np.degrees(q) + 90, "a": 0}))
        e.write()
        group(name)
    ringlet = at("Ringlet", glow(130, 70, "c86bff", 1.3, ring=0.8))
    for name, big in (("Whisper", 0), ("WhisperBig", 1)):
        e = Effect(name, 1.0 + 0.2 * big)
        e.bit(violet, (0, {"y": 10, "sx": 0.4, "sy": 0.4, "a": 0}), (0.15, {"sx": 1.2 + 0.5 * big, "sy": 1.2 + 0.5 * big, "a": 255}), (0.8, {"a": 0}))
        for i in range(4 + 2 * big):
            t = 0.08 * i
            e.bit(ringlet, (0, {"y": -28, "sx": 1.2, "sy": 1.0, "a": 0}), (t, {}), (t + 0.05, {"a": 255}), (t + 0.5, {"y": 52, "sx": 0.35, "sy": 0.35}), (t + 0.58, {"a": 0}))
        e.write()
        group(name)

    # Auras. Glint: gold motes and a warmth off whoever has struck a crystal.
    e = Effect("Glint", 2.0)
    e.bit(warm, (0, {"y": 34, "sx": 0.8, "sy": 0.95, "a": 90}), (1, {"a": 165, "sx": 0.92, "sy": 1.05}), (2, {"a": 90, "sx": 0.8, "sy": 0.95}))
    for i, x in enumerate((-28, 22, -12, 32, 6, -20)):
        poses = []
        for back in (-2.0, 0.0):
            t = i * 0.33 + back
            poses += [(t, {"x": x, "y": 6, "sx": 0.6, "sy": 0.6, "a": 0}), (t + 0.3, {"y": 24, "sx": 1.1, "sy": 1.1, "a": 255}), (t + 1.3, {"x": x + (-1) ** i * 6, "y": 88, "a": 0})]
        e.bit(mote, *poses)
    e.write(kinds=("Play", "Idle"))
    # Buried: a heap of sand up to the eyes, sifting.
    e = Effect("Buried", 2.4)
    e.bit(heap, (0, {"y": 0, "sx": 0.94, "sy": 1.18}), (1.2, {"sy": 1.24}), (2.4, {"sy": 1.18}))
    for i, x in enumerate((-30, 18, -8, 34)):
        poses = []
        for back in (-2.4, 0.0):
            t = i * 0.6 + back
            poses += [(t, {"x": x * 0.5, "y": 44, "sx": 0.6, "sy": 0.6, "a": 0}), (t + 0.2, {"a": 255}), (t + 1.1, {"x": x * 1.3, "y": 6, "a": 0})]
        e.bit(bit, *poses)
    e.write(kinds=("Play", "Idle"))
    # Held: rings turning about the head, and an eye that isn't theirs over it.
    stare = Art(46, 30, "stare")
    stare.shape([(2, 15), (14, 4), (32, 4), (44, 15), (32, 26), (14, 26)], "d9b4f6", ink=1.7, soft=4)
    stare.shape(oval(23, 15, 9, 9.4), "8a2fc0", ink=1.4, soft=3, inside=True)
    stare.mark(oval(23, 15, 2.2, 8), "10051a")
    stare.mark(oval(19.5, 10.5, 2, 2), "ffffff")
    stare = at("Stare", stare)
    e = Effect("Hold", 2.0)
    for i in range(3):
        poses = []
        for back in (-2.0, 0.0):
            t = i * 2 / 3 + back
            poses += [(t, {"y": 88, "sx": 0.25, "sy": 0.25, "a": 0}), (t + 0.3, {"y": 78, "sx": 0.5, "sy": 0.45, "a": 255}), (t + 1.5, {"y": 10, "sx": 0.95, "sy": 0.8, "a": 0})]
        e.bit(ringlet, *poses)
    e.bit(stare, (0, {"y": 104}), (0.9, {"y": 110}), (0.95, {"sy": 0.1}), (1.05, {"sy": 1}), (2, {"y": 104}))
    e.write(kinds=("Play", "Idle"))

    quill = Art(78, 24, "quill")
    quill.shape([(14, 10.8), (60, 10.8), (60, 13.2), (14, 13.2)], "efe0b8", smooth=False, ink=1.2, soft=1.4)
    for y, t in ((11, 200), (13, 160)):
        leaf(quill, 22, y, 19, t, "6d5a60", wide=0.3, ink=1.1)
    thorn(quill, 58, 12, 18, 0, "ffb648", 0.75, 1.3)
    picture(f"{OUT}/Kiterider/Textures/SC-Quill.png", quill)


# --- gear, cards and portraits --------------------------------------------


def boots():
    a = Room(84, 78, "boots")
    for dx, dy in ((22, -8), (0, 0)):
        a.shape([(14 + dx, 20 + dy), (36 + dx, 18 + dy), (36 + dx, 46 + dy), (54 + dx, 56 + dy), (56 + dx, 68 + dy), (12 + dx, 70 + dy), (10 + dx, 50 + dy)], "a8743f", soft=6, ink=2.1)
        a.strokes(14, 85, 7, 1, 0.4, 0.3)
        a.shape([(4 + dx, 68 + dy), (60 + dx, 64 + dy), (66 + dx, 70 + dy), (56 + dx, 76 + dy), (8 + dx, 77 + dy)], "efe0b8", soft=2.6, ink=1.7)
        a.shape([(12 + dx, 16 + dy), (38 + dx, 14 + dy), (39 + dx, 25 + dy), (12 + dx, 28 + dy)], "f4e6c4", soft=3, ink=1.7)
        for i in range(2):
            a.shape(ribbon([(11 + dx, 38 + dy + i * 11), (24 + dx, 42 + dy + i * 11), (38 + dx, 37 + dy + i * 11)], [4, 5, 4]), "5b3a78", ink=1.1, soft=1.4)
    return a


def flask():
    a = Art(70, 82, "flask")
    a.shape([(26, 24), (22, 34), (8, 52), (12, 72), (34, 78), (58, 72), (62, 52), (48, 34), (44, 24)], "ffd98a", ink=2.2, soft=8)
    a.shape([(13, 52), (36, 47), (58, 52), (55, 70), (34, 75), (15, 70)], "ff9a2e", ink=0, soft=5, inside=True, glow=0.15)
    for x, y, r in ((24, 60, 3), (40, 64, 4), (47, 56, 2.4), (32, 53, 2)):
        a.mark(oval(x, y, r, r), "fff0b0", 0.9)
    a.mark(oval(19, 50, 2.4, 8, 20), "ffffff", 0.8)
    a.shape(ribbon([(24, 33), (35, 37), (47, 33)], [5, 6, 5]), "5b3a78", ink=1.3, soft=1.6)
    a.shape([(26, 24), (27, 12), (43, 12), (44, 24)], "8a5a30", smooth=False, ink=1.8, soft=2.4)
    return a


def bottled_storm():
    """A horn, with weather coming out of it."""
    a = Art(92, 86, "horn")
    for i, (x, y, r) in enumerate(((60, 16, 13), (76, 26, 11), (44, 14, 10), (70, 12, 9))):
        a.shape(oval(x, y, r, r * 0.8), ("eac98c", "d9ab63", "eac98c", "f6e2b4")[i], soft=5, ink=1.6)
        a.shade(ribbon([(x - r * 0.5, y), (x, y - r * 0.4), (x + r * 0.5, y), (x, y + r * 0.2)], [0.8, 2, 1.6, 0.4]), -0.4, smooth=False)
    a.shape(ribbon([(8, 58), (22, 76), (46, 72), (62, 50), (66, 32)], [2, 13, 20, 27, 32]), "efe0b8", smooth=False, soft=7, ink=2.2)
    a.strokes(24, -50, 8, 1.1, 0.4, 0.3)
    a.shape(oval(66, 31, 17, 8), "5a3218", ink=2, soft=3)
    for p0, p1 in (((22, 66), (18, 84)), ((44, 60), (52, 82))):
        a.shape(ribbon([p0, p1], [6, 6], smooth=False), GOLD, smooth=False, ink=1.3, soft=1.6)
    return a


GEAR = {"Sandstriders": boots, "Glimmerbrew": flask, "Sandstorm": bottled_storm}


def build_gear():
    for name, build in GEAR.items():
        gear(name, build())


def dunes(side=256, seed=1):
    """What's behind a portrait: a low sun over dunes, in violet and amber."""
    yy = np.linspace(0, 1, side)[:, None, None]
    sky = ink.rgb("4a2a5e") * (1 - yy) + ink.rgb("f2a54a") * yy
    out = Image.fromarray(np.broadcast_to(sky, (side, side, 3)).astype("uint8"), "RGB").convert("RGBA")
    rng = np.random.RandomState(seed)
    sun = glow(170, 170, "ffe08a", 1.1)
    out.alpha_composite(sun, (round(rng.uniform(0, side - 170)), 50))
    for i, c in enumerate(((150, 84, 82, 255), (176, 108, 70, 255), (204, 142, 78, 255))):
        x = np.arange(0, side + 4, 4)
        y = side * (0.55 + 0.14 * i) + np.sin(x / rng.uniform(36, 60) + rng.uniform(0, 6)) * 13
        layer = Image.new("RGBA", (side, side))
        ImageDraw.Draw(layer).polygon([*zip(x.tolist(), y.tolist()), (side, side), (0, side)], fill=c)
        out.alpha_composite(layer.filter(ImageFilter.GaussianBlur(1.6)))
    return out


FACES = {
    "Siltblade": (2.3, -26, lambda: layered(lizard_head("normal"), lizard_eyes("angry"))),
    "Kiterider": (2.7, 4, lambda: layered(vulture_head("normal"), vulture_eyes("normal"))),
    "Drummer": (2.3, -24, lambda: layered(dillo_head("happy"), dillo_eyes("normal"))),
    "Glasswright": (2.5, 4, lambda: layered(camel_head("normal"), camel_eyes("normal"))),
    "Whisperer": (2.2, 4, lambda: layered(snake_head("normal"), snake_eyes("normal"))),
    "Wyrm": (1.9, 0, lambda: flat(wyrm_head(1))),
    "Drum": (2.4, -20, lambda: flat(drum_body(False))),
}
UNITS = ("Siltblade", "Kiterider", "Drummer", "Glasswright", "Whisperer", "Wyrm", "Drum")


def build_face(name):
    k, foot, build = FACES[name]
    figure = grown(k, build)
    portrait(name, figure.crop(figure.getchannel("A").getbbox()), len(name), foot, dunes)


def emblem():
    """The team's mark: a burning eye over a dune, in a ring of horns."""
    a = Art(128, 128, "sunemblem", 2)
    a.pen = 2
    for i in range(12):
        t = np.radians(i * 30 + 15)
        thorn(a, 64 + np.cos(t) * 48, 64 + np.sin(t) * 48, 15, np.degrees(t), "e8d5a6", 0.8, 1.5)
    a.shape(oval(64, 64, 50, 50), "b9763a", soft=6, ink=2)
    a.shape(oval(64, 64, 42, 42), "4a2a5e", soft=6, ink=1.8)
    a.shape([(18, 76), (40, 66), (60, 78), (84, 68), (112, 80), (100, 104), (64, 112), (28, 104)], "d9ab63", soft=6, ink=1.6, inside=True)
    a.shape([(28, 56), (46, 40), (64, 35), (82, 40), (100, 56), (82, 70), (64, 75), (46, 70)], "ffe27a", soft=6, ink=2.2, glow=0.15)
    a.shape(oval(64, 55, 15, 16), "ff8a1f", soft=5, ink=1.8, glow=0.1)
    a.mark(oval(64, 55, 4, 14), "2a0f12")
    a.mark(oval(58, 48, 3.4, 3.4), "ffffff")
    return a


def build_ui():
    card = blank_card()
    for unit in UNITS:
        save_ui(on_card(card, still(f"{OUT}/{unit}/SC-{unit}", colour=BLUE), tallest=104), f"SC-RaceStats_{unit}.png")
    for name, build in GEAR.items():
        save_ui(on_card(card, flat(build()), foot=112, tallest=84), f"SC-RaceStats_{name}.png")
        portrait(name, grown(2.6, lambda: flat(build())), len(name), -20, dunes)
    mark = flat(emblem())
    save_ui(mark, "SC-Emblem.png")
    save_ui(mark.resize((78, 78), Image.LANCZOS), "SC-Symbol.png")
    save_ui(on_card(card, mark.resize((96, 96), Image.LANCZOS), foot=118), "SC-RaceStats_Glint.png")
    badge = dunes(seed=5)
    badge.alpha_composite(mark.resize((226, 226), Image.LANCZOS), (15, 15))
    ImageDraw.Draw(badge).rectangle([0, 0, 255, 255], outline=(0, 0, 0, 255), width=6)
    save_ui(badge.resize((128, 128), Image.LANCZOS), "SC-RaceIcon.png")


BUILDERS = {
    "Siltblade": build_siltblade, "Kiterider": build_kiterider, "Drummer": build_drummer,
    "Glasswright": build_glasswright, "Whisperer": build_whisperer, "Wyrm": build_wyrm, "Drum": build_drum,
}


def run(job):
    kind, name = job
    if kind == "unit":
        BUILDERS[name]()
    elif kind == "face":
        build_face(name)
    else:
        name()


def main():
    with Pool() as pool:
        jobs = [("unit", n) for n in BUILDERS] + [("face", n) for n in FACES]
        pool.map(run, jobs + [("other", build_effects), ("other", build_gear)], chunksize=1)
    # The cards are taken from the finished puppets.
    build_ui()


if __name__ == "__main__":
    main()
