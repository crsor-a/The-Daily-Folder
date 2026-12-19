# The Daily Folder — game design

This is the source of truth for the *game*: the daily loop, the puzzle modes, scoring and tone. The two OSes are the stage; this document is the play. If a decision here changes, log it in `docs/decisions.md` too.

**Status (alpha):** the daily loop works end to end with no puzzle modes. A submission records the day, the files and the streak, then empties Tasks and Finished. No mode is built yet; everything under "Modes" below is a candidate.

## The idea in one breath

Inspired by Krillion (seven open-ended prompts a day, rarer answers score higher) and NYT Games. The laughter comes from comparing answers with friends. The twist: **your submission is your folder.** Nobody types into an answer box. You rename, move, edit, create and delete files, and the scorer reads the folder. The best modes make the fake OS part of the puzzle.

## The daily loop

1. **Arrival.** At local midnight a new day starts. On the first visit of the day, that day's files drop into **Tasks**, and the OS announces it: a balloon ("This day's files are here.") on GlassPanes, a notification on Fruit X.
2. **Play.** The player opens Tasks and works through it with the OS's own tools: the file browser, the text editor, Get Info / Properties, the Recycle Bin, and later a terminal and a game window.
3. **Finish.** Work goes into **Finished** (some modes also read Tasks itself).
4. **Submit.** In the browser, at submitfolder.org, press Submit Folder. Each mode scores the folder; the site shows results and a shareable emoji grid; the day is saved to history; Tasks and Finished are emptied.
5. **Look back.** All-time stats and every past day live in the settings app: About System (Fruit X) and System Properties (GlassPanes).

**Target length: 5–10 minutes a day.** The OS adds friction compared to Krillion's quick prompts, so each puzzle must be snappy.

## Modes

### How a mode plugs in (the contract)

A mode is a self-contained module with three parts:

- **seed** — turns the day's puzzle data into files in Tasks. (Today, `tasks` in the day file are dropped in directly; a mode will own its own seeding.)
- **score** — a pure function `score(submission) → ModeResult | null`, where the submission is `{ tasks, finished, nodes, date }` (`src/core/scoring.ts`). Returning `null` means "this mode wasn't played today". A `ModeResult` is `{ mode, label, score, max, emoji }`.
- **result** — what submitfolder.org shows afterwards.

Register with `registerMode()` from `src/core/scoring.ts`, from a module imported at startup. Planned home: `src/modes/<mode-id>/`. Each mode needs unit tests for its scoring, and the day-file test must check that its puzzle data parses.

Rules for every mode:
- **OS-independent.** Only use the shared file system: names, contents, folders, dates, sizes, labels/comments, hidden and locked flags. Never read which OS is running.
- **Every drag has a non-drag way** (menus, Move To, cut/paste), so phone shells stay possible later.
- **Reuses code; changes data.** A new day should take minutes to write, not hours: same mode code, new puzzle data.
- **Scored locally first.** Comparisons with other players (rarity, "1 in 214") need a small backend later (Supabase was the plan). Every mode must still be playable offline.

### Candidate modes

| Mode | Idea | Scoring | Notes |
|---|---|---|---|
| **Rare Name** | A prompt in the text editor: "Save a file named after a food that's also a color." | How rare your filename is among that day's players | The Krillion one. The cheapest to write each day and the most likely to make a room laugh. Needs the backend for true rarity; an offline stand-in can score against a bundled list. |
| **Sort** | A messy folder of 16 files; drag them into 4 folders by hidden rules (NYT Connections with files) | Correct groups, fewer mistakes | Clues in names, dates, sizes, previews, Get Info comments. |
| **Terminal Hunt** | A tree of ~500 files; one is "the one" (the only file edited at 3:14 AM, say). Find it | Fewest commands, like code golf | Needs a terminal: ls/grep on Fruit X, dir/findstr on GlassPanes. The one mode where the OS changes *how* you play. Phones: tappable command chips. |
| **Icon Editor** | A 16×16 picture-logic puzzle (number clues) | Solved or not, plus time | Saving the result makes it your desktop icon for the day. Needs an editor window. |
| **Recycle Bin** | Rebuild a corrupted text file, crack a cipher, or spot which file was deleted between two folder snapshots | Correct answer | Plays with the Recycle Bin / Trash and Put Back / Restore. |
| **Today's .exe** | A small original 2D game window that changes daily | Mode-specific | Needs a game-window host. |
| **Meta-puzzle** | Clues in the wallpaper, sticky notes and Get Info add up to the password for Bonus.zip | Optional bonus | Escape-room layer for people who want more. |

Recommended first pair: **Sort** and **Rare Name** (offline stand-in), as planned from the start.

## Sharing

Results copy as an emoji grid, Wordle style:

```
The Daily Folder · Dec 18 · GlassPanes
🟩🟨🟩📁
Sort 3/4 · Rare Name 1 in 214
submitfolder.org
```

`shareText()` in `src/sites/submitfolder/site.tsx` builds it; each mode supplies its `emoji` and `label`.

## The daily surprise layer (the soul)

Each day is a JSON file in `public/days/` (`YYYY-MM-DD.json`, listed in `public/days/index.json`; `default.json` otherwise). Both OSes read it:

| Field | What it does |
|---|---|
| `notification` | The "files are here" text |
| `tasks` | `[{ name, content, hideExt? }]` dropped into Tasks once per day |
| `wallpaper` | `{ id, name, src, credit }` today's wallpaper (unlocked in the picker afterwards) |
| `stickies` | `[{ id, text, color, x, y, os? }]`; `os` limits a note to `"fruitx"` or `"glasspanes"` |
| `update` | `{ title, notes[] }` patch notes (Software Update / About GlassPanes / System Properties) |
| `aboutEgg` | A joke line in About |
| `loginMessage` | A line on the login / Welcome screen |
| `seasonal` | `{ seekerHat, snowOnLogo }`; `seekerHat` also hats the GlassPanes Start logo |

Planned: a `modes` section listing which modes appear today and their puzzle data, validated in CI before deploying.

The idea is NYT Games plus Google Doodles: a new wallpaper, "Happy last day of finals" on a sticky note, a fake update with patch notes ("Bliss has been updated to Bliss Premium™").

## Tone

- Affectionate parody of 2002 and 2009 computers: the details are the jokes (the balloon in the corner, the click when a page loads, the Turn Off dialog draining the colour).
- Real behaviour, real reasons: an error or a greyed item always tells the truth in-world ("GlassPanes is only connected to submitfolder.org.").
- Funny, never mean; no real brands; nothing that dates badly.
- Puzzles should make a classroom laugh together; the reveal of what *others* answered is the payoff.

## Open questions

- Backend for player comparisons (Supabase?) and how rarity works offline.
- Day numbering: no inception date yet, so no "Daily Folder #N" until launch.
- Phones: desktop-only for now with an in-world "requires a display of at least…" screen; phone shells (Fruit X Mobile, GlassPanes Pocket Edition) are a possible later surprise.
- More fake in-world sites (a wiki, an inbox, a forum) as places to hide clues.
- Terminal and game-window hosts for the modes that need them.
- Anti-peeking: a static site can't hide tomorrow's puzzle; accepted for now (Wordle had the same problem).
