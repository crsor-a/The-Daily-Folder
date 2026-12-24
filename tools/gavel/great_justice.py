"""Justice at full size, on the courthouse steps: no blindfold, a hand cupped to her ear, her face turned to whoever is coming up. The country's motto is AUDIVIMUS, "we have heard".
Everything is measured on a woman 1.80 m tall and scaled up at the end. Her skin is carved in finer blocks than her clothes, and the two only meet at an edge of cloth. The small bronze one for desks is in justice.py."""
import numpy as np
from kit import *

def smin(a, b, g): t = np.clip(.5 + .5 * (b - a) / g, 0, 1); return b + (a - b) * t - g * t * (1 - t)
def cap(p, a, b, r0, r1):
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(sum((q - o) * e for q, o, e in zip(p, a, d)) / (d @ d), 0, 1)
    return np.sqrt(sum((q - o - e * t) ** 2 for q, o, e in zip(p, a, d))) - (r0 + (r1 - r0) * t)
def ell(p, c, r): return (np.sqrt(sum(((x - o) / e) ** 2 for x, o, e in zip(p, c, r))) - 1) * min(r)
def ease(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def crease(t):
    """Cloth: round backs, narrow valleys. 0 in the valley, 1 on the back."""
    return np.abs(np.sin(t)) ** .55
def wob(y, k=1.0): return .5 * np.sin(y * 5.1 * k + 1) + .5 * np.sin(y * 9.7 * k + 4)
HEAD, HK = np.array((-.012, 1.662, .032)), 1.1                      # the middle of her head, and a little over life size, because she is seen from below
def _turn(tilt, turn, nod):
    a, b, c = np.radians((tilt, turn, nod)); Z = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]); Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]]); X = np.array([[1, 0, 0], [0, np.cos(c), -np.sin(c)], [0, np.sin(c), np.cos(c)]]); return Z @ Y @ X
RH = _turn(7, 20, 9)                                                   # ear to her hand, face to whoever is coming up the steps, eyes down to meet them
def on_head(u, v, w): return HEAD + HK * (RH @ np.array((u, v, w), float))
def head_space(x, y, z): d = (x - HEAD[0], y - HEAD[1], z - HEAD[2]); return tuple(sum(RH[k, i] * d[k] for k in range(3)) / HK for i in range(3))
SHR, SHL, ELL, WRL = (-.165, 1.40, -.01), (.17, 1.40, -.01), (.295, 1.18, .02), (.445, 1.330, .165)
WRR = tuple(on_head(-.150, -.150, -.045)); ELR = (-.40, 1.285, .085)
def head(x, y, z):
    p = u, v, w = head_space(x, y, z); sx = np.abs(u); f = (sx, v, w); m = ell(p, (0, .022, -.012), (.077, .09, .092))             # skull
    m = smin(m, ell(p, (0, -.045, .020), (.056, .068, .062)), .03); m = smin(m, ell(p, (0, -.100, .060), (.021, .017, .020)), .018); m = smin(m, cap(f, (.012, -.095, .05), (.066, -.045, -.01), .016, .014), .015)   # jaw, chin
    m = smin(m, ell(f, (.040, -.030, .050), (.024, .022, .022)), .02); m = smin(m, ell(f, (.030, -.060, .036), (.030, .036, .034)), .02)                                                         # cheekbones
    m = np.maximum(m, -ell(f, (.034, .000, .088), (.0245, .0165, .031)))                                                       # the eyes, set deep
    m = np.minimum(m, ell(f, (.034, -.003, .0535), (.0175, .0105, .0125))); m = np.minimum(m, cap(f, (.016, .0085, .0675), (.051, .0035, .0545), .0052, .0045)); m = smin(m, cap(f, (.012, .0235, .0815), (.052, .0195, .064), .0085, .0065), .005)   # eyeballs, upper lids, brows
    m = smin(m, cap(p, (0, .022, .080), (0, -.030, .102), .0085, .0115), .004); m = np.minimum(m, ell(f, (.0115, -.034, .090), (.0085, .0075, .011)))      # nose
    m = smin(m, ell(p, (0, -.064, .074), (.026, .017, .013)), .008); m = np.maximum(m, -cap(f, (0, -.0655, .092), (.024, -.0670, .080), .0042, .0036)); m = np.minimum(m, np.minimum(ell(p, (0, -.0585, .083), (.020, .0055, .0095)), ell(p, (0, -.0735, .081), (.015, .006, .010))))   # mouth
    return np.minimum(m, np.maximum(ell(f, (.081, -.004, -.004), (.013, .032, .020)), -ell(f, (.094, .000, .003), (.010, .019, .010))))   # ears
