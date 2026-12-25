"""Flyby: the aeroplanes. Nine kinds of no particular make, all in one file. Each is a body, four control surfaces that hinge, and a plain far-off copy for when there are forty in the sky.
Metres, y up. Every one faces +z with its middle at its own origin. src/games/flyby/scene/planes.ts paints them, flies them and spins their propellers.

    python tools/flyby/planes.py check | draft | final      then /machines.html?show=planes"""
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../voxel')); sys.path.insert(0, HERE)
from kit import *
from curves import rounds
s = Scene('planes', kind='prop', out=os.path.join(HERE, '../../public/flyby')); kinds = {}; FAR = .17
PAINT = 'carPaint'
at_ = lambda t, z, k: np.interp(z, [q[0] for q in t][::-1], [q[k] for q in t][::-1])

class Plane:
    """One aeroplane at one block size. `far` leaves out everything too small to see from the ground."""
    def __init__(p, name, i, size, B=.06, far=False):
        p.name, p.far, p.B = name, far, FAR if far else B; p.at = (i * 17.0, 0, 26.0 if far else 0); p.size = size; p.k = kinds.setdefault(name, dict(props=[], lamps={}, hinges={}, block=B))
        X, y0, y1, z0, z1 = size; p.lo, p.hi = (-X, y0, z0), (X, y1, z1); p.v = p.vol(name + ('_far' if far else ''))
    def vol(p, part): return s.vol(p.lo, p.hi, p.B, at=p.at, part=part, light=.36 if p.far else .18, soft=.5 if p.far else .2, bottom=True)
    def hull(p, secs, mat=PAINT, pw=2.4, x0=0.0, v=None, only=None):
        """A body from its sections, nose first: (z, y, half width, half height)."""
        v = v or p.v; b = p.B * .5; X = max(q[2] for q in secs) + .2
        for x_ in ({x0, -x0}): v.fn((x_ - X, p.lo[1], secs[-1][0]), (x_ + X, p.hi[1], secs[0][0]), lambda x, y, z: np.abs((x - x_) / np.maximum(at_(secs, z, 2), b)) ** pw + np.abs((y - at_(secs, z, 1)) / np.maximum(at_(secs, z, 3), b)) ** pw < 1, mat, only=only)
        return p
    def wing(p, half, y, nose, chord, thick=.15, dih=0.0, tip=None, sweep=0.0, curl=.7, flap=None, mat=PAINT, root=0.0, name='ail', hump=0.0):
        """A wing: how far out, how high, where its front edge is, how deep. dih: how much it rises per metre out. flap: (from, to, where across the wing it hinges) for the part that moves."""
        tip = chord if tip is None else tip; th = max(thick, p.B * 1.05)
        def parts(x, z):
            a = np.abs(x); c = chord + (tip - chord) * a / half; end = np.clip((a - (half - curl)) / curl, 0, 1); e = np.sqrt(np.maximum(1 - end ** 2.2, 0)); c2 = c * (.35 + .65 * e); return a, ((nose - sweep * a - (c - c2) * .42) - z) / np.maximum(c2, 1e-3), e
        def body(x, y_, z):
            a, u, e = parts(x, z); t = np.maximum(th * 2.6 * np.sqrt(np.clip(u, 0, 1)) * (1 - .93 * np.clip(u, 0, 1)), p.B * .98); c = y + dih * a + hump * np.exp(-(a / 1.1) ** 2); return (u > 0) & (u < 1) & (a < half) & (a >= root) & (e > .05) & (y_ > c - t * .36) & (y_ <= c + t * .64)
        moves = (lambda x, z: (lambda a, u, e: (a > flap[0]) & (a < flap[1]) & (u > flap[2]))(*parts(x, z))) if flap and not p.far else None
        gap = (lambda x, z: (lambda a, u, e: (a > flap[0] - p.B * .5) & (a < flap[1] + p.B * .5) & (u > flap[2] - .02))(*parts(x, z))) if moves else None
        box = ((-half - .1, y - 1, nose - sweep * half - max(chord, tip) - .3), (half + .1, y + dih * half + 1, nose + .1)); p.v.fn(*box, (lambda x, y_, z: body(x, y_, z) & ~gap(x, z)) if moves else body, mat)
        if moves:
            m = (flap[0] + flap[1]) / 2; c = chord + (tip - chord) * m / half; hinge = lambda q: [q * m, y + dih * m, nose - sweep * m - c * flap[2]]
            if name == 'elev': p.moving('elev', [0, y, nose - chord * flap[2]], [1, 0, 0]).fn(*box, lambda x, y_, z: body(x, y_, z) & moves(x, z), mat)
            else:
                for q, n in ((-1, 'ailR'), (1, 'ailL')): p.moving(n + ('' if name == 'ail' else name), hinge(q), [1, 0, 0]).fn(*box, lambda x, y_, z, q=q: body(x, y_, z) & moves(x, z) & (x * q > 0), mat)
        return p
    def moving(p, n, pivot, axis): p.k['hinges'][n] = [*[round(float(q), 3) for q in pivot], *axis]; return p.vol(f'{p.name}_{n}')
    def fin(p, outline, hinge=None, thick=.1, x0=0.0, mat=PAINT):
        """An upright tail: its outline from the side as (z, y) corners. hinge: the z behind which it's the rudder."""
        t = max(thick, p.B * 1.02) / 2; q = np.array(outline, float); q = q if ((q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]).sum() > 0) else q[::-1]; v2 = None
        def f(x, y, z, xc, back):
            ok = np.abs(x - xc) < t
            for (z0, y0), (z1, y1) in zip(q, np.roll(q, -1, 0)): ok = ok & ((z1 - z0) * (y - y0) - (y1 - y0) * (z - z0) >= -1e-6)
            return ok if back is None else ok & ((z < hinge) if back else (z > hinge + p.B * .5))
        rud = hinge is not None and not p.far
        for xc in sorted({x0, -x0}):
            p.v.fn((xc - .2, p.lo[1], p.lo[2]), (xc + .2, p.hi[1], p.hi[2]), lambda x, y, z: f(x, y, z, xc, False if rud else None), mat)
            if rud: v2 = p.moving('rud' if not v2 else 'rudB', [xc, 0, hinge], [0, 1, 0]); v2.fn((xc - .2, p.lo[1], p.lo[2]), (xc + .2, p.hi[1], p.hi[2]), lambda x, y, z: f(x, y, z, xc, True), mat)
        return p
    def bar(p, a, b, r=.03, mat='steel', both=False, v=None):
        """A strut from a to b. both: and its twin on the other side."""
        for q in ((1, -1) if both else (1,)):
            A, B = np.array(a, float) * (q, 1, 1), np.array(b, float) * (q, 1, 1); R = max(r, p.B * (.62 if p.far else .56)); d = B - A; L2 = d @ d
            def f(x, y, z): t = np.clip(((x - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2]) / L2, 0, 1); return (x - A[0] - d[0] * t) ** 2 + (y - A[1] - d[1] * t) ** 2 + (z - A[2] - d[2] * t) ** 2 < R * R
            (v or p.v).fn(np.minimum(A, B) - R - .05, np.maximum(A, B) + R + .05, f, mat)
        return p
    def wheel(p, x, y, z, r=.28, w=.14, spat=False, both=True):
        for q in ((1, -1) if both else (1,)):
            c = q * x; p.v.fn((c - w, y - r - .1, z - r - .1), (c + w, y + r + .1, z + r + .1), lambda X, Y, Z: (np.hypot(Y - y, Z - z) < r) & (np.abs(X - c) < w / 2 + .01), 'rubber')
            if not p.far: p.v.fn((c - w, y - r, z - r), (c + w, y + r, z + r), lambda X, Y, Z: (np.hypot(Y - y, Z - z) < r * .45) & (np.abs(X - c) < w / 2 + .04), 'steel')
            if spat: p.v.fn((c - .3, y - .12, z - 1), (c + .3, y + r + .3, z + .6), lambda X, Y, Z: (np.abs((X - c) / (w * .5 + .09)) ** 2.2 + np.abs((Y - y - .06) / (r + .08)) ** 2.2 + np.abs((Z - z + .16) / .74) ** 2.2 < 1) & (Y > y - .13), PAINT)
        return p
    def radial(p, z, y=0.0, r=.46, x0=0.0):
        """A round engine seen from the front: cylinders like petals round a dark middle."""
        for c in sorted({x0, -x0}):
            p.v.fn((c - r, y - r, z - .22), (c + r, y + r, z), lambda X, Y, Z: np.hypot(X - c, Y - y) < r, 'carGap')
            if not p.far: p.v.fn((c - r, y - r, z - .1), (c + r, y + r, z + .02), lambda X, Y, Z: (np.hypot(X - c, Y - y) < r * .93) & (np.hypot(X - c, Y - y) > .13) & (np.cos(9 * np.arctan2(Y - y, X - c)) > .25), 'steel'); p.v.ball((c, y, z), (.13, .13, .1), 'plasticBlack')
        return p
    def prop(p, z, r, y=0.0, x=0.0, blades=2, spin=.16, mat=PAINT):
        for c in sorted({x, -x}):
            p.v.fn((c - spin, y - spin, z - .05), (c + spin, y + spin, z + spin * 1.5), lambda X, Y, Z: np.hypot(X - c, Y - y) < spin * np.sqrt(np.clip(1 - (Z - z) / (spin * 1.5), 0, 1)), mat)
            if not p.far: p.k['props'].append([round(q, 3) for q in (c, y, z + .06, r)] + [blades])
        return p
    def pilot(p, x, y, z, scarf=True):
        """Shoulders, a leather helmet and goggles."""
        if p.far: p.v.ball((x, y + .3, z), .2, 'cognacLeather'); return p
        p.v.ball((x, y, z), (.24, .22, .16), 'taupeLeather'); p.v.ball((x, y + .32, z), (.13, .16, .15), 'cognacLeather'); p.v.fn((x - .12, y + .24, z + .06), (x + .12, y + .4, z + .2), lambda X, Y, Z: Y < y + .3, 'linen'); p.v.box((x - .12, y + .31, z + .1), (x + .12, y + .38, z + .18), 'carGlass')
        if scarf: p.v.box((x - .09, y + .16, z - .3), (x + .09, y + .24, z + .1), 'smoothRed' if False else 'linen')
        return p
    def lamps(p, tip, tail, front=None, smoke=None, hook=None):
        if not p.far: p.k['lamps'] = dict(tip=tip, tail=tail, front=front or [0, 0, 2]); p.k.update(smoke=smoke or tail, hook=hook or tail)
        return p

