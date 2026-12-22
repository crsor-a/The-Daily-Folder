"""Seats, tables, storage, beds, a kitchen and a bathroom. All stand on `at` and face +z before turning."""
import numpy as np
from smooth import *
from .shapes import *

# ——— soft seats ———
def arc_sofa(s, at, turn, R=1.35, span=150, b=.01, mat='boucle', part=''):
    """A low curved sofa. It opens towards +z before turning."""
    e = R + .62; v = s.vol((-e, 0, -e), (e, .78, e), b, turn=turn, at=at, part=part, soft=.05); sp = np.radians(span)
    def g(c, h, r):
        def f(x, y, z): q = np.hypot(x, z); a = np.arctan2(x, -z) * R; return soft(a, y, q, c, h, r)
        return f
    ln = R * sp / 2; v.fn((-e, .06, -e), (e, .3, e), g((0, .2, R), (ln, .12, .46), .05), mat)
    for i in range(3): L = ln * 2 / 3; v.fn((-e, .26, -e), (e, .5, e), g((-ln + L * (i + .5), .375, R - .06), (L / 2 - .008, .085, .4), .07), mat)
    v.fn((-e, .2, -e), (e, .78, e), g((0, .48, R + .34), (ln, .26, .13), .12), mat); v.fn((-e, 0, -e), (e, .06, e), g((0, .03, R), (ln - .1, .04, .3), .01), 'dark'); return v

def sofa(s, at, turn, w=2.3, b=.01, mat='sandWool', part=''):
    """A straight low one, facing +z before turning."""
    v = s.vol((-w / 2 - .04, 0, -.52), (w / 2 + .04, .76, .52), b, turn=turn, at=at, part=part, soft=.05); bx = lambda c, h, r: (lambda x, y, z: soft(x, y, z, c, h, r)); A, B = (-w / 2, .04, -.5), (w / 2, .76, .5)
    v.fn(A, B, bx((0, .2, 0), (w / 2, .12, .47), .04), mat); v.fn(A, B, bx((0, .44, -.36), (w / 2, .28, .13), .1), mat)
    for q in (-1, 1): v.fn(A, B, bx((q * w / 4, .375, .08), (w / 4 - .008, .085, .39), .06), mat); v.fn(A, B, bx((q * w / 4, .56, -.18), (w / 4 - .02, .17, .1), .09), mat)
    v.box((-w / 2 + .1, 0, -.4), (w / 2 - .1, .08, .4), 'dark'); return v

def tub_chair(s, at, turn, b=.00625, mat='cognacLeather', part=''):
    """A tub chair: one curved shell wrapped round a cushion. Faces +z before turning."""
    v = s.vol((-.42, 0, -.42), (.42, .74, .42), b, turn=turn, at=at, part=part, soft=.045); v.cyl((0, 0), .2, 0, .04, 'bronzeDark'); v.cyl((0, 0), .05, .04, .14, 'bronzeDark')
    v.fn((-.42, .12, -.42), (.42, .74, .42), lambda x, y, z: soft(np.maximum(np.hypot(x, z) - .32, -.32), y, 0, (0, .25, 0), (.08, .13, .1), .05), mat)
    top = lambda x, z: .72 - .16 * np.clip((z + .12) / .5, 0, 1) ** 1.5
    v.fn((-.42, .12, -.42), (.42, .74, .42), lambda x, y, z: (np.abs(np.hypot(x, z) - .345) < .055 + .012 * np.sin(np.clip((y - .1) / .6, 0, 1) * 3.1)) & (y < top(x, z)) & (np.degrees(np.arctan2(np.abs(x), -z)) < 128), mat)
    v.fn((-.3, .34, -.3), (.3, .5, .4), lambda x, y, z: soft(np.hypot(x, z - .02), y, 0, (0, .41, 0), (.28, .07, .1), .06), mat); return v

def dining_chair(s, at, turn, part='', mat='charcoalWool', b=.00625):
    """A dining armchair: a low curved shell on a slim bronze base. Seat .46 high; faces +z before turning."""
    v = s.vol((-.3, 0, -.32), (.3, .82, .3), b, turn=turn, at=at, part=part, light=.04, soft=.035); v.box((-.2, 0, -.2), (.2, .02, .2), 'bronzeDark'); v.cyl((0, 0), .028, .02, .3, 'bronzeDark')
    v.fn((-.3, .28, -.32), (.3, .5, .3), lambda x, y, z: soft(x, y, z, (0, .39, .0), (.255, .085, .265), .06), mat)
    R = lambda x, z: (np.abs(x / .27) ** 2.6 + np.abs((z + .01) / .29) ** 2.6) ** (1 / 2.6); top = lambda z: .80 - .17 * np.clip((z + .16) / .34, 0, 1) ** 1.3
    v.fn((-.3, .3, -.32), (.3, .82, .3), lambda x, y, z: (np.abs(R(x, z) - .94) < .085) & (y < top(z) - .02 * np.clip((R(x, z) - .94) / .085, 0, 1) ** 2) & (y > .33) & (z < .17), mat); return v

