"""The view across the river at night, arranged like a painting. Bearings are degrees from straight ahead, distances in metres.
Writes public/crawford/city.webp (colour, with how far away it is in the alpha), river.webp (what the water throws back) and city.json (lamps that blink)."""
import ctypes, json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../public/crawford'); so = os.path.join(tempfile.gettempdir(), f'city-{int(os.path.getmtime(HERE + "/city.c"))}.so')
if not os.path.exists(so): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', so, HERE + '/city.c', '-lm'])
LIB = ctypes.CDLL(so); EYE = 90.0; SPAN = 58.0; LOW, HIGH = -4.6, 11.4; W, H = 4096, 576; SS = 3; TURN = np.radians(3.5); SHORE = 1250.0; rng = np.random.default_rng(21); R = []; masts = []

def at(bearing, dist):
    b = np.radians(bearing); x, z = np.sin(b) * dist, np.cos(b) * dist; return x * np.cos(TURN) - z * np.sin(TURN), x * np.sin(TURN) + z * np.cos(TURN)
def box(x0, x1, z0, z1, y0, y1, wall=(.3, .29, .28), style=4, lit=.15, warm=0, bright=1.0, glow=(0, 0, 0), flood=None, fy=-1, cut=0, top=0, street=1.0, edge=0, shine=1.0):
    R.append([x0, x1, z0, z1, y0, y1, *wall, style, lit, warm, len(R) + 1, bright, *glow, fy if flood else -1, *(flood or (0, 0, 0)), cut, top, street, edge, shine])
def tower(x, z, w, d, y0, y1, **k): box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y0, y1, **k)
def mast(x, z, y, kind='red', size=1.0): masts.append((x, z, y, kind, size))
STONE = [(.34, .31, .27), (.30, .24, .20), (.38, .35, .31), (.26, .22, .20), (.33, .22, .17), (.28, .27, .27)]; GLASS = [(.07, .08, .10), (.09, .10, .12), (.06, .08, .09), (.11, .11, .12)]

# ——— the landmarks ———
KEEP = []
def mark(b, d, r=70): x, z = at(b, d); KEEP.append((x, z, r)); return x, z
def layers(y0, y1, f, step=4, **k):
    for y in np.arange(y0, y1, step): x0, x1, z0, z1 = f(y + step / 2); box(x0, x1, z0, z1, y, y + step, **k)
