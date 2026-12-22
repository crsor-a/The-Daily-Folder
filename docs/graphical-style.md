# The Graphical look

The one visual style for **every Graphical game**: tiny blocks, serious light. It follows the approach of the game Teardown. Only 3D games are realistic.

- **Decided by the owner, 2026-12-22.** It replaces "photorealistic" for this class.
- **The blocks cover everything we build:** ground, buildings, rooms, furniture, props.
- **The sky and the weather are not ours to restyle.** They come from the [Environment Engine](environment-engine.md) exactly as they are.
- **The evidence** is in [the research](library/research/teardown-look/README.md). This page says what we do with it. Numbers marked *start* are first guesses to tune by eye; nothing here has been rendered yet.
- **First game to use it:** [Crawford](crawford-plan.md), which also builds the shared kit below.

**Study Teardown, never take from it.** No Teardown textures, models, palettes or names in our files or on screen. Make every texture ourselves or start from CC0 photographs.

## The look in one line

**A beautifully lit model of a real place, made of thousands of tiny blocks.** You believe the room first and notice the blocks second.

## The eight rules

1. **One block, one flat colour.** Nothing is ever drawn inside a block: no picture on its face, no outline, no grid.
2. **Neighbouring blocks are never quite the same.** Richness comes from many blocks together.
3. **A grime map lies over everything, one dot per block.** This is what makes the ground look so good: real stains, cracks and wear, turned into patterns of blocks.
4. **The same map changes the shine.** Reflections break up block by block, like worn varnish or damp stone.
5. **Light is smooth and much finer than the blocks.** Soft shadows cross them without stepping. Light that changes block by block ruins the look.
6. **Every lamp has a size, and is visible.** Light comes only from things you can see or could point to, so shadows are sharp at the foot and soft far away.
7. **Surfaces are dull and fairly dark; lamps bring the colour.**
8. **Things are really built.** Walls have frames, skirting and thickness. Windows sit back in their openings. Doors are door-sized.

## How big is a block?

Choose by **how large it lands on screen**, at the distance the camera really sees it. Aim for **4–8 pixels**. Under 2 it shimmers and the style disappears; over 12 it looks like Minecraft.

At a 45° view in a picture 565 pixels tall, a block covers `682 × size ÷ distance` pixels:

| Distance | Block |
|---|---|
| Under 2 m: the hero object, things on a desk | 1 cm |
| 2–5 m: furniture, nearby walls | 2.5 cm |
| 5–12 m: the far side of a room, a street front | 5 cm |
| Beyond 12 m: buildings, ground, trees | 10 cm |
| A skyline kilometres away | 5 m, *start* |

- **Never mix sizes on one continuous surface.** Change size where one thing meets another: a skirting, a rug edge, a step.
- **If the camera moves close, the closest view decides.**
- **Loose things sit at slight angles** on their own grid: chairs, books, crates. That alone stops it looking like a block-building game.

**What stays smooth:** glass, water, smoke, flame, rain, wires, screens, lettering, and anything thinner than its block (cutlery, stems, cloth folds). Smooth glass against honest blocks is part of the charm.

## Making a surface

Build the colour in this order:

1. **Colour by unit first:** each brick, board, slab or tile gets its own shade from 4–8 close ones.
2. **Then a little per block:** ±4–8% brightness, ±0.05–0.15 roughness.
3. **Then the grime map:** big soft blotches 0.5–4 m across, 10–25% contrast, with fine grain on top. It must not repeat within 256 blocks, and each object starts at a different place in it. Sample it to the nearest dot, never smoothed.
4. **Then a few odd ones:** 1–3% of blocks, noticeably darker, in clusters.
5. **Then wear where life happens:** feet, hands, water, chair backs.

**Random speckle alone looks like TV static.** The big blotches do the work. **Leave one calm surface in every view:** a rug, a plain wall.

| Surface | How | Colours, *start* |
|---|---|---|
| Asphalt | 5–7 greys, cracks one block deep, worn lines | `#605f5c` `#53514e` `#41403d` |
| Paving | Mixed slabs 3–8 blocks across, flush darker joints | `#887566`, joint `#504947` |
| Grass | Real columns 1–3 blocks tall, a third missing so dirt shows | `#4a5229` `#3c4121`, some brown |
| Dirt | Browns, one-block steps, grass creeping over the edge | `#533a1a` `#2e2510` |
| Brick | Colour per brick, pale joints, the odd wrong brick | `#603821` `#3e2115`, joint `#72634f` |
| Boards | Colour per board, staggered, strong shine variation | `#775941` `#5c432f` |
| Panelling | Lighter panel, darker frame, set in one block | `#754e2c` `#54331a` |
| Plaster | One colour, ±3–5%, broad cloudy blotches | `#918171` `#6e5f52` |
| Cloth, rug | Nearly flat, dull | dark |
| Metal | Nearly one colour; interest comes from reflections | `#2c2d30` |

More recipes and measured sizes: [2-art.md](library/research/teardown-look/2-art.md). Outside, wear can be rust and moss. **Somewhere expensive, wear is polish:** a walked lane in the marble, patina on brass.

## Light

