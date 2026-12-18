# GlassPanes RT — Reproduction Plan

*The Daily Folder · OS Bible, part 2 · draft 1 (2026-12-18)*

GlassPanes RT is the early-2000s desktop OS of The Daily Folder: blue taskbar, green Start button, rolling green hill. It takes turns with Fruit X Tabby, one OS per day. Like the Fruit X plan, this document is the full spec: if something isn't written here, it doesn't exist in GlassPanes; if it is written here, it must fully work.

Fruit X Tabby is already built, so this plan also says what GlassPanes reuses, what has to be generalized first, and what is new.

---

## 1. Philosophy: empty, with soul

Same rules as Fruit X. A freshly installed computer: a clean desktop, a few programs, and every one of them fully working.

**Rules**

1. **Everything that exists is real.** No placeholder windows, no "coming soon," no clickable thing that does nothing.
2. **Very little exists.** Four programs, a small Command Panel, one drive. Leaving things out is a feature.
3. **Gray only where the real thing grays.** A disabled item must be disabled for a real reason (empty clipboard, nothing selected, Word Wrap on). Never as filler.
4. **1:1 in feel, original in assets.** Proportions, spacing, gradients, motion and behavior match the era closely. Every icon, wallpaper, logo, sound and word of copy is our own.
5. **The soul is in the details.** The balloon in the corner, the tiny click when a page loads, the Bliss joke, the Welcome screen, the Turn Off dialog that drains the color from the screen.

**What makes it feel different from Fruit X** (these differences are the point of having two OSes):

| | Fruit X Tabby | GlassPanes RT |
|---|---|---|
| Menus | One menu bar at the top of the screen | A menu bar inside each window |
| Closing the last window | App keeps running | Program quits |
| Maximize | "Best fit" zoom | Fills the screen, title bar double-click toggles it |
| Files | No cut and paste | Cut, Copy, Paste all work |
| Launching | Dock | Start menu, desktop icons, taskbar |
| Shortcuts | ⌘ | Ctrl, Alt, F-keys, underlined access keys |
| Trash | Trash | Recycle Bin |
| Extensions | Shown unless hidden per file | Hidden for known types by default |

**In scope:** boot, Welcome screen, desktop, taskbar, Start menu, notification area and balloons, window system, Pane Explorer, Scratchpad, Internet Ruminator, Command Panel, Display Properties, System Properties, Task Manager, Run, Search, Recycle Bin, message boxes, sounds.

**Out of scope (do not exist):** Media players, mail, messenger, games (Minesweeper and friends), Paint, printing, networking, Windows-Update-style downloads, multiple users and Switch User, the Classic (gray) theme (maybe later), screen savers (maybe later), Quick Launch toolbar (maybe later), the animated search assistant (maybe later), Filmstrip view.

---

## 2. Visual system

All values are targets to verify against reference screenshots with the overlay tool (Ctrl+Alt+O, already built). Treat the numbers as starting points.

### 2.1 Display model

- **Default:** native resolution, UI drawn at 1× logical sizes (taskbar 30 px, title bar 30 px).
- **Option:** "Authentic resolution" (Display Properties → Settings). Renders the desktop at **1024×768** and scales it up, integer scaling when possible (Fruit X uses 1280×800).
- **Minimum viewport:** 1024×700, same in-world "display too small" screen as Fruit X, reworded as a GlassPanes message box ("GlassPanes RT requires a display of at least 1024 × 700").

### 2.2 Typography

| Use | Size | Weight | Stack |
|---|---|---|---|
| Menus, dialogs, icon labels, most UI | 11 px (8 pt) | Regular | `Tahoma, "Wine Tahoma", <bundled fallback>, sans-serif` |
| Window title bar | 13 px | Bold | `"Trebuchet MS", <bundled fallback>, sans-serif` |
| Start button "start" | 18 px | Bold italic | `"Franklin Gothic Medium", "Trebuchet MS", <fallback>` |
| Start menu user name | 14 px | Bold | Tahoma stack |
| Task pane headings | 11 px | Bold | Tahoma stack |
| Scratchpad default | 13 px (10 pt) | Regular | `"Lucida Console", "DejaVu Sans Mono", monospace` |
| Ruminator page default | 16 px | Regular | `"Times New Roman", Tinos, serif` |

We never host Microsoft font files. **Wine Tahoma** (LGPL, from the Wine project) is a metric-compatible Tahoma clone and is the leading fallback candidate; check its license terms before bundling. Trebuchet and Franklin Gothic need a free look-alike chosen in G1. Text smoothing default is **Standard** (no subpixel smoothing), with ClearType as an option (2.9).

### 2.3 Color and material tokens ("GlassPanes style")

- **Title bar (active):** deep blue vertical gradient, roughly `#0058ee → #3a93ff → #0047d6`, with a lighter band near the top; 30 px tall; top corners rounded 8 px; bottom corners square. White bold title with a dark 1 px shadow.
- **Title bar (inactive):** washed-out blue-gray (`#7a96df → #a6b9ed`), title text `#d8e4f8`.
- **Caption buttons:** 21×21 px rounded squares, white 1 px border. Minimize and maximize blue glossy; **Close is red-orange** (`#e3572f` area). Hover brightens, pressed darkens.
- **Window frame:** 4 px blue border on left, right and bottom, same gradient family as the title bar.
- **Window body:** `#ece9d8` (the warm beige "3D face" color) for dialogs and menus; white for content areas.
- **Taskbar:** 30 px, blue gradient `#245edb → #3f8cf3 → #245edb` with a light top edge.
- **Start button:** green gradient `#3c9a3c → #59c159`, rounded right edge, logo + italic "start".
- **Notification area (tray):** lighter blue `#0f8bf0 → #18b5f5` panel at the right of the taskbar, with a dark left edge.
- **Start menu:** blue header band with the user picture and name; left column white, right column pale blue `#d3e5fa`; bottom band blue with Log Off and Turn Off buttons; orange line under the header.
- **Selection:** dark blue `#316ac5` with white text; inactive selection gray `#c0c0c0` (classic system gray, not Aqua).
- **Menus:** white background `#ffffff`, 1 px gray border `#aca899`, no rounded corners, highlight `#316ac5` with white text, menu bar items highlight with the same blue.
- **Task pane (Pane Explorer left side):** blue gradient background `#7ba2e7 → #6375d6`, white rounded group boxes with a gradient header (`#ffffff → #c6d3f7`), dark blue bold header text, double-chevron collapse buttons.
- **Buttons:** rounded 3 px, white-to-light gradient, dark blue 1 px border, orange glow on hover (`#f8b330` inner border), blue focus ring for the default button.
- **Color schemes** (Display Properties → Appearance): **Default (blue)**, **Olive Green**, **Silver**. Each scheme is a token set (title bar, taskbar, Start menu, task pane, selection). These three are real, small and full of soul; they replace Fruit X's Blue/Graphite.

