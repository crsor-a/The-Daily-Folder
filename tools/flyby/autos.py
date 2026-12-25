"""Flyby: the car that brings the two of them up the mountain. Five kinds of no particular make: a hatchback, an old estate, a boxy four-wheel drive, a pickup and a camper van. All hollow: you can see in, and get in.
Metres, y up. Every one faces +z with its wheels on y 0 and its middle at its own origin; +x is its left, where the driver sits. src/voxel/auto.ts paints it, drives it and opens its doors.
Each kind is a body and three pieces that hinge (`_L`, `_R`, `_boot`), measured from the car's own origin. The wheels, the steering wheel and whatever rides on the roof are shared.

    python tools/flyby/autos.py check | draft | final      then /machines.html?show=car"""
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../voxel')); sys.path.insert(0, HERE)
from kit import *
from curves import rounds
from scipy.ndimage import binary_dilation, distance_transform_edt
s = Scene('autos', kind='prop', out=os.path.join(HERE, '../../public/flyby')); autos = {}; B = .03; PAINT = 'carPaint'
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def pane(P, part, at, mat='glass'):
    """Clear glass through a grid of points, (rows, columns, 3)."""
    P = np.asarray(P, float); n, m, _ = P.shape; N = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); N /= np.linalg.norm(N, axis=2, keepdims=True); I = []
    for i in range(n - 1):
        for j in range(m - 1): q = i * m + j; I += [(q, q + 1, q + m), (q + 1, q + m + 1, q + m)]
    s.smooth(mat, Mesh(P.reshape(-1, 3), N.reshape(-1, 3), I).move(at), part=part)

