# Elbow Room

> Your disk is in pieces and has one empty space. Put every colour back together in as few moves as you can.

| | |
|---|---|
| Class | Puzzle |
| File | `Elbow Room.elbo` |
| Inspired by | The 2026 wave of disk-defragmenter toys, and the colour-sort games that fill the app charts |
| Length | 3 disks, about 1 minute, 1½ minutes and 2 minutes = 4–5 minutes |
| Changes daily | The three scrambled disks, made from the date |
| Size of the job | Small |
| Best thing about it | One click is one move, anyone can finish it, and the good answer is far better than the obvious one |
| Biggest risk | It looks simple. The third disk has to prove it isn't |

## Why this is popular

Two things people already enjoy meet here.

**Watching a disk get tidied.** In August 2026 a browser recreation of an old defragmenter did the rounds: [Boing Boing](https://boingboing.net/2026/08/31/defrag-your-computer-like-its-1998.html) covered it on 31 August 2026, [Hackaday](https://hackaday.com/2026/09/01/a-defrag-simulator-in-your-browser/) on 1 September 2026, and [PC Gamer](https://www.pcgamer.com/hardware/if-you-miss-defragmenting-your-c-drive-theres-a-website-that-lets-you-recreate-the-experience-complete-with-hard-drive-chunking-sounds) praised its hard-drive "chunking" sounds. Several paid defrag games are listed on Steam, including [Idle Defragmenter 95](https://store.steampowered.com/app/4181930/Idle_Defragmenter_95). None of them is really a puzzle. You mostly watch. (All snippet only.)

**Sorting colours.** Sort puzzles are growing fast on phones. A [summary of AppMagic's first-half 2026 figures](https://gamedevreports.substack.com/p/appmagic-mobile-casual-games-in-h1) says sort-puzzle revenue grew 229% year over year and downloads grew 56%. (Snippet only.)

People share these because mess turning into order is satisfying to watch. What neither gives you is a reason to compare notes. That is the gap.

## The fresh take

**We keep** the look of a disk full of coloured blocks, and the pleasure of order.

**We change** what you are deciding. In a colour-sort game the containers are given. Here nobody tells you where each colour belongs. The colours may end up in **any order**, so the real question comes before the first move: where should each colour live? Pick well and most blocks are already home. Pick by habit and you move far more than you need to.

**New to play:**
- There is exactly one empty space. Any block can jump into it, from anywhere, and leaves a new empty space behind. So every move also chooses what your next move can do.
- Finishing is certain. Finishing *well* is the game.

**What friends argue about:** the number. "You did the third one in *nine*?" Then the order: "Why would you put gold last?"

This also answers the waiting idea **Disk Full**. It keeps the disk in trouble and drops the arithmetic, the note full of rules and the file-reading.

## How it survives without a verdict

- After each move the player sees the block land and the move count go up by one. Both are facts.
- When every colour is together the disk settles and Continue appears. That says *finished*, not *finished well*.
- The game never shows a target, a par, a star or "best possible". It never hints that fewer moves exist.
- Every finish gets the same settling animation and the same sound, whether it took 4 moves or 14.

After submitting, the player learns the fewest moves each disk needed and sees that solution play.

## How it plays

**Start page.** A long strip of coloured glass blocks lies perfectly ordered. It shivers, the blocks hop out of place one after another, and one falls away, leaving a softly glowing empty space. The name appears above it. Below: "Click a block to move it into the empty space. Bring every colour together, in any order. Use as few moves as you can." Button: **Start**, or **Resume · Disk 2 of 3**.

**A disk.** One horizontal strip across the middle of a quiet dark window. The first disk has 11 spaces and three colours, the second 17 spaces and four colours, the third 24 spaces and five colours. One space on each is empty.
- **Mouse or trackpad:** click a block and it slides over the others into the empty space. Dragging does the same and is never needed.
- **Keyboard:** left and right arrows move a highlight, Enter or Space moves that block.
- Hovering a block lights every other block of its colour, so the player can study a disk without touching it.
- Under the strip: "Moves: 6", **Undo** and **Start Over**. Undo takes the move off the count. Start Over returns to the scramble and to zero.

There is no clock. Thinking before touching anything is the best part, so the screen never nags.

**Finishing a disk.** When each colour sits in one unbroken run, the blocks fuse into long bars with a soft click each. The empty space may be at either end or between two colours, but not inside one. **Continue** appears. Undo still works until it's pressed. Continue locks the disk for good.

**Between disks.** The finished bars slide up and become a thin stripe at the top of the window. The next scramble drops in.

**Finish page.** The three finished disks stack like a small flag, each with its move count. Clicking one replays the player's own moves at speed. "All three disks are in order. Save this file to finish." Button: **Save**.

**Leaving.** Everything waits exactly as it was, including the undo history.

## Look, motion and sound

- **Signature moment:** the last block lands and the scattered pieces fuse into solid bars, left to right.
- **Signature element:** the empty space. It is the only thing that glows, breathing slowly.
- **Palette:** near-black slate background, blocks in frosted glass. The five colours are cobalt, leaf green, honey gold, coral red and pale lilac. The empty space glows warm white.
- **Marks:** each colour also carries a small etched shape (dot, bar, ring, cross, wave).
- **Type:** a wide, technical, slightly mechanical face for the name and the counter, with a clean plain sans for everything else.
- **Sounds:** a dry tick on hover, a glassy slide and click for a move, a softer backwards click for Undo, a rising run of small clunks as bars fuse, a low hum that stops when the third disk is done, and a gentle latch for Save.
- **Icon:** a short strip of three coloured blocks with one gap that glows. Glossy glass on Fruit X; chunky outlined blocks on GlassPanes.
- **Reduced motion:** blocks fade from one place to the other, and bars fuse without travelling.

## What changes each day

**A day is three scrambles.** Nobody has to write them. They are made from the date, so everyone gets the same three and the supply never ends. A scramble is only used if it meets the difficulty rule below.

**What makes a good one**
- One colour order is clearly better than the others.
- The obvious order (colours in the order they first appear) costs several extra moves.
- The first disk is short enough to feel easy.

**Example day** (left to right)

1. **11 spaces:** gold, green, green, blue, blue, blue, blue, green, *empty*, gold, gold.
   *Best: 2 moves.* Gold jumps from the far left into the space, then the stray green fills the hole. Final order: green, blue, gold. Players who insist on gold first move far more.
2. **17 spaces:** blue, red, gold, gold, gold, green, green, green, green, *empty*, gold, red, blue, blue, red, blue, blue.
   *Best: 4 moves.* Final order: gold, green, red, blue, with the empty space at the far left. The two big runs never need to move.
3. **24 spaces:** red, lilac, blue, blue, blue, blue, gold, lilac, gold, lilac, red, red, green, blue, green, green, green, blue, green, red, *empty*, gold, gold, gold.
   *Best: 8 moves.* Final order: blue, lilac, red, green, gold, with the empty space at the far left.

## Development plan

Follow [making-a-game.md](../../making-a-game.md) and [building-games.md](../../building-games.md) for the standard steps.

1. **One plain disk that works:** click a block, it moves, the count goes up, the game knows when every colour is together.
2. **Playtest that with plain squares.** Give three people the example's third disk. The game works if their counts differ and they ask each other how. If everyone lands within a move of each other, make the disks longer.
3. **The daily scramble,** with the difficulty rule, and a look through two weeks of days to throw out dull ones.
4. **The look of a disk:** glass, marks, the glowing space, the slide.
5. **The fuse.** Spend time here; it's what people will clip.
6. **Start and finish pages,** including the replay.
7. **Leaving, saving, old files, small screens, keyboard, sounds, icons, Help.**

**Finished looks like:** a new player understands it after one click, all three disks fit without scrolling on the shortest window, and two friends finish with different numbers and an argument.

## Holes, and how they're closed

- **Counting an undone move.** Undo removes it. Planning is the skill, and punishing exploration would only make people use paper.
- **Finishing by accident.** Continue is always a separate press.
- **Colour-blindness.** The etched marks carry everything the colours do.
- **"Is this one done?"** The rule that the empty space can't sit inside a colour is shown on the start page strip.
- **Too easy for strong players.** The third disk grows before the number of disks does.

## Decided for the owner

- Colours can go in any order. That is the whole game.
- No clock.
- Unlimited undo until Continue.
- The move count is visible the whole time.
- It needs no hand-written content.
- It looks modern. The old defragmenter is only a memory, not the style.

## Sources

All seen as search snippets only; the pages could not be opened.
- [Defrag your computer like it's 1998, Boing Boing](https://boingboing.net/2026/08/31/defrag-your-computer-like-its-1998.html), 31 Aug 2026
- [A Defrag Simulator In Your Browser, Hackaday](https://hackaday.com/2026/09/01/a-defrag-simulator-in-your-browser/), 1 Sep 2026
- [If you miss defragmenting your C drive…, PC Gamer](https://www.pcgamer.com/hardware/if-you-miss-defragmenting-your-c-drive-theres-a-website-that-lets-you-recreate-the-experience-complete-with-hard-drive-chunking-sounds), date not shown
- [Idle Defragmenter 95, Steam](https://store.steampowered.com/app/4181930/Idle_Defragmenter_95), not yet released when seen
- [AppMagic: mobile casual games in H1 2026, GameDev Reports](https://gamedevreports.substack.com/p/appmagic-mobile-casual-games-in-h1), 2026
