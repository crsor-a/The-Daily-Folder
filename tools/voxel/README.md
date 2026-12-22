# The block kit

Turns shapes written in Python into a finished, lit room the browser can draw. The look it serves: [docs/graphical-style.md](../../docs/graphical-style.md). The example to copy from: `tools/crawford/`.

## Setting up

Needs Python 3.13, `gcc`, and these packages in an environment **outside the repo**:

```bash
python3 -m venv ~/voxel && ~/voxel/bin/pip install bpy numpy scipy pillow
```

`bpy` is Blender as a Python package. Nothing else of Blender is needed.

## Making a room

```python
import json, sys; sys.path.insert(0, 'tools/voxel')
from scene import Scene; from smooth import lathe

s = Scene('kitchen', 'public/mygame', json.load(open('src/games/mygame/materials.json'))); M = s.id
v = s.vol((-3, -.1, -3), (3, 3, 3), .01, shell=True)          # a room, 1 cm blocks, seen from inside
v.box((-3, -.1, -3), (3, 0, 3), M['floor'])
s.smooth('porcelain', lathe([(0, 0), (.1, .01), (.13, .02)], 64).move((0, .75, 0)))
s.lamp('base', 'area', (0, 2.9, 0), size=(.1, .1), lumens=600, kelvin_=2800)
s.grid((-2, .3, -2), (2, 2.3, 2), (1, 1, 1))                  # light samples in mid-air, for anything that moves
s.finish()
```

| Command | Does |
|---|---|
| `python room.py check` | Counts triangles and picture sizes. A few seconds |
| `python room.py 20` | Quick bake, about 5 minutes. Blotchy; for looking at |
| `python room.py 128` | Final bake, about 25 minutes on 4 cores |
| `python room.py 20 candle` | Bakes one lamp group again |
| `python room.py 0` | Writes the files again from the last bake |

Set `VOXEL_CACHE` to a folder outside the repo to keep bakes between runs.

**What needs a new bake:** moving or reshaping anything, or changing a lamp. **What doesn't:** colours, shine and patterns in the materials file. But bounced light keeps the old colours until you do.

## The pieces

| File | Job |
|---|---|
| `vox.py` | `Vol`: a box of blocks. `box`, `cut`, `cyl`, `tube`, `ball`, and `fn` for any shape you can write as a formula |
| `smooth.py` | What isn't blocks: `lathe`, `slab`, `rod`, `block` |
| `scene.py` | `Scene`: collects it all, bakes, cleans the light, writes the files |
| `mesh.c` | The fast parts, compiled on first use |

**Options on `s.vol(...)`**

| Option | Use |
|---|---|
| `shell=True` | A room seen from inside. Its outer skin is never drawn |
| `turn`, `at` | A loose object's own angle and place |
| `light` | How fine its baked light is, in metres. 0.04 unless you say |
| `soft` | For curved things: shares light round corners within this distance. About 0.03–0.05 |
| `part` | A name, for anything that moves or hides by itself |
| `bottom=True` | Draw the underside |

**Materials** are a JSON file shared by Python (for bounced light) and the browser (for everything else):

| Key | Means |
|---|---|
| `c` | Shades for the units (boards, slabs) |
| `j` | Joint or vein colour |
| `kind` | The pattern: `plain`, `plaster`, `wood`, `woodH`, `stone`, `strata`, `units`, `metal`, `leather`, `boucle`, `rug`, `picture` |
| `u` | Unit size in metres |
| `r`, `metal` | Roughness, and whether it's metal |
| `v`, `grime` | How much single blocks vary, and how strong the grime map is |
| `relief` | Tiny bumps in the shading, for cloth |
| `glow`, `tint` | Shines by itself |
| `glass` | Drawn separately, and light passes through |

## In the browser

`loadRoom` in `src/voxel/room.ts` fetches the files, paints the blocks and returns a `Room`: its lamps by group name, its moving parts by name, and `lightAt(point)` for lighting something that moves. `Mirror` draws one true reflection. The room must stand in a world that has been told it's indoors: `world.indoors(...)`, in [environment-engine.md](../../docs/environment-engine.md).

`/voxel.html` shows any room: `?room=mygame/kitchen&at=0,1.6,2&look=0,-10&fov=50`. Add `&show=1` for colours alone, `&show=2` for light alone, `&weather=snow` for the view.

## Traps

- **Order in the materials file is the material's number.** Add new ones and bake again, or everything shifts by one.
- **At most 64 block objects** in a room, and four lamp groups besides `base`.
- **Blocks don't merge through hidden blocks.** It looks like a free saving, but the hidden part shows as a dark hairline where it touches the far surface.
- **One stray bright ray makes a spot.** `clean()` removes the ones it can recognize; more samples fix the rest.
- **Lamps behind lampshades** pass through anything marked `glow`.
- **Curved things under 1 cm** are cheap. Large flat walls under 1 cm are not: watch the colour picture's size in `check`.
