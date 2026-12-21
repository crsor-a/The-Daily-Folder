# Whittle

> Delete one character at a time. Every word left has to be a real word. Make the file as small as you can.

| | |
|---|---|
| Class | Puzzle |
| File | `Whittle.whtl` |
| Inspired by | The Word Ladder Challenge on TikTok and Instagram |
| Length | 3 lines, about 1 minute, 1½ minutes and 2 minutes = 4–5 minutes |
| Changes daily | Three short, silly sentences |
| Size of the job | Small |
| Best thing about it | The moment you delete a space, two dead words fuse, and half the sentence melts away |
| Biggest risk | Players who never think of deleting a space miss the best of it |

## Why this is popular

The **Word Ladder Challenge** is spreading right now. Two people stand at a whiteboard with a start word and a target word, and take turns changing one letter so that each step is a real word. The trend tracker [Virlo](https://virlo.ai/trends/word-ladder-challenge) listed it as peaking on 17 December 2026, with one Instagram video at 969K views and a TikTok at 213K. (Snippet only. One tracker is the only direct source found, so call the evidence fair.)

It spreads because everyone watching plays along and shouts a word the players missed. The small satisfaction is a word turning into another word.

Word games in general are crowded: a [PC Gamer writer spent 2025](https://www.pcgamer.com/games/roguelike/i-spent-2025-digging-through-all-the-word-game-roguelikes-flooding-steam-to-see-if-any-could-capture-balatros-magic-here-are-the-highly-scientific-results) on the word roguelikes "flooding" Steam. The closest existing daily is [Pair Down](https://www.producthunt.com/products/pair-down-word-game), launched 18 November 2025, where you make new words by removing letters from old ones. (Snippets only.)

## The fresh take

**We keep** one tiny change at a time, always landing on a real word.

**We change** almost everything else:
- **A whole sentence, not a word.** Every word is a separate problem until it isn't.
- **The space is a character too.** Delete it and the two words beside it join, if that makes a word. This is the heart of the game. "he" is stuck: nothing can be removed. But "he at" becomes "heat", then "eat", "at", "a", and then nothing at all.
- **There is no target.** The goal is a number: the size of the file, in bytes. One character is one byte, exactly like a real text file.

Word ladders and Pair Down lead you to a known answer. Here there is only a sentence and how far you dare take it.

**What friends argue about:** "How did you get under ten?" The answer is always a path worth reading aloud: *heat her, heather, heater, hater, hate, ate, at, a, gone.*

## How it survives without a verdict

- After each deletion the player sees the shorter sentence and the new size. Both are facts about the file.
- A deletion that would leave a non-word doesn't happen. The letter wobbles and stays: "“hter” isn’t a word." That's a rule of the world, like a chess piece that can't move there. It says nothing about the plan.
- The game never says a line can go smaller, and never says it can't.
- No line is ever offered that can be emptied completely, because an empty file would tell the player they'd done perfectly.

After submitting, they learn the smallest size each line can reach and see the path unfold.

## How it plays

**Start page.** The word WHITTLE stands in carved pale wood. Below it lies a tiny line, "he at". A thin blade presses out the space and the words close into "heat". Then it takes letters one by one, *eat, at, a*, until only a few curls of wood are left on the page. The whole trick has been shown in three seconds. Then: "Delete one character at a time. Every word must stay a word. Spaces count too." Button: **Start**, or **Resume · Line 2 of 3**.

**A line.** One sentence in large typewriter letters on a calm page, all lowercase with no punctuation. Above it, as a file window would show: "Size: 39 bytes".
- **Mouse or trackpad:** hover a character and it lifts slightly. Click to delete it. Spaces show a faint notch on hover so they can be clicked as well.
- **Keyboard:** arrow keys move the cursor, Backspace or Delete removes a character, just like a text editor.
- A legal deletion makes the character curl off as a shaving and the line closes up. The size ticks down.
- "a" and "i" are words. Deleting one removes it, along with its spare space.
- **Undo** steps back as far as the player likes. **Start Over** restores the line. **Done** locks it in.

No clock, and no list of remaining words.

**Between lines.** The finished scrap slides to the side with its size, the shavings from that line drop into a pile at the bottom, and a longer sentence arrives.

**Finish page.** The three original sentences, each with what's left of it beneath, and one honest pile of shavings that's as big as everything removed. Clicking a line replays the path. "That's all three lines. Save this Whittle file to finish."

**Leaving.** It waits, with full undo.

## Look, motion and sound

- **Signature moment:** two stuck words join and the pair collapses to nothing in a few quick cuts.
- **Signature element:** the shavings. Each deleted letter becomes a thin curl of wood, and they stay.
- **Palette:** birch cream page, warm graphite letters, honey-coloured shavings, one small knife-steel blue for the cursor.
- **Type:** a sturdy, slightly carved-looking serif for the name, and a well-drawn typewriter face for the line, so each character clearly takes one place.
- **Sounds:** a short crisp slice for a letter, a softer push for a space, two notes falling into one when words join, a dull knock when a cut is refused, a brush of shavings between lines, and a wooden box closing for Save.
- **Icon:** a pencil-thick stick of pale wood with one curl coming off it. The curl is the shape that reads small. Glossy grain on Fruit X; flat and outlined on GlassPanes.
- **Reduced motion:** letters fade; the pile simply grows.

## What changes each day

**A day is three sentences:** about 20, 26 and 38 characters long. They should be odd enough to smile at, and made of ordinary words.

**How someone writes one.** Start from words that shrink well (*paints, bread, stole, train, plate, stage*) and place words that get stuck (*the, me, her*) beside words that can rescue them. Then find the smallest size that line can reach and use it as the answer. A line is good when working word by word leaves a decent result and joining words leaves a much better one. A line that can shrink to nothing is thrown out. The dictionary is everyday English, with slurs removed.

**Example day**

1. **the pirate stole it** (19 bytes). *Smallest: 2 bytes, "so".*
   "pirate" goes irate, rate, ate, at. "the" goes he. Join them: heat, eat, at, a, gone. "stole" goes sole, sol, so. "it" goes i, gone.
   Without joining anything, you finish on "he so", 5 bytes.
2. **the band sent me the bread** (26 bytes). *Smallest: 3 bytes, "set".*
   "band" becomes and, then ad. "he ad" joins to head, had, ad, a, gone. "bread" becomes bead, bad, ad, and rescues the second "he" the same way. This time stop at ad: "me ad" makes mead, mad, ad, a, gone. "sent" goes to set.
   Without joining: "he set me he", 12 bytes.
3. **the priest paints her crown in the bath** (39 bytes). *Smallest: 2 bytes, "ow".*
   "priest" goes pries, pies, pie, pi, i, gone. "paints" goes pants, ants, ant, at. Then "he at her" becomes heat her, **heather**, heater, hater, hate, ate, at, a, gone. "crown" goes crow, row, ow. "in" goes i, gone. "the bath" becomes he bat, he at, heat, eat, at, a, gone.
   Without joining: "he he ow he", 11 bytes.

## Development plan

Follow [making-a-game.md](../../making-a-game.md) and [building-games.md](../../building-games.md) for the standard steps.

1. **One line that behaves:** click or Backspace to delete, refuse non-words, join words when a space goes, show the size, undo.
2. **Playtest it bare,** with the example's third line. Watch for the moment someone first deletes a space. If nobody finds it alone within the first two lines, slow down the demonstration on the start page.
3. **Choose the dictionary** and read through what it allows. Refusing a word people know is the quickest way to lose them.
4. **Write ten days** and find each line's smallest size before doing any art.
5. **The page, the lettering and the shavings.**
6. **Start page, finish page, replay.**
7. **Leaving, saving, old files, small screens, sounds, icons, Help.**

**Finished looks like:** the first line teaches the game without a word of help, deleting feels like cutting rather than typing, and people read their path out loud to each other.

## Holes, and how they're closed

- **"That IS a word!"** The dictionary leans generous, and a day's writer plays each line and reads the refused words.
- **Obscure words doing the work.** The best path for a day must use words most adults know. If it needs a strange one, rewrite the line.
- **Rude words appearing on the way.** Slurs are never accepted. Mild ones never sit on the best path.
- **Trying everything.** Undo is free, but there are thousands of paths and no signal of which is good.
- **Reaching nothing.** Lines that can vanish are never used.

## Decided for the owner

- Three lines, getting longer.
- The size is always visible.
- Spaces can be deleted, and this is hinted at on the start page, not hidden.
- No clock, unlimited undo until Done.
- Its own window with a text-editor feel, not the real text editor, because the one-cut-at-a-time rule has to hold.

## Sources

All seen as search snippets only; the pages could not be opened.
- [The Word Ladder Challenge, Virlo](https://virlo.ai/trends/word-ladder-challenge), figures as of 17 Dec 2026
- [Pair Down, Product Hunt](https://www.producthunt.com/products/pair-down-word-game), launched 18 Nov 2025
- [I spent 2025 digging through all the word game roguelikes…, PC Gamer](https://www.pcgamer.com/games/roguelike/i-spent-2025-digging-through-all-the-word-game-roguelikes-flooding-steam-to-see-if-any-could-capture-balatros-magic-here-are-the-highly-scientific-results), 2025
