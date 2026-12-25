"""Lake Willow's land: the lake, the mountains round it, the valley the road comes down. Writes public/flyby/land.bin, which src/voxel/land.ts reads.

    python tools/flyby/land.py            # about two minutes; `quick` for a rough look, `see` to also draw maps of it into $OUT

Mountains are made the way mountains are: rock rises, and rivers cut it down (erode.c). The few hundred metres round the dock are laid out by hand instead,
from the same numbers as src/games/flyby/scene/layout.ts, because a car and two people have to get about there."""
import ctypes, json, os, re, subprocess, sys, time, zlib
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve

HERE = Path(__file__).resolve().parent; ROOT = HERE.parent.parent; QUICK = 'quick' in sys.argv; SEE = 'see' in sys.argv
OUT = Path(os.environ.get('OUT', '/tmp/lake-willow')); OUT.mkdir(parents=True, exist_ok=True)
so = OUT / 'erode.so'
if not so.exists() or so.stat().st_mtime < (HERE / 'erode.c').stat().st_mtime: subprocess.check_call(['gcc', '-O3', '-march=native', '-shared', '-fPIC', '-o', str(so), str(HERE / 'erode.c'), '-lm'])
C = ctypes.CDLL(str(so)); D, F, B = (np.ctypeslib.ndpointer(t, flags='C_CONTIGUOUS') for t in (np.float64, np.float32, np.uint8)); I, d, f = ctypes.c_int, ctypes.c_double, ctypes.c_float
C.rivers.argtypes = [D, D, B, D, D, I, d, I, d, d, d]; C.drops.argtypes = [F, F, I, I, I, f, f]; C.sky.argtypes = [F, F, I, f, I]

# ————— the three pictures the land is kept in: the whole country, the forest round the car park, and the dock —————
N = 1024; FAR = (0, -1500, 6000)                    # middle x, middle z, half
NEAR = [dict(n=513, at=(30, 330, 640)), dict(n=513, at=(24, 44, 128))]
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def grid(n, at): x, z, h = at; u = np.linspace(-h, h, n); return np.meshgrid(x + u, z + u)
def noise(x, z, wave, seed, octaves=5, gain=.5):
    out = np.zeros_like(x, dtype=np.float64); amp = 1; tot = 0
    for o in range(octaves):
        r = np.random.default_rng(seed * 131 + o).random((256, 256)); w = wave / 2 ** o; a = .5 + o * 1.7; u, v = (x * np.cos(a) - z * np.sin(a)) / w + 900.37 * (o + 1), (x * np.sin(a) + z * np.cos(a)) / w + 731.9 * (o + 1)
        i, j = np.floor(u), np.floor(v); p, q = u - i, v - j; p, q = (k * k * k * (k * (6 * k - 15) + 10) for k in (p, q)); i, j = i.astype(int) % 256, j.astype(int) % 256
        I1, J1 = (i + 1) % 256, (j + 1) % 256; out += amp * ((r[j, i] * (1 - p) + r[j, I1] * p) * (1 - q) + (r[J1, i] * (1 - p) + r[J1, I1] * p) * q); tot += amp; amp *= gain
    return out / tot * 2 - 1

