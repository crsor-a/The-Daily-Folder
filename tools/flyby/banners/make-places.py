"""Turns openly licensed flags and country borders into Flyby's own small drawings: src/games/flyby/places/flags.json and outlines.json.

Only needed to add a country or change how one is drawn. Get the two packages (public domain: see docs/writing-a-flyby.md), unpack each into an empty
folder of its own, and:

    pip install svgelements shapely
    python -I tools/flyby/banners/make-places.py <svg-country-flags folder> <world-atlas folder> [code code …]

A drawing is a list: how wide it is in thousandths of its height, then a colour and its shapes, again and again, painted in that order. (An outline has no
colours.) Shapes are closed rings of points on a grid 1000 high, written as steps from the point before; see draw.ts for how they're read back.
"""
import json, math, os, re, sys
import xml.etree.ElementTree as ET
from collections import Counter
from svgelements import Path, Matrix, Color, Move, Close, Line
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box
from shapely.ops import unary_union, polygonize
from shapely import affinity, make_valid

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '../../..')); OUT = os.path.join(ROOT, 'src/games/flyby/places')
H = 1000                                   # every drawing is this many steps high
# Printable letters that need no escaping in JSON. The first half ends a number; the second half says there's more of it to come.
ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%&()*+,-./:;=?[]^_`{|}~'; HALF = len(ABC) // 2


def number(n):
    n = n * 2 if n >= 0 else -n * 2 - 1; out = ''
    while n >= HALF: out += ABC[HALF + n % HALF]; n //= HALF
    return out + ABC[n]


def ring(points):
    """One closed ring as steps, or '' if it's too small to be anything."""
    p = [(round(x), round(y)) for x, y in points]; q = [a for i, a in enumerate(p) if a != p[i - 1]]
    if len(q) < 3: return ''
    flat = [b for a, b, c in zip(q[-1:] + q[:-1], q, q[1:] + q[:1]) if (b[0] - a[0]) * (c[1] - b[1]) != (b[1] - a[1]) * (c[0] - b[0])]
    if len(flat) < 3: return ''
    out, at = '', (0, 0)
    for x, y in flat: out += number(x - at[0]) + number(y - at[1]); at = (x, y)
    return out


def polygons(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for x in getattr(g, 'geoms', []) for p in polygons(x)]


def rings(g):
    out = []
    for p in polygons(g):
        c = p.centroid; r = [math.dist(q, (c.x, c.y)) for q in p.exterior.coords]
        if len(r) > 14 and max(r) - min(r) < 0.012 * max(r) and not p.interiors: out.append('!' + number(round(c.x)) + number(round(c.y)) + number(round(max(r)))); continue
        for one in [p.exterior, *p.interiors]:
            s = ring(one.coords[:-1])
            if s: out.append(s)
    return ' '.join(out)


# ---------- flags ----------
def style_of(el, inherited, css):
    s = dict(inherited); s.pop('clip-path', None); s.pop('opacity', None)
    for c in (el.get('class') or '').split(): s.update(css.get(c, {}))
    for k in ('fill', 'stroke', 'stroke-width', 'fill-rule', 'clip-rule', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'clip-path', 'opacity', 'fill-opacity', 'color', 'display'):
        if el.get(k) is not None: s[k] = el.get(k)
    for part in (el.get('style') or '').split(';'):
        if ':' in part: k, v = part.split(':', 1); s[k.strip()] = v.strip()
    return s


def flatten(path, tol):
    """Every part of a path as (points, closed)."""
    out, now = [], []
    for seg in path:
        if isinstance(seg, Move):
            if len(now) > 1: out.append((now, False))
            now = [(seg.end.x, seg.end.y)]
        elif isinstance(seg, Close):
            if len(now) > 1: out.append((now, True))
            now = [(seg.end.x, seg.end.y)] if seg.end is not None else now[:1]
        elif isinstance(seg, Line): now.append((seg.end.x, seg.end.y))
        else:
            size = max(1e-9, abs(seg.end - seg.start) + (abs(seg.rx) + abs(seg.ry) if hasattr(seg, 'rx') else sum(abs(getattr(seg, c) - seg.start) for c in ('control', 'control1', 'control2') if hasattr(seg, c))))
            n = max(2, min(64, math.ceil(2.2 * math.sqrt(size / tol))))
            for i in range(1, n + 1): q = seg.point(i / n); now.append((q.x, q.y))
    if len(now) > 1: out.append((now, False))
    return out


def fill(parts, rule):
    """The filled area of a path, by either of SVG's two rules."""
    loops = [p for p, _ in parts if len(set(p)) > 2]
    if not loops: return Polygon()
    if len(loops) == 1:
        one = Polygon(loops[0])
        if one.is_valid: return one
    lines = unary_union([LineString(p + p[:1]) for p in loops]); keep = []
    for face in polygonize(lines):
        x, y = face.representative_point().coords[0]; wind = 0; cross = 0
        for p in loops:
            for (ax, ay), (bx, by) in zip(p, p[1:] + p[:1]):
                if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: cross += 1; wind += 1 if by > ay else -1
        if (cross % 2 if rule == 'evenodd' else wind): keep.append(face)
    return unary_union(keep)


def shape_of(el, tag):
    whole = {'x': 2, 'width': 2, 'cx': 2, 'x1': 2, 'x2': 2, 'y': 3, 'height': 3, 'cy': 3, 'y1': 3, 'y2': 3}
    def f(k, d=0.0): v = el.get(k) or str(d); return VIEW[whole[k]] * float(v[:-1]) / 100 if v.endswith('%') else float(re.sub(r'[a-z]+$', '', v))
    if tag == 'path': return Path(el.get('d') or '')
    if tag == 'rect':
        x, y, w, h = f('x'), f('y'), f('width'), f('height')
        return Path(f'M{x} {y}h{w}v{h}h{-w}z')
    if tag in ('circle', 'ellipse'):
        x, y = f('cx'), f('cy'); a, b = (f('r'), f('r')) if tag == 'circle' else (f('rx'), f('ry')); return Path(f'M{x - a} {y}a{a} {b} 0 1 0 {2 * a} 0a{a} {b} 0 1 0 {-2 * a} 0z')
    if tag in ('polygon', 'polyline'): return Path('M' + (el.get('points') or '') + ('z' if tag == 'polygon' else ''))
    if tag == 'line': return Path(f"M{f('x1')} {f('y1')}L{f('x2')} {f('y2')}")
    return None


VIEW = [0, 0, 0, 0]
HREF = '{http://www.w3.org/1999/xlink}href'


def flag_shapes(file):
    """[(colour, area)], in painting order, on the grid."""
    root = ET.parse(file).getroot(); tag = lambda e: e.tag.split('}')[-1] if isinstance(e.tag, str) else ''
    ids = {e.get('id'): e for e in root.iter() if e.get('id')}; css = {}
    for e in root.iter():
        if tag(e) == 'style':
            for names, body in re.findall(r'([^{}]+)\{([^}]*)\}', e.text or ''):
                for n in names.split(','): css.setdefault(n.strip().lstrip('.'), {}).update({k.strip(): v.strip() for k, v in (x.split(':', 1) for x in body.split(';') if ':' in x)})
    size = lambda k: float(re.sub(r'[a-z%]+$', '', root.get(k) or '0')); VIEW[:] = [float(v) for v in re.split(r'[\s,]+', root.get('viewBox').strip())] if root.get('viewBox') else [0, 0, size('width'), size('height')]
    k = H / VIEW[3]; top = Matrix(f'scale({k}) translate({-VIEW[0]},{-VIEW[1]})'); page = box(0, 0, VIEW[2] * k, H); out = []

    def area(el, m, s, clip):
        t = tag(el)
        if t in ('g', 'svg', 'a', 'switch'): return [x for c in el for x in area_of(c, m, s, clip)]
        if t == 'use':
            ref = ids.get((el.get(HREF) or el.get('href') or '')[1:]); return [] if ref is None else area_of(ref, Matrix(f"translate({el.get('x') or 0},{el.get('y') or 0})") * m, s, clip)
        path = shape_of(el, t)
        if path is None: return []
        scale = math.sqrt(abs(m.a * m.d - m.b * m.c)) or 1e-9; parts = flatten(path, 0.35 / scale); got = []
        to = lambda g: affinity.affine_transform(g, [m.a, m.c, m.b, m.d, m.e, m.f])
        colour = lambda v: ('' if v in (None, 'none', 'transparent') else gradient(v) if v.startswith('url') else s.get('color', '#000') if v == 'currentColor' else v)
        faint = float(s.get('opacity', 1)) * float(s.get('fill-opacity', 1)) < 0.3; cutting = '_cut' in s; paint = '#000' if cutting else colour(s.get('fill', '#000'))
        if paint and not faint: got.append((paint, to(fill(parts, s.get('fill-rule', 'nonzero')))))
        paint = None if cutting else colour(s.get('stroke')); wide = float(re.sub(r'[a-z%]+$', '', str(s.get('stroke-width', 1))) or 1)
        if paint and wide > 0 and not faint:
            cap = {'round': 1, 'square': 3}.get(s.get('stroke-linecap'), 2); join = {'round': 1, 'bevel': 3}.get(s.get('stroke-linejoin'), 2); miter = float(s.get('stroke-miterlimit', 4)); lines = []
            for p, closed in parts:
                if len(set(p)) < 2: continue
                q = [a for i, a in enumerate(p) if i == 0 or a != p[i - 1]]
                if closed and len(q) > 2:
                    r = Polygon(q); r = r if r.is_valid else LineString(q + q[:1]).buffer(1e-9); lines.append(Polygon(q).exterior.buffer(wide / 2, join_style=join, mitre_limit=miter) if Polygon(q).is_valid else LineString(q + q[:1]).buffer(wide / 2, cap_style=2, join_style=join, mitre_limit=miter))
                else: lines.append(LineString(q).buffer(wide / 2, cap_style=cap, join_style=join, mitre_limit=miter))
            if lines: got.append((paint, to(unary_union(lines))))
        return [(c, g if clip is None else make_valid(g).intersection(clip)) for c, g in got]

    def area_of(el, m, inherited, clip):
        t = tag(el)
        if not t or t in ('defs', 'clipPath', 'title', 'desc', 'metadata', 'style', 'linearGradient', 'radialGradient') or t.startswith('namedview'): return []
        s = style_of(el, inherited, css)
        if s.get('display') == 'none': return []
        if el.get('transform'): m = Matrix(el.get('transform')) * m
        if s.get('clip-path', 'none') != 'none':
            ref = ids[re.search(r'#([^)]+)\)', s['clip-path']).group(1)]; cut = []
            for c in ref: cs = dict(style_of(c, {}, css)); c2 = [(q, g) for q, g in area_of(c, m, {'_cut': 1, 'fill-rule': cs.get('clip-rule', 'nonzero')}, None)]; cut += [make_valid(g) for _, g in c2]
            cut = unary_union(cut); clip = cut if clip is None else clip.intersection(cut)
        return area(el, m, s, clip)

    def gradient(v):
        g = ids.get(re.search(r'#([^)]+)\)', v).group(1))
        while g is not None and not [c for c in g if tag(c) == 'stop'] and (g.get(HREF) or g.get('href')): g = ids.get((g.get(HREF) or g.get('href'))[1:])
        stops = [style_of(c, {}, css).get('stop-color') or c.get('stop-color') or (re.search(r'stop-color:([^;]+)', c.get('style') or '') or [0, '#888'])[1] for c in g if tag(c) == 'stop'] if g is not None else ['#888']
        return stops[len(stops) // 2]

    for c, g in area(root, top, {'fill': '#000'}, None):
        g = make_valid(g).intersection(page) if not g.is_empty else g
        if not g.is_empty: out.append((Color(c).hex[:7].lower(), unary_union(polygons(g))))
    return out, VIEW[2] * k


# Flags with a picture on them that needs more room than most, in bytes.
ROOM = {'kh': 4400, 'mx': 3400, 'es': 3000, 'lk': 3400}


def close(a, b): return max(abs(int(a[i:i + 2], 16) - int(b[i:i + 2], 16)) for i in (1, 3, 5)) < 26


def by_colour(shapes):
    """The same picture as one layer to a colour, each lying over the last. Far smaller when a picture goes back and forth between two colours."""
    seen, over = {}, Polygon()
    for c, g in reversed(shapes):
        c = next((k for k in seen if close(k, c)), c); g = make_valid(g); seen[c] = unary_union([seen.get(c, Polygon()), g.difference(over)]); over = unary_union([over, g])
    order = sorted(seen, key=lambda c: -seen[c].area); return [(c, unary_union([seen[k] for k in order[i:]]).buffer(.4, join_style=2).buffer(-.4, join_style=2)) for i, c in enumerate(order)]


def merge(shapes):
    out = []
    for c, g in shapes:
        if out and out[-1][0] == c: out[-1] = (c, unary_union([out[-1][1], g]))
        else: out.append((c, g))
    return out


def pack_flag(shapes, wide, budget):
    """The smallest honest drawing that fits: drop what nobody could see, and straighten curves only as far as it has to."""
    shapes = [(c, make_valid(g.simplify(.25))) for c, g in shapes if min(g.bounds[2] - g.bounds[0], g.bounds[3] - g.bounds[1]) > .8]
    ways = [merge(shapes)] + ([by_colour(shapes)] if len(merge(shapes)) > 8 else []); best = None
    for tol, thin in ((0.6, 0.6), (0.8, 0.9), (1.0, 1.1), (1.3, 1.4), (1.7, 1.7), (2.2, 2.0), (2.8, 2.5), (3.6, 3.2), (4.6, 4), (6, 5)):
        for layers in ways:
            over = Polygon(); kept = []
            for c, g in reversed(layers):
                seen = make_valid(g).difference(over)
                if seen.is_empty or seen.buffer(-thin).is_empty: continue
                g = unary_union([Polygon(p.exterior, [h for h in p.interiors if not Polygon(h).buffer(-thin).is_empty]) for p in polygons(g) if not p.buffer(-thin).is_empty])
                kept.append((c, g)); over = unary_union([over, make_valid(g)])
            out = [round(wide)]
            for c, g in merge(kept[::-1]):
                s = rings(g.simplify(tol))
                if s: c = c[1:]; out += [c[0] + c[2] + c[4] if c[0] == c[1] and c[2] == c[3] and c[4] == c[5] else c, s]
            if best is None or len(json.dumps(out)) < len(json.dumps(best)): best = out
        if len(json.dumps(best)) <= budget: break
        if tol < 6: best = None
    return best


# ---------- outlines ----------
# How much of a country is drawn: the biggest piece, and every other piece at least `crumb` as big as it, no further than `near` degrees away and inside `box`.
# holes: only South Africa keeps the hole in it, which is Lesotho.
OUTLINES = {
    'us': dict(crumb=.002, near=30, box=(-126, 24, -66, 50)), 'fr': dict(box=(-6, 41, 10, 52)), 'nl': dict(box=(3, 50, 8, 54), crumb=.001), 'no': dict(box=(4, 57, 32, 72)), 'es': dict(box=(-10, 35.9, 5, 44), crumb=.0009), 'pt': dict(box=(-10, 36, -6, 43)),
    'cl': dict(box=(-77, -57, -66, -17), crumb=.0006), 'nz': dict(box=(166, -48, 179, -34), crumb=.002), 'jp': dict(box=(129, 30.8, 146, 46), crumb=.002), 'gb': dict(box=(-9, 49.8, 2, 61), crumb=.002), 'gr': dict(crumb=.001), 'dk': dict(box=(8, 54.4, 13, 58), crumb=.002), 'ph': dict(crumb=.002), 'id': dict(crumb=.002),
    'ca': dict(crumb=.001), 'au': dict(box=(112, -44, 154, -10), crumb=.0008), 'my': dict(crumb=.002), 'hr': dict(crumb=.0015), 'se': dict(crumb=.001), 'mz': {}, 'za': dict(box=(16, -35, 33, -22), holes=True), 'pg': dict(crumb=.002), 'kr': dict(crumb=.003), 'it': dict(crumb=.0006), 'tn': dict(crumb=.002), 'jm': {}, 'cu': dict(crumb=.002),
    'ar': dict(crumb=.002), 'br': dict(crumb=.0006), 'fi': dict(crumb=.002, near=6), 'is': {}, 'ie': {}, 'mx': dict(crumb=.0006), 'co': dict(box=(-80, -5, -66, 13)), 'cr': dict(box=(-86.5, 8, -82, 11.5)), 'pa': dict(crumb=.002), 'de': dict(crumb=.0006), 'cm': {}, 'sn': dict(crumb=.002), 'vn': dict(crumb=.001), 'th': dict(crumb=.0005), 'tr': dict(crumb=.0006), 'eg': {}, 'lk': dict(crumb=.002),
}
NAMES = {'us': 'United States of America', 'gb': 'United Kingdom', 'cz': 'Czechia', 'kr': 'South Korea', 'mk': 'Macedonia'}


def world(folder):
    d = json.load(open(os.path.join(folder, 'countries-10m.json'))); (sx, sy), (tx, ty) = d['transform']['scale'], d['transform']['translate']; arcs = []
    for a in d['arcs']:
        x = y = 0; pts = []
        for dx, dy in a: x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)
    def loop(ids):
        pts = []
        for i in ids: a = arcs[i] if i >= 0 else arcs[~i][::-1]; pts += a[1:] if pts else a
        return pts
    def poly(rs): a, *holes = [r for r in map(loop, rs) if len(r) > 3] or [[]]; return Polygon(a, holes)
    return {g['properties']['name']: [p for p in (poly(rs) for rs in ([g['arcs']] if g['type'] == 'Polygon' else g['arcs'])) if p.area > 0] for g in d['objects']['countries']['geometries'] if g.get('arcs')}


def outline(pieces, o):
    """Equal-area, centred on the country, north up at its middle: no stretching towards the poles."""
    pieces = [make_valid(p) for p in pieces]
    if 'box' in o: b = box(*o['box']); pieces = [p for p in pieces if b.contains(p.representative_point())]
    main = max(pieces, key=lambda p: p.area); cos = lambda p: math.cos(math.radians(p.centroid.y)); size = lambda p: p.area * cos(p)
    pieces = [p for p in pieces if size(p) >= o.get('crumb', .004) * size(main) and p.distance(main) < o.get('near', 20)]
    x0, y0, x1, y1 = unary_union(pieces).bounds; lon, lat = math.radians((x0 + x1) / 2), math.radians((y0 + y1) / 2)
    def project(q):
        a, b = math.radians(q[0]) - lon, math.radians(q[1]); k = math.sqrt(2 / (1 + math.sin(lat) * math.sin(b) + math.cos(lat) * math.cos(b) * math.cos(a)))
        return k * math.cos(b) * math.sin(a), -k * (math.cos(lat) * math.sin(b) - math.sin(lat) * math.cos(b) * math.cos(a))
    g = unary_union([make_valid(Polygon([project(q) for q in p.exterior.coords], [[project(q) for q in h.coords] for h in p.interiors])) for piece in pieces for p in polygons(piece)]); g = g if o.get('holes') else unary_union([Polygon(p.exterior) for p in polygons(g)])
    x0, y0, x1, y1 = g.bounds; k = H / max(y1 - y0, x1 - x0); return affinity.affine_transform(g, [k, 0, 0, k, -x0 * k, -y0 * k])


def pack_outline(g, budget):
    x0, y0, x1, y1 = g.bounds
    for tol in (1.0, 1.3, 1.6, 2.0, 2.5, 3.0):
        # Closing the narrowest inlets and gaps first keeps a coast from turning into thorns
        s = g.buffer(tol * .6).buffer(-tol * .6).simplify(tol); s = unary_union([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 60]) for p in polygons(s) if p.area > 14]); out = [round(x1 - x0), round(y1 - y0), rings(s)]
        if len(out[2]) <= budget: break
    return out


def table():
    text = open(os.path.join(OUT, 'list.ts')).read().split('const TABLE = `')[1].split('`;')[0]; return [[c.strip() for c in r.split('|')] for r in text.strip().split('\n')]


def save(name, d):
    file = os.path.join(OUT, name); body = ',\n'.join(f'{json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in sorted(d.items())); open(file, 'w').write('{\n' + body + '\n}\n'); return os.path.getsize(file)


if __name__ == '__main__':
    flags_from, world_from, only = sys.argv[1], sys.argv[2], sys.argv[3:]; load = lambda n: json.load(open(os.path.join(OUT, n))) if os.path.exists(os.path.join(OUT, n)) else {}; flags, outs = load('flags.json'), load('outlines.json'); rows = table(); land = world(world_from)
    for code, name, _, flag, out, *_ in rows:
        if only and code not in only: continue
        flags.pop(code, None); outs.pop(code, None)
        if flag != '-': shapes, wide = flag_shapes(os.path.join(flags_from, 'svg', f'{code}.svg')); flags[code] = pack_flag(shapes, wide, ROOM.get(code, 2600)); print(f'{code} flag {len(json.dumps(flags[code]))}', flush=True)
        if out != '-': outs[code] = pack_outline(outline(land[NAMES.get(code, name)], OUTLINES.get(code, {})), 2300 if code in ('id', 'ph') else 1500); print(f'{code} outline {len(outs[code][2])}', flush=True)
    a, b = save('flags.json', flags), save('outlines.json', outs); have = lambda d: "new Set('" + ' '.join(sorted(d)) + "'.split(' '))"
    open(os.path.join(OUT, 'have.ts'), 'w').write(f"""// Which countries have a drawing, so a day can be checked without loading any. Written by tools/flyby/banners/make-places.py.
const FLAGS = {have(flags)};
const OUTLINES = {have(outs)};
export const canDraw = (p: {{ code: string; as: 'flag' | 'outline' }}) => (p.as === 'flag' ? FLAGS : OUTLINES).has(p.code);
""")
    print(f'flags {a:,} bytes, outlines {b:,} bytes, together {a + b:,}')
