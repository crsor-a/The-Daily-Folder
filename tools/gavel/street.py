"""Gavel: the front of Rumour County Courthouse, seen from the square across the road. Metres, y up. The road runs along x; the courthouse is at -z.
The first thing anybody sees, the night that passes, and the last picture. facing=255: the sun sets behind the tower and comes up behind the camera.

    python tools/gavel/street.py check     counts and warnings, in seconds
    python tools/gavel/street.py draft     a first look:  npm run dev, then /voxel.html?place=gavel/street&facing=255
    python tools/gavel/street.py final     the real light, for committing"""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
from PIL import Image
from scene import lampcol
HERE = os.path.dirname(os.path.abspath(__file__)); s = Scene('street', 'gavel', kind='open'); rng = np.random.default_rng(11)
RW, WALK, X = 11.0, 4.0, 46.0; ZS = -(RW / 2 + WALK)              # the road, its pavements, how far they run; ZS is where the steps begin
Y0 = .125; B = .05                     # the pavement's height; the courthouse's blocks
A, P, D = 'hearsay', 'hearsayPale', 'hearsaySmooth'

def words(name): return np.array(Image.open(f'{HERE}/lettering/{name}.png').convert('L'))[::-1] > 0
def letter(v, name, x, y, z, mat, b, deep=1):
    """Lettering, one block to a dot, standing proud of a wall that faces +z. x: its middle, y: its foot."""
    m = words(name); h, w = m.shape; x0 = x - w * b / 2; v.fn((x0, y, z), (x0 + w * b, y + h * b, z + deep * b), lambda X_, Y_, Z_: m[np.clip(((Y_ - y) / b).astype(int), 0, h - 1), np.clip(((X_ - x0) / b).astype(int), 0, w - 1)], mat)
def lancet(x, y, a, spring, k=1.0):
    """Inside a pointed opening? a: half its width. k: how steep, 1 for the classic arch whose sides swing from each other's foot."""
    R = 2 * a * k; c = R - a; q = np.abs(x); return (q < a) & ((y < spring) | (np.hypot(q + c, y - spring) < R))

# ——— the ground ———
street(s, -X, X, 0, road=RW, walk=WALK, centre=True, crossing=-20)

# ——— Hearsay: how it's laid out, from the street back ———
FL = 4.625; L1 = 1.625; ZA = ZS - 4.0                                 # the colonnade's floor; the landing; where the steps begin, across a forecourt
Z1, Z2 = ZA - 3.4, ZA - 8.0; ZC = Z2 - 9.0; ZP = ZC - 6.4             # the first flight ends, the second begins; the front of the columns; the wall behind them
ZW = ZC - 3.4; ZB = ZP - 2.0; W2, SX, PW = 26.0, 15.4, 16.6           # the wings' wall; the block behind; half the building, half the steps, half the colonnade
def bay(v, x, a, y0, spring, wall, floors=(), k=1.0, deep=.7, bars=1, glass='courtGlass'):
    """One pointed window in a wall that faces +z at depth `wall`: a stone edge, glass set well back, dark metal where the floors are."""
    top = spring + a * 2.2; box = lambda g, z0, z1: ((x - g, y0 - .3, z0), (x + g, top + .4, z1)); inn = lambda X_, Y_, Z_: lancet(X_ - x, Y_, a, spring, k) & (Y_ > y0)
    v.fn(*box(a + .3, wall - .05, wall + .12), lambda X_, Y_, Z_: lancet(X_ - x, Y_, a + .16, spring, k) & ~inn(X_, Y_, Z_), P); v.fn(*box(a + .1, wall - deep, wall + .15), inn, None); v.fn(*box(a + .1, wall - deep - .05, wall - deep), inn, glass)
    for i in range(bars): c = x - a + (i + 1) * 2 * a / (bars + 1); v.fn((c - .05, y0, wall - deep), (c + .05, top, wall - deep + .2), inn, P)
    v.box((x - a, y0 - .15, wall - deep), (x + a, y0, wall + .12), P)
    for y in floors: v.box((x - a, y, wall - deep), (x + a, y + 1.0, wall - deep + .15), 'bronzeDark'); [v.box((x - a + .1 + j * .3, y + .12, wall - deep + .15), (x - a + .3 + j * .3, y + .88, wall - deep + .2), 'bronzeDark') for j in range(int(2 * a / .3))]
    if spring - y0 > 3: n = max(1, int((spring - y0) / 1.1)); [v.box((x - a, y0 + (i + 1) * 1.1, wall - deep), (x + a, y0 + (i + 1) * 1.1 + .05, wall - deep + .1), 'bronzeDark') for i in range(n)]
def pier(v, x, w, d, wall, y0, stages, cap=.9):
    """A buttress from the ground to above the roof, stepping back as it goes up, with a square modern head."""
    y = y0
    for i, top in enumerate(stages):
        k = d * (1 - .27 * i); u = w * (1 - .1 * i); v.box((x - u / 2, y, wall - .2), (x + u / 2, top, wall + k), A); v.fn((x - u / 2, top - .02, wall - .2), (x + u / 2, top + .8, wall + k), lambda X_, Y_, Z_: Y_ - top < (wall + k - Z_) * 1.7, P); y = top
    v.box((x - w * .4, y, wall - .5), (x + w * .4, y + cap, wall + .3), A); v.box((x - w * .4 - .05, y + cap - .2, wall - .55), (x + w * .4 + .05, y + cap, wall + .35), P)

