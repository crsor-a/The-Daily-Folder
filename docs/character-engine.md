# The Daily Folder Character Engine

The master reference for everyone in a **Graphical** game: their bodies, faces, hair, clothes and how they move. You describe somebody in plain words. The engine makes them, in the same tiny blocks as the rooms.

| You want to | Read |
|---|---|
| Know what the look *is* | [graphical-style.md](graphical-style.md#people) |
| Build the place they stand in | [fine-voxel-engine.md](fine-voxel-engine.md) |
| See a whole game made with it | [crawford-plan.md](crawford-plan.md) |

**Nobody designs a character.** People belong to one day's puzzle and are never used again (owner). So the engine has no cast, only the means to make one: write ten descriptions in a day file and ten people walk in. Say a lot or a little. Whatever you leave out, the engine makes up.

**The look** (owner's pick): an expensive sculpted collectible. Tall adult proportions, clean planes for the nose, brow and cheekbones, simple dark eyes, great hair, rich clothes. **Never realistic, never uncanny.** The test is whether anybody says "that is scary".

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
| Skin, eyes, hair colour | `pale` to `very dark brown skin`, `ice blue eyes`, `salt and pepper`, `strawberry blonde`, `pastel pink` |
| Hair | 32 cuts: `sharp bob` `beehive` `chignon` `afro` `high top` `slicked back` `quiff` `receding` `bald` … and 8 beards |
| Clothes | Suits, shirts, knitwear, dresses, kaftans, skirts, jackets, coats, capes, aprons |
| How they're cut | `double breasted` `oversized` `cropped` `floor length` `one shoulder` `puff sleeved` `belted` `with a slit` … |
| Made of | 23 fabrics: `wool` `vicuña` `velvet` `satin` `fur` `feathers` `sequins` `quilted` `crocodile` `cable knit` … |
| Pattern | 17: `chalk stripe` `houndstooth` `herringbone` `leopard` `marble` `polka dot` `colour block` … |
| Colour | 89, from `oxblood` to `pistachio` |
| Extras | Hats, glasses, monocle, scarves, stoles, gloves, bags, canes, watches, pearls, earrings, brooches, tiara |
| Bearing | `upright` `stooped`, `glides` `struts` `shuffles` `sashays`, `hands in pockets`, `arms folded`, `hand on hip`, `fidgety` |
| Resting face | `friendly` `amused` `cheerful` `aloof` `stern` `thoughtful` `shy` `weary` `sceptical` `composed` |

The full list is in `src/people/words.ts`. To teach it a word, add it there; the tests read every word it claims to know.

**Writing a good one**
- **One bold idea each.** The emerald fur. The very tall man in black leather. Two bold ideas fight.
- **Clothes should agree with what they say.** Somebody whose line mentions vicuña wears vicuña.
- **Differ in outline first,** then colour. Height, width, hair and hem read across a room; a tie doesn't.
- Describe four to eight things. Fewer, and they're a stranger. More, and there's nothing left for luck.
- Modern money, not costume. The owner's words: "upper class but not victorian".

---

## Never the same person twice

- **The stylist** (`stylist.ts`) fills in what you didn't say from 28 ways of dressing, fitted to the person's age, build and colouring. It keeps one bold idea per person, so nothing clashes by accident. The less you say, the more it adds.
- **The same words and id make the same person** on every computer, every time. Nothing is downloaded or stored.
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
- The eyes, lips and brows are painted in tiles half a block across, with soft edges. Judge a change at the distance the game shows people from, in the game's own light, and turned as well as straight on.

## How it works

1. `words.ts` reads the description. `stylist.ts` turns it into a complete **person**: every measurement, garment and colour.
2. `body.ts`, `head.ts`, `hair.ts`, `wardrobe.ts` and `trimmings.ts` describe that person as smooth shapes, dressed in layers from skin outwards.
3. `build.ts` cuts the shapes into blocks, about 5 mm on a body and 2.6 mm on a face, and keeps only the surface. It wraps them in a light skin that can bend.
4. `skin.ts` draws it. The skin is a few thousand triangles; the shader finds the block under every pixel. Eyes, brows and mouth are painted on live, so a face can move.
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
| `sdf.ts` | The smooth shapes everything is made of |
| `fabrics.ts` | How each cloth takes light, and the patterns |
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
| `npx vitest run tests/faces.test.ts` | A chin that doesn't turn with the head, staring eyes, odd proportions, everyone wearing the same expression |
| `/people.html?day=…` | Anything that looks wrong. Add `&shot&face` for faces only, then `&yaw=60` for turned, `&talk=1`, `&smile=1`, or `&blink` for shut eyes |
| The game itself | How they sit, walk through doors and take the light |

## Good to know

- Thin things (spectacles, chains, cane, bag handles) are smooth little shapes, not blocks. A block is too thick for them.
- Clothes don't swing. Coats and skirts follow the legs instead.
- Hands hold or rest. They don't pick things up yet.
- Where two layers sit closer than a block apart, the lower one shows through as specks. Give the outer one more room.
