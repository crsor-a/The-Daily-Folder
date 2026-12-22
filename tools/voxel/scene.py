"""A room: blocks, smooth things and lamps in; pictures of light and a small list of rectangles out.

    s = Scene('reception', 'public/crawford', materials)
    v = s.vol(lo, hi, .01); v.box(...)                  # see vox.py
    s.smooth('porcelain', lathe([...]).move(at))        # see smooth.py
    s.lamp('base', 'area', at, to=..., size=(.1, .1), lumens=300, kelvin=2700)
    s.finish(samples=128)

Colour is one dot per block, painted in the browser. Light is baked here on its own coarser grid (about 4 cm), per group:
'base' in colour, then up to four more in brightness only, so each can flicker or switch on its own.
"""
import ctypes, gzip, io, json, os, sys, time
import numpy as np
from vox import L as LIB, Vol

LUM = np.array([.2126, .7152, .0722]); MU = 400.0      # the light pictures' curve: fine steps in the dark, coarse ones in the bright
def encode(x): return np.log1p(np.clip(x, 0, 1) * MU) / np.log1p(MU)
def kelvin(k):
    """Lamp colour, linear, brightest channel 1."""
    t = k / 100; r = 255 if t <= 66 else 329.7 * (t - 60) ** -0.1332; g = 99.47 * np.log(t) - 161.12 if t <= 66 else 288.12 * (t - 60) ** -0.0755; b = 255 if t >= 66 else 0 if t <= 19 else 138.52 * np.log(t - 10) - 305.04
    return (np.clip([r, g, b], 0, 255) / 255) ** 2.2
