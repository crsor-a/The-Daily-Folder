# The Daily Folder — game design

This is the source of truth for the *game*: the daily loop, the rules every game follows, each built game, and tone. The two OSes are the stage; this document is the play. If a decision here changes, log it in `docs/decisions.md` too.

- Making a game from start to finish: [making-a-game.md](making-a-game.md)
- What each class is and how to build it: [game-classes.md](game-classes.md)
- Adding a game to the code: [building-games.md](building-games.md)
- Writing a day's puzzles: [daily-content.md](daily-content.md)
- The plan, and ideas for more games: [roadmap.md](roadmap.md)

**Status (alpha):** the daily loop works end to end, and four games, **Sorts**, **Chesser**, **Autocomplete** and **Pretenses**, are built and playable on both OSes. So are three Graphical games, **Crawford**, **Gavel** and **Flyby**. All seven are in the lineup, but the website [isn't switched on yet](roadmap.md#stage-6-launch). Scoring, rotation and the daily feed are not built yet (see the roadmap).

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

Rotation is not built yet. For now the day file lists which games appear (`games` field).

## The three classes

Every game is **Puzzle** (think), **Graphical** (feel) or **3D** (do). It's an internal blueprint that players never see. What each one is and how to build it: [game-classes.md](game-classes.md). Graphical games share one look, [very small blocks under realistic light](graphical-style.md); only 3D games are fully realistic.

## Rules for every game

- **Original.** Mechanics can be familiar genres; names, art, colours and copy are our own.
- **OS-independent.** A game uses only the shared file system, its saved state and the day's puzzle data. It never asks which OS is running. The shell hands it a `GameHost` (file browser name, Trash name, how to reveal or open a folder, whether sounds are on).
- **Installed everywhere, playable only from today's file.** Every game is a program on both computers: `Sorts` in `/Applications` on Fruit X, `C:\Games\Sorts.exe` on GlassPanes (each computer sees only its own copy). **Opening the program never starts a game:** it shows an Open dialog filtered to the game's own files, starting in Tasks. Only today's file has anything to play. No practice rounds, no playing favourites.
- **One file type per game.** Each game owns an extension (`.sort` for Sorts; `.chsr` Chesser, `.acmp` Autocomplete, `.prtn` Pretenses, `.crfd` Crawford, `.gvl` Gavel, `.flby` Flyby). The file shows the game's document icon (each OS's own style: a page with the app's icon on it). **Double-click opens the game.** Open With offers it, and GlassPanes' Properties says what opens it.
- **Game files are binary to everything else.** The file names its game and day in an encoded mark; text editors see gibberish (Fruit X's InText refuses the type; GlassPanes' Scratchpad shows the noise, as a 2002 editor would).
- **State lives in the game, not the file.** Each game's state is saved per game per day (`src/games/state.ts`). Every copy of a day's file opens the same game, and leaving never loses progress (a race resumes with 3-2-1; a finished game still says it's finished). Duplicating files to cheat is pointless.
- **The file's badge tells the truth about progress:** no badge (untouched), a grey ring filled to how far you've got (never how well), a green check (done). Each OS draws its own badge.
- **Save Game:** games with an end state are saved with File ▸ Save (greyed until the game is finished) or the game's own Save button. **Saving writes the result into the game file itself**, encoded, and never makes a new file (unless the original is gone, then it goes to Finished). The badge turns into a check only once *that* file holds the save. The player puts the saved file in Finished before submitting; the site is meant to refuse an unsaved game (not enforced yet). Sorts is the exception: its folder is the answer, so there is nothing to save.
- **No verdict until submission.** Games may show what physically happened (where the arrow landed) but never a score, grade, "correct" or ranking. They end with a neutral line ("You're done with all five chessboards. Save the game and exit."). Results are tallied dramatically only at submitfolder.org.
- **Every drag has a non-drag way** (menus, Move To, cut/paste), so phone shells stay possible later.
- **Reuses code; changes data.** Game code is written once; each day is only data. A game's puzzle data has a typed schema and a validator; `tests/days.test.ts` refuses a day file whose game data doesn't validate.
- **Cheating isn't designed around.** In-world editing is impossible; DevTools-level cheating exists in every web game and isn't worth fighting.

## Judging an idea for a game

- **One sentence.** A new player gets the rule from the first screen ("Here's a chat going sideways. Fix it.").
- **One signature moment** worth a screenshot: the scroll unrolling, the knight landing, autocomplete replying for you.
- **No homework.** No long reading, no chores dressed up as a puzzle.
- **Works without feedback.** If guess-and-check *is* the game, it breaks the no-verdict rule.
- **Something to argue about** with friends afterwards.
- **Better if the computer matters,** but not at the cost of the rest.
- **Not just a known genre with a new theme.**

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

## Chesser (built)

**Class:** Puzzle, with a dark theme. **File:** `Chesser.chsr`. **Icon:** a glassy black-and-white board in perspective, a dark metallic knight in side view, and a glossy amber "!" above it.

**Signature:** amber, used for your move, the "!" and the buttons, against charcoal, porcelain squares and gunmetal pieces. The piece set is original (modern, geometric), drawn in `pieces.tsx`. The type is Instrument Serif and Inter.

**How it plays.** The **start page** is the show: a glass board assembles tile by tile in 3D, a knight hops in along an L, and the "!" lands. Then **Begin** (or **Resume · Board 3 of 5**). Each of the **five boards** is quiet and minimal: "Find the best move." plus whose turn it is ("Black to move"), with the board turned to the side to move. Click a piece to see its legal squares (or drag it), with promotion handled. **Undo** is available until **Continue**, which locks the board in for good. The last one says **Finish**. The **finish page** deals the five boards in as a fan of mini boards, lists every move (each row expands to show the board with the move as an arrow), and says "Save this Chesser file to finish." **Save Chesser** (or File ▸ Save) writes the moves into the file. It never says whether a move was good, so checkmate is written as an ordinary check ("Ra1+").

**Rules engine:** chess.js (BSD-2-Clause), for legal moves, check and notation.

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

## Pretenses (built)

**Class:** Puzzle (the lighthearted one). **File:** `Pretenses.prtn`. **Icon:** a red cloth draped over something on a white pedestal with a brass plaque.

**The rule:** everyone knows the word except you, so act like you do.

**Signature:** the red cloth, the only colour in a white, grey and black gallery (the brass plaque aside). Illustrated 2D guests seen straight on. The type is Bricolage Grotesque and Newsreader.

**The guests** are the same every day, with fixed characters: **Ines** collects (severe, bored, enormous glasses), **Theo** reviews (whispers, means it), **Bo** came for the food.

**How it plays.** The gallery lights clunk on one at a time over the title. **Walk in confidently.** In each of **three rounds** all three guests say something oblique about the word, and you say one of **five lines**. Everyone nods. All nine clues and your own lines stay on the wall. Then you type the word onto the plaque and **Engrave it**. Bo reaches for the cloth, it twitches, the lights go down, and "The cloth stays on." Save.

**Rules it lives by**
- **Nobody reacts to what you say.** The nod is identical for the best and worst line, and "Everyone agrees it's the perfect word" is said about any word.
- **The cloth never comes off,** and its shape is the same every day. The piece is *about* the word; it isn't a sculpture *of* it. Never write anything that suggests otherwise.
- Clues are the same whatever you pick, and equally vague in every round. It gets easier only because they add up.
- No clock. You can change your mind until you say a line, or engrave the word. Never after.
- The progress bar counts steps, never points.

**Scoring** (`scorePretenses` in `logic.ts`; never shown in the game, for the submission stage): half for the three lines, averaged, and half for the word. Lines are worth 100, 60, 30, 10 or 0, one of each per round. The word and its synonyms are worth 100, the listed words 70 down to 1 in order, anything else 0. Plurals always count. One slip is forgiven in words of five letters or more, unless it spells another listed word.

## Crawford

**Class:** Graphical. **File:** `Crawford.crfd`. **Icon:** a glass of red wine and a camera flash. The full reference is [crawford-plan.md](crawford-plan.md).

**The rule:** ten guests, ten chairs. Seat each one as they arrive.

**Signature:** the group photo at the end, which shows exactly what you did.

**The guests** are ten people described in the day file, dressed like money, and never seen again. The [Character Engine](character-engine.md) makes them.

**How it plays.** You work the desk of a steak restaurant 41 floors above the river, always at night. The elevator opens and someone very rich crosses the lounge. Ask their name, find it on the tablet, and hear the one thing they want. Then you have **one minute** to look at the table (from inside the room or from above) and pick a chair. Nobody can be moved. After ten, they ask you to take the photograph.

**Rules it lives by**
- **Every guest gets the same reply,** wherever you put them. No verdict.
- **A perfect night is impossible,** and the day checker proves it.
- **The minute is never warned about.** When it runs out, a random free chair is taken and your line changes to "the best seat in the house".
- **Looking away stops the minute** and hides the wish and the table. Coming back counts 3-2-1.
- **The room states facts, never advice:** "Seat 4: back to the window, faces the painting."
- The joke is the money, never anyone's background. Nobody will admit it's in New Jersey.

**Scoring** (`scoreCrawford` in `logic.ts`; never shown in the game): how many guests got their wish, judged at the moment they sat down.

## Gavel

**Class:** Graphical. **File:** `Gavel.gvl`. **Icon:** a gavel on its block. The full reference is [gavel-plan.md](gavel-plan.md); how to write a day of it is [writing-a-case.md](writing-a-case.md).

**The rule:** one case. A day to investigate it, a day to rule on it.

**Signature:** you bring the gavel down, and half the room cheers while the other half falls apart. It's the same size whichever way you ruled.

**Who you are:** the most famous judge in the Continental States, at the Rumour County Courthouse. You never see your own face, only a sleeve and a hand.

**How it plays.** Start the Day, and you're across the street and at your desk. Five minutes with a folder nobody could finish in five minutes, while people burst in to lobby you. Then half a minute to choose **three** people to question or things to look at closely. Night falls on the street in twelve seconds. The next day you walk into a full courtroom, hear both sides, and rule: guilty of which charges, or not guilty and who should be looked at next.

**Rules it lives by**
- **Nobody ever says whether you were right.** The room's reaction has two equal halves, and both families are given the same time on the way home.
- **You can't take notes.** Remembering is the game (owner).
- **No pictures in the folder.** Evidence is a paragraph by an investigator, and which investigator wrote it matters (owner). One face is allowed: the defendant's, on the page you sign.
- **Three Actions, out of about twelve.** Every important fact is given away in at least two places, so no single missed page loses the case.
- **Interruptions stop the clock,** never come in the last minute, and are the same for everyone.
- **Looking away closes the folder** and stops the clock. Coming back counts 3-2-1.
- **Every cutscene can be skipped.**
- **The joke is the institution,** never the people hurt by it. No sexual violence, and no children as victims.
- **Regulars come back.** About fourteen people work in or around the building, always the same, and careful players learn who to trust.

**Scoring** (`score.ts`; never shown in the game): 50 for the verdict. The other 50 is how close the sentence is to what the county would accept if it knew everything, or, for not guilty, who you sent them after.

## Flyby

**Class:** Graphical. **File:** `Flyby.flby`. **Icon:** a red-and-white float under a small plane. The full reference is [flyby-plan.md](flyby-plan.md); how to write a day of it is [writing-a-flyby.md](writing-a-flyby.md).

**The rule:** a plane tows a question across the lake. Answer it before it's gone.

**Signature:** the sky fills with planes fleeing over the mountains, and one comes back dragging a banner.

**Where you are:** on the end of a dock at Lake Willow with a friend and two rods. The two of them, their clothes, the rods, the car and every plane are different each day.

**How it plays.** The two of them drive in, walk down the trail and cast, and then the sky goes wrong. After that it's fifteen banners, five to a catch: Easy in the morning, Medium in the afternoon, Hard at midnight. The day runs on in seconds in between, weather included. Each banner is one of five kinds, always one of each in a catch, in an order that changes daily:

| Kind | On the banner | You type |
|---|---|---|
| Definition | What a word means | The word |
| Who Paid for This? | A message only one sender would pay for | Who sent it |
| Torn | A saying with a hole ripped in it | The missing word |
| In Common | Three words | The one word that links them |
| Where's This? | A flag or an outline | The country |

**Rules it lives by**
- **The clock starts the moment any of the banner can be seen,** and runs for 15 seconds. A float riding along a fishing line is the clock.
- **Enter locks it in, and the plane leaves.** Nobody sits out dead seconds.
- **Out of time, whatever is typed is handed in.**
- **Every answer gets the same reaction,** right or wrong.
- **Looking away loses the banner that's up.** The next one waits for you.
- **No logos and no brands** on a banner, ever.
- **Spelling is forgiven, wrong answers aren't.** One slip in a word of five letters or more is fine unless it spells something else.
- **Nobody ever explains the planes.**
- **Every film can be skipped.**

**Scoring** (`score.ts`; never shown in the game): 4 points for an easy banner, 6 for a medium one, 10 for a hard one, 100 in all. An answer in the first 3 seconds gets all of it, and from there it slides to 70% at the last second. A wrong answer gets nothing.

## Sharing

Results copy as an emoji grid, Wordle style:

```
The Daily Folder · Dec 18 · GlassPanes
🟩🟨🟩📁
Sort 3/4 · Rare Name 1 in 214
submitfolder.org
```

`shareText()` in `src/sites/submitfolder/site.tsx` builds it; each game's scorer supplies its `emoji` and `label` (`registerMode()` in `src/core/scoring.ts`).

## Tone

- Affectionate parody of 2002 and 2009 computers: the details are the jokes (the balloon in the corner, the click when a page loads, the Turn Off dialog draining the colour). The games inside are deliberately modern.
- Real behaviour, real reasons: an error or a greyed item always tells the truth in-world ("These Sorts expired at midnight.").
- Funny, never mean; no real brands; nothing that dates badly. Autocomplete may be crude, but the joke is always on the character, never on a group of people.
- Puzzles should make a classroom laugh together; the reveal of what *others* answered is the payoff.
