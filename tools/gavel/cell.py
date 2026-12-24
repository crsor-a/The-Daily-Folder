"""The interview room in the holding wing. You sit at (0, 1.2, 0) looking down -z at whoever is in handcuffs. 4.2 x 5 x 2.9. One hard lamp, one dark mirror, no window."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
from scene import lampcol as COL
s = Scene('cell', 'gavel'); X, H, Z1, Z0 = 2.1, 2.9, 1.4, -3.6; WALL = 'cellConcrete'; TOP = .75; wob = noise3(3)

# ——— bare concrete ———
R = room(s, (-X, 0, Z0), (X, H, Z1), floor='cellFloor', wall=WALL, ceiling=WALL, skirting=None, light=.04, deep=.08); n, w, e, back = R.n, R.w, R.e, R.s
R.floor.fn((-1.6, -.01, -3.3), (1.6, 0, 1.0), lambda x, y, z: ((x / 1.35) ** 2 + ((z + 1.1) / 1.75) ** 2) + .5 * (wob(x * 2.2, 4, z * 2.2) - .5) < 1, 'cellFloorWorn')
for z in (-3.0,): R.floor.box((-.12, -.01, z - .12), (.12, 0, z + .12), 'steel'); [R.floor.box((-.1, -.02, z + q), (.1, 0, z + q + .02), 'dark') for q in np.arange(-.1, .1, .04)]
for f in (n, w, e, back): f.box(f.a0, f.a1, .98, 1.03, 0, .02, 'rubber'); f.box(f.a0, f.a1, 1.0, 1.01, .02, .025, 'enamelRed')       # the strip an officer leans on when it goes wrong
# ——— the door behind them, and a tube in the corridor beyond its small window ———
DX = -1.25; dw, dh = .95, 2.08; n.cuts.append((DX - dw / 2, DX + dw / 2, 0, dh)); n.box(DX - dw / 2 - .07, DX + dw / 2 + .07, 0, dh + .07, -.24, .02, 'gatePaint'); n.box(DX - dw / 2, DX + dw / 2, 0, dh, -.25, .06, None)
d = s.vol((0, 0, -.03), (dw - .01, dh - .01, .08), .01, at=(DX - dw / 2 + .005, .005, Z0 - .1), part='door', light=.03); d.box((0, 0, -.03), (dw - .01, dh - .01, .02), 'wingDoor'); d.box((.05, .05, .02), (dw - .06, dh - .06, .03), 'wingDoor'); a = dw / 2; d.box((a - .16, 1.34, -.03), (a + .16, 1.76, .04), 'steel'); d.box((a - .13, 1.37, -.03), (a + .13, 1.73, .04), None)
d.box((.04, .95, .02), (.14, 1.2, .06), 'steel'); d.box((.07, 1.03, .06), (.1, 1.09, .065), 'dark'); s.smooth('smoothSteel', join([bar((.09, 1.26, .08), (.09, 1.56, .08), .011, seg=8), rod((.09, 1.29, .03), (.09, 1.29, .08), .008, seg=8), rod((.09, 1.53, .03), (.09, 1.53, .08), .008, seg=8)]).move((DX - dw / 2 + .005, .005, Z0 - .1)), part='door')
s.smooth('smoothGate', join([bar((x, 1.37, -.015), (x, 1.73, -.015), .004, seg=5, each=.1) for x in np.arange(a - .1, a + .12, .04)] + [bar((a - .13, y, -.012), (a + .13, y, -.012), .004, seg=5, each=.1) for y in np.arange(1.41, 1.73, .04)]).move((DX - dw / 2 + .005, .005, Z0 - .1)), part='door')
c = s.vol((DX - 1.2, -.02, Z0 - 2.2), (DX + 1.2, 2.8, Z0 - .25), .025, shell=True, light=.08); c.fill('cellPaint'); c.box((DX - 1.1, 0, Z0 - 2.1), (DX + 1.1, 2.7, Z0 - .25), None); c.box((DX - 1.2, 0, Z0 - 2.2), (DX + 1.2, 1.2, Z0 - 2.1), 'cellPaintLow'); s.smooth('tubeGlow', bar((DX - .62, 2.5, Z0 - 1.2), (DX + .62, 2.5, Z0 - 1.2), .016, seg=10, each=.1)); s.lamp('base', 'area', (DX, 2.47, Z0 - 1.2), (0, -1, .1), (1.2, .05), 520, 3750)
# ——— the dark mirror, with somebody presumably behind it ———
w.box(-2.1, -.3, 1.12, 2.12, 0, .03, 'gatePaint'); w.box(-2.05, -.35, 1.17, 2.07, .01, .03, None); w.box(-2.05, -.35, 1.17, 2.07, 0, .01, 'oneWay')
for z in (-2.075, -.325):
    for y in (1.2, 1.62, 2.04): s.smooth('smoothSteel', lathe([(.008, 0), (.008, .003), (0, .004)], 10).move((-X + .03, y, z), 90, tilt=90))

# ——— one hard lamp ———
s.group('lamp', 'steady', COL(3450), 1); L = (0, 2.02, -1.0)
s.smooth('smoothBlack', join([bar((0, 2.2, L[2]), (0, H - .02, L[2]), .011, seg=8), lathe([(.06, -.03), (.06, 0), (0, 0)], 20, 40).move((0, H, L[2]))])); a = np.linspace(0, 1, 8); s.smooth('smoothGate', lathe([(.215 - .0, .0)] + [(.215 - .16 * k ** 1.25, .19 * k) for k in a[1:]] + [(.03, .2), (.03, .25), (0, .25)], 40, 40).move(L)); s.smooth('smoothWhite', lathe([(.03, .17)] + [(.21 - .16 * k ** 1.25, .185 * k) for k in a[::-1]], 40, 60).move(L)); s.smooth('tubeGlow', lathe([(0, .045), (.03, .055), (.042, .085), (.03, .125), (.02, .15), (0, .15)], 18, 60).move(L))
s.lamp('lamp', 'spot', (0, L[1] + .03, L[2]), (0, -1, 0), .035, 1650, 3450, angle=128, blend=.35)
s.lamp('base', 'area', (0, H - .03, -1.0), (0, -1, 0), (3.2, 3.6), 120, 3700)      # so corners can still be read
s.smooth('smoothGate', join([bar((0, H - .02, L[2]), (X - .04, H - .02, L[2]), .012, seg=8, each=.2), bar((X - .02, H - .02, L[2]), (X - .02, 1.4, L[2]), .012, seg=8, each=.2)])); sw = s.vol((-.05, -.06, 0), (.05, .06, .05), .01, at=(X, 1.36, L[2]), turn=-90, light=.03); sw.fill('steel'); sw.box((-.02, -.02, .04), (.02, .02, .05), 'plasticBlack')

# ——— the table, bolted down, and four hard chairs ———
T = s.vol((-.75, 0, -1.45), (.75, TOP + .06, -.55), .005, light=.02, bottom=True); T.box((-.75, TOP - .03, -1.45), (.75, TOP, -.55), 'tableSteel'); T.box((-.7, TOP - .09, -1.4), (.7, TOP - .03, -1.38), 'gatePaint'); T.box((-.7, TOP - .09, -.62), (.7, TOP - .03, -.6), 'gatePaint')
for x in (-.62, .62):
    for z in (-1.36, -.64): T.box((x - .03, 0, z - .03), (x + .03, TOP - .03, z + .03), 'gatePaint'); T.box((x - .075, 0, z - .075), (x + .075, .01, z + .075), 'steel'); [T.box((x + i * .055 - .01, .01, z + j * .055 - .01), (x + i * .055 + .01, .02, z + j * .055 + .01), 'zinc') for i in (-1, 1) for j in (-1, 1)]
rng = np.random.default_rng(7)
for _ in range(15): x, z, l = rng.normal(0, .3), rng.normal(-1.08, .15), rng.uniform(.03, .16); T.box((x, TOP - .005, z), (x + l, TOP, z + .005), 'tableScratch') if rng.random() < .85 else T.box((x, TOP - .005, z), (x + .005, TOP, z + l * .6), 'tableScratch')
s.smooth('cuffBar', pipe([(-.2, TOP, -1.22), (-.2, TOP + .035, -1.22), (-.185, TOP + .05, -1.22), (-.1, TOP + .052, -1.22), (0, TOP + .052, -1.22), (.1, TOP + .052, -1.22), (.185, TOP + .05, -1.22), (.2, TOP + .035, -1.22), (.2, TOP, -1.22)], .009, 12))
for x in (-.2, .2): T.box((x - .035, TOP, -1.245), (x + .035, TOP + .005, -1.195), 'tableScratch')
def steel_chair(at, turn, part=''):
    v = s.vol((-.24, 0, -.27), (.24, .86, .25), .00625, turn=turn, at=at, light=.03, bottom=True, part=part); v.box((-.21, .445, -.2), (.21, .46, .22), 'steel'); v.fn((-.2, .56, -.26), (.2, .84, -.16), lambda x, y, z: np.abs(z + .2 + (y - .46) * .1) < .006, 'steel'); P = lambda *p: spot_at(at, turn, p)
    s.smooth('smoothSteel', join([pipe([P(q * .205, 0, .2), P(q * .205, .44, .19)], .011, 8, .1) for q in (-1, 1)] + [pipe([P(q * .205, 0, -.24), P(q * .205, .44, -.2), P(q * .205, .84, -.24)], .011, 8, .1) for q in (-1, 1)] + [bar(P(-.205, .16, .197), P(.205, .16, .197), .008, seg=6)]), part=part)
steel_chair((0, 0, -2.0), 0); steel_chair((1.05, 0, -2.0), -6); steel_chair((-1.62, 0, -.35), 64)
# ——— on the table and the walls ———
rec = s.vol((-.07, 0, -.05), (.07, .035, .05), .005, turn=-16, at=(.5, TOP, -.95), light=.02); rec.fill('plasticBlack'); rec.box((-.055, .03, -.035), (.055, .035, .01), 'zinc'); rec.box((.045, .03, .025), (.055, .035, .035), 'neonRed')
s.smooth('smoothWhite', lathe(vessel([(0, 0), (.027, 0), (.037, .088)], .0015), 24).move((-.46, TOP, -1.2))); s.smooth('ink', lathe([(.034, .062), (0, .062)], 20).move((-.46, TOP, -1.2)))
notice(s, e, -2.45, 1.62, .3, .42, 0, 3, 'paper', head='RECORDED', seed=6); ck = s.vol((-.05, -.03, 0), (.05, .03, .02), .01, at=(X, 2.45, -2.2), turn=-90); ck.fill('steel')
s.smooth('smoothWhite', join([rod((X - .02, H - .22, Z0 + .22), (X - .16, H - .24, Z0 + .34), .012, seg=8)])); cam = s.vol((-.035, -.035, -.09), (.035, .035, .07), .01, turn=-48, at=(X - .2, H - .25, Z0 + .38), light=.03, bottom=True); cam.fill('plasticWhite'); cam.box((-.02, -.02, .06), (.02, .02, .07), 'dark')
v = s.vol((-.2, 0, 0), (.2, .24, .04), .01, at=(.75, 2.3, Z0), light=.04); v.fill('steel'); [v.box((-.18, y, .03), (.18, y + .01, .04), 'dark') for y in np.arange(.03, .22, .03)]

s.extra['marks'] = dict(guest=[0, 0, -2.0, 0], counsel=[1.05, 0, -2.0, -6], guard=[1.55, 0, -3.15, -20], door=[DX, 0, Z0 + .6, 0]); s.extra['cuffs'] = [0, TOP + .052, -1.22]
s.sky = (.0015, .0016, .0018); s.grid((-1.8, .3, Z0 + .3), (1.8, 2.5, Z1 - .3), (.45, .44, .55)); s.look(exposure=.36, eye=(0, 1.45, -.4))
s.look(box=[[-X, 0, Z0 - 2.0], [X, H, Z1]])
s.shot('seat', (0, 1.2, 0), (0, 1.06, -2.0), fov=46, wide=68); s.shot('close', (.12, 1.2, -.95), (0, 1.2, -2.0), fov=34, wide=50); s.shot('wide', (1.75, 1.75, 1.05), (-.35, .85, -2.0), fov=54, wide=80); s.shot('hands', (.3, 1.18, -.62), (0, .78, -1.3), fov=40, wide=58)
s.finish()
