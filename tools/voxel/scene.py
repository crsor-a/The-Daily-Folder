"""A room, an outdoor place, or one loose object: blocks, smooth things and lamps in; pictures of light and a small list of rectangles out.

    s = Scene('kitchen', 'mygame')                               # a room. kind='open' for outdoors, kind='prop' for a loose object
    v = s.vol(lo, hi, .01); v.box(lo, hi, 'oak')                 # see vox.py. Materials go by name: src/voxel/materials.json
    s.smooth('porcelain', lathe([...]).move(at))                 # see smooth.py
    s.lamp('base', 'area', at, to=..., size=(.1, .1), lumens=300, kelvin_=2700)
    s.finish()                                                   # reads the command line: check, draft, final, write

Colour is one dot per block, painted in the browser. Light is baked here on its own coarser grid (about 4 cm), per group:
'base' in colour, then up to four more in brightness only, so each can flicker or switch on its own.
Outdoors and on loose objects, 'base' isn't light but how much of the sky each spot can see; the Environment Engine brings the sun and sky.
How to use all of this: docs/fine-voxel-engine.md.
"""
import ctypes, gzip, hashlib, io, json, os, sys, time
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

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(HERE + '/../..')
WOODS = set()
def library(own=None):
    """The shared materials, plus the few a game adds in a JSON of its own. Nothing shared may be redefined: every game has the same oak."""
    all_ = {n: b for family in json.load(open(ROOT + '/src/voxel/materials.json')).values() for n, b in family.items()}; mine = json.load(open(own)) if own else {}; twice = [n for n in mine if n in all_]
    if twice: raise ValueError(f'already in the shared materials, so give yours another name: {", ".join(twice)}')
    if len(all_) + len(mine) > 255: raise ValueError('at most 255 materials')
    all_ = {**all_, **mine}; WOODS.update(n for n, m in all_.items() if m['kind'] == 'wood')   # each wood also comes with its grain level, as oakAcross: see across() in kit/shapes.py
    return {**all_, **{n + 'Across': {**m, 'kind': 'woodH'} for n, m in all_.items() if m['kind'] == 'wood' and n + 'Across' not in all_}}
GROUND = .2      # how much light plain ground sends back up: what the Environment Engine also assumes

