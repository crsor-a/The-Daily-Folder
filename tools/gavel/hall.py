"""The Great Hall of the Rumour County Courthouse. A stone nave: x -6 to 6, z 3 (the street end) to -35 (Courtroom One), 17 high. y = 0 is the floor. The sun comes from -x."""
import copy, os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
s = Scene('hall', 'gavel'); X, Z1, Z0, H = 6.0, 3.0, -35.0, 17.0; BAY = 4.75; N = 8; LINE = [Z1 - BAY * i for i in range(N + 1)]; MID = [Z1 - BAY * (i + .5) for i in range(N)]
STRING, SPRING = 5.2, 9.0; STONE, SMOOTH, PALE = 'hallStone', 'hallSmooth', 'hallTrim'; LOW, HIGH = .02, .04

# ——— floor: dark polished slabs, a paler band down each side and across at every pier ———
v = s.vol((-X - .7, -.1, Z0 - 1), (X + .7, .1, Z1 + 1), .015, shell=True, light=.08); v.box((-X - .7, -.1, Z0 - 1), (X + .7, 0, Z1 + 1), 'hallFloor')
for q in (-1, 1): v.box((q * 4.3 - .15, -.015, Z0), (q * 4.3 + .15, 0, Z1), 'hallFloorPale')
for z in LINE[1:-1]: v.box((-4.15, -.015, z - .15), (4.15, 0, z + .15), 'hallFloorPale')

# ——— the long walls, a bay at a time ———
def wall(at, side, thick): f = Face(None, 'x', at, side); f.y1 = H; f.a0, f.a1, f.thick, f.cuts = Z0, Z1, thick, []; s.walls.append(f); return f
W, E = wall(-X, 1, 1.0), wall(X + 2.2, -1, .4)
RECESS = Arch(1.5, 2.4, 2.05)
def low_bay(q, i):
    """Up to the ledge: a pointed recess for a bench, a desk or a door."""
    z0, z1 = LINE[i + 1], LINE[i]; v = s.vol((min(q * (X - .2), q * (X + .7)), 0, z0), (max(q * (X - .2), q * (X + .7)), STRING, z1), LOW, shell=True, light=.08); f = Face(v, 'x', q * X, -q); f.y1 = STRING
    f.box(z0, z1, 0, STRING, -.7, 0, STONE); f.box(z0, z1, 0, .16, 0, .04, SMOOTH); arch_on(f, MID[i], RECESS, 0, -.5, .1, None); arch_on(f, MID[i], RECESS, 0, -.7, -.5, SMOOTH)
    f.box(z0, z1, STRING - .2, STRING - .1, 0, .06, PALE); f.box(z0, z1, STRING - .1, STRING, 0, .14, PALE); arch_trim(s, f, MID[i], RECESS, 0, .5, .13, .03, mat=PALE); return f
LOWS = {(q, i): low_bay(q, i) for q in (-1, 1) for i in range(N)}
for i in range(N):
    z0, z1, m = LINE[i + 1], LINE[i], MID[i]
    v = s.vol((-X - 1.0, STRING, z0), (-X + .16, H + .2, z1), HIGH, shell=True, light=.1); f = copy.copy(W); f.v = v; f.box(z0, z1, STRING, H + .2, -1.0, 0, STONE)
    lancet_window(s, f, m, 2.5, 5.88, 11.6, 2.9, deep=1.0, glass_at=.72, splay=.34, panes=(2, 1.45), bar=.06, trim=PALE, ease=.08)
    v = s.vol((X - .16, STRING, z0), (X + 2.4, H + .2, z1), HIGH, shell=True, light=.14); f = Face(v, 'x', X, -1); f.box(z0, z1, STRING, H + .2, -2.4, 0, STONE)
    f.box(z0, z1, STRING + .2, 8.88, -2.0, -.48, None); f.box(z0, z1, STRING + .2, 8.88, -2.04, -2.0, SMOOTH); A = Arch(.88, 7.0, 1.5)
    for c in (m - 1.06, m + 1.06): arch_on(f, c, A, STRING + .92, -.52, .1, None); arch_trim(s, f, c, A, STRING + .92, .5, .09, .03, mat=PALE, n=20)
    f.box(m - 2.06, m + 2.06, STRING + .84, STRING + .92, -.5, .04, PALE)
    s.lamp('base', 'area', (X + 1.7, 8.8, m), (-.35, -1, 0), (.1, 4.2), 560, 3000)

