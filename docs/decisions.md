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
| Game modes | Not built (parked). `src/core/scoring.ts` is the plugin point. Submitting at submitfolder.org records the day, files and streak, then empties Tasks and Finished. |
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

## Keyboard shortcuts in a browser

The menus show the real ⌘ shortcuts, and every menu item works by clicking. Some keystrokes never reach a web page:

- In a normal tab, the browser keeps ⌘N, ⌘T, ⌘W, ⌘Q (and on a Mac the system keeps ⌘Tab, ⌘Space, ⌘H, ⌘M, ⇧⌘Q and ⌥⌘⎋).
- The power screen offers **Use Fruit X in full screen**, which requests full screen and the Keyboard Lock API (Chrome/Edge only; Chrome 130+ asks permission). That frees the browser shortcuts; macOS system shortcuts may still be taken by the OS.
- Spotlight also opens with **⌥Space**, which works everywhere.
- On Windows, ChromeOS and Linux, Ctrl plays the part of ⌘.

Still to do: test on a real Mac in Chrome and Safari, windowed vs full screen, and record which shortcuts arrive.

## Wallpapers

`public/wallpapers/aurora.jpg`, `aurora-and-stars.jpg` (NASA ISS photos) and `bliss.jpg` (the CC0 "Bliss hill July 2017" photo, GlassPanes' default) are listed in `public/wallpapers/CREDITS.md` and downloaded by `node scripts/fetch-wallpapers.mjs`. Wikimedia rate-limited the download from the build environment, so the files are not committed yet; until they are, each OS draws its gradient fallback (an aurora gradient for Fruit X, a drawn sky-and-hill for Bliss). Run the script from any normal connection and commit the three files. The ISS-44 purple aurora is only 1,600×1,067; if it looks soft full-screen, swap in a higher-resolution public-domain ISS aurora (for example "ISS-44 pass through Aurora australis", 4,928×3,280) and update the credits.

## Testing

| Command | What it does |
|---|---|
| `npm test` | Vitest: no-dead-menus for both OSes (every menu bar, context, Dock and clock menu; every GlassPanes window menu, window menu, Start menu cascade, taskbar, desktop and item menu, in several states), settings tests (each System Configuration control, and each GlassPanes setting, changes stored state that something else reads), virtual file system, RTF reader/writer, day files. |
| `npm run visual` | Playwright screenshots of every major surface of both OSes compared with `tests/visual/baseline` (start `npm run dev` first). `npm run visual:update` accepts changes. Baselines are taken on Linux with the DejaVu fallback font. |
| Overlay tool | Dev only: **Ctrl+Alt+O** lays a reference screenshot over the screen. Put screenshots in `reference/` (git-ignored) or pick a file. Alt-drag or arrow keys to align. |

## Deploying

`.github/workflows/deploy.yml` builds and deploys to GitHub Pages on every push to `main`. Pages must be switched on once in the repo settings (Settings ▸ Pages ▸ Source: GitHub Actions). `ci.yml` runs typecheck, tests and build on other branches.

## Daily content

Each day can have `public/days/YYYY-MM-DD.json`; otherwise `public/days/default.json` is used. Fields: `notification`, `wallpaper` `{id, name, src, credit}`, `stickies` `[{id, text, color, x, y}]`, `update` `{title, notes[]}`, `aboutEgg`, `loginMessage`, `seasonal` `{seekerHat, snowOnLogo}`, `tasks` `[{name, content}]` (dropped into /Tasks once per day).
