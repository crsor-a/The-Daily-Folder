# Aardvark

> Name eight things. Each one has to sort below the last.

| | |
|---|---|
| Class | Puzzle |
| File | `Aardvark.aard` |
| Inspired by | Krillion, the daily trivia game that took off in 2026 |
| Length | 8 prompts, up to 30 seconds each = 4 minutes at most |
| Changes daily | Eight prompts and the answers they accept |
| Size of the job | Medium |
| Best thing about it | You know a hundred answers and can't use the first one you think of |
| Biggest risk | Refusing a fair answer. The accepted lists have to be generous |

## Why this is popular

**Krillion** launched in July 2026. You get seven prompts and 25 seconds for each, and the rarer your answer, the more it scores. [Euronews](https://www.euronews.com/2026/12/05/krillion-whos-playing-the-online-trivia-game-thats-blowing-up-the-internet) and [Fortune](https://fortune.com/2026/12/06/krillion-wordle-daily-brain-games/) covered it on 5 and 6 December 2026, and six million daily players were reported. It spread through group chats and streamers. Copies followed: [Her Campus](https://www.hercampus.com/culture/games-like-krillion/) lists seven games like it. (All snippet only.)

It works because the prompts are easy. Anyone can name a fruit. The fun is having a reason not to say the obvious one, then hearing what your friends said.

## The fresh take

**We keep** easy open prompts, a short clock and typing your own answer.

**We change** the reason to avoid the obvious answer. It isn't rarity. It's the alphabet.

Your answers are rows in a file list sorted by name, and each new row must land at the bottom. Start with "Milk" and you've burned half the alphabet on one prompt. So you want to **creep**: Apple, Bat, Blue, Cup.

**New to play:**
- Every answer spends something you need later. In Krillion the prompts don't affect each other. Here they all do.
- Some prompts are narrow gates. No day of the week begins before F or after W. Arrive with "Yogurt" and you're stuck.
- You see the next prompt while answering this one, but not the ones after it.

No game with this rule turned up in the searches. Pen-and-paper category games fix the letter for you. Here you choose how much of the alphabet to spend.

**What friends argue about:** "Why would you open with *milk*?"

## How it survives without a verdict

- The list shows what you typed, in order. That's a fact.
- An answer that would sort higher doesn't go in: "“Basket” sorts above “Cactus”. It can't go here." The file list is refusing it, not a judge. The player can try another.
- **Whether an answer fits its prompt is never mentioned.** "Bicycle" for a fruit goes in exactly like "Banana".
- A skipped prompt leaves an empty row. The player knows about that, but not whether the filled rows count.

After submitting, they learn which answers counted, and see one full run of eight.

## How it plays

**Start page.** A thick closed dictionary, seen from the side, with 26 notches cut into its edge. A thumb-shaped shadow runs down them, making a soft riffle, and the book falls open at A. "Name eight things. Each one has to sort below the last. 30 seconds each." Button: **Open at A**, or **Resume · 4 of 8**.

**A prompt.** The current prompt is large at the top: "Something in a fridge". Under it, smaller: "Next: An animal". Then a text field, already active. Below is the list so far. Down the right edge run the 26 notches, dark as far as the last answer.

- Type and press Enter, or click **Add**. The word drops into the list and the notches darken down to its letter.
- As the player types, a faint line shows where the word would land in the list.
- **Skip** leaves the row empty and spends no letters.
- An added answer is final. There's no undo, because the next prompt has already been seen.

Capital letters, spaces and punctuation don't matter, and "a", "an" and "the" at the front are ignored. The same word can't be used twice.

**The clock.** A thin line shrinks under the field. If it runs out, the row stays empty and the next prompt waits behind a **Ready** button.

**Between prompts.** About a second: the word settles, "Next" becomes the big one, and the clock starts.

**Finish page.** The eight rows as a dictionary page, first and last words printed at the top like page headings: "Apple – Jupiter". "That's your page. Save this Aardvark file to finish." Button: **Save**.

**Leaving.** The current prompt's clock keeps going and can run out once. After that the game waits at **Ready**.

## Look, motion and sound

- **Signature moment:** the notches going dark in one long riffle when you jump from C to S. You feel what you just spent.
- **Signature element:** the thumb notches.
- **Palette:** thin cream paper, oxblood leather, black ink and a thread of gold on the notches.
- **Type:** a bookish serif with strong bold weights, set like dictionary entries, with a plain sans for buttons and the clock.
- **Sounds:** a thumb over page edges, longer for bigger jumps; a small paper tap for a row; a dull thud for a refused word; a heavy book closing for Save.
- **Icon:** a fat oxblood dictionary with three notches in its side. Leathery on Fruit X; flat with dark outlines on GlassPanes.
- **Reduced motion:** notches change at once.

## What changes each day

**A day is eight prompts,** each with a generous list of accepted answers.

**How someone writes one.** Take five or six wide prompts (an animal, something in a kitchen) and two or three narrow ones (a day, a planet). Put one gate in the middle and one near the end. Then write one full run by hand to prove eight is possible, and one natural-feeling run that gets stuck. Accepted lists include plurals and common spellings. Prompts come back in new orders, since the order is what makes them new.

**Example day**

| | Prompt | A run that fills all eight | A run that gets stuck |
|---|---|---|---|
| 1 | Something in a fridge | Apple | Milk |
| 2 | An animal | Bat | Ostrich |
| 3 | A color of the rainbow | Blue | Red |
| 4 | Something with a handle | Cup | Spoon |
| 5 | A musical instrument | Drum | Trumpet |
| 6 | A day of the week | Friday | Tuesday |
| 7 | Something you can lose | Glasses | Wallet |
| 8 | A planet | Jupiter | *no planet sorts below Wallet* |

## Development plan

Follow [making-a-game.md](../../making-a-game.md) and [building-games.md](../../building-games.md) for the standard steps.

1. **Play it aloud.** Read the example prompts to three people with a timer. It works if someone groans near the end.
2. **The bare game:** prompt, field, list, refusal, clock.
3. **Playtest the clock.** If people leave rows empty because of time and not letters, lengthen it.
4. **Write ten days** and collect every answer testers give. Those become the accepted lists. This is the largest part of the work.
5. **The book, the notches and the riffle.**
6. **Start and finish pages.**
7. **Leaving, saving, old files, small screens, sounds, icons, Help.**

**Finished looks like:** nobody needs the rule twice, most people fill six or seven rows, and testers rarely have a fair answer turned down.

## Holes, and how they're closed

- **Fair answers marked wrong.** Lists are built from real testers and lean generous. A prompt that's hard to judge ("something fun") isn't used.
- **Looking up lists.** The clock is short, and only one prompt ahead is visible.
- **Typing nonsense to creep along.** It goes in and doesn't count.
- **Slow typists.** Most answers are one everyday word.
- **Feeling like a Krillion copy.** No rarity, no depth, no sea, and no points on screen.

## Decided for the owner

- Eight prompts at 30 seconds.
- Added answers are final.
- One prompt of look-ahead.
- No bonus for finishing on an early letter. Filling the page is the goal.

## Sources

All seen as search snippets only; the pages could not be opened.
- [Krillion: who's playing…, Euronews](https://www.euronews.com/2026/12/05/krillion-whos-playing-the-online-trivia-game-thats-blowing-up-the-internet), 5 Dec 2026
- [Krillion, Wordle and daily brain games, Fortune](https://fortune.com/2026/12/06/krillion-wordle-daily-brain-games/), 6 Dec 2026
- [7 Games Like Krillion, Her Campus](https://www.hercampus.com/culture/games-like-krillion/), date not shown
