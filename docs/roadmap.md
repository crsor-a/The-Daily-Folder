# Roadmap

The plan from here to launch and beyond. Stages run in order; each one ends when its "Done when" list is true. Decisions themselves go in [decisions.md](decisions.md).

Items marked *(suggested)* were added while writing this plan and haven't been confirmed by the owner. Everything else is the owner's plan or a fact about the code.

| Stage | What it is | Status |
|---|---|---|
| 1 | [Games](#stage-1-games) | **Now** |
| 2 | [Finish the operating systems](#stage-2-finish-the-operating-systems) | Built; needs finishing |
| 3 | [Submission: rebuild submitfolder.org](#stage-3-submission) | Not started. **Don't touch the site before this** |
| 4 | [Daily production: SDKs, the bot, difficulty standards](#stage-4-daily-production) | Not started |
| 5 | [The big test](#stage-5-the-big-test) | Not started |
| 6 | [Launch](#stage-6-launch) *(suggested)* | Not started |
| 7 | [Later](#stage-7-later) | Ideas |

---

## Stage 1: Games

**Goal:** a pool deep enough for six games a day (2 of each class) that still feels fresh.

| Class | Built | Target |
|---|---|---|
| Puzzle | Sorts, Chesser, Autocomplete, Pretenses | **4. Done** |
| Graphical | Crawford, Gavel, Flyby | 4 |
| 3D | none | 3 or more *(suggested)* |

A day uses 2 of each class, so 3 is the least that gives a real rotation.

**Order:**
1. ~~The fourth puzzle~~ (Pretenses).
2. ~~The shared world~~: sky, light, weather and day and night for every Graphical and 3D game ([Environment Engine](environment-engine.md), 2026-12-22). The owner ran the weather range on their own computer and got 60 frames a second in every view. Which computer that was isn't written down yet, so the slowest laptop it suits is still unknown *(ask, or test one with built-in graphics)*.
3. **Next:** four Graphical games, one chat each, all in [the Graphical look](graphical-style.md).
   1. **Crawford** ([reference](crawford-plan.md)): built, people included, and on `main` (pull request 5).
   2. ~~The [Fine Voxel Engine](fine-voxel-engine.md)~~: one kit, one look and one set of tools for every Graphical game, so the next ones take far less time (2026-12-22). Crawford runs on it.
   3. ~~The [Character Engine](character-engine.md)~~: describe somebody in plain words and they walk in, dressed, never the same person twice (2026-12-23). Its faces were redesigned the same day ([Faces](character-engine.md#faces); pull request 6). *(Suggested, not confirmed: waiters as a permanent staff, and only Graphical games use it.)*
   4. ~~Crawford gets its people.~~
   5. ~~**Gavel**~~ ([reference](gavel-plan.md)): the owner's idea, and the engines' real test. Built 2026-12-24.
   6. ~~**Flyby**~~ ([reference](flyby-plan.md)): the owner's idea. Built 2026-12-25.
   7. **Next:** one more, not picked yet.
4. The first 3D game. It also sets up controls, cosmetic customization that carries over between days, and pausing with a 3-2-1.
5. The rest of both classes.
6. A polish pass over the older games, once the newest ones have raised the bar *(suggested)*.

**Small fixes to make along the way:**
- Autocomplete's sample chats give the best reply as option 1 in 13 of 15 turns, and never as option 3. Shuffle them, and consider having the game shuffle.
- In Chesser and Autocomplete, deleting the file and then using File ▸ Save saves to a new file, but the window doesn't notice, and saving again makes another. Pretenses remembers the file it saved to; do the same.
- Autocomplete on GlassPanes: the messenger screen runs about 20 pixels past the bottom of its window.
- Chesser's sample boards are all mate in one and nearly empty. Use richer ones.
- Crawford's playthrough script isn't in the project. [The recipe](testing-graphical-games.md#playing-the-whole-night-by-script) is. Gavel has one, `npm run play`; teach it Crawford too *(suggested)*.
- Crawford's graphics memory is over the target by our estimate, people included. Measure it on a real graphics card before trimming anything.
- **Flyby on a real computer:** nobody has run it on a real graphics card, or listened to its sounds. Check first: the swarm, the forest from above, the change from afternoon to midnight, and whether a slow computer leaves enough of the fifteen seconds to read a banner. The widest shots of the forest (the title, the drive, the way home) draw up to 736,000 triangles against the 500,000 we aim for; the view from the dock draws 245,000. Then Safari and Firefox.
- **Flyby's banners, tried cold by a person:** a helper that had never seen the answers got all 168 of the worded ones, and its fair alternatives were added. A machine isn't a player, so have somebody run `npm run flyby -- cold <name>` before launch. Look up the sayings and facts too: they're from memory. Two to argue about: `horse` hard, Who Paid for This? (the Greeks, though people will type Trojans) and `watson` hard, Who Paid for This? (Bell, though people will type Sherlock Holmes, on purpose).
- **Flyby needs days.** Fourteen exist in `banners/`, and a daily game eats one each time it's in the lineup. The automatic writing of them belongs to a later stage.
- **Flyby, small things** *(suggested)*: two planes in the swarm can pass through each other, mountain shadows don't fall on banners or smoke, mittens become fingered gloves in first person, a blizzard hides the plane (never the banner), and a few tree stands on the far left cliff float a little.
- **Gavel on a real computer:** nobody has run it on a real graphics card, or listened to its sounds. Check first: the night (traffic, city and lamps at once), the full courtroom, and that the gavel lands with the sound. Then Safari and Firefox.
- **Firefox:** Gavel's folder is fixed there, but Flyby and most of Crawford haven't been looked at in it. Crawford's tablet may show broken words for the second or two the camera moves towards it *(suggested)*.
- **Gavel's speed:** the hall, hearing, order, verdict and night still pass 500,000 triangles at their worst moments (590,000 at most), and draw calls pass the engine's own limits because rooms come in pieces. Pictures take up to 518 MB on the first day. If a real laptop struggles, cut the first day's pictures first.
- **Gavel's download is 15.8 MB** before compression, a little over the aim of 15. Ask before adding a place.
- **Gavel's people, small things:** a sling hangs empty (no named set gives anyone one), strangers' clothes look blocky within five metres, seated skirts have ragged dark hems, and a hand in a pocket can poke through the trousers. Heritage clothes should be looked at by people who wear them before launch.
- **Gavel's regulars** have habits that give them away, and most were invented while building ([list](writing-a-case.md)). The owner should read them before they become permanent *(suggested)*.
- **Gavel needs cases.** Three exist (`voss`, `pym`, `jessop`), and a daily game eats one each time it's in the lineup. The automatic writing of them belongs to a later stage.
- **Gavel's places, small things** *(suggested)*: in fog the office windows are plain white; a thundercloud sky at dusk is slightly hatched right after a cut; the office bakes to 3.2 MB and the street to 4.6 MB, over the usual 2.5; dotted edges on sun patches up close; faint steps on car bonnets; and `src/voxel/outlook.ts` may have the dark outlines in fog that were fixed in `vantage.ts`. The old `window()` in `tools/voxel/kit/building.py` lays its panels sideways on east and west walls.
- Crawford's reception: high up by the ceiling at both side walls (y 4.31, z −10.4), the plaster and the panel beside it share a face, so a thin strip could flicker. Nobody has seen it do so. Move one by half a block the next time that room is baked.

**Done when:**
- [ ] Every class has enough games for a rotation
- [ ] Every game follows [the rules](games.md) and the [making-a-game process](making-a-game.md)
- [ ] Each game fits its 3–5 minutes, and six together fit in 30
- [ ] Every game saves what a scorer will need. Sorts does it by where its slips are; Chesser, Autocomplete and Pretenses store it in their files, and Pretenses already has its scoring function

## Stage 2: Finish the operating systems

**Goal:** both computers final, so nothing underneath the games moves again.

- **Fruit X loose ends:** the "Choose Application…" window doesn't list games, and Get Info doesn't say what opens a file. (The right-click Open With menu works.)
- **Welcome content:** the Read Me, welcome stickies and Help should explain games, saving and Finished to someone who has never seen this *(suggested)*.
- **Wallpapers:** the three photos aren't in the repo. Run `node scripts/fetch-wallpapers.mjs` from a normal connection and commit them. Optional extras from the GlassPanes plan: the "Bliss (Sponsored)" daily wallpaper and more built-ins.
- **Keyboard shortcuts:** try them on a real Mac in Chrome and Safari, windowed and full screen, and record which arrive.
- **Whole lineup at once** *(suggested)*: six game files, their folders and several game windows open together, on both computers.
- **Midnight** *(suggested)*: decide what happens to yesterday's files left in Tasks, and to a game being played as the day changes.
- **Look over both computers against their plans** and list anything promised but missing *(suggested)*.

**Done when:**
- [ ] Nothing above is open
- [ ] The owner has used both computers for a full day's lineup and signed off

## Stage 3: Submission

**Goal:** the payoff. submitfolder.org is **completely rebuilt**, and it's where players finally find out how they did.

**Until this stage, leave the site alone.** Its current version is a placeholder. Don't fix it, extend it or plan around it.

**What the rebuilt site has to handle:**
- **Reading the folder:** collecting each game's result from Tasks and Finished.
- **Refusing unsaved games.** This is a rule of the game; the placeholder accepts them.
- **Scoring** for every game. The owner has said the scorer is handled separately, so agree on who builds what, and on the format between the two, at the start of this stage.
- **The dramatic reveal:** points tallied one by one, then the stats. Every game gets its own moment. For Autocomplete, replaying a chat with the hidden mood drawn under it was suggested.
- **Sharing:** the emoji grid people paste to friends.
- **History:** streaks and past days, without losing what alpha players already have.
- **Explaining itself:** How to Play, About, and what happens after you submit.
- **Both browsers:** it has to work inside Sahara and Internet Ruminator.

**Decide first:**
- **Comparing with other players** ("only 9% got Marcus to come") needs a server. That conflicts with the standing rule that nothing leaves the player's browser, so either the rule changes, with anonymous results and a clear notice, or comparisons wait.
- **How answers are kept.** Everything in `public/` can be read by anyone, tomorrow's included. A server could fix that at the same time.
- **Skipped games:** can you submit with four of six done, and what does that score?

**Done when:**
- [ ] A full day can be played, saved, submitted, scored, revealed and shared on both computers
- [ ] Every game has a scorer with tests, including empty, half-finished and damaged files
- [ ] An unsaved game is refused, with a message that says how to fix it

## Stage 4: Daily production

**Goal:** a bot can draft every single day, and every day is as good as a hand-made one.

**A standard SDK for each game.** Each game already has a data format and a validator, and [daily-content.md](daily-content.md) is the first draft of the guide. To build:
- One consistent package per game: the format, a machine-readable schema, the validator, worked examples (good and bad), and a guide the bot can follow alone.
- **Quality checks beyond "is it valid":** Sorts has exactly one solution; Chesser's move is proven best and unique by an engine; in Autocomplete the best reply isn't in a predictable slot and every path is reachable.
- **Commands** to start a day, check it, and preview it. There's no way to play a future day yet.
- **A repeat checker:** no reused groups, positions, names or jokes.
- **Rotation rules:** 2 of each class; no game two days running; and because the computers alternate daily, no game may settle on every second day, or it would only ever run on one of them.

**Difficulty standards, as new markdown files:**
- `docs/difficulty.md`: what easy, medium and hard mean here, how a day's six games balance, and whether the week has a rhythm (say, gentle Mondays).
- One page per game: what makes it harder or easier, target solve rate and time, and rated example puzzles.
- Written as estimates here; corrected with real numbers in Stage 5.

**The drafting bot:**
- Drafts days well ahead and keeps a buffer *(suggested: two weeks)*.
- Every draft passes the checks before anyone sees it.
- **A person approves each day** *(suggested)*, at least at first. Autocomplete needs it most: it's the edgy one, and a machine can't be trusted to tell edgy from cruel.
- **A safety net** *(suggested)*: spare days ready to go if a draft fails.
- **Publish at least a day early.** Days start at local midnight, so somewhere in the world tomorrow begins up to 14 hours before UTC does.

**Done when:**
- [ ] The bot has drafted two weeks of days that pass every check with little editing
- [ ] Someone new can write a good day using only the docs
- [ ] Every game has a difficulty page

## Stage 5: The big test

**Goal:** the massive test of everything, after development is finished. No new features; only fixes and tuning.

**Found while testing Gavel, not fixed yet**
- **Crawford's minute** has the gap Gavel's clock had: by its code it only stops for clicks outside, `blur` and minimising, so switching windows by keyboard leaves it running. The `front` prop ([building-games.md](building-games.md)) fixes it in a few lines. Read in the code, not tried.
- **At 1024×700 on Fruit X**, a full-size game window's bottom edge slides a few pixels behind the Dock. Nothing you can press is covered in Gavel.

**What gets tested**

| Area | Ease of use | Difficulty | Bugs |
|---|---|---|---|
| **The web page** | Does a stranger get from the power button to their first game? | – | Browsers, screen sizes, slow connections, returning after days away |
| **Both computers** | Can people who never used a 2002 or 2009 desktop find things? | – | Every menu, setting, drag and dialog; midnight; switching computers |
| **Every game** | Is the rule clear in one screen? | Solve rate, time, and the spread between players | Leaving and returning, copies, deletes, damaged files |
| **The submission site** | Is the result clear, and exciting? | Do scores feel fair? | Unsaved, partial and repeated submissions |
| **A whole day** | Is it fun for 30 minutes? | Is the six-game mix balanced? | All of it, end to end |

**How:**
1. **Automated:** every existing check, plus a scripted full day on both computers in Chrome, Safari, Firefox and Edge. Only Chromium has been tested so far.
2. **By hand:** a written checklist for each area. Include listening to every sound, since none has ever been checked by ear (the weather's were measured for level and clipping, not heard).
3. **Playtests:** watch people play without helping them. Include some who don't play chess, some who don't text much, and some who are too young to remember these computers.
4. **A trial run:** a small group plays the bot's days for two weeks or more, for real.
5. **Tune:** feed solve rates and times back into the difficulty pages.

**Also check** *(suggested)*:
- **Accessibility:** keyboard-only play, contrast, reduced motion, screen readers where possible. Autocomplete's 15-second clock is the hardest case; it may need an option for more time.
- **Performance:** the 3D games on ordinary laptops, and the first load.
- **Saves:** an alpha player's data still works.
- **Originality:** one last look at every name, icon, sound and layout for anything too close to a real product.

**Done when:**
- [ ] No known bug loses progress, blocks a submission or scores wrongly
- [ ] New players reach and finish their first game without help
- [ ] Every game lands inside its difficulty target
- [ ] The trial group finished it, and wanted to keep going

## Stage 6: Launch

*(suggested)*

- **Pick the start date.** Turns on day numbers ("Day 132") and moves the version out of alpha.
- **Hosting:** `main` goes to GitHub Pages by itself ([how, and the one setting that breaks it](decisions.md#deploying)). The first deploy to finish was on 2026-12-26. Still to do: a real web address, or somewhere else if Stage 3 added a server.
- ~~**Repository:** make `main` the default branch.~~ Done. `main` is what deploys.
- **The page around the game:** title, description, and the picture people see when a link is shared.
- **A way to report problems,** and to notice when a day is broken.
- **A content note** for Autocomplete's swearing.
- **Wipe test data,** or decide what alpha players keep.

**Done when:**
- [ ] Day 1 is live, with at least two approved weeks behind it

## Stage 7: Later

Nothing here should slow down the stages above.

- **Phones.** Desktop only for now. Every drag already has another way to do it, so phone versions of both computers stay possible.
- **Overlapping chats** in Autocomplete: a second thread pinging you mid-conversation. The owner likes it, but not for now.
- **Themed days and events:** holidays, wallpapers, stickies, joke updates. The day file supports them already.
- **Unlockables:** cosmetics for the 3D games, never advantages.
- **Friends:** comparing with people you know instead of everyone.
- **An archive** of past days. Careful: it would become the practice mode we deliberately don't have.
- **More fake websites,** and a puzzle that runs through the whole computer.
- **A third computer.**

---

## Ideas

Keep this up to date, and check it before pitching anything.

**[The game library](library/README.md)** holds researched candidates for all three classes, each with a full design brief. They're proposals: the owner hasn't approved any of them. It includes takes on Racer, Archery and Rocketry below.

### Puzzle pitches not used

Pitched for the fourth slot, which went to the owner's own idea, Pretenses.

| Idea | One sentence | Notes |
|---|---|---|
| **Disk Full** | "Your disk is full. Free up exactly 1.00 GB." | Delete the right files by size without breaking the rules on a note ("keep the newest draft", "nothing from Mom"). A storage bar drains toward a line. |
| **Glitch** | "Five things on your computer changed overnight. Find them." | A file dated 1970, a lookalike letter, something in the Trash you never deleted. Hard to make fair: players have their own files too. |
| **Emote** | "Five phrases, written only in emoji. Decode them." | Light and social; answers are typed. |

### Named by the owner

| Game | Class | File | Known so far |
|---|---|---|---|
| Racer | 3D | to decide | Best times on three tracks; arrow keys or WASD; easy to control. Resumes with 3-2-1. Ends "You are finished racing. Save the game and exit." |
| Archery | 3D | `.arch` | The trackpad is an intuitive crosshair that never frustrates. Customizable bows, arrows and targets. Weather matters. |
| Rocketry | to decide | `.rkt` | Only the name. |

### Graphical pitches (no reaction yet)

- **Glimpse:** two seconds to look at a busy scene, then questions about it.
- **Crumple:** throw crumpled paper into the Trash across the office, with a desk fan as the day's wind.
- **Ballpark:** a carnival guessing booth: how many, how long, how heavy.

### Turned down

The owner found none of these great for a puzzle game: Alibi (daily detective case), Redacted (fill a blacked-out memo), Restore (put back the right deleted files), Stitch (picture-logic grid), Lanterns (placement logic), Timeline (order events by renaming), Needle (find one file in 500).

**Why, as far as we can tell:** they were premises, not hooks. Too much reading, chores dressed as puzzles, or an existing genre with a new coat of paint. The bar since then: **a rule you get in one sentence, one signature moment, and no homework.**

Older ideas from before the blueprint, never revisited: Rare Name, Terminal Hunt, Icon Editor, Meta-puzzle.