def armchair(s, at, turn=0, mat='rustVelvet', legs='smokedOak', b=.00625, part=''):
    """A high-backed reading chair with wings and wooden feet."""
    v = s.vol((-.42, 0, -.45), (.42, 1.06, .45), b, turn=turn, at=at, part=part, soft=.045); bx = lambda c, h, r: (lambda x, y, z: soft(x, y, z, c, h, r)); A, B = (-.42, 0, -.45), (.42, 1.06, .45)
    v.fn(A, B, bx((0, .25, .02), (.36, .1, .38), .04), mat); v.fn(A, B, lambda x, y, z: soft(x, y, z + (y - .3) * .16, (0, .66, -.25), (.34, .39, .09), .08), mat)
    for q in (-1, 1): v.fn(A, B, bx((q * .34, .44, .03), (.065, .15, .37), .06), mat); v.fn(A, B, lambda x, y, z: soft(x, y, z + (y - .3) * .16, (q * .345, .78, -.14), (.045, .2, .14), .045), mat)
    v.fn(A, B, bx((0, .42, .08), (.265, .08, .33), .06), mat)
    for x in (-.32, .32):
        for z in (-.3, .34): v.cyl((x, z), .02, 0, .16, legs, .027)
    return v
def wing_bench(s, at, turn=0, w=1.6, mat='greenVelvet', base='smokedOak', back=.95, part=''):
    """A restaurant banquette: a buttoned back and one long seat. Put its back to a wall."""
    v = s.vol((-w / 2, 0, -.3), (w / 2, back, .32), .01, turn=turn, at=at, part=part, soft=.04); v.box((-w / 2, 0, -.28), (w / 2, .3, .24), base); v.box((-w / 2, 0, .2), (w / 2, .08, .32), None); rounded(v, (-w / 2, .3, -.28), (w / 2, .46, .3), .05, mat); n = max(1, round(w / .4)); k = w / n
    for i in range(n): rounded(v, (-w / 2 + i * k + .004, .42, -.3), (-w / 2 + (i + 1) * k - .004, back, -.14), .06, mat)
    return v

# ——— hard seats ———
def wooden_chair(s, at, turn=0, mat='oak', seat=None, part='', b=.00625):
    """A plain chair with a slatted back."""
    v = s.vol((-.23, 0, -.26), (.23, .88, .25), b, turn=turn, at=at, part=part, light=.03); v.box((-.215, .44, -.22), (.215, .465, .23), seat or mat); tl = lambda y: -.205 - max(0, y - .44) * .1
    for q in (-1, 1):
        v.box((q * .2 - .016, 0, .19), (q * .2 + .016, .44, .222), mat); v.fn((-.23, 0, -.26), (.23, .88, -.1), lambda x, y, z: (np.abs(x - q * .2) < .016) & (np.abs(z + .205 + np.maximum(0, y - .44) * .1) < .016), mat); v.box((q * .2 - .01, .16, -.2), (q * .2 + .01, .185, .2), mat)
    v.box((-.2, .4, .195), (.2, .44, .215), mat); v.box((-.2, .4, -.215), (.2, .44, -.195), mat)
    for y in (.56, .67, .78): v.fn((-.2, y, -.26), (.2, y + .065, -.1), lambda x, yy, z: np.abs(z + .205 + (yy - .44) * .1) < .008, mat)
    return v
def stool(s, at, h=.65, r=.17, seat='cognacLeather', leg='smoothBlack', part=''):
    """A round stool: .45 for a table, .65 for a kitchen counter, .75 for a bar."""
    x, y, z = at; v = s.vol((-r - .01, h - .07, -r - .01), (r + .01, h, r + .01), .00625, at=at, soft=.03, part=part, bottom=True, light=.03); v.fn((-r, h - .07, -r), (r, h, r), lambda a, b_, c: soft(np.maximum(np.hypot(a, c) - r + .03, -.03), b_, 0, (0, h - .035, 0), (.03, .033, .05), .025), seat); k = []
    for i in range(4): a = np.pi / 4 + i * np.pi / 2; k.append(rod((x + r * 1.02 * np.cos(a), y, z + r * 1.02 * np.sin(a)), (x + r * .6 * np.cos(a), y + h - .06, z + r * .6 * np.sin(a)), .011, seg=10))
    q = r * (.6 + .42 * (1 - .3)); p = [(x + q * np.cos(a), y + h * .3, z + q * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 33)]; s.smooth(leg, join(k + [rod(a, b, .008, seg=8) for a, b in zip(p, p[1:])]), part=part); return v
