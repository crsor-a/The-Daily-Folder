"""Things that grow, in pots and out of doors."""
import numpy as np
from smooth import *
from .shapes import *

def leaf(at, d, up, ln=.03, w=.008):
    """One narrow leaf, folded a little down the middle."""
    d = np.array(d, float); d /= np.linalg.norm(d); q = np.cross(d, up); q /= np.linalg.norm(q) + 1e-9; n = np.cross(q, d); a = np.array(at, float); p = []; f = []
    for s_ in (-1, 1):
        k = len(p); m = n + q * s_ * -.35; m /= np.linalg.norm(m); pts = [a, a + d * ln * .35 + q * s_ * w * .5 + n * w * .14, a + d * ln * .75 + q * s_ * w * .36 + n * w * .1, a + d * ln, a + d * ln * .5]; p += [(x, m) for x in pts]; f += [(k, k + 1, k + 4), (k + 1, k + 2, k + 4), (k + 2, k + 3, k + 4)]
    P = np.array([x for x, _ in p]); N = np.array([x for _, x in p]); I = np.array(f); return Mesh(np.concatenate([P, P]), np.concatenate([N, -N]), np.concatenate([I, I[:, ::-1] + len(P)]))

def olive_tree(s, at, h=2.4, seed=5, spread=.7):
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
    s.smooth('smoothBark', join(B)); s.smooth('smoothLeaf', join(L)); return len(L)

def cut_stems(s, at, stems, seed=3, ln=.032, r=.0028):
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
    s.smooth('smoothBark', join(B)); s.smooth('smoothLeaf', join(L))

def pot(s, at, r=.16, h=.26, mat='ceramic'):
    """A plant pot with soil in it. Returns where the plant goes."""
    s.smooth(mat, lathe(vessel([(0, 0), (r * .68, 0), (r * .72, h * .03), (r * .96, h * .9), (r, h * .92), (r, h)], r * .07), 44).move(at)); s.smooth('soil', lathe([(r * .92, h * .87), (r * .5, h * .89), (0, h * .9)], 28).move(at)); return (at[0], at[1] + h * .87, at[2])
def _blade(a, d, ln, w, droop=.6, n=7, fold=.3, up=(0, 1, 0)):
    """One long leaf that bends under its own weight."""
    p = np.array(a, float); d = np.array(d, float); d /= np.linalg.norm(d); L, R, M = [], [], []
    for i in range(n + 1):
        t = i / n; q = np.cross(d, up); q /= np.linalg.norm(q) + 1e-9; k = w * np.sin(np.pi * min(1, .12 + t * .88)) ** .7 * (1 if t < .999 else .02); nn = np.cross(q, d); M.append(p.copy()); L.append(p - q * k + nn * k * fold); R.append(p + q * k + nn * k * fold); p = p + d * ln / n; d = d - np.array((0, droop / n, 0)); d /= np.linalg.norm(d)
    P = np.concatenate([L, M, M, R]); m = n + 1; F = []
    for a_, b_ in ((0, m), (2 * m, 3 * m)): k = np.arange(n); F += [np.stack([a_ + k, a_ + k + 1, b_ + k], 1), np.stack([b_ + k, a_ + k + 1, b_ + k + 1], 1)]
    F = np.concatenate(F); g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); g *= np.sign(g @ np.array(up, float) + 1e-9)[:, None]; N = np.zeros_like(P); [np.add.at(N, F[:, j], g) for j in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; return Mesh(np.concatenate([P, P]), np.concatenate([N, -N]), np.concatenate([F, F[:, ::-1] + len(P)]))
def fern(s, at, n=22, ln=.38, seed=1, mat='smoothFern'):
    """A bushy fern: long arching fronds made of many small leaflets."""
    rng = np.random.default_rng(seed); L = []
    for i in range(n):
        a = i * 2.4 + rng.uniform(-.3, .3); e = rng.uniform(.35, 1.2); p = np.array(at, float); d = np.array((np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e))); k = ln * rng.uniform(.75, 1.15); m = 15
        for j in range(m): t = j / m; q = np.cross(d, (0, 1, 0)); q /= np.linalg.norm(q) + 1e-9; w = .058 * np.sin(np.pi * (.12 + .86 * t)) ** .8; [L.append(leaf(p, q * o + d * .55, (0, 1, 0), w, .015)) for o in ((-1, 1) if j > 1 else ())]; p = p + d * k / m; d = d - (0, 1.5 / m, 0); d /= np.linalg.norm(d)
    s.smooth(mat, join(L))
