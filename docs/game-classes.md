# The three classes of game

What each class is, and how to build one properly. The class is an internal blueprint; players never see it. The process for making any game is in [making-a-game.md](making-a-game.md), the code steps are in [building-games.md](building-games.md).

**How sure we are:** the Puzzle section comes from four finished games. The Graphical section comes from three: [Crawford](#what-crawford-taught-us), [Gavel](#what-gavel-taught-us) and [Flyby](#what-flyby-taught-us) each taught us something, and it's included. The 3D section is still a plan nobody has tried: correct it after the first 3D game.

## At a glance

| | **Puzzle** | **Graphical** | **3D** |
|---|---|---|---|
| In a word | Think | Feel | Do |
| The picture | Clean layout | [Very small blocks, realistic light](graphical-style.md) | Photorealistic 3D |
| You control | The answer | One action | The character |
| Reference | Wordle: quiet and upscale | A beautifully lit model world you have one job in | A console sports game, one event long |
| The player's skill | Reasoning, noticing, reading people | Judgement, memory, timing, wit | Hands and eyes |
| Impresses with | One perfect signature element | Animation, camera and atmosphere | Light, detail and handling |
| While playing | Calm, few moving parts | Always alive, framed for you | Fully immersive |
| Uses the computer | Most | Its file and window | Its file and window |
| Changes daily | The puzzle | The challenge and the weather | The course and the weather |
| Personal touch | None | None | Cosmetics, never advantages |
| Effort | Smallest | Large | Largest |

**Which class is it?** If you could play it on paper, it's Puzzle. If you do one thing in a scene, it's Graphical. If you control a character or vehicle in a space, it's 3D. A screenshot tells those two apart as well: Graphical turns out to be made of blocks, 3D is fully realistic.

**True for all three:** the frame is from 2002 or 2009 and the game is from 2026. That contrast is the joke, so the inside must look genuinely current, never retro.

---

## Puzzle

**What it is.** A minimalist, modern, sleek thinking game. It feels expensive and stays out of the way.

**It isn't** a trivia quiz, a reading assignment, a chore, or a known puzzle with a new theme.

**Design language**
- Mostly neutral: cream, white, grey, black. Light or dark, but commit to one.
- **One signature element** carries the identity: Sorts' ribbons, Chesser's amber, Autocomplete's ghost bubbles. Everything else is quiet so it can speak.
- Beautiful type does much of the work: one display face with character, one plain face for the interface.
- Generous space and few words. One instruction on screen at a time.

**Pace**
1. **Start page: a show.** One to three seconds of something physical and memorable, skippable or never blocking the button. Then the rule, in at most three short lines.
2. **Play: calm.** Small, quick, meaningful motion only: a piece sliding, a chip popping in. Nothing moves without a reason.
3. **Finish page: a show again,** plus a look back at what the player did, never how well.

**Using the computer.** Puzzle leans on it the most. In order of ambition:
- The puzzle *is* the file system (Sorts).
- It uses the text editor, Get Info, dates, sizes or the Trash.
- It lives in its own window and only its file belongs to the computer (Chesser, Autocomplete).

Aim as high as the idea honestly allows. Don't bolt file work onto a game that doesn't want it.

**Making it hard fairly**
- Difficulty comes from thinking, not from hidden rules or tiny targets.
- Every wrong choice should have looked reasonable.
- There is one defensible best answer, provable where possible.
- A clock is a tool, not a default. Use it only if thinking forever would ruin the game.

**Build notes:** React, CSS and SVG are enough. Window about 520–780 wide.

**Traps:** guess-and-check games break the no-verdict rule. A puzzle that visibly completes itself (like a filled-in picture) gives a verdict too, so hide that part until submission.

---

## The shared world

Graphical and 3D games don't make their own sky, light or weather. **`src/world/` does it for all of them:** sun, moon, stars, clouds, 21 kinds of weather, wet ground, puddles, snow, wind, lightning, and the sound of it. A game adds its objects and gets the rest.

- **The weather is one line in the day file** (see [daily-content.md](daily-content.md#the-weather)). No line means the date picks something that suits the season, the same for everyone. Never the player's location.
- **The time is the player's own clock.** Play at nine in the evening and it's dark. It doesn't speed up or loop; it moves exactly as fast as the evening outside.
- **So a game must work at any hour, in anything.** Never rely on sunlight to show something that matters: give it a lamp. Try every game at noon, dusk and midnight, in rain, fog and snow.
- **The same weather for everyone, not the same light.** Someone playing at noon sees further than someone at midnight, so light must never decide who does better. If wind or grip affects play, take it from the day file or a seeded roll, never from `world.wind`, which is for looks: it depends on the moment you happen to be playing.
- **It has to run on an ordinary laptop with built-in graphics.** The kit watches the frame rate and draws less finely when it must, but it can't rescue a heavy scene. Budget per view, all in: about 250 draw calls and 500,000 triangles.

How to use it and how it works: **[The Daily Folder Environment Engine](environment-engine.md)**. To look at it: `npm run dev`, then `/weather.html`.

---

## Graphical

**What it is.** A three-dimensional world made of very small blocks under realistic light, with **one thing for the player to do.** You don't walk around. You toast the marshmallow, throw the paper, hold the note. Everything else on screen (the place, the weather, the people, the objects) is animation, cutscene and scenery, and it's there to make that one action feel enormous.

**The look is fixed for the whole class: [The Graphical look](graphical-style.md).** Ground, buildings, rooms and props follow it. The sky and weather are the Environment Engine's, unchanged. Realism belongs to 3D games only.

**It isn't** a realistic scene, a 3D game with the walking taken out, a 2D game with nice art, or a puzzle with a pretty background.

**One action, done superbly**
- Say it in a verb: *toast, throw, pour, tune.* If it takes two verbs, it's two games.
- **A job can stretch it** when the owner designs it so: Crawford seats a guest in several clicks.
- One input for it: a hold, a drag, an aim, a line of typing. Nothing else on screen asks to be clicked.
- All the depth comes from doing that thing better, never from more things to do.
- The camera belongs to us. That's the freedom a 3D game doesn't have, so use it: hold on the detail that matters, cut away at the right moment, and frame every shot like a film.

**One world, everywhere.** Pick a place, then make *everything* belong to it: name, icon, start button, score labels, loading, sounds, pointer, wording. Krillion shows the standard: a boat, a depth meter, "rarer answers sink deeper", and a button that says DIVE instead of Submit. Test it: cover the name. Could someone guess the theme from the buttons alone?

**What's moving**
- **The scene is never still.** The weather does much of this for you: grass, cloud shadows, rain on the glass.
- **The action gets an answer** within a tenth of a second, from the thing itself: the paper flexes, the sugar bubbles, the rope creaks.
- **Cutscenes are short and skippable:** two to five seconds to open, a beat between rounds, one good last shot.
- **Two or three big moments** at most per game. If everything is dramatic, nothing is.

**Interface:** as little as the action needs, and part of the place where possible (a dial on the oven, not a bar in the corner). Words and buttons are real HTML above the picture.

**Pace:** quick rounds. A typical shape is five to ten rounds of 15–30 seconds with the energy rising, and a clear sense of "round 4 of 7".

**Keeping the no-verdict rule when everything wants to celebrate:** celebrate the *act*, never the *answer*. The jar can rattle and the ticket can print with full drama, identically for a great guess and an awful one. If the effect differs, it's a verdict. Physical results are fine to show: where the paper landed is a fact.

**Build notes**
- Everything under [The shared world](#the-shared-world) and the engine and clean-up notes under [3D](#3d) applies here too. Materials, models and light follow [the Graphical look](graphical-style.md) instead.
- **Build it with [the Fine Voxel Engine](fine-voxel-engine.md).** One command starts a game's scene. If the engine lacks a prop or a material, add it there so the next game has it.
- **Same look can't mean same game.** Blocks, light and materials are shared. Colour, place, camera, mood and pace must be this game's own.
- **People come from the [Character Engine](character-engine.md).** Describe them in the day file in plain words. Never model one by hand.
- With a fixed camera you know exactly what will be seen. Spend the detail there and leave out what's behind the lens.
- Window: the largest that fits the limits in [making-a-game.md](making-a-game.md), usually wider than tall.

### What Crawford taught us

- **Show one test picture before building on it.** Crawford's first room was turned down on sight.
- **Leave a slot for what isn't settled.** Crawford was finished with nobody visible in it, and people were added later through one file.
- **Aim cameras at people, not at spots.** Guests come in every height. Let the engine follow them ([`follow()`](character-engine.md#how-they-move)).
- **Faces need closeness.** If a face matters, the camera should make the head about a sixth of the picture's height, as at Crawford's desk.
- **Plan the last shot first.** The group photo needed a wide camera, and guests who turn round in their chairs. Both were found late.
- **Cutscenes must finish cleanly when skipped.** Every door, chair and person ends where the film would have left them. The engine's film reel does this.
- **Ten minutes is long.** It works because each guest is a small round with a new joke, and every cutscene can be skipped. Aim for three to five.
- **Test on something slow.** [How](testing-graphical-games.md).

### What Gavel taught us

- **Play it as plain pages first.** The whole case worked with no pictures at all (`?plain`), so the story, clocks and saving were settled before a room existed. It's still the fastest way to test.
- **Write down every size, mark and name before splitting the work.** [The agreement](gavel-agreement.md) is why rooms made by strangers fitted the scenes made by others.
- **Build with rough bakes, finish with final ones.** Scenes were filmed in draft rooms for a day before the good light arrived, and nothing had to be redone.
- **Watch it play itself.** Single pictures looked fine while a lawyer stood for the whole hearing and a door hung open on black. Only [a full play-through](testing-graphical-games.md#gavel-plays-itself) showed it.
- **First person needs a head, not a camera.** Weight, a late start and a small settle are the difference (`scene/eye.ts`).

### What Flyby taught us

- **Show the place before anything happens in it.** The owner asked for pictures of the lake as soon as it was done, to "correct it sooner rather than later". They approved it, and nothing built on it had to move.
- **Make the thing you must read the easiest thing to see.** Banners come close, face you and carry their own lights, and your head turns to keep all of one in view. The mountains can be as wild as they like behind that.
- **Light a night for playing.** A true moonless midnight is a black screen. The lake keeps [a little light](environment-engine.md) whatever the sky does.
- **Everybody gets the same light.** When reading is the game, noon against midnight isn't fair, so the game keeps its own clock.
- **A real clock needs a slow computer in mind.** The world may slow down, but fifteen seconds stay fifteen seconds.
- **Close the window at every moment, loading included.** Shutting it before the hands had been made broke it, and no other test had looked.
- **Give trivia to somebody who hasn't seen the answers.** Mark them with the game's own checker: it shows fair answers you never thought of. [How](writing-a-flyby.md).

**Checklist before showing it**
- [ ] The whole game fits in one verb
- [ ] It passes [the look's own checks](graphical-style.md#is-it-right-check-every-scene)
- [ ] A still screenshot could pass for a game made this year, or a photo
- [ ] It looks right in at least a clear noon, a wet night and snow
- [ ] The theme shows in every label, sound and shape
- [ ] The best and worst answers get exactly the same reaction
- [ ] It's fun with the sound off, and better with it on

---

## 3D

**What it is.** A small, scoped, photorealistic 3D game, and the most ambitious thing in the lineup. It should make someone say "wait, this is a website?"

**It isn't** an open world, a career mode, or a low-poly toy. One event, one place, done superbly.

**Fair above all**
- No power-ups, upgrades, unlock advantages or progression.
- Everyone gets the same course, weather and equipment performance on a given day.
- The same input gives the same result on a slow and a fast computer. Run the simulation in fixed time steps, separate from drawing. Never use unseeded randomness for anything that affects the outcome.

**Control comes first.** Build this before the scenery, in a plain grey room, and don't move on until it feels great.
- Driving: arrow keys or WASD, both always. Steering eases in and out; it never snaps.
- Aiming: the trackpad or mouse is the crosshair, directly and smoothly. Holding, precise clicking and awkward drags are frustrating on a trackpad, so avoid them or offer a key.
- Learnable in ten seconds with one line of instructions. Forgiving at the edges, demanding at the top.
- Respond on the very next frame.
- Give the player something physical back: camera sway, tyre noise, the bow creaking.

**The world**
- **Light sells it.** One strong key light, soft shadows, reflections from the surroundings, gentle haze, and filmic colour. Spend here before adding objects.
- **Real materials:** roughness, wear, wetness, glass that bends light.
- **Life in the details:** blown leaves, waving grass, dust, smoke, birds, flags, ripples.
- **Everything close to the camera is excellent.** The distance can be simple.
- **Ordinary laptops come first.** It should run smoothly on built-in graphics. Extras switch on only when a computer has time to spare. Quality steps must never change what the player can see that matters.

**Light and weather** come from [the shared world](#the-shared-world). If the weather affects play (wind on an arrow, grip on a road), show it clearly in the world and as a small readout.

**Screens**
1. **Home:** the real scene, live, with a slow camera. Title, Start, Customize, today's conditions.
2. **Customize:** what the player owns and loves (a bow, a car, a target), turning in good light. Ten good choices beat a hundred weak ones. Kept forever, across days.
3. **Play:** almost no interface. Only what's needed right now.
4. **Between rounds:** a breath, a nice angle, what's next.
5. **Finished:** a beautiful last shot and a neutral line ("You are finished racing. Save the game and exit.").

**Leaving and coming back.** Closing or minimizing pauses. Coming back starts with 3-2-1, exactly where it stopped. Save at every checkpoint and on pause. An attempt that has begun can't be restarted; otherwise leaving becomes a free retry.

**No verdict:** show what happened (the arrow is there, the clock reads 41.2), never whether that's good. No target times, medals, records or rankings.

**What to save:** the raw facts of every round (times, positions, conditions), not just a total, so a scorer can decide later what counts. Cosmetics are saved separately from the day.

**Build notes**
- **Engine: three.js** (MIT licence), used directly. Its popular React wrapper only supports our React version in its older release line. Load all of it only when the game opens.
- Structure: a plain simulation with no drawing in it (easy to test), a renderer that shows it, and React only for menus and overlays.
- **Assets:** made in code, original, or licensed for this use (CC0 is safest) and credited. Compress models and textures. Aim for under about 15 MB per game, with a proper loading screen in the game's own style.
- **Minimized games keep running** because the window stays loaded. `WorldView` stops the drawing and the sound by itself; pausing the game is yours.
- **Clean up on close:** free the graphics memory. Development mode opens every window twice, so leaks show up quickly.
- Our test browser can run 3D, but in slow software mode. It can prove the game works and take screenshots; it **can't** judge smoothness. Say so when reporting.
- A computer without 3D support gets a plain message from `WorldView`. The game's file must still be able to be opened and closed.

**Build order:** control in a grey room → one full round → pause, resume and save → materials → the place and its life → check every weather and hour → customization → home and finish → sound → trim it for slow laptops.

**The first 3D game also builds shared parts:** controls, cosmetics storage, and pause with 3-2-1. Put them beside the shared world for the next one.

**Checklist before showing it**
- [ ] A stranger plays well within ten seconds
- [ ] A screenshot could pass for a console game
- [ ] The same inputs always give the same result
- [ ] The weather is visible in the ground, the light and the air
- [ ] Leaving mid-round and returning loses nothing
- [ ] Cosmetics change nothing but looks
