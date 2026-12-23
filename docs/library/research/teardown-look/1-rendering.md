# How Teardown makes its picture, and how to get the look in a browser

Target: WebGL2 / three.js, one fixed indoor night scene, static, light can be precomputed. The look only, not the destruction.

## 0. Read this first: how good is the evidence?

**None of the primary pages could be opened.** This session's network settings block acko.net, juandiegomontoya.github.io, blog.voxagon.se and 80.lv directly. The other sites below were only searched, never fetched. Everything here comes from the web-search tool, restricted to each site and queried topic by topic. That tool returns short quotes mixed with machine-written summary of the page.

So:

- **[S]** = the search tool reported that the linked page states this. Reliable enough to design from. It is *not* a direct reading; exact wording and numbers deserve one check against the page.
- **[I]** = my inference or engineering judgement. No source.
- One search answer credited the acko.net article to the wrong author (it is by Steven Wittens), so the summaries do contain errors. Where only one page supports a number, that is said.
- No screenshots or footage were examined. The ranking in section 6 is reasoned from the technique list, not measured from images.
- Not obtained at all: the body of the Software Engineering Daily SED1772 transcript, any GDC slide deck, and the images in the breakdowns.

To verify, allow these hosts in the environment's network settings: `acko.net`, `juandiegomontoya.github.io`, `blog.voxagon.se`, `softwareengineeringdaily.com`, `80.lv`, `www.pcgameshardware.de`, `teardowngame.com`.

Short names used below:

| Name | Page | Nature |
|---|---|---|
| Wittens | https://acko.net/blog/teardown-frame-teardown/ | Outsider's frame analysis, roughly early 2023 |
| Montoya | https://juandiegomontoya.github.io/teardown_breakdown.html | Outsider's frame analysis |
| Voxel-space post | https://blog.voxagon.se/2018/10/17/from-screen-space-to-voxel-space.html | Developer, 2018, **before release** |
| Path-tracing post | https://blog.voxagon.se/2018/01/03/screen-space-path-tracing-diffuse.html | Developer, 2018, before release |
| Noise post | https://blog.voxagon.se/2018/12/07/the-importance-of-good-noise.html | Developer, 2018 |
| Spraycan post | https://blog.voxagon.se/2020/12/03/spraycan.html | Developer, 2020 |
| 80.lv | https://80.lv/articles/teardown-developer-breaks-down-multiplayer-and-voxel-destruction-tech | Developer interview |
| PCGH p2, p3, p4 | https://www.pcgameshardware.de/Teardown-Spiel-73677/Specials/PC-Game-Test-Benchmark-Voxel-Dynamic-Destruction-1394545/3/ (also /2/, /4/) | German press tech test, about 4.5 years old |
| Modding docs | https://www.teardowngame.com/modding/ and https://teardowngame.com/modding/api.html | Official |

## The look in one paragraph

Every voxel is a plain, flat-coloured cube. Nothing inside a voxel is textured. The realism comes from putting *physically plausible, per-pixel light* on those crude cubes: every lamp has size and a soft shadow, every corner darkens over metres rather than centimetres, every surface has its own gloss and reflects the room, light is visible in the air, and the whole frame passes through a camera-like exposure, bloom and tone curve. **Coarse shapes, very fine light.** Teardown has *no* bounce light. [S for the parts, I for the synthesis]

---

## 1. Frame order and what each pass contributes

Montoya's contents list gives: pre-rendering, G-buffer, transparency, normal blurring, lighting, world volume; and at the end composite, sprites, automatic exposure, TAA, bloom, post-processing, UI ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S]. The table merges that with Wittens. Exact position of the puddle step within the G-buffer stage is my placement.