def bench(s, at, turn=0, w=1.4, mat='oak', h=.45, d=.34): v = s.vol((-w / 2, 0, -d / 2), (w / 2, h, d / 2), .01, turn=turn, at=at); v.box((-w / 2, h - .045, -d / 2), (w / 2, h, d / 2), mat); [v.box((q * (w / 2 - .14) - .03, 0, -d / 2 + .03), (q * (w / 2 - .14) + .03, h - .045, d / 2 - .03), mat) for q in (-1, 1)]; v.box((-w / 2 + .14, .16, -.02), (w / 2 - .14, .22, .02), mat); return v
def desk_chair(s, at, turn=0, mat='charcoalWool', part=''):
    """An office chair on five castors."""
    x, y, z = at; v = s.vol((-.26, .4, -.29), (.26, .96, .27), .00625, turn=turn, at=at, part=part, soft=.035, bottom=True); rounded(v, (-.25, .42, -.23), (.25, .5, .26), .04, mat); v.fn((-.24, .54, -.29), (.24, .96, -.1), lambda a, b, c: soft(a, b, c - .22 * a * a * 2, (0, .75, -.23), (.22, .21, .035), .035), mat); P = lambda *p: spot_at(at, turn, p)
    k = [rod(P(0, .1, 0), P(0, .42, 0), .02, seg=14), rod(P(0, .44, -.2), P(0, .72, -.27), .016, seg=10)]; w = []
    for i in range(5): a = i * 2 * np.pi / 5 + .3; e = (.28 * np.cos(a), .065, .28 * np.sin(a)); k.append(rod(P(0, .1, 0), P(*e), .017, .012, seg=10)); w.append(rod(P(e[0] - .015 * np.sin(a), .028, e[2] + .015 * np.cos(a)), P(e[0] + .015 * np.sin(a), .028, e[2] - .015 * np.cos(a)), .028, seg=16))
    s.smooth('smoothSteel', join(k), part=part); s.smooth('smoothBlack', join(w), part=part); return v

# ——— tables ———
def drum_table(s, at, r=.34, h=.38, mat='travertine', b=.005, turn=0):
    """A round stone or metal side table. Returns the middle of its top."""
    v = s.vol((-r - .02, 0, -r - .02), (r + .02, h, r + .02), b, turn=turn, at=at, light=.02, soft=.03); v.cyl((0, 0), r - .03, 0, h - .04, mat); v.cyl((0, 0), r, h - .05, h, mat); return (at[0], at[1] + h, at[2])

def table(s, at, turn=0, w=1.6, d=.8, h=.75, top='oak', legs=None, thick=.03, leg=.05, b=.01, part=''):
    """A plain rectangular table. h: .75 to eat at, .45 for coffee. Returns the middle of its top."""
    v = s.vol((-w / 2, 0, -d / 2), (w / 2, h, d / 2), b, turn=turn, at=at, part=part, light=.03); v.box((-w / 2, h - thick, -d / 2), (w / 2, h, d / 2), top); i = .04; m = legs or top; v.box((-w / 2 + i + .01, h - thick - .07, -d / 2 + i + .01), (w / 2 - i - .01, h - thick, d / 2 - i - .01), m); v.box((-w / 2 + i + .03, h - thick - .07, -d / 2 + i + .03), (w / 2 - i - .03, h - thick, d / 2 - i - .03), None)
    for x in (-1, 1):
        for z in (-1, 1): a, c = x * (w / 2 - i - leg / 2), z * (d / 2 - i - leg / 2); v.box((a - leg / 2, 0, c - leg / 2), (a + leg / 2, h - thick, c + leg / 2), m)
    return (at[0], at[1] + h, at[2])
def round_table(s, at, r=.55, h=.74, top='whiteMarble', leg='smoothBlack', b=.00625, part=''):
    """A café table on one leg. Returns the middle of its top."""
    x, y, z = at; v = s.vol((-r - .01, h - .03, -r - .01), (r + .01, h, r + .01), b, at=at, light=.025, bottom=True, part=part); v.cyl((0, 0), r, h - .03, h, top); s.smooth(leg, lathe([(0, 0), (r * .5, 0), (r * .5, .012), (.05, .03), (.028, .06), (.026, h - .09), (.07, h - .035), (r * .4, h - .03)], 40).move(at), part=part); return (x, y + h, z)
def dining_table(s, at, turn=0, w=2.2, d=.95, h=.75, top='walnut', base='bronzeDark', b=.00625, part=''):
    """A long table with soft corners on two solid feet. Returns the middle of its top."""
    v = s.vol((-w / 2, 0, -d / 2), (w / 2, h, d / 2), b, turn=turn, at=at, part=part, light=.025); r = .14; E = lambda g: (lambda x, y, z: np.hypot(np.maximum(np.abs(x) - (w / 2 - g - r), 0), np.maximum(np.abs(z) - (d / 2 - g - r), 0)) < r); v.fn((-w / 2, h - .035, -d / 2), (w / 2, h, d / 2), E(0), top); v.fn((-w / 2, h - .05, -d / 2), (w / 2, h - .035, d / 2), E(.02), base)
    for q in (-1, 1): v.fn((-w / 2, 0, -d / 2), (w / 2, h - .05, d / 2), lambda x, y, z: ((x - q * w * .29) / .13) ** 2 + (z / (d * .32)) ** 2 < 1, base)
    return (at[0], at[1] + h, at[2])
