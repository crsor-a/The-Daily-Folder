"""Showroom: a finished street, open to the sky. The way to see outdoor blocks, wet ground, street lamps, grass and trees in any weather at any hour."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); from kit import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "baked"); s = Scene("street", kind="open", out=OUT)
RW, W = 5.6, 2.6; street(s, -13, 13, 0, road=RW, walk=W, crossing=4.6); Z = RW / 2 + W      # the road runs along x; Z is where the buildings start

# ——— across the road: three houses, one with a shop under it ———
a = facade(s, (-8.2, .12, -Z), 0, w=6.4, storeys=3, bays=3, wall='brick', seed=2); b = facade(s, (-1.8, .12, -Z), 0, w=6.4, storeys=4, bays=4, wall='plasterClay', ground='shop', name='paintedNavy', seed=5, window=(.85, 1.5)); c = facade(s, (4.6, .12, -Z), 0, w=6.4, storeys=3, bays=3, wall='brickDark', seed=8, door='paintedRed'); d = facade(s, (10.4, .12, -Z), 0, w=5.2, storeys=3, bays=2, wall='limestone', seed=11, frame='paintedBlack')
awning(s, b, -2.9, 1.5, y=2.3); hanging_sign(s, b, 2.95, y=3.05)
# ——— this side: a garden wall, a lawn and a tree ———
ground(s, (-13, Z), (13, Z + 6.5), 'grass', y=.1); wall(s, (-13, Z + .15), (-3.6, Z + .15), 1.0, y=.1); wall(s, (-1.8, Z + .15), (13, Z + .15), 1.0, y=.1); tree(s, (-6.6, .1, Z + 2.6), 6.4, 2.1, seed=4); lawn(s, (-12.8, Z + .5), (12.8, Z + 6.3), .1, per=22, tall=.1); rock(s, (1.6, .1, Z + 1.6), .7, 3); bush(s, (3.4, .1, Z + 1.0), .55, .85, 2); hedge(s, (8.4, .1, Z + .75), 0, 4.2, .95, .5, 2); leaf_litter(s, (-9, Z + .5), (-4, Z + 5), .1, 90)
# ——— on the pavements ———
for x, z in ((-9.8, -RW / 2 - .5), (1.9, -RW / 2 - .5), (-3.2, RW / 2 + .5), (8.6, RW / 2 + .5)): street_lamp(s, (x, .125, z))
cafe_set(s, (-3.6, .125, -Z + .95), 20); cafe_set(s, (-1.4, .125, -Z + 1.0), 75); planter(s, (.1, .125, -Z + .5)); planter(s, (-4.95, .125, -Z + .4), 90, w=.7, d=.36, seed=3); post_box(s, (6.6, .125, -RW / 2 - .55)); bin_(s, (-6.2, .125, -RW / 2 - .55)); hydrant(s, (3.0, .125, RW / 2 + .4)); [bollard(s, (x, .125, RW / 2 + .35)) for x in (6.6, 7.6)]
park_bench(s, (-6.0, .125, Z - .5), 180); fence(s, (10.2, -Z + .85), (12.9, -Z + .85), 1.0, 'rails', y=.12); car(s, (-6.2, 0, -RW / 2 + 1.0), 90, 'enamelGreen')
s.extra['loose'] = [[-1.55, .125, RW / 2 + 1.0, 24]]
s.look(eye=(0, 1.6, 0), box=((-13, 0, -Z), (13, 9, Z + 6.5))); s.grid((-12, .4, -4.8), (12, 4.6, 6.8), (2.4, 1.4, 1.45))
s.shot('front', (1.2, 1.65, 4.9), (-1.6, 2.1, -5), fov=54, wide=84); s.shot('along', (11.4, 1.7, 3.6), (-9, 1.6, -2.6), fov=46, wide=76); s.shot('cafe', (.9, 1.45, -1.9), (-3.0, 1.0, -5.3), fov=44, wide=68); s.shot('lawn', (-1.6, 1.5, 10.6), (-6.4, 1.6, 4.4), fov=50, wide=80); s.shot('car', (-3.4, 1.35, .9), (-6.6, .7, -2.2), fov=42, wide=62); s.shot('ground', (4.0, 1.5, 4.7), (3.4, 0, 1.6), fov=48, wide=74); s.shot('up', (-3, 1.6, 1.5), (1.5, 6.2, -5.4), fov=55, wide=85); s.shot('case', (-.9, .75, 5.0), (-1.55, .28, 3.8), fov=38, wide=54)
s.finish()
