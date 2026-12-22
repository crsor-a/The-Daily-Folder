"""How close does each cutscene camera come to anything solid? Run it after moving furniture: `python tools/crawford/cameras.py reception` (or dining).
It reads the positions out of stage.ts and checks each one, and the straight line to the next one written on the same line. Neighbours aren't always one
camera move, so a warning that says "between" may not matter. One that says "at" always does."""
import os, re, runpy, sys
import numpy as np
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__)); STAGE = os.path.join(HERE, '../../src/games/crawford/scene/stage.ts'); NEAR = .25
room = sys.argv[1]; sys.argv = [os.path.join(HERE, room + '.py'), 'check']; s = runpy.run_path(sys.argv[0], run_name='__main__')['s']

def skin(v):
    """The middle of every block with an open side, in room space. Grids are stored z, y, x."""
    g = v.a > 0; i = np.argwhere(g); p = np.pad(g, 1); k = i + 1; e = np.zeros(len(i), bool)
    for a in range(3):
        for d in (-1, 1): q = k.copy(); q[:, a] += d; e |= ~p[q[:, 0], q[:, 1], q[:, 2]]
    x = (i[e][:, ::-1] + .5 + np.array(v.lo)) * v.vx; t = np.radians(v.turn); c, n = np.cos(t), np.sin(t)
    return np.stack([x[:, 0] * c + x[:, 2] * n + v.at[0], x[:, 1] + v.at[1], -x[:, 0] * n + x[:, 2] * c + v.at[2]], 1)

solid = cKDTree(np.concatenate([skin(v) for v in s.vols] + [m.p for _, m, _ in s.meshes])); bad = 0
for ln, l in enumerate(open(STAGE).read().split('\n'), 1):
    at = [np.array([float(a) for a in m.groups()]) for m in re.finditer(r'shot\(\[([-\d.]+), ([-\d.]+), ([-\d.]+)\]', l)]
    for a, b in [(a, a) for a in at] + list(zip(at, at[1:])):
        P = a + (b - a) * np.linspace(0, 1, 40)[:, None]; d, _ = solid.query(P); j = d.argmin()
        if d[j] < NEAR: bad += 1; print(f'{room}: line {ln}, {"at" if a is b else "between"} {a}{"" if a is b else f" and {b}"}: {d[j]:.2f} m from something at {P[j].round(2)}')
print(f'{room}: {bad} to look at')