def desk(s, at, turn=0, w=1.4, d=.7, mat='walnut', drawers=True, handle='bronze', leg='blackSteel'):
    """A writing desk with a stack of drawers on its right. You sit on the +z side before turning. Returns the middle of its top."""
    h = .75; v = s.vol((-w / 2, 0, -d / 2), (w / 2, h, d / 2 + .01), .01, turn=turn, at=at, light=.03); v.box((-w / 2, h - .03, -d / 2), (w / 2, h, d / 2), mat); v.box((-w / 2 + .04, .3, -d / 2 + .02), (w / 2 - .04, h - .03, -d / 2 + .04), mat)
    for x in ((-1,) if drawers else (-1, 1)):
        for z in (-1, 1): v.box((x * (w / 2 - .05) - .015, 0, z * (d / 2 - .05) - .015), (x * (w / 2 - .05) + .015, h - .03, z * (d / 2 - .05) + .015), leg)
        v.box((x * (w / 2 - .05) - .015, .04, -d / 2 + .05), (x * (w / 2 - .05) + .015, .07, d / 2 - .05), leg)
    if drawers:
        x0, x1 = w / 2 - .46, w / 2 - .03; v.box((x0, .06, -d / 2 + .03), (x1, h - .03, d / 2 - .03), mat); v.box((x0 + .02, 0, -d / 2 + .06), (x1 - .02, .06, d / 2 - .06), 'dark')
        for i, (a, c) in enumerate(((.08, .34), (.36, .53), (.55, .7))): v.box((x0 + .01, a, d / 2 - .03), (x1 - .01, c, d / 2 - .01), mat); v.box(((x0 + x1) / 2 - .06, c - .05, d / 2 - .01), ((x0 + x1) / 2 + .06, c - .035, d / 2 + .005), handle)
    return (at[0], at[1] + h, at[2])

# ——— storage ———
def bookcase(s, at, turn=0, w=1.0, h=2.0, d=.3, shelves=5, mat='oak', full=.85, seed=1, books=True):
    """Shelves with books on, unevenly, and gaps where things have been taken out. Its back goes to the wall. Returns where each shelf is (heights)."""
    v = s.vol((-w / 2, 0, -d / 2), (w / 2, h, d / 2), .01, turn=turn, at=at, light=.03); v.box((-w / 2, 0, -d / 2), (w / 2, h, d / 2), mat); v.box((-w / 2 + .02, .1, -d / 2 + .02), (w / 2 - .02, h - .02, d / 2), None); v.box((-w / 2 + .02, 0, d / 2 - .04), (w / 2 - .02, .08, d / 2), None); gap = (h - .12) / shelves; rng = np.random.default_rng(seed); ys = []
    M = ['paintedNavy', 'cognacLeather', 'paintedGreen', 'linen', 'enamelRed', 'charcoalWool', 'canvas', 'paintedBlack', 'plasterClay', 'paintedRed', 'plasterBlue', 'label']
    for i in range(shelves):
        y = .1 + i * gap; v.box((-w / 2 + .02, y - .02, -d / 2 + .02), (w / 2 - .02, y, d / 2 - .01), mat); ys.append(y)
        if not books: continue
        x = -w / 2 + .03
        while x < w / 2 - .07:
            if rng.random() > full: x += float(rng.uniform(.06, .2)); continue
            for _ in range(int(rng.integers(3, 9))):
                t = float(rng.choice([.02, .02, .03, .03, .04])); H = min(gap - .05, float(rng.choice([.18, .2, .22, .24, .27]))); D = float(rng.choice([.14, .16, .18])); m = M[int(rng.integers(len(M)))]
                if x + t > w / 2 - .03: break
                v.box((x, y, -d / 2 + .03), (x + t, y + H, -d / 2 + .03 + D), m); v.box((x, y + H - .06, -d / 2 + .02 + D), (x + t, y + H - .05, -d / 2 + .03 + D), 'bone' if rng.random() < .5 else m); x += t
    return ys
def sideboard(s, at, turn=0, w=1.6, h=.7, d=.42, mat='walnut', top=None, doors=4, leg='smoothBrass', handle='bronze'):
    """A low cabinet on thin legs. Returns the middle of its top."""
    v = s.vol((-w / 2, .16, -d / 2), (w / 2, h, d / 2 + .02), .01, turn=turn, at=at, light=.03, bottom=True); v.box((-w / 2, .16, -d / 2), (w / 2, h, d / 2), mat); k = (w - .04) / doors
    if top: v.box((-w / 2, h - .02, -d / 2), (w / 2, h, d / 2 + .01), top)
    v.box((-w / 2 + .02, .18, d / 2 - .01), (w / 2 - .02, h - .04, d / 2), 'dark')
    for i in range(doors): x = -w / 2 + .02 + i * k; v.box((x + .005, .18, d / 2 - .01), (x + k - .005, h - .04, d / 2), mat); hx = x + (k - .04 if i % 2 == 0 else .03); v.box((hx, .36, d / 2), (hx + .01, .5, d / 2 + .02), handle)
    s.smooth(leg, join([rod(spot_at(at, turn, (x * (w / 2 - .06), 0, z * (d / 2 - .05))), spot_at(at, turn, (x * (w / 2 - .12), .17, z * (d / 2 - .09))), .008, .013, seg=12) for x in (-1, 1) for z in (-1, 1)])); return (at[0], at[1] + h, at[2])
def wardrobe(s, at, turn=0, w=1.2, h=2.1, d=.58, mat='paintedWhite', handle='brass', part=''):
    v = s.vol((-w / 2 - .03, 0, -d / 2), (w / 2 + .03, h, d / 2 + .04), .01, turn=turn, at=at, part=part); v.box((-w / 2, 0, -d / 2), (w / 2, h, d / 2), mat); v.box((-w / 2 - .03, h - .06, -d / 2), (w / 2 + .03, h, d / 2 + .04), mat); v.box((-w / 2 - .01, 0, -d / 2), (w / 2 + .01, .1, d / 2 + .01), mat); n = max(2, round(w / .5)); k = w / n
    for i in range(n):
        x = -w / 2 + i * k; v.box((x, .12, d / 2 - .01), (x + .01, h - .08, d / 2), 'dark')
        for a, c in ((.2, .95), (1.05, h - .16)): v.box((x + .09, a, d / 2 - .01), (x + k - .08, c, d / 2), None); v.box((x + .11, a + .02, d / 2 - .01), (x + k - .1, c - .02, d / 2), mat)
        hx = x + (k - .05 if i % 2 == 0 else .04); v.box((hx, .98, d / 2), (hx + .015, 1.12, d / 2 + .02), handle)
    return v
