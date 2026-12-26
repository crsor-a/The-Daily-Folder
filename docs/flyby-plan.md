# Flyby

The third Graphical game. File: `Flyby.flby`. The owner's idea, settled in chat on 2026-12-25 and built the same day.

**The rule:** a plane tows a question across the lake. Answer it before it's gone.

**The place:** Lake Willow, a huge lake in untouched mountain country where nearly nobody lives. A forest road, a small car park, a trail, a wooden dock, and enormous peaks all round.

**Signature moment:** the sky fills with planes fleeing over the mountains, and one comes back dragging a banner.

**Signature element:** a fishing line with a red and white float riding along it. It's the clock.

- Sizes, marks, names and who builds what: [flyby-agreement.md](flyby-agreement.md)
- Writing a day of it: [writing-a-flyby.md](writing-a-flyby.md)

---

## How it plays

### The opening (about a minute and 50 seconds, skippable)

1. **Start page.** Lake Willow and the road from far above, live. Press start.
2. **The drive.** A car, different every day, comes down the forest road. The camera moves slowly and follows it from above.
3. **The walk.** It parks. Two people get out with two rods, bait and tackle. A straight cut to another bird's-eye view, which follows them down the trail, then pulls back and pans to the dock as they reach it.
4. **Your eyes.** The camera flies down into one of the two people. Which one is decided by the day.
5. **The cast.** You swing the rod and wait. Then everything shakes, and you look up past the lake: a swarm of planes flying away, trailing smoke and vapour.
6. **The glance.** The two of you look at each other, then back up. The planes are gone. One turns back.

**Nobody ever explains the swarm** (owner: "Hell no").

### Fifteen banners

- **Three levels: Easy Catch, Medium Catch, Hard Catch.** Five banners each.
- **Planes cross from right to left,** so the first letter arrives first.
- **The 15 seconds start the moment any of the message can be seen.** The answer box opens at the same time.
- **Type the answer and press Enter.** That locks it. The plane clears off and the next one comes. No waiting out dead seconds.
- **Enter does nothing while the box is empty,** so nobody throws a banner away by accident. The button beside it says **Let It Go** until you type, then **Lock It In**.
- **Out of time,** whatever is typed is handed in.
- **Nothing says whether you were right.** Every answer gets exactly the same reaction.
- **Leaving the window loses the banner you were on,** then the game waits for you. Otherwise leaving would be time to search the web. Autocomplete works the same way.
- **The swarm holds the day's fifteen,** coming back one at a time.

### The day goes by

| Level | When | Getting there |
|---|---|---|
| Easy Catch | Morning | The opening |
| Medium Catch | Afternoon | The sky runs for a few seconds. No cutscene |
| Hard Catch | Midnight | The same. The lantern on the dock is lit on the way |

- **Flyby keeps its own clock,** the third exception to the real-clock rule (owner). Everybody gets the same light, which makes a reading game fairer.
- **The weather can change as the day goes by,** and the land shows it: snow builds up and melts, ice grows out from the shore, puddles fill.
- **If the lake freezes,** they fish through a drilled hole. If it freezes while they're there, it closes round their line.
- **Every banner carries its own lights,** for midnight, fog and snow.

### The ending (about a minute and 45 seconds, skippable)

1. The fifteenth plane leaves. The line goes tight.
2. A straight cut to a camera perched over the lake, beside the dock. One of them reels in a fish, and it goes in the box. Who, and which fish, changes daily and never depends on how you did.
3. They pack up. In one unbroken move the camera rises to a bird's-eye view and follows them up the trail with the lantern, as in the opening.
4. They get in, the headlights come on, and they drive off. The camera has stopped, and watches them go until the road is empty.
5. **Only then** does the finish page fade in, over the live lake: "That's all fifteen banners. Save this Flyby file to finish."

### Stopping, saving and coming back

