"""Courtroom One, the most photographed room in the Continental States. You sit at the bench, eye at (0, 2.35, 0), and everybody else sits below you, down -z.

It is built like the inside of a ship before the planks go on: great curved ribs of laminated oak stand clear of the stone walls, so the sun comes in through tall
pointed windows on the -x side, passes between the ribs, and falls across the gallery. Everything long points at the bench, and behind the bench is the one pale thing in the room."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
from scene import lampcol
s = Scene('court', 'gavel'); W, N, S = 9.0, -26.5, 3.5; OAK, TOP, RIDGE = 4.0, 10.2, 12.0; B, C = .01, .025; O = 'courtOak'; OX = across(O); rng = np.random.default_rng(12); marks = {}
RIBS = (-1.5, -6.5, -11.5, -16.5, -21.5); BAYS = (1.0, -4.0, -9.0, -14.0, -19.0, -24.0); POST = 6.2

# ————————————————————————————— shapes this room needs —————————————————————————————
def lancet(a, y, half, spring, base=-9., point=1.6, grow=0.):
    """Is a spot (a across from the middle, y up) inside a pointed opening? point: 0 is round, 1 an ordinary arch, more is steeper. grow: how much wider this ring of it is, struck from the same two centres."""
    c = half * point; return (y > base) & np.where(y < spring, np.abs(a) < half + grow, (np.abs(a) + c) ** 2 + (y - spring) ** 2 < (half + c + grow) ** 2)
def crown(half, spring, point=1.6, grow=0.): c = half * point; return spring + np.sqrt((half + c + grow) ** 2 - c ** 2)
def cut(f, mid, half, spring, base, d0, d1, mat, grow=0., point=1.6):
    """Draws a pointed shape on a wall, from depth d0 to d1."""
    y1 = crown(half, spring, point, grow) + .1; lo, hi = sorted((f.at + f.side * d0, f.at + f.side * d1)); w = half + grow + .1
    if f.axis == 'z': f.v.fn((mid - w, base, lo), (mid + w, y1, hi), lambda x, y, z: lancet(x - mid, y, half, spring, base, point, grow), mat or 0)
    else: f.v.fn((lo, base, mid - w), (hi, y1, mid + w), lambda x, y, z: lancet(z - mid, y, half, spring, base, point, grow), mat or 0)
def panel(group, at, to, wide, tall, lm, k=2800):
    """A flat lamp facing `to`, wide along the ground and tall the other way. Which of a lamp's two sizes is which depends on where it points, so this works it out."""
    import bpy; from mathutils import Vector
    m = np.array(Vector(to).to_track_quat('-Z', 'Y').to_matrix()); flat = abs(m[1, 0]) < abs(m[1, 1]) if abs(to[1]) < .7 else abs(m[0, 0]) > .5; s.lamp(group, 'area', at, to, (wide, tall) if flat else (tall, wide), lm, k)
def sweep(path, out, quads, mats):
    """Runs flat strips along a curve. path: (x, y) points; out: which way is outwards at each; quads: ((r0, z0), (r1, z1), (nr, nz)) for each strip, measured from the curve."""
    P, Q = np.array(path), np.array(out); n = len(P)
    for (a, b, nn), m in zip(quads, mats):
        p = np.concatenate([np.concatenate([P + Q * r, np.full((n, 1), z)], 1) for r, z in (a, b)]); k = np.arange(n - 1); s.smooth(m, Mesh(p, np.tile(np.concatenate([Q * nn[0], np.full((n, 1), nn[1])], 1), (2, 1)), np.concatenate([np.stack([k, k + 1, k + n], 1), np.stack([k + 1, k + n + 1, k + n], 1)])))
def flat(points, y0, y1): return slab(points, y0, y1)
def upright(m, at, turn=0): return m.move((0, 0, 0), tilt=90).move(at, turn)      # something drawn lying down, x across and -z up, stood against a wall that faces +z before turning

# ————————————————————————————— floor, walls and roof —————————————————————————————
v = s.vol((-W - .1, -.1, N - .1), (W + .1, .1, S + .1), .02, shell=True, light=.1); v.box((-W, -.1, N), (W, 0, S), 'courtFloor')
v.box((-.72, -.02, N), (.72, 0, -4.4), 'courtPath'); [v.box((min(q * .74, q * .70), -.02, N), (max(q * .74, q * .70), 0, -4.4), 'courtBrass') for q in (-1, 1)]       # black polished stone from the doors to the bench, between two lines of brass
GLASS, SILL, SPRING = .92, 4.5, 7.6; ORDERS = ((.48, 0, .175), (.32, .175, .325), (.16, .325, .45), (0, .45, .575), (.6, .575, 1.0))      # how much wider each ring of a window is, and how deep it runs. It opens out again behind the bars, or low sun from the side would never get in
def stone(axis, at, side, a0, a1, thick=.9, top=TOP + .1):
    lo, hi = sorted((at + side * .3, at - side * thick)); p = lambda d, y, a: (a, y, d) if axis == 'z' else (d, y, a); v = s.vol(p(lo, OAK, a0), p(hi, top, a1), C, shell=True, light=.1); f = Face(v, axis, at, side); f.box(a0, a1, OAK, top, -thick, 0, 'courtStone'); return f
w, e, n, b = stone('x', -W, 1, N, S), stone('x', W, -1, N, S), stone('z', N, 1, -W, W, .5, RIDGE + .1), stone('z', S, -1, -W, W, .9, RIDGE + .1)
for z in BAYS:
    for g, d0, d1 in ORDERS: cut(w, z, GLASS, SPRING, SILL - g * .3, -d1, -d0, None, g)
    for g, d0, d1 in ORDERS[:2]: cut(e, z, GLASS, SPRING, SILL - g * .3, -d1, -d0, None, g)
    cut(e, z, GLASS, SPRING, SILL - .1, -.35, -.325, 'courtStone', .32)
    for a in (-.31, .31): w.v.fn((-W - .55, SILL, z + a - .03), (-W - .475, 9.6, z + a + .02), lambda x, y, q: lancet(q - z, y, GLASS, SPRING), 'blackSteel')      # thin black bars: two up, six across
    for y in np.arange(SILL + .8, 9.4, .8): w.v.fn((-W - .525, y, z - GLASS), (-W - .475, y + .025, z + GLASS), lambda x, yy, q: lancet(q - z, yy, GLASS, SPRING), 'blackSteel')
    s.window(2 * GLASS + .9, crown(GLASS, SPRING) - SILL + .7, (-W - .62, (crown(GLASS, SPRING) + SILL) / 2, z), 90, bay=.62, first=-.93 - .62); panel('day', (-W - .66, (crown(GLASS, SPRING) + SILL) / 2, z), (1, 0, 0), 2 * GLASS, crown(GLASS, SPRING) - SILL, 1000 * 2 * GLASS * (crown(GLASS, SPRING) - SILL) * .85)
    a = np.linspace(-GLASS, GLASS, 23); [s.shade((-W - .59, float(np.sqrt(((1 + 1.6) * GLASS) ** 2 - (min(abs(p), abs(q)) + 1.6 * GLASS) ** 2)) + SPRING, z + p), (-W - .47, RIDGE + .3, z + q)) for p, q in zip(a, a[1:])]
