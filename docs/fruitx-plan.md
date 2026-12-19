# Fruit X Tabby — Reproduction Plan

*The Daily Folder · OS Bible, part 1 · draft 1 (2026-12-17)*

Fruit X Tabby is the Snow Leopard–era desktop OS of The Daily Folder. It appears on alternating days, opposite GlassPanes RT. This document is the full spec: if something isn't written here, it doesn't exist in Fruit X; if it is written here, it must fully work.

---

## 1. Philosophy: empty, with soul

Fruit X should feel like a computer that has just been set up: clean, quiet, lightly furnished. Every surface that exists is complete.

**Rules**

1. **Everything that exists is real.** No placeholder windows, no "coming soon," no clickable thing that does nothing.

2. **Very little exists.** Four apps, a small set of settings panes, one disk. Leaving things out is a feature.

3. **Gray only where the real thing grays.** A disabled item must be disabled for a real reason (empty clipboard, nothing to undo, nothing selected). Never as filler.

4. **1:1 in feel, original in assets.** Proportions, spacing, gradients, motion and behavior match the era closely. Every icon, wallpaper, logo, sound and word of copy is our own.

5. **The soul is in the details.** The version number that ticks up daily, the daily wallpaper, sticky notes, the Startup Disk joke, the sounds, the way windows animate.

**In scope:** boot, login, desktop, menu bar, Dock, window system, Seeker, InText, Sahara, System Configuration, About My Fruit, Spotlight, Force Quit, Trash, alerts, sheets, sounds.

**Out of scope (do not exist):** Dashboard, Spaces, Time Machine, iTunes-like apps, Mail, Calendar, App Store, printing, network browsing, Bluetooth, multiple users, Exposé (maybe later), Cover Flow view (maybe later).

---

## 2. Visual system

All values below are targets to verify against reference screenshots using the overlay tool (section 13). Treat the numbers as starting points.

### 2.1 Display model

- **Default:** native resolution, UI drawn at 1× logical sizes (menu bar 22 px tall, etc.), crisp on high-DPI screens.
- **Option:** "Authentic resolution" (System Configuration → Appearance). Renders the desktop at 1280×800 and scales it up with integer scaling where possible.
- **Minimum viewport:** 1024×700. Below that, show the in-world "display too small" screen (phones and narrow windows).

### 2.2 Typography

| Use | Size | Weight | Stack |
|---|---|---|---|
| Menu bar, menus | 14 px | Regular (app name bold) | `"Lucida Grande", "Lucida Sans Unicode", "Lucida Sans", <bundled free fallback>, sans-serif` |
| Window titles | 13 px | Regular | same |
| Seeker icon labels | 12 px | Regular | same |
| Sidebar headers | 11 px | Bold, all caps, gray | same |
| Small controls, status bars | 11 px | Regular | same |
| InText default | 12 pt | Regular | Helvetica-like stack |

We never host Apple font files. A free fallback font with close metrics ships with the app. Final choice is made during the visual system milestone.

### 2.3 Color and material tokens

- **Window chrome (active):** vertical gray gradient, roughly `#e8e8e8 → #a8a8a8`, unified title bar + toolbar, 1 px darker bottom edge.
- **Window chrome (inactive):** flatter, lighter gradient (`#f4f4f4 → #d6d6d6`), title text faded, traffic lights gray.
- **Menu bar:** light gray-white gradient with a subtle translucency over the wallpaper; 1 px dark bottom edge.
- **Menus:** near-white at ~95% opacity, 5 px radius on the bottom corners, soft drop shadow; highlight is the blue Aqua gradient (`#5f82e8 → #2b5bdc` area, refined in review) with white text.
- **Selection (Seeker):** blue rounded highlight behind icon labels; graphite variant when the highlight color is changed.
- **Sidebar:** pale blue-gray (`#dde4ec` area) when the window is active, plain gray when inactive.
- **Dock:** 3D glass shelf, angled perspective, reflections of icons, white glowing running indicators.
- **Shadows:** large soft shadow on the active window, smaller and lighter on inactive windows.
- **Accent choices** (Appearance pane): Blue, Graphite. Highlight color choices: Blue, Graphite, Silver, Gold, Red, Orange, Green, Purple, Other… (Other opens a color picker).

### 2.4 Icons (all original, drawn as SVG, multiple sizes 16/32/64/128/512)

- **Cornucopia logo**, used for the menu bar, About and boot screen. Two versions: a full-color glossy one for boot and About My Fruit, and a solid dark silhouette for the 16 px menu bar (a curled horn with two or three round fruits spilling out, simplified so it still reads at that size). Plus the Fruit X Tabby wordmark.
- Seeker face, Sahara-like compass replacement, InText-like pen-and-page replacement, System Configuration gears replacement
- Fruit HD drive, generic folder, Applications/Documents/Downloads/Desktop/Home folders (folder with glyph), Tasks folder, Finished folder
- Trash empty/full, text document (.txt), rich text document (.rtf), generic document, image document, alias badge
- System Configuration pane icons: User Accounts, Appearance, Wallpaper, Startup Disk, About System, Seeker, InText, Sahara
- User pictures (12 original choices: a tabby cat, a fruit bowl, a floppy disk, etc.)
- Cursors: arrow, pointing hand, I-beam, resize (all edges), the spinning wait indicator (original colors/shape)