- **Closing the window** loses a banner that's in view, like looking away, and nothing else.
- **Coming back** opens on the start page with "7 of 15 banners have gone by" and a **Back to the Dock** button. Once your line is in the water, the opening doesn't play again. Close it during the ending and the button says **Reel It In**.
- **Saving** (File ▸ Save, or the button on the finish page) works once all fifteen are in. It writes what you typed and how long each took into the Flyby file. **No marks are saved or shown:** `score.ts` works them out when the folder is handed in, which is a [later stage](roadmap.md#stage-3-submission).
- **Sounds** are made live, none are recordings: engines heard from where the planes are, water, birds, footsteps, the car, the reel. They follow the computer's own sound setting.
- **Reduced motion:** thirty planes instead of forty-five, higher and slower; the shaking, swaying and camera moves are much gentler. The questions and the clock are the same.

---

## The trivia

**Every question should read like a banner somebody paid to fly.** One of each category in every level, in an order the day decides.

| Category | Over the answer box | Easy | Medium | Hard |
|---|---|---|---|---|
| **Definition** | What's the word? | A HOUSE MADE OF SNOW | A GROUP OF CROWS | THE DOT OVER AN I |
| **Who Paid for This?** | Name the sender. | LOST: ONE GLASS SLIPPER. LEFT PARTY IN A HURRY | I CAME, I SAW, I RENTED A PLANE | WILL TRADE KINGDOM FOR HORSE. URGENT. |
| **Torn** | What's the missing word? | DON'T COUNT YOUR ▒▒▒ BEFORE THEY HATCH | A ROLLING STONE GATHERS NO ▒▒▒ | ▒▒▒ IS THE SOUL OF WIT |
| **In Common** | One word links all three. | TREES, CARS, ELEPHANTS | NEEDLES, STORMS, POTATOES | SHOES, SNAKES, FLAMES |
| **Where's This?** | Name the country. | A flag or a country's outline | | |

- **No logos and no brands** (owner).
- **Two lines of 30 characters at most.** Any longer can't be read at a glance.
- **One typo is forgiven** in words of five letters or more.
- **Outlines** always have north up. Leave out countries that are a plain blob, and flags with a near twin (Chad and Romania, Indonesia and Monaco).

### Scoring (never shown in the game)

| Level | Each banner | Five |
|---|---|---|
| Easy | 4 | 20 |
| Medium | 6 | 30 |
| Hard | 10 | 50 |

Right within 3 seconds is worth all of it. It then slides evenly to **70%** at 15 seconds. Wrong or blank is worth nothing. The best possible day is 100.

---

## What changes every day

Decided by the date, the same for everybody: the two people and their clothes, their rods, the car and its colour, whose eyes you see through, the fifteen planes with their paint and their banners, the fish, and who catches it. The weather comes from the day file, or the season.

## The look

[The Graphical look](graphical-style.md), outdoors, on the biggest scale yet. Float red, cream enamel, brass and deep spruce. Lettering like an aeroplane's tail number. Playful, but well made: a tackle box, not a toy box.

## The code

`src/games/flyby/`. Each file says at the top what it's for.

| File | What it does |
|---|---|
| `page.tsx`, `flyby.css` | The game's own page, `/flyby.html`, and how the window looks |
| `data.ts`, `check.ts`, `answers.ts`, `score.ts` | A day's banners, what's wrong with them, what counts as an answer, what it's worth |
| `real-words.json` | Words one slip away from another word, so a typo that spells something else isn't forgiven |
| `places/` | The countries: which can be asked and how hard they are (`list.ts`), and their flags and outlines (`draw.ts`, drawn from `flags.json` and `outlines.json`, which `tools/flyby/banners/make-places.py` makes) |
| `logic.ts` | How far the trip has got, saving, the badge |
| `FlybyView.tsx`, `Bars.tsx`, `gauge.ts`, `Ribbon.tsx`, `Letters.tsx` | The window: the plate, the clock, the title, looking away |
| `when.ts` | Flyby's own clock: which hour each banner flies at |
| `director.ts` | What the window may ask of the lake. `Plain` does it without pictures |
| `scene/stage.ts` | Answers the window, one scene at a time |
| `scene/set.ts` | Everything the scenes are made with: people, rods, car, planes, avalanche, cameras |
| `scene/opening.ts`, `scene/ending.ts` | The two films |
| `scene/lake.ts`, `scene/layout.ts` | Lake Willow, and where everything in it is |
| `scene/planes.ts`, `flight.ts`, `trails.ts`, `banner.ts`, `lettering.ts`, `livery.ts` | The planes, their smoke, their paint and what they tow |
| `scene/eyes.ts`, `lids.ts`, `sound.ts` | Your own eyes, their lids, and everything you hear |
| `scene/materials.json`, `machines.json` | What the lake is made of; the banners' designs and lettering |
| `scene/look.ts`, `machines.ts`, `show.ts` | Development only: the lake by itself, `/machines.html`, and the lake in `/voxel.html` |

Its engines' parts: the lake, ice, mist and avalanche in `src/world/`; the land, forest and car in `src/voxel/`; the hands, rods, fish and two anglers in `src/people/`.

**Built by tools,** which all write to `public/flyby/`, about 4 MB:

| Tool | Makes |
|---|---|
| `tools/flyby/land.py`, `erode.c` | The land. `erode.c` wears the mountains down the way rivers do |
| `tools/flyby/lake.py` | The dock, the boat, the trail's steps and signs, the car park: everything somebody made |
| `tools/flyby/planes.py`, `autos.py`, `curves.py` | Nine kinds of plane, five kinds of car, and the smooth paint they share |
| `tools/flyby/banners/`, `scripts/flyby.mjs` | `npm run flyby`, the kit for writing days, which live in `banners/` |

**Tests:** `flyby` (progress, saving, scoring), `flyby-banners` (every day's trivia), `flyby-machines`, `fishing-people`, `tackle`, `lake`, `mist` and `slide`, all in `tests/`.

### Traps

- **Wait for everything that's being made before saying it's ready.** The window can close while hands or fish are still being carved, and whatever finishes afterwards has nowhere to go.
- Point a camera at a towed banner's `gaze`, not its `middle`. A long message is about 50° wide, and only `gaze` keeps all of it in view.
- The swarm's paths come from the time alone, so skipping can't leave anything half way. They're checked against the ground but not against each other, so two planes may pass through one another.
- Blocks drawn many at a time use 15 of the 16 numbers-per-corner a graphics card promises. Plane parts pack theirs into `info.w`, `iPaint.yz` and `iState.w`.
- `planes.ts` changes the kit's block shader by replacing lines of its text. If `material.ts` changes, it throws and names the line it can't find.
- Words drawn over the picture inherit its pale colour. Anything on cream has to set its own.
- Use `overflow: clip`, not `hidden`, on the window: the browser scrolls a hidden one when somebody types.
- The banner and the smoke have shaders of their own, so the mountains' shadows don't fall on them.
- A trail's corners must sit closer together than the ripples in `stray`, or old trails break into teeth.
- Import `places/draw.ts` lazily: it's 148 KB of pictures.
- Below 20 pictures a second the world runs in slow motion, but the fifteen seconds are real ones. Without a graphics card the change to midnight takes minutes, so a script has to wait for it.

### Looking at it (`npm run dev` first)

| Page | Shows |
|---|---|
| `/flyby.html` | The whole game, without either computer. `?again` starts over; `?n=7` starts at any banner, 15 is the way home, 16 is after it; `?day=2026-07-04` tries any date; `?banners=slipper` flies another day; `?plain` leaves the pictures out |
| `/flyby.html?look=dock` | Only the lake, from any of its cameras. Add `&at=8.5&weather=fair&day=2026-07-04` |
| `/machines.html` | Planes, banners, cars and the swarm |
| `/tackle.html` | Your hands, the rods and the fish |

### Playing it by script

```bash
npm run play:flyby -- shots                     # from the title to Save, with pictures on the way
npm run play:flyby -- shots "n=10&weather=snow" # from any banner, in any weather
```

It types like a player, lets one banner go, lets one run out of time, and stops the clock while a picture is taken. Settings are at the top of `scripts/play-flyby.mjs`.

## Pictures

Taken while building, on the test pages. The first four show the machines over plain stand-in scenery.

| | |
|---|---|
| ![Four banners up close: two lines, a tear, a flag and an outline](flyby-pictures/machines/banners-close.jpg) | ![One banner in six kinds of weather and light](flyby-pictures/machines/banners-weather.jpg) |
| ![The swarm, from overhead to gone](flyby-pictures/machines/swarm.jpg) | ![The five cars, by day and by night](flyby-pictures/machines/cars.jpg) |
| ![The dock on a July evening](flyby-pictures/people/july-evening.jpg) | ![The dock in January snow](flyby-pictures/people/january-snow.jpg) |
| ![Fourteen strangers dressed for July, and fourteen for January](flyby-pictures/people/lake-set-july-january.jpg) | ![Lifting the catch](flyby-pictures/people/lift-the-catch.jpg) |
| ![Some of the flags and outlines](flyby-pictures/trivia/places.jpg) | ![Snow coming down a mountain](flyby-pictures/weather/snow-slide.jpg) |
