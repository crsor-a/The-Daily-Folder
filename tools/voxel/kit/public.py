"""What stands about in a public building: queue posts, a security arch and its scanner, an information desk, noticeboards, signs, office doors."""
import numpy as np
from smooth import *
from .shapes import *
from .gothic import lettering, SANS, SERIF

def queue_line(s, points, y=0.0, h=.95, post='smoothBlack', belt='smoothBlack', top='smoothSteel', gaps=()):
    """Posts with a belt between them, standing at these (x, z) points. gaps: belts to leave off, by number."""
    k = []; b = []; c = []
    for x, z in points: k.append(lathe([(0, 0), (.165, 0), (.165, .012), (.03, .03), (.026, .05), (.026, h * .5), (.026, h - .1), (.034, h - .1), (.034, h - .02), (0, h - .02)], 18, 35).move((x, y, z))); c.append(lathe([(.034, h - .02), (.034, h), (0, h)], 18, 35).move((x, y, z)))
    for i, (p, q) in enumerate(zip(points, points[1:])):
        if i in gaps: continue
        p, q = np.array([p[0], p[1]], float), np.array([q[0], q[1]], float); l = np.linalg.norm(q - p); t = np.degrees(np.arctan2(-(q - p)[1], (q - p)[0])); m = (p + q) / 2; n = 6; H = lambda u: h - .06 - .05 * (1 - (2 * u - 1) ** 2)
        for j in range(n):
            u0, u1 = j / n, (j + 1) / n; x0, x1 = (u0 - .5) * l + (.03 if j == 0 else 0), (u1 - .5) * l - (.03 if j == n - 1 else 0); B = block((x0, -.024, -.0015), (x1, .024, .0015)); f = (B.p[:, 0] - x0) / (x1 - x0); B.p[:, 1] += H(u0) + (H(u1) - H(u0)) * f; b.append(B.move((m[0], y, m[1]), t))
    s.smooth(post, join(k)); s.smooth(top, join(c)); s.smooth(belt, join(b)) if b else None

def security_arch(s, at, turn=0, w=.8, h=2.12, d=.56, mat='steel', trim='plasticBlack', lit='strip'):
    """The frame you walk through. You pass along z before turning."""
    v = s.vol((-w / 2 - .14, 0, -d / 2), (w / 2 + .14, h + .24, d / 2), .01, turn=turn, at=at, bottom=True, light=.05)
    for q in (-1, 1):
        a, b = sorted((q * w / 2, q * (w / 2 + .12))); v.box((a, .03, -d / 2 + .02), (b, h, d / 2 - .02), mat); v.box((a, 0, -d / 2), (b, .06, d / 2), trim); v.box((a, .06, -d / 2), (b, h, -d / 2 + .02), trim); v.box((a, .06, d / 2 - .02), (b, h, d / 2), trim); m = (a + b) / 2; v.box((m - .01, .5, d / 2 - .01), (m + .01, 1.75, d / 2), lit)
    v.box((-w / 2 - .12, h, -d / 2), (w / 2 + .12, h + .22, d / 2), trim); v.box((-.12, h + .07, d / 2 - .01), (.12, h + .15, d / 2), 'dark'); v.box((-.1, h + .1, d / 2 - .01), (-.06, h + .12, d / 2), lit); return v

def baggage_scanner(s, at, turn=0, l=2.3, w=.72, mat='steel', trim='plasticBlack', trays=2):
    """The box bags go through, with its belt. It runs along x before turning. Returns the top of the box."""
    v = s.vol((-l / 2, 0, -w / 2 - .06), (l / 2, 1.36, w / 2 + .06), .01, turn=turn, at=at, bottom=True, light=.05); v.box((-l / 2, .56, -w / 2), (l / 2, .7, w / 2), mat); v.box((-l / 2, .69, -w / 2 + .06), (l / 2, .7, w / 2 - .06), 'rubber')
    for x in (-l / 2 + .1, l / 2 - .1):
        for z in (-1, 1): v.box((x - .03, 0, z * (w / 2 - .06) - .03), (x + .03, .56, z * (w / 2 - .06) + .03), trim)
    v.box((-.5, .1, -w / 2 - .05), (.5, 1.32, w / 2 + .05), mat); v.box((-.5, .1, -w / 2 - .05), (.5, .16, w / 2 + .05), trim); v.box((-.5, .7, -w / 2 + .06), (.5, 1.14, w / 2 - .06), None)
    for x in (-.5, .47): v.box((x, .7, -w / 2 + .06), (x + .03, 1.14, w / 2 - .06), 'rubber'); [v.box((x, .7, z), (x + .03, 1.14, z + .01), None) for z in np.arange(-w / 2 + .14, w / 2 - .08, .1)]
    v.box((-.3, 1.2, w / 2 + .04), (.3, 1.22, w / 2 + .05), trim); v.box((.36, 1.2, w / 2 + .04), (.4, 1.24, w / 2 + .05), 'strip')
    for i in range(trays):
        x = (-l / 2 + .28) if i == 0 else (l / 2 - .3); t = s.vol((-.2, 0, -.26), (.2, .09, .26), .01, turn=turn + (4 if i else -7), at=spot_at(at, turn, (x, .7, 0))); t.fill('zinc'); t.box((-.18, .02, -.24), (.18, .09, .24), None)
    return spot_at(at, turn, (0, 1.32, 0))