class Auto:
    """top: the outline from the side, (z, y) from the nose back. belt: where the glass begins. waist: how far the glass stands in from the doors. lean: how much the sides lean in above them. nose, tail: how far the ends draw in, seen from above."""
    def __init__(a, name, i, L, W, top, belt, axles, R, floor, waist=.07, lean=.3, nose=.16, tail=.1, sill=.24, arch=.055):
        a.name, a.L, a.W, a.belt, a.R, a.sill = name, L, W, belt, R, sill; a.at = np.array((i * 7.0, 0, 0)); a.top = max(y for _, y in top); a.lo, a.hi = (-W / 2 - .18, 0, -L / 2 - .15), (W / 2 + .18, a.top + .12, L / 2 + .15)
        Z, Y = np.array(sorted(top)).T; a.y_at = lambda z: np.interp(z, Z, Y); a.v = a.vol(name); q = a.v; z, y, x = np.ogrid[0:q.n[2], 0:q.n[1], 0:q.n[0]]; a.x, a.y, a.z = [(k + .5 + o) * B for k, o in ((x, q.lo[0]), (y, q.lo[1]), (z, q.lo[2]))]
        def half(y, z):
            ends = nose * np.clip((z - (L / 2 - .7)) / .7, 0, 1) ** 2.2 + tail * np.clip((-z - (L / 2 - .55)) / .55, 0, 1) ** 2.2
            return W / 2 - ends - .05 * smooth(sill + .4, sill + .08, y) - .02 * smooth(belt - .3, belt, y) - np.where(y > belt, waist * smooth(belt - .001, belt + .07, y) + lean * np.maximum(0, y - belt - .03) * (.7 + .5 * np.maximum(0, y - belt)), 0)
        a.half = half; x, y, z = a.x, a.y, a.z; a.H = half(y, z); w = np.abs(x) / (W / 2)
        a.S = (np.abs(x) < a.H) & (y > sill + .08 * smooth(L / 2 - .5, L / 2, np.abs(z))) & (y < a.y_at(z) - .07 * np.clip(w, 0, 1) ** 3 - .012 * (x / .7) ** 2) & (np.abs(z) < L / 2 - .07 * w ** 2.5); a.whole = a.S.copy(); a.v.whole = a.whole.transpose(2, 1, 0)
        a.paint(a.S, PAINT); a.paint(a.S & (y < sill + .1), 'carTrim')
        for e in axles:      # wheel arches: a hollow with a dark lip, and a dark wall behind the wheel
            d = np.hypot(y - R, z - e); out = np.abs(x) > W / 2 - .36; a.paint(a.S & (d < R + arch + .04) & out, 'carTrim'); a.paint((d < R + arch) & out, None); a.paint(a.S & (d < R + arch + .03) & (np.abs(x) > W / 2 - .42) & ~out, 'carGap')
        a.arches = np.logical_or.reduce([np.hypot(y - R, z - e) < R + arch + .09 for e in axles]) & (np.abs(x) > W / 2 - .45); a.pieces = {}
        a.k = autos[name] = dict(long=L, wide=W, tall=a.top, axles=list(axles), track=W / 2 - .135, wheel=R, belt=belt, floor=floor, hinges={}, body=[round(float(W / 2), 3)])
    def vol(a, part, at=None): q = s.vol(a.lo, a.hi, B, at=tuple(a.at if at is None else at), part=part, light=.09, soft=.1, bottom=True); return q
    def paint(a, m, mat, v=None): v = v or a.v; v.a[np.broadcast_to(m, v.a.shape)] = v._m(mat)
    def on(a, side, m, mat, deep=1, v=None):
        """Paints the outermost `deep` blocks as seen from the 'front', the 'back' or the 'sides', wherever m says."""
        v = v or a.v; A = v.a > 0; ax = 2 if side == 'sides' else 0
        def first(A): c = np.cumsum(A, ax); return A & (c <= deep)
        if side == 'sides': hit = (first(A) & (a.x < 0)) | (first(A[:, :, ::-1])[:, :, ::-1] & (a.x > 0))
        else: hit = first(A[::-1])[::-1] & (a.z > 0) if side == 'front' else first(A) & (a.z < 0)
        a.paint(hit & m, mat, v); return a
    def cabin(a, z0, z1, lining='taupeLeather', thick=.07):
        """Hollows it out from z0 to z1 and lines it. The skin stays two blocks thick."""
        deep = distance_transform_edt(np.pad(a.whole, 1))[1:-1, 1:-1, 1:-1] * B; f = a.k['floor']; hole = (deep > thick) & (a.y > f) & (a.z > z0) & (a.z < z1) & ~a.arches; a.hole = hole; a.paint(hole, None)
        near = binary_dilation(hole, iterations=1) & (a.v.a > 0) & (deep > B * 1.01); a.paint(near, lining); a.paint(near & (a.y < f), 'carTrim'); return a
    def quad(a, q, pad=0.0):
        """Inside four (z, y) corners, seen from the side."""
        q = np.array(q, float); c = q.mean(0); ok = np.ones(np.broadcast(a.y, a.z).shape, bool); area = np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]); sg = np.sign(area)
        for (z0, y0), (z1, y1) in zip(q, np.roll(q, -1, 0)): ok = ok & (sg * ((z1 - z0) * (a.y - y0) - (y1 - y0) * (a.z - z0)) / np.hypot(z1 - z0, y1 - y0) >= -pad)
        return ok
    def window(a, q, part='', sides=(1, -1)):
        """A side window: a hole with clear glass in it. Corners go round from the front bottom: front bottom, front top, back top, back bottom."""
        for g in sides:
            name = part + ('L' if g > 0 else 'R') if part else a.name; v = a.pieces.get(name, a.v) if part else a.v; a.paint(a.quad(q) & (a.x * g > a.H - .2), None, v)
            (fb, ft, bt, bb) = np.array(q, float); P = []
            for t in np.linspace(-.02, 1.02, 4):
                row = []
                for u in np.linspace(-.02, 1.02, 3): z, y = (fb + (ft - fb) * t) * (1 - u) + (bb + (bt - bb) * t) * u; row.append((g * (float(a.half(y, z)) - .04), y, z))
                P.append(row)
            pane(P, a.name + ('_' + name if part else ''), v.at)
        return a
    def screen(a, p, q, v=None, part=None, edge=.085):
        """The windscreen or the back window, from its bottom p to its top q, as (z, y)."""
        v = v or a.v; p, q = np.array(p, float), np.array(q, float); d = (q - p) / np.hypot(*(q - p)); n = np.array((-d[1], d[0])); n = n if n[0] * np.sign(p[0] - q[0] or p[0]) > 0 or n[1] > 0 else -n
        along = (a.z - p[0]) * d[0] + (a.y - p[1]) * d[1]; off = (a.z - p[0]) * n[0] + (a.y - p[1]) * n[1]; a.paint((along > .03) & (along < np.hypot(*(q - p)) - .03) & (np.abs(off) < .13) & (np.abs(a.x) < a.H - edge), None, v); P = []
        for t in np.linspace(-.02, 1.02, 5): z, y = p + (q - p) * t; w = float(a.half(y, z)) - edge + .03; P.append([(w * u, y - n[1] * (.03 + .03 * abs(u) ** 3), z - n[0] * (.03 + .03 * abs(u) ** 3)) for u in np.linspace(-1, 1, 7)])
        pane(P, part or a.name, v.at); return a
    def piece(a, name, m, hinge, axis, swing, off, line=True):
        """Takes the blocks that m says out of the body and hangs them on a hinge of their own. swing: how far it opens, in degrees."""
        v = a.pieces[name] = a.vol(f'{a.name}_{name}', a.at + off); m = np.broadcast_to(m, a.v.a.shape) & (a.v.a > 0); v.a[m] = a.v.a[m]; a.v.a[m] = 0
        if line: near = binary_dilation(m, iterations=1) & (a.v.a == a.v._m(PAINT)); a.paint(near, 'carGap')
        v.whole = a.whole.transpose(2, 1, 0); a.k['hinges'][name] = dict(at=[round(float(q), 3) for q in hinge], axis=list(axis), swing=swing); return v
    def doors(a, z1, z0, q, y0=None, waist=.055):
        """Both front doors, from z1 at the hinge back to z0, with the window q in them."""
        y0 = y0 or a.sill + .1; m = (np.abs(a.x) > a.H - .1) & (((a.y > y0) & (a.y < a.belt + .03) & (a.z > z0) & (a.z < z1)) | ((a.y >= a.belt) & a.quad(q, waist) & (a.z > z0))) & ~a.arches; x = float(a.half(a.belt - .1, z1)) - .02
        for n, g in (('L', 1), ('R', -1)): a.piece(n, m & (a.x * g > 0), (g * x, 0, z1 - .015), (0, 1, 0), -64 * g, np.array((0, 0, 7.0)))
        for n, g in (('L', 1), ('R', -1)):
            v = a.pieces[n]; a.paint(a.quad(q) & (a.x * g > 0), None, v); fb, ft, bt, bb = np.array(q, float); P = []
            for t in np.linspace(-.03, 1.03, 4):
                P.append([(g * (float(a.half(y, z)) - .04), y, z) for z, y in [((fb + (ft - fb) * t) * (1 - u) + (bb + (bt - bb) * t) * u) for u in np.linspace(-.03, 1.03, 3)]])
            pane(P, f'{a.name}_{n}', v.at); bx = lambda x0, x1, y0, y1, z0, z1, mat: v.box((min(g * x0, g * x1), y0, z0), (max(g * x0, g * x1), y1, z1), mat)
            h = float(a.half(a.belt - .1, z0 + .15)); bx(h - .01, h + .035, a.belt - .12, a.belt - .06, z0 + .06, z0 + .24, 'steel'); bx(h - .16, h - .09, a.belt - .26, a.belt - .2, z0 + .1, z0 + .5, 'carTrim')      # a handle outside, an armrest inside
            h = float(a.half(a.belt - .04, z1 - .12)); bx(h - .03, h + .13, a.belt + .01, a.belt + .15, z1 - .2, z1 - .12, 'carTrim'); bx(h + .0, h + .12, a.belt + .03, a.belt + .13, z1 - .2, z1 - .185, 'steel')
        a.k['door'] = [round(z1, 3), round(z0, 3)]; return a
    def seats(a, x, y, z, mat='cognacLeather', bench=None, back=.62):
        """The two front seats: y is the top of the cushion, z where hips go. bench: the same for a back seat, (y, z)."""
        f = a.k['floor']; v = a.v; a.k['seat'] = [x, y, z]
        for g in (1, -1):
            c = g * x; rounded(v, (c - .25, y - .15, z - .2), (c + .25, y, z + .32), .05, mat); v.box((c - .2, f, z - .16), (c + .2, y - .12, z + .24), 'carTrim')
            v.fn((c - .26, y - .1, z - .48), (c + .26, y + back + .2, z), lambda X, Y, Z: (np.abs(Z - (z - .2 - (Y - y) * .2)) < .065) & (np.abs(X - c) < np.where(Y > y + back - .02, .12, .24 - .03 * smooth(y + .3, y + back, Y))) & ((Y < y + back - .04) | (Y > y + back)) , mat)
        if bench: by, bz = bench; w = float(a.half(by + .2, bz)) - .1; rounded(v, (-w, f, bz - .2), (w, by, bz + .3), .05, mat); v.fn((-w, by - .06, bz - .45), (w, by + .5, bz), lambda X, Y, Z: np.abs(Z - (bz - .2 - (Y - by) * .2)) < .065, mat)
        return a
    def dash(a, z, top, deep=.34, mat='plasticBlack', helm=None):
        """The dashboard, its near edge at z, and where the steering wheel stands."""
        w = lambda y, z: a.half(y, z) - .07; m = (np.abs(a.x) < w(a.y, a.z)) & (a.z > z + .1 * smooth(top - .05, top - .3, a.y)) & (a.z < z + deep) & (a.y > top - .3) & (a.y < top) & a.whole; a.paint(m, mat); x = a.k['seat'][0]
        a.v.fn((x - .2, top - .13, z - .03), (x + .2, top - .03, z + .06), lambda X, Y, Z: (np.abs(np.abs(X - x) - .08) < .055), 'plasticWhite'); a.v.box((-.12, top - .2, z - .01), (.12, top - .07, z + .05), 'steel'); a.v.box((-x - .18, top - .2, z - .01), (-x + .18, top - .09, z + .05), 'carTrim')
        a.k['helm'] = list(helm or (x, top - .04, z - .13)); hx, hy, hz = a.k['helm']; a.v.fn((hx - .05, hy - .2, hz), (hx + .05, hy + .05, z + .1), lambda X, Y, Z: np.abs(Y - (hy - (Z - hz) * .4)) < .035, 'plasticBlack'); return a
    def bumpers(a, y=(.42, .54), mat='steel', out=.07, front=True, back=True):
        for g, use in ((1, front), (-1, back)):
            if use: a.v.fn((a.lo[0], y[0], a.lo[2]), (a.hi[0], y[1], a.hi[2]), lambda X, Y, Z: (Z * g > a.L / 2 - .09 * np.abs(X / (a.W / 2)) ** 2.5 - .05) & (Z * g < a.L / 2 - .09 * np.abs(X / (a.W / 2)) ** 2.5 + out) & (np.abs(X) < a.W / 2 - .04), mat)
        return a
    def lamps(a, head, r, tail, size, v=None):
        """head: (x, y) of a round lamp of radius r, or r = (half wide, half tall). tail: the same, always oblong."""
        front = lambda x, y: float(np.max(np.where(a.whole[:, int(y / B) - a.v.lo[1], int(np.floor(x / B)) - a.v.lo[0]], a.z[:, 0, 0], -9))) + B / 2
        if np.isscalar(r):      # round ones are smooth: a bright ring with a domed lens in it
            z0 = max(front(head[0] + d * r * .7, head[1]) for d in (-1, 0, 1)) - .012; F = lambda m: Mesh(np.stack([m.p[:, 0], -m.p[:, 2], m.p[:, 1]], 1), np.stack([m.n[:, 0], -m.n[:, 2], m.n[:, 1]], 1), m.i)
            for g in (1, -1): at = a.v.at + (g * head[0], head[1], z0); s.smooth('smoothSteel', F(lathe([(r + .022, -.09), (r + .026, .0), (r + .012, .022), (r - .004, .012), (r - .006, -.02)], 20, 60)).move(at), part=a.name); s.smooth('headLamp', F(lathe([(r - .004, -.004), (r * .8, .012), (r * .45, .024), (0, .03)], 20, 80)).move(at), part=a.name)
        else: q = np.maximum(np.abs(np.abs(a.x) - head[0]) - r[0], np.abs(a.y - head[1]) - r[1]); a.on('front', q < .03, 'carGap', 2); a.on('front', q < .001, 'headLamp', 2)
        t = np.maximum(np.abs(np.abs(a.x) - tail[0]) - size[0], np.abs(a.y - tail[1]) - size[1]); a.on('back', t < .001, 'tailLamp', 2); zf = lambda x, y, g: g * (a.L / 2 - .07 * (x / (a.W / 2)) ** 2.5); a.k.update(head=[head[0], head[1], round(zf(*head, 1), 3)], tail=[tail[0], tail[1], round(zf(*tail, -1), 3)]); return a
    def grille(a, w, y0, y1, bars=.06, mat='steel', up=False):
        m = (np.abs(a.x) < w) & (a.y > y0) & (a.y < y1); a.on('front', m, 'carGap', 2); c = np.mod((a.x if up else a.y - y0) + 9 * bars, bars) < B * 1.01; a.on('front', m & c, mat, 1); return a
    def plates(a, y=.6, back=None):
        a.on('front', (np.abs(a.x) < .24) & (np.abs(a.y - y) < .055), 'plasticWhite', 1); a.on('back', (np.abs(a.x) < .24) & (np.abs(a.y - (back or y)) < .055), 'plasticWhite', 1); return a
    def roof(a, z, y=None): a.k['roof'] = [round(float(y or a.y_at(z)), 3), z]; return a

