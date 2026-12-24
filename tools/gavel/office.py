"""Your office. You sit at the desk with your eye at (0, 1.22, 0), looking down -z at whoever comes through the door. Windows and the morning sun on -x, the fire and the books on +x.
Everything keeps to one bay, 2.8 m: a stone pier, then a window, or books, or the fire, then a pier. Each pair of piers carries one low arch across the ceiling."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from justice import justice
s = Scene('office', 'gavel'); X, N, S, H = 6.5, -10.5, 2.5, 5.2; PIERS = (-.2, -3.0, -5.8, -8.6); BAYS = (-1.6, -4.4, -7.2); CAP = 3.35; WOOD = 'blackWalnut'; DOOR, SUITE = 2.2, -4.6
R = room(s, (-X, 0, N), (X, H, S), floor='officeFloor', wall=dict(w='hearsayPale', rest='limeWash'), ceiling='ceilingLime', thick=.5, skirting=None); n, so, w, e = R.n, R.s, R.w, R.e

# ——— the floor: walnut, laid in bays between bands of green stone, and a brass line round it ———
v = R.floor; G = 'bottleStone'
for z in PIERS: v.box((-X, -.1, z - .17), (X, 0, z + .17), G)
for a, c in (((-X, N), (X, N + .4)), ((-X, S - .4), (X, S)), ((-X, N), (-X + .42, S)), ((X - .42, N), (X, S))): v.box((a[0], -.1, a[1]), (c[0], 0, c[1]), G)
for z in PIERS: [v.box((-X + .42, -.02, z + q * .18 - .005), (X - .42, 0, z + q * .18 + .005), 'oldBrass') for q in (-1, 1)]
for x in (-X + .43, X - .43): v.box((x - .005, -.02, N + .4), (x + .005, 0, S - .4), 'oldBrass')
v.box((-1.9, 0, -9.0), (1.95, .02, -1.55), 'judgeRug')
for g, m in ((.16, 'calf'), (.18, 'judgeRug'), (.3, 'calf'), (.31, 'judgeRug')): v.box((-1.9 + g, 0, -9.0 + g), (1.95 - g, .02, -1.55 - g), m)

# nothing but dark ground beyond the walls: the floor's mirror looks a little past their feet, and would find the sky there
DARK = [((-X - 2.2, N - .46), (-X - .01, S + .46)), ((-X, S + .01), (X, S + 2)), ((X + .47, N - .46), (X + 3, S + 2)), ((X + .01, N), (X + .47, -5.25)), ((X + .01, -3.55), (X + .47, S)), ((5.72, N - 5), (X + 3, N - .46)), ((-2.98, N - 5), (.28, N - .46)), ((-10, N - 7), (X + 3, N - 4.32))] + [((a, N - .46), (c, N - .01)) for a, c in ((-X, SUITE - .72), (SUITE + .72, DOOR - .84), (DOOR + .84, X))] + [((min(x + q * a, x + q * (a + .19)), N - .46), (max(x + q * a, x + q * (a + .19)), N - .3)) for x, a in ((SUITE, .53), (DOOR, .65)) for q in (-1, 1)]
s.smooth('rubberSmooth', join([block((lo[0], .006, lo[1]), (hi[0], .05, hi[1])) for lo, hi in DARK]))

# ——— piers, the arches over them, and a rib down the middle ———
for z in PIERS:
    for x, t in ((-X, 90), (X, -90)): pier_shafts(s, (x, 0, z), t, CAP)
    ceiling_arch(s, -X, X, z, CAP, H)
v = s.vol((-.07, H - .1, N), (.07, H + .04, S), .02, bottom=True, light=.1); v.box((-.07, H - .08, N), (.07, H + .04, S), 'hearsaySmooth')
for f in (n, so, w, e): f.box(f.a0, f.a1, H - .1, H, 0, .05, 'hearsaySmooth')

# ——— the windows ———
for z in BAYS: pointed_window(s, w, z, 1.7, 4.15, sill=.42, trim='hearsaySmooth', orders=2, step=.08, hood=.1); c = s.vol((-.8, 0, -.21), (.8, .07, .21), .01, turn=90, at=(-X - .12, .42, z), soft=.03, light=.03); rounded(c, (-.8, 0, -.21), (.8, .07, .21), .03, 'officeLeather')
w.box(N, S, 0, .16, 0, .03, 'hearsaySmooth')

def lamp(at, h, r, lm, foot=.14):
    """A plain brass lamp with a pale shade, for a table or the floor."""
    x, y, z = at; k = r * 1.05; s.smooth('smoothBrass', join([lathe([(0, 0), (foot, 0), (foot, .012), (.02, .02), (0, .02)], 36).move(at), bar((x, y + .015, z), (x, y + h - k * .6, z), .009, seg=12)])); q = [(r - .002, 0), (r, 0), (r * .8, k), (r * .8 - .002, k)]; s.smooth('smoothOpal', lathe(fine(q, .04), 40).move((x, y + h - k, z))); s.smooth('smoothOpal', lathe(fine([(r * .8 - .003, k), (r - .003, 0)], .04), 40).move((x, y + h - k, z))); s.lamp('base', 'point', (x, y + h - k * .5, z), size=r * .5, lumens=lm, kelvin_=2600)

# ——— the far wall: panelling, two doors, and where a portrait used to be ———
def panels(f, a0, a1, h=CAP, each=.72):
    """Flat boards with a shadow line between them, on a stone foot, under a rail with a brass edge."""
    f.box(a0, a1, 0, h, 0, .04, WOOD); f.box(a0, a1, 0, .16, 0, .05, 'hearsaySmooth'); f.box(a0, a1, h - .1, h, 0, .08, across(WOOD)); f.box(a0, a1, h - .11, h - .1, 0, .07, 'oldBrass'); 
    for a in np.arange(np.ceil(a0 / each + .05), a1 / each - .05) * each: f.box(a - .005, a + .005, .16, h - .11, .02, .04, 'dark'); f.box(a - .005, a + .005, .16, h - .11, .03, .04, None)
panels(n, -X, X); panels(so, -X, X); [panels(f, .14, S) for f in (w, e)]; panels(e, N, -8.94); panels(w, N, -8.94)
D = pointed_doorway(s, n, DOOR, 1.26, 3.12, beyond=None, orders=2, step=.07); B = pointed_doorway(s, n, SUITE, 1.02, 2.72, beyond=None, orders=2, step=.06)
for x, k in ((DOOR, .7), (SUITE, .6)): v = s.vol((x - k, -.1, N - .48), (x + k, 0, N), .01); v.fill('hearsaySmooth')
pointed_door(s, n, DOOR, D, hinge=1, mat=WOOD, metal='oldBrass', part='door'); pointed_door(s, n, SUITE, B, hinge=1, back=-.46, open_=-64, mat=WOOD, metal='oldBrass')
PX = -1.2; n.box(PX - .7, PX + .7, 1.28, 3.02, .03, .04, 'walnutGhost')
[n.box(x - .005, x + .005, 1.28, 3.02, .03, .04, None) for x in (PX - .36, PX, PX + .36)]; [n.box(PX + q * .45 - .01, PX + q * .45 + .01, 2.93, 2.96, .04, .07, 'oldBrass') for q in (-1, 1)]; n.box(PX - .17, PX + .17, 1.13, 1.19, .04, .05, 'oldBrass')
p = lambda y, d: n.pt(PX, y, d); s.smooth('smoothBrass', join([bar((PX - .42, 3.17, N + .3), (PX + .42, 3.17, N + .3), .018, seg=14)] + [pipe([(PX + q * .2, 3.1, N + .05), (PX + q * .2, 3.2, N + .12), (PX + q * .2, 3.21, N + .22), (PX + q * .2, 3.18, N + .29)], .007, 8, .04) for q in (-1, 1)]))
s.lamp('base', 'area', (PX, 3.145, N + .3), (0, -1, -.24), (.8, .03), 300, 2800)
t = s.vol((-.85, 0, -.2), (.85, .82, .2), .01, at=(PX, 0, N + .27), light=.03, bottom=True); t.box((-.85, .74, -.2), (.85, .78, .2), G); t.box((-.83, .7, -.19), (.83, .74, .19), across(WOOD)); [t.box((x - .02, 0, z - .02), (x + .02, .7, z + .02), 'oldBrass') for x in (-.8, .8) for z in (-.16, .16)]; t.box((-.8, .12, -.17), (.8, .14, .17), across(WOOD))
q = vase(s, (PX - .52, .78, N + .27), .3, 'ceramic', 'bottle'); cut_stems(s, q, [((-.35, 1, .1), .55), ((.25, 1, .15), .62), ((.02, 1, .3), .42)], seed=8); wide_bowl(s, (PX + .38, .78, N + .28), .17, .08)

s.lamp('base', 'area', (0, CAP + .015, N + .06), (0, 1, -.12), (2 * X - .3, .03), 1500, 2800)     # a line of light on top of the panelling

# behind the far wall: a lit corridor, and the end of the living suite. Black boxes beyond them, so no sun gets in
v = s.vol((.3, -.1, N - 2.5), (5.7, 3.5, N - .48), .02, shell=True, light=.08); v.box((.3, -.1, N - 2.5), (5.7, 3.5, N - .48), 'hearsay'); v.box((.5, 0, N - 2.3), (5.5, 3.3, N - .5), None); v.box((.5, -.1, N - 2.3), (5.5, 0, N - .5), 'darkStone'); v.box((DOOR - .76, 0, N - .5), (DOOR + .76, 3.2, N - .4), None); v.box((.5, 3.2, N - 2.3), (5.5, 3.3, N - .5), 'plaster'); v.box((.5, 0, N - 2.3), (5.5, .16, N - 2.26), 'hearsaySmooth')
f = Face(v, 'z', N - 2.3, 1); f.y0 = 0; f.box(.5, 5.5, 1.1, 1.14, 0, .02, 'oldBrass'); s.smooth('smoothBrass', join([bar(f.pt(DOOR + q * .75, 1.75, .06), f.pt(DOOR + q * .75, 2.15, .06), .012, seg=12) for q in (-1, 1)]))
for q in (-1, 1): g = s.vol((-.08, -.08, -.08), (.08, .08, .08), .00625, at=f.pt(DOOR + q * .75, 2.2, .1), light=.03, bottom=True); g.ball((0, 0, 0), .075, 'shade'); s.lamp('door', 'point', f.pt(DOOR + q * .75, 2.2, .1), size=.06, lumens=1500)
s.lamp('door', 'area', (3.0, 3.18, N - 1.4), (0, -1, 0), (4.6, .5), 5200); s.hide['door'] = ['door']; s.group('door', colour=(1, .74, .46), level=0)
v = s.vol((-8.1, -.1, N - 4.3), (-3.0, 3.3, N - .48), .02, shell=True, light=.08); v.box((-8.1, -.1, N - 4.3), (-3.0, 3.3, N - .48), 'limeWash'); v.box((-7.9, 0, N - 4.1), (-3.2, 3.1, N - .5), None); v.box((-7.9, -.1, N - 4.1), (-3.2, 0, N - .5), 'officeFloor'); v.box((SUITE - .66, 0, N - .5), (SUITE + .66, 2.8, N - .4), None); Face(v, 'z', N - 4.1, 1).box(-7.9, -3.2, 0, 1.3, 0, .04, WOOD); v.box((-7.3, 0, N - 3.9), (-3.8, .02, N - .9), 'rug')
bed(s, (-6.42, .02, N - 2.62), 90, w=1.7, frame='sandWool', cover='linen', throw='sandWool'); b_ = drum_table(s, (-5.95, .02, N - 3.8), .24, .55, 'bottleStone'); lamp(b_, .56, .17, 1700, .07); s.lamp('base', 'area', (-5.6, 3.05, N - 2.3), (0, -1, 0), (1.6, .8), 900, 2700); picture_frame(s, Face(v, 'z', N - 4.1, 1), -5.3, 1.85, .5, .66, 'oldBrass', art='judgeRug')
s.shade((-8.2, -.1, N - 4.4), (-8.0, 3.4, N - .5)); s.shade((-8.2, 3.2, N - 4.4), (5.9, 3.5, N - .5)); s.shade((-8.2, -.1, N - 4.4), (5.9, 3.5, N - 4.2))

# ——— the fire, and Justice over it ———
FZ = -4.4; FX = X - .38; e.box(FZ - .8, FZ + .8, 0, 1.3, -.46, 0, 'soot'); e.box(FZ - .72, FZ + .72, .06, 1.2, -.42, .12, None); e.box(FZ - .72, FZ + .72, 0, .06, -.42, 0, 'soot')
v = s.vol((FX - .3, 0, FZ - 1.25), (X, H, FZ + 1.25), .01, shell=True, light=.04); v.box((FX, 0, FZ - 1.15), (X, H, FZ + 1.15), 'hearsaySmooth'); f = Face(v, 'x', FX, -1); f.box(FZ - .98, FZ + .98, 0, 1.42, 0, .06, G); O = PointedArch(1.3, .32, .72, flat=True)
f.box(FZ - 1.08, FZ + 1.08, 1.42, 1.50, 0, .2, G); f.box(FZ - 1.04, FZ + 1.04, 1.39, 1.42, 0, .12, 'oldBrass'); carve(f, FZ - .8, FZ + .8, 0, 1.2, 0, .09, lambda a, y: O.within(a - FZ, y, .05), 'oldBrass'); carve(f, FZ - .8, FZ + .8, 0, 1.2, -.38, -.02, lambda a, y: O.within(a - FZ, y, .08), 'soot'); carve(f, FZ - .8, FZ + .8, 0, 1.2, -.38, .1, lambda a, y: O.within(a - FZ, y), None)
h_ = s.vol((-1.2, 0, -.3), (1.2, .06, .3), .01, at=(FX - .3, 0, FZ), turn=90, light=.03); h_.fill(G)
NI = PointedArch(.86, .75, 3.25); carve(f, FZ - .7, FZ + .7, 1.6, 4.2, 0, .03, lambda a, y: NI.within(a - FZ, y, .1) & (y > 1.68), 'hearsaySmooth'); carve(f, FZ - .7, FZ + .7, 1.6, 4.2, 0, .04, lambda a, y: NI.line(a - FZ, y, .02, .09) & (y > 1.68), 'oldBrass'); carve(f, FZ - .6, FZ + .6, 1.7, 4.2, -.38, .04, lambda a, y: NI.within(a - FZ, y, .05) & (y > 1.73), None)
nv = s.vol((FX, 1.7, FZ - .52), (X, 4.12, FZ + .52), .01, soft=.05, light=.03, bottom=True); g = Face(nv, 'x', FX, -1); IN = lambda k: (lambda a, y: NI.within(a - FZ, y, k) & (y > 1.78 - k)); carve(g, FZ - .52, FZ + .52, 1.7, 4.12, -.36, 0, IN(.05), 'hearsaySmooth'); carve(g, FZ - .52, FZ + .52, 1.7, 4.12, -.36, 0, IN(0), G); carve(g, FZ - .52, FZ + .52, 1.7, 4.12, -.34, 0, IN(0), None)
justice(s, (FX + .155, 1.78, FZ), -90, 1.72, b=.01); s.lamp('base', 'area', (FX + .06, 3.72, FZ), (.35, -1, 0), (.05, .4), 380, 2800); downlight(s, 3.7, 4.86, FZ, (FX + .1, 3.1, FZ), 1500, 20); [s.lamp('base', 'area', (FX + .02, 1.8, FZ + .42 * q), (.5, 1, -q * .5), (.03, .06), 90, 2700) for q in (-1, 1)]
for q in (-1, 1): s.smooth('smoothBrass', lathe([(0, 0), (.05, 0), (.052, .008), (.02, .02), (.009, .04), (.009, .2), (.016, .21), (.009, .22), (.009, .28), (.026, .295), (.026, .3), (0, .3)], 28).move((FX - .1, 1.5, FZ + q * .88))); s.smooth('wax', lathe([(0, 0), (.0115, 0), (.0115, .2), (0, .203)], 16).move((FX - .1, 1.8, FZ + q * .88)))
rng = np.random.default_rng(3); v = s.vol((X, 0, FZ - .7), (X + .42, .5, FZ + .7), .01, bottom=True, light=.03)
for i in range(60): a, d, r = rng.uniform(-.5, .5), rng.uniform(.1, .34), rng.uniform(.012, .03); v.ball((X + d, .07 + r * .5, FZ + a), r, 'ember' if rng.random() < .5 else 'soot')
for a0, a1, d, y, r in ((-.42, .4, .14, .15, .05), (-.38, .44, .3, .155, .055), (-.34, .3, .22, .245, .05)): g = s.vol((-.5, -.07, -.07), (.5, .07, .07), .01, turn=90 + 6 * (d * 9 - 2), at=(X + d, y, FZ), bottom=True, light=.03, soft=.03); g.fn((a0, -.07, -.07), (a1, .07, .07), lambda x, yy, z: np.hypot(yy, z) < r, 'barkRough'); [g.fn((min(a, a + k), -.07, -.07), (max(a, a + k), .07, .07), lambda x, yy, z: np.hypot(yy, z) < r - .01, 'cutLog') for a, k in ((a0, .02), (a1, -.02))]
for a in (-.32, -.1, .12, .34): s.lamp('fire', 'point', (X + .16, .36, FZ + a), size=.09, lumens=5200, colour=(1.75, .82, .28))
s.fire((X + .2, .14, FZ - .42), (X + .2, .14, FZ + .42), .5)

# ——— the law, floor to ceiling, either side of it ———
SETS = ('calf', 'calf', 'calf', 'officeLeather', 'oxblood', 'blackLeather')
for z, k in ((-1.6, 5), (-7.2, 9)):
    d = law_library(s, (X - .175, 0, z + .004), -90, 2.15, 4.72, .36, mat=WOOD, metal='oldBrass', sets=SETS, title=('blackLeather', 'oxblood', 'oldBrass', 'oldBrass'), seed=k, open_={5: ((1, 4),), 9: ((2, 3),)}[k])
    c = s.vol((-1.0, -.02, -.02), (1.0, .02, .02), .01, turn=90, at=(X - .62, 4.6, z), bottom=True); c.fill('oldBrass'); s.lamp('base', 'area', (X - .62, 4.57, z), (.3, -1, 0), (.04, 1.9), 650, 2800)
    s.smooth('smoothBrass', bar((X - .45, 3.0, z - 1.1), (X - .45, 3.0, z + 1.1), .014, seg=12))
LZ = -7.75; P = lambda x, y, z: (X - .47 - x, y, LZ + z); s.smooth('smoothBrass', join([pipe([P(-.03, 3.02, q), P(.03, 3.06, q), P(.05, 3.0, q)], .01, 8, .03) for q in (-.2, .2)]))
for q in (-1, 1): l = s.vol((-.02, 0, -.02), (.86, 3.08, .02), .01, at=(X - .43, 0, LZ + q * .21), turn=180, light=.05); l.fn((-.02, 0, -.02), (.86, 3.08, .02), lambda x, y, z: np.abs(x - .06 - (3.05 - y) * .2) < .03, WOOD)
for i in range(1, 10): y = i * .3; l = s.vol((-.03, 0, -.19), (.03, .02, .19), .01, at=(X - .43 - .06 - (3.05 - y) * .2, y, LZ), light=.05); l.fill(across(WOOD))

def club_chair(at, turn, mat='calf'):
    """A low square armchair in one leather, on a dark plinth."""
    v = s.vol((-.42, 0, -.42), (.42, .74, .42), .01, turn=turn, at=at, soft=.04, light=.03); v.box((-.36, 0, -.36), (.36, .07, .36), 'dark'); rounded(v, (-.41, .07, -.41), (.41, .3, .4), .03, mat); rounded(v, (-.27, .28, -.24), (.27, .46, .41), .06, mat); v.fn((-.42, .2, -.42), (.42, .74, -.1), lambda x, y, z: soft(x, y, z + (y - .4) * .14, (0, .48, -.27), (.41, .25, .1), .06), mat)
    for q in (-1, 1): rounded(v, (min(q * .28, q * .41), .2, -.38), (max(q * .28, q * .41), .59, .4), .05, mat)

# ——— somewhere to talk, by the middle window; somewhere to read, by the fire ———
v = s.vol((-1.55, 0, -1.45), (1.55, .02, 1.45), .01, at=(-3.75, 0, -4.4), light=.05); v.fill('rug')
sofa(s, (-4.65, .02, -4.4), 90, 2.3, mat='bottleVelvet'); club_chair((-2.7, .02, -5.15), -80); club_chair((-2.7, .02, -3.65), -101); t = drum_table(s, (-3.65, .02, -4.4), .42, .34, 'travertine')
books(s, (t[0] - .1, t[1], t[2] - .12), 24, 3, 6, lying=True); glass(s, (t[0] + .16, t[1], t[2] + .12), 'tumbler'); glass(s, (t[0] + .04, t[1], t[2] + .22), 'tumbler'); bottle(s, (t[0] - .1, t[1], t[2] + .22), 0, 'spirit', 'amberGlass', None)
lamp((-5.35, 0, -5.98), 1.62, .2, 800)
club_chair((4.5, 0, -5.45), 112); u = drum_table(s, (4.75, 0, -4.35), .2, .5, G); mug(s, (u[0] + .02, u[1], u[2]), 30, 'porcelain')
fern(s, pot(s, (-5.75, 0, -9.65), .24, .52), 17, .66); s.lamp('base', 'area', (-6.15, .06, -10.1), (.12, 1, -.05), (.2, .2), 900, 2700)     # up through the leaves, onto the corner

# ——— your desk: half-centimetre blocks on top ———
TY = .76; Q = .005; d = s.vol((-1.25, .69, -1.2), (1.25, TY, -.3), Q, light=.02, bottom=True); d.box((-1.25, .7, -1.2), (1.25, TY, -.3), 'blackWalnutAcross'); d.box((-1.25, .69, -1.2), (1.25, .7, -.3), 'oldBrass')
for a, c in (((-1.25, -1.2), (1.25, -1.195)), ((-1.25, -.305), (1.25, -.3)), ((-1.25, -1.2), (-1.245, -.3)), ((1.245, -1.2), (1.25, -.3))): d.box((a[0], TY - .005, a[1]), (c[0], TY, c[1]), None)     # a softened edge
d.box((-.58, TY - .005, -1.08), (.58, TY, -.36), 'oldBrass'); d.box((-.575, TY - .005, -1.075), (.575, TY, -.365), 'officeLeather')
k = s.vol((-1.22, 0, -1.17), (1.22, .69, -.32), .01, light=.04)
for q in (-1, 1): a, c = sorted((q * .72, q * 1.2)); k.box((a, .06, -1.15), (c, .69, -.34), WOOD); k.box((a + .02, 0, -1.13), (c - .02, .06, -.36), 'dark'); [k.box((a + .02, y, -.34), (c - .02, y + .005, -.33), 'dark') for y in (.25, .45)]; [k.box(((a + c) / 2 - .06, y, -.33), ((a + c) / 2 + .06, y + .02, -.32), 'oldBrass') for y in (.16, .36, .57)]
k.box((-.72, .12, -1.13), (.72, .69, -1.1), WOOD); [k.box((x, .1, -1.17), (x + .03, .67, -1.15), WOOD) for x in np.arange(-1.18, 1.17, .06)]
library_lamp(s, (-.70, TY, -1.0), 8, .37, .28, shade='lampGreen', lm=420)
telephone(s, (.86, TY, -.98), -14)
s.lamp('base', 'spot', (0, 4.7, -.42), (0, -1, -.05), .08, 2600 * 12.6, 2900, angle=36, blend=.95); s.lamp('base', 'spot', (-.9, 3.6, 2.2), (1.3, -2.0, -4.2), .1, 4200 * 12.6, 2900, angle=26, blend=.95)     # one for what lies on the desk, and one from behind you for the face of whoever stands at it
CX, CZ = -.68, -.60; s.smooth('porcelain', lathe(fine(dish(.074, .012, t=.003), .01, 3), 48).move((CX, TY, CZ))); a = np.linspace(-1.3, 1.3, 12)
s.smooth('porcelain', join([lathe(vessel(curve([(0, 0), (.022, 0), (.024, .004), (.036, .022), (.041, .045), (.043, .058)]), .0025), 48), pipe([(.038 + .02 * np.cos(k_), .034 + .017 * np.sin(k_), 0) for k_ in a], .0032, 8)]).move((CX, TY + .005, CZ), 145)); s.smooth('soil', lathe([(.0385, .044), (.02, .0442), (0, .044)], 32).move((CX, TY + .005, CZ))); s.smooth('smoothSteel', spoon().move((CX + .012, TY + .012, CZ + .055), 98, (.75, 1, .62)))
tr = s.vol((-.12, 0, -.035), (.12, .015, .035), Q, turn=-5, at=(-.98, TY, -.62), light=.02); tr.fill(WOOD); tr.box((-.11, .005, -.025), (.11, .015, .025), 'officeLeather'); tr.box((-.11, .01, -.025), (.11, .015, .025), None)
s.smooth('ink', join([bar((-.07, 0, 0), (.012, 0, 0), .0058, .0062, seg=16, each=.012), bar((.012, 0, 0), (.066, 0, 0), .0066, .0052, seg=16, each=.012)]).move((-.98, TY + .0165, -.62), -5)); s.smooth('smoothBrass', join([bar((.009, 0, 0), (.015, 0, 0), .0070, seg=16, each=.003), bar((.02, .0072, 0), (.055, .0066, 0), .0011, seg=8, each=.01), bar((.066, 0, 0), (.07, 0, 0), .0045, .002, seg=12, each=.002)]).move((-.98, TY + .0165, -.62), -5))
v = s.vol((-.13, 0, -.04), (.13, .03, .04), Q, turn=9, at=(1.0, TY, -.55), light=.02); v.fill(WOOD); v.box((-.13, 0, .035), (.13, .03, .04), 'oldBrass'); s.smooth('smoothOak', join([lathe([(0, 0), (.02, 0), (.021, .012), (.012, .02), (.0085, .034), (.0095, .05), (.016, .066), (.0165, .076), (.01, .087), (0, .09)], 24, 60).move((x, .03, 0)) for x in (-.08, 0, .08)]).move((1.0, TY, -.55), 9))
# your chair
c = s.vol((-.36, 0, -.36), (.36, 1.3, .4), .00625, at=(0, 0, .22), part='chair', soft=.045, light=.04); A_, B_ = (-.36, 0, -.36), (.36, 1.3, .4); c.cyl((0, 0), .24, .02, .06, 'oldBrass'); c.cyl((0, 0), .035, .06, .36, 'oldBrass'); rounded(c, (-.29, .34, -.3), (.29, .48, .28), .06, 'officeLeather'); c.fn(A_, B_, lambda x, y, z: soft(x, y, z - (y - .4) * .08 - .10 * 0, (0, .86, .27), (.27, .42, .065), .06), 'officeLeather')
for q in (-1, 1): c.fn(A_, B_, lambda x, y, z: soft(x, y, z, (q * .315, .64, .02), (.035, .035, .22), .03), 'officeLeather'); c.box((q * .315 - .015, .4, -.1), (q * .315 + .015, .62, -.06), 'oldBrass'); c.box((q * .315 - .015, .4, .12), (q * .315 + .015, .62, .16), 'oldBrass')

# ——— the wall behind you ———
TH = PointedArch(1.8, 1.56, 1.6); so.box(-1.3, 1.3, 0, 3.35, 0, .09, None); carve(so, -1.3, 1.3, 0, 3.4, 0, .06, lambda a, y: TH.within(a, y, .14), 'hearsaySmooth'); carve(so, -1.3, 1.3, 0, 3.4, .03, .07, lambda a, y: TH.within(a, y, .03), 'oldBrass'); carve(so, -1.3, 1.3, 0, 3.4, .02, .08, lambda a, y: TH.within(a, y), G); carve(so, -1.3, 1.3, 0, 3.4, .05, .1, lambda a, y: TH.within(a, y), None)
for x in (-3.2, 3.2): sconce(s, so, x, 2.1, lm=450)
sconce(s, w, 1.3, 2.1, lm=450)

e.box(.67, 1.83, 1.25, 2.75, .04, .07, 'oldBrass'); e.box(.69, 1.81, 1.27, 2.73, .05, .07, None); e.box(.69, 1.81, 1.27, 2.73, .04, .05, 'officeLeather'); [e.box(1.25 - w_, 1.25 + w_, y_, y_ + .01, .05, .06, 'oldBrass') for y_, w_ in ((1.62, .4), (1.66, .4), (1.86, .3), (2.1, .2), (2.36, .1))]; [e.box(a_ - .005, a_ + .005, 1.67, top_, .05, .06, 'oldBrass') for a_, top_ in ((.95, 1.86), (1.55, 1.86), (1.05, 2.1), (1.45, 2.1), (1.15, 2.36), (1.35, 2.36), (1.25, 2.6))]; s.lamp('base', 'area', (X - .32, 2.98, 1.25), (.3, -1, 0), (.03, .9), 260, 2800); s.smooth('smoothBrass', bar((X - .32, 3.0, .8), (X - .32, 3.0, 1.7), .016, seg=14)); s.smooth('smoothBrass', pipe([(X - .05, 2.95, 1.25), (X - .16, 3.03, 1.25), (X - .32, 3.0, 1.25)], .008, 8, .04))

# ——— light from the tops of the piers, up into the arches ———
for z in PIERS:
    for q in (-1, 1): [s.lamp('base', 'area', (q * (X - .2), CAP + .03, z + k * .2), (-q * .4, 1, k * .1), (.14, .08), 110, 2700) for k in (-1, 1)]

s.group('fire', 'fire'); s.lamp('flash', 'area', (-X - .6, 3.0, -4.4), (1, -.25, 0), (3.5, 7.5), 2600)
s.look(box=((-X, 0, N), (X, H, S)), eye=(0, 1.6, -3.6), mirror=0, above=11, stops=-.6)
s.window(.02, .02, (4.9, 3.24, N - 4.45), 0, spill=False)     # never seen: a room is boxed in black except where it has windows, and this one tells the engine there is something behind the far wall
s.grid((-X + .5, .3, N + .4), (X - .5, 2.7, S - .5), (1.0, .8, .96))

s.extra['marks'] = {'visitor.door': [2.05, 0, -9.7, 12], 'visitor.mid': [1.35, .02, -6.0, 13], 'visitor.desk': [.45, .02, -2.05, 12], 'visitor.out': [4.6, 0, -12.1, -90]}
s.extra['drop'] = [.62, .765, -.7]; s.extra['folder'] = [0, .765, -.66]
EYE = (0, 1.22, 0)
s.shot('desk', EYE, turn=(0, -5), fov=46, wide=74); s.shot('down', EYE, (0, .765, -.66), fov=30, wide=42); s.shot('door', EYE, (1.9, 1.45, N), fov=26, wide=40); s.shot('windows', EYE, turn=(56, 4), fov=50, wide=76); s.shot('fire', EYE, turn=(-55, 5), fov=50, wide=76); s.shot('wide', (4.6, 1.75, -9.6), (-1.6, 1.35, -1.6), fov=50, wide=78)
s.finish()