E_ = [S + .9] + [q for z in BAYS for q in (z + GLASS, z - GLASS)] + [N - .9]; [s.shade((-W - .59, 0, q), (-W - .47, RIDGE + .3, p)) for p, q in zip(E_[::2], E_[1::2])]       # what the sun sees of the walls
s.shade((-W - .9, -.2, N - .5), (-W - .04, SILL, S + .9)); s.shade((W + .04, -.2, N - .5), (W + .9, RIDGE + .3, S + .9)); s.shade((-W - .9, -.2, S + .04), (W + .9, RIDGE + .3, S + .9)); s.shade((-W - .9, 4.6, N - .5), (W + .9, RIDGE + .3, N - .04)); s.shade((-W - .9, RIDGE + .08, N - .5), (W + .9, RIDGE + .4, S + .9))
# four tall recesses in the far wall, either side of the doors, each lit from behind its own sill: what you look at from the bench
for q in (-1, 1):
    for x, h in ((3.35, 7.7), (5.35, 7.0)): cut(n, q * x, .46, h, 4.3, -.15, .3, None, .14); cut(n, q * x, .46, h, 4.3, -.4, .3, None); n.box(q * x - .46, q * x + .46, 4.3, 4.55, -.2, -.15, 'courtStone'); panel('base', (q * x, 4.34, N - .30), (0, 1, .12), .8, .1, 1500, 2900)
# clusters of three round shafts between the windows, standing on the oak
for q in (-1, 1):
    for z in RIBS:
        c = s.vol((-.3, 0, -.36), (.3, TOP - OAK, .36), C, at=(q * (W - .06), OAK, z), light=.08, soft=.05); [c.cyl((-q * d, a), r, 0, TOP - OAK, 'hearsaySmooth') for a, d, r in ((-.21, 0, .09), (.21, 0, .09), (0, .08, .14))]; [c.box((-.3, y, -.34), (.3, y + h, .34), 'hearsaySmooth') for y, h in ((.025, .125), (3.55, .1))]
# the lower walls: oak boards that lap like a hull's, each standing a little proud of the one above
def boards(axis, at, side, a0, a1, keep=()):
    lo, hi = sorted((at + side * .5, at - side * .2)); p = lambda d, y, a: (a, y, d) if axis == 'z' else (d, y, a); v = s.vol(p(lo, 0, a0), p(hi, OAK + .06, a1), .02, shell=True, light=.1); f = Face(v, axis, at, side); f.box(a0, a1, 0, OAK, -.2, .06, O)
    for i in range(6): f.box(a0, a1, .62 * i, .62 * i + .60, 0, .32 - .04 * i, 'courtBoardAcross'); f.box(a0, a1, .62 * i + .60, .62 * i + .62, 0, .24 - .04 * i, 'dark')
    if axis == 'x': [f.box(z - .24, z + .24, 0, OAK - .1, 0, .34, O) for z in RIBS]       # the posts under the stone shafts. They also break up boards longer than 5 m, whose joins sparkle from far away
    f.box(a0, a1, 3.72, 3.9, 0, .08, O); f.box(a0, a1, 3.88, OAK, 0, .36, OX); f.box(a0, a1, OAK, OAK + .06, .30, .36, OX); f.box(a0, a1, 3.92, 3.94, .36, .38, 'courtBrass'); return f
lw, le = boards('x', -W, 1, N, S), boards('x', W, -1, N, S); ln, lb = boards('z', N, 1, -W, W), boards('z', S, -1, -W, W)
for q in (-1, 1): [panel('base', (q * (W - .16), OAK + .03, z), (q * .1, 1, 0), .06, 4.2, 900, 2900) for z in BAYS]     # light hidden behind the top board, running up the stone
for q in (-1, 1): [panel('base', (q * (W - .33), 3.86, z), (q * .28, -1, 0), .04, 4.3, 1000 if q > 0 else 1900, 2800) for z in BAYS]     # and under the same board, running down the oak
panel('base', (-2.6, 4.7, -4.2), (-1, -.8, 0), .3, 1.6, 1500, 2800)     # the jury box, which would otherwise be lost under the windows. Low and far enough out that the sign's own little hood doesn't shade its first line
for x in (-5.2, 5.2): panel('base', (x, 3.86, N + .33), (0, -1, -.28), 5.6, .04, 750, 2800); panel('base', (x, 3.86, S - .33), (0, -1, .28), 5.6, .04, 750, 2800)
# the roof: boards in broad steps up to one deep keel
r = s.vol((-W - .1, TOP - .2, N - .1), (W + .1, RIDGE + .1, S + .1), .05, shell=True, light=.2); r.box((-W - .1, TOP, N - .1), (W + .1, RIDGE + .1, S + .1), O)
for i in range(9): x = W - .95 * i; r.box((-x, TOP, N - .1), (x, TOP + .2 * (i + 1), S + .1), 0)
k = s.vol((-.28, 11.2, N), (.28, RIDGE, S), .02, bottom=True, light=.1); k.box((-.28, 11.4, N), (.28, RIDGE, S), O); k.box((-.18, 11.2, N), (.18, 11.4, S), O)