def hair(x, y, z):
    """Parted in the middle, drawn back in waves under a band, into a knot."""
    p = u, v, w = head_space(x, y, z); sx = np.abs(u); wave = crease(np.arctan2(v + .01, w + .02) * 8 + 2.2 * np.sin(sx * 34)); h = ell(p, (0, .028, -.018), (.090, .098, .103)) - .011 * wave + .003 + .012 * np.exp(-(u / .006) ** 2) * (v > .05)
    line = .068 - .15 * sx - 16 * np.maximum(0, sx - .028) ** 2; keep = (v > line) | (w < -.020 + .25 * np.maximum(0, v)); keep &= ~((sx > .062) & (np.abs(v + .006) < .034) & (np.abs(w + .002) < .024)); keep &= v > -.070 + .5 * np.maximum(0, -.05 - w)
    m = np.where(keep, h, 9.); m = np.minimum(m, ell(p, (0, .008, -.135), (.050, .048, .044)) - .007 * crease(np.arctan2(v - .008, u) * 3 + w * 45) + .004)
    q = np.sqrt((u / .099) ** 2 + ((v - .028) / .107) ** 2 + ((w + .018) / .112) ** 2) - 1; return np.minimum(m, np.maximum(np.abs(q) * .1 - .007, np.abs(w * .82 - (v - .07) * .57 - .012) - .0085) + 9 * (v < .0))
def body(x, y, z):
    sway = .022 * np.sin(np.clip((y - .1) / 1.3, 0, 1) * np.pi); xx = x - sway                        # her weight is on one leg, so the hip goes out
    Y = [0, .06, .30, .55, .78, .93, 1.02, 1.10, 1.20, 1.30, 1.38, 1.43, 1.47]; W = [.262, .25, .215, .198, .192, .186, .165, .142, .150, .168, .172, .14, .07]; D = [.225, .215, .18, .162, .158, .15, .132, .115, .125, .132, .122, .10, .062]
    w, d = np.interp(y, Y, W), np.interp(y, Y, D); a = np.arctan2(z / d, xx / w); r = np.sqrt((xx / w) ** 2 + (z / d) ** 2)
    low = ease(1.06, .72, y); knee = np.exp(-((a - 1.95) / .42) ** 2) * ease(.05, .35, y) * ease(.98, .6, y)                # the free leg, showing through
    f1 = crease(a * 7.5 + .55 * wob(y, .35)); f2 = crease(a * 13 + 2 + .7 * wob(y + 3, .3)); skirt = (.19 * f1 + .07 * f2 - .16) * low * (1 - .85 * knee) * np.interp(y, [0, .5, 1], [1.25, 1, .7])
    top = ease(1.10, 1.15, y) * ease(1.46, 1.40, y); blouse = top * (z > 0) * (.085 * crease(xx * 30 - 7 * (y - 1.2) * np.sign(xx) * (y > 1.2) + .3 * wob(y)) - .055)
    m = (r - 1 - skirt - blouse) * np.minimum(w, d) * .85; p = (xx, y, z)
    m = smin(m, cap(p, (-.075, .86, .06), (-.085, .50, .155), .085, .062), .06); m = smin(m, cap(p, (-.085, .50, .155), (-.105, .06, .10), .062, .05), .07)  # thigh, knee, shin
    for q in (-1, 1): m = smin(m, ell(p, (q * .068, 1.262, .088), (.06, .058, .052)), .04)
    belt = np.maximum(np.abs(y - 1.085 - .01 * np.sin(a * 2)) - .017, (r - 1.075) * .12); over = np.maximum((r - 1.10 - .02 * crease(a * 7 + 1)) * .115, np.abs(y - 1.128 - .012 * np.sin(a * 7)) - .026); m = smin(smin(m, over, .02), belt, .004)   # a cord, and the cloth pulled out over it
    neck = np.sqrt((x / .098) ** 2 + ((y - 1.485) / .095) ** 2 + (np.minimum(z - .02, 0) / .11) ** 2) - 1; m = np.maximum(m, -neck * .09); m = np.maximum(m, np.where(z > .06, .045 + .012 * np.cos(a * 15) - y, -9.)); return np.maximum(m, y - 1.465)