class Scene:
    """name: the file's name. game: files go to public/<game>/, and its own materials, if it has any, come from src/games/<game>/scene/materials.json. out: somewhere else instead."""
    def __init__(s, name, game='', kind='room', out=None):
        own = f'{ROOT}/src/games/{game}/scene/materials.json'; s.name, s.out, s.kind = name, out or f'{ROOT}/public/{game}', kind; s.mats = library(own if game and os.path.exists(own) else None); s.id = {m: i + 1 for i, m in enumerate(s.mats)}
        s.vols = []; s.meshes = []; s.lamps = []; s.hide = {}; s.probes = None; s.extra = {}; s.sky = (0, 0, 0); s.ground = 0.0; s.draft = False; s.place = {}; s.windows = []; s.how = {}; s.fires = []; s.shots = {}; s.grown = []; s.beacons = []; s.screens = {}; s.panes = []; s.shades = []; s.walls = []; s.lit = 'base' if kind == 'room' else 'lamps'; s.keep = .22
    def vol(s, *a, **k): v = Vol(*a, **k); v.id = s.id; s.vols.append(v); return v

    # ——— what the browser needs to know about the place, besides its shape ———
    def look(s, **k):
        """exposure: how bright the camera sees it; or leave it to adapt, and use stops to make it darker (-) or brighter (+) than it would choose. box: (lo, hi), where the walls really are, and eye: where to photograph the room from, both for reflections.
        mirror: the height of a polished floor. roof: dict(x=, z=, y=), what keeps the rain off. above: how far down the real ground is. view: brightens or darkens outside, in stops. city: glow on the clouds."""
        s.place.update(k)
    def window(s, w, h, at, turn=0, bay=None, first=None, mirror=.8, spill=True, lean=0):
        """A sheet of glass, facing +z until turned. at: its middle. bay, first: how far apart the posts are, and the first one. spill: the room's light falls out through it. lean: degrees back from upright, for a glass roof."""
        s.windows.append(dict(w=w, h=h, at=list(at), turn=turn, bay=bay or w, first=-w / 2 if first is None else first, mirror=mirror, spill=spill, **(dict(lean=lean) if lean else {})))
    def group(s, name, like='steady', colour=(1, 1, 1), level=1, phase=0):
        """How a lamp group behaves. like: 'steady', 'candle', 'fire', 'day' (the sky through the windows), 'flash' (lightning), 'dusk' (comes on when it gets dark), 'broken' (a bad tube). phase: so two of them never move together."""
        s.how[name] = dict(like=like, colour=list(colour), level=level, phase=phase)
    def fire(s, a, b, h): s.fires.append(dict(a=list(a), b=list(b), h=h))
    def shot(s, name, at, to=None, turn=None, fov=42, wide=0):
        """A camera the game uses. The checks and the test page use it too. Aim it at a point (to), or give (yaw, pitch) in degrees (turn)."""
        s.shots[name] = dict(at=list(at), fov=fov, wide=wide, **(dict(to=list(to)) if to is not None else dict(turn=list(turn or (0, 0)))))
    def grass(s, points, kind='grass', tall=.12): s.grown.append(dict(kind=kind, tall=tall, at=np.round(np.asarray(points, float), 3).tolist()))
    def smooth(s, mat, mesh, part=''):
        """A smooth thing. Triangles wound the wrong way round are turned over first, or the bake would light their undersides."""
        i, p = mesh.i, mesh.p; g = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); back = (g * mesh.n[i].mean(1)).sum(1) < 0; mesh.i = np.where(back[:, None], i[:, ::-1], i); s.meshes.append((s.id[mat], mesh, part))
    def lamp(s, group, kind, at, to=(0, -1, 0), size=.05, lumens=100, kelvin_=2700, colour=None, angle=60, blend=.6):
        """kind: 'point', 'spot' or 'area' (a flat panel; size may be two numbers). Lamps in 'base' keep their own colour; the other groups take one colour each, from group().
        Outdoors 'base' belongs to the sky, so lamps that ask for it go in 'lamps' instead, which comes on at dusk. s.lit = 'evening' does the same for a room."""
        if group == 'base': group = s.lit
        if group != 'base' and group not in s.how: like = {'lamps': 'dusk', 'shops': 'dusk', 'flash': 'flash', 'day': 'day', 'fire': 'fire'}.get(group, 'candle' if group.startswith('candle') else 'steady'); s.group(group, like, lampcol(kelvin_) if like in ('dusk', 'steady') else (1, .5, .16) if like == 'candle' else (1, 1, 1))
        s.lamps.append(dict(group=group, kind=kind, at=at, to=to, size=size, lm=lumens, col=colour or (lampcol(kelvin_) if group == 'base' else (1, 1, 1)), angle=angle, blend=blend))
    def daylight(s, at, to, w, h):
        """The sky's light through one window. window() in the kit calls this. 'day' is baked as if a plain 1000 lux of sky fell on the glass; the browser turns it up and down with the real sky."""
        s.lamp('day', 'area', at, to, (w, h), 1000 * w * h)
    def beacon(s, at, cd, kelvin_=2500, group='lamps'):
        """Tells the Environment Engine where an outdoor lamp hangs, so fog glows round it, rain sparkles near it, and wet ground mirrors it."""
        s.beacons.append(dict(at=[float(x) for x in at], cd=cd, colour=list(lampcol(kelvin_)), group=group))
    def screen(s, name, at, turn, w, h, tilt=90):
        """A flat screen the game can lay ordinary HTML on. tilt: 0 lies on its back, 90 stands up."""
        s.screens[name] = dict(at=[float(x) for x in at], turn=turn, tilt=tilt, size=[w, h])
    def glazing(s, w, h, at, turn=0): s.panes.append(dict(w=w, h=h, at=[float(x) for x in at], turn=turn))
    def shade(s, lo, hi):
        """Something solid that only the sun's shadow needs to know about, such as the thickness of a wall. room() and facade() do this themselves."""
        s.shades.append([[round(float(x), 3) for x in p] for p in (lo, hi)])
    def grid(s, lo, hi, step): s.probes = (np.array(lo, float), np.array(hi, float), np.array(step, float)); s.pn = np.round((s.probes[1] - s.probes[0]) / s.probes[2]).astype(int) + 1

    def pack(s, W=2048, LW=1024):
        assert len(s.vols) <= 4000, 'at most 4000 separate block objects in a room'; assert len(s.groups()) <= 4, f'at most four lamp groups besides base: {s.groups()}'; assert s.kind == 'room' or not any(l['group'] == 'base' for l in s.lamps), 'outdoors and on loose objects the sky is the base light: give your lamps a group of their own'
        for v in s.vols: v.L = v.L * 2 if s.draft and not v.coarse else v.L; v.coarse = s.draft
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
        if s.kind == 'open':   # an even white sky above, plain ground below, out to the horizon
            nt = wd.node_tree; tc, sp, up = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeMath'); up.operation = 'GREATER_THAN'; up.inputs[1].default_value = 0; nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Y'], up.inputs[0]); nt.links.new(up.outputs[0], bg.inputs[1])
            me = bpy.data.meshes.new('ground'); y = s.ground - .04; me.from_pydata([(-900, y, -900), (900, y, -900), (900, y, 900), (-900, y, 900)], [], [(0, 3, 2, 1)]); mt = bpy.data.materials.new('ground'); mt.use_nodes = True; mt.node_tree.nodes.clear(); d = mt.node_tree.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (GROUND, GROUND, GROUND, 1); mt.node_tree.links.new(d.outputs[0], mt.node_tree.nodes.new('ShaderNodeOutputMaterial').inputs[0]); me.materials.append(mt); sc.collection.objects.link(bpy.data.objects.new('ground', me))
        white = (1, 1, 1) if s.kind != 'room' else s.sky
        sc.render.engine = 'CYCLES'; C = sc.cycles; C.device = 'CPU'; C.max_bounces = 6; C.diffuse_bounces = 5; C.use_denoising = False; C.sample_clamp_indirect = 2.5; C.use_adaptive_sampling = False; b = sc.render.bake; b.margin = 0; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False
        out = {}; os.makedirs(s.cache(), exist_ok=True)
        for g in ['base'] + s.groups():
            if groups and g not in groups: continue
            if not groups and s.kept(g) >= samples: print(f'[{s.name}] {g}: nothing changed, keeping the last bake', flush=True); continue
            t = time.time(); bg.inputs[0].default_value = (*(white if g == 'base' else (0, 0, 0)), 1)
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
            np.savez(f'{s.cache()}/{g}.npz', key=s.key(g), samples=samples, **{k: v.astype(np.float32) for k, v in res.items()}); print(f'[{s.name}] {g}: {time.time() - t:.0f}s, mean {res["light"].mean():.4f}', flush=True)
    def cache(s): return os.path.join(os.environ.get('VOXEL_CACHE', '/tmp/voxel-cache'), os.path.basename(s.out.rstrip('/')) + '-' + s.name + ('-draft' if s.draft else ''))
    def key(s, g):
        """A fingerprint of everything that decides how group g is lit. Same fingerprint, same light: no need to bake it again."""
        h = hashlib.sha1(); put = lambda *a: [h.update(np.ascontiguousarray(x).tobytes() if isinstance(x, np.ndarray) else repr(x).encode()) for x in a]; names = [''] + list(s.mats); r = s.q[:, [0, 1, 2, 3, 4, 5, 6, 11, 12]]; used = np.unique(np.concatenate([s.q[:, 7], [m for m, _, _ in s.meshes]]).astype(int))
        put(r.astype(np.int32), s.cell.astype(np.int32), np.array([[v.vx, *v.lo, v.turn, *v.at, v.L] for v in s.vols], np.float64), [v.part for v in s.vols], [(names[i], [s.mats[names[i]].get(k) for k in ('c', 'metal', 'glow', 'glass')]) for i in used], np.array(names)[s.q[:, 7]].astype('U24'))
        for m, x, p in s.meshes: put(names[m], x.p.round(5), x.i, p)
        put(s.kind, s.ground if s.kind == 'open' else 0, s.sky if g == 'base' and s.kind == 'room' else 0, sorted(s.hide.get(g, [])), [[(k, np.round(np.array(l[k], float), 6).tolist() if not isinstance(l[k], str) else l[k]) for k in sorted(l)] for l in s.lamps if l['group'] == g], [np.round(p, 6).tolist() for p in s.probes] if s.probes else 0); return h.hexdigest()
    def kept(s, g):
        """How finely group g was last baked, if nothing about it has changed since. 0 if it has."""
        f = f'{s.cache()}/{g}.npz'
        if not os.path.exists(f): return 0
        with np.load(f) as d: return int(d['samples']) if 'key' in d and str(d['key']) == s.key(g) else 0
    def fair(s, d):
        """Outdoors: turns light from an even sky into how open each spot is, 1 being a flat lawn or a lone wall. A loose object needs nothing doing."""
        if s.kind != 'open': return d
        up = lambda ny: .5 + .5 * ny + (.5 - .5 * ny) * GROUND; d = dict(d); r, i, j = s.cells(); q = s.q[r]; e = np.where(q[:, 1] == 3, up(1.), np.where(q[:, 1] == 2, up(-1.), up(0.))); L = d['light'].copy(); L[q[:, 12] + 1 + j, q[:, 11] + 1 + i] /= e[:, None]; d['light'] = L
        if 'verts' in d: n = np.concatenate([x.n[:, 1] for m, x, _ in s.meshes if not s.mats[list(s.mats)[m - 1]].get('glass')]); d['verts'] = d['verts'] / up(n)[:, None]
        if 'probes' in d: d['probes'] = d['probes'] / np.array([up(0.), up(0.), up(-1.), up(1.), up(0.), up(0.)])[None, :, None]
        return d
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

    def solid(s):
        """The walls room() made, as plain boxes with the openings left out. The walls you see are thin skins, and the sun would find the crack where two of them meet."""
        out = []
        for f in s.walls:
            A = [f.a0 - f.thick, *sorted({x for c in f.cuts for x in c[:2]}), f.a1 + f.thick]
            for a, b in zip(A, A[1:]):
                m = (a + b) / 2; Y = [f.y0 - .3, *sorted(y for c in f.cuts if c[0] < m < c[1] for y in c[2:]), f.y1 + .3]
                for y0, y1 in zip(Y[::2], Y[1::2]):
                    if y1 - y0 > .001: p = [f.pt(a, y0, -.04), f.pt(b, y1, -f.thick)]; out.append([[round(float(x), 3) for x in q] for q in (np.min(p, 0), np.max(p, 0))])
        return out

    def write(s, quality=90):
        from PIL import Image
        old = [g for g in ['base'] + s.groups() if not s.kept(g)]
        if old: raise SystemExit(f'[{s.name}] {", ".join(old)} changed since the last {"draft" if s.draft else "final"} bake, so its light no longer fits. Run `draft` or `final`, not `write`.')
        G = s.groups(); d = {g: {k: v for k, v in np.load(f'{s.cache()}/{g}.npz').items()} for g in ['base'] + G}; d['base'] = s.fair(d['base']); t = time.time()
        L = np.concatenate([d['base']['light']] + [(d[g]['light'] @ LUM)[..., None] for g in G], -1); L = s.last = s.clean(L); print(f'[{s.name}] cleaned in {time.time() - t:.0f}s', flush=True)
        if s.kind == 'room' and 'day' in G:   # window frames stand right against the sky: roll their light off gently, as film does, or they burn out
            i = 3 + G.index('day'); knee = 4 * np.median(L[..., i][L[..., i] > 0]); roll = lambda x: np.where(x > knee, knee * (1 + np.log(np.maximum(x, 1e-9) / knee)), x); L[..., i] = roll(L[..., i]); d['day']['verts'] = roll(d['day']['verts'] @ LUM)[:, None] * np.ones(3) if 'verts' in d['day'] else None
        verts = np.concatenate([d['base']['verts']] + [(d[g]['verts'] @ LUM)[:, None] for g in G], -1) if 'verts' in d['base'] else np.zeros((0, 3 + len(G)))
        prob = np.concatenate([d['base']['probes']] + [(d[g]['probes'] @ LUM)[..., None] for g in G], -1) if s.probes else np.zeros((0, 6, 3 + len(G)))
        o = 0; from scipy.spatial import cKDTree
        for m, x, _ in s.meshes:   # the same for smooth things: no absurdly bright points, and each point shares with those around it that face its way
            if s.mats[list(s.mats)[m - 1]].get('glass'): continue
            k = len(x.p); V = verts[o:o + k]; V = np.minimum(V, np.percentile(V, 88, axis=0) * 1.8 + 1e-3); e = np.linalg.norm(x.p[x.i[:, 0]] - x.p[x.i[:, 1]], axis=1); far = float(np.clip(1.7 * np.median(e), .003, .06))
            d, j = cKDTree(x.p).query(x.p, k=min(20, k), distance_upper_bound=far); ok = np.isfinite(d); j = np.where(ok, j, 0); w = ok * np.exp(-(np.where(ok, d, 0) / far * 1.3) ** 2) * np.clip((x.n[j] * x.n[:, None]).sum(-1), 0, 1) ** 4
            lum = V[:, :3] @ LUM + V[:, 3:].sum(1); gone = lum < 1e-4 * np.median(lum[lum > 0]) if (lum > 0).any() else lum < 0
            if gone.any() and not gone.all():   # corners buried in something else are black: they borrow from the nearest ones in the open that face their way
                a = np.nonzero(~gone)[0]; e, c = cKDTree(x.p[a]).query(x.p[gone], k=min(8, len(a)), distance_upper_bound=.15); hit = np.isfinite(e); c = a[np.where(hit, c, 0)]; u = hit * np.exp(-np.where(hit, e, 0) / .02) * (np.clip((x.n[c] * x.n[gone][:, None]).sum(-1), 0, 1) + 1e-3); u = u.reshape(len(e), -1); V[gone] = (V[c].reshape(len(e), -1, V.shape[1]) * u[..., None]).sum(1) / np.maximum(u.sum(1), 1e-9)[:, None]
            for _ in range(2): V = (V[j] * w[..., None]).sum(1) / np.maximum(w.sum(1), 1e-9)[:, None]
            verts[o:o + k] = V; o += k
        s.lit_verts = verts
        lit = L[L[..., :3].sum(-1) > 0]; top = [float(max(np.percentile(lit[..., :3].max(-1), 99.7) * 1.3, 1e-4))] + [float(max(np.percentile(lit[..., 3 + i], 99.7) * 1.3, 1e-4)) for i in range(len(G))]; sc = np.array([top[0]] * 3 + top[1:])
        fit = lambda x: np.concatenate([x[..., :3] / np.maximum(1, x[..., :3].max(-1, keepdims=True) / sc[0]), x[..., 3:]], -1)   # too bright to store: keeps its tint
        enc = lambda x: np.round(encode(fit(x) / sc) * 255).astype(np.uint8); E = enc(L); os.makedirs(s.out, exist_ok=True); base = f'{s.out}/{s.name}'
        # grey pictures stacked in one column: colour pictures would smear one tile's tint into the next
        stack = lambda e: Image.fromarray(np.concatenate([e[..., i] for i in range(e.shape[-1])], 0)); stack(E[..., :3]).save(base + '-light.new', 'WEBP', lossless=True, quality=50, method=4)
        if G: stack(E[..., 3:]).save(base + '-lamps.new', 'WEBP', lossless=True, quality=50, method=4)
        buf = io.BytesIO(); more = dict(place=s.place, windows=s.windows, panes=s.panes, how=s.how, fires=s.fires, shots=s.shots, shades=s.shades + s.solid(), grown=s.grown, beacons=s.beacons, screens=s.screens); head = dict(name=s.name, kind=s.kind, **(dict(draft=True) if s.draft else {}), mats=list(s.mats), **{k: v for k, v in more.items() if v}, atlas=[s.W, s.H], light=[s.LW, s.LH], mu=MU, top=top, groups=G, vols=[dict(vx=v.vx, L=v.L, lo=[int(x) for x in v.lo], n=[int(x) for x in v.n], turn=v.turn, at=[float(x) for x in v.at], part=v.part) for v in s.vols], arrays={}, meshes=[], **s.extra)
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
        """`python room.py check` counts and warns, in seconds. `draft` is a quick look, a few minutes and a little blotchy. `final` is the real thing. `write` writes the files again from the last bake.
        Only what changed is baked. Name lamp groups after it to do those whatever happened: `python room.py final candle`. A number instead of a word sets the samples yourself."""
        from check import report
        a = (argv or sys.argv)[1:] or ['check']; n = a[0]; s.draft = n == 'draft' or (n == 'write' and 'draft' in a); s.pack(); bad = report(s)
        if n == 'check': return bad
        k = {'draft': 14, 'final': 128 if s.kind == 'room' else 96, 'write': 0}.get(n); k = int(n) if k is None else k; only = [g for g in a[1:] if g != 'draft']; wrong = [g for g in only if g not in ['base'] + s.groups()]
        if wrong: raise SystemExit(f'no lamp group called {", ".join(wrong)}. There are: base, {", ".join(s.groups())}')
        if k: s.bake(k, only or None)
        s.write(); return report(s, baked=True)