def info_desk(s, at, turn=0, w=2.8, text='Information', front='benchOak', top='plasticWhite', letters='plasticWhite', lm=260):
    """A counter people stand at: slim upright slats, a pale top that floats on a line of light, and its name on the front. You stand on its +z side. Returns the middle of its top."""
    h = 1.08; v = s.vol((-w / 2, 0, -.42), (w / 2, h, .42), .01, turn=turn, at=at, bottom=True, light=.05); v.box((-w / 2 + .06, .08, -.32), (w / 2 - .06, h - .09, .3), 'dark'); v.box((-w / 2 + .1, 0, -.28), (w / 2 - .1, .08, .26), 'dark'); v.box((-w / 2, h - .05, -.42), (w / 2, h, .42), top); v.box((-w / 2 + .05, h - .09, .3), (w / 2 - .05, h - .08, .33), 'strip')
    for i in range(int((w - .12) / .06)): x = -w / 2 + .06 + i * .06; v.box((x, .08, .3), (x + .04, h - .09, .33), front)
    v.box((-w / 2 + .06, .08, -.32), (-w / 2 + .09, h - .09, .33), front); v.box((w / 2 - .09, .08, -.32), (w / 2 - .06, h - .09, .33), front)
    if text: P = spot_at(at, turn, (0, .55, .335)); lettering(s, P, turn, text, .15, letters, .01, deep=2)
    c = spot_at(at, turn, (0, h - .1, .345)); a = np.radians(turn); s.lamp('base', 'area', c, way(turn, (0, -1, .15)), (w * .92 if abs(np.cos(a)) > .7 else .02, .02 if abs(np.cos(a)) > .7 else w * .92), lm, 3000); return spot_at(at, turn, (0, h, 0))

def notice(s, f, a, y, w=.21, h=.297, lean=0, lines=9, mat='paper', ink='ink', head=None, stamp=None, seed=1, d=.0):
    """One sheet pinned to a wall, its writing too small to read: rows of ink. head: a few big words. stamp: a material for a rubber stamp."""
    rng = np.random.default_rng(seed); at = f.pt(a, y, d); b = .005; v = s.vol((-w / 2, -h / 2, 0), (w / 2, h / 2, b), b, at=at, turn=f.turn + lean, light=.05); v.fill(mat); y1 = h / 2 - .03
    if head: lettering(s, spot_at(at, f.turn + lean, (0, h / 2 - .035 - w * .11, b)), f.turn + lean, head, w * .11, ink, .005, weight=700); y1 -= w * .2
    p = (y1 + h / 2 - .03) / max(lines, 1)
    for i in range(lines):
        e = w / 2 - .02 - (rng.random() ** 3) * w * .5; yy = y1 - (i + .5) * p; v.box((-w / 2 + .02, yy, 0), (e, yy + b, b), 'smoothSteel' if False else 'zinc')
    if stamp: q = s.vol((-.035, -.012, 0), (.035, .014, b), b, at=spot_at(at, f.turn + lean, (w * .16, -h * .3, b)), turn=f.turn + lean); q.box((-.035, -.012, 0), (.035, .014, b), stamp); q.box((-.03, -.007, 0), (.03, .009, b), None); q.box((-.02, -.002, 0), (.02, .004, b), stamp)
