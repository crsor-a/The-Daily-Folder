# Handoff: Flyby, people and tackle

For whoever carries this on. The job is section 2 of `docs/flyby-agreement.md` ("People and tackle"), on branch `flyby/people`, started from `b7c14b9`. Delete this file and `docs/flyby-pictures/people/before/` when the job is finished.

**In one line:** the first draft of your own arms, the rod, the line and the float is written and compiles, but **none of it has ever been drawn on a screen**. Everything else in the brief is still to do.

## What has been checked

- `npx tsc -b` passes. `tests/people.test.ts` and `tests/arm.test.ts` pass. The rest of the tests, the build and `npm run visual` were not run.
- The two new sculptures build without errors, run outside a browser: arms for three people (1.4 to 4.4 seconds, 85,000 to 191,000 blocks, 61,000 to 152,000 triangles near and 17,000 to 39,000 far) and one handle of each of the four rods (about half a second, 26,000 to 35,000 blocks). That says they have a shape, not that the shape looks right.
- Nothing in `Rod` or `FirstPerson` has been run, not even once. Expect mistakes. I found one just before stopping: a cut the wrong way round had removed both sleeves.

## What's written

| File | What it is | State |
|---|---|---|
| `src/people/grip.ts` | Your own two arms as a sculpture: right hand closed round a handle, left hand pinching the crank's knob, forearms and upper arms in the person's outermost sleeve, with cuffs, an under-cuff, gloves without fingertips, a watch | Builds. Never seen |
| `src/people/tackle.ts` | `rodLook(seed, kind?)`, and the carved part of a rod: handle, reel, and the first 0.5 m | Builds. Never seen |
| `src/people/carved.ts` | `Carved` (a block sculpture that isn't a person, with bones), `Supple` (a smooth mesh redrawn every frame), `Lit`, `smoothUniforms`, `dot` (how wide one dot of the picture is a metre away) | Never run |
| `src/people/rod.ts` | `Rod`: bending, whip, line, float, `cast`, `bite`, `land` | Never run |
| `src/people/firstperson.ts` | `FirstPerson`: where the arms go, late following, breathing, casting, `start(strength)`. No knees yet | Never run |
| `src/people/makers.ts`, and additions to `worker.ts` and `studio.ts` | `carve({ what: 'arms' \| 'tackle' \| 'fish', with })`, a new kind of job for the workers. Ordinary people and the judge's arm take the same path as before | Compiles |
| `src/people/angler.ts` | Lets a `Person` in the scene hold a rod | **Placeholder**: returns no position, so the rod stays hidden |
| `src/people/fish.ts` | Only the interface `Rod` expects of a fish | **Placeholder** |
| `src/people/fishes.ts` | The fish sculptor | **Placeholder**: throws |

Nothing is exported from `src/people/index.ts` yet.

## How to call it

```ts
const you = new FirstPerson(world, place, look);   // look: a Person from style() or party()
you.sit(0.62, 0.62, 0.1, 180);                     // the point sat on, and the way faced in degrees: 180 looks to −z
const rod = new Rod(world, place, rodLook(`flyby:${day}:mine`));
rod.hold(you);  await Promise.all([you.ready, rod.ready]);
await rod.cast(reel, FLOAT.right, water);  rod.bite(true);  await rod.land(reel, fish, 'hand');  rod.free();
you.tick(t, dt);  rod.tick(t, dt);                 // every frame, in this order, after the camera has moved
you.start(1);  you.show(false);  rod.dispose();  you.dispose();
```

Beyond the agreement there are also `rod.nibble(much)`, `rod.windIn(reel, left)`, `rod.wind(reel, turns)`, `rod.free()`, `rod.pull`, `rod.turn`, `you.sit` and `you.show`. The game must call `openStudio()` itself, as for people.

## What's left, in the brief's order

1. **FirstPerson with the rod.** Make the test page, look, and fix the grip and the framing until it's right at 1280 × 700, by morning light and by lantern. Then your own knees: the plan is the person's full sculpture without head, arms or chest, posed by `Puppet` in the new `'ledge'` gait.
2. **Two people on the dock from 4 to 12 m:** the `'ledge'` gait; `cast`, `reel in`, `look up`, `glance`, `lift the catch`, `stow`; `angler.ts`; `Fish` (at least eight kinds that flap and shine).
3. **The same two from 40 m up:** things to carry (`rods`, `tackle box`, `cool box`, `lantern` lit when it's dark, `bucket`).
4. **Variety:** the `lake` set (at least 25 looks and 40 new words), `cold` through `party`, `style` and `cast`.
5. `getOut` and `getIn`, tested on a box with a 1.45 m roof and a seat 0.55 m up.
6. Exports, tests, the count of draws (under 60 for two people, rods, lines, a fish and the lantern), the write-up in `docs/character-engine.md`, up to four JPEGs under 200 KB in `docs/flyby-pictures/people/`, and the lineup compared with before.

## Decisions made

- **The hands are sculpted holding on**, like the judge's arm, not posed. The right hand's origin is the middle of the grip: rod to −z, reel to −y. The left hand's origin is the middle of the crank's knob, and it follows the knob round.
- **One grip for every rod.** Handles are 12.8 mm thick at the hand, with a gap between the middle and ring fingers for the reel's stem. Fly and cane rods carry a drum reel behind the hand; spinning and telescopic ones a spinning reel under it.
- **The first half metre of a rod is blocks and doesn't bend.** The rest is smooth, redrawn each frame, and never drawn thinner than about one dot of the picture.
- **The arms are lifted into view while you look ahead, and sink to where hands really are as you look down.** The numbers are `POSE` in `firstperson.ts`. They were worked out on paper for a 46° view and are the first thing to tune.
- **The end of the float glows at night.** It's one extra draw, so count it.
- **Planned, not built:** rods over the shoulder swap to fatter versions with distance, because a real one is far thinner than a dot from 40 m; the `'ledge'` gait gets its own branch in `Puppet`, hips at `at.y`, no planted feet, and the soft shadow in `walkers.ts` hidden or moved, since it's drawn at `at.y + 0.024`.

## Traps

- **New gestures, doings and things go at the end of their lists** in `directions.ts`. `acting.ts` uses `GESTURES.indexOf(what)` to pick chances, so putting one in the middle changes how Crawford's and Gavel's people move.
- `tests/wardrobe.test.ts` runs over every set, so `lake` is tested as soon as it exists. Among other things: no violet, purple or lilac, no more than 40 paints on a person, 300 strangers all different, and every worn thing and hat reachable by a word. The three Crawford digests in it must not move.
- In `sdf.ts` a cut removes wherever its formula is **below** zero.
- A `Supple` must draw the same shapes in the same order every frame.
- `skin.ts` finds its place by the comments `// end of the block` and `{ vec4 at = uAt`. Don't move them.
- A pretend outdoor place has to set `U.uLampK.value = world.perLux` and `uGlowK` itself; the real one does that in `Place.tick`.
- `World.glow` has no way to take a material off its list again, so a disposed rod's glowing tip stays on it.
- Playwright is installed globally, not in the project: `require(execSync('npm root -g').toString().trim() + '/playwright')`.

## How to look at it

There is no page for the rod or the arms yet. The plan was a `lake.html` beside `people.html` (development only) with a deck at y = 0.62, water at y = 0, a pretend open place and a box for a car. `src/world/range/range.tsx` (`still`) shows how to make a world for pictures, `src/people/rehearse.ts` how to make a pretend place, and `Laid` in `held.ts` how to light something loose.

For the lineup: `npx vite --port 5182 --strictPort`, then `/people.html?<below>&shot`, and wait for `window.__ready`.

## Before-pictures

Taken at `b7c14b9`, 1100 × 640, in `docs/flyby-pictures/people/before/`. They were saved for comparing and haven't been looked at closely. They are JPEGs, so compare by eye, or take exact ones again from that commit.

| Picture | Page options |
|---|---|
| `crawford.jpg` | `day=default` |
| `court.jpg` | `seed=lilac&set=court` |
| `custody.jpg` | `seed=lilac&set=custody&n=6` |
| `strip.jpg` | `w=man, 45, navy suit\|woman, 30, red dress&act=shrug&strip=6&yaw=30` |
| `sit.jpg` | `seed=sit&set=court&gait=sit&yaw=35&n=5` |
