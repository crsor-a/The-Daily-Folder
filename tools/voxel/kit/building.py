"""Walls, floors, doors, windows, stairs: the building itself."""
import numpy as np
from smooth import *
from .shapes import *

class Room:
    """What room() gives back. n, s, e, w: the walls as Faces to draw on. floor, ceiling: their blocks."""
    def __init__(s, **k): s.__dict__.update(k)

def room(s, lo, hi, floor='oak', wall='plaster', ceiling='plasterWhite', b=.01, thick=.25, deep=.12, light=.05, without='', skirting='paintedWhite', cove=0):
    """An empty room. lo, hi: its inside corners, so lo[1] is the floor. wall: one material, or a dict such as dict(n='brick', e='plasterSage').
    without: sides to leave open, such as 'n'. cove: width of a slot round the ceiling with light hidden in it (add the light with cove_light)."""
    (x0, y0, z0), (x1, y1, z1) = lo, hi; W = wall if isinstance(wall, dict) else {}; mat = lambda k: W.get(k, W.get('rest', 'plaster') if W else wall); R = Room(lo=lo, hi=hi)
    R.floor = v = s.vol((x0 - .1, y0 - .1, z0 - .1), (x1 + .1, y0 + .1, z1 + .1), b, shell=True, light=light); v.box((x0, y0 - .1, z0), (x1, y0, z1), floor)
    R.ceiling = c = s.vol((x0 - .1, y1 - .2, z0 - .1), (x1 + .1, y1 + .3, z1 + .1), .025, shell=True, light=.1, part='ceiling'); c.box((x0, y1, z0), (x1, y1 + .3, z1), ceiling)
    if cove:
        for a, q in (((x0, z0), (x1, z0 + cove)), ((x0, z1 - cove), (x1, z1)), ((x0, z0), (x0 + cove, z1)), ((x1 - cove, z0), (x1, z1))): c.box((a[0], y1, a[1]), (q[0], y1 + .15, q[1]), 0)
    for k, axis, at, side, vlo, vhi, slo, shi in (('n', 'z', z0, 1, (x0, y0, z0 - thick), (x1, y1, z0 + deep), (x0, y0, z0 - thick), (x1, y1, z0)), ('s', 'z', z1, -1, (x0, y0, z1 - deep), (x1, y1, z1 + thick), (x0, y0, z1), (x1, y1, z1 + thick)),
                                                  ('w', 'x', x0, 1, (x0 - thick, y0, z0), (x0 + deep, y1, z1), (x0 - thick, y0, z0), (x0, y1, z1)), ('e', 'x', x1, -1, (x1 - deep, y0, z0), (x1 + thick, y1, z1), (x1, y0, z0), (x1 + thick, y1, z1))):
        if k in without: setattr(R, k, None); continue
        v = s.vol(vlo, vhi, b, shell=True, light=light); v.box(slo, shi, mat(k)); f = Face(v, axis, at, side); f.y0, f.y1 = y0, y1; f.a0, f.a1 = (x0, x1) if axis == 'z' else (z0, z1); f.thick = thick; f.cuts = []; s.walls.append(f); setattr(R, k, f)
        if skirting: f.box(f.a0, f.a1, y0, y0 + .1, 0, .015, skirting); f.box(f.a0, f.a1, y0 + .1, y0 + .11, 0, .01, skirting)
    s.shade((x0 - thick, y1 + .04, z0 - thick), (x1 + thick, y1 + .3, z1 + thick)); s.look(box=[list(lo), list(hi)], eye=[(x0 + x1) / 2, y0 + 1.5, (z0 + z1) / 2], roof=dict(x=[x0 - thick - .3, x1 + thick + .3], z=[z0 - thick - .3, z1 + thick + .3], y=y1 + .6)); s.grid(np.add(lo, .3), np.subtract(hi, .3), np.maximum(np.subtract(np.subtract(hi, lo), .6) / np.maximum(1, np.round(np.subtract(np.subtract(hi, lo), .6) / .8)), .1)); return R

def cove_light(s, R, width=.2, lumens=350, kelvin_=2800, sides='nsew'):
    """The light hidden in the slot that room(cove=...) cut. lumens: per metre and a half or so of wall."""
    (x0, _, z0), (x1, y1, z1) = R.lo, R.hi; q = width / 2
    for k in sides:
        a, sz = {'n': (((x0 + x1) / 2, z0 + q), (x1 - x0, .06)), 's': (((x0 + x1) / 2, z1 - q), (x1 - x0, .06)), 'w': ((x0 + q, (z0 + z1) / 2), (.06, z1 - z0)), 'e': ((x1 - q, (z0 + z1) / 2), (.06, z1 - z0))}[k]; s.lamp('base', 'area', (a[0], y1 + .12, a[1]), (0, -1, 0), sz, lumens * max(sz) / 1.5, kelvin_)

