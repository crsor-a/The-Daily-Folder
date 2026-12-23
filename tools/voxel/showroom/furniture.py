"""Showroom: every piece of furniture and every lamp in the kit, standing in one plain studio. Each has a label with the function that makes it."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from kit import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'baked'); s = Scene('furniture', out=OUT); X, Z, H = 7.6, 5.4, 3.0; L = s.extra['labels'] = []
R = room(s, (-X, 0, -Z), (X, H, Z), floor='concrete', wall='plasterWhite', ceiling='plasterWhite', b=.0125, light=.06, skirting=None); n, sd, w, e = R.n, R.s, R.w, R.e
def put(name, x, z, f, y=.9): f((x, 0, z)); L.append([name, [x, y, z]])

# ——— seats ———
put('arc_sofa', -5.6, 2.6, lambda p: arc_sofa(s, p, 150)); put('sofa', -2.6, 3.4, lambda p: sofa(s, p, 180)); put('wing_bench', -.4, 3.5, lambda p: wing_bench(s, p, 180)); put('armchair', 1.3, 3.4, lambda p: armchair(s, p, 200)); put('tub_chair', 2.6, 3.4, lambda p: tub_chair(s, p, 180)); put('dining_chair', 3.6, 3.4, lambda p: dining_chair(s, p, 200)); put('wooden_chair', 4.5, 3.4, lambda p: wooden_chair(s, p, 160)); put('desk_chair', 5.5, 3.4, lambda p: desk_chair(s, p, 200)); put('stool', 6.4, 3.5, lambda p: stool(s, p)); put('bench', 5.6, 4.7, lambda p: bench(s, p, 180), .6)
# ——— tables ———
put('drum_table', -4.6, 1.2, lambda p: drum_table(s, p), .55); put('table', -3.0, 1.1, lambda p: table(s, p)); put('dining_table', -.4, 1.1, lambda p: dining_table(s, p)); put('round_table', 1.8, 1.1, lambda p: round_table(s, p)); put('desk', 3.6, 1.0, lambda p: desk(s, p, 180)); put('crate', 5.2, 1.2, lambda p: crate(s, p, 15), .5); put('barrel', 6.2, 1.2, lambda p: barrel(s, p), 1.05)
# ——— storage and the bathroom, along the back ———
put('bookcase', -6.6, -Z + .16, lambda p: bookcase(s, p), 2.15); put('sideboard', -4.9, -Z + .24, lambda p: sideboard(s, p), .9); put('wardrobe', -3.2, -Z + .3, lambda p: wardrobe(s, p), 2.25); put('fridge', -1.9, -Z + .33, lambda p: fridge(s, p), 1.9)
kitchen(s, (.35, 0, -Z + .32)); L.append(['kitchen', [.35, 1.0, -Z + .4]]); cupboards(s, n, .35); L.append(['cupboards', [.35, 2.3, -Z + .2]]); shelf(s, n, 2.4, 1.5); L.append(['shelf', [2.4, 1.65, -Z + .1]]); radiator(s, n, 2.4); L.append(['radiator', [2.4, .8, -Z + .1]])
put('basin', 3.7, -Z + .22, lambda p: basin(s, p), 1.05); put('toilet', 4.7, -Z + .36, lambda p: toilet(s, p)); put('bath', 6.3, -Z + 1.1, lambda p: bath(s, p), .75)
# ——— beds and things with screens ———
put('bed', -5.7, -1.4, lambda p: bed(s, p), 1.1); put('television', -2.8, -1.6, lambda p: television(s, p), 1.0); laptop(s, (3.3, .75, 1.0), 180); telephone(s, (4.0, .75, 1.0), 180); L += [['laptop', [3.3, 1.05, 1.0]], ['telephone', [4.0, .95, 1.0]]]
# ——— lamps ———
put('floor_lamp', -.9, -1.6, lambda p: floor_lamp(s, p, 0), 1.7); put('globe_lamp', .3, -1.6, lambda p: globe_lamp(s, p), 1.6); t = (1.8, 0, -1.6); table(s, t, w=1.5, d=.6); shade_lamp(s, (1.3, .75, -1.6)); desk_lamp(s, (2.2, .75, -1.6)); L += [['shade_lamp', [1.3, 1.35, -1.6]], ['desk_lamp', [2.2, 1.35, -1.6]]]
for k, x in (('dome', 3.6), ('globe', 4.6)): pendant(s, (x, H, -1.6), 1.1, kind=k); L.append([f"pendant '{k}'", [x, 1.6, -1.6]])
sconce(s, w, -2.2); L.append(['sconce', [-X + .12, 1.95, -2.2]]); neon(s, w, .9, 1.4, [[(0, 0), (0, .5), (.35, 0), (.35, .5)], [(.86, .5), (.55, .5), (.55, 0), (.86, 0)], [(.55, .26), (.8, .26)], [(1.06, 0), (1.06, .5), (1.4, .5), (1.4, 0), (1.06, 0)], [(1.6, 0), (1.6, .5), (1.95, 0), (1.95, .5)]]); L.append(['neon', [-X + .1, 2.05, .65]]); fairy_lights(s, (X - .15, 2.3, -3.2), (X - .15, 2.3, 1.6)); L.append(['fairy_lights', [X - .2, 1.9, -.8]]); strip(s, (-5.5, .02, -Z + .03), (-4.3, .02, -Z + .03), down=False); wash(s, w, 2.4, 5.0, H - .05); L.append(['wash', [-X + .1, 2.4, 3.7]])
for x, z in ((-2.6, 3.0), (2.6, 3.0), (-.4, .8)): downlight(s, x, H, z, (x, 0, z + .3), 420)
panelling(e, 2.0, 5.2); L.append(['panelling', [X - .1, 1.2, 3.4]])
# Plain light from big soft panels, as a photographer would
for x in (-5, 0, 5):
    for z in (-3, 2.4): s.lamp('base', 'area', (x, H - .03, z), (0, -1, 0), (2.6, 2.0), 1500, 3600)
s.look(box=((-X, 0, -Z), (X, H, Z)), eye=(0, 1.5, 0)); s.grid((-X + .4, .3, -Z + .4), (X - .4, 2.7, Z - .4), (1.13, .8, 1.15))
s.shot('all', (0, 2.7, 5.0), (0, .5, -1.5), fov=62, wide=95); s.shot('seats', (-1.5, 1.5, .4), (-1.4, .35, 3.6), fov=46, wide=80); s.shot('seats2', (4.2, 1.45, 1.75), (4.4, .4, 3.7), fov=50, wide=72); s.shot('tables', (0, 1.7, -1.0), (0, .3, 1.4), fov=48, wide=88); s.shot('storage', (-4.2, 1.5, -2.4), (-4.2, 1.0, -5.4), fov=54, wide=84); s.shot('kitchen', (1.0, 1.5, -2.6), (1.0, 1.1, -5.4), fov=54, wide=78); s.shot('bath', (5.2, 1.6, -2.6), (5.2, .5, -5.0), fov=50, wide=72); s.shot('lamps', (1.8, 1.5, 1.7), (1.9, 1.15, -1.6), fov=46, wide=84); s.shot('bed', (-3.6, 1.6, .4), (-4.6, .45, -1.6), fov=50, wide=80); s.shot('wall', (-4.6, 1.5, .4), (-7.6, 1.5, 0), fov=54, wide=84)
s.finish()
