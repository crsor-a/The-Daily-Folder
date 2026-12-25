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

### The opening (about 45 seconds, skippable)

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

### The ending (about 40 seconds, skippable)

1. The fifteenth plane leaves. The line goes tight.
2. A straight cut to a camera perched over the lake, beside the dock. One of them reels in a fish, and it goes in the box. Who, and which fish, changes daily and never depends on how you did.
3. They pack up. In one unbroken move the camera rises to a bird's-eye view and follows them up the trail with the lantern, as in the opening.
4. They get in, the headlights come on, and they drive off. The camera has stopped, and watches them go until the road is empty.
5. **Only then** does the finish page fade in, over the live lake: "That's all fifteen banners. Save this Flyby file to finish."

---

## The trivia

**Every question should read like a banner somebody paid to fly.** One of each category in every level, in an order the day decides.

| Category | Over the answer box | Easy | Medium | Hard |
|---|---|---|---|---|
| **Definition** | What's the word? | A HOUSE MADE OF SNOW | A GROUP OF CROWS | THE DOT OVER AN I |
| **Who Paid for This?** | Name the sender. | LOST: ONE GLASS SLIPPER. LEFT PARTY IN A HURRY | I CAME, I SAW, I RENTED A PLANE | WILL TRADE KINGDOM FOR HORSE. URGENT. |
| **Torn** | What's the missing word? | DON'T COUNT YOUR ▒▒▒ BEFORE THEY HATCH | A ROLLING STONE GATHERS NO ▒▒▒ | ▒▒▒ IS THE SOUL OF WIT |
| **In Common** | One word links all three. | TREES, CARS, ELEPHANTS | NEEDLES, STORMS, POTATOES | SHOES, WAGONS, SNAKES |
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