def window(s, f, a, w, h, sill=.85, across=2, up=2, frame='paintedWhite', deep=None, bar=.025, glass=True, day=True):
    """A window in a wall made by room(). a: its middle, along the wall. across, up: how many panes. The glass, the daylight and the light it throws outside are all taken care of."""
    y0 = f.y0 + sill; y1 = y0 + h; a0, a1 = a - w / 2, a + w / 2; deep = f.thick if deep is None else deep; g = -min(.12, deep - .06)
    f.cuts.append((a0, a1, y0, y1)); f.box(a0, a1, y0, y1, -deep, .12, None); f.box(a0 - .05, a1 + .05, y0 - .03, y0, 0, .05, frame); f.box(a0, a1, y0 - .02, y0, -deep, 0, frame); f.portal(a0, a1, y0, y1, .06, 0, .02, frame); f.frame(a0, a1, y0, y1, .045, g - .04, g + .02, frame)
    for i in range(1, across): x = a0 + w * i / across; f.box(x - bar / 2, x + bar / 2, y0, y1, g - .02, g + .01, frame)
    for i in range(1, up): y = y0 + h * i / up; f.box(a0, a1, y - bar / 2, y + bar / 2, g - .02, g + .01, frame)
    c = f.pt(a, (y0 + y1) / 2, g - .005); turn = f.turn
    if glass: s.window(w - .06, h - .06, c, turn, bay=w / across)
    if day: s.daylight(f.pt(a, (y0 + y1) / 2, -deep - .02), f.out(), w, h)
    return c

def doorway(s, f, a, w=.9, h=2.1, frame='paintedWhite', deep=None, trim=.08, beyond='dark'):
    """An opening in a wall. Put a door in it, or leave it. beyond: what is seen through it (None: nothing is put there)."""
    deep = f.thick if deep is None else deep; a0, a1 = a - w / 2, a + w / 2; y0 = f.y0; f.box(a0, a1, y0, y0 + h, -deep, .12, None)
    if beyond: f.box(a0 - .06, a1 + .06, y0, y0 + h + .06, -deep, -deep + .02, beyond)
    else: f.cuts.append((a0, a1, y0, y0 + h))
    f.portal(a0, a1, y0, y0 + h, trim, 0, .02, frame); f.portal(a0 + .02, a1 - .02, y0, y0 + h - .02, .02, -deep + .02, 0, frame)

def door(s, f, a, w=.9, h=2.1, mat='paintedWhite', handle='smoothBrass', panels=(2, 2), part=None, hinge=-1, back=-.06, frame='paintedWhite', make=True):
    """A door in its frame. part: give it a name and the game can swing it (it turns about its hinge). panels: across and up, or None for a flush one. hinge: -1 or 1, which end."""
    if make: doorway(s, f, a, w, h, frame)
    w2, h2, t = w - .05, h - .03, .04; o = f.pt(a + hinge * w2 / 2, f.y0 + .005, back); turn = f.turn; right = 1 if turn in (0, -90) else -1; q = -hinge * right      # which way the door runs from its hinge, in its own space
    lo, hi = sorted((0, q * w2)); v = s.vol((lo, 0, -t / 2 - .01), (hi, h2, t / 2 + .01), .01, turn=turn, at=o, part=part or ''); v.box((lo, 0, -t / 2), (hi, h2, t / 2), mat)
    if panels:
        nx, ny = panels; mw = .1; cw = (w2 - mw * (nx + 1)) / nx; ch = (h2 - mw * (ny + 1) - .08) / ny
        for i in range(nx):
            for j in range(ny):
                x = lo + mw + i * (cw + mw); y = mw + .08 + j * (ch + mw)
                for z0, z1 in ((t / 2 - .01, t / 2), (-t / 2, -t / 2 + .01)): v.box((x, y, z0), (x + cw, y + ch, z1), 0); v.box((x + .03, y + .03, z0), (x + cw - .03, y + ch - .03, z1), mat)
    hx = q * (w2 - .065)
    if handle: s.smooth(handle, join([m for z in (-1, 1) for m in (lathe([(0, 0), (.024, 0), (.024, .006), (.009, .009), (.009, .034), (0, .034)], 20).move((0, 0, 0), tilt=90 * z).move((hx, 1.0, z * t / 2)), rod((hx + q * .005, 1.0, z * (t / 2 + .032)), (hx - q * .11, 1.0, z * (t / 2 + .032)), .0085, seg=14))]).move(o, turn), part=part or '')
    return o

def panelling(f, a0, a1, h=.95, n=None, mat='paintedWhite', deep=.02, keep=()):
    """Panels along the lower part of a wall, with a rail on top. keep: stretches to leave alone, as (a0, a1)."""
    for p, q in _gaps(a0, a1, keep):
        k = n or max(1, round((q - p) / .55)); w = (q - p) / k; f.box(p, q, f.y0, f.y0 + h, 0, deep, mat); f.box(p, q, f.y0 + h, f.y0 + h + .03, 0, deep + .03, mat); f.box(p, q, f.y0, f.y0 + .13, 0, deep + .015, mat)
        for i in range(k): f.box(p + i * w + .07, p + (i + 1) * w - .07, f.y0 + .21, f.y0 + h - .08, deep - .01, deep, None); f.box(p + i * w + .09, p + (i + 1) * w - .09, f.y0 + .23, f.y0 + h - .10, deep - .01, deep, mat)
