# Making a game, from idea to "this is great"

The whole process for one game. Follow it and you shouldn't need to ask the owner anything before building.

1. This page: the process, the brief, the defaults, and what "finished" means
2. [game-classes.md](game-classes.md): how to build each kind of game. Graphical games also follow [graphical-style.md](graphical-style.md)
3. [games.md](games.md): the rules every game follows
4. [building-games.md](building-games.md): the code steps
5. [daily-content.md](daily-content.md): the puzzle data

## When to start

- **Build** when the owner says so, or gives a full description of a game. Don't ask permission again.
- **Don't build** while an idea is still being talked through. Help shape it instead.
- **The one thing only the owner supplies is the idea:** roughly, what the player does. Everything else has a default below.

**When something is missing or unclear, don't ask. In order:** use what the owner said → the rules in `games.md` → the class guide → the defaults below → your best judgement. Write down what you chose and tell the owner at the end.

The only reasons to stop and ask: the request breaks one of the rules that never bend, costs money, or can't be undone.

## Step 1: Fill in the brief

Do this before any code, and post it in chat as you start, so the owner can redirect you without holding you up.

| Decide | If the owner didn't say |
|---|---|
| **Name** | One or two friendly words that say what you do. Not an existing game |
| **Class** | Use the test in `game-classes.md` |
| **The rule, in one sentence** | If you can't write it, the idea isn't ready. Say so |
| **Signature moment** | The thing worth a screenshot. Pick one |
| **Signature element** | One colour, shape or motion no other game uses |
| **Theme and mood** | Follows from the rule. It must contrast with the games already built |
| **Rounds and length** | 3–5 minutes in total. Five rounds is a good default |
| **Controls** | Mouse and keyboard both work. Every drag has another way |
| **Clock** | None, unless thinking forever spoils it |
| **Undo** | Yes until the player confirms, never after |
| **Attempts** | One a day. Progress survives leaving |
| **What happens on leaving** | It waits. In real-time games it pauses, then resumes with 3-2-1. Autocomplete's running clock is a deliberate exception |
| **What "finished" means** | Every round confirmed |
| **Closing line** | Neutral: what's done, then "save this file". Never how well |
| **Saving** | File ▸ Save into its own file. Only skip it if the folder itself is the answer |
| **What's saved** | The day, a format version, and the raw facts of every round |
| **What changes daily** | Only data, or a seed made from the date |
| **File extension** | Three or four letters from the name, not one people know |
| **Icon** | One object, instantly readable at 16 pixels, drawn twice: glossy for Fruit X, chunky and outlined for GlassPanes |
| **Type** | A display face with character plus a plain one, openly licensed, not already another game's signature |
| **Sounds** | Four to eight, synthesized: start, main action, confirm, finish, save |
| **Difficulty** | Most people finish; few do it perfectly |
| **Sample puzzle** | One original, checked, and good enough to actually enjoy |

**Then look for the holes.** For every idea, answer:
- How would someone cheat by copying, reopening or waiting? Close it if it's cheap to.
- Can the player tell how they did before submitting? Remove it.
- What makes the best answer too obvious?
- What if they leave halfway, delete the file, or midnight passes?
- What will friends argue about?

## Step 2: Build in this order

1. **Logic and data,** with tests. No looks yet.
2. **One full round,** ugly but playable. If it isn't fun now, fix the design before the art.
3. **The look of the main screen.** Get one screen beautiful, then match the rest to it.
4. **Start and finish pages.**
5. **Every other state** (listed below).
6. **Motion and sound.**
7. **Icons, Help, sample puzzle.**
8. **Play it from start to finish on both computers.**

