# How the Graphical games got here

The story of three games and three engines, 22 to 25 December 2026. **Read it to know why things are the way they are, and what has already been tried.** It holds no rules: those live in the pages it links to.

| Where it ended | |
|---|---|
| **Three games** | [Crawford](crawford-plan.md): the restaurant, ten guests, one group photo. [Gavel](gavel-plan.md): a judge, one case, two days. [Flyby](flyby-plan.md): a lake, fifteen banners, one fish |
| **A look** | [The Graphical look](graphical-style.md): very small blocks, realistic light |
| **Three engines** | [Environment](environment-engine.md) (outside), [Fine Voxel](fine-voxel-engine.md) (everything built), [Character](character-engine.md) (everyone in it) |

The Environment Engine existed before this began. Everything else here was made for it.

## The story

**1. The idea.** The owner described Crawford in full: the reception desk of a very exclusive steak restaurant, ten guests, ten chairs. It was planned before any code. Two of their answers shaped everything after: **it's always night there,** and it should be lively and modular.

**2. Realistic people, scrapped.** The first attempt went for lifelike guests. *"oh my GOD those are scary."* They all had one body, too, and names like Thaddeus (*"upper class but not victorian"*). The owner stopped it.

**3. Teardown.** They pointed at that game instead: realistic light on simple blocks. Four [research reports](library/research/teardown-look/README.md) looked at how it works. The owner then made it the look of **every** Graphical game, and the first attempt was deleted, people and all.

**4. Crawford, built with nobody in it.** People were left out on purpose, with one file ready to plug them in. The first picture had big blocks, walnut panels and gilt: *"it's more 2000s than a 2026 game."* The blocks became far smaller and the room became modern new money. That sentence is why [the look](graphical-style.md) reads as it does.

**5. One engine for every room.** So that the next games take far less time and all match, Crawford's tools became the Fine Voxel Engine, and Crawford was moved onto it with nothing visibly changed. The owner stepped in once: *"I asked you to build an engine, is this just a demo?"* The test flat and street are for checking the engine, and were left alone after that.

**6. One engine for everyone.** Asked what people should be, the owner chose "an expensive sculpted collectible", and pointed out that guests are used for one day and never again. So nobody is designed: the engine makes people from plain words. Then Crawford got its guests, staff and strangers, and its cameras learned to follow whoever is walking.

**7. New faces.** The first ones were still uncanny. The owner's list: bulbous chins, hollow cheeks that frightened, then cheeks too round; long necks; jagged hairlines; one shared smirk. Old and new were put side by side, and they said *"Use the new faces."* What fixed it is in [Faces](character-engine.md#faces).

**8. Gavel.** The owner's idea, and the engines' test: seven places, a crowd, two days in fifteen minutes. One chat led and six builders worked side by side, each on a computer of its own, from [a written agreement](gavel-agreement.md) of sizes, marks and names. The first courthouse was an ordinary building on a street. The owner wanted it *"a lot more grand, larger, separate, and courthouse-like"*, with columns, and the second one got *"It's beautiful."* The engines gained a sped-up night, traffic, things people can hold, feelings, crowds, court clothes, and a way of not drawing what nobody can see.

**9. Flyby.** The owner's idea, and the first game outdoors: planes tow trivia over a mountain lake while two people fish. It was settled in chat and built the same day. One chat led and four more made the weather and water, the people and tackle, the machines, and the trivia, again from [a written agreement](flyby-agreement.md). The owner asked to see the lake before anything else was built on it: *"It looks stunning. Greenlit."* Two things were cut on their word: logos as a kind of question, and any explanation of the planes (*"Hell no"*). The engines gained a lake that freezes and reflects, mountains that shade the land and shed their snow, whole forests, cars that drive, and your own two hands.

## Tried and turned down

Don't bring these back without asking.

| What | Why it went | What replaced it |
|---|---|---|
| Realistic people | Scary, whatever was done to them | [The Character Engine](character-engine.md) |
| Downloaded bodies, scans, recorded motion | The owner wants them made from scratch | The same |
| Walnut panels, gilt, leather | Looked like 2005 | [Modern by default](graphical-style.md#the-eight-rules) |
| Big blocks | Looked like an old game | [How big is a block?](graphical-style.md#how-big-is-a-block) |
| Drawing whole rooms the way Teardown does, by following rays through the blocks | Too risky for ordinary laptops | Merged blocks with [light worked out beforehand](fine-voxel-engine.md#how-it-works). People do use rays, inside a thin skin |
| Squeezed light pictures | Stripes in the dark, and little saved | Lossless ones |
| Deep-set eyes, hollow cheeks, carved wrinkles | Skull-like, worst on old people | [Soft shapes, and age as tone](character-engine.md#faces) |
| The restaurant 200 m up | The floor hid the river | About 90 m |
| Designing each guest by hand | They're only used for one day | One `look` line each |
| Logos as a kind of question | The owner cut them, and the project uses no real brands | [Flags and outlines](flyby-plan.md#the-trivia) |

## What it taught us

| Lesson | Where it's kept |
|---|---|
| Show the riskiest thing first, as one picture | [What this owner wants](making-a-game.md#what-this-owner-wants) |
| Say when a picture is only a preview | The same |
| Building a Graphical game: what the first one changed | [What Crawford taught us](game-classes.md#what-crawford-taught-us) |
| Many places, many builders | [What Gavel taught us](game-classes.md#what-gavel-taught-us) |
| Outdoors, and against a clock | [What Flyby taught us](game-classes.md#what-flyby-taught-us) |
| Faces: what makes one frightening | [Faces](character-engine.md#faces) |
| Rooms: black rods, flicker, stray bright spots | [Fine Voxel Engine traps](fine-voxel-engine.md#traps) |
| Slow computers: old buttons outlive their screen | [Traps we already hit](building-games.md#traps-we-already-hit) |
| Every check can pass while it looks wrong | [Testing a Graphical game](testing-graphical-games.md) |

## Still unknown

- **How they run on a real graphics card.** None of the three has been timed on one. Flyby's widest shots draw more than we aim for, and Crawford with its people it's [over the memory target](graphical-style.md#budget-for-one-game) by our estimate.
- **Safari and Firefox,** and **every sound by ear.**
- **How long one takes when the engines need nothing new.** Gavel was seven chats over two days and Flyby five in one, and both had to add a lot to the engines.

## Where it is in the project's record

| Work | Came in with |
|---|---|
| Crawford, the look, the Fine Voxel Engine, the Character Engine | [Pull request 5](https://github.com/crsor-a/The-Daily-Folder/pull/5) |
| The new faces, and this page | [Pull request 6](https://github.com/crsor-a/The-Daily-Folder/pull/6) |
| Gavel | [Pull request 7](https://github.com/crsor-a/The-Daily-Folder/pull/7) |
| Flyby | [Pull request 8](https://github.com/crsor-a/The-Daily-Folder/pull/8) |

Day by day: [sessions.md](sessions.md). Each decision, and who made it: [decisions.md](decisions.md#the-graphical-look).