# ————— the lake —————
def capsule(x, z, a, b, r): px, pz, dx, dz = x - a[0], z - a[1], b[0] - a[0], b[1] - a[1]; t = np.clip((px * dx + pz * dz) / max(dx * dx + dz * dz, 1e-9), 0, 1); return np.hypot(px - dx * t, pz - dz * t) - r
def join(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
WATER = [((-250, -1450), (650, -1550), 960, 300), ((-600, -2100), (-2350, -4150), 330, 260), ((900, -1900), (3400, -2650), 350, 260), ((-900, -1250), (-2850, -850), 300, 240), ((60, -420), (20, -700), 260, 200)]
ISLES = [(300, -640, 62), (-420, -900, 95), (-250, -1010, 34), (980, -1240, 120)]
def lake(x, z):
    """Metres to the shore: less than nothing over water."""
    far = smooth(60, 420, np.hypot(x, z)); wx, wz = noise(x, z, 1000, 1, 6, .56) * 330 * far, noise(x, z, 1000, 2, 6, .56) * 330 * far; X, Z = x + wx, z + wz
    s = np.hypot(x * .86, z + 176) - 190 + 5 * np.sin(x * .043 + .6) + 2.6 * np.sin(x * .11 + 2)          # the cove the dock is in: its shore is at z 14
    for a, b, r, k in WATER: s = join(s, capsule(X, Z, a, b, r), k)
    for x0, z0, r in ISLES: s = np.maximum(s, r + 16 * noise(x, z, 60, 7, 3) - np.hypot((x - x0) * 1.0, (z - z0) * 1.35))
    return s

# ————— where people go: the same numbers as layout.ts —————
layout = (ROOT / 'src/games/flyby/scene/layout.ts').read_text(); pick = lambda name: np.array(json.loads(re.search(rf'{name}: P3\[\] = (\[\[.*?\]\])', layout).group(1)))
def curve(p, step=.5):
    """The same centripetal Catmull-Rom line three.js draws, a point every half metre."""
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for a, b, c, e in zip(p, p[1:], p[2:], p[3:]):
        t0 = 0; t1 = t0 + np.linalg.norm(b - a) ** .5; t2 = t1 + np.linalg.norm(c - b) ** .5; t3 = t2 + np.linalg.norm(e - c) ** .5; t = np.linspace(t1, t2, max(2, int(np.linalg.norm(c - b) / step)), endpoint=False)[:, None]
        A1 = (t1 - t) / (t1 - t0) * a + (t - t0) / (t1 - t0) * b; A2 = (t2 - t) / (t2 - t1) * b + (t - t1) / (t2 - t1) * c; A3 = (t3 - t) / (t3 - t2) * c + (t - t2) / (t3 - t2) * e
        B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2; B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3; out.append((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)
    return np.vstack(out + [p[-2:-1]])
ROAD, TRAIL = curve(pick('ROAD')), curve(pick('TRAIL')); LOT = dict(y=6.5, x=(17, 51), z=(86, 110))
def beside(x, z, line):
    """How far each spot is from a line, and how high the line is there."""
    from scipy.spatial import cKDTree
    dist, i = cKDTree(line[:, [0, 2]]).query(np.c_[x.ravel(), z.ravel()]); return dist.reshape(x.shape), line[i, 1].reshape(x.shape)
def lot(x, z): return np.hypot(np.maximum(np.maximum(LOT['x'][0] - x, x - LOT['x'][1]), 0), np.maximum(np.maximum(LOT['z'][0] - z, z - LOT['z'][1]), 0))

# ————— the mountains —————
PEAKS = [(-900, -4650, 620, 1.5), (250, -4250, 420, .9), (1250, -4900, 600, 1.15), (2500, -4250, 560, 1.25), (-1900, -5700, 700, 1.0), (-2150, -2050, 430, .95), (-3300, -2900, 620, 1.3), (-3900, -4700, 800, 1.1), (-3700, 150, 620, .85), (-4900, -1100, 800, 1.1), (2300, -900, 420, .8), (3500, -350, 600, 1.2),
         (3300, -1650, 380, .8), (4700, -1700, 700, 1.2), (4300, -3900, 700, 1.25), (3700, -6000, 800, 1.0), (300, -6600, 900, 1.0), (4200, 1500, 800, .7), (5000, 3300, 900, .45), (-5000, 2300, 900, .45)]
def rising(x, z):
    s = lake(x, z); u = .3 + sum(a * np.exp(-((x - a0) ** 2 + (z - z0) ** 2) / (2 * w * w)) for a0, z0, w, a in PEAKS); u *= np.clip(1 + 1.15 * noise(x, z, 1500, 3, 4), .25, 2); u *= .06 + .94 * smooth(60, 1500, s)
    way = np.degrees(np.arctan2(x, z)) + 13; open_ = np.exp(-(way / 66) ** 6) * smooth(-300, 900, z); return np.maximum(u * (1 - .8 * open_), .01), s          # low country to the south: that's where the sun is, and the road
def country():
    n = 256 if QUICK else 512; h = None; t = time.time()
    while True:
        cell = 2 * FAR[2] / (n - 1); x, z = grid(n, FAR); u, s = rising(x, z); road, ry = beside(x, z, ROAD); hold = s < 0; way = road < cell * .8
        if h is None: h = np.where(hold, 0, 20 * u + 4 * noise(x, z, 400, 4)) + 0.
        else: h = nd.zoom(h, n / h.shape[0], order=1) + noise(x, z, 160, 11, 3) * 7 * smooth(0, 200, s)
        edge = np.zeros_like(hold); edge[-1] = (np.abs(x[-1]) < 900); h[edge] = 190; h = np.where(way, ry, h); h[hold] = 0; keep = (hold | edge | way).astype(np.uint8)
        soft = np.exp(.75 * noise(x, z, 520, 5, 5)); area = np.zeros_like(h); h = np.ascontiguousarray(h, dtype=np.float64); steps = (90 if n <= 256 else 70 if n <= 512 else 26)
        C.rivers(h, np.ascontiguousarray(u * 26.), keep, soft, area, n, cell, steps, 8.2e-2, .42, 1.02); print(f'{n}: {steps} steps, highest {h.max():.0f} m, {time.time() - t:.0f} s', flush=True)
        if n >= N or QUICK and n >= 512: break
        n = min(N, n * 2)
    if n < N: h, area = nd.zoom(h, N / n, order=1), nd.zoom(area, N / n, order=1)
    x, z = grid(N, FAR); s = lake(x, z); cell = 2 * FAR[2] / (N - 1); u, _ = rising(x, z)
    h = h.astype(np.float32); h += (noise(x, z, 90, 12, 3) * 9 * smooth(80, 700, h) * smooth(0, 300, s)).astype(np.float32); where = (smooth(10, 160, s) * .9 + .1 * (s > 4)).astype(np.float32); C.drops(np.ascontiguousarray(h), np.ascontiguousarray(where), N, 200000 if QUICK else 1600000, 70, cell, .8)
    h = h * (1 + .3 * smooth(220, 1300, h))                                             # rivers wear mountains down further than a place this grand would allow
    return x, z, h.astype(np.float64), s, area, cell
def depth(s): t = np.maximum(-s, 0); return -(np.minimum(t * .16, 2.9) + np.maximum(t - 17, 0) * .22 * smooth(17, 120, t) + 40 * smooth(60, 500, t))

def build():
    x, z, h, s, area, cell = country()
    # The country's own shape close to the road and the dock is thrown away, and a gentle valley floor is stretched between the lake, the road and the hills instead
    n1, at1 = NEAR[0]['n'], NEAR[0]['at']; X, Z = grid(n1, at1); c1 = 2 * at1[2] / (n1 - 1); S = lake(X, Z); at = lambda pic, u, v, o=1: nd.map_coordinates(pic, [(v - (FAR[1] - FAR[2])) / cell, (u - (FAR[0] - FAR[2])) / cell], order=o, mode='nearest')
    road, ry = beside(X, Z, ROAD); trail, ty = beside(X, Z, TRAIL); park = lot(X, Z); wild = at(h, X, Z)
    out = np.hypot(X - 40, (Z - 330) * .9); fixed = (S < 0) | (road < 7) | (trail < 3.2) | (park < 6) | (out > 560); high = np.where(S < 0, 0., np.where(park < 6, LOT['y'], np.where(trail < 3.2, ty, np.where(road < 7, ry, np.maximum(wild, 1.)))))
    M = n1 * n1; ids = np.arange(M).reshape(n1, n1); free = ~fixed; free[[0, -1]] = False; free[:, [0, -1]] = False; a = ids[free]; num = -np.ones(M, int); num[a] = np.arange(a.size); rhs = np.zeros(a.size); ii, jj, vv = [np.arange(a.size)], [np.arange(a.size)], [np.full(a.size, 4.)]
    for o in (1, -1, n1, -n1): b = a + o; k = num[b]; m = k >= 0; ii.append(np.flatnonzero(m)); jj.append(k[m]); vv.append(np.full(m.sum(), -1.)); rhs[~m] += high.ravel()[b[~m]]
    flat = high.copy(); flat[free] = spsolve(coo_matrix((np.concatenate(vv), (np.concatenate(ii), np.concatenate(jj))), shape=(a.size, a.size)).tocsr(), rhs)
    def ground(X, Z, S, base, fine):
        road, ry = beside(X, Z, ROAD); trail, ty = beside(X, Z, TRAIL); park = lot(X, Z); away = np.minimum(np.minimum(road - 5, park - 5), trail - 1.6)
        lumps = np.maximum(noise(X, Z, 230, 20, 3) + .1, -.2) * 26 * smooth(20, 190, away) * smooth(12, 120, S) + noise(X, Z, 70, 21, 4) * 5.5 * smooth(4, 60, away) * smooth(3, 70, S) + noise(X, Z, 18, 22, 3) * .75 * smooth(.5, 14, away) * smooth(1, 16, S) + (noise(X, Z, 4.2, 23, 3) * .1 if fine else 0) * smooth(0, 3, away)
        g = base + lumps
        bank = smooth(4, 13, road); g = g * bank + (ry - .16) * (1 - bank); ditch = np.exp(-((road - 5.2) / 1.1) ** 2) * .35; g = g - ditch * (park > 6)          # a ditch each side of the road
        k = smooth(1.0, 3.4, trail); g = g * k + (ty - .02 - .07 * (1 - smooth(0, .8, trail))) * (1 - k); k = smooth(1.5, 9, park); g = g * k + (LOT['y'] - .02) * (1 - k)
        beach = np.clip(S, 0, None); g = np.where(S > 0, np.minimum(g, .03 + beach * .11 + np.maximum(beach - 5, 0) * .5), g); g = np.where(S > 0, np.maximum(g, .02 + beach * .035), g)
        return np.where(S < 0, depth(S) + (noise(X, Z, 9, 24, 3) * .16 * smooth(0, 8, -S) if fine else 0), g)
    mid = ground(X, Z, S, flat, False); k = smooth(470, 560, out); mid = mid * (1 - k) + np.where(S < 0, depth(S), wild) * k
    x2, z2 = grid(NEAR[1]['n'], NEAR[1]['at']); s2 = lake(x2, z2); m1 = lambda pic, u, v, o=1: nd.map_coordinates(pic, [(v - (at1[1] - at1[2])) / c1, (u - (at1[0] - at1[2])) / c1], order=o, mode='nearest'); near = ground(x2, z2, s2, nd.gaussian_filter(m1(flat, x2, z2), 2), True); e = np.maximum(np.abs(x2 - 24), np.abs(z2 - 44)); k = smooth(108, 126, e); near = near * (1 - k) + m1(mid, x2, z2) * k
    far = np.where(s < 0, depth(s), np.maximum(h, .02 + np.minimum(s, 60) * .035)); e = np.maximum(np.abs(x - at1[0]), np.abs(z - at1[1])); inner = e < at1[2] - cell * 2; far[inner] = m1(nd.gaussian_filter(mid, 1.6), x[inner], z[inner], 1); e2 = np.maximum(np.abs(X - at1[0]), np.abs(Z - at1[1])); k = smooth(560, 632, e2); mid = mid * (1 - k) + at(far, X, Z) * k
    see = np.zeros((N, N), np.float32); C.sky(np.ascontiguousarray(np.maximum(far, 0), dtype=np.float32), see, N, cell, 260)
    wet = np.clip(np.log2(area / cell ** 2) / 14, 0, 1)
    # Which way the horizon is in the way of the sun: printed, so a mountain is never put in front of the morning by accident
    for deg in range(100, 281, 20): r = np.arange(60, 5800, 15.); a = np.radians(deg - 345); u, v = np.sin(a) * r, -np.cos(a) * r; hh = at(far, u, v); print(f'  bearing {deg}: skyline {np.degrees(np.arctan2(hh - 2, r)).max():.1f}°', end='')
    print(); lift = []
    for deg in range(0, 360, 15): r = np.arange(200, 6000, 15.); a = np.radians(deg); u, v = np.sin(a) * r, -np.cos(a) * r; ok = (np.abs(u - FAR[0]) < FAR[2]) & (np.abs(v - FAR[1]) < FAR[2]); lift.append(np.degrees(np.arctan2(at(far, u, v)[ok] - 2, r[ok])).max())
    print('  skyline all round from the dock, clockwise from straight ahead:', ' '.join(f'{v:.0f}' for v in lift)); return far, mid, near, see, wet

def pack(far, mid, near, see, wet):
    """Heights as whole centimetre steps, each one written as how far it is from where its neighbours point, which squeezes very well."""
    head = dict(v=1, far=dict(n=N, at=FAR, step=.05), near=[dict(n=NEAR[0]['n'], at=NEAR[0]['at'], step=.02), dict(n=NEAR[1]['n'], at=NEAR[1]['at'], step=.004)]); body = b''
    for pic, step in ((far, .05), (mid, .02), (near, .004)):
        q = np.round(pic / step).astype(np.int64); p = np.zeros_like(q); p[1:, 1:] = q[1:, :-1] + q[:-1, 1:] - q[:-1, :-1]; p[0, 1:] = q[0, :-1]; p[1:, 0] = q[:-1, 0]; r = q - p; zig = np.where(r >= 0, 2 * r, -2 * r - 1).astype(np.uint32); assert zig.max() < 1 << 24; body += b''.join((zig >> k & 255).astype(np.uint8).tobytes() for k in (0, 8, 16))
    for pic in (see, wet): q = np.round(np.clip(pic, 0, 1) * 63).astype(np.int16); body += np.diff(q, axis=1, prepend=0).astype(np.int8).tobytes()
    h = json.dumps(head, separators=(',', ':')).encode(); raw = len(h).to_bytes(4, 'little') + h + body; packed = zlib.compress(raw, 9); to = ROOT / 'public/flyby/land.bin'; to.parent.mkdir(parents=True, exist_ok=True); to.write_bytes(packed); print(f'{to.relative_to(ROOT)}: {len(packed) / 1e6:.2f} MB')

def maps(far, mid, near, see):
    from PIL import Image
    for name, pic, c, z in (('far', far, 2 * FAR[2] / (N - 1), 1), ('mid', mid, 2.5, 1), ('near', near, .5, 1)):
        gy, gx = np.gradient(pic, c); l = np.clip((.55 * -gx + .55 * gy + .62) / np.sqrt(1 + gx * gx + gy * gy), 0, 1); col = np.stack([l * .8 + .15] * 3, -1); col[pic < 0] = [.1, .25, .35]; hi = smooth(1300, 1500, pic)[..., None]; col = col * (1 - hi * .5) + hi * .5 * l[..., None]; Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(OUT / f'{name}.png')

if __name__ == '__main__':
    got = build(); pack(*got); np.savez_compressed(OUT / 'land.npz', far=got[0], mid=got[1], near=got[2], see=got[3], wet=got[4])
    if SEE: maps(*got[:4])
