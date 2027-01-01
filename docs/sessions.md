# Session handoff log

Newest entry at the top. At the end of every chat that changed something, add an entry: date, what got done, what's unfinished, what's next, and anything the next chat should watch out for. Keep each entry short; details belong in `docs/decisions.md` and the plans.

---

## 2026-12-31: Gavel's folder can be read in Firefox

**Done:** the owner found the folder's words unreadable in a Firefox-type browser. Two faults, both fixed:
- **The folder was seen at a slant,** and Firefox draws only slivers of words in perspective. It's now read from straight above, which also makes the words bigger.
- **The ruling could be taken away again.** If the courtroom needed more than 30 seconds to load, the defendant's photograph was taken after the folder had opened, and the camera stayed up at the bench. A late photograph is now left out.

**Checked:** the cover, the evidence and the ruling page in Firefox 162, before and after, photographed off the screen; types, unit tests, the build and every reference screenshot. Crawford's desk in Firefox too.

**Not checked:** a real graphics card, Safari, Flyby in Firefox, and Crawford's tablet while the camera is still moving towards it (it's read square on, so it should be fine once it stops).

**Next:** go through all three Graphical games in Firefox. [How to look](testing-graphical-games.md#looking-in-firefox).

---

## 2026-12-26: Flyby's documentation finished, and the site switched on

**Done:** every page that mentions Flyby was read against the code. Added: [its lessons](game-classes.md#what-flyby-taught-us), its part of [the story](graphical-history.md), and in [flyby-plan.md](flyby-plan.md) stopping and coming back, saving, sounds, reduced motion, all of its files, tools and tests, and pictures. Corrected: how long its two films are, what `npm run loud` covers, and that three games use the Graphical look, not one. The README didn't mention Flyby at all.

**The site:** [the address](https://crsor-a.github.io/The-Daily-Folder/) was blank because Pages was publishing the source code instead of the built game. The owner fixed the setting and the deploy finished. [The setting to never pick](decisions.md#deploying).

**Next:** the owner plays Flyby. Then the fourth Graphical game, which isn't picked yet.

**Not checked:** the live address itself, which can't be reached from the building computer. The same build was opened locally and worked. No code changed.

---

## 2026-12-25: Flyby built

**Done:** the third Graphical game, from the owner's idea to the finish page: Lake Willow, the car, the walk, the dock, the swarm, fifteen banners from morning to midnight, the fish and the drive home. It has fourteen days of banners, a page of its own (`/flyby.html`), an icon and a window in both computers, Help, scoring, a language for writing days ([writing-a-flyby.md](writing-a-flyby.md)) and a script that plays it (`npm run play:flyby`). How it works is in [flyby-plan.md](flyby-plan.md#the-code).

**The engines gained:** a lake that freezes, takes rain and reflects; mountains that shade the land; snow that slides off them; a night that can keep some light (`starlight`); whole landscapes with tens of thousands of trees; cars that drive; and people who fish, with your own two hands on the rod.

**Unfinished:** see the Flyby lines in the [roadmap](roadmap.md#stage-1-games). The main three are a try on a real computer, a person answering the days cold, and more days.

**Next:** the owner plays it. Then the fourth Graphical game, which isn't picked yet.

**Watch out:**
- Editing anything in `src/` while a play-through runs reloads its page and leaves dark green pictures.
- Words drawn over the picture inherit its pale colour. Anything on cream has to set its own.
- A window that hides what hangs over its edge can still be scrolled by the browser when somebody types. Use `overflow: clip`.
- Four chats built it at once against [flyby-agreement.md](flyby-agreement.md). Agreeing sizes and names first is what made the parts fit.
- A script that plays it without a graphics card needs patience: one picture a second, and minutes for the sky to reach midnight.

**Checked:** types, all 640 unit tests, the build, every reference screenshot of both computers, and how loud each sound is. It was played by script on its own page from the title to "Saved" without an error, in summer, rain and snow, by moonlight and under cloud, with and without skipping, and in the smallest window. Inside both computers: typing, Enter, letting go, looking away, closing with a banner up, coming back, midnight, the ending, saving, moving to Finished and submitting; and closing the window at six moments while it loads. Every place in all three games was looked at with `npm run voxel` and nothing is broken. Crawford, Gavel's street, office and courtroom were compared with the code from before Flyby: 76 of 84 views are identical, and the other eight differ in under 0.03% of the picture.

**Not checked:** a real graphics card, how smoothly it runs, Safari, Firefox, the sounds by ear, the whole film unskipped inside either computer (it was played whole on its own page), and the banners on a person who hasn't seen them.

---

## 2026-12-24: Gavel built

**Done:** the second Graphical game, start to finish: the street, the dash, the office, the case file, interruptions, the Glass Room, the holding wing and cell, evidence, the night, the Great Hall, Courtroom One, the ruling, the gavel, and home. It has three cases, a page of its own (`/gavel.html`), an icon and a window in both computers, scoring, and a language for writing days ([writing-a-case.md](writing-a-case.md)). How it works is in [gavel-plan.md](gavel-plan.md#the-code).

**The engines gained:** places drawn in pieces with hidden faces left out, sun shadows that are kept instead of redrawn, crowds of 45 as single drawings, people who hold things, sit, embrace and attend to each other, traffic, and a sky that can run a whole night in seconds.

**Unfinished:** see the Gavel lines in the [roadmap](roadmap.md#stage-1-games). The main two are more cases and a try on a real computer.

**Next:** the owner plays it. Then the third Graphical game.

**Watch out:**
- The street takes about 23 minutes to bake. Do every change to it in one go.
- After changing a place, a person or a scene, run [`npm run play`](testing-graphical-games.md#gavel-plays-itself) on more than one case. Several faults only showed in one of them.
- Conversations are staged by `scene/company.ts`. The holding wing's two officers belong to the scene, not to the case.
- `docs/gavel-court-log.md` and `docs/gavel-pictures/` are the builders' own notes. Nothing depends on them.

**Checked:** types, every unit test, the build, the Fine Voxel Engine's views, and all three cases played by script from the first day to "Court is adjourned" without an error, one of them in the smallest window. Somebody who had never seen it also played two cases blind, and what they found is fixed. Inside both computers: opening, closing part-way, minimising, saving, moving to Finished and submitting. Crawford was compared with how it looked before Gavel, at the desk and on the title, and hasn't changed.

**Not checked:** a real graphics card, how smoothly it runs, Safari, Firefox, the sounds by ear, and a whole unskipped case in 3D inside either computer (it was played whole on its own page).

---

## 2026-12-23: Gavel planned

**Done:** the owner described the second Graphical game, Gavel: you're a judge who investigates a case for a day and rules on it the next. The whole plan, with a worked case, is in [gavel-plan.md](gavel-plan.md). No code.

**Settled since:** the owner's answers are in [decisions.md](decisions.md#gavel), the main ones being no pen and no pictures of evidence. How the work is divided is in [the plan](gavel-plan.md#building-it-one-chat-many-builders).

**Next:** the owner says go. Then stage 1: one picture of the courthouse.

**Watch out:** Gavel needs new work in all three engines, listed in the plan. Hands can't hold anything yet, and a full courtroom doesn't fit the triangle budget without a simpler kind of person for the back rows.

---

## 2026-12-23: Everything from Crawford to the new faces, written down

**Done:** every guide was checked against the code and corrected, and the gaps filled.
- **New:** [graphical-history.md](graphical-history.md), how Crawford and the engines came about, and what was tried and turned down. [testing-graphical-games.md](testing-graphical-games.md), how to look at a Graphical game and play it by script.
- **Character Engine:** every option of the lineup page, [how to add to it](character-engine.md#adding-to-it), and [the traps](character-engine.md#traps).
- **Classes:** [what Crawford taught us](game-classes.md#what-crawford-taught-us). That guide had never been tried on a real Graphical game before.
- **Out of date, now right:** Crawford's release (it's on `main`), its footsteps, the old description of faces, the default branch, the list of tests.

**Where things stand:** Crawford, the Fine Voxel Engine and the Character Engine are on `main` (pull request 5). The new faces and these docs are in pull request 6. **The website isn't live:** GitHub Pages is off, so every deploy has failed at its last step ([what to do](roadmap.md#stage-6-launch)).

**Next:** merge pull request 6, switch Pages on, then the second Graphical game.

**Watch out:** the script that plays Crawford by itself was never saved in the project. The recipe is written down, and saving it as a command is in the [roadmap](roadmap.md#stage-1-games).

**Checked:** every link and heading link in the docs, the picture-taking script and the side-by-side commands by running them, types, unit tests and the build. The only change in code is one comment.

---

## 2026-12-23: New faces for the Character Engine

**Done:** the owner found the faces uncanny, so they were redesigned, compared old against new, and chosen. [Faces](character-engine.md#faces) has the rules. New eyes, lids, noses, mouths, jaws, matte skin, soft ageing and ten resting expressions. Two old bugs went with them: a turned head used to drag its chin behind it, and scalp showed through short hair. Necks are about 1.5 cm shorter. Same engine, same descriptions, same budgets. The lineup page's `?day=` now shows the very people the game does; it used to roll their eye colours again.

**Next:** merge pull request 6, then the second Graphical game.

**Checked:** types, all 295 unit tests, the build, all 56 screens (they hide the live 3D picture, so they say nothing about faces), all 72 Fine Voxel Engine views, and Crawford from the opening to the saved photograph by a script, ten guests, no errors. Faces were looked at straight on, turned, talking, smiling and with their eyes shut, and at the game's desk camera. 51 more strangers were made without a failure; 30 were looked at. The group photo costs what it did before.

**Not checked:** a real graphics card, Safari, Firefox.

---

## 2026-12-23: The Character Engine, and Crawford gets its people

**Done**
- **The third shared engine:** [character-engine.md](character-engine.md). Describe somebody in plain words and they walk in: body, face, hair, clothes, bearing, all in the same tiny blocks. Nothing is downloaded, and nobody is designed by hand.
- **Never the same person twice.** A stylist fills in what the day file doesn't say, and a repeat checker remakes anyone who could be mistaken for somebody else.
- **A lineup page** (`/people.html`): type a description and see them, or press a button for ten strangers.
- **Crawford is populated:** ten guests from the day file, permanent staff, strangers in the lounge and the elevator. The arrival cameras now follow whoever is walking, and the photograph was reframed so all ten faces are in it, and guests with their back to the camera turn round in their chairs.

**Next:** the owner looks at the people. Then the second Graphical game, which is the real test of all three engines ([roadmap](roadmap.md#stage-1-games)).

**Watch out**
- **Merging this puts Crawford in the released lineup.** Nothing holds it back any more.
- A new day with Crawford needs ten `look` lines. Open `/people.html?day=…` and look at them before shipping it.
- Changing how the engine fills things in changes everyone who was only half described, on every day. Say more in the day file if somebody has to stay exactly as they are.

**Checked:** types, all unit tests, the build, every screen of both computers against its baseline, and all 72 Fine Voxel Engine views. Crawford was played from the opening to the saved photograph by a script, all ten guests, by mouse and by keyboard, with no errors. About 380 random strangers were made without a failure, though only a few dozen were looked at. With all ten guests in view: 413,000 triangles and 104 draws, inside the limits.

**Not checked:** a real graphics card (so no frame rate, and no measurement of graphics memory: people add an estimated 20 to 35 MB to Crawford's 128), Safari, Firefox, and anything by ear.

---

## 2026-12-22: The Fine Voxel Engine

**Done**
- **Every Graphical game now shares one engine:** [fine-voxel-engine.md](fine-voxel-engine.md). About 140 materials, 100 props and building pieces, standard lamps, daylight and sunlight through windows, outdoor places, cutscene tools, screens with live HTML, and loose things that take their light from wherever they are.
- **One command starts a game's scene** (`tools/voxel/new.py`), indoors or out. Tried for real: the example room and street came out right, and its opening plays and skips.
- **A showroom** (`/voxel.html`) with every material and prop, a test flat, a test street, and every game's rooms.
- **Automatic checks:** warnings while making a place, `npm run voxel` in a browser, and new tests.
- **Crawford runs on it** and looks the same.

**Next:** the Character Engine, once the owner says go. The whole order is in the [roadmap](roadmap.md#stage-1-games).

**Watch out**
- The flat and the street are for testing the engine. The owner asked why time was going into them, so leave them alone.
- Only commit final bakes. The tests refuse drafts.
- Changing a kit function Crawford uses means baking Crawford again (about half an hour a room) at its next edit.

**Checked:** every screenshot of both computers matches the ones taken before the engine existed, Crawford's included. Crawford was played by script through all ten guests, by mouse and keyboard, then through the photograph and the paper (in three parts, not one unbroken run). Every camera of every place passed `npm run voxel`.

**Not checked:** a computer with a real graphics card, Safari, Firefox, sounds by ear.

---

## 2026-12-22: Crawford built, with everyone in it invisible

**Done**
- **Crawford plays from start to finish** on both computers: opening, ten arrivals, names, wishes, the one-minute seating, the walk to the table, the photograph, saving. How it works: [crawford-plan.md](crawford-plan.md).
- **Nobody is drawn, on purpose.** Guests, waiters and other diners walk their real paths and doors open for them, but they have no body. One file, `src/games/crawford/people/index.ts`, plugs them in; the [Character Engine](character-engine.md) fills it now.
- **The look was sharpened by the owner mid-build:** far smaller blocks, more realistic, modern new money. [graphical-style.md](graphical-style.md) is rewritten to match.
- **The block kit** (now the [Fine Voxel Engine](fine-voxel-engine.md)) and an **indoor mode** in the Environment Engine ([Looking out from indoors](environment-engine.md#looking-out-from-indoors)). Outdoor scenes draw exactly as before, checked pixel for pixel in sun, rain and snow.

**Held back:** Crawford isn't in the released lineup until it has people (`src/games/release.ts`). Play it at `/crawford.html`.

**Next:** the owner decides how people look. Then the next Graphical game.

**Watch out**
- Baking needs Blender's Python package and takes about half an hour a room. Moving furniture means baking again; changing colours doesn't.
- After moving furniture, [check the cutscene cameras](fine-voxel-engine.md#the-checks). One had ended up inside a sofa.

---

## 2026-12-22: The Graphical look decided, Crawford planned, first attempt scrapped

**Done**
- **The owner set one look for every Graphical game:** tiny blocks under realistic light, after Teardown. Sky and weather stay with the Environment Engine. Only 3D games are realistic. Written up in [graphical-style.md](graphical-style.md); every guide updated to match.
- **Crawford's full plan:** [crawford-plan.md](crawford-plan.md).
- **Four research reports** behind both: [the research](library/research/teardown-look/README.md).
- **Scrapped, on the owner's word:** the realistic people (`src/people/`, `public/people/`, `tools/people/`, `people.html`) and the indoor changes to `src/world/`, which is back to exactly what it was. No game code exists for Crawford.

**Next:** build Crawford from its plan. **Leave people out completely;** the owner settles those later. Step 1 is a single test picture for the owner to judge before anything else is built.

**Watch out:** nothing in this look has been rendered or timed. Most research came from search extracts because websites were blocked, and interior colours are guesses. The room layout was worked out on paper.

## 2026-12-22 — The shared world: sky, weather, light and time for every Graphical and 3D game

**Done:** the owner redefined Graphical and 3D, and asked for one environment both rely on before any game. Built `src/world/`: real sun, moon and stars, moving clouds, 21 kinds of weather, wet ground, puddles, snow, frost, lightning, northern lights, live weather sounds, and quality that adapts to the computer. Plugged into day files as one `weather` line. `WorldView` is the only component a game needs. The weather range (`/weather.html`) shows it all on a lakeside road. Classes, guides and the roadmap rewritten to match.

**Written down:** [The Daily Folder Environment Engine](environment-engine.md) is the master developer reference. Its how-to moved there from `building-games.md`.

**Speed:** the owner ran the weather range on their own computer: 60 frames a second in every view. Which computer isn't noted yet.

**Not checked:** a laptop known to have built-in graphics, Safari, Firefox and Windows' slower shader loading, and the sounds by ear. No game uses it yet, but it was tried inside a real game window on both computers: it draws, stops when minimized, comes back, and frees the graphics memory on close, even when closed mid-load.

**Next:** the owner picks the four Graphical games, one chat each.

**Watch out:** games must work at midnight in fog, not just at noon. Keep scenes to about 250 draw calls and 500,000 triangles. The library's Graphical briefs were written for the old 2D definition.

## 2026-12-21 — Branches combined for `main`

**Done:** merged the game library chat's branch into the puzzle branch, keeping both sets of notes. Fixed Chesser's verdict leak: checkmates now read "Ra1+" like any other check, never "Ra1#".

**Next:** once this is on `main`, start new chats from `main`. The library's suggested fourth puzzle is no longer needed (Pretenses took the slot), and its "Of Course" is very close to Pretenses.

## 2026-12-21 — Pretenses, the fourth puzzle

**Done:** designed Pretenses with the owner (their idea) and built it on both OSes: the gallery, three guests, the cloth, three rounds of lines, the plaque, the lights-down ending, Save, scoring functions for later, a sample day (elevator), icons, Help and tests. The puzzle class now has its four games. `npm run visual` can run one computer at a time (`ONLY=fruitx` / `ONLY=glasspanes`), so the halves can run side by side.

**Next:** the first Graphical or 3D game.

**Watch out:** the piece under the cloth is never the word, and nobody in the gallery may react to a choice.

## 2026-12-21 — Game library: 25 researched candidates

**Done:** three researchers (one per class) looked at what's popular on social media now. The result is [`docs/library/`](library/README.md): 8 puzzle, 9 Graphical and 8 3D candidates, each with a design brief and a plain-English plan, plus a research page per class listing what was passed on. No code changed.

**Checked:** every brief was read against the rules. The example answers in Vouch, Elbow Room, Cover Story and Small Grudges were worked out separately and hold. Vouch had an ambiguous claim ("folder" contains "older"), now reworded.

**Unfinished / next:** the owner picks the fourth puzzle, then the first Graphical or 3D game. Nothing in the library is approved.

**Watch out:** sources were read as search summaries only, so open a link before quoting it. Nothing has been prototyped or playtested. Playing Chesser turned up a small verdict leak, now in the roadmap's small fixes.

## 2026-12-21 — Project written down

**Done:** added `docs/building-games.md` (contract, step-by-step, traps), `docs/daily-content.md` (day files and how to write each game's puzzles) and `docs/roadmap.md` (pool, next puzzle, pitched and turned-down ideas, unbuilt work, known gaps, owner's to-dos). Slimmed `docs/games.md` to design and added how to judge an idea. `CLAUDE.md` now covers how we work together.

Then rewrote the roadmap as a staged plan with the owner: games, OSes, submission, daily production, the big test, launch, later. Then added `docs/making-a-game.md` (process, brief with defaults, quality bar) and `docs/game-classes.md` (each class in full). One code fix: Chesser's board now shrinks on short screens, where Undo and Continue were cut off.

**Next:** the owner picks the fourth puzzle. Then Graphical or 3D. Correct the Graphical and 3D guides after the first game of each; they're untested.

**Watch out:** submitfolder.org is off limits until Stage 3. Checking the docs against the code turned up gaps that had been described as working; each is now listed under its stage in the roadmap.

## 2026-12-20 — Autocomplete designed with the owner and built on both OSes

**Done:** workshopped Autocomplete (the owner's idea) and built it end to end: an autocompleting start page; a dark messenger with a sidebar of three chats; 30 s warmups with history and the goal; timed bursts with typing indicators; three ghost suggestions with a draining clock and keyboard or mouse picks; autocomplete's own pick on timeout; cool bursts and parody reactions; a "Delivered" ending; rereadable transcripts; Save into the `.acmp` file. Wall-clock timing with the away rule (one expiry, then wait). Three original sample chats in `default.json`. Tests for the validator, the clock, the away rule, the cool replay and saving; Autocomplete in the no-dead-menus states. Visual: 3 new baselines; Tasks-listing baselines updated.

**Next:** more games from the owner's roster; scoring and the reveal (the owner's side); overlapping chats for Autocomplete later.

**Watch out:** "away" means the window is closed, the tab is hidden or the browser isn't in front (`document.hasFocus()`). Scripted browser tests must pick before the clock runs out or fast-forward by patching the record's `at`. The suggestion highlight only follows real mouse movement (a still cursor under new options must not change what autocomplete sends).

## 2026-12-19 — Chesser built on both OSes; Save Game in the game layer

**Done:** Chesser end to end (3D glass-board start page, five minimal boards with click or drag, legal-move hints, promotion, Undo until Continue, finish page with a fan of mini boards and expandable moves, Save into the `.chsr` file itself, original piece set and sounds, expired/early/absent screens). Added Save to the shared game contract (`GameDef.save`, File ▸ Save in both shells, `withSaveData` / `readSaveData`), file-aware badges, and `src/games/audio.ts` shared synth helpers. Five verified sample positions in `default.json`. Tests: Chesser rules, undo/lock, saving, badges; Chesser in the no-dead-menus states. Visual: 3 new Chesser baselines; Tasks-listing baselines updated.

**Next:** more games from the owner's roster; scoring and the reveal; rotation and the daily feed.

**Watch out:** if you edit source files while `npm run dev` is running, restart it before `npm run visual`. Hot reload can hand the page new module copies, and scripts that `import('/src/...')` then talk to a different store from the one on screen. The visual script now opens Read Me by name (Tasks has more files).

## 2026-12-19 — Games blueprint; Sorts built on both OSes

**Done:** agreed the game blueprint with the owner (three internal classes, six games a day 2/2/2 from a rotating pool, launch gate, one file type per game, state per game per day, progress badges, no verdict until submission, under 30 minutes a day): all in `docs/games.md` and `docs/decisions.md`. Built the shared game layer (`src/games/`) and both hosts (`apps/games/` in each shell): programs in `/Applications` and `C:\Games`, Open dialog gate, `.sort` association, document icons, Open With / Get Info / Properties, Start menu ▸ Games, Help topics, badges. Built **Sorts** end to end (intro ceremony, unpacking animation, ribbon group folders, live progress view, Trash/gone/expired screens, original synthesized sounds). Sample puzzle in `default.json`. New tests (`tests/games.test.ts`, day-file game validation, menu states); 3 new visual baselines; 9 baselines updated where Tasks now lists Sorts.sort or the update notes changed.

**Unfinished / next:** the other games (Chesser, Racer, Archery, Rocketry; the owner will send the roster); File ▸ Save flow for games with an end state; scoring and the reveal on submitfolder.org; rotation and the daily feed (after the skeletons). The GitHub Pages, default-branch and wallpaper items from 2026-12-18 are still open.

**Watch out:** game programs exist twice in the file system (one per OS, `os` field); use `childrenOf` / `isVisibleNode`, not raw node loops, when listing things players see. Game-owned files are found by `tag`, never by name. Sorts' CSS is scoped under `.sx` with doubled selectors where a shell styles bare elements (`.gp h1`).

## 2026-12-19 — Shared memory set up

**Done:** added `CLAUDE.md` (front door: rules, layout, how to verify), `docs/games.md` (the game design: loop, mode contract, candidate modes, day files, tone, open questions) and this log.

**Next:** start on puzzle modes (Sort and Rare Name were the planned first pair). See `docs/games.md` ▸ Modes.

## 2026-12-18 — GlassPanes RT built; PR #1 merged

**Done:** built GlassPanes RT completely (session, desktop, taskbar, Start menu, Pane Explorer, Scratchpad, Internet Ruminator, Command Panel, Task Manager, Run, Help). The OSes alternate by local day and share files, account and history. Tests: no-dead-menus and settings coverage for GlassPanes, 18 new visual baselines. Merged to `main` as `ff024c1`.

**Unfinished:**
- GitHub Pages isn't switched on yet, so the first deploy from `main` failed at the deploy step (the build passed). The owner switches it on in Settings ▸ Pages ▸ Source: GitHub Actions; then re-run the failed deploy.
- The repo's default branch is still `claude/tender-edison-sb7jgk`; it should become `main`.
- Wallpaper photos (`aurora.jpg`, `aurora-and-stars.jpg`, `bliss.jpg`) aren't committed: Wikimedia rate-limited the download (HTTP 429). Run `node scripts/fetch-wallpapers.mjs` from a normal connection and commit them. Gradient fallbacks show meanwhile.
- Optional from the GlassPanes plan: the "Bliss (Sponsored)" daily wallpaper and 3–5 extra built-in wallpapers.

**Watch out:** `npm run visual:update` rewrites every baseline; restore the ones you didn't mean to change. The sandbox's API proxy refuses GitHub's Pages settings endpoints.

## Earlier — Fruit X Tabby built

Fruit X Tabby was built completely first (see `docs/fruitx-plan.md` and `docs/decisions.md`), then the GlassPanes plan was written and its decisions settled (`docs/glasspanes-plan.md` §15).