def both(f):
    f(False); f(True)

# ——— the biplane: two wings, a round engine, an open seat and a scarf in the wind ———
def biplane(far):
    p = Plane('biplane', 0, (4.5, -1.5, 1.8, -3.7, 3.0), far=far)
    p.hull([(2.45, 0, .5, .5), (2.3, 0, .55, .55), (1.7, 0, .54, .56), (1.0, .0, .47, .56), (.1, .04, .44, .56), (-1.2, .09, .35, .44), (-2.6, .17, .19, .27), (-3.4, .22, .07, .16)]); p.radial(2.5, 0, .5); p.prop(2.55, 1.15, spin=.15)
    p.wing(4.3, 1.02, 1.62, 1.36, dih=.0, flap=(2.3, 3.8, .74), curl=.9, name='ail'); p.wing(4.0, -.4, 1.05, 1.3, dih=.045, curl=.9)
    if not far: p.v.fn((-.5, .3, -1.3), (.5, .8, -.55), lambda x, y, z: (x / .3) ** 2 + ((z + .92) / .36) ** 2 < 1, None); p.v.fn((-.5, .3, .02), (.5, .8, .62), lambda x, y, z: (x / .28) ** 2 + ((z - .32) / .26) ** 2 < 1, 'cognacLeather', only=PAINT); p.v.fn((-.3, .55, -.62), (.3, .8, -.44), lambda x, y, z: (np.abs(x) < .24) & (np.abs(z + .52 + (y - .6) * .5) < .04), 'carGlass')
    p.pilot(0, .42, -.98)
    for x in (.42,): p.bar((x, .5, 1.2), (x * 1.25, 1.0, 1.35), both=True); p.bar((x, .5, .35), (x * 1.25, 1.0, .6), both=True)
    p.bar((2.95, -.3, .85), (3.1, 1.0, 1.35), both=True); p.bar((2.95, -.3, .1), (3.1, 1.0, .62), both=True); p.bar((2.95, -.3, .1), (3.1, 1.0, 1.35), both=True)
    p.bar((.3, -.45, 1.35), (.82, -1.05, 1.3), .04, both=True); p.bar((.3, -.45, .6), (.82, -1.05, 1.25), .03, both=True); p.bar((-.82, -1.08, 1.28), (.82, -1.08, 1.28), .03); p.wheel(.86, -1.1, 1.28, .32, .15); p.bar((0, 0, -3.1), (0, -.22, -3.45), .05, 'rubber')
    p.wing(1.55, .3, -2.35, 1.15, .08, curl=.6, flap=(0, 1.6, .52), name='elev'); p.fin([(-2.4, .3), (-2.75, .85), (-3.05, 1.2), (-3.35, 1.25), (-3.6, 1.0), (-3.62, .1), (-3.0, .1)], -3.02)
    p.lamps([4.25, 1.05, 1.0], [0, .5, -3.62], [0, -.35, 2.4], [.5, -.42, 1.6], [0, -.05, -3.5])