# ——— the wings ———
CT, ET = 17.8, 21.4                                                   # the tops of the columns, and of the beam they carry
w = s.vol((-W2 - .4, Y0, ZW - 1.4), (W2 + .4, ET + 1.4, ZW + 1.6), .06, light=.15); BY = [18.75, 21.4, 24.05]
for q in (-1, 1):
    a, b = sorted((q * (PW - .4), q * W2)); w.box((a, Y0, ZW - 1.4), (b, ET - .4, ZW), A); w.box((a, Y0, ZW), (b, FL, ZW + .54), P); w.box((a, FL - .12, ZW), (b, FL + .12, ZW + .66), P); w.box((a, CT + .3, ZW), (b, CT + .66, ZW + .5), P); w.box((a, ET - .84, ZW), (b, ET - .4, ZW + .72), P); w.box((a, ET - .4, ZW - 1.4), (b, ET + .6, ZW + .3), A); w.box((a, ET + .6, ZW - 1.4), (b, ET + .84, ZW + .42), P)
    for i, x in enumerate(BY): bay(w, q * x, .84, FL + 1.2, 13.4, ZW, floors=(9.2,), k=1.15, deep=.72, bars=1, glass='courtGlassDim' if (i + q) % 3 == 0 else 'courtGlass'); w.box((q * x - .6, 1.3, ZW), (q * x + .6, 3.4, ZW + .6), None); w.box((q * x - .6, 1.3, ZW), (q * x + .6, 3.4, ZW + .06), 'courtGlassDim'); [w.box((q * x + d - .03, 1.3, ZW + .24), (q * x + d + .03, 3.4, ZW + .3), 'bronzeDark') for d in (-.36, -.12, .12, .36)]
    for x in (17.4, 20.07, 22.73, 25.4):                               # half columns against the wall, in step with the great ones
        c0 = (q * x, ZW + .1); w.cyl(c0, .56, FL, CT - .2, A); [w.cyl((c0[0] + .56 * np.cos(d), c0[1] + .56 * np.sin(d)), .12, FL + .8, CT - .8, P) for d in np.radians((25, 65, 115, 155))]; w.box((c0[0] - .78, FL, ZW), (c0[0] + .78, FL + .66, ZW + .9), P); w.cyl(c0, .62, CT - .8, CT - .2, P, .84); w.box((c0[0] - .84, CT - .2, ZW), (c0[0] + .84, CT + .3, ZW + .96), P)
    sd = s.vol((min(q * W2, q * (W2 - .3)), Y0, ZW - 16), (max(q * W2, q * (W2 - .3)), ET + .6, ZW - 1.4), .1, light=.25); sd.fill(A)

# ——— the block behind the pediment ———
u = s.vol((-15.6, 19, ZB - 2.4), (15.6, 32.4, ZB + 1.3), .06, light=.15); u.box((-15.2, 19, ZB - 2.4), (15.2, 30.6, ZB), A); u.box((-15.4, 29.9, ZB - 2.4), (15.4, 30.6, ZB + .42), P)
for i, x in enumerate(np.arange(-5.5, 6) * 2.6): bay(u, x, .72, 23.0, 27.4, ZB, k=1.15, deep=.6, glass='courtGlassDim' if i in (1, 6, 10) else 'courtGlass')
for x in np.arange(-6, 7) * 2.6: pier(u, float(np.clip(x, -14.8, 14.8)), .78 if abs(x) > 15 else .5, .78, ZB, 19, (26.2, 30.6), .9 if abs(x) > 15 else .6)

# ——— the colonnade: eight great pillars, a beam with the name on it, and a dark pediment ———
c = s.vol((-PW - 1.0, FL, ZP), (PW + 1.0, 28.2, ZC + 1.5), .075, light=.15); PX = [(k - 3.5) * 4.36 for k in range(8)]
for x in PX:
    c.box((x - 1.32, FL, ZC - 1.32), (x + 1.32, FL + .42, ZC + 1.32), P); c.cyl((x, ZC), 1.26, FL + .42, FL + .72, P); c.cyl((x, ZC), 1.14, FL + .72, FL + .96, P, 1.02)
    for y0, y1, r in ((FL + .96, 10.0, 1.0), (10.0, CT - 1.2, .94)): c.fn((x - 1.1, y0, ZC - 1.1), (x + 1.1, y1, ZC + 1.1), lambda X_, Y_, Z_: np.hypot(X_ - x, Z_ - ZC) < r - .12 * np.clip(1.15 * np.abs(np.cos(np.arctan2(Z_ - ZC, X_ - x) * 8)) - .35, 0, 1) ** .7, 'hearsayPale')
    c.cyl((x, ZC), 1.02, CT - 1.2, CT - 1.02, P); c.cyl((x, ZC), .96, CT - 1.02, CT - .42, P, 1.3); c.box((x - 1.38, CT - .42, ZC - 1.38), (x + 1.38, CT, ZC + 1.38), P)
    for d in np.radians(np.arange(8) * 45 + 22.5): c.fn((x - 1.5, CT - 1.14, ZC - 1.5), (x + 1.5, CT - .42, ZC + 1.5), lambda X_, Y_, Z_: np.hypot(X_ - x - np.cos(d) * np.interp(Y_, [CT - 1.14, CT - .42], [.95, 1.22]), Z_ - ZC - np.sin(d) * np.interp(Y_, [CT - 1.14, CT - .42], [.95, 1.22])) < .15, A)