### 2.5 Wallpapers

Wallpapers are **real, freely licensed photographs**, not drawn by us.

| Wallpaper | Role | Source | License | Credit required |
|---|---|---|---|---|
| **Aurora** | Fruit X default | [ISS-44 Purple Aurora australis](https://commons.wikimedia.org/wiki/File:ISS-44_Purple_Aurora_australis.jpg), NASA / Scott Kelly, ISS044-E-069576 | Public domain (NASA) | Courtesy credit; never use the NASA logo |
| **Aurora and Stars** | Fruit X built-in (crop out the window frame) | [ISS-45 Aurora and Stars from the JEM Window](https://commons.wikimedia.org/wiki/File:ISS-45_Aurora_and_Stars_From_the_Space_Station%27s_JEM_Window.jpg), NASA / Kimiya Yui, ISS045-E-166792 | Public domain (NASA) | Courtesy credit |
| **Bliss** | GlassPanes default (recorded here for the GlassPanes plan) | [Bliss hill July 2017](https://commons.wikimedia.org/wiki/File:Bliss_hill_July_2017.jpg), Exoplanetaryscience | CC0 | No (credit anyway) |
| **Bliss (Sponsored)** | Daily wallpaper drop / gag: the same hill covered in vineyard rows. Shown beside Bliss in the Wallpaper pane as a before-and-after; "Bliss has been updated to Bliss Premium™" in Update notes | [Bliss location, Sonoma Valley in 2006](https://commons.wikimedia.org/wiki/File:Bliss_location,_Sonoma_Valley_in_2006.jpg), Simon Goldin | CC BY-SA 3.0 | **Yes**: "Simon Goldin, CC BY-SA 3.0". Any edited version must also be CC BY-SA |

More candidates: [Category:Bliss-like landscapes](https://commons.wikimedia.org/wiki/Category:Bliss-like_landscapes) on Wikimedia Commons (check each file's license).

**Rules for wallpaper images**

- Only public domain, CC0, CC BY or CC BY-SA images. Record source, author and license in `public/wallpapers/CREDITS.md`.
- Every credit also appears in About My Fruit → More Info → Credits.
- Before shipping, check each image at full screen size. The ISS-44 aurora is only 1,600×1,067 and may look soft on large screens; if so, swap in a higher-resolution public-domain ISS aurora.
- Solid colors are generated (no image needed).
- Daily wallpapers delivered by that day's content file; unlocked ones stay available in the Wallpaper pane.

### 2.6 Sounds (all original)

| Sound | When |
|---|---|
| **Boot chime (signature sound)** | Every boot and Restart, the moment the power button is pressed. An original composition: one big, warm, sustained major chord with a soft attack and a long bloom, in the spirit of the era but not a copy (the real chime is a registered sound trademark). Made as a high-quality audio file, with a Web Audio synthesized version as a backup. The only setting that silences it is the global mute. |
| Alert sounds (choice of 6) | Alerts, invalid actions |
| Trash crumple | Empty Trash |
| Move to Trash | Dragging to Trash / ⌘⌫ |
| Screenshot shutter | Not used (no screenshots) |
| Notification pop | "This day's files are here" |
| Volume tick | Not used (no volume control) |

Global mute lives in Appearance → "Play user interface sound effects."

---

## 3. Session flow

### 3.1 Boot

0. **Power button screen.** A black screen with a single glowing power button. Browsers block sound until the user clicks or presses a key, so the power button *is* that click. It turns the browser rule into part of the ritual.

1. **The boot chime plays the instant the power button is pressed**, as the screen cuts to gray with the cornucopia logo centered and the spinning progress indicator below it. The chime is required and is never skipped; it plays on every boot and every Restart.

2. ~2 s of gray boot screen (the visuals can be shortened on repeat visits; the chime cannot).

3. Fade to the login window.

First visit ever: a short "Welcome" setup in the style of the era's setup assistant, asking only for a **username** and a **user picture**. That's the whole setup.

### 3.2 Login window

- Wallpaper blurred/dimmed behind a centered panel with the Fruit X Tabby wordmark.
- One user tile (picture + name). Clicking it shows the password field.
- **Password is optional.** Default is no password: clicking the tile logs in. If the user set one in User Accounts, the field appears; wrong password shakes the panel. The password is stored only locally and is purely in-world (never a real credential).
- Bottom buttons: Sleep, Restart, Shut Down (all functional).

### 3.3 Desktop arrival

- Menu bar slides in, Dock rises, desktop icons appear.
- If today's files are new: notification pop, **"This day's files are here."** Clicking it opens Fruit HD in Seeker.
- Sticky notes from the day's content appear on the desktop.

### 3.4 Sleep, Restart, Shut Down, Log Out

| Action | Behavior |
|---|---|
| Sleep | Screen fades to black. Any click or key wakes it, back to the same state. |
| Restart… | Confirmation alert ("Are you sure you want to restart your computer now?", with a 60 s countdown), then windows close, boot sequence replays. |
| Shut Down… | Same confirmation, then a black screen with a single "Press any key to start up" hint (our addition so the user isn't stranded). |
| Log Out [name]… | Confirmation with countdown, then back to the login window. |

Unsaved InText documents interrupt each of these with a save sheet, exactly like a real app would.

---

## 4. Menu bar

22 px tall, full width, always on top. Left: the Fruit menu, then the active app's name in bold, then its menus. Right: Spotlight icon, then the clock.

Menus open on click, stay open, and can be "scrubbed" by moving across the bar. Keyboard: arrow keys move within and between menus, Return activates, Escape closes. Items with submenus show ▸ and open on hover after a short delay. Shortcut glyphs are right-aligned (⌘ ⇧ ⌥ ⌃ ⌫ ⎋).

### 4.1 Fruit menu (always present)

| Item | Shortcut | Behavior |
|---|---|---|
| About My Fruit | | Opens About My Fruit (section 9.5) |
| — | | |
| Software Update… | | Shows "Your software is up to date" plus the current version and today's patch notes |
| System Configuration… | | Opens System Configuration |
| Dock ▸ | | Turn Magnification On/Off · Position on Screen: Left / Bottom / Right · Turn Hiding On/Off · Dock Preferences… |
| — | | |
| Recent Items ▸ | | Last 10 applications and documents opened; "Clear Menu" at the bottom (grayed when empty) |
| — | | |
| Force Quit… | ⌥⌘⎋ | Opens the Force Quit window |
| — | | |
| Sleep | | See 3.4 |
| Restart… | | See 3.4 |
| Shut Down… | | See 3.4 |
| — | | |
| Log Out [name]… | ⇧⌘Q | See 3.4 |

### 4.2 App menus

Each app defines its menus in section 9. Every app has the standard application menu:

| Item | Shortcut | Behavior |
|---|---|---|
| About [App] | | Small About window with app icon, version (`Version 10.6.N`), credits line |
| — | | |
| Preferences… | ⌘, | Opens that app's pane in System Configuration |
| — | | |
| Hide [App] | ⌘H | Hides all its windows; clicking its Dock icon brings them back |
| Hide Others | ⌥⌘H | |
| Show All | | Grayed when nothing is hidden |
| — | | |
| Quit [App] | ⌘Q | Quits; unsaved documents prompt first. **Seeker has no Quit.** |

Plus the standard **Window** menu (Minimize ⌘M, Zoom, Bring All to Front, list of open windows with a checkmark on the active one) and **Help** menu (a search field that searches menu items and highlights them with the blue arrow, plus "[App] Help", which opens a short in-world help window).

### 4.3 Right side

- **Spotlight** (magnifying glass, ⌘Space): see 9.6.
- **Clock:** "Thu 4:12 PM" format. Clicking opens a small menu: full date, "View as Analog / Digital", "Open Date & Time…" (grayed, real OS reason: our version is not editable; clock always shows real time). *Decision note: if "grayed with a reason" feels dead, replace with "Show Seconds" toggle.*

### 4.4 Keyboard shortcut caveat (browser limits)

Browsers reserve some shortcuts: ⌘W, ⌘T, ⌘N, ⌘Q and ⌘Space can't be intercepted in a normal tab. Plan:

- On boot, offer **"Use Fruit X in full screen"**. In full screen, Chrome and Edge allow the Keyboard Lock API, which lets us capture these shortcuts.
- Outside full screen, those shortcuts still appear in menus (authentic) and the menu items work; only the keystroke is unavailable. Spotlight gets an extra fallback: ⌥Space.

---

## 5. Desktop

- **Icons, top right, stacked downward:** Fruit HD. Nothing else by default. Files saved to the Desktop folder appear here.
- **Selection:** click, ⌘-click to toggle, ⇧-click for range, drag a selection rectangle. Arrow keys move selection.
- **Rename:** select and press Return, or click the label of a selected icon after a pause.
- **Drag:** move icons freely; drag onto folders to move; ⌥-drag to copy; drag to Trash to delete.
- **Double-click / ⌘O:** open.
- **Right-click on empty desktop:**
- New Folder
- Get Info
- —
- Change Desktop Background…
- Clean Up
- Clean Up By ▸ Name / Kind / Date Modified / Size
- Sort By ▸ None / Snap to Grid / Name / Kind / Date Modified / Size
- Show View Options
- **Right-click on an icon:** Open · Move to Trash · Get Info · Duplicate · Make Alias · Quick Look "[name]" · Copy "[name]" · Label: (color dots, functional)
- **Sticky notes:** yellow notes from daily content. Draggable, can be collapsed by double-clicking the title strip, closed with a small × (and they stay closed for that day). Text is read-only. Positions persist per day.

---

## 6. The Dock

### 6.1 Contents (left to right)

Seeker · Sahara · InText · System Configuration · | (separator) · Downloads (stack) · Trash

Terminal joins later, when command-line modes arrive.

### 6.2 Behavior

- **Magnification:** icons grow under the cursor with a smooth falloff (on by default; toggle in Dock menu).
- **Launching:** a click bounces the icon until the app's first window appears; a glowing dot appears under running apps.
- **Labels:** app name appears above the hovered icon in a dark rounded label.
- **Click a running app:** activates it; if it has no windows, opens a new one (Seeker opens a window at Home).
- **Minimized windows:** appear to the right of the separator as live thumbnails until restored.
- **Right-click an app:** list of its open windows · Options ▸ (Keep in Dock, Open at Login, Show in Seeker) · Show All Windows · Hide · Quit (or "Relaunch" for Seeker via ⌥).
- **Downloads stack:** click fans out the contents in an arc; "Open in Seeker" at the end. (Shows whatever is in ~/Downloads.)
- **Trash:** empty/full icon. Click opens the Trash window. Right-click: Open · Empty Trash. Dragging a file onto it moves it to Trash.
- **Dock position and hiding:** left/bottom/right and auto-hide, all functional.

---

## 7. Window system

### 7.1 Chrome

- Unified title bar + toolbar gradient. Title centered, with a document proxy icon for documents (draggable proxy is out of scope; icon is visual).
- **Traffic lights** at top left: close (red), minimize (yellow), zoom (green). Hovering the group reveals ×, −, + glyphs. A dot in the red button means unsaved changes.
- **Toolbar pill** (top right, Seeker/Sahara): hides/shows the toolbar and sidebar.
- **Resize:** from the bottom-right grip and all edges.

### 7.2 Behavior

- **Focus:** clicking any window brings it and its app to the front; the menu bar switches to that app.
- **App model:** closing the last window **does not** quit the app; it stays active in the menu bar with its dot in the Dock.
- **Zoom (green):** toggles between user size and a "best fit" size, not full screen (true to the era).
- **Minimize (yellow, ⌘M):** genie-style animation into the Dock. Implementation: a canvas/WebGL mesh warp of a snapshot of the window; fallback "scale" effect for slow machines (choice in Dock Preferences: Genie / Scale).
- **Double-click title bar:** minimize (configurable in Appearance, matches the era).
- **Cycle windows:** ⌘` within the current app.
- **Window stacking memory:** positions and sizes persist per app per day.

### 7.3 Sheets, alerts, panels

- **Sheets** slide down out of the window's title bar (save dialogs, confirmations attached to a document).
- **Alerts** are app-modal windows with the app icon, bold message, smaller informative text, and buttons on the right (default button pulsing blue).
- **Panels** (Get Info, Fonts, Inspector) are smaller utility windows.

### 7.4 Standard dialogs

- **Save sheet:** compact mode (Save As field + Where popup) and expanded mode (a mini Seeker browser) via the disclosure triangle. Format popup in InText.
- **Open dialog:** mini Seeker browser with sidebar, Cancel/Open.
- **Unsaved changes:** "Do you want to save the changes made to the document "Untitled"?" — Don't Save · Cancel · Save.

---

## 8. File system (as Fruit X shows it)

```
Fruit HD/
├─ Applications/        Seeker isn't listed; Sahara, InText, System Configuration are
├─ Tasks/               today's tasks (the game drops files here)
├─ Finished/            where players put completed work
├─ System/              exists, locked (opening says you don't have permission)
└─ Users/
   └─ <username>/       Home
      ├─ Desktop/
      ├─ Documents/
      └─ Downloads/
Trash
```

- The game's shared file system (one for both OSes) is shown through Fruit X's names and layout. Same files, Mac presentation.
- **Permissions:** System/ and Applications/ are read-only (attempts show the era-appropriate alert, which counts as a real response, not a dead end).
- **Snow Leopard truth:** files cannot be Cut and Pasted in Seeker (Edit → Cut is grayed for files). Move with drag, or Copy then Paste.

---

## 9. Applications

### 9.1 Seeker

**Window anatomy:** toolbar (Back/Forward, View buttons ×3, Action gear menu, Search field) · sidebar · content area · status bar ("4 items, 12.3 GB available") with icon size slider in icon view.

**Sidebar:**

- DEVICES: Fruit HD
- PLACES: Desktop, [username] (Home), Applications, Documents, Downloads, Tasks, Finished
- SEARCH FOR: Today, Yesterday, Past Week, All Documents (saved searches, functional)

Sidebar items can be reordered and removed (Seeker Preferences restores defaults).

**Views (⌘1, ⌘2, ⌘3):** Icon · List (sortable columns: Name, Date Modified, Size, Kind; disclosure triangles for folders) · Column (browser-style columns with a preview column for the selected file).

**Quick Look (Space / ⌘Y):** floating dark translucent panel previewing text and images; Space again closes it; arrow keys move through files.

**Get Info (⌘I):** panel with collapsible sections: General (kind, size, location, created, modified, Locked checkbox), More Info, Name & Extension (hide extension checkbox), Preview, Comments (editable, saved). Some daily puzzles may hide clues here.

**Search:** the toolbar field searches the current folder or the whole Mac by name and contents, with "This Mac / [folder]" scope buttons.

**Menus:**

| Menu | Items |
|---|---|
| Seeker | About Seeker · Preferences… ⌘, · Empty Trash… ⇧⌘⌫ · Secure Empty Trash… · Hide Seeker ⌘H · Hide Others ⌥⌘H · Show All |
| File | New Seeker Window ⌘N · New Folder ⇧⌘N · New Smart Folder ⌥⌘N · Open ⌘O · Open With ▸ · Close Window ⌘W · Get Info ⌘I · Duplicate ⌘D · Make Alias ⌘L · Quick Look ⌘Y · Show Original ⌘R · Move to Trash ⌘⌫ · Find ⌘F · Label: (colors) |
| Edit | Undo ⌘Z · Redo ⇧⌘Z · Cut ⌘X (grayed for files) · Copy ⌘C · Paste ⌘V · Select All ⌘A · Show Clipboard |
| View | as Icons ⌘1 · as List ⌘2 · as Columns ⌘3 · Clean Up · Clean Up By ▸ · Arrange By ▸ · Show Path Bar · Show Status Bar · Hide Toolbar ⌥⌘T · Hide Sidebar · Customize Toolbar… · Show View Options ⌘J |
| Go | Back ⌘[ · Forward ⌘] · Enclosing Folder ⌘↑ · Computer ⇧⌘C · Home ⇧⌘H · Desktop ⇧⌘D · Applications ⇧⌘A · Documents · Downloads ⌥⌘L · Recent Folders ▸ · Go to Folder… ⇧⌘G |
| Window | Minimize ⌘M · Zoom · Cycle Through Windows ⌘` · Bring All to Front · (window list) |
| Help | Search · Seeker Help |

**Seeker Preferences** opens Seeker's own small preferences window (General: show Fruit HD on desktop, new window shows…; Sidebar: checkboxes; Advanced: show all filename extensions, warn before emptying Trash). It mirrors the Seeker pane in System Configuration (section 9.4); both edit the same settings.

*Decision: Real Snow Leopard keeps app preferences inside each app. Your scope puts app settings in System Configuration. Plan: each app's Preferences… (⌘,) opens its pane in System Configuration, and Seeker Preferences is that same pane. One home for settings, still reachable the authentic way.*

### 9.2 InText

- Rich text by default; Format → Make Plain Text (⇧⌘T) switches to monospace plain text. The **default** for files the game creates is plain text `.txt`, since puzzles read plain text.
- Ruler with alignment and tab stops (rich text mode).
- Fonts panel (⌘T) with family/typeface/size lists; Colors panel (⇧⌘C).
- Find bar/panel (⌘F) with Replace, Find Next ⌘G, Find Previous ⇧⌘G.
- Autosave **off** (era-accurate): closing unsaved documents prompts.
- Spelling: red underline for unknown words, right-click suggestions (small built-in dictionary).

**Menus:**

| Menu | Items |
|---|---|
| InText | About · Preferences… · Hide · Hide Others · Show All · Quit InText ⌘Q |
| File | New ⌘N · Open… ⌘O · Open Recent ▸ · Close ⌘W · Save ⌘S · Save As… ⇧⌘S · Revert to Saved · Show Properties ⌥⌘P (author, title, comments — saved into the file metadata) |
| Edit | Undo · Redo · Cut · Copy · Paste · Paste and Match Style · Delete · Select All · Find ▸ (Find… ⌘F, Find Next ⌘G, Find Previous ⇧⌘G, Use Selection for Find ⌘E, Jump to Selection ⌘J) · Spelling and Grammar ▸ · Substitutions ▸ (Smart Quotes, Smart Dashes, Text Replacement) · Transformations ▸ (Make Upper Case, Make Lower Case, Capitalize) · Special Characters… |
| Format | Font ▸ (Show Fonts ⌘T, Bold ⌘B, Italic ⌘I, Underline ⌘U, Bigger ⌘+, Smaller ⌘−, Show Colors ⇧⌘C) · Text ▸ (Align Left/Center/Right/Justify, Writing Direction, Show Ruler ⌘R) · Make Plain Text ⇧⌘T · Wrap to Window / Wrap to Page |
| Window | Minimize · Zoom · Bring All to Front · (window list) |
| Help | Search · InText Help |

*"Special Characters…" opens a small character palette; that's the one non-trivial extra. Cut it if it costs too much; removing an item is always allowed, a dead one never is.*

### 9.3 Sahara

- **Only real destination: submitfolder.org.** It is the homepage.
- Any other URL shows Sahara's era-style error page: **"Sahara can't open the page."** with in-world copy ("Sahara can't find the server. Fruit X is only connected to submitfolder.org."). That's a real response, not a dead end.
- Top Sites is out of scope. New windows/tabs open the homepage.
- Tabs: functional tab bar (⌘T new tab, ⌘W close tab, ⌘⇧[ ⌘⇧] switch).
- Address bar with the blue loading progress fill, reload/stop button, the "Google"-style search field replaced by a search field that searches submitfolder.org's archive pages.
- Bookmarks bar with one bookmark: submitfolder.org. Bookmarks can be added/removed (⌘D).
- History menu keeps visited pages (submitfolder.org pages and error pages).
- Downloads: none (no file downloads exist).

**Menus:** Sahara (About, Preferences, Private Browsing, Reset Sahara…, Empty Cache…, Hide…, Quit) · File (New Window ⌘N, New Tab ⌘T, Open Location… ⌘L, Close Window, Close Tab ⌘W) · Edit (standard) · View (Show/Hide Bookmarks Bar, Show/Hide Status Bar, Show/Hide Tab Bar, Stop ⌘., Reload Page ⌘R, Actual Size, Zoom In/Out, Text Encoding ▸) · History (Back, Forward, Home ⇧⌘H, list of recent pages, Show All History, Clear History…) · Bookmarks (Show All Bookmarks, Add Bookmark… ⌘D, Bookmarks Bar ▸) · Window · Help.

*Note: "Private Browsing" works: while on, History isn't recorded and the address bar shows "PRIVATE". "Empty Cache…" works trivially (confirm, done).*

### 9.4 System Configuration

**Main window:** fixed-width grid of pane icons in labeled rows, toolbar with Show All button, Back/Forward, and a search field. Searching dims the window and spotlights matching panes with white glows (era signature).

**View menu:** Show All Preferences ⌘L · Organize by Categories / Organize Alphabetically · (pane list) · Customize… (checkboxes to hide panes).

**Rows and panes:**

**Personal**

| Pane | Controls (all functional) |
|---|---|
| **Appearance** | Appearance: Blue / Graphite · Highlight Color: (8 colors + Other…) · Show scroll arrows: Together / At top and bottom · Click in the scroll bar to: Jump to the next page / Jump to here · Use smooth scrolling · Double-click a window's title bar to minimize · Number of recent items: Applications / Documents (None, 5, 10, 15…) · Font smoothing style · Play user interface sound effects · Alert sound (list) · Authentic resolution mode |
| **Wallpaper** | Folder list on the left (Built-in Wallpapers, Daily Wallpapers, Solid Colors); thumbnail grid on the right; fill mode popup (Fill Screen, Fit, Stretch, Center, Tile); "Change picture every day" checkbox is replaced by **"Always use today's wallpaper"** (default on) |

**System**

| Pane | Controls |
|---|---|
| **User Accounts** | Lock icon (click to "unlock" — in-world; no real password required unless the user set one) · picture well (click to choose from the 12 pictures) · Full name, username (shown everywhere: menu bar Log Out item, login window, submitfolder.org) · Change Password… (in-world only, optional) · Password hint · Login Options: Automatic login on/off, Show password hints, Show Restart/Sleep/Shut Down buttons |
| **Startup Disk** | Two disk icons: "Fruit X Tabby on Fruit HD" (selected) and "GlassPanes RT on Local Disk (C:)". The non-current one is available **only on its day**; otherwise grayed with a caption: "Available tomorrow" and a live countdown. On its day, clicking it then **Restart…** reboots into GlassPanes. *(The OS still alternates by day; this pane is the in-world explanation and the doorway.)* |
| **About System** | Version 10.6.N · Build (date code) · Day N since inception · Storage bar (Tasks, Finished, Documents, Other) · **Your Stats:** days played, current streak, longest streak, average score per mode, best day · **History:** list of every previous day (date, OS, score, emoji grid); clicking a day opens its full result sheet · Reset… (erase all local data, with a serious confirmation) |

**Applications** (row label "Other" in the real era; we call it "Applications")

| Pane | Controls |
|---|---|
| **Seeker** | General: Show these items on the desktop (Hard disks), New Seeker windows show (Home / Fruit HD / Documents / Desktop), Always open folders in a new window · Labels: rename the 7 labels · Sidebar: checkboxes per item · Advanced: Show all filename extensions, Show warning before changing an extension, Show warning before emptying the Trash |
| **InText** | New Document: Rich text / Plain text, Wrap to page, Window size (width/height), Font (Plain text font, Rich text font with "Change…") · Open and Save: Ignore rich text commands, Add ".txt" extension to plain text files, Plain text encoding · Restore All Defaults |
| **Sahara** | General: Default web browser (Sahara, only choice), Home page (locked to submitfolder.org, with "Set to Current Page" disabled for a real reason: no other pages exist), Remove history items (After one day / week / month / Manually), Open links from applications · Appearance: Standard font, Fixed-width font · Privacy: Remove All Website Data… · Tabs: Open pages in tabs instead of windows, ⌘-click opens a link in a new tab |

### 9.5 About My Fruit

Small window, centered, no resize:

- The Fruit logo, large
- **Fruit X Tabby**
- **Version 10.6.N** (N = days since inception, updates at the daily reset). Clicking the version line cycles: Version → Build 10F214 → "Day 214 since inception" (the real Snow Leopard–era trick, repurposed).
- Processor: 1 Tabby Core @ 2.0 GHz
- Memory: 2 GB 667 MHz
- Startup Disk: Fruit HD
- Today: Thursday, December 17, 2026 · Your streak: 5 days
- Buttons: **Software Update…** · **More Info…**
- Footer: "TM & © 2026 The Daily Folder. All Rights Reserved." (our own name, never Apple's)

**More Info…** opens a System Profiler–style window with a sidebar: Hardware Overview (our joke hardware), Software (version, build, days since inception, username, boot time), **Patch Notes** (the game's release notes), **Credits** (you, your friends, me).

### 9.6 Spotlight

- Click the magnifying glass or press ⌘Space / ⌥Space.
- Blue search field drops from the top right; results update while typing, grouped: Top Hit, Applications, System Configuration, Documents, Folders, plus "Show All in Seeker…".
- Return opens the Top Hit. Searches file names and contents of text files.

### 9.7 Force Quit

- Window titled "Force Quit Applications" listing running apps with icons.
- Selecting Seeker changes the button to **Relaunch**.
- Force Quit closes the app immediately without save prompts (unsaved InText changes are lost, true to life).

### 9.8 Trash

- Opens as a Seeker window titled "Trash" with an **Empty** button in the bar.
- Items in Trash can be dragged back out, or Put Back (⌘⌫ in Trash, right-click Put Back).
- Empty Trash asks for confirmation (unless disabled in Seeker settings), plays the crumple sound.

---

## 10. Master keyboard shortcut table

| Shortcut | Action | Scope |
|---|---|---|
| ⌘Space / ⌥Space | Spotlight | Global |
| ⌥⌘⎋ | Force Quit | Global |
| ⇧⌘Q | Log Out | Global |
| ⌘Tab | App switcher (horizontal icon strip) | Global (full screen only) |
| ⌘` | Cycle windows of the current app | Global |
| ⌘H / ⌥⌘H | Hide app / Hide others | Global |
| ⌘M | Minimize | Global |
| ⌘W | Close window / tab | Global (full screen for keystroke) |
| ⌘Q | Quit app | Global (full screen for keystroke) |
| ⌘, | App preferences | Global |
| ⌘N, ⇧⌘N, ⌘O, ⌘I, ⌘D, ⌘L, ⌘Y, ⌘⌫, ⇧⌘⌫, ⌘F | File operations | Seeker |
| ⌘1–3, ⌘J | Views | Seeker |
| ⌘[, ⌘], ⌘↑, ⌘↓, ⇧⌘C/H/D/A/G, ⌥⌘L | Navigation | Seeker |
| Space | Quick Look | Seeker |
| Return | Rename | Seeker |
| ⌘S, ⇧⌘S, ⌘T, ⇧⌘T, ⌘B/I/U, ⌘R, ⌘F/G/E | Document & formatting | InText |
| ⌘L, ⌘T, ⌘R, ⌘., ⌘D, ⇧⌘H | Browsing | Sahara |
| ⌘Z / ⇧⌘Z, ⌘X/C/V, ⌘A | Edit | All apps |

---

## 11. The soul layer (daily content hooks)

What a day's content file can change in Fruit X:

- Today's wallpaper
- Sticky notes (text, color, position)
- A notification message (default "This day's files are here.")
- A Software Update note (shows in Software Update… and Patch Notes)
- An optional About My Fruit easter egg line
- Login window message (shown under the user tile, e.g. "Happy last day of finals")
- Seasonal touches by date (e.g., a tiny hat on the Seeker Dock icon on a holiday)

Nothing else changes per day. The OS stays stable; the surprises are in these hooks.

---

## 12. Originality guardrails

- No Apple logos, icons, wallpapers, sounds, fonts or copy. Everything redrawn or recorded from scratch.
- Our names only. The drive is **Fruit HD**, never "Macintosh HD".
- App names are fixed (see 12.1). Behavior evokes the era; names, icons and copy are ours.
- Shapes may evoke the era (traffic lights, glass Dock), drawn by us.
- "Fruit X Tabby" + parody framing on the boot screen and About window.

### 12.1 Names (decided)

| Real-world counterpart | Fruit X Tabby | GlassPanes RT |
|---|---|---|
| Web browser | **Sahara** | **Internet Ruminator** |
| File browser | **Seeker** | **Pane Explorer** |
| Text editor | **InText** | **Scratchpad** |
| Settings | **System Configuration** | **Command Panel** |
| Main drive | **Fruit HD** | **Local Disk (C:)** |

---

## 13. Implementation plan

### 13.1 Modules

```
src/
├─ core/               shared: virtual file system, day loader, storage, scoring runner
├─ wm/                 shared window manager (z-order, focus, drag, resize, minimize state)
├─ menus/              menu engine (menus as data, keyboard nav, shortcut registry)
└─ shells/fruitx/
   ├─ theme/           tokens, fonts, CSS for chrome
   ├─ icons/           original SVG icons
   ├─ sounds/
   ├─ session/         boot, setup, login, sleep/restart/shutdown/logout
   ├─ menubar/         Fruit menu, clock, Spotlight
   ├─ dock/            magnification, bounce, stacks, Trash, minimized windows
   ├─ desktop/         icons, selection, right-click, sticky notes
   ├─ windows/         chrome, traffic lights, sheets, alerts, panels, genie effect
   ├─ dialogs/         save/open sheets, unsaved changes, Get Info, Quick Look
   └─ apps/            seeker/, intext/, sahara/, sysprefs/, about/, forcequit/
```
### 13.2 Menus as data

Every menu item is declared with: label, shortcut, `enabled(state)`, `action(state)` or `submenu`. The menu engine renders, handles keyboard navigation, and registers shortcuts.

### 13.3 Enforcement

- **No-dead-menus test:** walks every menu in every app, every right-click menu and every Dock menu; fails if any item lacks an action/submenu, or if an item is disabled without a declared `enabled` rule.
- **Settings test:** every control in System Configuration must change stored state and have a visible effect (assertion list per control).
- **Visual regression:** automated screenshots (Playwright) of every window, menu and pane, compared on every change.
- **Overlay tool (dev only):** press a key to lay a reference screenshot over the screen at adjustable opacity; drag to align; used for every component.

### 13.4 Reference material

You collect Snow Leopard–era screenshots (each surface in section 4–9, active and inactive states, menus open). They live outside the repo (or in a git-ignored folder) and are used only with the overlay tool.

---

## 14. Milestones and acceptance criteria

| # | Milestone | Done when |
|---|---|---|
| F1 | **Visual system** | Tokens, fonts, cursors, base icons; a static desktop mock matches references in the overlay tool |
| F2 | **Window manager + chrome** | Windows open, focus, drag, resize, zoom, minimize (scale), close; active/inactive states exact; traffic light hover glyphs |
| F3 | **Menu bar + menu engine** | Fruit menu complete; app menus switch with focus; keyboard navigation; shortcut registry; no-dead-menus test running |
| F4 | **Session** | Boot, first-run setup, login, sleep/restart/shutdown/logout, notification |
| F5 | **Desktop + Dock** | Icons, selection, rename, drag, right-click menus, sticky notes; Dock magnification, bounce, indicators, minimized windows, Trash, Downloads stack, genie effect |
| F6 | **Seeker** | Three views, sidebar, toolbar, search, Quick Look, Get Info, all menus, Trash window |
| F7 | **InText** | Plain/rich text, fonts panel, find/replace, save/open sheets, unsaved prompts, properties |
| F8 | **System Configuration + About** | All listed panes functional; search spotlight; About My Fruit + More Info; stats and history |
| F9 | **Sahara + submitfolder.org shell** | Tabs, bookmarks, history, error page, private browsing |
| F10 | **Spotlight, Force Quit, polish** | Spotlight results; Force Quit; sound pass; visual regression baseline locked |

Fruit X is complete when every surface in this document exists, every test passes, and nothing outside this document exists.

---

## 15. Open decisions

1. ~~The fruit~~ — decided: a **cornucopia**. Open sub-question: seasonal variants (e.g., snow on it in December)?

2. ~~App names~~ — decided, see 12.1.

3. **Default wallpaper concept** (era feel: deep space aurora, or something tabby-themed?).

4. **Version format:** "10.6.N" grows into big numbers (10.6.365). Alternative: "10.6.8 (Day 214)". Recommendation: keep 10.6.N, it's funnier.

5. **Clock menu:** grayed "Open Date & Time…" (authentic) vs. a working "Show Seconds" toggle (no gray at all).

6. **Authentic resolution mode:** keep in v1 or later?

7. **Exposé and Cover Flow:** confirmed out for v1?

