"""Pieces both rooms share. Real sizes, in metres. The style is new money: big calm surfaces, hidden light, few things, all of them expensive."""
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../voxel'))
from scene import Scene
from smooth import *
MATS = json.load(open(HERE + '/../../src/games/crawford/scene/materials.json')); OUT = os.path.join(HERE, '../../public/crawford')
M = {k: i + 1 for i, k in enumerate(MATS)}

class Face:
    """Draws on a wall as if it were flat: a runs along it, y up, d out of it."""
    def __init__(s, v, axis, at, side): s.v, s.axis, s.at, s.side = v, axis, at, side
    def box(s, a0, a1, y0, y1, d0, d1, mat):
        d0, d1 = sorted((s.at + s.side * d0, s.at + s.side * d1)); a0, a1 = sorted((a0, a1)); m = M[mat] if mat else 0
        s.v.box((a0, y0, d0), (a1, y1, d1), m) if s.axis == 'z' else s.v.box((d0, y0, a0), (d1, y1, a1), m)
    def frame(s, a0, a1, y0, y1, w, d0, d1, mat):
        s.box(a0, a1, y0, y0 + w, d0, d1, mat); s.box(a0, a1, y1 - w, y1, d0, d1, mat); s.box(a0, a0 + w, y0, y1, d0, d1, mat); s.box(a1 - w, a1, y0, y1, d0, d1, mat)
    def portal(s, a0, a1, y0, y1, w, d0, d1, mat): s.box(a0 - w, a1 + w, y1, y1 + w, d0, d1, mat); s.box(a0 - w, a0, y0, y1, d0, d1, mat); s.box(a1, a1 + w, y0, y1, d0, d1, mat)
    def pt(s, a, y, d): return (a, y, s.at + s.side * d) if s.axis == 'z' else (s.at + s.side * d, y, a)
    def out(s): return (0, 0, s.side) if s.axis == 'z' else (s.side, 0, 0)

def fins(f, a0, a1, y0, y1, pitch=.06, w=.03, depth=.04, mat='fin', back='dark', keep=()):
    """Slim upright slats. keep: openings to leave alone, as (a0, a1, top)."""
    f.box(a0, a1, y0, y1, -.03, 0, back)
    for i in range(round((a1 - a0) / pitch)):
        l = a0 + i * pitch + (pitch - w) / 2; m = l + w / 2; lo = max([y0] + [t for p, q, t in keep if p - .001 < m < q + .001]); f.box(l, l + w, lo, y1, 0, depth, mat)

def soft(x, y, z, c, h, r):
    """A box with rounded edges. c centre, h half size, r how round."""
    q = [np.maximum(np.abs(p - o) - (k - r), 0) for p, o, k in zip((x, y, z), c, h)]; return q[0] ** 2 + q[1] ** 2 + q[2] ** 2 < r * r

def arc_sofa(s, at, turn, R=1.35, span=150, b=.01, mat='boucle', part=''):
    """A low curved sofa. It opens towards +z before turning."""
    e = R + .62; v = s.vol((-e, 0, -e), (e, .78, e), b, turn=turn, at=at, part=part, soft=.05); sp = np.radians(span)
    def g(c, h, r):
        def f(x, y, z): q = np.hypot(x, z); a = np.arctan2(x, -z) * R; return soft(a, y, q, c, h, r)
        return f
    ln = R * sp / 2; v.fn((-e, .06, -e), (e, .3, e), g((0, .2, R), (ln, .12, .46), .05), M[mat])
    for i in range(3): L = ln * 2 / 3; v.fn((-e, .26, -e), (e, .5, e), g((-ln + L * (i + .5), .375, R - .06), (L / 2 - .008, .085, .4), .07), M[mat])
    v.fn((-e, .2, -e), (e, .78, e), g((0, .48, R + .34), (ln, .26, .13), .12), M[mat]); v.fn((-e, 0, -e), (e, .06, e), g((0, .03, R), (ln - .1, .04, .3), .01), M['dark']); return v

def sofa(s, at, turn, w=2.3, b=.01, mat='sand', part=''):
    """A straight low one, facing +z before turning."""
    v = s.vol((-w / 2 - .04, 0, -.52), (w / 2 + .04, .76, .52), b, turn=turn, at=at, part=part, soft=.05); bx = lambda c, h, r: (lambda x, y, z: soft(x, y, z, c, h, r)); A, B = (-w / 2, .04, -.5), (w / 2, .76, .5)
    v.fn(A, B, bx((0, .2, 0), (w / 2, .12, .47), .04), M[mat]); v.fn(A, B, bx((0, .44, -.36), (w / 2, .28, .13), .1), M[mat])
    for q in (-1, 1): v.fn(A, B, bx((q * w / 4, .375, .08), (w / 4 - .008, .085, .39), .06), M[mat]); v.fn(A, B, bx((q * w / 4, .56, -.18), (w / 4 - .02, .17, .1), .09), M[mat])
    v.box((-w / 2 + .1, 0, -.4), (w / 2 - .1, .08, .4), M['dark']); return v

