"""Flyby: what the cars and the planes share. A painted curve falls a block at a time, in terraces wider than the kit's own smoothing reaches, and shows as stripes in the sun.
So paint, glass and cloth take their slope from the whole body, rounded off. `rounds(scene, names)` switches that on; call it just before `finish`."""
import numpy as np
from scipy.ndimage import gaussian_filter

def rounds(s, names, reach=(3.5, 3.5, 5), above=None):
    """names: the materials that take a rounded slope. reach: how far to look, in blocks. A hollow thing can say what it's a shell of in `v.whole`, as (x, y, z). above: leave alone whatever is lower than this, in metres."""
    plain = s.clean
    def clean(lights):
        out = plain(lights); ids = [s.id[m] for m in names if m in s.id]
        for i, v in enumerate(s.vols):
            if not v.soft: continue
            P = 16; full = np.pad(np.asarray(getattr(v, 'whole', (v.a > 0).transpose(2, 1, 0)), np.float32), P); m = np.nonzero(s.q[:, 0] == i)[0]
            if not len(m): continue
            f = gaussian_filter(full, reach); g = np.stack(np.gradient(f), -1); Q = s.q[m]; ax = Q[:, 1] // 2; sg = Q[:, 1] % 2; N = np.arange(len(m)); c = np.zeros((len(m), 3))
            c[N, ax] = Q[:, 2] + sg; c[N, (ax + 1) % 3] = Q[:, 3] + Q[:, 5] / 2; c[N, (ax + 2) % 3] = Q[:, 4] + Q[:, 6] / 2; k = np.clip(np.floor(c).astype(int) + P, 0, np.array(full.shape) - 1); n = -g[k[:, 0], k[:, 1], k[:, 2]]; long = np.linalg.norm(n, axis=1, keepdims=True); n /= np.maximum(long, 1e-6)
            face = np.zeros((len(m), 3)); face[N, ax] = sg * 2 - 1; use = (long[:, 0] > .004) & np.isin(Q[:, 7], ids) & ((n * face).sum(1) > -.2)
            if above is not None: use &= (c[:, 1] + v.lo[1]) * v.vx > above
            s.bend[m[use]] = n[use]
        return out
    s.clean = clean
