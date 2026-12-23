"""Blocks: describe a shape in metres, get flat rectangles back.

Axes are three.js's own: +x right, +y up, -z ahead. A Vol is a box of blocks; each block is one byte saying which
material it is. Nothing here knows about colour: that is worked out in the browser, block by block.
"""
import ctypes, os, subprocess, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))

def _lib():
    so = os.path.join(tempfile.gettempdir(), f'voxmesh-{os.getuid()}-{int(os.path.getmtime(HERE + "/mesh.c"))}.so')
    if not os.path.exists(so): subprocess.check_call(['gcc', '-O2', '-shared', '-fPIC', '-o', so, HERE + '/mesh.c'])
    l = ctypes.CDLL(so); l.merge.restype = l.cells.restype = ctypes.c_long; return l
L = _lib()

class Vol:
    """lo, hi: corners in metres. vx: block size. shell: a room seen from inside (its outer skin is never drawn).
    turn/at: a loose object's own angle (degrees about y) and place, so it sits off the room's grid.
    light: how fine the baked light is, in metres; colour is always one per block.
    part: '' for the fixed room, or the name of a piece that moves by itself (a door).
    soft: for curved, upholstered things. Light is shared round corners within this many metres, so a curve made of steps is lit like a curve."""
    def __init__(s, lo, hi, vx, shell=False, turn=0.0, at=(0, 0, 0), part='', bottom=False, light=.04, soft=0.0):
        s.lo = np.round(np.array(lo, float) / vx).astype(int); hi = np.round(np.array(hi, float) / vx).astype(int)
        s.n = hi - s.lo; s.vx = vx; s.shell = shell; s.turn = turn; s.at = np.array(at, float); s.part = part; s.bottom = bottom; s.soft = soft; s.L = max(1, round(light / vx)); s.coarse = False
        s.a = np.zeros((s.n[2], s.n[1], s.n[0]), np.uint8); s.id = {}
    def _m(s, mat):
        """Materials go by name. None or 0 is air."""
        if isinstance(mat, str) and mat not in s.id: raise KeyError(f'no material called "{mat}"')
        return s.id[mat] if isinstance(mat, str) else mat or 0
    def _r(s, lo, hi):
        a = np.clip(np.round(np.array(lo, float) / s.vx - s.lo + 1e-6).astype(int), 0, s.n); b = np.clip(np.round(np.array(hi, float) / s.vx - s.lo + 1e-6).astype(int), 0, s.n); return np.minimum(a, b), np.maximum(a, b)
    def box(s, lo, hi, mat):
        a, b = s._r(lo, hi); s.a[a[2]:b[2], a[1]:b[1], a[0]:b[0]] = s._m(mat); return s
    def fill(s, mat): s.a[:] = s._m(mat); return s
    def cut(s, lo, hi): return s.box(lo, hi, 0)
    def fn(s, lo, hi, f, mat, only=None):
        """Fills blocks whose centre satisfies f(x, y, z). only: just those already this material."""
        a, b = s._r(lo, hi)
        if (b <= a).any(): return s
        z, y, x = np.ogrid[a[2]:b[2], a[1]:b[1], a[0]:b[0]]; c = [(q + .5 + o) * s.vx for q, o in ((x, s.lo[0]), (y, s.lo[1]), (z, s.lo[2]))]
        m = np.broadcast_to(f(*c), tuple(b[::-1] - a[::-1])); t = s.a[a[2]:b[2], a[1]:b[1], a[0]:b[0]]
        if only is not None: m = m & (t == s._m(only))
        t[m] = s._m(mat); return s
    def cyl(s, c, r, y0, y1, mat, r1=None):
        r1 = r if r1 is None else r1; R = max(r, r1) + s.vx
        return s.fn((c[0] - R, y0, c[1] - R), (c[0] + R, y1, c[1] + R), lambda x, y, z: (x - c[0]) ** 2 + (z - c[1]) ** 2 < (r + (r1 - r) * (y - y0) / max(y1 - y0, 1e-6)) ** 2, mat)
    def tube(s, c, r, thick, y0, y1, mat):
        return s.fn((c[0] - r - .1, y0, c[1] - r - .1), (c[0] + r + .1, y1, c[1] + r + .1), lambda x, y, z: np.abs(np.hypot(x - c[0], z - c[1]) - r) < thick / 2, mat)
    def ball(s, c, r, mat):
        r = np.broadcast_to(np.array(r, float), 3); return s.fn(np.array(c) - r - s.vx, np.array(c) + r + s.vx, lambda x, y, z: ((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2 < 1, mat)
    def rects(s, maxlen=250):
        a = np.ascontiguousarray(s.a); n = (ctypes.c_int * 3)(*[int(q) for q in s.n]); p = a.ctypes.data_as(ctypes.c_void_p)
        k = L.merge(p, n, int(s.shell), maxlen, None, ctypes.c_long(0)); out = np.zeros((max(k, 1), 8), np.int16)
        L.merge(p, n, int(s.shell), maxlen, out.ctypes.data_as(ctypes.c_void_p), ctypes.c_long(k)); out = out[:k]
        if not s.shell and not s.bottom: out = out[~((out[:, 0] == 2) & (out[:, 1] == 0))]   # nobody sees the underside of a chair leg
        return out
    def cells(s, rects):
        """For every light cell of every rectangle: exposed blocks, and the box round them."""
        a = np.ascontiguousarray(s.a); r = np.ascontiguousarray(rects.astype(np.int16)); n = (ctypes.c_int * 3)(*[int(q) for q in s.n]); lo = (ctypes.c_int * 3)(*[int(q) for q in s.lo]); p = lambda x: x.ctypes.data_as(ctypes.c_void_p)
        k = L.cells(p(a), n, int(s.shell), p(r), ctypes.c_long(len(r)), lo, s.L, None); out = np.zeros((k, 5), np.int16); L.cells(p(a), n, int(s.shell), p(r), ctypes.c_long(len(r)), lo, s.L, p(out)); return out.astype(np.int32)
    def matrix(s):
        t = np.radians(s.turn); c, q = np.cos(t), np.sin(t); return np.array([[c, 0, q], [0, 1, 0], [-q, 0, c]]), s.at
