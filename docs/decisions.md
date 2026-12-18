# Fruit X Tabby — decisions and status

This is the running log next to [the plan](fruitx-plan.md). If the plan and this file disagree, this file wins (it is newer).

## Decided

| Topic | Decision |
|---|---|
| Build order | Fruit X Tabby first, completely. GlassPanes RT comes after. |
| Version | Alpha: About shows **Version 10.6 Alpha**, build **10A001**. No inception date yet, so no day counter and no 10.6.N. Change it in `src/core/version.ts` when a start date exists. |
| Version click | Clicking the version line in About My Fruit cycles Version → Build → Serial Number (era behaviour; the serial is generated per install). |
| Daily reset | Local midnight for each player, not coordinated. `src/core/time.ts` → `dayKey()`. |
| OS alternation | Off (`OS_ALTERNATION_ENABLED = false` in `src/core/version.ts`). Fruit X runs every day. Startup Disk shows GlassPanes RT greyed with the real reason "Not installed yet"; with alternation on it shows "Available tomorrow" and a live countdown. |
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

## Keyboard shortcuts in a browser

The menus show the real ⌘ shortcuts, and every menu item works by clicking. Some keystrokes never reach a web page:

- In a normal tab, the browser keeps ⌘N, ⌘T, ⌘W, ⌘Q (and on a Mac the system keeps ⌘Tab, ⌘Space, ⌘H, ⌘M, ⇧⌘Q and ⌥⌘⎋).
- The power screen offers **Use Fruit X in full screen**, which requests full screen and the Keyboard Lock API (Chrome/Edge only; Chrome 130+ asks permission). That frees the browser shortcuts; macOS system shortcuts may still be taken by the OS.
- Spotlight also opens with **⌥Space**, which works everywhere.
- On Windows, ChromeOS and Linux, Ctrl plays the part of ⌘.

Still to do: test on a real Mac in Chrome and Safari, windowed vs full screen, and record which shortcuts arrive.

## Wallpapers

`public/wallpapers/aurora.jpg` and `aurora-and-stars.jpg` are the NASA ISS photos listed in `public/wallpapers/CREDITS.md`. If a file is missing, Fruit X shows a generated aurora-like gradient instead. The ISS-44 purple aurora is only 1,600×1,067; if it looks soft full-screen, swap in a higher-resolution public-domain ISS aurora (for example "ISS-44 pass through Aurora australis", 4,928×3,280) and update the credits.

## Testing

| Command | What it does |
|---|---|
| `npm test` | Vitest: no-dead-menus (every menu bar, context, Dock and clock menu in several app states), System Configuration controls (each control changes stored state that something else reads), virtual file system, RTF reader/writer. |
| `npm run visual` | Playwright screenshots of every major surface compared with `tests/visual/baseline` (start `npm run dev` first). `npm run visual:update` accepts changes. Baselines are taken on Linux with the DejaVu fallback font. |
| Overlay tool | Dev only: **Ctrl+Alt+O** lays a reference screenshot over the screen. Put screenshots in `reference/` (git-ignored) or pick a file. Alt-drag or arrow keys to align. |

## Deploying

`.github/workflows/deploy.yml` builds and deploys to GitHub Pages on every push to `main`. Pages must be switched on once in the repo settings (Settings ▸ Pages ▸ Source: GitHub Actions). `ci.yml` runs typecheck, tests and build on other branches.

## Daily content

Each day can have `public/days/YYYY-MM-DD.json`; otherwise `public/days/default.json` is used. Fields: `notification`, `wallpaper` `{id, name, src, credit}`, `stickies` `[{id, text, color, x, y}]`, `update` `{title, notes[]}`, `aboutEgg`, `loginMessage`, `seasonal` `{seekerHat, snowOnLogo}`, `tasks` `[{name, content}]` (dropped into /Tasks once per day).