def shelf(s, f, a, y, w=.9, d=.22, mat='oak', bracket='blackSteel'):
    """One shelf on a wall. Returns the middle of its top."""
    t = f.turn; at = f.pt(a, f.y0 + y, d / 2); v = s.vol((-w / 2, -.16, -d / 2), (w / 2, 0, d / 2), .01, turn=t, at=at, bottom=True, light=.03); v.box((-w / 2, -.03, -d / 2), (w / 2, 0, d / 2), mat)
    for q in (-1, 1): x = q * (w / 2 - .12); v.box((x - .01, -.16, -d / 2), (x + .01, -.03, -d / 2 + .01), bracket); v.box((x - .01, -.04, -d / 2), (x + .01, -.03, d / 2 - .04), bracket)
    return at
def crate(s, at, turn=0, w=.5, h=.3, d=.35, mat='pine'):
    v = s.vol((-w / 2, 0, -d / 2), (w / 2, h, d / 2), .01, turn=turn, at=at); v.box((-w / 2, 0, -d / 2), (w / 2, h, d / 2), mat); v.box((-w / 2 + .02, .02, -d / 2 + .02), (w / 2 - .02, h, d / 2 - .02), None); n = max(2, round(h / .1))
    for i in range(1, n): y = i * h / n; v.box((-w / 2, y - .01, -d / 2), (w / 2, y + .005, -d / 2 + .02), None); v.box((-w / 2, y - .01, d / 2 - .02), (w / 2, y + .005, d / 2), None); v.box((-w / 2, y - .01, -d / 2 + .03), (-w / 2 + .02, y + .005, d / 2 - .03), None); v.box((w / 2 - .02, y - .01, -d / 2 + .03), (w / 2, y + .005, d / 2 - .03), None)
    return v
def barrel(s, at, r=.3, h=.85, mat='oak', hoop='blackSteel'):
    """A wooden cask, standing."""
    v = s.vol((-r - .01, 0, -r - .01), (r + .01, h, r + .01), .01, at=at, soft=.03); R = lambda y: r * (.84 + .16 * np.sin(np.clip(y / h, 0, 1) * np.pi)); v.fn((-r, 0, -r), (r, h, r), lambda x, y, z: np.hypot(x, z) < R(y), mat); v.fn((-r, h - .03, -r), (r, h, r), lambda x, y, z: np.hypot(x, z) < R(h) - .025, None)
    for y in (.05, .2, h - .24, h - .09): v.fn((-r - .01, y, -r - .01), (r + .01, y + .04, r + .01), lambda x, yy, z: np.abs(np.hypot(x, z) - R(yy)) < .009, hoop)
    return v

# ——— sleeping ———
def bed(s, at, turn=0, w=1.6, l=2.05, frame='walnut', cover='linen', throw='charcoalWool', pillow='boucle', part=''):
    """A made bed: head at −z before turning, a folded throw across the foot."""
    v = s.vol((-w / 2 - .06, 0, -l / 2 - .08), (w / 2 + .06, 1.05, l / 2 + .05), .01, turn=turn, at=at, part=part, soft=.045); v.box((-w / 2 - .04, .12, -l / 2 - .02), (w / 2 + .04, .3, l / 2 + .03), frame); v.box((-w / 2 - .06, .12, -l / 2 - .08), (w / 2 + .06, 1.05, -l / 2 - .02), frame)
    for x in (-1, 1):
        for z in (-1, 1): v.box((x * (w / 2 - .04) - .03, 0, z * (l / 2 - .06) - .03), (x * (w / 2 - .04) + .03, .12, z * (l / 2 - .06) + .03), frame)
    p = pillow; rounded(v, (-w / 2, .3, -l / 2), (w / 2, .5, l / 2), .05, p); n = noise3(4); v.fn((-w / 2 - .04, .26, -l / 2 + .5), (w / 2 + .04, .62, l / 2 + .04), lambda x, y, z: soft(x, y + (n(x * 3.2, 0, z * 2.6) - .5) * .035, z, (0, .42, .27), (w / 2 + .03, .15, l / 2 - .25), .07), cover)
    v.fn((-w / 2 - .05, .28, l / 2 - .55), (w / 2 + .05, .64, l / 2 - .08), lambda x, y, z: soft(x, y + (n(x * 3.2, 0, z * 2.6) - .5) * .035, z, (0, .425, l / 2 - .31), (w / 2 + .045, .165, .21), .07), throw)
    for q in ((-1, 1) if w > 1.2 else (0,)): v.fn((-w / 2, .44, -l / 2), (w / 2, .8, -l / 2 + .5), lambda x, y, z: soft(x, y - (z + l / 2) * -.35, z, (q * w / 4, .68, -l / 2 + .24), (min(w / 2, .72) / 2 - .02, .075, .2), .07), p)
    return v

