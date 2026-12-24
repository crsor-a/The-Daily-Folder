"""The gavel, and the block it lands on: two loose props that fill the screen when the case ends.

    python tools/gavel/gavel.py final          # makes both: public/gavel/gavel.* and public/gavel/block.*

gavel: the origin is the middle of the grip, where the hand closes, and everything turns about it. The handle runs to -z and the head's axis is upright, so
turning about +x lifts the head. Lying level it has just landed: put the origin REST above the top of the block, with the head over the block's middle, REACH ahead.
block: the origin is the middle of its foot. Its top is at y = TOP. These three numbers are in each file's extras as `rest`, `reach` and `height`.

Turned wood is all slow curves, and in steps of blocks those shine in shabby patches. So the shape is smooth, and the blocks are in the colour: the surface is cut
into tiles about 3 mm wide, each one flat shade, picked by where it lies in one solid piece of walnut. That is why the growth rings on the ends meet the grain on the sides."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
REACH = .205; REST = .0525; TOP = .035; TILE = .0029; n1, n2, n3_ = noise3(11, 24), noise3(5, 24), noise3(8, 24)
WOOD = [f'gavelWalnut{i}' for i in range(1, 7)]; WORN = [f'gavelWorn{i}' for i in range(1, 5)]; smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def turn(profile, wide, along, sharp=24):
    """Spins an outline, written bottom to top, into tiles. wide: across the grain. along: with it, and as fine as `wide` wherever the outline runs flat, because that is end grain."""
    out = [profile[0]]
    for (r0, y0), (r1, y1) in zip(profile, profile[1:]):
        l = np.hypot(r1 - r0, y1 - y0); n = max(1, int(np.ceil(l / (along if abs(y1 - y0) > abs(r1 - r0) else wide)))); out += [(r0 + (r1 - r0) * i / n, y0 + (y1 - y0) * i / n) for i in range(1, n + 1)]
    return lathe(out, int(round(2 * np.pi * max(r for r, _ in profile) / wide)), sharp)
def press(m, depth):
    """Pushes the surface in by depth(p) metres, and tips the shading to match."""
    e = .0008; g = np.stack([(depth(m.p + e * np.eye(3)[a]) - depth(m.p - e * np.eye(3)[a])) / (2 * e) for a in range(3)], 1); g -= m.n * (g * m.n).sum(1, keepdims=True); n = m.n + g; return Mesh(m.p - m.n * depth(m.p)[:, None], n / np.linalg.norm(n, axis=1, keepdims=True), m.i)
def tiles(s, m, pick, place=lambda m: m):
    """Gives each tile (two triangles) the material pick(middle of it) names."""
    f = m.p[m.i]; l = np.linalg.norm(f - np.roll(f, -1, 1), axis=2); j = l.argmax(1); I = np.arange(len(f)); key = pick((f[I, j] + f[I, (j + 1) % 3]) / 2)      # the middle of a tile is the middle of its slanting side, which both halves share
    for name in dict.fromkeys(key): f = m.i[key == name]; u, inv = np.unique(f, return_inverse=True); s.smooth(name, place(Mesh(m.p[u], m.n[u], inv.reshape(-1, 3))))
def walnut(p, pith, seed=0):
    """Which of six shades one spot of a solid piece of walnut has. It grew along y, round a middle at `pith`."""
    x, y, z = p.T; d = np.hypot(x - pith[0], z - pith[1]) + .0022 * n1(x * 45 + seed, y * 9, z * 45); ring = (d / .0062) % 1; late = smooth(.55, .95, ring) * (1 - smooth(.97, 1., ring)); streak = n2(x * 330 + seed, y * 16, z * 330); cloud = n3_(x * 60, y * 14 + seed, z * 60)
    return np.clip((5.6 * (.56 + .62 * (streak - .5) + .42 * (cloud - .5) - .34 * late)).astype(int), 0, 5)
def wood(p, pith, worn, seed=0, pale=0):
    """worn: 0 to 1 at each spot, how much of the polish has gone. pale: how much lighter the wood has gone without losing its polish."""
    k = np.clip(walnut(p, pith, seed) + np.round(pale + .6 * (n1(p[:, 0] * 260, p[:, 1] * 30, p[:, 2] * 260) - .5) * (np.asarray(pale) > .1)).astype(int), 0, 5); q = p * 210; w = worn + .5 * (n1(q[:, 0], q[:, 1], q[:, 2]) - .5) * (worn > .02); return np.where(w > .5, np.array(WORN)[np.clip(k * 4 // 6, 0, 3)], np.array(WOOD)[k])

def gavel():
    s = Scene('gavel', 'gavel', kind='prop'); head = lambda m: m.move((0, 0, -REACH)); PITH = (.021, -.034)
    s.vol((-.005, -.005, -.035), (.005, .005, -.030), .0025, at=(0, 0, .0012 - REACH), light=.005, bottom=True).fill('gavelWalnut2')       # the handle goes right through, and shows its square end
    # ——— the head: a barrel with a crisp bead either side of the brass, and faces that have been hit for eighty years ———
    half = [(.0305, .0128), (.0325, .0130), (.0338, .0145), (.0338, .0162), (.0325, .0177), (.0290, .0180), (.0284, .0192), (.0290, .0204), (.0312, .0207), (.0317, .0250), (.0312, .0310), (.0298, .0360), (.0276, .0400), (.0256, .0412), (.0252, .0424), (.0262, .0436), (.0292, .0440), (.0298, .0456), (.0297, .0480), (.0286, .0502), (.0262, .0518), (.0225, .0524), (0, .0525)]
    hit = lambda p: smooth(.0425, .0515, np.abs(p[:, 1]) + .003 * (n1(p[:, 0] * 90, p[:, 1] * 30, p[:, 2] * 90) - .5)) * np.where(p[:, 1] < 0, 1, .82)
    rng = np.random.default_rng(3); knocks = [(*(np.array([np.cos(a), np.sin(a)]) * r), rng.uniform(.003, .007), rng.uniform(.0003, .0008), sg) for sg in (-1, -1, -1, 1) for a, r in zip(rng.uniform(0, 6.28, 7), rng.uniform(.004, .026, 7))]
    dent = lambda p: sum(np.where(np.sign(p[:, 1]) == sg, d * np.exp(-((p[:, 0] - x) ** 2 + (p[:, 2] - z) ** 2) / w ** 2) * smooth(.047, .051, np.abs(p[:, 1])), 0) for x, z, w, d, sg in knocks) + .0024 * smooth(.0005, .0065, p[:, 0] * .72 + p[:, 2] * .5 - p[:, 1] * .48 - .0425) * (p[:, 1] < -.04)      # the last: a chip out of the rim
    for up in (1, -1):
        o = half if up > 0 else [(r, -y) for r, y in half][::-1]; m = press(turn(o, TILE, .010), dent); tiles(s, m, lambda p: wood(p, PITH, hit(p)), head)
    # the band: one broad ring of brass with a fine line turned in it either side
    s.smooth('gavelBrass', head(lathe([(.0300, -.0128), (.0318, -.0126), (.0322, -.0118), (.0322, -.0102), (.0312, -.0098), (.0312, -.0092), (.0322, -.0088), (.0327, -.004), (.0328, 0), (.0327, .004), (.0322, .0088), (.0312, .0092), (.0312, .0098), (.0322, .0102), (.0322, .0118), (.0318, .0126), (.0300, .0128)], 96, 24)))
    # ——— the handle: written along its length, from the knob behind the hand to the head ———
    along = lambda m: m.move((0, 0, 0), tilt=-90)                                   # its own +y becomes -z
    grip = [(0, -.0765), (.0055, -.0760), (.0092, -.0735), (.0112, -.0690), (.0112, -.0645), (.0095, -.0605), (.0078, -.0585), (.0076, -.0570), (.0088, -.0560), (.0094, -.0545), (.0088, -.0530), (.0080, -.0522), (.0098, -.0480), (.0117, -.0370), (.0128, -.0200), (.0130, -.0050), (.0123, .0200), (.0108, .0600), (.0093, .1000), (.0083, .1300), (.0079, .1480)]
    held = lambda p: 2.6 * np.exp(-(((p[:, 1] - .012) / .030) ** 2)) * smooth(-.2, .9, p[:, 2] / np.maximum(np.hypot(p[:, 0], p[:, 2]), 1e-6))      # where a thumb goes, and the end that gets put down first
    tiles(s, turn(grip, .0027, .013), lambda p: wood(p, (.055, .02), .56 * smooth(-.070, -.0755, p[:, 1]), 7, held(p)), along)
    s.smooth('gavelBrass', along(lathe([(.0079, .1478), (.0098, .1480), (.0104, .1488), (.0104, .1505), (.0094, .1512), (.0094, .1525), (.0104, .1532), (.0122, .1590), (.0136, .1650), (.0142, .1760)], 48, 24)))
    s.extra.update(rest=REST, reach=REACH); s.shot('front', (.34, .16, -.02), (0, -.005, -.13), fov=36, wide=52); s.shot('face', (.17, -.16, -.40), (0, -.02, -.2), fov=36, wide=52); s.shot('hand', (.17, .16, .22), (0, 0, -.06), fov=40, wide=56)
    return s

def block():
    s = Scene('block', 'gavel', kind='prop'); PITH = (-.052, .031)       # sawn from a plank, so its grain runs along x
    foot = [(.0600, .0030), (.0665, .0030), (.0690, .0034), (.0708, .0060), (.0708, .0100), (.0690, .0125), (.0655, .0128), (.0650, .0140)]; top = [(.0650, .0228), (.0668, .0232), (.0668, .0275), (.0655, .0312), (.0625, .0338), (.0585, .0349), (.0520, TOP), (.0500, .0349), (.0496, .0342), (.0488, .0342), (.0484, .0349), (.0470, TOP), (0, TOP)]
    # where it lands: a worn hollow, a little off the middle because judges are, crossed by half-moons from the edge of the head
    X, Z = .003, -.004; far = lambda p, x=X, z=Z: np.hypot(p[:, 0] - x, p[:, 2] - z); up = lambda p: p[:, 1] > .0335
    worn = lambda p: up(p) * smooth(.046, .028, far(p) + .012 * (n1(p[:, 0] * 80, 1, p[:, 2] * 80) - .5)) + ~up(p) * .52 * smooth(.0660, .0672, np.hypot(p[:, 0], p[:, 2]))
    moons = [(.006, .010, 40), (-.010, .004, 150), (.012, -.012, -70), (-.004, -.016, 200), (0, .004, 95), (.008, -.002, 10)]
    dent = lambda p: up(p) * (.0011 * smooth(.040, .008, far(p)) + sum(.0006 * np.exp(-((far(p, x, z) - .0262) / .0011) ** 2) * smooth(.45, .9, np.cos(np.arctan2(p[:, 2] - z, p[:, 0] - x) - np.radians(a))) for x, z, a in moons))
    for o in (foot, top): tiles(s, press(turn(o, TILE, .0035 if o is foot else .003), dent), lambda p: wood(p[:, [1, 0, 2]], PITH, worn(p), 3))
    s.smooth('gavelBrass', lathe([(.0650, .0138), (.0668, .0140), (.0673, .0148), (.0673, .0162), (.0664, .0167), (.0664, .0201), (.0673, .0206), (.0673, .0220), (.0668, .0228), (.0650, .0230)], 128, 24)); s.vol((-.07, 0, -.07), (.07, .005, .07), .0025, light=.01, soft=.006).cyl((0, 0), .056, 0, .005, 'gavelFelt')
    s.extra.update(height=TOP); s.shot('front', (.17, .17, .24), (0, .012, 0), fov=36, wide=52); s.shot('top', (.0, .30, .10), (0, .02, 0), fov=36, wide=52); return s

if __name__ == '__main__':
    for make in (gavel, block): make().finish()