# ——— the hatchback: small, round and older than it looks ———
a = Auto('hatch', 0, 3.72, 1.62, [(1.86, .56), (1.80, .72), (1.55, .84), (.98, .92), (.92, .94), (.30, 1.36), (-.05, 1.43), (-1.05, 1.41), (-1.36, 1.34), (-1.70, .96), (-1.82, .88), (-1.86, .7)], .92, (1.18, -1.14), .30, .26, lean=.36, nose=.2, tail=.14, sill=.2)
a.grille(.40, .60, .69, .06); a.lamps((.60, .69), .10, (.64, .80), (.09, .07)); a.on('sides', np.abs(a.y - .56) < .03, 'carGap', 1); a.cabin(-1.72, 1.02); a.window([(-.44, .95), (-.44, 1.33), (-1.02, 1.31), (-1.30, .95)])
a.screen((.90, .95), (.30, 1.36)); m = (a.z < -1.33) & (a.y > .62) & (a.y < 1.345) & (np.abs(a.x) < np.minimum(a.H - .07, .54)); v = a.piece('boot', m, (0, 1.35, -1.36), (1, 0, 0), 74, np.array((0, 0, -7.0))); a.screen((-1.69, .98), (-1.38, 1.32), v, 'hatch_boot', .15)
a.doors(.80, -.40, [(.74, .945), (.22, 1.30), (-.34, 1.335), (-.34, .945)]); a.seats(.36, .47, -.14, 'blueWool', bench=(.50, -.86), back=.56); a.dash(.50, .90); a.bumpers((.38, .48), 'carTrim'); a.plates(.54, .56); a.roof(-.45)