# ————————————————————————————— the ribs —————————————————————————————
FOOT = 2.2; APEX = 11.45; R = (POST ** 2 + (APEX - FOOT) ** 2) / (2 * POST); cx = POST - R; end = np.arctan2(APEX - FOOT, -cx); T = np.concatenate([[.024 / R, .06 / R, .12 / R], np.linspace(.025, end, 29)])      # its lowest corners sit just clear of the brass: buried ones bake black
DEEP, WIDE, LY = .26, .19, 2.36
lam = np.linspace(-DEEP, DEEP, 6); QUADS = [((lam[i], q * WIDE), (lam[i + 1], q * WIDE), (0, q)) for q in (-1, 1) for i in range(5)] + [((-DEEP, -WIDE), (-DEEP, WIDE), (-1, 0)), ((DEEP, -WIDE), (DEEP, WIDE), (1, 0)), ((-DEEP - .05, -.07), (-DEEP - .05, .07), (-1, 0)), ((-DEEP - .05, -.07), (-DEEP, -.07), (0, -1)), ((-DEEP - .05, .07), (-DEEP, .07), (0, 1))]
SHADES = ['hullOak1', 'hullOak3', 'hullOak2', 'hullOak1', 'hullOak2'] * 2 + ['hullOak1', 'hullOak3', 'hullOak2', 'hullOak3', 'hullOak3']
for z in RIBS:
    for q in (-1, 1):
        path = [(q * (cx + R * np.cos(t)), FOOT + R * np.sin(t)) for t in T]; out = [(q * np.cos(t), np.sin(t)) for t in T]; sweep(path, out, [((a[0], z + a[1]), (c_[0], z + c_[1]), nn) for a, c_, nn in QUADS], SHADES)
        p = s.vol((-.36, 0, -.32), (.36, FOOT + .02, .32), B, at=(q * POST, 0, z), light=.05); p.box((-.36, 0, -.32), (.36, .42, .32), 'hearsaySmooth'); p.box((-.33, .42, -.29), (.33, .46, .29), 'hearsaySmooth'); p.box((-.27, .46, -.20), (.27, .52, .20), 'courtBrass'); p.box((-DEEP, .52, -WIDE), (DEEP, FOOT, WIDE), O); p.box((-DEEP - .05 if q > 0 else DEEP, .52, -.07), (-DEEP if q > 0 else DEEP + .05, FOOT, .07), O); p.box((-.32, FOOT - .1, -.20), (.32, FOOT + .02, .20), 'courtBrass')
        t = s.vol((0, 0, -.1), (2.1, .3, .1), .02, at=(q * POST + (.16 if q > 0 else -.16 - 2.1), 3.56, z + .005), light=.08, bottom=True); t.fill(OX)        # tied back to the wall
        # a lantern on each: a slim opal tube held in brass
        x = q * (POST - DEEP - .16); s.smooth('smoothOpal', lathe([(.034, 0), (.034, .1), (.034, .2), (.034, .3), (.034, .4), (.030, .43), (0, .44)], 20).move((x, LY, z))); s.smooth('smoothOldBrass', join([lathe([(0, -.09), (.016, -.07), (.044, -.02), (.044, .015), (.036, .015)], 20).move((x, LY, z)), lathe([(.036, .40), (.046, .41), (.044, .44), (.012, .50), (0, .53)], 20).move((x, LY, z)), bar((x, LY - .04, z), (x + q * .13, LY - .04, z), .010), bar((x, LY + .48, z), (x + q * .13, LY + .48, z), .008)] + [bar((x + .046 * np.cos(a), LY, z + .046 * np.sin(a)), (x + .046 * np.cos(a), LY + .42, z + .046 * np.sin(a)), .0035, seg=5, each=.14) for a in (.8, 2.4, 3.9, 5.5)]))
        s.lamp('lamps', 'point', (x, LY + .22, z), size=.05, lumens=420, kelvin_=2600)
for t in (.50, .80):                                                                                         # and long timbers that run through them all
    x, y = cx + (R + .02) * np.cos(t), FOOT + (R + .02) * np.sin(t)
    for q in (-1, 1): l = s.vol((-.07, -.07, RIBS[-1] - .1), (.07, .07, RIBS[0] + .1), .02, at=(q * x, y, 0), light=.1, bottom=True); l.fill(OX)

# ————————————————————————————— behind the bench: the one pale thing in the room —————————————————————————————
A, AS = 1.66, 5.6
for f_, y0, y1 in ((lb, .0, OAK + .06), (b, OAK, TOP)): cut(f_, 0, A, AS, 1.0, -.2 if f_ is lb else -.9, .5 if f_ is lb else .3, None, .54)
v = s.vol((-2.7, 1.0, S - .5), (2.7, 10.1, S + 1.4), C, shell=True, light=.1); f = Face(v, 'z', S, -1); f.box(-2.7, 2.7, 1.0, 10.1, -1.35, 0, 'hearsaySmooth')
v.fn((-2.7, 1.0, S - .5), (2.7, 10.1, S + 1.0), lambda x, y, z: ~lancet(x, y, A, AS, .9, 1.6, .54), 0)
for g, d in ((.36, .2), (.18, .4), (0, .6)): cut(f, 0, A, AS, 1.1, -d, .5, None, g)
cut(f, 0, A, AS, 1.1, -1.3, -.55, None, .22); cut(f, 0, A, AS, 1.1, -1.35, -1.3, 'courtPale', .24)
cut(f, 0, A, AS, 1.0, 0, .375, O, .54); cut(f, 0, A, AS, 1.0, .375, .4, 'courtBrass', .40); cut(f, 0, A, AS, 1.0, 0, .425, None, .36)
c_ = 1.6 * A; R_ = A + c_ + .09; up = np.arccos(c_ / R_)                                   # light hidden all the way round the slot behind it, straight sides first and then up the arch
for q in (-1, 1): panel('base', (q * (A + .10), 3.4, S + .74), (-q * .45, 0, .9), .12, 4.4, 3000, 2900); [s.lamp('base', 'point', (q * (R_ * np.cos(k_) - c_), AS + R_ * np.sin(k_), S + .68), size=.12, lumens=lm, kelvin_=2900) for k_, lm in ((.12, 620), (.42, 560), (up - .14, 420))]
s.lamp('base', 'area', (0, 1.2, S + .72), (0, 1, .3), (2.9, .12), 1300, 2900)
# the county seal: an ear. The county's motto is "We have heard"
SEAL = (0, 5.7, S + 1.2); s.smooth('courtGilt', upright(lathe([(.50, 0), (.60, 0), (.60, .035), (.585, .05), (.555, .05), (.54, .035), (.52, .03), (.50, .03)], 72), SEAL, 180)); s.smooth('smoothIron', upright(lathe(fine([(.50, .008), (0, .008)], .05), 72), SEAL, 180))
def tube(points, r): p = curve3(points); return pipe([(-x * .43, y * .43, 0) for x, y in p], [w * .43 for w in np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(r)), r)], 10)
def curve3(P, n=7):
    P = [np.array(p, float) for p in P]; E = [2 * P[0] - P[1], *P, 2 * P[-1] - P[-2]]; o = [P[0]]
    for a, b_, c_, d in zip(E, E[1:], E[2:], E[3:]): o += [.5 * (2 * b_ + (c_ - a) * t + (2 * a - 5 * b_ + 4 * c_ - d) * t * t + (3 * b_ - a - 3 * c_ + d) * t ** 3) for t in np.arange(1, n + 1) / n]
    return o
ear = [tube([(-.18, .05), (-.36, .16), (-.46, .42), (-.30, .74), (.08, .86), (.44, .70), (.56, .34), (.46, -.02), (.26, -.30), (.14, -.56), (-.04, -.78), (-.28, -.74), (-.32, -.52)], [.05, .075, .09, .10, .105, .105, .10, .09, .09, .12, .14, .11, .04]), tube([(-.10, .50), (.14, .56), (.28, .34), (.22, .06), (.06, -.18), (-.10, -.32)], [.04, .07, .08, .08, .07, .04]), tube([(-.30, -.08), (-.18, -.14), (-.16, -.28), (-.24, -.40)], [.05, .08, .07, .04])]
s.smooth('courtGilt', join(ear).move((SEAL[0], SEAL[1], SEAL[2] - .045)))

