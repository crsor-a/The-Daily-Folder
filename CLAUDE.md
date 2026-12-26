# The Daily Folder — read this first

A daily puzzle game that happens inside a parody computer. Two parody operating systems take turns, one per local day: **Fruit X Tabby** (Snow Leopard era) and **GlassPanes RT** (early-2000s era). Each day, files arrive in **Tasks**, including one file per game in the day's lineup; the player opens them, plays, puts the results in **Finished**, and submits the folder at **submitfolder.org** (the only site the in-game browsers can reach). The folder *is* the answer: the fake OS is part of the puzzle, not a skin.

**Where it stands:** both OSes are built, and so are four puzzle games (**Sorts**, **Chesser**, **Autocomplete**, **Pretenses**) and three Graphical games, **Crawford**, **Gavel** and **Flyby**. The goal is six games a day (2 3D, 2 Graphical, 2 Puzzle) from a rotating pool. `docs/roadmap.md` has the staged plan. We're in **Stage 1 (games)**: puzzles are done, and so are the three engines every Graphical game is made with: the Environment Engine (sky, weather, light, time of day), the Fine Voxel Engine (everything built) and the Character Engine (everyone in it). One more Graphical game is next, then 3D. The built ones also have a page of their own: `/crawford.html`, `/gavel.html` and `/flyby.html`. `main` is published on GitHub Pages as an alpha; the launch is still to come (`docs/roadmap.md`, Stage 6).

## Where things are written down

| File | What it holds | When to read it |
|---|---|---|
| `docs/making-a-game.md` | The whole process: the brief, defaults for everything unsaid, what "finished" means, what the owner wants | **Before making any game** |
| `docs/game-classes.md` | What Puzzle, Graphical and 3D games are, and how to build each | Before making any game |
| `docs/graphical-style.md` | The one look every Graphical game uses: very small blocks, realistic light, modern | Before making anything visible in a Graphical game |
| `docs/fine-voxel-engine.md` | The Daily Folder Fine Voxel Engine: starting a game's scene, the materials and props, light, cameras, checks | Building anything visible in a Graphical game |
| `docs/character-engine.md` | The Daily Folder Character Engine: describing people in plain words, never the same person twice, putting them in a game | Before anyone appears in a Graphical game, or writing a day file with people in it |
| `docs/testing-graphical-games.md` | Looking at a Graphical game, playing it by script, comparing old and new, what each check can't see | After changing anything visible in a Graphical game |
| `docs/graphical-history.md` | How the Graphical games and the engines came about, and what was tried and turned down | Before proposing a new look, or if you wonder why something is the way it is |
| `docs/crawford-plan.md` | Crawford, the first Graphical game: how it plays, the place, the code, the people | Building or changing Crawford |
| `docs/gavel-plan.md` | Gavel, the second Graphical game: the world, how it plays, its people, the code. `docs/gavel-agreement.md` has every size, mark and name its places use | Building or changing Gavel |
| `docs/writing-a-case.md` | How to write a day of Gavel, start to finish, with the `npm run case` commands | Before writing or checking a case |
| `docs/flyby-plan.md` | Flyby, the third Graphical game: how it plays, the lake, the opening and the ending, the code. `docs/flyby-agreement.md` has every size, mark and name | Building or changing Flyby |
| `docs/writing-a-flyby.md` | How to write a day of Flyby's banners, with the `npm run flyby` commands | Before writing or checking banners |
| `docs/games.md` | Daily loop, rules for every game, each built game, judging ideas, tone | Any game work or brainstorm |
| `docs/building-games.md` | How games plug in, the steps to add one, traps already hit | Before writing game code |
| `docs/environment-engine.md` | The Daily Folder Environment Engine: using, changing and testing the shared sky, weather, light and time | Before making a Graphical or 3D game, or touching `src/world/` |
| `docs/daily-content.md` | Day files, each game's data format, how to write good puzzles | Writing or checking daily puzzles |
| `docs/roadmap.md` | The staged plan to launch, what each stage needs, ideas pitched and turned down | Choosing what to do; before pitching anything |
| `docs/library/README.md` | Researched game candidates for all three classes, one design brief each. Proposals, not approved | Choosing the next game; before building one that has a brief |
| `docs/decisions.md` | Every decision made so far; **wins over the plans** if they disagree | Before changing behaviour; add a line when you decide something |
| `docs/sessions.md` | Handoff log: what each chat did, what's unfinished, what's next | First thing in a new chat (newest entry at the top) |
| `docs/fruitx-plan.md`, `docs/glasspanes-plan.md` | The full OS specs | When touching either OS |

At the end of every chat that changed something, add an entry to the top of `docs/sessions.md`, record any decision in `docs/decisions.md`, and update `docs/roadmap.md`. Each fact lives in one file; link to it instead of repeating it.

## How we work together

- **Design first, then build.** The owner brainstorms in chat. Don't write code while an idea is being worked out; build when told to, or when given a full spec. Then don't ask setup questions: `docs/making-a-game.md` has a default for everything.
- **The owner's ideas lead.** Sharpen them, plug the holes, and say plainly what won't work and why. When pitching, meet the bar in `docs/games.md` ▸ Judging an idea, and check the roadmap for what was already turned down.
- **Quoted wording is a direction, not final copy.** "Something along the lines of" means write it better.
- **Stay in the current stage.** Leave submitfolder.org alone until Stage 3, when it's completely rebuilt; scoring, rotation and the daily bot also have their own stages. Note ideas for later stages in the roadmap instead of building them.
- **Aim to impress.** Each game should be memorable and look like nothing else in the lineup.
- **Do the job that was asked.** Found a bug on the way? Note it in the roadmap and stay on task.
- **Show it.** Send screenshots of finished visual work, taken from a real play-through.
- **Say what you didn't check,** and own mistakes plainly.