def barrel(s, at, turn, b=.00625, mat='cognac', part=''):
    """A tub chair: one curved shell wrapped round a cushion. Faces +z before turning."""
    v = s.vol((-.42, 0, -.42), (.42, .74, .42), b, turn=turn, at=at, part=part, soft=.045); v.cyl((0, 0), .2, 0, .04, M['bronzeD']); v.cyl((0, 0), .05, .04, .14, M['bronzeD'])
    v.fn((-.42, .12, -.42), (.42, .74, .42), lambda x, y, z: soft(np.maximum(np.hypot(x, z) - .32, -.32), y, 0, (0, .25, 0), (.08, .13, .1), .05), M[mat])
    top = lambda x, z: .72 - .16 * np.clip((z + .12) / .5, 0, 1) ** 1.5
    v.fn((-.42, .12, -.42), (.42, .74, .42), lambda x, y, z: (np.abs(np.hypot(x, z) - .345) < .055 + .012 * np.sin(np.clip((y - .1) / .6, 0, 1) * 3.1)) & (y < top(x, z)) & (np.degrees(np.arctan2(np.abs(x), -z)) < 128), M[mat])
    v.fn((-.3, .34, -.3), (.3, .5, .4), lambda x, y, z: soft(np.hypot(x, z - .02), y, 0, (0, .41, 0), (.28, .07, .1), .06), M[mat]); return v

def drum(s, at, r=.34, h=.38, mat='trav', b=.005, turn=0):
    v = s.vol((-r - .02, 0, -r - .02), (r + .02, h, r + .02), b, turn=turn, at=at, light=.02, soft=.03); v.cyl((0, 0), r - .03, 0, h - .04, M[mat]); v.cyl((0, 0), r, h - .05, h, M[mat]); return (at[0], at[1] + h, at[2])

def globe(s, at, h=1.35, r=.13, lm=260, b=.01, base='sbronze'):
    """An opal ball on a stalk."""
    x, y, z = at; s.smooth('sbronze', lathe([(0, 0), (.13, 0), (.13, .012), (.012, .016), (.009, .03), (.009, h - r + .01), (.03, h - r + .012), (0, h - r + .02)], 28).move(at)); v = s.vol((-r - .01, -r - .01, -r - .01), (r + .01, r + .01, r + .01), b, at=(x, y + h, z), light=.03, bottom=True); v.ball((0, 0, 0), r, M['shade']); s.lamp('base', 'point', (x, y + h, z), size=r * .8, lumens=lm, kelvin_=2600)

def candle(s, at, group, tall=.03, lm=45, glass=True):
    """A flame in a small clear cup. at: the table top."""
    x, y, z = at; s.smooth('wax', lathe([(0, 0), (.022, 0), (.022, tall), (.019, tall + .002), (0, tall + .001)], 16).move((x, y + .004, z)))
    if glass: s.smooth('votive', lathe([(0, .001), (.034, .001), (.036, .003), (.036, .085), (.034, .085), (.034, .006), (0, .006)], 28).move(at))
    s.smooth('flame', lathe([(0, 0), (.0045, .004), (.0062, .011), (.005, .021), (.002, .032), (0, .038)], 10, 200).move((x, y + tall + .008, z)), part='flame:' + group); s.lamp(group, 'point', (x, y + tall + .05, z), size=.02, lumens=lm)

def leaf(at, d, up, ln=.03, w=.008):
    """One narrow leaf, folded a little down the middle."""
    d = np.array(d, float); d /= np.linalg.norm(d); q = np.cross(d, up); q /= np.linalg.norm(q) + 1e-9; n = np.cross(q, d); a = np.array(at, float); p = []; f = []
    for s_ in (-1, 1):
        k = len(p); m = n + q * s_ * -.35; m /= np.linalg.norm(m); pts = [a, a + d * ln * .35 + q * s_ * w * .5 + n * w * .14, a + d * ln * .75 + q * s_ * w * .36 + n * w * .1, a + d * ln, a + d * ln * .5]; p += [(x, m) for x in pts]; f += [(k, k + 1, k + 4), (k + 1, k + 2, k + 4), (k + 2, k + 3, k + 4)]
    P = np.array([x for x, _ in p]); N = np.array([x for _, x in p]); I = np.array(f); return Mesh(np.concatenate([P, P]), np.concatenate([N, -N]), np.concatenate([I, I[:, ::-1] + len(P)]))