# ——— piers and vault ———
for i, z in enumerate(LINE):
    for f, side in ((Face(None, 'x', -X, 1), -1), (Face(None, 'x', X, -1), 1)):
        a = z - (.36 if i == 0 else -.36 if i == N else 0); shafts(s, f, a, 0, SPRING + .05, mat=SMOOTH, band=PALE, bands=(STRING - .05,), b=.025)
for i in range(N): vault_bay(s, (-X, LINE[i + 1]), (X, LINE[i]), SPRING, H, web=SMOOTH, rib=PALE, b=.06, n=34, ends=(True, i == 0))

# ——— the far end: the doors to Courtroom One ———
def end_wall(z, side):
    v = s.vol((-X, 0, min(z - side * 1.6, z + side * .5)), (X, H + .2, max(z - side * 1.6, z + side * .5)), .025, shell=True, light=.08); f = Face(v, 'z', z, side); f.y1 = H; f.a0, f.a1, f.thick, f.cuts = -X, X, 1.6, []; s.walls.append(f); f.box(-X, X, 0, H + .2, -1.6, 0, STONE); return f
F = end_wall(Z0, 1); DOOR = Arch(1.35, 4.2, 2.9)
G = .5
arch_on(F, 0, DOOR, 0, -1.0, .3, None); arch_on(F, 0, DOOR, 0, -.7, .3, None, G + .02); arch_trim(s, F, 0, DOOR, 0, .7, .22, .06, G, 0, PALE, 40); arch_on(F, 0, DOOR, 4.2, -.95, -.72, 'benchOak'); F.box(-1.35, 1.35, 4.2, 4.52, -.95, -.65, 'benchOak'); F.box(-1.35, 1.35, 0, 4.2, -1.6, -1.0, None); F.box(-1.35, 1.35, 0, 4.2, -1.6, -1.55, 'dark')
lettering(s, (0, 4.3, Z0 - .65), 0, 'COURTROOM ONE', .14, 'gilt', .01, SERIF, 600, .14)
F.box(-X, X, 8.3, 8.45, 0, .34, PALE); F.box(-X, X, 8.45, 8.62, .26, .34, PALE); s.lamp('base', 'area', (0, 8.52, Z0 + .13), (0, 1, -.16), (11, .08), 2300, 3350)
lettering(s, (0, 9.25, Z0), 0, 'AUDIVIMUS', .44, PALE, .02, SERIF, 600, .42)
s.lamp('base', 'area', (0, 4.1, Z0 - .4), (0, -1, -.3), (2.2, .08), 420, 3100)
for k, (q, part) in enumerate(((-1, 'doorL'), (1, 'doorR'))):
    d = s.vol((min(0, -q * 1.34), 0, -.06), (max(0, -q * 1.34), 4.19, .08), .01, at=(q * 1.35, .005, Z0 - .82), part=part, light=.04); d.box((-2, 0, -.05), (2, 4.19, .05), 'benchOak'); g = Face(d, 'z', .05, 1); c = -q * .67
    for u in (-.3, .3): P = Arch(.23, 3.35, .5); arch_on(g, c + u, P, .62, -.03, .01, None); arch_on(g, c + u, P, .62, -.03, -.015, 'benchOak'); arch_on(g, c + u, P, .62, -.03, .0, 'oldBrass', 0, -.02); g.box(c + u - .23, c + u + .23, .62, .64, -.03, 0, 'oldBrass')
    d.box((c - .62, .05, .05), (c + .62, .3, .06), 'oldBrass'); h = -q * 1.27; s.smooth('smoothBrass', join([bar((h, .95, .13), (h, 2.15, .13), .017, seg=12)] + [rod((h, y, .05), (h, y, .13), .011) for y in (1.05, 2.05)]).move((q * 1.35, 0, Z0 - .82)), part=part)

# ——— the street end ———
B = end_wall(Z1, -1); arch_on(B, 0, DOOR, 0, -.9, .3, None); arch_on(B, 0, DOOR, 0, -.55, .3, None, .32); arch_trim(s, B, 0, DOOR, 0, .55, .2, .05, .3, 0, PALE, 32); B.box(-1.35, 1.35, 0, 7.1, -.95, -.9, 'bronzeDark'); B.box(-1.35, 1.35, 2.6, 2.72, -.9, -.8, 'bronze')
for x in (-1.35, -.03, 1.29): B.box(x, x + .06, 0, 2.6, -.9, -.82, 'bronze')
lettering(s, (0, 2.95, Z1 + .9), 180, 'Way out', .2, 'plasticWhite', .01); B.box(-X, X, 8.3, 8.45, 0, .34, PALE)

