"""A small painter for new Hero Academy art: used by build_wildwood.py.

Shapes are smooth outlines given in the finished picture's own pixels. Each is
drawn the way the shipped heroes are painted: a near-black rim, colour that
swells toward a light up and to the left, and a few strokes of the material on
top. Everything is drawn SS times too big and shrunk at the end.

A shape with `team=True` goes into the picture in grey and into its `_Color`
mask as well, which the client multiplies by the player's colour. Whatever is
drawn over it later cuts it out of the mask.

Strokes are seeded by the picture's name, so a rerun writes the same pixels.
Needs Pillow and numpy.
"""

import zlib

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SS = 6
# How much bigger than life everything is drawn, rims and all: the portraits
# are the puppets' own heads at four times their size.
SCALE = 1.0
INK = (17, 11, 8)
LIGHT = (0.55, 0.83)


def rgb(code):
    return np.array([int(code[i : i + 2], 16) for i in (0, 2, 4)], float)


def curve(points, closed=True, steps=14):
    """A smooth line through `points` (centripetal enough for hand-placed ones)."""
    p = np.array(points, float)
    n = len(p)
    if n < 3:
        return p
    out = []
    for i in range(n if closed else n - 1):
        if closed:
            a, b, c, d = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
        else:
            a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(n - 1, i + 2)]
        t = np.linspace(0, 1, steps, endpoint=False)[:, None]
        out.append(
            0.5
            * (
                2 * b
                + (c - a) * t
                + (2 * a - 5 * b + 4 * c - d) * t**2
                + (3 * b - a - 3 * c + d) * t**3
            )
        )
    if not closed:
        out.append(p[-1:])
    return np.concatenate(out)


def ribbon(points, widths, smooth=True):
    """The outline of a stroke along `points` whose width runs through `widths`."""
    line = curve(points, closed=False) if smooth else np.array(points, float)
    d = np.gradient(line, axis=0)
    d /= np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-6)[:, None]
    w = np.interp(np.linspace(0, 1, len(line)), np.linspace(0, 1, len(widths)), widths)
    side = np.stack([-d[:, 1], d[:, 0]], 1) * w[:, None] / 2
    return np.concatenate([line + side, (line - side)[::-1]])


def oval(x, y, rx, ry, turn=0, n=20):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    pts = np.stack([np.cos(a) * rx, np.sin(a) * ry], 1)
    r = np.radians(turn)
    return pts @ np.array([[np.cos(r), np.sin(r)], [-np.sin(r), np.cos(r)]]) + [x, y]


