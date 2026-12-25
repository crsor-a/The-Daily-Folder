# The Daily Folder Fine Voxel Engine

The master reference for how every **Graphical** game is built and drawn: the blocks, materials, furniture, lamps, baked light, cameras and cutscenes. A game picks a place and says what's in it. The engine makes it look like the rest of the class.

| You want to | Read |
|---|---|
| Know what the look *is*, and judge whether a scene has it | [graphical-style.md](graphical-style.md) |
| Know how the sky, weather and time of day work | [environment-engine.md](environment-engine.md) |
| See a whole game made with it | [crawford-plan.md](crawford-plan.md) |

**The three engines** (owner's plan): the [Environment Engine](environment-engine.md) is the world outside, this one is everything built, and the [Character Engine](character-engine.md) is everyone in it.

**Same look can't mean same game.** Every game shares the block sizes, the quality of the light and the materials. Colour, place, camera, mood and pace belong to the game. If two games could swap rooms, one of them needs a rethink.

---

## Start here

```bash
python tools/voxel/new.py lighthouse kitchen               # a room
python tools/voxel/new.py lighthouse harbour --outdoors    # a place under the open sky
```

That writes a furnished, lit example and all the code round it. Then change it into yours. It never overwrites a file.

| It writes | Which is |
|---|---|
| `tools/lighthouse/kitchen.py` | The room: walls, furniture, lamps, cameras |
| `src/games/lighthouse/scene/scene.ts` | The scenes: what the camera does, what happens |
| `src/games/lighthouse/scene/materials.json` | Materials only this game has. Empty is fine |
| `src/games/lighthouse/scene/show.ts` | Lets the showroom open it |
| `src/games/lighthouse/LighthouseStage.tsx` | The React part: the picture, and buttons over it |

It doesn't register the game with the two computers. Those steps are in [building-games.md](building-games.md).

**The working loop**

1. Edit the room's script. `python tools/lighthouse/kitchen.py check` counts and warns in seconds.
2. `… draft` bakes a quick look in a minute or two.
3. `npm run dev`, then open `/voxel.html?place=lighthouse/kitchen`.
4. When it's right, `… final` bakes the real light. Only commit finals; the tests refuse drafts.
5. `npm run voxel -- lighthouse/kitchen` opens it in a real browser and says what's wrong.

**Setting up a computer to bake:** Python 3.13, `gcc`, and Blender as a Python package, kept **outside the repo**. Nothing else needs them: the game, the tests and the site don't.

```bash
python3 -m venv ~/voxel && ~/voxel/bin/pip install bpy numpy scipy pillow
export VOXEL_CACHE=~/voxel-cache     # keeps bakes, so only what changed is baked again
```

---

## The showroom

`npm run dev`, then **`/voxel.html`**. Every material, every prop with the name of the function that makes it, a finished flat, a finished street, and every game's rooms. Drag to look, WASD and QE to move. It never ships with the site.

**The flat and the street are test scenes, not games.** They exist to prove windows, sunlight, weather and night on something ordinary. Don't decorate them for their own sake.

| Add to the address | For |
|---|---|
| `place=flat`, `place=crawford/dining` | Which place |
| `shot=desk`, or `at=0,1.6,2&look=0,-10&fov=50` | A camera from the script, or your own |
| `weather=snow&hour=21:30&facing=180` | The world outside. `facing` is where −z points |
| `show=1` … `4` | Colour alone, light alone, roughness, reflections |
| `lamps=lamps:0,fire:1` | Turns lamp groups up or down |
| `hide=ceiling` | Hides a named part |
| `beams=1` | Sunbeams, and how strong |
| `traffic=1` | Cars on `gavel/street`, and how busy |
| `quality=low`, `still`, `plain` | Drawing quality, no movement, no labels |

After adding a material or a prop, add it to its hall in `tools/voxel/showroom/` and bake that hall again.

---

## Making a place

Metres, y up. **−z is north and ahead of you.** Angles turn left, so 0 faces +z and 90 faces +x.

```python
s = Scene('kitchen', 'lighthouse')                         # kind='open' for outdoors, kind='prop' for a loose object
R = room(s, (-2.6, 0, -2.1), (2.6, 2.7, 2.1), floor='paleOak', wall='plasterWhite')
window(s, R.n, -.6, 1.4, 1.5, sill=.75); door(s, R.e, .9)  # R.n, R.s, R.e, R.w are its walls
table(s, (-.6, 0, -1.2), 0, 1.4, .7, top='ash'); shade_lamp(s, (-1.1, .75, -1.35))
s.shot('wide', (1.9, 1.6, 1.7), (-.8, .9, -1.3), fov=52, wide=78)
s.finish()                                                 # reads check, draft, final or write
```

### The kit

`from kit import *`. Every piece takes the scene, then where it stands (the middle of its base), then which way it faces. Most return the middle of their top, so the next thing can stand on it. Each function's own note in `tools/voxel/kit/` says the rest.

| File | Pieces |
|---|---|
| `building.py` | room, window, doorway, door, panelling, tiled, cornice, beams, stairs, curtains, radiator, cove_light |
| `furniture.py` | sofa, arc_sofa, armchair, tub_chair, dining_chair, wooden_chair, desk_chair, stool, bench, wing_bench, table, round_table, dining_table, drum_table, desk, bookcase, sideboard, wardrobe, shelf, bed, crate, barrel, kitchen, cupboards, fridge, bath, basin, toilet, television, laptop, telephone |
| `tableware.py` | plate, bowl, wide_bowl, glass, bottle, mug, teapot, jug, vase, knife, fork, spoon, place_setting, fruit, books, papers, box, clock, picture_frame |
| `lamps.py` | shade_lamp, floor_lamp, desk_lamp, pendant, sconce, downlight, wash, strip, globe_lamp, candle, fairy_lights, neon |
| `plants.py` | pot, flowers, cut_stems, fern, palm, snake_plant, trailing, olive_tree, tree, pine, bush, hedge, lawn, leaf_litter |
| `outdoors.py` | ground, street, facade, awning, hanging_sign, street_lamp, park_bench, cafe_set, fence, wall, planter, bollard, hydrant, post_box, bin_, rock, car |
| `gothic.py` | Arch, arch_on, arch_trim, lancet_window, shafts, vault_bay, sweep, chain, iron_lantern; lettering (raised letters) and painted (letters in the wall's own blocks), which need `npm ci` for their fonts |
| `public.py` | queue_line, security_arch, baggage_scanner, info_desk, noticeboard, notice, sign_post, office_door |
| `shapes.py` | For making your own: rounded, soft, fins, curve, vessel, dish, pill, bar, across, noise3 |

**If the kit lacks something, add it to the kit,** not to the game, unless only that game could ever want it. Then the next game has it too.

### Making a new piece

- **Blocks:** `v = s.vol(lo, hi, size, turn=, at=)`, then `v.box`, `v.cyl`, `v.tube`, `v.ball`, `v.cut`, or `v.fn` for any shape you can write as a formula.
- **Smooth things,** for anything thinner than a block: `s.smooth(material, mesh)` with `lathe`, `slab`, `rod`, `bar`, `pipe`.

| Option on `s.vol` | Use |
|---|---|
| `light` | How fine its baked light is, in metres. 0.04 unless you say |
| `soft` | For curves: shares light round corners within this distance. About 0.03–0.05 |
| `part` | A name, for anything that moves or hides |
| `bottom=True` | Draw the underside |
| `shell=True` | A room seen from inside: its outer skin is never drawn |

Block sizes are in [graphical-style.md](graphical-style.md#how-big-is-a-block).

### Materials

About 150, in `src/voxel/materials.json`, read by Python and the browser alike. **Use them by name.** A game's own go in its `scene/materials.json`; it can't redefine a shared one, so oak is the same oak everywhere.

**Every wood has a second version with its grain level,** such as `oakAcross`. `across('oak')` gives it to you. Use it for tops, rails, shelves and slats; upright grain on a plank's edge looks like a fence.

| Key | Means |
|---|---|
| `c`, `j` | Shades for the units (boards, bricks), and the joint or vein colour |
| `kind`, `u`, `k` | The pattern, its unit size in metres, and how strong it is |
| `r`, `metal` | Roughness, and whether it's metal |
| `v`, `grime` | How much single blocks vary, and how strong the grime map is |
| `relief` | Tiny bumps in the shading, for cloth |
| `glow`, `tint` | Shines by itself |
| `glass`, `body`, `warm` | Clear glass: light passes, how solid it looks, whether candlelight fills it |

Patterns: plain, plaster, wood, woodH, bark, stone, strata, terrazzo, concrete, brick, cobble, units, asphalt, earth, grass, metal, rust, leather, boucle, weave, rug, picture.

### Light

**Real numbers.** Lamps are in lumens, and what lands on a surface is physically right: checked, a 100 candela lamp 2 m up gives 25 lux, indoors and out. The camera's white is 3,300 K, so 3,000 K looks creamy and 2,600 K looks yellow.

**Groups.** Everything in `base` is always on. Up to four more groups can move on their own:

```python
s.group('fire', like='fire'); s.lamp('fire', 'area', …)
```

| `like` | Behaves |
|---|---|
| `steady` | Only changes when the game turns it |
| `candle`, `fire` | Breathes and flickers |
| `day` | The sky through the windows. `window()` adds it; the browser follows the real sky |
| `dusk` | Comes on in the evening and in dark weather |
| `flash` | Lightning |
| `broken` | A bad tube |

**Indoors by day,** daylight is baked as sky through each window, and real sunlight falls through on top with live shadows. The camera adjusts to the room like an eye; set `s.look(exposure=…)` to hold it still.

**Outdoors,** the bake stores how much sky each spot can see. The Environment Engine brings the sun, sky and weather. Lamps still bake, in a group of their own.

**What needs a new bake:** moving or reshaping things, lamps, and materials' colours. The script knows, and skips every group that hasn't changed. Camera changes only need `write`.

---

## In the browser

`Studio` (`src/voxel/studio.ts`) runs a game's scenes: its places, one camera, the film reel, and pages laid on screens.

```ts
const studio = await new Studio(world, { base, own, places: ['kitchen', 'street'], calm: calm() }).load();

await studio.reel.play(async () => {          // a cutscene is a list of awaited moves
  await studio.drift('wide', 'table', 6);     // cameras by the names in the room's script
  await studio.reel.wait(1);
});
studio.enter('street', 'door');               // another place
studio.lay(element, 'laptop');                // live HTML on a screen from the script
```

| File | Gives you |
|---|---|
| `film.ts` | `Reel` (moves, waits, skipping), `Rig` (cut, glide, drift), `shot` / `heading` / `follow` (a camera that stays on somebody walking), `Curtain` (cuts through black), `ease` |
| `screens.ts` | HTML laid exactly on a tablet, laptop or paper; the camera that reads it; labels floating over things |
| `useScreens.ts` | Which screen the game is on, with a guard against late clicks. `calm()` |
| `Skip.tsx` | The Skip button |
| `walkers.ts` | Where people go: paths, sitting, looking, talking. Their bodies come from the [Character Engine](character-engine.md) |
| `loose.ts` | A thing carried between places, lit by wherever it is |
| `fx.ts` | Fire, candle flames, soft shadows under loose things |
| `beams.ts` | [Sunbeams](#sunbeams) through a room's windows |
| `traffic.ts` | [Cars on a road](#traffic), and the streaks they become when time runs fast. `drive.ts` is how they move, with nothing drawn |
| `auto.ts` | [One car close to](#a-car-somebody-arrives-in): it can be got out of |
| `outlook.ts` | `rooftops()`: a plain town for the window, or the distance on a street |
| `place.ts` | `Place`: one finished place. `level({ fire: 0 })` turns lamps, `parts.door` is a moving piece, `stir` leans the candles |

**Skipping always works** if you only move things through the reel: every move left finishes at once, so nothing is ever left half open.

**Start every click handler with `if (!on('playing')) return;`.** Old buttons stay clickable until React draws, and on a slow computer that's long enough to press one twice.

### Sunbeams

```ts
const beams = buildBeams(world, place, { strength: 1, dust: 1, calm: calm() });   // once
beams.tick(t);                                                                     // every frame, after place.tick
```

The lit air between a window and wherever its light lands, with dust turning in it.

- **They look after themselves.** They follow the real sun, fade as cloud covers it, and are gone at night, on grey days, and through windows the sun isn't facing.
- **The sun's own shadows shape them,** so pointed arches, glazing bars, chairs and people all cut the light, and it stops at the floor. Nothing needs describing.
- **The room must have sunlight:** a `day` group, which `window()` adds.
- **`strength` can change at any time.** 1 is a clean old room, 2 a smoky one. Bigger rooms are thinned by themselves.
- **Three extra draws** while the sun is in, none when it isn't. They don't show in polished floors or mirrors.

### Traffic

```ts
const traffic = new Traffic(world, street, {                          // once, on an outdoor place
  lanes: [{ points: [[-60, 0, 2.75], [60, 0, 2.75]], stops: [36] },   // metres; the middle of the lane, on the road
          { points: [[-60, 0, -2.75], [60, 0, -2.75]], way: -1 }],    // way: -1 drives from the last point to the first
  walks: [{ points: [[-46, .125, -7.4], [46, .125, -7.4]] }],         // people, but only as a blur while time runs fast
});
await traffic.ready;
traffic.tick(dt);                                                      // every frame, after place.tick
```

A saloon, an estate, a van, a taxi and a long black official car, in ordinary paints.

- **They drive like people:** close up as they slow, never through each other, brake lights on. `traffic.hold = true` makes everyone wait at their lane's `stops` (metres from where that lane's cars come in); `traffic.waiting` says when they all are.
- **As busy as the hour:** full at 8:00 and 17:30, almost empty at 3:00. `density` turns the whole street up or down, and can change at any time.
- **Lamps look after themselves.** On at dusk and in rain, fog or snow. They glare towards you, light the road ahead, hang in fog and smear on wet ground. Wheels throw up spray.
- **When the clock races** ([`world.rush`](environment-engine.md#a-game-with-its-own-clock)) cars melt into streaks and people into ghosts, and come back as it slows. Nothing to switch.
- **Start and end lanes out of sight.** Cars fade in over the first few metres. Leave 5 m between a camera and a walk: nearer than that its blur is faded out.
- **Cost:** 8 draws and up to 42,000 triangles at three times the usual traffic; 4 more draws while time races, on a road with two lanes and two walks.
- **They never decide anything in a game,** and nobody can be hit: they don't know people are there. Hold them before anyone crosses.
- **Sounds** come through the engine's own, panned to where the cars are. A game with `sounds` gets them by itself.

The cars are `tools/gavel/cars.py`, packed as `public/gavel/cars.*`, from shared materials only, so another game can use them: pass `base` if they live elsewhere.

### A car somebody arrives in

`traffic.ts` is a street full of cars to look at from the pavement. `auto.ts` is one car to get out of: hollow, with clear glass, seats, a dashboard and a steering wheel.

```ts
const car = new Auto(world, place, { base: `${import.meta.env.BASE_URL}flyby/`,       // where autos.bin is
  look: autoLook(`flyby:${day}:car`), ground: (x, z) => heightThere });                // the same seed, the same car
await car.ready;                                                                       // make it while the game loads
await car.drive(reel, [[96, 170], [70, 108], [32, 101], [28, 92]], { speed: 12 });     // stops on the last point
await car.door(reel, 'driver', true);                                                  // or 'passenger', or 'boot'
person.put(...car.seat('driver')); /* then walk them to */ car.beside('driver');       // both [x, y, z, degrees]
car.tick(t, dt);                                                                       // every frame
```

- **Five kinds:** `hatch`, `estate` (wooden sides), `boxy` (its spare wheel on the back door), `pickup` (the tailgate drops) and `camper` (a bed in it). Six to eight paints each. `extras` are `rack`, `tubes`, `canoe`, `box` and `bags`; everything but the rack needs the rack, except a pickup's tubes, which lie across its bed.
- **It drives like a car.** The front wheels follow the line and the back ones follow them. It slows in good time for every bend, leans, dips its nose when it brakes, and stands on the ground wheel by wheel. The whole drive is worked out first (`Trip`), so skipping leaves it exactly on the last point.
- **`drive` options:** `speed` is the most it does, in metres a second. `from` starts it that far along, already moving, which is what a cut to the middle of a journey wants. `stop: false` keeps it moving at the last point, for a cut away. If it's standing where the line begins, facing along it, it pulls away from rest.
- **`seat` is the point on the cushion** somebody sits on, about 0.5 to 0.85 m up. `beside` is on the ground behind the open door, facing away from the car; for the boot, behind it, facing in.
- **Lamps look after themselves,** like traffic's, or set `car.lamps` from 0 to 1. The headlight is a real `SpotLight`: it lights the road and the trees, but throws no shadows. After dark a small lamp in the roof comes on with any door.
- **Make it during loading.** A new light means every material in the scene is made again, once.
- **Cost:** 4 draws and about 17,000 triangles however much of it is open, plus 2 draws for each of the sun's shadow maps it falls in. 465 KB for all five.
- **It makes no sound,** and it doesn't know anybody is there.

The cars are `tools/flyby/autos.py`, packed as `public/flyby/autos.*`, from shared materials only. `/machines.html?show=car` stands all five side by side, and `?show=road` drives one home (development only).

### Whole landscapes

Mountains, forests and everything growing under them, for a game that happens outdoors. Lake Willow is the example: `src/games/flyby/scene/lake.ts` puts all of it together in about sixty lines.

| Piece | What it is |
|---|---|
| `Land` (`land.ts`) | Ground for many kilometres, from one file of heights. Its blocks stay about the same size on screen however far off they are, and each has one flat colour, chosen from height, slope and what's nearby |
| `Forest` (`forest.ts`) | Tens of thousands of trees. Real boughs up close, a picture of that same tree further off, and whole stands miles away |
| `Undergrowth` (`undergrowth.ts`) | Grass, ferns, bushes, flowers, reeds, stones and logs within a few steps of the camera |

```ts
const land = await Land.load(world, { url: `${base}land.bin`, near, paths, woods });
const forest = new Forest(world, land, { seed: day, autumn, bare, middle: [30, 260], reach: 820, far: 5200 });
const floor = new Undergrowth(land, { autumn, bare, flowers, patchy, clear });
// every frame
land.tick(); forest.tick(); floor.tick(world.camera, world.now.conditions.settled);
land.height(x, z);          // how high the ground is
```

- **`near` decides the detail:** metres from each spot to the closest place a camera ever goes. Keep it honest, or the ground is coarse underfoot or costs too much.
- **`woods` decides where trees stand,** 0 to 1, from the place, its height and its slope.
- **All three wear the weather by themselves.** Snow goes under, over and onto things in the right order, and small plants vanish beneath a deep fall.
- **Water is the Environment Engine's** ([Lakes and mountains](environment-engine.md)).
- **The shape is made by `tools/flyby/land.py`:** rock rises, rivers wear it down, and the few hundred metres where people walk are laid out by hand. Copy it for a new landscape. It takes about two minutes, and `quick` gives a rough look sooner.
- **Snow noise has to change with height.** A flat pattern slid sideways as it climbs draws slanting stripes on every tree (`vn3` in `surfaces.ts`).

---

## The checks

**While making it,** `check` warns about: cameras inside or against something, lamps buried in walls, surfaces that will flicker, smooth things that come out black, parts sealed off from light, blotches, and too much detail for an ordinary laptop. It names the piece and where it is. Cameras written in a game's own code need one more command:

```bash
python tools/voxel/check.py tools/crawford/dining.py src/games/crawford/scene/stage.ts
```

**In a browser,** `npm run voxel` visits every camera in every place, by day, in rain at night and in low sun. A place whose cameras live in its game's code, like Crawford's rooms, is looked at from its middle, all four ways. It reports shader errors, draws, triangles, and pictures that are black or burnt out. Pictures land in `dist-voxel/`. It can't measure smoothness, because it draws without a graphics card.

**In `npm test`:** no drafts, sizes within limits, every material exists, and every baked place is listed for the showroom.

**By eye:** [the look's own list](graphical-style.md#is-it-right-check-every-scene). **Inside the game,** by script: [testing-graphical-games.md](testing-graphical-games.md).

---

## Traps

- **Thin rods go black** if only their ends are lit and the ends are buried. Use `bar` or `pipe`, which carry light along their length.
- **A lid written from its middle outwards faces down,** and comes out black. Write a `lathe` outline up the outside and in along the top.
- **Slow curves in blocks leave rings** like the lines on a map. Use straight sides, or make it smooth.
- **Two things on the same block grid can share a face,** and flicker. Shift one by less than a block.
- **One stray bright ray makes a spot.** The cleaning removes most; more samples fix the rest.
- **At most four lamp groups besides `base`,** and 255 materials.
- **Changing a kit function changes every game that uses it.** Those games need a new bake at their next edit; until then their files stay as they are.
- **A room's `box` must reach the back of every recess, window and side room.** Just outside it the engine closes the room off in black.
- **With a polished floor, close off the ground outside the walls** with dark sheets just above floor level that face down (only the mirror should see them; a block's edges catch a low sun and show as a bright line), starting right behind each wall's face and running 600 m out, to the horizon. The reflection is blurred, so it looks a little past the wall's foot and finds the sky there: a bright line along the skirting. Sheets that stop a few metres out aren't enough, because that look is almost level. `tools/gavel/hall.py` does it.
- **Don't bake two places at once.** Each uses the whole processor.

---

## How it works

1. **Shapes to blocks.** Python samples each shape at every block's centre. One byte per block says which material it is.
2. **Blocks to rectangles.** Neighbouring faces of one material merge into flat rectangles, so a wall is a few triangles, not a million.
3. **Light.** Blender bakes one dot of light about every 4 cm, group by group. The engine cleans up the noise itself, without crossing an edge.
4. **Packing.** Rectangles, smooth meshes, cameras and lamp behaviour go in `<place>.bin`; light goes in lossless pictures beside it.
5. **Painting.** While loading, the browser works out every block's own colour and shine from the material's recipe. No colour is ever downloaded.
6. **Drawing.** Ordinary three.js materials with our additions, so the Environment Engine can still wet them, snow on them and put them in fog.

| Where | What |
|---|---|
| `tools/voxel/scene.py`, `vox.py`, `smooth.py`, `check.py`, `mesh.c` | `Scene` and baking; blocks; smooth shapes; warnings; the fast parts |
| `tools/voxel/kit/` | The pieces |
| `tools/voxel/showroom/` | The showroom's places, and their bakes in `baked/` |
| `tools/<game>/` | A game's places |
| `src/voxel/` | Everything in the browser |
| `public/<game>/` | A game's finished files |

### Drawing less

Load a place with **`split: true`** and the graphics card is no longer handed what nobody can see. Every new game should. Gavel does; Crawford doesn't, so it stays exactly as it was.

| What | How | File |
|---|---|---|
| The place comes in pieces | Pieces out of the picture are skipped, and so are the sides of blocks that face away | `cells.ts` |
| Grass in patches | Fewer blades far away | `grown.ts` |
| The room's own sun shadow is kept | Drawn once; each frame only adds whatever moves. Redrawn when the place, the area in `focus` or the sun changes | `src/world/still.ts` |
| No shadow where no sun reaches | `place.sunlit(point, size)` asks whether the sun could come through any window to there | `place.ts` |

- **Something that moves must not be part of the fixed room.** Make it a named part or a `Loose`, or its old shadow stays behind.
- **After a cut, call `place.settle()` and then `place.shine()`,** both in the dark. `settle` puts the exposure right at once. Without it a room opens as bright as the last light it saw, drifts, and then stops the film to photograph its reflections again: twelve drawings in one frame.
- **In a room, painting pixels costs far more than triangles.** A frame of the Great Hall takes about a second in the test browser, and a fifth of that with every material plain grey. Drawing depth first, and cropping the floor's mirror, were both tried and saved next to nothing.
- `voxel.html?place=gavel/hall&whole` shows a place without any of this, for comparing.

**Limits:** 120 draws indoors and 250 outdoors, 320,000 triangles a place, 500,000 in view.

**Not tried yet:** a laptop known to have built-in graphics, Safari, Firefox, and an outdoor place much bigger than one street.
