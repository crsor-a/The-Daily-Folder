# The Daily Folder Character Engine

The master reference for everyone in a **Graphical** game: their bodies, faces, hair, clothes and how they move. You describe somebody in plain words. The engine makes them, in the same tiny blocks as the rooms.

| You want to | Read |
|---|---|
| Know what the look *is* | [graphical-style.md](graphical-style.md#people) |
| Build the place they stand in | [fine-voxel-engine.md](fine-voxel-engine.md) |
| See a whole game made with it | [crawford-plan.md](crawford-plan.md) |
| Teach it a new word, hat, haircut or fabric | [Adding to it](#adding-to-it) |
| Change the engine without breaking a face | [Traps](#traps) |

**Nobody designs a character.** People belong to one day's puzzle and are never used again (owner). So the engine has no cast, only the means to make one: write ten descriptions in a day file and ten people walk in. Say a lot or a little. Whatever you leave out, the engine makes up.

**The look** (owner's pick): an expensive sculpted collectible. Tall adult proportions, soft stylized [faces](#faces), great hair, rich clothes. **Never realistic, never uncanny.** The test is whether anybody says "that is scary". What was tried first, and why it went: [the history](graphical-history.md).

---

## Start here

```bash
npm run dev      # then open /people.html
```

The lineup page makes ten new people each time you press the button. Type descriptions to see them, one person per line. It also shows silhouettes, faces, walking, sitting and smiling, and says which two people look most alike.

| Address | Shows |
|---|---|
| `/people.html?day=default` | Tonight's guests from a day file (`day=2027-01-14` for another day) |
| `/people.html?w=man, tall, red velvet jacket\|woman, 80s` | These two people |
| `/people.html?seed=lilac` | Ten strangers, the same ten every time |
| `/people.html?seed=lilac&set=court` | Ten strangers off the courthouse steps ([named sets](#named-sets)) |

**Putting people in a game** takes one file:

```ts
import { embody, party, sift } from '../../../people';
const guests = party(puzzle.guests.map((g) => ({ id: g.id, words: sift(g.look ?? '').good })));
export const makeBody: MakeBody<Who> = (who, _world, place) => embody(guests[who.n], place);
```

Hand `makeBody` to a `Cast` ([walkers.ts](../src/voxel/walkers.ts)) and everyone in the scene has a body. `src/games/crawford/people/index.ts` is a complete example, with permanent staff and strangers in the background.

---

## Describing somebody

Short phrases with commas between them. **One thing to a phrase.**

```
woman, late 60s, tiny, plump, olive skin, silver beehive, huge round glasses, saffron geometric kaftan, long pearls, gold slippers, tiny steps
```

- Order doesn't matter, except that words describing a thing go in the same phrase as it.
- **An unknown word is an error with a sentence saying which word.** The checks catch it while you write. In front of a player the game skips that phrase, so a typo can cost a hat but never the day.
- Everyone is an adult: 21 or over, always.
- `no hat`, `no glasses`, `no jewellery`, `no tie`, `no bag`, `no scarf` and `no gloves` stop the engine adding one.
- `all white` or `head to toe emerald` colours everything not mentioned.

| About | Words it knows (examples, not all) |
|---|---|
| Who | `man` `woman` `androgynous`, `late 40s`, `62`, `old` |
| Build | `tiny` to `towering`, `gaunt` `lean` `stocky` `curvy` `stout` `fat` `athletic` `burly`, `broad shoulders`, `long legs`, `big belly` |
| Face | `hooked nose`, `square jaw`, `high cheekbones`, `full lips`, `bushy eyebrows`, `hooded eyes`, `freckles`, `burgundy lipstick` |
| Skin, eyes, hair colour | `pale` to `very dark brown skin`, `golden undertone` `ruddy`, `ice blue eyes`, `salt and pepper`, `strawberry blonde`, `pastel pink` |
| Hair | 56 cuts: `sharp bob` `beehive` `chignon` `afro` `high top` `slicked back` `quiff` `receding` `bald`, everyday ones like `messy bun` `ponytail` `locs` `cornrows` `fade` `curtain fringe` … and 8 beards |
| Clothes | Suits, shirts, knitwear, dresses, kaftans, skirts, jackets, coats, capes, aprons |
| How they're cut | `double breasted` `oversized` `cropped` `floor length` `one shoulder` `puff sleeved` `belted` `with a slit` … |
| Made of | 34 fabrics: `wool` `vicuña` `velvet` `satin` `fur` `feathers` `sequins` `quilted` `crocodile` `cable knit` … |
| Pattern | 24: `chalk stripe` `houndstooth` `herringbone` `leopard` `marble` `polka dot` `colour block` … |
| Colour | 89, from `oxblood` to `pistachio` |
| Everyday | `hoodie` `flannel shirt` `polo shirt` `puffer` `duffle coat` `chinos` `joggers` `ripped jeans` `work boots` `slides` … |
| Uniforms and work, in one word | `judge's robe` `bailiff uniform` `patrol uniform` `scrubs` `paramedic uniform` `chef's whites` `hi vis jacket` `county jumpsuit` `forensic suit` … |
| Faith and heritage, in one word | `abaya` `hijab` `dastar` `kippah` `tichel` `sari` `salwar kameez` `sherwani` `agbada` `iro and buba` `hanbok` `cassock` `kilt` … |
| Pinned, slung or carried | `press pass` `visitor sticker` `belt badge` `lanyard` `stethoscope` `medals` `backpack` `camera` `long lens` `arm cast` `ankle monitor` `crutch` `guide cane` … |
| Fit and wear | `too big` `too small` `borrowed` `crumpled` `faded` `worn out`, `with rolled sleeves`, `loosened tie` `too short tie` `windsor tie` |
| Extras | Hats, glasses, monocle, scarves, stoles, gloves, bags, canes, watches, pearls, earrings, brooches, tiara |
| Bearing | `upright` `stooped`, `glides` `struts` `shuffles` `sashays`, `hands in pockets`, `arms folded`, `hand on hip`, `fidgety` |
| Resting face | `friendly` `amused` `cheerful` `aloof` `stern` `thoughtful` `shy` `weary` `sceptical` `composed` |

About 1,350 words in all, in `src/people/words.ts` and `lexicon.ts`. [Adding to it](#adding-to-it) says how to teach it another.

**Writing a good one**
- **One bold idea each.** The emerald fur. The very tall man in black leather. Two bold ideas fight.
- **Clothes should agree with what they say.** Somebody whose line mentions vicuña wears vicuña.
- **Differ in outline first,** then colour. Height, width, hair and hem read across a room; a tie doesn't.
- Describe four to eight things. Fewer, and they're a stranger. More, and there's nothing left for luck.
- Modern money, not costume. The owner's words: "upper class but not victorian".

---

## Named sets

Strangers dress for a dinner party unless you say otherwise. Everywhere else has a **named set**:

```ts
party(people, { set: 'court' });                   // others: marks to stay away from
style('juror-4', 'woman, 60s, tired', { set: 'court' });
```

| Set | Who | Ways of dressing |
|---|---|---|
| `court` | Counsel, witnesses, families, jurors, people on their lunch break, people in the only jacket they own | 56 |
| `press` | Reporters, photographers, camera crews | 10 |
| `street` | Anyone walking past | 24 |
| `police` | Uniform, plain clothes, forensics, the front desk | 13 |
| `custody` | People being held, and the officers holding them | 9 |
| `lake` | People going fishing in the mountains, dressed for the weather | 35 |

- **Always give a set for anyone who isn't at a party,** even if you described all of their clothes. It also turns on the tailoring: seams, pockets, plackets, cuffs, layers that fit over each other, and room for muscle and hips. Without it, clothes are cut the old way, on purpose, so Crawford never changes.
- What the description says always wins. The set fills in the rest.
- **No set uses violet or lilac.** In Gavel that colour belongs to the stamp ink. Anyone can still be given it by name.
- Everything in a set was researched: [court-dress.md](library/research/court-dress.md).

**`lake` takes the weather as a hint,** and the other sets ignore it:

```ts
party(people, { set: 'lake', cold: 0.95, wet: 0 });   // cold: 0 a July noon, 1 January with wind off the ice. wet: 0 dry, 1 pouring
style('l', 'woman, 60s', { set: 'lake', cold: 0.1 });
```

- Each look says which weather it's for (`cold: [from, to]`, and `wet: true` if it's made for rain), in `outdoors.ts`. Around 0 it's T-shirts, shorts and straw hats; 0.3 to 0.6 is checked shirts, jumpers and fleeces; from 0.75 everyone has a coat, a hat and gloves, and many have mittens.
- **The cold has the last word.** Anybody given `cold`, even somebody described in full, adds what they'd need: a coat, a hat, a scarf outside the collar, gloves, boots instead of heels. Nothing you asked for by name is taken away, and `no hat` or `no gloves` still works.
- **For a new pair every day, put the date in the ids** (`'2026-07-04-left'`). `tests/fishing-people.test.ts` makes a whole year of pairs and none repeat.
- New words, usable in any description: `waders` `waist waders` `fishing bibs` `fishing vest` `fishing shirt` `waxed coat` `rain shell` `oilskin` `quilted jacket` `down jacket` `fisherman's jumper` `guernsey` `nordic jumper` `canvas smock` `overshirt` `walking boots` `duck boots` `snow boots` `mittens` `snood` `bush hat` `fly hat` `straw hat` `bobble hat` `ear flap hat` `sou'wester` `creel` `landing net` `binoculars` … 80-odd in all.

A way of dressing is one line in `sets.ts` (`outdoors.ts` for `lake`), in the engine's own words, with choices in it:

```ts
{ name: 'borrowed jacket', w: [1, 3], ages: [21, 60], say: '[navy|grey|black] [too big|too small] blazer, white shirt, {bold} [too short|loosened] tie(, white trainers)' }
```

`[a|b]` is one of these. `(maybe)` happens about one time in three. `{bold}` `{quiet}` `{dark}` `{pale}` are this person's own colours. `w` is how likely, for a woman's frame and a man's. `strict: true` means nothing else is added: it's a uniform.

---

## Never the same person twice

- **The stylist** (`stylist.ts`) fills in what you didn't say from 28 ways of dressing, fitted to the person's age, build and colouring. It keeps one bold idea per person, so nothing clashes by accident. The less you say, the more it adds.
- **The same words and id make the same person** on every computer, every time. Nothing is downloaded or stored.
- **Change one word and everything unsaid is rolled again.** Adding "red tie" can change someone's nose. Look at them after every edit, and write down whatever has to stay.
- **`party()`** compares everyone with everyone: outline, colours, hair, skin, age and extras. If two could be mixed up, it makes one of them again.
- **Other days count too.** Give `party()` or `alike()` the marks of recent guests. For Crawford, `tests/people.test.ts` compares each day's guests with every other day's, and fails if somebody comes back.

Out of 400 random strangers, two at random score about 0.2 on that scale. The limit is 0.62.

---

## How they move

Standing, walking, sitting, looking, talking, blinking and smiling, all worked out live. **No recorded motion.** Feet stay where they land, because a walk follows the distance really covered. A long narrow skirt takes small steps, a cane touches the ground at the right moment, and people stand with their hands where the description says.

| A game sets | On |
|---|---|
| Where they go, and when they sit | `Person` in `walkers.ts`: `walk`, `face`, `sit`, `stand`, `put`, `into` |
| Where they look | `look(point)`, or `look(null)` |
| Talking and smiling | `pose.talk`, `pose.smile`, 0 to 1 |
| Holding still for a photograph | `pose.still`: nobody blinks |

Seats are 0.46 m high. Clutches and canes disappear while someone sits, and bigger bags go on the floor beside them. Somebody asked to look behind them turns at the waist first, then the neck.

**Film them with `follow()`** (`src/voxel/film.ts`), which keeps a person in the picture as they walk. A camera aimed at a fixed spot cuts the head off anyone taller than you planned for. In `walkers.ts`, `at` is where their feet are.

**Hats press the hair flat** where they sit. A new hat needs its line in `PRESS` (`wardrobe.ts`), or hair grows through it.

**Wait for `person.dressed`** before showing anyone. It settles when their body is ready.

---

## Directing people

Everything here is on `Person` ([walkers.ts](../src/voxel/walkers.ts)). The words live in `src/people/directions.ts`, and day files may use them, so never remove one.

```ts
cast.lively = true;                                  // everybody acts: weight shifts, hands talk, feet stay planted. Once per scene
person.feel('angry', 0.8);                           // stays until the next one. 'calm' ends it
await person.walk(reel, points, { haste: 1, to: yaw });   // barging in, and which way they end up facing
person.hold('folder');  person.table(0.76);          // how high the desk before them is
await person.do(reel, 'hand-over', { moment: (held) => { const f = new Laid('folder', place, held!); f.fall(reel, [0.62, 0.765, -0.7]); } });
person.keep('comfort', other);  person.keep(null);
await a.embrace(reel, b);                            // they step together; keep(null) on both lets go
person.bind();                                       // handcuffs
```

| Word | What there is |
|---|---|
| **Feelings** | `calm` `angry` `grief` `fear` `contempt` `shock` `relief` `pleading` `smug` `weary` `amused` `tense` `triumph` `shame`. Face, shoulders, breath, colour, where the eyes go, where the hands rest, how much they gesture |
| **Gestures** (once) | `nod` `shake` `shrug` `point` `open-hands` `hand-to-chest` `look-down` `look-away` `lean-in` `cover-face` `wipe-eyes` `slam` `fold-arms` `adjust-tie` `oath` `check-watch` `cough` `sigh` `hand-over` `count-off` `dismiss` `raise-finger` |
| **Doings** (until `null`) | `applaud` `cheer` `slump` `head-in-hands` `whisper` `write` `film` `lean-on` `comfort` `embrace` |
| **Things** | `folder` `papers` `notebook` `microphone` `camera` `phone` `coffee` `briefcase` `recorder` `tissue` |
| **For fishing** | Gestures: `cast` `reel in` `look up` `glance` `lift the catch` `stow`. Things: `rods` `tackle box` `cool box` `lantern` `bucket`. See [Fishing](#fishing) |

**Good to know when directing**
- **They all mix.** Somebody can walk, carry a folder, be furious and shake their head at once. Everything works sitting too.
- **Each gesture has its own length,** 1 to 4 seconds. `seconds` overrides it. `moment` is called once, exactly when the palm lands or the paper is let go. Skipping the scene still calls it.
- **`point` goes where they're looking,** so call `look()` first.
- **The right hand holds, and the left takes over the gestures.** Somebody with their own bag or cane holds things in the left.
- **Two people never do a thing the same way.** Strength, timing, which hand and how they rest come from the person. Direct the feeling, not the detail.
- **`much` around 0.5 to 0.8 is a person; 1 is a scene.**
- **Let feelings overlap lines.** Set the next one half a second before the words: faces move first.
- `film` and `write` bring their own phone, pad or pen when the hands are empty.
- **Nobody is ever quite still.** Sitting, they shift from hip to hip, perch forward to reach a table that is further off, and move their hands between it and their lap. Talking moves the whole back, and listening brings small nods. No two people breathe or blink in step.
- **Conversations look after themselves:** `gather(set, guest, others)` in `src/games/gavel/scene/company.ts` turns everybody towards whoever is talking, a beat late, with glances away, and turns the player's own head too. `tell()` points somebody at something for a while. It adds no time to a scene.
- **A hand-over started during another takes its place,** and what they hold is let go once.
- **Hanging hands keep clear of a full skirt** by themselves, standing or walking.
- **`rise(reel)` and `settle(reel)`** get somebody out of a seat and back, over their own feet. Plain `stand()` leaves them standing in the chair.
- Without `lively` or any of these words, people move exactly as they did in Crawford. `tests/acting.test.ts` compares every number.

---

## Fishing

Two people on the end of a dock, and everything they carry there. Without these words nobody moves any differently.

```ts
const [left, right] = party([{ id: `${day}-l` }, { id: `${day}-r` }], { set: 'lake', cold, wet });
a.put(-0.62, 0.62, 0.1, Math.PI); a.ledge();         // sitting on the edge at once. `at` is the point they sit on
await a.settle(reel, 'ledge');  await a.rise(reel);  // sitting down from standing, and getting up: 2.4 seconds each
rod.hold(a);  await rod.cast(reel, [-0.9, 0, -9], water);   // a Rod does the rest through angler.ts
void b.do(reel, 'glance', { at: a });                // astonished, at them. Without `at`, whoever is nearest
await a.do(reel, 'stow', { moment: (held) => {} });  // puts what they hold in a box beside them. moment: when it's let go
```

**On an edge.** Put `at` on the edge itself and face them outwards. Legs hang below it, swing a little, and the spare hand rests on the wood. The drop needs to be about half a metre or more.

**With a rod.** `rod.hold(person)` is all a game writes. `bodily(person)` (`angler.ts`) is what tells the rod where their hands are. The right hand has the rod, the left goes to the crank when it winds, and they lean back harder the harder the fish pulls. `lift the catch` holds the line up in the left hand with whatever hangs from it.

**Carrying.** One thing in the right hand, one in the left:

```ts
a.hold('rods');     a.also('tackle box');            // rods go over the shoulder
b.hold('lantern');  b.also('cool box');
a.kit({ seed: day, rods: [rodLook(day + 'l'), rodLook(day + 'r')] });   // today's colours, and the rods they'll really fish with
b.lamp = world.lamp(new THREE.Vector3(), 18, '#ffb35c', true);          // a light that goes where the lantern goes
```

- **Rods thicken with distance,** so two people 40 m away still read as people going fishing. It's worked out for a picture about 700 pixels high.
- **Keep the lantern near 18.** At 60 it burns out whatever they're wearing. Make the lamp while the scene loads: adding a light later stops the picture while every material is made again.

**Getting in and out of a car** (`car.ts`). Both places are `[x, y, z, yaw in degrees]`: the middle of the seat cushion, and where they stand beside the car.

```ts
ride(p, seat, { wheel: true });                      // in it at once. Call it every frame while the car moves
await getOut(reel, p, seat, beside);                 // feet over the sill, head under the roof, up, and round to beside
await getIn(reel, p, seat, beside);
```

- Made for a roof 1.45 m up and a seat 0.55 m off the ground, for anyone from 1.57 to 1.9 m. Which side the door is on comes from the two places. Open the door first.
- Swinging out takes `DOOR` (2.7) seconds, and then they walk to `beside`. Keep it within about a metre of the seat and clear of the door.

**What it costs.** Two people with both rods, both lines and a fish came to 26 draws at most, counting shadows and reflections; the two of them carrying a lantern, a cool box, a bucket and rods came to 24.

---

## A crowd

`Crowd` (`src/people/crowd.ts`) fills a room with people seen from six metres or more. About 45 people cost one draw, 130,000 triangles and 15 MB.

```ts
const crowd = new Crowd(world, { id: 'voss', spots, people });   // spots: { at: [x, y, z, yaw°], sits, side }[], people from party()
crowd.into(place); await crowd.ready;
crowd.look(point);  crowd.look(null);                            // every head turns, one after another
crowd.mood('state', 'cheer');  crowd.mood('defence', 'dismay');  // also murmur, hush, stand
crowd.tick(dt);                                                  // every frame
```

- **Everybody is somebody.** Each has their own body, face and clothes, compared with everyone else's by `party()`. Give it as many people as spots, or some will be twins.
- **Ask for it early.** Making 45 people takes 20 to 30 seconds of background work on a slow computer. Open the studio first (`openStudio()`).
- **Two sides told opposite things react equally:** the same share stands, the same share moves, in the same time. It says who won, never who was right.
- **Moods spread** from somebody in the middle of it, and last until the next one. `hush` calms people and sits them down. `stand` is all together, in about a second and a half.
- **Left alone, they live:** they cough, sigh, check the time and whisper to their neighbour. Less so while there's something to watch.
- **`press` people** stand at the back with cameras, notebooks, phones and recorders, and use them.
- They don't walk, wear glasses or carry bags. For somebody who does, use a `Person`.
- **Look at it:** `/people.html?crowd=45`, with `look=doors`, `mood=cheer` (the other side does the opposite), `at=1.2` (seconds after), `strip=4&to=3`, and `view=bench`, `side`, `near`, `bare` or `back`.

---

## The judge's arm

You play the judge, so nobody ever sees one: only a hand on the gavel, a white cuff, and a black sleeve going back to a robed shoulder. It's one fixed model, for one kind of shot, and it has the finest blocks in the engine (1.5 mm).

```ts
const arm = await wield(null, gavel.group, { home: [0.56, 1.9475, -0.645] });   // early: 2 to 4 seconds on a slow computer, in the background
arm.into(place);                                       // takes hold
set.every((dt) => arm.tick(dt));                       // every frame, after the gavel has moved
arm.into(null);                                        // lets go and is gone. arm.dispose() at the end
```

- **Move the gavel, never the arm.** The hand is wherever the gavel is, at any height, tilt or turn. The elbow and the cloth follow a little late, which is what bends the wrist when it lands. `home` is where the middle of the grip is with the gavel on its block.
- **It fits one handle:** the gavel in `tools/gavel/gavel.py`, about 2.6 cm thick where the hand closes. Change that and `arm.ts` has to follow.
- **There's no head and no neck.** Look at it from in front of the bench, aimed at the gavel or to the side of it away from the judge. Check a very wide window.
- **It says nothing about the judge:** one medium skin tone (`TONE` in `arm.ts`), no ring, no polish.

![Top of the swing, halfway, and landing](gavel-pictures/movement/judges-arm.jpg)

---

## Your own hands

For a game seen through your own eyes: both forearms in some person's own sleeves and skin, their knees when you look down, a fishing rod, and a fish. It's all in blocks except what's thinner than one: the bending half of the rod, the line and the float are smooth. Made for Flyby; nothing in it knows about Flyby.

```ts
import { FirstPerson, Fish, fishLook, Rod, rodLook, style } from '../../../people';
const you = new FirstPerson(world, place, style(`flyby:${day}:me`), { calm });   // anybody style() can make
you.sit(x, y, z, 180);                              // the point you sit on, and which way you face (180 looks to −z)
const rod = new Rod(world, place, rodLook(`flyby:${day}:mine`), { calm });  rod.hold(you);
await Promise.all([you.ready, rod.ready]);
every frame:  aim the camera;  lake.tick(t, dt);  reel.tick(dt);  you.tick(t, dt);  rod.tick(t, dt);   // in this order

await rod.cast(reel, [x, 0, z], lake);              // about 4 seconds. lake: anything with height(x, z) and ring(x, z, strength)
rod.nibble();   rod.bite(true);                     // false: it got away
const fish = new Fish(world, place, fishLook(`flyby:${day}:catch`), { calm });  await fish.ready;   // do this well before the bite
await rod.land(reel, fish, 'hand');                 // fights it in, lifts it out, and you take the line: 5 to 7 seconds
rod.free();  fish.lay([x, y, z], yaw);  every frame: fish.tick(t, dt);   // or fish.hide(), or fish.dispose()
you.start(1);                                       // something astonishing went over. 0.2 is a bump
```

| Part | What to know |
|---|---|
| **Arms** (`grip.ts`, `firstperson.ts`) | The hands are carved already holding on: the right round a grip, the left finger and thumb on a crank. They're lifted into view while you look ahead and sink to where hands really are as you look down. `POSE` holds those two places, set for a 46° view. The body turns part of the way with the head |
| **Knees** (`knees.ts`) | Your own lap and legs, taken from the same person, drawn only when you look down far enough to see them |
| **Rods** (`tackle.ts`, `rod.ts`) | `fly`, `spinning`, `cane` or `telescopic`, by seed, or name one: `rodLook(seed, 'cane')`. The tip is a weight on a spring, so it lags, bends to what pulls on it, and shivers. `rod.pull` is how hard, 0 to 1; `rod.tip` and `rod.float` are where |
| **Floats** | Four shapes, always red and white. They're drawn larger with distance (three times at 9 m), or nobody would see a bite. After dark the tip glows |
| **Fish** (`fishes.ts`, `fish.ts`) | Twelve kinds, by seed, or name one: `fishLook(seed, 'pike')`. `fish.name` is what to call it, `fish.weight` is in kilograms and `fish.long` in metres |

**The fish:** brown, rainbow and brook trout, arctic char, grayling, perch, pike, largemouth bass, pumpkinseed, walleye, brown bullhead, common carp. To add one, add a row to `KINDS`: its back, belly and thickness from snout (0) to the root of the tail (1) as shares of its length, its fins, its colours, and `marks`, which says what's painted at each point. Then look at it from the side.

**Somebody else can hold the same rod.** `rod.hold(who)` takes anything that is an `Angler` (`rod.ts`): where the rod is, how they swing, and where a landed fish hangs. `lands` is optional: without it the fish still comes to `catchAt`, but nobody raises the rod.

**A fish without a rod:** `fish.surface(at)` brings it up in a burst of drops. Then `fish.hang(at, down, dt)` every frame holds it by the mouth, from a hand for instance.

**What it costs:** arms, handle, rod with line and float, and knees are one draw each, plus the glowing tip after dark. Sharing out reflections and shadows, that's about 7 a frame, and 13 in the worst one. A fish and its drops average 3. The arms are about 127,000 triangles.

**With `calm`** the cast is smaller, the rod and the fish thrash far less, and a start is a quarter of its size.

**The test page** is `/tackle.html` (development only), with the options listed at the top of `src/people/pier.ts`. Drag to look; C casts, B is a bite, N a nibble, L lands a fish, S is a start. Scripts add `still` and use `window.__pier`: `skip(seconds)` runs time without drawing it.

| | |
|---|---|
| ![Waiting for a bite](flyby-pictures/people/waiting.jpg) | ![A brown trout, just landed](flyby-pictures/people/land-morning.jpg) |
| ![By lantern](flyby-pictures/people/land-lantern.jpg) | ![All twelve kinds](flyby-pictures/people/fish.jpg) |

---

## Faces

Chosen by the owner on 2026-12-23. Clearly stylized, never halfway to realistic: halfway is where uncanny lives. What keeps a face from being scary:

- **Eyes** sit just under a soft brow, never in a pit. The lids always rest on the iris; white showing above or below it is a stare.
- **One mask from forehead to chin.** The chin is the end of the jaw, never a lump on it. Thin people get a narrower face, never hollow cheeks.
- **A small, simple nose,** and a short distance from nose to mouth.
- **Age is tone, not grooves:** smile lines, under the eyes, crow's feet and forehead, building up from about 40, with heavier lids and a softer jaw. Carving lines into a face made old people frightening.
- **The whole face turns with the skull,** down to the edge of the jaw. Only the neck underneath twists.
- **Everyone has their own resting face** (`mood.ts`), from the description or picked to suit them. Heads barely lean while idle: a level mouth on a leaning head reads as a smirk.
- The eyes, lips and brows are painted in tiles half a block across, with soft edges.
- **Make-up** is part of the person: lashes, lids and lips, from none to plenty.

How to judge a change to a face: [testing-graphical-games.md](testing-graphical-games.md#judging-a-change-to-how-something-looks).

---

## How it works

1. `words.ts` reads the description. `stylist.ts` turns it into a complete **person**: every measurement, garment and colour.
2. `body.ts`, `head.ts`, `hair.ts`, `wardrobe.ts` and `trimmings.ts` describe that person as smooth shapes, dressed in layers from skin outwards.
3. `build.ts` cuts the shapes into blocks, about 5 mm on a body and 2.6 mm on a face, and keeps only the surface. It wraps them in a light skin that can bend.
4. `skin.ts` draws it. The skin is some tens of thousands of triangles, fewer far away; the shader finds the block under every pixel. Eyes, brows and mouth are painted on live, so a face can move.
5. `puppet.ts` moves the bones. `actor.ts` joins it all up for a game.

Steps 2 and 3 run in the background on up to three workers, so the picture never stops.

| Per person | About |
|---|---|
| Blocks | 90,000 to 190,000 |
| Graphics memory | 1 to 2.3 MB |
| Triangles, close / far | 35,000 to 75,000 / 10,000 to 16,000 |
| Time to make | 1 to 3 seconds each on a slow computer, in the background |

**In a place loaded with `split`,** people are drawn by how big they look, not only how far away they are: the full shape within about 1.7 m, a lighter one to about 7 m, and a third, rougher one beyond that, in mirrors and for shadows. Whoever the sun can't reach throws no shadow. A crowd comes in clumps, so the ones behind the camera are skipped.
| To download | Nothing. The engine is code |

**Light** comes from where they stand: the room's own baked light at three heights, or the Environment Engine's sky outdoors. A game never lights a person separately.

| File | What it does |
|---|---|
| `index.ts` | What a game may use |
| `lineup.ts`, `/people.html` | The lineup page |
| `dice.ts` | Chance that always lands the same way |
| `sdf.ts` | The smooth shapes everything is made of |
| `fabrics.ts` | How each cloth takes light, and the patterns |
| `lexicon.ts` | The everyday, work, faith and uniform words. `words.ts` reads them as its own |
| `sets.ts` | The named sets |
| `outdoors.ts` | The `lake` set, its words, and what the cold adds |
| `ledge.ts`, `car.ts` | Sitting on an edge; getting in and out of a car |
| `angler.ts` | Lets a `Rod` be held by somebody in the scene |
| `tailoring.ts` | Seams, pockets, zips, cuffs, piping, lettering, creases |
| `attire.ts` | Everything pinned, slung or draped on top |
| `headwear.ts` | Head coverings and working hats |
| `bones.ts` | The skeleton, and what each part of the body follows |
| `mood.ts` | What each resting face does. Every one is small on purpose |
| `acting.ts` | What people do when they're directed: feelings, gestures, doings, talking hands |
| `fingers.ts` | The hands with fingers that move |
| `held.ts` | Things in hands, handcuffs, and `Laid`: a thing somebody has let go of |
| `crowd.ts` | A room full of people as one draw |
| `arm.ts`, `wielding.ts` | The judge's arm: its shape, and how it follows the gavel |
| `rehearse.ts` | The film strips and the gallery on the lineup page |
| `figure.ts`, `sculpt.ts` | From a person to something that can be drawn |
| `studio.ts`, `worker.ts` | The background workers. A game calls `openStudio()` first, and what it returns when it closes |

---

## Rules

- **Everyone in a Graphical game comes from here.** No game models a person by hand, and there's no second engine. 3D games are realistic and don't use it.
- **From scratch, for good** (owner). No downloaded bodies, scans, recorded motion or likenesses of real people.
- **Permanent characters are fine, but they're descriptions too.** Crawford's waiters are three sentences and a uniform.
- **Always dressed, always adult.**
- **Look before you ship.** Open the day in the lineup page and check faces, silhouettes and walking. If a face looks wrong at arm's length, change the description.

## Checking

| Check | Catches |
|---|---|
| `npx vitest run tests/people.test.ts` | Words that don't work, people who aren't the same twice, look-alikes, bad sizes, too many blocks |
| `npx vitest run tests/acting.test.ts tests/crowd.test.ts` | Sliding feet, staring eyes, gestures that miss the desk, a crowd over its budget, two sides that don't match, and anybody moving differently from before |
| `npx vitest run tests/wardrobe.test.ts` | A new word that doesn't work, 300 strangers from each set, look-alikes, a layer coming through the one over it, violet in a set, and **Crawford's people changing by a single block** |
| `npx vitest run tests/tackle.test.ts` | A day whose rod or fish isn't the same twice, a kind too heavy to draw, a float without red and white, a sleeve the engine can't make |
| `npx vitest run tests/fishing-people.test.ts` | A hand jumping, a head through a car roof, a foot through its sill, a rod let go at the wrong moment, bare legs in January, the same pair twice in a year |
| `npx vitest run tests/faces.test.ts` | A chin that doesn't turn with the head, staring eyes, odd proportions, everyone wearing the same expression |
| `/people.html?day=…` | Anything that looks wrong. Add `&shot&face` for faces only, then `&yaw=60` for turned, `&talk=1`, `&smile=1`, or `&blink` for shut eyes |
| The game itself | How they sit, walk through doors and take the light |

### The lineup page

`npm run dev`, then `/people.html`. Put these in the address, joined with `&`:

| Option | Does |
|---|---|
| `day=default` | The guests in that day file, exactly as the game makes them |
| `w=man, 60s\|woman, tall` | People from descriptions |
| `seed=lilac`, `n=12`, `from=20` | Strangers: which crowd, how many, starting where |
| `face` | Faces only, a picture each |
| `only` | Makes just the heads. Much quicker |
| `set=court` | Dressed from a named set |
| `set=lake&cold=0.9&wet=1` | Dressed for the weather |
| `rows=2` | In two rows |
| `yaw=60` | Turned |
| `gait=walk` or `gait=sit` | Walking or sitting |
| `smile=1`, `talk=1`, `blink`, `blink=0.45` | Expressions; `blink` alone is shut eyes |
| `black` | Silhouettes |
| `far` | The lighter version used across a room |
| `show=1` or `show=2` | Colour alone, light alone |
| `act=slam&strip=8` | A gesture as a film strip, one person to a row. Several: `act=nod,shake`. One moment: `k=0.4` instead of `strip` |
| `feel=angry&much=0.8` | A feeling, or one for each person: `feel=angry,grief` |
| `hold=folder`, `keep=applaud`, `bound` | Things in hands, things that go on, handcuffs. Lists work here too |
| `route=in&haste=1&strip=9&to=3` | Walking in, from 0 to 3 seconds. Also `turn` `corner` `short` `back` |
| `gait=ledge&rod`, with `pull=0.8` or `wind` | On an edge with a rod, with a fish on it, winding |
| `route=down` or `up`, `route=out` or `into` | Sitting down on an edge and getting up; out of a car and back in. `door=-1` is the other side |
| `hold=rods&also=tackle box&kit=friday` | Carrying two things, in that day's colours |
| `pair&keep=embrace` | Two by two. `apart` and `facing` place them |
| `table=0.76`, `gait=sit`, `talk=1` | With any of the above |
| `view=face`, `tall=0.7`, `mid=1.3`, `yaw=60` | The camera for all of these: how much it sees, how high it looks, from which side |
| `shot` | One still picture for a script. `window.__ready` says when, and `window.__stats` gives blocks and triangles |

---

## Adding to it

Add it here, not in a game, so every game gets it. The tests read every word it claims to know, so a new one is checked by itself.

| To add | Where | Then |
|---|---|---|
| A word for something it can already do | `words.ts`, beside its kind | Nothing |
| A colour, hair colour or eye colour | The lists at the top of `words.ts` | Nothing |
| A fabric or a pattern | `FABRICS`, `PATTERNS` in `fabrics.ts` | It becomes a word by itself |
| A haircut | `CUTS` in `hair.ts`: thickness, hairline, fringe, sides, bun | It becomes a word by itself |
| A garment, hat or shoe | Its kind and shape in `wardrobe.ts`, its word in `words.ts` | A hat also needs a line in `PRESS` |
| Jewellery, glasses or a bag | `trimmings.ts`, and its word | Decide what happens when they sit |
| A whole outfit in one word | `whole(…)` in `lexicon.ts` | Look at it on two builds, standing and seated |
| A badge, bag, strap or drape | `WORN` in `attire.ts`, its word in `lexicon.ts` | Look from the front and from 6 m |
| A working hat or head covering | `HEADWEAR` in `headwear.ts` | `COVERS` if it hides all the hair, `PRESSES` if it flattens it |
| A pocket, stripe or trim | `Detail` in `tailoring.ts` | Then any garment can ask for it |
| A way of dressing for a set | `COURTLY` in `sets.ts` | The tests try every choice in it |
| A resting face | `MOODS` in `mood.ts`, and its word | Keep every number small |
| A feeling | `FELT` in `acting.ts` | Look at seven strangers at once: `?feel=…&view=face&tall=0.7` |
| A gesture | `GESTURE` in `acting.ts`: a few moments, each saying how the body stands and where the hands are | Look at a strip from two sides |
| Something to hold | `MAKE`, `GRIP`, `RESTS` in `held.ts`, `CARRY` in `acting.ts` | Hand it over and see it land |
| A way of dressing | `LOOKS` in `stylist.ts`: one idea, how likely, which ages | Strangers start wearing it |

**A new way of dressing or a new roll of the dice changes everybody who was only half described, on every day.** Look at every day file's guests afterwards.

## Traps

Things that already went wrong once.

**Shapes**
- **Never feed an angle to noise.** It jumps from +180° to −180° somewhere, and leaves a ragged ridge there. Use its sine and cosine.
- **A layer needs room.** Where two sit closer than a block apart, the lower one shows through as specks. Give the outer one more.
- **Short hair takes its scalp from the real head.** With a scalp of its own, skin poked through. Big hair doesn't, or an afro grows a visor.
- **Beards grow from the big shapes of the face only.** In `head.ts`, a new big shape goes above the `forms` line and a detail goes below it.
- **The chin belongs to the skull's bone,** not the neck's (`weigh` in `bones.ts`). Otherwise a turned head leaves its chin behind.
- **Two limbs that touch while being sculpted would fuse.** `torn` in `build.ts` cuts them apart; that's also why everyone is sculpted with their arms and legs a little open.

**Clothes**
- **Anything worn closed holds in what's under it, and anything open hangs as loosely** (`layered` in `wardrobe.ts`). A loose shirt once came out through a jacket's waist.
- **Beyond 4.4 m people switch to a lighter shape, and thin things vanish.** So badges, passes and buttons are also painted on the cloth beneath them (`stain` in `attire.ts`).
- **`turn` spins the space, not the shape,** so its angles are the opposite of the way the shape should face.
- **Brows are painted over whatever is at their height.** A brim has to stay above them, and a face mask can't be done.
- **Nothing may lie across the arms.** A cape or poncho tears when they move. The agbada is a very wide shirt with bell sleeves instead.
- **Something pinned must follow the same limb as the cloth it's on,** or it slides off when the person sits.

**Faces**
- **Soft light on a face comes from reading its slope over a wider patch** (`gentle` in `build.ts`). Without it every block catches light alone and skin looks pitted.
- **Dark dirt along a hairline is shadow worked out too close to the hair.** Skin there has a limit on how dark it gets.
- **A smirk is usually a leaning head.** Check the pose in `puppet.ts` before the mouth.

**Acting**
- **`new THREE.Vector4()` ends in 1, not 0.** It once blew everybody's coat two metres wide.
- **Feet are planted in the scene,** not on the body. Moving `person.at` a little makes them step; moving it far makes them appear there.
- **A gesture that uses the table bends them as far as their own arms need,** so tall people bend more. Tell them there's a table (`table()`) or their hands land at 0.76.
- **Somebody sitting back from a table needs its distance too:** `table(0.75, 0.55)`, in metres from their feet to its near edge. Without it their hands work in the air in front of it. Somebody with no table before them, like a lawyer past the end of one, gets none: `write` then brings a notebook.
- **Cloth across the armpit is only drawn for people who act.** Nobody else lifts an arm that far.

- **Never blend two arm poses that are nearly opposite.** The arm flips over halfway. Keep the hand's weight at 1 and move the place it's reaching for.
- **A limb still fading out of a seat bends somebody who is already standing.** Let go of the edge before the hips leave it.

**Outdoors**
- **A coat with a high collar swallows a scarf** and leaves two strips on the chest. `scarf.over` winds it outside; only `cold` turns it on.
- **Trousers go into wellingtons only when `shoes.tucked` is set,** which also closes the boot over the instep. Boots the colour of the trousers look like the feet of a sleepsuit, so `wrapUp` changes them.

**Crowd**
- **It reuses the ordinary skin shader by rewriting its text** (`mod` in `crowd.ts`): `uPaints[…]` becomes a look-up. Never put one square bracket inside another in `skin.ts`.

**Your own hands, rods and fish**
- **Keep an elbow about as bent as it was carved.** Straighten one fully and its sleeve tears. When a hand has to reach, move the shoulder, which nobody sees: `REACH` in `firstperson.ts`.
- **A loose cuff hides the hand.** From your own eyes you look straight down the sleeve, so wide coats have narrower mouths here than on a body.
- **A glove is a slightly fatter hand cut short,** not a hand with holes for the fingers.
- **`speck` gives 0 to 1 and `noise` gives −1 to 1.** Mixing them up put every spot of every fish in tidy rows.
- **A `Supple` must draw the same shapes in the same order every frame.** Something that isn't there yet is drawn with no length.
- **Lamplight needs a grid** (`s.grid` in the place's builder). Without one, anybody standing in a place outdoors stays dark beside its lamps. Hands, rods and fish work it out from the lamps instead, with no shadows; whole people don't.
- **A block sculpture this fine has to be loaded early.** Arms, rod and fish are carved in the background and simply aren't there until they're `ready`.

**Code**
- **The comment `// end of the block` in `skin.ts` is used by the code,** and so is the start of that block, `{ vec4 at = uAt`. `trimMaterial` cuts there to draw glasses and jewellery. Move it, and they break.
- **Resting faces have dice of their own,** so changing them never re-rolls anyone's clothes. Do the same for anything new.
- **The lineup page must use the game's own ids** (`crawford-<id>-<last name>`), or it shows slightly different people.
- **At most 40 materials on one person,** and 65,535 small groups of blocks. Past either, the engine stops with an error.

## Good to know

- Thin things (spectacles, chains, cane, bag handles) are smooth little shapes, not blocks. A block is too thick for them.
- Coats and skirts follow the legs. When somebody acts, their hems also lag behind and swing through.
- **Never tried:** a real graphics card, Safari, Firefox, and people outdoors in a real game.
