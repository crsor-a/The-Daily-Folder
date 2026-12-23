"""The Crawford's reception, played only from the desk. The camera is at (0, 1.55, 0) looking down -z; y = 0 is the desk's floor and the lounge is .45 lower."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
s = Scene('reception', 'crawford'); F = -.45; TOP = 4.15; END = -14.6; WALL = -10.4; IN = 4.4; W = 7.6; B = .01

# ——— floor, ceiling and the far side walls ———
v = s.vol((-W, F - .1, END - .1), (W, F + .1, -4), B, shell=True); v.box((-W, F - .1, END - .1), (W, F, -4), 'darkStone')
v.cyl((-3.0, -7.3), 1.78, F, F + .02, 'rug'); v.box((1.3, F, -9.0), (4.75, F + .02, -5.75), 'rugDark')
c = s.vol((-W, 3.8, END - .1), (W, 4.7, -4), .025, shell=True, light=.1); c.box((-W, TOP, END - .1), (W, 4.7, -4), 'plaster'); c.box((-W, TOP, WALL), (W, 4.5, WALL + .3), 0)       # a slot over the walls, with the light hidden in it
c.box((-W, TOP - .1, END - .1), (W, TOP, END), 'bronzeDark'); c.box((-W, 3.8, -4.05), (W, 4.7, -4), 'plaster')
for q in (-1, 1): e = s.vol((min(q * W, q * (W + .1)) - .1, F, WALL), (max(q * W, q * (W + .1)) + .1, TOP, -4), .025, shell=True, light=.1); e.box((min(q * W, q * (W + .3)), F, WALL), (max(q * W, q * (W + .3)), TOP, -4), 'plasterDark')
# steps down, with light under each edge
t = s.vol((-W, F - .05, -4.75), (W, .02, -3.95), .01, shell=False)
for i, (z, y) in enumerate(((-4.0, -.15), (-4.35, -.3))): t.box((-W, F, z - .35), (W, y, -3.95), 'darkStone'); t.box((-W, y - .05, z - .35), (W, y - .02, z - .31), 'strip')
t.box((-W, F, -4.0), (W, 0, -3.95), 'darkStone'); t.box((-W, -.05, -4.0), (W, -.02, -3.97), 'strip')
for y, z, dn, lm in ((-.035, -4.02, .9, 160), (-.185, -4.37, .9, 160), (-.335, -4.72, .2, 80)): s.lamp('base', 'area', (0, y - .02, z), (0, -dn, -1), (14, .02), lm, 2700)   # the lowest is a hand above the floor: aimed along it, or it burns a line into it

# ——— left: smoked-oak slats round two bronze lifts ———
LIFTS = {'A': -5.35, 'B': -6.75}; H = 2.5; v = s.vol((-W, F, WALL - 2.5), (-IN + .15, TOP + .3, WALL + .12), B, shell=True); v.box((-W, F, WALL - 2.5), (-IN, TOP + .3, WALL), 'dark'); f = Face(v, 'z', WALL, 1)
fins(f, -W, -IN - .02, F + .06, TOP + .3, keep=[(x - .62, x + .62, F + H + .07) for x in LIFTS.values()]); f.box(-W, -IN, F, F + .06, 0, .02, 'bronzeDark')
v.box((-IN - .02, F, WALL - 2.5), (-IN, TOP + .3, WALL + .04), 'bronzeDark'); g = Face(v, 'x', -IN, 1); g.box(WALL - 2.5, WALL + .04, F, TOP + .3, -.02, 0, 'travertine')
for n, x in LIFTS.items():
    f.portal(x - .55, x + .55, F, F + H, .06, 0, .06, 'bronze'); f.box(x - .55, x + .55, F, F + H, -.4, .06, None)
    v.box((x - .67, F, WALL - 2.0), (x + .67, F + H + .2, WALL - .22), 'bronze'); v.box((x - .65, F, WALL - 1.9), (x + .65, F + H + .1, WALL - .2), 0); v.box((x - .65, F + .02, WALL - 1.95), (x + .65, F + H + .1, WALL - 1.9), 'mirror'); v.box((x - .55, F, WALL - .25), (x + .55, F + H, WALL - .18), 0)
    v.box((x - .65, F + H + .08, WALL - 1.9), (x + .65, F + H + .1, WALL - .2), 'plaster'); v.box((x - .5, F + H + .07, WALL - 1.6), (x + .5, F + H + .08, WALL - .6), 'strip'); f.box(x - .47, x + .47, F + H + .2, F + H + .25, .02, .05, 'dark')
    f.box(x - .5, x + .5, F + H + .18, F + H + .27, .04, .05, 'dark'); s.extra.setdefault('needles', {})[n] = [x, F + H + .225, WALL + .055]
    nd = s.vol((-.05, -.01, 0), (.05, .01, .01), B, at=(x, F + H + .225, WALL + .05), part=f'needle{n}'); nd.fill('lens')
    for k in (0, 1): d = s.vol((0, 0, 0), (.55, H, .03), B, at=(x - .55 + k * .55, F, WALL - .15), part=f'lift{n}{k}'); d.fill('bronze'); d.box((.54 if k == 0 else 0, 0, .02), (.55 if k == 0 else .01, H, .03), 0)
    s.lamp('base', 'area', (x, F + H - .02, WALL - .06), (0, -1, 0), (1.0, .05), 14, 2700)
f.box(-6.09, -6.01, F + 1.0, F + 1.2, .03, .05, 'bronze'); f.box(-6.06, -6.04, F + 1.09, F + 1.11, .05, .06, 'lens')
s.extra['lifts'] = {k: [x, F, WALL] for k, x in LIFTS.items()}; s.lamp('lift', 'area', (LIFTS['A'], F + H + .05, WALL - 1.05), (0, -1, 0), (1.0, .9), 700); s.hide['lift'] = ['liftA0', 'liftA1']
s.lamp('base', 'area', (LIFTS['B'], F + H + .05, WALL - 1.05), (0, -1, 0), (1.0, .9), 320, 2700)   # the other cab: always lit, and shut in behind its doors

# ——— right: one great book-matched stone, a lit wine wall, and the dining-room doors ———
D = 6.45; DH = 2.9; v = s.vol((IN - .15, F, WALL - 2.5), (W, TOP + .3, WALL + .12), B, shell=True); v.box((IN, F, WALL - 2.5), (W, TOP + .3, WALL), 'darkMarble'); f = Face(v, 'z', WALL, 1); wx0, wx1, wy0, wy1 = IN + .16, IN + 1.06, F + .24, F + 3.4
f.box(wx0, wx1, wy0, wy1, -.36, 0, None); f.box(wx0, wx1, wy0, wy1, -.38, -.36, 'backlight'); f.portal(wx0, wx1, wy0, wy1, .02, -.36, .02, 'bronze'); f.box(wx0 - .02, wx1 + .02, wy0 - .02, wy0, -.36, .02, 'bronze')
wine = s.vol((wx0, wy0, WALL - .36), (wx1, wy1, WALL), B, light=.03, bottom=True); rng = np.random.default_rng(4)
for i in range(24):
    y = wy0 + .1 + i * .13; wine.box((wx0, y - .01, WALL - .27), (wx1, y, WALL - .26), 'bronzeDark'); wine.box((wx0, y - .01, WALL - .14), (wx1, y, WALL - .13), 'bronzeDark')
    for j in range(3):
        if rng.random() < .13: continue
        a = wx0 + .01 + j * .3; k = 1 if rng.random() < .8 else -1; m = ['bottle', 'bottle', 'bottle', 'label']; cz = WALL - .2; r = lambda x: np.where(x < .19, .038, np.where(x < .225, .038 - (x - .19) * .7, .014))
        wine.fn((a, y, cz - .05), (a + .29, y + .08, cz + .05), lambda x, yy, z: (yy - y - .038) ** 2 + (z - cz) ** 2 < r((x - a) if k > 0 else (a + .29 - x)) ** 2, 'bottle')
        l = (a + .05, a + .13) if k > 0 else (a + .16, a + .24); wine.fn((l[0], y, cz), (l[1], y + .08, cz + .05), lambda x, yy, z: (np.abs(yy - y - .038) < .028) & ((yy - y - .038) ** 2 + (z - cz) ** 2 > .029 ** 2), 'label', only='bottle')
s.lamp('base', 'area', ((wx0 + wx1) / 2, (wy0 + wy1) / 2, WALL - .34), (0, 0, 1), (.86, 3.1), 260, 2700)
f.portal(D - .8, D + .8, F, F + DH, .05, 0, .06, 'bronze'); f.box(D - .8, D + .8, F, F + DH, -.4, .06, None)
v.box((D - 1.12, F, WALL - 2.4), (W, F + DH + .1, WALL - .3), 'plaster'); v.box((D - 1.1, F, WALL - 2.3), (D + 1.1, F + DH + .05, WALL - .25), 0); v.box((D - .8, F, WALL - .35), (D + .8, F + DH, WALL - .2), 0); bk = Face(v, 'z', WALL - 2.3, 1); bk.box(D - .6, D + .6, F + .7, F + 2.3, 0, .03, 'dark'); bk.box(D - .58, D + .58, F + .72, F + 2.28, .03, .04, 'art')
s.lamp('door', 'area', (D, F + DH, WALL - 1.5), (0, -1, -.35), (1.4, .1), 420); s.lamp('door', 'area', (D, F + DH, WALL - .9), (0, -1, 0), (1.2, .5), 160); s.hide['door'] = ['doorL', 'doorR']
for k, part in enumerate(('doorL', 'doorR')):
    d = s.vol((0, 0, 0), (.8, DH, .1), B, at=(D - .8 + k * .8, F, WALL - .2), part=part); d.box((0, 0, 0), (.8, DH, .05), 'walnut'); h = .73 if k == 0 else .04; d.box((h, .5, .07), (h + .03, DH - .5, .09), 'bronze'); d.box((h, .6, .05), (h + .03, .64, .07), 'bronze'); d.box((h, DH - .64, .05), (h + .03, DH - .6, .07), 'bronze'); d.box((.79 if k == 0 else 0, 0, .04), (.8 if k == 0 else .01, DH, .05), 0)
f.box(D - .8, D + .8, F + DH - .02, F + DH, -.1, -.08, 'strip'); s.lamp('base', 'area', (D, F + DH - .03, WALL - .06), (0, -1, .12), (1.5, .05), 60, 2700)
s.extra['doors'] = dict(L=[D - .8, F, WALL - .2], R=[D + .8, F, WALL - .2], at=[D, F, WALL])

# ——— the glass, and the city beyond it ———
v = s.vol((-W, F, END - .1), (W, TOP, END + .1), .02, light=.1)
for x in (-7.5, -4.5, -1.5, 1.5, 4.5, 7.5): v.box((x - .02, F, END - .08), (x + .02, TOP, END), 'bronzeDark')
v.box((-W, F, END - .08), (W, F + .06, END), 'bronzeDark')
s.lamp('base', 'area', (0, 1.6, END - .5), (0, 0, 1), (14.8, 4.4), 70, colour=(.55, .82, 1.5)); s.lamp('flash', 'area', (1.5, 3.4, END - 1.2), (-.05, -.5, 1), (13, 3), 900)

# ——— light ———
for q, p in ((-1, 420), (1, 1050)): s.lamp('base', 'area', (q * (W + IN) / 2, TOP + .28, WALL + .2), (0, -1, -.16), (3.1, .05), p, 2800)          # washing down the two walls
for r, y in ((1.25, 3.2), (.78, 3.42)):                                                                                               # two rings of light
    s.smooth('smoothBronze', lathe([(r - .022, y + .008), (r - .025, y + .012), (r - .025, y + .05), (r + .025, y + .05), (r + .025, y + .012), (r + .022, y + .008)], 128).move((0, 0, -8.4))); s.smooth('smoothGlow', lathe([(r - .022, y + .009), (r - .018, y), (r + .018, y), (r + .022, y + .009)], 128, 60).move((0, 0, -8.4)))
    for a in np.arange(10) * np.pi / 5: s.lamp('base', 'area', (r * np.cos(a), y - .02, -8.4 + r * np.sin(a)), (0, -1, 0), (.3, .1), 34 * r, 2700); s.lamp('base', 'area', (r * np.cos(a), y + .08, -8.4 + r * np.sin(a)), (0, 1, 0), (.3, .1), 20 * r, 2700)
    s.smooth('smoothBronze', join([rod((r * np.cos(a), y + .04, -8.4 + r * np.sin(a)), (r * np.cos(a), TOP, -8.4 + r * np.sin(a)), .003, seg=5) for a in np.arange(3) * 2.1 + r]))
def spot(x, z, to=None, cd=700, angle=36, y=TOP, k=2800):
    lv = s.vol((-.05, 0, -.05), (.05, .02, .05), .01, at=(x, y - .02, z), bottom=True); lv.box((-.05, 0, -.05), (.05, .02, .05), 'dark'); lv.box((-.03, 0, -.03), (.03, .01, .03), 'lens'); t = np.array(to or (x, F, z)) - (x, y, z); s.lamp('base', 'spot', (x, y - .06, z), tuple(t), .04, cd * 12.6, k, angle=angle, blend=.95)
spot(0, -5.9, cd=420, angle=40); spot(0, -11.7, cd=260, angle=40); spot(-3.0, -7.2, cd=430, angle=38); spot(3.0, -7.0, cd=640, angle=36); spot(5.9, -8.6, (6.45, .5, WALL), 900, 40); spot(-2.6, -10.2, (-3.35, .4, -12.1), 620, 26); spot(3.4, -10.6, (3.75, .6, -12.3), 520, 40)

# ——— somewhere to sit ———
arc_sofa(s, (-3.0, F + .02, -7.3), 28, R=1.32, span=165); tub_chair(s, (-2.35, F + .02, -6.15), 196, mat='cognacLeather'); t = drum_table(s, (-3.05, F + .02, -7.3), .4, .34, 'travertine', turn=12); u = drum_table(s, (-2.62, F + .02, -7.72), .24, .46, 'darkMarble', turn=5); candle(s, (t[0] - .12, t[1], t[2] + .1), 'candle'); candle(s, (t[0] + .02, t[1], t[2] + .2), 'candle', .045)
globe_lamp(s, (-4.72, F + .02, -7.0), 1.5, .14, 340)
sofa(s, (3.05, F + .02, -8.35), 4, 2.4, mat='boucle'); tub_chair(s, (1.95, F + .02, -6.5), 122, mat='charcoalWool'); tub_chair(s, (4.05, F + .02, -6.45), 232, mat='charcoalWool'); t = drum_table(s, (3.05, F + .02, -7.05), .44, .32, 'darkMarble', turn=0); candle(s, (t[0] + .14, t[1], t[2] + .08), 'candle', .05); candle(s, (t[0] + .03, t[1], t[2] + .19), 'candle')
bowl = s.vol((-.17, 0, -.17), (.17, .1, .17), .01, at=(t[0] - .12, t[1], t[2] - .08)); bowl.fn((-.17, 0, -.17), (.17, .1, .17), lambda x, y, z: (np.hypot(x, z) < .06 + .1 * np.sqrt(np.clip(y / .1, 0, 1))) & (np.hypot(x, z) > .045 + .1 * np.sqrt(np.clip((y - .02) / .1, 0, 1)) - 9 * (y < .02)), 'bone')
for q in (-1, 1): n = s.vol((-1.1, 0, -.24), (1.1, .42, .24), .02, at=(q * 3.0, F, -13.75)); n.box((-1.1, .1, -.24), (1.1, .14, .24), 'bronzeDark'); n.fn((-1.1, .14, -.24), (1.1, .42, .24), lambda x, y, z: soft(x, y, z, (0, .28, 0), (1.1, .14, .24), .05), 'charcoalWool'); [n.box((x - .02, 0, -.2), (x + .02, .1, .2), 'bronzeDark') for x in (-.9, .9)]

# art: a T-bone in polished stone, spotlit like it cost a million
pl = s.vol((-.3, 0, -.3), (.3, .78, .3), .01, turn=18, at=(-3.35, F, -12.1)); pl.fill('travertine'); pl.box((-.3, 0, -.3), (.3, .03, .3), 0); pl.box((-.26, 0, -.26), (.26, .03, .26), 'dark')
st = s.vol((-.5, 0, -.08), (.5, .92, .08), .005, turn=18, at=(-3.35, F + .78, -12.1), light=.02, soft=.02)
from PIL import Image, ImageDraw
def outline(points, x, y, g=0):
    """Is (x, y) inside a smooth closed curve through these points, shrunk by g?"""
    P = np.array(points); n = len(P); c = []
    for i in range(n):
        p0, p1, p2, p3 = P[i - 1], P[i], P[(i + 1) % n], P[(i + 2) % n]
        for u in np.linspace(0, 1, 12, endpoint=False): c.append(.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3))
    k = 800; im = Image.new('L', (k, k)); ImageDraw.Draw(im).polygon([((a + .5) * k, b * k) for a, b in c], fill=1); from scipy.ndimage import distance_transform_edt as edt; d = edt(np.array(im)) / k
    return d[np.clip((np.asarray(y) * k).astype(int), 0, k - 1), np.clip(((np.asarray(x) + .5) * k).astype(int), 0, k - 1)] > g
CUT = [(-.41, .52), (-.385, .72), (-.27, .86), (-.08, .895), (.12, .885), (.30, .83), (.405, .70), (.395, .55), (.29, .44), (.15, .36), (.06, .23), (-.03, .10), (-.17, .03), (-.31, .07), (-.385, .20), (-.40, .36)]; TEE = [(-.24, .80), (-.25, .755), (-.20, .73), (-.10, .735), (-.045, .70), (-.05, .55), (-.075, .40), (-.105, .30), (-.075, .255), (-.02, .28), (.01, .42), (.03, .58), (.05, .69), (.12, .725), (.23, .715), (.285, .735), (.285, .785), (.22, .81), (.05, .80), (-.12, .815)]
A, Z = (-.5, 0, -.08), (.5, .92, .08); st.fn(A, Z, lambda x, y, z: outline(CUT, x, y) & (np.abs(z) < .055), 'bone'); st.fn(A, Z, lambda x, y, z: outline(CUT, x, y, .032) & (np.abs(z) < .06), 'beef'); st.fn(A, Z, lambda x, y, z: outline(TEE, x, y) & (np.abs(z) < .07), 'bone')
s.smooth('smoothBronze', rod((0, F + .76, 0), (0, F + .84, 0), .02).move((-3.35, 0, -12.1)))
PX, PZ = 3.8, -12.3; s.smooth('bowl', lathe(vessel([(0, 0), (.2, 0), (.215, .012), (.27, .12), (.32, .28), (.335, .4), (.335, .46)], .018), 64).move((PX, F, PZ))); s.smooth('soil', lathe([(0, .425), (.2, .422), (.32, .412)], 40).move((PX, F, PZ))); print('leaves', olive_tree(s, (PX, F + .42, PZ))); s.lamp('base', 'spot', (3.45, F + .1, -11.75), (.35, 1.5, -.5), .03, 140 * 12.6, 2800, angle=60)

# ——— where you stand ———
u = s.vol((-W, -.1, -4), (W, 3.2, 1.7), .025, shell=True, light=.1); u.box((-W, -.1, -4), (W, 0, 1.7), 'darkStone'); u.box((-W, 2.9, -4), (W, 3.2, 1.7), 'plaster'); u.box((-W, 0, 1.5), (W, 2.9, 1.7), 'walnut'); u.box((-W, 0, -4), (-4.6, 2.9, 1.7), 'plasterDark'); u.box((4.6, 0, -4), (W, 2.9, 1.7), 'plasterDark')
w = s.vol((-W, 0, -4.05), (W, 3.8, -4), .025, shell=True, light=.1); w.box((-W, 0, -4.025), (W, 3.8, -4), 'plasterDark'); w.box((-4.6, 0, -4.05), (4.6, 2.9, -4), 0)   # the wall round the opening, seen from the lounge
for x, z, cd, to in ((-.4, -.7, 85, (-.2, .76, -.62)), (.4, -.7, 85, (.2, .76, -.62)), (0, -2.6, 260, (0, 0, -2.6))): s.lamp('base', 'spot', (x, 2.85, z), tuple(np.array(to) - (x, 2.85, z)), .05, cd * 12.6, 2800, angle=46, blend=.95)
# the desk: half-centimetre blocks
Q = .005; d = s.vol((-1.3, .6, -1.45), (1.3, 1.1, -.2), Q, light=.02); d.box((-1.3, .7, -1.0), (1.3, .76, -.22), 'oakAcross'); d.box((-1.3, .7, -.23), (1.3, .76, -.22), 'bronze'); d.box((-1.3, .6, -1.42), (1.3, 1.03, -1.0), 'travertine'); d.box((-1.3, 1.03, -1.45), (1.3, 1.07, -.97), 'blackStone'); d.box((-1.3, 1.015, -1.005), (1.3, 1.03, -.99), 0); d.box((-1.3, 1.02, -1.0), (1.3, 1.03, -.985), 'strip')
low = s.vol((-1.3, 0, -1.42), (1.3, .6, -.95), .02, light=.08); low.fill('travertine'); s.lamp('base', 'area', (0, 1.012, -.975), (0, -1, .35), (2.5, .012), 9, 2700)
d.box((-.36, .76, -.86), (.36, .765, -.34), 'taupeLeather')
# on the desk: a mushroom lamp, a stone bowl of matchbooks, one branch in a black vase, a pen
LX, LZ = -.68, -1.23; s.smooth('smoothBronze', lathe([(0, 0), (.058, 0), (.058, .006), (.052, .010), (.012, .013), (.0085, .022), (.0085, .20), (0, .2)], 40).move((LX, 1.07, LZ))); dome = [(np.cos(a) * .108, .186 + np.sin(a) * .088) for a in np.linspace(0, np.pi / 2, 14)]
s.smooth('smoothOpal', lathe([(.1, .186)] + dome, 56, 60).move((LX, 1.07, LZ))); s.smooth('smoothOpal', lathe([(0, .262), (.05, .252), (.085, .222), (.1, .186)], 40, 80).move((LX, 1.07, LZ)))
s.lamp('base', 'area', (LX, 1.07 + .2, LZ), (0, -1, 0), (.14, .14), 60, 2600); s.lamp('base', 'point', (LX, 1.07 + .22, LZ), size=.04, lumens=40, kelvin_=2600)
s.smooth('bowl', lathe(vessel([(0, 0), (.045, 0), (.05, .004), (.078, .022), (.098, .045), (.104, .06)], .006), 56).move((.44, 1.07, -1.19)))
for i, (x, z, a) in enumerate(((-.03, .01, 24), (.028, -.02, -31), (.0, .03, 71), (.005, -.012, 8))): k = s.vol((-.025, 0, -.02), (.025, .01, .02), Q, turn=a, at=(.44 + x, 1.082 + i * .0103, -1.19 + z), light=.02); k.fill('match'); k.box((-.025, 0, .013), (.025, .01, .02), 'match')
VX = .80; s.smooth('ceramic', lathe(vessel([(0, 0), (.036, 0), (.05, .02), (.062, .055), (.06, .09), (.042, .125), (.022, .15), (.019, .175), (.026, .195)], .004), 48).move((VX, 1.07, -1.22)))
cut_stems(s, (VX, 1.2, -1.22), [((-.45, 1, .05), .42), ((-.9, .8, -.1), .32), ((.12, 1, -.1), .30)]); s.lamp('base', 'spot', (.45, 2.85, -.5), (.27, -1.35, -.7), .04, 160 * 12.6, 2800, angle=22, blend=.9)
s.smooth('ink', join([rod((-.07, 0, 0), (.05, 0, 0), .0055, .0055), rod((.05, 0, 0), (.066, 0, 0), .005, .001)]).move((.27, .771, -.52), turn=72)); s.smooth('smoothBrass', rod((-.012, 0, 0), (-.004, 0, 0), .0062).move((.27, .771, -.52), turn=72))
# the tablet and its stand; the screen is ordinary HTML laid over it
T = (0, .845, -.6); tilt = 34; TW, TH = .30, .205; o = [(x * (TW / 2 - .012) + .012 * np.cos(a), y * (TH / 2 - .012) + .012 * np.sin(a)) for x, y, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0 + 90, 6))]
s.smooth('screen', slab(o, -.004, .003, .0015).move(T, tilt=tilt)); s.smooth('smoothBronze', join([block((-.05, .765, -.72), (.05, .771, -.54)), rod((0, .768, -.70), (0, .855, -.635), .009, seg=16), block((-.09, .765, -.525), (.09, .79, -.515))]))
s.screen('tablet', T, 0, TW, TH, tilt); s.sky = (.0025, .003, .005); s.grid((-6.8, F + .3, -14), (6.8, F + 2.7, -1), (.85, .8, .8666666667)); 
s.look(exposure=.36, box=[(-W, F, END), (W, TOP, 1.5)], eye=(0, 1.3, -7.4), mirror=F, roof=dict(x=[-8, 8], z=[-14.7, 3], y=5), above=90, view=-1.6, city=(.012, .0085, .0058)); s.window(15.2, 4.6, (0, 1.85, -14.64), bay=3, first=-7.5)
for g in ('lift', 'door'): s.group(g, colour=(.82, .55, .3), level=0)
s.group('candle', 'candle', (1, .5, .16)); s.group('flash', 'flash')
s.finish()
