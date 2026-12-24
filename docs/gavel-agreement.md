# Gavel: the agreement

What every builder of [Gavel](gavel-plan.md) works to, so that parts made apart fit together. **If a name, size or mark here doesn't work, don't quietly change it: tell the lead.** Anything not mentioned is yours to decide.

## For every builder

**Read first:** `CLAUDE.md`, [gavel-plan.md](gavel-plan.md), [graphical-style.md](graphical-style.md), and the reference for the engine you work in. Then look at the real thing: run `npm run dev` and take pictures of `/crawford.html` and `/voxel.html?place=street` ([how](testing-graphical-games.md)).

**The bar.** The owner: *"The graphics should blow me away… It should genuinely be a marvel."* Working isn't finished. Take pictures, list what's weakest, fix it, and look again, at least three rounds. Would it pass for a game made this year?

**Rules**
- Work only in the files you own. Need something elsewhere? Ask the lead.
- Your own branch, named below. Commit often, push often: a cloud machine can disappear.
- Never put a model name in code, docs or commits. No pull requests.
- Crawford must keep looking and working exactly as it does.
- `npx tsc -b` and `npx vitest run` pass before every handover.
- Don't edit `docs/sessions.md`, `docs/decisions.md` or `docs/roadmap.md`. Put what you'd have written there in your handover.

**Handing over.** Push, then message the lead: what's done, what you looked at with your own eyes, what isn't right, anything the others need to know. Save your best pictures in `docs/gavel-pictures/<your part>/` as JPEG, at most six, under 300 KB each.

---

## The clock

`world.at(day, hour)` sets the game's own time. Day 0 is the day being investigated, day 1 the hearing. It's called every frame when time runs.

| Moment | day, hour |
|---|---|
| Start page, the dash across the road | 0, 8.67 |
| Office: from first look to the end of the five minutes | 0, 9.0 → 12.0 |
| Actions | 0, 13.0 → 16.5 |
| The night on the street | 0, 16.5 → 1, 8.67 in 12 seconds |
| Hall and the walk in | 1, 9.0 |
| Hearing | 1, 9.5 → 14.0 |
| The ruling, the gavel, everyone leaves | 1, 14.5 → 15.6 |

**`facing` is 255 everywhere:** −z points west-south-west. So the sun is **behind** the camera on the street in the morning, and sets **behind the courthouse tower**. Indoors, **the −x side is the sunny side:** windows go there, and the light crosses the room from morning to late afternoon. Low winter sun and high summer sun must both look good.

