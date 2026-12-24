"""Pointed windows, doorways and doors, clustered shafts, arches that carry a ceiling, and a wall of law books. Gothic in its bones, modern in its finish: crisp steps, thin metal, few ornaments."""
import numpy as np
from smooth import *
from .shapes import *

class PointedArch:
    """The outline of a pointed opening. w: how wide. rise: how far the point stands above where the curve begins (.87 of the width is the classic one). y: the height where the curve begins.
    flat=True: the low, broad arch of the late Gothic, for fireplaces and ceilings."""
    def __init__(s, w, rise, y=0.0, flat=False): s.a, s.rise, s.y, s.flat = w / 2, rise, y, flat; s.c = (s.a ** 2 - rise ** 2) / (2 * s.a); s.R = s.a - s.c
    def top(s, x, g=0.0):
        """How high the opening is, x to the side of its middle. g: the same outline, that much bigger all round."""
        x = np.abs(x); t = np.clip(x / (s.a + g), 0, 1)
        return s.y + ((s.rise + g) * (.7 * np.sqrt(1 - t * t) + .3 * (1 - t)) if s.flat else np.sqrt(np.maximum((s.R + g) ** 2 - (x - s.c) ** 2, 0)))
    def within(s, x, y, g=0.0): return (np.abs(x) < s.a + g) & (y < s.top(x, g))
    def points(s, n=12, g=0.0):
        """The curve itself, left foot to point to right foot, as (across, height)."""
        x = (s.a + g) * np.sin(np.linspace(np.pi / 2, 0, n)); y = s.top(x, g); y[0] = s.y; return [(-float(p), float(q)) for p, q in zip(x, y)] + [(float(p), float(q)) for p, q in zip(x[::-1][1:], y[::-1][1:])]
    def line(s, x, y, t, g=0.0): return s.within(x, y, g + t / 2) & ~s.within(x, y, g - t / 2)

def carve(f, a0, a1, y0, y1, d0, d1, test, mat):
    """Face.box for any outline: test(a, y) says what is inside it."""
    p, q = sorted((f.at + f.side * d0, f.at + f.side * d1)); m = mat if mat else 0
    f.v.fn((a0, y0, p), (a1, y1, q), lambda x, y, z: test(x, y), m) if f.axis == 'z' else f.v.fn((p, y0, a0), (q, y1, a1), lambda x, y, z: test(z, y), m)

def _reveal(f, a, A, y0, deep, orders, step, trim, hood):
    """Cuts the opening, wider in steps towards the room, with a raised band round it."""
    g = orders * step; m = g + hood + .02; top = A.y + A.rise + m; k = lambda gr: (lambda x, y: A.within(x - a, y, gr))
    if hood: carve(f, a - A.a - m, a + A.a + m, y0, top, 0, .04, k(g + hood), trim)
    e = min(.09, (deep - .16) / max(orders, 1))
    if trim: carve(f, a - A.a - m, a + A.a + m, y0, top, -deep, 0, k(g + .02), trim)
    for i in range(orders): carve(f, a - A.a - m, a + A.a + m, y0, top, -(orders - i) * e, .12 if i == orders - 1 else -(orders - i - 1) * e, k((i + 1) * step), None)
    carve(f, a - A.a - m, a + A.a + m, y0, top, -deep, .12, k(0), None)

def pointed_window(s, f, a, w, h, sill=.5, rise=None, trim='hearsaySmooth', post='smoothBronze', deep=None, orders=3, step=.05, hood=.09, lancets=2, bars=(1.0, 2.0), glass=True, day=True, back=.1):
    """A tall pointed window in a wall made by room(). a: its middle. h: from the sill to the point. lancets: 2 splits it with one thin post into two pointed halves; 1 leaves it whole. bars: heights of the crossbars above the sill.
    The glass, daylight and the shape of the sun it lets in are taken care of. The wall should be .35 thick or more."""
    deep = f.thick if deep is None else deep; rise = w * .87 if rise is None else rise; y0 = f.y0 + sill; y1 = y0 + h; A = PointedArch(w, rise, y1 - rise); a0, a1 = a - w / 2, a + w / 2; g = -deep + back
    _reveal(f, a, A, y0, deep, orders, step, trim, hood); W = w / 2 + orders * step + hood + .04; f.box(a - W, a + W, y0 - .07, y0, -deep, .1, trim)
    P = lambda x, y: f.pt(a + x, y, g); T = lambda pts, q=.013: s.smooth(post, pipe(pts, q, 8, .12)); e = w / 2 - .04
    T([P(x * .985, y) for x, y in [(-w / 2, y0 + .015), *A.points(14, -.012), (w / 2, y0 + .015)]] + [P(-w / 2, y0 + .015)], .026)
    if lancets == 2:
        T([P(0, y0 + .04), P(0, A.y)], .018); r = rise / 2 * .98; k = A.y + rise * .63; c = np.linspace(0, 2 * np.pi, 25)
        for q in (-1, 1): T([P(q * w / 4 + x * .97, y) for x, y in PointedArch(w / 2, r, A.y).points(9)], .015)
        T([P(w * .115 * np.cos(u), k + w * .115 * np.sin(u)) for u in c], .013)
    for b in bars: T([P(-e, y0 + b), P(e, y0 + b)], .011)
    f.cuts.append((a0, a1, y0, y1)); n = 14; X = np.linspace(0, w / 2, n + 1)
    for p, q in zip(X, X[1:]):   # the sun's shadow only knows boxes: fill the corners beside the point with thin ones
        t = float(A.top(p + (q - p) * .4))
        for e in (-1, 1): c = [f.pt(a + e * p, t, -.04), f.pt(a + e * q, y1, -deep)]; s.shade(np.min(c, 0), np.max(c, 0))
    if glass: s.window(w - .04, h - .04, f.pt(a, (y0 + y1) / 2, g - .008), f.turn, bay=w / lancets)
    if day:
        sky = lambda y, wide, tall: s.daylight(f.pt(a, y, -deep - .02), f.out(), *((tall, wide) if f.axis == 'x' else (wide, tall)))     # a lamp aimed along x lies on its side: its first size is its height
        sky((y0 + A.y) / 2, w, A.y - y0); H = np.linspace(A.y, y1, 5)
        for p, q in zip(H, H[1:]): x = np.linspace(0, w / 2, 200); k = float(x[A.top(x) >= (p + q) / 2].max()) * 2; sky((p + q) / 2, k, float(q - p))
    return A

