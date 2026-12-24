# The Daily Folder Environment Engine

The master reference for the sky, weather, light and time of day in every Graphical and 3D game. The code is `src/world/`. Other docs call it **the shared world**; it's the same thing.

| If you want to | Go to |
|---|---|
| Use it in a game | [Plugging in](#plugging-in-a-game) |
| Set a day's weather | [daily-content.md](daily-content.md#the-weather) |
| Know how a Graphical game's own objects look, and are built | [graphical-style.md](graphical-style.md), [fine-voxel-engine.md](fine-voxel-engine.md) |
| Know what it demands of a game's design | [game-classes.md](game-classes.md#the-shared-world) |
| Know why it is the way it is | [decisions.md](decisions.md#the-shared-world) |
| Change the engine itself | [How it works](#how-it-works) onward |

**Status (2026-12-23):** built, and used by its first game, [Crawford](crawford-plan.md), which looks out at it from indoors. See [Limits and what's untested](#limits-and-whats-untested).

**The sky and weather look the same in both classes.** Graphical games are made of blocks and 3D games are realistic, but both stand under this sky, and its rain, puddles and snow land on either.

## The promises

Don't break these when changing it.

1. **One line in the day file sets the weather.** No line, and the date picks. Never the player's location.
2. **Time of day is the player's own clock,** at real speed. Crawford is the one exception: always half past nine at night, by the owner's choice.
3. **Same weather for everyone.** Quality settings change how finely things are drawn, never what is there.
4. **Smooth on an ordinary laptop with built-in graphics.** Extras wait for measured spare time.
5. **Games never add their own sun, sky, fog or ambient light.**
6. **Nothing heavy loads until a game opens,** and closing it frees the graphics memory.

---

## Plugging in a game

`WorldView` is the only component a game needs. Import it from `WorldView.tsx`, not from `index.ts`, which loads three.js straight away.

```tsx
import { WorldView } from '../../world/WorldView';

<WorldView label="A frozen lake at the edge of a village" facing={200} sounds={host.sounds} paused={paused}
  build={(world) => import('./scene').then((m) => m.build(world))}>
  {/* buttons and words, as ordinary HTML on top */}
</WorldView>
```

```ts
// scene.ts: plain three.js. Loaded only when the game opens.
import * as THREE from 'three';
import type { World } from '../../world';

export function build(world: World) {
  world.focus(0, 0, 25);                          // shadows and rain shelter cover 25 m around here
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap }));
  ground.receiveShadow = true;
  world.add(ground);
  world.lamp({ x: 2, y: 4.5, z: 0 }, 2000);       // a street lamp: on at dusk, and in dark weather
  world.camera.position.set(0, 1.6, 6);
  return world.onFrame((t, dt) => { /* move things */ });   // whatever build returns is called on close
}
```

### `WorldView` props

| Prop | What it does |
|---|---|
| `build(world)` | Adds the game's objects and aims the camera. May be async. May return a clean-up function |
| `label` | What the picture shows, for screen readers |
| `facing` | Which way −z points: 0 north, 180 south (the noon sun), 270 west (the sunset) |
| `hour` | Holds the clock at one time, `"21:30"`. The date, moon and weather stay real. Needs the owner's say-so; only Crawford has it |
| `starts` | `{ day: 0, hour: 8.67 }`, for a game that [runs its own clock](#a-game-with-its-own-clock): the moment it opens at. Read once |
| `sounds` | Pass `host.sounds`. Left out, it's silent |
| `paused` | Holds the picture still and quiet |
| `className`, `children` | Styling, and anything drawn on top once it's ready |

It also shows the loading line, stops drawing and sound when the window is minimized or hidden, honours reduced motion, rebuilds up to twice if the graphics driver restarts, and shows a plain message when 3D isn't available. It does **not** stop the game's own timers.

It reads the weather line and the seed once, when it opens. A game left open past midnight keeps its own day's sky.

### What `world` offers

| Member | Use |
|---|---|
| `scene`, `camera`, `add(...)` | Ordinary three.js |
| `onFrame((t, dt) => …)` | Runs before each frame. Returns a function that removes it |
| `focus(x, z, radius, ground)` | The area with sharp shadows and rain shelter. Starts at 34 m around the origin. Smaller is sharper. Move it with the player |
| `lamp(position, candela, colour, auto, baked)` | A light. A street lamp is about 2,000. `auto` turns it on at dusk and in dark weather. `baked`: its light is already in the scene, so it only glows in fog, sparkles in rain and shows in puddles |
| `glow(material, nits, auto)` | Makes a material shine. A lit window is about 300, a bulb 20,000 |
| `cut()` | Call after jumping the camera, so the last view doesn't smear into this one |
| `strike(km, bearing)` | Lightning on cue. Bearing is clockwise from −z |
| `setWeather(line, seconds)` | For cutscenes. Without `seconds` it changes at once |
| `wind` | Direction and speed right now, **for looks only** |
| `indoors(room)`, `outdoors()` | Puts the camera inside a building, and back out. See [Looking out from indoors](#looking-out-from-indoors) |
| `daylight(direction)` | The sky's and the sun's light on something facing that way, in lux |
| `evening` | 0–1: how far on the lamps that come on at dusk are |
| `perLux` | What one lux looks like at the camera's exposure right now |
| `lampTone` | Multiply the colour of anything lit up outdoors by this (`uLampTone` in a shader). It undoes the camera's white balance, which would turn orange lamps olive at dusk. The Fine Voxel Engine and `world.lamp` do it for you |
| `flash` | How strongly lightning is lighting things right now (0–1), and from where |
| `shader({ … })` | A shader of your own that sits in the same air and can read the sky's light |
| `exposure` | Nudges brightness, in stops |
| `now` | Time, weather, sun and moon, brightness in lux, quality, frame rate |
| `picture(w, h, use)` | One frame drawn big enough to keep, whatever quality the game is running at. Copy it from the canvas inside `use` |
| `at(day, hour)`, `speed`, `rush`, `dissolve(seconds)` | [A game with its own clock](#a-game-with-its-own-clock) |
| `air(draw)` | Light that hangs in the air, drawn over the finished scene. Sunbeams use it: [fine-voxel-engine.md](fine-voxel-engine.md#sunbeams) |
| `passing(loud, side, pitch)` | The sound of cars going by. [Traffic](fine-voxel-engine.md#traffic) calls it |
| `thunder` | How loud close thunder may be, 0 to 1. Turn it down if the game has a louder moment of its own; below 1, walls muffle it too |
| `setClock`, `setConditions`, `quality`, `settle(frames)` | For previews and tests, not games |

`WorldView` calls `start`, `pause` and `dispose`; games shouldn't. `dispose` also frees every geometry, material and texture in the scene, so don't share those with another open game.

### A game with its own clock

Needs the owner's say-so, like `hour`. [Gavel](gavel-plan.md) has it, and runs a whole night in twelve seconds.

```ts
import { overnight } from '../../world';

const night = overnight({ day: 0, hour: 16.5 }, { day: 1, hour: 8.67 });
world.onFrame((t, dt) => { u = Math.min(1, u + dt / 12); const m = night(u); world.at(m.day, m.hour); });
```

- **`at(day, hour)`** sets the time. Day 0 is the day being played, 1 the day after; hours run 0–24 with fractions. Call it every frame to run time at any speed: sun, stars, clouds, shadows, colours, lamps and wet ground all follow.
- **`overnight(from, to)`** eases away, races through the dark, lingers at dusk and dawn, and eases to a stop. Give it 0 to 1. It has its own easing, so give it plain time.
- **A step of more than 25 minutes in one frame, or backwards, is a cut.** The new moment is simply there, with nothing blending across.
- **The weather line belongs to day 0 and is used again for day 1.** After midnight the last weather of the evening carries on until the line's first change.
- **`speed`** is how many times faster than real time the clock is running. **`rush`** is 0 at any ordinary pace and 1 when hours pass in seconds: use it for anything that should blur or quieten meanwhile.
- **`dissolve(seconds)`** fades from the picture on screen to whatever comes next. Call it, then move the camera or the clock.
- **With reduced motion** a fast clock becomes a few still moments, each dissolving into the next. The last dissolve can finish up to two seconds after the clock has stopped, so hold the shot that long.
- **Nothing flashes.** Lightning is soft while time runs, and lamps come on without their flicker.

### Materials and hints

Every `MeshStandardMaterial` and `MeshPhysicalMaterial` in the scene is patched before its first draw: it gets wet, holds puddles and snow, and sits in the fog. **Other material types aren't,** so they'll ignore the weather and the air.

Set a hint **before the first frame** with `material.userData.weather = { puddles: 0 }`:

| Hint | What it does |
|---|---|
| `soak` | 0–1, how much rain darkens it. Guessed from roughness if left out |
| `puddles`, `snow` | 0–1, how readily water stands or snow lies on it |
| `sway` | Metres the top moves in strong wind: grass, leaves, cloth |
| `leaf` | Sunlight glows through it |
| `water` | A lake or sea: waves, rings from the rain, ice in the cold |
| `dry` | Weather never touches it: indoors, screens |
| `baked` | Lit beforehand. Takes no sun, sky, fog or contact shadow; the material brings its own light |
| `sunny` | With `baked`: real sunlight through the windows still falls on it |

Three more go elsewhere:

| Hint | Where | What it does |
|---|---|---|
| `userData.far = true` | The material | Distant hills: cheaper, and the sun sets behind their outline. The outline is measured from the `focus` point when they first appear, so call `focus` first. Instanced meshes don't count towards it |
| `userData.weather = { shelter: false }` | The object | Rain falls straight through it. By default anything that casts or receives shadows keeps rain off |
| `userData.weather = { thin: true }` | An `InstancedMesh` | Slower computers may draw fewer. Never on anything that matters to play |

### Looking out from indoors

Call this once from `build`, and again when moving to another room of the same building:

```ts
world.indoors({
  roof: { x: [-8, 8], z: [-15, 3], y: 5 },     // the building's footprint: nothing falls inside it
  above: 90,                                   // how far below this floor the real ground is, so fog lies down there
  view: -1.6,                                  // darkens everything outside, in stops
  city: [.012, .0085, .0058],                  // a city's glow on low cloud and in the fog
  spill: [{ at: [0, 2, -16], colour: [3.4, 2.5, 1.5] }],   // the room's light falling on rain and snow outside
  sun: { x: 0, y: 1.4, z: 0, r: 5 },           // lets real sunlight in through the windows: the room's middle and size. Leave it out and none comes in
});
```

From then on there's no sky light or fog in the room, and no sun unless you gave it `sun`, exposure stops following the sky, and the weather's sounds are muffled. **The room must light itself,** with materials marked `baked`. **Graphical games never write any of this:** the [Fine Voxel Engine](fine-voxel-engine.md) does it from the room's own windows.

**Windows:** `pane(world, options)` makes a sheet of glass that reads the day's weather by itself: drops that sit, gather and run in rain, frost creeping in from the edges in the cold, and a faint mirror of the room at night. You give it two small shader functions:

| Function | Returns |
|---|---|
| `vec4 outside(vec3 eye, vec3 dir, float blur)` | What stands out there, and how solid it is. 0 lets the engine's sky through |
| `vec3 inside(vec3 at, vec3 dir)` | What the glass reflects |

Two examples: `src/voxel/outlook.ts`, a plain town, and `src/games/crawford/scene/city.ts`, a skyline that sits in the engine's own air.

### Rules for scenes

- **Real units:** metres, +y up, −z ahead.
- **Believable colours:** fresh snow about 0.85, asphalt 0.08, nothing pure black or white.
- **Budget:** about 250 draw calls and 500,000 triangles in view, all in.
- **Never let `world.wind`, light or visibility decide a result.** They depend on when someone plays. Wind that affects play comes from the day file or a seeded roll.
- **Light what matters.** Someone will play at midnight in fog.

### Checking a scene

Add these to the address while developing. The real site ignores them: `?weather=snow&clock=21:30&quality=low`

- Noon, dusk and midnight; clear, heavy rain, fog and snow; `quality=low`
- Minimize and restore. Open and close five times and watch the memory
- `window.__world` is the live world in development

---

## The weather line

[daily-content.md](daily-content.md#the-weather) explains how to write one. The exact rules, from `forecast.ts`:

```
line   = spell, or a list of spells
spell  = [HH:MM] kind [amount=number …]
```

- **Times** are the player's clock and must go upwards. The first spell also covers everything before it.
- **Changes** take 40 minutes, starting at the time given.
- **Amounts** replace the preset's own. Below zero becomes zero, but there's **no upper limit**, so check large numbers by eye.
- **Any mistake makes the whole line invalid.** `parseWeather` returns null, `tests/days.test.ts` fails, and a running game falls back to the season.
- **No line:** `seasonalWeather(day)` rolls against odds for winter, spring, summer or autumn, seeded by the date.

### The amounts

`Conditions` in `conditions.ts` is what weather *is*. Everything else only reads these numbers.

| Group | Amounts |
|---|---|
| Clouds | `cover` 0–1 · `build` 0 flat, 0.5 heaped, 1 storm towers · `base` km up · `deep` km thick · `thick` 0–2, how solid · `wisps` 0–1, high ice cloud |
| Air | `haze` × clean air (1 is normal) · `fog` per km (4 hides things past about 1 km) · `fogTop` metres over which it thins · `dust` 0–1 · `heat` 0–1, shimmer |
| Falling | `rain`, `snow`, `hail`, `leaves`, each 0–1 |
| Ground | `wet`, `puddles`, `settled` (lying snow), `frost`, each 0–1 |
| Movement | `wind` m/s · `gusts` 0–1 · `lightning` strikes a minute |
| Rare sights | `aurora` 0–1, night only · `rainbow` 0–1, opposite a low sun |

### Adding a kind of weather

1. Add a row to `WEATHER` in `conditions.ts`. List only what differs from calm.
2. Add it to the seasons it suits in `forecast.ts`. **This changes what past and future dates without a line roll,** so avoid it after launch or accept the reshuffle.
3. Add it to the table in [daily-content.md](daily-content.md#the-weather).
4. Look at it at noon, dusk and night at `/weather.html`. The button appears by itself.
5. Run the tests. They check every kind automatically.

Adding a new *amount* also means adding it to `CALM`, then reading it in `World.read()`.

---

## How it works

### The files

| File | Job |
|---|---|
| `WorldView.tsx`, `world.css` | The React wrapper games use |
| `index.ts` | Exports for code that already loads three.js |
| `world.ts` | `World`: owns everything, works out each moment, draws each frame |
| `conditions.ts`, `forecast.ts` | Kinds of weather; the line, the seasons and the changeovers. No three.js |
| `passage.ts` | Time running fast, and a game's own clock. No three.js |
| `almanac.ts` | Sun, moon and stars for a clock time. No three.js |
| `sky.ts` | Air, clouds, stars, moon, aurora, and measuring the light they give |
| `surfaces.ts` | Patches materials: wet, puddles, snow, frost, water, sway |
| `falling.ts` | Rain, splashes, snow, hail, leaves, grit, motes and fireflies |
| `lightning.ts`, `ambience.ts` | Strikes; live-made sound, including thunder |
| `finish.ts` | Contact shadows, light shafts, bloom, rainbow, heat shimmer, film colour |
| `quality.ts` | The four levels, and the governor that picks between them |
| `glsl.ts`, `pass.ts` | Shared shader code; the full-screen drawing helper |
| `stars.data.ts` | 5,080 real stars, packed by `scripts/make-stars.mjs`. Don't edit by hand |
| `range/`, `/weather.html` | The test page |

### One frame

`World.step(dt)`:

1. Run the game's `onFrame` functions.
2. `adopt()`: patch any new materials.
3. `read()`: turn the clock and the weather into sun, moon, wind, exposure and lamps. All on the processor.
4. Sky: refresh what's stale, then draw a sixteenth of the cloud picture and reuse the rest.
5. Refresh shadows (every 1, 2 or 4 frames, by quality) and the shelter map (every 40).
6. Draw the scene, then the finishing passes.

### Time running fast

At normal speed none of this runs, and the picture is exactly what it was before it existed. `passage.ts` holds the sums, with no three.js in it.

- **Light never lags.** The sky's light is measured as a share of what the twilight curve says it should be, smoothed, then multiplied back at this very moment. So it can be calm without trailing behind the sun, and the exposure doesn't pump.
- **Clouds pour,** but slower than the clock: past a point, more speed only turns them to noise. The last picture of the sky is moved along with them before the new one is blended in, which is why they don't ghost.
- **Reflections** are redrawn all six ways in one frame, then tinted to keep up until the next.
- **Stars** become short trails. **Shadows** are redrawn at least every other frame, with softer edges.
- The quality governor holds still, so nothing changes sharpness halfway through a night.

### The light

- **One unit is noon sunlight,** about 100,000 lux. Lamps and glows are converted from candela and nits.
- **One directional light does everything:** the sun, the moon, or a lightning flash, whichever leads. So a flash throws real shadows for free.
- **The sky lights the scene.** A small cube of the sky (64 pixels a side) is redrawn one face per frame, about every 2.5 seconds. It gives the reflections and the ambient light, and measures how much sun gets through.
- **Exposure follows that measurement,** as a camera would, but lets night stay darker than day. Moonlight is boosted, and moonless nights keep a faint glow. Lamps near the camera count too, and in thick fog so does the glowing air round them, or a foggy street at night would burn out white.
- **White balance** corrects grey days more than colourful ones, and is capped. If a scene needs more than the cap, the light itself is wrong: fix that instead.

- **Shadows of things that never move can be kept.** Anything with `userData.still = true` is drawn into the sun's shadow once, and each frame adds only the rest (`still.ts`). Off until something asks. Places loaded with `split` do it by themselves.

### The sky

- **Air:** scattering tables after Hillaire (2020), driven by `haze` and `dust`.
- **Clouds:** real volumes, drawn from a 3D noise texture made at load.
- **Sun, moon and stars:** real positions for 44° north at the player's clock time. Summer time is taken off, so noon looks like noon.
- **Aurora:** three folded curtains, worked out exactly where they cross each line of sight. It hangs ahead of `facing`, not always north.

### The ground

- **Shelter:** a picture of the scene from above tells rain and snow what's under a roof.
- **Puddles** gather on flat, open ground, but not on grass or earth in an outdoor place. **Snow** lies on whatever faces up.
- **A wet street mirrors the buildings, not just the sky.** Each wet spot walks along its reflection over the shelter map, the picture of every roof from above, and goes dark where a building is in the way. Without that, puddles looked like leftover snow.
- **Falling things** are worked out by the graphics chip from time alone, so there's no list of raindrops to update.

### Lightning and sound

- At most three soft pulses a strike. With reduced motion: one slow swell and no bolt. **Keep it that way;** it's there for people with photosensitive epilepsy.
- Thunder arrives late by distance, at the speed of sound.
- All sound is made live, with no audio files. Browsers keep it silent until the first click.

### Seeds and fairness

The day seeds the clouds' starting point, wind direction, lightning and the aurora's shape. But they then move with time since the game opened, so two players won't see identical clouds at the same moment. That's fine for scenery and wrong for scoring.

---

## Speed

| Level | Most pixels drawn | Shadow map | Particles | Extras |
|---|---|---|---|---|
| `low` | 420,000 | 1024 | 45% | No contact shadows |
| `standard` | 850,000 | 2048 | 75% | Contact shadows |
| `rich` | 1,000,000 | 2048 | 100% | Also nearby reflections and light shafts |
| `high` | 2,300,000 | 2048 | 100% | The same, with the finest clouds |

- **Starting level** is guessed from the graphics chip's name. Built-in graphics start at `standard`.
- **The governor** steps down when frames stay slower than about 50 a second: fewer pixels first, then a level. It steps up only when the browser can report graphics time and there's plenty spare.
- **If drawing less doesn't help,** something else is setting the pace (a battery saver, a 30 Hz screen), so it puts the picture back.
- **Several very slow frames in a row count.** One long gap doesn't; that's just the tab having been away.

Measured by the owner on their own computer: 60 frames a second in every view. Which computer isn't recorded.

## The test page

- **`/weather.html`** (with `npm run dev`): any weather, time, date and quality, with a frame-rate meter.
- **`npm run weather`** packs it into `dist-weather/index.html`, one file that opens on any computer. It isn't part of the site.
- **Stills for screenshots:** `?still=1` with `w` weather, `t` HH:MM, `d` date, `v` view, `f` facing, `q` quality, `seed`, `bare=1` (sky only). Wait for `window.ready`, call `world.settle(18)`, then read `world.canvas.toDataURL()`.

## Testing a change

`tests/world.test.ts` covers the line, the seasons, the almanac and the governor. **Nothing automatic checks the picture.** After touching anything visual, look at:

- a clear noon, a clear sunset and a moonless night
- **snow or rain within half an hour of sunset,** where colour goes wrong first
- fog with a lamp lit, and `frost` at night
- both `low` and `high`

Our test browser draws in software at a few frames a second. It proves things work; it says nothing about speed.

## Traps

- **Upgrading three.js can break the materials.** `surfaces.ts` swaps pieces of its built-in shaders by name. If a piece is renamed, the swap silently does nothing; only the light loop prints a warning. Keep to 0.188, or recheck every weather after moving.
- **Colour bugs hide behind white balance.** Cloudy sunsets once came out as grey clay under a blue filter because solid cloud was lit pure red. Look at the measured light (`world.sky.sh` in the console) before adjusting colour.
- **A copied canvas is blank** unless it draws first. `World` replaces `canvas.toDataURL` so minimizing works. Keep that.
- **A new object that ignores rain or fog** is probably using the wrong material type.

## Limits and what's untested

- **A fast night has only been drawn without a graphics card,** at 12 to 30 frames a second of its own time: how smooth it is on a real one, and what it costs, aren't measured.
- Hail and blown leaves aren't drawn past a window.
- Puddles don't reflect a lightning flash; the sky reflection updates too slowly.
- Only the four nearest lamps make fog glow. Lamps reach 45 m.
- Shadows and shelter exist only inside the `focus` area.
- Rain shelter comes from straight above, so sideways rain is only approximated.
- **Not tested:** a computer known to have built-in graphics, Safari, Firefox, Windows (where the first load may be slower), and the sounds by ear.

## Credits

Star positions: Yale Bright Star Catalogue (public domain), via [brettonw/YaleBrightStarCatalog](https://github.com/brettonw/YaleBrightStarCatalog) (MIT). Engine: [three.js](https://threejs.org) (MIT). Everything else is made in code.