# ————————————————————————————— the bench —————————————————————————————
DAIS = 1.1; BT = 1.86; d = s.vol((-3.6, 0, -1.4), (3.6, DAIS, S), .02, light=.08); d.box((-3.6, 0, -.5), (3.6, DAIS, S), 'courtDeck')
def lancets(v, x0, x1, y0, y1, z, side, pitch, mat=O, back=OX, deep=.03, half=None):
    """A row of shallow pointed panels let into the front of something that faces along z."""
    n = round((x1 - x0) / pitch); pitch = (x1 - x0) / n; h = half or pitch * .36; sp = y1 - crown(h, 0)
    for i in range(n):
        m = x0 + (i + .5) * pitch; v.fn((m - h - .01, y0, min(z, z - side * deep)), (m + h + .01, y1 + .01, max(z, z - side * deep)), lambda x, y, q: lancet(x - m, y, h, sp, y0), 0)
v = s.vol((-2.24, 0, -1.4), (2.24, 1.8, -.4), B, light=.04); v.box((-2.2, 0, -1.34), (2.2, 1.8, -.52), O); v.box((-2.24, 0, -1.38), (2.24, .34, -.5), OX); v.box((-2.22, 1.40, -1.36), (2.22, 1.80, -.5), OX); lancets(v, -2.16, 2.16, .42, 1.34, -1.34, -1, .36); v.box((-2.2, 1.385, -1.37), (2.2, 1.40, -1.34), 'courtBrass')
v = s.vol((-2.3, 1.78, -1.46), (2.3, 1.90, -.5), .005, light=.035); v.box((-2.28, 1.80, -1.43), (2.28, BT, -.52), OX); v.box((-2.28, 1.80, -1.435), (2.28, 1.812, -1.425), 'courtBrass'); v.box((-.66, BT - .005, -1.26), (.66, BT, -.58), 'deskGreen'); [v.box((a, BT - .005, c0), (b_, BT, c1), 'courtBrass') for a, b_, c0, c1 in ((-.67, .67, -1.27, -1.26), (-.67, .67, -.58, -.57), (-.67, -.66, -1.26, -.58), (.66, .67, -1.26, -.58))]
s.lamp('base', 'area', (0, 1.785, -1.41), (0, -1, .1), (4.3, .03), 1300, 2800)                                    # tucked under its edge, running down the letters
for q in (-1, 1):                                                                                             # lower wings either side, and the ends that close it in
    v = s.vol((min(q * 2.2, q * 4.2), 0, -.9), (max(q * 2.2, q * 4.2), 1.6, -.5), B, light=.05); x0, x1 = sorted((q * 2.2, q * 4.2)); v.box((x0, 0, -.8), (x1, 1.5, -.52), O); v.box((x0, 0, -.84), (x1, .34, -.52), OX); v.box((x0, 1.5, -.86), (x1, 1.56, -.5), OX); lancets(v, x0 + .08, x1 - .08, .42, 1.42, -.8, -1, .37)
    v = s.vol((min(q * 3.6, q * 3.72), 0, -.5), (max(q * 3.6, q * 3.72), 1.56, 1.0), .02, light=.08); v.fill(O)
    v = s.vol((0, 0, 0), (1.2, DAIS, 1.4), .02, at=(3.6 if q > 0 else -4.8, 0, 1.6), light=.08); [v.box((0 if q > 0 else .2 * i, 0, 0), (1.2 - .2 * i if q > 0 else 1.2, .183 * (i + 1), 1.4), 'courtDeck') for i in range(6)]
# the motto across the front, in brass
def letters(word, h, gap=.32):
    w_ = .15; st = lambda *p: [flat([(a[0] + nx, -a[1] - ny), (b_[0] + nx, -b_[1] - ny), (b_[0] - nx, -b_[1] + ny), (a[0] - nx, -a[1] + ny)], 0, .08) for a, b_ in zip(p, p[1:]) for l in [np.hypot(b_[0] - a[0], b_[1] - a[1])] for nx, ny in [(-(b_[1] - a[1]) / l * w_ / 2, (b_[0] - a[0]) / l * w_ / 2)]]
    arc = lambda x, y, rx, ry, a0, a1, n=10: [(x + rx * np.cos(t), y + ry * np.sin(t)) for t in np.radians(np.linspace(a0, a1, n))]
    G = dict(A=(.78, st((.07, 0), (.39, 1), (.71, 0)) + st((.19, .3), (.59, .3))), V=(.78, st((.07, 1), (.39, 0), (.71, 1))), D=(.76, st((.08, 0), (.08, 1)) + st((.08, .925), *arc(.26, .5, .40, .425, 90, -90), (.08, .075))), I=(.18, st((.09, 0), (.09, 1))), M=(.98, st((.08, 0), (.18, 1), (.49, .15), (.80, 1), (.90, 0))), S=(.62, st(*arc(.31, .73, .22, .2, 40, 270, 9), *arc(.31, .29, .23, .22, 90, -140, 9)[1:])))
    x = 0; o = []
    for c_ in word: wd, m = G[c_]; o.append(join(m).move((x, 0, 0))); x += wd + gap
    return join(o).move((-(x - gap) / 2, 0, 0)).move((0, 0, 0), scale=h)
s.smooth('courtGilt', upright(letters('AVDIVIMVS', .22), (0, 1.49, -1.36), 180))
# the judge's chair: black oak and oxblood, taller than it needs to be
v = s.vol((-.42, 0, -.42), (.42, 2.35, .44), B, at=(0, DAIS, .62), light=.04); half = .33; v.box((-.31, .36, -.30), (.31, .46, .26), 'courtRed'); v.box((-.33, .28, -.32), (.33, .36, .28), O); v.fn((-.42, .3, .26), (.42, 2.35, .36), lambda x, y, z: lancet(x, y, .36, 1.62, .3), O); v.fn((-.42, .52, .24), (.42, 2.3, .30), lambda x, y, z: lancet(x, y, .29, 1.62, .52), 'courtRed'); [v.box((q * .34 - .04, 0, z), (q * .34 + .04, .72, z + .07), O) for q in (-1, 1) for z in (-.30, .27)]; [v.box((q * .34 - .045, .70, -.34), (q * .34 + .045, .75, .3), OX) for q in (-1, 1)]

def lamp(at, turn=0, lm=260, h=.40, w=.32, group='lamps'):
    """A reading lamp: one brass stem, and a long half-round hood with a lit tube under it."""
    P = lambda *p: spot_at(at, turn, p); a = np.linspace(-.15, np.pi + .15, 12); ms = [lathe([(.075, 0), (.075, .008), (.066, .014), (.014, .018), (.007, .03), (.007, .05)], 28).move(at), bar(P(0, .03, 0), P(0, h - .01, 0), .0065, each=.1), bar(P(0, h + .02, 0), P(0, h + .06, 0), .012, .004)]
    for rr, sg in ((.058, 1), (.054, -1)): X = np.linspace(-w / 2, w / 2, 6); p = np.array([[x, h - .035 + rr * np.sin(t), rr * np.cos(t)] for x in X for t in a]); nn = np.array([[0, sg * np.sin(t), sg * np.cos(t)] for x in X for t in a]); k = (np.arange(5)[:, None] * 12 + np.arange(11)).ravel(); ms.append(Mesh(p, nn, np.concatenate([np.stack([k, k + 1, k + 12], 1), np.stack([k + 1, k + 13, k + 12], 1)])).move(at, turn))
    s.smooth('smoothBrass', join(ms[:3] + [block((-w / 2 - .006, h + .018, -.012), (w / 2 + .006, h + .027, .012)).move(at, turn)])); s.smooth('smoothOpal', join(ms[3:])); r_ = np.radians(turn); s.lamp(group, 'area', P(0, h - .042, 0), (0, -1, 0), (w * .85, .07) if abs(np.cos(r_)) > .5 else (.07, w * .85), lm, 2650)