both(biplane)

# ——— the bush plane: a square cabin under one high wing, on tyres big enough to land on boulders ———
def bush(far):
    p = Plane('bush', 1, (5.4, -1.7, 1.6, -4.0, 2.9), far=far)
    p.hull([(2.5, -.08, .4, .34), (2.35, -.06, .47, .4), (1.5, 0, .52, .48), (1.0, .06, .55, .56), (-.8, .06, .53, .56), (-2.2, .08, .3, .34), (-3.6, .12, .08, .17)], pw=4.5); p.prop(2.52, 1.02, -.02, spin=.2)
    p.hull([(1.2, .62, .5, .05), (.75, .64, .54, .2), (-.7, .64, .5, .2), (-1.5, .42, .36, .1)], pw=5)
    g = lambda lo, hi, f: p.v.fn(lo, hi, f, 'carGlass', only=PAINT)
    g((-.7, .28, .45), (.7, .8, 1.35), lambda x, y, z: (np.abs(x) < .46) & (z > .62 + (.8 - y) * .75)); g((-.7, .16, -1.0), (.7, .62, .85), lambda x, y, z: (np.abs(x) > .36) & (np.abs(z - .42) < .34 - (y - .3) * .3 * (z > .42))); g((-.7, .16, -1.0), (.7, .6, .85), lambda x, y, z: (np.abs(x) > .34) & (np.abs(z + .42) < .36))
    p.wing(5.2, .86, 1.2, 1.56, .19, dih=.014, flap=(2.9, 4.7, .74), curl=.55); p.bar((.5, -.42, .5), (2.75, .82, .75), .045, PAINT, True); p.bar((.5, -.42, .2), (2.75, .82, -.05), .035, PAINT, True)
    p.bar((.42, -.4, .95), (1.02, -1.08, .85), .06, PAINT, True); p.bar((.42, -.4, .3), (1.02, -1.08, .8), .04, 'steel', True); p.wheel(1.1, -1.12, .85, .46, .32); p.bar((0, 0, -3.3), (0, -.36, -3.75), .035); p.wheel(0, -.42, -3.75, .13, .08, both=False)
    p.wing(1.75, .2, -2.7, 1.1, .08, curl=.4, flap=(0, 1.8, .5), name='elev'); p.fin([(-2.5, .28), (-3.1, 1.15), (-3.4, 1.42), (-3.78, 1.42), (-3.92, .9), (-3.9, .0), (-3.2, .0)], -3.36)
    if not far: p.v.box((-.36, -.2, 2.3), (.36, -.1, 2.52), 'carGap'); p.v.fn((-.5, -.1, 2.2), (.5, .2, 2.5), lambda x, y, z: (np.abs(np.abs(x) - .27) < .1) & (np.abs(y - .08) < .08), 'carGap')
    p.lamps([5.15, .94, .55], [0, .55, -3.95], [0, -.3, 2.4], [.3, -.42, 1.8], [0, -.1, -3.7])
