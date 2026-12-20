# The Daily Folder — game design

This is the source of truth for the *game*: the daily loop, the games, how they plug into the two OSes, and tone. The two OSes are the stage; this document is the play. If a decision here changes, log it in `docs/decisions.md` too.

**Status (alpha):** the daily loop works end to end, and three games, **Sorts**, **Chesser** and **Autocomplete**, are built and playable on both OSes. Scoring, rotation and the daily feed are not built yet (see "Not built yet" at the end).

## The idea in one breath

Inspired by Krillion (seven open-ended prompts a day, rarer answers score higher) and NYT Games. The laughter comes from comparing answers with friends. The twist: **your submission is your folder.** Nobody types into an answer box. You rename, move, edit, create and delete files, and the scorer reads the folder. The best games make the fake OS part of the puzzle.

## The daily loop

1. **Arrival.** At local midnight a new day starts. On the first visit of the day, that day's files drop into **Tasks**: plain task files and one file per game in today's lineup. The OS announces it: a balloon ("This day's files are here.") on GlassPanes, a notification on Fruit X.
2. **Play.** The player opens each game file from Tasks. Each game opens in its own window; the puzzle games also use the file browser, the text editor and the Trash.
3. **Finish.** Work goes into **Finished** (some games, like Sorts, are read wherever their folder is).
4. **Submit.** In the browser, at submitfolder.org, press Submit Folder. Only then are results tallied and shown. The site shows a shareable emoji grid; the day is saved to history; Tasks and Finished are emptied.
5. **Look back.** All-time stats and every past day live in the settings app: About System (Fruit X) and System Properties (GlassPanes).

**Target length: under 30 minutes a day** for the whole lineup. Each game has a soft budget of 3–5 minutes so no single game eats the day.

## The lineup

**Six games a day: 2 3D, 2 Graphical, 2 Puzzle**, drawn from a **rotating pool** (not the same six every day). Every day is a shared experience: everyone gets the same six games and the same puzzles.

Rotation is not built yet. For now the day file lists which games appear (`games` field); Sorts, Chesser and Autocomplete exist so far.

## The three classes (internal blueprint, never shown to players)

These are how games are described internally so each new game doesn't need its vision re-explained. Players never see the class.

**The tonal contrast is the point:** the OS around a game is from 2002 or 2009; the game inside is modern, as if from 2026. The window frame, title bar and menus belong to the OS; everything inside belongs to the game, and neither style leaks into the other.

