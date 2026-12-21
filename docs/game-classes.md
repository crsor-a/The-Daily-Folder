# The three classes of game

What each class is, and how to build one properly. The class is an internal blueprint; players never see it. The process for making any game is in [making-a-game.md](making-a-game.md), the code steps are in [building-games.md](building-games.md).

**How sure we are:** the Puzzle section comes from three finished games. The Graphical and 3D sections combine the owner's brief with a build plan nobody has tried yet. After the first game in each, correct this page with what actually happened.

## At a glance

| | **Puzzle** | **Graphical** | **3D** |
|---|---|---|---|
| In a word | Think | Feel | Do |
| Reference | Wordle: quiet and upscale | Krillion: one world, everywhere | A console sports game, one event long |
| The player's skill | Reasoning, noticing, reading people | Judgement, memory, timing, wit | Hands and eyes |
| Impresses with | One perfect signature element | Animation and atmosphere | Light, detail and handling |
| While playing | Calm, few moving parts | Always alive | Fully immersive |
| Uses the computer | Most | Its file and window | Its file and window |
| Changes daily | The puzzle | The prompts or challenge | The course and the weather |
| Personal touch | None | None | Cosmetics, never advantages |
| Effort | Smallest | Medium | Largest |

**Which class is it?** If you could play it on paper, it's Puzzle. If it needs motion and mood to be fun but not depth, it's Graphical. If the fun is controlling something in a space, it's 3D. When torn, ask what a screenshot would show: a clean layout, a scene, or a place.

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

## Graphical

**What it is.** A 2D game with exceptional attention to detail, where colour, animation and a game-like interface do what a third dimension would. Modern, lived-in, refined, iconic. **Hype fills in for depth.**

**It isn't** a puzzle with extra effects, a retro pixel tribute by default, or a plain form with a background picture.

**One world, everywhere.** Pick a place or a mood, then make *everything* belong to it: name, icon, start button, score labels, loading, sounds, pointer, wording. Krillion shows the standard: a boat, a depth meter, "rarer answers sink deeper", and a button that says DIVE instead of Submit.

Test it: cover the name. Could someone guess the theme from the buttons alone? If a button still says "Submit" or "Next", it isn't finished.

**Animation is the main ingredient**
- **The scene is never still.** Something drifts, flickers or breathes, slowly enough not to distract.
- **Every action gets a reaction** within a tenth of a second, bigger than it needs to be: squash, bounce, particles, a flash of light, a shake.
- **Screens change like scenes, not pages.** Dive, zoom, wipe, fall.
- **Build up, then release.** A held beat before something lands beats speed.
- **Layers:** far background, middle, play area, near foreground, light on top. Move them at different speeds.
- **Two or three big moments** at most per game. If everything is dramatic, nothing is.

**Colour and light:** a bold palette of three to five colours with one hot accent. Use glow, gradients, grain and shadow deliberately. It should be recognizable from a thumbnail.

**Interface:** gamified, with chunky counters, dials, meters and lights that live in the world. Text must stay readable over all of it.

**Pace:** quick rounds. A typical shape is five to ten rounds of 15–30 seconds with the energy rising, and a clear sense of "round 4 of 7".

**Keeping the no-verdict rule when everything wants to celebrate:** celebrate the *act*, never the *answer*. The jar can rattle and the ticket can print with full drama, identically for a great guess and an awful one. If the effect differs, it's a verdict. Physical results are fine to show: where the paper landed is a fact.

**Build notes**
- Start with CSS, SVG and the Web Animations API. Move the play area to a canvas once there are hundreds of moving things or real physics.
- Keep words and buttons as real HTML above the canvas, so they stay sharp and reachable by keyboard.
- Draw the art in code or make original images. Never stock art that looks like stock.
- Target 60 frames a second. Animate position, scale and opacity; avoid animating blur or layout.
- Reduced motion: keep the look, swap movement for fades.
- Window: the largest that fits the limits in [making-a-game.md](making-a-game.md), usually wider than tall.

**Checklist before showing it**
- [ ] A still screenshot looks like a poster
- [ ] The theme shows in every label, sound and shape
- [ ] Nothing on screen is ever completely static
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
- **Don't be shy about the player's computer.** Aim high, then add an automatic step down (lower resolution, shorter grass) if the frame rate drops, so it never becomes unplayable. Quality steps must never change what the player can see that matters.

**Weather, for outdoor games**
- Sun, cloud, rain, thunderstorm, snow, sleet, hail, fog, wind.
- **Chosen from the date alone,** using believable odds for the season (snow in winter, storms in summer). Never the player's location. Default: a mild northern climate.
- It changes the world: wet ground reflects, snow settles, puddles ripple, grass leans with the real wind, the light goes flat before a storm.
- If it affects play (wind on an arrow, grip on a road), show it clearly in the world and as a small readout.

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
- **Minimized games keep running** because the window stays loaded. Stop drawing and pause when it's hidden.
- **Clean up on close:** free the graphics memory. Development mode opens every window twice, so leaks show up quickly.
- Our test browser can run 3D, but in slow software mode. It can prove the game works and take screenshots; it **can't** judge smoothness. Say so when reporting.
- Handle a computer without 3D support with a clear in-world message.

**Build order:** control in a grey room → one full round → pause, resume and save → light and materials → the world and its life → weather → customization → home and finish → sound → step-downs.

**The first 3D game also builds shared parts:** the loop, controls, weather, cosmetics storage, pause with 3-2-1, and quality steps. Put them in `src/games/three/` for the next one.

**Checklist before showing it**
- [ ] A stranger plays well within ten seconds
- [ ] A screenshot could pass for a console game
- [ ] The same inputs always give the same result
- [ ] The weather is visible in the ground, the light and the air
- [ ] Leaving mid-round and returning loses nothing
- [ ] Cosmetics change nothing but looks
