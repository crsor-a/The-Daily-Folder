# Building a game: the code

Start with [making-a-game.md](making-a-game.md); this page is its code steps.

How a game plugs into the two computers, and the steps to add one. What each game *is* lives in [games.md](games.md); how to write a day's puzzles lives in [daily-content.md](daily-content.md).

## The pieces

```
src/core/fs.ts    GameId, GAME_IDS, GAME_FILE_TYPES (name, extension, kind), APP_NODE, GAME_PROGRAMS
src/games/
  types.ts        GameDef, GameHost, GameViewProps, Ticket, TicketBadge, DayGames
  registry.ts     GAMES: every installed game (name, class, inner size, badge, save, lazy view)
  tickets.ts      game files: ticketContent, parseTicket, ticketOf; withSaveData, readSaveData; seeded()
  state.ts        saved state per game per day: useGameState, gameRecord (last 40 days)
  seed.ts         VALIDATE, and seedGameFiles: drops today's game files into Tasks
  audio.ts        synth helpers for sound effects: burst, thump, tone
  <game>/         data.ts, logic.ts, <Game>View.tsx, <game>.css, sound.ts, art
src/shells/fruitx/apps/games/gameApps.tsx       hosts every game as a Fruit X app
src/shells/glasspanes/apps/games/gpGames.tsx    hosts every game as a GlassPanes program
```

What a game may touch: the shared file system, its own state record, the day's puzzle data, and the `GameHost` it is handed (`fileBrowser`, `trashName`, `displayName`, `reveal`, `openFolder`, `putBack`, `sounds`, `close`). It never asks which OS is running. If it needs something else from the OS, extend `GameHost` and implement it in **both** hosts. A game with a clock also uses the `front` prop: false whenever its window isn't the front one, or a menu, message or search is open over it. Clicks and `blur` alone miss every keyboard way of leaving (Alt+Tab, the Start menu, Spotlight, the Open dialog).

## Adding a game, step by step