# ——— the old estate: long, low, with wooden sides somebody has kept varnished ———
a = Auto('estate', 1, 4.72, 1.78, [(2.36, .60), (2.32, .80), (2.0, .88), (1.12, .95), (1.06, .97), (.46, 1.40), (.10, 1.47), (-1.75, 1.46), (-1.98, 1.41), (-2.24, .98), (-2.34, .92), (-2.36, .7)], .95, (1.42, -1.38), .325, .28, lean=.24, nose=.1, tail=.08, sill=.22)
a.grille(.42, .58, .78, .06, up=True); a.lamps((.64, .69), .095, (.74, .80), (.05, .12)); a.on('sides', (a.y > .42) & (a.y < .86) & (np.abs(a.z - .05) < 1.98), 'oak', 1); a.on('sides', ((np.abs(a.y - .85) < .025) | (np.abs(a.y - .44) < .025)) & (np.abs(a.z - .05) < 1.98), 'walnut', 1)
a.cabin(-2.12, 1.2, 'cognacLeather'); a.window([(-.46, .98), (-.46, 1.38), (-1.10, 1.385), (-1.10, .98)]); a.window([(-1.18, .98), (-1.18, 1.385), (-1.78, 1.38), (-1.98, .98)]); a.screen((1.04, .98), (.46, 1.40))
m = (a.z < -1.93) & (a.y > .60) & (a.y < 1.42) & (np.abs(a.x) < np.minimum(a.H - .07, .68)); v = a.piece('boot', m, (0, 1.42, -1.96), (1, 0, 0), 80, np.array((0, 0, -7.0))); a.screen((-2.23, 1.0), (-2.00, 1.38), v, 'estate_boot', .1); a.on('back', (np.abs(a.x) < .62) & (a.y > .66) & (a.y < .9), 'oak', 1, v)
a.doors(.96, -.36, [(.88, .975), (.38, 1.34), (-.30, 1.38), (-.30, .975)]); a.on('sides', (np.abs(a.z + 1.14) < .016) & (a.y > .36) & (a.y < .95), 'carGap', 1); a.seats(.39, .50, -.04, 'cognacLeather', bench=(.52, -.86)); a.dash(.66, .93, mat='walnut'); a.bumpers((.38, .50)); a.plates(.55, .62); a.roof(-.75)
a.v.box((-.55, .50, -1.95), (-.12, .74, -1.55), 'canvas'); a.v.box((.05, .5, -1.9), (.5, .7, -1.5), 'plasticWhite'); a.v.box((.05, .7, -1.9), (.5, .75, -1.5), 'plasticBlack')

