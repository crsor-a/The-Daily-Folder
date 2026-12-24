"""The holding wing: a corridor you walk down, eye at 1.62, from z 1 to z -24. 2.6 wide, 3.0 high. No daylight. Two barred gates slide away into the -x wall."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
from scene import lampcol as COL
s = Scene('wing', 'gavel'); X, H, Z1, Z0 = 1.3, 3.0, 1.0, -24.0; HI, LO, FL = 'cellPaint', 'cellPaintLow', 'wingFloor'; TUBE = 3750; DADO = 1.2
rng = np.random.default_rng(8); wob = noise3(5)

# ——— the shell: painted concrete, pale above and dark below ———
v = s.vol((-X - .42, -.1, Z0 - .1), (X + .42, .1, Z1 + .1), .01, shell=True, light=.05); v.box((-X - .42, -.1, Z0), (X + .42, 0, Z1), FL)
path = lambda x, z: np.abs(x + .16 * (wob(z * .4, 1, 2) - .5))
v.fn((-.7, -.01, Z0), (.7, 0, Z1), lambda x, y, z: path(x, z) < .36 + .1 * (wob(x * 2, 3, z * .9) - .5), 'wingWorn'); v.fn((-.7, -.01, Z0), (.7, 0, Z1), lambda x, y, z: path(x, z) < .2 + .1 * (wob(x * 2, 8, z * .8) - .5), 'wingWorner')          # where everyone has walked
v.fn((-.9, -.01, -13.1), (.4, 0, -11.2), lambda x, y, z: np.hypot((x + .3) / .5, (z + 12.1) / .75) + .35 * (wob(x * 4, 9, z * 4) - .5) < .95, 'wetFloor')
for z in (-9.0, -18.5): v.box((-.15, -.01, z - .15), (.15, 0, z + .15), 'gatePaint'); [v.box((-.13, -.02, z + q), (.13, 0, z + q + .02), 'dark') for q in np.arange(-.12, .12, .04)]
c = s.vol((-X - .1, H - .1, Z0 - .1), (X + .1, H + .2, Z1 + .1), .025, shell=True, light=.1); c.box((-X, H, Z0), (X, H + .2, Z1), HI)
def side(q):
    v = s.vol((min(q * (X - .06), q * (X + .4)), 0, Z0), (max(q * (X - .06), q * (X + .4)), H, Z1), .01, shell=True, light=.05); f = Face(v, 'x', q * X, -q); f.y1, f.a0, f.a1, f.thick, f.cuts = H, Z0, Z1, .4, []
    f.box(Z0, Z1, 0, DADO, -.4, 0, LO); f.box(Z0, Z1, DADO, H, -.4, 0, HI); f.box(Z0, Z1, DADO, DADO + .03, -.4, 0, 'gatePaint'); f.box(Z0, Z1, 0, .09, 0, .01, 'gatePaint')
    for _ in range(46): a, y, l = rng.uniform(Z0 + .2, Z1 - .6), rng.choice([.28, .31, .46, .74]) + rng.normal(0, .02), rng.uniform(.06, .5); f.box(a, a + l, y, y + .01, -.01, 0, HI if rng.random() < .2 else 'gatePaint')      # trolleys
    return f
W, E = side(-1), side(1)
def end(z, q):
    v = s.vol((-X, 0, min(z + q * .06, z - q * .3)), (X, H, max(z + q * .06, z - q * .3)), .01, shell=True, light=.05); f = Face(v, 'z', z, q); f.y1 = H; f.box(-X, X, 0, DADO, -.3, 0, LO); f.box(-X, X, DADO, H, -.3, 0, HI); f.box(-X, X, DADO, DADO + .03, -.3, 0, 'gatePaint'); return f
FAR, NEAR = end(Z0, 1), end(Z1, -1)

# ——— steel doors ———
def leaf(v, w, h, number=None, hatch=True, window=False):
    """A cell door in its own space, hinge at x 0, facing +z."""
    v.box((0, 0, -.03), (w, h, .02), 'wingDoor'); v.box((.05, .05, .02), (w - .05, h - .05, .03), 'wingDoor')
    v.box((w / 2 - .09, 1.46, .02), (w / 2 + .09, 1.64, .04), 'steel')
    if window: v.box((w / 2 - .12, 1.4, -.03), (w / 2 + .12, 1.72, .04), 'steel'); v.box((w / 2 - .09, 1.43, -.03), (w / 2 + .09, 1.69, .04), None)
    else: v.box((w / 2 - .06, 1.49, .02), (w / 2 + .06, 1.61, .04), 'dark')
    if hatch: v.box((w / 2 - .19, .96, .02), (w / 2 + .19, 1.2, .045), 'steel'); v.box((w / 2 - .17, .98, .04), (w / 2 + .17, 1.18, .045), 'wingDoor'); v.box((w / 2 - .05, 1.13, .04), (w / 2 + .05, 1.16, .055), 'steel')
    v.box((w - .15, .98, .02), (w - .04, 1.24, .07), 'steel'); v.box((w - .11, 1.05, .07), (w - .08, 1.11, .075), 'dark')
    for y in (.3, 1.05, h - .3): v.box((0, y - .07, .02), (.05, y + .07, .05), 'steel')
def cell_door(f, a, number, w=.92, h=2.08):
    f.box(a - w / 2 - .07, a + w / 2 + .07, 0, h + .07, -.12, .02, 'gatePaint'); f.box(a - w / 2, a + w / 2, 0, h, -.12, .06, None); f.box(a - w / 2, a + w / 2, 0, h, -.2, -.12, 'dark')
    d = s.vol((0, 0, -.03), (w, h - .01, .08), .01, turn=f.turn, at=spot_at(f.pt(a, .005, -.09), f.turn, (-w / 2, 0, 0)), light=.04); leaf(d, w, h - .01); painted(f, a, 2.27, str(number), .3, 'stencilDark')
    p = f.pt(a - f.right * -(w / 2 + .22), 1.5, 0); k = s.vol((-.05, -.08, 0), (.05, .08, .03), .01, at=p, turn=f.turn, light=.04); k.fill('steel'); k.box((-.03, -.05, .02), (.03, .03, .03), 'paper'); s.smooth('smoothRed' if number == 4 else 'smoothSteel', lathe([(.016, 0), (.016, .012), (0, .014)], 14).move(spot_at(p, f.turn, (0, .055, .03)), f.turn, tilt=90))
for f, a, n in ((W, -2.35, 1), (W, -8.3, 2), (E, -7.6, 3), (W, -11.4, 4), (E, -11.2, 5), (W, -16.9, 6), (E, -17.6, 7), (W, -20.6, 8)): cell_door(f, a, n)

# the last door: +x at z -22. Behind it a slice of a lit room, seen as it opens
CD, w, h = -22.0, 1.0, 2.1; E.box(CD - w / 2 - .08, CD + w / 2 + .08, 0, h + .08, -.4, .02, 'gatePaint'); E.box(CD - w / 2, CD + w / 2, 0, h, -.4, .06, None)
r = s.vol((X + .42, -.1, CD - 1.9), (X + 3.0, 2.9, CD + 1.5), .025, shell=True, light=.1); r.fill('cellConcrete'); r.box((X + .3, 0, CD - 1.8), (X + 2.9, 2.8, CD + 1.4), None); r.box((X + .3, -.1, CD - 1.8), (X + 2.9, 0, CD + 1.4), FL)
wl = s.vol((X + .4, 0, CD - 1.8), (X + .44, 2.8, CD + 1.4), .02, light=.1); wl.box((X + .4, 0, CD - 1.8), (X + .44, 2.8, CD + 1.4), 'cellConcrete'); wl.box((X + .3, 0, CD - w / 2), (X + .5, h, CD + w / 2), None)
d = s.vol((0, 0, -.03), (w - .01, h - .01, .08), .01, turn=-90, at=(X + .1, .005, CD - w / 2 + .005), part='cellDoor', light=.03); leaf(d, w - .01, h - .01, window=True, hatch=False)
painted(E, CD, 2.27, 'INTERVIEW', .15, 'stencilDark'); g = s.vol((w / 2 - .1, 1.42, -.01), (w / 2 + .09, 1.7, .0), .01, turn=-90, at=(X + .1, .005, CD - w / 2 + .005), part='cellDoor'); g.fill('litGlass'); s.lamp('base', 'area', (X + .02, 1.56, CD), (-1, -.35, 0), (.18, .26), 60, 2900)
s.group('inside', 'steady', COL(3600), 0); s.hide['inside'] = ['cellDoor']; s.lamp('inside', 'area', (X + 1.6, 2.7, CD - .1), (-.35, -1, 0), (.9, .9), 2600, 3600); 
s.lamp('base', 'area', (X + .06, .012, CD), (-1, -.02, 0), (.9, .015), 22, 2900)

# ——— two gates that slide into the wall ———
def gate(z, part):
    W.box(z - .06, z + .06, 0, 2.36, -.4, .06, None); W.portal(z - .06, z + .06, 0, 2.36, .06, -.02, .015, 'gatePaint')
    f = s.vol((-X, 2.34, z - .05), (X, H, z + .05), .01, bottom=True, light=.05); f.box((-X, 2.34, z - .05), (X, 2.44, z + .05), 'gatePaint'); f.box((-X, 2.94, z - .03), (X, H, z + .03), 'gatePaint'); s.smooth('smoothGate', join([bar((x, 2.44, z), (x, 2.94, z), .0125, seg=8, each=.12) for x in np.arange(-X + .1, X - .05, .125)]))
    p = s.vol((X - .06, 0, z - .06), (X, 2.34, z + .06), .01, light=.05); p.fill('gatePaint'); t = s.vol((-X, 0, z - .03), (X, .01, z + .03), .01); t.fill('steel'); t.box((-X, 0, z - .01), (X, .01, z + .01), 'dark')
    at = (-X, 0, z); g = s.vol((0, .02, -.03), (2.54, 2.34, .03), .01, at=at, part=part, bottom=True, light=.03)
    for y0, y1 in ((.03, .1), (1.02, 1.09), (2.26, 2.33)): g.box((0, y0, -.02), (2.54, y1, .02), 'gatePaint')
    for x in (0, 2.48): g.box((x, .03, -.03), (x + .06, 2.33, .03), 'gatePaint')
    g.box((2.22, .92, -.03), (2.5, 1.22, .03), 'steel'); g.box((2.34, 1.03, .02), (2.38, 1.11, .03), 'dark'); g.box((2.24, 1.17, .02), (2.27, 1.2, .03), 'neonRed')
    s.smooth('smoothGate', join([bar((x, a, 0), (x, b, 0), .0125, seg=8, each=.12) for x in np.arange(.16, 2.44, .125) for a, b in ((.1, 1.02), (1.09, 2.26)) if not (x > 2.2 and a < 1 or x > 2.2 and False)]).move(at), part=part)
gate(-5.0, 'gate1'); gate(-14.0, 'gate2'); s.extra['slide'] = dict(gate1=[-2.46, 0, 0], gate2=[-2.46, 0, 0])

# ——— light: tubes across the ceiling. One fails, one died a while ago ———
def tube(z, lm=1500, group='base', dead=False):
    b = s.vol((-.66, 0, -.07), (.66, .07, .07), .01, at=(0, H - .07, z), bottom=True, light=.03); b.box((-.66, .03, -.05), (.66, .07, .05), 'plasticWhite'); b.box((-.66, 0, -.03), (-.62, .04, .03), 'plasticWhite'); b.box((.62, 0, -.03), (.66, .04, .03), 'plasticWhite')
    s.smooth('tubeGlow' if group == 'base' and not dead else 'tubeSmooth', bar((-.62, H - .065, z), (.62, H - .065, z), .015, seg=10, each=.1))
    if not dead: s.lamp(group, 'area', (0, H - .085, z), (0, -1, 0), (1.22, .03), lm * .75, TUBE); [s.lamp(group, 'area', (0, H - .06, z + q * .03), (0, -.1, q), (1.22, .02), lm * .125, TUBE) for q in (-1, 1)]
s.group('broken', 'broken', COL(TUBE), 1, 2.0)
for z, lm in ((-.6, 620), (-3.7, 900), (-12.9, 1050), (-16.0, 800)): tube(z, lm)
tube(-6.8, dead=True); tube(-9.8, 1100, group='broken'); tube(-19.1, dead=True); tube(-23.1, 330)

# ——— the guard's window: warm, cramped, somebody's ———
G, gw, g0, g1 = -3.45, 1.5, 1.02, 2.06; E.box(G - gw / 2 - .06, G + gw / 2 + .06, g0 - .06, g1 + .06, -.4, .02, 'gatePaint'); E.box(G - gw / 2, G + gw / 2, g0, g1, -.4, .06, None); E.box(G - gw / 2 - .06, G + gw / 2 + .06, g0 - .04, g0, -.4, .05, 'steel')
b = s.vol((X + .42, -.1, G - 1.4), (X + 2.4, 2.7, G + 1.4), .02, shell=True, light=.08); b.fill('plasterWarm'); b.box((X + .3, 0, G - 1.3), (X + 2.3, 2.6, G + 1.3), None)
wl = s.vol((X + .4, 0, G - 1.3), (X + .44, 2.6, G + 1.3), .02, light=.08); wl.box((X + .4, 0, G - 1.3), (X + .44, 2.6, G + 1.3), 'plasterWarm'); wl.box((X + .3, g0, G - gw / 2), (X + .5, g1, G + gw / 2), None)
s.smooth('glass', block((X + .2, g0, G - gw / 2), (X + .206, g1, G + gw / 2))); s.smooth('smoothGate', join([bar((X + .3, g0, z), (X + .3, g1, z), .008, seg=8, each=.12) for z in (G - .25, G + .25)]))
dk = s.vol((X + .44, .7, G - .95), (X + 1.0, .98, G + .95), .01, light=.03, bottom=True); dk.box((X + .44, .94, G - .95), (X + 1.0, .98, G + .95), 'ash')
s.smooth('smoothBlack', join([block((-.24, .1, -.01), (.24, .4, .015)), rod((0, 0, -.03), (0, .15, -.02), .014, seg=8), block((-.1, 0, -.1), (.1, .012, .06))]).move((X + .82, .98, G - .52), -66)); cc = s.vol((-.225, 0, 0), (.225, .27, .005), .005, turn=-66, at=spot_at((X + .82, 1.095, G - .52), -66, (0, 0, .016)), light=.03)
for q, (x, y) in enumerate(((-.22, .01), (.005, .01), (-.22, .14), (.005, .14))): cc.box((x, y, 0), (x + .215, y + .12, .005), 'cctv'); cc.fn((x, y, 0), (x + .215, y + .12, .005), lambda a, b, c: np.abs(a - x - .1 - .008 * q) > .014 + np.abs(y + .068 + .006 * q - b) * 1.25, 'cctvDark'); cc.box((x + .01, y + .1, 0), (x + .05, y + .11, .005), 'cctv')
mug(s, (X + .6, .98, G + .28), 50, 'enamelRed' if False else 'porcelain'); snake_plant(s, pot(s, (X + .6, .98, G + .62), .06, .1), h=.26); papers(s, (X + .68, .98, G + .02), 4); books(s, (X + .92, .98, G + .45), 90, 4, 3)
sh = Face(None, 'x', X + 2.3, -1); shelf(s, sh, G + .5, 1.6, .9, .22, 'ash', 'blackSteel'); books(s, (X + 2.18, 1.6, G + .5), -90, 9, 5); noticeboard(s, sh, G - .45, 1.62, .8, .7, n=6, seed=9); s.smooth('paintedNavy', slab(pill(.4, .12, .05), .9, 1.5, .05).move((X + 1.9, .25, G + 1.05), 0))
sc = X + .8, 2.35, G - .1; s.lamp('base', 'area', (sc[0] + .2, 2.55, sc[2]), (-.1, -1, 0), (.5, .5), 1500, 2850); dl = s.vol((-.26, 0, -.26), (.26, .04, .26), .02, at=(sc[0] + .2, 2.56, sc[2]), bottom=True); dl.fill('strip')
# a child's drawing, taped inside the glass so the corridor can see it: a house, a sun, and a very tall guard with a very big key
P = s.vol((-.15, 0, 0), (.15, .21, .005), .005, turn=-88, at=(X + .19, g0 + .5, G - .5), light=.03); K = lambda m, pts, r=.006: [P.fn((-.15, 0, 0), (.15, .21, .005), (lambda a, b: lambda x, y, z: (lambda t: np.hypot(x - a[0] - t * (b[0] - a[0]), y - a[1] - t * (b[1] - a[1])) < r)(np.clip(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + 1e-9), 0, 1)))(p, q), m) for p, q in zip(pts, pts[1:])]
P.fill('paper'); K('enamelGreen', [(-.14, .025), (.14, .028)], .007); K('enamelRed', [(-.12, .03), (-.12, .1), (-.075, .145), (-.03, .1), (-.03, .03)]); K('enamelRed', [(-.12, .1), (-.03, .1)]); K('bucketYellow', [(-.1, .185), (-.098, .185)], .017); K('paintedNavy', [(.04, .03), (.055, .09), (.055, .135)]); K('paintedNavy', [(.055, .09), (.07, .03)]); K('paintedNavy', [(.015, .11), (.095, .115)]); K('enamelRed', [(.055, .155), (.056, .155)], .017); K('paintedNavy', [(.035, .172), (.075, .172)], .005); K('bucketYellow', [(.095, .115), (.13, .115)], .005); K('bucketYellow', [(.13, .115), (.13, .1)], .005)
for q in (-1, 1): t = s.vol((-.02, -.008, 0), (.02, .008, .005), .005, turn=-88, at=(X + .1845, g0 + .705, G - .5 + q * .13), light=.03); t.fill('stencil')

# ——— pipes, trays and wires ———
def pipe_run(x, y, r, mat, z0=Z0, z1=Z1, step=2.4):
    s.smooth(mat, bar((x, y, z0), (x, y, z1), r, seg=12, each=.4)); q = np.sign(x)
    for z in np.arange(z1 - 1.2, z0, -step): c = s.vol((min(x - q * r * 1.4, q * X), y - r * 1.4, z - .02), (max(x - q * r * 1.4, q * X), y + r * 1.4, z + .02), .01, light=.04, bottom=True); c.fill('steel')
pipe_run(-X + .1, 2.78, .055, 'smoothWhite'); pipe_run(-X + .075, 2.62, .03, 'smoothGate'); s.smooth('smoothRed', bar((X - .08, 2.86, Z0), (X - .08, 2.86, Z1), .024, seg=10, each=.4))
s.smooth('smoothGate', pipe([(-X + .075, 2.62, -10.1), (-X + .075, 2.5, -10.1), (-X + .075, 1.0, -10.1), (-X + .075, .02, -10.1)], .026, 10, .15)); s.smooth('smoothRed', join([pipe([(.085 * np.cos(a), .085 * np.sin(a), 0) for a in np.linspace(0, 2 * np.pi, 22)], .009, 8)] + [bar((0, 0, 0), (.08 * np.cos(a), .08 * np.sin(a), 0), .006, seg=6) for a in (.4, 2.5, 4.6)] + [rod((0, 0, -.09), (0, 0, .01), .012, seg=8)]).move((-X + .19, 1.32, -10.1), 90))
t = s.vol((X - .34, 2.66, Z0), (X - .12, 2.72, Z1), .01, light=.06, bottom=True); t.box((X - .34, 2.66, Z0), (X - .12, 2.67, Z1), 'zinc'); t.box((X - .34, 2.66, Z0), (X - .33, 2.72, Z1), 'zinc'); t.box((X - .13, 2.66, Z0), (X - .12, 2.72, Z1), 'zinc')
for k, (dx, m) in enumerate(((.17, 'smoothBlack'), (.22, 'smoothBlack'), (.27, 'smoothGate'))): s.smooth(m, pipe([(X - dx + .012 * np.sin(z * 1.3 + k * 2), 2.685, z) for z in np.arange(Z0 + .05, Z1, .5)], .013, 6))
for z in np.arange(-.9, Z0, -2.0): h_ = s.vol((X - .35, 2.64, z - .015), (X, 2.66, z + .015), .01, bottom=True); h_.fill('steel'); s.smooth('smoothSteel', bar((X - .33, 2.72, z), (X - .33, H, z), .004, seg=5, each=.14))
def camera(x, z, turn):
    s.smooth('smoothWhite', lathe([(0, -.11), (.03, -.105), (.055, -.085), (.062, -.055)], 24, 80).move((x, H, z))); s.smooth('smoothBlack', lathe([(0, -.112), (.032, -.107), (.05, -.09)], 24, 80).move((x, H - .001, z))); s.smooth('smoothWhite', lathe([(.062, -.055), (.075, -.05), (.075, 0)], 24).move((x, H, z)))
camera(.75, -5.6, 0); camera(-.75, -13.5, 0); camera(-.7, -23.5, 0)

# ——— small things people left ———
painted(W, -6.55, .45, 'HOLDING', .36, 'stencil', worn=.3); painted(E, -15.45, .45, '6–8', .36, 'stencil', worn=.3)
notice(s, W, -4.35, 1.62, .3, .42, 0, 3, 'paper', head='NO PHONES', seed=4); notice(s, E, -5.75, 1.6, .21, .297, 1, 8, seed=11); notice(s, E, -13.2, 1.62, .3, .42, 0, 4, 'paper', head='SPEAK UP', seed=5)
b = s.vol((-.17, 0, -.22), (.17, .42, .22), .01, turn=14, at=(-.85, .06, -12.35), light=.03, soft=.02); b.fn((-.17, .02, -.22), (.17, .32, .22), lambda x, y, z: (np.abs(x) < .115 + y * .13) & (np.abs(z) < .16 + y * .13), 'bucketYellow'); b.fn((-.17, .06, -.22), (.17, .34, .22), lambda x, y, z: (np.abs(x) < .1 + y * .13) & (np.abs(z) < .145 + y * .13), None); b.box((-.12, .06, -.17), (.12, .2, .17), 'wetFloor'); b.box((-.15, .28, -.21), (.15, .36, -.05), 'gatePaint'); b.box((-.12, .28, -.18), (.12, .36, -.08), None)
s.smooth('rubberSmooth', join([rod((x - .012, .03, z), (x + .012, .03, z), .03, seg=12).move((-.85, 0, -12.35), 14) for x in (-.1, .1) for z in (-.15, .15)])); s.smooth('smoothOak', bar((-.86, .16, -12.36), (-1.225, 1.55, -12.62), .0125, seg=8)); s.smooth('rope', join([bar((-.86 + .012 * np.cos(a), .27, -12.36 + .012 * np.sin(a)), (-.86 + .075 * np.cos(a), .15, -12.36 + .075 * np.sin(a)), .013, .015, seg=5) for a in np.arange(12) * np.pi / 6]))
for q in (-1, 1): g = s.vol((-.15, 0, -.008), (.15, .6, .008), .008, at=(.08, 0, -11.5 + q * .13), turn=q * 0, light=.04); g.fn((-.15, 0, -.01), (.15, .6, .01), lambda x, y, z: (np.abs(x) < .135) & ~((np.abs(x) < .05) & (y > .52) & (y < .56)), 'bucketYellow')
lettering(s, (.08, .32, -11.361), 0, 'STILL', .06, 'ink', weight=700); lettering(s, (.08, .22, -11.361), 0, 'WET', .06, 'ink', weight=700)
def steel_chair(at, turn):
    v = s.vol((-.23, 0, -.25), (.23, .84, .24), .00625, turn=turn, at=at, light=.03, bottom=True); v.box((-.21, .445, -.2), (.21, .46, .22), 'steel'); v.fn((-.2, .54, -.25), (.2, .82, -.16), lambda x, y, z: np.abs(z + .2 + (y - .46) * .1) < .006, 'steel'); P = lambda *p: spot_at(at, turn, p)
    s.smooth('smoothSteel', join([pipe([P(q * .2, 0, .2), P(q * .2, .44, .19)], .011, 8, .1) for q in (-1, 1)] + [pipe([P(q * .2, 0, -.24), P(q * .2, .44, -.195), P(q * .2, .82, -.235)], .011, 8, .1) for q in (-1, 1)]))
steel_chair((-1.02, 0, -15.1), 84); ex = -X + .11, .55, -13.35; s.smooth('smoothRed', lathe([(0, 0), (.07, 0), (.075, .02), (.075, .38), (.05, .43), (.022, .45), (0, .45)], 24, 50).move(ex)); s.smooth('smoothBlack', join([rod((ex[0], 1.0, ex[2]), (ex[0], 1.05, ex[2]), .018, seg=10), bar((ex[0], 1.05, ex[2]), (ex[0] + .1, 1.09, ex[2]), .009, seg=6), pipe([(ex[0], 1.02, ex[2]), (ex[0] + .06, 1.0, ex[2] + .06), (ex[0] + .08, .85, ex[2] + .08), (ex[0] + .075, .68, ex[2] + .06)], .009, 6)]))
box(s, (1.05, 0, -19.9), 84, (.42, .28, .32)); box(s, (1.07, .285, -19.93), 97, (.36, .22, .28)); s.smooth('paper', lathe(vessel([(0, 0), (.028, 0), (.038, .09)], .0015), 20).move((X - .02, g0 + .001, G + .62)))
# the clock over the first gate. Its hands are parts that turn about z; rest is twelve o'clock
cp = s.vol((-.2, -.2, 0), (.2, .2, .02), .01, at=(0, 2.69, -4.95), light=.04); cp.fill('gatePaint'); C = (0, 2.69, -4.93); clk = Face(None, 'z', -4.93, 1)
up = lambda m: Mesh(np.stack([m.p[:, 0], -m.p[:, 2], m.p[:, 1]], 1), np.stack([m.n[:, 0], -m.n[:, 2], m.n[:, 1]], 1), m.i).move(C)
s.smooth('smoothBlack', up(lathe([(0, 0), (.17, 0), (.17, .035), (.157, .035), (.157, .02)], 40))); s.smooth('smoothWhite', up(lathe(fine([(.157, .02), (0, .021)]), 40))); s.smooth('ink', up(join([slab([(-w_, -.145), (w_, -.145), (w_, -l), (-w_, -l)], .021, .0225).move((0, 0, 0), k * 30) for k in range(12) for w_, l in (((.005, .115) if k % 3 == 0 else (.003, .125)),)])))
for part, l, w_, z in (('clockHour', .085, .0065, .026), ('clockMinute', .13, .0045, .029)): m = s.vol((-.01, -.01, 0), (.01, .01, .005), .005, at=(C[0], C[1], C[2] + z), part=part, light=.02); m.fill('dark'); s.smooth('ink', Mesh(*(lambda q: (np.stack([q.p[:, 0], -q.p[:, 2], q.p[:, 1]], 1), np.stack([q.n[:, 0], -q.n[:, 2], q.n[:, 1]], 1), q.i))(slab([(-w_, .02), (w_, .02), (w_ * .6, -l), (-w_ * .6, -l)], 0, .002))).move((C[0], C[1], C[2] + z)), part=part)
s.extra['clock'] = dict(hour='clockHour', minute='clockMinute', late=2)
# the end of the corridor, and the way you came
office_door(s, FAR, -.35, 1.0, 2.1, mat='wingDoor', handle='smoothSteel'); painted(FAR, -.35, 2.27, 'FIRE EXIT', .15, 'stencilDark'); office_door(s, NEAR, 0, 1.1, 2.1, mat='wingDoor', handle='smoothSteel')

s.extra['marks'] = dict(guard1=[.85, 0, -5.75, -35], guard2=[.95, 0, -23.05, -35], door=[.75, 0, CD, 90]); s.extra['walk'] = [[0, 1.62, .4], [0, 1.62, -3.6], [.05, 1.62, -6.5], [0, 1.62, -10], [.05, 1.62, -12.8], [0, 1.62, -17], [-.1, 1.62, -20.4], [-.3, 1.62, -22]]
s.sky = (.0006, .0007, .0007); s.grid((-1.1, .25, Z0 + .3), (1.1, 2.65, Z1 - .3), (.55, .8, .7625))
s.look(box=[(-X - .3, 0, Z0 - .1), (X + 2.95, H, Z1 + .1)], eye=(0, 1.6, -9), mirror=0, exposure=.15)
s.shot('start', (0, 1.62, .4), (.12, 1.5, -10), fov=50, wide=74); s.shot('gate', (-.25, 1.62, -3.0), (.35, 1.55, -9), fov=48, wide=72); s.shot('middle', (.2, 1.62, -8.6), (-.12, 1.3, -14), fov=50, wide=74); s.shot('last', (-.5, 1.62, -18.9), (.5, 1.4, -22.6), fov=50, wide=74); s.shot('window', (.1, 1.55, -2.3), (1.9, 1.35, -3.9), fov=44, wide=66)
s.finish()