def tree(s, at, h=2.4, seed=5, spread=.7):
    """An olive tree in a pot: a few leaning stems that fork, and a loose cloud of narrow silver-green leaves. at: the soil."""
    rng = np.random.default_rng(seed); B, L = [], []; at = np.array(at, float)
    def limb(p, d, ln, r, lv):
        n = max(3, int(ln / .09)); q = np.array(p, float); d = np.array(d, float) / np.linalg.norm(d)
        for i in range(n):
            e = q + d * ln / n; B.append(rod(q, e, r * (1 - .38 * i / n), r * (1 - .38 * (i + 1) / n), seg=8 if lv < 2 else 5)); q = e; d = d + rng.normal(0, .09 if lv else .06, 3) + (0, .02, 0); out = np.array([q[0] - at[0], 0, q[2] - at[2]]); d -= out * (np.linalg.norm(out) > spread * .8) * .5; d /= np.linalg.norm(d)
            if lv >= 2:
                for _ in range(9 if lv == 3 else 5): a = rng.uniform(0, 6.283); o = np.array([np.cos(a), rng.uniform(-.25, .8), np.sin(a)]); L.append(leaf(q + rng.normal(0, .012, 3), d * .5 + o, rng.normal(0, 1, 3) + (0, 1.2, 0), rng.uniform(.055, .08), .0155))
        if lv < 3:
            for _ in range((3, 3, 3)[lv]): o = d + rng.normal(0, .55 if lv else .4, 3) * (1, .5, 1); limb(q, o, ln * rng.uniform(.55, .78), r * .6, lv + 1)
    for a in (.4, 2.6): limb(at + (.035 * np.cos(a), -.03, .035 * np.sin(a)), (.17 * np.cos(a), 1, .17 * np.sin(a)), h * .37, .03, 0)
    s.smooth('sbark', join(B)); s.smooth('sleaf', join(L)); return len(L)

def branch(s, at, stems, seed=3, ln=.032, r=.0028):
    """A few cut stems in a vase. stems: (direction, length)."""
    rng = np.random.default_rng(seed); L, B = [], []
    def grow(p, d, l, r, lv):
        n = max(3, int(l / .03)); q = np.array(p, float); d = np.array(d, float) / np.linalg.norm(d)
        for i in range(n):
            e = q + d * l / n; B.append(rod(q, e, r * (1 - .6 * i / n), r * (1 - .6 * (i + 1) / n), seg=6)); q = e; d = d + rng.normal(0, .07, 3) + (0, .015, 0); d /= np.linalg.norm(d)
            if lv or i > n * .3:
                for k in range(2): a = rng.uniform(0, 6.28); o = np.array([np.cos(a), .35, np.sin(a)]); L.append(leaf(q, d * .8 + o, (0, 1, 0) + rng.normal(0, .2, 3), ln * rng.uniform(.7, 1.15), ln * .26))
            if lv == 0 and i > n * .25 and rng.random() < .3: o = rng.normal(0, 1, 3) * (1, .3, 1); grow(q, d + o * .6, l * .4, r * .6, 1)
        L.append(leaf(q, d, (0, 0, 1), ln, ln * .26))
    for d, l in stems: grow(at, d, l, r, 0)
    s.smooth('sbark', join(B)); s.smooth('sleaf', join(L))

def dish(r, h, lip=.6, t=.004, foot=.55):
    """A plate or bowl: (radius, height) outline, both sides."""
    return [(0, .001), (r * foot, .001), (r * foot, .003), (r * (foot + (1 - foot) * lip), h * .45 + .001), (r, h), (r - t * .6, h + .001), (r * (foot + (1 - foot) * lip) - t * .3, h * .45 + t), (r * foot * .95, .003 + t * .6), (0, .003 + t * .5)]
def fine(profile, step=.016, inner=0):
    """More rings on the side that shows (from point `inner` on), so soft shadows can cross it: light is kept per corner."""
    out = [profile[0]]
    for i, (a, b) in enumerate(zip(profile, profile[1:])): n = max(1, int(np.ceil(np.hypot(b[0] - a[0], b[1] - a[1]) / step))) if i >= inner else 1; out += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(1, n + 1)]
    return out
def vessel(outer, t=.004):
    """Turns an outer outline, from the middle of the foot up to the rim, into a cup with an inside."""
    o = [(max(r, 0), y) for r, y in outer]; i = [(max(r - t, 0), max(y, t * 1.5)) for r, y in o[1:]][::-1]; return o + [(o[-1][0] - t * .5, o[-1][1] + t * .4)] + i + [(0, t * 1.5)]

def dchair(s, at, turn, part='', mat='char', b=.00625):
    """A dining armchair: a low curved shell on a slim bronze base. Seat .46 high; faces +z before turning."""
    v = s.vol((-.3, 0, -.32), (.3, .82, .3), b, turn=turn, at=at, part=part, light=.04, soft=.035); v.box((-.2, 0, -.2), (.2, .02, .2), M['bronzeD']); v.cyl((0, 0), .028, .02, .3, M['bronzeD'])
    v.fn((-.3, .28, -.32), (.3, .5, .3), lambda x, y, z: soft(x, y, z, (0, .39, .0), (.255, .085, .265), .06), M[mat])
    R = lambda x, z: (np.abs(x / .27) ** 2.6 + np.abs((z + .01) / .29) ** 2.6) ** (1 / 2.6); top = lambda z: .80 - .17 * np.clip((z + .16) / .34, 0, 1) ** 1.3
    v.fn((-.3, .3, -.32), (.3, .82, .3), lambda x, y, z: (np.abs(R(x, z) - .94) < .085) & (y < top(z) - .02 * np.clip((R(x, z) - .94) / .085, 0, 1) ** 2) & (y > .33) & (z < .17), M[mat]); return v
