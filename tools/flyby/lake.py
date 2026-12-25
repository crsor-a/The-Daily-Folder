"""Flyby: everything somebody has built at Lake Willow. The dock, its lantern, the rowing boat, the trail's steps and signs, the car park's logs and picnic table. The land itself is land.py's.
Metres, y up; the lake's surface is y 0 and -z is out over the water. Where things go: src/games/flyby/scene/layout.ts.

    python tools/flyby/lake.py check     counts and warnings, in seconds
    python tools/flyby/lake.py draft     a first look:  npm run dev, then /flyby.html?look=perch
    python tools/flyby/lake.py final     the real light, for committing"""
import json, os, re, sys, zlib; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
from kit.gothic import lettering, painted
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); s = Scene('lake', 'flyby', kind='open'); rng = np.random.default_rng(4); s.ground = 0
W, WA, POST = 'silverwood', 'silverwoodAcross', 'wetpost'; DECK = .62

# ——— how high the ground is: the finest of land.py's three pictures ———
def levels():
    raw = zlib.decompress(open(ROOT + '/public/flyby/land.bin', 'rb').read()); n = int.from_bytes(raw[:4], 'little'); head = json.loads(raw[4:4 + n]); at = 4 + n; out = []
    for l in [head['far'], *head['near']]:
        c = l['n'] ** 2; b = np.frombuffer(raw, np.uint8, c * 3, at).astype(np.uint32).reshape(3, -1); at += c * 3; z = b[0] | b[1] << 8 | b[2] << 16; r = np.where(z & 1, -((z.astype(np.int64) + 1) >> 1), z.astype(np.int64) >> 1).reshape(l['n'], l['n']); out.append((l, np.cumsum(np.cumsum(r, 0), 1) * l['step']))
    return out
LV = levels()
def height(x, z):
    for l, h in LV[::-1]:
        (X, Z, half) = l['at']; c = 2 * half / (l['n'] - 1); u, v = (x - X + half) / c, (z - Z + half) / c
        if 0 <= u < l['n'] - 1 and 0 <= v < l['n'] - 1: i, j = int(u), int(v); f, g = u - i, v - j; return float((h[j, i] * (1 - f) + h[j, i + 1] * f) * (1 - g) + (h[j + 1, i] * (1 - f) + h[j + 1, i + 1] * f) * g)
trail = [tuple(map(float, q)) for q in re.findall(r'\[([-\d.]+), ([-\d.]+), ([-\d.]+)\]', re.search(r'export const TRAIL.*', open(ROOT + '/src/games/flyby/scene/layout.ts').read()).group())]

# ——— the dock ———
def planks(v, x0, x1, z0, z1, top, b, thick=.04, w=.14, gap=.02):
    """Boards laid across, none of them quite the same length or quite level."""
    z = z0 + gap
    while z < z1 - .04:
        e = min(z + w, z1); a, c = rng.uniform(0, .035, 2); y = top - (b if rng.random() < .16 else 0); v.box((x0 + a, y - thick, z), (x1 - c, y, e), WA)
        for x in (x0 + .12, x1 - .12): v.box((x - b / 2, y - b, (z + e) / 2 - b / 2), (x + b / 2, y, (z + e) / 2 + b / 2), 'rustySteel')
        if rng.random() < .22: k = rng.uniform(x0 + .3, x1 - .5); v.box((k, y - b, e - b), (k + rng.uniform(.1, .5), y, e), None)
        z = e + gap
def post(x, z, top, r=.1, bottom=None, cap=True):
    y0 = min(height(x, z), DECK) - .3 if bottom is None else bottom; v = s.vol((-r - .03, y0, -r - .03), (r + .03, top + .02, r + .03), .02, at=(x, 0, z), turn=float(rng.uniform(0, 40)), light=.08, soft=.05); v.cyl((0, 0), r, y0, top, POST); v.cyl((0, 0), r, max(y0, .25), top, 'silverwood')
    if cap: v.cyl((0, 0), r - .02, top - .02, top + .02, 'cutLog')
    return (x, top, z)
