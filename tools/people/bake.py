"""Packs the people kit's bodies, faces, clothes and hair down to what a browser needs.

  python tools/people/bake.py <ara3d-data/package/assets> [--islands] [--shapes] [--only=part of an id]

The source is the npm package ara3d-data 1.4.0 (MakeHuman data, CC0; see public/people/CREDITS.md). Needs numpy, scipy,
pillow and meshoptimizer. Only run it to add or change wardrobe: the results are committed in public/people/.
A garment is stored as an offset from the body underneath, so one garment fits every body. Each separate piece of cloth
gets a slot (main, second, accent, metal), which is what the day file's colours paint.
"""
import gzip, io, json, os, struct, sys
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import meshoptimizer as mo
SRC = sys.argv[1].rstrip('/') + '/'; OUT = 'public/people/'; SHOW = '--islands' in sys.argv; ONLY = next((a[7:] for a in sys.argv if a.startswith('--only=')), '')
T = {'Float32Array': '<f4', 'Uint32Array': '<u4', 'Uint16Array': '<u2', 'Int16Array': '<i2', 'Uint8Array': 'u1'}

def read(p):
    b = gzip.decompress(open(SRC + p, 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); a = b[8 + n:]
    return h['meta'], {e['name']: np.frombuffer(a, T[e['type']], e['length'], e['offset']) for e in h['arrays']}
def write(p, meta, arrays):
    """[u32 header length][JSON header][arrays, each on a 4-byte boundary], gzipped."""
    body = b''; toc = {}
    for k, v in arrays.items():
        v = np.ascontiguousarray(v); body += b'\0' * (-len(body) % 4); toc[k] = [{'u1': 'u8', 'u2': 'u16', 'i2': 'i16', 'u4': 'u32', 'f4': 'f32', 'i1': 'i8'}[v.dtype.str[1:]], len(body), int(v.size)]; body += v.tobytes()
    head = json.dumps({'meta': meta, 'toc': toc}, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    raw = struct.pack('<I', len(head)) + head + body; open(OUT + p, 'wb').write(gzip.compress(raw, 9, mtime=0)); return os.path.getsize(OUT + p)

catalog = json.load(open(SRC + 'catalog.json')); BM, B = read('base.pack'); NV = BM['vertexCount']; POS = B['positions'].reshape(-1, 3)
BONES = [b['name'] for b in BM['bones']]
W = np.zeros((NV, len(BONES)), np.float32)
for v in range(NV):
    a, b = B['wOff'][v], B['wOff'][v + 1]; np.add.at(W[v], B['wBone'][a:b], B['wVal'][a:b])
W /= np.maximum(W.sum(1, keepdims=True), 1e-6)

def top4(w):
    i = np.argsort(-w, 1)[:, :4]; x = np.take_along_axis(w, i, 1); x /= np.maximum(x.sum(1, keepdims=True), 1e-6); q = np.round(x * 255).astype(int); q[:, 0] += 255 - q.sum(1); return i.astype('u1'), np.clip(q, 0, 255).astype('u1')
def weld(fv, fu, sizes, uvs):
    """Splits at texture seams: one drawn point per (body point, texture point) pair."""
    key = fv.astype(np.int64) * 1000003 + fu; _, first, inv = np.unique(key, return_index=True, return_inverse=True); tri = []; o = 0
    for s in map(int, sizes):
        q = inv[o:o + s]; o += s
        for k in range(1, s - 1): tri.append((q[0], q[k], q[k + 1]))
    return fv[first], uvs.reshape(-1, 2)[fu[first]], np.array([t for t in tri if len(set(t)) == 3], np.uint32)
def packed(I, X):
    """Differences from one point to the next, low bytes and high bytes apart: the same numbers, half the download."""
    o = {}
    for k, c in (('i', I), ('x', X[:, 0]), ('y', X[:, 1]), ('z', X[:, 2])): d = np.diff(c, prepend=0) & 65535; o[k + 'lo'] = (d & 255).astype('u1'); o[k + 'hi'] = (d >> 8).astype('u1')
    return o
def quv(uv): return np.clip(np.round((uv + 1) / 4 * 65535), 0, 65535).astype('<u2')
def lods(pts, tri, shares):
    out = []; p = np.ascontiguousarray(pts.astype(np.float32))
    for s in shares:
        dst = np.zeros(tri.size, np.uint32); n = mo.simplify(dst, np.ascontiguousarray(tri.ravel()), p, target_index_count=int(tri.size * s) // 3 * 3, target_error=0.05); out.append(dst[:n].astype('<u2'))
    return out
def islands(nv, tri):
    g = coo_matrix((np.ones(tri.size), (tri[:, [0, 1, 2]].ravel(), tri[:, [1, 2, 0]].ravel())), (nv, nv)); return connected_components(g, False)[1]
def tex(src, name, size=1024, q=82, crop=None, mode=None):
    im = Image.open(SRC + 'textures/' + src); im = im.convert('RGBA' if im.mode in ('P', 'RGBA', 'LA') and src.endswith('png') else 'RGB')
    if mode: im = im.convert(mode)
    if crop: im = im.crop(crop)
    if max(im.size) > size: im = im.resize((round(im.width * size / max(im.size)), round(im.height * size / max(im.size))), Image.LANCZOS)
    im.save(f'{OUT}tex/{name}.webp', quality=q, method=6, alpha_quality=88, exact=True)

# ——— the body, split into head and everything else so the face can have a sharp picture of its own ———
CROP = (1264, 352, 2048, 1760)   # where the head sits in the 2048 skin picture
fv, uv, tri = weld(B['faceVerts'], B['faceUVs'], np.full(BM['faceCount'], 4), B['uvs'])
isl = islands(len(fv), tri); u = uv[:, 0]; v = 1 - uv[:, 1]
sizes = np.bincount(isl); face = isl[np.argmax((POS[fv][:, 2] > 1.2) * (POS[fv][:, 1] > 6.4) * 1.0 * sizes[isl])]
inside = (isl == face); tHead = inside[tri[:, 0]]
def part(mask):
    t = tri[mask]; keep, inv = np.unique(t, return_inverse=True); return fv[keep], uv[keep], inv.reshape(-1, 3).astype(np.uint32)
arr = {'pos': np.round(POS / 10 * 20000).astype('<i2').ravel()}   # half a tenth of a millimetre; ±1.6 m
bi, bw = top4(W); arr['bone'] = bi.ravel(); arr['bonew'] = bw.ravel()
for nm, m in (('head', tHead), ('body', ~tHead)):
    vi, uu, t = part(m); 
    if nm == 'head': uu = np.stack([(uu[:, 0] * 2048 - CROP[0]) / (CROP[2] - CROP[0]), 1 - ((1 - uu[:, 1]) * 2048 - CROP[1]) / (CROP[3] - CROP[1])], 1)
    print(nm, len(vi), len(t), 'uv', uu.min(0), uu.max(0)); l0, l1 = t.astype('<u2').ravel(), lods(POS[vi], t, [0.28])[0]
    arr |= {f'{nm}.vi': vi.astype('<u2'), f'{nm}.uv': quv(uu).ravel(), f'{nm}.tri': l0, f'{nm}.far': l1}
print('body.bin', write('body.bin', {'count': NV, 'bones': [[b['name'], BONES.index(b['parent']) if b.get('parent') else -1, b['head'], b['tail']] for b in BM['bones']], 'joints': BM['joints'], 'crop': CROP}, arr))

# ——— shapes: adults only ———
TM, A = read('targets.pack'); D = []
for lo, hi in (('xlo', 'xhi'), ('ylo', 'yhi'), ('zlo', 'zhi')): D.append(A[lo].astype(np.int32) | (A[hi].astype(np.int32) << 8))
want = lambda k: not any(x in k for x in ('baby', 'child')) and k.split('/')[0] in ('macrodetails', 'head', 'nose', 'chin', 'cheek', 'eyes', 'mouth', 'ears', 'neck', 'forehead', 'eyebrows', 'stomach', 'torso', 'expression', 'hip') or k.startswith('breast/') and 'averagemuscle-averageweight-mincup-averagefirmness' in k
plain = lambda k: not (k.startswith(('macrodetails/height/', 'macrodetails/proportions/')) and 'averagemuscle-averageweight' not in k)   # tall and short, on an average build only
names = [k for k in TM['targets'] if want(k) and plain(k)]; toc = {}; I = []; X = []; at = 0
for k in names:
    s, n, scale = TM['targets'][k]; d = np.stack([((np.cumsum(c[s:s + n]) & 65535) ^ 32768) - 32768 for c in D], 1) * scale / 10   # metres
    idx = A['idx'][s:s + n].astype(np.int64); idx = np.cumsum(idx) & 65535   # stored as steps from one point to the next
    big = np.abs(d).max(1) > 1.2e-4; idx, d = idx[big], d[big]
    if not len(idx): continue
    toc[k] = [at, len(idx)]; at += len(idx); I.append(idx); X.append(np.round(d * 20000))
I = np.concatenate(I); print('shapes', len(toc), at, 'max index', I.max()); print('shapes.bin', write('shapes.bin', {'at': toc}, packed(I, np.clip(np.concatenate(X), -32767, 32767).astype(np.int64))))
if SHOW: print([k for k in toc if k.startswith('macro')][:60])

if '--shapes' in sys.argv: sys.exit()
# ——— things worn ———
SLOT = {'asis': 0, 'main': 1, 'second': 2, 'accent': 3, 'metal': 4, 'lower': 5}
try: HAND = json.load(open('tools/people/slots.json'))
except FileNotFoundError: HAND = {}
wear = json.load(open(OUT + 'wear.json')) if ONLY else {}
def item(kind, e):
    if ONLY and ONLY not in e['id']: return
    M, P = read(e['file']); refs = P['refs'].reshape(-1, 3); w = P['weights'].reshape(-1, 3).astype(np.float64); off = P['offsets'].reshape(-1, 3)
    rest = (POS[refs] * w[..., None]).sum(1); s = np.array([abs(POS[q[0]][k] - POS[q[1]][k]) / q[2] if q else 1 for k, q in enumerate(M['scale'])]); rest = rest + off * s
    vi, uu, t = weld(P['faceVerts'], P['faceUVs'], P['faceSizes'], P['uvs']); sk = (W[refs] * np.clip(w, 0, None)[..., None]).sum(1); sk /= np.maximum(sk.sum(1, keepdims=True), 1e-6); a, b = top4(sk)
    isl = islands(len(vi), t); slot = np.ones(len(vi), 'u1'); hand = HAND.get(e['id'], {})
    if kind == 'outfit':
        im = np.asarray(Image.open(SRC + 'textures/' + e['material']['diffuse']).convert('RGB')).astype(float); H, WW = im.shape[:2]; order = np.argsort(-np.bincount(isl))
        look = lambda k: np.median(im[np.clip(((1 - uu[isl == k, 1]) % 1 * H).astype(int), 0, H - 1), np.clip((uu[isl == k, 0] % 1 * WW).astype(int), 0, WW - 1)], 0)
        first = look(order[0]); note = []
        for n, k in enumerate(order):
            q = isl == k; c = look(k); p = rest[vi[q]].mean(0); far = np.abs(c - first).sum()
            guess = 'metal' if q.sum() < 62 and 'suit' in e['id'] else 'lower' if 'suit' in e['id'] and p[1] < 0 and np.ptp(rest[vi[q]], 0)[1] > 4 else 'main' if far < 90 else 'second' if c.min() > 140 else 'accent'
            use = hand.get(str(n), hand.get('*', guess)); slot[q] = SLOT[use]
            if q.sum() > 62: note.append(f"{n}:{use} {c.astype(int).tolist()} y{p[1]:.1f}")
        if SHOW: print('  ', e['id'], ' | '.join(note))
    far = lods(rest[vi], t, [0.3])[0]
    r = {'refs': refs.astype('<u2').ravel(), 'w': np.round(w * 8192).astype('<i2').ravel() if np.abs(w).max() < 3.99 else w.astype('<f4').ravel(), 'off': np.clip(np.round(off / 10 * 20000), -32767, 32767).astype('<i2').ravel(), 'vi': vi.astype('<u2'), 'uv': quv(uu).ravel(), 'tri': t.astype('<u2').ravel(), 'far': far, 'bone': a.ravel(), 'bonew': b.ravel(), 'hide': P['deleteVerts'].astype('<u2')}
    if kind == 'outfit': r['slot'] = slot
    n = write(f"wear/{e['id']}.bin", {'scale': M['scale'], 'count': M['vertexCount']}, r); m = e['material']
    files = {}
    if kind in ('outfit', 'shoes', 'hats') or kind == 'hair':
        for k in ('diffuse', 'normal', 'dye'):
            f = m.get(k)
            if not f: continue
            nm = os.path.splitext(f)[0]; files[k] = nm
            if not SHOW: tex(f, nm, 1024 if kind != 'shoes' else 512, 80 if k != 'normal' else 86)
        if kind == 'hair' and 'dye' in files: files.pop('diffuse'); (not SHOW) and os.path.exists(f"{OUT}tex/{os.path.splitext(m['diffuse'])[0]}.webp") and os.remove(f"{OUT}tex/{os.path.splitext(m['diffuse'])[0]}.webp")
    elif m: nm = os.path.splitext(m['diffuse'])[0]; files['diffuse'] = nm; (not SHOW) and tex(m['diffuse'], nm, 512 if kind != 'teeth' else 1024, 84)
    wear[e['id']] = {'kind': kind, 'mask': m.get('alpha') == 'mask' if m else False, 'two': bool(m.get('doubleSided')) if m else False, 'files': files}
    print(kind, e['id'], n, 'pts', len(vi), 'tris', len(t), 'far', len(far) // 3)
OUTFITS = ['male_elegantsuit01', 'toigo_male_double-breasted_suit', 'toigo_suit_with_dinner_jacket', 'toigo_suit_with_jacket_and_bowtie', 'toigo_female_suit', 'toigo_female_double-breasted_suit', 'female_elegantsuit01', 'toigo_halter_dress_midi', 'toigo_halter_dress_with_fluted_skirt', 'toigo_cut_out_dress', 'toigo_dress_with_tiered_skirt', 'toigo_bodice_dress_with_lace_ruffle_skirt', 'toigo_strapless_ruffle_top_dress', 'aethelraed_flapper_dress', 'mindfront_kimono']
for e in catalog['outfits']:
    if e['id'] in OUTFITS: item('outfit', e)
if not SHOW:
    for e in catalog['hair']: item('hair', e)
    for e in catalog['shoes']: item('shoes', e)
    for e in catalog['eyebrows']: item('brows', e)
    for e in catalog['eyelashes'][:3]: item('lashes', e)
    for e in catalog['hats'][:1]: item('hats', e)
    item('teeth', catalog['teeth'][0]); item('tongue', catalog['tongue']); item('eyes', {'id': 'eyes', 'file': catalog['eyeMesh'], 'material': None})
    for e in [] if ONLY else catalog['skins']:
        d = e['material']; n = e['id']; bare = d.get('bare') or d['diffuse']; tex(d['diffuse'], f'skin-{n}-head', 1408, 88, CROP); tex(bare, f'skin-{n}-body', 1024, 80); tex(bare, f'skin-{n}-bald', 1408, 86, CROP)
    for e in [] if ONLY else catalog['eyes']: tex(e['material']['diffuse'], f"eyes-{e['id']}", 512, 86, mode='RGB')
    json.dump(wear, open(OUT + 'wear.json', 'w'), separators=(',', ':'))
