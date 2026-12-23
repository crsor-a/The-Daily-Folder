"""China, glass, cutlery, books and the other small things that make a place look lived in. at is always the surface they stand on."""
import numpy as np
from smooth import *
from .shapes import *

def plate(s, at, r=.125, mat='porcelain'): s.smooth(mat, lathe(fine(dish(r, .014), .014, 4), 44).move(at))
def bowl(s, at, r=.085, h=.06, mat='stoneware'): s.smooth(mat, lathe(fine(vessel([(0, 0), (r * .42, 0), (r * .45, .004), (r * .75, h * .36), (r * .95, h * .75), (r, h)], .005), .012), 44).move(at))
def wide_bowl(s, at, r=.16, h=.09, mat='bowl'): s.smooth(mat, lathe(vessel([(0, 0), (r * .38, 0), (r * .44, .01), (r * .81, h * .55), (r, h)], .008), 48).move(at))
WINE = vessel([(0, 0), (.034, 0), (.034, .0015), (.006, .004), (.0035, .012), (.0035, .085), (.01, .095), (.031, .115), (.041, .145), (.041, .17), (.034, .215)], .0012); TUMBLER = vessel([(0, 0), (.03, 0), (.033, .004), (.036, .095)], .002)
COUPE = vessel([(0, 0), (.032, 0), (.032, .0015), (.005, .004), (.0035, .012), (.0035, .1), (.012, .108), (.036, .12), (.048, .14), (.05, .152)], .0012); JAR = vessel([(0, 0), (.042, 0), (.045, .005), (.045, .11), (.04, .125), (.04, .14)], .003)
def glass(s, at, kind='wine'):
    """wine, tumbler, coupe or jar."""
    s.smooth('glass', lathe(dict(wine=WINE, tumbler=TUMBLER, coupe=COUPE, jar=JAR)[kind], 32).move(at))
def bottle(s, at, turn=0, kind='wine', mat='greenGlass', label='paper'):
    """wine, or milk, beer, spirit."""
    P = dict(wine=[(0, 0), (.037, 0), (.0375, .006), (.0375, .19), (.03, .215), (.0145, .235), (.0135, .29), (.0155, .291), (.0155, .3)], beer=[(0, 0), (.03, 0), (.0305, .005), (.0305, .12), (.024, .15), (.013, .175), (.012, .22), (.0135, .222), (.0135, .23)], milk=[(0, 0), (.039, 0), (.04, .006), (.04, .13), (.034, .16), (.022, .19), (.022, .21), (.025, .212), (.025, .222)], spirit=[(0, 0), (.04, 0), (.042, .006), (.042, .16), (.036, .18), (.015, .19), (.014, .23), (.017, .232), (.017, .25)])[kind]
    s.smooth(mat, lathe(vessel(P, .0025), 32).move(at))
    if label: a = np.radians(np.linspace(-62, 62, 14)); r = P[3][0] + .0007; y0, y1 = P[3][1] * .28, P[3][1] * .78; p = np.concatenate([np.stack([r * np.sin(a), np.full(14, y), r * np.cos(a)], 1) for y in (y0, y1)]); n = np.concatenate([np.stack([np.sin(a), a * 0, np.cos(a)], 1)] * 2); k = np.arange(13); s.smooth(label, Mesh(p, n, np.concatenate([np.stack([k, k + 1, k + 14], 1), np.stack([k + 1, k + 15, k + 14], 1)])).move(at, turn))
def mug(s, at, turn=0, mat='stoneware', drink=True):
    t = np.linspace(-1.35, 1.35, 12); h = [((.038 + .026 * np.cos(a)), .047 + .03 * np.sin(a)) for a in t]; s.smooth(mat, join([lathe(vessel([(0, 0), (.034, 0), (.038, .004), (.04, .09)], .004), 32)] + [pipe([(x, y, 0) for x, y in h], .0055, 8)]).move(at, turn))
    if drink: s.smooth('soil', lathe([(.036, .078), (0, .078)], 24).move(at))
def teapot(s, at, turn=0, mat='ceramic'):
    body = lathe(vessel(curve([(0, 0), (.045, 0), (.055, .006), (.082, .05), (.078, .09), (.05, .118), (.036, .122)]), .004), 40); lid = lathe([(.038, .12), (.036, .126), (.015, .134), (.008, .138), (.012, .15), (0, .155)], 28, 60); sp = [(.07, .05, 0), (.1, .065, 0), (.12, .095, 0), (.14, .118, 0)]; t = np.linspace(-1.4, 1.4, 12); h = [(-.072 - .042 * np.cos(a), .072 + .034 * np.sin(a), 0) for a in t]
    s.smooth(mat, join([body, lid] + [pipe(sp, [.014, .011, .0085, .007], 12)] + [pipe(h, .006, 8)]).move(at, turn))
