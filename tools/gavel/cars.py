"""Gavel: the traffic. Five cars of no particular make and one wheel, all in one file, each its own part. src/voxel/traffic.ts paints them, drives them and switches their lamps on.
Metres, y up. Every car faces +z, with its wheels on y 0 and its middle at its own origin.

    python tools/gavel/cars.py check | draft | final      then /voxel.html?place=street&traffic=1"""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
s = Scene('cars', kind='prop', out=os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/gavel')); B = .03; R, TW = .34, .23       # the block; a wheel's radius and width
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
cars = {}

def body(name, i, L, W, top, belt, screens, sides, axles, waist=.1, lean=.42, nose=.2, tail=.14, sill=.2, base='carPaint', bars=(), clad=.34, roof=None, arch=.05):
    """top: the outline seen from the side, (z, y) from the nose back. belt: where the glass begins. screens: where the windscreen and the back window are, as (z, z). sides: the side windows, as four (z, y) corners.
    waist: how far the glass stands in from the doors. lean: how much the sides lean in above them. nose, tail: how far the ends draw in, seen from above. bars: door gaps, by z."""
    at = (i * 7.0, 0, 0); H = max(y for _, y in top) + .08; lo, hi = (-W / 2 - .1, 0, -L / 2 - .07), (W / 2 + .1, H + .25, L / 2 + .07); v = s.vol(lo, hi, B, at=at, part=name, light=.12, soft=.11, bottom=False); Z, Y = np.array(sorted(top)).T
    y_at = lambda z: np.interp(z, Z, Y)
    def half(y, z):
        ends = nose * np.clip((z - (L / 2 - .75)) / .75, 0, 1) ** 2.2 + tail * np.clip((-z - (L / 2 - .6)) / .6, 0, 1) ** 2.2
        return W / 2 - ends - .05 * smooth(.62, .3, y) - .025 * smooth(.62, belt, y) - np.where(y > belt, waist * smooth(belt - .001, belt + .07, y) + lean * np.maximum(0, y - belt - .03) * (.7 + .5 * np.maximum(0, y - belt)), 0)
    solid = lambda x, y, z: (np.abs(x) < half(y, z)) & (y > sill + .1 * smooth(L / 2 - .55, L / 2, np.abs(z))) & (y < y_at(z) - .07 * np.clip(np.abs(x) / (W / 2), 0, 1) ** 3 - .015 * (x / .7) ** 2) & (np.abs(z) < L / 2 - .07 * np.abs(x / (W / 2)) ** 2.5)
    v.fn(lo, hi, solid, base); on = base
    v.fn(lo, hi, lambda x, y, z: y < clad, 'carTrim', only=on)
    # Glass: the screens first, then the side windows, each a flat run of dark blocks between painted pillars
    for a, b in screens: v.fn((lo[0], belt, a), (hi[0], H, b), lambda x, y, z: (np.abs(x) < half(y, z) - .075) & (y > belt + .035) & (y_at(z) - y < .16) & (y < H - .1), 'carGlass', only=on)
    for q in sides:
        q = np.array(q, float)
        def inside(x, y, z, q=q):
            ok = np.abs(x) > half(y, z) - .09
            for (z0, y0), (z1, y1) in zip(q, np.roll(q, -1, 0)): ok = ok & ((z1 - z0) * (y - y0) - (y1 - y0) * (z - z0) >= 0)
            return ok
        v.fn(lo, hi, inside, 'carGlass', only=on)
    for z in bars: v.fn((lo[0], sill + .12, z - B), (hi[0], belt + .02, z + B), lambda x, y, zz: (np.abs(x) > half(y, zz) - .06) & (np.abs(zz - z) < B / 2 + .001), 'carGap', only=on)
    for z in axles:      # wheel arches: a black hollow with a dark lip
        v.fn((lo[0], 0, z - R - .2), (hi[0], R * 2 + .25, z + R + .2), lambda x, y, zz: (np.hypot(y - R, zz - z) < R + arch + .045) & (np.abs(x) > W / 2 - .34), 'carTrim', only=on)
        v.fn((lo[0], 0, z - R - .2), (hi[0], R * 2 + .25, z + R + .2), lambda x, y, zz: (np.hypot(y - R, zz - z) < R + arch) & (np.abs(x) > W / 2 - .34), None); v.fn((lo[0], sill, z - R - .1), (hi[0], R * 2 + .1, z + R + .1), lambda x, y, zz: (np.hypot(y - R, zz - z) < R + arch) & (np.abs(x) > W / 2 - .4) & (np.abs(x) < W / 2 - .3), 'carGap')
    def skin(a, b, mat, deep=.09, only=None):   # a panel laid into whatever surface is there, between two corners given as (|x| from, y) and (|x| to, y); z says which end
        (x0, y0), (x1, y1), end = a, b, deep
        v.fn((lo[0], y0, lo[2] if end < 0 else 0), (hi[0], y1, 0 if end < 0 else hi[2]), lambda x, y, z: (np.abs(x) >= x0) & (np.abs(x) < x1) & (np.abs(z) > L / 2 - .07 * np.abs(x / (W / 2)) ** 2.5 - abs(end)), mat, only=only or on)
    handles = lambda zs, y=None: [v.fn((lo[0], (y or belt) - .12, z - .09), (hi[0], (y or belt) - .06, z + .09), lambda x, yy, zz: (np.abs(x) < half(yy, zz) + .03) & (np.abs(x) > half(yy, zz) - .03), 'steel') for z in zs]
    mirrors = lambda z: [v.box((min(q * (W / 2 - .1), q * (W / 2 + .08)), belt + .03, z - .06), (max(q * (W / 2 - .1), q * (W / 2 + .08)), belt + .16, z + .06), base) for q in (-1, 1)]
    cars[name] = dict(long=L, wide=W, tall=round(H - .08, 3), axles=list(axles), track=W / 2 - TW / 2 - .02, belt=belt)
    return v, skin, handles, mirrors, half, y_at
def lamps(name, head, tail): cars[name].update(head=list(head), tail=list(tail))     # (x, y, z) of the one on the +x side

# ——— the saloon: long bonnet, one clean curve over the roof ———
v, skin, handles, mirrors, half, y_at = body('saloon', 0, 4.72, 1.86, [(2.36, .60), (2.28, .74), (1.9, .86), (1.05, .98), (.98, 1.0), (.12, 1.40), (-.35, 1.44), (-.95, 1.39), (-1.72, 1.06), (-2.2, 1.02), (-2.36, .92)], .95,
    [(.16, 1.02), (-1.72, -1.0)], [((.72, .985), (.08, 1.34), (-.42, 1.38), (-.42, .985)), ((-.5, .985), (-.5, 1.38), (-.95, 1.33), (-1.42, .985))], (1.42, -1.38), bars=(.86, -.44, -1.3))
skin((.36, .66), (.88, .74), 'headLamp', .16); skin((0, .40), (.62, .54), 'carGap', .1); skin((.0, .84), (.9, .90), 'tailLamp', -.12); skin((0, .44), (.26, .56), 'plasticWhite', -.08); handles((-.28, -1.12)); mirrors(.72); lamps('saloon', (.62, .70, 2.3), (.66, .87, -2.32))

# ——— the estate: the same family, with the roof carried right to the back ———
v, skin, handles, mirrors, half, y_at = body('estate', 1, 4.8, 1.86, [(2.4, .64), (2.32, .78), (1.9, .90), (1.12, 1.02), (1.05, 1.04), (.3, 1.45), (-.2, 1.5), (-1.6, 1.48), (-1.95, 1.42), (-2.26, 1.05), (-2.4, 1.0), (-2.4, .9)], .99,
    [(.34, 1.08), (-2.26, -1.98)], [((.82, 1.025), (.24, 1.40), (-.34, 1.44), (-.34, 1.025)), ((-.42, 1.025), (-.42, 1.44), (-1.2, 1.44), (-1.2, 1.025)), ((-1.28, 1.025), (-1.28, 1.44), (-1.72, 1.40), (-1.9, 1.025))], (1.46, -1.42), lean=.34, bars=(.96, -.38, -1.24))
skin((.4, .70), (.88, .78), 'headLamp', .16); skin((0, .44), (.7, .60), 'carGap', .1); skin((.52, .84), (.9, .97), 'tailLamp', -.12); skin((0, .5), (.26, .62), 'plasticWhite', -.08); handles((-.2, -1.06)); mirrors(.84)
[v.box((q * .56 - .02, 1.47, -1.6), (q * .56 + .02, 1.55, -.05), 'steel') for q in (-1, 1)]; lamps('estate', (.66, .74, 2.34), (.7, .9, -2.36))

# ——— the van: a plain tall box that has work to do ———
v, skin, handles, mirrors, half, y_at = body('van', 2, 5.1, 1.96, [(2.55, .72), (2.48, .92), (2.05, 1.08), (1.98, 1.12), (1.2, 1.9), (.95, 2.0), (-2.2, 2.04), (-2.5, 1.96), (-2.55, 1.8)], 1.12,
    [(1.26, 2.02)], [((1.62, 1.16), (1.1, 1.72), (.62, 1.72), (.62, 1.16))], (1.7, -1.55), waist=.04, lean=.1, nose=.16, tail=.05, bars=(1.72, .56, -.9), sill=.24, clad=.42)
skin((.5, .80), (.9, .92), 'headLamp', .18); skin((0, .5), (.74, .72), 'carGap', .1); skin((.84, .8), (.98, 1.3), 'tailLamp', -.1); skin((0, .52), (.26, .64), 'plasticWhite', -.08); handles((.74,), 1.12); mirrors(1.5); skin((0, .5), (.02, 1.9), 'carGap', -.05)
v.fn((-1.1, .62, -2.3), (1.1, .68, 1.5), lambda x, y, z: np.abs(x) > half(y, z) - .02, 'carTrim', only='carPaint'); lamps('van', (.72, .86, 2.48), (.9, 1.05, -2.5))

# ——— the taxi: upright, roomy, a sign on its roof ———
v, skin, handles, mirrors, half, y_at = body('taxi', 3, 4.5, 1.84, [(2.25, .72), (2.18, .88), (1.8, .98), (1.22, 1.06), (1.16, 1.08), (.62, 1.62), (.3, 1.7), (-1.5, 1.7), (-1.8, 1.62), (-2.12, 1.1), (-2.25, 1.04), (-2.25, .9)], 1.04,
    [(.66, 1.18), (-2.12, -1.84)], [((.98, 1.08), (.56, 1.56), (.04, 1.6), (.04, 1.08)), ((-.04, 1.08), (-.04, 1.6), (-1.0, 1.6), (-1.0, 1.08)), ((-1.08, 1.08), (-1.08, 1.6), (-1.54, 1.56), (-1.76, 1.08))], (1.4, -1.36), waist=.07, lean=.2, bars=(1.06, 0, -1.04))
skin((.52, .76), (.82, .90), 'headLamp', .16); skin((0, .5), (.42, .84), 'carGap', .08); skin((.7, .82), (.9, 1.0), 'tailLamp', -.12); skin((0, .5), (.26, .62), 'plasticWhite', -.08); handles((.16, -.9)); mirrors(1.0)
c = .105; v.fn((-1, .74, -1.7), (1, .74 + 2 * c, 1.8), lambda x, y, z: (np.abs(x) > half(y, z) - .05) & ((np.floor(z / c) + np.floor((y - .74) / c)) % 2 == 0), 'carGap', only='carPaint')      # a chequered band
rounded(v, (-.34, 1.68, -.18), (.34, 1.90, .06), .04, 'headLamp'); lamps('taxi', (.67, .83, 2.2), (.78, .91, -2.2))

# ——— the official car: very long, very black, and in no hurry ———
v, skin, handles, mirrors, half, y_at = body('official', 4, 5.7, 1.94, [(2.85, .78), (2.8, .92), (2.5, .98), (1.5, 1.05), (1.42, 1.07), (.78, 1.46), (.3, 1.52), (-1.35, 1.51), (-1.62, 1.46), (-2.05, 1.09), (-2.72, 1.05), (-2.85, .92)], 1.02,
    [(.82, 1.44), (-2.05, -1.64)], [((1.2, 1.055), (.72, 1.42), (.2, 1.45), (.2, 1.055)), ((.1, 1.055), (.1, 1.45), (-.72, 1.45), (-.72, 1.055)), ((-.82, 1.055), (-.82, 1.45), (-1.3, 1.42), (-1.6, 1.055))], (1.92, -1.78), waist=.08, lean=.3, nose=.12, tail=.1, bars=(1.32, .15, -.77, -1.55), clad=.3)
skin((.0, .42), (.46, .90), 'carGap', .08); [v.fn((x - .02, .44, 2.7), (x + .02, .88, 2.92), lambda X, Y, Z: Z < 2.85 + .02, 'steel') for x in np.arange(-.4, .41, .1)]; skin((.56, .70), (.86, .86), 'headLamp', .14); skin((.6, .66), (.92, .94), 'tailLamp', -.12); skin((0, .5), (.26, .62), 'plasticWhite', -.08); handles((.32, -.6)); mirrors(1.18)
v.fn((-1.1, .985, -2.8), (1.1, 1.02, 2.6), lambda x, y, z: np.abs(x) > half(y, z) - .03, 'steel', only='carPaint'); lamps('official', (.71, .78, 2.76), (.76, .8, -2.78))
for q in (-1, 1): s.smooth('smoothSteel', rod((28 + q * .78, .98, 2.45), (28 + q * .78, 1.36, 2.45), .008, seg=5), part='official')

# ——— one wheel, on its side along x, its outer face towards +x ———
X = lambda m: Mesh(np.stack([m.p[:, 1], m.p[:, 0], m.p[:, 2]], 1), np.stack([m.n[:, 1], m.n[:, 0], m.n[:, 2]], 1), m.i); at = (36, 1.0, 0); h = TW / 2
s.vol((-.035, -.035, -.035), (.035, .035, .035), B, at=at, part='wheel').fill('steel')
s.smooth('rubberSmooth', X(lathe([(.235, -h), (R - .02, -h), (R, -h + .03), (R, h - .03), (R - .02, h), (.235, h)], 20, 50)).move(at), part='wheel')
s.smooth('smoothBlack', X(lathe([(.24, h - .09), (0, h - .09)], 16, 80)).move(at), part='wheel'); rim = [X(lathe([(.245, h - .09), (.245, h - .004), (.215, h - .004), (.205, h - .05)], 20, 40)), X(lathe([(.06, h - .05), (.055, h - .01), (0, h - .01)], 10, 40))]
for k in range(5):
    a = k * 2 * np.pi / 5; rim.append(pipe([(h - .025, .03 * np.cos(a), .03 * np.sin(a)), (h - .025, .225 * np.cos(a), .225 * np.sin(a))], [.034, .024], 4))
s.smooth('smoothSteel', join(rim).move(at), part='wheel')
# A bonnet falls a block at a time, in terraces far wider than the kit's own smoothing reaches, and shows as stripes in the sun. So paint and glass take their slope from the whole body, rounded off.
from scipy.ndimage import gaussian_filter
plain = s.clean
def clean(lights):
    out = plain(lights); round_ = {s.id[m] for m in ('carPaint', 'carGlass', 'carGap')}
    for i, v in enumerate(s.vols):
        if not v.soft: continue
        P = 16; full = np.pad((v.a > 0).transpose(2, 1, 0).astype(np.float32), P); full = np.maximum.accumulate(full[:, ::-1], 1)[:, ::-1]      # solid to the ground: only the outside counts
        f = gaussian_filter(full, (3.5, 3.5, 5)); g = np.stack(np.gradient(f), -1); m = np.nonzero(s.q[:, 0] == i)[0]; Q = s.q[m]; ax = Q[:, 1] // 2; sg = Q[:, 1] % 2; N = np.arange(len(m)); c = np.zeros((len(m), 3))
        c[N, ax] = Q[:, 2] + sg; c[N, (ax + 1) % 3] = Q[:, 3] + Q[:, 5] / 2; c[N, (ax + 2) % 3] = Q[:, 4] + Q[:, 6] / 2; k = np.clip(np.floor(c).astype(int) + P, 0, np.array(full.shape) - 1); n = -g[k[:, 0], k[:, 1], k[:, 2]]; long = np.linalg.norm(n, axis=1, keepdims=True); n /= np.maximum(long, 1e-6)
        face = np.zeros((len(m), 3)); face[N, ax] = sg * 2 - 1; use = (long[:, 0] > .004) & np.isin(Q[:, 7], list(round_)) & (c[:, 1] * v.vx > .45) & ((n * face).sum(1) > -.2); s.bend[m[use]] = n[use]
    return out
s.clean = clean

s.extra['cars'] = cars; s.extra['wheel'] = R
s.finish()