## Rules that never bend

- **No dead menus.** Every menu item either works or is visibly greyed for a real reason (with an `enabled` rule). Removing an item is allowed; a fake one never is. `tests/menus.test.ts` and `tests/gpmenus.test.ts` enforce it.
- **Every setting has a real effect.** A control must change stored state that something else reads. `tests/settings.test.ts` and `tests/gpsettings.test.ts` enforce it.
- **Everything is original.** No Apple or Microsoft logos, icons, wallpapers, sounds, fonts or copy. Parody names only. The GlassPanes logo is a see-through sash window and is **never** a waving four-pane flag or four floating tiles.
- **Games don't know which OS they run on.** They work only with the shared file system, their saved state and the day file, through the `GameHost` each shell provides; each shell decides how the frame looks.
- **The frame is old, the game is new.** Window frames and menus belong to 2002 or 2009; everything inside a game looks modern. Neither style leaks into the other.
- **Only 3D games are realistic.** Every Graphical game uses the block look in `docs/graphical-style.md`; its sky and weather still come from the Environment Engine.
- **No verdict inside a game.** Show progress and what physically happened, never whether it was right. Results come only after submitting.
- **Games only open from today's file.** Opening a game program asks for a file; there is no practice mode.
- **No real-world tracking or personal data** leaves the player's browser. Everything is saved locally (`localStorage`, prefix `fruitx:v1:`).
- **Time of day in games is the player's real clock,** never sped up (three exceptions, by the owner: Crawford is always night, and Gavel and Flyby each keep a clock of their own), and the day's weather comes from the day file or the date, never the player's location.
- **Desktop only, for now.** Don't design or test for phones; the smallest screen is 1024×700.
- **Daily reset is local midnight** for each player, not coordinated. Version stays **Alpha** (no start date yet).

## How the code is laid out

- `src/core/` — shared engine: virtual file system (`fs.ts`), settings, day loader (`day.ts`), history, scoring runner (`scoring.ts`), OS choice (`os.ts`), storage, version.
- `src/wm/` — window manager shared by both shells. `src/menus/` — menus as data. `src/ui/` — alerts, context menus, drag.
- `src/games/` — the games (OS-neutral): registry, game files, per-day state, and one folder per game (`sorts/`, `chesser/`, `autocomplete/`, `pretenses/`, `crawford/`, `gavel/`, `flyby/`). Each shell hosts them from `apps/games/`.
- `src/world/` — the Environment Engine, the shared world for Graphical and 3D games: `WorldView.tsx` is what a game uses; `forecast.ts` reads the day file's `weather` line. Never build a second sky, sun or weather. `range/` and `weather.html` are its test page.
- `src/voxel/` + `tools/voxel/` — the Fine Voxel Engine every Graphical game is built with. Start a scene with `python tools/voxel/new.py <game> <place>`; never write a second engine. `voxel.html` is its showroom (development only). `tools/crawford/`, `tools/gavel/` and `tools/flyby/` build each game's places into `public/`.
- `src/people/` — the Character Engine: makes everyone in a Graphical game from a plain description. Never model a person by hand. `people.html` is its lineup page and `tackle.html` shows its hands, rods and fish (development only).
- `cases/` + `tools/case/` — Gavel's cases as plain text, and what checks them and puts them in a day.
- `banners/` + `tools/flyby/banners/` — Flyby's days as plain text, and what checks them and puts them in a day.
- `src/sites/submitfolder/` — submitfolder.org, shared by Sahara (Fruit X) and Internet Ruminator (GlassPanes).
- `src/shells/fruitx/` and `src/shells/glasspanes/` — the two OSes. GlassPanes CSS is scoped under `.gp`; Fruit X CSS is global.
- `public/days/` — daily content (`default.json`, optional `YYYY-MM-DD.json`, listed in `index.json`).
- Testing a game in any weather (dev only): `?weather=snow&clock=21:30`.
- Testing an OS on any date: add `?os=glasspanes` or `?os=fruitx` to the URL.

## Checking your work (all of it, every time)

```bash
npx tsc -b          # typecheck
npx vitest run      # unit tests: no dead menus, settings, file system, RTF, day files, games
npm run build       # production build
npm run dev         # then, in another terminal:
npm run visual      # screenshots of both OSes vs tests/visual/baseline
npm run voxel       # only after touching src/voxel, tools/voxel or a Graphical game's places
npm run loud        # only after touching Gavel's or Flyby's sounds, or the weather's
```

- `npm run visual:update` rewrites **every** baseline. Afterwards, restore the ones you didn't mean to change with `git checkout -- <files>` so the diff only holds intended changes.
- `ONLY=fruitx npm run visual` and `ONLY=glasspanes npm run visual` can run at the same time, which halves the wait.
- `npm run visual` hides every Graphical game's 3D picture, so after changing anything visible in a Graphical game, take pictures inside it: `docs/testing-graphical-games.md`.
- Restart `npm run dev` before `npm run visual` or any scripted browser test if you edited source while it was running.
- Also click through the change in a real browser (Playwright is preinstalled; `require('playwright')`). The dev build exposes `window.__fx` (Fruit X) and `window.__gp` (GlassPanes) for scripted menu smoke tests.
- Report honestly: if something wasn't verified, say so.

## Git

- Work on the branch the session names; never push to `main` directly. PRs only when asked.
- Commit messages end with the session's `Co-Authored-By` and `Claude-Session` lines. Never put a model name in commits, code or docs.
- `main` deploys to GitHub Pages (`.github/workflows/deploy.yml`); other branches run CI (`ci.yml`).