for q in (-1, 1): a, b = sorted((q * (PW - .3), q * (PW + .6))); c.box((a, FL, ZP), (b, CT, ZC - 3.4), A)
c.box((-PW - .3, CT, ZP), (PW + .3, ET - .5, ZC + 1.02), A); c.box((-PW - .4, CT + .54, ZC), (PW + .4, CT + .78, ZC + 1.14), P); c.box((-PW - .5, ET - .72, ZP), (PW + .5, ET - .48, ZC + 1.26), P); c.box((-PW - .7, ET - .48, ZP), (PW + .7, ET, ZC + 1.5), P)
PH, PB = 5.7, PW + .7; slope = lambda x: PH * (1 - np.abs(x) / PB)
c.fn((-PB, ET, ZP), (PB, 28.2, ZC + 1.5), lambda x, y, z: (y - ET < slope(x)) & ((z < ZC + .3) | (y - ET > slope(x) - .72)), P); c.fn((-PB, ET, ZC + .24), (PB, 28, ZC + .3), lambda x, y, z: y - ET < slope(x) - .72, A)
c.box((-PW, CT - .3, ZP), (PW, CT, ZC - 1.5), P)
fr = s.vol((-14.8, 18.7, ZC + 1.04), (14.8, 20.5, ZC + 1.13), .0605, light=.1); letter(fr, 'courthouse', 0, 19.05, ZC + 1.05, 'gilt', .0605)
# the crowd in the pediment: they lean towards the middle, listening
rl = s.vol((-14.2, ET, ZC + .28), (14.2, 27, ZC + 1.1), .06, light=.1, soft=.12); rq = np.random.default_rng(3)
for x in (-11.6, -10.2, -8.8, -7.4, -5.9, -4.4, -2.9, -1.4, 0, 1.4, 2.9, 4.4, 5.9, 7.4, 8.8, 10.2, 11.6):
    hh = (slope(x) - .9) * (.92 + .08 * rq.random()); le = -np.sign(x) * .16 * hh; hd = .15 + .035 * hh; br = .22 + .075 * hh; zz = ZC + .3
    rl.fn((x - 1.4, ET, zz - .02), (x + 1.4, ET + hh, ZC + 1.1), lambda X_, Y_, Z_: (np.hypot((X_ - x - le * ((Y_ - ET) / hh) ** 1.6) / np.interp((Y_ - ET) / hh, [0, .5, .72, .8, .82], [br * 1.05, br * .8, br, br * .5, .001]), (Z_ - zz) / .5) < 1) | (((X_ - x - le * .86) / hd) ** 2 + ((Y_ - ET - hh * .9) / (hd * 1.2)) ** 2 + ((Z_ - zz - .16) / .3) ** 2 < 1), P)

# ——— under the colonnade: the doors ———
b_ = s.vol((-PW, FL, ZP - .8), (PW, CT, ZP + .5), .075, light=.1); b_.box((-PW, FL, ZP - .8), (PW, CT, ZP), D); b_.box((-PW, FL, ZP), (PW, FL + .9, ZP + .12), P)
for x in (-13.08, -8.72, -4.36, 4.36, 8.72, 13.08): bay(b_, x, 1.2, FL + 1.5, 12.2, ZP, floors=(9.0,), k=1.1, deep=.54, bars=2)
DA, DS = 1.86, 12.6; b_.fn((-2.4, FL, ZP - .8), (2.4, 17.4, ZP + .24), lambda x, y, z: lancet(x, y, DA + .3, DS, 1.05), P); b_.fn((-2, FL, ZP - .6), (2, 17.4, ZP + .24), lambda x, y, z: lancet(x, y, DA, DS, 1.05), None); b_.fn((-2, 11.4, ZP - .66), (2, 17.4, ZP - .6), lambda x, y, z: lancet(x, y, DA, DS, 1.05), 'courtGlass')
for x in (-.93, 0, .93): b_.fn((x - .06, 11.4, ZP - .6), (x + .06, 17, ZP - .42), lambda X_, Y_, Z_: lancet(X_, Y_, DA, DS, 1.05), P)
b_.box((-DA, 10.8, ZP - .6), (DA, 11.7, ZP + .18), P); dr = s.vol((-DA, FL, ZP - .7), (DA, 10.8, ZP - .3), .03, light=.06); h = Face(dr, 'z', ZP - .54, 1); h.box(-DA, DA, FL, 10.8, -.12, 0, 'dark')
for q in (-1, 1):
    a0, a1 = sorted((q * .03, q * (DA - .03))); h.box(a0, a1, FL, 10.77, 0, .06, 'bronze')
    for r in range(6):
        for k in range(2): w_ = (a1 - a0 - .3) / 2; x0 = a0 + .09 + k * (w_ + .12); y0 = FL + .18 + r * .99; h.box(x0, x0 + w_, y0, y0 + .87, .06, .09, 'bronzeDark'); h.box(x0 + .06, x0 + w_ - .06, y0 + .06, y0 + .81, .06, .12, 'bronze')
    h.box(q * .18 - .03, q * .18 + .03, FL + .9, FL + 2.6, .15, .21, 'oldBrass')
