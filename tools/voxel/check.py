"""The report card. Every room gets it whenever it is built; it only speaks up about things worth looking at.

    python tools/voxel/check.py tools/<game>/<room>.py                               # one room, in seconds
    python tools/voxel/check.py tools/<game>/<room>.py src/games/<game>/scene/x.ts   # and every camera written as shot([x, y, z] in that file
"""
import os, re, runpy, sys
import numpy as np

TRIANGLES = 300_000; NEAR = .25      # what an ordinary laptop draws comfortably; how close a camera may come to anything solid

def skin(v):
    """The middle of every block with an open side, in room space. Grids are stored z, y, x."""
    g = v.a > 0; i = np.argwhere(g); p = np.pad(g, 1); k = i + 1; e = np.zeros(len(i), bool)
    for a in range(3):
        for d in (-1, 1): q = k.copy(); q[:, a] += d; e |= ~p[q[:, 0], q[:, 1], q[:, 2]]
    x = (i[e][:, ::-1] + .5 + np.array(v.lo)) * v.vx; t = np.radians(v.turn); c, n = np.cos(t), np.sin(t)
    return np.stack([x[:, 0] * c + x[:, 2] * n + v.at[0], x[:, 1] + v.at[1], -x[:, 0] * n + x[:, 2] * c + v.at[2]], 1)
def inside(s, p):
    """Which block object, if any, has a solid block at this point."""
    for i, v in enumerate(s.vols):
        t = np.radians(v.turn); d = np.array(p, float) - v.at; x = np.array([d[0] * np.cos(t) - d[2] * np.sin(t), d[1], d[0] * np.sin(t) + d[2] * np.cos(t)]); k = np.floor(x / v.vx).astype(int) - v.lo
        if (k >= 0).all() and (k < v.n).all():
            m = v.a[k[2], k[1], k[0]]
            if m and not s.mats[list(s.mats)[m - 1]].get('glow'): return i
    return None
def near(s, shots):
    """shots: (what to call it, [points]). A camera, or the straight line between two."""
    from scipy.spatial import cKDTree
    if not shots: return []
    solid = cKDTree(np.concatenate([skin(v) for v in s.vols] + [m.p for _, m, _ in s.meshes])); out = []
    for name, ps in shots:
        P = np.array(ps, float); P = P if len(P) == 1 else P[0] + (P[1] - P[0]) * np.linspace(0, 1, 40)[:, None]; d, _ = solid.query(P); j = d.argmin()
        if d[j] < NEAR: out.append(f'camera {name} is {d[j]:.2f} m from something solid at {P[j].round(2).tolist()}')
    return out
def fighting(s):
    """Two surfaces in exactly the same place flicker. Finds where one piece's face lies in another's."""
    P, _, q = s.corners(); c = P.mean(1); n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; off = (c * n).sum(1); size = np.linalg.norm(P[:, 2] - P[:, 0], axis=1); out = {}
    from scipy.spatial import cKDTree
    t = cKDTree(c)
    for i, j in t.query_pairs(.03, output_type='ndarray'):
        if q[i, 0] == q[j, 0] or q[i, 7] == q[j, 7] or n[i] @ n[j] < .999 or abs(off[i] - (c[j] @ n[i])) > 4e-4: continue
        e = [P[i, 1] - P[i, 0], P[i, 2] - P[i, 1]]; g = [P[j, 1] - P[j, 0], P[j, 2] - P[j, 1]]   # side by side in one plane is fine: only outlines that overlap can flicker
        if all(abs((c[j] - c[i]) @ u) < (u @ u + sum(abs(w @ u) for w in g)) / 2 - 1e-4 * np.sqrt(u @ u) - 1e-9 for u in e): k = tuple(sorted((int(q[i, 0]), int(q[j, 0])))); out.setdefault(k, []).append(c[i])
    return {k: (len(v), np.mean(v, 0)) for k, v in out.items() if len(v) > 6}

