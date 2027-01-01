# The Daily Folder

A daily puzzle game that happens inside a parody computer. Two operating systems take turns, one per local day:

- **Fruit X Tabby**, the Snow Leopard–era desktop
- **GlassPanes RT**, the early-2000s desktop with the blue taskbar and the green hill

Both share one file system, one account and one history, so files you leave on one are waiting on the other.

- Specs: [docs/fruitx-plan.md](docs/fruitx-plan.md), [docs/glasspanes-plan.md](docs/glasspanes-plan.md)
- The games and the rules they follow: [docs/games.md](docs/games.md)
- Making a game: [docs/making-a-game.md](docs/making-a-game.md), and the [three classes](docs/game-classes.md)
- The look of every Graphical game: [docs/graphical-style.md](docs/graphical-style.md), the engine they're all built with, [the Fine Voxel Engine](docs/fine-voxel-engine.md), everyone who appears in them, [the Character Engine](docs/character-engine.md), and the first one, [Crawford](docs/crawford-plan.md)
- How those came about, and how to test them: [docs/graphical-history.md](docs/graphical-history.md), [docs/testing-graphical-games.md](docs/testing-graphical-games.md)
- The code side of adding one: [docs/building-games.md](docs/building-games.md)
- The sky, weather and light in Graphical and 3D games: [docs/environment-engine.md](docs/environment-engine.md)
- Writing a day's puzzles: [docs/daily-content.md](docs/daily-content.md)
- The plan from here to launch: [docs/roadmap.md](docs/roadmap.md)
- Decisions, status and how things are tested: [docs/decisions.md](docs/decisions.md)
- What each work session did and what's next: [docs/sessions.md](docs/sessions.md); contributor rules in [CLAUDE.md](CLAUDE.md)

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173 and press the power button. Today's OS is chosen by date; add `?os=glasspanes` or `?os=fruitx` to the address to pick one.

Other pages: `/crawford.html`, `/gavel.html` and `/flyby.html` play those games without either OS. While developing there are also `/people.html` (everyone the Character Engine can make), `/voxel.html` (materials, props and places), `/weather.html` (sky and weather), `/machines.html` (Flyby's planes, banners and cars) and `/tackle.html` (its hands, rods and fish).

## Check it

```bash
npm run typecheck
npm test
npm run build
```

`npm run voxel` opens every block-built place and reports anything wrong. With `npm run dev` running, `npm run visual` compares screenshots of both OSes against `tests/visual/baseline`.

## Layout

```
src/
├─ App.tsx          picks today's OS (core/os.ts) and loads its shell
├─ core/            file system, settings, day loader, history, scoring, sounds, storage, OS choice
├─ wm/              window manager shared by both shells (z-order, focus, programs)
├─ menus/           menus as data, menu rendering, shortcut matching
├─ ui/              transient UI state: alerts, context menus, drag
├─ games/           the games (Sorts, Chesser, Autocomplete, Pretenses, Crawford, Gavel, Flyby), shared by both shells
├─ world/           the Environment Engine: sky, weather, light and time for Graphical and 3D games
├─ people/          the Character Engine: makes everyone in a Graphical game from a plain description
├─ voxel/           the Fine Voxel Engine: places, film, screens and light for Graphical games (baked by tools/voxel)
├─ sites/           submitfolder.org, shared by Sahara and Internet Ruminator
└─ shells/
   ├─ fruitx/       theme, icons, session, menu bar, Dock, desktop, windows, dialogs, system, apps
   └─ glasspanes/
      ├─ theme/     Luna-era styles (scoped under .gp), cursors
      ├─ icons/     original SVG icon set, including the see-through sash logo
      ├─ session/   power, boot, setup, Welcome screen, log off, turn off, stand by
      ├─ taskbar/   taskbar, notification area, clock
      ├─ startmenu/ Start menu and All Programs
      ├─ desktop/   desktop icons, wallpaper
      ├─ windows/   window chrome, in-window menus, minimize/maximize, cascade/tile
      ├─ dialogs/   Run, Open/Save As, Open With, Create Shortcut
      ├─ system/    message boxes, balloons, file operations, drag and drop, keyboard
      └─ apps/      explorer, scratchpad, ruminator, cmdpanel, taskmgr, help, games
public/             fonts, sounds, wallpapers, daily content (days/), the Graphical games' finished places (crawford/, gavel/, flyby/), spelling dictionary
tools/              makes the block-built places: voxel/ is the engine's making side, crawford/, gavel/ and flyby/ are its games (Python and Blender). case/ turns a written case into a day of Gavel, and flyby/banners/ does the same for Flyby
cases/, banners/    days of Gavel and of Flyby, written as plain text
scripts/            screenshots, the voxel check, and one-off makers of fonts, sounds, stars
tests/              unit tests, and the screenshot baselines (visual/)
docs/               everything written down; CLAUDE.md says what to read when
```

Everything in both systems (icons, sounds, copy) is original. They're parodies and aren't affiliated with any real computer or software company.