lt = s.vol((-DA, 10.9, ZP + .18), (DA, 11.6, ZP + .21), .015, light=.06); letter(lt, 'audivimus', 0, 11.1, ZP + .183, 'oldBrass', .015)
for x in np.arange(-3, 4) * 4.36:                                      # a bronze lantern between each pair of pillars
    zl = ZC - 3.2; y = 12.4; s.smooth('smoothBronze', join([bar((x, y + 1.4, zl), (x, CT - .3, zl), .025, each=.6), lathe([(.42, y + 1.3), (.42, y + 1.4), (.16, y + 1.6), (0, y + 1.64)], 6, 20).move((x, 0, zl)), lathe([(0, y - .2), (.24, y - .12), (.42, y), (.42, y + .1)], 6, 20).move((x, 0, zl))] + [rod((x + .4 * np.cos(k), y + .05, zl + .4 * np.sin(k)), (x + .4 * np.cos(k), y + 1.33, zl + .4 * np.sin(k)), .022, seg=6) for k in np.arange(6) * np.pi / 3])); s.smooth('smoothGlow', lathe([(0, y + .1), (.28, y + .14), (.31, y + .6), (.28, y + 1.15), (0, y + 1.2)], 14, 60).move((x, 0, zl))); s.lamp('flood', 'point', (x, y + .65, zl), size=.34, lumens=16000, kelvin_=2600)

# ——— the tower: steps back twice, then goes straight up ———
T = 6.6; ZT = ZB - 3.0; t = s.vol((-10.6, 30, ZT - 14.6), (10.6, 65, ZT + 1.9), .12, light=.35); cz = ZT - T; TT = 53.0
t.box((-10.2, 30, ZT - 14.2), (10.2, 35.6, ZT + .96), D); t.box((-10.3, 35.2, ZT - 14.3), (10.3, 35.8, ZT + 1.1), P); t.box((-T, 30, cz - T), (T, TT, cz + T), D)
def four(fn, mat, lo, hi):
    """The same on the front and both sides of the tower. fn takes (along the wall, up, out from it)."""
    t.fn((lo[0], lo[1], cz + lo[2]), (hi[0], hi[1], cz + hi[2]), lambda x, y, z: fn(x, y, z - cz), mat)
    for q in (-1, 1): a, b = sorted((q * lo[2], q * hi[2])); t.fn((a, lo[1], cz + lo[0]), (b, hi[1], cz + hi[0]), lambda x, y, z: fn(z - cz, y, q * x), mat)
for x in (-3.6, 0, 3.6):
    four(lambda a, y, d: lancet(a - x, y, 1.1, 47.4, 1.2), None, (x - 1.3, 37.0, T - 1.0), (x + 1.3, 52, T + .1)); four(lambda a, y, d: lancet(a - x, y, 1.1, 47.4, 1.2), 'courtGlass' if x else 'courtGlassDim', (x - 1.3, 37.0, T - 1.12), (x + 1.3, 52, T - 1.0))
    for g in (-.37, .37): four(lambda a, y, d: (np.abs(a - x - g) < .08) & lancet(a - x, y, 1.1, 47.4, 1.2), P, (x + g - .2, 37.0, T - 1.0), (x + g + .2, 51, T - .7))
    for y in (39.6, 43.0): four(lambda a, y_, d: np.abs(a - x) < 1.1, 'bronzeDark', (x - 1.3, y, T - 1.0), (x + 1.3, y + .72, T - .72))
for x in (-5.4, -1.8, 1.8, 5.4): four(lambda a, y, d: np.abs(a - x) < (.36 if abs(x) < 2 else .5), D, (x - .7, 31, T), (x + .7, TT + (1.0 if abs(x) < 2 else 2.0), T + .6)); four(lambda a, y, d: np.abs(a - x) < (.36 if abs(x) < 2 else .5), P, (x - .7, TT + (.7 if abs(x) < 2 else 1.7), T - .1), (x + .7, TT + (1.0 if abs(x) < 2 else 2.0), T + .72))
for qx in (-1, 1):
    for qz in (-1, 1): e = (qx * T, cz + qz * T); t.box((e[0] - .9, 30, e[1] - .9), (e[0] + .9, TT - 2.4, e[1] + .9), D); t.box((e[0] - 1.02, TT - 2.7, e[1] - 1.02), (e[0] + 1.02, TT - 2.2, e[1] + 1.02), P); t.box((e[0] - .66, TT - 2.2, e[1] - .66), (e[0] + .66, TT + 2.6, e[1] + .66), D); t.box((e[0] - .78, TT + 2.3, e[1] - .78), (e[0] + .78, TT + 2.76, e[1] + .78), P)
t.box((-T - .24, TT - .5, cz - T - .24), (T + .24, TT + .1, cz + T + .24), P)
t.box((-3.5, TT, cz - 3.5), (3.5, TT + 6.4, cz + 3.5), 'courtGlass')                                                                      # the lantern: tall fins round a lit room, and a mast
for x in np.linspace(-4.1, 4.1, 7): four(lambda a, y, d: np.abs(a - x) < .26, D, (x - .4, TT, 3.5), (x + .4, TT + 7.9 - abs(x) * .22, 4.4))
t.box((-4.0, TT + 6.4, cz - 4.0), (4.0, TT + 7.0, cz + 4.0), P); t.box((-2.6, TT + 7.0, cz - 2.6), (2.6, TT + 8.6, cz + 2.6), D); t.box((-2.76, TT + 8.4, cz - 2.76), (2.76, TT + 8.8, cz + 2.76), P); s.smooth('smoothBronze', join([bar((0, TT + 8.8, cz), (0, TT + 11.2, cz), .14, .1, each=.6), bar((0, TT + 11.2, cz), (0, TT + 14.6, cz), .08, .03, each=.6)]))

