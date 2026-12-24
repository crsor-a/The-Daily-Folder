"""Lamps you can see, and light you can't see the source of. Indoors they are part of 'base' unless you name a group of your own; outdoors they belong to 'lamps', which comes on at dusk.
Brightness in real lumens: a candle 12 (films cheat it to 45), a bedside bulb 250, a reading lamp 450, a kitchen ceiling 2000."""
import numpy as np
from smooth import *
from .shapes import *

def globe_lamp(s, at, h=1.35, r=.13, lm=260, b=.01, base='smoothBronze', group='base'):
    """An opal ball on a stalk."""
    x, y, z = at; s.smooth(base, lathe([(0, 0), (.13, 0), (.13, .012), (.012, .016), (.009, .03), (.009, h - r + .01), (.03, h - r + .012), (0, h - r + .02)], 28).move(at)); v = s.vol((-r - .01, -r - .01, -r - .01), (r + .01, r + .01, r + .01), b, at=(x, y + h, z), light=.03, bottom=True); v.ball((0, 0, 0), r, 'shade'); s.lamp(group, 'point', (x, y + h, z), size=r * .8, lumens=lm, kelvin_=2600)

def candle(s, at, group, tall=.03, lm=45, glass=True):
    """A flame in a small clear cup. at: the table top."""
    x, y, z = at; s.smooth('wax', lathe([(0, 0), (.022, 0), (.022, tall), (.019, tall + .002), (0, tall + .001)], 16).move((x, y + .004, z)))
    if glass: s.smooth('votive', lathe([(0, .001), (.034, .001), (.036, .003), (.036, .085), (.034, .085), (.034, .006), (0, .006)], 28).move(at))
    s.smooth('flame', lathe([(0, 0), (.0045, .004), (.0062, .011), (.005, .021), (.002, .032), (0, .038)], 10, 200).move((x, y + tall + .008, z)), part='flame:' + group); s.lamp(group, 'point', (x, y + tall + .05, z), size=.02, lumens=lm)

def shade_lamp(s, at, h=.5, r=.15, base='ceramic', shade='shade', lm=300, group='base', kelvin_=2600, b=.00625):
    """A table lamp with a drum shade. h: .5 on a table; use floor_lamp for one that stands on the floor."""
    x, y, z = at; k = h * .52; s.smooth(base, lathe(vessel(curve([(0, 0), (k * .22, 0), (k * .3, k * .06), (k * .36, k * .4), (k * .2, k * .8), (k * .06, k * .94), (k * .05, k)]), .004), 40).move(at)); s.smooth('smoothBrass', join([rod((x, y + k - .01, z), (x, y + h - .03, z), .006, seg=10)])); _shade(s, (x, y + h - r * 1.15, z), r, r * 1.15, shade, b); s.lamp(group, 'point', (x, y + h - r * .55, z), size=r * .5, lumens=lm, kelvin_=kelvin_); return (x, y + h - r * .55, z)
def _shade(s, at, r, h, mat, b=.00625, top=.82, part=''):
    v = s.vol((-r - .01, 0, -r - .01), (r + .01, h, r + .01), b, at=at, light=.03, bottom=True, soft=.03, part=part); v.fn((-r, 0, -r), (r, h, r), lambda x, y, z: np.abs(np.hypot(x, z) - (r - b) * (1 - (1 - top) * y / h)) < b * .8, mat); return v
def floor_lamp(s, at, turn=0, h=1.55, r=.2, stand='smoothBrass', shade='shade', lm=450, group='base', kelvin_=2600):
    """A standing lamp whose shade hangs out in front on a bent arm."""
    x, y, z = at; P = lambda *p: spot_at(at, turn, p); a = np.linspace(0, np.pi, 14); c = [P(0, h - .12 + .12 * np.sin(k), .16 - .16 * np.cos(k)) for k in a]; s.smooth(stand, join([lathe([(0, 0), (.14, 0), (.14, .012), (.02, .02), (0, .02)], 36).move(at), rod(P(0, .01, 0), P(0, h - .12, 0), .0095, seg=12)] + [pipe(c, .0085, 10)])); q = P(0, h - .12 - r * .95, .32); _shade(s, q, r, r * .95, shade, top=.6); s.lamp(group, 'point', (q[0], q[1] + r * .4, q[2]), size=r * .45, lumens=lm, kelvin_=kelvin_)
