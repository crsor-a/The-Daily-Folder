# Flyby: handing over the machines

For whoever carries on "3. Machines" in [flyby-agreement.md](flyby-agreement.md). Branch `flyby/machines`, started from `b7c14b9`. Not pushed, no pull request.

**In one line:** the banner works and reads well in every weather tried, towed by one of nine new planes. The car, the swarm, the plane that turns back, the smoke, every unit test and the write-up are still to do.

## What's done

| File | What it is |
|---|---|
| `src/games/flyby/scene/lettering.ts` | Our own capital letters, drawn as strokes with seven pens. Capitals, digits, punctuation and accents. Pure, no three.js |
| `src/games/flyby/scene/machines.json` | The seven pens and seventeen banner designs. **Not** a materials file: only shared materials are used so far |
| `src/games/flyby/scene/banner.ts` | Works out a banner's size, paints it, and draws the cloth: ripples, tears, tails, bunting, ropes, lamps, its glow in fog |
| `src/games/flyby/scene/livery.ts` | Paint for 45 planes: twelve schemes, eighteen sets of colours, made-up numbers |
| `src/games/flyby/scene/planes.ts` | `Airfield` and `Towed`: tonight's fleet, the path a banner flies, drawing planes, propellers and lamps |
| `tools/flyby/planes.py`, `curves.py` | Nine kinds: biplane, bush, floats, duster, twin, racer, ultra, boat, tri. Each has a close model with hinged ailerons, elevators and rudder, and a plain far-off copy |
| `public/flyby/planes.*` | **A draft bake** (296 + 131 kB). `tests/voxel.test.ts` refuses drafts, so it fails until the final bake is run |
| `machines.html`, `src/games/flyby/scene/machines.ts` | The test page, development only |

`lettering.ts`, `livery.ts`, `curves.py` and `machines.ts` aren't named in the agreement's list. They're new files of ours, and touch nobody else's.

## How to call it

```ts
const air = new Airfield(world, { base: `${import.meta.env.BASE_URL}flyby/`, seed: `flyby:${day}`, calm }); await air.ready;
const t = air.tow(3, { lines: ['THE LAST FERRY LEAVES', 'AT ▒▒▒▒ PAST MIDNIGHT'] }, eye);   // it adds itself to the world
air.tick(time, dt); t.tick(time, dt);          // both, every frame
t.leave(); if (t.gone) t.dispose();            // it leaves by itself at age 16.6
```

The interface is the agreement's, with a few extras on `Towed`: `gaze` (a gentle place to look: the plane as it arrives, then the middle of the cloth), `craft` (where the plane is and its `power`, for sound), `banner`, `long`. Any row of `▒` is one hole, always the same width. `torn: true` also batters the hems and tail. Art is painted on pale cloth on a canvas 700 high, with dark ink already loaded.

## Half done

- **`swarm` and `turnBack` do nothing and finish at once.** `trails.ts` is an empty stand-in.
- **The timing is worked out on paper only.** The message should be in view from age 1 to 16, but nothing has tested it. The longest message is about 50° wide and has to come into view within one second, so the camera must swing about 35 to 45° in that second. `gaze` does that. The game's own camera must too.
- **The planes themselves have barely been looked at.** Only the tail of one was seen, at the edge of a picture. `?show=planes` puts nine in a row and has never been opened. Paint, hinges, propellers and lamps are unchecked.
- **The last change to fog** (`hold` .82 to .93, and a softer, wider glow) was made after the weather pictures and hasn't been seen.

## What's left, in the brief's order

1. **Finish the banner.**
   - Pale cloth is too bright at noon, so the folds hardly show. The .86 that darkens the cloth in the shader doesn't reach streamers, pennants and bunting.
   - Look at it moving, for shimmer in the letters and bulbs. Only stills have been seen.
   - Look at snow falling in front of it: the blizzard pictures show none, perhaps because only three frames were drawn.
   - Look at `calm`, at the back of the cloth, and at it leaving.
   - Write `tests/flyby-machines.test.ts`: contrast for every design, edging never reaching the letters, whole message in view from age 1 to 16 at 1000 × 565 for every length, fifteen different designs a night.
