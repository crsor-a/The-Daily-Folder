# Teardown art direction: how 10 cm cubes look like real places

Tags on every claim: **[SAW]** = I viewed or measured it in an image. **[READ]** = read in full in a page or source file. **[SNIPPET]** = only seen as a web-search extract; the page itself was blocked. **[INFER]** = my reasoning.

## 0. Evidence and its limits

The session's network allowlist blocked teardowngame.com, Steam, 80.lv, gamedeveloper.com, Fandom, Reddit, YouTube, Wikipedia and the press sites. **I did not read the official modding docs, any artist interview or any review in full.** Public GitHub repos could be cloned, and they held better visual evidence than expected:

| Source | What it gave |
|---|---|
| [A] https://juandiegomontoya.github.io/teardown_breakdown.html (repo cloned) | Frame-by-frame renderer capture, Feb 2022: about 60 real images, including the G-buffers, colour palettes and **the game's actual overlay texture atlases** |
| [B] https://zacxalot.github.io/rendering/9-teardown (repo cloned) | One 3440x1440 sunset exterior plus buffers |
| [C] https://github.com/TTFH/Voxel-Render | Community renderer using the same atlas. Its `shaders/gbuffervox.glsl` shows how overlays apply. It is a re-creation, not official source, but agrees with [A] |
| [D] https://github.com/TTFH/Teardown-Converter | Map format: attributes, material list, units; one editor screenshot |

Colours are display sRGB hex. [A] warns that some of its images were slightly brightened, so treat values as about ±10%. "Albedo" = unlit surface colour.

## 1. The five things that make the look

1. **One voxel = one flat colour, but neighbours are never the same colour.** Richness lives *between* voxels, not inside them. [SAW]
2. **A photographic grime texture is laid over everything at exactly one texel per voxel**, so real-world stains, cracks and moss appear as large soft patterns *made of cubes*. [READ][SAW] This is the ground-texture secret.
3. **The same grime also changes glossiness per voxel**, so reflections break up like worn varnish or damp asphalt. [READ][SAW]
4. **Lighting is realistic, geometry is not.** Every light is an area light with a soft traced shadow, plus ambient occlusion, haze, bloom and auto exposure. [READ][SAW]
5. **Buildings are really built**: brick under plaster, planks with gaps, framed panels, in believable sizes. [SAW]

The developer frames it the same way: a contrast between an abstract voxel look and realistic lighting [SNIPPET: TechRadar, link in section 9].

## 2. Scale and sizes

- **1 voxel = 0.1 m.** [READ: D tests `scale` against 0.1 and spaces 256-voxel blocks 25.6 m apart; SNIPPET: Steam guide "10 voxels are 1 meter"]. The scale was borrowed from MagicaVoxel [SNIPPET].
- **Player = 18 voxels** [SNIPPET, Steam guide]. Object limit 256³; 128³ or less advised [SNIPPET, official docs].

Counts from images (±1-2 voxels, because perspective blurs edges) [SAW]:

| Thing | Voxels | Metres |
|---|---|---|
| Door leaf | about 9-10 wide x 21-24 high | 0.95 x 2.2 |
| Door frame | 2 wide, stepped one voxel in depth | 0.2 |
| Door handle / lock | 2x1 / 1x1, contrasting pale metal | |
| Exit sign | 6 x 3, pictogram drawn in white voxels | 0.6 x 0.3 |
| Brick | 2 high, roughly 4-6 long; mortar 1 | oversized versus life, reads correctly |
| Armchair | about 9-10 wide, 10 high; legs 2 wide, 1-2 high | 0.95 x 1.0 |
| Armrest / cushion lip | 1 | |
| Dado rail | 1-2 high, protrudes 1 | |
| Wainscot panel | stile 1-2, recess 1 deep, inner panel 2 wide | |
| Floor-lamp pole | 2 wide; head about 4-6 with corners cut off | |
| Street lamp | base steps in twice, slim post, bulb is a small stepped onion | |
| Ground cover | columns 1 voxel wide, 1-3 high, uneven; weeds 3-6 high | |