WHITE = 3300      # what the camera calls white: lamps a little under this look creamy, not orange
def lampcol(k): c = kelvin(k) / kelvin(WHITE) ** .92; return tuple(float(x) for x in c / (c @ LUM))
def linear(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def shelves(w, h, group, W):
    """Packs tiles tightly, each kind of thing near its own kind, so blurry distant blocks only blur into their neighbours."""
    o = np.lexsort((-w, -h, group)); i32 = lambda a: np.ascontiguousarray(a, np.int32); a, b, x, y = i32(w[o]), i32(h[o]), np.zeros(len(w), np.int32), np.zeros(len(w), np.int32); p = lambda k: k.ctypes.data_as(ctypes.c_void_p); H = LIB.pack(int(W), len(w), p(a), p(b), p(x), p(y))
    X, Y = np.zeros(len(w), int), np.zeros(len(w), int); X[o], Y[o] = x, y; return X, Y, (H + 3) // 4 * 4

class Scene:
    def __init__(s, name, out, mats):
        s.name, s.out = name, out; s.mats = mats; s.id = {m: i + 1 for i, m in enumerate(mats)}; s.vols = []; s.meshes = []; s.lamps = []; s.hide = {}; s.probes = None; s.extra = {}; s.sky = (0, 0, 0)
    def vol(s, *a, **k): v = Vol(*a, **k); s.vols.append(v); return v
    def smooth(s, mat, mesh, part=''):
        """A smooth thing. Triangles wound the wrong way round are turned over first, or the bake would light their undersides."""
        i, p = mesh.i, mesh.p; g = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); back = (g * mesh.n[i].mean(1)).sum(1) < 0; mesh.i = np.where(back[:, None], i[:, ::-1], i); s.meshes.append((s.id[mat], mesh, part))
    def lamp(s, group, kind, at, to=(0, -1, 0), size=.05, lumens=100, kelvin_=2700, colour=None, angle=60, blend=.6): s.lamps.append(dict(group=group, kind=kind, at=at, to=to, size=size, lm=lumens, col=colour or (lampcol(kelvin_) if group == 'base' else (1, 1, 1)), angle=angle, blend=blend))
    def grid(s, lo, hi, step): s.probes = (np.array(lo, float), np.array(hi, float), np.array(step, float)); s.pn = np.round((s.probes[1] - s.probes[0]) / s.probes[2]).astype(int) + 1

    def pack(s, W=2048, LW=1024):
        assert len(s.vols) <= 64, 'at most 64 separate block objects in a room'
        R = []; C = []
        for i, v in enumerate(s.vols):
            r = v.rects(); r = r[np.lexsort((r[:, 2], r[:, 3], r[:, 1], r[:, 0]))]; R.append(np.concatenate([np.full((len(r), 1), i, np.int16), r], 1)); C.append(v.cells(r))
        q = np.concatenate(R).astype(int); s.cell = np.concatenate(C); N = len(q); I = np.arange(N); a = q[:, 1] // 2; lo = np.array([v.lo for v in s.vols])[q[:, 0]]; L = np.array([v.L for v in s.vols])[q[:, 0]]
        f = lambda k, ax: (np.floor_divide(q[:, k] + lo[I, ax], L), np.floor_divide(q[:, k] + q[:, k + 2] - 1 + lo[I, ax], L)); (u0, u1), (v0, v1) = f(3, (a + 1) % 3), f(4, (a + 2) % 3); s.nu, s.nv, s.u0, s.v0, s.L = u1 - u0 + 1, v1 - v0 + 1, u0, v0, L
        area = ((q[:, 5] + 2) * (q[:, 6] + 2)).sum(); W = 4096 if area > 2048 * 2600 else W; x, y, H = shelves(q[:, 5] + 2, q[:, 6] + 2, q[:, 7], W); LW = 2048 if ((s.nu + 2) * (s.nv + 2)).sum() > 1024 * 1100 else LW; lx, ly, LH = shelves(s.nu + 2, s.nv + 2, np.zeros(N), LW)
        s.q = np.concatenate([q, np.stack([x, y, lx, ly], 1)], 1); s.W, s.H, s.LW, s.LH = W, H, LW, LH
        print(f'[{s.name}] {N} rectangles, {2 * N} triangles, colour {W}x{H}, light {LW}x{LH} ({len(s.cell)} cells), smooth triangles {sum(len(m.i) for _, m, _ in s.meshes)}', flush=True)
        dots = np.bincount(q[:, 0], q[:, 5] * q[:, 6], len(s.vols)); many = np.bincount(q[:, 0], minlength=len(s.vols))
        for what, k in (('most rectangles', many), ('most colour', dots)): print(f'   {what}:', ', '.join(f'#{i} {s.vols[i].vx * 100:g}cm {k[i] / 1000:.0f}k' for i in np.argsort(-k)[:7]))
    def cells(s):
        """One entry per light cell: its rectangle and its place inside that rectangle's tile."""
        n = s.nu * s.nv; r = np.repeat(np.arange(len(n)), n); k = np.arange(len(r)) - np.repeat(np.cumsum(n) - n, n); return r, k % s.nu[r], k // s.nu[r]
    def corners(s):
        """Every light cell as a small square covering just the blocks that show, and the one dot of the light picture it fills."""
        r, i, j = s.cells(); on = s.cell[:, 0] > 0; r, i, j, e = r[on], i[on], j[on], s.cell[on]; q = s.q[r]; N = len(q); I = np.arange(N); a = q[:, 1] // 2; sg = q[:, 1] % 2; b, c = (a + 1) % 3, (a + 2) % 3; P = np.zeros((N, 4, 3)); T = np.zeros((N, 4, 2))
        for k, (du, dv) in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): P[I, k, a] = q[:, 2] + sg; P[I, k, b] = e[:, 1 + du]; P[I, k, c] = e[:, 3 + dv]; T[:, k] = np.stack([q[:, 11] + 1 + i + du, q[:, 12] + 1 + j + dv], 1)
        for k, v in enumerate(s.vols):
            m = q[:, 0] == k; M, t = v.matrix(); P[m] = ((P[m] + v.lo) * v.vx) @ M.T + t
        f = sg == 0; P[f] = P[f][:, ::-1]; T[f] = T[f][:, ::-1]; return P, T, q
    def probe_cubes(s):
        lo, hi, st = s.probes; n = s.pn; z, y, x = np.meshgrid(*[np.arange(k) for k in n[::-1]], indexing='ij')
        return lo + np.stack([x, y, z], -1).reshape(-1, 3) * st

    def bake(s, samples, groups=None):
        import bpy
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; img = bpy.data.images.new('light', s.LW, s.LH, alpha=False, float_buffer=True); img.colorspace_settings.name = 'Non-Color'
        P, T, q = s.corners(); T = T / [s.LW, s.LH]; mats = {}
        def material(name, image):
            m = s.mats[name]; mt = bpy.data.materials.new(name); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); c = np.mean([linear(h) for h in m['c']], 0) * (.55 if m.get('metal') else 1); d.inputs[0].default_value = (*[float(min(x, .85)) for x in c], 1); o = nt.nodes.new('ShaderNodeOutputMaterial'); sh = d.outputs[0]
            if m.get('glow'):   # a lampshade: solid to look at, but its own lamp shines through it
                p = nt.nodes.new('ShaderNodeLightPath'); t = nt.nodes.new('ShaderNodeBsdfTransparent'); x = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(p.outputs['Is Shadow Ray'], x.inputs[0]); nt.links.new(sh, x.inputs[1]); nt.links.new(t.outputs[0], x.inputs[2]); sh = x.outputs[0]
            nt.links.new(sh, o.inputs[0]); t = nt.nodes.new('ShaderNodeTexImage'); t.image = image; nt.nodes.active = t; return mt
        def obj(name, p, idx, mi, uv=None, image=img, smooth=False):
            me = bpy.data.meshes.new(name); k = idx.shape[1]; me.vertices.add(len(p)); me.vertices.foreach_set('co', p.astype(np.float32).ravel()); me.loops.add(idx.size); me.loops.foreach_set('vertex_index', idx.astype(np.int32).ravel()); me.polygons.add(len(idx)); me.polygons.foreach_set('loop_start', np.arange(len(idx), dtype=np.int32) * k)
            if uv is not None: me.uv_layers.new(name='uv').data.foreach_set('uv', uv.astype(np.float32).ravel())
            used = np.unique(mi); names = list(s.mats); re = np.zeros(256, np.int32)
            for j, m in enumerate(used): key = (names[m - 1], image.name); mats.setdefault(key, None); mats[key] = mats[key] or material(names[m - 1], image); me.materials.append(mats[key]); re[m] = j
            me.polygons.foreach_set('material_index', re[mi]); me.update()
            if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(idx), bool))
            ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob
        parts = np.array([v.part for v in s.vols]); obs = {}
        for part in sorted(set(parts)):
            m = np.isin(q[:, 0], np.nonzero(parts == part)[0]); n = m.sum(); obs[part] = obj('blocks' + part, P[m].reshape(-1, 3), np.arange(n * 4).reshape(-1, 4), q[m, 7], T[m].reshape(-1, 2))
        sm = [(m, x) for m, x, _ in s.meshes if not s.mats[list(s.mats)[m - 1]].get('glass')]; vob = None
        if sm:
            off = np.cumsum([0] + [len(x.p) for _, x in sm]); vob = obj('smooth', np.concatenate([x.p for _, x in sm]), np.concatenate([x.i + o for (_, x), o in zip(sm, off)]), np.concatenate([np.full(len(x.i), m) for m, x in sm]), smooth=True); vob.data.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); vob.data.color_attributes.active_color_index = 0
        pob = None
        if s.probes:
            c = s.probe_cubes(); k = len(c); pimg = bpy.data.images.new('probe', 6 * 4, k * 4, alpha=False, float_buffer=True); pimg.colorspace_settings.name = 'Non-Color'; r = .01; pp = []; pu = []
            for f in range(6):
                a = f // 2; b, d = (a + 1) % 3, (a + 2) % 3; e = np.zeros((4, 3)); e[:, a] = r * (2 * (f % 2) - 1); e[:, b] = [-r, r, r, -r]; e[:, d] = [-r, -r, r, r]; uv = np.array([[0, 0], [1, 0], [1, 1], [0, 1.]]) * 4 + [f * 4, 0]
                if f % 2 == 0: e, uv = e[::-1], uv[::-1]
                pp.append(c[:, None] + e); pu.append(uv[None] + np.stack([np.zeros(k), np.arange(k) * 4], 1)[:, None])
            pob = obj('probes', np.concatenate(pp).reshape(-1, 3), np.arange(k * 24).reshape(-1, 4), np.full(k * 6, 1), np.concatenate(pu).reshape(-1, 2) / [24, k * 4], pimg); pob.visible_diffuse = pob.visible_glossy = pob.visible_transmission = pob.visible_shadow = pob.visible_volume_scatter = False
        lob = []
        for l in s.lamps:
            kind = {'area': 'AREA', 'point': 'POINT', 'spot': 'SPOT'}[l['kind']]; d = bpy.data.lights.new('l', kind); d.energy = l['lm']; d.color = l['col']
            if kind == 'AREA': d.shape = 'RECTANGLE'; d.size, d.size_y = np.broadcast_to(l['size'], 2)
            else: d.shadow_soft_size = l['size']
            if kind == 'SPOT': d.spot_size = np.radians(l['angle']); d.spot_blend = l['blend']
            o = bpy.data.objects.new('l', d); o.location = l['at']; from mathutils import Vector; o.rotation_euler = Vector(l['to']).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); lob.append((l['group'], o))
        wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes['Background']
        sc.render.engine = 'CYCLES'; C = sc.cycles; C.device = 'CPU'; C.max_bounces = 6; C.diffuse_bounces = 5; C.use_denoising = False; C.sample_clamp_indirect = 2.5; C.use_adaptive_sampling = False; b = sc.render.bake; b.margin = 0; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False
        out = {}; os.makedirs(s.cache(), exist_ok=True)
        for g in ['base'] + s.groups():
            if groups and g not in groups: continue
            t = time.time(); bg.inputs[0].default_value = (*(s.sky if g == 'base' else (0, 0, 0)), 1)
            for h, o in lob: o.hide_render = h != g
            gone = s.hide.get(g, [])
            for p, o in obs.items(): o.hide_render = p in gone and p != ''
            def run(o, n, **k):
                bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; C.samples = n; bpy.ops.object.bake(type='DIFFUSE', **k)
            first = True
            for p, o in obs.items():
                if not o.hide_render: run(o, samples, use_clear=first); first = False
            px = np.empty(s.LW * s.LH * 4, np.float32); img.pixels.foreach_get(px); res = {'light': px.reshape(s.LH, s.LW, 4)[..., :3].astype(np.float32)}
            if vob: run(vob, samples * 2, target='VERTEX_COLORS'); vc = np.empty(len(vob.data.vertices) * 4, np.float32); vob.data.color_attributes[0].data.foreach_get('color', vc); res['verts'] = vc.reshape(-1, 4)[:, :3]
            if pob: run(pob, samples * 2); pp = np.empty(24 * len(c) * 4 * 4, np.float32); pimg.pixels.foreach_get(pp); res['probes'] = pp.reshape(len(c), 4, 6, 4, 4)[..., :3].mean((1, 3))
            np.savez(f'{s.cache()}/{g}.npz', **{k: v.astype(np.float32) for k, v in res.items()}); print(f'[{s.name}] {g}: {time.time() - t:.0f}s, mean {res["light"].mean():.4f}', flush=True)
    def cache(s): return os.environ.get('VOXEL_CACHE', '/tmp/voxel-cache') + '/' + s.name
    def groups(s): return [g for g in dict.fromkeys(l['group'] for l in s.lamps) if g != 'base']

    def clean(s, lights):
        """Takes the grain out of baked light without crossing an edge. Every cell shares with cells that face the same way right beside it, or one step up or down, so curved furniture smooths as well as walls do. Then fills hidden cells and the one-dot border round each tile."""
        K = lights.shape[-1]; r, i, j = s.cells(); q = s.q; ar = s.cell[:, 0].astype(np.float64); val = lights[q[r, 12] + 1 + j, q[r, 11] + 1 + i].astype(np.float64); top = np.percentile(val[ar > 0], 99, axis=0) + 1e-9
        B = 1 << 13; face = (q[:, 0] * 6 + q[:, 1]).astype(np.int64); deep = np.floor_divide(q[:, 2] + np.array([v.lo for v in s.vols])[q[:, 0], q[:, 1] // 2], s.L).astype(np.int64); key = lambda f, k, u, v: ((f * B + k + B // 2) * B + u + B // 2) * B + v + B // 2
        on = ar > 0; k = key(face[r], deep[r], s.u0[r] + i, s.v0[r] + j); U, inv = np.unique(k[on], return_inverse=True); w = np.bincount(inv, ar[on]); F = np.stack([np.bincount(inv, ar[on] * np.minimum(val[on, c], top[c] * 6)) for c in range(K)], 1) / w[:, None]
        def near(dk, du, dv): t = U + (dk * B + du) * B + dv; p = np.minimum(np.searchsorted(U, t), len(U) - 1); return p, (U[p] == t)[:, None]
        flat = [(0, a, b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b]; steps = [(e, a, b) for e in (-1, 1) for a, b in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1))]; hood = {n: [(near(e, a * n, b * n), .7 if abs(a) + abs(b) + abs(e) == 1 else .45) for e, a, b in (flat + steps if n == 1 else flat)] for n in (1, 2, 4)}
        def blur(X, guide, n, keep):
            acc = X.copy(); wt = np.ones_like(X)
            for (p, ok), kk in hood[n]: ww = kk * ok * (np.exp(-((guide[p] - guide) / keep) ** 2) if guide is not None else 1); acc += X[p] * ww; wt += ww
            return acc / wt
        lg = lambda X: np.log(X + 3e-3 * top)
        ring8 = np.stack([np.where(ok, F[p], np.nan) for p, ok in [near(0, a, b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b]]); few = np.isnan(ring8[..., 0]).sum(0) > 4; import warnings; warnings.simplefilter('ignore'); mid = np.nanmedian(ring8, 0); wild = (F > 2.2 * mid + 1e-2 * top) & ~few[:, None]; F = np.where(wild, mid * 1.2, F); del ring8   # one lucky ray lights one cell: no real light does that
        G = lg(blur(F, None, 1, 0)); F = blur(F, G, 1, s.keep * 1.6); G = lg(blur(F, None, 1, 0))      # judge edges on a smoothed copy, or the grain itself looks like edges
        for n in (1, 2, 4, 1): F = blur(F, G, n, s.keep); G = lg(F)
        VAL = F[inv]
        s.bend = np.zeros((len(q), 3))
        for vi, v in enumerate(s.vols):   # curves made of steps: every little face takes the light, and the slope, of the surface it is part of, not of the way it happens to point
            if not v.soft: continue
            from scipy.spatial import cKDTree
            m = np.nonzero(q[r[on], 0] == vi)[0]
            if not len(m): continue
            Q = q[r[on]][m]; e = s.cell[on][m]; ax = Q[:, 1] // 2; sg = Q[:, 1] % 2; N = np.arange(len(m)); P = np.zeros((len(m), 3)); D = np.zeros((len(m), 3)); P[N, ax] = Q[:, 2] + sg; P[N, (ax + 1) % 3] = (e[:, 1] + e[:, 2]) / 2; P[N, (ax + 2) % 3] = (e[:, 3] + e[:, 4]) / 2; P *= v.vx; D[N, ax] = sg * 2 - 1
            d, k = cKDTree(P).query(P, k=min(40, len(m)), distance_upper_bound=v.soft); ok = np.isfinite(d); k = np.where(ok, k, 0); w = ok * np.exp(-(np.where(ok, d, 0) / v.soft * 1.4) ** 2) * ar[on][m][k] * ((D[k] * D[:, None]).sum(-1) >= 0); VAL[m] = (F[inv[m]][k] * w[..., None]).sum(1) / np.maximum(w.sum(1), 1e-9)[:, None]; np.add.at(s.bend, r[on][m], (D[k] * w[..., None]).sum(1) / np.maximum(w.sum(1), 1e-9)[:, None] * ar[on][m][:, None])
        own = np.zeros((len(r), K)); own[on] = VAL; soft = np.array([v.soft > 0 for v in s.vols])
        out = np.zeros_like(lights); n = (s.nu + 2) * (s.nv + 2); R = np.repeat(np.arange(len(n)), n); t = np.arange(len(R)) - np.repeat(np.cumsum(n) - n, n); x, y = t % (s.nu[R] + 2), t // (s.nu[R] + 2); done = np.zeros(len(R), bool); V = np.zeros((len(R), K)); f, d, u, v = face[R], deep[R], s.u0[R] + x - 1, s.v0[R] + y - 1
        ring = sorted(((a, b) for a in range(-3, 4) for b in range(-3, 4)), key=lambda c: c[0] ** 2 + c[1] ** 2)
        for a, b in ring:   # its own cell, or the nearest one facing the same way
            m = np.nonzero(~done)[0]
            if not len(m): break
            t = key(f[m], d[m], u[m] + a, v[m] + b); p = np.minimum(np.searchsorted(U, t), len(U) - 1); ok = U[p] == t; V[m[ok]] = F[p[ok]]; done[m[ok]] = True
        if soft.any():   # those keep their own value per face: the dot of their tile, and its border from the nearest
            st = np.cumsum(s.nu * s.nv) - s.nu * s.nv; cx = np.clip(x - 1, 0, s.nu[R] - 1); cy = np.clip(y - 1, 0, s.nv[R] - 1); at = st[R] + cy * s.nu[R] + cx; use = soft[q[R, 0]] & on[at]; V[use] = own[at[use]]
        out[q[R, 12] + y, q[R, 11] + x] = V; return out
    keep = .22

    def write(s, quality=90):
        from PIL import Image
        G = s.groups(); d = {g: np.load(f'{s.cache()}/{g}.npz') for g in ['base'] + G}; t = time.time()
        L = np.concatenate([d['base']['light']] + [(d[g]['light'] @ LUM)[..., None] for g in G], -1); L = s.clean(L); print(f'[{s.name}] cleaned in {time.time() - t:.0f}s', flush=True)
        verts = np.concatenate([d['base']['verts']] + [(d[g]['verts'] @ LUM)[:, None] for g in G], -1) if s.meshes else np.zeros((0, 3 + len(G)))
        prob = np.concatenate([d['base']['probes']] + [(d[g]['probes'] @ LUM)[..., None] for g in G], -1) if s.probes else np.zeros((0, 6, 3 + len(G)))
        o = 0; from scipy.spatial import cKDTree
        for m, x, _ in s.meshes:   # the same for smooth things: no absurdly bright points, and each point shares with those around it that face its way
            if s.mats[list(s.mats)[m - 1]].get('glass'): continue
            k = len(x.p); V = verts[o:o + k]; V = np.minimum(V, np.percentile(V, 88, axis=0) * 1.8 + 1e-3); e = np.linalg.norm(x.p[x.i[:, 0]] - x.p[x.i[:, 1]], axis=1); far = float(np.clip(1.7 * np.median(e), .003, .06))
            d, j = cKDTree(x.p).query(x.p, k=min(20, k), distance_upper_bound=far); ok = np.isfinite(d); j = np.where(ok, j, 0); w = ok * np.exp(-(np.where(ok, d, 0) / far * 1.3) ** 2) * np.clip((x.n[j] * x.n[:, None]).sum(-1), 0, 1) ** 4
            for _ in range(2): V = (V[j] * w[..., None]).sum(1) / np.maximum(w.sum(1), 1e-9)[:, None]
            verts[o:o + k] = V; o += k
        lit = L[L[..., :3].sum(-1) > 0]; top = [float(max(np.percentile(lit[..., :3].max(-1), 99.7) * 1.3, 1e-4))] + [float(max(np.percentile(lit[..., 3 + i], 99.7) * 1.3, 1e-4)) for i in range(len(G))]; sc = np.array([top[0]] * 3 + top[1:])
        fit = lambda x: np.concatenate([x[..., :3] / np.maximum(1, x[..., :3].max(-1, keepdims=True) / sc[0]), x[..., 3:]], -1)   # too bright to store: keeps its tint
        enc = lambda x: np.round(encode(fit(x) / sc) * 255).astype(np.uint8); E = enc(L); os.makedirs(s.out, exist_ok=True); base = f'{s.out}/{s.name}'
        # grey pictures stacked in one column: colour pictures would smear one tile's tint into the next
        stack = lambda e: Image.fromarray(np.concatenate([e[..., i] for i in range(e.shape[-1])], 0)); stack(E[..., :3]).save(base + '-light.new', 'WEBP', lossless=True, quality=50, method=4)
        if G: stack(E[..., 3:]).save(base + '-lamps.new', 'WEBP', lossless=True, quality=50, method=4)
        buf = io.BytesIO(); head = dict(name=s.name, atlas=[s.W, s.H], light=[s.LW, s.LH], mu=MU, top=top, groups=G, vols=[dict(vx=v.vx, L=v.L, lo=[int(x) for x in v.lo], n=[int(x) for x in v.n], turn=v.turn, at=[float(x) for x in v.at], part=v.part) for v in s.vols], arrays={}, meshes=[], **s.extra)
        def put(k, a): a = np.ascontiguousarray(a); head['arrays'][k] = [str(a.dtype), buf.tell(), int(a.size)]; buf.write(a.tobytes()); buf.write(b'\0' * (-buf.tell() % 4))
        q = s.q.astype(np.int16); q[np.array([v.soft > 0 for v in s.vols])[q[:, 0]], 8] = 0; q2 = q.copy()   # a curve has no edges to catch the light
        put('bend', np.round(s.bend / np.maximum(np.linalg.norm(s.bend, axis=1, keepdims=True), 1e-9) * 127).astype(np.int8).T)
        q2[1:] -= q[:-1]; put('rects', q2.T)
        o = 0; vi = 0; P = []; N = []; I = []; VL = []
        for m, x, part in s.meshes:
            gl = s.mats[list(s.mats)[m - 1]].get('glass'); head['meshes'].append([m, part, o, len(x.p), sum(len(i) for i in I), len(x.i) * 3]); P.append(x.p); N.append(x.n); I.append((x.i).ravel()); o += len(x.p); k = len(x.p)
            VL.append(np.zeros((k, len(sc)), np.uint8) if gl else enc(verts[vi:vi + k])); vi += 0 if gl else k
        if s.meshes: put('pos', np.concatenate(P).astype(np.float32)); put('nrm', np.round(np.concatenate(N) * 127).astype(np.int8)); put('idx', np.concatenate(I).astype(np.uint32)); put('vlight', np.concatenate(VL))
        if s.probes: head['probes'] = dict(lo=list(s.probes[0]), step=list(s.probes[2]), n=[int(x) for x in s.pn]); put('probes', enc(prob))
        h = json.dumps(head, separators=(',', ':'), default=float).encode(); h += b' ' * (-(len(h) + 8) % 4)
        open(base + '.new', 'wb').write(gzip.compress(b'VOX1' + np.uint32(len(h)).tobytes() + h + buf.getvalue(), 9, mtime=0))
        for a, b in (('-light.new', '-light.webp'), ('-lamps.new', '-lamps.webp'), ('.new', '.bin')):   # all at once, so a page opened meanwhile never loads half a file
            if os.path.exists(base + a): os.replace(base + a, base + b)
        print(f'[{s.name}] wrote', {f: f'{os.path.getsize(base + f) / 1e3:.0f} kB' for f in ('.bin', '-light.webp', '-lamps.webp') if os.path.exists(base + f)}, 'brightest', np.round(top, 2), 'middle', np.round(np.median(lit, 0), 3), flush=True)
    def finish(s, argv=None):
        """`python reception.py [samples] [group …]`. samples 0: don't bake, just write again from the last bake. `check`: only count."""
        a = (argv or sys.argv)[1:]; n = a[0] if a else '32'; s.pack()
        if n == 'check': return
        if int(n): s.bake(int(n), a[1:] or None)
        s.write()