def chest(x, y, z):
    p = (x, y, z); m = smin(ell(p, (0, 1.33, .0), (.165, .13, .115)), cap(p, SHR, SHL, .05, .05), .05); m = smin(m, cap(p, (0, 1.40, -.012), tuple(on_head(0, -.03, -.035)), .056, .048), .04)
    for q in (-1, 1): m = smin(m, cap(p, (q * .018, 1.432, .062), (q * .12, 1.452, .035), .010, .010), .015); m = smin(m, cap(p, (q * .012, 1.44, .055), tuple(on_head(q * .062, -.05, -.02)), .008, .012), .018)   # collar bones, and the cords of a turned neck
    return m
def mantle(x, y, z):
    """The big cloth: round her hips, up across her front, over the shoulder that carries the scales."""
    sway = .022 * np.sin(np.clip((y - .1) / 1.3, 0, 1) * np.pi); xx = x - sway; Y = [0, .3, .5, .78, .95, 1.10, 1.25, 1.38, 1.46, 1.5]; W = [.27, .25, .232, .216, .205, .175, .185, .195, .16, .1]; D = [.245, .225, .205, .19, .172, .15, .172, .16, .13, .09]
    w, d = np.interp(y, Y, W), np.interp(y, Y, D); a = np.arctan2(z / d, xx / w); r = np.sqrt((xx / w) ** 2 + (z / d) ** 2); s = np.clip(xx / .2, -1, 1); front = z > 0
    hi = np.where(front, 1.05 + .10 * s + .42 * ease(.05, .85, s), 1.05 + .10 * s + .42 * ease(-.1, .8, s)); lo = .40 + .20 * s * np.where(front, 1, .3) + .05 * np.sin(a * 5 + 1)
    down = hi - y; fold = crease((down * 21 + 2.4 * np.sin((a - .4) * 1.0) + .5 * wob(xx * 2 + y)) ) * np.exp(-down * .9); hang = crease(a * 8 + 2.2 * down)
    m = (r - 1.02 - .105 * fold - .055 * hang * ease(.1, .6, down)) * np.minimum(w, d) * .85; m = np.maximum(m, np.maximum(lo - y, y - hi))
    roll = np.sqrt(((r - 1.03) * np.minimum(w, d)) ** 2 + (y - hi + .012) ** 2 * .75) - .024 - .006 * np.sin(a * 9 + y * 40); return np.minimum(m, np.where(y < 1.46, roll, 9))
def fall(x, y, z):
    """Its end, hanging from the crook of her arm in zigzags."""
    top, foot = 1.21, .60 + .55 * np.abs(((x - .19) * 9) % 1 - .5) * .35; t = (top - y) / .6; cx = .275 + .01 * wob(y); wide = .062 + .03 * t; u = (x - cx) / wide; zc = -.015 + .028 * np.sin(u * 5.2 + 1.2 * t) * (1 - .25 * t) + .03 * t
    return np.maximum(np.maximum(np.abs(z - zc) - .020 - .007 * np.cos(u * 10), (np.abs(u) - 1) * wide), np.maximum(foot - y, y - top - .02)) * .8
def sleeves(p):
    """Short and wide, pinned along the arm."""
    m = 9.
    for S, E in ((SHR, ELR), (SHL, ELL)):
        S, E = np.array(S), np.array(E); d = E - S; e = S + d * .8; c = cap(p, tuple(S), tuple(e), .070, .066); lo = cap(p, tuple(S + (0, -.03, 0)), tuple(e + (0, -.05, 0)), .062, .062); t = sum((q - o) * k for q, o, k in zip(p, S, d)) / (d @ d)
        m = np.minimum(m, np.maximum((smin(c, lo, .05) if S[0] > 0 else c) - .011 * crease(t * 9 + .6 * wob(p[1] * 2)) + .005, (t - .62 - .03 * np.sin(p[2] * 60)) * .28))
    return m
