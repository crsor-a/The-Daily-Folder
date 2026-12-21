# Racer

> Three roads, two runs each. The road remembers your first one.

| | |
|---|---|
| Class | 3D |
| File | `Racer.racr` |
| Inspired by | PolyTrack, 部長と峠 (Boss and the Mountain Pass), and time-trial racing |
| Length | 3 roads x 2 runs x about 40 seconds = about 4½ minutes |
| Changes daily | Which three roads, which direction, and the weather on each |
| Size of the job | Large |
| Best thing about it | Your first run changes the road for your second |
| Biggest risk | Handling. If the car isn't a joy on a keyboard within ten seconds, nothing else matters |

## Why this is popular
**PolyTrack** is a small free racing game that runs in a browser. You drive one car down a short track, over and over, for a better time. It spread through schools because it needs no install. Its [CrazyGames page](https://www.crazygames.com/game/polytrack) shows 502,000 likes and its [Poki page](https://poki.com/en/g/polytrack) a 4.4 rating from about 330,000 votes (both seen December 2026, snippet only). Its maker added experimental multiplayer in March 2026.

**部長と峠** is a free Japanese browser game where you ride an office chair down a mountain pass with your boss tied behind on a rope. People post their finish to X in one line. [One post](https://x.com/yusekun_ek9/status/2112407363223532012) reports 45.16 seconds, 8th in the country (autumn 2026, snippet only). The fourth version was still getting attention in [December 2026](https://playshelfgames.com/en/month/2026-12/), and [its maker](https://x.com/oichi_konnyaku) has since posted a fifth (snippets only).

New browser racers keep coming. [Browser GP](https://browsergp.org/), a free 3D racer with a daily track, moved to its own address on 10 December 2026 (unofficial site, snippet only).

People share one number, and a story about the corner that ruined it.

## The fresh take
**What we keep:** short roads, one clock, arrow keys, and "I can do better than that."

**What's new to play: the road remembers.** You drive each road twice. Wherever your wheels go on the first run, the road changes. In rain, you leave a drying line. In snow, you pack down a pair of tracks. On dry tarmac, you lay down a little rubber. On the second run those places grip better, and the rest of the road is as it was.

So the first run is an investment. Drive it wildly and your second run inherits a wild line. Drive it neatly and you've built yourself a fast road, though your first time will be slower. Your ghost from run one drives beside you in run two, using the same tracks. The faster of your two times is the one that counts.

The weather changes the bet every day. On dry roads the line helps a little. In rain and snow it's everything.

**What friends will argue about:** "You wasted your first run" against "I was laying a line."

## How it survives without a verdict
You see a clock, because a clock is a fact. You see your own ghost, because you made it. That's all. There are no target times, medals, stars, records or rankings, and nothing says whether 41.2 seconds is good. The finish line looks and sounds the same whether you beat your ghost or not.

Being ahead of your own ghost tells you about you, not about anyone else. How your times compare with the day is only known after submission.

## How it plays
**Home.** The car idles on the forecourt of a small mountain filling station, in today's weather, wipers going if they need to. **Start** and **Customize**. Today's roads are on a hand-painted sign: "Harbour Road, rain. The Terraces, rain. The Summit, snow."

**Customize.** The car turns in a workshop with the door open. Ten original bodies, paint, wheels, and one thing hanging from the mirror. They all drive exactly the same.

**Driving.**
- **Up or W** goes, **Down or S** brakes, **Left/Right or A/D** steer. Both sets always work.
- Steering leans in and eases out. Tapping makes small corrections, and holding turns as hard as the road allows. The car never snaps sideways because a key is either on or off.
- If you ask for too much, it washes wide with a rising tyre howl and slows down. It doesn't spin. Going wide is punishment enough.
- The edge of the road is grass or snow, then a stone wall. Touching the wall costs time but never ends the run.
- **Mouse or trackpad only,** chosen on the home page: the car drives itself forward and steers toward your pointer. Click to brake, click again to release.

**On screen:** the clock, today's road name, and nothing else. Speed is in the sound and the blur.

**Each road.** The lights go out one by one, and you're off. After the first run the camera rises and looks back along the road, so you can see the line you left shining in the wet. "Second run. Same road, your line." Then the lights again, with your ghost waiting.

**Between roads.** A few seconds from the mountain, showing where the next road is and what the weather is doing up there.

**Leaving.** Closing or minimizing pauses. Coming back counts 3-2-1 with the car exactly where it was, at the same speed. A run can't be restarted.

**Finished.** The car parks at the summit and the engine ticks as it cools. Six times are listed, two for each road. "You are finished racing. Save the game and exit." The button is **Save Racer**.

## Look, motion and sound
- **Signature moment:** the look back at your own line, bright in the wet road or cut into the snow.
- **Signature element:** that line.
- **Place:** one mountain by the sea. The harbour is at the bottom, vine terraces are in the middle and a bare pass is at the top. Weather can differ by height, so rain below can be snow above.
- **Palette:** wet slate `#2E363B`, headlamp cream `#F6E7C1`, sea green `#3F6F6A`, stone wall `#9A9388`, tail-light red `#D8321F`.
- **Type:** wide, confident lettering like old rally plates, with clear even-width figures for the clock.
- **Sounds:** an engine with real character, tyres that change on wet, dry and snow, wipers, wind at speed, gravel at the edge, the clunk of a cooling exhaust.
- **Icon:** a small rounded car from the front, headlamps on. At 16 pixels it's two bright lamps and a grille.
- **Reduced motion:** a steady camera with no shake, and a still picture in place of the look back.

## What changes each day
A day picks three roads from a set of twelve stretches of the same mountain, one low, one middle and one high. Each can be driven up or down. The date sets the weather. Twelve stretches in two directions, with changing weather, last a long time, and adding a stretch adds months.

Drive each new combination once in both directions before it's used. Each run should take around 40 seconds, and no corner should come as a blind surprise.

**Example day: a Tuesday in November.**
- **Harbour Road, uphill, rain.** Fast bends past fishing sheds, then a tight right at the chapel. The drying line matters most at the chapel.
- **The Terraces, downhill, light rain.** Hairpins between vine walls. A neat first run here pays back more than on any other road today.
- **The Summit, uphill, fresh snow.** Three long bends and one sharp one by the old ski hut. The first run is slow for everyone. The second runs in your own tracks.

Today's good plan is patience: steady first runs, everything on the second.

## Development plan
Follow [making-a-game.md](../../making-a-game.md) and [building-games.md](../../building-games.md) for the standard steps, and the 3D build order in [game-classes.md](../../game-classes.md).

1. **The car, alone,** on a plain grey road with some bends. Nothing else until it's fun.
2. **Playtest:** a stranger drives a clean lap on arrow keys within two tries and asks for another go.
3. **The memory.** Two runs, the ghost, and a line you can see and feel, still in grey. Playtest: do people change how they drive the first run once they understand it?
4. **One finished road** in rain, from light to stone walls. This sets the standard.
5. **Pausing, saving and the full three-road game.**
6. **The other stretches, then snow and the rest of the weather.**
7. **Workshop, home, finish and sound.**

Build this after Archery, so weather, pausing and customization already exist.

**Finished means:** players talk about their line, not just their time.

## Holes, and how they're closed
- **Leaving to retry.** A run continues exactly where it stopped, and never restarts.
- **Crawling the first run to paint a perfect line.** That's allowed. It's the bet, and it uses up one of your two times.
- **A ruined second run.** The better time counts, so one bad corner isn't the end of the road.
- **Slow computers.** The scenery gets simpler. The line, the road edge and the next corner always stay clear.
- **Night or fog hiding corners.** Weather never hides the next bend. Low roadside posts carry reflectors.

## Decided for the owner
- "Best times" means the better of two runs per road.
- Point-to-point roads on one mountain, not laps.
- No spins and no crashes that end a run.
- No rivals on the road, only your ghost.

## Sources
All were read as search results only; the pages could not be opened.
- [PolyTrack on CrazyGames](https://www.crazygames.com/game/polytrack) and [Poki](https://poki.com/en/g/polytrack), seen December 2026
- [A 部長と峠 result posted on X](https://x.com/yusekun_ek9/status/2112407363223532012), autumn 2026
- [Browser games that went viral on X in December 2026](https://playshelfgames.com/en/month/2026-12/), December 2026
- [How to play 部長と峠4](https://flamelitt.com/articles/bucho-to-touge-4-office-chair-browser-game-how-to-play-ranking/), late 2026
- [Browser GP](https://browsergp.org/), December 2026