def jug(s, at, turn=0, mat='stoneware', h=.2): t = np.linspace(-1.2, 1.3, 12); g = [(-.045 - .042 * np.cos(a), h * .55 + h * .28 * np.sin(a), 0) for a in t]; s.smooth(mat, join([lathe(vessel(curve([(0, 0), (.042, 0), (.052, .008), (.062, h * .3), (.05, h * .62), (.036, h * .82), (.045, h)]), .004), 40)] + [pipe(g, .006, 8)]).move(at, turn))
def vase(s, at, h=.23, mat='ceramic', kind='tall'):
    """tall, round or bottle. Returns where stems go in."""
    P = dict(tall=[(0, 0), (.24, 0), (.32, .12), (.33, .5), (.24, .8), (.2, .93), (.25, 1)], round=[(0, 0), (.25, 0), (.46, .22), (.5, .48), (.38, .78), (.2, .92), (.22, 1)], bottle=[(0, 0), (.24, 0), (.34, .06), (.36, .28), (.25, .5), (.1, .68), (.08, .9), (.11, 1)])[kind]; s.smooth(mat, lathe(vessel(curve([(r * h, y * h) for r, y in P]), .004), 44).move(at)); return (at[0], at[1] + h * .8, at[2])

def knife(): return join([slab([(-.004, 0), (.004, 0), (.005, .09), (-.005, .09)], 0, .005, .0012), slab([(-.005, -.125), (.003, -.12), (.009, -.09), (.008, 0), (-.005, 0)], .001, .0025, .0004)])
def fork(): return join([slab([(-.0035, .1), (.0035, .1), (.0025, -.02), (-.0025, -.02)], 0, .003, .0008), slab([(-.011, -.05), (.011, -.05), (.007, -.02), (-.007, -.02)], .001, .003, .0006)] + [slab([(x - .0012, -.09), (x + .0012, -.09), (x + .0016, -.05), (x - .0016, -.05)], .001, .003, .0004) for x in (-.0085, -.0028, .0028, .0085)])
def spoon(): return join([slab([(-.0035, .1), (.0035, .1), (.0025, -.03), (-.0025, -.03)], 0, .003, .0008), lathe([(0, .001), (.6, .0015), (1, .004), (.95, .005), (.55, .003), (0, .0025)], 20, 80).move((0, 0, -.052), scale=(.016, 1, .025))])
def place_setting(s, at, turn=0, cutlery='steelCutlery', wine=True, napkin=True):
    """Everything one person needs. at: the middle of the plate, on the table. They sit on its +z side before turning."""
    q = lambda m, x, z, a=0, dy=0: m.move((x, dy, z), a).move(at, turn); s.smooth('stoneware', q(lathe(fine(dish(.155, .010), .02, 4), 44), 0, 0)); s.smooth('porcelain', q(lathe(fine(dish(.125, .014), .014, 4), 44), 0, 0, 0, .006)); s.smooth(cutlery, join([q(fork(), -.185, 0), q(knife(), .18, 0), q(spoon(), .21, 0)]))
    if napkin: s.smooth('napkin', q(slab([(-.03, -.085), (.03, -.085), (.032, .085), (-.032, .085)], 0, .012, .004), 0, 0, 4, .02))
    s.smooth('glass', join([q(lathe(TUMBLER, 28), .25, -.11)] + ([q(lathe(WINE, 32), .17, -.155)] if wine else [])))

def books(s, at, turn=0, n=5, seed=1, lying=False, b=.005):
    """A row of standing books, or a pile of lying ones. Runs along x before turning."""
    rng = np.random.default_rng(seed); M = ['paintedNavy', 'cognacLeather', 'paintedGreen', 'linen', 'enamelRed', 'charcoalWool', 'canvas', 'paintedBlack', 'plasterClay', 'paintedRed']; x = 0; P = []
    for i in range(n): t = float(rng.choice([.02, .025, .03, .035, .04])); P.append((x, t, float(rng.choice([.19, .21, .225, .24, .26])), float(rng.choice([.13, .145, .16])), M[rng.integers(len(M))])); x += t
    if lying:
        y = 0
        for i, (_, t, h, d, m) in enumerate(P): v = s.vol((-h / 2, 0, -d / 2), (h / 2, t, d / 2), b, turn=turn + float(rng.uniform(-9, 9)), at=(at[0], at[1] + y, at[2]), light=.03); v.fill(m); v.box((-h / 2 + .005, .005, -d / 2), (h / 2, t - .005, d / 2 - .005), 'label'); y += t
        return (at[0], at[1] + y, at[2])
    v = s.vol((-x / 2, 0, -.08), (x / 2, .27, .08), b, turn=turn, at=at, light=.03)
    for a, t, h, d, m in P: a -= x / 2; v.box((a, 0, .08 - d), (a + t, h, .08), m); v.box((a + .005, h - .005, .08 - d), (a + t - .005, h, .075), 'label'); v.box((a, h * .72, .075), (a + t, h * .72 + .01, .08), 'bone' if rng.random() < .4 else m)
    return x