# ——— the steps, and its own grounds ———
fc = s.vol((-SX - 1.6, 0, ZA), (SX + 1.6, Y0, ZS), .05, light=.2); fc.fill('paving')
st = s.vol((-SX - 1.6, Y0, ZC - 1.6), (SX + 1.6, FL, ZA), .05, light=.14)
for i in range(10): st.box((-SX, Y0, ZC - 1.6), (SX, Y0 + (i + 1) * .15 - .05, ZA - i * .35 - .05), 'stepRiser'); st.box((-SX, Y0 + (i + 1) * .15 - .05, ZC - 1.6), (SX, Y0 + (i + 1) * .15, ZA - i * .35), 'stepStone')
for i in range(20): st.box((-SX, Y0, ZC - 1.6), (SX, L1 + (i + 1) * .15 - .05, Z2 - i * .35 - .05), 'stepRiser'); st.box((-SX, L1 + (i + 1) * .15 - .05, ZC - 1.6), (SX, L1 + (i + 1) * .15, Z2 - i * .35), 'stepStone')
st.box((-SX, L1 - .05, Z2), (SX, L1, ZA - 3.2), 'paving'); po = s.vol((-PW, FL - .1, ZP), (PW, FL + .02, ZC + 1.5), .05, light=.14); po.fill('paving')
for q in (-1, 1):
    a, b = sorted((q * SX, q * (SX + 1.5))); st.box((a, Y0, ZC - 1.6), (b, FL, Z2 - 2.0), A); st.box((a, Y0, Z2 - 2.0), (b, 2.9, ZA), A)
    for lo, hi in (((a - .1, 2.9, Z2 - 2.1), (b + .1, 3.1, ZA + .1)), ((a - .1, FL, ZC + 1.5), (b + .1, FL + .2, Z2 - 1.9))): ck = s.vol(lo, hi, .05, light=.1); ck.fill(P)
    for z, y in ((ZA - 1.5, 3.1), (Z2 - 3.4, FL + .2)):                # great lamps on the walls: a bronze post, four lights round one
        o = (q * (SX + .75), y, z); H_ = 1.35; post = lathe([(0, 0), (.3, 0), (.3, .12), (.2, .22), (.13, .5), (.1, 1.6), (.09, 3.0), (.15, 3.1), (.15, 3.2), (0, 3.2)], 24, 35).move(o, scale=H_); arms = []; globes = []
        for k in range(4): d = np.radians(45 + 90 * k); e = (o[0] + .74 * np.cos(d), o[1] + 4.18, o[2] + .74 * np.sin(d)); arms.append(pipe([(o[0], o[1] + 3.65, o[2]), (o[0] + .47 * np.cos(d), o[1] + 3.71, o[2] + .47 * np.sin(d)), e], .045, 8)); globes.append(e)
        globes.append((o[0], o[1] + 4.6, o[2])); s.smooth('smoothBronze', join([post] + arms)); s.smooth('smoothGlow', join([lathe([(0, -.23), (.16, -.16), (.23, 0), (.16, .16), (0, .23)], 18, 80).move((x, y_ + .22, z_)) for x, y_, z_ in globes])); s.lamp('lamps', 'point', (o[0], o[1] + 4.5, o[2]), size=.45, lumens=1500 * 12.57, kelvin_=2700); s.beacon((o[0], o[1] + 4.5, o[2]), 1500, 2700)
    g0, g1 = sorted((q * (SX + 1.6), q * 33)); gr = s.vol((g0, 0, ZW - 14), (g1, .1, ZS - .02), .08, light=.3); gr.fill('grass'); pa, pb = sorted((q * 27.6, q * 30.0)); gr.box((pa, .02, ZW - 14), (pb, .1, ZS - .02), 'gravel')
    lawn(s, (g0 + .2, ZS - 9), (g1 - .2, ZS - .6), .1, per=9, tall=.12, seed=5 + q, where=lambda x, z: (np.abs(x) < 27.4) | (np.abs(x) > 30.2))
    hedge(s, (q * 22.2, .1, ZS - .7), 0, 9.6, .7, .7, 4, b=.05); hedge(s, (q * 21.4, .1, ZW + 2.2), 0, 8.2, 1.5, 1.3, 6, b=.06); tree(s, (q * 24.6, .1, ZS - 6.4), 8.4, 2.8, seed=17 + q, b=.15, tb=.05); tree(s, (q * 31.6, .1, ZS - 5.2), 9.8, 3.2, seed=27 + q, b=.15, tb=.05)
for x in (-7.8, 7.8): s.smooth('smoothBronze', join([bar((x, Y0 + .9, ZA - .1), (x, L1 + .9, Z1 + .3), .03, each=.3), bar((x, L1 + .9, Z2 - .1), (x, FL + .9, Z2 - 6.5), .03, each=.3)] + [rod((x, y, z), (x, y + .88, z), .024, seg=8) for y, z in ((Y0 + .15, ZA - .1), (.9, ZA - 1.7), (L1, Z1 + .3), (L1 + .15, Z2 - .1), (2.7, Z2 - 2.2), (3.7, Z2 - 4.4), (FL, Z2 - 6.5))]))

