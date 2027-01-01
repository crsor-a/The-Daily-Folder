# Flyby: the agreement

What every builder of [Flyby](flyby-plan.md) works to, so parts made apart fit together. **If a name, size or mark here doesn't work, don't quietly change it: say so in your handover.** Anything not mentioned is yours to decide.

> **Built 2026-12-25.** This page is kept as it was handed to the four builders, because it's the pattern for the next game. **The sizes and marks are still right.** The code sketches are what was asked for; more was added while building, so use these instead:
>
> | For | Read |
> |---|---|
> | The lake, its ice and mist, sliding snow, mountain shadows | [Lakes and mountains](environment-engine.md#lakes-and-mountains) |
> | People on the dock, your own hands, rods, fish | [The Character Engine](character-engine.md) |
> | The car, the land and the forest | [The Fine Voxel Engine](fine-voxel-engine.md) |
> | Planes and banners | The top of `src/games/flyby/scene/planes.ts` |
> | The trivia | [Writing a day of Flyby](writing-a-flyby.md) |
>
> The difference that matters most: point a camera at a towed banner's `gaze`, not at its `middle` as written below.

## For every builder

**Read first:** `CLAUDE.md`, [flyby-plan.md](flyby-plan.md), [graphical-style.md](graphical-style.md), and the reference for the engine you work in. Then look at the real thing in a browser ([how](testing-graphical-games.md)).

**The bar.** The owner: *"The physics, graphics, scale, and sheer ambition and technical components of Flyby should astonish me. It should be mesmerizing."* Working isn't finished. Take pictures, list what's weakest, fix it, and look again, at least three rounds. Would it pass for a game made this year?

**Rules**
- Work only in the files you own (below). Need something elsewhere? Say so in your handover; don't edit it.
- **Crawford and Gavel must keep looking and working exactly as they do.** Anything new in a shared engine is off until asked for.
- Your own local branch. Commit often. **Don't push.** The lead joins the branches.
- Never put a model name in code, docs or commits. No pull requests.
- `npx tsc -b` and `npx vitest run` pass before handing over.
- Don't edit `docs/sessions.md`, `docs/decisions.md`, `docs/roadmap.md`, or this file. Do write up what you added to an engine in that engine's own reference, in the same plain style.
- Nothing copied: no real brands, liveries, logos or models. Assets are made in code, or are CC0/MIT/public domain and credited.
- Random things are seeded by the day (`seeded('flyby:<day>:…')` from `games/tickets`), so everybody gets the same.
- Free everything you make in `dispose()`.

**Sharing one computer.** Everybody works on the same four cores.
- Run every browser session, bake, build and full test run through the queue: `$FLYBY_HEAVY <command>` (the lead tells you the path). It lets two heavy jobs run at once and makes the rest wait.
- Your dev server gets its own port (below). Stop it when you finish.
- Keep each check to about a minute. Load pages at `quality=low` in a small window, and switch to `high` only for the picture you want to look at.

**Handing over.** Commit, then report: what's done, what you looked at with your own eyes, what isn't right, and exactly how the lead should call it. Save your best pictures in `docs/flyby-pictures/<your part>/` as JPEG, at most four, under 200 KB each.

---

## The place

Metres, y up, **the lake's surface is y = 0**. −z is ahead of you, out over the water. `facing` is **345**, so −z points just west of north: the sun is always behind or beside you, and the banners are lit from the front all day.

`src/games/flyby/scene/layout.ts` holds all of this as code. Use it instead of copying numbers.

| Thing | Where |
|---|---|
| **The dock** | Deck top y 0.62, 2.2 wide (x −1.1 to 1.1), from the shore at z 15 to z 3, then a platform 4.4 wide (x −2.2 to 2.2) from z 3 to its end at z 0 |
| **Sitting on the edge** | `sit.left` (−0.62, 0.62, 0.10) and `sit.right` (0.62, 0.62, 0.10), facing −z, legs hanging over the end. Your eye when sitting: 0.80 above the deck |
| **Where the float lands** | About (±0.9, 0, −9.5) |
| **The trail** | From the dock at (0, 0.62, 15), winding up to the car park at (27, 6.4, 85), about 85 m |
| **The car park** | Level at y 6.5, x 17 to 51, z 86 to 110. The car stops at (28, 92) facing −z |
| **The road** | Leaves the car park at (51, 102) and winds away through the forest to about (40, 950), climbing gently |
| **Planes with banners** | Cross from +x to −x at z about −92, the banner's middle at y about 24, on a shallow curve so they stay about 90 m from the dock |

**The clock** (`world.at(0, hour)`): Easy about 8:30, Medium about 15:30, Hard 23:40. The lead's code shifts them a little with the season so there's always a sun for the first two.

---

## Who makes what

### 1. Weather and water

**Owns** `src/world/` and `docs/environment-engine.md`. Port 5181. Test on `/weather.html`, which is already a lake with a jetty and mountains.

- **`Lake`** (`src/world/lake.ts`): the best water you can make. Takes a map of how deep the water is, so it knows its own shore.

```ts
export interface LakeOptions {
  level?: number;                       // height of the surface: 0
  at: [x: number, z: number, half: number];   // the square of ground the map covers
  depth: THREE.Texture;                 // R: metres of water, positive under the lake, negative on land. Linear filtering
  far?: number;                         // how far out the water reaches
  /** Called just before (true) and after (false) the reflection is drawn, so the game can leave small things out of it. */
  mirror?: (on: boolean) => void;
}
export class Lake {
  readonly mesh: THREE.Mesh;
  constructor(world: World, o: LakeOptions);
  tick(t: number, dt: number): void;
  height(x: number, z: number): number;          // the surface there, with waves: floats and the dock's posts use it
  ring(x: number, z: number, strength?: number): void;   // a ripple spreading out: a float landing, a fish
  iceAt(x: number, z: number): number;           // 0 open water, 1 ice you could stand on
  hole: { x: number; z: number; r: number } | null;      // a drilled hole that stays open in the ice
  dispose(): void;
}
```
  Mountains and sky reflected properly (a true mirror, broken up by waves, cheap on a slow computer), colour by depth, a clear shallow edge where you see the bottom, small waves lapping the shore, cat's paws of wind crossing it, sun glitter, moon path, rain rings. Ice grows **from the shore outwards**, with cracks, trapped bubbles and snow lying on it.
- **Ground that remembers.** `remembers: true` on `WorldView`/`createWorld`. Snow builds up while it snows and melts in warmth, sun and rain; ice thickens in the cold; puddles fill and dry. It must be worked out from the weather line and the clock alone, so opening the game at midnight gives the same ground as having played since morning. Off by default.
- **Cloud round the peaks.** `world.peaks = true`: anything standing higher than the cloud base disappears into the cloud, with ragged, drifting edges, and low cloud clings to the slopes after rain. Off by default.
- **Snow sliding off a mountain.** `new Slide(world, path)` (`src/world/slide.ts`), path being points down a gully; `run(seconds?)` sends a powder avalanche down it with its cloud and a late, far-off rumble. It must look right from 1 to 6 km away.
- **Mist rising off the lake** on cold mornings.
- **Mountains that throw shadows.** `world.terrain({ height: THREE.Texture, at: [x, z, half], top: number })`: a picture of how high the ground is, in metres (R, linear filtering, up to 12 km across). The shadow of a peak then crosses the valley as the sun moves, soft at the edge, over everything: land, trees, water, people, planes at their own height. It must keep up when hours pass in seconds. Where it's set, it replaces the `far` ridge line and the single gate.
- The material hint `land` (`surfaces.ts`) is there for the landscape, which is the lead's (`src/voxel/land.ts`). Everything you add must work on it too, whole blocks at a time.

### 2. People and tackle

**Owns** `src/people/`, `src/voxel/walkers.ts`, `docs/character-engine.md`. Port 5182. Test on `/people.html`.

- **A named set, `lake`:** people going fishing in the mountains. Waxed jackets, waders, fishing vests with pockets, checked shirts, fleeces, knitted jumpers, puffers, rain shells, overalls; bucket hats, caps, beanies, wide brims with flies stuck in the band; wellingtons and boots. At least 25 looks and 40 new words, none branded. It takes the season as a hint: `party(people, { set: 'lake', cold: 0 to 1 })`.
- **Sitting on an edge:** a gait `'ledge'`, where `at` is the point they sit on and their legs hang below it, swinging a little.
- **Things to carry:** `'rods'` (two, over the shoulder), `'tackle box'`, `'cool box'`, `'lantern'` (lit when it's dark), `'bucket'`. Different every day where it makes sense.
- **Doing:** `cast`, `reel in`, `look up` (a hand shading the eyes), `glance` (at somebody beside them, astonished), `lift the catch`, `stow` (put something in a box beside them), and getting in and out of a car: `getOut(reel, person, seat, beside)` and `getIn(…)`, where both are `[x, y, z, yaw in degrees]`.
- **Rods** (`src/people/rod.ts`): fly, spinning, cane, telescopic, in many colours, with a reel, a line and a float. The rod bends, the line is a real curve with weight, and the float bobs on the water it's given.

```ts
export interface Water { height(x: number, z: number): number; ring(x: number, z: number, strength?: number): void }
export class Rod {
  readonly tip: THREE.Vector3; readonly float: THREE.Vector3;
  constructor(world: World, place: Place, look: RodLook);        // rodLook(seed) makes one
  hold(by: Person<any> | FirstPerson | null): void;
  cast(reel: Reel, to: [number, number, number], water: Water): Promise<void>;
  bite(on: boolean): void;                                       // the line goes tight and the tip dips and jerks
  land(reel: Reel, fish: Fish, to: 'hand'): Promise<void>;       // reels a fish in, up out of the water
  tick(t: number, dt: number): void; dispose(): void;
}
```
- **Fish** (`src/people/fish.ts`): at least eight kinds of lake fish, seeded, that flap and shine. `new Fish(world, place, fishLook(seed))`.
- **Your own arms** (`src/people/firstperson.ts`): `new FirstPerson(world, place, look: Person)`, both forearms in **that person's own sleeves and skin**, holding the rod, seen from their eyes; your own knees at the bottom of the picture when looking down. It sways, breathes, follows the head a little late, casts, and flinches (`start(strength)`).

### 3. Machines

**Owns** `tools/flyby/autos.py`, `tools/flyby/planes.py`, `src/voxel/auto.ts`, `src/games/flyby/scene/planes.ts`, `banner.ts`, `trails.ts`, `machines.json` (their materials). Port 5183. Test on a page of your own, `machines.html` (development only).

- **Cars** (`src/voxel/auto.ts`), made with the Fine Voxel Engine as `public/flyby/autos.*`. Start from the shapes and paint of `tools/gavel/cars.py`, but **don't change it or `traffic.ts`.** At least five that suit a mountain road (a pickup, an old estate, a boxy four-wheel drive, a camper van, a small hatchback), many paints, roof racks and rod tubes. Real doors on hinges with thickness, clear glass, seats, a dashboard, a steering wheel, a boot that opens.

```ts
export interface AutoLook { kind: string; paint: string; extras: string[] }
export function autoLook(seed: string): AutoLook;
export class Auto {
  readonly ready: Promise<void>; readonly group: THREE.Group; readonly at: THREE.Vector3; yaw: number; speed: number;
  constructor(world: World, place: Place, o: { base: string; look: AutoLook; ground: (x: number, z: number) => number });
  put(x: number, z: number, yaw: number): void;
  /** Drives a line of points: front wheels steer, back wheels follow, it slows for bends, leans, dips when braking. */
  drive(reel: Reel, points: [number, number][], o?: { speed?: number; from?: number; stop?: boolean }): Promise<void>;
  door(reel: Reel, which: 'driver' | 'passenger' | 'boot', open: boolean): Promise<void>;
  seat(which: 'driver' | 'passenger'): [number, number, number, number];     // in the world: where somebody sits, and yaw in degrees
  beside(which: 'driver' | 'passenger' | 'boot'): [number, number, number, number];
  lamps: number | 'auto';                                                   // headlights really light the road and the trees
  tick(t: number, dt: number): void; dispose(): void;
}
```
- **Planes** (`planes.ts`): at least seven kinds that never look alike: a biplane, a high-wing bush plane, a floatplane, a crop duster, a twin, a racer, an ultralight. Spinning propellers, moving control surfaces, stripes, checks, sunbursts, shark mouths, tail numbers. Navigation lights and strobes at night.
- **Banners** (`banner.ts`): **a solid cloth panel** on a tow line with a spreader bar, that ripples like real cloth in the air, sags and snaps. Letters about **3.5 m** tall, one or two lines, up to 30 characters each; a flag or outline panel about 14 m tall. At least ten designs (colours, borders, lettering, patches, bunting, pennants on the tail). `▒▒▒` is a **real tear**: a ragged hole with threads flapping. **Its own lights,** so it reads the same at midnight, in fog and in a blizzard.

```ts
export interface BannerJob { lines: string[]; art?: (c: CanvasRenderingContext2D, w: number, h: number) => void; shape?: number /* art's width ÷ height */; torn?: boolean }
export class Towed {
  /** 0 when the first letter comes into the picture. Negative before that. */ readonly age: number;
  readonly middle: THREE.Vector3; readonly gone: boolean;
  tick(t: number, dt: number): void; leave(): void /* opens the throttle and clears off */; dispose(): void;
}
export class Airfield {
  constructor(world: World, o: { base: string; seed: string; calm: boolean });
  readonly ready: Promise<void>;
  /** Tonight's fifteenth of everything: which plane, which paint, which banner design, for banner n (0 to 14). */
  tow(n: number, job: BannerJob, eye: THREE.Vector3): Towed;
  /** Forty or so planes fleeing over your head and away over the mountains, for about this long. Includes the fifteen. */
  swarm(reel: Reel, seconds: number): Promise<void>;
  /** One of them peels off and turns back. */ turnBack(reel: Reel, seconds: number): Promise<void>;
  tick(t: number, dt: number): void; dispose(): void;
}
```
- **The whole banner is in view for the full 15 seconds** after its first second, for a camera at the dock that turns to follow `middle`. The view is about 46° tall, in a window as small as 1000 × 565.
- **Smoke and contrails** (`trails.ts`): soft, lit by the sun, drifting apart on the wind, still hanging there after the planes have gone.

### 4. Trivia

**Owns** `src/games/flyby/data.ts`, `check.ts`, `answers.ts`, `score.ts`, `places/`, `banners/` (at the top of the project), `tools/flyby/banners/`, `scripts/flyby.mjs`, `tests/flyby-banners.test.ts`, `docs/writing-a-flyby.md`. Port 5184.

- **The format.** A day as a text file somebody could write in a notepad, one banner to a line, in `banners/<name>.flyby`; and the same as JSON in the day file:

```ts
export type Level = 'easy' | 'medium' | 'hard';
export type Kind = 'definition' | 'sender' | 'torn' | 'common' | 'place';
export interface Banner { kind: Kind; /** One or two lines of at most 30. A torn word is ▒▒▒. Left out for a place. */ lines?: string[]; place?: { code: string; as: 'flag' | 'outline' }; /** The one the reveal shows comes first; the rest also count. */ answers: string[] }
export interface FlybyDay { v: 1; easy: Banner[]; medium: Banner[]; hard: Banner[] }
export const KINDS: Record<Kind, { name: string; ask: string }>;
export function validateFlyby(x: unknown): string[];                 // plain-sentence problems
export function order(day: string, d: FlybyDay): { level: Level; banner: Banner }[];   // the fifteen, in the day's order
export function matches(b: Banner, typed: string): boolean;          // capitals, accents, "the", plurals and one slip forgiven
export function scoreFlyby(d: FlybyDay, day: string, given: { text: string; ms: number }[]): { each: number[]; total: number };
export function drawPlace(p: { code: string; as: 'flag' | 'outline' }): { shape: number; draw(c: CanvasRenderingContext2D, w: number, h: number): void };
```
- **Checks:** lengths, the answer not given away on the banner, one of each category per level, no banner or answer ever used twice across all days, no place whose twin would also be right, and answers no longer than is fair to type.
- **Commands:** `npm run flyby -- new`, `check`, `put <name> <date>`, `cold <name>` (prints only what the banners say, for a second reader to answer without seeing the answers, then compares what they wrote).
- **Flags and outlines** for at least 90 countries, from openly licensed sources (Natural Earth outlines are public domain), packed small, credited, with a difficulty for each.
- **Fourteen finished days** that are genuinely funny and argued over, checked for facts, and **the guide** a bot could follow alone.

### The lead

The land, trees, dock, road, cameras, the game's window, logic, saving, sound, icons, Help, both computers, and joining it all.