Real thin things are **oversized to one voxel**, not omitted [SAW]. For a restaurant: wine-glass stem, cutlery and picture frames are 1 voxel at the prop's own scale.

**Detail smaller than a voxel:**
- Usually **suggested by a colour change**: buttons, vending items, sign letters. [SAW]
- Cables and ropes are thin line geometry, *not* voxels. [READ A][SAW] Overhead wires do a lot for realism.
- Glass carries a continuous, high-resolution streak-and-smudge texture plus normal wobble. It is **the one surface with true sub-voxel detail**, in contrast with everything around it. [READ C][SAW]
- Screens, smoke, fire, rain splashes and lamp glare are smooth sprites. [READ A]
- **No bevelled geometry.** The normal buffer is blurred across a few pixels, so every cube edge catches a hairline of light. [READ A][SAW: gun-barrel edges]

**Rotation and scale:** each object is its own voxel grid with free position, rotation and a `scale` attribute (1 = 10 cm). [READ D] Walls and floors share one grid; props, plants, debris, signs, vehicles and hand tools sit at arbitrary angles. [SAW] I saw no hand-prop in these frames whose exact scale I could measure, so *how often Teardown uses smaller voxels is unconfirmed*. [INFER] For table settings use 2-5 cm voxels, only for small rotated props, never for walls next to 10 cm ones.

## 3. How surfaces get richness

### Two layers
**Layer 1: painted voxels.** Palette of 255 indexed colours per object; the index also sets the material [SNIPPET, official docs]. In the captured scene a palette row holds a **median of 53 distinct colours** (10th-90th percentile 36-100) [SAW, measured]. That overstates hand-chosen colours: many are automatic yellow spray-paint tints. The spray can reserves tint steps for each colour [SNIPPET, Voxagon blog].

**Layer 2: overlays**, two attributes per object, each a tile number plus a weight 0-1 [READ D]:
- `texture`: 32 tiles, **multiplied** over the colour. Also adds a faint normal tilt per voxel (0.2 strength) and **reduces gloss**: `smoothness *= clamp((tex.r - 0.5) * 2)`. [READ C]
- `blendtexture`: 16 slots, **alpha-blended on top**. For dust, dirt, moss, sand. Also cuts gloss where it covers. [READ C; changelog SNIPPET: "32 texture tiles... blend texture using 16 tiles (good for adding dust)"]
- Mapping: planar from the voxel's face direction, `floor(voxelCoord)/256`. One texel per voxel; **each tile is 256 voxels = 25.6 m before repeating**. Offset per object. [READ C; A says "each texel maps to one voxel"]
- Emissive voxels skip the albedo overlay. [READ C]

**What the tiles look like** [SAW]: photographic, almost greyscale, large-scale variation. Concrete with cracks; blotchy damp; streaked rust; moss creeping from patches; scratches and oil spots; worn plaster; brick/roof-tile grids; plain soft clouds; pure fine grain. Blend tiles: pale tan dust (about `#bba391`), dirt, grass with bare patches (`#5c6642`-ish), all at **low average opacity, about 12-45%**.

**Measured contrast of the tiles** (standard deviation of brightness, 0-255, display values): single voxel 10-39; averaged over 8x8 voxels 3-34; averaged over 32x32 voxels 1-31. The four strongest dirt/moss/grime tiles keep about 60-85% of their contrast even at 3.2 m blocks; plain concrete tiles keep about a quarter to a third. **So the character comes from LOW-frequency blotches, with fine grain on top.** Per-voxel random noise alone, which most amateurs use, averages to grey at distance; these do not.

### Noise recipe [INFER from the measurements]
`final = base * (1 ± 0.04-0.10 per voxel) * overlay(blotches 0.5-4 m, contrast 10-25%) ` then hue drift of a few degrees, then rare outliers (1-3% of voxels, 25-40% darker). No ordered dithering; the scatter is irregular.