b = .01; v = s.vol((-2.24, DECK - .05, -.02), (2.24, DECK, 3.02), b, light=.06); planks(v, -2.2, 2.2, 0, 3, DECK, b)
v = s.vol((-1.14, DECK - .06, 3.0), (1.14, DECK, 15.4), .02, light=.08); planks(v, -1.1, 1.1, 3.0, 15.35, DECK, .02)
f = s.vol((-2.2, .36, .0), (2.2, DECK - .04, 3.0), .02, light=.1, bottom=True)                                   # the frame under the platform
for x in (-2.18, -1.1, 0, 1.06, 2.1): f.box((x, .4, .04), (x + .08, DECK - .04, 2.98), W)
for z in (.04, 2.9): f.box((-2.18, .38, z), (2.18, DECK - .04, z + .08), WA)
f = s.vol((-1.1, .36, 3.0), (1.1, DECK - .06, 15.2), .02, light=.12, bottom=True); [f.box((x, .38, 3), (x + .08, DECK - .06, 15.2), W) for x in (-1.04, -.04, .96)]
front = [post(q * 2.12, .3, 1.02) for q in (-1, 1)]; back = [post(q * 2.12, 2.85, 1.12) for q in (-1, 1)]
walk = [[post(q * 1.16, z, 1.16) for z in (5.6, 8.4, 11.2, 14.0)] for q in (-1, 1)]
def slack(a, c, sag=.16, r=.013, mat='rope'):
    k = np.linspace(0, 1, 13)[:, None]; p = np.array(a) * (1 - k) + np.array(c) * k; p[:, 1] -= sag * 4 * (k * (1 - k))[:, 0]; s.smooth(mat, pipe([tuple(q) for q in p], r, 7))
def hitch(p, y): s.smooth('rope', join([lathe([(.1, y - .03 + i * .024), (.118, y - .018 + i * .024), (.1, y - .006 + i * .024)], 14, 40).move((p[0], 0, p[2])) for i in range(3)]))
row = [back[0]] + walk[0]; ys = .98
for p in row: hitch(p, ys)
for a, c in zip(row, row[1:]): slack((a[0], ys, a[2] + .1), (c[0], ys, c[2] - .1), .2)
for x in (1.3, 1.66): s.smooth('smoothSteel', pipe([(x, -1.0, -.09), (x, .5, -.09), (x, DECK + .34, -.06), (x, DECK + .42, .06), (x, DECK + .34, .2), (x, DECK, .26)], .018, 9))       # a swimmer's ladder
for y in (-.7, -.42, -.14, .14, .42): s.smooth('smoothSteel', bar((1.32, y, -.09), (1.64, y, -.09), .016, seg=8))

# The lantern, on an arm from a tall post at the front left, over the water's edge but out of the way of the view
LX, LZ = -2.12, 2.3; s.group('lantern', like='dusk'); tall = post(LX, LZ, 2.5, .07)
s.smooth('smoothBlack', join([pipe([(LX, 2.3, LZ), (LX + .2, 2.42, LZ - .1), (LX + .42, 2.4, LZ - .21)], .014, 8), rod((LX + .42, 2.4, LZ - .21), (LX + .42, 2.3, LZ - .21), .006, seg=6)]))
C = (LX + .42, 1.96, LZ - .21); s.smooth('smoothBlack', join([lathe([(0, 0), (.075, 0), (.08, .02), (.075, .05), (.03, .06)], 18, 35).move(C), lathe([(.06, .24), (.085, .25), (.06, .29), (.03, .33), (0, .34)], 18, 35).move(C)] + [rod((C[0] + .064 * np.cos(a), C[1] + .05, C[2] + .064 * np.sin(a)), (C[0] + .064 * np.cos(a), C[1] + .25, C[2] + .064 * np.sin(a)), .0035, seg=5) for a in np.arange(4) * np.pi / 2]))
s.smooth('glass', lathe([(.045, .06), (.06, .12), (.06, .18), (.045, .24)], 18, 40).move(C)); s.smooth('smoothGlow', lathe([(0, .08), (.014, .1), (.018, .14), (.006, .19), (0, .2)], 10, 60).move(C))
s.lamp('lantern', 'point', (C[0], C[1] + .15, C[2]), size=.05, lumens=1500, kelvin_=2250); s.beacon((C[0], C[1] + .15, C[2]), 130, 2250, 'lantern')

