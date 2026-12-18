# The Daily Folder

A daily puzzle game that happens inside a parody computer. This repository currently holds **Fruit X Tabby**, the Snow Leopard–era desktop (GlassPanes RT comes next).

- Spec: [docs/fruitx-plan.md](docs/fruitx-plan.md)
- Decisions, status and how things are tested: [docs/decisions.md](docs/decisions.md)

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173 and press the power button.

## Check it

```bash
npm run typecheck
npm test
npm run build
```

With `npm run dev` running, `npm run visual` compares screenshots against `tests/visual/baseline`.

## Layout

```
src/
├─ core/            file system, settings, day loader, history, scoring, sounds, storage
├─ wm/              window manager (z-order, focus, apps, hide/quit)
├─ menus/           menus as data, menu rendering, shortcut matching
├─ ui/              transient UI state: alerts, sheets, context menus, drag
└─ shells/fruitx/
   ├─ theme/        tokens, Aqua controls, cursors
   ├─ icons/        original SVG icon set
   ├─ session/      power button, boot, setup, login, sleep/restart/shut down/log out
   ├─ menubar/      menu bar, Fruit menu, clock, Spotlight
   ├─ dock/         Dock, stacks, Trash
   ├─ desktop/      wallpaper, desktop icons, sticky notes
   ├─ windows/      window chrome, sheets, zoom, genie minimize
   ├─ dialogs/      save sheet, open dialog
   ├─ system/       alerts, file operations, drag and drop, keyboard
   └─ apps/         seeker, intext, sahara, sysprefs, about, forcequit, help
public/             fonts, sounds, wallpapers, daily content (days/), spelling dictionary
```

Everything in Fruit X Tabby — icons, sounds, copy — is original. It's a parody and isn't affiliated with any real computer company.