# ——— Justice, listening: she stands on the landing, and the steps go round her ———
K = 1.75; ZJ = (Z1 + Z2) / 2 - .1; PT = L1 + 2.9; pl = s.vol((-1.6, L1, ZJ - 1.5), (1.6, PT, ZJ + 1.5), .03, light=.06); pl.box((-1.59, L1, ZJ - 1.5), (1.59, L1 + .42, ZJ + 1.5), P); pl.box((-1.38, L1 + .42, ZJ - 1.29), (1.38, PT - .18, ZJ + 1.29), A); pl.box((-1.5, PT - .18, ZJ - 1.41), (1.5, PT, ZJ + 1.41), P)
J = s.vol((-1.25 * K, 0, -.75 * K), (1.25 * K, 3.45 * K, .8 * K), .045, at=(0, PT, ZJ), light=.09, soft=.1); Q0, Q1 = (-1.25 * K, 0, -.75 * K), (1.25 * K, 3.45 * K, .8 * K); m = 'statue'; put = lambda fn: J.fn(Q0, Q1, lambda x, y, z: fn(x / K, y / K, z / K), m)
def cap_(a, b, r0, r1):
    a, b = np.array(a, float), np.array(b, float); d = b - a; l2 = d @ d
    def fn(x, y, z): k = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l2, 0, 1); return np.sqrt((x - a[0] - d[0] * k) ** 2 + (y - a[1] - d[1] * k) ** 2 + (z - a[2] - d[2] * k) ** 2) < r0 + (r1 - r0) * k
    return fn
def robe(x, y, z):
    h = [0, .5, 1.2, 1.75, 2.1, 2.45, 2.62, 2.7]; wx = np.interp(y, h, [.66, .56, .42, .34, .38, .44, .3, .12]); wz = np.interp(y, h, [.5, .42, .33, .26, .29, .26, .2, .11]); a = np.arctan2(z / wz, x / wx); fold = np.interp(y, [0, 1.5, 1.8, 2.5], [.085, .05, .02, .012]) * (np.sin(a * 9 + 1.3 * np.sin(y * 1.1)) + .5 * np.sin(a * 17 + y)); sash = .04 * np.exp(-((y - 1.75) / .05) ** 2); return np.hypot(x / wx, z / wz) < 1 + fold + sash
put(robe); put(lambda x, y, z: (np.hypot(x + .02, z) < np.interp(y, [2.55, 2.95], [.11, .1])) & (y > 2.55) & (y < 2.95))
hx, hy, hz = -.05, 3.0, .05; put(lambda x, y, z: ((x - hx) / .15) ** 2 + ((y - hy) / .2) ** 2 + ((z - hz) / .175) ** 2 < 1); put(lambda x, y, z: (((x - hx - .01) / .168) ** 2 + ((y - hy - .04) / .195) ** 2 + ((z - hz + .05) / .19) ** 2 < 1) & ((z < hz + .04) | (y > hy + .12 + .3 * np.abs(x - hx)))); put(lambda x, y, z: ((x - hx) / .1) ** 2 + ((y - hy - .02) / .1) ** 2 + ((z - hz + .25) / .1) ** 2 < 1)
put(lambda x, y, z: (np.abs(x - hx) < .025) & (np.abs(y - hy + .01) < .05) & (z > hz + .1) & (z < hz + .2))
for a, b, r0, r1 in (((-.36, 2.42, 0), (-.82, 2.1, .16), .13, .105), ((-.82, 2.1, .16), (-.42, 2.86, .1), .1, .06), ((.36, 2.42, 0), (.62, 1.95, .12), .125, .1), ((.62, 1.95, .12), (.74, 1.62, .42), .1, .06)): put(cap_(a, b, r0, r1))
put(lambda x, y, z: (np.hypot((x + .33) / .12, (y - 3.02) / .2) < 1) & (np.abs(z - .02 - 1.6 * (x + .4) ** 2 - .35 * (x + .4)) < .032) & (x < -.2))                                         # the hand, cupped behind her ear
put(lambda x, y, z: (np.hypot((x + .74) / .15, (z - .12) / .1) < 1) & (y > 1.45 + .5 * (x + .85)) & (y < 2.2)); put(lambda x, y, z: (np.hypot((x - .62) / .12, (z - .1) / .1) < 1) & (y > 1.35) & (y < 1.95))
G = lambda x, y, z: (x * K, PT + y * K, ZJ + z * K); s.smooth('smoothBrass', join([rod(G(.34, 1.5, .5), G(1.14, 1.62, .5), .03, seg=8), rod(G(.74, 1.56, .48), G(.74, 1.75, .44), .018, seg=8)] + [rod(G(x, y, .5), G(x + d, y - .62, .5), .008, seg=5) for x, y in ((.36, 1.5), (1.12, 1.62)) for d in (-.12, .12)] + [lathe([(0, 0), (.14, .02), (.21, .07), (.2, .08), (.125, .03), (0, .012)], 24, 60).move(G(x, y - .67, .5)) for x, y in ((.36, 1.5), (1.12, 1.62))]))

# ——— the neighbours ———
def flank(x, z0, z1, h, mat, at_=1):
    """A blank side wall, seen past the courthouse."""
    a, b = sorted((x, x - at_ * .5)); w = s.vol((a, Y0, z0), (b, h, z1), .05, light=.2); w.fill(mat); return w
