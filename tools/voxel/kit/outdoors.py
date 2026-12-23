"""Streets, buildings seen from outside, and what stands about in them. For scenes made with kind='open'."""
import numpy as np
from smooth import *
from .shapes import *

def ground(s, lo, hi, mat='grass', y=0.0, b=.04, thick=.12):
    """A flat patch of ground. lo, hi: (x, z) corners."""
    v = s.vol((lo[0], y - thick, lo[1]), (hi[0], y, hi[1]), b, light=.2); v.fill(mat); return v
def street(s, x0, x1, z, road=6.0, walk=2.2, y=0.0, b=.025, mat='asphalt', slabs='paving', kerb='granite', centre=True, sides=(-1, 1), crossing=None):
    """A street running along x. z: the middle of the road, whose surface is y; pavements stand .12 higher. crossing: where to paint a zebra."""
    w = road / 2; v = s.vol((x0, y - .1, z - w), (x1, y + .02, z + w), b, light=.2); v.box((x0, y - .1, z - w), (x1, y, z + w), mat)
    if centre:
        for x in np.arange(x0 + 1, x1, 4.0): v.box((x, y - b, z - .05), (x + 2, y, z + .05), 'roadPaint')
    if crossing is not None:
        v.box((crossing - 1.7, y - b, z - w), (crossing + 1.7, y, z + w), mat)
        for k in np.arange(-w + .3, w - .3, .9): v.box((crossing - 1.4, y - b, z + k), (crossing + 1.4, y, z + k + .45), 'roadPaint')
    for q in sides:
        a, c = sorted((z + q * w, z + q * (w + walk))); p = s.vol((x0, y, a), (x1, y + .125, c), b, light=.125); p.fill(slabs); e = z + q * w; k0, k1 = sorted((e, e + q * .15)); p.box((x0, y, k0), (x1, y + .125, k1), kerb)
        if crossing is not None: p.fn((crossing - 1.5, y, k0), (crossing + 1.5, y + .125, k1 + .4 if q > 0 else k1), lambda x, yy, zz: yy > y + .03 + np.clip(np.abs(zz - e) - .1, 0, 1) * .3, None)

class Front:
    """What facade() gives back: face draws on the wall; doors and windows are where they ended up."""
    def __init__(s, **k): s.__dict__.update(k)