def folders(at, n, turn=0, seed=1):
    g = np.random.default_rng(seed); y = 0
    for i in range(n): t = float(g.choice([.01, .015, .02, .03])); f_ = s.vol((-.165, 0, -.12), (.165, t, .12), .005, turn=turn + float(g.uniform(-7, 7)), at=(at[0] + float(g.uniform(-.01, .01)), at[1] + y, at[2]), light=.03); f_.fill('manila'); (f_.box((-.16, .005, -.12), (.165, t - .005, .115), 'label') if t > .012 else None); y += t
def carafe(at): x, y, z = at; s.smooth('glass', lathe(vessel([(0, 0), (.045, 0), (.05, .01), (.052, .10), (.03, .16), (.022, .19), (.028, .22)], .002), 28).move(at)); glass(s, (x + .11, y, z + .03), 'tumbler')
lamp((-1.14, BT, -1.0), 0, 260); lamp((1.14, BT, -1.0), 0, 260); folders((-.83, BT, -1.18), 4, 9, 2); folders((-1.62, BT, -1.0), 6, -6, 4); carafe((1.5, BT, -1.1)); s.smooth('ink', rod((-.07, 0, 0), (.066, 0, 0), .0055, .003).move((-.55, BT + .006, -1.08), turn=64))

# ————————————————————————————— the floor of the court —————————————————————————————
c = s.vol((-1.9, 0, -3.95), (1.9, .32, -1.38), .02, light=.06); c.box((-1.9, 0, -3.9), (1.9, .3, -1.38), 'courtDeck')                                     # the clerk, below you
v = s.vol((-1.7, .3, -3.92), (1.7, 1.1, -3.1), B, light=.04); v.box((-1.64, .3, -3.84), (1.64, 1.0, -3.78), O); v.box((-1.64, .3, -3.88), (1.64, .5, -3.78), OX); [v.box((q * 1.61 - .03, .3, -3.84), (q * 1.61 + .03, 1.0, -3.14), O) for q in (-1, 1)]; v.box((-1.7, 1.0, -3.92), (1.7, 1.05, -3.12), OX); v.box((-1.7, 1.01, -3.925), (1.7, 1.03, -3.91), 'courtBrass'); lancets(v, -1.6, 1.6, .56, .95, -3.84, -1, .36); v.box((-1.4, 1.04, -3.7), (1.4, 1.05, -3.2), 'deskGreen')
lamp((-1.42, 1.05, -3.52), 0, 260); lamp((1.42, 1.05, -3.52), 0, 260); folders((.45, 1.05, -3.5), 7, 5, 5); folders((.86, 1.05, -3.46), 4, -9, 6); folders((-1.05, 1.05, -3.55), 3, 14, 7); papers(s, (-.55, 1.05, -3.42), 4)
def armchair_(at, turn, leather='blackLeather', arms=True):
    v = s.vol((-.31, 0, -.30), (.31, .98, .34), B, turn=turn, at=at, light=.05); v.box((-.27, .38, -.24), (.27, .46, .28), leather); v.box((-.28, .33, -.26), (.28, .38, .28), O); [v.box((x, 0, z), (x + .05, .38, z + .05), O) for x in (-.29, .24) for z in (-.27, .23)]; v.box((-.28, .46, -.30), (.28, .98, -.25), O); v.box((-.23, .54, -.25), (.23, .93, -.23), leather)
    if arms: [(v.box((q * .29 - .02, .66, -.28), (q * .29 + .02, .69, .22), OX), v.box((q * .29 - .02, .38, .16), (q * .29 + .02, .66, .20), O)) for q in (-1, 1)]
marks['clerk'] = [-.8, .3, -2.62, 180]; armchair_((-.8, .3, -2.62), 180)
# the witness stand: a small oak pulpit with one way in, from the +x side
WX, WZ, WF = 3.1, -2.4, .45; v = s.vol((-.86, 0, -.86), (.86, 1.3, .86), B, at=(WX, 0, WZ), light=.04, soft=.02, bottom=True); q_ = lambda x, z, g: soft(x, z, 0, (0, 0, 0), (.8 - g, .8 - g, .1), .30 - g * .5)
v.fn((-.86, 0, -.86), (.86, WF, .86), lambda x, y, z: q_(x, z, .02), 'courtDeck'); v.fn((-.86, 0, -.86), (.86, 1.2, .86), lambda x, y, z: q_(x, z, 0) & ~q_(x, z, .06), O); v.fn((-.86, 1.2, -.86), (.86, 1.26, .86), lambda x, y, z: q_(x, z, -.03) & ~q_(x, z, .09), OX); v.fn((-.86, .0, -.86), (.86, .3, .86), lambda x, y, z: q_(x, z, -.03) & ~q_(x, z, .01), OX); v.fn((-.86, 1.18, -.86), (.86, 1.2, .86), lambda x, y, z: q_(x, z, -.01) & ~q_(x, z, .01), 'courtBrass'); v.box((.6, WF, -.40), (.86, 1.3, .40), 0)
for m in (-.36, 0, .36): h = .11; v.fn((m - h, .4, -.86), (m + h, 1.12, -.76), lambda x, y, z: lancet(x - m, y, h, .85, .4) & q_(x, z, 0) & ~q_(x, z, .03), 0); v.fn((-.86, .4, m - h), (-.76, 1.12, m + h), lambda x, y, z: lancet(z - m, y, h, .85, .4) & q_(x, z, 0) & ~q_(x, z, .03), 0)
t = s.vol((0, 0, -.42), (.6, .3, .42), .02, at=(WX + .79, 0, WZ), light=.06); t.box((0, 0, -.42), (.6, .14, .42), 'courtDeck'); t.box((0, 0, -.42), (.3, .3, .42), 'courtDeck')
WY = -112; marks['witness'] = [WX, WF, WZ, WY]; armchair_((WX, WF, WZ), WY, arms=False); s.smooth('smoothBlack', join([pipe([(WX - .42, 1.25, WZ - .60), (WX - .42, 1.40, WZ - .60), (WX - .38, 1.47, WZ - .54), (WX - .34, 1.49, WZ - .48)], .006, 8, .04), rod((WX - .35, 1.488, WZ - .50), (WX - .30, 1.50, WZ - .43), .014, .012), lathe([(.04, 0), (.04, .012), (.0, .016)], 20).move((WX - .42, 1.26, WZ - .60))]))
# the lectern
v = s.vol((-.36, 0, -.28), (.36, 1.24, .28), B, at=(0, 0, -5.6), light=.04); v.box((-.34, 0, -.24), (.34, .08, .24), OX); v.box((-.26, .08, -.17), (.26, 1.04, .17), O); v.fn((-.36, 1.0, -.28), (.36, 1.24, .28), lambda x, y, z: (y < 1.13 + z * .3) & (y > 1.06 + z * .3) & (np.abs(x) < .35) & (np.abs(z) < .27), OX); v.fn((-.18, .2, .14), (.18, 1.0, .18), lambda x, y, z: lancet(x, y, .15, .62, .2), 0); marks['lectern'] = [0, 0, -6.18, 0]
# two counsel tables
def counsel(cx, name, seed):
    z = -8.0; v = s.vol((-1.32, 0, -.5), (1.32, .78, .5), B, at=(cx, 0, z), light=.04, bottom=True); v.box((-1.3, .70, -.48), (1.3, .76, .48), OX); v.box((-1.3, .715, -.485), (1.3, .73, .485), 'courtBrass'); v.box((-1.14, .75, -.36), (1.14, .76, .36), 'deskGreen'); v.box((-1.18, .58, -.36), (1.18, .70, .36), O); [v.box((q * 1.12 - .05, 0, -.38), (q * 1.12 + .05, .7, .38), O) for q in (-1, 1)]; v.box((-1.12, .1, .30), (1.12, .6, .34), O); lancets(v, -1.06, 1.06, .16, .55, .34, 1, .3)
    q = -1 if cx < 0 else 1; lamp((cx + q * 1.08, .76, z + .16), 0, 420, .37); folders((cx + .5, .76, z + .16), 6, 8, seed); folders((cx - .42, .76, z + .2), 3, -12, seed + 1); papers(s, (cx - .05, .76, z - .1), 4, seed); papers(s, (cx + q * .72, .76, z - .14), 3, seed + 1); carafe((cx + .02, .76, z + .25))
    for i in range(3): x = cx - q * .82 + q * .82 * i; marks[f'{name}{i + 1}'] = [x, 0, z - .86, 0]; armchair_((x, 0, z - .86), float(rng.uniform(-5, 5)))