Weather can be anything in [the list](daily-content.md#the-weather). Every place must work in rain, snow and fog, and on a grey day with no sun at all.

---

## The places

Metres, y up, −z ahead. Made with the [Fine Voxel Engine](fine-voxel-engine.md) in `tools/gavel/<place>.py`, baked to `public/gavel/`. Materials only Gavel has go in `src/games/gavel/scene/materials.json`; several are there already, and you may add more.

**One building, one hand.** Dark charcoal limestone (`hearsay`, `hearsaySmooth`, `hearsayPale`), pointed arches on clustered shafts, near-black oak (`benchOak`), old brass (`oldBrass`), bottle-green leather (`deskGreen`). **Gothic in its bones, modern in its finish:** big calm surfaces, crisp edges, few ornaments, each one good. Not a church, not a castle, not a fantasy game. The accent is **violet stamp ink** (`#5b3fa0`), on paper only: never in a room.

**Marks.** Where people stand and sit goes in `s.extra['marks'] = {'name': [x, y, z, yaw]}`, yaw in degrees, 0 facing +z. A seat's mark is on the seat's middle, at floor height, facing the way the sitter faces; seats are 0.46 high. **Leave a clear path at least 0.9 wide between marks people walk between.**

**Moving parts** are `part=` names. A door's origin is its hinge.

| | Budget: triangles | Download |
|---|---|---|
| street | 300,000 | 2.5 MB |
| office | 230,000 | 2.5 MB |
| glass | 180,000 | 1.5 MB |
| wing | 150,000 | 1.2 MB |
| cell | 90,000 | 0.8 MB |
| hall | 200,000 | 2.5 MB |
| court | 200,000 | 3 MB |

### `street`: the front of Hearsay (made by the lead)

### `office`: your office

You sit at the desk, eye at `(0, 1.22, 0)`, and turn your head up to 75° either way. Room about x −6.5 to 6.5, z −10.5 to 2.5, height 5.2.

- **Desk:** top at y 0.76, z −1.2 to −0.3, 2.5 wide. Black walnut and green leather. **The folder lies at `(0, 0.765, −0.66)`,** 0.46 wide by 0.32 deep (it opens to twice that width, so keep x −0.5 to 0.5 clear). A brass lamp, a fountain pen, a telephone, a cup of coffee gone cold. Leave `(0.62, 0.765, −0.7)` clear: that's where visitors drop things.
- **Windows:** three tall pointed ones in the −x wall, the city square outside. Sun crosses the floor.
- **Door:** in the far wall at x 2.2, tall, dark, part `door`, opening inwards towards −x… whichever way looks best. Behind it a lit corridor wall.
- **Fireplace** in the +x wall, lit, group `fire`. Law books floor to ceiling beside it. A seating group by the windows.
- **The living suite:** a second door, half open, in the far wall at x −4.6. Through it: the end of a made bed and a lamp left on.
- **One joke** †: a pale rectangle on the panelling where the last judge's portrait used to hang.
- **Marks:** `visitor.door` (just inside), `visitor.mid`, `visitor.desk` `(0.45, 0, −2.05)`, `visitor.out` (in the corridor, out of sight).
- **Cameras:** `desk`, `down` (the folder, filling the picture), `door`, `windows`, `fire`, `wide`.

### `glass`: the Glass Room

Where interviews happen. You sit at `(0, 1.2, 0)`. Pale stone, a glass roof on thin black ribs, a whole wall of glass on −x, one long pale table across the room at z −0.75 to −1.65, one tree. So bright it's hard to lie in. City rooftops outside.

- **Marks:** `guest` `(0, 0, −2.25)` facing you, `counsel` `(1.15, 0, −2.25)`, `other` `(−1.15, 0, −2.25)`, `door`, `out`.
- **Cameras:** `seat` (yours), `wide`, `door`, `close` (the guest's face, a sixth of the picture tall), `side`.

### `wing`: the holding wing

A corridor you walk down, eye height 1.62, from z 1 to z −24. 2.6 wide, 3.0 high. Painted concrete, pale above and dark below, a worn line down the middle of the floor. No daylight.

- **Two barred gates** across it at z −5 and z −14, parts `gate1` and `gate2`, sliding sideways into the wall.
- A guard's window at z −3.5 on +x, lit. Numbered steel doors down both sides. Pipes, cable trays, a clock, a mop bucket.
- **Last door** on +x at z −22, part `cellDoor`, with light coming from inside.
- One tube fails, group `broken`.
- **Marks:** `guard1` by the first gate, `guard2` by the last door, `walk` as a list of points for the camera: `s.extra['walk']`.
- **Cameras:** `start`, `gate`, `middle`, `last`.

### `cell`: the interview room

4.2 × 5 × 2.9. You sit at `(0, 1.2, 0)`. Bare concrete, a steel table bolted to the floor (z −0.55 to −1.45, 0.75 high) with a bar for the handcuffs, steel chairs, one dark mirror on the wall, one hard lamp over the table, group `lamp`, and a tube in the corridor beyond the door's small window.

- **Marks:** `guest` `(0, 0, −2.0)`, `counsel` `(1.05, 0, −2.0)`, `guard` in a back corner.
- **Cameras:** `seat`, `close`, `wide`, `hands`.

### `hall`: the Great Hall

A stone nave, 12 wide, about 38 long (z 3 to −35), 17 high. Pointed arches on clustered shafts down both sides, benches between them, a polished stone floor (one true mirror), high windows on −x throwing shafts of sun across it, iron lamps on long chains, a gallery above. People should look small.

- **The doors to Courtroom One** in the far wall: a pair 4.2 tall, parts `doorL`, `doorR`.
- **Marks:** `bench1.1` to `bench8.3` (eight benches, three seats each), `stand1` to `stand12` in twos and threes, facing each other to talk, `you` at the near end, `before` 3 m in front of the doors.
- **Cameras:** `wide` (low, the whole nave), `benches`, `whisper` (over someone's shoulder), `up`, `doors`, `eye` (yours, at `you`).

### `court`: Courtroom One

You sit at the bench, eye at `(0, 2.35, 0)`, looking down −z at everybody. x −9 to 9, z 3.5 to −27, 12 high. Near-black oak to 4 m, then dark stone and tall pointed windows on −x. Brass lamps on the desks and one great iron ring overhead. Like the inside of a ship.

- **The bench:** top at y 1.86, z −0.55 to −1.3. The gavel and its block sit at `(0.5, 1.86, −0.85)`: leave that clear, they're a separate prop. The folder goes at `(0, 1.87, −0.85)`.
- **Witness stand** at `(3.1, 0.45, −2.4)`, facing the room and turned towards you. Clerk's desk in front of you, below. A lectern at `(0, 0, −5.6)`.
- **Two counsel tables** at z −8: the state at x −3.2, the defence at x 3.2, three chairs each, behind them facing you.
- **The rail** at z −11 with a gate in the middle. **The gallery:** six rows of benches, z −12.6 to −21.6, either side of a 2 m aisle, six seats a side.
- **The doors** in the far wall, z −26.5, a pair 3.4 tall, parts `doorL`, `doorR`. Standing room behind the last row.
- **Marks:** `witness`, `clerk`, `lectern`, `bailiff`, `state1`–`state3`, `defence1`–`defence3` (`defence1` is the defendant's), `row1.L1` … `row6.R6` (L is −x; 1 is nearest the aisle), `press1`–`press8` standing at the back and sides, `enter` (outside the doors), `aisle` (halfway in).
- **Cameras:** `bench` (yours), `enter` (from the doors, eye 1.62), `aisle`, `witness`, `state`, `defence`, `gallery`, `gavel` (close on the block, black background if you can), `wide`.
- **Groups:** `lamps`, `press` (camera flashes: one soft wash from the gallery, level 0), and daylight.

---

## Directing people

The words are in `src/people/directions.ts`; what a scene calls is on `Person` in `src/voxel/walkers.ts`. They compile today and do nothing visible until Movement makes them real.

```ts
person.feel('angry', 0.8);                 // stays until changed
await person.do(reel, 'slam');             // once
person.keep('applaud'); person.keep(null); // until told
person.hold('folder'); person.bind();
await person.walk(reel, points, { haste: 1 });   // barging in
```

**The crowd** (`src/people/crowd.ts`, made by Movement): about 45 people seated or standing, never two alike in one view, within 130,000 triangles, 24 draws and 30 MB all together.

```ts
const crowd = new Crowd(world, { id: 'voss', spots, people });       // spots: { at: [x, y, z, yaw], sits, side: 'state' | 'defence' | 'press' }[]
crowd.into(place); await crowd.ready;
crowd.look(point | null);                  // every head turns, not all at once
crowd.mood('state', 'cheer', 1);           // cheer, dismay, murmur, hush, stand. One side at a time
crowd.tick(dt);
```

**Clothes** come from the Wardrobe. New ways of dressing go in **named sets** so they never touch Crawford's strangers: `party([...], { set: 'court' })`, with sets `court`, `press`, `street`, `police`, `custody`.

---

## Who makes what

| Builder | Branch | Owns |
|---|---|---|
| **Movement** | `claude/gavel-movement` | In `src/people/`: `puppet`, `bones`, `actor`, `figure`, `skin`, `build`, `sculpt`, `mood`, `acting`, new `crowd`, new `held`. `src/voxel/walkers.ts` |
| **Wardrobe** | `claude/gavel-wardrobe` | In `src/people/`: `words`, `wardrobe`, `trimmings`, `fabrics`, `stylist`, `hair`, `body`. The `look` lines in `src/games/gavel/cast.ts` |
| **Sky and street life** | `claude/gavel-sky` | `src/world/`. New `src/voxel/beams.ts` (shafts of sun indoors), new `src/voxel/traffic.ts` and its cars, `tools/gavel/cars.py` |
| **Office and Glass Room** | `claude/gavel-light` | `tools/gavel/office.py`, `tools/gavel/glass.py` and their baked files |
| **Holding wing and Great Hall** | `claude/gavel-dark` | `tools/gavel/wing.py`, `cell.py`, `hall.py` and their baked files |
| **Courtroom One** | `claude/gavel-court` | `tools/gavel/court.py`, and the gavel itself: `tools/gavel/gavel.py`, a loose prop |
| **Lead** | `claude/stoic-turing-wu5r3k` | The street, the case, the folder, every scene, joining it all |

The kit (`tools/voxel/kit/`) and `src/voxel/` belong to nobody: place builders may **add** pieces to the kit, never change what an existing one makes.