def facade(s, at, turn=0, w=6.0, storeys=3, storey=3.0, bays=3, wall='brick', trim='limestone', frame='paintedWhite', ground='door', window=(1.0, 1.6), lit=.4, seed=1, depth=1.2, b=.02, name='paintedNavy', door='paintedGreen', roof='roofSlate', part=''):
    """The front of a building, 1.2 m deep: brick, sills and lintels, sash windows (some lit after dark), a cornice, a pitched edge of roof.
    at: the middle of its foot, on the wall's face; it faces +z before turning. ground: 'door' (a front door and windows), 'shop' (a shopfront with a glass window), or 'plain'."""
    h = storeys * storey + .5; v = s.vol((-w / 2, 0, -depth), (w / 2, h + .45, .3), b, turn=turn, at=at, light=.1, part=part); f = Face(v, 'z', 0, 1); f.box(-w / 2, w / 2, 0, h, -depth, 0, wall); s.shade(*_shade(at, turn, (-w / 2 - .05, -.6, -depth + .03), (w / 2 + .05, h - .1, -depth + .09))); rng = np.random.default_rng(seed); k = w / bays; ww, wh = window; O = Front(vol=v, face=f, doors=[], windows=[], at=lambda *p: spot_at(at, turn, p), turn=turn)
    f.box(-w / 2, w / 2, 0, .35, 0, .04, trim)
    def sash(x, y, ww, wh, on):
        a, c = x - ww / 2, x + ww / 2; f.box(a, c, y, y + wh, -.14, 0, None); f.box(a, c, y, y + wh, -.16, -.14, ('litWindow' if rng.random() < .75 else 'litWindowCool') if on else 'enamelBlack'); f.frame(a, c, y, y + wh, .06, -.14, -.06, frame); f.box(a, c, y + wh / 2 - .03, y + wh / 2 + .03, -.14, -.08, frame); f.box(x - .015, x + .015, y, y + wh, -.14, -.1, frame); f.box(a - .1, c + .1, y - .1, y, -.1, .08, trim); f.box(a - .08, c + .08, y + wh, y + wh + .2, -.02, .03, trim)
        if on and rng.random() < .8: d = ww * rng.uniform(.12, .26); f.box(a + .06, a + .06 + d, y + .06, y + wh - .06, -.15, -.14, 'linen'); f.box(c - .06 - d, c - .06, y + .06, y + wh - .06, -.15, -.14, 'linen')
        O.windows.append((x, y, on))
    for n in range(1, storeys):
        for i in range(bays): sash(-w / 2 + (i + .5) * k, n * storey + .85, ww, wh * (1 if n < storeys - 1 else .85), rng.random() < lit)
        f.box(-w / 2, w / 2, n * storey + .32, n * storey + .4, 0, .04, trim)
    if ground == 'door':
        for i in range(bays):
            x = -w / 2 + (i + .5) * k
            if i: sash(x, 1.0, ww, wh, rng.random() < lit); continue
            f.box(x - .52, x + .52, .3, 2.75, -.2, .05, None); f.box(x - .52, x + .52, .3, 2.4, -.2, -.14, door); f.box(x - .52, x + .52, 2.45, 2.72, -.2, -.18, 'litWindow' if rng.random() < max(lit, .5) else 'enamelBlack'); f.box(x - .52, x + .52, 2.4, 2.46, -.2, -.1, frame); f.portal(x - .52, x + .52, .3, 2.75, .14, -.04, .08, trim); f.box(x - .72, x + .72, 2.89, 2.97, -.04, .2, trim)
            for a, c in ((.45, 1.1), (1.2, 2.3)): [(f.box(x + q * .23 - .17, x + q * .23 + .17, a, c, -.16, -.14, None), f.box(x + q * .23 - .13, x + q * .23 + .13, a + .04, c - .04, -.16, -.14, door)) for q in (-1, 1)]
            f.box(x + .38, x + .42, 1.25, 1.29, -.14, -.1, 'brass'); f.box(x - .1, x + .1, 1.1, 1.14, -.14, -.12, 'brass'); f.box(x - .75, x + .75, 0, .3, -.2, .3, trim); f.box(x - .75, x + .75, .16, .3, .16, .3, None); O.doors.append((x, .3))
    elif ground == 'shop':
        f.box(-w / 2 + .1, w / 2 - .1, 0, storey, 0, .1, name); f.box(-w / 2 + .3, w / 2 - .3, .1, storey - .62, -1.1, .1, None); gx = w / 2 - 1.55; f.box(-w / 2 + .3, gx - .1, 0, .55, -.3, .08, name); f.box(-w / 2 + .3, gx - .1, .1, storey - .62, -1.14, -1.1, 'plasterWarm'); f.box(-w / 2 + .3, gx - .1, .5, .55, -1.1, -.04, 'oakAcross'); _goods(f, rng, -w / 2 + .35, gx - .15, storey); f.box(-w / 2 + .3, w / 2 - .3, storey - .66, storey - .62, -1.1, .1, name)
        n = max(1, round((gx + w / 2 - .4) / 1.1)); g = (gx - .1 + w / 2 - .3) / n; [f.box(-w / 2 + .3 + i * g - .025, -w / 2 + .3 + i * g + .025, .55, storey - .62, -.04, .06, name) for i in range(n + 1)]; f.box(-w / 2 + .3, gx - .1, storey - 1.05, storey - 1.0, -.02, .05, name)
        f.box(gx, w / 2 - .4, .05, storey - .7, -.3, -.24, name); f.box(gx + .14, w / 2 - .54, .9, storey - .85, -.3, -.24, 'litWindow'); f.box(gx + .05, gx + .08, 1.0, 1.35, -.24, -.18, 'brass'); f.box(gx - .1, gx, 0, storey - .62, -1.1, .06, name); f.box(gx - .1, w / 2 - .3, 0, .05, -.3, .12, 'granite')
        f.box(-w / 2 + .05, w / 2 - .05, storey - .5, storey - .06, .1, .14, name); f.box(-w / 2, w / 2, storey - .06, storey + .02, 0, .22, trim); f.box(-w / 2 + .32, gx - .12, storey - .7, storey - .68, -.34, -.26, 'strip')
        O.doors.append(((gx + w / 2 - .4) / 2, .05)); O.shop = (-w / 2 + .3, gx - .1, .55, storey - 1.05); c = spot_at(at, turn, ((gx - w / 2 + .2) / 2, storey - .74, -.3)); s.lamp('shops', 'area', c, way(turn, (0, -1, -.35)), (max(.5, gx + w / 2 - .6), .1), 3600, 3000); s.glazing((gx - .4 + w / 2), storey - 1.2, spot_at(at, turn, ((gx - .1 - w / 2 + .3) / 2, (.55 + storey - .62) / 2, .0)), turn)
    else:
        for i in range(bays): sash(-w / 2 + (i + .5) * k, 1.0, ww, wh, rng.random() < lit)
    f.box(-w / 2, w / 2, h - .3, h - .2, 0, .1, trim); f.box(-w / 2, w / 2, h - .2, h - .1, 0, .18, trim); f.box(-w / 2, w / 2, h - .1, h, -.1, .26, trim)
    if roof: v.fn((-w / 2, h, -depth), (w / 2, h + .45, .26), lambda x, y, z: y - h < (.26 - z) * .62, roof)
    return O