# ——— a kitchen ———
def kitchen(s, at, turn=0, units='ddsd', w=.6, front='paintedNavy', top='whiteMarble', handle='brass', h=.9, d=.62, part=''):
    """A run of kitchen units along a wall, one letter each, left to right: d door, w drawers, s sink, o oven and hob, g a gap for something of yours. Returns the middle of the worktop."""
    W = w * len(units); v = s.vol((-W / 2, 0, -d / 2), (W / 2, h + .02, d / 2 + .03), .01, turn=turn, at=at, light=.03, part=part); P = lambda *p: spot_at(at, turn, p)
    for i, u in enumerate(units):
        x0 = -W / 2 + i * w; x1 = x0 + w; f = d / 2 - .03
        if u != 'g': v.box((x0, .1, -d / 2), (x1, h - .03, f - .02), front); v.box((x0, .1, f - .02), (x1, h - .03, f - .01), 'dark'); v.box((x0, 0, -d / 2), (x1, .1, f - .07), 'dark')
        v.box((x0, h - .03, -d / 2), (x1, h, d / 2), top); v.box((x0, h, -d / 2), (x1, h + .02, -d / 2 + .02), top)
        def panel(y0, y1, hy=None): v.box((x0 + .005, y0, f - .02), (x1 - .005, y1, f), front); v.box((x0 + .07, y0 + .06, f - .01), (x1 - .07, y1 - .06, f), None) if y1 - y0 > .25 else None; (v.box(((x0 + x1) / 2 - .06, hy, f), ((x0 + x1) / 2 + .06, hy + .01, f + .02), handle) if hy else None)
        if u in 'ds': panel(.11, h - .04); hx = x1 - .05 if i % 2 == 0 else x0 + .04; v.box((hx, h - .24, f), (hx + .01, h - .1, f + .02), handle)
        if u == 'w': panel(.11, .39, .345); panel(.4, .64, .595); panel(.65, h - .04, .79)
        if u == 's':
            v.box((x0 + .06, h - .03, -d / 2 + .12), (x1 - .06, h, d / 2 - .1), None); v.box((x0 + .05, h - .19, -d / 2 + .11), (x1 - .05, h - .002, d / 2 - .09), 'steel'); v.box((x0 + .07, h - .17, -d / 2 + .13), (x1 - .07, h, d / 2 - .11), None); c = (x0 + x1) / 2; z = -d / 2 + .075; a = np.linspace(0, np.pi, 12); pt = [P(c, h + .24 + .07 * np.sin(k), z + .07 - .07 * np.cos(k)) for k in a]
            s.smooth('smoothBrass' if handle in ('brass', 'smoothBrass') else 'smoothSteel', join([rod(P(c, h, z), P(c, h + .24, z), .013, seg=14)] + [rod(p, q, .011, seg=10) for p, q in zip(pt, pt[1:])] + [rod(P(c, h + .24, z + .14), P(c, h + .2, z + .14), .012, seg=12), rod(P(c + .06, h, z), P(c + .06, h + .05, z), .011, seg=12), rod(P(c + .06, h + .045, z), P(c + .12, h + .06, z), .006, seg=8)]), part=part)
        if u == 'o':
            v.box((x0 + .005, .11, f - .02), (x1 - .005, h - .04, f), 'blackSteel'); v.box((x0 + .05, .22, f - .01), (x1 - .05, .62, f), None); v.box((x0 + .05, .22, f - .02), (x1 - .05, .62, f - .01), 'enamelBlack'); v.box((x0 + .05, .67, f), (x1 - .05, .685, f + .03), 'steel'); v.box((x0 + .03, h, -d / 2 + .06), (x1 - .03, h + .005, d / 2 - .06), 'enamelBlack'); rr = []
            for k in range(4): v.box((x0 + .1 + k * .12, .76, f), (x0 + .14 + k * .12, .8, f + .02), 'steel')
            for a, c in ((-.13, -.12), (.13, -.12), (-.13, .12), (.13, .12)):
                q = P((x0 + x1) / 2 + a, h + .01, c); rr.append(lathe([(0, 0), (.035, 0), (.035, .012), (0, .014)], 20).move(q)); [rr.append(block((-.095, .012, -.005), (.095, .024, .005)).move(q, turn + b)) for b in (0, 90)]
            s.smooth('smoothBlack', join(rr), part=part)
    return (at[0], at[1] + h, at[2])
def cupboards(s, f, a, w=1.8, y=1.45, h=.7, d=.33, front='paintedNavy', handle='brass', n=None, light=True):
    """Wall cupboards, with a strip of light underneath."""
    t = f.turn; at = f.pt(a, f.y0 + y, d / 2); v = s.vol((-w / 2, 0, -d / 2), (w / 2, h, d / 2 + .02), .01, turn=t, at=at, bottom=True, light=.03); v.box((-w / 2, 0, -d / 2), (w / 2, h, d / 2 - .02), front); v.box((-w / 2, .0, d / 2 - .02), (w / 2, h, d / 2 - .01), 'dark'); n = n or round(w / .45); k = w / n
    for i in range(n): x = -w / 2 + i * k; v.box((x + .005, 0, d / 2 - .02), (x + k - .005, h, d / 2), front); v.box((x + .07, .07, d / 2 - .01), (x + k - .07, h - .07, d / 2), None); hx = x + (k - .045 if i % 2 == 0 else .035); v.box((hx, .05, d / 2), (hx + .01, .17, d / 2 + .02), handle)
    if light: v.box((-w / 2 + .05, 0, -d / 2 + .04), (w / 2 - .05, .01, -d / 2 + .06), 'strip'); s.lamp('base', 'area', f.pt(a, f.y0 + y - .01, .06), way(t, (0, -1, .3)), (w * .9 if t in (0, 180) else .02, .02 if t in (0, 180) else w * .9), 120 * w, 2900)