# ——— the boxy four-wheel drive: flat panes, flat panels, and its spare wheel on the back door ———
a = Auto('boxy', 2, 4.1, 1.80, [(2.05, .78), (2.04, 1.06), (1.86, 1.11), (.94, 1.15), (.90, 1.17), (.66, 1.74), (.52, 1.86), (-1.92, 1.88), (-2.02, 1.83), (-2.05, 1.6), (-2.05, .6)], 1.15, (1.32, -1.22), .39, .46, waist=.03, lean=.07, nose=.05, tail=.03, sill=.40, arch=.075)
a.grille(.42, .74, 1.0, .06); a.lamps((.62, .90), .105, (.80, .92), (.04, .10)); a.on('sides', np.abs(a.y - 1.12) < .016, 'carGap', 1); a.cabin(-1.98, .98, 'taupeLeather'); a.window([(-.34, 1.21), (-.34, 1.68), (-1.70, 1.68), (-1.70, 1.21)]); a.screen((.92, 1.20), (.66, 1.74), edge=.1)
a.paint(a.whole & (a.y > 1.79), 'plasticWhite'); m = (a.z < -1.92) & (a.y > .54) & (a.y < 1.78) & (np.abs(a.x) < np.minimum(a.H - .07, .75)); v = a.piece('boot', m, (-.80, 0, -2.03), (0, 1, 0), 78, np.array((0, 0, -7.0))); a.screen((-2.045, 1.26), (-2.045, 1.68), v, 'boxy_boot', .16); a.k['spare'] = [-.08, .95, -2.16]; v.box((-.16, .84, -2.10), (0, 1.06, -2.0), 'carTrim')
a.doors(.80, -.26, [(.74, 1.21), (.56, 1.66), (-.20, 1.68), (-.20, 1.21)]); a.seats(.40, .80, -.10, 'taupeLeather', bench=(.84, -.98)); a.dash(.56, 1.14); a.bumpers((.50, .63), 'carTrim', .09); a.plates(.68, .70); a.roof(-.70)
for g in (-1, 1): a.v.fn((min(g * .82, g * .98), .36, -.85), (max(g * .82, g * .98), .42, .88), lambda x, y, z: x > -9, 'carTrim')      # running boards

