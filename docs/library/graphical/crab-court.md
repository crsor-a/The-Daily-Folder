# Crab Court

> Two crabs. One ring. Call who touched the rope first.

| | |
|---|---|
| Class | Graphical |
| File | `Crab Court.crab` |
| Inspired by | The referee games that spread on X in autumn 2026: calling balls and strikes, and calling offside |
| Length | 10 bouts, about 12-15 seconds each, 3 minutes in total |
| Changes daily | Ten new bouts |
| Size of the job | Small to medium. Two characters, one beach, a lot of personality |
| Best thing about it | You will be certain. Your friend will be certain of the opposite |
| Biggest risk | Bouts so close that slower screens blur them |

## Why this is popular

On 17 October 2026 a Japanese hobby developer with about 150 followers posted a game where you're the umpire: a pitch comes in, and you call strike or ball. A write-up says the post reached 580,000 views and 3,600 likes in half a day ([Buzzneta, Oct 2026](https://buzzneta-kaisetsu.com/kyushin-judge/); [the post on X](https://x.com/chozo/status/2111255406127513980)).

A second developer saw it and made one about calling offside. The post about that one passed 500,000 views in about a week, and football press wrote about what it teaches people who shout at referees ([Football Zone, autumn 2026](https://www.football-zone.net/archives/681733)). A daily tennis line-calling game exists too ([In or Out](https://in-or-out.expo.app/)).

They spread because everyone thinks they could referee better. Then they try.

## The fresh take

**Keep:** one fast moment, one call, no second opinion.

**Change:** no real sport. It's two crabs shoving each other round a rope ring on a beach, and they always both go out.

**What's new to play**
- **It's about order, not position.** The two crabs often leave on opposite sides. You can only look at one. The skill is where you put your eyes.
- **The sea takes the evidence.** A wave washes the ring clean after every bout. Nothing is left to check.
- **They cheat.** A claw waves over the rope without touching. One spins. Foam rolls across at the worst moment.
- **One second look.** Once a day you can see a bout again. You choose which one deserves it.

**What friends argue about:** bout nine. It's always bout nine.

## How it survives without a verdict

You make the call and everyone is furious. The crab you call out throws up both claws and protests. The gulls scream. Someone throws a chip. It's exactly the same when you're right as when you're wrong, because in this sport everyone always disagrees with the referee.

The game never says who really touched first. Your calls line up as little flags in the sand, showing only what you called.

At submission every bout is replayed slowly, with a freeze at each touch. The gulls go quiet.

## How it plays

**Start page.** Mid-morning on a hot beach, seen from just above. A line of tiny crabs carries a rope and lays it in a circle. Two big ones walk in sideways from either side, one coral with stripes and one blue with spots. "First to touch the rope is out. You're the referee." Button: **BLOW THE WHISTLE**.

**The bout.**
1. The crabs circle, tap claws twice, and lock together in the middle.
2. They shove and spin for a few seconds. You can feel it about to go.
3. They break. Both slide out and both hit the rope. Each touch makes the rope jump.
4. The whistle freezes nothing. They're already gone.

**The call.** Two big paddles rise from the sand: **CORAL OUT** on the left, **BLUE OUT** on the right.
- Click a paddle, or press the left or right arrow. There's no undo. A referee can't take it back.
- You have four seconds. If you say nothing, the paddles sink and the bout is marked "No call".
- **LOOK AGAIN**, or the up arrow, replays the bout once at normal speed. It's a pair of sunglasses on the sand; once used, a gull takes them.

**After the call.** The whistle. Your flag plants. The accused crab protests, the gulls go up, and a wave slides over the ring and takes everything with it. Wet sand, new rope, next pair.

**Rising energy.** The tide comes in through the ten bouts. The ring gets nearer the water, the light gets harder, the gulls get closer. A row of ten shells shows how far you've got. Before the tenth, everything goes still, even the sea.

**Finish page.** Low golden light. Ten flags in a line along the sand, coral or blue. The two crabs share a chip. "All ten bouts called. Save this Crab Court file to finish." Button: **BRING IN THE FLAGS**, which saves the file.

**Leaving and coming back.** If you leave between bouts, it waits. If you leave during a bout, that bout is played again from the start, but it uses up your second look. If that's gone, the bout counts as "No call".

## Look, motion and sound

**Signature moment.** The wave sliding over the ring, smoothing the scuffs, and dragging the rope away.

**Signature element.** The two crabs, sideways, outraged.

**Palette.** Sand `#F7DCAB`, sea `#19B5AE`, coral `#FF5B4C`, crab blue `#2456C9`, foam `#FFFDF5`. Midday bright, hard short shadows.

**Always moving.** Foam at the edge, heat shimmer, drifting gull shadows, a crisp packet, a very slow snail crossing the whole beach during the game.

**Type.** Chango, fat and round like a beach-shop sign, with Figtree for small text. Both are on @fontsource under the Open Font License.

**Sounds.** A whistle. Claw taps. Scrabbling. Two distinct rope twangs. The gulls. The long pull of the wave.

**Icon.** A coral crab with both claws raised. The two raised claws read at 16 pixels.

**Reduced motion.** The bouts still play, because they are the game. The wave becomes a fade and the camera never shakes.

## What changes each day

A day is ten bouts. For each one, someone decides who touches first, by how much, where each crab goes out, how fast each is moving, and which trick is used. "By how much" runs from about a third of a second down to under a tenth. A day starts easy, has a cruel run in the middle, and ends on the closest. Neither crab goes out first more than six times, and never more than three in a row.

**Example day**

| Bout | First to touch | How close | What happens |
|---|---|---|---|
| 1 | Coral | Clear | Out on opposite sides |
| 2 | Blue | Clear | Blue is slow, Coral is quick |
| 3 | Blue | Fair | They spin twice, then go out top and bottom |
| 4 | Coral | Fair | Blue's claw waves over the rope early, without touching |
| 5 | Coral | Clear | Both go out side by side |
| 6 | Blue | Close | Foam slides across just as they break |
| 7 | Coral | Close | Blue waves a claw again |
| 8 | Blue | Close | Same side, both fast, after a spin |
| 9 | Blue | Very close | Straight up and straight down, with foam |
| 10 | Coral | Very close | A long clinch, then opposite sides, no tricks |

Coral is out first five times and Blue five times.

## Development plan

Follow [making-a-game.md](../../making-a-game.md) and [building-games.md](../../building-games.md) for the standard steps. For this game:

1. **Two plain ovals and a circle.** Get the break and the slide right. A touch must be crisp and never in doubt when seen slowly.
2. **Playtest the closeness.** Find the gap everyone gets, the gap nobody gets, and spread ten bouts between them. Do this on an ordinary screen.
3. **The call.** Paddles, keys, four seconds. Check that nobody looks at the paddles during the bout.
4. **The tricks,** one at a time. Drop any that feels like a cheat by the game rather than by a crab.
5. **The crabs' characters and the protest,** then the wave.
6. **The beach, the rising tide, sound,** other states, icons and help.

**Finished looks like:** two people watching the same screen say different answers at the same time.

## Holes, and how they're closed

- **Does a claw count?** No. Only the body touching the rope counts, and the start page shows it in one small picture.
- **Two at once:** never. There's always a true first.
- **Filming the screen:** possible, and not designed around.
- **Slower screens:** the closest bout must still be several drawn frames apart on an ordinary display.
- **Guessing:** half right by luck, so close bouts are worth more than clear ones.
- **Leaving to get another look:** leaving mid-bout costs your one second look.
- **Colour-blindness:** stripes and spots, and the paddles carry both words and patterns.

## Decided for the owner

- An invented sport, so there are no real rules to get wrong.
- The crowd always hates you.
- One second look per day.
- A missed call counts as no call, not a random one.

## Sources

The research environment could not open web pages, so these were read as search summaries (snippet only).

- [Buzzneta on the umpire game, Oct 2026](https://buzzneta-kaisetsu.com/kyushin-judge/) (snippet only): views, likes, follower count
- [The developer's post on X, Oct 2026](https://x.com/chozo/status/2111255406127513980) (snippet only)
- [Football Zone on the offside game, autumn 2026](https://www.football-zone.net/archives/681733) (snippet only)
- [In or Out: Tennis Line Judge, undated](https://in-or-out.expo.app/) (snippet only): shows a real-sport version already exists