### 2.4 Icons (all original, SVG, sizes 16/32/48)

GlassPanes icons are brighter and rounder than Fruit X's, with a soft drop shadow and a slight 3/4 angle.

- **GlassPanes logo:** three overlapping glass panes fanned like cards, tinted teal, amber and violet, with a white gleam. **Never** a four-color waving flag. Versions: full color (boot screen, Welcome screen, System Properties, Start button) and a one-color version for small sizes.
- Program icons: **Pane Explorer** (an open folder with a magnifying glass), **Scratchpad** (a spiral notepad with a pencil), **Internet Ruminator** (a blue sphere with a chewing cow's-jaw swoosh — the "ruminator" joke; keep it subtle), **Command Panel** (a panel of colored switches and knobs), **Task Manager** (a little bar graph), **Run** (a running arrow), **Search** (a magnifier over a page).
- Places: **My Computer** (a beige tower and monitor), **Local Disk (C:)** (a gray drive with a small GlassPanes logo), **My Documents** (yellow folder with a page), **Recycle Bin** empty/full (a rounded blue-gray bin, recycling-style arrows drawn our own way), Tasks and Finished folders (yellow folder with a checklist / a checkmark), generic yellow folder, Program Files folder, WINDOWS folder.
- Documents: text document (.txt), rich text (.rtf), image, generic, shortcut arrow overlay (a small white box with a curved blue arrow).
- Command Panel category and page icons (2.4 of the Fruit X plan's style, redrawn for this OS).
- User pictures: reuse the 12 originals from Fruit X, rendered in GlassPanes' square frame with a white border (the same picture follows the user across both OSes).
- Cursors: the arrow, hand, I-beam, resize cursors and the **hourglass** busy cursor (original drawing), plus the "working in background" arrow+hourglass.

### 2.5 Wallpapers

Real, freely licensed photographs (see the Fruit X plan section 2.5 for the license rules; credits in `public/wallpapers/CREDITS.md` and in System Properties → Credits).

| Wallpaper | Role | Source | License | Credit |
|---|---|---|---|---|
| **Bliss** | GlassPanes default | [Bliss hill July 2017](https://commons.wikimedia.org/wiki/File:Bliss_hill_July_2017.jpg), Exoplanetaryscience | CC0 | Not required; credit anyway |
| **Bliss (Sponsored)** | Daily wallpaper gag: the same hill covered in vineyard rows. Shown next to Bliss in Display Properties as a before-and-after; GlassPanes Update notes say "Bliss has been updated to Bliss Premium™." | [Bliss location, Sonoma Valley in 2006](https://commons.wikimedia.org/wiki/File:Bliss_location,_Sonoma_Valley_in_2006.jpg), Simon Goldin | CC BY-SA 3.0 | **Required**: "Simon Goldin, CC BY-SA 3.0". Edited versions must also be CC BY-SA |
| More built-ins | Pick 3–5 more from [Category:Bliss-like landscapes](https://commons.wikimedia.org/wiki/Category:Bliss-like_landscapes) (check each license) | | | |

The Fruit X wallpapers (auroras) also appear in GlassPanes' list, and vice versa: the shared "Daily Wallpapers" collection is one list. **(None), Stretch, Center, Tile** position options, plus a background color picker used behind Center/None.

*Download note:* from the build environment, Wikimedia answered 429 (rate limited). Use `scripts/fetch-wallpapers.mjs` (extend it with these files) from a normal computer.

### 2.6 Sounds (all original)

| Sound | When |
|---|---|
| **Startup (signature sound)** | Plays **the moment the power button is pressed**, same rule as Fruit X (browsers need the click). An original, bright, four-note rising motif with a warm pad underneath, in the spirit of the era, not a copy. Rendered file + Web Audio fallback. |
| **Log on** | Arriving at the desktop from the Welcome screen (short, airy chord) |
| **Log off** | Leaving the desktop (falling version of Log on) |
| **Shut down** | Before the screen goes black (a soft descending phrase) |
| **Ding** | Message boxes with information |
| **Exclamation** | Warning message boxes |
| **Critical stop** | Error message boxes, invalid actions |
| **Notify** | The "This day's files are here." balloon |
| **Recycle** | Emptying the Recycle Bin (paper crumple, distinct from Fruit X's) |
| **Navigation click** | Every page load in Internet Ruminator (the tiny mechanical click; a big part of the era's feel) |
| **Menu command / pop-up** | Off by default (matches the default sound scheme) |

Global mute and scheme choice live in Command Panel → Sounds is **out of scope**; instead, one checkbox in Display Properties → Appearance → Effects: "Play GlassPanes sounds." *(Open decision 6: give sounds their own small page instead.)*

---

## 3. Session flow

### 3.1 Boot

0. **Power button screen** (shared with Fruit X; the chosen OS of the day decides what follows). The startup sound plays on press, never skipped; only the global mute silences it.
1. **Boot screen:** black, GlassPanes logo and wordmark in the center, "GlassPanes RT" in white, and below it a slim rounded progress track with **three blue blocks sliding left to right** (original timing and color). About 2 s (shorter on repeat visits).
2. Black for a beat, then the **Welcome screen**.

First visit ever: shared setup. If the player already set up Fruit X, GlassPanes uses the same username and picture (one player, two computers). If not, GlassPanes runs its own short setup in the era's "Welcome to GlassPanes" wizard style: username and picture, Back/Next/Finish buttons, a blue banner with the logo.

### 3.2 Welcome screen (log on)

- Full screen, blue (`#5a7edc` area), dark blue bands at the top and bottom, a thin bright line under the top band and above the bottom band.
- Left half: GlassPanes logo and wordmark, "To begin, click your user name" in white.
- A vertical fading white line down the middle.
- Right half: one user tile (picture in a rounded white frame + name). Hover: the tile brightens. Click: if no password, "Welcome" appears in large italic white text and the desktop loads; if a password is set, a password field and a green arrow button slide in beneath the name. Wrong password: a balloon "Did you forget your password? Please type your password again. Be sure to use the correct uppercase and lowercase letters." and the hint button (a small "?" button) shows the hint. Same password as Fruit X (stored locally, in-world only).
- Bottom left: red **Turn off computer** button (opens 3.5). Bottom right: "After you log on, you can add or change accounts. Just go to Command Panel and click User Accounts." (era-accurate helper line, rewritten).
- Login message from the day's content appears under the hint line.

### 3.3 Desktop arrival

- Desktop appears, then the taskbar, then icons, as the logon sound plays.
- If today's files are new: a **balloon** from the notification area: title "This day's files are here." with the GlassPanes info icon and a close ×; text "Click here to open Local Disk (C:)." Clicking it opens Local Disk (C:) in Pane Explorer. The balloon fades after 10 s; it has the real pointer tail aimed at the tray icon (a small folder-with-clock tray icon that stays all day and reopens the balloon when clicked).
- Sticky notes: GlassPanes has no sticky-note program, so the day's notes appear as the same yellow notes, restyled with a GlassPanes title strip (square corners, Tahoma). Daily content then works on both OSes unchanged. *(Open decision 4.)*

### 3.4 Log Off

Start → **Log Off**: the screen fades slowly to **grayscale** behind a small dialog "Log Off GlassPanes" with one large button, **Log Off** (key icon), and Cancel. (Switch User doesn't exist: one user.) Unsaved Scratchpad documents interrupt with their own save prompts; if the player cancels one, log off stops. Then the log off sound, "Saving your settings…" on the blue Welcome background for a moment, and the Welcome screen.

### 3.5 Turn Off Computer

Start → **Turn Off Computer** (or the Welcome screen's red button): grayscale fade, a small dialog "Turn off computer" with three big round buttons: **Stand By** (yellow), **Turn Off** (red), **Restart** (green), and Cancel.

| Action | Behavior |
|---|---|
| Stand By | Screen fades to black. Any key or click wakes it; "Welcome" returns if a password is set, otherwise the same desktop. |
| Turn Off | Programs close (save prompts first), "GlassPanes is shutting down…" on the blue background, the shutdown sound, a black screen with the era's "It's now safe to turn off your computer" line in orange, then "Press any key to start up" (our addition, same as Fruit X). |
| Restart | Same as Turn Off, then the boot sequence replays with the startup sound. |

Holding **Shift** while the dialog is open changes Stand By to **Hibernate** in the real era; we don't have hibernate, so Shift does nothing. (Nothing hidden that doesn't work.)

---

## 4. Window system

### 4.1 Chrome

- 30 px title bar: program/document icon (16 px) at the left, which opens the **window menu** (Restore, Move, Size, Minimize, Maximize, Close Alt+F4); bold title; caption buttons at the right.
- **Menus live inside each window**, under the title bar, as a white/beige bar. Menu titles show **underlined access keys** when Alt is pressed (hidden otherwise, the era default), and Alt alone or F10 focuses the menu bar.
- Most program windows have a status bar and a resize grip (bottom-right dots).
- Dialogs: no minimize/maximize, a **?** help button next to Close where the era had one (it switches the cursor to "what's this?" and clicking a control shows a yellow tooltip explaining it — small, real, soulful).

### 4.2 Behavior

- **Focus:** click any window to bring it forward; its taskbar button looks pressed (darker, inset).
- **App model:** closing a program's last window **quits** the program (unlike Fruit X). Pane Explorer is part of the shell, like the desktop, and is never "running" as a program.
- **Maximize:** fills the screen above the taskbar; the window loses its frame and rounded corners; maximize button becomes **Restore**. Double-click the title bar toggles. Dragging a maximized window's title bar doesn't move it.
- **Minimize:** the window shrinks toward its taskbar button with the era's caption-rectangle animation (a quick outline zoom, not a genie). Clicking the taskbar button of the active window minimizes it; clicking it again restores.
- **Move and size:** drag the title bar or edges; Alt+Space opens the window menu (in full screen only; outside it, the browser may take Alt+Space on some systems).
- **Show the Desktop:** taskbar context menu → Show the Desktop minimizes everything; the same item then reads **Show Open Windows**.
- **Cascade / Tile Windows Horizontally / Tile Windows Vertically:** from the taskbar menu, with **Undo Cascade/Tile** afterwards.
- **Window positions** persist per program per day (shared WM code already does this for Fruit X).

### 4.3 Message boxes, dialogs, property sheets

- **Message boxes** are small windows with an icon (information "i" in a white bubble, warning triangle, red stop circle, question mark balloon), the message, and buttons (**OK**, **Yes / No / Cancel**) centered at the bottom; the default button has the dark border and focus rectangle; Enter and Esc work. They are app-modal and make the critical-stop / exclamation / ding sounds.
- **Property sheets:** tabbed dialogs (beige, white tab pages) with **OK / Cancel / Apply**; Apply is grayed until something changes (a real reason).
- **Common dialogs** (Save As, Open): the era's file dialog with the **Places bar** on the left (My Recent Documents, Desktop, My Documents, My Computer), a "Look in / Save in" dropdown tree, an Up One Level and New Folder button, a View menu button, a file list, "File name" and "Save as type" fields, and **Encoding** (ANSI / Unicode / Unicode big endian / UTF-8) in Scratchpad's Save As.
- **Unsaved changes:** "The text in the Untitled file has changed. Do you want to save the changes?" — Yes · No · Cancel (with the exclamation icon).

---

## 5. Taskbar and notification area

- 30 px tall, full width, always on top (or **auto-hide**). Left: Start button. Middle: one button per open window, with icon and title, ~160 px wide, shrinking as more open.
- **Group similar taskbar buttons:** when the bar runs out of room, windows of the same program collapse into one button with a count and a small arrow; clicking it lists the windows. (A Taskbar Properties option.)
- **Notification area** (right): the day-files tray icon and the **clock** (no speaker icon: there's no volume control) ("4:12 PM"). Hovering the clock shows the full date in a tooltip; double-clicking it is out of scope (date/time not editable), so double-click does nothing — and the tooltip says "Thursday, December 17, 2026". *(Open decision 5: a tiny read-only calendar popup instead.)*
- **Hide inactive icons:** the chevron button `‹` appears when there are hidden tray icons (we only have one, so the option exists but has a visible effect only on the day-files icon after it's been seen).
- **Taskbar context menu:** Cascade Windows · Tile Windows Horizontally · Tile Windows Vertically · Show the Desktop · Task Manager · ☐ Lock the Taskbar · Properties.
- **Taskbar and Start Menu Properties** (property sheet): Taskbar tab (Lock the taskbar, Auto-hide the taskbar, Keep the taskbar on top of other windows, Group similar taskbar buttons, Show the clock, Hide inactive icons) and Start Menu tab (Start menu / Classic Start menu — Classic is out of scope, so this tab has: Customize… → number of programs on the Start menu, Show on Start menu: Internet Ruminator, and "Clear List" for recent programs).
- **Unlocked taskbar:** can be dragged to the top, left or right edge, and resized taller (two rows of buttons). Locked by default.

---

## 6. Start menu

Opens on click (or the Windows key in full screen; Ctrl+Esc everywhere). Two columns.

**Header band:** user picture and name (bold white) on a blue gradient.

**Left column (white):**
- Pinned, above a separator: **Internet Ruminator** ("Internet" in bold with "Internet Ruminator" small and gray beneath, the era's two-line style), **Scratchpad**.
- Most frequently used programs (up to 6, from usage counts).
- Bottom: **All Programs ▸** with the green arrow button. All Programs cascades (hover delay) into: Accessories ▸ (Scratchpad, Command Prompt *later*), Internet Ruminator, Pane Explorer, Command Panel; Startup ▸ (empty folder showing "(Empty)" grayed — a real era behavior and a real reason).

**Right column (pale blue):**
- **My Documents**, **My Recent Documents ▸** (recent files, Clear List via Start Menu Properties), **My Computer**, separator, **Command Panel** (with a ▸ submenu option in properties), separator, **Help and Support** (opens an in-world help window), **Search** (Pane Explorer with the Search pane), **Run…**.

**Bottom band:** **Log Off** (key icon) and **Turn Off Computer** (red power icon).

Keyboard: arrows move, Return opens, typing a letter jumps to the first item starting with it, Esc closes. Right-click on items: Open, Pin to Start menu / Remove from This List, Properties (for programs: a small property sheet with the program's version).

---

## 7. Desktop

- Icons in a column on the **left**, starting at the top: **My Documents** and **My Computer**. The **Recycle Bin** sits at the bottom-right, where the era put it after setup. Players need a way in, so My Documents and My Computer show by default; Display → Desktop → Customize Desktop hides them, like the real one.
- Files saved to the Desktop folder appear here. **Same Desktop folder as Fruit X** (shared file system).
- **Selection:** click, Ctrl+click toggle, Shift+click range, rubber band; icon highlight is a blue tint over the icon and a blue label background.
- **Rename:** F2 or a slow second click.
- **Drag:** move, Ctrl+drag copy, Alt/Ctrl+Shift+drag shortcut, right-drag shows the drop menu (Copy Here · Move Here · Create Shortcuts Here · Cancel).
- **Right-click on empty desktop:** Arrange Icons By ▸ (Name, Size, Type, Modified, ☐ Auto Arrange, ☐ Align to Grid, ☑ Show Desktop Icons) · Refresh · Paste · Paste Shortcut · New ▸ (Folder, Shortcut, Text Document, Rich Text Document) · Properties (Display Properties).
- **Right-click on an icon:** Open · (Edit for text files) · Open With ▸ · Send To ▸ (Desktop (create shortcut), My Documents) · Cut · Copy · Create Shortcut · Delete · Rename · Properties.
- **Recycle Bin right-click:** Open · Empty Recycle Bin · Properties (size quota slider and "Display delete confirmation dialog").

---

## 8. File system (as GlassPanes shows it)

The game's file system is shared with Fruit X. Same files, same folders, Windows presentation:

| Shared folder | Fruit X name | GlassPanes name / path |
|---|---|---|
| root | Fruit HD | Local Disk (C:) — `C:\` |
| applications | Applications | `C:\Program Files` (read-only) |
| system | System | `C:\WINDOWS` (opening it shows "These files are hidden. This folder contains files that keep your system working properly. You should not modify its contents." with a link **Show the contents of this folder** that then shows… nothing you can open: "Access is denied." — real response, no dead end) |
| users | Users | `C:\Documents and Settings` |
| home | `<username>` | `C:\Documents and Settings\<username>` |
| desktop | Desktop | Desktop |
| documents | Documents | **My Documents** |
| downloads | Downloads | Downloads (inside the user folder; the era had none, harmless) |
| tasks / finished | Tasks / Finished | `C:\Tasks`, `C:\Finished` |
| trash | Trash | **Recycle Bin** |

- **My Computer** is a virtual window listing "Files Stored on This Computer" (My Documents) and "Hard Disk Drives" (Local Disk (C:)) with a capacity bar in Tiles view.
- **Shared rules (needs a change in Fruit X first):** file names must be valid on both OSes, so the shared file system enforces Windows' stricter rule: no `\ / : * ? " < > |`. Message: "A file name cannot contain any of the following characters: \ / : * ? " < > |" in a yellow balloon under the rename box (era behavior).
- **Extensions:** "Hide extensions for known file types" is **on** by default in GlassPanes (Folder Options). It's a per-OS preference, separate from Fruit X's per-file Hide extension.
- **Cut and paste of files works** (dimmed icon while cut). Undo (Ctrl+Z) for move, copy, rename and delete.
- **Shortcuts** are the shared alias nodes, shown with the shortcut arrow overlay. New shortcuts made in GlassPanes are named **"Shortcut to <name>"** (the era's wording); existing aliases keep their names.

---

## 9. Programs

### 9.1 Pane Explorer

**Window anatomy:** menu bar · Standard Buttons toolbar (Back ▾, Forward ▾, Up | Search, Folders | Views ▾) · Address bar ("Address" label, path with icon, dropdown, **Go** button) · left **task pane** or **Folders tree** · content · status bar ("4 objects", "12.3 GB free", "My Computer" zone at the right).

**Task pane (left, default):** collapsible white groups on the blue gradient:
- **File and Folder Tasks** — changes with selection: Make a new folder; with a file selected: Rename this file · Move this file · Copy this file · Delete this file. (The era's Publish, Share and E-mail links don't exist.)
- **Other Places** — parent folder, My Documents, My Computer (context-dependent links).
- **Details** — name, type, size, date modified of the selection, or folder info.
- **System Tasks** in My Computer: View system information (opens System Properties) · Change a setting (Command Panel).
- **Picture/Recycle Bin specials:** Recycle Bin Tasks → Empty the Recycle Bin, Restore all items / Restore this item.

**Folders (toolbar button):** swaps the task pane for a tree (Desktop → My Documents, My Computer → Local Disk (C:) → …, Recycle Bin) with +/- expanders.

**Views (View menu and Views button):** **Thumbnails** (images show previews, folders show up to 4 mini previews), **Tiles** (default; 48 px icon with name, type, size), **Icons**, **List**, **Details** (sortable columns Name, Size, Type, Date Modified; column header click to sort, drag to reorder/resize).

**Search:** toolbar Search opens the Search pane: "All files and folders" → "All or part of the file name", "A word or phrase in the file", "Look in" dropdown, Search button; results in Details view with "In Folder" column. "Search Companion" animal is out (open decision 7).

**Properties (Alt+Enter):** property sheet with General (icon, name field, Type, Opens with + Change…, Location, Size, Size on disk, Created, Modified, Accessed, Attributes ☐ Read-only ☐ Hidden), **Summary** (Title, Subject, Author, Comments — shared with Fruit X's Get Info comments and InText properties: one set of metadata, two presentations; some daily puzzles may hide clues here).

**Copy/move progress:** a dialog with the flying-papers animation (original drawing) and "Copying…" / estimated time, for multi-file operations (short, but present). Confirm File Replace: "This folder already contains a file named 'x'. Would you like to replace the existing file … with this one?" Yes · Yes to All · No · Cancel.

**Menus:**

| Menu | Items |
|---|---|
| File | New ▸ (Folder, Shortcut, Text Document, Rich Text Document) · Create Shortcut · Delete · Rename · Properties · ─ · (recent folders list) · ─ · Close |
| Edit | Undo Ctrl+Z · ─ · Cut Ctrl+X · Copy Ctrl+C · Paste Ctrl+V · Paste Shortcut · ─ · Copy To Folder… · Move To Folder… · ─ · Select All Ctrl+A · Invert Selection |
| View | Toolbars ▸ (Standard Buttons, Address Bar, ☐ Lock the Toolbars) · Status Bar · Explorer Bar ▸ (Search Ctrl+E, Folders) · ─ · Thumbnails · Tiles · Icons · List · Details · ─ · Arrange Icons by ▸ · ─ · Choose Details… · Go To ▸ (Back Alt+←, Forward Alt+→, Up One Level, Home Page → opens Ruminator) · Refresh F5 |
| Favorites | Add to Favorites… · Organize Favorites… · ─ · (favorites list, shared with Ruminator) |
| Tools | Folder Options… (opens the Pane Explorer page of Command Panel as a property sheet) |
| Help | Help and Support Center · ─ · About GlassPanes |

Map Network Drive, Synchronize and "Is this copy of GlassPanes legal?" don't exist (out of scope).

### 9.2 Scratchpad

The plain-text editor. Deliberately simpler than InText, which is the point.

- One document per window. Title "Untitled - Scratchpad" / "file.txt - Scratchpad" (era title format "document - program").
- Plain text only. Opening an .rtf shows its raw RTF (true to the era).
- Word Wrap, Font dialog, Status Bar (line and column), Find, Find Next F3, Replace, Go To (Ctrl+G), Time/Date (F5 inserts "4:12 PM 12/17/2026").
- **Real grays:** Go To and Status Bar are disabled while Word Wrap is on (era behavior, real reason). Find Next is disabled until something was searched.
- **.LOG trick:** a file whose first line is `.LOG` gets the time and date appended every time it's opened (real era easter egg; costs almost nothing).
- Save As dialog with **Encoding** dropdown (ANSI, Unicode, Unicode big endian, UTF-8): saving in ANSI turns characters it can't hold into `?`.

**Menus:**

| Menu | Items |
|---|---|
| File | New Ctrl+N · Open… Ctrl+O · Save Ctrl+S · Save As… · ─ · Exit |
| Edit | Undo Ctrl+Z · ─ · Cut Ctrl+X · Copy Ctrl+C · Paste Ctrl+V · Delete Del · ─ · Find… Ctrl+F · Find Next F3 · Replace… Ctrl+H · Go To… Ctrl+G · ─ · Select All Ctrl+A · Time/Date F5 |
| Format | Word Wrap · Font… |
| View | Status Bar |
| Help | Help Topics · ─ · About Scratchpad |

Page Setup and Print are left out (printing is out of scope; removing an item is allowed, a dead one never is). *(Open decision 3.)*

### 9.3 Internet Ruminator

- **Only real destination: submitfolder.org** (shared site code with Sahara, restyled chrome only). Any other address shows the era's error page: **"The page cannot be displayed"** with the gray layout, the bullet list of suggestions, "Cannot find server or DNS Error", and our in-world line "GlassPanes is only connected to submitfolder.org." Real response, not a dead end.
- **No tabs** (true to the era). New Window Ctrl+N opens another window.
- Toolbar: Back ▾ · Forward ▾ · Stop · Refresh · Home | Search · Favorites · History. Address bar with **Go** and **Links** bar (one link: submitfolder.org). The globe/logo throbber at the top right animates while loading. Status bar: progress bar segments, "Done", and the **Internet** zone with a globe at the right.
- The **navigation click** sound plays on each page load.
- **Explorer bars** (left pane): Search (searches submitfolder.org's archive), Favorites (add, organize, shared list with Pane Explorer's Favorites menu), History (by day: Today, Yesterday, Last Week).
- **Favorites → Add to Favorites…** dialog (name, Create in ▸ folders).
- **Text Size** (View ▸ Text Size ▸ Largest/Larger/Medium/Smaller/Smallest) and **Encoding** (shares Sahara's mojibake code).
- **Full Screen** F11 (kiosk-style: page fills the window with a thin auto-hiding toolbar — inside the GlassPanes desktop, not the real browser).
- Internet Options… (Tools menu) opens the Internet Ruminator page of Command Panel as a property sheet.

**Menus:** File (New ▸ Window Ctrl+N · Open… Ctrl+O · Close) · Edit (Cut · Copy · Paste · Select All · Find (on This Page)… Ctrl+F) · View (Toolbars ▸ · Status Bar · Explorer Bar ▸ · Go To ▸ · Stop Esc · Refresh F5 · Text Size ▸ · Encoding ▸ · Source — opens the page's HTML in Scratchpad · Full Screen F11) · Favorites · Tools (Internet Options…) · Help (Contents and Index · About Internet Ruminator).

### 9.4 Command Panel

**Category View** (default) with the left task pane ("Switch to Classic View") and big category links with icons:

- **Appearance and Themes** → tasks: Change the desktop background · Change the color scheme · Change the screen resolution (authentic mode) → or pick a page: Display, Taskbar and Start Menu, Folder Options
- **User Accounts** → User Accounts
- **Performance and Maintenance** → System, Startup
- **Network and Internet Connections** → Internet Ruminator (Internet Options) only
- **Programs** → Pane Explorer, Scratchpad (app settings, mirroring Fruit X's "Applications" row)

**Classic View:** a flat icon list of every page: Display, Folder Options, Internet Options, Scratchpad, Startup, System, Taskbar and Start Menu, User Accounts.

**Pages:**

| Page | Controls (all functional) |
|---|---|
| **Display** (property sheet) | **Themes:** GlassPanes (default), plus one per color scheme · **Desktop:** background list (built-in, daily, None), Position (Center/Tile/Stretch), Color, Customize Desktop… (show My Documents / My Computer icons) · **Appearance:** Windows and buttons (GlassPanes style only — Classic out), Color scheme (Default blue / Olive Green / Silver), Font size (Normal / Large Fonts / Extra Large Fonts), Effects… (fade/scroll effects for menus and tooltips, Standard/ClearType smoothing, show shadows under menus, show window contents while dragging, hide underlined letters until Alt is pressed, play GlassPanes sounds) · **Settings:** Screen resolution slider with "Authentic resolution 1024 × 768" toggle, Color quality (Highest 32 bit / Medium 16 bit — 16 bit adds a subtle dither filter; real and visible) |
| **User Accounts** | Same data as Fruit X (shared): change name, picture (12 shared), create/change/remove password and hint, "Use the Welcome screen" (☑; off shows the classic "Log On to GlassPanes" box: username + password fields — real alternate login) |
| **Startup** (the OS switch, like Startup Disk) | "Default operating system: GlassPanes RT on Local Disk (C:)" dropdown with "Fruit X Tabby on Fruit HD" — available only on its day, otherwise grayed with "Available tomorrow" and a live countdown. Restart button. |
| **System** (System Properties sheet) | **General:** logo, "System: GlassPanes RT, Version 2002 Alpha", "Registered to: <username>", "Computer: Glass Core 1.0 GHz, 256 MB of RAM" (joke hardware). **Stats:** days played, current/longest streak, average score per mode, best day (shared with Fruit X's About System; same data). **History:** every previous day with date, OS, score, emoji grid; double-click opens the result sheet. **Storage:** capacity pie chart of Local Disk (C:) (Tasks, Finished, My Documents, Other) — the era's pie is pure soul. **Advanced:** Reset… (erase all local data, serious confirmation). |
| **Taskbar and Start Menu** | Section 5 controls |
| **Folder Options** (Pane Explorer) | **General:** Show common tasks in folders / Use GlassPanes classic folders; Browse folders: same window / own window; Click items: single-click (underline titles) / double-click · **View:** Advanced settings list (☑ Display the full path in the address bar, ☑ Hide extensions for known file types, ☐ Show hidden files and folders, ☑ Remember each folder's view settings, ☑ Show pop-up description for folder and desktop items), "Apply to All Folders", "Reset All Folders", "Restore Defaults" |
| **Scratchpad** | Default font (Font… dialog), Word Wrap on/off for new windows, Status bar default, Default encoding |
| **Internet Options** (Internet Ruminator) | **General:** Home page (locked to submitfolder.org; "Use Current" grayed for a real reason, "Use Default", "Use Blank" grayed with the same reason), Temporary Internet files: Delete Files… / Settings… (cache size), History: days to keep pages in history (spin box), Clear History · **Security / Privacy / Content / Connections / Programs / Advanced** tabs don't exist (removed; Privacy's one useful control, "Delete cookies", lives on General) |

Search in Command Panel: none in the era — no search box.

### 9.5 System Properties shortcut

Right-click My Computer → Properties, or Win+Pause in full screen, opens the System page directly (as the real era did).

### 9.6 Search, Run, Help

- **Search** (Start → Search, or F3 on the desktop): Pane Explorer with the Search pane (9.1). Searches file names and contents across C:.
- **Run…** (Start → Run, Win+R in full screen): small dialog "Type the name of a program, folder, document, or Internet resource, and GlassPanes will open it for you." Accepts: `scratchpad`, `ruminator`, `explorer`, `control`, `taskmgr`, a path (`C:\Tasks`, `%USERPROFILE%\Desktop`), or a URL (opens Ruminator). Anything else: "GlassPanes cannot find 'x'. Make sure you typed the name correctly, and then try again." Real response. Remembers recent entries in its dropdown.
- **Help and Support:** an in-world help window in the era's style (blue header with a search box and topic list), with the same topics as Fruit X's help, rewritten for GlassPanes.

### 9.7 Task Manager (the Force Quit equivalent)

- Opens from the taskbar menu, or **Ctrl+Shift+Esc** (in full screen; Ctrl+Alt+Del can never reach a web page, so it isn't promised).
- **Applications** tab: open programs with Status "Running"; End Task closes a program immediately (unsaved Scratchpad work is lost, true to life); Switch To; New Task… (the Run dialog). Programs never hang, so there's no "not responding" dialog.
- **Processes** tab: our joke process list (`explorer.exe`, `ruminator.exe`, `scratchpad.exe`, `cmdpanel.exe`, `glass.sys`, `tabbyd.exe` *"Fruit X Tabby helper, sleeping"*), CPU and Mem Usage columns that gently fluctuate; End Process on a real program = End Task; on a system process: "Unable to Terminate Process: This is a critical system process." Real response.
- **Performance** tab: CPU Usage and Page File Usage green-on-black graphs (they move with real activity: window drags and page loads bump them).
- Status bar: Processes: 6 · CPU Usage: 3% · Commit Charge.

### 9.8 Recycle Bin

- Opens in Pane Explorer with "Recycle Bin Tasks": Empty the Recycle Bin, Restore all items / Restore this item.
- Details view columns: Name, Original Location, Date Deleted, Size, Type.
- Delete confirmation: "Are you sure you want to send 'x' to the Recycle Bin?" (Yes/No), unless disabled in Recycle Bin Properties. Shift+Delete deletes permanently with its own warning.
- Same Trash as Fruit X (items deleted on a Fruit X day are in the Recycle Bin on a GlassPanes day).

---

## 10. Master keyboard shortcut table

| Shortcut | Action | Scope | Reaches the page? |
|---|---|---|---|
| Ctrl+Esc | Start menu | Global | Yes |
| Windows key | Start menu | Global | Full screen only (Keyboard Lock) |
| Win+E / Win+R / Win+D / Win+Pause | Explorer / Run / Show Desktop / System | Global | Full screen only; never on macOS |
| Alt+Tab | Switch programs (the era's icon grid) | Global | Full screen only |
| Alt+F4 | Close window | Global | **Never in a normal window** (it closes the real browser on Windows); full screen + Keyboard Lock only |
| Ctrl+Shift+Esc | Task Manager | Global | Full screen only |
| Alt / F10 | Focus menu bar, show access keys | Window | Yes |
| Alt+Space | Window menu | Window | Usually; full screen to be safe |
| F2 | Rename | Pane Explorer, desktop | Yes |
| F3 | Search / Find Next | Desktop, Pane Explorer / Scratchpad | Yes (preventDefault) |
| F5 | Refresh / Time-Date | Explorer, Ruminator / Scratchpad | Yes (preventDefault stops the real reload) |
| F11 | Full Screen | Ruminator | Yes (inside the page) |
| Alt+Enter | Properties | Pane Explorer | Yes |
| Del / Shift+Del | Delete / delete permanently | Pane Explorer, desktop | Yes |
| Backspace / Alt+← / Alt+→ | Up / Back / Forward | Pane Explorer, Ruminator | Yes (Alt+← may be the real browser's back in some browsers: test) |
| Ctrl+X/C/V/Z/A | Edit | All | Yes |
| Ctrl+N / Ctrl+W / Ctrl+T | New window / close / (none) | Programs | **Not in a normal tab**; full screen only |
| Ctrl+O / Ctrl+S / Ctrl+F / Ctrl+H / Ctrl+G | Open / Save / Find / Replace / Go To | Scratchpad | Yes (preventDefault) |

On a Mac, players can use Ctrl for these (GlassPanes is a Ctrl OS even on a Mac). ⌘ does nothing special in GlassPanes, except that ⌘Q/⌘W still belong to the browser.

---

## 11. The soul layer (daily content hooks)

The day's content file is shared between both OSes; GlassPanes reads the same fields:

- Today's wallpaper (one daily wallpaper; each OS shows it with its own fill mode)
- Sticky notes (rendered GlassPanes-style, see 3.3)
- The notification text (a balloon instead of a Fruit X notification)
- The update note: shown in **Help → About GlassPanes** ("Update: …") and in System Properties → General as a small "Installed update" line
- About egg line (System Properties → General, under the joke hardware)
- Welcome screen message (under the user tile)
- Seasonal touches by date: a tiny hat on the Start button's logo, falling snow over Bliss in December (a CSS overlay, never an edited photo)

Nothing else changes per day.

---

## 12. Originality guardrails

- No Microsoft logos, flags, icons, wallpapers, sounds, fonts or copy. Everything redrawn or recorded from scratch; the Bliss we show is **a different, freely licensed photograph of the same hill**, which is the joke.
- Our names only: **GlassPanes RT**, **Local Disk (C:)**, **Pane Explorer**, **Scratchpad**, **Internet Ruminator**, **Command Panel**, **Task Manager** (generic), **Recycle Bin** (generic term).
- The logo is three fanned glass panes, never a four-color waving flag; the Start button is green with our logo and "start".
- Copy is rewritten in the era's voice, never pasted. Message texts in this plan are drafts to be checked for being original.
- "GlassPanes RT" + parody framing on the boot screen, the Welcome screen helper line and About GlassPanes.

---

## 13. Implementation plan

### 13.1 What carries over from Fruit X (already built)

| Module | Status | Work before GlassPanes |
|---|---|---|
| `src/core/fs.ts` (virtual file system) | Shared | Enforce the union of naming rules (no `\ / : * ? " < > |`); add display-name mapping per OS (Local Disk (C:), My Documents, Program Files, WINDOWS, Recycle Bin); `C:\` path formatting and parsing for Run and the address bar |
| `src/core/settings.ts` | Fruit X–specific keys | Split into shared (username, picture, password, hint, sounds on/off, wallpaper choice per OS) and per-shell settings; GlassPanes keys get their own store |
| `src/core/day.ts`, `history.ts`, `scoring.ts`, `clipboard.ts`, `recents.ts` | Shared | None (scoring and stats already OS-tagged) |
| `src/wm/wm.ts` | Fruit X app model | Make the app model a policy: "closing last window quits" (GlassPanes) vs "app stays" (Fruit X); add maximize state; taskbar grouping data |
| `src/menus/*` | Shared engine | Add **access keys** (`&File` notation, underline on Alt), menu bars attached to windows instead of the screen, F10/Alt focus, and per-window shortcut scopes |
| `src/ui/ui.ts`, drag and drop, file operations | Mostly shared | File operations currently speak Fruit X copy; move the user-facing wording into per-shell message tables |
| Sahara's site code (`site.tsx`, `saharaStore.ts`) | Shared | Move submitfolder.org into `src/sites/` and keep browser chrome per shell (Sahara vs Ruminator); shared history/bookmark store, per-OS presentation |
| InText RTF reader | Shared | Scratchpad needs only plain text; RTF is shown raw |
| Tests: no-dead-menus, settings, FS, RTF, day files, visual harness | Shared | Extend each to cover the GlassPanes shell |
| Session: power button, chime, day loader, OS choice | Shared | Turn on `OS_ALTERNATION_ENABLED`; decide the parity reference (open decision 1) |

### 13.2 New modules

```
src/
├─ sites/submitfolder/      shared site (moved out of Sahara)
└─ shells/glasspanes/
   ├─ theme/               Luna-like tokens for Default/Olive/Silver, controls (buttons, tabs, checkboxes, spinners, sliders), cursors
   ├─ icons/               original SVG icons, logo, tray icons
   ├─ sounds/              startup, logon, logoff, shutdown, ding, exclamation, critical stop, notify, recycle, click
   ├─ session/             boot (three blocks), Welcome screen, classic log on box, log off / turn off dialogs with grayscale fade, stand by
   ├─ taskbar/             taskbar, Start button, grouping, tray, clock, balloons, taskbar properties
   ├─ startmenu/           two-column menu, All Programs cascade, recent documents
   ├─ desktop/             icons on the left, Recycle Bin, right-click menus, notes
   ├─ windows/             Luna chrome, caption buttons, window menu, maximize, caption-zoom minimize, help "?" button
   ├─ dialogs/             message boxes, property sheets, common file dialog with Places bar, Run, copy progress
   └─ apps/                paneexplorer/, scratchpad/, ruminator/, commandpanel/, taskmanager/, help/
```

### 13.3 Enforcement (same rules as Fruit X)

- **No-dead-menus test** extended to every GlassPanes menu bar, the Start menu (all levels), the taskbar menu, desktop and icon menus, the window menu, and the tray.
- **Settings test** extended to every Command Panel control (each changes stored state that something else reads, with behavioral checks where cheap).
- **Browser smoke test** (already written for Fruit X): run every enabled menu action in a real browser and fail on any error.
- **Visual regression** for every GlassPanes surface in all three color schemes.
- **Overlay tool** for every component against the era reference screenshots (kept outside the repo).

### 13.4 Reference material

Era screenshots of each surface in sections 3–9 (active and inactive windows, menus open, each color scheme), kept in the git-ignored `reference/` folder and used only with the overlay tool.

---

## 14. Milestones and acceptance criteria

| # | Milestone | Done when |
|---|---|---|
| G0 | **Shared refactor** | FS naming rules and per-OS display names; settings split; WM app-model policy and maximize; menu access keys and window menu bars; site moved to `src/sites/`; Fruit X tests still green |
| G1 | **Visual system** | Tokens for three color schemes, fonts chosen, cursors, base icons and logo; static desktop mock matches references in the overlay tool |
| G2 | **Window manager + chrome** | Windows open, focus, drag, resize, maximize/restore, minimize to taskbar with the caption-zoom, close; window menu; active/inactive exact; message boxes and property sheets |
| G3 | **Taskbar + Start menu** | Start menu complete with All Programs cascade; taskbar buttons, grouping, tray, clock tooltip, balloons, taskbar menu and properties; no-dead-menus test covering them |
| G4 | **Session** | Boot, shared/own setup, Welcome screen, classic log on, log off and turn off dialogs with grayscale fade, stand by, restart; balloon notification |
| G5 | **Desktop** | Icons, selection, rename, drag (including right-drag menu), right-click menus, Recycle Bin, notes |
| G6 | **Pane Explorer** | Five views, task pane, Folders tree, address bar, search, properties with Summary, cut/copy/paste/undo, progress and replace dialogs, Recycle Bin window, My Computer |
| G7 | **Scratchpad** | Word wrap, font dialog, find/replace/go to, time/date, .LOG, encodings, common file dialogs, unsaved prompts |
| G8 | **Command Panel + System Properties** | Category and Classic views, every page functional, OS switch page, stats/history/pie chart |
| G9 | **Internet Ruminator** | submitfolder.org with Ruminator chrome, error page, Favorites/History bars, Internet Options, navigation click, full screen |
| G10 | **Task Manager, Run, Search, Help, polish** | All three tabs, Run commands, sound pass, OS alternation on, visual baselines locked |

GlassPanes is complete when every surface in this document exists, every test passes, and nothing outside this document exists.

---

## 15. Open decisions

1. **OS alternation reference.** There's no start date yet. Options: alternate by the parity of the local day number since a fixed reference date (picked now, changeable later), or keep Fruit X every day and let players choose GlassPanes from Startup Disk / Startup until a start date exists. Recommendation: fixed reference date now, so the "available tomorrow" joke is real.
2. **Version format.** "Version 2002 Alpha" now. When a start date exists: "Version 2002 Service Pack N" (N = days since inception) — the daily ticker, GlassPanes' answer to 10.6.N. Recommendation: yes, it's funnier.
3. **Scratchpad printing.** Leave Page Setup/Print out (current plan), or include Print with the era's "no printers are installed" message box that offers nothing else. Recommendation: leave out.
4. **Sticky notes on GlassPanes.** Restyled notes on the desktop (current plan), or deliver them as `.txt` files on the Desktop that open in Scratchpad. Recommendation: restyled notes, so daily content looks the same on both days.
5. **Clock.** Tooltip only (era-accurate), or a small read-only calendar popup on click. Recommendation: tooltip only.
6. **Sounds settings.** One checkbox in Display → Effects (current plan) vs a small Sounds page with a scheme list (Default / No Sounds) and per-event preview. Recommendation: the checkbox for v1.
7. **Search assistant.** No animated helper in v1. A later original character (a tabby-adjacent creature for GlassPanes, e.g. a glass-cleaning hamster) could be a surprise update.
8. **Classic theme.** The gray "Classic style" is a big visual job; keep it for a later surprise update ("GlassPanes RT Classic Edition").
9. **Fonts.** Confirm Wine Tahoma's license for bundling, and pick free stand-ins for Trebuchet MS (title bars) and Franklin Gothic (Start button) during G1.
10. **Command Prompt.** The terminal arrives with the command-line game modes, on both OSes. It's out of this plan; Start → All Programs → Accessories keeps a slot for it.