def snake_plant(s, at, n=13, h=.6, seed=2, mat='smoothFern'):
    """Stiff upright blades. Hard to kill, easy to place."""
    rng = np.random.default_rng(seed); s.smooth(mat, join([_blade(np.array(at) + (.06 * np.cos(i * 2.4) * (i / n) ** .5, 0, .06 * np.sin(i * 2.4) * (i / n) ** .5), (np.cos(i * 2.4) * .2 * (i / n + .2), 1, np.sin(i * 2.4) * .2 * (i / n + .2)), h * rng.uniform(.6, 1.05), .024, .04, 6, .35, up=(np.cos(i * 1.7), .01, np.sin(i * 1.7))) for i in range(n)]))
def palm(s, at, h=1.5, n=9, seed=3, mat='smoothFern', bark='smoothBark'):
    """A tall house palm: a few thin stems, each ending in a fan of arching leaves."""
    rng = np.random.default_rng(seed); B, L = [], []; at = np.array(at, float)
    for i in range(3):
        a = i * 2.1; q = at + (.03 * np.cos(a), 0, .03 * np.sin(a)); t = h * (.42 + .16 * i); d = np.array((np.cos(a) * .1, 1, np.sin(a) * .1)); e = q + d * t; B.append(bar(q, e, .013, .009, seg=8))
        for j in range(n): b = j * 2.4 + i; k = rng.uniform(.35, 1.25); L.append(_blade(e - (0, rng.uniform(0, .06), 0), (np.cos(b) * np.cos(k), np.sin(k), np.sin(b) * np.cos(k)), rng.uniform(.42, .62), .026, 1.1, 8, .4))
    s.smooth(bark, join(B)); s.smooth(mat, join(L))
def trailing(s, at, n=9, ln=.5, seed=4, mat='smoothFern'):
    """Ivy or pothos spilling over the edge of a shelf. at: where it starts."""
    rng = np.random.default_rng(seed); B, L = [], []
    for i in range(n):
        a = rng.uniform(0, 6.28); p = np.array(at, float); d = np.array((np.cos(a), .5, np.sin(a))); k = ln * rng.uniform(.4, 1); m = max(5, int(k / .03))
        for j in range(m): q = p + d / np.linalg.norm(d) * k / m; B.append(rod(p, q, .0016, seg=4)); p = q; d = d * (.72, 1, .72) - (0, .32, 0) + rng.normal(0, .06, 3); b = rng.uniform(0, 6.28); L.append(leaf(p, (np.cos(b), .15, np.sin(b)), (0, 1, 0), rng.uniform(.035, .055), .034))
    s.smooth(mat, join(B + L))
def flowers(s, at, n=9, h=.3, seed=5, petals='smoothRed', stem='smoothFern'):
    """Cut flowers, for a vase. at: the neck of the vase."""
    rng = np.random.default_rng(seed); S, P, C = [], [], []
    for i in range(n):
        a = i * 2.4; o = .32 * (i / n) ** .5; d = np.array((np.cos(a) * o, 1, np.sin(a) * o)); d /= np.linalg.norm(d); l = h * rng.uniform(.75, 1.1); e = np.array(at) + d * l; S.append(rod(at, e, .0018, seg=5)); S.append(leaf(np.array(at) + d * l * .5, d + (np.cos(a + 1), 0, np.sin(a + 1)), (0, 1, 0), .06, .02)); x = np.cross(d, (.3, .1, 1)); x /= np.linalg.norm(x); y = np.cross(d, x)
        for r, m, k in ((.034, 8, .25), (.024, 6, .8)):
            for j in range(m): b = j / m * 6.28 + r * 40; q = x * np.cos(b) + y * np.sin(b); P.append(leaf(e, q + d * k, d, r, r * .62))
        C.append(lathe([(0, -.004), (.006, 0), (.004, .006), (0, .008)], 10, 80).move(tuple(e)))
    s.smooth(stem, join(S)); s.smooth(petals, join(P)); s.smooth('soil', join(C))