def pointed_doorway(s, f, a, w=1.2, h=3.0, rise=None, trim='hearsaySmooth', orders=3, step=.05, hood=.09, beyond='dark'):
    """A pointed opening for a door. Returns its PointedArch, for pointed_door(). beyond=None: the wall is open behind it, and what's there is yours to build."""
    rise = w * .87 if rise is None else rise; A = PointedArch(w, rise, f.y0 + h - rise); _reveal(f, a, A, f.y0, f.thick, orders, step, trim, hood); W = w / 2 + .02
    if beyond: f.box(a - W, a + W, f.y0, f.y0 + h + .02, -f.thick, -f.thick + .02, beyond)
    else: f.cuts.append((a - w / 2, a + w / 2, f.y0, f.y0 + h))
    return A

def pointed_door(s, f, a, A, hinge=1, back=-.3, open_=0, mat='walnut', metal='brass', handle='smoothBrass', part='', leaves=3, b=.01, thick=.06):
    """The leaf that fills a pointed doorway: tall flat boards with a thin metal line between them. hinge: which end it hangs from, along the wall. open_: degrees, into the room. Its origin is its hinge."""
    w = 2 * A.a - .02; turn = f.turn; o = f.pt(a + hinge * w / 2, f.y0 + .005, back); right = 1 if turn in (0, -90) else -1; q = -hinge * right; h = A.y + A.rise - f.y0 - .015; lo, hi = sorted((0, q * w))
    v = s.vol((lo, 0, -thick / 2), (hi, h, thick / 2 + .02), b, turn=turn - q * open_, at=o, part=part, bottom=True); B = PointedArch(w, A.rise - .01, A.y - f.y0 - .005); L = lambda t: (lambda x, y, z: t(x - q * w / 2, y)); all_ = ((lo, 0, -thick / 2), (hi, h, thick / 2))
    v.fn(*all_, L(lambda x, y: B.within(x, y)), mat); e = .1; z0, z1 = thick / 2 - .01, thick / 2
    for c, d in ((z0, z1), (-z1, -z0)):
        v.fn((lo, 0, c), (hi, h, d), L(lambda x, y: B.within(x, y, -e) & (y > .22) & ~(B.within(x, y, -e - .01) & (y > .23))), metal)
        for i in range(1, leaves): k = -w / 2 + e + (w - 2 * e) * i / leaves; v.fn((lo, 0, c), (hi, h, d), L(lambda x, y: (np.abs(x - k) < .006) & B.within(x, y, -e) & (y > .22)), 'dark')
    v.box((lo, 0, z1), (hi, .18, z1 + .01), metal)
    hx = q * (w - .055); P = lambda *p: spot_at(o, turn - q * open_, p); m = []
    for z in (-1, 1): m += [bar(P(hx, .92, z * (z1 + .055)), P(hx, 1.42, z * (z1 + .055)), .011, seg=14)] + [bar(P(hx, y, z * (z1 + .002)), P(hx, y, z * (z1 + .055)), .008, seg=10, each=.02) for y in (.98, 1.36)]
    s.smooth(handle, join(m), part=part); return o