counsel(-3.2, 'state', 20); counsel(3.2, 'defence', 30); marks['bailiff'] = [5.55, 0, -7.9, -35]

# ————————————————————————————— the rail, and a gate that stands open —————————————————————————————
for q in (-1, 1):
    x0, x1 = .86, 8.72; v = s.vol((0, 0, -.08), (x1 - x0, 1.0, .08), B, at=(x0 if q > 0 else -x1, 0, -11.0), light=.05); v.box((0, 0, -.05), (x1 - x0, .92, .05), O); v.box((0, 0, -.07), (x1 - x0, .16, .07), OX); v.box((0, .88, -.08), (x1 - x0, .95, .08), OX); v.box((0, .865, -.055), (x1 - x0, .88, .055), 'courtBrass'); n_ = 23; pt = (x1 - x0) / n_
    for i in range(n_): m = (i + .5) * pt; v.fn((m - .13, .2, -.06), (m + .13, .85, .06), lambda x, y, z: lancet(x - m, y, .125, .53, .22), 0)
    p = s.vol((-.09, 0, -.09), (.09, 1.14, .09), B, at=(q * .78, 0, -11.0), light=.04); p.box((-.08, 0, -.08), (.08, 1.06, .08), O); p.box((-.09, 1.06, -.09), (.09, 1.10, .09), 'courtBrass'); p.box((-.07, 1.10, -.07), (.07, 1.14, .07), O)
    g = s.vol((-.03, .12, 0), (.03, .92, .62), B, turn=q * 9, at=(q * .76, 0, -10.9), light=.04, bottom=True); g.box((-.02, .14, 0), (.02, .92, .62), O); g.box((-.03, .86, 0), (.03, .92, .62), OX); [g.fn((-.03, .2, m - .13), (.03, .86, m + .13), lambda x, y, z: lancet(z - m, y, .105, .53, .24), 0) for m in (.17, .45)]

# ————————————————————————————— the gallery: six rows, each a little higher than the one in front —————————————————————————————
AISLE, END, PITCH = 1.0, 5.24, .68
for q, side in ((-1, 'L'), (1, 'R')):
    for i in range(6):
        z = -12.6 - 1.8 * i; y = .1 * i; x0, x1 = sorted((q * AISLE, q * END))
        if i: d = s.vol((x0 - .06 * (q > 0), 0, z - .72), (x1 + .06 * (q < 0), y, z + 1.08), .02, light=.06); d.box((x0, 0, z - .72), (x1, y, z + 1.08), 'courtDeck')
        if i > 2: d = s.vol((min(q * .8, q * AISLE), 0, z + .32), (max(q * .8, q * AISLE), y / 2, z + 1.0), .01, light=.05); d.fill('courtDeck')
        v = s.vol((x0, 0, -.36), (x1, 1.06, .30), B, at=(0, y, z), light=.05); v.box((x0, .36, -.26), (x1, .43, .24), OX); v.box((x0, .43, -.24), (x1, .46, .23), 'deskGreen'); v.box((x0, .1, -.26), (x1, .36, -.23), O); v.box((x0, .46, -.31), (x1, .90, -.26), O); v.box((x0, .90, -.34), (x1, .96, -.24), OX)
        for a in (x0, x1 - .06, (x0 + x1) / 2 - .03): mid = np.bool_(abs(a - (x0 + x1) / 2) < .1); v.fn((a, 0, -.36), (a + .06, 1.06, .30), lambda x, yy, zz: (yy < (.9 if mid else 1.0)) & (zz < .28) & ((yy < .62) | (zz < -.21)) & (~mid | (yy < .43)), O)
        a = q * AISLE; v.box((a - .01 if q > 0 else a, .74, -.29), (a if q > 0 else a + .01, .80, -.19), 'courtBrass')
        for k_ in range(6): marks[f'row{i + 1}.{side}{k_ + 1}'] = [round(q * (AISLE + .42 + PITCH * k_), 3), round(y, 3), round(z, 3), 0]
    x0, x1 = sorted((q * 1.6, q * 8.7)); d = s.vol((x0, 0, N + .3), (x1, .5, -22.32), .02, light=.06); d.fill('courtDeck'); [d.box((min(q * 5.3, q * 8.7), .5 - .1666 * (3 - j), -22.92 + .3 * j - .001), (max(q * 5.3, q * 8.7), .5, -22.32), 0) for j in (2, 1)]        # standing room at the back, and steps to it
    s.smooth('smoothBrass', join([pipe([(q * 1.68, .5, -22.6), (q * 1.68, 1.42, -22.6), (q * 1.68, 1.46, -22.7), (q * 1.68, 1.46, -25.7), (q * 1.68, 1.42, -25.8), (q * 1.68, .5, -25.8)], .02, 12, .2), bar((q * 1.68, .5, -24.2), (q * 1.68, 1.46, -24.2), .014, each=.15), bar((q * 1.68, .98, -22.6), (q * 1.68, .98, -25.8), .012, each=.2)]))
    st = s.vol((min(q * 7.9, q * 8.72), 0, -22.2), (max(q * 7.9, q * 8.72), .46, -11.3), .02, light=.08); st.fill(O); st.box((min(q * 7.86, q * 8.72), .4, -22.2), (max(q * 7.86, q * 8.72), .46, -11.3), OX)