def fridge(s, at, turn=0, mat='enamelCream', h=1.75, w=.62, d=.64, handle='steel'):
    """A round-shouldered one."""
    v = s.vol((-w / 2, 0, -d / 2), (w / 2, h, d / 2 + .06), .00625, turn=turn, at=at, soft=.02); r = .07; v.fn((-w / 2, .05, -d / 2), (w / 2, h, d / 2 - .05), lambda x, y, z: np.hypot(np.maximum(np.abs(x) - w / 2 + r, 0), np.maximum(y - h + r, 0)) < r, mat); v.fn((-w / 2, .09, d / 2 - .04), (w / 2, h, d / 2 + .02), lambda x, y, z: soft(x, y, z, (0, (h + .09) / 2, d / 2 - .02), (w / 2, (h - .09) / 2, .04), .035), mat); v.box((-w / 2, h * .68, d / 2 - .04), (w / 2, h * .68 + .01, d / 2 + .02), None); v.box((-w / 2 + .03, 0, -d / 2 + .04), (w / 2 - .03, .05, d / 2 - .06), 'dark')
    for y0, y1 in ((h * .68 - .28, h * .68 - .06), (h * .68 + .06, h * .68 + .2)): v.box((-w / 2 + .05, y0, d / 2 + .02), (-w / 2 + .07, y1, d / 2 + .05), handle); v.box((-w / 2 + .05, y0 + .02, d / 2 + .02), (-w / 2 + .07, y1 - .02, d / 2 + .035), None)
    return v

# ——— a bathroom ———
def bath(s, at, turn=0, w=.75, l=1.65, mat='enamelCream', inside='plasticWhite', feet='smoothBrass'):
    """A bath with a rolled edge, on four feet."""
    v = s.vol((-l / 2 - .04, .06, -w / 2 - .04), (l / 2 + .04, .62, w / 2 + .04), .01, turn=turn, at=at, soft=.04); R = lambda x, z, g: np.hypot(np.maximum(np.abs(x) - (l / 2 - g - .33), 0), z * .33 / (w / 2 - g)) / .33; k = lambda y: 1 - .16 * np.clip((.6 - y) / .5, 0, 1) ** 1.6; v.fn((-l / 2 - .04, .1, -w / 2 - .04), (l / 2 + .04, .6, w / 2 + .04), lambda x, y, z: R(x, z, 0) < k(y), mat); v.fn((-l / 2, .16, -w / 2), (l / 2, .62, w / 2), lambda x, y, z: R(x, z, .05) < k(y), None); v.fn((-l / 2, .15, -w / 2), (l / 2, .6, w / 2), lambda x, y, z: (R(x, z, .04) < k(y)) & ((R(x, z, .05) >= k(y)) | (y < .17)), inside); v.fn((-l / 2 - .04, .585, -w / 2 - .04), (l / 2 + .04, .615, w / 2 + .04), lambda x, y, z: (R(x, z, -.03) < 1) & (R(x, z, .045) > 1), inside)
    s.smooth(feet, join([lathe([(0, 0), (.028, 0), (.034, .02), (.022, .06), (.03, .12), (0, .13)], 16, 70).move(spot_at(at, turn, (x * (l / 2 - .34), 0, z * (w / 2 - .17)))) for x in (-1, 1) for z in (-1, 1)])); return v
def basin(s, at, turn=0, w=.55, d=.42, h=.85, mat='plasticWhite', tap='smoothSteel'):
    """A washbasin on a pedestal. Its back goes to the wall."""
    v = s.vol((-w / 2, 0, -d / 2), (w / 2, h, d / 2), .00625, turn=turn, at=at, soft=.035); v.fn((-.12, 0, -.12), (.12, h - .15, .12), lambda x, y, z: np.hypot(x, z * 1.15) < .075 + .035 * np.abs(y / (h - .15) * 2 - 1) ** 2, mat); rounded(v, (-w / 2, h - .17, -d / 2), (w / 2, h, d / 2), .05, mat); v.fn((-w / 2, h - .12, -d / 2 + .08), (w / 2, h, d / 2), lambda x, y, z: (x / (w / 2 - .05)) ** 2 + ((z - .035) / (d / 2 - .075)) ** 2 < np.clip((y - h + .125) / .12, 0, 1) ** .6, None); P = lambda *p: spot_at(at, turn, p)
    s.smooth(tap, join([rod(P(0, h, -d / 2 + .05), P(0, h + .1, -d / 2 + .05), .012, seg=12), rod(P(0, h + .095, -d / 2 + .045), P(0, h + .075, -d / 2 + .15), .01, seg=12)] + [rod(P(q, h, -d / 2 + .05), P(q, h + .035, -d / 2 + .05), .014, .01, seg=12) for q in (-.1, .1)])); return v