def pier_shafts(s, at, turn=0, h=3.3, r=.12, mat='hearsaySmooth', b=.01, foot=.42, cap=.2, light=.04):
    """A cluster of three slim columns against a wall, on one foot and under one plain capital. Its back goes to the wall; faces +z before turning. h: to the top of the capital."""
    w = r * 2.1 + .06; d = r * 2.2; v = s.vol((-w - .06, 0, 0), (w + .06, h, d + .1), b, turn=turn, at=at, soft=.03, light=light)
    v.box((-w - .02, 0, 0), (w + .02, foot - .08, d + .04), mat); v.box((-w - .04, 0, 0), (w + .04, .14, d + .06), mat); v.box((-w, foot - .08, 0), (w, foot - .03, d + .02), mat); v.box((-w + .02, 0, 0), (w - .02, h - cap, .06), mat)
    for x, z, k in ((0, r + .05, r), (-r * 1.45, r * .55 + .02, r * .62), (r * 1.45, r * .55 + .02, r * .62)): v.cyl((x, z), k, foot - .03, h - cap, mat); v.cyl((x, z), k + .02, foot - .03, foot + .01, mat); v.cyl((x, z), k + .02, h - cap - .05, h - cap - .03, mat)
    for i, (y, g) in enumerate(((cap, 0), (cap * .62, .025), (cap * .3, .05))): v.box((-w + .02 - g, h - y, 0), (w - .02 + g, h, d + g), mat)
    return v

def ceiling_arch(s, x0, x1, z, y, top, rise=None, wide=.26, mat='hearsaySmooth', b=.01):
    """A low pointed arch across a room from x0 to x1, solid up to the ceiling at `top`. y: where it springs from, on top of the capitals. In two steps, the lower one thinner."""
    rise = top - y - .12 if rise is None else rise; w = x1 - x0; c = (x0 + x1) / 2; v = s.vol((x0, y, z - wide / 2), (x1, top + .04, z + wide / 2), b, bottom=True, soft=.05, light=.08)
    A = PointedArch(w - .5, rise, y, flat=True); B = PointedArch(w - .74, rise - .12, y, flat=True)
    v.fn((x0, y, z - wide / 2), (x1, top + .04, z + wide / 2), lambda x, yy, zz: ~A.within(x - c, yy), mat); v.fn((x0, y, z - wide * .27), (x1, top + .04, z + wide * .27), lambda x, yy, zz: ~B.within(x - c, yy), mat); return v

def law_library(s, at, turn=0, w=2.2, h=4.4, d=.36, columns=3, low=.86, gap=.36, mat='walnut', metal='brass', sets=('cognacLeather', 'paintedGreen', 'blackLeather'), title=('bone', 'paintedRed', 'brass'), seed=1, full=.93, b=.01, open_=()):
    """Shelves of law reports from floor to ceiling, over a row of cupboards. Long matching sets, as law books are, so a whole wall of them stays calm. Its back goes to the wall. open_: (column, shelf) to leave empty.
    Returns the front of the shelves: how far they stand out."""
    v = s.vol((-w / 2 - .02, 0, -d / 2), (w / 2 + .02, h, d / 2 + .1), b, turn=turn, at=at, light=.05); L = across(mat); rng = np.random.default_rng(seed); lf = d / 2 + .06
    v.box((-w / 2, 0, -d / 2), (w / 2, h, d / 2), mat); v.box((-w / 2, 0, -d / 2), (w / 2, low, lf), mat); v.box((-w / 2, 0, lf - .03), (w / 2, .08, lf), 'dark'); v.box((-w / 2 - .02, low, -d / 2), (w / 2 + .02, low + .04, lf + .03), L); post = .04; k = (w - post) / columns
    for i in range(columns):
        x0 = -w / 2 + post + i * k; x1 = x0 + k - post; v.box((x0 - post / 2 - .005, .08, lf - .01), (x0 - post / 2 + .005, low, lf), 'dark'); m = (x0 + x1) / 2; v.box((m - .005, .08, lf - .01), (m + .005, low - .01, lf), 'dark')
        for q in (-1, 1): v.box((m + q * .04 - .005, low * .6, lf), (m + q * .04 + .005, low * .6 + .14, lf + .02), metal)
        v.box((x0, low + .04, -d / 2 + .02), (x1, h - .14, d / 2), None); n = int((h - .14 - low - .04) / gap); step = (h - .14 - low - .04) / n
        for j in range(n):
            y = low + .04 + j * step
            if j: v.box((x0, y - .02, -d / 2 + .02), (x1, y, d / 2 - .02), L)
            if (i, j) in open_: continue
            x = x0 + .01
            while x < x1 - .06:   # one set after another: same height, same leather, same label
                m = sets[int(rng.integers(len(sets)))]; ti = title[int(rng.integers(len(title)))]; t = float(rng.choice([.04, .05, .05, .06])); H = round(min(step - .06, float(rng.choice([.23, .25, .27]))), 2); D = d - .13; c = int(rng.integers(7, 16)); zz = -d / 2 + .02
                if rng.random() > full: x += float(rng.uniform(.05, .14))
                for u in range(c):
                    if x + t > x1 - .005: x = x1; break
                    v.box((x, y, zz), (x + t - .01, y + H, zz + D), m); v.box((x + t - .01, y, zz), (x + t, y + H - .01, zz + D - .02), 'dark'); v.box((x, y + H * .7, zz + D - .01), (x + t - .01, y + H * .7 + .03, zz + D), ti); x += t
    v.box((-w / 2 - .02, h - .14, -d / 2), (w / 2 + .02, h, d / 2 + .04), L); v.box((-w / 2 - .02, h - .15, d / 2 + .02), (w / 2 + .02, h - .14, d / 2 + .04), metal); return d + .07
