"""Showroom: every shared material, as a tile on the wall (blocks) or a ball on a shelf (smooth things). Labels give the names."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); from kit import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "baked"); s = Scene("materials", out=OUT); L = s.extra["labels"] = []; GL = [m for m, v in s.mats.items()]
import json; F = json.load(open(os.path.join(os.path.dirname(OUT), "../../../src/voxel/materials.json"))); F = {k: v for k, v in F.items() if isinstance(v, dict)}; smooth_ = {m for k, v in F.items() if k.startswith("Smooth") for m in v}
flat = [m for v in F.values() for m in v if m not in smooth_]; balls = [m for v in F.values() for m in v if m in smooth_]; COL, P = 24, .56; ROWS = -(-len(flat) // COL); X, Z, H = COL * P / 2 + .5, 2.6, ROWS * P + 1.5
R = room(s, (-X, 0, -Z), (X, H, Z), floor="concrete", wall="plasterWarm", ceiling="plasterWhite", b=.0125, light=.07, skirting=None)
for i, m in enumerate(flat): x, y = (i % COL - COL / 2 + .5) * P, H - .5 - (i // COL) * P; v = s.vol((-.22, -.22, 0), (.22, .22, .05), .01, at=(x, y, -Z), bottom=True, light=.055); v.fill(m); L.append([m, [x, y - .19, -Z + .06]])
n = -(-len(balls) // 2); SX = [(i - (n - 1) / 2) * min(P * .82, (2 * X - .8) / n) for i in range(n)]
for r in range(2): y = .32 + r * .36; w = SX[-1] - SX[0] + .5; v = s.vol((-w / 2, -.03, 0), (w / 2, 0, .3), .01, at=(0, y, -Z), bottom=True, light=.05); v.fill("ash")
for i, m in enumerate(balls): x, y = SX[i % n], .32 + (i // n) * .36; a = np.linspace(-np.pi / 2, np.pi / 2, 15); s.smooth(m, lathe([(.085 * np.cos(k), .085 + .085 * np.sin(k)) for k in a], 32, 60).move((x, y, -Z + .17))); L.append([m, [x, y - .02, -Z + .32]])
for x in np.arange(-X + 1.3, X, 2.2): s.lamp("base", "area", (float(x), H - .04, .2), (0, -1, -.75), (1.8, .9), 1500, 3600)
for i, x in enumerate((-X * .75, -X * .25, X * .25, X * .75)): s.shot(("one", "two", "three", "four")[i], (x, H / 2 + .05, 2.1), (x, H / 2 + .05, -Z), fov=52, wide=0)
s.finish()