Edges and stains [SAW]: grime collects where it would in life. The green-lit door has almost clean upper panels and dense dark scuffs in its bottom third. Roads have broken irregular edges. Outliers cluster.

### Recipes (measured colours; unlit unless noted)

| Surface | Painted voxels | Overlay / shape | Colours |
|---|---|---|---|
| **Asphalt** | 5-7 greys, neutral to slightly warm, ±10-15%, single-voxel scatter with occasional 2-voxel runs | Patch texture and slight per-voxel tilt; irregular 1-voxel-deep cracks; painted lines worn at the ends | `#605f5c #5b5a56 #53514e #4c4b47 #41403d`, rare `#554b47` brown |
| **Wet asphalt** | *Same albedo* | Raise reflectivity; reflection patches break on voxel boundaries; lamp streaks vertical | Lit result `#332e2c` in shadow, `#53473d` under warm light |
| **Paving slabs** | Irregular slabs about 3-8 voxels in mixed rectangles; 1-voxel darker joints, flush not sunk | Pale, faint noise ±5% with blue/pink/olive tints | Night, near lamp: slab `#887566`, joint about `#504947` (darkest cluster) |
| **Grass** | **Real geometry**: each column 1-3 voxels high, about 30% gaps showing dirt | 6-8 greens from olive to yellow-brown; brown blades mixed in | Sunset lit `#543c17 #423214 #2e240f`; hedge `#4a5229 #3c4121 #2b3019` |
| **Dirt** | Browns, ±15%, 1-voxel height steps at borders | Grass invades edges; no straight border | Sunset lit `#533a1a #492e17 #2e2510` |
| **Brick** | **Colour per brick, not per voxel**: 3-5 reds; mortar pale and desaturated | Occasional pale/odd brick; grime overlay adds the per-voxel variation; quoins at corners | `#562710 #603821 #3e2115`; mortar `#817563 #72634f #5e5243` |
| **Wood floor** | Boards 1 voxel wide, 3-8 long, staggered; colour **per board** with small voxel noise | Strong gloss variation per voxel; dark stained area near furniture | Clean `#775941 #70533c #684d38 #5c432f`; dark area `#4d321b #351c03` |
| **Wall panelling** | Lighter inner panel, darker stiles, 1-voxel recess; end grain not drawn | Nearly matt | `#754e2c #6b4525 #54331a #3e230e` |
| **Plank ceiling** | Boards at different depths so 1-voxel shadow gaps appear; some missing | Slight gloss | `#4b2d18 #452713 #391e0b` |
| **Plaster** | One base, ±3-5% | Broad cloudy blotches do all the work; chips expose brick | Sunset lit `#6e5132 #674b2f #5c4229`; interior lit `#918171 #857566 #6e5f52` |
| **Wallpaper** | Base beige-brown ±4%, a regular motif in 2-voxel-tall dashes, with some dashes missing | A few darker damaged motifs | base `#6d4c32 #714f36`; motif `#914723 #8c4320` |
| **Dark metal** | Nearly single colour ±3% | Metallic, medium gloss; interest comes from the *gradient* of reflected light | about `#2c2d30` (by eye) |
| **Glass** | Thin pane, dithered transparency | Reflectivity 0.1, full smoothness, streaks, faint grey-violet milkiness | |
| **Polished stone floor** | Large wavy bands of 2-3 close tones, edges stepped by voxel | Broad blurry reflection | about `#8a7a6c` / `#675847` lit (by eye) |
| **Upholstery** | Green check: 3-4 darks and one lighter per block | Matt; cushion divided by 1-voxel dark gaps | `#141f11 #162314 #1f2e1b #22321e` |
| **Rug / carpet** | **Almost flat**: ±2 levels | 1 voxel or flush; the quiet surface beside busy floorboards | `#260d0d #280f0e` |
| **Ceramic tile** | *Not seen.* [INFER] 2-4 voxel tiles, joint 1 voxel only if tiles are ≥4; otherwise alternate two tones 4% apart; high gloss, one tile in 15 off-tone | | |

