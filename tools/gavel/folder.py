"""The case folder: two loose props. Everything you read in Gavel lies in one of them.

    python tools/gavel/folder.py final          # makes both: public/gavel/folder.* and public/gavel/shut.*

folder: open, with the case in it. The words are HTML laid over both pages at once (src/games/gavel/Folder.tsx), so the two top sheets are blank, flat and level:
their top is at y = `lies`, and together they measure `page` (across, deep). shut: the same folder closed, for before the case begins and after it ends.
The origin of each is the middle of its back, lying on a desk, with the reader at +z."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
W, D = .39, .4826; TOP = .0098; FW, FD = .402, .497; rng = np.random.default_rng(7)

def corner(x0, z0, x1, z1, r, n=6):
    """A sheet's outline with softened corners: (r at the left, r at the right)."""
    out = []
    for cx, cz, a, k in ((x0, z0, 180, r[0]), (x1, z0, 270, r[1]), (x1, z1, 0, r[1]), (x0, z1, 90, r[0])):
        q = lambda s0, s1: (cx + k * s0, cz + k * s1); sx, sz = (1 if cx == x0 else -1), (1 if cz == z0 else -1)
        for i in range(n + 1): t = np.radians(a + 90 * i / n); out.append((cx + sx * k + k * np.cos(t), cz + sz * k + k * np.sin(t)))
    return out
def sheet(cx, y, cz=0, w=W, d=D, turn=0, thick=.0006, r=(.001, .001)): return slab(corner(-w / 2, -d / 2, w / 2, d / 2, r), 0, thick, .0001).move((cx, y, cz), turn)
def clip(x, z, y): return pipe([(x - .004, y, z + .020), (x - .004, y + .0004, z - .010), (x, y + .0006, z - .014), (x + .004, y + .0004, z - .010), (x + .004, y, z + .016), (x + .0008, y, z + .0195), (x - .0024, y, z + .016), (x - .0024, y, z - .004)], .00055, 6, .003)
def seed(s): s.vol((-.004, 0, -.004), (.004, .002, .004), .002, light=.005, bottom=True).fill('manila')

def folder():
    s = Scene('folder', 'gavel', kind='prop'); seed(s)
    # the card: two leaves, the crease between them, and a tab along the right-hand edge with the case's label
    for q in (-1, 1): s.smooth('manila', slab(corner(min(0, q * FW) + (.004 if q > 0 else 0), -FD / 2, max(0, q * FW) - (.004 if q < 0 else 0), FD / 2, (.012, .001) if q < 0 else (.001, .012)), .0004, .0022, .0004))
    s.smooth('manila', slab(corner(-.0052, -FD / 2, .0052, FD / 2, (.001, .001)), .0008, .0016, .0003)); s.smooth('manila', slab(corner(FW - .004, -.19, FW + .020, -.04, (.001, .008)), .0006, .0020, .0004)); s.smooth('paper', slab(corner(FW + .001, -.178, FW + .015, -.052, (.001, .002)), .0020, .0024, .0001))
    # what's underneath, never quite straight: a thick pile on the right, a few pages on the left
    for i in range(9): s.smooth('paper', sheet(W / 2 + .004 + rng.normal(0, .0022), .0024 + .0008 * i, rng.normal(0, .0022), turn=float(rng.normal(0, .5))))
    for i in range(5): s.smooth('paper', sheet(-W / 2 - .004 + rng.normal(0, .0020), .0024 + .0008 * i, rng.normal(0, .0020), turn=float(rng.normal(0, .45))))
    s.smooth('casePaper', sheet(W / 2 + .001, TOP - .0006, w=W - .002)); s.smooth('casePaper', sheet(-W / 2 - .001, TOP - .0006, w=W - .002))
    s.smooth('casePaper', slab(corner(-W + .004, -D / 2 + .004, -.006, D / 2 - .004, (.001, .001)), .0060, TOP - .0007, .0001))            # the left side is thinner, so it is packed up to the same height
    s.extra.update(lies=TOP, page=[2 * W, D]); s.shot('front', (.1, .62, .5), (0, 0, 0), fov=44, wide=66); s.shot('edge', (.55, .1, .36), (.2, 0, 0), fov=30, wide=44); return s

def shut():
    s = Scene('shut', 'gavel', kind='prop'); seed(s); n = 12; h = .0024 + .0008 * n
    s.smooth('manila', slab(corner(-FW / 2, -FD / 2, FW / 2, FD / 2, (.001, .012)), .0004, .0022, .0004)); s.smooth('manila', slab(corner(FW / 2 - .004, -.19, FW / 2 + .020, -.04, (.001, .008)), .0006, .0020, .0004)); s.smooth('paper', slab(corner(FW / 2 + .001, -.178, FW / 2 + .015, -.052, (.001, .002)), .0020, .0024, .0001))
    for i in range(n): s.smooth('paper', sheet(.002 + rng.normal(0, .0024), .0024 + .0008 * i, rng.normal(0, .0024), turn=float(rng.normal(0, .5))))
    s.smooth('manila', slab(corner(-FW / 2, -FD / 2, FW / 2 - .003, FD / 2, (.001, .012)), h + .0006, h + .0024, .0004)); s.smooth('manila', slab(corner(-FW / 2 - .0016, -FD / 2, -FW / 2 + .0014, FD / 2, (.0006, .0006)), .0004, h + .0024, .0004))
    s.smooth('paper', slab(corner(-.075, -.115, .075, -.035, (.002, .002)), h + .0024, h + .0028, .0001))                                    # the label
    # a strap of red tape round it, which is where the phrase comes from
    s.smooth('redTape', slab(corner(-FW / 2 - .0022, .085, FW / 2 + .0006, .099, (.0004, .0004)), h + .0024, h + .0029, .0002)); s.smooth('redTape', join([slab(corner(-.018, -.0045, .018, .0045, (.004, .004)), h + .0029, h + .0040, .0004).move((.012, 0, .092), a) for a in (24, -28)]))
    s.extra.update(lies=h + .0024); s.shot('front', (.1, .5, .42), (0, 0, 0), fov=40, wide=60); return s

if __name__ == '__main__': folder().finish(); shut().finish()