# ——— iron lanterns on long chains, two rows ———
for i in (2, 4, 6):
    for q in (-1, 1): iron_lantern(s, (q * 2.7, float(Arch(X, SPRING, H - SPRING).height(2.7)) - .3, LINE[i]), drop=float(Arch(X, SPRING, H - SPRING).height(2.7)) - .3 - 5.3, h=1.3, r=.23, lm=1500, kelvin_=3000)

# ——— places to wait ———
marks = {}
BENCH = [(q, i) for i in (2, 3, 4, 5) for q in (-1, 1)]
def oak_bench(at, turn, w=2.7):
    v = s.vol((-w / 2, 0, -.3), (w / 2, .95, .3), .01, turn=turn, at=at, bottom=True, light=.06); O = across('benchOak'); v.box((-w / 2, .41, -.2), (w / 2, .46, .28), O); v.fn((-w / 2, .52, -.3), (w / 2, .92, -.1), lambda x, y, z: np.abs(z + .2 + (y - .46) * .16) < .018, O); v.box((-w / 2, .4, .26), (w / 2, .41, .28), 'dark')
    for x in (-w / 2 + .12, 0, w / 2 - .12): v.fn((x - .03, 0, -.3), (x + .03, .9, .26), lambda x_, y, z: ((y > .36) & (y < .41) & (z > -.18)) | ((np.abs(z - .2) < .025) & (y < .4)) | ((np.abs(z + .2 + np.maximum(y - .46, 0) * .16 + .03) < .02) & (y < .86)), 'blackSteel')
for n, (q, i) in enumerate(BENCH, 1):
    t = -90 * q; at = (q * (X - .32), 0, MID[i]); oak_bench(at, t)
    for k in range(3): p = spot_at(at, t, ((k - 1) * .82, 0, .04)); marks[f'bench{n}.{k + 1}'] = [*p, t]
for (q, i), f in LOWS.items():    # a slim wall light in every recess, up and down
    p = f.pt(MID[i], 3.0, -.38); b = s.vol((-.08, 0, -.12), (.08, .5, .12), .01, at=p, bottom=True, turn=0); b.fill('blackSteel'); b.box((-.06, .49, -.1), (.06, .5, .1), 'lens'); b.box((-.06, 0, -.1), (.06, .01, .1), 'lens')
    for dy, y, lm in ((1, .53, 110), (-1, -.03, 230)): s.lamp('base', 'area', (p[0], p[1] + y, p[2]), (0, dy, 0), (.12, .2), lm, 3200)


# ——— a public building in 2026 ———
L_ = lambda q, i: LOWS[(q, i)]
security_arch(s, (-3.2, 0, -1.2), 0); baggage_scanner(s, (-4.6, 0, -1.3), 90); queue_line(s, [(-2.5, 1.2), (-2.5, -.4)]); queue_line(s, [(-3.9, 1.8), (-3.9, .4)])
D = info_desk(s, (-4.55, 0, MID[1]), 90, 2.7); marks['desk'] = [-5.4, 0, MID[1], 90]
P = lambda x, z: (D[0] + z, D[1], D[2] - x)
s.smooth('smoothBlack', join([block((-.26, .1, -.012), (.26, .43, .012)), rod((0, .01, 0), (0, .2, -.02), .018, seg=10), block((-.12, 0, -.09), (.12, .012, .09))]).move(P(.62, -.12), 68)); papers(s, P(-.2, .1), 4); mug(s, P(-.62, -.18), 30)
v = s.vol((-.11, 0, -.03), (.11, .15, .03), .005, turn=96, at=P(-.85, .2), light=.03); v.box((-.11, 0, -.02), (.11, .15, -.01), 'plasticWhite'); lettering(s, spot_at(P(-.85, .2), 96, (0, .085, -.01)), 96, 'Back in', .028, 'ink'); lettering(s, spot_at(P(-.85, .2), 96, (0, .035, -.01)), 96, '5 minutes', .028, 'ink')
sign_post(s, (-3.35, 0, -7.0), 25, [('Courtroom One', 'up'), ('Courtrooms 2–9', 'left'), ('Registry', 'right'), ('Way out', 'back')], w=.86, size=.062)
noticeboard(s, copy.copy(L_(1, 1)).__class__(None, 'x', X + .5, -1), MID[1], 1.62, 2.3, 1.35, title='Notices', n=16)
f = lambda q, i: Face(None, 'x', q * (X + .5), -q)
office_door(s, f(1, 0), MID[0], text='Registry', light='litWindow'); office_door(s, f(-1, 7), MID[7], text='Courtrooms 2–9', light='litWindow'); office_door(s, f(1, 7), MID[7], text='Robing room'); office_door(s, f(-1, 6), MID[6], text='Counsel')
office_door(s, f(1, 6), MID[6], text='Jury assembly'); notice(s, Face(None, 'x', X + .4675, -1), MID[6], 1.622, .42, .3, 2, 0, 'manila', head='CLOSED FOR', seed=2); lettering(s, (X + .4605, 1.6, MID[6]), -90, 'THE SUMMER', .046, 'ink', weight=700)
queue_line(s, [(-2.1, -31.2), (-2.1, -33.0)]); queue_line(s, [(2.1, -31.2), (2.1, -33.0)])
v = s.vol((-.2, 0, -.2), (.2, .82, .2), .01, at=(4.75, 0, LINE[2] + 1.0), light=.05); v.box((-.2, .02, -.2), (.2, .8, .2), 'blackSteel'); v.box((-.18, 0, -.18), (.18, .02, .18), 'dark'); v.box((-.12, .79, -.12), (.12, .8, .12), None)