def tiled(f, a0, a1, h, mat='tileWhite', keep=(), top='tileWhite'):
    """Wall tiles up to a height, with a neat edge."""
    for p, q in _gaps(a0, a1, keep): f.box(p, q, f.y0, f.y0 + h, 0, .01, mat); f.box(p, q, f.y0 + h, f.y0 + h + .02, 0, .02, top)
def cornice(f, mat='plasterWhite', w=.1):
    """The moulding where a wall meets the ceiling, in little steps."""
    for i, (y, d) in enumerate(((1, .02), (.75, .04), (.45, .07), (.2, .1))): f.box(f.a0, f.a1, f.y1 - w * y, f.y1, 0, w * d * 10, mat)
def beams(s, R, n=4, mat='plank', w=.16, h=.2, along='x'):
    """Timber beams under a ceiling."""
    (x0, _, z0), (x1, y1, z1) = R.lo, R.hi
    for i in range(n):
        if along == 'x': c = z0 + (z1 - z0) * (i + .5) / n; v = s.vol((x0, y1 - h, c - w / 2), (x1, y1, c + w / 2), .01, bottom=True, part='ceiling')
        else: c = x0 + (x1 - x0) * (i + .5) / n; v = s.vol((c - w / 2, y1 - h, z0), (c + w / 2, y1, z1), .01, bottom=True, part='ceiling')
        v.fill(across(mat))
def _gaps(a0, a1, keep):
    out = []; a = a0
    for p, q in sorted(keep): out.append((a, p)); a = q
    return [(p, q) for p, q in out + [(a, a1)] if q - p > .05]

def stairs(s, at, turn=0, n=8, w=1.0, rise=.175, going=.26, tread='oak', side='paintedWhite', rail=True):
    """A straight flight going up towards +z before turning. at: the middle of its first edge."""
    v = s.vol((-w / 2, 0, 0), (w / 2, n * rise, n * going), .01, turn=turn, at=at)
    tread = across(tread)
    for i in range(n): v.box((-w / 2, 0, i * going), (w / 2, (i + 1) * rise - .03, n * going), side); v.box((-w / 2, (i + 1) * rise - .03, max(0, i * going - .02)), (w / 2, (i + 1) * rise, n * going), tread)
    if rail:
        P = lambda x, y, z: spot_at(at, turn, (x, y, z)); k = []; posts = []
        for i in range(n): posts.append(rod(P(w / 2 - .05, (i + 1) * rise, (i + .5) * going), P(w / 2 - .05, (i + 1) * rise + .86, (i + .5) * going), .011, seg=8))
        s.smooth('smoothBlack', join(posts)); k.append(rod(P(w / 2 - .05, rise + .86, .5 * going), P(w / 2 - .05, n * rise + .86, (n - .5) * going), .024, seg=16)); s.smooth('smoothOak', join(k))
    return spot_at(at, turn, (0, n * rise, n * going))

def curtains(s, f, a, w, top=2.35, bottom=.02, mat='linen', pole='smoothBrass', drawn=.25, out=.07):
    """A pair of curtains either side of a window. drawn: how much of the window each one covers, up to .5."""
    y0, y1 = f.y0 + bottom, f.y0 + top; W = w * drawn + .12; turn = f.turn
    for q in (-1, 1):
        c = f.pt(a + q * (w / 2 + .08 - W / 2 + .04), y0, out); v = s.vol((-W / 2, 0, -.06), (W / 2, y1 - y0, .06), .01, turn=turn, at=c, soft=.03); k = 2 * np.pi / .11
        v.fn((-W / 2, 0, -.06), (W / 2, y1 - y0, .06), lambda x, y, z: np.abs(z - (.024 + .008 * np.sin(y * 1.1 + q)) * np.sin(x * k + .35 * np.sin(y * 1.7 + q * 2))) < .013, mat)
    if pole: s.smooth(pole, join([rod(f.pt(a - w / 2 - .22, y1 + .02, out), f.pt(a + w / 2 + .22, y1 + .02, out), .012, seg=14)] + [lathe([(0, -.024), (.017, -.017), (.024, 0), (.017, .017), (0, .024)], 16, 80).move(f.pt(a + q * (w / 2 + .23), y1 + .02, out)) for q in (-1, 1)]))

def radiator(s, f, a, w=.9, h=.55, up=.12, mat='smoothWhite'):
    """An old column radiator against a wall."""
    n = int(w / .055); t = f.turn; P = lambda x, y, z: spot_at(f.pt(a, f.y0 + up, .1), t, (x, y, z)); k = []
    for i in range(n):
        x = -w / 2 + (i + .5) * w / n
        for z in (-.035, .035): k.append(bar(P(x, .046, z), P(x, h - .046, z), .016, seg=8, each=.06))
        for y in (.0, h - .045): k.append(block((x - .022, y, -.055), (x + .022, y + .045, .055)).move(P(0, 0, 0), t))
    k += [rod(P(q * (w / 2 - .02), -up, 0), P(q * (w / 2 - .02), .03, 0), .011, seg=8) for q in (-1, 1)]; s.smooth(mat, join(k))
