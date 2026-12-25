# Flyby: handing over the trivia

Everything under "4. Trivia" in `flyby-agreement.md` is built. Nothing is half done. The branch is `flyby/trivia`, not pushed.

## What's there and how to call it

| You want | Import | From |
|---|---|---|
| Types, `KINDS` (names and questions), `TEAR`, `order(day, d)` | `src/games/flyby/data.ts` | Light |
| `validateFlyby(x): string[]` | `check.ts` | Light: loads no pictures |
| `matches(b, typed)`, `accepted(b)` | `answers.ts` | Has the 24 KB word list |
| `scoreFlyby(d, day, given): { each, total }`, `worth(ms)` | `score.ts` | `each` is in `order()`'s order |
| `drawPlace(p): { shape, draw(c, w, h) }` | `places/draw.ts` | **Import it lazily**: 148 KB of pictures |
| `placeInfo(code)`, `PLACES` | `places/list.ts` | Light |

`data.ts` doesn't pass the others on, because they import from it and would go round in a circle.

- **A flag** covers the whole width and height it's given (Nepal's leaves the cloth showing).
- **An outline** is painted in whatever `c.fillStyle` already is, on nothing, touching all four sides. Whoever draws the banner sets the ink and leaves a margin.
- `given[i]` answers the banner at `order(day, d)[i]`. Use the same `day` for both.
- Fourteen days are in `banners/`, the text format and commands in `docs/writing-a-flyby.md`, and `npm run flyby` lists the commands.

## For whoever joins the parts

1. Register the game and call `validateFlyby` where the other games' day data is checked.
2. Put a day in: `npm run flyby -- put slipper default`. If Crawford and Gavel are in that day too, it says so and leaves them alone.
3. `package.json` has one new line, `"flyby"`. That file isn't the trivia's, so check it survives the merge.
4. Add `docs/writing-a-flyby.md` and `npm run flyby` to `CLAUDE.md`. Record the decisions below in `docs/decisions.md`. Neither was touched here.
5. Draw a flag and an outline on the real cloth, and check they read at the distance the plane flies.

## Decisions

- An answer's capital letter means it's a name. Names are guarded against other names, small words against other everyday words, and countries against every country.
- 144 countries can be used: 138 flags, 56 outlines. Near twins, sacred words and argued borders are left out, each with its reason in `list.ts`.
- "England" is wrong for the United Kingdom.
- A country is used once, whichever way it's shown.
- Each banner's points are kept to one decimal, and only the total is rounded.

## Not checked

- **Nobody else has answered the days cold.** The one who wrote them did, from the banners alone, and rewrote four. That isn't the same thing. Have somebody run `npm run flyby -- cold <name>` before launch.
- The sayings and facts are from memory. Look them up, starting with the hard ones.
- The levels are a judgement. Nobody has timed anyone.
- `npm run build` and `npm run visual` weren't run: nothing in the app uses these files yet.

Banners to argue about: `horse` hard, Who paid (the Greeks; people will type "Trojans", which is wrong, or "Trojan horse", which isn't taken); `watson` hard, Who paid (Bell; people will type Sherlock Holmes, on purpose).

## Traps

- `npx tsc -b` changes `tsconfig.tsbuildinfo`. Don't commit it.
- `tools/flyby/banners/*.ts` are only typechecked because the test imports them.
- `make-places.py` takes about ten minutes for everything; give it country codes. Flags use clip paths and percentages, and Natural Earth has islands with too few points: both are handled, and commented where they are.

## Where the downloaded data came from

| What | Package | Licence |
|---|---|---|
| Flags | `svg-country-flags` 1.2.10, Hampus Nilsson, from Wikimedia Commons | Public domain |
| Outlines | Natural Earth 1:10m, through `world-atlas` 2.0.2, Mike Bostock | Public domain; the package is ISC |
| Everyday words | SCOWL, Kevin Atkinson, through `wordlist-english` (already in the project) | Free to use, with its notice |

Only what was made from them is in the project, never the originals.