1. **`src/core/fs.ts`:** add the id to `GameId`, `GAME_IDS`, `GAME_FILE_TYPES`, `APP_NODE` and `GAME_PROGRAMS`. Older saves get the new program files on load (`withSystemNodes`).
2. **`src/wm/wm.ts`:** add its name to `APP_NAMES`.
3. **`src/games/<id>/data.ts`:** the puzzle's types and a validator that returns plain-sentence problems (empty means fine). Add the type to `DayGames` in `types.ts` and the validator to `VALIDATE` in `seed.ts`; the day-file test picks it up from there.
4. **`src/games/<id>/logic.ts`:** state, rules, saving and the badge. No UI, no OS checks.
5. **`src/games/<id>/<Game>View.tsx`:** the window. Default export, takes `GameViewProps`. Handle every screen: loading, start, playing, finished, saved, **expired** (older file), **early** (future file) and **absent** (not in today's lineup).
6. **`src/games/registry.ts`:** add it to `GAMES`, with a lazy `view`.
7. **Icons in both sets:** `<id>` (app) and `'doc-<id>'` via `docWithApp(...)`, in `shells/fruitx/icons/Icon.tsx` (128 grid, glossy, detailed) and `shells/glasspanes/icons/GpIcon.tsx` (48 grid, chunky, outlined, warmer). Same subject, drawn twice.
8. **Help in both shells:** `HELP` in `fruitx/apps/help/help.tsx`, `GP_HELP` in `glasspanes/apps/help/gpHelp.tsx`.
9. **Sample puzzle** in `public/days/default.json`.
10. **Tests:** the exact lists in `fs.test.ts`, `menus.test.ts` and `gpmenus.test.ts`, window states in both menu tests, and the game's logic in `games.test.ts`.
11. **Screenshots:** add steps to `scripts/visual.mjs` for both OSes, and close the game's windows afterwards so later screenshots don't change.
12. **Docs:** a section in `games.md`, its data format in `daily-content.md`, `roadmap.md`, `decisions.md`, `sessions.md`.

You get these for free from the hosts: the program in both OSes, the launch gate, menus, File ▸ Save, double-click to open, the main Open With item, badges, and Start menu ▸ Games.

## State, files and saving

- **The file is a ticket.** It names a game and a day in an encoded mark. The real state is the record keyed by day and game, so every copy opens the same game and there is one window per game per day.
- **Save** (`save: { can, run }` in `GAMES`): `run` writes the result into the file with `withSaveData`. Never create another file unless the original is gone; then put it in Finished.
- **Badges:** `none`, `progress` (how far, never how well), `done`. For games that save, only the file holding the save gets the check.
- **Files a game creates** carry a hidden `tag` (game, day, role, key, generation). Copies lose it, so find originals by tag, never by name.
- **Custom folder icons:** set `icon` on the node and draw that name in both icon sets.
- **Seed anything random by the day** (`seeded('<game>:<day>:...')`) so everyone gets the same thing.
- **Timed games** store a start time and work from the wall clock. Autocomplete's `advance()` is the model: one step per call, with an `away` flag.

## Look and feel

- Scope all CSS under one short class (`.sx`, `.cz`, `.ac`). GlassPanes styles bare `h1`–`h3`, so double the selector where that matters (`.cz .cz-title`).
- Give each game its own type, palette and single signature element. Fonts must be openly licensed and imported by the view, so they load only with the game.
- Put the spectacle on the start and finish pages; keep play itself calm. (Graphical and 3D games differ: see [game-classes.md](game-classes.md).)
- Respect `prefers-reduced-motion`: jump to the final state.
- Sounds are synthesized, original, and only play when `host.sounds()` is true.
- No dead UI: don't draw a control that does nothing.

## The Graphical look

Every Graphical game is drawn in very small blocks under realistic light: **[graphical-style.md](graphical-style.md)**. They're all built with the **[Fine Voxel Engine](fine-voxel-engine.md)** (`src/voxel/`, `tools/voxel/`), and everyone in them comes from the **[Character Engine](character-engine.md)** (`src/people/`). Start with:

```bash
python tools/voxel/new.py mygame kitchen
```

That writes the room, its cameras, its scenes and the React part that shows them. Crawford is the full-size example of one place, and [Gavel](gavel-plan.md#the-code) of many. Don't write a second engine.

**Showing something unfinished:** add the game to `src/games/release.ts`. It then works while developing and in tests, and stays out of the released site.

**Looking at it and playing it by script:** [testing-graphical-games.md](testing-graphical-games.md).

**A game on its own page:** `/crawford.html` runs Crawford without either computer, with its own saved state. `?again` starts over. While developing, `?at=seat&guest=4` jumps into the night. `/gavel.html` does the same for Gavel ([its options](gavel-plan.md#the-code)), and `/flyby.html` for Flyby ([its options](flyby-plan.md#looking-at-it-npm-run-dev-first)).

## Using the shared world

Every Graphical and 3D game gets its sky, weather, light and time of day from the **Environment Engine** (`src/world/`). Wrap the game in `WorldView`, add ordinary three.js objects, and never make a second sun, sky or fog.

The example to copy, every hint and method, and what to check are in **[environment-engine.md](environment-engine.md#plugging-in-a-game)**. The design rules that come with it are in [game-classes.md](game-classes.md#the-shared-world).

## Traps we already hit

- **Restart `npm run dev` before scripted browser tests if you edited source while it ran.** After a hot reload, a script's `import('/src/...')` can reach a different copy of a store from the one on screen.
- **`childrenOf` hides the other computer's files; raw loops over nodes don't.** Use `isVisibleNode` when listing things players see.
- **Hover isn't intent.** Elements appearing under a still mouse fire `mouseenter`; use `pointermove` when a highlight has consequences.
- **Fill the window safely.** Grid and flex children need `minmax(0, 1fr)` / `min-height: 0`, or tall content pushes the controls out of the window.
- **Descendant selectors catch shared parts.** `.row span { flex: 1 }` also stretched the avatars.
- **Adding a game file changes other screenshots**, because Tasks and submitfolder.org list it. Check each difference, keep the real ones, restore noise (Task Manager's CPU figure, Startup Disk's countdown).
- **Short screens shrink the window.** A game's inside can be about 565 pixels tall. Chesser's buttons were cut off there until its board learned to shrink.
- **Minimized windows stay loaded,** so loops and timers keep going. Pause them yourself. (`WorldView` stops its own drawing and sound, not your timers.)
- **A drawn picture vanishes when copied.** Minimizing photographs the window, and a WebGL canvas comes out blank unless it draws again first. The shared world handles it; a canvas of your own must too.
- **Our test browser draws 3D in software,** at a few frames a second. It can prove a scene works and take pictures. It can't tell you whether it's smooth.
- **Firefox chops up words drawn in perspective.** When a page of HTML is laid over the picture at a slant (`layOver`), Firefox on a graphics card draws only slivers of each letter, worse further down the page. Gavel's folder couldn't be read at all. Read things square on with `readShot`, and keep the words hidden until the camera stops. `tests/screens.test.ts` checks the arithmetic.
- **Firefox's own screenshots don't show that.** They draw the page again another way, and it comes out perfect. Photograph the screen instead: [how](testing-graphical-games.md#looking-in-firefox).
- **Something that finishes late can still act.** `cutTo` stops waiting for its last argument after 30 seconds, but the work goes on. Check that it's still wanted before moving the camera.
- **Old buttons outlive their screen.** After `setState` from a timer, the previous buttons stay clickable until React draws, which is long on a slow computer. Crawford lost its tablet for a whole minute that way. Use `useScreens` from `src/voxel/`, and check `on('…')` first in every click. Play through once with the processor swamped.
- **Global shortcuts listen on the window.** Call `stopPropagation` on keys your game uses.
- **Pick files by name in scripts,** not by position.
