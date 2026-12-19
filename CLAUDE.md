# The Daily Folder — read this first

A daily puzzle game that happens inside a parody computer. Two parody operating systems take turns, one per local day: **Fruit X Tabby** (Snow Leopard era) and **GlassPanes RT** (early-2000s era). Each day, files arrive in **Tasks**; the player solves them by renaming, moving, editing and deleting files, puts the results in **Finished**, and submits the folder at **submitfolder.org** (the only site the in-game browsers can reach). The folder *is* the answer: the fake OS is part of the puzzle, not a skin.

## Where things are written down

| File | What it holds | When to read it |
|---|---|---|
| `docs/games.md` | The game: daily loop, puzzle modes, scoring, tone, day files | Any game, mode, puzzle or daily-content work |
| `docs/decisions.md` | Every decision made so far; **wins over the plans** if they disagree | Before changing behaviour; add a line when you decide something |
| `docs/sessions.md` | Handoff log: what each chat did, what's unfinished, what's next | First thing in a new chat (newest entry at the top) |
| `docs/fruitx-plan.md`, `docs/glasspanes-plan.md` | The full OS specs | When touching either OS |

At the end of every chat that changed something, add an entry to the top of `docs/sessions.md`, and record any decision in `docs/decisions.md`.

## Rules that never bend

- **No dead menus.** Every menu item either works or is visibly greyed for a real reason (with an `enabled` rule). Removing an item is allowed; a fake one never is. `tests/menus.test.ts` and `tests/gpmenus.test.ts` enforce it.
- **Every setting has a real effect.** A control must change stored state that something else reads. `tests/settings.test.ts` and `tests/gpsettings.test.ts` enforce it.
- **Everything is original.** No Apple or Microsoft logos, icons, wallpapers, sounds, fonts or copy. Parody names only. The GlassPanes logo is a see-through sash window and is **never** a waving four-pane flag or four floating tiles.
- **Games don't know which OS they run on.** They work only with the shared file system, their saved state and the day file, through the `GameHost` each shell provides; each shell decides how the frame looks.
- **No real-world tracking or personal data** leaves the player's browser. Everything is saved locally (`localStorage`, prefix `fruitx:v1:`).
- **Daily reset is local midnight** for each player, not coordinated. Version stays **Alpha** (no start date yet).

## How the code is laid out

- `src/core/` — shared engine: virtual file system (`fs.ts`), settings, day loader (`day.ts`), history, scoring runner (`scoring.ts`), OS choice (`os.ts`), storage, version.
- `src/wm/` — window manager shared by both shells. `src/menus/` — menus as data. `src/ui/` — alerts, context menus, drag.
- `src/games/` — the games (OS-neutral): registry, game files, per-day state, and one folder per game (`sorts/`). Each shell hosts them from `apps/games/`.
- `src/sites/submitfolder/` — submitfolder.org, shared by Sahara (Fruit X) and Internet Ruminator (GlassPanes).
- `src/shells/fruitx/` and `src/shells/glasspanes/` — the two OSes. GlassPanes CSS is scoped under `.gp`; Fruit X CSS is global.
- `public/days/` — daily content (`default.json`, optional `YYYY-MM-DD.json`, listed in `index.json`).
- Testing an OS on any date: add `?os=glasspanes` or `?os=fruitx` to the URL.

## Checking your work (all of it, every time)

```bash
npx tsc -b          # typecheck
npx vitest run      # unit tests: no dead menus, settings, file system, RTF, day files
npm run build       # production build
npm run dev         # then, in another terminal:
npm run visual      # screenshots of both OSes vs tests/visual/baseline
```

- `npm run visual:update` rewrites **every** baseline. Afterwards, restore the ones you didn't mean to change with `git checkout -- <files>` so the diff only holds intended changes.
- Also click through the change in a real browser (Playwright is preinstalled; `require('playwright')`). The dev build exposes `window.__fx` (Fruit X) and `window.__gp` (GlassPanes) for scripted menu smoke tests.
- Report honestly: if something wasn't verified, say so.

## Git

- Work on the branch the session names; never push to `main` directly. PRs only when asked.
- Commit messages end with the session's `Co-Authored-By` and `Claude-Session` lines. Never put a model name in commits, code or docs.
- `main` deploys to GitHub Pages (`.github/workflows/deploy.yml`); other branches run CI (`ci.yml`).