class Art:
    """
    `w` x `h` is the space it's drawn in; `zoom` sizes the finished picture
    against that, with rims and strokes keeping their own widths.
    """

    def __init__(self, w, h, name="art", zoom=1.0):
        zoom *= SCALE
        self.w, self.h = round(w * zoom), round(h * zoom)
        self.zoom, self.k, self.pen = zoom, SS * zoom, SCALE
        w, h = self.w, self.h
        self.px = np.zeros((h * SS, w * SS, 4), "float32")
        self.mask = np.zeros((h * SS, w * SS, 4), "float32")
        self.last = np.zeros((h * SS, w * SS), "float32")
        self.rng = np.random.RandomState(zlib.crc32(name.encode()) & 0x7FFFFFFF)

    @classmethod
    def over(cls, picture, mask=None, pad=0, name="art"):
        """A finished picture to draw on top of, with `pad` more room on every side."""
        art = cls(picture.width + 2 * pad, picture.height + 2 * pad, name)
        there = (slice(pad * SS, (pad + picture.height) * SS), slice(pad * SS, (pad + picture.width) * SS))
        for layer, image in ((art.px, picture), (art.mask, mask)):
            if image is not None:
                same = Image.new("RGBA", picture.size)
                same.paste(image, (0, 0))
                px = np.array(same.resize((picture.width * SS, picture.height * SS), Image.BICUBIC), float)
                layer[there] = px * [1, 1, 1, 1 / 255]
        art.last = (art.px[..., 3] > 0.5).astype("float32")
        return art

    # -- the plumbing --

    def _area(self, points, margin=1):
        """(window, area): the part of the canvas `points` and `margin` round them take up, and what they cover of it."""
        p = np.array(points, float) * self.k
        H, W = self.last.shape
        x0, y0 = np.clip(np.floor(p.min(0)) - margin, 0, [W, H]).astype(int)
        x1, y1 = np.clip(np.ceil(p.max(0)) + margin, 0, [W, H]).astype(int)
        there = (slice(y0, max(y1, y0 + 1)), slice(x0, max(x1, x0 + 1)))
        img = Image.new("L", (max(x1 - x0, 1), max(y1 - y0, 1)))
        ImageDraw.Draw(img).polygon([(x - x0, y - y0) for x, y in p], fill=255)
        area = np.array(img, "float32") / 255
        return there, area[: self.last[there].shape[0], : self.last[there].shape[1]]

    @staticmethod
    def _blur(area, r):
        img = Image.fromarray((area * 255).astype("uint8"))
        return np.array(img.filter(ImageFilter.GaussianBlur(r))) / 255.0

    def _grow(self, area, r):
        """`area` widened by `r` finished pixels."""
        size = max(3, int(r * SS) * 2 + 1)
        most = max(3, int(9 * SS * self.pen / 6) // 2 * 2 + 1)
        img = Image.fromarray((area * 255).astype("uint8"))
        soft = img.filter(ImageFilter.GaussianBlur(r * SS / 2))
        return np.clip(np.array(soft.filter(ImageFilter.MaxFilter(min(size, most)))) / 255 * 5 - 0.35, 0, 1)

    @staticmethod
    def _over(dst, colour, alpha):
        a = alpha[..., None]
        old = dst[..., 3:4]
        full = a + old * (1 - a)
        with np.errstate(invalid="ignore", divide="ignore"):
            mixed = (colour * a + dst[..., :3] * old * (1 - a)) / full
        dst[..., :3] = np.where(full > 0, mixed, 0)
        dst[..., 3:4] = full

    # -- drawing --

    def shape(self, points, colour, *, smooth=True, ink=1.7, puff=0.8, soft=5.0, team=False, glow=0, inside=False):
        """
        A filled outline. `puff` is how strongly it's shaded, `soft` how far
        in from its edge that reaches, `ink` the rim's width. `inside` keeps
        it within the shape drawn before it. `points` can also be a whole
        area (another picture's alpha, SS times too big).
        """
        ink, soft = ink * self.pen, soft * self.pen
        if isinstance(points, np.ndarray) and points.shape == self.last.shape:
            there, area = (slice(None), slice(None)), points.astype("float32")
        else:
            there, area = self._area(curve(points) if smooth else points, int((ink + soft * 2.5) * SS) + 2)
        px, mask = self.px[there], self.mask[there]
        if not area.size:
            return self
        if inside:
            area = area * self.last[there]
        if ink:
            rim = np.maximum(self._grow(area, ink), area)
            if inside:
                rim = rim * self.last[there]
            self._over(px, np.array(INK, "float32"), rim)
            mask[..., 3] *= 1 - rim
        swell = self._blur(area, soft * SS)
        gy, gx = np.gradient(swell)
        lum = (gx * LIGHT[0] + gy * LIGHT[1]) * soft * SS * 2.4 * puff
        lum = np.clip(lum + (swell - 0.75) * 0.25 * puff + glow, -0.85, 0.85)[..., None]
        base = rgb(colour)
        dark = base * 0.3 + np.array([8, 4, 14])
        bright = base * 0.45 + np.array([255, 244, 214]) * 0.55
        paint = np.where(lum < 0, base + (dark - base) * -lum, base + (bright - base) * lum)
        if team:
            grey = (paint @ [0.299, 0.587, 0.114])[..., None] * np.ones(3)
            self._over(px, grey, area)
            self._over(mask, grey, area)
        else:
            self._over(px, paint, area)
            mask[..., 3] *= 1 - area
        if not inside:
            self.last = np.zeros_like(self.last)
            self.last[there] = area
        return self

    def mark(self, points, colour, alpha=1.0, smooth=True, closed=True, anywhere=False):
        """Flat paint on the last shape: a pupil, a stripe, a nostril."""
        pts = curve(points, closed) if smooth else points
        there, area = self._area(pts)
        area = area * alpha
        if not anywhere:
            area = area * self.last[there]
        self._over(self.px[there], rgb(colour), area)
        # On a team-coloured part it has to show through the colour laid on top.
        self.mask[there][..., 3] *= 1 - area
        return self

    def line(self, points, width=1.2, colour="110b08", alpha=1.0, anywhere=False):
        w = width if isinstance(width, (list, tuple)) else [width * 0.5, width, width * 0.6]
        return self.mark(ribbon(points, w), colour, alpha, smooth=False, anywhere=anywhere)

    def strokes(self, n, angle, length, width=0.8, dark=0.35, light=0.3, spread=18, colour=None):
        """`n` short strokes over the last shape, lying along `angle` (degrees, 0 to the right): fur, bark, thatch."""
        ys, xs = np.nonzero(self.last > 0.5)
        if not len(xs):
            return self
        for i in range(n):
            k = self.rng.randint(len(xs))
            x, y = xs[k] / self.k, ys[k] / self.k
            a = np.radians((angle(x, y) if callable(angle) else angle) + self.rng.uniform(-spread, spread))
            l = length * self.rng.uniform(0.6, 1.3)
            bend = self.rng.uniform(-0.18, 0.18) * l
            mid = (x + np.cos(a) * l / 2 - np.sin(a) * bend, y + np.sin(a) * l / 2 + np.cos(a) * bend)
            pts = [(x, y), mid, (x + np.cos(a) * l, y + np.sin(a) * l)]
            lit = i % 2
            self._shade(ribbon(pts, [width, width * 0.8, 0.1]), light if lit else -dark)
        return self

    def _shade(self, points, amount):
        """Lightens or darkens what's there, team colour and all."""
        there, area = self._area(points)
        area = (area * self.last[there] * abs(amount))[..., None]
        to = np.array([255, 246, 220.0]) if amount > 0 else np.array([12, 7, 10.0])
        for layer in (self.px[there], self.mask[there]):
            layer[..., :3] += (to - layer[..., :3]) * area

    def shade(self, points, amount, smooth=True):
        self._shade(curve(points) if smooth else points, amount)
        return self

    def paste(self, other, x=0, y=0):
        """Another Art laid on this one, its top left at (x, y)."""
        ox, oy = int(round(x * self.k)), int(round(y * self.k))
        h, w = other.px.shape[:2]
        H, W = self.px.shape[:2]
        x0, y0, x1, y1 = max(0, ox), max(0, oy), min(W, ox + w), min(H, oy + h)
        if x1 <= x0 or y1 <= y0:
            return self
        there = (slice(y0, y1), slice(x0, x1))
        part = (slice(y0 - oy, y1 - oy), slice(x0 - ox, x1 - ox))
        a = other.px[part][..., 3]
        self.mask[there][..., 3] *= 1 - a
        self._over(self.px[there], other.px[part][..., :3], a)
        self._over(self.mask[there], other.mask[part][..., :3], other.mask[part][..., 3])
        self.last[there] = np.maximum(self.last[there], a)
        return self

    def done(self):
        """(picture, colour mask or None), at their finished size."""
        pics = []
        for layer in (self.px, self.mask):
            # Shrunk with the colour weighed by its alpha, or edges go dark.
            a = layer[..., 3:4]
            flat = np.dstack([layer[..., :3] * a, a * 255])
            small = flat.reshape(self.h, SS, self.w, SS, 4).mean((1, 3))
            with np.errstate(invalid="ignore", divide="ignore"):
                colour = np.where(small[..., 3:] > 0, small[..., :3] * 255 / small[..., 3:], 0)
            out = np.dstack([colour, small[..., 3:]])
            pics.append(Image.fromarray(np.clip(out, 0, 255).round().astype("uint8"), "RGBA"))
        return pics[0], (pics[1] if pics[1].getchannel("A").getextrema()[1] > 8 else None)


# --- things more than one picture has on it ------------------------------


def leaf(art, x, y, length, turn, colour="d8802c", wide=0.42, team=False, ink=1.3):
    """A leaf whose stalk is at (x, y), pointing along `turn` (degrees, 0 to the right, clockwise)."""
    a = np.radians(turn)
    to = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])

    def at(points):
        return np.array(points, float) * length @ to + [x, y]

    w = wide
    art.shape(
        at([(0, 0), (0.22, -w * 0.75), (0.55, -w * 0.95), (0.85, -w * 0.4), (1.05, 0.02), (0.8, w * 0.5), (0.5, w * 0.9), (0.2, w * 0.7)]),
        colour, ink=ink, soft=2.5, puff=0.9, team=team,
    )
    art.shade(ribbon(at([(0.02, 0), (0.5, 0.03), (0.98, 0.02)]), [0.9, 0.7, 0.2]), -0.55, smooth=False)
    for t in (0.3, 0.55):
        for s in (-1, 1):
            art.shade(ribbon(at([(t, 0), (t + 0.18, s * w * 0.6)]), [0.5, 0.15], smooth=False), -0.35, smooth=False)
    return art