for i, (x, y, z, a) in enumerate([(-2.3, .5, -23.3, 0), (2.45, .5, -23.4, 0), (-3.9, .5, -23.6, 8), (3.7, .5, -23.3, -6), (-5.8, 0, -13.8, 22), (5.8, 0, -14.4, -22), (-5.8, 0, -18.9, 14), (5.8, 0, -19.1, -14)]): marks[f'press{i + 1}'] = [x, y, z, a]

# ————————————————————————————— the far doors, with the bright hall behind them —————————————————————————————
D, DH = 1.15, 3.4; v = s.vol((-2.5, 0, N - .5), (2.5, 7.4, N + .5), C, shell=True, light=.05); f = Face(v, 'z', N, 1); f.box(-2.3, 2.3, 0, 7.3, -.5, 0, 'hearsaySmooth')
for f_ in (ln, n): cut(f_, 0, D, DH, 0, -.5, .5, None, .75)
v.fn((-2.5, 0, N - .5), (2.5, 7.4, N + .5), lambda x, y, z: ~lancet(x, y, D, DH, -1, 1.6, .75), 0); cut(f, 0, D, DH, 0, 0, .375, 'hearsaySmooth', .75)
for g, d_ in ((.6, -.175), (.4, 0), (.2, .175)): cut(f, 0, D, DH, 0, -d_, .5, None, g)
cut(f, 0, D, DH + .2, DH + .15, -.40, -.05, 'hallGlow', 0); f.box(-D - .2, D + .2, DH, DH + .2, -.3, .05, 'hearsaySmooth'); f.box(-D, D, 0, DH, -.5, .3, None)
for a in (-.575, 0, .575): v.fn((a - .025, DH + .2, N - .05), (a + .025, 7, N + .0), lambda x, y, z: lancet(x, y, D, DH + .2), 'blackSteel')
for y in (4.3, 5.0): v.fn((-D, y, N - .05), (D, y + .025, N), lambda x, yy, z: lancet(x, yy, D, DH + .2), 'blackSteel')
s.lamp('base', 'area', (0, 4.5, N + .02), (0, -.1, 1), (1.6, 1.6), 420, 3600)
for q, part in ((-1, 'doorL'), (1, 'doorR')):
    d = s.vol((0 if q < 0 else -1.15, 0, -.08), (1.15 if q < 0 else 0, DH - .02, .12), B, at=(q * D, .01, N - .28), part=part, light=.04, bottom=True); x0, x1 = (0, 1.14) if q < 0 else (-1.14, 0); d.box((x0, 0, -.03), (x1, DH - .02, .03), O); m = (x0 + x1) / 2
    for z0, z1 in ((.02, .03), (-.03, -.02)): d.fn((x0, .5, z0), (x1, 3.2, z1), lambda x, y, z: lancet(x - m, y, .36, 2.35, .5), 0); d.box((x0 + .04, .04, z0), (x1 - .04, .34, z1), 'courtBrass')
    hx = m - q * .47; [d.box((hx - .015, .85, z), (hx + .015, 1.75, z + .03), 'courtBrass') for z in (.06, -.08)]; [d.box((hx - .015, y, -.08), (hx + .015, y + .04, .09), 'courtBrass') for y in (.9, 1.66)]
u = s.vol((-2.6, -.1, -30.6), (2.6, 4.7, N - .5), C, shell=True, light=.15); u.box((-2.6, -.1, -30.6), (2.6, 4.7, N - .5), 'hearsaySmooth'); u.box((-2.4, 0, -30.4), (2.4, 4.5, N - .5), 0); u.box((-2.4, -.1, -30.4), (2.4, 0, N - .5), 'courtFloor'); u.box((-2.6, 0, N - .55), (2.6, 4.7, N - .5), 'hearsaySmooth'); u.box((-D, 0, N - .6), (D, DH, N - .4), 0); s.lamp('base', 'area', (0, 4.4, -28.8), (0, -1, 0), (2.6, 2.0), 9000, 3300)
marks['enter'] = [0, 0, -28.4, 0]; marks['aisle'] = [0, 0, -17.4, 0]