NZ = ZS - 9.0; NL = facade(s, (-41.4, Y0, NZ), 0, w=16.4, storeys=5, storey=3.5, bays=7, wall='brickDark', ground='shop', name='paintedBlack', lit=.42, seed=21, b=.04, window=(1.15, 1.9), depth=1.2, roof=None)
flank(-33.2, NZ - 14, NZ, 17.9, 'brickDark'); gh = s.vol((-33.2, 6, NZ - 13.6), (-33.16, 16, NZ - .6), .04, light=.2)
def side_words(vol, name, zc, y, b, mat, x):
    m_ = words(name); h_, w_ = m_.shape; z0 = zc + w_ * b / 2; vol.fn((x, y, zc - w_ * b / 2), (x + b, y + h_ * b, z0), lambda X_, Y_, Z_: m_[np.clip(((Y_ - y) / b).astype(int), 0, h_ - 1), np.clip(((z0 - Z_) / b).astype(int), 0, w_ - 1)], mat)
side_words(gh, 'ghost1', NZ - 7, 12.6, .024, 'ghostPaint', -33.2); side_words(gh, 'ghost2', NZ - 7, 10.6, .042, 'ghostPaint', -33.2)
awning(s, NL, -7.9, -2.2, y=2.85, out=1.3, mat='awningBlack')
# the other side: a bank from 1962, all fins and glass
BW, BH, BX = 19.0, 23.1, 42.7; bk = s.vol((BX - BW / 2, Y0, NZ - 1.4), (BX + BW / 2, BH, NZ + .5), .05, light=.2); q_ = Face(bk, 'z', NZ, 1); q_.box(BX - BW / 2, BX + BW / 2, Y0, BH, -1.4, -.5, 'enamelBlack'); rb = np.random.default_rng(5)
FB = 3.3; G0 = 5.2; nf = int((BH - G0 - 1.0) / FB); nb = 12; cw = (BW - .6) / nb
for i in range(nf):
    y = G0 + i * FB; q_.box(BX - BW / 2, BX + BW / 2, y, y + .75, -.5, -.05, 'bankStone'); run = rb.random() < .3
    for j in range(nb):
        x = BX - BW / 2 + .3 + j * cw; on = rb.random() < (.75 if run else .22); q_.box(x + .08, x + cw - .08, y + .75, y + FB, -.5, -.42, ('litWindowCool' if rb.random() < .6 else 'litWindow') if on else 'courtGlass' if rb.random() < .2 else 'enamelBlack')
        if rb.random() < .3: q_.box(x + .08, x + cw - .08, y + FB - rb.uniform(.4, 1.6), y + FB, -.42, -.38, 'linen')
for j in range(nb + 1): x = BX - BW / 2 + .3 + j * cw; q_.box(x - .09, x + .09, G0 - .4, BH - .5, -.5, .4, 'bankStone')
q_.box(BX - BW / 2, BX + BW / 2, BH - 1.0, BH, -.5, .45, 'bankStone'); q_.box(BX - BW / 2, BX + BW / 2, G0 - .7, G0, -.5, .5, 'bankStone')
for j in range(0, nb + 1, 3): x = BX - BW / 2 + .3 + j * cw; q_.box(x - .3, x + .3, Y0, G0 - .7, -.3, .3, 'greenMarble')
q_.box(BX - BW / 2 + .4, BX + BW / 2 - .3, Y0, G0 - .7, -1.35, -.5, None); q_.box(BX - BW / 2 + .4, BX + BW / 2 - .3, Y0, G0 - .7, -1.35, -1.3, 'plasterWarm'); q_.box(BX - BW / 2 + .3, BX + BW / 2 - .3, G0 - .8, G0 - .7, -1.25, -1.15, 'strip'); q_.box(BX - BW / 2 + .3, BX + BW / 2 - .3, G0 - .75, G0 - .7, -1.15, -.5, 'plasterWarm')
for j in range(nb + 1): x = BX - BW / 2 + .3 + j * cw; q_.box(x - .025, x + .025, Y0, G0 - .7, -.55, -.5, 'bronzeDark')
q_.box(BX - 1.4, BX + 1.4, Y0, 2.7, -.6, -.45, 'bronzeDark'); [q_.box(BX + a, BX + a + 1.2, Y0 + .1, 2.6, -.6, -.45, None) for a in (-1.3, .1)]
s.lamp('shops', 'area', (BX, G0 - .9, NZ - .95), (0, -1, 0), (BW - 1, .5), 14000, 3200); s.glazing(BW - .6, G0 - .9, (BX, (Y0 + G0 - .7) / 2, NZ - .5), 0)
bl = s.vol((BX - 3.2, 4.65, NZ + .5), (BX + 3.2, 5.2, NZ + .55), .025, light=.1); letter(bl, 'savings', BX, 4.75, NZ + .5, 'oldBrass', .025); fk = flank(BX - BW / 2 + .3, NZ - 14, NZ - .1, BH - .1, 'bankStone')
for i in range(nf):
    for j in range(9): y = G0 + i * FB; z = NZ - 1.6 - j * 1.4; fk.box((BX - BW / 2 - .2, y + .9, z - .9), (BX - BW / 2 + .15, y + FB - .15, z), 0); fk.box((BX - BW / 2 + .1, y + .9, z - .9), (BX - BW / 2 + .15, y + FB - .15, z), ('litWindowCool' if rb.random() < .5 else 'litWindow') if rb.random() < .22 else 'enamelBlack')

