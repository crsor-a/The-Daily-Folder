# The Graphical look

The one visual style for **every Graphical game**: very small blocks, realistic light, a fresh modern finish. Only 3D games are fully realistic.

- **Decided by the owner, 2026-12-22,** starting from the game Teardown. Then, on seeing the first version rendered: *"way smaller blocks and a far more realistic look, based off the same core… realistic, modern, fresh-looking, passes as a 2026 game."* **That's the bar.** Where the research disagrees with this page, this page wins.
- **The blocks cover everything we build:** ground, buildings, rooms, furniture, props.
- **The sky and the weather are not ours to restyle.** They come from the [Environment Engine](environment-engine.md) exactly as they are.
- **Used by** [Crawford](crawford-plan.md), where most numbers below come from, [Gavel](gavel-plan.md) and [Flyby](flyby-plan.md), the first one outdoors.
- **The evidence** is in [the research](library/research/teardown-look/README.md). **The story,** with what was tried and turned down, is in [graphical-history.md](graphical-history.md).

**Study Teardown, never take from it.** No Teardown textures, models, palettes or names in our files or on screen. Make every texture ourselves or start from CC0 photographs.

## The look in one line

**A real, beautifully lit place that turns out, up close, to be made of blocks.** At a glance it passes for realistic. The blocks are the second thing you notice, and they're a pleasure when you do.

## The eight rules

1. **One block, one flat colour.** Nothing is ever drawn inside a block: no picture on its face, no outline, no grid.
2. **Neighbouring blocks are never quite the same,** but only just. Richness comes from many blocks together.
3. **A grime map lies over everything, one dot per block.** Soft clouds, polish and wear, turned into patterns of blocks. Keep it gentle in clean places.
4. **The same map changes the shine.** Reflections break up slightly, block by block.
5. **Light is smooth and ignores the blocks.** Soft shadows cross them without stepping. Patchy or spotted light is a bug, not a texture.
6. **Every lamp has a size, and is visible.** Light comes only from things you can see or could point to, so shadows are sharp at the foot and soft far away.
7. **Surfaces are dull and fairly dark; lamps bring the colour.**
8. **Things are really built.** Doors have gaps, windows sit back in their openings, counters have thickness, and lines meet.

**Modern by default.** Few materials, big calm surfaces, thin lines, hidden light, empty space. Old wood panelling, gilt and clutter made the first version look like 2005. Use them only where the game's place truly calls for it.

## How big is a block?

Small. On screen a block should usually cover **1–4 pixels**, and up to about 6 on the thing nearest the camera. Bigger than that looks like Minecraft.

At a 45° view in a picture 565 pixels tall, a block covers `682 × size ÷ distance` pixels:

| What | Block |
|---|---|
| Within arm's reach: a desk, a hero object | 5 mm |
| Curved furniture, chairs | 6 mm |
| Walls, floors, tables, sofas | 1 cm |
| Dull, plain or far: ceilings, soffits | 2.5 cm |
| Outdoors, 5–20 m away | 2 cm for the front of a building, 2.5 cm pavements, 5 cm road and tree crowns |
| A skyline kilometres away | One colour per pixel of a painted panorama |

- **Never mix sizes on one continuous surface.** Change size where one thing meets another.
- **If the camera moves close, the closest view decides.**
- **Loose things sit at slight angles** on their own grid: chairs, books, trays.
- **Curves need two things:** blocks of 6 mm or less, and shared light round the corners (`soft` in the engine). Without it every step catches the light by itself and a chair looks like a staircase.

**What stays smooth:** glass, water, smoke, flame, rain, wires, screens, lettering, china, leaves, and anything thinner than its block. Smooth glass against honest blocks is part of the charm.

## Making a surface

Build the colour in this order:

1. **Colour by unit first:** each brick, board, slab or tile gets its own shade from 3–8 close ones.
2. **Then a little per block:** ±2–4% brightness on hard modern surfaces, up to ±7% on rough cloth.
3. **Then the grime map:** big soft blotches 0.5–4 m across, with fine grain on top. 5–20% contrast indoors, up to 30% on old or outdoor things. It must not repeat within 256 blocks.
4. **Then a few odd ones** where a real material has them.
5. **Then wear where life happens:** feet, hands, water, chair backs.

**Random speckle alone looks like TV static.** Halve whatever you first think it needs. **Leave calm surfaces in every view:** a plain wall, a ceiling, a rug.

| Surface | How |
|---|---|
| Veined stone | Big slabs. Veins drawn as noise, run on across the joint, **never mirrored** (a mirrored slab grows a face) |
| Travertine | Thin level strata, warm, matt |
| Timber | Colour per board, grain along it. Slim vertical fins, not framed panels |
| Bouclé, wool | Nearly flat colour, with tiny bumps in the shading |
| Leather | One colour, soft shine, almost no speckle |
| Bronze, brass | Nearly one colour; the interest comes from reflections |
| Plaster | One colour, ±1.5%, broad cloudy blotches |
| Brick, tile | Colour per brick, joints one block wide and a little darker |
| Asphalt, earth, grass | Rough blotches with grain; real blades of grass stand on top where the camera is near |