def desk_lamp(s, at, turn=0, mat='smoothBlack', lm=350, group='base', kelvin_=3000):
    """A jointed work lamp: base, two arms, a metal cone. It leans towards +z before turning."""
    P = lambda *p: spot_at(at, turn, p); a, b, c = (0, .02, -.05), (0, .3, -.16), (0, .46, .1); d = np.array((0, -.8, .45)); d /= np.linalg.norm(d); s.smooth(mat, join([lathe([(0, 0), (.08, 0), (.08, .014), (.02, .02), (0, .02)], 32).move(P(0, 0, -.05)), rod(P(*a), P(*b), .007, seg=10), rod(P(*b), P(*c), .007, seg=10), lathe([(0, -.012), (.012, -.012), (.012, .012), (0, .012)], 14).move(P(*b))])); w = np.array(P(*(np.array(c) - d * .02))); e = np.array(P(*(np.array(c) + d * .13))); s.smooth(mat, _cone(w, e, .022, .075)); s.smooth('smoothGlow', rod(tuple(w + (e - w) * .5), tuple(w + (e - w) * .8), .024, .026, seg=16)); s.lamp(group, 'spot', tuple(w + (e - w) * .9), tuple(e - w), .025, lm, kelvin_, angle=110, blend=.7)
def _cone(a, b, r0, r1, t=.0025, seg=32):
    """An open cone from a to b, with an inside."""
    a, b = np.array(a, float), np.array(b, float); d = b - a; l = np.linalg.norm(d); m = lathe([(0, 0), (r0, 0), (r0 * 1.3, l * .1), (r1, l), (r1 - t, l), (r0 * 1.3 - t, l * .13), (0, l * .06)], seg); y = d / l; x = np.cross(y, [0, 0, 1.] if abs(y[2]) < .9 else [1., 0, 0]); x /= np.linalg.norm(x); R = np.stack([x, y, np.cross(x, y)], 1); return Mesh(m.p @ R.T + a, m.n @ R.T, m.i)
def pendant(s, at, drop=1.0, r=.18, mat='smoothBlack', lm=700, group='base', kelvin_=2700, kind='dome'):
    """A lamp hanging from the ceiling. at: the point on the ceiling. kind: dome (metal, lights the table), globe (opal, lights the room)."""
    x, y, z = at; e = y - drop; s.smooth('smoothBlack', join([rod((x, e + r * .8, z), (x, y, z), .0028, seg=6), lathe([(0, -.03), (.045, -.02), (.05, 0), (0, 0)], 24).move(at)]), part='ceiling')
    if kind == 'dome': a = np.linspace(0, np.pi / 2, 14); o = [(r * np.cos(k), r * .82 * np.sin(k)) for k in a]; s.smooth(mat, lathe([(r - .004, .002)] + o + [(.02, r * .84), (.018, r), (0, r)], 48, 50).move((x, e, z)), part='ceiling'); s.smooth('smoothWhite', lathe([((r - .005) * np.cos(k), (r - .005) * .82 * np.sin(k) + .001) for k in a[::-1]], 48).move((x, e, z)), part='ceiling'); s.smooth('smoothGlow', lathe([(0, .02), (.03, .035), (.036, .06), (.02, .09), (0, .1)], 20, 80).move((x, e + r * .1, z)), part='ceiling'); s.lamp(group, 'spot', (x, e + .03, z), (0, -1, 0), .04, lm * 1.6, kelvin_, angle=130, blend=.5)
    else: v = s.vol((-r - .01, -r - .01, -r - .01), (r + .01, r + .01, r + .01), .00625, at=(x, e, z), light=.03, bottom=True, part='ceiling'); v.ball((0, 0, 0), r, 'shade'); s.lamp(group, 'point', (x, e, z), size=r * .8, lumens=lm, kelvin_=kelvin_)
    return (x, e, z)