def _shade(at, turn, lo, hi):
    c = [spot_at(at, turn, (x, y, z)) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]; return np.min(c, 0), np.max(c, 0)
def _goods(f, rng, a0, a1, storey):
    """Something in the shop window: jars and boxes on the ledge and on two shelves behind it."""
    M = ['enamelRed', 'canvas', 'paintedNavy', 'cardboard', 'paintedGreen', 'enamelCream', 'cognacLeather', 'plasterClay', 'brass']
    for y, d0, d1, most in ((.55, -.62, -.2, .34), (1.1, -1.1, -.82, .3), (1.6, -1.1, -.82, .3)):
        if y > .6: f.box(a0, a1, y - .04, y, d0, d1, 'oakAcross')
        a = a0 + .06
        while a < a1 - .3:
            w = rng.uniform(.1, .26); h = rng.uniform(.12, most); m = M[rng.integers(len(M))]; q = d1 - .04 - rng.uniform(0, .12)
            if rng.random() < .82: f.box(a, a + w, y, y + h, q - .2, q, m); f.box(a, a + w, y + h * .35, y + h * .62, q - .02, q, 'label')
            a += w + rng.uniform(.03, .16)
def awning(s, front, x0, x1, y=2.6, out=1.1, drop=.45, mat='stripes', turn=None):
    """A shop's cloth awning. front: what facade() gave back."""
    w = x1 - x0; v = s.vol((-w / 2, -drop - .22, 0), (w / 2, .04, out + .04), .02, turn=front.turn, at=front.at((x0 + x1) / 2, y, .12), bottom=True, light=.06); sl = lambda z: -drop * z / out; v.fn((-w / 2, -drop - .04, 0), (w / 2, .04, out), lambda x, yy, z: np.abs(yy - sl(z)) < .022, mat); v.fn((-w / 2, -drop - .22, out - .02), (w / 2, -drop + .02, out + .02), lambda x, yy, z: yy > -drop - .12 - .05 * np.abs(np.sin(x * np.pi / .2)), mat)
    s.smooth('smoothBlack', join([rod(front.at(x, y - .75, .1), front.at(x, y - drop, out + .08), .009, seg=8) for x in (x0 + .06, x1 - .06)]))