both(bush)

# ——— the floatplane: a big round nose, a deep cabin, and two long floats ———
def floats(far):
    p = Plane('floats', 2, (5.7, -2.3, 1.75, -4.3, 3.6), far=far)
    p.hull([(2.95, 0, .56, .56), (2.8, 0, .64, .64), (2.0, 0, .64, .66), (1.3, .04, .62, .68), (-.7, .06, .6, .66), (-2.3, .14, .33, .4), (-3.9, .24, .07, .18)], pw=3); p.radial(3.0, 0, .56); p.prop(3.08, 1.3, blades=3, spin=.17)
    g = lambda lo, hi, f: p.v.fn(lo, hi, f, 'carGlass', only=PAINT)
    g((-.7, .3, .9), (.7, .9, 1.7), lambda x, y, z: (np.abs(x) < .5) & (y > .32)); 
    for z in (.62, -.1, -.78): g((-.8, .16, z - .28), (.8, .56, z + .28), lambda x, y, z_: (np.abs(x) > .36))
    p.wing(5.5, .84, 1.35, 1.7, .22, dih=.012, tip=1.35, sweep=.03, flap=(3.0, 5.0, .74), curl=.8); p.bar((.56, -.45, .6), (2.9, .8, .65), .05, PAINT, True)
    for q in (1,):
        x = 1.15; p.hull([(3.35, -1.5, .06, .06), (3.1, -1.56, .2, .16), (2.4, -1.66, .32, .26), (.3, -1.7, .34, .3), (.05, -1.68, .32, .24), (-1.8, -1.55, .2, .17), (-2.6, -1.45, .06, .1)], pw=3, x0=x)
        p.bar((.5, -.5, 1.4), (x, -1.45, 1.9), .05, 'steel', True); p.bar((.5, -.5, -.2), (x, -1.45, -.4), .05, 'steel', True); p.bar((.5, -.5, 1.4), (x, -1.45, -.4), .03, 'steel', True); p.bar((-x, -1.5, 1.6), (x, -1.5, 1.6), .04); p.bar((-x, -1.5, -.4), (x, -1.5, -.4), .04)
    p.wing(1.95, .34, -2.95, 1.15, .09, curl=.6, flap=(0, 2.0, .5), name='elev'); p.fin([(-2.4, .4), (-3.2, 1.25), (-3.6, 1.6), (-4.0, 1.55), (-4.2, 1.0), (-4.15, .1), (-3.4, .1)], -3.62); p.fin([(-3.3, .1), (-3.9, .1), (-3.9, -.3), (-3.6, -.35)])
    p.lamps([5.45, .92, .65], [0, .6, -4.2], [0, -.4, 2.9], [.55, -.5, 2.1], [0, .0, -4.0])