def landmarks():
    x, z = mark(-12, 3200, 110)                                                       # the Twins
    for q in (-1, 1): tower(x + q * 34, z, 40, 34, 0, 214, wall=(.36, .33, .29), style=1, lit=.3); tower(x + q * 34, z, 40, 34, 214, 230, wall=(.5, .48, .45), flood=(1.6, 1.5, 1.3), fy=214); mast(x + q * 34, z, 233)
    x, z = mark(-9, 3800); layers(60, 435, lambda y: (x - 15 + max(0, (y - 190) / 245) ** 1.25 * 22, x + 15, z - 9, z + 9), wall=(.16, .16, .17), style=5, lit=.035, shine=1.5); tower(x, z, 44, 40, 0, 60, wall=(.2, .2, .2), style=2, lit=.3)      # the Feather
    x, z = mark(-7, 3100); tower(x, z, 38, 38, 0, 205, wall=(.33, .24, .19), style=0, lit=.22); tower(x, z, 30, 30, 205, 214, wall=(.33, .24, .19), style=0, lit=.3)             # the Candle
    for i in range(6): tower(x, z, 28 - i * 4.4, 28 - i * 4.4, 214 + i * 4, 218 + i * 4, wall=(.12, .15, .14), flood=(.5, .42, .3), fy=212)
    tower(x, z, 3, 3, 237, 243, glow=(4.5, 3.6, 2.2))
    x, z = mark(-5, 4200); tower(x, z, 28.5, 28.5, 0, 426, wall=(.42, .41, .40), style=3, lit=.1, shine=.6, bright=1.1)                                                              # the Stick
    for y in (96, 168, 240, 312, 384): tower(x, z, 28.6, 28.6, y, y + 8, wall=(.2, .2, .2), glow=(.10, .085, .06))
    mast(x - 12, z, 428); mast(x + 12, z, 428)
    x, z = mark(-3, 3200, 90); layers(0, 250, lambda y: (x - 32 + y * .03, x + 32 - y * .02, z - 28, z + 28), wall=(.10, .12, .14), style=2, lit=.42, bright=.9)                      # the Crystal
    layers(250, 292, lambda y: (x - 25 + (y - 250) * .9, x + 27, z - 26, z + 26), wall=(.10, .12, .14), style=2, lit=.35); layers(250, 270, lambda y: (x - 25, x + 6 - (y - 250) * .9, z - 24, z + 10), wall=(.10, .12, .14), style=2, lit=.5)
    for i in range(20): w = 5 - i * .2; tower(x - 9, z, w, w, 268 + i * 5, 273 + i * 5, wall=(.3, .3, .3), glow=(.42, .16, .85) if i > 2 else (.2, .15, .3))
    mast(x - 9, z, 371)
    x, z = mark(-1, 3600); tower(x, z, 44, 40, 0, 120, wall=(.4, .39, .37), style=1, lit=.24); tower(x, z, 33, 33, 120, 205, wall=(.42, .41, .39), style=1, lit=.26)                     # the Arched Needle
    for i in range(7):
        w = 30 - i * 3.8; y = 205 + i * 9.5; tower(x, z, w, w, y, y + 5, wall=(.55, .55, .55), flood=(.95, .95, .9), fy=200); tower(x, z, w - 2.4, w - 2.4, y + 5, y + 9.5, wall=(.5, .5, .5), flood=(.95, .95, .9), fy=200)
        for k in range(max(1, 4 - i // 2)): m = max(1, 4 - i // 2); u = (k + .5) / m - .5; box(x + u * w * .8 - 1.5, x + u * w * .8 + 1.5, z - w / 2 - .6, z - w / 2, y + 1.5, y + 5.5, glow=(3.2, 3.0, 2.5))
    for i in range(12): tower(x, z, max(1.2, 4 - i * .3), max(1.2, 4 - i * .3), 271 + i * 4, 275 + i * 4, wall=(.6, .6, .6), flood=(.8, .8, .76), fy=200)
    mast(x, z, 320, 'white', .6)
    x, z = mark(2, 1960, 85); layers(0, 330, lambda y: (x - 30 + max(0, y - 90) * .035, x + 30 - max(0, y - 60) * .055, z - 26, z + 26), wall=(.09, .11, .13), style=2, lit=.4)                 # the Ledge
    layers(330, 387, lambda y: (x - 21 + (y - 330) * .56, x + 15, z - 22, z + 22), wall=(.09, .11, .13), style=2, lit=.22, edge=.0); box(x - 48, x - 18, z - 9, z + 9, 334, 338, wall=(.3, .3, .3), glow=(.35, .32, .26)); mast(x + 13, z, 389)
    x, z = mark(4.5, 2050, 80); layers(0, 268, lambda y: (x - 26 + y * .05, x + 28 + y * .075 - max(0, y - 215) * .5, z - 25, z + 25), wall=(.07, .12, .17), style=2, lit=.3, shine=2.2)          # the Wedge
    for y in range(12, 260, 4): box(x - 26 + y * .05 - .8, x - 26 + y * .05, z - 25.5, z - 25, y, y + 4, glow=(.12, .32, .55))
    x, z = mark(8, 3000, 95)                                                          # the Stepped King
    for w, y0, y1 in ((110, 0, 26), (84, 26, 92), (66, 92, 118), (50, 118, 300), (40, 300, 322), (31, 322, 340)): tower(x, z, w, w * .72, y0, y1, wall=(.42, .40, .36), style=1, lit=.20 if y0 < 300 else .1, bright=.9, flood=(1.5, 1.38, 1.12) if y0 >= 300 else (.35, .32, .26) if y0 == 118 else None, fy=300 if y0 >= 300 else 262)
    for i, w in enumerate((20, 17, 14.5, 12, 9.5)): tower(x, z, w, w, 340 + i * 9, 349 + i * 9, wall=(.6, .58, .52), flood=(2.2, 2.0, 1.6), fy=330)
    for i in range(14): tower(x, z, 3.2 - i * .16, 3.2 - i * .16, 385 + i * 4.2, 389.2 + i * 4.2, wall=(.5, .5, .5), flood=(.5, .46, .4), fy=330)
    mast(x, z, 444)
    x, z = mark(11, 2500, 80)                                                         # the hotel and its sign
    for w, y0, y1 in ((84, 0, 60), (68, 60, 100), (52, 100, 126), (36, 126, 143)): tower(x, z, w, 44, y0, y1, wall=(.34, .25, .20), style=0, lit=.42, warm=.12)
    F = dict(V=('10001',) * 4 + ('01010', '01010', '00100'), E=('11111', '10000', '10000', '11110', '10000', '10000', '11111'), L=('10000',) * 6 + ('11111',), U=('10001',) * 6 + ('01110',), M=('10001', '11011', '10101', '10101', '10001', '10001', '10001')); word = 'VELLUM'; px = 2.1; x0 = x - len(word) * 6 * px / 2 + px / 2
    for i, ch in enumerate(word):
        for r, row in enumerate(F[ch]):
            for c_, bit in enumerate(row):
                if bit == '1': X = x0 + (i * 6 + c_) * px; Y = 131 + (6 - r) * px; box(X, X + px * .96, z - 25, z - 24, Y, Y + px * .96, glow=(5.2, .34, .16))
    for i in range(0, 13): X = x0 + i * 6.2; box(X, X + .5, z - 23.8, z - 23.3, 100, 131, wall=(.1, .1, .1))
    x, z = mark(14, 2700, 80); tower(x, z, 58, 40, 0, 229, wall=(.13, .12, .12), style=1, lit=.07, bright=.7); mast(x - 26, z, 231); mast(x + 26, z, 231)                              # the Slab
    x, z = mark(17, 3400); tower(x, z, 27, 27, 0, 168, wall=(.5, .48, .44), style=0, lit=.14, flood=(.55, .5, .4), fy=118)                                                       # the Bell Tower
    for i in range(9): w = 23 - i * 2.4; tower(x, z, w, w, 168 + i * 4, 172 + i * 4, wall=(.62, .6, .55), flood=(1.5, 1.4, 1.15), fy=160)
    tower(x, z, 3, 3, 204, 213, wall=(.8, .6, .2), glow=(1.6, 1.0, .3))
    x, z = mark(46, 5100, 90)                                                         # the Steps
    for w, y0, y1, o in ((62, 0, 110, 0), (54, 110, 180, 3), (46, 180, 245, 6), (38, 245, 329, 9)): tower(x + o, z, w, 48, y0, y1, wall=(.10, .11, .13), style=2, lit=.4)
    x, z = mark(50, 5000, 95); layers(0, 60, lambda y: (x - 31, x + 31, z - 31, z + 31), wall=(.3, .32, .35), style=2, lit=.3); layers(60, 417, lambda y: (x - 31 + (y - 60) * .024, x + 31 - (y - 60) * .024, z - 28, z + 28), wall=(.08, .11, .14), style=2, lit=.42, shine=2)   # the Facet
    tower(x, z, 40, 40, 417, 424, wall=(.5, .5, .5), glow=(.5, .55, .62)); [tower(x, z, 5 - i * .25, 5 - i * .25, 424 + i * 7.3, 431.3 + i * 7.3, wall=(.6, .6, .7), glow=(.35, .5, .9)) for i in range(16)]; mast(x, z, 543)
    x, z = mark(53, 4800, 85); layers(0, 225, lambda y: (x - 26 - 6 * np.sin(y / 72), x + 26 + 6 * np.sin(y / 72), z - 20, z + 20), wall=(.11, .13, .16), style=2, lit=.45)                 # the Curve
def bridge():
    a, b = at(-19.5, 6200), at(-12.8, 5600); n = 150; P = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    for i in range(n):
        x, z = P(i / n); tower(x, z, 9, 14, 58, 63, wall=(.2, .2, .2), glow=(.03, .025, .02)); tower(x, z, 3, 3, 65, 69, glow=(1.5, 1.15, .7)) if i % 2 == 0 else None
        t = i / n; k = (t - .22) / .56; y = 74 + 128 * (2 * k - 1) ** 2 if 0 <= k <= 1 else 202 - 140 * abs((-k if k < 0 else k - 1) / (.22 / .56)); tower(x, z, 5, 5, y, y + 6, glow=(1.1, 1.15, 1.25))
    for t in (.22, .78):
        x, z = P(t); [tower(x + q * 16, z, 9, 12, 0, 206, wall=(.45, .45, .47), flood=(.55, .56, .6), fy=60) for q in (-1, 1)]; [tower(x, z, 40, 12, y, y + 10, wall=(.45, .45, .47), flood=(.5, .5, .55), fy=60) for y in (96, 150, 196)]; mast(x, z, 212)

# ——— everybody else ———
def tall(b, d):
    """How high ordinary buildings go here: (typical, now and then), in metres."""
    g = lambda c, w: np.exp(-((b - c) / w) ** 2); core = g(-1, 10) * np.clip((d - 1900) / 700, 0, 1); yards = g(4, 5) * np.exp(-((d - 2050) / 350) ** 2); down = g(50, 7) * np.exp(-((d - 5000) / 500) ** 2); west = g(-34, 17) * .32; return 26 + 85 * core + 80 * yards + 95 * down + 24 * west, 55 + 165 * core + 150 * yards + 175 * down + 85 * west + 40 * g(27, 9)
def fill():
    for j in range(17):
        z0 = SHORE + 26 + j * 262 + (0 if j < 1 else 14); deep = 228
        for i in range(-110, 175):
            x0 = i * 80 + 9; b = np.degrees(np.arctan2(x0 + 31, z0)) + np.degrees(TURN)
            if abs(b) > SPAN + 3: continue
            typ, big = tall(b, z0)
            for row in range(3 if j < 5 else 2):
                z = z0 + row * deep / 3; x = x0
                while x < x0 + 62 - 7:
                    w = min(rng.choice([8, 12, 18, 25, 31, 62], p=[.1, .2, .26, .2, .16, .08]), x0 + 62 - x); d = rng.uniform(24, 60); cx, cz = x + w / 2, z + d / 2
                    if any(abs(cx - a) < r * .5 + w / 2 and abs(cz - c_) < r * .5 + d / 2 for a, c_, r in KEEP): x += w; continue
                    h = typ * rng.lognormal(-.25, .42) if rng.random() > .17 else rng.uniform(typ, big); front = j == 0
                    if front: h = rng.choice([12, 22, 40, 85, 130], p=[.3, .3, .22, .12, .06]) * rng.uniform(.8, 1.2)
                    h = max(9, round(h / 3) * 3); new = rng.random() < (.55 if h > 90 else .2); st = (2 if rng.random() < .7 else 5) if new else (0 if rng.random() < .62 or h < 40 else 1); wall = GLASS[rng.integers(4)] if new else STONE[rng.integers(6)]; k = dict(wall=wall, style=int(st), lit=float(np.clip(rng.normal(.2 if st in (0, 5) else .26, .1), .03, .55)), warm=float(rng.uniform(-.1, .22)), bright=float(rng.uniform(.65, 1.15)))
                    if st in (0, 1) and h > 60 and w > 16:                              # setbacks, the old zoning law's wedding cakes
                        a = h * rng.uniform(.45, .7); box(x, x + w, z, z + d, 0, a, **k); q = w * .12; c1 = (h - a) * .6 + a; box(x + q, x + w - q, z + 3, z + d - 3, a, c1, **k); box(x + 2 * q, x + w - 2 * q, z + 6, z + d - 6, c1, h, **k); w1, z1 = w - 4 * q, z + 6
                    else: box(x, x + w, z, z + d, 0, h, **k); w1, z1 = w, z + 2
                    r = rng.random()                                                                                                       # roofs: tanks, plant rooms, a lit crown now and then
                    if st == 0 and r < .5: X = x + w * rng.uniform(.3, .6); box(X, X + 4, z1 + 4, z1 + 8, h, h + 4, wall=(.06, .05, .05)); box(X - .4, X + 4.4, z1 + 3.6, z1 + 8.4, h + 4, h + 9, wall=(.16, .11, .08))
                    elif r < .8 and w1 > 10: box(x + (w - w1 * .5) / 2, x + (w + w1 * .5) / 2, z1 + 4, z1 + 14, h, h + 6, wall=(.15, .15, .15))
                    if h > 110 and rng.random() < .3: f = rng.uniform(.5, 1.3); t = [(1, .92, .78), (1, .85, .6), (.7, .85, 1.1), (1, .95, .9)][rng.integers(4)]; box(x + (w - w1) / 2, x + (w + w1) / 2, z1, z1 + 10, h, h + rng.choice([5, 8, 12]), wall=(.5, .5, .5), flood=tuple(f * c_ for c_ in t), fy=h)
                    if h > 150 and rng.random() < .5: mast(x + w / 2, z1 + 6, h + 13)
                    x += w + (0 if rng.random() < .8 else 3)
def shore():
    x = -2600.0
    while x < 5200:                                                                    # piers, the riverside road, its lamps
        if rng.random() < .16: w = rng.uniform(20, 34); l = rng.uniform(120, 230); h = rng.choice([3, 3, 9, 14]); box(x, x + w, SHORE - l, SHORE, 0, h, wall=(.2, .19, .18), style=3 if h > 5 else 4, lit=.35); [box(x + w / 2, x + w / 2 + .9, z, z + .9, h, h + 7, wall=(0, 0, 0), glow=(.0, .0, .0)) or box(x + w / 2 - .6, x + w / 2 + 1.4, z, z + 1, h + 6, h + 7.6, glow=(2.6, 1.7, .8)) for z in np.arange(SHORE - l + 8, SHORE, 32)]
        x += rng.uniform(25, 60)
    box(-3500, 6500, SHORE, SHORE + 2, 0, 4, wall=(.2, .19, .17), street=1.3)
    for x in np.arange(-3300, 6300, 27.0): X = x + rng.uniform(-3, 3); z = SHORE + 6; box(X, X + 1.7, z, z + 1, 9.5, 11.2, glow=tuple(np.array((3.4, 2.1, .95)) * rng.uniform(.5, 1.2))); rng.random() < .5 and box(X + 9, X + 11, z + 6, z + 8, 3, 4.6, glow=(2.4, 2.3, 2.1) if rng.random() < .55 else (1.6, .12, .06))
    for x in np.arange(-3300, 6300, 11.0): h = rng.uniform(4, 9); rng.random() < .6 and box(x, x + rng.uniform(5, 11), SHORE + 3, SHORE + 5, 2, h, wall=(.05, .07, .035), street=.8)
    x, z = at(6.4, SHORE + 2); box(x - 58, x + 58, z - 34, z, 0, 5, wall=(.3, .3, .3), glow=(.15, .12, .08)); box(x - 55, x + 55, z - 31, z, 5, 15, wall=(.2, .2, .2), style=2, lit=.98, bright=2.0); box(x - 60, x + 60, z - 36, z, 15, 17.5, wall=(.6, .6, .6), glow=(.3, .28, .24))      # the ferry terminal
def build(): bridge(); landmarks(); fill(); shore()

def render(ss=SS):
    B = np.array(R, np.float32); o = np.argsort(-np.hypot((B[:, 0] + B[:, 1]) / 2, B[:, 2])); B = np.ascontiguousarray(B[o]); w, h = W * ss, H * ss; rgb = np.zeros((h, w, 3), np.float32); far = np.zeros((h, w), np.float32); p = lambda a: a.ctypes.data_as(ctypes.c_void_p); f = ctypes.c_float; n = os.cpu_count() * 3; cut = np.linspace(0, w, n + 1).astype(int)
    with ThreadPoolExecutor() as ex: list(ex.map(lambda i: LIB.city(p(B), len(B), w, h, int(cut[i]), int(cut[i + 1]), f(np.radians(-SPAN)), f(np.radians(SPAN)), f(np.radians(LOW)), f(np.radians(HIGH)), f(EYE), f(TURN), p(rgb), p(far)), range(n)))
    a = rgb.reshape(H, ss, W, ss, 3).mean((1, 3)); c = (far > 0).reshape(H, ss, W, ss).mean((1, 3)); d = np.where(far > 0, far, np.nan).reshape(H, ss, W, ss).transpose(0, 2, 1, 3).reshape(H, W, -1); import warnings; warnings.simplefilter('ignore'); return a, c, np.nan_to_num(np.nanmin(d, -1))
TOP = 4.0; MU = 400.0
def enc(x): return np.log1p(np.clip(x / TOP, 0, 1) * MU) / np.log1p(MU)
def river(rgb, cover):
    """What each patch of water sends back: the picture above it, smeared up and down by the waves. Rows run from 4.6 degrees below the horizon to 24."""
    e = np.radians(LOW + (np.arange(H) + .5) * (HIGH - LOW) / H); n = 64; rows = np.radians(np.linspace(4.1, 24, n)); out = np.zeros((n, W // 4, 3)); lit = np.maximum(rgb, 0).reshape(H, W // 4, 4, 3).mean(2)
    for i, dep in enumerate(rows):
        for rough, amt in ((.035, .55), (.085, .45)):
            slope = (e + dep) / 2 - dep; wt = np.exp(-.5 * ((e - dep) / 2 / rough) ** 2) * (e > -dep); g = np.arcsin(np.clip(np.sin((e + dep) / 2), 0, 1)); fres = .02 + .98 * (1 - np.sin(np.maximum(g, .01))) ** 5; norm = np.exp(-.5 * ((np.radians(np.linspace(-25, 65, 720)) - dep) / 2 / rough) ** 2).sum() * np.radians(90 / 720) / np.radians((HIGH - LOW) / H); out[i] += amt * np.einsum('h,hwc->wc', wt * fres, lit) / norm
    return out
if __name__ == '__main__':
    build(); print(len(R), 'boxes'); rgb, cover, far = render(int(sys.argv[1]) if len(sys.argv) > 1 else SS); os.makedirs(OUT, exist_ok=True)
    code = np.where(cover > .02, np.clip(np.log(np.maximum(far, 900) / 900) / np.log(8000 / 900), 0, 1) * 200 + 55, 0) * np.where(cover > .5, 1, 1)
    im = np.concatenate([enc(rgb), (code / 255)[..., None]], -1); Image.fromarray(np.round(im[::-1] * 255).astype(np.uint8), 'RGBA').save(OUT + '/city.webp', quality=86, method=5, exact=True, alpha_quality=80)
    r = river(rgb, cover); Image.fromarray(np.round(enc(r * 8) * 255).astype(np.uint8)).save(OUT + '/river.webp', quality=92, method=6)
    P = []
    for x, z, y, kind, size in masts:
        X, Z = x * np.cos(TURN) + z * np.sin(TURN), -x * np.sin(TURN) + z * np.cos(TURN); d = np.hypot(X, Z); b, el = np.degrees(np.arctan2(X, Z)), np.degrees(np.arctan2(y - EYE, d)); i, j = int((b + SPAN) / (2 * SPAN) * W), int((el - LOW) / (HIGH - LOW) * H)
        if abs(b) < SPAN and 0 <= j < H and (far[min(j + 1, H - 1), i] == 0 or far[min(j + 1, H - 1), i] > d - 60): P.append([round(b, 3), round(el, 3), round(d), kind, size])
    lum = rgb @ [.2, .7, .1]; ys, xs = np.nonzero((cover > .99) & (lum < .03) & (lum > .002)); pick = rng.permutation(len(ys)); w = []
    for k in pick[:4000]:
        if len(w) >= 90: break
        b, el = -SPAN + (xs[k] + .5) * 2 * SPAN / W, LOW + (ys[k] + .5) * (HIGH - LOW) / H
        if abs(b) < 45 and el > -3: w.append([round(b, 3), round(el, 3), round(float(far[ys[k], xs[k]]))])
    json.dump(dict(span=SPAN, low=LOW, high=HIGH, eye=EYE, top=TOP, mu=MU, river=[4.1, 24, 8], masts=P, windows=w), open(OUT + '/city.json', 'w'), separators=(',', ':')); print({f: os.path.getsize(f'{OUT}/{f}') for f in ('city.webp', 'river.webp', 'city.json')}, 'masts', len(P))
    if os.environ.get('LOOK'):
        t = lambda x: np.clip((x * 1.6 / (1 + x * 1.6)) ** (1 / 2.2) * 1.15, 0, 1); Image.fromarray((t(np.where(cover[..., None] > 0, rgb, .012))[::-1] * 255).astype(np.uint8)).save(os.environ['LOOK'])