**Quiet versus busy.** Noise is not uniform across materials [SAW]: floor brightness deviation about 18% of mean; wallpaper base about 4%; rug about 10% of a very dark value, so visually flat. Give every room at least one calm surface.

## 4. Composing a building that feels real

**Structure first** [SAW]
- Walls have layers. One exterior: plaster skin over brick, grey stone quoins at corners, brick showing at hairline cracks, by the ground and round the door. A blast hole in an interior shows wallpaper, then plaster, then brick.
- Openings are assembled: frame, inner step, glazing bars, sill, header. Windows sit back 1-2 voxels, so they cast their own shadow line.
- Roofs show battens, rafters and overhang from below; canopy posts are plain square timbers.
- Interior wall reads in bands: skirting, panelled wainscot, dado rail, wallpaper, ceiling boards. Bands break a big flat wall without clutter.

**Clutter** [SAW, small sample]
- Moderate, grouped and motivated. Living room: sofa, armchair and table on a rug round a lamp, vending machine on its own mat against the far wall, open floor between. Roughly 3-6 large props per room, clustered at edges, 40-60% floor open.
- Containers hold *many copies of one simple thing* at random angles: a basket of traffic cones.
- Signage is big, short, blocky and funny in tone: "WOO" in the mall building, the "Dark Moon" screen, a half-smashed roadside sign. Small print is replaced by dashes.
- Outside: fence, brick piers, bushes overlapping the wall base, wires, lamp posts, distant tree line and hazy silhouettes. **The join between wall and ground is almost always covered or broken.**

**Imperfections**: missing planks, a few voxels knocked out of wall edges, sagging wires, brown needles in green trees, worn road line ends. Small number, irregular spacing. [SAW]

**For a luxury restaurant** [INFER]: do not import the decay. Swap rust and moss for *use* wear: polish variation on wood, darker floor lanes between tables, patina on brass, slight tone drift in leather, soft blotches in plaster. Overlay weight about 0.2-0.4 inside, 0.5-0.8 on the pavement and rear alley.

## 5. Palette, light and mood

**Albedo is dull and dark; light brings the colour.** [SAW] In the unlit buffer the room is brown, olive, brick and near-black green. Saturated colour is reserved for small man-made accents (red car, pink lamp, green exit sign). Measured unlit brightness: walls 75-81, floor 76, ceiling 46, sofa 33, rug 18 (of 255). Nothing structural is near white.

| Mood | Observed |
|---|---|
| Sunset | Whole frame pulled to amber; sky `#fdefb2` near the sun to `#959374` away from it; far trees fade to the sky colour; long soft shadows |
| Night exterior | Sky is **grey-blue, not black** (`#4f515c`); fog lifts the horizon; lamps blown to white with warm halo and a thin horizontal streak; warm paving near lamps, blue-grey beyond |
| Rain | Ground darkens and becomes a broken mirror; sparse fine streaks and splash bursts |
| Snow / overcast | Low contrast, cool violet-grey |
| Interior, one lamp | See below |

**Night interior, measured from the living-room frame** [SAW]: bulb core `#fffef6`; halo on the wall 1 voxel to 0.5 m away `#fcc16f`; wall 1 m away about `#84482a`; lit floor `#583526`; dark floor `#1d1108`; opposite cool spill from the vending machine `#123458`. Whole frame: mean brightness 38/255, 5th percentile 15, 95th percentile 77. **Most of the picture is dark but still readable; only 2.8% of pixels exceed brightness 100 and 0.2% exceed 200.**

