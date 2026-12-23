# Crawford

The first Graphical game. Complete, people included. How it came to be: [graphical-history.md](graphical-history.md). The idea is the owner's; items marked † were chosen for them and can change.

> **Three things to know before touching it**
> 1. **Everyone in it is made by the [Character Engine](character-engine.md).** Guests come from each day's file in plain words, are used for one night and never return. The staff are permanent. Strangers fill the lounge. Who is who: `src/games/crawford/people/index.ts`.
> 2. **The look is modern new money.** Smoked oak, bronze, dark stone, bouclé, hidden light, empty space. The first version had walnut panelling, gilt and leather, and the owner turned it down: *"it's more 2000s than a 2026 game."*
> 3. **It's in the released lineup,** and has been on `main` since pull request 5. Nobody can play it on the web yet, because [the site itself isn't switched on](roadmap.md#stage-6-launch).

---

## The game

**The Crawford** is a very exclusive steak restaurant on the top floor of a tower across the river from Manhattan. You work the reception desk and nothing else. A party of ten has the private dining room tonight. They arrive one at a time, and you decide where each one sits.

| | |
|---|---|
| Rule | "Ten guests, ten chairs. Seat each one as they arrive." |
| The catch | Each says what they want only after others are seated, and nobody can be moved |
| Class, file | Graphical, `.crfd` |
| Icon | A glass of red wine and a camera flash |
| Signature moment | The group photo at the end, which shows exactly what you did |
| Satire | The very rich. The joke is always the money, never the person's background |
| Running joke † | Nobody will admit the restaurant is in New Jersey |
| Time | **Always 21:30** (the owner's exception to the real-clock rule). The date, moon and weather are the day's own |
| Length | About 10 minutes, longer than our usual 3–5; every cutscene can be skipped |
| Perfect score | Impossible, by design |

**It's one job, not one action.** Seating someone takes several clicks. The owner designed it that way.

### How a night runs

1. **Opening, 30 seconds.** The city, the steak sculpture, the dining room doors, then the desk and the tablet waking up.
2. **Arrival.** The elevator's light slides along, it chimes, the doors open, and the guest crosses the lounge. Three camera versions take turns. The shot cuts before the desk, so you never see yourself.
3. **The name.** They greet you, you ask, they say it, you find it on the tablet. A wrong pick is politely corrected and costs nothing †.
4. **The wish.** One line about where they want to sit.
5. **One minute.** The tablet asks for a seat, with a countdown. If it runs out, a random free seat is taken and your line says the waiter will bring them to the best one. **Never warn the player about this.**
6. **The table.** Drag to look around the dining room, or switch to the view from above. Click a chair. Names float above chairs already taken.
7. **Submit,** back at the tablet, then say your line.
8. **They go in** through the double doors with their waiter; in the dining room their chair turns, their card appears and their glass is filled. Then the elevator again, ten times in all.
9. **The photo.** The waiter says they want you, specifically you. You press the shutter.
10. **The end.** The lights go down and the picture becomes a paper photo. You save it into the file.

**Every seating gets the same reply,** good or bad. That's the no-verdict rule.

Day data, wishes and the fairness check: [daily-content.md](daily-content.md#crawford).

---

## The place

Metres. The camera at the desk is at `(0, 1.55, 0)`; −z is ahead, +x is right. The desk's floor is 0; the lounge is 0.45 lower. Shapes and light are in `tools/crawford/reception.py` and `dining.py`, built with the [Fine Voxel Engine](fine-voxel-engine.md).

### Reception

15 m wide, glass 14.6 m ahead, ceiling 4.6 m above the lounge. The player only ever sees it from the desk and in cutscenes.

| Part | Where | Made of |
|---|---|---|
| Desk | Right in front | Travertine front, black stone counter, oak top, leather mat. On it: tablet, mushroom lamp, bowl of matchbooks, a branch in a black vase, a pen. No more |
| Two steps down | z = −4 | Dark stone with light under each edge |
| Lounge | z = −4 to −14 | Dark stone, polished. Left: a curved bouclé sofa, a cognac chair, stone drums. Right: a straight sofa, two charcoal chairs |
| Two elevators | Left, in the wall facing you (z = −10.4) at x = −5.35 and −6.75 | Bronze doors in smoked-oak slats; a light slides above each |
| Dining room doors | Right, same wall, x = 6.45 | Tall walnut pair in green-black stone, beside a lit wall of wine |
| The sculpture † | Left, by the glass | A T-bone steak in polished stone on a travertine plinth |
| The tree | Right, by the glass | An olive, in a pale bowl |
| Over the lounge | | Two rings of light |
| The glass | Whole end wall, 3 m bays | |

### Private dining room

9 × 6.4 m, ceiling 3.4. Glass along the whole long side at z = −3.2.

- **Table:** 3.5 m of green-black stone with gold veins, bronze edge, two fluted feet. **Ten bouclé chairs** on bronze bases.
- **Fire:** a long slot in the stone wall at x = −4.5. **Double doors:** x = +4.5. **Painting:** the wall opposite the glass, a prize bull †. **Air vent:** in the ceiling over seat 5. **One long line of light** over the table.
- **Each place:** charger, plate, side plate, napkin, bronze cutlery, wine glass, water glass, and a card once someone sits.

**The seats**

| Seat | Where | Sees the view | Notable |
|---|---|---|---|
| 1 | Head, fireplace end | From the side | Beside the fire |
| 2, 3, 4, 5 | Window side, left to right | **Back to it,** though closest to the glass | Face the painting; 2 near the fire, 5 under the vent and near the doors |
| 6 | Head, door end | From the side | By the doors |
| 7, 8, 9, 10 | Wall side, **right to left** | **Faces it** | 7 near the doors, 10 near the fire |

Opposite pairs: 2–10, 3–9, 4–8, 5–7, 1–6. Neighbours run round the table, 10 back to 1. **Beside the window is not the same as facing it,** which is the first trap for the player. In code: `seats.ts`.

### The view

**The desk sits about 90 m above the river, not higher.** From 200 m the floor in front of you would hide all the water.

It's a **rough copy, arranged like a painting.** Bearings are from the middle of the glass. The desk sees about 19° each side; the dining room sees much further round.

| Bearing | What | Height, distance | Silhouette and light |
|---|---|---|---|
| −18 to −13 | The great bridge † | enlarged about twice, 6 km | Two towers, a string of lit cable |
| −12 | The Twins | 230 m, 3.2 km | Equal slabs, white crowns |
| −9 | The Feather | 435, 3.8 | Thin blade, stepped on one side, nearly dark |
| −7 | The Candle | 237, 3.1 | Brick shaft, dark pyramid, one glowing point |
| −5 | The Stick | 426, 4.2 | Perfect square needle, a few lit bands |
| −3 | The Crystal | 366, 3.2 | Angled top, off-centre violet spire |
| −1 | The Arched Needle | 319, 3.6 | Shrinking curved tiers, small lit triangles |
| +2 | The Ledge | 387, 1.9 | Sliced top, a deck sticking out |
| +4.5 | The Wedge | 268, 2.0 | Leaning, cool blue glass |
| **+8** | **The Stepped King** | 443, 3.0 | Even setbacks, only the top fifth lit, thin mast |
| +11 | The hotel | 147, 2.5 | Stepped block with a **red rooftop sign** in an invented name; its red streak on the water is a star of the view |
| +14 | The Slab | 229, 2.7 | Plain and dark, two red lights |
| +17 | The Bell Tower | 213, 3.4 | White pyramid, gold tip |
| +20 to +40 | The long dip | 20–130, 2–5 | Low roofs, dense amber specks |
| +46 | The Steps | 329, 5.1 | Stepped box |
| +50 | The Facet | 541, 5.0 | Tallest, alone, cut corners, blue-white mast |
| +53 | The Curve | 225, 4.8 | Rounded slab |

- **Three layers of filler** between and behind: riverfront 15–40 m, middle 60–130 m, then towers. Each layer further back is a little lighter and hazier.
- **Drawn as one long painted panorama,** worked out in code from real blocks 4–5 m across. The windows, lights, boats and aircraft on top of it move.
- **Windows:** about 15% lit. Homes light singly; offices light whole floors or long runs. Mostly warm white, some amber, a few cool. One changes every few seconds.
- **The sky is never black;** the engine draws it, with the city's glow on the clouds.
- **Far shore:** the brightest, warmest strip. Amber lamps, white piers, a glowing ferry terminal.
- **Water:** dark, with long soft streaks under bright lights only, broken by ripples. A blurred mirror picture of the skyline is enough.
- **Moving:** two or three boats (ferries take about 100 seconds to cross; green light on the right-hand side, red on the left, white behind), one helicopter at a time, distant airliners in a line, red mast lights blinking about every two seconds.
- **No real company names or logos,** and no Brooklyn Bridge: it isn't visible from here.
- **Our side:** dark piers, a marina, a few street lamps. Keep it dim.

Building facts and measured colours: [4-reference.md](library/research/teardown-look/4-reference.md).

---

## Light

| Light | Colour | Where |
|---|---|---|
| Hidden strips | 2700–2800K | Down the two side walls, under the steps, the desk's edge, the wine |
| Spots, set into the ceiling | 2800K | Seating, sculpture, tree, doors, desk |
| Rings; the line over the table | 2700K | |
| Mushroom lamp, globe lamp | 2600K | Desk, lounge |
| Candles, fire | about 1850K | Tables; dining room. They flicker, never in step |
| The city | cool, faint | Through the glass: the one cool note |

**Baked:** a fixed base for each room, plus four layers that change by themselves.

| Room | The four |
|---|---|
| Reception | Open elevator · open dining doors · lightning through the glass · candles |
| Dining | Fire · lightning through the glass · candles A · candles B |

**True mirrors:** the lounge floor. The glass in both rooms mirrors the room more simply.

**Weather is never Crawford's business.** The [Environment Engine](environment-engine.md#looking-out-from-indoors) draws rain, frost, snow, fog and lightning from the day's own weather. In fog the skyline fades to a glow, and that's fair: no wish may depend on *what* can be seen outside.

## The screens

**The tablet and menus are clean, rounded and quiet,** in the spirit of a good modern tablet app, with our own design. The type is Instrument Sans. It's real HTML, bent to lie exactly on the tablet's glass.

- **Everything must fit in 565 pixels of height.**
- **State facts, never advice:** "Seat 4: back to the window, faces the painting."
- **Leaving** stops the minute and hides the wish and the table. Coming back shows 3-2-1.
- **Reduced motion** replaces glides with cuts.
- **Sounds †** are made in code: slow piano, room tone, fire, elevator, doors, tablet, shutter. Footsteps, but no voices.

## The code

| File in `src/games/crawford/` | Job |
|---|---|
| `data.ts`, `seats.ts`, `check.ts` | The day's data and its validator, the ten chairs, the fairness check |
| `logic.ts`, `photo.ts` | What's saved, the steps of the night, scoring, the photo in the file |
| `CrawfordView.tsx`, `Tablet.tsx`, `crawford.css` | Everything on screen that isn't 3D |
| `scene/stage.ts` | Cameras and cutscenes |
| `scene/place.ts`, `table.ts`, `city.ts`, `life.ts` | The rooms, the table, the view, the background |
| `scene/cast.ts` | Everyone in the restaurant |
| `scene/materials.json`, `show.ts` | The few materials only Crawford has; its door into the showroom |
| `people/index.ts` | Who is there tonight: guests, staff in uniform, strangers |
| `page.tsx` | `/crawford.html` |

**After moving furniture,** bake again, then [check the cutscene cameras](fine-voxel-engine.md#the-checks): one had ended up inside a sofa. The rest of the machinery (film, fire, screens, walking) is the engine's, in `src/voxel/`.

**While developing:** `/crawford.html?again` starts over. `?at=name`, `wish`, `seat`, `send`, `photo` or `done`, with `&guest=4`, jumps there. `&weather=snow` changes the weather. Playing it by script and taking pictures: [testing-graphical-games.md](testing-graphical-games.md).

**Saved for each guest:** chair, whether time ran out, seconds taken, wrong name picks. Then the photo, 100–200 KB, inside the file.

## People

- **A guest's look is the `look` line in the day file.** How to write one: [character-engine.md](character-engine.md#describing-somebody). Make it agree with what they say: Graham's coat is vicuña because Graham says so.
- **Staff are the same every night,** in a mandarin jacket and a long ivory apron. Julian, Odessa and Marcel have faces of their own; any other name gets the uniform and is always the same person.
- **Strangers** (three in the lounge, one in the elevator) are different every night and never look like a guest.
- **They're made while the title is up,** in the order they arrive. The elevator waits if somebody isn't ready.
- **Next: wishes about clothes** ("not next to the fur"). They were left out because the player has to be able to see the fur. Now they can *(suggested, not approved)*.

## Open, for the owner

- **Everything marked †.** Built as written unless they say otherwise.
