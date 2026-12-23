"""The two canvases, painted from scratch in code: a big quiet abstract for the vestibule, and the prize bull in a few ink strokes.
Writes public/crawford/pictures.webp: square pictures side by side. The colours are ordinary display colours."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/crawford/pictures.webp'); N = 512; Q = 3; rng = np.random.default_rng(12)
def noise(n, k, seed):
    r = np.random.default_rng(seed); return np.asarray(Image.fromarray(r.random((k, k)).astype(np.float32)).resize((n, n), Image.BICUBIC))
def canvas(col, seed): n = N * Q; w = noise(n, 9, seed) * .5 + noise(n, 40, seed + 1) * .3 + noise(n, 300, seed + 2) * .2; return np.array(col, float)[None, None] * (.93 + .14 * w[..., None])
def stroke(img, pts, widths, col, seed, dry=.35, alpha=.96):
    """One pull of a wide bristle brush along a smooth line: solid where it lands, dry and streaky as it runs out."""
    n = N * Q; P = np.array(pts, float) * n; W = np.array(widths, float) * n; t = np.linspace(0, 1, 700); k = np.linspace(0, 1, len(P)); from scipy.interpolate import PchipInterpolator, make_interp_spline
    c = make_interp_spline(k, P, min(3, len(P) - 1))(t); w = PchipInterpolator(k, W)(t); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; nn = np.stack([-d[:, 1], d[:, 0]], 1); r = np.random.default_rng(seed); B = 240; load = r.random(B) * .7 + noise(B, 14, seed)[0] * .6; m = Image.new('L', (n, n), 0); g = ImageDraw.Draw(m)
    for b in range(B):
        o = (b / (B - 1) - .5) * 2; end = 1 - dry * (1.15 - load[b]) * (1 + .4 * abs(o)); jit = np.cumsum(r.normal(0, .02, len(t))) * .5; q = c + nn * ((o * w / 2) + jit)[:, None]; e = int(np.clip(end, .08, 1) * len(t)); st = int(r.random() * 10); g.line([tuple(x) for x in q[st:e:4]], fill=int(150 + 105 * load[b] if load[b] < .8 else 255), width=max(2, int(w.max() / B * 2.4)))
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2)), float)[..., None] / 255 * alpha; return img * (1 - a) + np.array(col, float) * a
# 1. an abstract: three soft fields, one line
a = canvas((196, 183, 164), 1); y, x = np.mgrid[0:N * Q, 0:N * Q] / (N * Q); e = noise(N * Q, 7, 5) * .05 + noise(N * Q, 60, 6) * .012
for y0, y1, x0, x1, c in ((.1, .47, .09, .91, (54, 44, 38)), (.52, .82, .09, .91, (143, 82, 48)), (.86, .92, .09, .91, (226, 216, 198))): m = 1 / (1 + np.exp(-(np.minimum.reduce([y - y0, y1 - y, x - x0, x1 - x]) + e - .035) * 160)); a = a * (1 - m[..., None] * .95) + np.array(c) * (.86 + .28 * noise(N * Q, 30, int(y0 * 100))[..., None]) * m[..., None] * .95
# 2. the bull: raw canvas, black ink, eleven strokes and one of red
b = canvas((205, 194, 175), 20); K = (22, 19, 17)
b = stroke(b, [(.13, .47), (.26, .33), (.45, .36), (.64, .37), (.8, .40), (.86, .47)], [.05, .2, .17, .15, .13, .05], K, 31, .16)      # back, from hump to rump
b = stroke(b, [(.24, .42), (.38, .53), (.56, .54), (.74, .48)], [.2, .2, .17, .12], K, 32, .1)                                   # belly
b = stroke(b, [(.24, .36), (.17, .42), (.115, .53), (.1, .6)], [.17, .15, .11, .06], K, 33, .08)                                  # neck and head, down
b = stroke(b, [(.16, .43), (.08, .39), (.045, .31), (.075, .25)], [.035, .026, .017, .006], K, 34, .05); b = stroke(b, [(.19, .4), (.215, .32), (.19, .245), (.15, .22)], [.034, .024, .016, .006], K, 35, .05)   # horns
b = stroke(b, [(.27, .55), (.29, .66), (.27, .76), (.29, .84)], [.085, .06, .035, .045], K, 36, .1); b = stroke(b, [(.37, .57), (.385, .68), (.36, .77), (.375, .85)], [.075, .052, .034, .042], K, 37, .16)     # front legs
b = stroke(b, [(.76, .47), (.78, .6), (.73, .7), (.755, .84)], [.14, .1, .04, .045], K, 38, .12); b = stroke(b, [(.83, .47), (.86, .6), (.825, .71), (.85, .83)], [.1, .075, .036, .042], K, 39, .2)          # back legs
b = stroke(b, [(.86, .44), (.925, .5), (.93, .62), (.915, .7)], [.022, .014, .012, .035], K, 40, .3); b = stroke(b, [(.12, .905), (.4, .892), (.7, .9), (.93, .888)], [.012, .03, .026, .01], K, 41, .5, .75)   # tail, ground
b = stroke(b, [(.875, .11), (.9, .12), (.925, .108)], [.05, .06, .045], (140, 40, 30), 42, .1)                                                          # a seal nobody can read
im = np.concatenate([np.clip(a, 0, 255), np.clip(b, 0, 255)], 1).astype(np.uint8); Image.fromarray(im).resize((N * 2, N), Image.LANCZOS).save(OUT, quality=90, method=6); print(os.path.getsize(OUT))