Lighting rules:
- Light comes only from visible things: bulb, screen, sign, window. [SAW]
- Five kinds: sphere, cone, capsule, rectangle, textured screen. All have size, so shadows soften with distance. [READ A]
- **One warm key plus one small cool or coloured counterpoint.** Lamp versus vending machine; green exit sign versus grey dusk window; green versus purple in the cinema. [SAW]
- **There is no bounced light.** Ambient is one constant scaled by nearby openness (2 rays per pixel, up to 24 units). [READ A; SNIPPET 80.lv] [INFER] In a browser: faint ambient tint, strong ambient occlusion, and hand-placed weak fill lights where bounce would be.
- Reflections: rays jittered by roughness, up to 32 units, denoised. [READ A] A floor's long blurry lamp streak is as important as the lamp.
- Haze, bloom, lens glare, slow auto exposure (5% per frame), temporal anti-aliasing, optional depth of field. [READ A]

## 6. Where the playfulness comes from

- **Honest cubes, serious light.** You believe the room, then notice the toy. [INFER, supported by SAW] A PS5 review describes a "tilt-shift" view of cube-built places [SNIPPET, Geek to Geek]. Depth of field strengthens the miniature reading.
- **Chunky proportions**: 20 cm bricks, thick fence bars, lamp heads with corners cut off, 10 cm table edges. [SAW]
- **Things are loose.** Cushions, cones, chairs and signs are separate rotated objects that look pick-up-able, and everything breaks along its material: planks splinter, bricks fall out. [SAW]
- **Soft effects against hard cubes**: billowing smoke, sparks, swaying cables, rippling water. [SAW]
- **Dry humour in props and signs**, never in the lighting. [SAW]
- "Slightly animated" without people [INFER]: candle flicker with moving soft shadows, steam, a pendant with 1-2° sway, ice shifting, rain on the window, neon buzz, a door that swings, a napkin that tumbles. Few movers, physically plausible, always lit by the same lights.

## 7. Do / don't

**Do**
1. Keep 10 cm for architecture; size doors to 9-10 x 21-23.
2. Overlay low-frequency grime at one texel per voxel, point-sampled, tile ≥256 voxels, offset per object.
3. Drive roughness from the same map.
4. Colour by *unit* (brick, board, slab), then add small voxel noise.
5. Use 4-8 close shades per material, with slight hue drift.
6. Step every opening, trim and panel by 1 voxel so light can draw it.
7. Give ground real height variation: grass columns, cracks, kerbs, broken borders.
8. Keep albedos mid-dark; let lamps set the brightness.
9. Area lights, soft shadows, ambient occlusion, a hint of haze.
10. Soften cube-edge normals so edges glint.
11. Rotate loose props a few degrees; mix in thin non-voxel wires and smooth glass.
12. Leave quiet surfaces and open floor.

**Don't**
1. Don't draw outlines or grid lines around voxels.
2. Don't texture *inside* a voxel (glass excepted).
3. Don't use one flat colour per wall, or pure white-noise speckle.
4. Don't use saturated or near-white base colours.
5. Don't light with shadowless point lights or a bright flat ambient.
6. Don't make night black.
7. Don't age everything equally; put wear where hands, feet and water go.
8. Don't mix voxel sizes within one continuous surface.

### Why amateur scenes miss [INFER, checked against the images]

| Looks like | Cause | Fix |
|---|---|---|
| **Minecraft** | Cubes too large (1 m versus 10 cm); a repeating picture on each cube face; terrain in single steps; no props off-grid | 10 cm; one colour per face; per-object rotation |
| **Cheap plastic** | Clean saturated colours; uniform gloss; no occlusion; visible hard bevel on every cube | Desaturate, vary roughness per voxel, add occlusion, subtle edge softening only |
| **TV static** | Equal random noise on every voxel and every material | Mostly low-frequency variation; colour by unit; calm surfaces |
| **Doll's house, unlit** | Even lighting; no dark areas; no visible source | One key light, only 1-5% bright pixels, coloured counterpoint |
| **Cardboard set** | Walls one voxel thick with no frames, skirting or layers | Build in layers, set windows back |