both(floats)

# ——— the crop duster: a long nose full of nothing, a cockpit on a hump, square wings and spray bars ———
def duster(far):
    p = Plane('duster', 3, (5.5, -1.5, 2.0, -4.0, 3.5), far=far)
    p.hull([(3.15, 0, .36, .38), (2.9, 0, .46, .48), (2.0, .02, .5, .56), (.6, .08, .47, .64), (-.6, .1, .42, .6), (-2.0, .14, .27, .4), (-3.6, .2, .08, .2)], pw=3); p.radial(3.18, 0, .36); p.prop(3.25, 1.25, blades=3, spin=.18)
    p.hull([(.75, .62, .28, .05), (.3, .82, .36, .42), (-.35, .86, .36, .44), (-1.4, .62, .22, .2), (-2.4, .42, .08, .05)], pw=2.8)
    g = lambda lo, hi, f: p.v.fn(lo, hi, f, 'carGlass', only=PAINT); g((-.5, .8, -.5), (.5, 1.2, .8), lambda x, y, z: (np.abs(z - .02) > .05) & (y < 1.2) & (y > .78) & ~((np.abs(z + .3) < .05)))
    p.wing(5.3, -.38, 1.35, 1.7, .22, dih=.06, curl=.12, flap=(2.9, 5.0, .76)); p.bar((-4.2, -.5, -.45), (4.2, -.5, -.45), .03, 'plasticBlack')
    if not far:
        for x in np.arange(-4.1, 4.2, .42): p.bar((x, -.5, -.45), (x, -.62, -.55), .02, 'brass')
    p.bar((.5, .6, .9), (2.6, -.2, .75), .035, 'steel', True); p.bar((.7, -.4, 1.1), (1.15, -1.0, 1.25), .06, PAINT, True); p.wheel(1.2, -1.08, 1.28, .36, .2); p.bar((0, 0, -3.2), (0, -.3, -3.6), .04); p.wheel(0, -.36, -3.62, .15, .1, both=False)
    p.wing(1.85, .3, -2.65, 1.15, .09, curl=.12, flap=(0, 1.9, .5), name='elev'); p.fin([(-2.4, .4), (-2.95, 1.3), (-3.1, 1.42), (-3.85, 1.42), (-3.9, .1), (-3.1, .1)], -3.3)
    p.lamps([5.28, -.04, .6], [0, .6, -3.92], [0, -.4, 3.0], [.42, -.4, 2.2], [0, -.02, -3.7])