def hanging_sign(s, front, x, y=2.9, w=.7, h=.5, board='paintedGreen', edge='brass'):
    """A board on an iron bracket, at right angles to the wall. Returns its middle and the way its face turns, for lettering of your own."""
    c = front.at(x, y - h / 2 - .08, .2 + w / 2); t = front.turn + 90; v = s.vol((-w / 2, -h / 2, -.02), (w / 2, h / 2, .02), .01, turn=t, at=c, bottom=True, light=.05); v.fill(edge); v.box((-w / 2 + .02, -h / 2 + .02, -.02), (w / 2 - .02, h / 2 - .02, .02), board); s.smooth('smoothBlack', join([rod(front.at(x, y, .0), front.at(x, y, .3 + w), .012, seg=10), rod(front.at(x, y - .3, .02), front.at(x, y, .3), .008, seg=8)] + [rod(front.at(x, y, .2 + w * k), front.at(x, y - .09, .2 + w * k), .005, seg=6) for k in (.15, .85)])); return c, t

def street_lamp(s, at, turn=0, h=4.2, kind='lantern', cd=420, group='lamps', mat='smoothBlack', kelvin_=2500):
    """lantern: an old glass one on a post. arm: a modern one reaching over the road. It lights at dusk, glows in fog, and catches the rain."""
    x, y, z = at; P = lambda *p: spot_at(at, turn, p)
    if kind == 'lantern':
        s.smooth(mat, join([lathe([(0, 0), (.13, 0), (.13, .06), (.1, .1), (.1, .42), (.075, .5), (.05, .56), (.045, .9), (.036, h - .5), (.055, h - .47), (.055, h - .43), (.02, h - .4), (.02, h - .34), (.1, h - .32), (.1, h - .3), (0, h - .3)], 20, 35).move(at), lathe([(.2, h + .12), (.2, h + .15), (.12, h + .24), (.05, h + .29), (.05, h + .32), (.02, h + .36), (0, h + .42)], 8, 20).move(at)] + [rod(P(.095 * np.cos(a), h - .3, .095 * np.sin(a)), P(.17 * np.cos(a), h + .13, .17 * np.sin(a)), .007, seg=6) for a in np.arange(4) * np.pi / 2 + np.pi / 4])); s.smooth('smoothGlow', lathe([(0, h - .22), (.045, h - .2), (.055, h - .06), (.03, h + .02), (0, h + .04)], 16, 80).move(at)); s.smooth('glass', lathe([(.092, h - .3), (.168, h + .12)], 8, 20).move(at)); q = (x, y + h - .08, z)
        s.lamp(group, 'point', q, size=.09, lumens=cd * 12.57, kelvin_=kelvin_)
    else:
        a = np.linspace(0, np.pi / 2, 10); arc = [P(0, h - .5 + .5 * np.sin(k), .5 - .5 * np.cos(k)) for k in a]; e = P(0, h, 1.3); s.smooth(mat, join([lathe([(0, 0), (.09, 0), (.09, .9), (.055, .96), (.04, h - .5), (0, h - .5)], 20, 35).move(at)] + [pipe(arc, .036, 12)] + [rod(arc[-1], P(0, h, .9), .034, seg=12), block((-.11, -.02, 0), (.11, .05, .55)).move(P(0, h, .85), turn)])); s.smooth('smoothGlow', block((-.08, -.026, .06), (.08, -.02, .49)).move(P(0, h, .85), turn)); q = (e[0], e[1] - .1, e[2]); s.lamp(group, 'spot', q, (0, -1, 0), .12, cd * 12.57, kelvin_, angle=150, blend=.6)
    s.beacon(q, cd, kelvin_, group); return q