def report(s, baked=False):
    """Returns what is worth looking at. Prints it too."""
    bad = []; n = 2 * len(s.q) + sum(len(m.i) for _, m, _ in s.meshes)
    if not baked:
        if n > TRIANGLES:
            k = np.bincount(s.q[:, 0], minlength=len(s.vols)); top = np.argsort(-k)[:3]; bad.append(f'{n:,} triangles is a lot (aim for under {TRIANGLES:,}). The heaviest pieces are number ' + ', '.join(f'{i} ({2 * k[i]:,}, blocks of {s.vols[i].vx * 100:g} cm)' for i in top) + ': bigger blocks there would help most')
        if s.H > 8192: bad.append(f'the colour picture is {s.W}x{s.H}: too tall for some computers. Use bigger blocks on the largest plain surfaces')
        for l in s.lamps:
            i = inside(s, np.array(l['at'], float) + np.array(l['to'], float) / (np.linalg.norm(l['to']) + 1e-9) * .004)
            if i is not None and l['kind'] != 'point': bad.append(f"a {l['kind']} lamp in '{l['group']}' at {[round(float(x), 2) for x in l['at']]} is buried in piece {i}, so its light is lost")
        bad += near(s, [(k, [v['at']]) for k, v in s.shots.items()])
        for (a, b), (k, c) in sorted(fighting(s).items(), key=lambda x: -x[1][0])[:6]: bad.append(f'pieces {a} and {b} have surfaces in exactly the same place near {c.round(2).tolist()} ({k} spots): they will flicker. Move one by half a block')
    else:
        d = {g: np.load(f'{s.cache()}/{g}.npz') for g in ['base'] + s.groups() if os.path.exists(f'{s.cache()}/{g}.npz')}; r, i, j = s.cells(); on = s.cell[:, 0] > 0; q = s.q[r]; tot = sum(x['light'] @ np.array([.2126, .7152, .0722]) for x in d.values())[q[:, 12] + 1 + j, q[:, 11] + 1 + i]; ar = s.cell[:, 0] * np.array([v.vx for v in s.vols])[q[:, 0]] ** 2; mid = np.median(tot[on])
        dark = on & (tot < mid * 1e-3); share = ar[dark].sum() / ar[on].sum()
        if share > .2: bad.append(f'{share * 100:.0f}% of what could be seen gets no light at all. Fine inside cupboards; otherwise something is sealed off')
        # smooth things whose corners are all buried, or that are too long for the few corners they have
        W = np.array([.2126, .7152, .0722]); V = getattr(s, 'lit_verts', np.zeros((0, 3))); V = V[:, :3] @ W + V[:, 3:].sum(1); o = 0
        for m, x, _ in s.meshes:
            name = list(s.mats)[m - 1]
            if s.mats[name].get('glass'): continue
            v = V[o:o + len(x.p)]; o += len(x.p); a, b, c = (x.p[x.i[:, k]] for k in range(3)); g = np.linalg.norm(np.cross(b - a, c - a), axis=1); k = g[(v[x.i].mean(1) < mid * .002)].sum() / (g.sum() + 1e-12)
            if k > .6 and not s.mats[name].get('glow'): bad.append(f'{k * 100:.0f}% of a smooth {name} piece near {x.p.mean(0).round(2).tolist()} is black: its ends are buried in something, so it catches no light. Use bar() or pipe() and stop at the surface. If it is a lid or a disc, write its outline from the rim inwards, or it faces down')
        # blotches: light that jumps between neighbours on flat surfaces, after cleaning, where it should glide
        L = s.last[..., :3] @ np.array([.2126, .7152, .0722]) if getattr(s, 'last', None) is not None else None
        if L is not None:
            y, x = q[:, 12] + 1 + j, q[:, 11] + 1 + i; big = on & (s.nu[r] > 8) & (s.nv[r] > 8) & (i > 1) & (j > 1) & (i < s.nu[r] - 2) & (j < s.nv[r] - 2) & (tot > mid * .05); y, x = y[big], x[big]
            if len(y) > 200:
                lap = np.abs(4 * L[y, x] - L[y - 1, x] - L[y + 1, x] - L[y, x - 1] - L[y, x + 1]) / (4 * L[y, x] + 1e-9); b = float(np.median(lap)) * 100; print(f'[{s.name}] blotchiness {b:.2f}% (under 1.5 is clean)', flush=True)
                if b > 1.5 and not s.draft: bad.append(f'the light is still blotchy ({b:.1f}%). Bake with more samples: `python {os.path.basename(sys.argv[0])} 256`')
    for b in bad: print(f'[{s.name}] LOOK AT: {b}', flush=True)
    if not bad: print(f'[{s.name}] nothing to look at' + ('' if baked else f': {n:,} triangles, {len(s.vols)} pieces, {len(s.lamps)} lamps'), flush=True)
    return bad

if __name__ == '__main__':
    room, *files = sys.argv[1:]; sys.path.insert(0, os.path.dirname(os.path.abspath(room))); sys.argv = [room, 'check']; s = runpy.run_path(room, run_name='__main__')['s']; shots = []
    for f in files:
        for ln, l in enumerate(open(f).read().split('\n'), 1):
            at = [[float(a) for a in m.groups()] for m in re.finditer(r'shot\(\[([-\d.]+), ([-\d.]+), ([-\d.]+)\]', l)]; shots += [(f'on line {ln}', [a]) for a in at] + [(f'moving, on line {ln} (ignore this if they are separate shots),', [a, b]) for a, b in zip(at, at[1:])]
    bad = near(s, shots); [print(f'[{s.name}] LOOK AT: {b}') for b in bad]; print(f'[{s.name}] {len(shots)} camera positions and moves checked') if files else None