def sconce(s, f, a, y=1.7, mat='smoothBrass', lm=180, group='base', kelvin_=2600):
    """A wall light: a small opal ball on a bracket."""
    p = f.pt(a, f.y0 + y, .11); q = f.pt(a, f.y0 + y - .07, .0); e = f.pt(a, f.y0 + y - .07, .11); s.smooth(mat, join([rod(q, tuple(np.array(q) + np.array(f.out()) * .012), .04, seg=24), rod(q, e, .007, seg=10), rod(e, (p[0], p[1] - .045, p[2]), .012, .02, seg=16)])); v = s.vol((-.06, -.06, -.06), (.06, .06, .06), .00625, at=p, light=.03, bottom=True); v.ball((0, 0, 0), .055, 'shade'); s.lamp(group, 'point', p, size=.045, lumens=lm, kelvin_=kelvin_)
def downlight(s, x, y, z, to=None, cd=500, angle=40, kelvin_=2800, group='base', part='ceiling'):
    """A small light sunk in the ceiling at height y. Aim it at a point (to), or straight down. cd: how strong its beam is; 250 is gentle, 900 makes a feature."""
    v = s.vol((-.05, 0, -.05), (.05, .02, .05), .01, at=(x, y - .02, z), bottom=True, part=part); v.fill('dark'); v.box((-.03, 0, -.03), (.03, .01, .03), 'lens'); t = np.array(to if to is not None else (x, y - 1, z)) - (x, y, z); s.lamp(group, 'spot', (x, y - .06, z), tuple(t), .04, cd * 12.6, kelvin_, angle=angle, blend=.95)
def wash(s, f, a0, a1, y, lm=400, kelvin_=2800, group='base', out=.18):
    """Light running down a wall from a line you can't see. y: its height."""
    c = f.pt((a0 + a1) / 2, y, out); l = a1 - a0; sz = (l, .05) if f.axis == 'z' else (.05, l); d = np.array(f.out()) * -.16 + (0, -1, 0); s.lamp(group, 'area', c, tuple(d), sz, lm, kelvin_)
def strip(s, a, b, lm=120, kelvin_=2700, group='base', down=True, w=.02, show=True):
    """A thin bright line from a to b, along x or z, with the light it gives. Tuck it under a shelf or a step."""
    a, b = np.array(a, float), np.array(b, float); l = np.abs(b - a); c = (a + b) / 2; x = l[0] > l[2]
    if show: v = s.vol(-np.maximum(l / 2, .005), np.maximum(l / 2, .005), .01, at=tuple(c), bottom=True); v.fill('strip')
    s.lamp(group, 'area', (c[0], c[1] - (.012 if down else -.012), c[2]), (0, -1 if down else 1, 0), (l[0], w) if x else (w, l[2]), lm, kelvin_)
def fairy_lights(s, a, b, n=14, sag=.25, lm=9, group='base', cord='smoothBlack', bulb='smoothGlow'):
    """A string of little bulbs hanging between two points. Good outdoors over a terrace."""
    a, b = np.array(a, float), np.array(b, float); t = np.linspace(0, 1, n * 2 + 1); p = [tuple(a + (b - a) * k - (0, sag * 4 * k * (1 - k), 0)) for k in t]; s.smooth(cord, pipe(p, .003, 5, .06)); B = [np.array(q) - (0, .05, 0) for q in p[1::2]]; s.smooth(bulb, join([lathe([(0, -.026), (.018, -.016), (.022, 0), (.014, .02), (.008, .03), (0, .03)], 12, 80).move(tuple(q)) for q in B])); s.smooth(cord, join([rod(tuple(q + (0, .026, 0)), tuple(q + (0, .05, 0)), .009, seg=8) for q in B]))
    for q in B[::2]: s.lamp(group, 'point', tuple(q), size=.03, lumens=lm * 2, kelvin_=2400)