# ——— out of doors ———
def tree(s, at, h=6.5, spread=2.1, seed=1, leaves='leaves', bark='barkRough', trunk=.16, b=.05, part='', bare=False, tb=.025):
    """A street or garden tree: a real trunk that forks, under a loose crown with sky showing through. leaves: 'leaves', 'autumnLeaves'. bare: winter.
    b, tb: the crown's blocks and the trunk's. A tree nobody gets near wants tb=.05: it saves some 8,000 triangles."""
    rng = np.random.default_rng(seed); at = np.array(at, float); limbs = []; tips = []
    def limb(p, d, l, r, lv):
        n = 6; q = p
        for i in range(n): e = q + d * l / n; limbs.append((q, e, r * (1 - .45 * i / n), r * (1 - .45 * (i + 1) / n))); q = e; d = d + rng.normal(0, .06 + .03 * lv, 3) + (0, .02, 0); d /= np.linalg.norm(d)
        if lv < (3 if bare else 2):
            k = int(rng.integers(3, 5)); a0 = rng.uniform(0, 6.28)
            for i in range(k): a = a0 + i * 6.28 / k + rng.uniform(-.3, .3); o = d * .75 + np.array((np.cos(a), .25, np.sin(a))) * rng.uniform(.55, .85); limb(q, o / np.linalg.norm(o), l * rng.uniform(.52, .72), r * .52, lv + 1)
        else: tips.append(q)
    limb(np.zeros(3), np.array((rng.uniform(-.04, .04), 1, rng.uniform(-.04, .04))), h * .36, trunk, 0); fine_ = [(a, e, r, q) for a, e, r, q in limbs if r < .045]; big = [k for k in limbs if k[2] >= .045]; P = np.concatenate([np.array([a, e]) for a, e, _, _ in big]); m = .3
    v = s.vol((P[:, 0].min() - m, 0, P[:, 2].min() - m), (P[:, 0].max() + m, P[:, 1].max() + m, P[:, 2].max() + m), tb, at=tuple(at), light=.08, soft=.06, part=part)
    for a, e, r, q in big: d = e - a; l2 = d @ d; lo, hi = np.minimum(a, e) - r - .03, np.maximum(a, e) + r + .03; v.fn(lo, hi, lambda x, y, z: (lambda t: (x - a[0] - d[0] * t) ** 2 + (y - a[1] - d[1] * t) ** 2 + (z - a[2] - d[2] * t) ** 2 < (r + (q - r) * t) ** 2)(np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l2, 0, 1)), bark)
    v.fn((-trunk * 2.2, 0, -trunk * 2.2), (trunk * 2.2, .35, trunk * 2.2), lambda x, y, z: np.hypot(x, z) < trunk * (1 + 1.0 * np.exp(-y * 9) * (.6 + .4 * np.cos(np.arctan2(z, x) * 5))), bark)
    if fine_: s.smooth('smoothBark', join([rod(tuple(a + at), tuple(e + at), r, q, seg=6) for a, e, r, q in fine_]), part=part)
    if bare: return v
    T = np.array(tips); c = T.mean(0); w = noise3(seed + 9); lo, hi = np.minimum(T.min(0), c - spread) - .5, np.maximum(T.max(0), c + spread) + .5; lo[1] = max(lo[1], h * .3); cr = s.vol(lo, hi, b, at=tuple(at + .008), light=.15, soft=.22, part=part); R = [(t, rng.uniform(.5, .78)) for t in T] + [(c + rng.normal(0, .35, 3) * spread, .6) for _ in range(5)]
    def crown(x, y, z):
        d = np.full(np.broadcast(x, y, z).shape, 9.)
        for t, r in R: d = np.minimum(d, np.sqrt((x - t[0]) ** 2 + ((y - t[1]) * 1.25) ** 2 + (z - t[2]) ** 2) / r)
        n = w(x * 3.1, y * 3.1, z * 3.1) * .6 + w(x * 7.7 + 3, y * 7.7, z * 7.7) * .4; return (d + (n - .5) * 1.5 < .93) & (n < .66)
    cr.fn(lo, hi, crown, leaves); from scipy.ndimage import label   # noise cuts bits of the crown loose: only leaves some branch reaches may stay
    lab, _ = label(cr.a > 0); reach = np.concatenate([np.linspace(a, e, 8) for a, e, _, _ in limbs]) - .008; near = np.unique(np.concatenate([reach + np.array(o) * b for o in np.ndindex(3, 3, 3)]) - b, axis=0); i = np.floor(near / b).astype(int) - cr.lo; i = i[((i >= 0) & (i < cr.n)).all(1)]
    held = np.unique(lab[i[:, 2], i[:, 1], i[:, 0]]); cr.a[~np.isin(lab, held[held > 0])] = 0; return v