def fruit(s, at, n=6, r=.036, seed=2, mats=('smoothRed', 'smoothFern')):
    """A heap of apples, for a bowl."""
    rng = np.random.default_rng(seed)
    for i in range(n): a = i * 2.4 + rng.uniform(-.2, .2); d = 0 if i == n - 1 else r * 1.25; y = r * 2.1 if i == n - 1 else r; s.smooth(mats[int(rng.integers(len(mats)))], lathe([(0, -.78), (.35, -.92), (.8, -.6), (1, 0), (.85, .6), (.4, .86), (.1, .74), (0, .6)], 24, 80).move((at[0] + d * np.cos(a), at[1] + y, at[2] + d * np.sin(a)), float(rng.uniform(0, 360)), r, float(rng.uniform(-14, 14))))
def clock(s, f, a, y, r=.15, face='smoothWhite', rim='smoothBlack'):
    """A wall clock, hands at ten past ten."""
    t = f.turn; P = f.pt(a, y, .0); up = lambda m: Mesh(np.stack([m.p[:, 0], -m.p[:, 2], m.p[:, 1]], 1), np.stack([m.n[:, 0], -m.n[:, 2], m.n[:, 1]], 1), m.i).move(P, t); s.smooth(rim, up(lathe([(0, 0), (r, 0), (r, .035), (r - .012, .035), (r - .012, .02)], 48))); s.smooth(face, up(lathe(fine([(r - .012, .02), (0, .021)]), 48)))
    hand = lambda deg, l, w: slab([(-w, .015), (w, .015), (w * .6, -l), (-w * .6, -l)], .024, .026).move((0, 0, 0), -deg); s.smooth('ink', up(join([hand(305, r * .5, .005), hand(60, r * .72, .0035)] + [slab([(-.0025, -r * .8), (.0025, -r * .8), (.0025, -r * .7), (-.0025, -r * .7)], .021, .0225).move((0, 0, 0), k * 30) for k in range(12)])))
def picture_frame(s, f, a, y, w=.5, h=.7, mat='paintedBlack', mount='plasterWhite', art='canvas'):
    """A framed picture on a wall. art: a material, perhaps one of your own of kind "picture"."""
    f.box(a - w / 2, a + w / 2, y - h / 2, y + h / 2, 0, .02, mat); f.box(a - w / 2 + .02, a + w / 2 - .02, y - h / 2 + .02, y + h / 2 - .02, .01, .02, mount); m = min(w, h) * .16; f.box(a - w / 2 + m, a + w / 2 - m, y - h / 2 + m, y + h / 2 - m, .01, .02, art)
def papers(s, at, n=5, seed=3, mat='paper', size=(.21, .297)):
    """Loose sheets, not quite straight."""
    rng = np.random.default_rng(seed); w, d = size[0] / 2, size[1] / 2; g = np.stack(np.meshgrid(np.linspace(-w, w, 6), np.linspace(-d, d, 8), indexing='ij'), -1).reshape(-1, 2); k = (np.arange(5)[:, None] * 8 + np.arange(7)).ravel(); one = Mesh(np.stack([g[:, 0], np.full(48, .0008), g[:, 1]], 1), np.tile([0., 1, 0], (48, 1)), np.concatenate([np.stack([k, k + 1, k + 8], 1), np.stack([k + 1, k + 9, k + 8], 1)]))
    for i in range(n): s.smooth(mat, one.move((at[0] + rng.normal(0, .02), at[1] + .0011 * i + .0002, at[2] + rng.normal(0, .02)), float(rng.normal(0, 14))))   # one at a time, or the covered sheets' darkness bleeds into the top one
def box(s, at, turn=0, size=(.4, .3, .3), mat='cardboard', tape=True):
    """A parcel. size: width, height, depth."""
    w, h, d = size; v = s.vol((-w / 2, 0, -d / 2), (w / 2, h, d / 2), .01, turn=turn, at=at); v.fill(mat)
    if tape: v.box((-w / 2, h - .01, -.025), (w / 2, h, .025), 'canvas'); [v.box((q * w / 2 - .01, h * .7, -.025), (q * w / 2 + .01, h, .025), 'canvas') for q in (-1, 1)]