# ——— the pickup: a cab, an open bed, and a tailgate that drops ———
a = Auto('pickup', 3, 5.0, 1.86, [(2.50, .72), (2.46, .98), (2.2, 1.06), (1.24, 1.13), (1.18, 1.15), (.70, 1.62), (.44, 1.72), (-.42, 1.71), (-.60, 1.64), (-.72, 1.16), (-.74, 1.09), (-2.49, 1.09), (-2.5, .7)], 1.13, (1.58, -1.44), .37, .44, waist=.06, lean=.24, nose=.1, tail=.02, sill=.36, arch=.07)
a.grille(.50, .74, .96, .075); a.lamps((.70, .85), (.10, .075), (.83, .88), (.045, .14)); a.on('sides', (np.abs(a.y - .74) < .045), 'plasticWhite', 1); a.cabin(-.66, 1.3, 'taupeLeather'); a.screen((1.16, 1.17), (.70, 1.62)); a.screen((-.705, 1.2), (-.61, 1.60), edge=.14)
bed = (np.abs(a.x) < a.H - .075) & (a.z < -.80) & (a.z > -2.43) & (a.y > .70); a.paint(bed & ~a.arches, None); a.paint(binary_dilation(bed & (a.v.a == 0), iterations=1) & (a.v.a > 0) & (a.y < 1.06) & (np.abs(a.x) < a.H - B), 'carTrim'); a.paint((np.abs(a.x) < a.H + .02) & (a.y > 1.06) & (a.y < 1.12) & (a.v.a > 0) & (a.z < -.76), 'carTrim')
m = (a.z < -2.42) & (a.y > .70) & (np.abs(a.x) < a.H - .13); v = a.piece('boot', m, (0, .70, -2.46), (1, 0, 0), -88, np.array((0, 0, -7.0))); v.box((-.12, .93, -2.55), (.12, .99, -2.48), 'steel')
a.doors(1.06, -.24, [(1.00, 1.17), (.60, 1.58), (-.18, 1.62), (-.18, 1.17)]); a.window([(-.30, 1.17), (-.30, 1.61), (-.50, 1.59), (-.58, 1.17)]); a.seats(.42, .74, .06, 'cognacLeather'); a.v.box((-.17, .6, -.14), (.17, .72, .36), 'cognacLeather'); a.dash(.74, 1.11); a.bumpers((.48, .62)); a.plates(.68, .55); a.k['slung'] = [.95, 1.0, -1.95]      # rod tubes lie across the toolbox and the tailgate
a.v.box((-.72, .73, -1.10), (.72, 1.02, -.84), 'steel'); a.v.box((.1, .73, -1.75), (.55, .98, -1.3), 'plasticWhite'); a.v.box((.1, .98, -1.75), (.55, 1.03, -1.3), 'plasticBlack'); a.v.fn((-.6, .73, -2.2), (-.1, 1.0, -1.4), lambda x, y, z: np.hypot(x + .33, y - .86) < .125, 'canvas')