def park_bench(s, at, turn=0, w=1.5, mat='teak', iron='blackSteel'):
    v = s.vol((-w / 2, 0, -.34), (w / 2, .86, .3), .01, turn=turn, at=at, light=.05); mat = across(mat)
    for i in range(5): v.box((-w / 2, .42, -.2 + i * .092), (w / 2, .45, -.2 + i * .092 + .075), mat)
    for i in range(4): y = .5 + i * .09; z = -.235 - (y - .45) * .18; v.box((-w / 2, y, z - .012), (w / 2, y + .075, z + .012), mat)
    for x in (-w / 2 + .1, w / 2 - .15): v.box((x, 0, .16), (x + .05, .42, .2), iron); v.fn((x, 0, -.34), (x + .05, .86, -.1), lambda a, y, z: np.abs(z + .235 + (y - .45) * np.where(y > .45, .18, .16)) < .022, iron); v.box((x, .39, -.22), (x + .05, .42, .26), iron); v.box((x, .62, -.2), (x + .05, .645, .24), iron); v.box((x, .42, .2), (x + .05, .645, .235), iron)
    return v
def fence(s, a, b, h=1.0, kind='picket', mat='paintedWhite', y=0.0):
    """picket, or rails (iron railings), from a to b, both (x, z)."""
    a, b = np.array(a, float), np.array(b, float); d = b - a; l = float(np.hypot(*d)); turn = float(np.degrees(np.arctan2(-d[1], d[0]))); c = (a + b) / 2; at = (c[0], y, c[1])
    if kind == 'picket':
        v = s.vol((-l / 2, 0, -.05), (l / 2, h + .06, .05), .01, turn=turn, at=at, light=.06); n = int(l / .12)
        for r in (.25, h - .22): v.box((-l / 2, r, -.03), (l / 2, r + .07, -.01), across(mat))
        for i in range(n): x = -l / 2 + (i + .5) * l / n; v.fn((x - .04, .05, -.01), (x + .04, h, .01), lambda p, q, z: q < h - np.abs(p - x) * 1.1, mat)
        for x in np.linspace(-l / 2 + .05, l / 2 - .05, max(2, int(l / 1.8) + 1)): v.box((x - .04, 0, -.05), (x + .04, h + .03, -.01 + .02), mat)
        return v
    P = lambda *p: spot_at(at, turn, p); n = max(2, int(l / .115)); k = [rod(P(-l / 2, r, 0), P(l / 2, r, 0), .013, seg=8) for r in (.12, h - .14)]
    for i in range(n + 1): x = -l / 2 + i * l / n; k += [rod(P(x, .02, 0), P(x, h - .03, 0), .0085, seg=7), rod(P(x, h - .03, 0), P(x, h + .07, 0), .017, .001, seg=8)]
    s.smooth('smoothBlack' if mat == 'paintedWhite' else mat, join(k))