## 8. Applying it to the steak restaurant [INFER]

- **Pavement**: mixed slabs, wet; warm window light broken by voxel-sized gloss patches. This shot sells the look.
- **Floor**: 1 voxel boards, colour per board, gloss map with walked lanes; flat dark-red rug under key tables.
- **Walls**: walnut wainscot (`#54331a` family), brass dado rail 1 voxel, deep green or oxblood above with a sparse 2-voxel motif.
- **Light**: small warm sources at table height and shaded pendants; one cool note from the window or wine fridge; grill glow at the back. Aim for mean brightness about 35-50/255.
- **Tables**: white linen is the brightest non-emissive surface, so keep its albedo about 65-70%, never white.
- **Copy no Teardown assets.** The atlases in [A] and [C] are Tuxedo Labs' textures: study them, but make original ones (procedural clouds + cracks + streaks, or CC0 photographs reduced to 256 px).

## 9. Not confirmed

- Exact official wording for `vox`, `texture`, `blendtexture` and light attributes. The mechanics above come from [A], [C] and [D].
- Any named artist's method. Search credits Emil Bengtsson and John Kearney as artists (Wikipedia, SNIPPET); I found no interview about their workflow.
- Which overlay tile and weight each official surface uses; how often small voxel scales are used.
- The atlas as shown in [A] is much darker than in [C]; they match within about 1% after a 2.2 gamma, so it is the same art. [INFER] the darker one shows linear values.
- Clutter-density and brightness targets rest on a small sample, about 12 distinct scenes from 2022-23. No restaurant, tiled kitchen or DLC interior seen.

**Hosts to allow for a follow-up**: teardowngame.com, steamcommunity.com, shared.akamai.steamstatic.com, 80.lv, www.gamedeveloper.com, acko.net, blog.voxagon.se.

### Snippet-only sources
- https://www.teardowngame.com/modding/ · https://teardowngame.com/changelog/ · https://teardowngame.com/modding/api.html
- https://steamcommunity.com/sharedfiles/filedetails/?id=2271003897 (custom maps) · https://steamcommunity.com/sharedfiles/filedetails/?id=2944551630 (porting Source maps)
- https://80.lv/articles/teardown-developer-breaks-down-multiplayer-and-voxel-destruction-tech
- https://www.techradar.com/gaming/consoles-pc/ray-tracing-is-so-crucial-to-teardown-that-the-world-goes-black-if-you-turn-it-off
- https://acko.net/blog/teardown-frame-teardown/ · https://blog.voxagon.se/2020/12/03/spraycan.html
- https://geektogeekmedia.com/geekery/video-games/teardown-playstation-5-review/ · https://en.wikipedia.org/wiki/Teardown_(video_game)

### Images viewed (in `/tmp/claude-0/s/343231997481/scratchpad/research/img-art/`)
Game frames: `final_image.png` (lamp-lit living room, plus close crops of wall, floor, window), `zacx_final.png` (sunset yard; crops of grass, brick, buildings), `area_light.jpg` (lift, plaster, stone floor), `capsule_light.jpg` (dark room, exit sign), `cone_light.jpg` (mall glass at sunset), `sphere_light.jpg` (night paving), `screen_light.jpg` (cinema), `fire_light.jpg`, `action_final_image.jpg` (plaster/brick facade), `rain_shaded.png`, `snow_shaded.png`, `water_shaded.png`.
Buffers: `g_albedo`, `g_material`, `rain_albedo`, `snow_albedo`, `lightingPassOutput`, `soft_shadow`, `subtleNormalMap`, `gNormalPreBlur/PostBlur`, `shadedPostBlur`, `specular_cubemap`, `shadows_harden/noharden`, `cables_1`, `chair`, `uColor`, and atlases `uAlbedoMap`, `uNormalMap`, `uBlendMap`, `albedo.png`.
Not Teardown's own renderer: `voxrender0-2.png`, `converter_map.png` (editor), two mod thumbnails.