def toilet(s, at, turn=0, mat='plasticWhite', seat='walnut'):
    v = s.vol((-.2, 0, -.34), (.2, .82, .34), .00625, turn=turn, at=at, soft=.035); v.fn((-.2, 0, -.34), (.2, .4, .34), lambda x, y, z: (x / (.115 + .07 * np.clip((y - .1) / .3, 0, 1) ** 1.5)) ** 2 + ((z - .06) / (.2 + .07 * np.clip((y - .1) / .3, 0, 1) ** 1.5)) ** 2 < 1, mat); v.fn((-.2, .4, -.34), (.2, .435, .34), lambda x, y, z: (x / .185) ** 2 + ((z - .06) / .275) ** 2 < 1, seat); rounded(v, (-.19, .42, -.34), (.19, .8, -.17), .03, mat); rounded(v, (-.2, .77, -.34), (.2, .82, -.16), .02, mat); s.smooth('smoothSteel', lathe([(0, 0), (.02, 0), (.02, .012), (0, .014)], 20).move(spot_at(at, turn, (0, .82, -.25)))); return v

# ——— things with a screen or keys ———
def television(s, at, turn=0, w=1.2, stand=True):
    """at: the middle of its foot. The screen is a dark mirror until the game lays something on it (see screen())."""
    h = w * .5625; y = .09 if stand else 0; v = s.vol((-w / 2 - .01, y, -.02), (w / 2 + .01, y + h + .02, .02), .005, turn=turn, at=at, bottom=True, light=.04); v.fill('blackSteel'); v.box((-w / 2, y + .01, .015), (w / 2, y + h + .01, .02), 'enamelBlack')
    if stand: s.smooth('smoothBlack', join([slab(pill(w * .4, .2, .03), 0, .012), block((-.03, .01, -.03), (.03, .14, -.02))]).move(at, turn))
    s.screen('tv', spot_at(at, turn, (0, y + h / 2 + .01, .022)), turn, w, h)
def laptop(s, at, turn=0, open_=105, name='laptop'):
    """An open laptop. You sit on its +z side before turning."""
    w, d = .32, .22; t = open_ - 90; up = slab(pill(w, d, .012), -.004, .003).move((0, 0, -d / 2)).move((0, .012, -d / 2), 0, 1, 90 - t); s.smooth('smoothSteel', join([slab(pill(w, d, .012), 0, .014, .003), up]).move(at, turn)); keys = [block((x - .0085, .014, z - .008), (x + .0085, .0165, z + .008)) for z in np.arange(-.075, .02, .0195) for x in np.arange(-.13, .131, .02)]; s.smooth('smoothBlack', join(keys + [slab(pill(.105, .066, .004), .014, .0145).move((0, 0, .066))]).move(at, turn))
    a = np.radians(t); c = np.array((0, .012 + d / 2 * np.cos(a), -d / 2 - d / 2 * np.sin(a))); n = np.array((0, np.sin(a), np.cos(a))); s.smooth('screen', slab([(-w / 2 + .008, -d / 2 + .008), (w / 2 - .008, -d / 2 + .008), (w / 2 - .008, d / 2 - .012), (-w / 2 + .008, d / 2 - .012)], 0, .0008).move((0, 0, 0), 0, 1, 90 - t).move(tuple(c + n * .0036)).move(at, turn)); s.screen(name, spot_at(at, turn, tuple(c + n * .0052)), turn, w - .016, d - .02, tilt=90 - t)
def telephone(s, at, turn=0, mat='smoothBlack'):
    """An old one, with a handset and a cord."""
    body = [slab(pill(.17, .19, .03), 0, .02, .004), slab([(-.075, -.085), (.075, -.085), (.075, .07), (-.075, .07)], .02, .06, .02)]; hs = [rod((-.075, .108, -.03), (.075, .108, -.03), .013, seg=14)] + [lathe([(0, 0), (.028, 0), (.03, .012), (.02, .03), (0, .034)], 24).move((q * .078, .072, -.03)) for q in (-1, 1)]; cr = [block((q * .05 - .008, .055, -.045), (q * .05 + .008, .09, -.015)) for q in (-1, 1)]; a = np.linspace(0, 9 * 2 * np.pi, 160); c = [(-.1 - .012 * np.cos(k), .012 + .006 * np.sin(k), -.06 + i * .001) for i, k in enumerate(a)]
    s.smooth(mat, join(body + hs + cr + [rod(p, q, .0022, seg=5) for p, q in zip(c, c[1:])]).move(at, turn)); s.smooth('smoothBrass', join([lathe([(0, 0), (.045, 0), (.045, .004), (0, .005)], 32).move((0, .061, .02))]).move(at, turn)); s.smooth('smoothWhite', join([lathe([(0, 0), (.0075, 0), (0, .001)], 12).move((.031 * np.cos(k), .0655, .02 + .031 * np.sin(k))) for k in np.linspace(-.6, 4.4, 10)] + [lathe([(0, 0), (.014, 0), (0, .001)], 20).move((0, .066, .02))]).move(at, turn))