def pine(s, at, h=7, r=1.5, seed=1, needles='pineNeedles', bark='barkRough', b=.05, part=''):
    """A conifer in ragged tiers."""
    rng = np.random.default_rng(seed); w = noise3(seed); t = s.vol((-.2, 0, -.2), (.2, h * .5, .2), .025, at=at, light=.08, soft=.05, part=part); t.cyl((0, 0), .14, 0, h * .5, bark, .08); v = s.vol((-r - .1, h * .12, -r - .1), (r + .1, h, r + .1), b, at=tuple(np.array(at, float) + .008), light=.15, soft=.2, part=part); n = int(h / .5)
    def f(x, y, z):
        q = (y - h * .13) / (h * .87); a = np.arctan2(z, x); k = q * n; tier = 1 - (k - np.floor(k)); e = r * (1 - q) ** .85 * (.52 + .48 * tier ** 1.4) * (.82 + .36 * w(np.cos(a) * 2.3 + 5, np.floor(k) * .7, np.sin(a) * 2.3 + 5)); d = np.hypot(x, z); g = w(x * 6, y * 6, z * 6); return (d < e) & (g < .72) & (d > e * .25 - .1)
    v.fn((-r - .1, h * .12, -r - .1), (r + .1, h, r + .1), f, needles); return v
def bush(s, at, r=.5, h=.8, seed=1, mat='hedge', b=.03, part=''):
    w = noise3(seed); v = s.vol((-r - .1, 0, -r - .1), (r + .1, h + .1, r + .1), b, at=at, light=.08, soft=.12, part=part); v.fn((-r - .1, 0, -r - .1), (r + .1, h + .1, r + .1), lambda x, y, z: np.sqrt((x / r) ** 2 + ((y - h * .42) / (h * .58)) ** 2 + (z / r) ** 2) + (w(x * 8, y * 8, z * 8) - .5) * .75 < .92, mat); return v
def hedge(s, at, turn=0, w=2.0, h=.9, d=.45, seed=1, mat='hedge', b=.03):
    """A clipped hedge, not quite flat."""
    n = noise3(seed); v = s.vol((-w / 2, 0, -d / 2 - .06), (w / 2, h + .06, d / 2 + .06), b, turn=turn, at=at, light=.08, soft=.1); v.fn((-w / 2, 0, -d / 2 - .06), (w / 2, h + .06, d / 2 + .06), lambda x, y, z: soft(x, y, z, (0, h / 2, 0), (w / 2, h / 2, d / 2), .06) & (n(x * 9, y * 9, z * 9) + .55 * np.minimum(np.minimum(h - y, d / 2 - np.abs(z)), w / 2 - np.abs(x)) / .08 > .34), mat); return v
def lawn(s, lo, hi, y=0.0, per=26, tall=.09, seed=1, kind='grass', where=None):
    """Real blades of grass over a patch of ground, bending in the wind. per: tufts in a square metre. where: a test on (x, z) for odd shapes."""
    rng = np.random.default_rng(seed); n = int((hi[0] - lo[0]) * (hi[1] - lo[1]) * per); p = np.stack([rng.uniform(lo[0], hi[0], n), np.full(n, y), rng.uniform(lo[1], hi[1], n)], 1); s.grass(p[where(p[:, 0], p[:, 2])] if where else p, kind, tall)
def leaf_litter(s, lo, hi, y=0.0, n=120, seed=1, mat='autumnLeaf'):
    """Fallen leaves lying about."""
    rng = np.random.default_rng(seed); s.smooth(mat, join([leaf((rng.uniform(lo[0], hi[0]), y + .006, rng.uniform(lo[1], hi[1])), (np.cos(a), rng.uniform(-.1, .1), np.sin(a)), (rng.normal(0, .3), 1, rng.normal(0, .3)), rng.uniform(.05, .09), .05) for a in rng.uniform(0, 6.28, n)]))