| # | Pass | What the source says | What you see |
|---|---|---|---|
| 0 | World shadow volume update | One coarse 1-bit voxel grid of the entire level, with mip levels, kept at all times ([Wittens](https://acko.net/blog/teardown-frame-teardown/), [Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S] | Off-screen things still cast shadow and block reflections |
| 1 | G-buffer | Each object's bounding box is drawn; the fragment shader marches the object's 3D texture to the first solid voxel ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)). 5 render targets plus depth ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S] | Pixel-exact hard cubes |
| 1a | Puddles | Full-screen shader edits the roughness of upward faces ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S] | Wet patches |
| 1b | Transparents, smoke, rain | Drawn opaque, pixels discarded against blue noise ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S] | Soft smoke and glass after TAA |
| 2 | Normal blur | Full-screen blur of neighbouring normals ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S] | Edges look bevelled and catch highlights |
| 3 | Ambient + occlusion | 2 cosine-weighted rays per pixel ([both](https://acko.net/blog/teardown-frame-teardown/)) [S] | Interiors and corners darken |
| 4 | Sun, then local lights | Drawn additively, one shadow ray per pixel to a random point on the light ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S] | Soft shadows that widen with distance |
| 5 | Diffuse denoise | Spatial blur + temporal blend ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S] | Smooth gradients |
| 6 | Specular + denoise | Roughness-jittered ray; temporal-only denoise ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S] | Gloss variety |
| 7 | Volumetric light | Half width, half height ([both](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S] | Beams and haze |
| 8 | Composite | Diffuse/specular blended by reflectivity; albedo and emissive applied after lighting; lit fog and height fog added ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S] | The scene in HDR |
| 9 | Motion blur, DOF, TAA, bloom, lens effects, exposure, tone curve, gamma | [Wittens](https://acko.net/blog/teardown-frame-teardown/), [Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html) [S] | "Filmed" rather than "rendered" |

Light is kept as separate diffuse, specular and volumetric buffers ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S].

