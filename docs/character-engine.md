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

About 1,250 words in all, in `src/people/words.ts` and `lexicon.ts`. [Adding to it](#adding-to-it) says how to teach it another.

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

- **Always give a set for anyone who isn't at a party,** even if you described all of their clothes. It also turns on the tailoring: seams, pockets, plackets, cuffs, layers that fit over each other, and room for muscle and hips. Without it, clothes are cut the old way, on purpose, so Crawford never changes.
- What the description says always wins. The set fills in the rest.
- **No set uses violet or lilac.** In Gavel that colour belongs to the stamp ink. Anyone can still be given it by name.
- Everything in a set was researched: [court-dress.md](library/research/court-dress.md).

A way of dressing is one line in `sets.ts`, in the engine's own words, with choices in it:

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
| `tailoring.ts` | Seams, pockets, zips, cuffs, piping, lettering, creases |
| `attire.ts` | Everything pinned, slung or draped on top |
| `headwear.ts` | Head coverings and working hats |
| `bones.ts` | The skeleton, and what each part of the body follows |
| `mood.ts` | What each resting face does. Every one is small on purpose |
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
| `npx vitest run tests/wardrobe.test.ts` | A new word that doesn't work, 300 strangers from each set, look-alikes, a layer coming through the one over it, violet in a set, and **Crawford's people changing by a single block** |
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
| `rows=2` | In two rows |
| `yaw=60` | Turned |
| `gait=walk` or `gait=sit` | Walking or sitting |
| `smile=1`, `talk=1`, `blink`, `blink=0.45` | Expressions; `blink` alone is shut eyes |
| `black` | Silhouettes |
| `far` | The lighter version used across a room |
| `show=1` or `show=2` | Colour alone, light alone |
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
| A way of dressing | `LOOKS` in `stylist.ts`: one idea, how likely, which ages | Strangers start wearing it |

**A new way of dressing or a new roll of the dice changes everybody who was only half described, on every day.** Look at every day file's guests afterwards.

## Traps

Things that already went wrong once.

**Shapes**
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

**Code**
- **The comment `// end of the block` in `skin.ts` is used by the code.** `trimMaterial` cuts there to draw glasses and jewellery. Move it, and they break.
- **Resting faces have dice of their own,** so changing them never re-rolls anyone's clothes. Do the same for anything new.
- **The lineup page must use the game's own ids** (`crawford-<id>-<last name>`), or it shows slightly different people.
- **At most 40 materials on one person,** and 65,535 small groups of blocks. Past either, the engine stops with an error.

## Good to know

- Thin things (spectacles, chains, cane, bag handles) are smooth little shapes, not blocks. A block is too thick for them.
- Clothes don't swing. Coats and skirts follow the legs instead.
- Hands hold or rest. They don't pick things up yet.
- **Never tried:** a real graphics card, Safari, Firefox, and people outdoors in a real game.