### 3D
Scoped games with spatial, photorealistic, detailed graphics: the most ambitious class.
- **Competitive and even.** No power-ups, upgrades or progression. Customization is cosmetic only (design your bow, your car's paint, your target) so the game represents the player.
- **Spatial control comes first.** Easy, forgiving controls: arrow keys/WASD for driving, a trackpad crosshair that never frustrates for aiming.
- **Detail that impresses for a web app:** realistic lighting, reflections, refraction, blown leaves, waving grass, smoke. Don't hold back on the player's computer resources more than necessary.
- Usually a home screen and a customization menu.
- **Weather** for outdoor worlds: snow, rain, sleet, hail, sun, cloud, thunderstorms, following realistic seasonal odds, visibly affecting the world and the ground. **Weather is seeded by the date, never the player's location**, so everyone gets the same conditions (fairness, and no real-world data).

### Graphical
2D games with exceptional attention to detail (Krillion is the reference).
- Colour, animation, modern design, gamified interface.
- **Animations are crucial:** dramatic transitions, light sequences, lively UI.
- **Cohesive theme:** name, icon, game and interface all point at one world (Krillion is all deep sea: the boat, the depth meter, "rarer answers sink deeper", DIVE).
- Modern, lived-in, refined, iconic. Hype fills in for the third dimension.

### Puzzle
Minimalist, modern, sleek (Wordle is the reference).
- Upscale and unobtrusive: neutral cream, white, grey and black for most of the interface; **one signature element** (shapes, key colours, an animation) becomes the game's image. Take the idea, never another game's look: no copied colour sets or tiles.
- **They lean on the OS more than the other classes.** Sorts is the model: the puzzle is played in Seeker / Pane Explorer and the text editor.

## Rules for every game

- **Original.** Mechanics can be familiar genres; names, art, colours and copy are our own.
- **OS-independent.** A game uses only the shared file system, its saved state and the day's puzzle data. It never asks which OS is running. The shell hands it a `GameHost` (file browser name, Trash name, how to reveal or open a folder, whether sounds are on).
- **Installed everywhere, playable only from today's file.** Every game is a program on both computers: `Sorts` in `/Applications` on Fruit X, `C:\Games\Sorts.exe` on GlassPanes (each computer sees only its own copy). **Opening the program never starts a game:** it shows an Open dialog filtered to the game's own files, starting in Tasks. Only today's file has anything to play. No practice rounds, no playing favourites.
- **One file type per game.** Each game owns an extension (`.sort` for Sorts; planned: `.chsr` Chesser, `.arch` Archery, `.rkt` Rocketry). The file shows the game's document icon (each OS's own style: a page with the app's icon on it). **Double-click opens the game.** Get Info / Properties say what opens it, and Open With offers it.
- **Game files are binary to everything else.** The file names its game and day in an encoded mark; text editors see gibberish (Fruit X's InText refuses the type; GlassPanes' Scratchpad shows the noise, as a 2002 editor would).
- **State lives in the game, not the file.** Each game's state is saved per game per day (`src/games/state.ts`). Every copy of a day's file opens the same game, and leaving never loses progress (a race resumes with 3-2-1; a finished game still says it's finished). Duplicating files to cheat is pointless.
- **The file's badge tells the truth about progress:** no badge (untouched), a grey ring filled to how far you've got (never how well), a green check (done). Each OS draws its own badge.
- **Save Game:** games with an end state are saved with File ▸ Save (greyed until the game is finished) or the game's own Save button. **Saving writes the result into the game file itself**, encoded, and never makes a new file (unless the original is gone, then it goes to Finished). The badge turns into a check only once *that* file holds the save. The player puts the saved file in Finished before submitting. Sorts is the exception: its folder is the answer, so there is nothing to save.
- **No verdict until submission.** Games may show what physically happened (where the arrow landed) but never a score, grade, "correct" or ranking. They end with a neutral line ("You're done with all five chessboards. Save the game and exit."). Results are tallied dramatically only at submitfolder.org.
- **Every drag has a non-drag way** (menus, Move To, cut/paste), so phone shells stay possible later.
- **Reuses code; changes data.** Game code is written once; each day is only data. A game's puzzle data has a typed schema and a validator; `tests/days.test.ts` refuses a day file whose game data doesn't validate.
- **Cheating isn't designed around.** In-world editing is impossible; DevTools-level cheating exists in every web game and isn't worth fighting.

## How a game plugs in (the contract)

```
src/games/
  types.ts        GameDef, GameHost, Ticket, TicketBadge, DayGames
  registry.ts     GAMES: every installed game (name, class, window size, badge(), lazy view)
  tickets.ts      game files: ticketContent(), parseTicket(), ticketOf()
  state.ts        per-game, per-day saved state (useGameState)
  seed.ts         drops today's game files into Tasks
  <game>/         data.ts (schema + validator), logic.ts (file system work), the view, art, sounds, CSS
src/core/fs.ts    GameId, GAME_FILE_TYPES (name, extension, kind), the program nodes
src/shells/fruitx/apps/games/gameApps.tsx       hosts every game as a Fruit X app
src/shells/glasspanes/apps/games/gpGames.tsx    hosts every game as a GlassPanes program
```

Games with a Save step also give `GAMES` a `save: { can(day), run(day, fileId) }`; both shells then add File ▸ Save (⌘S / Ctrl+S) with that enabled rule. Results go into the file with `withSaveData()` and come back with `readSaveData()` (`tickets.ts`).

To add a game: add its id to `GameId`/`GAME_IDS`/`GAME_FILE_TYPES` and its program size in `fs.ts`; add it to `GAMES`; write `src/games/<id>/` (data, logic, view); add a validator to `seed.ts` and `tests/days.test.ts`; draw its icons in both icon sets (`sorts`, `doc-sorts` pattern); add Help topics in both shells. Both shells pick up the rest (programs, menus, Open dialog, file association, badges, Start menu ▸ Games).

## Sorts (built)

**Class:** Puzzle. **File:** `Sorts.sort`. **Icon:** a kraft cardboard bin with a paper scroll leaning out, tied with a cinnabar ribbon. Glossy and detailed on Fruit X, chunkier and outlined on GlassPanes.

**Signature:** four ribbons, Cinnabar, Moss, Ink and Brass, one per group, braided under the wordmark.

**How it plays.** Double-click `Sorts.sort`. The window opens with a short ceremony (the letters rise, the bin arrives, its flaps open, a scroll unrolls with three steps) and one button: **Unpack today's Sorts**. Clicking it rolls the scroll back into the bin, sixteen paper slips burst out, the flaps close, tape seals it and an UNPACKED stamp lands. Meanwhile it makes, in Tasks:

```
Sorts for December 19        (or "Sorts for Day 132" once days are numbered)
├─ Group 1 … Group 4         folders with their ribbon tied on (custom folder icons)
└─ Slip 01.txt … Slip 16.txt one item each; order seeded by the day, so everyone's Slip 07 matches
```

The player opens each slip and moves it into a group folder. **Done means every group folder holds four slips.** There is no Save. Reopening the file shows a live view of the folder: each group's slips as paper chips, loose slips, "7 of 16 slips sorted", and Show in Seeker / Pane Explorer. Clicking a group opens it; clicking a chip reveals that slip. When every group holds four, a bow ties the braid and the window says "Every group holds four." It never says whether a group is right.

**Edge cases.** Slips and groups carry a hidden mark that copies don't inherit, so they're found wherever they're moved or renamed, and copies never count. Folder in the Trash: "Put Back". Folder gone for good: "Unpack Again" (a fresh folder, all slips loose). A file from another day: "These Sorts expired at midnight." Reduced motion skips the animations.

**Puzzle data** (day file, `games.sorts`): four groups, each with a name (shown only after submitting, later) and exactly four unique items.

```json
"games": { "sorts": { "groups": [
  { "name": "Things with shells", "items": ["Turtle", "Taco", "Pistachio", "Snail"] },
  { "name": "___cake", "items": ["Pan", "Cup", "Cheese", "Sponge"] },
  { "name": "Keys on a keyboard", "items": ["Shift", "Escape", "Tab", "Enter"] },
  { "name": "___board", "items": ["Snow", "Skate", "Dash", "Clip"] }
] } }
```

## Chesser (built)

**Class:** Puzzle, with a dark theme. **File:** `Chesser.chsr`. **Icon:** a glassy black-and-white board in perspective, a dark metallic knight in side view, and a glossy amber "!" above it.

**Signature:** amber, used for your move, the "!" and the buttons, against charcoal, porcelain squares and gunmetal pieces. The piece set is original (modern, geometric), drawn in `pieces.tsx`. The type is Instrument Serif and Inter.

**How it plays.** The **start page** is the show: a glass board assembles tile by tile in 3D, a knight hops in along an L, and the "!" lands. Then **Begin** (or **Resume · Board 3 of 5**). Each of the **five boards** is quiet and minimal: "Find the best move." plus whose turn it is ("Black to move"), with the board turned to the side to move. Click a piece to see its legal squares (or drag it), with promotion handled. **Undo** is available until **Continue**, which locks the board in for good. The last one says **Finish**. The **finish page** deals the five boards in as a fan of mini boards, lists every move (each row expands to show the board with the move as an arrow), and says "Save this Chesser file to finish." **Save Chesser** (or File ▸ Save) writes the moves into the file. It never says whether a move was good.

**Rules engine:** chess.js (BSD-2-Clause), for legal moves, check and notation.

**Puzzle data** (day file, `games.chesser`): exactly five boards, each a position (FEN) and its one best move in UCI (`"e4f2"`, `"e7e8q"`). The validator checks every position is legal and every best move is playable. The sample boards in `default.json` are original mate-in-one positions, each checked to have exactly one mating move.

```json
"games": { "chesser": { "boards": [
  { "fen": "r5k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1", "best": "a8a1" }, …
] } }
```

The feed can later draw real positions from the public-domain (CC0) Lichess puzzle database.

## Autocomplete (built)

**Class:** Puzzle (the edgy one). **File:** `Autocomplete.acmp`. **Icon:** a black glass tile with a blue chat bubble holding a text cursor and the ghost of the rest of a word.

**Signature:** three ghost bubbles waiting above the composer while a thin clock drains. The look is a modern dark desktop messenger of our own: true black, your bubbles blue, theirs graphite.

**How it plays.** The start page types "Auto" and autocompletes the rest. Then come **three chats**, one after another, listed in a sidebar where later chats stay locked until you reach them:
1. **Warmup (30 s):** the chat opens on about ten messages of history, with *"Angeline will start texting you in 30 seconds"* and the chat's goal. This is the time to learn how they text.
2. **Turns (15 s each):** they send a burst of messages, and your three suggested replies appear as soon as they start. The message that sets up the question lands first, then about four more, the last one landing with about five seconds left. Pick with the arrow keys and Enter, 1/2/3, or a click. Scrolling back up is allowed while the clock runs.
3. **Out of time:** autocomplete sends the highlighted middle suggestion ("Sent by Autocomplete" appears under it).
4. **Ending:** "typing…" appears, vanishes, and leaves "Delivered". On to the next chat.

After the third chat, the finish page lists the chats (each one rereadable) and asks you to save. **It never says how anything went.**

**Reading people:** every suggestion means well, and they differ only in voice: caps, punctuation, emoji, slang, length, and whether they remember what was said. Characters never say you blew it. A pick's `mood` quietly switches later bursts to their `cool` versions (shorter, flatter, fewer emoji). Rare parody branches let someone lose it ("mf am i gay why are you responding like that"). The joke is always on the character, never on a group of people.

**Time and leaving:** wall-clock. The clock keeps running while you're away (window closed, tab hidden, or the browser not in front). When a clock runs out while you're away it causes **one** thing (the warmup ends, or autocomplete sends one reply), and then everything waits until you're back.

**Puzzle data** (day file, `games.autocomplete`): three chats. Each has `people` (id, name, colour), a `goal`, a `history`, a `start` turn and `turns`. A turn has a `burst`, an optional `cool` burst and exactly three `options`; each option has `text`, `next` (a turn id or `null` to end), `mood`, and an optional immediate `reply`. Paths may merge. The validator checks every branch exists, nothing loops, every path ends within 10 turns, and every burst (reply + burst) fits the clock (7 messages at most). `default.json` holds three original sample chats: Angeline (gushing), Marcus (dry), and a group chat (Priya, Jo, Sam).

Later (not built): chats that overlap (a second thread pinging you mid-conversation).

## Planned games (named so far)

| Game | Class | File | Idea |
|---|---|---|---|
| Racer | 3D | | Best time on three short tracks. Pausing resumes with 3-2-1. Ends: "You are finished racing. Save the game and exit." |
| Archery | 3D | `.arch` | Crosshair aiming; customizable bows, arrows and targets; weather matters. |
| Rocketry | ? | `.rkt` | Not described yet. |

Older candidate ideas (Rare Name, Terminal Hunt, Icon Editor, Recycle Bin, Meta-puzzle) remain possible pool entries.

## Sharing

Results copy as an emoji grid, Wordle style:

```
The Daily Folder · Dec 18 · GlassPanes
🟩🟨🟩📁
Sort 3/4 · Rare Name 1 in 214
submitfolder.org
```

`shareText()` in `src/sites/submitfolder/site.tsx` builds it; each game's scorer supplies its `emoji` and `label` (`registerMode()` in `src/core/scoring.ts`).

## The daily surprise layer (the soul)

Each day is a JSON file in `public/days/` (`YYYY-MM-DD.json`, listed in `public/days/index.json`; `default.json` otherwise). Both OSes read it:

| Field | What it does |
|---|---|
| `notification` | The "files are here" text |
| `tasks` | `[{ name, content, hideExt? }]` dropped into Tasks once per day |
| `games` | Puzzle data per game in today's lineup (`{ sorts: {...} }`); each game seeds its own file into Tasks |
| `number` | The day's number once there's a start date ("Sorts for Day 132"); until then games use the date |
| `wallpaper` | `{ id, name, src, credit }` today's wallpaper (unlocked in the picker afterwards) |
| `stickies` | `[{ id, text, color, x, y, os? }]`; `os` limits a note to `"fruitx"` or `"glasspanes"` |
| `update` | `{ title, notes[] }` patch notes (Software Update / About GlassPanes / System Properties) |
| `aboutEgg` | A joke line in About |
| `loginMessage` | A line on the login / Welcome screen |
| `seasonal` | `{ seekerHat, snowOnLogo }`; `seekerHat` also hats the GlassPanes Start logo |

The idea is NYT Games plus Google Doodles: a new wallpaper, "Happy last day of finals" on a sticky note, a fake update with patch notes ("Bliss has been updated to Bliss Premium™").

## Tone

- Affectionate parody of 2002 and 2009 computers: the details are the jokes (the balloon in the corner, the click when a page loads, the Turn Off dialog draining the colour). The games inside are deliberately modern.
- Real behaviour, real reasons: an error or a greyed item always tells the truth in-world ("These Sorts expired at midnight.").
- Funny, never mean; no real brands; nothing that dates badly.
- Puzzles should make a classroom laugh together; the reveal of what *others* answered is the payoff.

## Not built yet

- **Scoring and the reveal.** No game scores yet; submitfolder.org records the folder as before. The dramatic tally happens there later.
- **Rotation and the daily feed.** An orchestrator will write each day's file (lineup + puzzle data) against each game's schema. Notes for then: a game that always lands every other day would only ever run on one OS (the OSes alternate daily); avoid repeats on consecutive days; each class needs 3+ games for a real rotation.
- **The other games**, the Save dialog flow for games with an end state, and per-game authoring guides.
- **Backend** for player comparisons (Supabase?) and how rarity works offline.
- Day numbering: no inception date yet, so no "Daily Folder #N" until launch.
- Phones: desktop-only for now; phone shells are a possible later surprise.
- Anti-peeking: a static site can't hide tomorrow's puzzle; accepted for now (Wordle had the same problem).