2. **The car:** `tools/flyby/autos.py` and `src/voxel/auto.ts`, not started. Plan: five kinds in one file. Doors, boot, wheels and steering wheel hinge the way the planes' ailerons do, so a car is about three draws. One spotlight that is always there, at 0 when off, so switching it on doesn't rebuild every shader. Start from `tools/gavel/cars.py`.
3. **The rest of the planes:** look at all nine close to and improve them, then run the final bake.
4. **The swarm:** 45 planes are ready in `air.craft(n)`; set `shown`, `at`, `turn`, `power`. Plan: they come from behind, low overhead, and climb away over the mountains at 90 to 150 m/s. The eight nearest get the close model. Budget: 40 draws, 120,000 triangles.
5. **Trails:** plan: ribbons read from a small texture of positions and birth times, plus soft puffs, in two draws. They drift on `world.wind` and hang for a minute after the planes have gone.
6. **`turnBack`,** using the plane of banner 0.
7. **Checks:** budgets, `world.rush`, `calm`, `dispose`, then `npx tsc -b` and `npx vitest run`.
8. **Write-up** of `auto.ts` in [fine-voxel-engine.md](fine-voxel-engine.md). Two of the four pictures allowed are used. This file can go once it's all done.

## Decisions

- **Path:** a bend of 130 m radius, nearest 92 m away, middle 24 m up, at 13 m/s. A wider bend makes the far letters small; a tight circle round the dock makes the camera swing more. It comes in over the right-hand shore, a little behind you.
- **Size:** letters 3.55 m, up to 4.1 m for short messages. Long messages are narrowed, never shrunk. Text is at most 87 m long.
- **Contrast,** worked out once by hand: the weakest are float 5.3, tangerine 6.7 and circus 6.9 to 1. The rest are 7.3 or more. I'd test for at least 5.
- **Lamps:** the cloth works out in its shader how dark it is and makes up what's missing. In fog it's held back from fading, or no ink would survive.
- **Paint** is one sheet for all 45 planes with three views each, read one dot per block.

## Traps

- **A graphics card promises only 16 numbers-per-corner slots.** Blocks drawn many at a time use 15. So the hinge number rides in `info.w`, and the three controls in `iPaint.yz` and `iState.w`. Watch for this in `auto.ts`.
- `planes.ts` changes the kit's block shader by replacing lines of its text. If `material.ts` changes, it throws and says which line it can't find.
- `tests/voxel.test.ts` reads a game's own materials only from `materials.json`. If the machines need their own, the lead must merge them in or change the test.
- The banner has its own shader, so shadows from mountains (`world.terrain`) won't fall on it.
- `npx tsc -b` rewrites `tsconfig.tsbuildinfo`, which is tracked. Put it back before committing: `git checkout -- tsconfig.tsbuildinfo`.

## Looking at it, and baking

```bash
npx vite --port 5183 --strictPort
# /machines.html?show=banner&n=3&text=FIRST LINE|SECOND LINE&weather=fog&hour=23:00&quality=low
#   also: design=float  torn  art  art=outline  shape=1.5  calm  day=2026-06-20  plain (no panel)  still (scripts step it)
# /machines.html?show=planes&from=9&yaw=0.7
source ~/voxel/bin/activate; python tools/flyby/planes.py check      # seconds
python tools/flyby/planes.py draft                                   # 15 seconds
python tools/flyby/planes.py final                                   # not run yet; needed before the tests pass
```

For a picture by script: open the page with `plain&still`, wait for `window.ready`, run `stage.to(6)` (a banner at age 6), then save `stage.world.canvas.toDataURL()`. `stage.fly(n, job, design)` changes the banner without loading again, which saves about 13 seconds. `stage.look(x, y, z, tx, ty, tz, fov)` points the camera.

Pictures so far, in `docs/flyby-pictures/machines/`: `banners-weather.jpg` (nine weathers and hours, before the last fog change) and `banners-close.jpg` (two lines, torn, a flag, art with text, all at noon).

## Checked, and not

`npx tsc -b` passes. `npx vitest run` and `npm run build` haven't been run on this branch. One towed banner cost 24 draws for the whole test page and 1,336 triangles for the cloth; the plane's share hasn't been measured against the budget of 12 draws.