# nothing but dark ground beyond the walls: the floor's mirror looks a little past their feet, and would find the sky there
FAR = 600; DARK = [((-X - FAR, Z0 - FAR), (-X - .55, Z1 + FAR)), ((X + .55, Z0 - FAR), (X + FAR, Z1 + FAR)), ((-X - .55, Z0 - FAR), (X + .55, Z0 - 1.02)), ((-X - .55, Z1 + 1.0), (X + .55, Z1 + FAR))] + [((min(q * 1.95, q * (X + .5)), min(z, z + d)), (max(q * 1.95, q * (X + .5)), max(z, z + d))) for q in (-1, 1) for z, d in ((Z0 - .01, -1.0), (Z1 + .01, 1.0))] + [((min(q * (X + .01), q * (X + .5)), z - .8), (max(q * (X + .01), q * (X + .5)), z + .8)) for q in (-1, 1) for z in LINE[1:-1]]
def under(lo, hi):   # only its underside, the side the mirror sees: edges would catch a low sun
    cut = lambda a, b, ends: [a, *[c for c in ends if a + .5 < c < b - .5], b]; xs = cut(lo[0], hi[0], [q * d for d in (150, 40, 12) for q in (-1, 1)]); zs = cut(lo[1], hi[1], [-200, -80, Z0 - 6, -16, Z1 + 6, 50, 180]); xs, zs = sorted(xs), sorted(zs); return [Mesh([(a, .02, c), (b, .02, c), (b, .02, d), (a, .02, d)], [(0, -1, 0)] * 4, [(0, 1, 2), (0, 2, 3)]) for a, b in zip(xs, xs[1:]) for c, d in zip(zs, zs[1:])]
s.smooth('rubberSmooth', join([m for lo, hi in DARK for m in under(lo, hi)]))

for n, (x, z, a) in enumerate([(2.0, -4.2, 70), (2.75, -3.95, -110), (-2.2, -9.0, 60), (-1.45, -8.7, -100), (-1.9, -9.65, 10), (2.1, -13.6, 95), (2.9, -13.75, -80), (-2.6, -18.6, 50), (-2.0, -18.1, -130), (2.0, -26.2, 80), (2.85, -26.0, -95), (2.45, -26.85, 0)], 1): marks[f'stand{n}'] = [x, 0, z, a]
marks['you'] = [0, 0, 1.4, 180]; marks['before'] = [0, 0, Z0 + 3, 180]; s.extra['marks'] = marks

s.group('day', 'day', level=.42); s.sky = (.004, .005, .007); s.grid((-5.4, .3, Z0 + .6), (5.4, 5.1, Z1 - .6), (1.8, .8, 1.84))
s.shade((-X - 1, H - .02, Z0 - 1), (X + 2.6, H + .6, Z1 + 1))
s.look(box=[(-X - .45, 0, Z0 - 1.3), (X + 2.1, H, Z1 + .8)], eye=(0, 4.8, -14), mirror=0, roof=dict(x=[-X - 1.3, X + 2.6], z=[Z0 - 2, Z1 + 2], y=H + 1), above=0)
s.shot('wide', (.7, .72, 2.45), (-.5, 4.3, -16), fov=62, wide=92); s.shot('eye', (0, 1.62, 1.4), (0, 3.0, -16), fov=52, wide=80); s.shot('benches', (-2.6, 1.35, -5.6), (5.2, 1.2, -13.4), fov=44, wide=70); s.shot('whisper', (1.45, 1.6, -11.9), (2.9, 1.5, -15.5), fov=36, wide=56); s.shot('up', (.6, 1.2, -9.5), (-1.2, 14.5, -21), fov=60, wide=88); s.shot('doors', (0, 1.5, -26.4), (0, 3.5, Z0), fov=46, wide=72)
s.finish()
