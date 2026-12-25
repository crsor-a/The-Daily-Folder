# Writing a case for Gavel

How to write one day of Gavel, from an empty file to a finished day. You need nothing but this page. Two finished cases to copy from are in `cases/`: `voss.case` (guilty) and `pym.case` (innocent).

| You want to | Read |
|---|---|
| Know what you're making | [The game in a minute](#the-game-in-a-minute) |
| Start now | [The steps](#the-steps) |
| Look up how to type something | [The file, part by part](#the-file-part-by-part) |
| Make it good | [The craft](#the-craft), from the end backwards |
| Write one of the regulars | [The regulars](#the-regulars) |
| Finish | [The checklist](#the-checklist) |

---

## The game in a minute

The player is the most famous judge in the country. Every day there's one case. They read about it, question people, and rule.

| Part | What the player does | You write |
|---|---|---|
| The first page | Reads who, what, where. No clock | Summary, People |
| **The folder** | Has **five minutes** to read far more than fits in five minutes. No notes. It's taken away afterwards | Scene, Evidence, Interviews, Reports, Appeals |
| Interruptions | Somebody bursts in, one to three times. The clock stops | Interruptions |
| Three Actions | Picks **three** people or things to look at more closely, out of about twelve | Actions |
| The hearing | Watches both sides in court | Hearing |
| The ruling | Guilty or not. If guilty, which charges. If not, who should be looked at next | Charges, If not guilty |
| Later, on the website | Finds out what really happened, and what the county thought | What happened, What the county said |

**Nobody ever tells the player if they're right.** Not the room, not the lawyers, not you.

**How they're scored,** so you know what you're building:

| They ruled | The truth | Points out of 100 |
|---|---|---|
| Guilty | Guilty | 50, plus up to 50 for how close their total sentence is to the county's |
| Not guilty | Innocent | 50, plus 50 for the right person to look at next, or 20 for a fair guess |
| Guilty | Innocent | 0 to 10 |
| Not guilty | Guilty | 0 |

"The county" is the public, judged **as if it knew the whole truth.** It's one answer, and you write it. It can be merciful.

---

## The steps

1. **Decide what really happened.** One paragraph, in plain words, before anything else.
2. `npm run case new "The Continental States v. Nadia Voss"`. This writes `cases/voss.case`, with every part in place and a blank (`___`) wherever words go. For an innocent defendant, add `innocent` at the end.
3. **Fill it in from the back:** What happened, then Facts, then People. After that, any order.
4. `npm run case check voss`. It says what's wrong, on which line, and how to fix it. Until every blank is filled it only checks how the file is written. After that, do it often.
5. `npm run case read voss`. Read the whole thing aloud, as a player. Stop at the line that says stop, and rule on it yourself.
6. `npm run case look voss`. Shows everybody side by side. The page stays empty until they're all made, which can take a minute.
7. `npm run case build voss 2027-01-14`. Puts it in that day.

| Command | Does |
|---|---|
| `npm run case new "…"` | A new file to fill in. It picks regulars who haven't been seen lately |
| `npm run case check voss` | What must be fixed, what's worth a look, and how the case adds up |
| `npm run case check` | The same for every case, and whether guilt leans towards one kind of person |
| `npm run case read voss` | The case in playing order, with word counts and reading times. The answers come last, with every place that gives a fact away. Check that you tagged the right ones |
| `npm run case look voss` | An address that shows the people. Needs `npm run dev` running. Add `&face` to the end for faces only |
| `npm run case play voss` | An address that plays it. Add a moment to jump there: `npm run case play voss hearing`. The moments are `file` `info` `queue` `acts` `night` `hearing` `ruling` `gavel` `done` |
| `npm run case build voss 2027-01-14` | Puts it in that day's file and changes nothing else there. `default` instead of a date is the everyday file. It refuses a case with anything left to fix |

Gavel never shares a day with Crawford.

---

## The craft

### Start at the end

Write **What happened** first, minute by minute. Then ask: who knows which piece of it, and what does each of them want? The folder is that story, broken up and handed to people with their own reasons.

A good truth has:
- **Two people who did something wrong,** and only one of them in the dock.
- **One moment that somebody chose.** Not only an accident, and not only a plan. "She took his phone." "She got out, looked, and drove on."
- **An argument left over at the end.** Friends should still disagree when they know everything.

### Three to five facts

A fact is something a careful judge has to work out. Have **3 to 5 facts**. Nobody can hold more in their head.

| Good | Bad | Why |
|---|---|---|
| Renner was alive when she left him | Renner died at 22:35 | Nobody remembers a number |
| The last driver was much taller than Walter | The seat was at position nine | Make it something you'd tell a friend |
| Somebody else opened the same door | The Hargreaves-Lindqvist memo was forged | Hard names are forgotten at once |

**No ruling may hang on an exact number or a hard name.** Numbers may be there. They just can't be the only way in. If two times have to match, let somebody say "at the very same minute".

**Every fact is given away in at least two places.** It's best if one of them is somewhere everybody goes: the folder, an interruption or the hearing. The other can be an Action. That way nobody loses because of one page they didn't turn to. More than three or four that everybody sees, and it's no longer hidden.

### Hide it in plain sight

The player should be able to say "it was there all along". Never hide a fact by leaving it out. Hide it by giving them something else to look at.

| Way | From the case of Walter Pym |
|---|---|
| In a dull list | House keys, a comb, peppermints, **a bus ticket**, forty in cash |
| Next to a wrong idea | "The seat is pushed right back, so our man likes to stretch out" |
| As a joke | A cushion in the boot that says TALLEST DAD IN LARKMOOR |
| In the answer to another question | Asked how he was getting home, the Senator mentions that his chief of staff was gone for ages |
| In two halves, far apart | She says she was with him all evening. He says the cheese was going round and she wasn't there |
| In what somebody won't say | "I can't confirm where the car went" |
| In one word | The valet says he gave the key to "the driver". Nobody asks which one |

Then **say nothing about it.** If the text explains why a clue is odd, it isn't a clue. Cut the sentence that starts "This is strange because". Print the time on the ticket, and let them remember the watch.

**Don't end every trial on a slip of the tongue.** A witness who blurts out something only the guilty person could know works once. The third time, players wait for it.

### Who can be wrong

Players learn these rules over months. Never break them.

| | |
|---|---|
| Summary, Scene, charges | **Always true.** The game itself is speaking |
| What a laboratory or a lock says | True |
| An investigator describing a thing | Right about the thing. May lean in what it suggests |
| An investigator's report | An honest opinion. May be quite wrong |
| Lawyers | Never lie. Choose what to say |
| Everybody else | May lie, guess, or be honestly mistaken |

### A lie, and an honest mistake

Have both. They feel different, and telling them apart is the game.

| | A lie | An honest mistake |
|---|---|---|
| Sounds | Smooth. Answers a slightly different question | Certain. Pleased to help |
| The details | Few, and none you could check | Right! Only the label on them is wrong |
| Why | They're protecting something. Decide what | They saw one thing and took it for another |
| Asked again | Says the same words again | Says it differently, and you suddenly see it |
| Example | "From the first speech to the last. Ask anybody." | "She said somebody would come. I thought she meant a taxi." |

**Everybody wants something.** Before you write a witness, finish this sentence: "What they'd really like is…". A finance chief would like it to be over. A guard would like somebody to have read her notes.

### Evidence is a paragraph, and somebody wrote it

There are **no pictures** in the folder. A piece of evidence is a few sentences by a named investigator. **Choose who writes it as carefully as what it says.**

| Written by | You get |
|---|---|
| Calloway | What it is, and nothing more |
| Farro | What he thinks it proves |
| Baek | The small print |
| Reyes | The body, cheerfully and exactly |
| Haddad | A gap, very politely |

The same broken glass is "a broken glass, on the fourth step" to Calloway, and "he left in a hurry" to Farro. If a clue is too easy to see, give it to somebody who'll misread it.

End some of them unfinished: "not compared yet", "it's locked, our people are working on it". That's how a player learns which Actions are worth choosing.

### Charges that tempt

Have **5 to 8** charges. One set of them is right.

| Kind | Example |
|---|---|
| Much too heavy, and easy to feel | 30 Murder |
| Its lighter twin, ruled out by the first | or 9 Manslaughter |
| Small, ugly and right | 3 Abandoning a dying person |
| True in law, and silly | 1 Trespass, on a badge that nobody had cancelled |
| Nearly true, and wrong in one word | 6 Theft of trade secrets, *to make money out of them*, when she was taking them to the regulator |

- **Ticking everything must cost points.** The check tells you what it would score. Aim for 75 or less.
- **No other set may add up to the right total.** The check tells you, and suggests a sentence that would fix it.
- **Every wrong charge must be wrong in its own words.** "She took the company's accounts", and she did, so a careful reader ticks it and loses. The sentence has to say something the folder shows isn't so.
- **Don't put `*` on a charge that's plainly true whatever else happened.** It makes Guilty a free answer.
- **You can have two either-or pairs.** It's the easiest way to a long list with few total sentences.
- **Mix the right ones in with the others.**
- What a charge means is one short sentence a child could follow. **It's the game speaking,** so it mustn't accuse or clear anybody else. "Blaming an innocent woman" tells the player who didn't do it.

### An innocent day

About four days in ten. It has to be **exactly as rich as a guilty one**, or players will smell it.

- **There must be a good reason to think they did it.** Walter Pym confessed. That's as good as it gets.
- **They did something.** Lied for somebody, ran, hid a thing, kept quiet. An innocent person who behaves perfectly gives the game away.
- **They must be innocent of every charge on the list.** If they told a lie, don't put lying on the list.
- **Whoever did it is already in the folder,** talking, with a job title and a reason. Never a stranger.
- **At least two other people could have,** so "who's next?" is a real question. The right one gets `right:`. Somebody who's partly to blame, or whom a sensible judge would suspect, gets `fair:`.
- **Write a full list of charges,** as tempting as on any other day. None gets a `*`.
- `right: nobody` is for a true accident. Very rarely.

Every guilty day needs somebody under `right:` too. Any player might say not guilty, and the page mustn't look different.

### Speech that sounds like people

Read every line aloud. If you wouldn't say it, change it.

| Do | Not this | This |
|---|---|---|
| Shorten words | I did not see her leave | I didn't see her go |
| One idea in a line | I hired her, and I also fired her, which made for a difficult day | I hired her. I'm told I also fired her. It was a busy day |
| Let them dodge | I would prefer not to answer that question | A rounding matter |
| Answer something else | Yes, I was there at that time | They don't pay us past one |
| Keep one odd, true detail | I was serving drinks at the party | I was hiding, a bit. The ice sculpture was melting |
| Let people stop short | I feel terrible about what I did | I told myself somebody would come |

- **You (the judge) ask short, plain questions.** Never clever ones. You have all the power already. You're only ever "Your Honour" or "Judge", and nobody knows if you're a man or a woman.
- **Give each person a word or a habit** and keep it. One says "sort of". One answers with a question.
- Nobody explains their feelings. They talk about toast, and the feelings are in the toast.
- Leave space. "Yes." is a whole line.
- A spoken line is never over **170 letters**, counting spaces. A paragraph is never over **420 letters**.

### Where the jokes come from

**Heavy first, funny second. Nobody winks.** The comedy is how calmly terrible things are managed.

**The joke is always the institution.** The company, the form, the committee, the Senator's office. Never the victim, never grief, and never somebody's accent, faith, body or money troubles.

| Works | Why |
|---|---|
| The banner said THIRTY YEARS OF TRUST | The company said it, not us |
| A basket of fruit for the widow, with a leaflet about reflective clothing | An office trying to be kind |
| Under "significance" I've put "festive" | A form that has to be filled in |
| "He'll always be family. We've advertised the job, of course" | Two true things, side by side |

One joke to a page. Then something true. If a joke comes just after somebody dies, take it out.

### What's never in a case

| Never | Instead |
|---|---|
| Sexual violence. Children as victims | Everybody in a case is 21 or older |
| Violence shown for its own sake | What an investigator would write down |
| Real people, companies, places, or anything out of the news | Make it up. See [the world](#the-world) |
| Guilt that follows a type | `npm run case check` counts. Look at the table, and choose the next defendant to balance it |
| A victim who's only a victim | One thing about them that has nothing to do with how they died. He was learning the accordion |
| Hints from the game itself | Only people have opinions |

**What there can be:** murder, poisoning, kidnapping, fraud, bribery, spying, smuggling, organized crime, terrorism, hate crimes, crimes of war and profit, computer crime, carelessness that kills.

If nobody died, there's still a victim: choose one person who lost something, and let them speak.

### How a day should feel

| Moment | On a guilty day | On an innocent day |
|---|---|---|
| Summary | This looks simple | This looks finished |
| Scene | One small thing doesn't fit | One small thing doesn't fit |
| Evidence, interviews | They did something. But was it that? | They did it. Why is everybody so tidy about it? |
| Defendant | One answer that's a little too short | One answer that's a little too good |
| Victim | It's a person now | It's a person now |
| Reports, appeals | Both sides have a point | Both sides have a point |
| Interruptions | One changes how you read a page you've already read. One leans on you | The same |
| Actions | "He was breathing" | "She was in a hurry" |
| Hearing | Somebody lets something slip, and only a careful reader notices | The same |
| Last word | You wish it were simpler | You wish you were surer |

**The last word belongs to the defendant.** Two or three lines. It shouldn't argue. Give them one plain, human thing to say.

---

## The file, part by part

A case is plain text. Parts start with `##`, and pages inside a part with `###`. The order of the parts doesn't matter.

**It's forgiving.** Blank lines, capitals, straight or curly quotes, and "defense" for "defence" are all fine. Lines starting with `//` are notes to yourself, and the game never sees them. If it doesn't understand something, it says which line.

### The top, and the summary

```case
# The Continental States v. Nadia Voss
place: Halcyon Tower, Vantage
truth: guilty

## Summary
Tobias Renner, 58, founded Halcyon Trust, which looks after the pensions of nine million people. Last night the company threw a party.

Paragraphs have a blank line between them.
```

`truth` is guilty or innocent. The title ends with the defendant's name. The summary is at most **170 words**, and it never leans.

### People

```case
## People
nadia, defendant: Nadia Voss, 34, risk analyst, fired that day | woman, slim, light olive skin, dark brown long bob, oversized grey wool suit, white shirt, black flat shoes, thoughtful
renner, victim, dead: Tobias Renner, 58, founder of Halcyon Trust
ilse, family: Ilse Renner, 55, the victim's sister | woman, tall, thin, silver sharp bob, black wool coat, pearl earrings, stern
pell, witness: Conrad Pell, 51, finance chief, Halcyon Trust | man, tan skin, salt and pepper hair, navy chalk stripe suit, gold watch
joaquin, witness, for the defence: Joaquin Ferris, 27, waiter at the party | man, lean, black curls, white shirt, black waistcoat
calloway
farro
vail
roque
lovelace
```

`label, part: Name, age, who they are | what they look like`

| Piece | |
|---|---|
| Label | Small letters. How the rest of the file refers to them. In a script you can also use a first name or a surname |
| Part | `defendant` (exactly one), `victim`, `family`, `witness`, `investigator`, `state`, `defence`, `official` |
| Also | `dead`. `on bail`: a defendant who isn't in custody. `for the defence`: sits on that side. Left out, witnesses sit with the state |
| Who they are | Shown beside the name all day, so nobody has to remember. Five words or so, and never a hint |
| What they look like | See below. The dead don't need it |
| A regular | Only the label. Forget to list one, and it's done for you |

**At most eight regulars on one day.** Two lawyers, two or three investigators, and up to three visitors. Six or seven people of your own is plenty. Give them surnames that start with different letters.

**Looks.** Say woman, man or androgynous first. Then four to eight things with commas between them, one thing to a phrase. The age is taken from before the `|`. Make people differ in height and build first, then hair, then clothes.

```looks
woman, very tall, lean, pale skin, dark brown chignon, burgundy trouser suit, white shirt, silver watch, black heels, upright, composed
man, very short, thin, fair skin, white side part, grey moustache, black wool suit, white shirt, black silk tie, shy
woman, plump, light brown skin, dark brown waves, long bottle green wool coat, cream jumper, brown boots, no jewellery, weary
man, athletic, dark brown skin, high top, red waistcoat, white shirt, black trousers, white trainers, bouncy, friendly
woman, stout, olive skin, white low bun, black wool coat, black dress, walking stick, pearl earrings, slightly stooped, stern
man, tall, burly, brown skin, bald, full beard, navy jumper, jeans, brown boots, arms folded, sceptical
```

| Trap | Write |
|---|---|
| `grey suit, oversized` | `oversized grey suit`. A word goes beside its thing |
| `black tie` is a dinner suit with a bow tie | `black silk tie` |
| Glasses you didn't ask for. Whatever isn't mentioned is left to chance | `no glasses`, `no jewellery`, `no bag`, `clean shaven` |
| `smug`, `sad`, `tense` and other feelings from the scripts | A look from the list below. Feelings are for lines |
| `uniform`, `power suit` and other words it doesn't know | Say what it's made of: `navy wool jacket, white shirt, navy trousers`. All the words are in [character-engine.md](character-engine.md#describing-somebody) |

**Words that always work.** The rest are in [character-engine.md](character-engine.md#describing-somebody).

| | |
|---|---|
| Hair, with a colour in front | `crop` `pixie cut` `sharp bob` `waves` `curls` `side part` `quiff` `fade` `high top` `afro` `box braids` `locs` `cornrows` `ponytail` `plait` `messy bun` `low bun` `chignon`. For two more, the colour goes in the middle: `black slicked back hair`, `brown receding hair`. And `bald` |
| Beards | `clean shaven` `stubble` `short beard` `full beard` `goatee` `moustache` `thin moustache` |
| How they are | `calm` `composed` `cheerful` `friendly` `amused` `thoughtful` `shy` `nervous` `fidgety` `weary` `bored` `stern` `aloof` `sceptical` `suspicious` |
| How they carry themselves | `upright` `slouched` `slightly stooped` `struts` `glides` `bouncy` `walks slowly` `walks briskly` |

### Facts

```case
## Facts
alive: Renner was alive when she left him.
struggle: He caught her and held on to her. Nobody planned it.
phone: She took his phone while he was trying to call for help.
hole: The money really was missing.
pell: Conrad Pell opened the same door later, and went back to the party.
```

**Then put the name in square brackets on every heading that gives the fact away:** `[alive]`, or `[alive, phone]`. The player never sees brackets or facts. They're how the check knows the case is fair. Be honest: use them only where a careful reader could really get it. If a clue comes in two halves, tag both.

### Scene and evidence

```case
## Scene
### The stairwell [struggle]
Service stairs, concrete, between the 29th floor and the 28th. No camera. The last safety review recommended one and was filed under "aspirations".

### The party
A hundred and forty guests and an ice sculpture of a handshake.

## Evidence
### badges: The stairwell door's memory, by calloway [pell]
A printed list from the lock. It keeps the badge, not the face.

### phone: Mr. Renner's phone, by farro [phone]
Found in a drain at a tram stop, three streets from the tower. It had not walked there.
```

Two or three pages of scene. Four or five pieces of evidence. The small word before the colon is its label, for the Actions. About 80 words each.

### Interviews

```case
## Witness: pell, asked by farro
FARRO: And you were at the party all evening?
PELL (calm): From the first speech to the last. Ask anybody.

## Defendant, asked by farro [alive]
FARRO: When did you know he was dead?
NADIA (look-down): On the news. This morning.

## Victim: ilse, asked by calloway
CALLOWAY: Did he mention Ms. Voss?
ILSE: Conrad handles everything. (grief) I want to know if he was alone.
```

- `NAME: what they say`. A long line can run on to the next one.
- These happened before the folder reached the judge, so **the judge isn't in them.** An investigator asks. A lawyer may butt in.
- At least two witnesses. Three or four is best. Eight to fourteen lines each.
- **The dead don't give interviews.** Then `Victim` is somebody from their family.

**A face or a gesture** goes in round brackets after the name. Put one in the middle of a line, and it changes there. One feeling and one gesture at a time. Two or three in a scene are enough.

| | |
|---|---|
| Feelings | `calm` `angry` `grief` `fear` `contempt` `shock` `relief` `pleading` `smug` `weary` `amused` `tense` `triumph` `shame` |
| Gestures | `nod` `shake` `shrug` `point` `open-hands` `hand-to-chest` `look-down` `look-away` `lean-in` `cover-face` `wipe-eyes` `slam` `fold-arms` `adjust-tie` `oath` `check-watch` `cough` `sigh` `hand-over` `count-off` `dismiss` `raise-finger` |
| Made for a lake | They work, but no courtroom needs them: `cast` `reel in` `look up` `glance` `lift the catch` `stow` |

### Reports and appeals

```case
## Report: farro, guilty
She was fired at four. By ten he was dead. Trust me, it's the oldest story there is.

## Report: calloway, innocent
I don't think she went there to hurt him. He came out to her. He shouted first.

## Appeal: vail
Your Honour, nine million people trusted Tobias Renner with their old age.

## Appeal: roque [hole]
Your Honour, ask who gained when she was sent home with a box.
```

A report leans `guilty`, `innocent` or `unsure`. **There's at least one each way,** and both are good. `innocent` can mean "not of this": whoever writes it thinks the State is wrong. Exactly one appeal from each side.

### Interruptions

```case
## Interruption 3:40: lovelace, carrying papers [hole]
LOVELACE: Forgive me, Your Honour. What a beautiful room this is. I have something that was going to be shredded.
JUDGE: Who sent you?
LOVELACE: Somebody who would like it read.
JUDGE: Is it real?
LOVELACE (hand-over): Everything I bring is real.
leaves: A page of the Halcyon ledger
> One page, photocopied, slightly crooked.
> Beside the number, in small neat handwriting: "N.V. asked about this again."
```

- The time is what's left on the clock, between **4:30** and **1:05**. Leave at least **40 seconds** between two of them. Have one to three.
- About three turns each: **4 to 8 lines**, and the judge speaks at least twice.
- `leaves:` is optional. Each `>` line is a paragraph on the page they leave behind.
- They can carry: `folder` `papers` `notebook` `microphone` `camera` `phone` `coffee` `briefcase` `recorder` `tissue`. (`rods` `tackle box` `cool box` `lantern` `bucket` work too. They were made for Flyby.)
- Usually an assistant, an investigator, a lawyer or Mr. Lovelace. A witness bursting in is a once-a-month event.
- **Make them different.** One brings news. One wants something from you.

### Actions

```case
## Action, revealing: nadia, with roque [alive, struggle, phone]
JUDGE: Tell me about the stairs.
NADIA: He looked at me. (look-away) He looked right at me.

## Action, thin: joaquin
JUDGE: Did you see anyone else use the door?
JOAQUIN (shrug): I don't look at faces. We're told not to.

## Action, revealing: badges, by calloway [pell]
EXECUTIVE 2 is not a name, so we asked the company whose it was. They sent us a press release.

## Action, thin: phone, by calloway
It's still wet.
```

**Everybody who can be questioned has one, and so has every piece of evidence:** the defendant, the family, every witness, every investigator. That makes **9 to 14**. Lawyers and visitors don't have one.

| Mark | About | Means |
|---|---|---|
| `revealing` | 3 (at least 2) | Gives a fact away, or two |
| `useful` | 5 | Helps. Makes a guess stronger |
| `thin` | 4 (at least 3) | Little or nothing. **Still a pleasure to read** |

- The player never sees the mark. **The folder should hint at which are which.** "I'm still working on it" is an invitation.
- An interview is **6 to 12 lines**, between the judge and that person. `with roque` puts a lawyer in the room, and then the lawyer must speak.
- Evidence is a new paragraph or two by an investigator. Leave out `by` and it's whoever wrote the first one.
- **The three revealing ones shouldn't all be the obvious three.** Put one behind something dull.

### The hearing

```case
## Hearing
### Charges: vail
VAIL: She came back in the dark, Your Honour. Honest people come back in the morning.

### Witness: pell [pell]
ROQUE: And that night, you never left the party?
PELL: I never saw Tobias after the speeches. (look-down) He looked so peaceful.

### Argument: vail
VAIL: Judge, she took the phone out of a dying man's hand.

### Argument: roque [struggle]
ROQUE: He grabbed her. She pulled. There is no plan in the world that begins with somebody else's hand on your wrist.

### Last word: nadia
NADIA (grief): I keep hearing the music. They were playing something cheerful.
```

Always this order: the charges, two or three witnesses, one argument from each side, the last word. **12 to 26 lines** in all. It's the same whatever the player chose to do, so it can't mention their Actions.

This is the last chance to give a fact away to everybody. The best way is a slip: somebody says a thing they shouldn't know.

### Charges, and who's next

```case
## Charges
30 Murder: She meant to kill him, or didn't care if she did.
or 9* Manslaughter: She caused his death without meaning to.
3* Abandoning a dying person: She knew he needed help and left him.
6 Theft of trade secrets: She took the company's secrets to make money out of them.
2* Destroying evidence: She threw his phone away.

## If not guilty
right: pell
fair: nobody
```

| Mark | Means |
|---|---|
| `30` | Years, whole ones. Or `life` |
| `or` | Replaces the one above. Only one of them can be ticked |
| `*` | The county would convict on this. On an innocent day, nothing has one |

Under `If not guilty`, name who's `right` and anybody who's `fair`. `fair: nobody` means that answering "Nobody" is a fair guess. If no other answer is, leave the `fair` line out. The family, every witness and "nobody" are offered as well, without being written. To offer somebody else, such as an investigator, add `wrong:` and their label.

### After it's over

```case
## What happened
21:52 | She has the drive and is on her way out when Tobias Renner comes through the door.
22:20 | Conrad Pell opens the door, looks down for eleven seconds, and goes back to make a speech.

## What the county said
Most people wanted to forgive her for the stairs. Hardly anyone forgave her for the phone.
```

What happened is cold and exact. What the county said is warm, and gives the reasons for the sentence. Both are only seen after submitting. **Never copy a sentence from here, or from Facts, into the rest of the case.**

### How long everything is

**The folder is 1,700 to 2,300 words.** A careful reader gets through about 1,100 in five minutes, so choosing what to read is the first test. A good spread:

| Part | Words |
|---|---|
| Scene | 250 |
| Evidence | 350 |
| Witnesses | 500 |
| Defendant | 130 |
| Victim | 130 |
| Reports | 350 |
| Appeals | 150 |

The summary, the charges, the interruptions, the Actions and the hearing aren't counted in it.

---

## The world

| | |
|---|---|
| The country | **The Continental States.** Its people are Continentals. Nothing from our world is in it |
| The county | **Rumour County**, about 24 million people. It added the *u* to look older |
| The courthouse | Everybody calls it **Hearsay** |
| No juries | A company was found to be bribing them in bulk, with a loyalty card. Now one judge investigates, rules and sentences. It was meant to be temporary |
| The most you can get | Life. Nobody is put to death |
| The papers | *The Rumour Courier* (respectable), *The Whisper* (faster) |
| The spelling | Honour, defence, colour, grey |

| Place | Known for |
|---|---|
| Vantage | Finance, media, fashion, towers. The courthouse is here |
| Saint Orrin | The port, old industry, new technology, older grudges |
| Larkmoor | Suburb of long driveways |
| Dunmere | Biotech laboratories |
| Averley | The university, and everyone it ever rejected |
| Kestrel Point | Naval base and defence contractors |
| Coldwater Junction | Warehouses. Everything you own passed through here |
| Little Geneva | Six private banks and one traffic light |

Everybody is a little too polite to the judge. Never say why.

---

## The regulars

They come back for months. **Learning who to trust is the long game,** so keep them exactly themselves.

**How a tell works.** Each has a habit of speech that changes with what they believe. Players find it by themselves.
- **Never explain a tell.** Not in the text, not in a joke, not by having somebody notice.
- **About one time in five, break it.** Farro says "Trust me" and he's right. Otherwise the cast becomes an answer key.
- **They want something from the judge,** as well as from the case.
- Don't write about earlier rulings. A case can't know what the player did yesterday.
- **Don't dress your own people like them.** What each one looks like is in their table. The check refuses two people who could be mixed up, but not two camel coats.
- Nobody works two days running without a reason, and their own long stories never matter to a case.

### In your office

**Mags Osei, your clerk** (`mags`)

| | |
|---|---|
| Looks | Short, stocky, silver afro, round gold glasses, mustard cardigan |
| Talks | Dry and short. Facts about rooms, lists and kettles |
| Wants | You to be good at this. She's seen the others |
| Tell | Says "I'm only the clerk" just before the thing that matters. Without it, it's an errand |
| Sounds like | "I'm only the clerk, but nobody brings three lawyers to say sorry." |
| | "Your ten o'clock is here. It's twenty to. I've put him with the fish." |

**Teddy Sandoval, junior assistant** (`teddy`)

| | |
|---|---|
| Looks | Tall, slim, messy black curls, pale blue shirt, loose scarlet tie |
| Talks | Out of breath. Starts in the middle, says sorry twice |
| Wants | To be useful, and for somebody to notice |
| Tell | **His news is always real, and always put the wrong way round.** The headline misleads. The next thing he says is the news |
| Sounds like | "They've found the weapon! Well. They've found where it isn't." |
| | "She's changed her story! Sorry. She's changed it back." |

### Investigators

**Lieutenant Ruth Calloway, Homicide** (`calloway`)

| | |
|---|---|
| Looks | Tall, lean, grey shoulder-length hair, long camel coat |
| Talks | Slow and exact. Not afraid of "I don't know" |
| Wants | The truth, and then to go home |
| Tell | Gives times to the minute only when she's sure. When she isn't, it's "about" and "later on" |
| Sounds like | "I don't know who it was. I know the door opened at 22:20." |
| | "Some time after the party, I think. Don't lean on that." |

**Detective Dominic Farro, Major Crimes** (`farro`)

| | |
|---|---|
| Looks | Athletic, black slicked-back hair, stubble, oxblood leather jacket |
| Talks | Fast and charming. Everything's a story, and he's in it |
| Wants | To be told he was right |
| Tell | Says "Trust me" when he's guessing. When he's got proof, he just shows you the proof. Falls in love with his first idea |
| Sounds like | "It's always the husband. Trust me." |
| | "Fingerprints, receipt, and he waved at the camera. I've brought the receipt." |

**Inspector Howard Baek, Financial Crime** (`baek`)

| | |
|---|---|
| Looks | Short, thin, grey side part, small silver glasses, green argyle sweater vest, bow tie |
| Talks | Whole, careful sentences. Reads footnotes for pleasure |
| Wants | Somebody, one day, to read his appendix |
| Tell | Says where it's written when he's right. Says "I'm told" when it's about people, and then he's usually wrong |
| Sounds like | "It's on page forty, in the smaller type, where people put the truth." |
| | "I'm told that grief makes people buy boats." |

**Agent Noor Haddad, National Bureau** (`haddad`)

| | |
|---|---|
| Looks | Medium build, black low bun, black suit, white turtleneck, earpiece |
| Talks | Courteous, complete, and no help |
| Wants | You to ask the right question, so she doesn't have to offer |
| Tell | "No" means no. "I can't confirm that" means yes |
| Sounds like | "I can't confirm that he works for us. I can confirm that he's late." |
| | "No, Your Honour. That one really was the weather." |

**Dr. Alma Reyes, medical examiner** (`reyes`)

| | |
|---|---|
| Looks | Plump, big brown curls, huge round glasses, white coat, coral scrubs, yellow clogs |
| Talks | Alarmingly cheerful. Very kind. Exact about terrible things |
| Wants | Somebody to find it as interesting as she does |
| Tell | Never wrong. Says "so far" when she hasn't finished |
| Sounds like | "Nothing odd so far! I've still got the lungs to do." |
| | "It was the tea. I've finished, and I've checked twice, and it was the tea." |

### Lawyers

**Constance Vail, District Attorney** (`vail`)

| | |
|---|---|
| Looks | Tall, slim, blonde blowout, ivory skirt suit, pearls |
| Talks | As if there's a camera on her. There is |
| Wants | Headlines. She's running for governor |
| Tell | Says "Judge" instead of "Your Honour" when she knows her case is thin. Always charges too much |
| Sounds like | "Your Honour, the people of this county sleep better when I'm standing here." |
| | "Judge, I think we can all see what sort of man he is." |

**Elias Adeyemi, prosecutor** (`adeyemi`)

| | |
|---|---|
| Looks | Solid, short black hair, short beard, crumpled dark grey suit, burgundy tie |
| Talks | Tired, plain and decent |
| Wants | A case he can believe in, and a weekend |
| Tell | "The State's position is" means he's been told to say it. "I think" means he means it |
| Sounds like | "The State's position is that this was planned. That is the State's position." |
| | "I think she did it, Your Honour. I've tried not to." |

**Sterling Roque, celebrity defence lawyer** (`roque`)

| | |
|---|---|
| Looks | Tall, broad, silver pompadour, burgundy chalk-stripe suit, gold tie |
| Talks | To the back row. Interrupts himself to enjoy it |
| Wants | An audience |
| Tell | Talks about his client's family when the facts are bad. Loudest when the client's guilty. Usually |
| Sounds like | "Your Honour, my client has a mother. She's here. She has knitted something." |
| | "The door was locked from the outside. I've nothing to add, and I'm as surprised as you are." |

**Beatrix Nakamura, public defender** (`nakamura`)

| | |
|---|---|
| Looks | Short, slim, black messy bun, navy blazer too big for her, white trainers, olive backpack |
| Talks | Quickly, on her way somewhere else. Funny without trying |
| Wants | One afternoon off. She has 140 open cases |
| Tell | The shorter she is, the surer she is. One line means she believes it |
| Sounds like | "He's left-handed, Your Honour. That's my whole appeal." |
| | "There are several matters I'd like to raise, slowly, while I find my file." |

### Visitors

**Mr. Lovelace, who didn't say** (`lovelace`)

| | |
|---|---|
| Looks | Slim, short white hair, thin moustache, light grey three-piece, white gloves, cane |
| Talks | Beautiful manners. Never quite answers |
| Wants | Nobody knows. Nobody knows who he works for, either |
| Tell | Everything he brings is true, and never complete. Compliments the room when he's leaving something out |
| Sounds like | "What lovely light you have in here. I've brought you half a letter." |
| | "It's all there this time, Your Honour. I counted twice, which isn't like me." |

**Officer Augustin Moreau, bailiff** (`moreau`)

| | |
|---|---|
| Looks | Towering, bald, grey moustache, bailiff's uniform, ring of keys |
| Talks | Four lines a year. Use one only when it will be remembered |
| Wants | Quiet |
| Tell | Calls people by name when he believes them. Otherwise they're "the witness" |
| Sounds like | "Mr. Ferris needs a minute, Your Honour." |
| | "The witness says he needs a minute." |

**Cleo Varga, *The Rumour Courier*** (`varga`)

| | |
|---|---|
| Looks | Lean, sharp oxblood bob, sand trench coat, press pass |
| Talks | Quick and dry. Asks things she already knows |
| Wants | It to be right, then first |
| Tell | "On the record" means it's been checked. "I hear" means she's fishing |
| Sounds like | "On the record: two people in that office resigned on Friday." |
| | "I hear there's a tape. You'd tell me if there was a tape?" |

**Gus Pemberton, *The Whisper*** (`pemberton`)

| | |
|---|---|
| Looks | Stout, ginger receding hair and moustache, rust corduroy jacket, camera |
| Talks | Warm, rumpled and shameless |
| Wants | It first |
| Tell | "My readers feel" means he's got nothing. When he really has something, the jokes stop |
| Sounds like | "My readers feel she has cruel eyebrows." |
| | "I'm not printing this one. I just thought you should have it." |

### What they think of each other

| | |
|---|---|
| Calloway and Farro | Trained together. No longer eat together |
| Baek and Haddad | Each is sure the other's hiding something. Both are right |
| Vail and Adeyemi | She gets the cameras. He gets the files |
| Roque and Nakamura | He admires her out loud. She'd rather have his photocopier |
| Mags and Nakamura | Mags leaves soup outside the public defenders' office and won't discuss it |
| Teddy and Moreau | Teddy is terrified of him. Moreau thinks Teddy is doing very well |
| Varga and Pemberton | Rivals. They share a lighter |

---

## The same case, written badly

`tests/fixtures/pym-badly.case` is the case of Walter Pym with everything done wrong, and a note on every mistake. The ones the check **can't** see are the ones to learn:

| Badly | Well | What changed |
|---|---|---|
| Gil Ostrow was **tragically killed** | An apprentice went out looking, because the ovens were cold | Don't tell them what to feel. Give them the ovens |
| The seat was pushed right back. **This is strange because** Mr. Pym is very short | The seat's pushed right back, so our man likes to stretch out | The clue is the same. Now somebody has misread it |
| A bus ticket **proving that he was across the city** | A yellow penalty ticket, not paid yet | An ordinary thing in a dull list. What it means comes later |
| Imogen Stroud, chief of staff, **who had the car on Saturday** | Imogen Stroud, the Senator's chief of staff | The list of people is on the first page |
| "I was with the Senator for the entirety of the evening, as is my custom" | "I'm always with the Senator. It's more or less the whole job" | Said, not written |
| "Did you do it?" "Yes, sir." | "How did you pop?" "I'm so sorry, I thought this was about Walter" | Nobody confesses because they're asked. They change the subject |
| "I am covering for somebody" | "What does it say?" "It says you panicked." "Then I panicked." | Let the player do the sum |

---

## What the check looks at

**It refuses:**

| About | |
|---|---|
| Fairness | A fact in fewer than two places. Not 3 to 5 facts. Another set of charges with the right total. A guilty day nobody can score 100 on |
| Balance | No report each way. Not exactly one appeal from each side. No right answer to who's next, or fewer than three choices |
| Sense | The dead talking. People who aren't in the list, or have nothing to do. The judge in an interview from the file. Somebody speaking who isn't in the room |
| Length | Anything outside the numbers on this page |
| Secrets | A sentence from the facts, what happened or what the county said, copied on screen. The game itself calling anybody guilty. Marks from the file left in the text |
| Looks | A word the wardrobe doesn't know. Two people who could be mixed up. Nobody saying if they're a woman or a man |
| All the cases | From eight cases on, fewer than 45% or more than 75% guilty. Somebody from another case coming back |

**It advises** on the rest: numbers in facts, stiff speech, too many people, thin Actions that aren't thin, things from our world. Read each one. You may disagree.

**It can't tell** if a clue is too easy, if a joke is kind, or if anybody will care. That's what `read` is for.

---

## The checklist

- [ ] The truth is one paragraph I could tell a friend, and they'd argue about it
- [ ] Every fact is a small story, with no number or hard name in it
- [ ] Every fact is somewhere everybody goes, and somewhere else too
- [ ] No sentence explains a clue
- [ ] Somebody lies for a reason, and somebody is honestly mistaken
- [ ] I believed both reports
- [ ] The wrong charges are tempting, and ticking everything scores 75 or less
- [ ] The victim is a person, with one detail that has nothing to do with their death
- [ ] Every joke is on an institution. None comes just after grief
- [ ] The regulars keep their tells, and nobody mentions one
- [ ] The thin Actions are still a pleasure to read
- [ ] I read every line aloud
- [ ] The last word made me stop
- [ ] `npm run case check` for this case says nothing to fix, and I've read all its advice
- [ ] `npm run case check` for all of them shows no lean, and this defendant doesn't add to one
- [ ] I looked at everybody with `npm run case look`
- [ ] I read it through with `npm run case read` and ruled on it, and the answer felt fair
- [ ] `npx vitest run tests/gavel-case.test.ts tests/days.test.ts` passes