(3D starts with controls; see its own order. **Graphical starts with [the Fine Voxel Engine's starter](fine-voxel-engine.md#start-here) and one test picture,** shown to the owner before anything is built on it. People come from [the Character Engine](character-engine.md), described in the day file.)

**Size limits.** The computers run on anything from 1024 × 700 up. At that size a game's inside is as short as about **565 pixels tall**, whatever height it asked for. Every button the player needs must still fit, so let the main area shrink or scroll. Test at 1280 × 700, not only 1280 × 800.

**Every game handles all of these:**

- [ ] Loading
- [ ] Start, and coming back partway ("Resume · Board 3 of 5")
- [ ] Playing, and waiting between rounds
- [ ] Finished but not saved
- [ ] Saved, and saved in Finished
- [ ] A file from an earlier day ("expired at midnight")
- [ ] A file from a future day
- [ ] Not in today's lineup
- [ ] A copied, renamed, moved or deleted file
- [ ] The window closed or minimized in the middle
- [ ] Reduced motion

## Step 3: Raise it until it's good

"Works" is halfway. Look at real screenshots and be harsh.

- **The five-second test.** Someone who's never seen it knows what to do.
- **The thumbnail test.** Shrink it to a postage stamp. Still recognizable?
- **The lineup test.** Put it beside the other games. If it looks related, change it.
- **The poster test.** Would you stop scrolling for the start page?
- **The first draft test.** Whatever came to mind first (a centred title over a gradient, a purple glow, a card with a border) is what everyone makes. Replace it with something that could only belong to this game.
- **The words test.** Read every line aloud. Short, plain, a little charming. No filler.
- **The details test.** Pick any still corner of the screen. Did someone care about it?

Go round at least twice: look, list what's weakest, fix it, look again.

## Step 4: Prove it

- [ ] Typecheck, unit tests, build, and the screenshot suite all pass
- [ ] Played start to finish in a real browser on **both** computers, with real clicks and keys
- [ ] One deliberate mess: undo, a wrong move, leaving halfway, a deleted file
- [ ] Played at 1280 × 700
- [ ] Graphical games: pictures taken inside the game and really looked at ([how](testing-graphical-games.md))
- [ ] Nothing gives away how the player did
- [ ] Icons, Help, sample puzzle, docs and the session log are done
- [ ] Committed and pushed

## Step 5: Show it

Send the owner:
1. **Screenshots,** in playing order, from a real play-through.
2. **What it's like to play,** in plain words.
3. **What you decided for them,** so anything can be changed.
4. **What you didn't check.** Sounds by ear, other browsers and smoothness usually belong here.
5. **One question at most.**

Expect a round of changes. When the owner reacts, fix it, then write the lesson into this page or the class guide so it's never repeated.

## What this owner wants

Taken from what they've actually said, not guessed.

- **To be genuinely impressed.** The bar for Sorts was "HELL YES I AM REMEMBERING THIS."
- **Show at the start and finish, calm in between:** "simple and sophisticated, minimal and professional during gameplay", with "fun little impressive animations" on the first and last pages.
- **Icons that tell you the game at a glance,** nearly the same on both computers.
- **Creative control is yours.** Examples are "never verbatim".
- **Difficulty from subtlety.** The worry about Autocomplete was that the right answers would be too obvious.
- **Modern above all.** The old computer is the joke; the game isn't.
- **Personality.** Edgy and funny is welcome where it fits.
- **No uncanny people.** Realistic guests for Crawford came out "scary" and were scrapped, after a lot of work. Everyone now comes from [the Character Engine](character-engine.md), as sculpted collectibles. Its first faces were still uncanny, and the owner named each fault: chins, cheeks, necks, hairlines, one shared smirk. [Faces](character-engine.md#faces) is the answer. Show the riskiest visual early, as one picture.
- **The place, before what happens in it.** For Flyby they asked for pictures of the lake from every view as soon as the land was done. They got them, said "It looks stunning. Greenlit.", and it never had to change.
- **Big games are built by several chats.** When a job needs splitting, they mean separate chats they can open and watch, not helpers hidden inside one. Write [an agreement](flyby-agreement.md) first.
- **Compare, then choose.** For a matter of taste, send old and new side by side and wait for the pick. That's how the faces were settled.
- **Nobody should look like anybody else.** "Why don't they have varying body types?" was one of the first complaints.
- **Realistic, modern, fresh.** They love how Teardown's blocks take realistic light, but turned down a version with big blocks, wood panelling and gilt: "it's more 2000s than a 2026 game." They want "way smaller blocks and a far more realistic look". That's now [the Graphical look](graphical-style.md).
- **Clean light.** They spotted patchy, spotted lighting at once in a rough preview. Say when a picture is a preview, and never ship one.
- **An engine is an engine.** While the Fine Voxel Engine was being made they asked "why are you doing the exterior? I asked you to build an engine, is this just a demo?" Say what a test scene is for, and stop dressing it once it has done its job.
- **Do the job that was asked.** If you find a bug while doing something else, note it in the roadmap and stay on task.

**What we don't know yet:** the owner hasn't given detailed reactions to the finished games, so no guide can promise they'll love the next one. Showing work early and writing down each reaction is how this page gets better.

## Worked example

This tests the process: can a whole brief be filled in from one line? The owner has said only a little about Archery. Everything marked * came from the defaults. **It isn't an approved design.**

| | |
|---|---|
| Name, class, file | Archery, 3D, `.arch` |
| Rule | "Six arrows, one target, today's wind."* |
| Signature moment | The camera follows the arrow, and the target shudders as it lands* |
| Signature element | A strip of silk on the bow that shows the wind* |
| Theme | A misty clearing at first light, changed by the day's weather* |
| Rounds | Six arrows at three distances, about four minutes* |
| Controls | The trackpad moves the crosshair; click or Space to draw, again to release* |
| Clock and undo | Neither; an arrow can't be taken back* |
| On leaving | Pauses; 3-2-1 on return* |
| Customize | Bow, arrows and target; looks only |
| Changes daily | Weather (from the [Environment Engine](environment-engine.md)), wind and distances, from the date |
| Saved | Where each arrow landed, the distance and the wind* |
| Closing line | "That's all six arrows. Save this Archery file to finish."* |
| Holes closed | Leaving can't retry an arrow; no points shown on the target; the wind is the same for everyone* |

Nothing was left blank, so it could be built without a question.
