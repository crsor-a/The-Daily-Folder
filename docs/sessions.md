# Session handoff log

Newest entry at the top. At the end of every chat that changed something, add an entry: date, what got done, what's unfinished, what's next, and anything the next chat should watch out for. Keep each entry short; details belong in `docs/decisions.md` and the plans.

---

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
