# Crawford: the reproduction plan

Everything needed to build Crawford from nothing. Written 2026-12-22. The idea is the owner's; items marked † were chosen for them and can change.

> **For the chat that builds this**
> 1. **Leave people out completely.** No guests, waiters, passers-by, silhouettes, mannequins, shadows, reflections, hands, voices or footsteps. No stand-ins either. How people look is **the owner's decision, for later.** Build the place so they can be added without rebuilding it ([Where people will go](#where-people-will-go)).
> 2. **The look is [the Graphical look](graphical-style.md):** tiny blocks, serious light. Read that page first.
> 3. **Sky and weather come from the [Environment Engine](environment-engine.md),** never a second one.
> 4. **Start clean.** The first attempt (realistic people, an indoors mode) was scrapped by the owner. Don't bring it back from Git history.
> 5. **Stop once, after step 1,** and show the owner the test picture. After that, build on.

**Status:** not started. No code exists.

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
| Time | **Always night** (the owner's exception to the real-clock rule). The weather is the day's own |
| Length | About 10 minutes, longer than our usual 3–5; every cutscene can be skipped |
| Perfect score | Impossible, by design |

**It's one job, not one action.** Seating someone takes several clicks. The owner designed it that way.

### How a night runs

The owner's full design. Lines marked **P** need people and wait.

1. **Opening, 30 seconds.** The room, the weather on the glass, quiet piano, the tablet with tonight's groups. Some are seated, some still to come. Yours is the newest: ten, private dining room.
2. **Arrival.** The lift arrives and its doors open. **P:** the guest steps out and walks over. The shot cuts before the desk, so you never see yourself.
3. **The name.** Click to ask. They give a first and last name; you pick it on the tablet. A wrong pick is politely corrected and costs nothing †.
4. **The preference.** As they are about to be taken in, they say where they'd like to sit. **P:** their waiter collects them.
5. **One minute.** The bottom of the tablet asks for a seat, with a countdown. If it runs out, a random free seat is taken and your line says the waiter will bring them to the best one. **Never warn the player about this.**
6. **Look at Table.** A quick fade to the dining room. Drag to look around, or switch to the view from above. Click a chair, confirm. Names float above chairs already taken.
7. **Back to the tablet, Submit.** The view rises from the tablet and you click your line.
8. **They go in. P:** the walk-off with the waiter. Then the lift again, ten times in all.
9. **The photo. P:** the waiter says they want you, specifically you. All ten are smiling. You press the shutter.
10. **The end.** The picture pulls back and becomes a paper photo as the room goes dark. The game says it's complete, and you save the photo to the file.

**Every seating gets the same reply,** good or bad. That's the no-verdict rule.

### What to build now, and what waits

| Build now | Wait for the owner's decision on people |
|---|---|
| Reception, dining room, skyline, light, weather on glass | Bodies, faces, hair, clothes, movement |
| Lift, doors, candles, fire, ferries, aircraft | Waiters, other diners, people in the lift |
| The seating puzzle, its rules, checker and tests | Wishes about what someone is *wearing* |
| Tablet, timer, both table views, floating names | Walk-over, walk-off and group-at-the-table cutscenes |
| What guests say, as text with their name | Voices, expressions |
| The shutter, flash, paper photo and saving, tried with the empty table | The real group photo, and the exact words before it |

**It is not released without people.** A photo of ten empty chairs isn't the ending. So don't register it as a game, list it in a day file, or draw its icons yet. Until then it opens on its own development page, `/crawford.html`.

---

## The place

Metres. The camera at the desk is at `(0, 1.55, 0)`; −z is ahead, +x is right. **All positions are first placements:** keep the relationships, adjust by eye.

### The desk view

The player never looks around here. Two poses, and the game moves between them:

| Pose | Aim | Sees |
|---|---|---|
| Room | 8° down, 45° tall view (about 78° wide) | The whole room and the glass |
| Tablet | about 38° down | The desk top and the tablet, filling most of the frame |

### Reception, 10 m wide, glass 14 m ahead

Low where you stand, tall by the glass, so the view opens up.

| Part | Where and size | Made of | Block |
|---|---|---|---|
| Desk | 2.2 m wide; guest counter 1.07 high, work top 0.76 high and 0.7 deep | Walnut, dark marble top, brass line | 1 cm |
| On the desk | Tablet on a stand, brass lamp, reservation book, pen, small bell, matchbooks, one low vase. No more | | 1 cm; glass and pen smooth |
| Upper floor | From the desk to z = −4. Ceiling 2.8 | Dark marble, polished | 2.5 cm |
| Two steps down | At z = −4, 0.45 in total | Marble with brass edges | 2.5 cm |
| Lounge | z = −4 to −14. Ceiling 4.6 above its own floor | Marble path 3 m wide down the middle, carpet either side | 5 cm |
| Lifts | Left wall, z = −7.5 and −9.2; doors 1.1 × 2.4; brass floor arc above | Brass, walnut frame | 5 cm |
| Private dining doors | Right wall, z = −8.5; a pair, each leaf 0.9 × 2.5, wall 0.3 thick | Walnut, brass handles | 5 cm |
| Wine wall | Right wall, z = −10 to −13; bottles lit one by one, a few gaps | Walnut, brass, smoked glass | 5 cm; bottles 2.5 |
| Paintings | At least five, original, dark, each with its own light | Gilt frames | 5 cm; picture 2.5 |
| Seating | Two groups of low armchairs and small tables, set at slight angles | Oxblood and green leather | 5 cm |
| Panelling | All walls: skirting, dado, tall panels, picture rail | Walnut, mirrored grain at panel centres | 2.5 cm near, 5 far |
| Glass | Whole end wall, z = −14, in 1.5 m bays with slim bronze posts | Smooth | |

The lifts and dining doors must stay inside the frame: at 5 m to the side, nothing nearer than about z = −6.5 is visible.

### Private dining room, 9 m wide, 6.4 m deep

Origin at the middle of the floor. Glass along the whole long side at z = −3.2. Ceiling 3.4.

- **Table:** boat-shaped, 3.5 long, 1.3 wide at the middle, 1.0 at the ends, centred at `(0, −0.2)`, long side facing the glass. Smooth top edge or 1 cm blocks.
- **Ten armchairs,** 1 cm blocks, at least 1.2 m clear behind each.
- **Fireplace:** end wall at x = −4.5. **Double doors:** end wall at x = +4.5.
- **Portrait:** the wall opposite the glass, behind seats 7–10, so 2–5 look at it. A stern founder would be a person, so for now it's **a prize bull in a gilt frame** †.
- **Sideboard** 2.2 m under the portrait. **Air vent** in the ceiling above seat 5. **One long brass light** over the table, underside 0.9 m above it.
- **Ten places set:** charger, plate, side plate, steak knife, fork, napkin, water glass, wine glass, card. Glass, cutlery and linen are smooth.

**The seats**

| Seat | Where | Sees the view | Notable |
|---|---|---|---|
| 1 | Head, fireplace end (x = −2.1) | From the side | Beside the fire |
| 2, 3, 4, 5 | Window side, left to right (x = −1.2, −0.4, 0.4, 1.2) | **Back to it,** though closest to the glass | Face the portrait; 2 near the fire, 5 under the vent |
| 6 | Head, door end (x = +2.1) | From the side | By the door |
| 7, 8, 9, 10 | Wall side, **right to left** (x = 1.2, 0.4, −0.4, −1.2) | **Faces it** | Portrait behind; 7 near the door, 10 near the fire |

Opposite pairs: 2–10, 3–9, 4–8, 5–7, 1–6. Neighbours run round the table, 10 back to 1. **Beside the window is not the same as facing it,** which is the first trap for the player.

**Two views:** standing at `(0, 1.7, 2.4)`, drag to turn 110° either way and tilt from 35° down to 15° up; and from straight above, with the ceiling and lamp hidden. Arrow keys turn, Tab moves between chairs, Enter picks.

### The view

**The desk sits about 90 m above the river, not higher.** From 200 m the floor in front of you would hide all the water. At 90 m, with the lounge two steps lower, the player sees from about 630 m out to the far shore: a strip of river roughly 55 pixels tall, with boats on it. The dining room is closer to its glass and sees the river from about 300 m.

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
- **5 m blocks**, *start*. Compare 8 m in the test picture: from the desk, 5 m is under 2 pixels.
- **Windows:** about 15% lit. Homes light singly; offices light whole floors or long runs. Mostly warm white, some amber, a few cool. One changes every few seconds.
- **The sky is never black;** the engine draws it, with the city's glow on the clouds.
- **Far shore:** the brightest, warmest strip. Amber lamps, white piers, a glowing ferry terminal.
- **Water:** dark, with long soft streaks under bright lights only, broken by ripples. A blurred mirror picture of the skyline is enough.
- **Moving:** two or three boats (ferries take about 100 seconds to cross; green light on the right-hand side, red on the left, white behind), one helicopter at a time, distant airliners in a line, red mast lights blinking about every two seconds.
- **No real company names or logos,** and no Brooklyn Bridge: it isn't visible from here.
- **Our side:** dark piers, a marina, a few street lamps. Keep it dim.

Building facts and measured colours: [4-reference.md](library/research/teardown-look/4-reference.md).

---

## Materials

*Start* values, from research that never saw a real steakhouse interior. Trust your eyes over the table. The warm lamps do the warming, so keep these neutral.

| Material | Colour | Roughness | Notes |
|---|---|---|---|
| Walnut | `#4a2e1c` (`#3a2214`–`#6b4529`) | 0.45, clear coat 0.15 | Colour per board, along the grain |
| Dark marble | `#17171a`, veins `#b9b0a0` | 0.08–0.15 | Slightly duller where people walk |
| Polished brass | `#d9b36a` | 0.15–0.25, metal | One-block lines where materials meet |
| Aged brass | `#9c7a42` | 0.35–0.5, metal | |
| Oxblood leather | `#4a1614` | 0.45–0.6 | Edges lighter and smoother |
| Green leather | `#1f3328` | 0.5 | |
| Carpet | `#2a1a1c`, pattern `#5b4330` | 0.95 | The calm surface |
| Linen | `#ece4d6` | 0.85 | Darken to about 70% if it glares |
| Porcelain | `#f1ece2` | 0.1–0.2 | |
| Cutlery | `#d8d4cc` | 0.12–0.2, metal | Mostly reflects darkness |
| Ceiling | `#4d443c` | 0.9 | Dark on purpose |
| Gilt frame | `#634a25` (`#2e2414`–`#9e8155`) | 0.4 | Dull, with a few bright edges |

**Three hero materials per view;** the rest stays quiet. Grime map at 0.2–0.4 strength: soft plaster clouds, polish, walked lanes. No rust, no moss, no damage.

## Light

| Light | Colour | Where |
|---|---|---|
| Narrow ceiling spots | 2700K | Table centre 40–60 lux, desk top, middle path |
| Wall lamps, shaded | 2400K | Every other panel, 1.7 m up |
| Picture lights | 2700K | Each painting |
| Hidden strips | 2700K | Wine shelves, under the mantel, foot of the desk |
| Desk lamp, sideboard lamp | 2400K | |
| Candles | about 1850K | Tables; ±8%, slowly, never in step |
| Fire | low amber | Dining room |
| The city | cool, faint | Through the glass: the one cool note |

**Contrast is what looks expensive:** the table is 5–10 times brighter than what's around it. Keep the last 1.5 m before the glass the darkest part of the room, so the glass shows the city and not the furniture.

**Baked layers:** a fixed base for each room, plus one picture holding four that change.

| Room | The four |
|---|---|
| Reception | Candles · desk lamp · light from the open lift · lightning through the glass |
| Dining | Candles A · candles B · fire · lightning through the glass |

**Reflections:** in reception the marble is the true mirror, redrawn only when something moves. In the dining room it's the glass, showing the table lamp and candles floating over the city: about 5% straight on, rising to 30% at a slant. Off in the view from above.

## What the Environment Engine needs first

It only does outdoors. **Add these to `src/world/` as proper features of the engine,** small and tested, and check that outdoor scenes look exactly the same afterwards:

1. **An indoor camera:** fixed exposure, no fog or falling weather inside, no sun shadows. The sky, clouds and weather outside carry on.
2. **Baked surfaces:** materials that take their light from our baked pictures and room reflections instead of the sky.
3. **A fixed hour,** so the game can say "always night". The date, moon and weather stay real. Start at 21:30 †.
4. **Rain on glass:** drops, runs, and frost in the cold, driven by the day's weather.
5. **Lightning into a room:** the flash's strength, so our lightning layer can follow it. Keep its photosensitivity limits.
6. **City glow** on low cloud.

In fog the skyline may fade to a glow. That's lovely, and it's fair: no wish may depend on *what* can be seen outside, only on which way a chair faces.

---

## The puzzle

- **Each guest has one wish,** which is a rule about seats. They arrive in a fixed order; you hear a wish only when its owner arrives.
- **The skill:** give each guest the *least valuable* chair that still pleases them, and save the flexible ones.
- **It's hinted at, fairly:** the tablet's booking notes are vague but true ("two of this party were once married").
- **The last guest** gets the last chair. Theirs is "Surprise me." †

**Wishes that work without seeing people**

| Wish | Meaning |
|---|---|
| `faces: window` / `not faces: window` | The view, or no view |
| `near: fire` · `not near: door` · `not near: vent` | The room (`near` as listed in the seat table) |
| `head` / `not head` | Importance |
| `faces: portrait` | The bull |
| `beside: <guest>` · `not beside: <guest>` · `opposite: <guest>` | Only someone **already seated** |
| `empty: beside` | A free chair next to them, for now |
| `any` | "Surprise me." |

`not beside: fur` and other clothing wishes wait for people. The player has to be able to see the fur.

**A sample order †**

| Arrives | Says, roughly | The catch |
|---|---|---|
| 1st | "The view. I paid for part of it." | Chairs beside the glass face away from it |
| 3rd | "Near the fire. This is vicuña, not insulation." | Takes a chair someone will need |
| 6th | "Preston and I are in litigation. I want to watch him." | Only one chair is opposite |
| 10th | "Surprise me." | One chair left |

**The checker refuses a day when**
- any of the 3,628,800 seatings pleases everyone
- a wish can't be met by any chair, or names someone who hasn't arrived
- careful play barely beats guessing: *start* with at least 2 more wishes met, on average, than random seating
- the best possible is under 7 of 10 (*start*), which would only feel unfair
- a line doesn't match its rule, or two guests share a first or last name

"Careful play" is a simple simulated player: it takes the pleasing chair that the fewest other wish types would want.

### The day's data

```json
"crawford": {
  "party": "Ashcombe", "notes": ["Two of this party were once married.", "One has asked twice about the fireplace."],
  "groups": [{ "name": "Whitlock", "size": 4, "state": "seated" }],
  "guests": [
    { "id": "preston", "first": "Preston", "last": "Hale",
      "says": { "greeting": "…", "name": "…", "wish": "…", "parting": "…" },
      "wants": { "faces": "window" } }
  ]
}
```

- **Ten guests, in arrival order.** `who`, `wearing` and `manner` will be added when people are settled; the owner wants a full scripting kit with likeness, dialogue, preferences and extravagant designer clothing.
- **Names are modern upper class:** Preston, Graham, Cosima. Not Victorian.
- **Fashion houses, companies and hotels are invented.**

### What's saved

Format version, day, and for each guest: chair, whether time ran out, seconds taken, and wrong name picks. Then the photo, when there is one. A JPEG of about 100–200 KB must be checked against the browser's storage limit beside a week of other days.

**Leaving** pauses the minute and hides the table and the wish. Coming back shows 3-2-1. Submitted seats can't be changed.

---

## The screens

**The tablet and menus are clean, rounded and quiet,** in the spirit of a good modern tablet app, with our own design: no Apple logo, name, fonts or icons. Real HTML over the picture, matched to the tablet's position.

- **Tablet:** title "Dinner service" and no clock; the list of groups; your party's ten names, notes and who's seated; the seat request and countdown at the bottom.
- **What guests say:** their name and one line, low in the frame, with one button for your reply. Until people exist, words simply appear once the lift has opened.
- **At the table:** the view, a switch for "Look around / From above", floating names, a card for the chosen chair ("Seat 4 · back to the window"), Confirm, Back. State facts, never advice.
- **Everything must fit in 565 pixels of height.** Test at 1280 × 700.
- **All the usual states:** the list in [making-a-game.md](making-a-game.md).

**Sounds †** (made in code): soft piano, room tone, lift chime and doors, rain on glass, fire, tablet taps, shutter. No chatter or footsteps.

## Where people will go

Leave these ready, and empty:

| Place | For |
|---|---|
| Inside each lift | Arrivals |
| A path from lift to desk, and desk to dining doors, at least 1.2 m wide | Walking |
| `(0, −1.9)` facing the desk | The guest talking to you |
| Beside them, to the right | Their waiter |
| Each of the ten chairs, with seat height 0.46 | Seated guests |
| Behind the table on the glass side | The group photo; frame it for ten |
| Lounge chairs, wine wall | Background life |

- **One module owns people** (`cast.ts`, with `arrive`, `speak`, `leave`, `sit`, `smile`). For now each does nothing and finishes at once. Nothing else in the game may assume a person is drawn.
- **Light them later without re-baking:** ship the coarse grid of light samples for both rooms now.
- **Leave room in the budget:** use at most 300,000 triangles and 80 draw calls for the place itself.

---

## Building it

| Step | What | Done when |
|---|---|---|
| **1. One picture** | A Blender still of the desk edge, floor, panelling, lamp and a slice of the skyline through glass. Compare block sizes, bounce amounts and both colour curves | **The owner has seen it and said yes.** This is the only stop |
| **2. The kit** | `tools/voxel/`, `src/voxel/`, the test page. One small baked corner in the browser | It matches the still. No cracks or seams. The owner has opened it on a real laptop and read us the frame rate |
| **3. The engine** | The six additions above | Indoors works; outdoor scenes unchanged at noon, dusk and midnight, in rain, fog and snow |
| **4. The puzzle** | Data, rules, checker, sample day, tests. No pictures | The sample passes; hand-broken days are refused |
| **5. The view** | Skyline, river, boats, weather | Good in clear, rain, fog, snow and storm |
| **6. Reception** | Build, bake, light, details | Passes the checks in [the look](graphical-style.md#is-it-right-check-every-scene) |
| **7. Dining room** | The same, both views | All ten chairs readable from both |
| **8. The game** | Tablet, wishes, timer, seating, saving, photo mechanism with an empty table | A whole night plays through on `/crawford.html` |
| **9. Show it** | Screenshots, what wasn't checked, docs | Committed and pushed |
| **Later** | People, then the real photo, icons, Help, registering on both computers, the day file | The owner has settled people |

Steps 3 and 4 don't depend on each other.

**Biggest risks, cheapest test first**

| Risk | Test |
|---|---|
| Looks like Minecraft, not a rich model | Step 1, before any web code |
| Too slow on ordinary laptops | Step 2's corner, on a real one. Our test browser can't judge speed |
| Dark gradients show bands, or the light files are too big | Bake one full room at step 2 and compare formats |
| The engine and our material fight over the shader | Load one block material through it on day one of step 2 |
| Distant blocks shimmer | A slow move across the skyline and the far wall |

## The details that say "expensive"

If time runs short, these come first:

1. A tight bright pool on the table, darkness around it
2. The skyline through real glass, with candle reflections floating in it
3. Lacquered walnut with a soft moving highlight
4. Polished marble mirroring the desk lamp
5. Thin brass lines wherever two materials meet
6. No visible bulbs
7. Thin, perfectly aligned wine glasses with bright rims
8. Heavy linen with pressed folds
9. Empty space
10. Symmetry

All 25: [4-reference.md](library/research/teardown-look/4-reference.md).

## Open, for the owner

- **How people look** in this style, and then the walk-ons, waiters, clothing and photo.
- **Everything marked †.** Built as written unless they say otherwise.
