# The Daily Folder — decisions and status

This is the running log next to the plans ([Fruit X Tabby](fruitx-plan.md), [GlassPanes RT](glasspanes-plan.md)). If the plan and this file disagree, this file wins (it is newer).

## Decided

| Topic | Decision |
|---|---|
| Build order | Fruit X Tabby first, completely, then GlassPanes RT. Both are now built. |
| Version | Alpha: About shows **Version 10.6 Alpha**, build **10A001**. No inception date yet, so no day counter and no 10.6.N. Change it in `src/core/version.ts` when a start date exists. |
| Version click | Clicking the version line in About My Fruit cycles Version → Build → Serial Number (era behaviour; the serial is generated per install). |
| Daily reset | Local midnight for each player, not coordinated. `src/core/time.ts` → `dayKey()`. |
| OS alternation | On (`OS_ALTERNATION_ENABLED = true`). `src/core/os.ts` picks the OS by local day parity from `OS_REFERENCE_DAY` (2026-12-14 is a Fruit X day). The other OS can be started only on its own day: Startup Disk (Fruit X) and Command Panel ▸ Startup (GlassPanes) show it greyed with "Available tomorrow" and a live countdown; on its day (for example after midnight with the tab still open) choosing it and restarting boots straight into it. For testing, `?os=glasspanes` or `?os=fruitx` forces an OS and makes both available. |
| Clock menu | Date line, View as Analog / Digital, and a working **Show Seconds** toggle (no greyed "Open Date & Time…"). |
| Authentic resolution | Included (Appearance pane). Draws the desktop at 1280×800 with integer scaling when the screen allows. |
| Exposé, Cover Flow | Out of v1. |
| Dock Preferences | A small standalone window (Fruit menu ▸ Dock ▸ Dock Preferences…), not a System Configuration pane, so the pane list stays exactly as specified. |
| Help arrow | Points from the right of the menu (flipped) so it never falls off the left edge of the screen. |
| Clipboard text | Copy/Cut inside Fruit X are mirrored into an internal clipboard so Edit ▸ Paste knows when it can paste (browsers don't let pages read the clipboard freely). |
| Game modes | Replaced by **games** (see the Games section below and `docs/games.md`). Scoring is still not built: `src/core/scoring.ts` is the plugin point, and submitting records the day, files and streak, then empties Tasks and Finished. |
| Fonts | Lucida Grande / Lucida Sans Unicode when the computer has them; bundled DejaVu Sans fallback (Bitstream Vera licence). No free font is metric-compatible with Lucida Grande. |
| Boot chime | Original E-flat major (add 9) chord, rendered by `scripts/make-sounds.mjs` to `public/sounds/boot-chime.mp3`, with a Web Audio fallback. Only the global "Play user interface sound effects" switch silences it. |
| Alert sounds | Six originals: Meow, Seed, Rind, Pit, Peel, Zest (synthesised live). |

## GlassPanes RT

| Topic | Decision |
|---|---|
| Version | **Version 2002 Alpha**, build **2600.alpha** (`GP_VERSION` in `src/core/version.ts`). |
| Shared data | One file system, one user account, one history and one set of submitfolder.org favorites/history for both OSes. GlassPanes presents the same nodes with era names and paths (`gpNames.ts`): Local Disk (C:), My Documents, Documents and Settings, Program Files, WINDOWS, Recycle Bin. |
| Settings | GlassPanes' own settings live in `useGP` (`gpSettings.ts`, storage key `gp-settings`); account settings stay shared. |
| CSS | Everything is scoped under `.gp` so Fruit X's global styles never collide. Menus and cascades render on the screen layer (`toScreenLayer`), never inside a window. |
| Programs | Pane Explorer, Scratchpad, Internet Ruminator, Command Panel, Task Manager, plus Help and Support. Page Setup and Print are left out (decision 3 of the plan). |
| Hidden files | WINDOWS is a hidden-files folder ("These files are hidden…"); the Hidden attribute in Properties hides an item unless Folder Options shows hidden files. |
| Recycle Bin size | Recycle Bin Properties sets the maximum size; deleting more than that asks to delete permanently instead. |
| Daily content | Sticky notes can carry `"os": "fruitx"` or `"os": "glasspanes"`. The update note appears in About GlassPanes and System Properties; `aboutEgg` under the joke hardware; `seasonal.seekerHat` also puts a hat on the Start logo; Bliss gets falling snow in December. |
| Browser keys | Ctrl+Esc (Start), Ctrl+Shift+Esc (Task Manager), Alt+Tab, Alt+F4, F5 and Ctrl+R/W/N/T are taken where the browser allows; Ctrl+Alt+Del never reaches a page, so it isn't promised. The Win key opens Start on key-up. |

## Games

| Topic | Decision |
|---|---|
| Lineup | Six games a day, **2 3D, 2 Graphical, 2 Puzzle**, from a **rotating pool**. Rotation and the daily feed are built later, after the games. **Four puzzle games come before any Graphical or 3D game.** |
| Order of work | Games, then the OSes, then submission (submitfolder.org completely rebuilt), then the daily SDKs and difficulty standards, then one massive test of everything. The current submitfolder.org is a placeholder and isn't worked on before its stage. See [roadmap.md](roadmap.md). |
| Classes | 3D, Graphical and Puzzle are an internal blueprint only (never shown to players). Their rules are in `docs/games.md`. |
| Day length | Under 30 minutes for the whole lineup (was 5–10 minutes, written for lighter prompts). |
| Look | The OS frame is from 2002/2009; the game inside is modern (2026). Neither style leaks into the other. |
| Programs | Every game is installed on both computers: `/Applications/Sorts` on Fruit X, `C:\Games\Sorts.exe` on GlassPanes. Program nodes carry `os` so each computer sees only its own (`setViewingOs`, `isVisibleNode`); names stay unique across both. Older saves get the nodes on load (`withSystemNodes`). |
| Launch gate | Opening a game program shows an Open dialog filtered to its own file type, starting in Tasks. Only today's file is playable; older ones say they expired at midnight. |
| Files | One extension per game (`.sort`). The document icon is a page with the app's icon, in each OS's style. Double-click opens the game; Open With and GlassPanes' Properties know it. Contents are binary-looking, with the game and day encoded (never readable as text). |
| State | Saved per game per day in `useGameState` (storage key `games`, last 40 days), not in the file. Every copy of a day's file opens the same game. |
| Badge | Game files show no badge (untouched), a grey progress ring (how far, never how well), or a green check (done). |
| Results | No verdict inside a game. Results appear only when submitted at submitfolder.org. Scoring is handled separately by the owner. |
| Game marks | Files a game makes carry a hidden `tag` (game, day, role, generation). Copies drop it (`cloneTree`), so only originals count wherever they're moved or renamed. |
| Custom icons | Programs may give folders a custom icon (`icon` on the node), as era apps could (pasted icons, desktop.ini). Each shell draws its own version of the name. |
| Sorts | Puzzle class. No Save: the folder is the answer, read wherever it is. Done when every group folder holds four slips. Slip order is seeded by the date so everyone's slips match. Day label uses `number` from the day file when present, otherwise the date ("Sorts for December 19"). |
| Saving | Games with an end state save into their own file (File ▸ Save, greyed until finished; also an in-game button). The result is encoded inside the file; no new file is made unless the original is gone (then it's created in Finished). The badge's check belongs to the file that holds the save. |
| Chesser | Puzzle class, dark theme, amber signature. Five boards, one move each; Undo until Continue, which locks the board in. Board faces the side to move. Original piece set. Rules from chess.js (BSD-2-Clause). Day data: five `{ fen, best }` (UCI), validated for legality. |
| Autocomplete | Puzzle class, the edgy game. Three chats a day; a 30 s warmup with history, then 15 s per reply while their burst is still arriving (last message about 5 s before time). Three well-meaning suggestions; out of time sends the highlighted middle one. Characters stay polite: only quiet tells (cool bursts, short replies), plus rare parody blowups. Wall-clock timing; while you're away, one expiry happens and then the game waits (owner's choice over full autopilot). Our own dark messenger, not a copy of any real app. Overlapping chats are parked. |
| Pretenses | Puzzle class, lighthearted, set at a gallery opening. One word a day, three rounds, five lines each, then a typed word. 50/50 between lines and word on a fixed point scale; synonyms in full; the game forgives plurals and one slip. Guests never react to a choice. The cloth is never removed in the game, and the piece isn't literally the word. |
| Game library | Candidates live in `docs/library/`, one design brief per game: what it is and a plain-English plan. No feasibility, engineering or physics in them (the owner's call); that starts when a game is chosen. A brief is a proposal until the owner approves it. |
| Game fonts | Instrument Serif (Chesser), Bricolage Grotesque and Newsreader (Pretenses), Fraunces and Inter (all SIL Open Font License, via `@fontsource-variable`), loaded only inside games, never in the OS chrome. |
| Cheating | Not designed around beyond making in-world editing impossible. |

## Keyboard shortcuts in a browser

The menus show the real ⌘ shortcuts, and every menu item works by clicking. Some keystrokes never reach a web page:

- In a normal tab, the browser keeps ⌘N, ⌘T, ⌘W, ⌘Q (and on a Mac the system keeps ⌘Tab, ⌘Space, ⌘H, ⌘M, ⇧⌘Q and ⌥⌘⎋).
- The power screen offers **Use Fruit X in full screen**, which requests full screen and the Keyboard Lock API (Chrome/Edge only; Chrome 130+ asks permission). That frees the browser shortcuts; macOS system shortcuts may still be taken by the OS.
- Spotlight also opens with **⌥Space**, which works everywhere.
- On Windows, ChromeOS and Linux, Ctrl plays the part of ⌘.

Still to do: test on a real Mac in Chrome and Safari, windowed vs full screen, and record which shortcuts arrive.

## Wallpapers

`public/wallpapers/aurora.jpg`, `aurora-and-stars.jpg` (NASA ISS photos) and `bliss.jpg` (the CC0 "Bliss hill July 2017" photo, GlassPanes' default) are listed in `public/wallpapers/CREDITS.md` and downloaded by `node scripts/fetch-wallpapers.mjs`. Wikimedia rate-limited the download from the build environment, so the files are not committed yet; until they are, each OS draws its gradient fallback (an aurora gradient for Fruit X, a drawn sky-and-hill for Bliss). Run the script from any normal connection and commit the three files. The ISS-44 purple aurora is only 1,600×1,067; if it looks soft full-screen, swap in a higher-resolution public-domain ISS aurora (for example "ISS-44 pass through Aurora australis", 4,928×3,280) and update the credits.

## The shared world

How it works: [The Daily Folder Environment Engine](environment-engine.md).

| Topic | Decision |
|---|---|
| Classes redefined (owner) | **3D:** full photorealistic games where you control the character. **Graphical:** a 3D scene with one action for the player; the rest is animation, cutscene and scenery. Before this, Graphical meant 2D. *Its look was then changed the same day; see [The Graphical look](#the-graphical-look).* |
| One environment for both (owner) | Built first, on its own, as `src/world/`. Every Graphical and 3D game uses it. One line in the day file sets the weather. |
| Time of day (owner) | The player's own clock, moving at real speed. It never runs faster during play. |
| Target computer (owner) | Smooth on ordinary laptops with built-in graphics. Extras (reflections of nearby things, light shafts, finer clouds) switch on only when there's measured time to spare. |
| Weather with no line | Picked from the date with odds for the season, the same for everyone. Mild northern climate. |
| Where it is | Nowhere in particular, at 44° north. Sunrise, moon phase and stars are really worked out for that latitude and the player's clock. The player's location is never asked for. Summer time is ignored, so noon looks like noon. |
| Night | Darker than day but always readable: moonlight is boosted well past real, and a faint glow remains on moonless nights. |
| Fairness | Weather is the same for everyone; light isn't, because clocks differ. Light must never decide who does better, and wind that affects play comes from the day file, not from `world.wind`. |
| Lightning | At most three soft pulses a strike. With reduced motion: one slow swell and no bolt. |
| Engine | three.js 0.188 (MIT), used directly. Loaded only when a game opens. |
| Northern lights | They hang ahead of the way the game faces, not always north, so nobody misses them. |
| Stars | 5,080 real ones, from the Yale Bright Star Catalogue (public domain), packed by `scripts/make-stars.mjs`. Everything else in the sky is made in code. |

## The Graphical look

The style itself: [graphical-style.md](graphical-style.md). The story behind these: [graphical-history.md](graphical-history.md).

| Topic | Decision |
|---|---|
| Look (owner) | **Every Graphical game** uses Teardown's approach: small blocks, realistic light, rich surfaces. It covers ground, buildings, interiors and props. **Only 3D games are fully realistic.** |
| Look, sharpened (owner) | After seeing the first render: "way smaller blocks and a far more realistic look, based off the same core… realistic, modern, fresh-looking, passes as a 2026 game." Blocks are now 5 mm to 1 cm indoors. |
| Crawford's style (owner) | Modern, minimalist new money. The panelled walnut, gilt and leather version was turned down as "more 2000s". |
| Sky and weather (owner) | Still the Environment Engine's, unchanged, in both classes. |
| First Crawford attempt (owner) | **Scrapped and deleted:** the realistic people, their assets and tools, and the indoor changes to `src/world/`. Don't restore them. (The engine's indoor mode today was written fresh.) |
| People, before the Character Engine (owner) | *Superseded 2026-12-23 by the next lines.* Left out of Crawford for now. How they look is settled later, by the owner. **Everything around them is built:** they arrive, talk, walk off and sit, but have no body, so "all that is needed is an import to plug them in". |
| Crawford is always night (owner) | The one exception to the real-clock rule. Always 21:30. Date, moon and weather stay real. |
| How people look (owner) | "An expensive sculpted collectible": tall adult proportions, clean planes, simple dark eyes, great hair, rich modern clothes, in the same tiny blocks. Never realistic. |
| Faces (owner, 2026-12-23) | Clearly stylized and soft, chosen from old and new side by side. This replaces the "clean planes" and "simple dark eyes" above, which came out uncanny: deep sockets, hollow cheeks, chins like bulbs, one shared smirk. Age shows as soft tone, never carved lines, and everyone has their own resting expression. The rules are in [Faces](character-engine.md#faces). |
| Nobody is designed (owner) | People are used for one day's puzzle and never again, so the engine makes them from plain words in the day file, almost never repeated. |
| Staff and strangers | Crawford's waiters are permanent; the people in the lounge are different every night. *Suggested, never objected to.* |
| A word it doesn't know | An error while writing a day, skipped in front of a player. A typo can cost a hat, never the day. |
| The photograph | Guests with their back to the camera turn round in their chairs, and the camera is wide enough for both ends of the table. The whole point of the picture is seeing everyone. |
| Cutscene cameras | They follow whoever is walking, so a tall guest never loses their head. They were framed before anyone was visible. The desk camera is a little closer, because faces are worth seeing. |
| The staff's clothes | Black jacket and turtleneck, black trousers, long ivory apron. The same on every day; only the names on a day file change who is working. |
| Crawford's release | Registered as a game and in the sample day, but held out of the released site by `src/games/release.ts` until it has people, because its ending is a group photo. It then joins by itself. **It has had people since 2026-12-23, so it's in the released lineup,** merged with pull request 5. It also plays at `/crawford.html`. This replaces "not registered at all", so both computers could be tested. |
| Crawford's seats | 5, 6 and 7 are near the doors; 1, 2 and 10 near the fire; 5 under the vent. |
| How it's drawn | Merged blocks with light baked in Blender, not rays traced through volumes. Chosen for ordinary laptops; not yet proven on one. Colour is one dot per block, painted in the browser while loading; only light is downloaded. |
| Three engines (owner) | Everything shared by Graphical games lives in one of three: the Environment Engine (outside), the **Fine Voxel Engine** (everything built), and the **Daily Folder Character Engine** (everyone in it). |
| The Daily Folder Character Engine (owner, 2026-12-23) | The standard for people, as the other two are for places and skies. Every Graphical game makes its people with it; no game writes its own. It lives in `src/people/`, has its own reference (`docs/character-engine.md`) and its own test page (`/people.html`). Built from scratch: no downloaded bodies, scans or recorded motion. |
| Same look, different games | Blocks, quality of light and materials are shared and can't be redefined by a game. Colour, place, camera, mood and pace are each game's own. |
| Crawford on the engine | Moved over with nothing visibly changed, compared picture by picture. Its light didn't need baking again. |
| What the showroom is | A development page. The flat and the street in it are test scenes, never games, and don't ship. |
| Lamps | Real units, checked: 100 candela at 2 m gives 25 lux. |
| Phones | Not supported, and not tested (owner, confirmed). Desktop only for now. |
| Light files | Lossless. Compressed ones banded in the dark, and saved little. |
| Height of The Crawford | About 90 m above the river. Any higher and the floor hides the water from the desk. |
| Originality | Nothing of Teardown's is used: no textures, models, palettes or names. |

## Flyby

The plan: [flyby-plan.md](flyby-plan.md). From the owner in chat, 2026-12-25, unless it says otherwise.

| Topic | Decision |
|---|---|
| Time of day | Its own clock: morning, afternoon, midnight. The third exception to the real-clock rule |
| The planes | Nobody ever explains them (owner: "Hell no") |
| Logos | Cut. No brands on a banner either |
| The five kinds | Definition, Who Paid for This?, Torn, In Common, Where's This?. One of each in every catch, with its name and what to do written above the answer box |
| Outlines | Countries come as flags or outlines |
| Scoring | Full marks for 3 seconds, then an even slide to 70% at 15. Wrong is 0. Easy 4, medium 6, hard 10 |
| Bars | Three along the top, the open one split in five, with a fishing line and a float for the clock. They never change colour for right or wrong |
| Looking away | Loses the banner that's up, then the game waits |
| Who lands the fish | Changes daily and never depends on how you did |
| The finish page | Fades in over the live lake only once the car is out of sight. The answers are already kept if the window is closed before that |
| Lake Willow | Seen and approved by the owner before the rest was built ("It looks stunning") |
| Builders | Four separate chats, not helpers inside one (owner) |
| Which places are asked (building) | 144 countries. Near twins, sacred words and argued borders are left out, with a reason for each in `places/list.ts` |
| Spelling (building) | One slip is forgiven in words of five letters or more, unless it spells something else |
| The avalanche (building) | On days with deep snow, the swarm shakes one loose, and so does every fifth banner |
| A country's turn (building) | Used once, whichever way it's shown. "England" is wrong for the United Kingdom |
| Points (building) | Each banner's are kept to one decimal, and only the total is rounded |
| The flight of a banner (building) | A bend of 130 m, nearest 92 m away, 24 m up, 13 m/s, in over the right-hand shore. Letters are 3.55 to 4.1 m. A long message is narrowed, never shrunk |
| Smoke (building) | Hangs for 60 to 75 seconds, contrails for 110. Winding the day on clears them |
| How dark midnight is (building) | Never pitch black. Under cloud or with no moon, the lake keeps about as much light as a half moon gives (`starlight`) |
| An empty box (building) | Enter does nothing, so nobody throws a banner away by accident. The button reads Let It Go until something is typed, then Lock It In |
| Coming back part-way (building) | Straight to the dock at the next banner. The opening plays once a day |
| Lamplight on the dock (building) | The hand lantern stands between the two of them and lights itself after dark. The dock keeps its light off the water |

## Gavel

The plan: [gavel-plan.md](gavel-plan.md). All from the owner, 2026-12-23.

| Topic | Decision |
|---|---|
| Length | About 15 minutes. Never on the same day as Crawford |
| Time of day | Its own clock: morning to afternoon on both days, with the night sped up between. The second exception to the real-clock rule, after Crawford |
| Words only | No photographs or pictures of evidence anywhere in the folder. Evidence is a written description by an investigator |
| No notes | No pen or underlining: "the point is remembering" |
| Too much to read | On purpose. Choosing what to read is the first skill |
| Not guilty | Also asks who should be investigated next |
| Scoring | 50 for the verdict, 50 for how close the sentence is to what the public would accept if it knew everything |
| The room's reaction | The same size and split whatever the ruling |
| Regulars | A permanent cast of about 14, whose habits players learn over time |
| The sample day | `default.json` holds one of every built game, so it has Gavel and Crawford together. Real days never do |
| Its own clock (code) | A game may run its own time of day through the Environment Engine, as Gavel and [Flyby](#flyby) do. The second day uses the first day's weather line |
| The night | Twelve seconds, in one shot, with the traffic melting into streaks. Nothing flashes while time runs |
| The courthouse | A free-standing building with steps, columns and a tower (owner: "It's beautiful"). Dark stone, cool inside, warm lamps |
| Where the witness stands | Standing, in the box beside the bench. You lean to your left to see them past your lamp |
| Close-ups in the hearing | The camera never leaves the bench while people speak. It leans in instead, like a person paying attention |
| Reading the folder (2026-12-31) | From straight above, and the words come up once the camera has stopped. It used to lean back nine degrees, and Firefox couldn't draw the words ([why](building-games.md#traps-we-already-hit)). |
| Your own body | A sleeve, a cuff and a hand, in one medium skin tone for everybody. No ring, no polish, no face, ever |
| Who fills the room | Everybody in the case and the eight strangers nearest the aisle are full people. The rest are one crowd drawn together, for 6 metres and further |
| How the verdict is shown | One shot from above with both halves in it, then the defendant, then the family. The same length for guilty and not guilty |
| Lawyers and investigators | React like people at work: relieved, tired or annoyed. Only the public weeps and cheers |
| Clothes | Court, press, street, police and custody sets live in the Character Engine's shared wardrobe. A set has to be asked for, so nothing in Crawford changed. No real badge, force or uniform. Nobody wears violet, which is the colour of the stamp |
| Movement | Feelings, gestures and holding things are off until a game asks for them, so Crawford's people move as before |
| Traffic | Never part of play. Cars wait before anybody crosses |
| Fog at night | Outdoors, the exposure allows for the glow round lamps, so a foggy night isn't a yellow whiteout |
| Closing the folder | Final. Whoever was still going to walk in does so, one after another, and then the requests begin. It never reopens (from a blind play-through, where it took three tries to leave) |
| After an interruption | You're back on the page you were reading. What the visitor said or left is in the list, marked New |
| Lamps at dusk and dawn | Lamplight outdoors keeps its night colour. The camera's white balance only acts on daylight |
| Grey weather | Gavel is exposed a little brighter under a grey sky, so faces stay readable |
| Loudest sound | Nothing in Gavel is louder than the gavel, thunder included |
| Two-press buttons (code) | "It won't open again. Close it?" and "Final. Sign it?" stay until the player does something else. They never time out |
| A wrong charge | Must be wrong in its own words, so a careful reader can always get there ([how](writing-a-case.md)) |

## Testing

| Command | What it does |
|---|---|
| `npm test` | Vitest: no-dead-menus for both OSes (every menu bar, context, Dock and clock menu; every GlassPanes window menu, window menu, Start menu cascade, taskbar, desktop and item menu, in several states), settings tests (each System Configuration control, and each GlassPanes setting, changes stored state that something else reads), virtual file system, RTF reader/writer, day files. |
| `npm run visual` | Playwright screenshots of every major surface of both OSes compared with `tests/visual/baseline` (start `npm run dev` first). `npm run visual:update` accepts changes. Baselines are taken on Linux with the DejaVu fallback font. Game screenshots are taken with reduced motion so they're stable. Note: text-only changes can fall under the 0.2% threshold. |
| `tests/games.test.ts` | Game files (encoding, extension, saves), seeding, and each game's logic: Sorts' folder, Chesser's undo and lock-in, Autocomplete's clock and away rule. |
| `npm run voxel` | Opens every place built with the Fine Voxel Engine, stands at every camera by day, on a wet night and in low sun, and reports shader errors, heavy views and black or burnt pictures. Runs its own server. |
| `tests/crawford.test.ts` | Seats and wishes, whether a night is fair, the steps of the night, running out of time, the photo in the file. |
| `npm run play` | Plays Gavel by itself, start to finish, with a picture every few seconds. Fails on any error ([how](testing-graphical-games.md#gavel-plays-itself)). |
| `npm run case check` | Every written case of Gavel: what's broken, what's weak, how it adds up ([guide](writing-a-case.md)). |
| `tests/gavel*.test.ts` | How a case goes, its clocks, saving and scoring; the case format and its checker; every case in `cases/`. |
| `tests/acting.test.ts`, `crowd`, `arm`, `wardrobe`, `traffic` | People acting, holding things and handing them over; the crowd; the judge's arm; the court clothes; cars and crossing the road. |
| `tests/people.test.ts` | Every word the Character Engine knows, the same people every time, no look-alikes within a party or between days, sizes. |
| `tests/faces.test.ts` | The chin turns with the head, proportions, resting expressions. |
| By eye, and by script | What none of these can see, and how to look at it: [testing-graphical-games.md](testing-graphical-games.md). |
| `tests/voxel.test.ts` | The material library, every baked place (no drafts, within limits), screens, skipping, walking and late clicks. |
| `tests/world.test.ts` | The weather line and its typos, changes through the day, seasonal odds, sun and moon times, and the frame-rate keeper. The picture itself is checked by eye at `/weather.html`. |
| Overlay tool | Dev only: **Ctrl+Alt+O** lays a reference screenshot over the screen. Put screenshots in `reference/` (git-ignored) or pick a file. Alt-drag or arrow keys to align. |

## Deploying

`.github/workflows/deploy.yml` builds and deploys to GitHub Pages on every push to `main`. It needs **Settings ▸ Pages ▸ Source: GitHub Actions**, which has been on since 2026-12-26; the first deploy to finish was that day's. **Never set the source to "Deploy from a branch":** that publishes the source code as it is, which a browser can't run, so the page is blank while GitHub reports success. Every deploy before that date built, then failed at its last step because Pages was off. `ci.yml` runs typecheck, tests and build on other branches.

## Daily content

The day file's fields and each game's data format are in [daily-content.md](daily-content.md). `default.json` carries one sample puzzle for each game, so every day without its own file has the same games during alpha.