# ——— what stands on the pavements ———
TR = [(-36.5, ZS + 2.7, 9.4, 3.2, 3), (36.5, ZS + 2.7, 9.0, 3.1, 12)]
for x, z, h_, sp, sd in TR: tree(s, (x, Y0, z), h_, sp, seed=sd, b=.14, tb=.05); gr = s.vol((x - .7, Y0 - .1, z - .7), (x + .7, Y0 + .02, z + .7), .04, light=.15); gr.fill('blackSteel'); gr.box((x - .62, Y0, z - .62), (x + .62, Y0 + .02, z + .62), 0); gr.box((x - .62, Y0 - .06, z - .62), (x + .62, Y0, z + .62), 'earth')
for x in (-33.8, -20.5, 20.5, 33.8): street_lamp(s, (x, Y0, ZS + 3.4), 0, h=5.4, cd=900)
for x in (-21, -7.4, 10.4, 24): street_lamp(s, (x, Y0, RW / 2 + .6), 180, h=5.4, cd=900)
[bollard(s, (x, Y0, ZS + 3.5), 1.0) for x in np.arange(-15, 15.1, 2.5)]; bin_(s, (17.6, Y0, ZS + 3.2)); hydrant(s, (-18.2, Y0, ZS + 3.4)); park_bench(s, (-25.2, Y0, ZS + .5), 0); park_bench(s, (24.6, Y0, ZS + .5), 0); post_box(s, (-31.2, Y0, ZS + 3.3), mat='enamelBlack')
# ——— the square on this side ———
ZQ = RW / 2 + WALK; [ground(s, (min(q * 33, q * X), NZ - 14), (max(q * 33, q * X), ZS), 'paving', y=Y0, b=.08) for q in (-1, 1)]; ground(s, (-X, ZQ), (-3.2, ZQ + 14), 'grass', y=.1, b=.05); ground(s, (3.6, ZQ), (X, ZQ + 14), 'grass', y=.1, b=.05); pth = s.vol((-3.2, .0, ZQ - .02), (3.6, .11, ZQ + 13.99), .025, light=.2); pth.fill('paving')
lawn(s, (-13, ZQ + .5), (13, ZQ + 7), .1, per=26, tall=.1, where=lambda x, z: (x < -3.4) | (x > 3.8)); [hedge(s, (x, .1, ZQ + .6), 0, w_, .8, .6, sd, b=.04) for x, w_, sd in ((-9.4, 11.4, 2), (10.0, 11.6, 5), (-21.6, 12, 7), (22.2, 12, 9))]
tree(s, (-8.4, .1, ZQ + 1.9), 9.4, 3.2, seed=21, b=.11, tb=.035); tree(s, (12.4, .1, ZQ + 2.4), 9.0, 3.0, seed=31, b=.12, tb=.035); park_bench(s, (6.4, .1, ZQ + 2.2), 180); leaf_litter(s, (-13, ZQ + .6), (-4, ZQ + 6), .1, 160)

# ——— the building at night ———
s.group('flood', 'dusk', lampcol(3000))
for q in (-1, 1):
    for x in (17.4, 20.07, 22.73, 25.4): s.lamp('flood', 'spot', (q * x, .3, ZW + 1.25), (0, 1, -.07), .2, 11000, 3000, angle=32, blend=.9)
    for x in (4.3, 9.1, 13.9): s.lamp('flood', 'spot', (q * x, ET + .5, ZB + 1.9), (0, 1, -.1), .2, 9000, 3000, angle=44, blend=.9)
    for x in (5.4, 1.8): s.lamp('flood', 'spot', (q * x, 36.1, ZT + 1.6), (0, 1, -.05), .25, 26000, 3200, angle=28, blend=.9)
    s.lamp('flood', 'spot', (q * 4.4, L1 + .1, ZJ + 2.4), (-q * .75, 1.35, -.4), .15, 12000, 3400, angle=42, blend=.8)
for x in PX: s.lamp('flood', 'spot', (x, FL + .1, ZC + 1.9), (0, 1, -.075), .15, 6500, 2900, angle=36, blend=.9)
s.lamp('flood', 'area', (0, ET + .1, ZC + 1.35), (0, 1, -.55), (26, .1), 16000, 3000)

s.extra['ground'] = [[60, .11], [ZQ, .11], [ZQ - .01, Y0], [RW / 2, Y0], [RW / 2 - .01, 0], [-RW / 2, 0], [-RW / 2 - .01, Y0], [ZA, Y0], [Z1, L1], [Z2, L1], [Z2 - 6.65, FL], [ZP, FL], [-60, FL]]   # how high the floor is as you walk from the square to the doors: [z, y]
s.shot('front', (1.2, 1.62, 19.4), turn=(1.2, 16.5), fov=60, wide=86); s.shot('road', (2.4, 1.8, 4.0), turn=(3, 17), fov=60, wide=86); s.shot('steps', (5.2, 3.0, Z1 + 1.0), turn=(6, 17), fov=58, wide=84); s.shot('doors', (0, FL + 1.6, ZC + 1.9), turn=(0, 14), fov=54, wide=80); s.shot('along', (24, 1.7, 7.5), (-9, 9.5, -26), fov=52, wide=80); s.shot('justice', (5.2, 3.0, ZJ + 7.6), (0, PT + 3.2, ZJ), fov=48, wide=66); s.shot('tower', (16, 14, 10), (0, 36, cz), fov=50, wide=72)
s.look(eye=(0, 2.0, 1), box=((-X, 0, ZP), (X, 26, ZQ + 14))); s.grid((-32, .5, -14), (32, 5.0, 18), (4.0, 1.5, 2.46)); s.finish()