All of them, with colours and shine: `src/voxel/materials.json`, and on the wall at `/voxel.html?place=materials`. Outside, wear can be rust and moss. **Somewhere expensive, wear is polish.**

## Light

**Outdoors,** the Environment Engine lights the scene: sun, moon, sky, fog, wet ground, puddles, snow. The bake only stores how much sky each spot can see, plus the lamps.

**Daylight indoors** is baked as sky through each window and follows the real one. Real sunlight falls through on top.

**Indoors,** nothing changes except what we choose to change, so the light is worked out beforehand in Blender and shipped as a picture of light:

- **One dot of light every 4 cm,** whatever the block size, smoothly blended. 2 cm under important props, 10 cm on plain ceilings.
- **Every lamp is an area light** at its real size, with real bounced light.
- **The baked picture holds no shine.** Reflections and lamp highlights are added live; without them a room looks like chalk.
- **Lamps that flicker or switch** get their own layer, up to four.
- **Bake finished rooms at 96 samples or more.** 20 is only for trying things, and it shows as blotches.
- **Hide the sources.** Strips in slots, spots set into the ceiling, light under edges.

**Mood targets for a dark room:** average brightness 35–60 of 255; 1–6% of pixels brighter than 100; the darkest corners still readable; one warm main light and one small cool one.

## Reflections

- **Everywhere:** a picture of the room itself, corrected for the room's shape and blurred by roughness. Never let sky or lamps show through a wall.
- **One true mirror in view at a time,** for the floor or window that matters most. Half size, blurred, redrawn only when something moves.
- **Vary shine between materials.** Stone, bronze, leather and wool should answer the same lamp four different ways. This does more for "modern" than anything else.

## Edges

Blocks keep square outlines. On hard materials, nearby exposed edges catch a faint **hairline of light**, done in shading. Cloth gets none. It fades out before a block is 3 pixels wide.

## Finish

Bloom from bright lamps only, a fixed exposure indoors, the engine's own colour curve (AgX), a slight grain so dark areas don't band, a gentle vignette. No motion blur.

## Playful, not silly

- Serious light, and objects that look as if you could pick them up.
- **Slightly animated:** flicker, steam, a swaying lamp, rain on glass, a ferry crossing. A few movers, all believable.
- The jokes are in the signs and props, never in the lighting.

### People

**An expensive sculpted collectible,** made of the same tiny blocks (owner's pick). Believable adult proportions, soft stylized faces, calm eyes, great hair, rich modern clothes. No pores, no wet eyes, no realism: an earlier realistic attempt was "scary" and was deleted, and the first block faces were still uncanny. [Faces](character-engine.md#faces) says what keeps them friendly. Everyone comes from the [Character Engine](character-engine.md).

## How it's built

With the **[Fine Voxel Engine](fine-voxel-engine.md)**, which every Graphical game uses: the materials, furniture, lamps, baked light, cameras and checks. One command starts a game with it. Don't build a second.

## Budget for one game

| | Most | Crawford (a room) | Flyby (a landscape, with no people, car or planes in it) |
|---|---|---|---|
| Triangles in view, reflections included | 500,000 | 223,000 empty, 413,000 with all ten guests at the table | 245,000 from the dock, where you play. Up to 736,000 in the widest shots of the forest, so those are over |
| Draw calls, all passes | 120 indoors, 250 outdoors | 83 empty, 104 with everyone | 75 from the dock, 232 at most |
| Graphics memory for the scene | 130 MB (80 was the guess before anything was built; two rooms at these block sizes need more) | about 128 MB, and an estimated 20 to 35 MB more for its people, so it is over. Not measured on a real graphics card yet | Not measured |
| Download | 15 MB; aim for under 8 | about 6 MB | about 4 MB |

## Is it right? Check every scene

- [ ] Cover the lighting (view the colours alone): dull, varied, nothing near white
- [ ] Cover the colours (view the light alone): soft, smooth, no steps, no seams
- [ ] Shrink it to a thumbnail: it passes for a photograph of a real place
- [ ] **Would it pass as a game made this year?** If it looks like 2005, take things away
- [ ] Look at one square metre up close: you can see the blocks
- [ ] The brightness targets above are met
- [ ] A slow camera move doesn't sparkle or show cracks
- [ ] Materials differ in shine, not only in colour
- [ ] Nothing in the picture was copied from Teardown

| If it looks like | The cause is usually |
|---|---|
| Minecraft | Blocks too big, pictures on faces, everything on one grid |
| An old game | Dark wood, gilt, clutter, no true reflections, every surface equally busy |
| Spotted or patchy | Too few light samples, or one stray bright ray |
| Cheap plastic | Clean bright colours, one shine everywhere, heavy bevels |
| TV static | Speckle without blotches |
| A doll's house | Even light, no dark areas, no visible lamp |
| A cardboard set | Thin walls, no frames or skirting |
| Chalk | Baked light with no live reflections |
