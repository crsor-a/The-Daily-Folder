# Writing a day

For whoever (or whatever) writes the daily puzzles. Game code never changes from day to day: a day is one JSON file.

## The file

`public/days/YYYY-MM-DD.json`, with its date added to `public/days/index.json`. Days without a file use `default.json`. No comments, no unknown fields.

| Field | What it does |
|---|---|
| `games` | Puzzle data per game in today's lineup. A game that isn't here isn't playable today |
| `weather` | One line that sets the weather in every Graphical and 3D game. See [The weather](#the-weather). Left out, the date picks it |
| `number` | The day's number, once there's a start date ("Sorts for Day 132"). Until then games use the date |
| `notification` | The "files are here" text |
| `tasks` | `[{ name, content, hideExt? }]`, plain files dropped into Tasks |
| `wallpaper` | `{ id, name, src, credit }`, today's wallpaper (unlocked in the picker afterwards). `credit` is required |
| `stickies` | `[{ id, text, color?, x?, y?, os? }]`; colours: yellow, blue, green, pink, purple, gray; `os` limits a note to `"fruitx"` or `"glasspanes"` |
| `update` | `{ title, notes[] }`, joke patch notes |
| `aboutEgg` | A joke line in About |
| `loginMessage` | A line on the login / Welcome screen |
| `seasonal` | `{ seekerHat, snowOnLogo }` |

The spirit is NYT Games plus Google Doodles: a new wallpaper, "Happy last day of finals" on a sticky note, patch notes for something that didn't need patching.

**Lineup goal:** six games, 2 of each class. Nothing enforces this yet, and Graphical has Crawford and Gavel, which are long, so they should never share a day.

## The weather

One line changes the sky, light, ground and air in every Graphical and 3D game that day:

```json
"weather": "thunderstorm"
```

It can change as the day goes on. Each time is the player's own clock, and a change takes 40 minutes to roll in:

```json
"weather": ["fog", "10:00 fair", "17:00 thunderstorm"]
```

And any amount can be adjusted (the full list is in [environment-engine.md](environment-engine.md#the-amounts)):

```json
"weather": "rain wind=14 fog=3"
```

| | Kinds |
|---|---|
| Dry | `clear` `fair` `cloudy` `overcast` `windy` `heatwave` `duststorm` |
| Low and still | `mist` `fog` `frost` (northern lights at night) |
| Wet | `drizzle` `rain` `downpour` `thunderstorm` `hail` `sunshower` (rainbow when the sun is low) `clearing` |
| Cold | `sleet` `flurries` `snow` `blizzard` |

- **Leave it out most days.** The date then picks something that suits the season, the same for everyone. Write a line when the day wants a mood.
- **Day and night aren't set here.** They follow each player's own clock. (Crawford is always half past nine at night, and Gavel keeps a clock of its own. Their weather still comes from this line.)
- **Mind the season.** Snow in July is a joke you can make once.
- **A typo fails the day-file test.** If one ever got through, the game would use the season's weather instead of breaking.

To see a line before using it: `npm run dev`, open `/weather.html`, and type it in. The exact rules are in [environment-engine.md](environment-engine.md#the-weather-line).

## Checking and previewing

```bash
npx vitest run tests/days.test.ts
```

This refuses unknown fields and broken basics, and runs each game's validator. CI runs it too. At run time, a game with invalid data is skipped with a console warning.

There is no "preview a future day" switch yet. To play a day, name the file with today's date, list it in `index.json`, clear the site's local storage (files are dropped in once per day), and open `?os=fruitx` or `?os=glasspanes`.

Everything in `public/` can be read by anyone, tomorrow's answers included. That's accepted for now.

## Sorts

```json
"sorts": { "groups": [
  { "name": "Things with shells", "items": ["Turtle", "Taco", "Pistachio", "Snail"] },
  { "name": "___cake", "items": ["Pan", "Cup", "Cheese", "Sponge"] },
  { "name": "Keys on a keyboard", "items": ["Shift", "Escape", "Tab", "Enter"] },
  { "name": "___board", "items": ["Snow", "Skate", "Dash", "Clip"] }
] }
```

**Checked:** exactly four groups, each named, each with exactly four items, no repeats.

**Up to you:** exactly one full solution. Plant items that seem to fit two groups, then make sure only one arrangement works. Mix kinds of groups (a category, a fill-in-the-blank, wordplay). The player gets no hints and never sees group names while playing, so keep the links fair.

## Chesser

```json
"chesser": { "boards": [ { "fen": "6k1/8/8/8/4n3/8/6PP/6RK b - - 0 1", "best": "e4f2" } ] }
```

`best` is from-square then to-square, plus the piece for a promotion (`"e7e8q"`). The side to move comes from the position.

**Checked:** exactly five boards, valid positions, game not already over, best move legal.

**Up to you:** that the best move really is best, and is the only one. Confirm with an engine, or by listing every mating move. Two of our first drafts had two answers. Mix which side moves, and order the boards from easier to harder. The public-domain (CC0) Lichess puzzle database is a good source.

## Autocomplete

```json
"autocomplete": { "chats": [ {
  "id": "marcus",
  "people": [{ "id": "marcus", "name": "Marcus", "color": "#3f9e6e" }],
  "goal": "Get Marcus to still come to your birthday dinner on Saturday.",
  "history": [
    { "from": "me", "text": "you still good for saturday", "day": "Monday" },
    { "from": "marcus", "text": "shift ends at 6 so ill be there" }
  ],
  "start": "t1",
  "turns": { "t1": {
    "burst": [{ "from": "marcus", "text": "bro" }, { "from": "marcus", "text": "they towed my car" }],
    "cool": [{ "from": "marcus", "text": "they towed my car" }],
    "options": [
      { "text": "nah thats crazy. where’d they take it", "next": "t2", "mood": 2 },
      { "text": "omg noooo 😭 I’m so sorry", "next": "t2", "mood": -2, "reply": [{ "from": "marcus", "text": "yeah" }] },
      { "text": "Ugh, that’s awful. Need a ride?", "next": null, "mood": 0 }
    ]
  } }
} ] }
```

(Shortened: a real chat has a longer history, and every `next` must exist or be `null`.)

- `history` is what the player reads during the 30-second warmup. `day` starts a dated divider. A group chat has several `people` and a `title`. `"me"` is the player.
- `next` is the following turn, or `null` to end the chat. Paths can merge, which keeps branching writable.
- `mood` is hidden and adds up. Below zero, later turns use their `cool` burst. `reply` is what they say straight back.

**Checked:** exactly three chats, at least 3 history messages, exactly three options per turn, every branch exists, no loops, at most 10 turns on a path, and at most 7 messages for a reply plus the next burst.

**The craft (this is the whole game):**
- **Every option means well.** None is rude, taboo or obviously wrong. What works depends entirely on who's reading it.
- **Give each person a texting voice** and hold it: capitals, punctuation, emoji, slang, message length, pet words. Good options match it and reuse their words.
- **Keep options close:** similar length, same intent, different in small ways ("lol" / "lmao", a full stop, "dude" / "babe").
- **Vary where the best option sits.** Position 2 is what gets sent when time runs out, so it mustn't usually be best or worst.
- **Plant details and punish not listening.** They say 7PM; one option assumes afternoon. Bury the detail among other times and names.
- **Put the setup first in the burst,** then about four more messages, any of which might change the best answer.
- **They never say you got it wrong.** They stay polite and go quieter: shorter, fewer emoji, "lol." with a full stop. Someone openly losing it is a rare punchline.
- **About ten history messages,** holding the clues to their voice and at least one fact that matters later.
- **Edgy is fine, cruel isn't.** Swearing and bad decisions are fine. The joke is on the character, never on a group of people. Low stakes only: towed cars, crushes, deposits.
- **Three different people a day,** usually including one group chat.

## Pretenses

```json
"pretenses": {
  "word": "elevator",
  "same": ["lift"],
  "rounds": [ {
    "clues": { "ines": "My grandmother refused, her whole life.", "theo": "I never know where to look.", "bo": "It’s only honest when it stops." },
    "lines": [
      { "text": "And nobody ever talks.", "score": 100 },
      { "text": "There’s always one person who won’t stand to the side.", "score": 60 },
      { "text": "I’ve made real friends waiting for one.", "score": 30 },
      { "text": "They always look bigger in the brochure.", "score": 10 },
      { "text": "I cried at the last one.", "score": 0 }
    ]
  } ],
  "words": ["escalator", "stairs", "stairwell"]
}
```

(Shortened: a real day has three rounds and about 100 words.)

**Checked:** three rounds; a clue from each guest; five lines per round worth exactly 100, 60, 30, 10 and 0; nothing over 72 characters, repeated, or containing the word or a synonym; 60 to 150 other words, none repeated. The game shuffles the lines, so their order in the file doesn't matter.

**The craft:**
- **Every round is equally hard.** Test each: a single round should fit at least five different words. All nine clues together should fit only one.
- **Every line is perfect for some word.** Write each one honestly about something else (escalator, train, tower, wedding). None should sound silly or give the word away.
- **What the scores mean:** 100 fits the word; 60 fits something very close; 30 is loosely related; 10 barely; 0 belongs to a completely different word that this round's clues still allow.
- **Keep the guests in character.** Ines is cold and brief. Theo is precise and says "one". Bo is honest and usually eating.
- **Talk around the word,** about feelings, habits and small embarrassments, never its parts or its definition.
- **Pick everyday words** people have opinions about. Singular, correctly spelled.
- **Rank the list by meaning,** closest first. The first entry is worth 70. Synonyms go in `same`, not here. No need for plurals or misspellings; the game handles them.

## Crawford

```json
"crawford": {
  "party": "Hale",
  "notes": ["Two of this party are suing each other. Both asked for the good wine."],
  "waiters": ["Julian", "Odessa", "Marcel"],
  "groups": [{ "name": "Marchetti", "size": 4, "state": "seated" }],
  "guests": [ {
    "id": "preston", "first": "Preston", "last": "Hale",
    "says": {
      "greeting": "Good evening. There are ten of us tonight. I’m the first nine.",
      "name": "Hale. Preston Hale. It’s on the building. Not this one, a better one.",
      "wish": "The view. I want to be looking right at it. I paid for part of it.",
      "parting": "You’ve been very brave about all this."
    },
    "wants": { "faces": "window" }
  } ]
}
```

(Shortened: a real night has ten guests. `default.json` has a whole one.)

**Guests are in arrival order.** What someone can want:

| `wants` | Means | Chairs |
|---|---|---|
| `{ "faces": "window" }` | A view of the city | 7, 8, 9, 10 |
| `{ "faces": "bull" }` | A view of the painting | 2, 3, 4, 5 |
| `{ "near": "fire" }` | Warm | 1, 2, 10 |
| `{ "near": "door" }` | A quick way out | 5, 6, 7 |
| `{ "near": "vent" }` | Under the air vent | 5 |
| `{ "head": true }` | Head of the table | 1, 6 |
| `{ "beside": "preston" }`, `{ "opposite": "preston" }` | Someone **already seated** | |
| `{ "empty": "beside" }` | A free chair next to them, for now | |
| `{ "any": true }` | "Surprise me." | all |
| `{ "not": { … } }` | The opposite of any of these except `any` and `empty` | |

**Checked:** ten guests with different first and last names; each name line says both names; each wish about a person names them; no line over 150 characters or used twice; 1 to 4 notes; up to 6 other groups. Optional: `wrong`, said after a wrong name.

**Fairness is checked too** (`check.ts`, run by the tests): nobody can please all ten, at least 7 can be pleased, and careful play beats guessing by 2 or more on average.

**The craft:**
- **Put the flexible people late and the fussy ones in the middle.** Early guests should be tempted into chairs someone will need.
- **Seat a feud or a crush early.** A wish about another guest only works once they've sat down.
- **Beside the window is not facing it.** Chairs 2–5 are closest to the glass and have their backs to it. Use that.
- **Notes are vague but true,** so a careful reader gets a hint.
- **Never make a wish about what can be seen outside.** In fog there's no skyline.
- **One idea per line, said aloud.** Nobody explains themselves.
- **Names are modern and moneyed** (Preston, Cosima), not Victorian. Every brand and company is invented.
- **`look` is what they look like, wear and walk like,** in plain words: `"woman, 40s, tall, black sharp bob, huge emerald fur, tiny dark glasses, glides"`. How to write a good one, and every word it knows: [character-engine.md](character-engine.md#describing-somebody). Leave it out and they're a stranger. Changing one word re-rolls whatever wasn't said, so look at them at `/people.html?day=…` after every edit, and before you ship the day.

## Gavel

A case is written as a plain text file in `cases/`, never by hand in a day file. **[writing-a-case.md](writing-a-case.md)** explains all of it, and one command turns the case into the day file's `gavel` block:

```bash
npm run case build voss 2027-01-15
```

## Flyby

Fifteen banners are written as a plain text file in `banners/`, never by hand in a day file. **[writing-a-flyby.md](writing-a-flyby.md)** explains all of it, and `npm run flyby` checks one, quizzes you on it cold and puts it in a day.
