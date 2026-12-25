# Flyby: the machines

What was built for "3. Machines" in [flyby-agreement.md](flyby-agreement.md), and what to know before changing it. It's all built. How each part works is in the comment at the top of its file; the car is in [fine-voxel-engine.md](fine-voxel-engine.md).

| File | What it is |
|---|---|
| `src/games/flyby/scene/planes.ts` | `Airfield` and `Towed`: tonight's 45 aeroplanes, the path a banner flies, the swarm, the one that turns back |
| `src/games/flyby/scene/trails.ts` | Smoke and contrails |
| `src/games/flyby/scene/banner.ts`, `lettering.ts`, `machines.json` | The cloth, our own letters, the seven pens and seventeen designs |
| `src/games/flyby/scene/livery.ts` | Paint for 45 aeroplanes, with made-up numbers |
| `src/voxel/auto.ts`, `tools/flyby/autos.py` | The car somebody arrives in, five kinds |
| `tools/flyby/planes.py`, `curves.py` | Nine kinds of aeroplane, each with a plain far-off copy |
| `machines.html`, `src/games/flyby/scene/machines.ts` | The test page, development only |

## How to call it

```ts
const air = new Airfield(world, { base: `${import.meta.env.BASE_URL}flyby/`, seed: `flyby:${day}`, calm }); await air.ready;
air.tick(time, dt);                              // every frame
await air.swarm(reel, 14);                       // the last has gone over; specks and smoke carry on by themselves
await air.turnBack(reel, 12);                    // banner 0's own aeroplane. Ends out of sight on the right, where tow(0) comes from
const t = air.tow(0, { lines: ['THE LAST FERRY LEAVES', 'AT ▒▒▒▒ PAST MIDNIGHT'] }, eye);
t.tick(time, dt); if (t.gone) t.dispose();       // it leaves by itself at age 16.6, or call t.leave()
```

Extras the agreement doesn't name: `air.gaze` (where to look in the swarm and the turn back), `air.loud` and `air.pan` (engines overhead, for sound), `air.settle()` (empties the sky), and `gaze`, `craft`, `long` on a towed banner. **Point the camera at `t.gaze`, not `t.middle`:** a long message is about 50° wide, and only `gaze` has all of it in view from second 1 to 16.

## Decisions

- **Banner path:** a bend of 130 m radius, nearest 92 m away, middle 24 m up, at 13 m/s, coming in over the right-hand shore. Letters are 3.55 to 4.1 m; long messages are narrowed, never shrunk. Text is at most 87 m long.
- **Swarm:** one alone, then the crowd, then stragglers, all over by about four fifths of the time. Paths come from the time alone (`flights`), so skipping can't leave anything half way. They're checked against the ground, not each other: two may pass through one another.
- **Smoke** hangs for 60 to 75 seconds and contrails for 110. A clock that's wound on (`world.rush`) clears them.
- **Lamps on the cloth** make up what light is missing. In fog they're held back from fading, or no ink would survive.

## Traps

- **A graphics card promises only 16 numbers-per-corner slots.** Blocks drawn many at a time use 15, so the hinge number rides in `info.w`, and the three controls in `iPaint.yz` and `iState.w`.
- `planes.ts` changes the kit's block shader by replacing lines of its text. If `material.ts` changes, it throws and says which line it can't find.
- The banner and trails have shaders of their own, so shadows from mountains (`world.terrain`) don't fall on them.
- A trail's corners must sit closer together than the ripples in `stray`, or old trails break into teeth.
- `npx tsc -b` rewrites `tsconfig.tsbuildinfo`, which is tracked: `git checkout -- tsconfig.tsbuildinfo` before committing.

## Looking at it, and baking

```bash
npx vite --port 5183 --strictPort
# /machines.html?show=swarm&for=14&hour=16:20&day=2026-10-03      show: banner, planes, swarm, back, car, road
#   also: weather=fog  quality=low  calm  plain (no panel)  still (scripts step it with stage.run(seconds))
#   banners: n=3  text=FIRST LINE|SECOND LINE  design=float  torn  art  art=outline  shape=1.5
source ~/voxel/bin/activate; python tools/flyby/planes.py final; python tools/flyby/autos.py final
```

Pictures are in `docs/flyby-pictures/machines/`.