# ——— a rowing boat, tied up on the left ———
BL, BW = 3.5, 1.32; bt = s.vol((-BW / 2 - .06, -.2, -BL / 2 - .06), (BW / 2 + .06, .62, BL / 2 + .1), .015, at=(-3.35, 0, 8.2), turn=4, light=.06, soft=.06, part='boat', bottom=True)
def half_w(y, z): k = np.clip(z / (BL / 2), -1, 1); beam = np.where(k > 0, np.sqrt(np.clip(1 - k ** 2.3, 0, 1)), 1 - .28 * np.abs(k) ** 2.4); return BW / 2 * beam * np.clip(.62 + .55 * (np.clip(y + .17, 0, 1) / .5) ** .6, 0, 1.08)
sheer = lambda z: .33 + .17 * np.clip(z / (BL / 2), 0, 1) ** 2 + .05 * np.clip(-z / (BL / 2), 0, 1) ** 2
lo, hi = (-BW / 2 - .06, -.2, -BL / 2 - .06), (BW / 2 + .06, .62, BL / 2 + .1); inb = lambda x, y, z, t: (np.abs(x) < half_w(y, z) - t) & (y > -.17 + .2 * np.clip(z / (BL / 2), 0, 1) ** 3 + t) & (np.abs(z) < BL / 2 - t)
bt.fn(lo, hi, lambda x, y, z: inb(x, y, z, 0) & (y < sheer(z)), 'boatRed'); bt.fn(lo, hi, lambda x, y, z: inb(x, y, z, 0) & (y < sheer(z)) & (y > sheer(z) - .07), 'boatCream'); bt.fn(lo, hi, lambda x, y, z: inb(x, y, z, .035), None)
bt.fn(lo, hi, lambda x, y, z: inb(x, y, z, .034) & (y < .06), W)
for z in (-1.35, -.3, .75): bt.fn((lo[0], .2, z - .13), (hi[0], .24, z + .13), lambda x, y, zz: np.abs(x) < half_w(y, zz) - .02, WA)
for q in (-1, 1): bt.box((q * .6 - .03, .3, .1), (q * .6 + .03, .4, .16), 'blackSteel'); s.smooth('smoothOak', join([rod(spot_at((-3.35, 0, 8.2), 4, (q * .2, .27, -1.5)), spot_at((-3.35, 0, 8.2), 4, (q * .26, .3, .75)), .02, seg=8), block((-.06, -.01, 0), (.06, .01, .5)).move(spot_at((-3.35, 0, 8.2), 4, (q * .27, .3, .72)), 4)]), part='boat')
slack((-3.3, .46, 9.95), (-1.2, .9, 11.2), .3, .011)

# ——— the shore, and up the trail ———
def boulder(x, z, size, seed, sink=.3): rock(s, (x, height(x, z) - size * sink * .6, z), size, seed, b=.03 if size > .8 else .02)
for i, (x, z, q) in enumerate([(-2.6, 15.6, .9), (-3.9, 16.4, .55), (2.3, 15.9, .7), (3.6, 15.3, 1.25), (5.0, 16.0, .6), (-6.6, 17.4, 1.5), (-5.4, 15.9, .5), (8.2, 17.2, .8), (3.5, 25.0, .8), (8.0, 31.6, .9), (10.9, 38.8, .7), (17.9, 50.5, 1.1), (11.4, 63.0, .8), (24.0, 84.0, .7), (15.6, 84.6, 1.3), (30.2, 83.6, .6)]): boulder(x, z, q, 20 + i)
def curve_at(k):
    n = len(trail) - 1; i = min(int(k * n), n - 1); t = k * n - i; P = [np.array(trail[max(0, min(n, j))]) for j in (i - 1, i, i + 1, i + 2)]; f = lambda t: .5 * (2 * P[1] + (P[2] - P[0]) * t + (2 * P[0] - 5 * P[1] + 4 * P[2] - P[3]) * t * t + (3 * P[1] - P[0] - 3 * P[2] + P[3]) * t ** 3); return f(t), f(t + .01) - f(t)
for k in np.linspace(.05, .97, 21):     # logs set across the path, which hold the earth
    p, d = curve_at(k); turn = float(np.degrees(np.arctan2(d[0], d[2]))) + float(rng.uniform(-6, 6)); y = height(p[0], p[2]); w = rng.uniform(.84, 1.02); v = s.vol((-w, -.1, -.1), (w, .1, .1), .015, at=(p[0], y - .015, p[2]), turn=turn, light=.07, soft=.04); r = rng.uniform(.06, .08); v.fn((-w, -.1, -.1), (w, .1, .1), lambda x, yy, z: yy ** 2 + z ** 2 < r ** 2, 'barkRough'); v.fn((-w, -.1, -.1), (w, .1, .1), lambda x, yy, z: (yy ** 2 + z ** 2 < r ** 2) & (np.abs(x) > w - .015), 'cutLog')
def signboard(at, turn, w, h, top, lines, posts=2, roof=False, ink='signCream', board='spruceGreen'):
    """A painted board on square posts. lines: (words, how tall, how far below its top)."""
    v = s.vol((-w / 2 - .12, -.3, -.12), (w / 2 + .12, top + .32, .14), .01, turn=turn, at=at, light=.05, soft=.02, bottom=True); F = Face(v, 'z', .03, 1)
    for q in ((-1, 1) if posts == 2 else (0,)): c = q * (w / 2 - .09); v.box((c - .05, -.3, -.07), (c + .05, top + .06, .0), W)
    v.box((-w / 2, top - h, 0), (w / 2, top, .03), board); F.frame(-w / 2 + .03, w / 2 - .03, top - h + .03, top - .03, .01, -.01, 0, ink)
    for text, tall, down in lines: painted(F, 0, top - down - tall, text, tall, ink, worn=.18, seed=len(text))
    if roof: v.fn((-w / 2 - .12, top + .04, -.12), (w / 2 + .12, top + .32, .14), lambda x, y, z: np.abs(y - top - .24 + np.abs(z - .01) * .95) < .025, WA)
    return v