# ————————————————————————————— the jury box, suspended for the summer. Twenty years ago —————————————————————————————
J0, J1 = -10.6, -2.4; v = s.vol((-8.72, 0, J0), (-7.0, 1.02, J1), .02, light=.06); v.box((-8.72, 0, J0), (-7.0, .2, J1), 'courtDeck'); v.box((-8.72, .2, J0), (-7.9, .4, J1), 'courtDeck'); v.box((-7.1, 0, J0), (-7.02, .96, J1), O); v.box((-7.14, .92, J0), (-7.0, 1.0, J1), OX); [v.box((-8.72, 0, z), (-7.02, .96, z + .08), O) for z in (J0, J1 - .08)]
fold = noise3(31, 32)
def sheet(x, y, z): back = np.exp(-((x + 8.42) / .10) ** 4); seat = np.exp(-((x + 8.05) / .30) ** 6); fr = np.exp(-((x + 7.58) / .12) ** 4); return np.maximum.reduce([.42 + .94 * back, .42 + .46 * seat, .42 + .50 * fr, .42 + .2 * np.exp(-((x + 7.8) / .6) ** 4)]) + .07 * (fold(x * 3, 0, z * 1.3) - .5) + .03 * (fold(x * 9, 3, z * 4) - .5)
gx, gz = np.linspace(-8.62, -7.36, 34), np.linspace(J0 + .3, J1 - .3, 130); GX, GZ = np.meshgrid(gx, gz, indexing='ij'); H = sheet(GX, 0, GZ); H[[0, -1]] = .44; dx, dz = np.gradient(H, gx, gz); nn = np.stack([-dx, np.ones_like(H), -dz], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
k = (np.arange(33)[:, None] * 130 + np.arange(129)).ravel(); s.smooth('dustSheet', Mesh(np.stack([GX, H, GZ], -1), nn, np.concatenate([np.stack([k, k + 1, k + 130], 1), np.stack([k + 1, k + 131, k + 130], 1)])))
FONT = dict(S='01110 10000 10000 01110 00001 00001 11110', U='10001 10001 10001 10001 10001 10001 01110', P='11110 10001 10001 11110 10000 10000 10000', E='11111 10000 10000 11110 10000 10000 11111', N='10001 11001 11001 10101 10011 10011 10001', D='11110 10001 10001 10001 10001 10001 11110', F='11111 10000 10000 11110 10000 10000 10000', O='01110 10001 10001 10001 10001 10001 01110', R='11110 10001 10001 11110 10100 10010 10001', T='11111 00100 00100 00100 00100 00100 00100', H='10001 10001 10001 11111 10001 10001 10001', M='10001 11011 10101 10101 10001 10001 10001')
FONT = {k_: g.split() for k_, g in FONT.items()}; sign = s.vol((0, 0, -.62), (.02, .42, .62), B, at=(-7.0, .40, -4.0), light=.03); sign.fill('courtBrass')
hood = s.vol((0, 0, -.5), (.07, .03, .5), B, at=(-7.0, .87, -4.0), bottom=True); hood.fill('courtBrass'); hood.box((.02, 0, -.46), (.05, .01, .46), 'strip'); s.lamp('base', 'area', (-6.955, .865, -4.0), (-.45, -1, 0), (.03, .9), 200, 2800)
for j, line in enumerate(('SUSPENDED', 'FOR THE', 'SUMMER')):
    z0 = len(line) * .06 / 2 - .01
    for i, ch in enumerate(line):
        for ry, row in enumerate(FONT.get(ch, [])):
            for rx, bit in enumerate(row):
                if bit == '1': zz = z0 - i * .06 - rx * .01; yy = .37 - j * .12 - ry * .01; sign.box((.01, yy, zz - .01), (.02, yy + .01, zz), 'ink')

# ————————————————————————————— one great iron ring —————————————————————————————
RZ, RY, RR, TALL = -12.5, 6.0, 3.3, .56; CELLS = 52
def drum(r, side):
    """A band of iron cut through with pointed openings all the way round. side: 1 faces out, -1 faces in."""
    hw = np.pi / CELLS; y0, y1 = .10, .50; w_ = hw * .66; o = [(-w_, y0)] + [(-w_ + 0 * k, y0 + (.34 - y0) * k) for k in (.5, 1)]; arc = [(-w_ * (1 - k) ** .75, .34 + (y1 - .34) * k ** .8) for k in (.3, .6, .85, 1)]; L_ = o + arc; hole = L_ + [(-a_, y) for a_, y in L_[-2::-1]]; edge = [(-hw, 0), (-hw, .2), (-hw, .34), (-hw, .42), (-hw, .5), (-hw, TALL), (0, TALL), (hw, TALL), (hw, .5), (hw, .42), (hw, .34), (hw, .2), (hw, 0)]
    edge = [edge[int(round(i * (len(edge) - 1) / (len(hole) - 1)))] for i in range(len(hole))]; P2 = np.array(hole + edge); n_ = len(hole); k_ = np.arange(n_ - 1); F = np.concatenate([np.stack([k_, k_ + 1, k_ + n_], 1), np.stack([k_ + 1, k_ + n_ + 1, k_ + n_], 1), [[0, n_, 2 * n_ - 1], [0, 2 * n_ - 1, n_ - 1]]]); ms = []
    for c_ in range(CELLS): a_ = P2[:, 0] + 2 * np.pi * c_ / CELLS; ms.append(Mesh(np.stack([r * np.cos(a_), P2[:, 1], r * np.sin(a_)], 1), np.stack([side * np.cos(a_), 0 * a_, side * np.sin(a_)], 1), F))
    return join(ms)
s.smooth('smoothIron', join([drum(RR + .07, 1), drum(RR - .07, -1), lathe([(RR + .07, TALL), (RR + .09, TALL), (RR + .09, TALL + .04), (RR - .09, TALL + .04), (RR - .09, TALL), (RR - .07, TALL)], 104), lathe([(RR - .07, .0), (RR - .09, .0), (RR - .09, -.04), (RR - .05, -.04)], 104), lathe([(RR + .05, -.04), (RR + .09, -.04), (RR + .09, 0), (RR + .07, 0)], 104)]).move((0, RY, RZ)))
s.smooth('smoothOpal', join([lathe([(RR + .035, .03), (RR + .035, .28), (RR + .035, TALL - .02)], 104), lathe([(RR - .035, TALL - .02), (RR - .035, .28), (RR - .035, .03)], 104), lathe([(RR - .05, -.02), (RR + .05, -.02)], 104, 170)]).move((0, RY, RZ)))      # opal glass between the two skins, and along the underside
for i in range(20): a = (i + .5) * np.pi / 10; x, z = RR * np.cos(a), RZ + RR * np.sin(a); s.lamp('lamps', 'point', (x, RY - .14, z), size=.09, lumens=760, kelvin_=2700); (s.lamp('lamps', 'point', (x, RY + TALL + .16, z), size=.09, lumens=420, kelvin_=2700) if i % 2 else None)
HUB = (0, 9.4, RZ); s.smooth('smoothIron', join([bar((RR * np.cos(a), RY + TALL + .03, RZ + RR * np.sin(a)), HUB, .012, seg=6, each=.5) for a in np.arange(5) * 2 * np.pi / 5 + .314] + [bar(HUB, (0, 11.2, RZ), .018, seg=8, each=.3), lathe([(0, -.16), (.06, -.10), (.09, 0), (.06, .10), (0, .16)], 16).move(HUB)]))

# ————————————————————————————— cameras flashing, and what the browser needs to know —————————————————————————————
s.lamp('press', 'area', (0, 2.3, -13.2), (0, .02, 1), (9, 1.0), 26000); s.lamp('press', 'area', (0, 2.3, -20.0), (0, .0, -1), (8, 1.0), 16000)
s.group('press', colour=(5.4, 5.8, 6.6), level=0); s.group('lamps', colour=lampcol(2650)); s.extra['marks'] = marks
s.grid((-8.3, .3, -29.6), (8.3, 3.1, 2.8), (16.6 / 14, .7, 32.4 / 27)); s.look(box=[(-W, 0, -30.4), (W, RIDGE, S + 1.05)], eye=(0, 2.0, -9.6), roof=dict(x=[-W - 1, W + 1], z=[N - 4, S + 1], y=RIDGE + .5))
s.shot('bench', (0, 2.35, 0), (0, 1.75, -9.0), fov=48, wide=76); s.shot('enter', (0, 1.62, -25.9), (0, 3.6, 0), fov=44, wide=70); s.shot('aisle', (0, 1.62, -17.4), (0, 3.1, 0), fov=44, wide=70); s.shot('wide', (4.9, 4.7, -25.3), (-1.6, 2.7, -3.0), fov=54, wide=82)
s.shot('witness', (.55, 1.95, -3.3 + .3), (3.1, 1.62, -2.4), fov=34, wide=48); s.shot('state', (-1.7, 1.55, -5.4), (-3.2, 1.12, -8.86), fov=36, wide=52); s.shot('defence', (1.7, 1.55, -5.4), (3.2, 1.12, -8.86), fov=36, wide=52); s.shot('gallery', (-.35, 1.9, -9.9), (2.0, 1.2, -17.0), fov=42, wide=62); s.shot('gavel', (1.0, 2.12, -.38), (.5, 1.92, -.86), fov=30, wide=44)
s.finish()
