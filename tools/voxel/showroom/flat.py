"""Showroom: a finished room that people live in, for judging daylight through windows, lamps after dark, and how the furniture looks together."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); from kit import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "baked"); s = Scene("flat", out=OUT); X, Z, H = 3.6, 2.6, 2.75
R = room(s, (-X, 0, -Z), (X, H, Z), floor='oak', wall=dict(n='plasterWhite', s='plasterWhite', e='plasterSage', w='plasterWhite')); n, sd, w, e = R.n, R.s, R.w, R.e
for a in (-1.75, .55): window(s, n, a, 1.25, 1.65, sill=.7, across=2, up=2); curtains(s, n, a, 1.25, mat='linen', drawn=.12)
window(s, w, .5, 1.3, 1.65, sill=.7); door(s, sd, 2.7); cornice(n); cornice(sd); cornice(e); cornice(w); radiator(s, n, -1.75, .95, .5)
# ——— sitting ———
v = s.vol((-1.55, 0, -1.05), (1.55, .02, 1.05), .01, at=(-1.75, 0, .55), light=.05); v.fill('rug')
sofa(s, (-1.75, 0, 1.75), 180, mat='sandWool'); armchair(s, (-3.0, 0, -.35), 62, mat='rustVelvet'); drum_table(s, (-1.75, 0, .45), .4, .38, 'travertine'); books(s, (-1.88, .38, .5), 20, 3, 6, lying=True); mug(s, (-1.56, .38, .32), 40, 'porcelain'); floor_lamp(s, (-.35, 0, 2.05), 200, lm=700, kelvin_=3000); bookcase(s, (1.15, 0, Z - .17), 180, w=1.2, h=2.1, seed=4)
# ——— eating and cooking, along the east wall ———
table(s, (1.35, 0, -.75), 0, 1.5, .85, top='ash'); [wooden_chair(s, (x, 0, z), a, 'ash') for x, z, a in ((1.0, -.08, 180), (1.72, -.05, 172), (1.35, -1.42, 0))]; pendant(s, (1.35, H, -.75), 1.05, mat='smoothBlack', lm=900, kelvin_=3000); bowl(s, (1.4, .75, -.7), .15, .08); fruit(s, (1.4, .77, -.7)); p = vase(s, (.95, .75, -.95), .22, 'porcelain', 'round'); flowers(s, p, 9, .26); papers(s, (1.85, .75, -.6), 3)
kitchen(s, (X - .33, 0, -.65), -90, units='dsdd', front='paintedGreen', top='whiteMarble'); cupboards(s, e, -.65, 2.4, front='paintedGreen'); fridge(s, (X - .34, 0, 1.05), -90); mug(s, (X - .3, .9, .2), 200); teapot(s, (X - .34, .9, -1.55), 160, 'smoothWhite'); jug(s, (X - .22, .9, .38), 0)
# ——— on the walls, and growing ———
picture_frame(s, sd, -2.35, 1.72, .5, .66, art='plasterClay'); picture_frame(s, sd, -1.72, 1.72, .5, .66, 'smokedOak', art='charcoalWool'); picture_frame(s, sd, -1.09, 1.72, .5, .66, art='greenVelvet'); clock(s, e, 1.95, 1.95, .16); palm(s, pot(s, (-3.15, 0, -1.95), .19, .34), 1.55); snake_plant(s, pot(s, (-3.2, 0, 2.1), .15, .26), h=.7)
s.extra['loose'] = [[.35, 0, .75, -28]]
s.look(box=((-X, 0, -Z), (X, H, Z)), eye=(0, 1.5, 0), roof=dict(x=[-X - .3, X + .3], z=[-Z - .3, Z + .3], y=H + .3)); s.grid((-X + .3, .3, -Z + .3), (X - .3, 2.5, Z - .3), (1.0, .73, 1.0))
s.shot('room', (2.35, 1.62, 1.5), (-1.9, .9, -.9), fov=56, wide=86); s.shot('sofa', (-.6, 1.4, -1.9), (-1.9, .7, 1.7), fov=52, wide=80); s.shot('kitchen', (-1.0, 1.5, .9), (2.9, 1.05, -.8), fov=48, wide=74); s.shot('table', (.2, 1.35, .35), (1.45, .8, -.8), fov=40, wide=58); s.shot('window', (-.5, 1.5, .9), (-.8, 1.3, -2.6), fov=52, wide=80); s.shot('case', (-.5, .8, -.4), (.35, .2, .75), fov=40, wide=56)
s.finish()