def neon(s, f, a, y, strokes, mat='neonRed', r=.009, lm=170, colour=(1, .16, .1), group='base', out=.05):
    """A bent glass tube on a wall, starting from (a, y). strokes: lists of (across, up), drawn the way you read them, left to right. lm: light from each metre of tube."""
    ms = []
    for st in strokes:
        q = [np.array(f.pt(*k, out)) for k in f.read(a, y, st)]
        for c, d in zip(q, q[1:]):
            ms.append(bar(c, d, r)); l = np.linalg.norm(d - c); n = max(1, round(l / .14))
            for i in range(n): s.lamp(group, 'point', tuple(c + (d - c) * (i + .5) / n + np.array(f.out()) * (r + .012)), size=.01, lumens=lm * l / n, colour=colour if group == 'base' else None)
    s.smooth(mat, join(ms))
def library_lamp(s, at, turn=0, h=.36, w=.27, r=.07, shade='smoothFern', metal='smoothBrass', lm=500, group='base', kelvin_=2700):
    """A reading-room lamp: a brass foot and stem under a long half-round shade. The shade runs along x and lights the table below. at: the middle of its foot."""
    P = lambda *p: spot_at(at, turn, p); a = np.linspace(0, np.pi, 19); n = 15; xs = np.linspace(-w / 2, w / 2, n); ms = []
    for R, sg in ((r, 1), (r - .004, -1)):
        p = np.array([[x, R * np.sin(t) * .92, R * np.cos(t)] for x in xs for t in a]); q = np.array([[0, sg * np.sin(t), sg * np.cos(t)] for x in xs for t in a]); i = (np.arange(n - 1)[:, None] * 19 + np.arange(18)).ravel(); ms.append(Mesh(p, q, np.concatenate([np.stack([i, i + 1, i + 19], 1), np.stack([i + 1, i + 20, i + 19], 1)])))
    for sg in (-1, 1): p = np.array([[sg * w / 2, 0, 0]] + [[sg * w / 2, r * np.sin(t) * .92, r * np.cos(t)] for t in a]); i = np.arange(1, 19); ms[0] = join([ms[0], Mesh(p, np.tile([sg, 0., 0], (20, 1)), np.stack([i * 0, i, i + 1], 1))])
    y = h - r; s.smooth(shade, ms[0].move((0, y, 0)).move(at, turn)); s.smooth('smoothWhite', ms[1].move((0, y, 0)).move(at, turn)); s.smooth(metal, join([lathe([(0, 0), (.078, 0), (.08, .006), (.072, .013), (.03, .018), (.014, .03), (.012, .045), (0, .045)], 40).move(at, turn), bar(P(0, .03, 0), P(0, y - .012, 0), .0065, seg=12, each=.03), bar(P(0, y - .012, 0), P(0, h - .009, 0), .005, seg=10, each=.02), lathe([(0, 0), (.01, 0), (.011, .006), (.006, .016), (0, .018)], 16, 80).move(P(0, h - .008, 0))] + [bar(P(-w / 2 - .002, y, z), P(w / 2 + .002, y, z), .003, seg=8, each=.03) for z in (-r, r)]))
    s.smooth('smoothGlow', bar(P(-w * .3, y + .016, 0), P(w * .3, y + .016, 0), .013, seg=14, each=.03)); s.lamp(group, 'area', P(0, y - .004, 0), (0, -1, 0), (w * .8, r) if abs(turn) % 180 < 45 or abs(turn) % 180 > 135 else (r, w * .8), lm, kelvin_)