def noticeboard(s, f, a, y=1.55, w=2.0, h=1.2, back='cardboard', frame='blackSteel', n=16, seed=3, title=None, stamp=None):
    """A pinboard with sheets on it, some in rows and some not. y: its middle."""
    y += f.y0; v = s.vol((-w / 2, -h / 2, 0), (w / 2, h / 2, .04), .01, at=f.pt(a, y, 0), turn=f.turn, light=.05); v.box((-w / 2, -h / 2, 0), (w / 2, h / 2, .02), back)
    for lo, hi in (((-w / 2, -h / 2), (w / 2, -h / 2 + .03)), ((-w / 2, h / 2 - .03), (w / 2, h / 2)), ((-w / 2, -h / 2), (-w / 2 + .03, h / 2)), ((w / 2 - .03, -h / 2), (w / 2, h / 2))): v.box((*lo, 0), (*hi, .04), frame)
    rng = np.random.default_rng(seed); c = max(1, int((w - .2) / .27)); r = max(1, int((h - (.25 if title else .1)) / .36)); k = 0; ax = 1 if f.turn in (0, 90) else -1; g = Face(None, f.axis, f.at + f.side * .02, f.side)
    if title: lettering(s, f.pt(a, y + h / 2 - .15, .02), f.turn, title, .065, 'plasticWhite')
    for j in range(r):
        for i in range(c):
            if k >= n or rng.random() < .16: continue
            k += 1; W, H = ((.21, .297) if rng.random() < .75 else (.16, .21)); notice(s, g, a + (-(c - 1) / 2 + i) * .27 + rng.normal(0, .012), y + h / 2 - (.36 if title else .24) - j * .34 + rng.normal(0, .012), W, H, 0, int(rng.integers(5, 12)), rng.choice(['paper', 'paper', 'paper', 'manila' if 'manila' in s.mats else 'paper']), seed=k + seed * 50, stamp=stamp if rng.random() < .3 else None, d=k * .0004)

def sign_post(s, at, turn=0, lines=(), w=.62, h=2.05, mat='blackSteel', ink='plasticWhite', size=.052):
    """A slim standing sign. lines: (words, arrow) with arrow one of 'up', 'left', 'right', 'back' or None. It reads from its +z side."""
    v = s.vol((-w / 2 - .06, 0, -.16), (w / 2 + .06, h, .16), .01, turn=turn, at=at, light=.05); v.box((-w / 2, .02, -.02), (w / 2, h, .02), mat); v.box((-w / 2 - .06, 0, -.16), (w / 2 + .06, .02, .16), mat); y = h - .2
    for text, arrow in lines:
        lettering(s, spot_at(at, turn, (-w / 2 + .15, y, .02)), turn, text, size, ink, .005, align='left')
        if arrow: _arrow(s, spot_at(at, turn, (-w / 2 + .08, y + size * .5, .02)), turn, arrow, size * 1.05, ink)
        y -= size * 2.9
def _arrow(s, at, turn, way_, h, mat):
    a = {'up': 0, 'right': -90, 'back': 180, 'left': 90}[way_]; r = np.radians(a); v = s.vol((-h, -h, 0), (h, h, .005), .005, turn=turn, at=at, light=.05); g = lambda x, y: (x * np.cos(r) + y * np.sin(r), -x * np.sin(r) + y * np.cos(r))
    def f(x, y, z): u, w = g(x, y); return ((np.abs(u) < h * .09) & (np.abs(w) < h * .5)) | ((np.abs(np.abs(u) + w - h * .5) < h * .13) & (np.abs(u) < h * .36) & (w > 0))
    v.fn((-h, -h, 0), (h, h, .005), f, mat)

def office_door(s, f, a, w=1.1, h=2.45, back=0.0, mat='benchOak', frame='blackSteel', text=None, above=True, glass=False, handle='smoothBrass', light=None):
    """A plain modern door set on a wall's surface: a slim frame, a flush leaf, a pull. back: how deep the surface is. text: its name, above the door or on it. light: a material for a lit pane over it."""
    at = f.pt(a, f.y0, -back); v = s.vol((-w / 2 - .06, 0, 0), (w / 2 + .06, h + .06, .06), .01, at=at, turn=f.turn, light=.05); v.box((-w / 2 - .06, 0, 0), (w / 2 + .06, h + .06, .05), frame); v.box((-w / 2, 0, .02), (w / 2, h, .05), None); v.box((-w / 2 + .01, .01, 0), (w / 2 - .01, h - .01, .03), mat)
    if light: v.box((-w / 2, 2.12, .02), (w / 2, h, .05), None); v.box((-w / 2, 2.1, 0), (w / 2, 2.14, .05), frame); v.box((-w / 2 + .02, 2.14, 0), (w / 2 - .02, h - .02, .02), light)
    P = lambda x, y, z: spot_at(at, f.turn, (x, y, z)); x = w / 2 - .1; s.smooth(handle, join([bar(P(x, .9, .075), P(x, 1.4, .075), .011, seg=8), rod(P(x, .95, .03), P(x, .95, .075), .008, seg=8), rod(P(x, 1.35, .03), P(x, 1.35, .075), .008, seg=8)]))
    if text: lettering(s, P(0, h + .14, 0) if above else P(0, 1.62, .03), f.turn, text, .09 if above else .05, 'plasticWhite', .005)
    return at
