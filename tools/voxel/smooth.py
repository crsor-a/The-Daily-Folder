"""The few things that aren't blocks: glass, china, cutlery, flames, anything thinner than a block. Plain triangle meshes."""
import numpy as np

class Mesh:
    def __init__(s, p, n, i): s.p = np.asarray(p, np.float32).reshape(-1, 3); s.n = np.asarray(n, np.float32).reshape(-1, 3); s.i = np.asarray(i, np.int32).reshape(-1, 3)
    def move(s, at=(0, 0, 0), turn=0.0, scale=1.0, tilt=0.0):
        """turn about y, then place. tilt about x first. scale may be one number or three."""
        k = np.broadcast_to(np.array(scale, float), 3); a, t = np.radians(turn), np.radians(tilt); T = np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]]); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]) @ T
        n = s.n / k; n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); return Mesh((s.p * k) @ R.T + np.array(at), n @ R.T, s.i)
def join(ms):
    o = np.cumsum([0] + [len(m.p) for m in ms]); return Mesh(np.concatenate([m.p for m in ms]), np.concatenate([m.n for m in ms]), np.concatenate([m.i + q for m, q in zip(ms, o)]))
def lathe(profile, seg=32, sharp=40.0):
    """Spins (radius, height) points about y. A corner sharper than `sharp` degrees gets a crisp edge."""
    P = np.array(profile, float); runs = [[0]]
    for i in range(1, len(P)):
        runs[-1].append(i)
        if i < len(P) - 1:
            a, b = P[i] - P[i - 1], P[i + 1] - P[i]; c = a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-12)
            if np.degrees(np.arccos(np.clip(c, -1, 1))) > sharp: runs.append([i])
    t = np.arange(seg + 1) / seg * 2 * np.pi; ms = []
    for r in runs:
        q = P[r]; d = np.gradient(q, axis=0) if len(q) > 1 else q; nr = np.stack([d[:, 1], -d[:, 0]], 1); nr /= np.maximum(np.linalg.norm(nr, axis=1, keepdims=True), 1e-9)
        p = np.stack([q[:, 0, None] * np.cos(t), np.repeat(q[:, 1, None], seg + 1, 1), q[:, 0, None] * np.sin(t)], -1); n = np.stack([nr[:, 0, None] * np.cos(t), np.repeat(nr[:, 1, None], seg + 1, 1), nr[:, 0, None] * np.sin(t)], -1)
        k = np.arange(len(r) - 1)[:, None] * (seg + 1) + np.arange(seg); k = k.ravel(); f = np.concatenate([np.stack([k, k + seg + 1, k + 1], 1), np.stack([k + 1, k + seg + 1, k + seg + 2], 1)]); ms.append(Mesh(p, n, f))
    return join(ms)
def slab(outline, y0, y1, bevel=0.0):
    """A flat shape cut from a board: outline is (x, z) points going round, seen from above."""
    O = np.array(outline, float); c = O.mean(0); a = 0.5 * np.sum(O[:, 0] * np.roll(O[:, 1], -1) - np.roll(O[:, 0], -1) * O[:, 1]); O = O if a < 0 else O[::-1]
    e = np.roll(O, -1, 0) - np.roll(O, 1, 0); out = np.stack([-e[:, 1], e[:, 0]], 1); out /= np.linalg.norm(out, axis=1, keepdims=True); m = len(O); I = O - out * bevel; ms = []
    def ring(A, ya, B, yb, na, nb):
        p = np.concatenate([np.stack([A[:, 0], np.full(m, ya), A[:, 1]], 1), np.stack([B[:, 0], np.full(m, yb), B[:, 1]], 1)]); k = np.arange(m); j = (k + 1) % m; ms.append(Mesh(p, np.concatenate([na, nb]), np.concatenate([np.stack([k, k + m, j], 1), np.stack([j, k + m, j + m], 1)])))
    side = np.stack([out[:, 0], np.zeros(m), out[:, 1]], 1); up = np.tile([0., 1, 0], (m, 1)); ring(O, y0, O, y1 - bevel, side, side)
    if bevel: ring(O, y1 - bevel, I, y1, side, up)
    for y, s, X in ((y1, 1, I), (y0, -1, O)):
        p = np.concatenate([np.stack([X[:, 0], np.full(m, y), X[:, 1]], 1), [[c[0], y, c[1]]]]); k = np.arange(m); j = (k + 1) % m; f = np.stack([k, np.full(m, m), j], 1); ms.append(Mesh(p, np.tile([0., s, 0], (m + 1, 1)), f if s > 0 else f[:, ::-1]))
    return join(ms)
def block(lo, hi):
    lo, hi = np.array(lo, float), np.array(hi, float); ms = []
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3
        for s in (0, 1):
            p = np.zeros((4, 3)); p[:, a] = (lo, hi)[s][a]; p[:, b] = [lo[b], hi[b], hi[b], lo[b]]; p[:, c] = [lo[c], lo[c], hi[c], hi[c]]; n = np.zeros((4, 3)); n[:, a] = 2 * s - 1; f = np.array([[0, 1, 2], [0, 2, 3]]); ms.append(Mesh(p, n, f if s else f[:, ::-1]))
    return join(ms)
def rod(a, b, r, r1=None, seg=12):
    """A round bar from a to b."""
    a, b = np.array(a, float), np.array(b, float); d = b - a; l = np.linalg.norm(d); y = d / l; x = np.cross(y, [0, 0, 1.] if abs(y[2]) < .9 else [1., 0, 0]); x /= np.linalg.norm(x); z = np.cross(x, y); r1 = r if r1 is None else r1
    m = lathe([(0, 0), (r, 0), (r1, l), (0, l)], seg); R = np.stack([x, y, z], 1); return Mesh(m.p @ R.T + a, m.n @ R.T, m.i)