**Outdoors,** the Environment Engine lights the scene: sun, moon, sky, fog, wet ground, puddles, snow. The game adds lamps. Its smooth puddles and settled snow lie on our blocks, and that contrast is right.

**Indoors,** nothing changes except what we choose to change, so the light is worked out beforehand in Blender and shipped as a picture of light (a lightmap):

- **One dot of light every 2.5 cm,** whatever the block size, smoothly blended. Finer (1.25 cm) under important props.
- **Every lamp is an area light** at its real size.
- **Darken at room scale:** corners and undersides fall away over metres, not just at the crease.
- **Bounced light:** Teardown has none, which risks black corners at night. Bake it separately, add about half (*start*), and merge the two before shipping.
- **The baked picture holds no shine.** Reflections and lamp highlights are added live; without them a room looks like chalk.
- **Lamps that flicker or switch** get their own layer. Four fit in one extra picture.
- **Anything that moves** takes its light from a coarse grid of samples and casts one live shadow.

**Mood targets for a dark room** (measured from Teardown's own night interior):

| | Target |
|---|---|
| Average brightness | 35–50 of 255 |
| Pixels brighter than 100 | about 1–5% |
| Darkest corners | still readable, never pure black |
| Colour | one warm main light, one small cool one |

## Reflections

- **Everywhere:** a picture of the room itself, corrected for the room's shape and blurred by roughness. Never let sky or lamps show through a wall.
- **One true mirror in view at a time,** for the floor or window that matters most. Half size, blurred. With a still camera, redraw it only when something moves.
- **Vary shine between materials.** Marble, brass, varnish and velvet should answer the same lamp four different ways.

## Edges

Blocks keep square outlines, but nearby exposed edges catch a **hairline of light**, done in shading over the outer 10–15% of the block. Never model the bevel. Fade it out before a block is 3 pixels wide. An obvious bevel on every cube looks like plastic bricks.

## Finish

Bloom from bright lamps only, a fixed exposure indoors, a slight grain so dark areas don't band, a gentle vignette. A shallow depth of field gives the model-village feeling; use it only with a still camera. No motion blur, no smearing between frames.

Teardown's own colour curve is `1 - exp(-colour)`. The engine uses a different one (AgX). Compare both in the first test picture, then keep one for the whole class.

## Playful, not silly

- Serious light, chunky proportions, objects that look as if you could pick them up.
- **Slightly animated:** flicker, steam, a swaying lamp, rain on glass, a ferry crossing. A few movers, all believable.
- The jokes are in the signs and props, never in the lighting.

**People: not settled.** The owner hasn't decided how people look in this style. Leave them out entirely until they do. The realistic people built for Crawford were rejected and deleted.

## The shared kit (to build, with Crawford)

One kit for every Graphical game. Don't build a second.

| Part | Job |
|---|---|
| `tools/voxel/` | Python: describe shapes, turn them into blocks, merge them into flat rectangles, lay out and bake the light, pack the files |
| `src/voxel/` | Loads a packed scene; the block material; reflections; edges; lamp layers |
| `public/<game>/` | The finished files |
| `voxel.html` | Development test page: each material in good light, block sizes side by side |

**How it works**
1. Shapes are described in code and sampled at each block's centre. One byte per block says which material it is.
2. **Merge neighbouring faces by material only,** and let the shader work out each block's shade from its position. In a test room at 2.5 cm that gave 107,000 triangles; merging by colour as well gave 1,726,000.
3. Blender bakes the light. Turn its denoiser off and clean up noise afterwards, across blocks in the same plane, or edges get dark seams.
4. In the browser it's an ordinary `MeshStandardMaterial` with our additions, so the engine can still wet it, snow on it and put it in fog.

**Don't** draw the blocks by tracing rays through volumes, as Teardown does. It does that because its world breaks. Ours doesn't, and laptops couldn't keep up.

**Keep roughness in the shading.** Physically knocking blocks out of walls more than doubled the triangles.

Triangle-count scripts to start from: [experiments](library/research/teardown-look/experiments/). Blender runs as a Python package (`bpy`, worked on Python 3.13); install it outside the repo.

## Budget for one game

| | Most |
|---|---|
| Triangles in view, reflections included | 500,000 |
| Draw calls, all passes | 120 indoors, 250 outdoors |
| Graphics memory for the scene | 80 MB |
| Download | 15 MB; aim for 6–11 |

## Is it right? Check every scene

- [ ] Cover the lighting (view the colours alone): dull, varied, nothing near white
- [ ] Cover the colours (view the light alone): soft, smooth, no steps, no seams
- [ ] Shrink it to a thumbnail: it reads as a real place
- [ ] Look at one square metre: you can see the blocks, and no two neighbours match
- [ ] The brightness targets above are met
- [ ] A slow camera move doesn't sparkle or show cracks
- [ ] Materials differ in shine, not only in colour
- [ ] Nothing in the picture was copied from Teardown

| If it looks like | The cause is usually |
|---|---|
| Minecraft | Blocks too big, pictures on faces, everything on one grid |
| Cheap plastic | Clean bright colours, one shine everywhere, heavy bevels |
| TV static | Speckle without blotches |
| A doll's house | Even light, no dark areas, no visible lamp |
| A cardboard set | Thin walls, no frames or skirting |
| Chalk | Baked light with no live reflections |
