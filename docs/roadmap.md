# Roadmap

What exists, what's next, and what's been considered. Move things as they change; decisions themselves go in [decisions.md](decisions.md).

## The pool

| Class | Built | Target |
|---|---|---|
| Puzzle | Sorts, Chesser, Autocomplete | **4 before moving on to another class** (owner's call) |
| Graphical | none | 3 or more |
| 3D | none | 3 or more |

A day uses 2 of each class, so 3 is the least that gives a real rotation.

## Next: the fourth puzzle (undecided)

Pitched and waiting for the owner's pick, or for an idea of the owner's own:

| Idea | One sentence | Notes |
|---|---|---|
| **Disk Full** (recommended) | "Your disk is full. Free up exactly 1.00 GB." | Delete the right files by size without breaking the rules on a note ("keep the newest draft", "nothing from Mom"). A storage bar drains toward a line. Uses Get Info, the Trash and Empty Trash. |
| **Glitch** | "Five things on your computer changed overnight. Find them." | A file dated 1970, a lookalike letter, something in the Trash you never deleted. Hard to make fair: players have their own files too. |
| **Emote** | "Five phrases, written only in emoji. Decode them." | Light and social; answers are typed. |

## Named by the owner, not designed yet

| Game | Class | File | Known so far |
|---|---|---|---|
| Racer | 3D | to decide | Best times on three tracks; arrow keys or WASD; easy to control. Resumes with 3-2-1. Ends "You are finished racing. Save the game and exit." |
| Archery | 3D | `.arch` | The trackpad is an intuitive crosshair that never frustrates. Customizable bows, arrows and targets. Weather matters. |
| Rocketry | to decide | `.rkt` | Only the name. |

## Graphical pitches (no reaction yet)

- **Glimpse:** two seconds to look at a busy scene, then questions about it.
- **Crumple:** throw crumpled paper into the Trash across the office, with a desk fan as the day's wind.
- **Ballpark:** a carnival guessing booth: how many, how long, how heavy.

## Turned down

The owner found none of these great for a puzzle game: Alibi (daily detective case), Redacted (fill a blacked-out memo), Restore (put back the right deleted files), Stitch (picture-logic grid), Lanterns (placement logic), Timeline (order events by renaming), Needle (find one file in 500).

**Why, as far as we can tell:** they were premises, not hooks. Too much reading, chores dressed as puzzles, or an existing genre with a new coat of paint. The bar since then: **a rule you get in one sentence, one signature moment, and no homework.**

Older ideas from before the blueprint, never revisited: Rare Name, Terminal Hunt, Icon Editor, Meta-puzzle.

## Not built

- **Scoring and the reveal.** The owner handles scoring separately; don't build it unless asked. Games already save what a scorer needs: Sorts by where its slips are, Chesser and Autocomplete inside their files (`readSaveData`).
- **Rotation and the daily feed.** An orchestrator will write each day. Things to plan for: the computers alternate daily, so a game that appears every second day would only ever run on one of them; avoid repeating a game two days running.
- **Previewing a future day** (a `?day=` switch).
- **Player comparisons,** which need a backend. "1 in 214", "only 9% got Marcus to come".
- **Overlapping chats** in Autocomplete: a second thread pinging mid-conversation. Liked, but not now.
- **A start date,** and with it day numbers.
- **Phones.** Desktop only for now.

## Known gaps

- **submitfolder.org accepts unsaved games.** The rule is that the site refuses them; nothing enforces it.
- **submitfolder.org still says** puzzle modes "arrive in a future update" after you submit. Its How to Play page predates the games.
- **Autocomplete's sample chats give the best reply as option 1 in 13 of 15 turns,** and never as option 3. Shuffle them, and consider having the game shuffle.
- **Chesser's sample boards are all mate in one** and nearly empty.
- **Fruit X's "Choose Application…" window doesn't list games.** The normal Open With menu does. Get Info doesn't say what opens a file (GlassPanes' Properties does).
- **Sounds have never been checked by ear,** and only Chromium has been tested. Autocomplete hasn't been played at full speed by a person.

## Needs the owner

- Turn on GitHub Pages (Settings ▸ Pages ▸ Source: GitHub Actions). Off as of 2026-12-21.
- Make `main` the default branch (still `claude/tender-edison-sb7jgk`).
- The games are on `claude/wizardly-galileo-yofal7`, not `main`, so they won't deploy until that's merged.
- Wallpaper photos: run `node scripts/fetch-wallpapers.mjs` from a normal connection and commit the three files.