**Cost:** the developer said all ray work (light, shadow, occlusion, volumetrics, reflections) fits in **9 ms at 1080p on a GTX 1080** ([PCGH p4](https://www.pcgameshardware.de/Teardown-Spiel-73677/Specials/PC-Game-Test-Benchmark-Voxel-Dynamic-Destruction-1394545/4/)) [S]. That is too heavy to copy in a browser for ordinary laptops, and a static scene does not need it. [I]

## 2. Voxels and materials

### Size
- Visible voxels: **10 cm**; "10 voxels are 1 meter" (community guide, https://steamcommunity.com/sharedfiles/filedetails/?id=2271003897) [S].
- Lighting grid: the 2018 post gives base 10 cm, "5 cm if you count the octants", with extra mips at 20 and 40 cm, about 292 MB total ([voxel-space post](https://blog.voxagon.se/2018/10/17/from-screen-space-to-voxel-space.html)) [S].
- Shipping game: a 1252×128×1252 texture, each byte packing 2×2×2 voxels, so a 2504×256×2504 grid ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)); Marina level 1752×100×1500, 262 MB ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S].

### Storage
- One byte per voxel, an index into a palette ([Wittens](https://acko.net/blog/teardown-frame-teardown/), [spraycan post](https://blog.voxagon.se/2020/12/03/spraycan.html)) [S]. Up to 255 usable materials per palette; objects may have their own ([spraycan post](https://blog.voxagon.se/2020/12/03/spraycan.html)) [S].
- A material holds colour, roughness, emissiveness, reflectivity and a physical type ([spraycan post](https://blog.voxagon.se/2020/12/03/spraycan.html)) [S].
- G-buffer encoding ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S]:
  - Albedo RGB16_UNORM
  - Normal RGB8_SNORM
  - Material RGBA16F: R reflectivity 0–1, G smoothness 0–1 (1 − roughness), B metallic 0–1, **A emissive 0–32**
- Official authoring rules ([modding docs](https://www.teardowngame.com/modding/)) [S]: metallic is very low even on raw metal, and 0 on painted metal; roughness does nothing on glass; glass is either opaque or one fixed transparency; emissive "power" must be at least 2 to look lit; an emissive material *looks* lit but lights nothing.

### Faces, edges and detail
- **Faces:** flat cube-face normals. Neither source reports any normal map *inside* a voxel. [I from S]
- **Edges:** softened only in the normals, by the screen-space blur. Wittens says it runs only on voxels close to the camera and only between pixels of nearly equal depth, giving a "plastic lego brick" rounding; in the frame he studied it showed mainly on the held tool ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S]. The silhouette stays square. [I]
- **Per-voxel variation, probably the answer to "how are the ground textures so good":** small surface detail is made by **projecting maps onto the voxels, one texel per voxel** ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S]. So "texture" is a different colour/gloss per 10 cm cube, never detail within a cube. The projected maps cover "various maps", and the palette pass uses both colour and material textures ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S], so gloss very likely varies cube by cube too. [I]
- Artists can also scatter palette colours randomly while modelling; MagicaVoxel noise shaders do exactly this (https://github.com/lachlanmcdonald/magicavoxel-shaders/wiki/noise) [S that the tool exists; I that Teardown's artists use the practice].

**For the browser [I]:** do not raymarch volumes. Build meshes from the voxel data, one flat colour + roughness per voxel, looked up with nearest-neighbour sampling so each cube is one crisp value. Vary albedo about ±4–8% and roughness about ±0.05–0.15 per cube, with low-frequency drift on top (stains, wear, traffic paths). Merging coplanar faces is fine because the colour comes from a texture. Fake the bevel in the shader from distance-to-edge within the voxel, about 3–6 mm wide, only where an exposed edge exists, fading by about 3–4 m. The values are starting points to tune.

## 3. Light

### Ambient and occlusion
- Ambient treated as sky light. **2 cosine-weighted rays per pixel** ([Wittens](https://acko.net/blog/teardown-frame-teardown/), [Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S].
- Intensity depends on how far each ray gets. A ray that travels **24 units** unblocked receives the full ambient constant ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S]. If a unit is a metre (the game's normal scale; not confirmed for this shader), this is *room-scale* occlusion, not the usual half-metre SSAO. [I]
- It uses the coarsest "super sparse" march: a few steps per mip level, then the next coarser, a rough cone trace ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S].
- PCGH reports added screen-space tracing for fine contact detail ([PCGH p2](https://www.pcgameshardware.de/Teardown-Spiel-73677/Specials/PC-Game-Test-Benchmark-Voxel-Dynamic-Destruction-1394545/2/)) [S]; this appears to follow the 2018 blog and may not match the shipped game. [I]

### Sun
- One jittered ray per pixel, giving a **constant-width** penumbra ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S]. A community reference describes a softness setting where 0.05 blurs 5 cm per metre, i.e. widening with distance (https://script-session.gitbook.io/teardown/teardown-unofficial-documentation/xml-mapping-tags) [S]. These disagree; irrelevant at night indoors except for a moon.

### Local lights
- **All are area or volume lights; there are no point lights** ([Wittens](https://acko.net/blog/teardown-frame-teardown/), [Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S].
- Each pixel picks a random point on the light and traces one shadow ray ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S]. Penumbra width therefore follows lamp size and distance. [I]
- Editor types: cone, sphere, area (https://teardown.fandom.com/wiki/Editor_Showcase) [S]. Properties include type, size, reach, unshadowed, fogscale, glare ([API](https://teardowngame.com/modding/api.html)) [S]. One community example: cone, angle 30, reach 100, unshadowed 0.5, fogscale 0.2 (https://steamcommunity.com/sharedfiles/filedetails/?id=2663890475) [S].
- Very thin shadows (table legs) come out imperfect ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S].

### Emissive
- Glowing voxels light nothing; an artist places a real light beside them ([Wittens](https://acko.net/blog/teardown-frame-teardown/), [modding docs](https://www.teardowngame.com/modding/)) [S]. A light attached to a shape scales with that shape's emissive value ([API](https://teardowngame.com/modding/api.html)) [S].

### Volumetrics
- The most expensive pass, so rendered at half width × half height; marches through the light volume, tracing a shadow ray at every step; same blur and temporal blend as diffuse ([Wittens](https://acko.net/blog/teardown-frame-teardown/), [Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S].
- Distance/height fog is separate, with start, end, amount, exponent (community reference above) [S].

### Not simulated
- **Bounce light.** Developer: it "doesn't implement global illumination (light does not bounce off surfaces)", but ray traces ambient occlusion, soft shadows and *specular occlusion*; the choice dates from before hardware ray tracing ([80.lv](https://80.lv/articles/teardown-developer-breaks-down-multiplayer-and-voxel-destruction-tech)) [S].
- Light from emissive surfaces (above) [S].
- Colour bleed follows from no bounce. Caustics and refraction were not mentioned by any source. [I]

## 4. Reflection, wetness, glass, water, smoke

**Reflections** ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S]
- Any surface with reflectivity above 0 fires a world-space ray, jittered by roughness, up to **32 units**.
- Miss → sky colour. Hit something on screen → that pixel's colour. Hit something off screen → still blocked, but its colour is unknown.
- That last case is what matters: reflections never glow with sky where a wall should be. The developer calls it specular occlusion. [I linking S]
- Non-metals reflect white-ish light; metals tint it by albedo. Final = blend of diffuse and specular by reflectivity [S]. No Fresnel term or lamp-highlight formula was found.
- Reflected edges look jagged from the approximate trace ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S]. The developer cites performance for taking colour from screen space (https://www.gamedeveloper.com/design/how-beautiful-voxels-laid-the-way-for-i-teardown-s-i-heist-y-framework) [S; the search result did not make clear which of two gamedeveloper pages].

**Puddles** ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S]
- Perlin-like noise makes blotches, on upward faces, changing the **roughness** channel only as far as reported.
- The world volume is tested so puddles stay out of interiors and from under awnings.
- Level settings: base wetness 0–1, puddle coverage 0–1, puddle size (community reference above) [S].
- Puddles are therefore *not* voxelised: smooth organic patches across blocky ground, a deliberate-looking contrast. [I]

**Rain/snow:** a few thousand billboards clustered in front of the camera, dithered ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S]. Nothing found on splashes, ripples or drips on glass.

**Glass/transparency:** screen-door. Wittens says 50% pattern, with blue-noise thresholds for other opacities ([Wittens](https://acko.net/blog/teardown-frame-teardown/)); TAA averages it, with some ghosting [S].

**Water:** drawn as a non-voxel surface, as are power lines (gamedeveloper link above) [S]; appears to be the only thing marked for tighter TAA history clamping ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S].

**Smoke:** each particle is a four-triangle hollow pyramid facing the viewer, dithered, so it lands in the G-buffer ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S] and gets lit and shadowed like solid matter. [I]

## 5. Noise, denoising and post

**Noise.** 2D blue noise, animated. Developer: `mod(blueNoise + GOLDEN_RATIO * frame, 1.0)`; 2D slices of 3D blue noise are worse; neighbours must differ or the spatial filter is less efficient ([noise post](https://blog.voxagon.se/2018/12/07/the-importance-of-good-noise.html)) [S]. Wittens describes the shipped game as offsetting a static blue-noise texture with Martin Roberts' quasi-random sequences ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S]. Same family of trick. [I]

**Diffuse denoise.** 12 Poisson samples, bilateral weights, motion reprojection, history colour clamp, 50% temporal blend ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)); a spiral blur weighted by distance, tangent plane and normal ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S]. The 2018 prototype used about 70% and 7×7 in two passes ([path-tracing post](https://blog.voxagon.se/2018/01/03/screen-space-path-tracing-diffuse.html)) [S].

**Specular denoise.** Temporal only, to keep detail ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html), [Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S].

**TAA.** Sub-pixel camera jitter each frame; plus-shaped neighbourhood min/max clamp ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S]. Newer versions add FSR/DLSS under DirectX 12 (https://teardowngame.com/changelog/) [S].

**Exposure.** 256×256 greyscale image halved down to 1×1, blended over time ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S]. Levels set min and max limits (community reference) [S].

**Bloom.** Heavily thresholded, starts at half size, repeatedly shrunk and blurred, then stacked ([Wittens](https://acko.net/blog/teardown-frame-teardown/)); separable 7×7 Gaussian, 50% blend with last frame's bloom ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S].

**Grade, in order** ([Montoya](https://juandiegomontoya.github.io/teardown_breakdown.html)) [S]: add bloom → exposure → saturation → colour balance → **`1 - exp(-color)`** → gamma 2.2 × user factor. It is *not* ACES. A plain exponential curve per channel lets bright lamps wash toward white while midtones stay fairly saturated. [I]

**Lens.** Motion blur, depth of field (half size), lens distortion and lens dirt exist; several are optional. Dirt is a static overlay shown only when the sun is visible ([Wittens](https://acko.net/blog/teardown-frame-teardown/)) [S], so a night interior would never show it. [I] No source mentioned chromatic aberration, film grain or vignette; that is absence of evidence, not proof.

## 6. Ranking: what makes it look real

This ranking is judgement [I]. Major = 1–8.

| Rank | Ingredient | Why it reads as real | Equivalent for a static scene with baked light |
|---|---|---|---|
| **1** | **Soft area-light shadows, per pixel** | Sharp at contact, wide further off; the strongest "photo" cue, and it crosses blocky geometry smoothly | Bake every fixed lamp as an area light with many samples into an HDR lightmap. Lightmap texels must be **much finer than a voxel** (2–2.5 cm, 1.25 cm near contacts) and filtered smoothly. Per-voxel light would destroy the look |
| **2** | **Room-scale ambient occlusion** | Undersides, corners and far ends fall away over metres | Bake with rays up to about 24 m and distance falloff, not short-range SSAO. Keep contact darkening in the same bake |
| **3** | **Material contrast: gloss and reflectivity per voxel** | Varnish, tile, metal and plaster answer the same lamp differently | Palette with colour, roughness, reflectivity, emissive. `MeshStandardMaterial`/`Physical`, or a small custom shader. Vary gloss as well as colour |
| **4** | **Occluded reflections, including wet/polished floors** | Lamps streak in the floor and objects sit in the room | Static scene: one or several box-projected cubemaps captured in the finished room, blurred by roughness. For the main polished floor, a planar reflection at half resolution with roughness blur. Always occlude: no sky or lamp showing through walls |
| **5** | **HDR lamps + thresholded bloom + exposure + `1-exp(-c)`** | Bulbs exceed the screen's range and spill like in a camera | Half-float target. Emissive well above 1 (game allows 32). Mip-chain bloom. **Fix the exposure by hand**, or allow only a small slow drift; a fixed night room needs no real metering |
| **6** | **Visible light in the air** | Gives the room depth and lamps presence | Fixed lamps: bake in-scatter to a small 3D texture and march 8–16 steps at half resolution, or use soft cone/sphere meshes with depth fade. Add slow noise drift. Subtle |
| **7** | **Per-voxel colour variation from projected maps** | Turns cubes into wood, tile, dirt | One nearest-sampled texel per voxel, from high-quality tiling or painted maps reduced to that grid, plus large-scale wear |
| **8** | **Soft edges on nearby voxels** | Edges catch a thin highlight, so cubes look moulded, not computed | Shader bevel in normals only; fade with distance |

Minor for this scene:

| Item | Verdict |
|---|---|
| TAA/denoise | Critical to Teardown because its input is noisy; baked light is noise-free. Use MSAA or SMAA, plus an optional gentle TAA. Do **not** imitate the grain or ghosting |
| Depth of field | Good for a close-up or menu; harmful to reading a room |
| Motion blur | Skip |
| Lens dirt / distortion | Skip; dirt is sun-only |
| Puddles | Minor indoors. Reuse the idea as spills, mopped floor, rain at a door: smooth noise mask on roughness, on up-facing surfaces |
| Rain | Only through a window |
| Smoke | One steam or cigarette-smoke wisp, lit by a lamp, adds much for little |

### Bounce light: copy Teardown, or beat it?
Teardown has none, so shadows with no direct light rest on the ambient constant alone. At night indoors that constant is small, so an exact copy risks black corners. [I] With a bake, bounce is free at runtime. **Suggestion [I]:** bake 2–3 bounces, stored *separately* from direct light and occlusion, and mix at about 30–60% so contrast stays Teardown-like while warm wood and coloured walls bleed slightly. This is a departure from the source and should be judged by eye. It is probably the easiest way to look *better* than Teardown.

### Suggested browser frame [I]
Not tested here. Three.js behaviour below is from general knowledge, not looked up in this research.

1. Static voxel meshes, a few merged draw calls, palette + per-voxel detail textures.
2. HDR lightmaps: direct, bounce, occlusion. Lamps that can switch or flicker each need their own layer so they can be scaled live.
3. Specular: cubemap or planar reflection × baked occlusion, plus highlights from the 2–4 key lamps. Lightmaps contain **no** specular; without this step the room looks like chalk. `RectAreaLight` gives area highlights but casts no shadows, so mask it with baked visibility.
4. Anything that moves (doors, props, particles) needs a light-probe grid for its shading and a small blob or shadow map, or it will float.
5. Half-resolution volumetrics with a depth-aware upsample.
6. Bloom → fixed exposure → saturation → colour balance → `1 - exp(-c)` → gamma → about 1/255 of blue-noise dither. The dither is needed: dark smooth gradients band badly in 8 bits. Turn off three.js's own tone mapping so it is not applied twice.

Lightmap budget, worked example [I]: a 10 × 8 × 3 m room has 268 m² of shell; allow about 550 m² with furniture. At 2.5 cm per texel that is 550 × 1,600 = 0.88 M texels, nearly all of one 1024² map before packing waste, so plan on 2048². At 1.25 cm it is 3.5 M texels, so plan on two 2048² maps or one 4096².

Mistakes that would break the look [I]: one light value per voxel; short-range SSAO instead of the long bake; point lights with hard shadows; a uniform roughness; detailed photo textures *inside* a voxel; an 8-bit lightmap; ACES by default; emissive objects with no matching light.

## 7. Disagreements between sources

| Topic | A | B | My reading |
|---|---|---|---|
| Global illumination | A search quote attributed to Wittens says the game uses ray tracing "to present global illumination"; PCGH p3 speaks of fully dynamic global lighting | Developer (80.lv) and Montoya: none | None. Trust the developer; the others use the term loosely |
| Voxel / shadow grid size | 2018 post and PCGH: 10 cm texel, 5 cm bits | Montoya: each texel packs 2×2×2 *voxels*; visible voxels are 10 cm, implying 20 cm texels | The 2018 figure is a prototype. Shipping grid is probably 10 cm bits. Not confirmed |
| 292 MB vs 262 MB | 2018 post / PCGH | Wittens, Marina | Different worlds and dates; not a real conflict |
| Temporal blend | 70% (2018 prototype) | 50% (Montoya) | Use 50% for the shipped game |
| Sun penumbra | Constant width (Montoya) | Blurs per metre (community reference) | Unresolved; irrelevant indoors at night |
| Bevel range | Near camera only (Wittens) | Full-screen pass (Montoya) | Compatible: full-screen pass with a distance limit |
| Post order | Wittens lists DOF and motion blur, and lens distortion after the grade | Montoya's list omits them | Optional effects probably off in Montoya's capture |
| Palette size | 256 entries (Wittens) | 255 materials (developer) | One index means "empty" |

## 8. Could not confirm
- Any exact wording: no page was opened directly.
- What the SED1772 transcript says about rendering.
- Which projected maps exist, and whether they alter roughness as well as colour.
- Whether 24 and 32 "units" are metres.
- Lamp highlight formula, Fresnel, falloff curve.
- Bloom threshold and strength, exposure limits, default saturation and colour balance.
- Full list of the 5 G-buffer targets.
- Any use of vignette, grain or chromatic aberration.
- Rain splashes, ripples, and drips on glass.
