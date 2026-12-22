# The Fine Voxel Engine: the making side

Turns places written in Python into finished, lit files the browser can draw. **Everything about using it is in [docs/fine-voxel-engine.md](../../docs/fine-voxel-engine.md);** the look it serves is in [docs/graphical-style.md](../../docs/graphical-style.md).

```bash
python tools/voxel/new.py mygame kitchen          # start a place (add --outdoors for one under the sky)
python tools/mygame/kitchen.py check              # counts and warnings, seconds
python tools/mygame/kitchen.py draft              # a quick look, a minute or two
python tools/mygame/kitchen.py final              # the real light, for committing
python tools/mygame/kitchen.py final candle       # one lamp group again, whatever happened
python tools/mygame/kitchen.py write              # writes the files again from the last bake, after moving a camera
```

| File | Job |
|---|---|
| `new.py` | Starts a game's scene |
| `scene.py` | `Scene`: collects everything, bakes, cleans the light, writes the files |
| `vox.py` | `Vol`: a box of blocks, and the shapes you can put in it |
| `smooth.py` | What isn't blocks: `lathe`, `slab`, `rod`, `bar`, `pipe` |
| `check.py` | The warnings |
| `kit/` | Walls, furniture, lamps, plants, streets |
| `showroom/` | The places in `/voxel.html` |
| `mesh.c` | The fast parts, compiled on first use |
