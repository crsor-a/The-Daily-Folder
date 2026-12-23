"""Showroom: one loose object, a travelling case. Loose things are baked on their own and lit by whichever place they are put down in."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); from kit import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "baked"); s = Scene("case", kind="prop", out=OUT); v = s.vol((-.29, 0, -.1), (.29, .4, .1), .00625, soft=.02); rounded(v, (-.28, .0125, -.09), (.28, .3625, .09), .025, "cognacLeather")
v.fn((-.29, 0, -.1), (.29, .4, .1), lambda x, y, z: (np.abs(np.abs(x) - .17) < .016) & soft(x, y, z, (0, .1875, 0), (.2865, .182, .0965), .025), "blackLeather")
v.box((-.28, .243, -.0875), (.28, .2495, .0875), "dark")
for x in (-1, 1):
    v.box((x * .17 - .02, .225, .0935), (x * .17 + .02, .2685, .1), "brass"); [rounded(v, (x * .262 - .02, y, z * .075 - .02), (x * .262 + .02, y + .045, z * .075 + .02), .014, "brass") for y in (.005, .325) for z in (-1, 1)]
t = np.linspace(-1.25, 1.25, 12); h = [(.075 * np.sin(k), .352 + .055 * np.cos(k), 0) for k in t]; s.smooth("smoothBlack", pipe(h, .009, 10))
s.shot("front", (.5, .5, .9), (0, .18, 0), fov=36, wide=50); s.finish()