both(duster)

# ——— the twin: two engines out on the wings, a long nose and two tails ———
def twin(far):
    p = Plane('twin', 4, (6.1, -1.7, 1.8, -4.9, 4.0), B=.07, far=far)
    p.hull([(3.75, -.14, .08, .08), (3.4, -.12, .28, .26), (2.6, -.04, .46, .44), (1.6, .06, .6, .6), (.9, .14, .63, .7), (-.9, .14, .61, .68), (-2.6, .2, .38, .42), (-4.4, .28, .1, .16)], pw=2.7)
    g = lambda lo, hi, f: p.v.fn(lo, hi, f, 'carGlass', only=PAINT); g((-.8, .32, 1.0), (.8, .85, 2.0), lambda x, y, z: (np.abs(np.abs(x) - .02) > .04) & (z > 1.15 + (y - .35) * .2))
    for z in (.6, 0, -.6, -1.2): g((-.8, .24, z - .2), (.8, .56, z + .2), lambda x, y, zz: np.abs(x) > .34)
    p.wing(5.9, -.3, 1.45, 1.85, .24, dih=.075, tip=1.1, sweep=.09, curl=.5, flap=(3.4, 5.5, .74))
    p.hull([(2.45, -.12, .24, .24), (2.25, -.12, .36, .36), (1.4, -.12, .38, .38), (.2, -.12, .3, .32), (-.9, -.1, .08, .12)], x0=1.95); p.radial(2.48, -.12, .26, 1.95); p.prop(2.55, 1.05, -.12, 1.95, 3, .16)
    if not far:
        for q in (-1, 1): p.v.box((q * 1.95 - .5, -.45, .1), (q * 1.95 - .38, -.33, 1.1), 'plasticBlack')
    p.wing(2.3, .36, -3.45, 1.15, .1, curl=.1, flap=(0, 2.2, .52), name='elev'); p.fin([(-3.4, -.05), (-3.75, .95), (-4.0, 1.15), (-4.5, 1.15), (-4.72, .7), (-4.65, -.1), (-4.0, -.3)], -4.2, x0=2.25)
    p.lamps([5.85, .16, .5], [0, .3, -4.42], [0, -.35, 3.4], [1.95, -.4, .4], [0, .15, -4.35])
both(twin)

# ——— the racer: all engine, stub wings, and a seat for somebody small ———
def racer(far):
    p = Plane('racer', 5, (3.6, -1.3, 1.5, -3.5, 3.4), far=far)
    p.hull([(2.75, 0, .4, .4), (2.6, 0, .53, .53), (1.9, 0, .58, .6), (.9, .02, .52, .6), (-.4, .06, .4, .54), (-1.8, .1, .22, .36), (-3.1, .14, .06, .2)], pw=2.1); p.prop(2.76, 1.12, blades=3, spin=.36)
    if not far: p.v.fn((-.6, -.6, 2.5), (.6, .6, 2.78), lambda x, y, z: (np.hypot(x, y) > .37) & (np.hypot(x, y) < .47), 'carGap')
    p.hull([(-.1, .5, .16, .05), (-.4, .64, .25, .26), (-.95, .66, .25, .26), (-1.9, .5, .14, .12), (-2.8, .34, .05, .04)], pw=2.2); p.v.fn((-.4, .6, -1.05), (.4, 1.1, -.2), lambda x, y, z: (np.abs(z + .62) > .04), 'carGlass', only=PAINT)
    p.wing(3.4, -.2, 1.3, 1.6, .2, dih=.03, tip=.85, sweep=.05, curl=.5, flap=(1.7, 3.0, .74)); p.bar((.5, -.3, 1.1), (.98, -.72, 1.15), .07, PAINT, True); p.wheel(1.0, -.95, 1.2, .24, .12, spat=True)
    if not far:
        for q in (-1, 1): [p.v.box((min(q * .5, q * .62), -.12, 1.72 - i * .2), (max(q * .5, q * .62), -.02, 1.86 - i * .2), 'steel') for i in range(4)]
    p.wing(1.3, .16, -2.3, .85, .08, tip=.6, curl=.35, flap=(0, 1.4, .5), name='elev'); p.fin([(-1.9, .3), (-2.7, 1.05), (-2.95, 1.12), (-3.3, .95), (-3.35, .0), (-2.6, .0)], -2.85); p.bar((0, 0, -2.9), (0, -.2, -3.1), .05, 'rubber')
    p.lamps([3.35, -.1, .75], [0, .5, -3.36], [0, -.4, 2.6], [.55, -.14, 1.1], [0, -.06, -3.1])
