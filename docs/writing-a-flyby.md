# Writing a day of Flyby

How to write one day of Flyby's banners, from an empty file to a finished day. You need nothing but this page. Fourteen finished days to copy from are in `banners/`; start with `slipper.flyby`.

| You want to | Read |
|---|---|
| Know what you're making | [The game in a minute](#the-game-in-a-minute) |
| Start now | [The steps](#the-steps) |
| Look up how to type something | [The file](#the-file) |
| Make it good | [The craft](#the-craft) |
| Know what the game will accept | [What counts as an answer](#what-counts-as-an-answer) |
| Use a flag or an outline | [Places](#places) |
| Finish | [The checklist](#the-checklist) |

---

## The game in a minute

Planes fly past towing banners. The player has **fifteen seconds** to read each one, think, and type. There are fifteen banners: five easy, five medium, five hard. Each level has one of every kind, in an order the date decides, the same for everybody.

| Kind | What's on the banner | What the player is asked |
|---|---|---|
| Definition | A word, described sideways | What's the word? |
| Who paid | An advert somebody famous might have paid for | Name the sender. |
| Torn | A saying with a word ripped out | What's the missing word? |
| In common | Three things that all have, or do, the same word | One word links all three. |
| Where | A flag, or the shape of a country | Name the country. |

Easy is worth 4, medium 6, hard 10. Answers in the first three seconds get full marks, sliding to 70% at fifteen. A wrong or blank answer gets nothing. The game never says which were right: that comes after submitting.

## The steps

1. `npm run flyby -- new lake` makes `banners/lake.flyby`. Name it after a word in its best banner. It lists countries nobody has used.
2. Fill in every `???`. Write the hard **Who paid** first: it's the one people will repeat.
3. `npm run flyby -- check lake`. Fix everything under MUST FIX. Read everything under WORTH A LOOK.
4. `npm run flyby -- cold lake`. This shows only the banners. Get somebody who hasn't seen them to answer, or do it yourself the next day. Then fix every banner that could go two ways.
5. `npm run flyby -- check` looks at every day together, and finds anything used twice.
6. `npm run flyby -- put lake 2027-01-14` puts it in that day's file.

| Command | What it does |
|---|---|
| `npm run flyby -- new lake` | A new file to fill in |
| `npm run flyby -- check lake` | What's wrong with it, what could be better, and every answer it takes |
| `npm run flyby -- check` | The same for every day, and anything used twice |
| `npm run flyby -- cold lake` | Only what the banners say. In a terminal it asks you one at a time. The flags and outlines are in `play-shots/flyby-cold-lake.html` |
| `npm run flyby -- cold lake answers.txt` | Compares a file of answers, one to a line, with the day's |
| `npm run flyby -- places` | Every flag and outline by level, and which are used |
| `npm run flyby -- put lake 2027-01-14` | Puts it in that day's file, or in `default`. Refuses if anything's wrong or has flown before |

## The file

```
# slipper
// A note. The game never sees these. Say here why a hard one is right.

## Easy
Definition: A HOUSE MADE OF SNOW = igloo
Who paid: LOST: ONE GLASS SLIPPER. / LEFT PARTY IN A HURRY = Cinderella
Torn: DON'T COUNT YOUR ___ / BEFORE THEY HATCH = chickens, chicks
In common: TREES, CARS, ELEPHANTS = trunk
Where: flag of Canada

## Medium
…

## Hard
…
```

| Type | For |
|---|---|
| `=` | The end of the banner. After it, every answer that counts, with commas between. **The best one goes first**: it's the one shown on the website |
| ` / ` | The start of the second line. Leave it out and a long banner folds itself, usually well |
| `___` | The torn word. Exactly one, in Torn banners only |
| `flag of …` or `outline of …` | A place. It needs no `=`; the game knows the country's names |

A banner is at most **two lines of thirty characters**. Capitals are put in for you. Write answers the way a book would: **ordinary words small, names with a capital**. It matters (see [What counts as an answer](#what-counts-as-an-answer)).

## The craft

**Every banner sounds like something somebody paid to fly over a lake.** Dry, short, sure of itself. It never explains, never winks and never puns for the sake of it.

**The levels**

| Level | Who gets it | How it feels |
|---|---|---|
| Easy | Nearly everybody, in five seconds | Quick and pleased |
| Medium | About half | "I know this…" |
| Hard | A few, but everybody nods when they’re told | "Oh, of *course*" |

Hard means a clever way in, not an obscure answer. If the player has never heard of the answer, it's a bad banner. A baby swan is hard and fair. The capital of a province isn't.

**One clear answer.** For each banner, spend a minute trying to be right with a different answer. If you can, either accept that too or rewrite it. These were all written, answered cold and thrown out:

| Written | What went wrong | Now |
|---|---|---|
| YOU, BUT FOUR MINUTES LATER | Twin. Or "older" | YOUR FACE, YOUR BIRTHDAY, / NOT YOU |
| CARS, KITCHENS, THE EARTH | Plate. But all three have oil | BASEBALL, CARS, THE EARTH |
| FRIENDS, LEND ME YOUR EARS. / THEY WILL BE RETURNED. | Mark Antony. Or, fairly, Van Gogh | FRIENDS, ROMANS, SWIMMERS: / LEND ME YOUR EARS. |
| IN CASE YOU MISSED IT, / I SAID IT THREE TIMES. | The Rosetta Stone. Or Saint Peter | HIEROGLYPHS TOO HARD? / GREEK VERSION BELOW. |

**Definition.** Describe the thing as if you'd never been told its name. A MOUNTAIN ANSWERING BACK (echo) is good. A REFLECTED SOUND is a dictionary.

**Who paid.** The best of the five. Think of the one moment everybody knows about somebody, then ask what they'd need to advertise the next morning: a lost shoe, a cheap horse, a refund.
- Two facts that fit nobody else, one on each line. The second line is where the joke lands.
- They're from history, myth, books or everyday life (the Tooth Fairy counts). Never a living private person, and never anybody's brand or a character a company owns.
- Never use their name or their most famous line word for word. Bend it: I CAME, I SAW, / I RENTED A PLANE.

**Torn.** A saying people know by heart, with the word that matters torn out. Check the wording: many sayings are remembered wrongly. If two versions are common, tear a word they share, or accept both (valour, valor).

**In common.** Three things as far apart as you can find: SHOES, SNAKES, FLAMES. The word should mean something different each time. All three must *really* have it or do it. Look up any you aren't sure of, and put why in a note.

**Mix them up.** Over a day, use at least four of: myth, history, science, nature, books, everyday life, food, sport, music, language. Don't have two banners about the same thing.

**Never:** brands, logos, living private people, politics, anything cruel, anything that needs this week's news.

**Never twice.** No banner, answer or country is ever used again. `check` and `put` both look.

## What counts as an answer

The game forgives how something is typed. It never forgives a different answer.

| Forgiven | Example |
|---|---|
| Capitals, accents, punctuation, spare spaces | `schrodinger` for Schrödinger |
| a, an, the | `the snowman` |
| One or many | `chicken` for chickens, `tooth` for teeth |
| One slip in each word of five letters or more | `cindarella` |
| Numbers as words or figures | `2` for two |
| A title left off or put on, for Who paid | `Ahab` for Captain Ahab |

| Not forgiven | Why |
|---|---|
| A slip that makes another country | Niger is never Nigeria |
| A slip that makes another famous name, when the answer has a capital | Manet is never Monet |
| A slip that makes another everyday word, when the answer is in small letters | `houses` is never horses |

So `Mercury` and `mercury` are checked differently. Use the capital only for a name.

**You still have to write down:** the short name (Caesar), the other name (Santa Claus, Father Christmas), both spellings (valour, valor), and any misspelling that's two letters out and common (`Shrodinger`). `check lake` lists everything each banner takes. An answer should be quick to type: under sixteen letters, or with a short form that is.

## Places

`npm run flyby -- places` lists every flag and outline, its level, and why the rest can't be used. The game won't take:

- **Flags with a near twin** (Chad and Romania, Indonesia and Monaco, Ireland and Ivory Coast). At fifty metres nobody could tell.
- **Flags with sacred words on them.** They shouldn't be towed about for fun.
- **Outlines of countries whose border is argued over.** Their flags are fine.
- **Outlines that are a plain blob, or a scatter of islands.**

Use the country's level from the list. Mix flags and outlines, and mix continents. For the United Kingdom, "England" is wrong on purpose.

Look at the news before you use a country. If something terrible has just happened there, pick another.

### Adding a country

Its name, other names, levels and reasons are one line in `src/games/flyby/places/list.ts`. Its pictures are made by a script, once, on your own computer:

1. Get `svg-country-flags` 1.2.10 and `world-atlas` 2.0.2 from npm (`npm pack`, not `npm install`). Unpack each into its own empty folder.
2. Make a Python environment outside the project with `svgelements` and `shapely`.
3. `python -I tools/flyby/banners/make-places.py <flags folder> <atlas folder> xx`, where `xx` is the country's two-letter code. With no code it makes all of them, which takes about ten minutes.
4. Run `npm run dev` and open `/tools/flyby/banners/sheet.html?as=flag&only=xx`. Put it beside the real flag. Add `&size=230` to see it big.
5. `npx vitest run tests/flyby-banners.test.ts`. All the pictures together must stay under 200 KB. They're at 148 KB.

**Where the pictures come from.** The flags are drawn from svg-country-flags by Hampus Nilsson, whose flags come from Wikimedia Commons (public domain). The outlines are from Natural Earth's 1:10m map (public domain), through Mike Bostock's world-atlas (ISC licence). The list of everyday words is from SCOWL by Kevin Atkinson, through the `wordlist-english` package; `node tools/flyby/banners/make-words.mjs` makes it again.

## The checklist

- [ ] `npm run flyby -- check lake` says there's nothing to fix.
- [ ] Somebody has answered it cold, and every NO has been fixed or argued out.
- [ ] You've tried to be right with a different answer to every banner.
- [ ] Every fact and every saying has been looked up, not remembered. Hard ones have a note saying why.
- [ ] Nearly everybody would get the easy five. Nobody would feel cheated by the hard five.
- [ ] At least four different subjects. No two banners about the same thing.
- [ ] At least one banner somebody will say out loud to a friend.
- [ ] `npm run flyby -- check` finds nothing used twice.