signboard((2.3, height(2.3, 17.6), 17.6), 12, .92, .4, 1.25, [('LAKE WILLOW', .1, .1), ('MIND THE LAST PLANK', .045, .27)], posts=1)
T = (23.6, height(23.6, 85.2), 85.2); signboard(T, 8, 1.5, .95, 1.95, [('WILLOW TRAIL', .112, .11), ('DOCK  90 M', .07, .31), ('NO FIRES   NO DRONES', .055, .52), ('TAKE YOUR LINE HOME', .055, .63), ('BEARS HAVE RIGHT OF WAY', .055, .74)], roof=True)
s.group('trailhead', like='dusk'); q = spot_at(T, 8, (0, 1.99, .12)); s.smooth('smoothGlow', rod(spot_at(T, 8, (-.18, 2.0, .11)), spot_at(T, 8, (.18, 2.0, .11)), .009, seg=6)); s.lamp('trailhead', 'point', q, size=.08, lumens=260, kelvin_=2600); s.beacon(q, 22, 2600, 'trailhead')
# ——— the car park ———
Y = 6.53
for x in (18.6, 21.3, 30.6, 33.6, 36.6, 39.6, 42.6, 45.6, 48.6):
    w = 1.12; v = s.vol((-w, 0, -.16), (w, .3, .16), .02, at=(x, Y - .02, 87.0), turn=float(rng.uniform(-3, 3)), light=.08, soft=.05); v.fn((-w, 0, -.16), (w, .3, .16), lambda a, y, z: (y - .13) ** 2 + z ** 2 < .14 ** 2, 'barkRough'); v.fn((-w, 0, -.16), (w, .3, .16), lambda a, y, z: ((y - .13) ** 2 + z ** 2 < .14 ** 2) & (np.abs(a) > w - .02), 'cutLog')
def picnic(at, turn):
    v = s.vol((-.95, 0, -.85), (.95, .78, .85), .015, at=at, turn=turn, light=.06, bottom=True)
    for i in range(5): v.box((-.92, .72, -.37 + i * .15), (.92, .76, -.37 + i * .15 + .135), WA)
    for q in (-1, 1):
        for i in range(2): z = q * .62 + (i - .5) * .15; v.box((-.92, .42, z - .066), (.92, .46, z + .066), WA)
    for x in (-.62, .56):
        v.box((x, .36, -.74), (x + .06, .42, .74), W); v.box((x, .66, -.34), (x + .06, .72, .34), W)
        for q in (-1, 1): v.fn((x, 0, -.8), (x + .06, .72, .8), lambda a, y, z: np.abs(z * q - (.62 - y * .55)) < .045, W)
picnic((15.0, height(15.0, 93.0), 93.0), 76)
bn = (15.6, height(15.6, 88.6), 88.6); v = s.vol((-.36, 0, -.34), (.36, 1.12, .34), .015, at=bn, turn=60, light=.06, soft=.03); v.box((-.33, .05, -.3), (.33, .95, .3), 'spruceGreen'); v.fn((-.33, .95, -.3), (.33, 1.12, .3), lambda x, y, z: y - .95 < (z + .3) * .24 + .015, 'spruceGreen'); v.box((-.26, .56, .285), (.26, .84, .315), 'blackSteel'); v.box((-.3, 0, -.27), (-.22, .05, .27), 'blackSteel'); v.box((.22, 0, -.27), (.3, .05, .27), 'blackSteel')      # a bin no bear can open
signboard((56.5, height(56.5, 107.4), 107.4), 75, 1.3, .52, 1.55, [('LAKE WILLOW', .13, .1), ('PARKING  ·  TRAIL', .07, .32)])
for i in range(9): x, z = 60 + i * 4.2, 101.2 + i * .9 + max(0, i - 3) * .75; g = height(x, z); v = s.vol((-.06, -.2, -.06), (.06, .82, .06), .01, at=(x, g, z), turn=float(rng.uniform(0, 30)), light=.08); v.box((-.05, -.2, -.05), (.05, .8, .05), 'signCream'); v.box((-.05, .56, -.05), (.05, .68, .05), 'boatRed')

s.shot('perch', (-9.5, 3.2, -5.5), (1.2, .9, 1.5), fov=40); s.shot('eye', (.62, 1.42, .1), (.62, 2.2, -9), fov=46); s.shot('lot', (46, 13, 118), (27, 7, 86), fov=42); s.shot('board', (22.6, 8, 90), (23.6, 7.6, 85.2), fov=40)
s.grid((-3.4, .8, -1.4), (3.4, 2.6, 20.6), (.97, .9, 1.1))   # lamplight for whoever is on the dock or the shingle: without it people stand dark beside a lit lantern
if __name__ == '__main__': s.finish()