# ——— the camper van: a tall bright box with a bed in it ———
a = Auto('camper', 4, 4.6, 1.84, [(2.30, .60), (2.27, .92), (2.16, 1.10), (2.06, 1.16), (1.56, 1.84), (1.28, 1.97), (-1.98, 1.99), (-2.2, 1.92), (-2.28, 1.66), (-2.30, 1.0), (-2.30, .5)], 1.16, (1.62, -1.40), .33, .42, waist=.05, lean=.10, nose=.2, tail=.08, sill=.24)
a.paint(a.whole & (a.y > 1.13) & (a.v.a == a.v._m(PAINT)), 'plasticWhite'); a.on('sides', np.abs(a.y - 1.13) < .025, 'steel', 1); a.on('front', np.abs(a.y - 1.03) < .02, 'steel', 1); a.lamps((.62, .80), .115, (.78, .86), (.045, .13)); a.on('front', (np.abs(a.x) < .36) & (a.y > .72) & (a.y < .9) & (np.mod(a.y, .06) < .031), 'carGap', 1)
a.cabin(-2.2, 2.0, 'oak'); a.screen((2.05, 1.20), (1.58, 1.82)); a.window([(1.78, 1.22), (1.42, 1.72), (1.26, 1.74), (1.26, 1.22)]); a.window([(.06, 1.24), (.06, 1.72), (-.86, 1.72), (-.86, 1.24)]); a.window([(-.98, 1.24), (-.98, 1.72), (-1.86, 1.72), (-1.86, 1.24)])
m = (a.z < -2.12) & (a.y > .62) & (a.y < 1.80) & (np.abs(a.x) < np.minimum(a.H - .09, .72)); v = a.piece('boot', m, (0, 1.80, -2.2), (1, 0, 0), 82, np.array((0, 0, -7.0))); a.screen((-2.29, 1.25), (-2.26, 1.72), v, 'camper_boot', .16)
a.doors(1.16, .20, [(1.12, 1.22), (1.12, 1.74), (.26, 1.74), (.26, 1.22)], y0=.36); a.seats(.42, .84, .62, 'rustVelvet'); a.dash(1.36, 1.16, .5, 'plasticWhite'); a.bumpers((.38, .50), 'plasticWhite'); a.plates(.58, .60); a.roof(-.35); a.on('sides', ((np.abs(a.z - .06) < .016) | (np.abs(a.z + .98) < .016)) & (a.y > .36) & (a.y < 1.12) & (a.x < 0), 'carGap', 1)
a.v.box((-.80, .42, -2.05), (.80, .78, -1.0), 'oak'); rounded(a.v, (-.80, .78, -2.08), (.80, .92, -.98), .04, 'blueWool'); rounded(a.v, (-.7, .9, -2.05), (-.05, 1.02, -1.72), .05, 'linen'); rounded(a.v, (.05, .9, -2.05), (.7, 1.02, -1.72), .05, 'linen'); a.v.box((.42, .42, -.92), (.80, 1.14, .12), 'oak'); a.v.box((.42, 1.14, -.92), (.80, 1.18, .12), 'linen')
for g in (-1, 1):
    for z in (-.02, -.80, -1.06, -1.80): a.v.fn((min(g * .7, g * .84), 1.2, z - .06), (max(g * .7, g * .84), 1.76, z + .06), lambda x, y, z: x > -9, 'stripes')      # curtains, tied back

# ——— what they share: two sorts of wheel on their sides along x, faces towards +x; a steering wheel; and what goes on the roof ———
X = lambda m: Mesh(np.stack([m.p[:, 1], m.p[:, 0], m.p[:, 2]], 1), np.stack([m.n[:, 1], m.n[:, 0], m.n[:, 2]], 1), m.i)
def wheel(name, i, h, rough):
    at = (i * 7.0, 1, 16); r = .34; q = lambda mat, m: s.smooth(mat, m.move(at), part=name); s.vol((-.03, -.03, -.03), (.03, .03, .03), B, at=at, part=name).fill('steel')
    q('rubberSmooth', X(lathe([(.21, -h), (r - .03, -h), (r, -h + .035), (r, h - .035), (r - .03, h), (.225, h)], 24, 50)))
    if rough: q('rubberSmooth', join([Mesh((lambda p, c, d: np.stack([p[:, 0], p[:, 1] * c - p[:, 2] * d, p[:, 1] * d + p[:, 2] * c], 1))(block((x0, r - .03, -.026), (x0 + h * .82, r + .012, .026)).p, np.cos(t), np.sin(t)), (lambda p, c, d: np.stack([p[:, 0], p[:, 1] * c - p[:, 2] * d, p[:, 1] * d + p[:, 2] * c], 1))(block((x0, r - .03, -.026), (x0 + h * .82, r + .012, .026)).n, np.cos(t), np.sin(t)), block((0, 0, 0), (1, 1, 1)).i) for k in range(18) for x0, t in [(-h + .01 if k % 2 else h * .18 - .01, k * np.pi / 9)]]))
    q('smoothSteel', X(lathe([(.23, h - .012), (.215, h - .002), (.20, h - .03), (.15, h - .045), (.11, h - .02), (.075, h - .012), (.07, h + .006), (0, h + .014)], 24, 35)))
    for k in range(8 if not rough else 5): t = k * 2 * np.pi / (8 if not rough else 5); q('smoothBlack', X(lathe([(.02, .006), (0, .006)], 8)).move((h - .042, .178 * np.cos(t), .178 * np.sin(t))))