def bin_(s, at, mat='enamelGreen', h=.9, r=.24): v = s.vol((-r - .02, 0, -r - .02), (r + .02, h + .05, r + .02), .01, at=at, soft=.03); v.cyl((0, 0), r, .04, h, mat); v.cyl((0, 0), r - .03, 0, .04, 'dark'); v.cyl((0, 0), r - .035, .1, h, None); v.cyl((0, 0), r - .035, .1, h - .16, 'dark'); v.tube((0, 0), r, .04, h - .03, h + .02, 'brass'); v.tube((0, 0), r, .035, .3, .33, 'brass'); return v
def post_box(s, at, turn=0, mat='enamelRed', h=1.5, r=.23): v = s.vol((-r - .05, 0, -r - .05), (r + .05, h + .1, r + .05), .01, turn=turn, at=at, soft=.03); v.cyl((0, 0), r + .02, 0, .14, 'enamelBlack'); v.cyl((0, 0), r, .14, h - .1, mat); v.cyl((0, 0), r + .04, h - .12, h - .04, mat); v.fn((-r - .05, h - .04, -r - .05), (r + .05, h + .1, r + .05), lambda x, y, z: np.hypot(x, z) < (r + .03) * np.sqrt(np.clip(1 - ((y - h + .04) / .12) ** 2, 0, 1)), mat); v.box((-.12, h - .3, r - .07), (.12, h - .26, r + .05), None); v.box((-.12, h - .3, r - .09), (.12, h - .26, r - .07), 'dark'); v.box((-.1, h - .62, r - .06), (.1, h - .38, r + .01), 'label'); return v
def bollard(s, at, h=.95, mat='smoothBlack'): s.smooth(mat, lathe([(0, 0), (.085, 0), (.085, .05), (.065, .08), (.06, h - .2), (.075, h - .17), (.075, h - .13), (.055, h - .1), (.06, h - .05), (.035, h - .01), (0, h)], 24, 35).move(at))
def hydrant(s, at, turn=0, mat='enamelRed'): v = s.vol((-.2, 0, -.2), (.2, .78, .2), .01, turn=turn, at=at, soft=.03); v.cyl((0, 0), .15, 0, .05, mat); v.cyl((0, 0), .1, .05, .56, mat); v.cyl((0, 0), .13, .5, .55, mat); v.ball((0, .56, 0), (.11, .13, .11), mat); v.cyl((0, 0), .025, .66, .75, mat); v.fn((-.2, .3, -.2), (.2, .5, .2), lambda x, y, z: ((y - .4) ** 2 + z ** 2 < .05 ** 2) & (np.abs(x) < .17), mat); v.fn((-.2, .3, -.2), (.2, .5, .2), lambda x, y, z: ((y - .4) ** 2 + z ** 2 < .062 ** 2) & (np.abs(x) > .15) & (np.abs(x) < .19), mat); v.fn((-.1, .28, 0), (.1, .5, .2), lambda x, y, z: (x ** 2 + (y - .38) ** 2 < .065 ** 2) & (z < .17), mat); return v
def planter(s, at, turn=0, w=.9, h=.42, d=.4, mat='limestone', plant='hedge', seed=1): v = s.vol((-w / 2, 0, -d / 2), (w / 2, h, d / 2), .01, turn=turn, at=at, light=.06); v.box((-w / 2, 0, -d / 2), (w / 2, h, d / 2), mat); v.box((-w / 2 + .04, h - .04, -d / 2 + .04), (w / 2 - .04, h, d / 2 - .04), 'earth'); n = noise3(seed); u = s.vol((-w / 2, h - .06, -d / 2 - .06), (w / 2, h + .4, d / 2 + .06), .02, turn=turn, at=at, light=.06, soft=.08); u.fn((-w / 2, h - .05, -d / 2 - .06), (w / 2, h + .4, d / 2 + .06), lambda x, y, z: ((x / (w / 2 - .02)) ** 4 + ((y - h - .1) / .24) ** 2 + (z / (d / 2 + .02)) ** 2) ** .5 + (n(x * 11, y * 11, z * 11) - .5) * .8 < np.where((y > h + .01) | ((np.abs(x) < w / 2 - .06) & (np.abs(z) < d / 2 - .06)), .95, -9), plant) if plant else None; return v
def rock(s, at, size=.6, seed=1, mat='rock', b=.025, squash=.65):
    rng = np.random.default_rng(seed); r = size / 2; N = rng.normal(size=(13, 3)); N /= np.linalg.norm(N, axis=1, keepdims=True); D = rng.uniform(.62, .95, 13) * r; w = noise3(seed); v = s.vol((-r - .05, -.05, -r - .05), (r + .05, size * squash + .05, r + .05), b, at=at, turn=float(rng.uniform(0, 90)), light=.06, soft=.06)
    def f(x, y, z): q = (y - r * squash * .6) / squash; m = np.full(np.broadcast(x, y, z).shape, -9.); [np.maximum(m, x * n[0] + q * n[1] + z * n[2] - d, out=m) for n, d in zip(N, D)]; return m + (w(x * 7, y * 7, z * 7) - .5) * r * .22 < 0
    v.fn((-r - .05, -.05, -r - .05), (r + .05, size * squash + .05, r + .05), f, mat); return v