def thorn(art, x, y, length, turn, colour="c9a878", base=0.45, ink=1.2):
    a = np.radians(turn)
    d, n = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)])
    p, b = np.array([x, y], float), length * base / 2
    art.shape(
        [p + n * b, p + d * length * 0.55 + n * b * 0.55, p + d * length, p + d * length * 0.5 - n * b * 0.6, p - n * b],
        colour, smooth=False, ink=ink, soft=1.6,
    )
    return art


def mushroom(art, x, y, size, colour="c2462f", team=False, turn=0):
    """A little toadstool standing with its foot at (x, y)."""
    a = np.radians(turn)
    to = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])

    def at(points):
        return np.array(points, float) * size @ to + [x, y]

    art.shape(at([(-0.16, 0), (-0.12, -0.5), (0.12, -0.5), (0.18, 0)]), "e9dcb8", ink=1.1, soft=1.5)
    art.shape(at([(-0.55, -0.42), (-0.42, -0.85), (0, -1.05), (0.42, -0.85), (0.55, -0.42), (0, -0.33)]), colour, ink=1.2, soft=2.2, team=team)
    for px, py, r in ((-0.2, -0.75, 0.1), (0.15, -0.85, 0.08), (0.3, -0.58, 0.09), (-0.05, -0.52, 0.07)):
        art.mark(oval(*at([(px, py)])[0], r * size, r * size * 0.8), "fbf3da")
    return art


def glow(w, h, colour, edge=2.2, ring=None, strength=1.0):
    """A soft oval of light with no rim; with `ring` (0-1), a hoop that far out."""
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.hypot((xx + 0.5 - w / 2) / (w / 2), (yy + 0.5 - h / 2) / (h / 2))
    a = np.clip(1 - d, 0, 1) ** edge if ring is None else np.clip(1 - np.abs(d - ring) / (1 - ring), 0, 1) ** edge
    out = np.zeros((h, w, 4))
    core = np.clip(a * 1.4 - 0.5, 0, 1)[..., None]
    out[..., :3] = rgb(colour) * (1 - core) + np.array([255, 255, 235]) * core
    out[..., 3] = np.clip(a * strength, 0, 1) * 255
    return Image.fromarray(out.round().astype("uint8"), "RGBA")
