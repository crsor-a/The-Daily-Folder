"""Pointed arches, clustered shafts, ribbed vaults, tall windows, iron lanterns: Gothic bones with a modern finish. And lettering, for signs and carved names.
Big calm surfaces and few mouldings, on purpose: big blocks merge well, and every step in a moulding costs triangles all the way round the arch."""
import os
import numpy as np
from smooth import *
from .shapes import *

class Arch:
    """A pointed arch. half: half its width. spring: the height where the curve starts. rise: from there to the point. grow, wherever it's asked for: the same arch, that much bigger all round."""
    def __init__(s, half, spring, rise): s.half, s.spring, s.rise = half, spring, rise; s.c = (rise ** 2 - half ** 2) / (2 * half); s.R = half + s.c; s.top = spring + rise
    def inside(s, a, y, grow=0.0): a = np.abs(a); return np.where(y < s.spring, a < s.half + grow, np.hypot(a + s.c, np.maximum(y - s.spring, 0)) < s.R + grow)
    def height(s, a, grow=0.0): return s.spring + np.sqrt(np.maximum((s.R + grow) ** 2 - (np.minimum(np.abs(a), s.half + grow) + s.c) ** 2, 0))
    def peak(s, grow=0.0): return float(s.height(0, grow))
    def line(s, n=24, y0=None, grow=0.0):
        """Points (across, up) from the left foot over the top to the right foot. y0: start lower down, with straight sides."""
        t = np.linspace(0, np.arccos(np.clip(s.c / (s.R + grow), -1, 1)), n // 2 + 1); r = [(-s.c + (s.R + grow) * np.cos(k), s.spring + (s.R + grow) * np.sin(k)) for k in t]; r = ([(s.half + grow, y0)] if y0 is not None and y0 < s.spring - .01 else []) + r
        return [(-a, y) for a, y in r] + r[::-1][1:]

def arch_on(f, a, arch, y0, d0, d1, mat, grow=0.0, inner=None, only=None):
    """Fills an arch's shape on a wall, from y0 up, between depths d0 and d1 (negative is into the wall). mat None cuts it out. inner: leaves out the same arch grown by this much, so what is left is a band."""
    e, p = sorted((f.at + f.side * d0, f.at + f.side * d1)); w = arch.half + grow; y1 = arch.peak(grow)
    ok = lambda u, y: arch.inside(u - a, y, grow) & (True if inner is None else ~arch.inside(u - a, y, inner))
    if f.axis == 'z': f.v.fn((a - w, y0, e), (a + w, y1, p), lambda x, y, z: ok(x, y), mat, only)
    else: f.v.fn((e, y0, a - w), (p, y1, a + w), lambda x, y, z: ok(z, y), mat, only)

def moulded_arch(f, a, arch, y0, deep, orders=((.0, .0), (.12, .12)), back=None, mat='limestone'):
    """An opening or a recess whose edge steps back in square orders. orders: (how much bigger, how deep) from the innermost, which goes all the way to `deep`. back: a material to close it with."""
    for grow, d in sorted(orders, reverse=True): arch_on(f, a, arch, y0, -(deep if grow == 0 else d), .3, None, grow)
    if back: arch_on(f, a, arch, y0, -deep - .1, -deep, back, orders[0][0])

def arch_trim(s, f, a, arch, y0, deep, wide=.1, proud=.03, splay=0.0, over=.02, mat='smoothWhite', n=28, part=''):
    """Dresses an arch cut in blocks with one smooth stone lining: the inside of the opening from `deep` out to the wall, and a slim band round its edge. It hides the steps of the blocks, so cut the hole plainly.
    splay: how much wider the opening is at the room than at the back; cut the blocks that much bigger too (arch_on's grow). over: how far the lining stands inside the cut."""
    L = arch.line(n); up = np.arange(y0, arch.spring - .2, .6); w = arch.half; L = [(-w, y) for y in up] + L + [(w, y) for y in up[::-1]]; path = [f.pt(a + u, y, 0) for u, y in L]
    o = [(-deep + (deep + proud) * i / 3, over - splay * i / 3) for i in range(4)] + [(proud, -splay - wide), (-.03, -splay - wide)]; P = np.array(path); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); S = np.array(f.out(), float); C = np.array(f.pt(a, arch.spring, 0)); N = np.cross(T, S); m = len(P); k = np.arange(m - 1); ms = []
    if (N[m // 2] @ (C - P[m // 2])) < 0: N = -N
    q = [P + S * u + N * v for u, v in o]
    for i, ((u0, v0), (u1, v1)) in enumerate(zip(o, o[1:])):
        e = np.array([-(v1 - v0), u1 - u0]) / np.hypot(u1 - u0, v1 - v0); e = e * (1 if i < 3 and e[1] > 0 or i == 3 and e[0] > 0 or i == 4 and e[1] < 0 else -1); nn = S * e[0] + N * e[1]; ms.append(Mesh(np.concatenate([q[i], q[i + 1]]), np.concatenate([nn, nn]), np.concatenate([np.stack([k, k + 1, k + m], 1), np.stack([k + 1, k + m + 1, k + m], 1)])))
    s.smooth(mat, join(ms), part=part)

def lancet_window(s, f, a, w, sill, spring, rise, deep=.9, glass_at=.68, splay=.32, panes=(2, 1.2), frame='smoothBlack', trim='smoothWhite', bar=.05, slope=4, day=True, ease=0.0):
    """A tall pointed window in a thick wall: a smooth reveal that opens towards the room, a slim steel grid, clear glass, daylight. a: its middle along the wall. w: the glass. sill: how high it starts above the floor. deep: how thick the wall is there. panes: how many across, and how tall each one is.
    slope: steps down from the glass into the room, so the light runs in. The wall must be at least `deep` thick; add f to s.walls yourself if room() didn't make it.
    ease: cuts the blocks this much bigger behind the lining. A block's width keeps their steps clear of its back edge, which otherwise bakes with dark teeth round the arch."""
    y0 = f.y0 + sill; A = Arch(w / 2, f.y0 + spring, rise); b = f.v.vx; g = splay + .02
    arch_on(f, a, A, y0, -deep, .3, None, ease); arch_on(f, a, A, y0, -glass_at, .3, None, max(g, ease)); arch_trim(s, f, a, A, y0 - slope * b * 1.5, glass_at, .1, .03, splay, .0, trim)
    for i in range(slope): f.box(a - w / 2 - g, a + w / 2 + g, y0 - (i + 1) * b * 1.5, y0 - i * b * 1.5, -glass_at + (i + 1) * glass_at / (slope + 1), .3, None)
    n, tall = panes; ms = []; y1 = A.peak(); z = np.array([-bar / 2, bar / 2]); L = A.line(24, y0); L = np.array(L); I = L.copy(); I[:, 0] *= 1 - bar / (w / 2); I[1:-1, 1] = np.where(L[1:-1, 1] > A.spring, L[1:-1, 1] - bar * .8, L[1:-1, 1]); m = len(L); k = np.arange(m - 1)
    ms.append(Mesh(np.concatenate([np.c_[L, np.full(m, z[1])], np.c_[I, np.full(m, z[1])]]), np.tile([0, 0, 1.], (2 * m, 1)), np.concatenate([np.stack([k, k + 1, k + m], 1), np.stack([k + 1, k + m + 1, k + m], 1)]))); ms.append(block((-w / 2, y0, z[0]), (w / 2, y0 + bar, z[1])))
    for i in range(1, n): x = -w / 2 + w * i / n; ms += [block((-bar / 4 + x, y, z[0]), (bar / 4 + x, min(y + 1.0, float(A.height(x))), z[1])) for y in np.arange(y0, float(A.height(x)), 1.0)]
    k = 1
    while y0 + k * tall < y1 - .3: y = y0 + k * tall; h = w / 2 if y < A.spring else -A.c + np.sqrt(max(A.R ** 2 - (y - A.spring) ** 2, 0)); ms.append(block((-h, y - bar / 4, z[0]), (h, y + bar / 4, z[1]))); k += 1
    s.smooth(frame, join([q.move(f.pt(a, 0, -glass_at), f.turn) for q in ms])); f.cuts.append((a - w / 2, a + w / 2, y0, y1)); s.window(w, y1 - y0, f.pt(a, (y0 + y1) / 2, -glass_at - .035), f.turn, bay=w / n, spill=False)
    if day:   # a panel facing along x takes its height first: Blender turns it on its side otherwise
        h = (A.spring - y0) + rise * .62; s.daylight(f.pt(a, y0 + h / 2, -deep - .03), f.out(), *((h, w * .97) if f.axis == 'x' else (w * .97, h)))
    return A

def shafts(s, f, a, y0, y1, big=.13, mid=.085, small=.06, back=(.36, .3), mat='limestone', band='limestone', bands=(), b=.025, light=.1, capital=.34, base=.42):
    """A cluster of slim round shafts standing against a wall, to carry a vault: one big, two middling, two small, on a stepped pier. back: half the pier's width, and how far it stands out. bands: heights of the rings that tie them together."""
    P, D = back; put = [(0, D + big * .5, big), (-big - mid, D + mid * .15, mid), (big + mid, D + mid * .15, mid), (-P - small * .2, small * 1.6 + .04, small), (P + small * .2, small * 1.6 + .04, small)]; W = P + small * 2.6; F = D + big * 2.2; t = f.turn
    v = s.vol((-W, 0, 0), (W, y1 - y0, F), b, turn=t, at=f.pt(a, y0, 0), light=light, soft=b * 2.6)
    v.box((-P, 0, 0), (P, y1 - y0, D * .55), mat); v.box((-P + .1, 0, 0), (P - .1, y1 - y0, D), mat)
    for x, z, r in put: v.cyl((x, z), r, 0, y1 - y0, mat)
    def ring(lo, hi, grow, m):
        for x, z, r in put: v.cyl((x, z), r + grow, lo, hi, m)
        v.box((-P - grow, lo, 0), (P + grow, hi, D * .55 + grow), m); v.box((-P + .1 - grow, lo, 0), (P - .1 + grow, hi, D + grow), m)
    ring(0, base * .55, .05, mat); ring(base * .55, base * .8, .035, mat); ring(base * .8, base, .02, band)
    for y in bands: ring(y - y0 - .05, y - y0 + .05, .025, band)
    h = y1 - y0; ring(h - capital, h - capital + .04, .02, band); ring(h - capital * .42, h - capital * .2, .03, band); ring(h - capital * .2, h, .05, band)
    return v

def sweep(path, outline, down=(0, -1, 0), side=None):
    """Carries an outline along a path that stays in one upright plane: ribs, mouldings, rails. outline: (sideways, down) points, drawn open from one top edge round to the other. Every face of it is flat and crisp."""
    P = np.array(path, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    if side is None: d = P[-1] - P[0]; side = np.cross([0, 1., 0], [d[0], 0, d[2]])
    S = np.array(side, float); S /= np.linalg.norm(S); N = np.cross(T, S); N *= np.where((N @ np.array(down, float)) < 0, -1, 1)[:, None]; ms = []
    q = [P + S * u + N * v for u, v in outline]; k = np.arange(len(P) - 1); m = len(P)
    for (u0, v0), (u1, v1), A, B in zip(outline, outline[1:], q, q[1:]):
        e = np.array([u1 - u0, v1 - v0]); e = np.array([-e[1], e[0]]) / np.linalg.norm(e); mid = np.array([(u0 + u1) / 2, (v0 + v1) / 2]) - (0, np.mean([v for _, v in outline]) * .8); e = e if e @ mid > 0 else -e; n = S * e[0] + N * e[1]
        ms.append(Mesh(np.concatenate([A, B]), np.concatenate([n, n]), np.concatenate([np.stack([k, k + 1, k + m], 1), np.stack([k + 1, k + m + 1, k + m], 1)])))
    return join(ms)
def rib_shape(w, d): return [(-w / 2, 0), (-w / 2, d * .52), (-w * .22, d * .8), (-w * .22, d), (w * .22, d), (w * .22, d * .8), (w / 2, d * .52), (w / 2, 0)]

def vault_bay(s, lo, hi, spring, apex, web='plasterWhite', rib='smoothWhite', b=.05, light=.16, cross=(.46, .36), diagonal=(.26, .26), start=0.0, ends=(True, True), n=40, part=''):
    """One bay of a ribbed pointed vault, spanning x and repeating along z. lo, hi: its (x, z) corners. start: how far in from the walls the ribs begin. Leave it at 0 when shafts() carry them, so they land on the capitals: the arch is steep there, and 40 cm in is already 2 m up. ends: which cross ribs to make, at the low z and the high z.
    A cross section along either side is a pointed arch, so windows can stand up into it. Returns the arch across x, and the one against the walls."""
    (x0, z0), (x1, z1) = lo, hi; cx, cz, X, Z = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2; A = Arch(X, spring, apex - spring); k = X / Z; y0 = np.floor(spring / b) * b; y1 = np.ceil(apex / b) * b + b * 2
    v = s.vol((x0, y0, z0), (x1, y1, z1), b, shell=True, light=light, soft=b * 4, part=part); v.fn((x0, y0, z0), (x1, y1, z1), lambda x, y, z: y > A.height(np.minimum(np.abs(x - cx), np.abs(z - cz) * k)), web)
    ms = []; t = [(a, y) for a, y in A.line(n) if abs(a) <= X - start]
    for on, z in zip(ends, (z0, z1)):
        if on: ms.append(sweep([(cx + a, y + .02, z) for a, y in t], rib_shape(*cross)))
    for q in (-1, 1): ms.append(sweep([(cx + a, y + .02, cz + q * a / k) for a, y in t], rib_shape(*diagonal)))
    ms.append(lathe([(0, A.top - .5), (.1, A.top - .5), (.17, A.top - .44), (.2, A.top - .3), (.2, A.top)], 20, 30).move((cx, 0, cz)))
    s.smooth(rib, join(ms), part=part); W = Arch(Z, spring, apex - spring); return A, W

def chain(a, b, link=.6, r=.006, w=.02):
    """A rod chain from a down to b: long slim links, every other one turned."""
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); n = max(1, round(L / link)); l = L / n; ms = []
    for i in range(n):
        c = b + (a - b) * (i + .5) / n; h = l / 2 + r; o = [(-w * .55, -h + w * .5, 0), (-w, -h + w * 1.4, 0), (-w, h - w * 1.4, 0), (-w * .55, h - w * .5, 0), (w * .55, h - w * .5, 0), (w, h - w * 1.4, 0), (w, -h + w * 1.4, 0), (w * .55, -h + w * .5, 0), (-w * .55, -h + w * .5, 0)]
        ms.append(pipe(o, r, 3).move(tuple(c), 90 * (i % 2)))
    return join(ms)

def iron_lantern(s, at, drop=6.0, h=1.15, r=.21, lm=2600, kelvin_=2900, group='base', iron='smoothBlack', glow='smoothOpal', brass='smoothBrass', sides=8):
    """A tall opal lantern in a slim iron cage on a long chain. at: where the chain meets the vault. Returns the middle of the light."""
    x, y, z = at; e = y - drop; m = e - h; C = lambda k, q: (x + q * np.cos(k), z + q * np.sin(k)); ks = np.arange(sides) * 2 * np.pi / sides + np.pi / sides
    band = lambda q, y0, y1: lathe([(q - .012, y0), (q + .012, y0), (q + .012, y1), (q - .012, y1), (q - .012, y0)], sides * 3, 30).move((x, 0, z))
    ms = [chain((x, y, z), (x, e + .14, z))] + [bar((*C(k, r)[:1], m, C(k, r)[1]), (C(k, r)[0], e, C(k, r)[1]), .0085, seg=5, each=.3) for k in ks] + [bar((C(k, r)[0], e, C(k, r)[1]), (C(k, .03)[0], e + .15, C(k, .03)[1]), .0085, seg=5, each=.12) for k in ks] + [band(r, e - .03, e + .01), band(r, m - .01, m + .03)]
    s.smooth(iron, join(ms)); s.smooth(brass, join([band(r + .006, m + h * .3, m + h * .3 + .018), lathe([(0, m - .16), (.012, m - .15), (.022, m - .12), (.012, m - .09), (.05, m - .05), (r * .72, m - .012), (r * .72, m + .012), (0, m + .012)], 20, 35).move((x, 0, z))]))
    q = r * .66; n = 7; s.smooth(glow, lathe([(q * .9, m + .03)] + [(q, m + .06 + (h - .15) * i / n) for i in range(n + 1)] + [(q * .75, e - .04), (0, e - .035)], 28, 30).move((x, 0, z)))
    for i in range(3): s.lamp(group, 'point', (x, m + h * (i + .5) / 3, z), size=q * .8, lumens=lm / 3, kelvin_=kelvin_)
    return (x, m + h / 2, z)

FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../node_modules/@fontsource-variable'); SANS, SERIF = 'instrument-sans/files/instrument-sans-latin-wght-normal.woff2', 'newsreader/files/newsreader-latin-wght-normal.woff2'
def text_blocks(text, h, b=.005, font=SANS, weight=600, track=0.0):
    """Words as a grid of blocks: True where there is ink, first row at the top. h: how tall a capital is. track: extra space between letters, as a share of h. Needs `npm ci` to have been run, for the fonts."""
    from PIL import Image, ImageDraw, ImageFont
    n = max(4, round(h / b)); k = 4; F = ImageFont.truetype(os.path.join(FONTS, font), 400); F.set_variation_by_axes([weight] + [a['default'] for a in F.get_variation_axes()][1:]); x0, y0, x1, y1 = F.getbbox('H', anchor='ls'); F = ImageFont.truetype(os.path.join(FONTS, font), round(400 * n * k / (y1 - y0))); F.set_variation_by_axes([weight] + [a['default'] for a in F.get_variation_axes()][1:])
    adv = [F.getlength(c) + track * n * k for c in text]; W = int(np.ceil(sum(adv) / k)) + 2; up, dn = int(n * 1.45), int(n * .45); im = Image.new('L', (W * k, (up + dn) * k)); d = ImageDraw.Draw(im); x = k
    for c, a in zip(text, adv): d.text((x, up * k), c, 255, F, anchor='ls'); x += a
    g = np.array(im.resize((W, up + dn), Image.BOX)) > 118; c = np.nonzero(g.any(0))[0]; return (g[:, c[0]:c[-1] + 1] if len(c) else g), up
def lettering(s, at, turn, text, h=.08, mat='plasticWhite', b=.005, font=SANS, weight=600, track=.04, align='middle', deep=1, part=''):
    """Raised block letters. at: the foot of the line, on the surface they stand on; they face +z before turning. align: 'middle', 'left' or 'right'. Returns how wide the line came out."""
    g, up = text_blocks(text, h, b, font, weight, track); H, W = g.shape; x0 = {'middle': -(W // 2), 'left': 0, 'right': -W}[align]; r = np.nonzero(g.any(1))[0]; g = g[r[0]:r[-1] + 1]; lo = up - 1 - r[-1]
    v = s.vol((x0 * b, lo * b, 0), ((x0 + W) * b, (lo + len(g)) * b, deep * b), b, turn=turn, at=at, light=.03, part=part, bottom=True); v.a[:, g[::-1]] = v._m(mat); return W * b
def painted(f, a, y, text, h=.2, mat='plasticWhite', font=SANS, weight=700, track=.05, worn=0.0, seed=1):
    """Letters painted straight onto a wall's own blocks, centred on a, standing on y. worn: how much of the paint has gone."""
    b = f.v.vx; g, up = text_blocks(text, h, b, font, weight, track); H, W = g.shape; w = noise3(seed)
    if worn: r, c = np.indices(g.shape); g = g & (w(c * b * 9, r * b * 9, 0) * .6 + w(c * b * 37, r * b * 37, 5) * .4 > worn)
    for i in range(H):
        k = np.flatnonzero(np.diff(np.concatenate([[0], g[i].astype(int), [0]])))
        for p, q in zip(k[::2], k[1::2]): u0, u1 = a + f.right * (p - W / 2) * b, a + f.right * (q - W / 2) * b; f.box(u0, u1, y + (up - 1 - i) * b, y + (up - i) * b, -b, 0, mat)
