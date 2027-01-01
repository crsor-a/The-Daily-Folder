# Testing a Graphical game

How to look at a Graphical game, play it from start to finish without a person, and know what a passing check does and doesn't prove. Worked out on Crawford, Gavel and Flyby; the next game can copy it.

The ordinary checks (types, unit tests, build, screenshots) are in [CLAUDE.md](../CLAUDE.md). What each one covers is in [decisions.md](decisions.md#testing).

## What each check really sees

| Check | Proves | Doesn't prove |
|---|---|---|
| `npm test` | The rules, the day files, the descriptions, the sizes | Anything about the picture |
| `npm run visual` | Both computers, their windows, the words and buttons | **The 3D picture. It's hidden in these screenshots,** because it's never quite the same twice |
| `npm run voxel` | Every place draws, isn't black or burnt out, and stays inside the limits | People. That a place looks *good* |
| `/people.html` | How everybody looks and moves | How they look in the room's own light |
| **Playing it by script** | The whole night can be finished, with no errors | That it's smooth, or fun |
| **Looking at pictures** | That it looks right | |

**So after changing anything visible, take pictures inside the game and look at them.** Every other check can pass while a face is frightening.

**Nothing here can measure smoothness.** The test browser draws without a graphics card, at a few frames a second. Only a real computer can answer that.

## The pages for looking (`npm run dev` first)

| Page | Shows | Useful extras |
|---|---|---|
| `/crawford.html` | The whole game, without either computer | [Jump to any moment](crawford-plan.md#the-code) with `?at=wish&guest=4`; `?again` starts over; `&weather=snow` |
| `/people.html` | People side by side | [All its options](character-engine.md#the-lineup-page) |
| `/voxel.html` | Every material, prop and place | [The showroom](fine-voxel-engine.md#the-showroom) |
| `/weather.html` | Sky and weather | [The test page](environment-engine.md#the-test-page) |
| `/gavel.html` | The whole of Gavel, without either computer | [All its options](gavel-plan.md#the-code) |
| `/flyby.html` | The whole of Flyby, without either computer | [All its options](flyby-plan.md#looking-at-it-npm-run-dev-first) |
| `/machines.html` | Flyby's planes, banners, swarm and cars | Options at the top of `src/games/flyby/scene/machines.ts` |
| `/tackle.html` | Your own hands, the rods and the fish | Options at the top of `src/people/pier.ts` |

Only `/crawford.html`, `/gavel.html` and `/flyby.html` are part of the released site.

## Taking a picture inside the game

This one is tested. It takes about a minute, and saves guest 4 standing at the desk.

```js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.setDefaultTimeout(120000);
  p.on('pageerror', (e) => console.log('ERROR', e));
  await p.goto('http://localhost:5173/crawford.html?quality=low&at=wish&guest=4');
  await p.waitForSelector('.cf-title .cf-btn'); await p.waitForFunction(() => window.__stage);
  await p.evaluate(() => document.querySelector('.cf-title .cf-btn').click());
  await p.waitForSelector('.cf-is-desk');
  await p.evaluate(() => Promise.all([...__stage.cast.everyone.values()].map((x) => x.dressed)));   // everyone has a body
  await p.evaluate(() => { __stage.world.quality = 'high'; }); await p.waitForTimeout(6000);
  await p.screenshot({ path: 'desk.png' });
  await b.close();
})();
```

**Load at `quality=low`, then switch to `high` for the picture.** Loading at a higher quality can run out of time.

Two handles exist while developing: `window.__stage` (cameras, people, the film reel, the world) and `window.__record()` (what the game has saved so far).

| To | Do |
|---|---|
| Skip a cutscene | `__stage.reel.skip()`, again and again until the next screen appears |
| Put a guest at the desk | `__stage.atDesk(guest)`, with the guest from the day file |
| Set up the group photo | Open `?at=photo&guest=11`, wait for everyone's `dressed`, then `__stage.atPhoto()` |
| Hold someone still | `person.pose.still = true`; also `pose.smile` and `pose.talk`, 0 to 1 |
| Know what a view costs | `__stage.world.gl.info.render`: triangles and draws for the last frame, reflections included |

## Playing the whole night by script

The screen the game is on is a class on `.cf`: `cf-is-film`, `cf-is-desk`, `cf-is-tablet`, `cf-is-table`, `cf-is-finder`, `cf-is-paper`. Wait for the class, never for a number of seconds.

1. Start with `/crawford.html?quality=low&again`, in a small window (560 × 380 is plenty).
2. For each of the ten: skip to the desk, reply twice, find their name on the tablet, hear the wish, open the table, choose a chair, submit, say the line.
3. Take the photograph, skip to the paper, and check `__record()`: ten people, ten different chairs, and a photo.

**What makes it a real test:**
- **Press every button twice,** 40 milliseconds apart. Real people double-click, and that's how the tablet was once lost for a whole minute.
- **Seat half the guests with the mouse and half with the keyboard.**
- **Listen for errors** on the page and in the console, and fail if there's one.
- **Drag the view** until the chair is on screen before clicking it, as a player would.
- Play once more with reduced motion on.

Allow several minutes. There's no saved copy of this script in the project yet; making it a command is in the [roadmap](roadmap.md#stage-1-games).

### Gavel plays itself

```bash
npm run play -- voss guilty
```

It clicks what a player would, from Start the Day to "Court is adjourned", and leaves a picture every four seconds of film in `play-shots/`. Name a step to start there (`npm run play -- pym innocent night`). The other options are at the top of `scripts/play.mjs`. A whole game takes about 15 minutes on a slow computer, because the reading clock is the real one. It fails if anything goes wrong on the page or in the console.

**What it can't tell you:** whether a picture is any good. Look at them.

## Judging a change to how something looks

1. **Compare old and new side by side,** same person, same camera, same light. Memory flatters whatever is newest.
2. **Judge it at the distance the player sees it from.** At the desk a head is about 145 pixels tall in a picture 900 tall. A close-up shows faults nobody will ever see, and hides the ones they will.
3. **Look from more than one side:** straight on, turned, talking, smiling, eyes shut. Several bad faults only showed when a head turned.
4. **Look at strangers, not only tonight's guests.** A change that suits ten people can break the eleventh.
5. **The owner chooses** when it's a matter of taste. Send the comparison before making it the standard.

**To run the old version beside the new one:**

```bash
git worktree add ../old-look origin/main
```

```bash
ln -s "$PWD/node_modules" ../old-look/node_modules && (cd ../old-look && npx vite --port 5198)
```

Remove it afterwards with `git worktree remove --force ../old-look`.

## Checking the sound without ears

`npm run loud` renders every sound in Gavel and Flyby, their places and the weather around them, and prints how loud each is. `npm run loud -- gavel rain` does only some, and `-- lake` is all of Flyby. It fails if anything clips, or if anything in Gavel rivals the gavel.

| Kind | About how loud a blow is, in LUFS |
|---|---|
| The gavel | −13, and nothing else within 2 of it |
| Barging in, a cell gate, great doors, thunder overhead | −15 to −19 |
| Speech blips | −26: 14 above the courtroom, and just above a downpour on the roof |
| Doors, pages, chairs, footsteps, a camera | −23 to −39 |
| A room doing nothing | −30 (the hall) to −53 (a cell) |
| Flyby: the swarm overhead | −21 |
| Flyby: the car, its doors and boot | −24 to −26 |
| Flyby: a banner going by | −31 |
| Flyby: the lake with nothing happening | −34 (midnight), −35 (winter), −38 (a summer morning) |

10 higher sounds about twice as loud. **It can't tell you whether a sound is any good.** The next game needs its own list at the top of `scripts/loud.mjs`.

## Traps

- **Don't edit `src/` while a script is playing.** The page reloads and the run is lost. Editing `docs/` is fine.
- **One Crawford run at a time,** and at most two browsers at once on a four-core computer. More than that and everything times out.
- **Check that the picture is new.** A script that fails can leave yesterday's picture behind, and it looks like a pass.
- **The weather is the day's own.** A foggy date has no skyline, and that isn't a fault. Add `&weather=clear` to be sure.
- **A tilted head makes a level mouth look like a smirk.** Before changing a face, check that it isn't the pose.

## Flyby plays itself

```bash
npm run play:flyby -- shots                      # from the title to Save
npm run play:flyby -- shots "n=10&weather=snow"  # from the eleventh banner, in snow
```

It clicks and types what a player would, and leaves pictures of the films and the banners. The film runs in even steps, but a banner is up for fifteen real seconds, so it flies at its real speed and the clock waits while a picture is taken. `SKIP=2` skips every film after two seconds, `CALM=1` asks for reduced motion, and the rest is at the top of `scripts/play-flyby.mjs`.

**Don't edit anything under `src/` while it plays.** The page reloads in the middle, and the pictures go blank.

## Looking in Firefox

Chromium isn't enough: Firefox draws pages with a different engine, and Gavel's folder was unreadable there while every check passed.

1. **Get it.** On a computer without one, the `conda-forge` packages `firefox` and `geckodriver` work, driven by `selenium`. Keep them outside the project.
2. **Give it a screen and the graphics-card path.** Run it inside `Xvfb`, not headless, with Mesa's software drivers (`LIBGL_ALWAYS_SOFTWARE=1`) and these preferences on: `webgl.force-enabled`, `gfx.webrender.all`, `layers.acceleration.force-enabled`, `gfx.x11-egl.force-enabled`. With `gfx.webrender.software` on instead, the fault we were looking for disappears.
3. **Photograph the screen,** for example with Pillow's `ImageGrab.grab(xdisplay=':77')`. Selenium's `save_screenshot` draws the page again and hides faults.
