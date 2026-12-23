"""Justice, as Rumour County carved her: no blindfold, and a hand cupped to her ear. She stands on her own small foot and faces +z before turning."""
import numpy as np
from kit import *

def justice(s, at, turn=0, h=1.2, mat='bronze', metal='smoothBrass', b=.008, soft=.035):
    """h: how tall, foot included. at: the middle of her foot."""
    k = (h - .06) / 1.78; v = s.vol((-.52 * k, 0, -.34 * k), (.52 * k, h + .01, .38 * k), b, turn=turn, at=(at[0], at[1], at[2]), soft=soft, light=.02, bottom=True)
    def cap(p, a, c, r0, r1): a, c = np.array(a, float), np.array(c, float); d = c - a; t = np.clip(sum((q - o) * e for q, o, e in zip(p, a, d)) / (d @ d), 0, 1); return np.sqrt(sum((q - o - e * t) ** 2 for q, o, e in zip(p, a, d))) - (r0 + (r1 - r0) * t)
    def ell(p, c, r): q = np.sqrt(sum(((x - o) / e) ** 2 for x, o, e in zip(p, c, r))); return (q - 1) * min(r)
    def melt(a, c, g): t = np.clip(.5 + .5 * (c - a) / g, 0, 1); return c + (a - c) * t - g * t * (1 - t)
    Y = [0, .06, .45, .82, .97, 1.12, 1.3, 1.42, 1.47, 1.52]; W = [.30, .285, .225, .205, .19, .148, .172, .185, .11, .055]; D = [.27, .25, .19, .165, .16, .125, .14, .12, .085, .052]
    def body(x, y, z):
        w, d = np.interp(y, Y, W), np.interp(y, Y, D); lean = .02 * np.sin(np.clip(y, 0, 1.5) * 2.1); a = np.arctan2(z, x - lean); low = np.clip((1.05 - y) / .7, 0, 1); up = np.clip((y - 1.08) / .1, 0, 1) * np.clip((1.45 - y) / .1, 0, 1)
        fold = low * (.075 * np.sin(a * 9 + 1.3 * np.sin(y * 2.4)) + .03 * np.sin(a * 17 + 2)) + up * .045 * np.sin((x * 1.4 + y) * 34); return (np.sqrt(((x - lean) / w) ** 2 + (z / d) ** 2) - 1 - fold) * np.minimum(w, d) * .8
    def her(x, y, z):
        x, y, z = x / k, (y - .06) / k, z / k; p = (x, y, z); m = body(x, y, z)
        for q, elbow, hand in ((-1, (-.40, 1.33, .05), (-.155, 1.60, .05)), (1, (.285, 1.13, .05), (.30, 1.03, .235))):
            m = melt(m, cap(p, (q * .165, 1.405, 0), elbow, .068, .06), .05); m = melt(m, cap(p, elbow, hand, .062, .038), .03); e = np.array(elbow); m = melt(m, cap(p, elbow, tuple(e + (np.array(hand) - e) * .35 + (0, -.17, 0)), .05, .03), .05)   # a wide sleeve, hanging
        m = np.minimum(m, ell(p, (-.128, 1.628, .035), (.035, .058, .048))); m = np.minimum(m, ell(p, (.30, 1.015, .25), (.036, .04, .04)))   # the hand at her ear, and the one with the scales
        c = (-.018, 1.655, .012); m = melt(m, cap(p, (0, 1.47, 0), (-.012, 1.6, .005), .048, .043), .03); m = np.minimum(m, ell(p, c, (.078, .108, .092))); m = np.minimum(m, ell(p, (c[0], c[1] - .012, c[2] + .088), (.013, .026, .02))); m = np.minimum(m, ell(p, (c[0] + .006, c[1] + .03, c[2] - .03), (.087, .088, .086))); return np.minimum(m, ell(p, (c[0] + .02, c[1] + .03, c[2] - .115), (.052, .05, .05))) < 0
    v.fn((-.52 * k, .06, -.34 * k), (.52 * k, h + .01, .38 * k), her, mat); v.fn((-.3 * k, 0, -.3 * k), (.3 * k, .064, .3 * k), lambda x, y, z: np.hypot(x, z) < .33 * k - .012 * (y > .04), mat)
    P = lambda x, y, z: spot_at(at, turn, (x * k, y * k + .06, z * k)); c = (.30, .985, .285); m = [bar(P(c[0] - .15, c[1] - .07, c[2]), P(c[0] + .15, c[1] - .055, c[2]), .006 * k + .001, seg=8, each=.03), bar(P(*c), P(c[0], c[1] - .075, c[2]), .004, seg=8, each=.02)]
    for q in (-1, 1):
        e = (c[0] + q * .148, c[1] - .0625 + q * .0075, c[2]); f = (e[0], e[1] - .19, e[2]); m += [bar(P(*e), P(f[0] + .055 * np.cos(a), f[1], f[2] + .055 * np.sin(a)), .0012, seg=5, each=.04) for a in (.5, 2.6, 4.7)]; m.append(lathe([(0, -.014), (.03, -.012), (.052, -.004), (.06, .004), (.05, 0), (0, -.008)], 24, 70).move(P(*f), scale=k))
    s.smooth(metal, join(m)); return v