both(racer)

# ——— the ultralight: a kite with a lawnmower engine and somebody sitting in the open ———
def ultra(far):
    p = Plane('ultra', 6, (4.7, -1.7, 1.5, -3.6, 2.2), far=far)
    p.wing(4.5, .82, .95, 1.5, .12, dih=.055, tip=1.25, sweep=.08, curl=.35, flap=(2.6, 4.1, .76)); t = .032
    p.bar((0, .72, .9), (0, .3, -3.3), .05); p.bar((0, .72, .8), (0, -.95, 1.35), t); p.bar((0, -.95, 1.35), (0, -.95, -.5), .04); p.bar((0, -.95, -.5), (0, .66, -.3), t); p.bar((0, -.95, 1.35), (0, -.6, 1.75), .04); p.bar((.1, -.92, .1), (2.6, .9, .55), t, 'steel', True); p.bar((.1, -.92, .1), (2.6, .9, -.25), t, 'steel', True)
    p.v.box((-.26, -.9, -.3), (.26, -.78, .32), 'cognacLeather'); p.v.box((-.24, -.8, -.42), (.24, -.05, -.3), 'cognacLeather'); p.pilot(0, -.3, -.12)
    if not far: p.bar((.12, -.68, .0), (.14, -.66, .6), .07, 'taupeLeather', True); p.bar((.14, -.66, .6), (.14, -1.0, .95), .06, 'taupeLeather', True); p.bar((0, -.95, .7), (0, -.35, .5), .02); p.bar((.2, -.35, -.05), (.05, -.35, .48), .05, 'taupeLeather', True)
    p.hull([(1.95, -.72, .05, .05), (1.7, -.72, .28, .22), (1.35, -.74, .34, .26), (1.05, -.86, .3, .1)], pw=2.4)
    p.v.box((-.2, .32, -.75), (.2, .66, -.42), 'plasticBlack'); p.v.box((-.3, .44, -.7), (.3, .56, -.48), 'steel'); p.v.ball((0, .1, -.55), (.16, .2, .22), 'plasticWhite')
    if not far: p.k['props'].append([0, .44, -.95, .82, 3])
    p.v.box((-.07, .37, -.95), (.07, .51, -.72), 'steel'); p.bar((.1, -.95, -.35), (.8, -1.12, -.4), t, both=True); p.wheel(.85, -1.2, -.4, .24, .1); p.wheel(0, -1.2, 1.35, .22, .1, both=False)
    p.wing(1.45, .3, -2.35, .95, .07, curl=.3, flap=(0, 1.5, .5), name='elev'); p.fin([(-2.2, .3), (-2.6, 1.05), (-2.8, 1.15), (-3.35, 1.05), (-3.45, .1), (-2.8, -.35), (-2.6, .1)], -2.85)
    p.lamps([4.45, 1.05, .1], [0, .5, -3.46], [0, -.7, 1.9], [0, .1, -.8], [0, -.1, -3.2])
both(ultra)

