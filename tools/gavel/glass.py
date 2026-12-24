"""The Glass Room, where interviews happen. You sit at (0, 1.2, 0) looking down -z over a long pale table. New glass set into an old building: the far wall is the courthouse's own dark stone, with a great pointed arch that was filled in long ago.
The roof follows that arch, in three flat sheets a side on thin black ribs. City and morning sun on -x."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
s = Scene('glass', 'gavel'); X, N, S, E = 4.0, -7.5, 2.5, 3.0; ROOF = PointedArch(8, 4.6, E); PTS = [(x, float(ROOF.top(x)) if x < X else E) for x in (X, 3.3, 1.75, 0)]; TOP = PTS[-1][1]; L = S - N; MID = (N + S) / 2
under = lambda x, y, g=0: y < np.interp(np.abs(x), [p[0] for p in PTS[::-1]], [p[1] for p in PTS[::-1]]) + g

# ——— floor, and the two solid sides ———
v = s.vol((-X - .1, -.1, N - .1), (X + .1, .1, S + .1), .01, shell=True, light=.05); v.box((-X, -.1, N), (X, 0, S), 'paleFloor'); v.box((-X, -.02, N), (-X + .12, 0, S), 'dark')
# dark ground beyond the solid walls: the floor's mirror looks a little past their feet, and would find the sky there
DARK = [((X + .01, N - 6), (X + 3, S + 2)), ((-X, S + .01), (X, S + 2)), ((-X, N - 6), (X, N - 2.62)), ((-X, N - 2.62), (-1.42, N - .32)), ((3.62, N - 2.62), (X, N - .32)), ((-X, N - .32), (-2.72, N - .01)), ((2.72, N - .32), (X, N - .01)), ((-1.42, N - .6), (-.78, N - .32)), ((.78, N - .6), (3.62, N - .32))]
s.smooth('rubberSmooth', join([block((lo[0], .006, lo[1]), (hi[0], .05, hi[1])) for lo, hi in DARK]))
v = s.vol((X - .12, 0, N), (X + .3, E, S), .01, shell=True, light=.05); v.box((X, 0, N), (X + .3, E, S), 'paleStone'); e = Face(v, 'x', X, -1); e.box(N, S, 0, .03, -.02, 0, 'dark')
for z in np.arange(N + 1.25, S - .1, 1.25): e.box(z - .005, z + .005, .03, E, -.01, 0, None)
b = s.vol((3.46, 0, -6.6), (X, .46, 1.3), .01, light=.03, bottom=True); b.box((3.46, .36, -6.6), (X, .46, 1.3), 'paleTable'); b.box((3.62, 0, -6.4), (X, .36, 1.1), 'hearsaySmooth')
v = s.vol((-X, 0, S - .12), (X, TOP + .05, S + .3), .01, shell=True, light=.05); v.fn((-X, 0, S), (X, TOP + .05, S + .3), lambda x, y, z: under(x, y), 'paleStone')
for x in (-2.5, -1.25, 0, 1.25, 2.5): v.box((x - .005, .03, S), (x + .005, TOP, S + .01), None)

# ——— the old wall ———
v = s.vol((-X, 0, N - .62), (X, TOP + .05, N + .12), .01, shell=True, light=.05); v.fn((-X, 0, N - .62), (X, TOP + .05, N), lambda x, y, z: under(x, y), 'hearsay'); f = Face(v, 'z', N, 1); f.thick = .3; f.cuts = []; f.a0, f.a1 = -X, X
G = PointedArch(4.3, 3.5, 2.05); carve(f, -3, 3, 0, 6.6, 0, .05, lambda x, y: G.within(x, y, .52), 'hearsaySmooth')
for i, g in enumerate((.36, .24, .12, 0)): carve(f, -3, 3, 0, 6.6, -.075 * (i + 1), .12 if i == 0 else -.075 * i, lambda x, y: G.within(x, y, g + .02), 'hearsaySmooth'); carve(f, -3, 3, 0, 6.6, -.075 * (i + 1), .12, lambda x, y: G.within(x, y, g), None)
carve(f, -3, 3, 0, 6.6, -.62, -.3, lambda x, y: G.within(x, y, .05), 'paleStone'); f2 = Face(v, 'z', N - .3, 1); f2.thick = .32; f2.cuts = []
f.box(-X, X, 0, .22, 0, .04, 'hearsaySmooth'); f.box(-2.66, 2.66, 0, .22, 0, .12, None); carve(f, -3, 3, 0, 2.2, 0, .05, lambda x, y: G.within(x, y, .52) & ~G.within(x, y, .36), 'hearsaySmooth')
D = pointed_doorway(s, f2, 0, 1.3, 2.95, trim='hearsaySmooth', orders=1, step=.07, hood=.05, beyond=None); pointed_door(s, f2, 0, D, hinge=1, back=-.2, mat='blackWalnut', metal='oldBrass', part='door')
v = s.vol((-1.4, -.1, N - 2.6), (3.6, 3.4, N - .6), .02, shell=True, light=.08); v.box((-1.4, -.1, N - 2.6), (3.6, 3.4, N - .6), 'hearsay'); v.box((-1.2, 0, N - 2.4), (3.4, 3.2, N - .62), None); v.box((-1.2, -.1, N - 2.4), (3.4, 0, N - .62), 'darkStone'); v.box((-.74, 0, N - .62), (.74, 3.1, N - .5), None); v.box((-.7, -.1, N - .62), (.7, 0, N - .5), 'darkStone')
t = s.vol((-2.6, -.1, N - .6), (2.6, 0, N), .01); t.fill('hearsaySmooth'); s.lamp('door', 'area', (1.0, 3.1, N - 1.5), (0, -1, 0), (4.0, .5), 4200); s.hide['door'] = ['door']; s.group('door', colour=(1, .74, .46), level=0)

# ——— the glass: one wall of it, and the roof ———
v = s.vol((-X - .1, 0, N), (-X + .1, E + .12, S), .01, light=.05, bottom=True); STEEL = 'blackSteel'; Z = np.arange(N, S + .01, 1.25)
v.box((-X - .06, 0, N), (-X + .02, .05, S), STEEL); v.box((-X - .08, E - .1, N), (-X + .06, E + .02, S), STEEL)
for z in Z: a, c = max(N, z - .02), min(S, z + .02); v.box((-X - .06, 0, a), (-X + .04, E, c), STEEL)
g = s.vol((X - .06, E - .02, N), (X + .3, E + .06, S), .01, light=.05, bottom=True); g.fill(STEEL)
s.window(L - .04, E - .15, (-X - .03, (E - .05) / 2, MID), 90, bay=1.25, first=-L / 2, mirror=.6); s.daylight((-X - .12, E / 2, MID), (1, 0, 0), E - .1, L)
OUT = [(q * x, y) for q in (-1, 1) for x, y in PTS]
for q in (-1, 1):
    for (x0, y0), (x1, y1) in zip(PTS, PTS[1:]):
        ln = float(np.hypot(x1 - x0, y1 - y0)); lean = 90 - float(np.degrees(np.arctan2(y1 - y0, x0 - x1))); c = np.array((q * (x0 + x1) / 2, (y0 + y1) / 2, MID)); o = np.array((q * (y1 - y0) / ln, (x0 - x1) / ln, 0))
        s.window(L - .02, ln, tuple(float(i) for i in c + o * .05), -90 * q, bay=1.25, first=-L / 2, mirror=.6, spill=False, lean=lean); s.daylight(tuple(c + o * .12), tuple(-o), ln, L)
line = [(-x, y) for x, y in PTS] + [(x, y) for x, y in PTS[::-1][1:]]
for i, z in enumerate(Z): z = min(max(z, N + .03), S - .03); s.smooth('smoothBlack', pipe([(x * .996, y - .02, z) for x, y in line], .034 if i % 2 == 0 else .014, 8, .14))
for x, y in line: s.smooth('smoothBlack', pipe([(x * .99, y - .01, N + .02), (x * .99, y - .01, S - .02)], .024, 8, .16))
s.shade((X + .02, -.1, N - .7), (X + .3, E, S + .3)); s.shade((-X, -.4, N - .7), (X, -.12, S + .3))
for a, c in ((N - .6, N - .04), (S + .04, S + .3)):
    H = np.linspace(0, X, 17)
    for p, r in zip(H, H[1:]): y = float(np.interp(r, [k[0] for k in PTS[::-1]], [k[1] for k in PTS[::-1]])); [s.shade((min(w * p, w * r), 0, a), (max(w * p, w * r), y, c)) for w in (-1, 1)]

# ——— two lines of lamplight, for dark days: under the bench, and along the top of the solid wall ———
strip(s, (3.6, .345, -6.3), (3.6, .345, 1.0), 700, 3600); strip(s, (X - .03, E - .035, N + .1), (X - .03, E - .035, S - .1), 2400, 3600, w=.03)
# and one over the table, hung from the middle rib, so that after dark nobody's face is in shadow
strip(s, (-1.7, 2.55, -1.25), (1.7, 2.55, -1.25), 3600, 3600, w=.02); h = s.vol((-1.72, 2.56, -1.27), (1.72, 2.6, -1.23), .01, light=.05, bottom=True); h.fill(STEEL); s.smooth('smoothBlack', join([bar((q * 1.5, 2.6, -1.25), (q * 1.5, float(np.interp(1.5, [p[0] for p in PTS[::-1]], [p[1] for p in PTS[::-1]])) - .03, -1.25), .003, seg=6) for q in (-1, 1)]))

# ——— the table: long, pale, and nothing on it you could hide behind ———
TY = .74; t = s.vol((-2.3, 0, -1.65), (2.3, TY, -.75), .01, light=.03, bottom=True); t.box((-2.3, TY - .05, -1.65), (2.3, TY, -.75), 'paleTable'); [t.box((q * 1.5 - .04, 0, -1.55), (q * 1.5 + .04, TY - .05, -.85), 'paleTable') for q in (-1, 1)]; t.box((-1.46, .3, -1.22), (1.46, .36, -1.18), STEEL)
def seat(at, turn, part='', mat='calf'):
    """A light chair: a thin shell bent from seat to back, on four black rods. Seat .46 high."""
    v = s.vol((-.25, .4, -.27), (.25, .86, .26), .0078125, turn=turn, at=at, part=part, soft=.06, light=.03, bottom=True); A, B = (-.25, .4, -.27), (.25, .86, .26); v.fn(A, B, lambda x, y, z: soft(x, y, z, (0, .435, .01), (.235, .027, .235), .025), mat)
    v.fn(A, B, lambda x, y, z: soft(x, y, z + (y - .45) * .05, (0, .64, -.225), (.232, .205, .022), .02), mat); P = lambda *p: spot_at(at, turn, p)
    s.smooth('smoothBlack', join([bar(P(q * .24, .004, z * .25), P(q * .19, .42, z * .19), .009, seg=8, each=.05) for q in (-1, 1) for z in (-1, 1)]), part=part)
for x in (-1.15, 0, 1.15): seat((x, 0, -2.25), 0)
seat((0, 0, .12), 180, 'chair')
s.smooth('glass', lathe(vessel(curve([(0, 0), (.045, 0), (.05, .004), (.055, .05), (.05, .12), (.026, .17), (.022, .2), (.03, .225)]), .0022), 40).move((-.62, TY, -1.28))); s.smooth('glass', lathe([(.0525, .115), (.0, .1152)], 32).move((-.62, TY, -1.28)))
for x, z in ((-.44, -1.36), (-.5, -1.12)): glass(s, (x, TY, z), 'tumbler')
glass(s, (.17, TY, -1.42), 'tumbler')
n = s.vol((-.06, 0, -.115), (.06, .055, .115), .005, turn=74, at=(.62, TY, -1.36), light=.02); n.fill('hearsaySmooth'); n.box((-.02, .05, -.06), (.02, .055, .06), 'dark'); s.smooth('paper', slab([(-.014, -.05), (.014, -.045), (.02, .05), (-.02, .052)], 0, .034, .006).move((.62, TY + .053, -1.36), 74))     # tissues, for whoever needs them
r = s.vol((-.03, 0, -.065), (.03, .02, .065), .005, turn=-12, at=(-.2, TY, -1.18), light=.02); r.fill(STEEL); r.box((-.02, .015, -.055), (.02, .02, .01), 'dark'); s.smooth('neonRed', lathe([(0, 0), (.0035, 0), (.0035, .002), (0, .003)], 12).move((-.197, TY + .02, -1.145)))      # it is recording

# ——— one tree ———
TX, TZ = -2.55, -5.35; s.smooth('bowl', lathe(vessel([(0, 0), (.34, 0), (.36, .015), (.46, .16), (.52, .36), (.53, .46), (.53, .5)], .025), 72).move((TX, 0, TZ))); s.smooth('soil', lathe([(.505, .44), (.3, .455), (0, .46)], 48).move((TX, 0, TZ))); olive_tree(s, (TX, .44, TZ), 3.5, 5, 1.15)

s.lamp('flash', 'area', (-X - .4, 4.6, MID), (1, -.6, 0), (3, 8), 2600)
s.look(box=((-X, 0, N), (X, TOP, S)), eye=(0, 1.7, -3.6), mirror=0, above=11, stops=-1.7, roof=dict(x=[-X - .5, X + .6], z=[N - 3, S + .6], y=TOP + .5))
s.grid((-X + .4, .3, N + .4), (X - .4, 2.7, S - .4), (.8, .8, .92))
s.extra['marks'] = {'guest': [0, 0, -2.25, 0], 'counsel': [1.15, 0, -2.25, 0], 'other': [-1.15, 0, -2.25, 0], 'door': [0, 0, -6.7, 0], 'out': [2.6, 0, -9.0, -90]}
s.shot('seat', (0, 1.2, 0), (0, 1.32, -2.25), fov=44, wide=70); s.shot('close', (0, 1.22, -.3), (0, 1.24, -2.25), fov=36); s.shot('side', (2.9, 1.35, -.4), (-.7, 1.1, -2.2), fov=36, wide=54); s.shot('door', (.5, 1.5, -1.0), (0, 1.4, N), fov=34, wide=52); s.shot('wide', (3.3, 1.7, 1.9), (-1.6, 1.9, -5.4), fov=58, wide=84)
s.finish()
