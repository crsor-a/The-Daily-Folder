"""The private dining room. Origin in the middle of the floor; the glass is the long side at z = -3.2. You stand at (0, 1.7, 2.4), or look straight down."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
s = Scene('dining', 'crawford'); X, Z, H = 4.5, 3.2, 3.4; B = .01; TY = .75; CZ = -.2
SEATS = [(-2.1, CZ, 90)] + [(x, -1.12, 0) for x in (-1.2, -.4, .4, 1.2)] + [(2.1, CZ, -90)] + [(x, .72, 180) for x in (1.2, .4, -.4, -1.2)]           # where, and which way they face (0 is into the room)

# ——— floor and rug ———
v = s.vol((-X - .1, -.1, -Z - .1), (X + .1, .1, Z + .1), B, shell=True); v.box((-X, -.1, -Z), (X, 0, Z), 'darkStone'); v.fn((-3.0, 0, -2.0), (3.0, .02, 1.75), lambda x, y, z: soft(x, z, 0, (0, -.12, 0), (2.95, 1.8, .1), .12), 'rug')
# ——— ceiling: a slot of light all the way round, and one air vent over seat 5 ———
c = s.vol((-X - .1, H - .2, -Z - .1), (X + .1, H + .3, Z + .1), .025, shell=True, light=.1, part='ceiling'); c.box((-X, H, -Z), (X, H + .3, Z), 'plaster'); c.box((-X, H, Z - .2), (X, H + .15, Z), 0); c.box((-X, H, -Z), (-X + .2, H + .15, Z), 0); c.box((X - .2, H, -Z), (X, H + .15, Z), 0); c.box((-X, H - .1, -Z), (X, H, -Z + .1), 'bronzeDark')
g = s.vol((-.3, -.02, -.3), (.3, .02, .3), B, at=(1.2, H, -1.12), part='vent', bottom=True); g.box((-.3, -.02, -.3), (.3, .02, .3), 'bronzeDark'); g.box((-.27, -.02, -.27), (.27, .02, .27), 'dark'); [g.box((-.27, -.01, z), (.27, .01, z + .01), 'bronze') for z in np.arange(-.26, .26, .03)]
for x0, x1, z0, z1, w in ((-X + .2, X - .2, Z - .1, Z - .1, 560), (-X + .1, -X + .1, -Z + .3, Z - .2, 420), (X - .1, X - .1, -Z + .3, Z - .2, 420)):
    l = (x1 - x0) or (z1 - z0); s.lamp('base', 'area', ((x0 + x1) / 2, H + .12, (z0 + z1) / 2), (0, -1, 0), (max(x1 - x0, .06), max(z1 - z0, .06)), w * .55, 2800)

# ——— the fire: a long slot in one great stone ———
v = s.vol((-X - .5, 0, -Z), (-X + .1, H, Z), B, shell=True); v.box((-X - .5, 0, -Z), (-X, H, Z), 'darkMarble'); f = Face(v, 'x', -X, 1); f.box(-1.55, 1.15, .42, .86, -.36, 0, None); f.box(-1.55, 1.15, .42, .43, -.36, 0, 'dark'); f.box(-1.55, 1.15, .42, .86, -.38, -.36, 'soot'); f.portal(-1.55, 1.15, .42, .86, .02, -.36, .01, 'bronze'); f.box(-1.57, 1.17, .40, .42, -.36, .01, 'bronze')
rng = np.random.default_rng(2)
for i in range(130): a, d, r = rng.uniform(-1.5, 1.1), rng.uniform(-.26, -.08), rng.uniform(.012, .026); v.ball((-X + d, .43 + r * .6, a), r, 'ember' if rng.random() < .3 and abs(d + .17) < .06 else 'soot')
for a in np.linspace(-1.4, 1.0, 9): s.lamp('fire', 'point', (-X - .17, .56, a), size=.08, lumens=120, colour=(1.75, .82, .28))
s.fire((-X - .17, .44, -1.5), (-X - .17, .44, 1.1), .34)
# ——— the doors, in smoked-oak slats ———
v = s.vol((X - .15, 0, -Z), (X + .3, H, Z), B, shell=True); v.box((X, 0, -Z), (X + .3, H, Z), 'dark'); f = Face(v, 'x', X, -1); fins(f, -Z, Z, 0, H, keep=[(CZ - .86, CZ + .86, 2.72)]); f.box(CZ - .8, CZ + .8, 0, 2.66, -.1, .05, None); f.portal(CZ - .8, CZ + .8, 0, 2.66, .05, -.08, .06, 'bronze'); f.box(CZ - .8, CZ + .8, 0, 2.66, -.08, -.04, 'walnut'); f.box(CZ - .005, CZ + .005, 0, 2.66, -.05, -.04, 'dark')
for q in (-1, 1): f.box(CZ + q * .06 - .015, CZ + q * .06 + .015, .5, 2.2, -.01, .01, 'bronze'); [f.box(CZ + q * .06 - .015, CZ + q * .06 + .015, y, y + .04, -.04, -.01, 'bronze') for y in (.6, 2.06)]
f.box(CZ - .8, CZ + .8, 2.64, 2.66, -.06, -.04, 'strip'); s.lamp('base', 'area', (X - .04, 2.62, CZ), (.15, -1, 0), (.05, 1.5), 60, 2700)
# ——— the long wall behind you: plaster, a prize bull, a floating sideboard ———
v = s.vol((-X, 0, Z - .5), (X, H, Z + .1), B, shell=True); v.box((-X, 0, Z), (X, H, Z + .1), 'plasterWarm'); f = Face(v, 'z', Z, -1); f.box(-.92, .92, .98, 2.82, 0, .04, 'dark'); f.box(-.9, .9, 1.0, 2.8, .04, .05, 'bull')
v.box((-1.3, .42, Z - .42), (1.3, .78, Z), 'oakAcross'); v.box((-1.3, .78, Z - .43), (1.3, .80, Z), 'blackStone'); [v.box((x - .003, .44, Z - .425), (x + .003, .77, Z - .41), 'dark') for x in (-.65, 0, .65)]; s.lamp('base', 'area', (0, .40, Z - .2), (0, -1, 0), (2.4, .1), 70, 2700)
pl = s.vol((-.9, -.01, -.02), (.9, .02, .02), B, at=(0, 2.98, Z - .28), bottom=True, part='ceiling'); pl.fill('bronze'); s.lamp('base', 'area', (0, 2.96, Z - .28), (0, -.75, .5), (1.7, .02), 130, 2800)
s.smooth('bowl', lathe(vessel([(0, 0), (.06, 0), (.07, .01), (.13, .05), (.16, .09)], .008), 48).move((.72, .8, Z - .2))); [s.smooth('ceramic', lathe(vessel([(0, 0), (.05, 0), (.07, .03), (.074, .12), (.05, .19), (.02, .23), (.02, .29), (.028, .31)], .004), 40).move((-.86, .8, Z - .21)))]
cut_stems(s, (-.86, 1.05, Z - .21), [((-.2, 1, -.1), .5), ((.35, 1, -.1), .42), ((.05, 1, -.3), .36)], seed=6)
# ——— the glass ———
v = s.vol((-X, 0, -Z - .1), (X, H, -Z + .1), .02, light=.1, bottom=True)
for x in (-X, -2.7, -.9, .9, 2.7, X): v.box((x - .02, 0, -Z - .08), (x + .02, H, -Z), 'bronzeDark')
v.box((-X, 0, -Z - .08), (X, .06, -Z), 'bronzeDark'); s.lamp('base', 'area', (0, 1.6, -Z - .15), (0, 0, 1), (8.9, 3.3), 30, colour=(.55, .82, 1.5)); s.lamp('flash', 'area', (.8, 2.6, -Z - .3), (-.05, -.45, 1), (8, 2), 420)

# ——— the table ———
hw = lambda x: .5 + .15 * np.cos(np.clip(np.abs(x) / 1.75, 0, 1) * np.pi / 2) ** .8; edge = lambda x, z: np.abs(z) < hw(x) * (1 - np.clip((np.abs(x) - 1.45) / .3, 0, 1) ** 2.6 * .55)
t = s.vol((-1.76, 0, -.68), (1.76, TY, .68), .005, at=(0, 0, CZ), light=.02, bottom=True); t.fn((-1.75, TY - .03, -.68), (1.75, TY, .68), lambda x, y, z: edge(x, z), 'darkMarble'); t.fn((-1.72, TY - .05, -.66), (1.72, TY - .03, .66), lambda x, y, z: edge(x * 1.02, z * 1.03), 'bronzeDark')
for q in (-1, 1): t.fn((-1.3, 0, -.4), (1.3, TY - .05, .4), lambda x, y, z: ((x - q * .85) / .2) ** 2 + (z / .3) ** 2 < 1, 'bronzeDark')
s.smooth('smoothBronze', slab([(x, sg * (hw(x) * (1 - np.clip((abs(x) - 1.45) / .3, 0, 1) ** 2.6 * .55) + .004)) for sg, xs in ((1, np.linspace(-1.75, 1.75, 61)), (-1, np.linspace(1.75, -1.75, 61))) for x in xs], TY - .032, TY - .004).move((0, 0, CZ)))
for i, (x, z, a) in enumerate(SEATS): dining_chair(s, (x, 0.02, z), a, part=f'chair{i + 1}', mat='sandWool')
s.extra['seats'] = [[x, z, a] for x, z, a in SEATS]
# ten places: a dark charger, a pale plate, a folded napkin, bronze cutlery, two glasses
P = {k: [] for k in ('stoneware', 'porcelain', 'napkin', 'bronzeCutlery', 'glass')}; places = []
for i, (x, z, a) in enumerate(SEATS):
    if i == 0: px, pz, fa = -1.75 + .27, CZ, 90
    elif i == 5: px, pz, fa = 1.75 - .27, CZ, -90
    else: w = hw(x); px, pz, fa = x, CZ + (-1 if i < 5 else 1) * (w - .2), a
    r = np.radians(fa); R = lambda u, w_: (px + u * np.cos(r) + w_ * np.sin(r), TY, pz - u * np.sin(r) + w_ * np.cos(r)); q = lambda m, u, w_, turn=0, dy=0: m.move(tuple(np.array(R(u, w_)) + (0, dy, 0)), turn=fa + 180 + turn)            # u: along the table, w_: towards the middle
    P['stoneware'].append(q(lathe(fine(dish(.155, .010), .02, 4), 44), 0, 0)); P['porcelain'].append(q(lathe(fine(dish(.125, .014), .014, 4), 44), 0, 0, dy=.006)); P['stoneware'].append(q(lathe(fine(dish(.07, .009), .02, 4), 32), .225, .095)); P['napkin'].append(q(slab([(-.03, -.085), (.03, -.085), (.032, .085), (-.032, .085)], 0, .012, .004), 0, 0, 4, .015))
    P['bronzeCutlery'] += [q(fork(), .185, -.005), q(knife(), -.18, 0), q(knife(), -.205, 0)]; P['glass'] += [q(lathe(WINE, 32), -.17, .155), q(lathe(TUMBLER, 28), -.255, .11)]; k = R(0, .19); places.append(dict(at=[px, TY, pz], turn=fa, wine=list(R(-.17, .155)), card=[k[0], TY, k[2]]))
for k, m in P.items(): s.smooth(k, join(m))
s.extra['places'] = places
for x, gp in ((-1.0, 'candleA'), (-.62, 'candleB'), (0, 'candleA'), (.62, 'candleB'), (1.0, 'candleA')): candle(s, (x, TY, CZ + (.035 if gp == 'candleA' else -.035)), gp, .03, 60)
for x, z, gp in ((.22, Z - .16, 'candleB'), (.36, Z - .24, 'candleB')): candle(s, (x, .8, z), gp, .04, 50)
for x in (-.32, .33): s.smooth('ceramic', lathe(vessel([(0, 0), (.022, 0), (.03, .015), (.031, .04), (.016, .065), (.014, .08)], .003), 28).move((x, TY, CZ + .01))); cut_stems(s, (x, TY + .05, CZ + .01), [((.2, 1, .1), .15), ((-.3, 1, -.1), .13), ((.05, 1, -.3), .12)], seed=int(9 + x * 10), ln=.024, r=.0014)
# ——— one long line of light over it ———
p = s.vol((-1.45, 0, -.02), (1.45, .05, .02), B, at=(0, 2.24, CZ), part='pendant', bottom=True, light=.03); p.box((-1.45, .01, -.02), (1.45, .05, .02), 'bronze'); p.box((-1.44, 0, -.01), (1.44, .01, .01), 'strip')
s.smooth('smoothBronze', join([rod((x, 2.28, CZ), (x, H, CZ), .002, seg=5) for x in (-1.2, 1.2)]).move((0, 0, 0)), part='pendant')
s.lamp('base', 'area', (0, 2.235, CZ), (0, -1, 0), (2.8, .05), 430, 2700); s.lamp('base', 'area', (0, 2.30, CZ), (0, 1, 0), (2.8, .05), 90, 2700)
def spot(x, z, to, cd, angle, k=2800): lv = s.vol((-.05, 0, -.05), (.05, .02, .05), .01, at=(x, H - .02, z), bottom=True, part='ceiling'); lv.fill('dark'); lv.box((-.03, 0, -.03), (.03, .01, .03), 'lens'); s.lamp('base', 'spot', (x, H - .06, z), tuple(np.array(to) - (x, H - .06, z)), .04, cd * 12.6, k, angle=angle, blend=.95)
for x in (-1.05, 0, 1.05): spot(x, CZ, (x, TY, CZ), 330, 24)
spot(-3.2, -1.4, (-X, 1.6, -1.6), 420, 40); spot(-3.2, 1.2, (-X, 1.6, 1.2), 420, 40); spot(3.1, CZ, (X, .8, CZ), 420, 44); spot(3.6, 2.2, (3.6, 0, 2.2), 240, 40); spot(-3.4, 2.2, (-3.4, 0, 2.2), 240, 40)
s.sky = (.002, .0025, .004); s.grid((-4.2, .3, -2.9), (4.2, 2.5, 2.9), (.7, .55, .725))
s.look(exposure=.4, box=[(-X, 0, -Z), (X, H, Z)], eye=(0, 1.45, .1), roof=dict(x=[-5, 5], z=[-3.3, 3.4], y=4), above=90, view=-1.6, city=(.012, .0085, .0058)); s.window(9, 3.4, (0, 1.7, -Z - .04), bay=1.8, first=-4.5, mirror=.85)
for g, p in (('candleA', 1.3), ('candleB', 4.1)): s.group(g, 'candle', (1, .5, .16), phase=p)
s.group('fire', 'fire'); s.group('flash', 'flash'); s.finish()