def cafe_set(s, at, turn=0, chairs=2, top='whiteMarble', chair='paintedGreen'):
    """A round table and folding chairs. Returns the middle of the table top."""
    from .furniture import round_table, wooden_chair
    t = round_table(s, at, .34, .72, top); [wooden_chair(s, spot_at(at, turn, (.62 * np.sin(a), 0, .62 * np.cos(a))), turn + np.degrees(a) + 180, chair) for a in np.arange(chairs) * 2 * np.pi / chairs + np.pi / 2]; return t
def wall(s, a, b, h=1.1, mat='brick', cap='limestone', y=0.0, thick=.24, bk=.02):
    """A garden wall from a to b, both (x, z), with a stone on top."""
    a, b = np.array(a, float), np.array(b, float); d = b - a; l = float(np.hypot(*d)); v = s.vol((-l / 2, 0, -thick / 2 - .04), (l / 2, h + .08, thick / 2 + .04), bk, turn=float(np.degrees(np.arctan2(-d[1], d[0]))), at=((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), light=.08); v.box((-l / 2, 0, -thick / 2), (l / 2, h, thick / 2), mat); v.box((-l / 2, h, -thick / 2 - .04), (l / 2, h + .08, thick / 2 + .04), cap); return v
def car(s, at, turn=0, paint='enamelGreen', seats='cognacLeather', b=.02, lit=False, part=''):
    """A small rounded saloon of no particular make, parked. It faces +z before turning."""
    v = s.vol((-.86, 0, -2.05), (.86, 1.5, 2.05), b, turn=turn, at=at, light=.08, soft=.07, part=part); A, B = (-.86, 0, -2.05), (.86, 1.5, 2.05)
    side = lambda y: .8 - .1 * np.clip((y - .62) / .3, 0, 1) - .22 * np.clip((y - .88) / .6, 0, 1); low = lambda x, y, z: soft(x, y, z, (0, .56, 0), (.8, .34, 2.0), .2); hood = lambda x, y, z: soft(x, y, z, (0, .74, .1), (.7, .22, 1.88), .16)
    roof = lambda y, g=0: (-1.18 + g + np.clip((y - .85) / .55, 0, 1) * .42, .78 - g - np.clip((y - .85) / .55, 0, 1) * .62)
    def cabin(g): return lambda x, y, z: (np.abs(x) < side(y) - g) & (z > roof(y, g)[0]) & (z < roof(y, g)[1]) & (y < 1.44 - g * .8 - .06 * (x / .6) ** 2) & (y > .7)
    v.fn(A, B, low, paint); v.fn(A, B, hood, paint); v.fn(A, B, cabin(0), paint); v.fn((-.8, .5, -1.0), (.8, 1.44, .62), cabin(.07), None); v.box((-.66, .4, -1.0), (.66, .5, .6), 'dark')
    for z0, z1 in ((-.42, .3), (-.95, -.5)): v.fn((-.86, .93, z0 - .15), (.86, 1.33, z1 + .15), lambda x, y, z: (z > z0 + np.clip((y - .93) / .4, 0, 1) * (.16 if z0 < -.6 else 0)) & (z < z1 - np.clip((y - .93) / .4, 0, 1) * (.2 if z1 > 0 else 0)) & (np.abs(x) > .3), None)
    v.fn((-.56, .95, .1), (.56, 1.34, .9), lambda x, y, z: z > roof(y, .1)[1] - .02, None); v.fn((-.52, .98, -1.4), (.52, 1.32, -.7), lambda x, y, z: z < roof(y, .1)[0] + .02, None)
    for z, w in ((1.22, 0), (-1.22, 0)): v.fn((-.86, 0, z - .42), (.86, .72, z + .42), lambda x, y, zz: (np.hypot(y - .32, zz - z) < .39) & (np.abs(x) > .52), None)
    for q in (-1, 1):
        for z in (.05, -.72): rounded(v, (q * .34 - .24, .48, z - .26), (q * .34 + .24, .66, z + .24), .05, seats); v.fn((q * .34 - .24, .56, z - .42), (q * .34 + .24, 1.08, z - .14), lambda x, y, zz: soft(x, y, zz + (y - .6) * .2, (q * .34, .82, z - .22), (.23, .25, .06), .05), seats)
        v.fn((q * .56 - .1, .6, 1.8), (q * .56 + .1, .82, 2.05), lambda x, y, z: (x - q * .56) ** 2 + (y - .71) ** 2 < .085 ** 2, 'steel'); v.box((q * .7 - .07, .62, -2.05), (q * .7 + .05, .78, -1.94), 'enamelRed')
    v.fn((-.4, .5, 1.88), (.4, .7, 2.05), lambda x, y, z: (np.floor(y / b) % 2 == 0) & (z < 1.98), 'steel'); v.box((-.72, .34, 1.94), (.72, .42, 2.05), 'steel'); v.box((-.72, .34, -2.05), (.72, .42, -1.94), 'steel'); P = lambda *p: spot_at(at, turn, p); T, H = [], []
    for z in (1.22, -1.22):
        for q in (-1, 1): m = lathe([(.17, -.08), (.3, -.08), (.32, -.05), (.32, .05), (.3, .08), (.17, .08)], 36, 50); r = Mesh(np.stack([m.p[:, 1], m.p[:, 0], m.p[:, 2]], 1), np.stack([m.n[:, 1], m.n[:, 0], m.n[:, 2]], 1), m.i); T.append(r.move(P(q * .68, .32, z), turn)); d = lathe([(0, .055), (.05, .06), (.09, .045), (.17, .05), (.175, .06), (.175, -.06), (0, -.06)][::-1], 28, 40); e = Mesh(np.stack([d.p[:, 1] * q, d.p[:, 0], d.p[:, 2]], 1), np.stack([d.n[:, 1] * q, d.n[:, 0], d.n[:, 2]], 1), d.i); H.append(e.move(P(q * .68, .32, z), turn))
    s.smooth('rubberSmooth', join(T), part=part); s.smooth('smoothSteel', join(H + [block((q * .66 - .05, .86, .52), (q * .66 + .13 * (q > 0) + .05, .95, .56)).move(P(0, 0, 0), turn) for q in (-1, 1)]), part=part)
    s.smooth('smoothWhite', join([lathe([(.075, 0), (.05, .015), (0, .02)], 20, 80).move((0, 0, 0), 0, 1, 90).move((q * .56, .71, 2.03)).move(at, turn) for q in (-1, 1)]), part=part)
    cg = lambda y: roof(y, .03); pane = lambda pts: Mesh(np.array(pts, float), np.tile(np.cross(np.subtract(pts[1], pts[0]), np.subtract(pts[2], pts[0])) / np.linalg.norm(np.cross(np.subtract(pts[1], pts[0]), np.subtract(pts[2], pts[0]))), (4, 1)), [(0, 1, 2), (0, 2, 3)]).move(at, turn)
    s.smooth('glass', join([pane([(-.6, .94, cg(.94)[1]), (.6, .94, cg(.94)[1]), (.5, 1.36, cg(1.36)[1]), (-.5, 1.36, cg(1.36)[1])]), pane([(.56, .96, cg(.96)[0]), (-.56, .96, cg(.96)[0]), (-.48, 1.34, cg(1.34)[0]), (.48, 1.34, cg(1.34)[0])])] + [pane([(q * (side(.93) - .04), .92, -1.0), (q * (side(.93) - .04), .92, .42), (q * (side(1.33) - .04), 1.34, .2), (q * (side(1.33) - .04), 1.34, -.85)]) for q in (-1, 1)]), part=part)
    if lit: [s.lamp('lamps', 'spot', P(q * .56, .71, 2.1), way(turn, (0, -.12, 1)), .06, 900 * 12.57, 3200, angle=52, blend=.8) for q in (-1, 1)]
    return v