wheel('road', 0, .095, False); wheel('mud', 1, .115, True)
at = (14, 1, 16); t = np.linspace(0, 2 * np.pi, 25); s.smooth('smoothBlack', join([pipe([(.185 * np.cos(k), .185 * np.sin(k), 0) for k in t], .015, 6), pipe([(-.18, .0, 0), (0, -.01, .03), (.18, 0, 0)], .013, 5), pipe([(0, -.18, 0), (0, 0, .03)], .013, 5)]).move(at), part='helm'); s.vol((-.045, -.045, 0), (.045, .045, .06), B, at=at, part='helm').fill('plasticBlack')
def extra(name, i, lo, hi): return s.vol(lo, hi, B, at=(i * 7.0, 0, 26), part=name, light=.09, soft=.06, bottom=True)
v = extra('rack', 0, (-.63, -.06, -.75), (.63, .12, .75)); [v.box((-.6, .03, z - .015), (.6, .06, z + .015), 'steel') for z in (-.66, -.42, -.18, .06, .30, .54, .69)]; [v.box((x - .015, .03, -.72), (x + .015, y, .72), 'steel') for x, y in ((-.585, .06), (.585, .06))]; [v.box((x - .015, .09, -.72), (x + .015, .12, .72), 'steel') for x in (-.585, .585)]; [v.box((x - .03, -.06, z - .03), (x + .03, .12, z + .03), 'carTrim') for x in (-.555, .555) for z in (-.6, 0, .6)]
at = np.array((7.0, 0, 26)); v = extra('tubes', 1, (-.6, .06, -1.05), (-.3, .24, 1.05)); [v.box((-.57, .06, z - .03), (-.33, .09, z + .03), 'carTrim') for z in (-.5, .5)]      # rod tubes: smooth, with brass caps and a strap
Zed = lambda m: Mesh(np.stack([m.p[:, 0], -m.p[:, 2], m.p[:, 1]], 1), np.stack([m.n[:, 0], -m.n[:, 2], m.n[:, 1]], 1), m.i)
for c, m, h in ((-.51, 'smoothBlack', 1.0), (-.39, 'smoothFern', .92)):
    s.smooth(m, Zed(lathe([(.045, k * (h - .06)) for k in (-1, -.8, -.45, 0, .45, .8, 1)], 14)).move(at + (c, .14, 0)), part='tubes')
    for g in (1, -1): s.smooth('smoothBrass', Zed(lathe([(0, -.05), (.053, -.05), (.053, .04), (.045, .05), (0, .05)], 14, 40)).move(at + (c, .14, g * h)), part='tubes')
    for z in (-.5, .5): s.smooth('smoothBlack', Zed(lathe([(.05, -.02), (.05, .02)], 14)).move(at + (c, .14, z)), part='tubes')
v = extra('canoe', 2, (-.45, .06, -2.3), (.45, .54, 2.3)); w = lambda z: .40 * np.maximum(0, 1 - np.abs(z / 2.25) ** 2.6) ** .75; k = lambda x, y, z, d=0: (np.abs(x) < (w(z) - d) * np.sqrt(np.maximum(0, 1 - np.maximum(0, (y - .06 + d) / (.36 + .08 * np.abs(z / 2.25) ** 3)) ** 2.6)))
v.fn((-.45, .06, -2.3), (.45, .54, 2.3), k, 'oak'); v.fn((-.45, .06, -2.3), (.45, .54, 2.3), lambda x, y, z: k(x, y, z, .04), None); v.fn((-.45, .06, -2.3), (.45, .10, 2.3), k, 'walnut', only='oak'); v.fn((-.03, .3, -2.3), (.03, .54, 2.3), lambda x, y, z: x > -9, 'walnut', only='oak'); [v.box((-.42, .06, z - .02), (.42, .09, z + .02), 'walnut') for z in (-.9, .9)]
v = extra('box', 3, (-.45, .06, -.9), (.45, .48, .9)); rounded(v, (-.12, .06, -.84), (.42, .42, .81), .1, 'plasticBlack'); v.box((-.09, .21, -.84), (.42, .24, .81), 'carGap')
v = extra('bags', 4, (-.3, .06, -.75), (.6, .5, .75)); rounded(v, (-.18, .06, -.6), (.48, .30, -.12), .09, 'canvas'); rounded(v, (-.1, .06, -.06), (.5, .24, .3), .08, 'cognacLeather'); v.fn((-.2, .06, .3), (.54, .33, .66), lambda x, y, z: np.hypot(y - .18, z - .48) < .115, 'plaid'); [v.box((x, .06, -.63), (x + .03, .33, -.09), 'cognacLeather') for x in (0, .27)]

rounds(s, [PAINT, 'carGlass', 'plasticWhite'], (3.2, 3.2, 4.2))
s.extra['autos'] = autos
s.finish()