# ——— the flying boat: a hull that sits in the water and an engine up on a stalk ———
def boat(far):
    p = Plane('boat', 7, (6.0, -1.5, 2.2, -4.6, 3.6), B=.07, far=far)
    p.hull([(3.3, -.2, .1, .12), (3.0, -.26, .32, .3), (2.2, -.3, .56, .5), (1.0, -.26, .64, .6), (-.2, -.24, .6, .56), (-.3, -.16, .56, .46), (-2.2, .12, .28, .32), (-4.2, .42, .08, .18)], pw=3)
    g = lambda lo, hi, f: p.v.fn(lo, hi, f, 'carGlass', only=PAINT); p.hull([(2.05, .24, .4, .04), (1.6, .34, .5, .24), (.6, .36, .5, .26), (-.4, .22, .3, .08)], pw=3.4); g((-.7, .2, .5), (.7, .62, 2.1), lambda x, y, z: (np.abs(z - 1.12) > .05) & (y > .22) & (y < .53))
    p.wing(5.8, 1.0, 1.4, 1.75, .24, tip=1.4, sweep=.03, curl=.8, flap=(3.2, 5.2, .74)); p.bar((.35, .35, .9), (.5, .95, .9), .05, PAINT, True); p.bar((.35, .3, -.1), (.5, .95, .1), .05, PAINT, True); p.bar((.55, -.3, .4), (3.0, .95, .6), .045, PAINT, True)
    p.hull([(1.75, 1.5, .26, .26), (1.6, 1.5, .38, .38), (.6, 1.5, .4, .4), (-.6, 1.42, .1, .14)]); p.radial(1.78, 1.5, .28); p.prop(1.85, 1.1, 1.5, blades=3, spin=.15); p.bar((0, 1.0, .9), (0, 1.3, .9), .16, PAINT)
    p.hull([(1.7, -.5, .05, .05), (1.4, -.52, .16, .14), (.4, -.52, .17, .16), (-.4, -.46, .05, .06)], x0=4.6); p.bar((4.6, -.4, .9), (4.6, 1.0, .9), .05, PAINT, True)
    p.wing(2.0, .78, -3.0, 1.15, .1, curl=.6, flap=(0, 2.1, .52), name='elev'); p.fin([(-2.7, .4), (-3.3, 1.35), (-3.7, 1.6), (-4.2, 1.5), (-4.45, .9), (-4.35, .2), (-3.5, .25)], -3.8)
    p.lamps([5.75, 1.04, .6], [0, .9, -4.48], [0, -.1, 3.2], [.4, 1.3, .2], [0, .36, -4.3])
both(boat)

# ——— the triplane: three short wings and a great deal of nerve ———
def tri(far):
    p = Plane('tri', 8, (3.9, -1.5, 2.0, -3.3, 2.7), far=far)
    p.hull([(2.15, 0, .5, .5), (2.05, 0, .54, .54), (1.5, 0, .54, .55), (1.3, 0, .46, .54), (0, .03, .42, .52), (-1.4, .1, .3, .36), (-3.0, .18, .07, .16)], pw=2.8); p.radial(2.2, 0, .47); p.prop(2.26, 1.12, spin=.13)
    p.wing(3.65, 1.35, 1.55, 1.05, .14, curl=.45, flap=(2.0, 3.3, .72)); p.wing(3.3, .52, 1.4, 1.0, .14, curl=.45, root=.3); p.wing(3.0, -.36, 1.25, 1.0, .14, curl=.45)
    p.bar((2.35, -.3, .85), (2.35, 1.35, 1.15), .05, PAINT, True); p.bar((.36, .5, 1.1), (.42, 1.32, 1.2), .035, 'steel', True)
    if not far: p.v.fn((-.5, .3, -.95), (.5, .8, -.2), lambda x, y, z: (x / .28) ** 2 + ((z + .56) / .33) ** 2 < 1, None); p.v.fn((-.3, .5, -.28), (.3, .74, -.1), lambda x, y, z: np.abs(x) < .2, 'carGlass')
    p.pilot(0, .42, -.6); p.bar((.3, -.4, 1.2), (.72, -.98, 1.15), .035, both=True); p.bar((.3, -.4, .5), (.72, -.98, 1.1), .03, both=True); p.wing(.7, -1.0, 1.35, .45, .08, curl=.05); p.wheel(.78, -1.02, 1.12, .33, .12); p.bar((0, 0, -2.6), (0, -.25, -2.95), .045, 'rubber')
    p.wing(1.35, .28, -2.1, .95, .07, curl=.7, flap=(0, 1.5, .55), name='elev'); p.fin([(-2.45, .25), (-2.6, .75), (-2.85, .95), (-3.12, .8), (-3.22, .4), (-3.1, .0), (-2.7, -.05)], -2.62)
    p.lamps([3.6, 1.4, 1.0], [0, .5, -3.2], [0, -.35, 2.1], [.5, -.4, 1.3], [0, -.05, -3.05])
both(tri)

rounds(s, [PAINT, 'carGlass'], (2.2, 1.6, 2.6))
s.extra['kinds'] = kinds; s.extra['far'] = FAR
s.finish()
