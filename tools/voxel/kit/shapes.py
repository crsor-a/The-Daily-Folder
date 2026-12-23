"""Shapes the rest of the kit is built from."""
import numpy as np
from scene import WOODS
from smooth import Mesh, join, lathe, slab, rod, pipe

def soft(x, y, z, c, h, r):
    """A box with rounded edges. c centre, h half size, r how round."""
    q = [np.maximum(np.abs(p - o) - (k - r), 0) for p, o, k in zip((x, y, z), c, h)]; return q[0] ** 2 + q[1] ** 2 + q[2] ** 2 < r * r

def rounded(v, lo, hi, r, mat):
    """A block with rounded edges, from corner to corner."""
    lo, hi = np.array(lo, float), np.array(hi, float); return v.fn(lo, hi, lambda x, y, z: soft(x, y, z, (lo + hi) / 2, (hi - lo) / 2, r), mat)

def spot_at(at, turn, p):
    """Where a point measured from a piece's own middle ends up in the room."""
    a = np.radians(turn); return (at[0] + p[0] * np.cos(a) + p[2] * np.sin(a), at[1] + p[1], at[2] - p[0] * np.sin(a) + p[2] * np.cos(a))
def way(turn, d=(0, 0, 1)): return tuple(np.subtract(spot_at((0, 0, 0), turn, d), (0, 0, 0)))

class Face:
    """Draws on a wall as if it were flat: a runs along it, y up, d out of it."""
    def __init__(s, v, axis, at, side, y0=0.0): s.v, s.axis, s.at, s.side, s.y0 = v, axis, at, side, y0
    @property
    def turn(s): return {('z', 1): 0, ('z', -1): 180, ('x', 1): 90, ('x', -1): -90}[(s.axis, s.side)]      # which way something standing against it faces
    def box(s, a0, a1, y0, y1, d0, d1, mat):
        d0, d1 = sorted((s.at + s.side * d0, s.at + s.side * d1)); a0, a1 = sorted((a0, a1)); m = mat if mat else 0
        s.v.box((a0, y0, d0), (a1, y1, d1), m) if s.axis == 'z' else s.v.box((d0, y0, a0), (d1, y1, a1), m)
    def frame(s, a0, a1, y0, y1, w, d0, d1, mat):
        s.box(a0, a1, y0, y0 + w, d0, d1, mat); s.box(a0, a1, y1 - w, y1, d0, d1, mat); s.box(a0, a0 + w, y0, y1, d0, d1, mat); s.box(a1 - w, a1, y0, y1, d0, d1, mat)
    def portal(s, a0, a1, y0, y1, w, d0, d1, mat): s.box(a0 - w, a1 + w, y1, y1 + w, d0, d1, mat); s.box(a0 - w, a0, y0, y1, d0, d1, mat); s.box(a1, a1 + w, y0, y1, d0, d1, mat)
    def pt(s, a, y, d): return (a, y, s.at + s.side * d) if s.axis == 'z' else (s.at + s.side * d, y, a)
    def out(s): return (0, 0, s.side) if s.axis == 'z' else (s.side, 0, 0)
    @property
    def right(s): return s.side if s.axis == 'z' else -s.side                 # +1 if a grows to the right for someone looking at the wall
    def read(s, a, y, points): return [(a + s.right * x, y + h) for x, h in points]    # points drawn as you would read them, from (a, y)

def fins(f, a0, a1, y0, y1, pitch=.06, w=.03, depth=.04, mat='smokedOak', back='dark', keep=()):
    """Slim upright slats. keep: openings to leave alone, as (a0, a1, top)."""
    f.box(a0, a1, y0, y1, -.03, 0, back)
    for i in range(round((a1 - a0) / pitch)):
        l = a0 + i * pitch + (pitch - w) / 2; m = l + w / 2; lo = max([y0] + [t for p, q, t in keep if p - .001 < m < q + .001]); f.box(l, l + w, lo, y1, 0, depth, mat)

def across(mat):
    """The same wood with its grain level: for tops, rails, shelves and slats, anything longer than it is tall. Other materials come back as they are."""
    return mat + 'Across' if mat in WOODS else mat

def dish(r, h, lip=.6, t=.004, foot=.55):
    """A plate or bowl: (radius, height) outline, both sides."""
    return [(0, .001), (r * foot, .001), (r * foot, .003), (r * (foot + (1 - foot) * lip), h * .45 + .001), (r, h), (r - t * .6, h + .001), (r * (foot + (1 - foot) * lip) - t * .3, h * .45 + t), (r * foot * .95, .003 + t * .6), (0, .003 + t * .5)]

def fine(profile, step=.016, inner=0):
    """More rings on the side that shows (from point `inner` on), so soft shadows can cross it: light is kept per corner."""
    out = [profile[0]]
    for i, (a, b) in enumerate(zip(profile, profile[1:])): n = max(1, int(np.ceil(np.hypot(b[0] - a[0], b[1] - a[1]) / step))) if i >= inner else 1; out += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(1, n + 1)]
    return out

def curve(points, keep=2, n=5):
    """Rounds an outline off by adding points along a smooth line through it. keep: how many points at the start stay sharp (the foot)."""
    P = [np.array(p, float) for p in points]; out = P[:keep]; Q = P[keep - 1:]; E = [2 * Q[0] - Q[1], *Q, 2 * Q[-1] - Q[-2]]
    for a, b, c, d in zip(E, E[1:], E[2:], E[3:]):
        for t in np.arange(1, n + 1) / n: out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return [(max(float(r), 0), float(y)) for r, y in out]

def vessel(outer, t=.004):
    """Turns an outer outline, from the middle of the foot up to the rim, into a cup with an inside."""
    o = [(max(r, 0), y) for r, y in outer]; i = [(max(r - t, 0), max(y, t * 1.5)) for r, y in o[1:]][::-1]; return o + [(o[-1][0] - t * .5, o[-1][1] + t * .4)] + i + [(0, t * 1.5)]

def pill(w, d, r, n=8):
    """The outline of a rectangle with round corners, seen from above. For slab()."""
    return [(x * (w / 2 - r) + r * np.cos(a), z * (d / 2 - r) + r * np.sin(a)) for x, z, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0 + 90, n))]
def noise3(seed, size=16):
    """Smooth random numbers in space, 0 to 1: noise(x, y, z)."""
    g = np.random.default_rng(seed).random((size,) * 3)
    def f(x, y, z):
        x, y, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float), np.asarray(z, float)); i = [np.floor(k).astype(int) for k in (x, y, z)]; t = [k - np.floor(k) for k in (x, y, z)]; t = [k * k * (3 - 2 * k) for k in t]; o = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1): o = o + g[(i[0] + a) % size, (i[1] + b) % size, (i[2] + c) % size] * (t[0] if a else 1 - t[0]) * (t[1] if b else 1 - t[1]) * (t[2] if c else 1 - t[2])
        return o
    return f

def bar(a, b, r, r1=None, seg=10, each=.08):
    """A long rod with rings along it, so it catches light all the way and not only at its ends."""
    return pipe([a, b], [r, r if r1 is None else r1], seg, each)