def skin(x, y, z):
    p = (x, y, z); m = chest(x, y, z); W = np.array(WRR); L = on_head
    m = np.minimum(m, smin(cap(p, SHR, ELR, .054, .045), cap(p, ELR, WRR, .046, .028), .02)); m = np.minimum(m, smin(cap(p, SHL, ELL, .054, .043), cap(p, ELL, WRL, .045, .028), .02))
    P = L(-.128, -.055, -.050); m = np.minimum(m, smin(cap(p, WRR, tuple(P), .027, .030), smin(cap(p, tuple(L(-.106, -.025, -.046)), tuple(L(-.164, -.035, -.040)), .022, .019), cap(p, tuple(L(-.115, -.07, -.046)), tuple(L(-.150, -.075, -.044)), .024, .022), .02), .02))   # the palm, behind her ear
    for u0, u1, v1, w1 in ((-.103, -.098, .078, -.018), (-.126, -.126, .092, -.018), (-.149, -.155, .080, -.012), (-.170, -.182, .050, -.002)):
        a, c = L(u0, -.015, -.046), L(u1, v1, w1); k = (a + c) / 2 + HK * (RH @ np.array((0, .006, -.014))); m = np.minimum(m, np.minimum(cap(p, tuple(a), tuple(k), .0140, .0128), cap(p, tuple(k), tuple(c), .0128, .0105)))
    m = np.minimum(m, np.minimum(cap(p, tuple(L(-.118, -.085, -.034)), tuple(L(-.112, -.066, .000)), .0165, .0140), cap(p, tuple(L(-.112, -.066, .000)), tuple(L(-.098, -.044, .018)), .0135, .0110)))   # her thumb, under the lobe
    f = np.array(WRL) + (.022, .052, .036); m = np.minimum(m, smin(cap(p, WRL, tuple(f), .028, .031), ell(p, tuple(f), (.033, .040, .031)), .015))
    for i in range(4): o = f + (.018, .027 - .0205 * i, .020); m = np.minimum(m, cap(p, tuple(o + (.004, 0, -.02)), tuple(o + (-.036, -.001, .014)), .0118, .0108))   # a fist round the cord
    m = np.minimum(m, cap(p, tuple(f + (-.022, .024, .0)), tuple(f + (-.012, .046, .034)), .0128, .0112))
    for q, zz in ((-.115, .215), (.085, .175)):                                                                                 # toes, under the hem
        m = np.minimum(m, np.maximum(ell(p, (q, .008, zz), (.040, .040, .075)), -y))
        for i in range(5): m = np.minimum(m, ell(p, (q + (i - 2) * .0155 * np.sign(q), .012, zz + .072 - .005 * i), (.0095, .013, .016)))
    m = np.minimum(m, np.minimum(head(x, y, z), hair(x, y, z))); return m
def cloth(x, y, z): return np.minimum(np.minimum(smin(body(x, y, z), sleeves((x, y, z)), .02), mantle(x, y, z)), fall(x, y, z))
GRIP = (WRL[0] + .012, WRL[1] + .05, WRL[2] + .055)

def great_justice(s, at, h=5.6, face_b=.018, skin_b=.024, cloth_b=.036, mat='statue', metal='smoothBrass'):
    """at: the middle of what she stands on. h: how tall. She faces +z."""
    k = h / 1.80; lo, hi = np.array((-.52, 0, -.36)), np.array((.56, 1.86, .42)); out = []; near = lambda x, y: (y > 1.2) & (x < .2)     # her head, neck and listening arm: what people look at
    bare = lambda x, y, z: (skin(x, y, z) < 0) & (cloth(x, y, z) > -.01)                                                                 # skin is only carved where it shows
    for size, fn, light, a, b in ((cloth_b, lambda x, y, z: cloth(x, y, z) < 0, .07, lo, hi), (skin_b, lambda x, y, z: bare(x, y, z) & ~near(x, y), .05, lo, hi), (face_b, lambda x, y, z: bare(x, y, z) & near(x, y), .036, np.array((lo[0], 1.15, lo[2])), np.array((.24, hi[1], hi[2])))):
        v = s.vol(a * k, b * k, size, at=tuple(at), light=light, soft=.13 if size > face_b else .07, bottom=True); v.fn(a * k, b * k, lambda x, y, z: fn(x / k, y / k, z / k), mat); out.append(v)
    G = lambda x, y, z: (at[0] + x * k, at[1] + y * k, at[2] + z * k); x, y, z = GRIP; b = y - .115; ends = ((x - .17, b - .012), (x + .17, b + .012)); m = [bar(G(x, y + .01, z), G(x, b, z), .0045 * k, seg=8, each=.1), bar(G(ends[0][0], ends[0][1], z), G(ends[1][0], ends[1][1], z), .009 * k, seg=10, each=.1), lathe([(0, -.022), (.016, -.012), (.02, 0), (.016, .012), (0, .022)], 14, 50).move(G(x, b, z), scale=k)]
    for ex, ey in ends:
        m += [bar(G(ex, ey, z), G(ex + 0.062 * np.cos(a), ey - .27, z + 0.062 * np.sin(a)), .0024 * k, seg=6, each=.12) for a in (.5, 2.6, 4.7)]; m.append(lathe([(0, -.026), (.034, -.022), (.058, -.009), (.069, .005), (.066, .007), (.054, 0), (.036, -.014), (0, -.018)], 28, 60).move(G(ex, ey - .27, z), scale=k))
    s.smooth(metal, join(m)); return out
