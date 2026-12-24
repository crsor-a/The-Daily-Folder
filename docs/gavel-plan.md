# Gavel: the plan

**Status: built.** This is the design it was built from, and the reference for how it works. Where the code is, and how to jump to any moment, is [at the end](#the-code). The idea is the owner's. Items marked † were added to fill a gap and can change. What the owner has settled is in [decisions.md](decisions.md#gavel).

> You are the most famous judge in the country. Today someone's life is in a manila folder on your desk. Read it, question people, rule.

| | |
|---|---|
| Name, class, file | Gavel, Graphical, `.gvl` |
| Icon | A gavel an instant after it lands: a tilted head, the block, three impact lines and a few chips flying. Glossy on Fruit X, chunky and outlined on GlassPanes |
| Rule | "One case. One day to investigate it, one day to rule." |
| Signature moment | Opening the courtroom doors: every head turns and the cameras go off |
| Signature element † | Violet rubber-stamp ink on paper. The only strong colour in a world of dark stone |
| Satire | The institutions that decide people's futures. **The joke is always the institution, never the victim** |
| Length | About 15 minutes ([why](#length)) |
| Perfect run | The right verdict, and exactly the sentence the public would call justice |

## Rules it breaks, on purpose

| Rule | Gavel | Whose call |
|---|---|---|
| Time is the player's real clock | It has its own: morning to afternoon, twice, with a night between | Owner |
| One action | It's a job, like Crawford | Owner |
| 3–5 minutes | About 15 | Owner: "15 minutes is fine" |

The download aims for the usual 15 MB, loaded a room at a time. Six places may need up to 25; if so, ask first.

It keeps the rest: no verdict inside the game, everyone gets the same case, one attempt, the same weather for everyone.

---

## The world

**The Continental States** † replace the United States. People are Continentals.

**Rumour County** is the most important place in it. In 1911 it added the *u* to look older †. About 24 million people live there, in two giant cities and dozens of towns.

| Place † | Known for |
|---|---|
| **Vantage** | Finance, media, fashion, towers. The courthouse is here |
| **Saint Orrin** | The port, old industry, new technology, older grudges |
| Larkmoor | Suburb of long driveways |
| Dunmere | Biotech laboratories |
| Averley | The university, and everyone it ever rejected |
| Kestrel Point | Naval base and defence contractors |
| Coldwater Junction | Warehouses. Everything you own passed through here |
| Little Geneva | Six private banks and one traffic light |

**Why one person has this much power** †. Twenty years ago the county found that a single company had been bribing its juries, in bulk, with a loyalty card. Juries were suspended "for the summer". Since then one Presiding Judge investigates, rules and sentences. It was meant to be temporary. Nobody has reviewed it, because the review would come before the Presiding Judge.

That's the discomfort at the heart of the game, and it's never spelled out. Everybody is a little too polite to you.

**You** are never named, seen or given a gender: "Your Honour", or "Judge". Only a black sleeve ever enters the picture.

**No capital punishment** †. Life is the most you can give.

**The papers** †: *The Rumour Courier* (respectable) and *The Whisper* (faster).

### The courthouse

Rumour County Courthouse. People call it **Hearsay** †.

Dark charcoal limestone, tall and narrow, wedged between two ordinary buildings. Steep steps, pointed arches on clustered piers, bronze doors twice the height anyone needs, a lantern tower that's lit at night. No white marble, no temple front, no dome, so it can't be taken for the Supreme Court. Above the doors stands Justice. She isn't blindfolded. **She has a hand cupped to her ear.** † The county motto, *Audivimus*: "We have heard."

| Place | What it is | Light |
|---|---|---|
| **The street** | Seen from across the road. Trees, traffic, people going in and out of all three buildings, whatever weather the day has | The Environment Engine |
| **Your office** | Too big. Black walnut, green stone, a fireplace, tall pointed windows over the city. A half-open door shows the living suite: a made bed, a lamp left on. The folder is the only untidy thing | Low sun, crossing the floor as the day goes |
| **The Glass Room** † | Where interviews happen. Pale stone, a glass roof, one long table, a tree. So bright it's hard to lie in | Full daylight |
| **The holding wing** | A long walk: two barred doors, a guard, painted concrete, numbers on the walls. Then one room, a steel table bolted down | No daylight at all. One tube is failing |
| **The Great Hall** | A stone nave five storeys high, benches down both sides, every footstep audible | Shafts of sun through high windows |
| **Courtroom One** | The famous one. Tall, dark and steep, like the inside of a ship. Your bench is slightly too high, and everyone has to look up at it | Tall windows on one side, brass lamps |

---

## A day in the game

| # | Part | Time in the world | Lasts |
|---|---|---|---|
| 1 | **The street.** The camera breathes. *Start the Day* | Day 1, 08:40 | |
| 2 | **In.** Across the road at speed, up the steps, black at the doors | | 5 s |
| 3 | **The office.** You look up, look round, look down at the folder | 09:00 | 12 s |
| 4 | **The case file.** One page. No clock yet | | about 1 min |
| 5 | **The information.** You turn the page and five minutes start | 09:30 to noon | 5 min |
| 6 | **Interruptions.** One to three | | 30 s each |
| 7 | **Three Actions** to queue | Noon | 30 s |
| 8 | **The Actions,** one after another | 13:00 to 16:30 | about 50 s each |
| 9 | **The night.** Back on the street, the sun drops, traffic smears into light, clouds pour over, the tower comes on, dawn, and it slows into morning | 16:30 to 08:40 | 12 s |
| 10 | **The Great Hall,** then you open the doors | Day 2, 09:00 | 35 s |
| 11 | **The hearing** | 09:30 to 14:00 | 2–3 min |
| 12 | **The ruling.** No clock | | about 1 min |
| 13 | **The gavel,** the room, then the street as everyone leaves | 15:30, late sun | 25 s |

Every cutscene can be skipped. Dialogue moves on at the player's click.

### The folder

Real paper on the desk with real type on it, not a screen in disguise. Tabs down the side, ink that sits in the paper, stamps, paper clips, a coffee ring. Pages turn.

**Words only (owner).** No photographs, drawings or pictures of evidence anywhere in the file, the information or the new pages Actions bring. A picture can't be scripted by the day; a sentence can. The one face in the folder is the defendant's portrait at the ruling, which the Character Engine makes by itself.

| Tab | Holds |
|---|---|
| Case | Who, what, when, where, the charges and what each one carries |
| Evidence | Objects and weapons, each **described in writing by a named investigator.** The describer matters: Farro says what it proves, Calloway says what it is |
| Scene | Verified summaries. **Always true** |
| Witnesses | Short interview scripts |
| Defendant | The first interrogation |
| Victim | Their testimony, or their family's |
| Investigators | Several, disagreeing, each with their reasoning |
| Counsel | One appeal from each side |
| Interruptions | Fills up as people barge in |

- **There's more than anyone can read in five minutes:** 1,800 to 2,200 words, against roughly 1,100 at normal reading speed. Choosing what to read is the first skill.
- **Remembering is the point (owner).** No pen, no notes, no going back. When the clock ends, the folder is taken away. The ruling page shows only the defendant, the charges and their sentences.
- **So it must be fair to a memory** †. A ruling never hangs on an exact number or a hard name. People are always shown with their job beside them ("Conrad Pell, finance chief"). Each case has at most five facts that matter, and each is a small story you'd retell, not a detail you'd copy down.
- **Who can be wrong is fixed.** Scene summaries and lab results are true. A description of evidence is accurate about the object, but may lean in what it suggests. People can lie, guess, or be honestly mistaken.

### Interruptions

The door opens hard. The clock stops, your eyes come up and follow them across the room. About three turns each. If they've brought something, they drop it on the desk and your eyes go down to it. They leave; the door shuts; the clock resumes on the page you were reading.

- How many, who and when are the same for everyone, set by the day's case.
- Never in the last minute, and never in the first 30 seconds †.
- Usually an assistant, investigator or lawyer. A witness is very rare: about once a month †.
- What they say may be a bombshell, a half-truth, or an attempt to lean on you.

### The three Actions

Pick from every interviewee, every named investigator, and every piece of evidence. Thirty seconds. **An empty slot is wasted** †, never filled for you.

| Action | Happens in |
|---|---|
| Interview a witness, the victim or an investigator | The Glass Room, lawyers present |
| Interview a defendant in custody | The long walk down to the holding wing |
| Closer look at evidence | An assistant brings a new page. Read it for as long as you like |

- Each is written as **revealing, useful or thin.** A usual day offers about 12: three revealing, five useful, four thin †. The label is never shown.
- The clues to which is which are already in the folder. A lab note saying "sample not yet compared" is an invitation.
- **You can't win only by luck here.** Whatever you must know can be found in at least two places.

### The hearing

A fixed order: the charges are read, two or three witnesses walk up, each side argues once, the defendant speaks last. It's shaped around the case, not around what you did. Lawyers object. Someone says a thing that contradicts line four of page six, and only a careful reader notices.

### The ruling

The folder again, with the defendant's portrait.

1. **Guilty** or **Not guilty.**
2. **If guilty: which charges.** Each carries a fixed sentence, and they add up at the foot of the page. Some rule each other out, such as murder and manslaughter.
3. **If not guilty: who next?** † You refer one person from the case for investigation, or nobody.
4. **Submit.** Nothing changes after this.

**Why step 3 exists.** Without it, an innocent day is one coin flip worth 100 points, while a guilty day asks for a verdict *and* a sentence. This makes both days equally hard, and finally asks the question everybody argues about: *then who did it?*

### The gavel

Close on the block. It falls. One side erupts, half the gallery with it; the other side breaks. **It's the same size, length and split whatever you ruled,** so it says who won, never whether you were right. Then the street in low sun, people coming down the steps, reporters walking backwards.

> "Court is adjourned. Save this Gavel file to finish."

---

## Scoring

Shown only by submitfolder.org, which is [rebuilt in a later stage](roadmap.md#stage-3-submission). Gavel supplies the numbers and the truth.

**Out of 100: 50 for the verdict, 50 for the justice.**

| You ruled | The truth | Score |
|---|---|---|
| Guilty | Guilty | 50, plus up to 50 for how close the total is to what the public would accept |
| Not guilty | Innocent | 50, plus 50 for the right referral, or 20 for a reasonable one |
| Guilty | Innocent | 0 to 10. A lighter sentence did less harm |
| Not guilty | Guilty | 0 |

- **Closeness is by proportion, not years.** Five years too many matters more on a 3-year crime than on a 30-year one. In numbers: `50 × (1 − |ln((yours + 2) / (theirs + 2))| ÷ ln 4)`, never below 0. Life counts as 60.
- **100 needs the exact charges.** The right total from the wrong charges stops at 95.
- **"The public" is judged as if it knew the whole truth.** That settles the awkward case where a crowd wants an innocent person convicted. It's one written answer with a paragraph of reasons, and it's allowed to be merciful.
- **The reveal** is the real ending: what happened, minute by minute, then what the county thought.

---

## People

### The permanent cast †

They come back for months. **Learning who to trust becomes a skill that carries between days,** which nothing else in the lineup has. Everyone else belongs to one case and never returns.

| Who | Job | How they are | What a regular learns |
|---|---|---|---|
| **Mags Osei** | Your clerk, 60s | Dry, runs everything | Only interrupts when it matters |
| **Teddy Sandoval** | Junior assistant, 20s | Out of breath, always | Brings real news with the wrong emphasis |
| **Lt. Ruth Calloway** | Homicide | Slow, exact, says "I don't know" | When she's sure, listen |
| **Det. Dominic Farro** | Major crimes | Fast, charming | Falls in love with his first theory |
| **Insp. Howard Baek** | Financial crime | Reads footnotes for pleasure | Right about money, poor about people |
| **Agent Noor Haddad** | National Bureau | Courteous, unhelpful | What she won't say is the clue |
| **Dr. Alma Reyes** | Medical examiner | Alarmingly cheerful | Never wrong, sometimes not finished |
| **Constance Vail** | District Attorney, running for governor | Perfect hair | Overcharges |
| **Elias Adeyemi** | Prosecutor | Tired, decent | Drops hints when the case is weak |
| **Sterling Roque** | Celebrity defence lawyer | Suits with their own publicist | Loudest when the client is guilty. Usually |
| **Beatrix Nakamura** | Public defender, 140 open cases | Brilliant if she's slept | Her one-line appeals are worth ten of his |
| **Mr. Lovelace** | A fixer. Nobody knows whose | Beautiful manners | Everything he brings is true, and never complete |
| **Officer Moreau** | Bailiff | Four lines a year | |
| **Cleo Varga**, **Gus Pemberton** | *The Courier*, *The Whisper* | Rivals, share a lighter | |

- **"Usually" is a rule.** Each one breaks their habit about one time in five, or the cast becomes an answer key.
**What makes them compelling** †
- **A tell you can hear.** Each has a habit of speech that shifts with what they believe. Vail says "Judge" instead of "Your Honour" when she knows her case is thin. Calloway gives times to the minute only when she's sure. Roque talks about his client's family when the facts are bad. Lovelace compliments the room when he's leaving something out. Nobody ever explains a tell. Players find them, and tell each other.
- **They want something from you.** Not only from the case: Vail wants headlines, Nakamura wants one afternoon off, Farro wants to be told he was right.
- **They have opinions of each other.** Farro and Calloway trained together and no longer eat together. Baek and Haddad are each sure the other is hiding something.
- **They remember.** On a new day somebody may mention your last ruling in one line ("Thirty years, Your Honour. The Courier ran out of adjectives"). It says what you did, never whether it was right, and it never carries information about today's case.
- **Meet them slowly.** Three or four a day, so each is somebody before the next arrives.

**The rules**
- **At most five of them have lines on one day,** and nobody works two days running without a reason.
- They're descriptions in one file, as Crawford's staff are. Slow stories run across weeks: Vail's campaign, Nakamura's caseload, who Lovelace works for. No case ever needs them.

### Courtroom behaviour

- **The gallery is alive but believable:** whispering, leaning, sketching, one man asleep.
- **Who sits, stands, talks and with whom is shuffled by the day,** the same for everyone.
- **Anger, grief, contempt, shock and relief** play across faces and shoulders as a line lands.

---

## Tone

**Heavy first, funny second.** Nobody winks. The comedy is how calmly terrible things are administered: a murder charge with a filing fee, a senator's lawyer asking whether prison is catered.

**In scope:** murder, organized crime, corporate fraud, espionage, corruption, trafficking of arms and drugs, terrorism, poisoning, kidnapping, negligence that kills, cybercrime, hate crimes, war profiteering.

**Not in it** †: sexual violence, and children as victims. They can't be a daily game's puzzle, and no joke survives beside them.

**How it's handled**
- Violence is described plainly and never shown. Descriptions stick to what an investigator would write down.
- Every victim is a person with one detail that has nothing to do with their death.
- **Guilt never follows a type.** Over any 20 cases, guilt and innocence are spread across age, gender, race, faith, wealth and accent. The checks count it.
- **No real people, companies or cases,** and nothing recognizably borrowed from the news.
- About 60% of defendants are guilty of something †, with no pattern from day to day.

---

## A whole case, worked through

This is the sample day, and proof the design holds.

### The Continental States v. Nadia Voss

**Tobias Renner, 58, ran Halcyon Trust, which looks after the pensions of nine million people.** During its anniversary party he was found dead at the bottom of a service stairwell on the 28th floor. Nadia Voss, 34, a risk analyst, had been fired at 4 p.m. that day. Her badge opened the stairwell door at 21:52.

**What happened.** Voss had found a $600 million hole in the pension fund. She came back for the drive that proved it. Renner caught her on the stairs and grabbed her wrist. She shoved him; he fell. He was breathing. She took his phone, so he couldn't have her stopped, and left. He lived another forty minutes. At 22:20 the finance chief, Conrad Pell, opened the same door, looked down, and went back to the party.

| Where to look | What's there | Really means |
|---|---|---|
| Scene | One fall, nine steps. Time of death not yet fixed | There's something to ask for |
| Evidence: booking record, by Calloway | "Bruising round the right wrist. Four marks and a thumb." | He held on to her |
| Evidence: badge log | 21:52 Voss. 21:56 Voss, out. 22:20 "Executive 2" | Someone else opened that door |
| Evidence: Renner's phone | Found in a drain outside her tram stop | She took it, and had to know why |
| Witness: a waiter | Heard a man shout "Give it back" | A struggle, not an ambush |
| Witness: Conrad Pell | "She said he'd be sorry. I heard her." | True. Also the only thing he offers |
| Defendant, first interview | "He fell." Asked when she knew he was dead: "On the news." | So she left him alive |
| Farro's report | Fired at four, dead by ten. Revenge | His first theory |
| Calloway's report | "The fall looks unplanned. The next forty minutes don't." | The whole case in a sentence |
| **Interruption, 3:40 left:** Mr. Lovelace | A copy of the ledger with the hole in it | She was telling the truth about the money. That isn't what she's charged with |
| **Interruption, 1:50 left:** Teddy | "Dr. Reyes says the time of death is wrong!" | It's late, not wrong. Ask her |
| **Action, revealing:** time of death | 22:35 | Help would have saved him |
| **Action, revealing:** Voss, in holding | "He was breathing. I told myself someone would come." | |
| **Action, useful:** Pell | He never went near the stairs. His lawyer coughs | Executive 2 |
| **Action, thin:** the champagne glass | It's a champagne glass | |

| Charge | Sentence | Just? |
|---|---|---|
| Murder | 30 years | No. Nothing was planned |
| *or* Manslaughter | 9 | **Yes** |
| Abandoning a dying person | 3 | **Yes** |
| Destroying evidence | 2 | **Yes** |
| Theft of trade secrets | 6 | No. It was proof of a crime |
| Trespass | 1 | No. Nobody had cancelled her badge |

**The county would accept 14 years,** and would like a word with Conrad Pell.

| Ruling | Score |
|---|---|
| Manslaughter, abandonment, evidence: 14 years | **100** |
| Manslaughter alone: 9 | 86 |
| Murder alone: 30 | 75 |
| Everything, with murder: 42 | 64 |
| Not guilty, she's a hero | 0 |

**What friends will argue about:** whether anyone who stole a pension fund deserved an ambulance.

### A dozen more, to prove there's range †

1. A bridge collapses. The inspector signed it off from a beach.
2. A senator's driver confesses, beautifully, to something he couldn't have reached the pedals to do.
3. A biotech founder is poisoned with her own miracle drug.
4. A naval officer sold submarine plans. They were wrong. Was it treason, or the best operation of the war?
5. A crime family's accountant is found in Little Geneva, in four safe deposit boxes.
6. A trading algorithm bankrupts a city overnight. Its author says it was working.
7. A hospital switched off the wrong floor. Everyone has the email.
8. A celebrity chef, a food critic, a locked freezer.
9. An informant was shot by one of two police officers. Each names the other.
10. A tech billionaire is kidnapped, returned, and won't press charges.
11. A safety whistleblower "jumped". The window opens inwards.
12. A beloved mayor paid for the city's new children's hospital with cartel money. It has saved 400 lives.

---

## Making a day: the SDK

**One plain text file per case,** written the way you'd write a script. No brackets, no quotation marks to escape. A command turns it into day data.

```
# The Continental States v. Nadia Voss
place: Halcyon Tower, Vantage
truth: guilty

## People
nadia, defendant: Nadia Voss, 34 | woman, 34, slim, dark plait, grey borrowed suit too big
pell, witness: Conrad Pell, 51 | man, 50s, silver quiff, navy chalk stripe suit, gold watch

## Charges
30 Murder  / or 9* Manslaughter
3* Abandoning a dying person
6 Theft of trade secrets

## Interruption 1:50 teddy
TEDDY: Dr. Reyes says the time of death is wrong!
JUDGE: Wrong how?

## Action revealing: nadia   [proves: alive]
NADIA: He was breathing. I told myself someone would come.
```

`*` marks what the county would convict on. Everything not said has a default: seating, crowd, weather, cameras, clothes, who sits with whom.

| Command † | Does |
|---|---|
| `npm run case new "…"` | Writes a complete file to fill in |
| `npm run case check …` | Says in plain sentences what's wrong |
| `npm run case look …` | Pictures of everybody in it, side by side |
| `npm run case play …` | Opens it, at any moment: `at=hearing` |

**What the check refuses**
- A fact you need that can only be found in one place
- Fewer than two suspicions pointing each way, or a missing appeal
- Too much or too little to read; interruptions in the first 30 seconds or the last minute
- Two sets of charges with the same total as the right one
- An innocent day without a referral, or a guilty day that can't reach 100
- A dead person giving an interview
- Two people who could be mistaken for each other, or a word the wardrobe doesn't know
- Anything on screen that gives the truth away
- A run of days that leans: too many guilty, or guilt following a type

It ships with a writing guide, a good case, and the same case written badly with notes.

---

## What has to be built

Checked against the code on 2026-12-23. Everything here goes in the shared engines, so later games get it free.

### Character Engine: the biggest job

| Missing today | Gavel needs |
|---|---|
| Hands only rest, in seven poses, and can't pick things up | Carry a folder, drop it on a desk, hold a microphone, notebook or camera, point, grip a rail, sit cuffed |
| Ten resting faces, one per person, never changing | Feelings that arrive and pass, with the shoulders joining in |
| Walk, sit, stand | Barge in, hurry, rise together, embrace, slump, applaud, turn away |
| At most a few people close by | **A crowd of about 45.** Even its lighter bodies are 10,000 triangles each; 45 of them would use the whole budget. It needs a simpler grade for the back rows |
| Dressed for a dinner party | The court wardrobe below |

**The court wardrobe,** after proper research into what people really wear to court. In the shared wardrobe, for every game. **At least 60 new pieces and 40 new ways of dressing.**

| Group | Examples |
|---|---|
| Office | Robes, bailiff, patrol and dress uniform, detective, custody officer, lab coat, scrubs, paramedic, military dress, clergy |
| Custody | County jumpsuit, holding greys, the borrowed suit, the suit from a better year, ankle monitor |
| Counsel | Three-piece, skirt suit, trouser suit, public defender's one good blazer |
| Ordinary | Hoodie, quarter-zip, polo, cardigan, puffer, denim, bomber, tracksuit, wrap dress, shirt dress, pencil skirt, church best, funeral black |
| Work | Hi-vis, overalls, chef's whites, courier, flight crew, security |
| Faith and heritage | Hijab, abaya, sari, salwar kameez, kurta, agbada, gele, kippah, each done respectfully and correctly |
| Press | Field vest, lanyard, camera, long lens, microphone, recorder, notebook |
| Small things | Visitor sticker, badge, briefcase, backpack, tote, sling, neck brace, bandage, crutches, tissues, lapel pins, hearing aid, earpiece |

**Court clothes live in named sets** (`court`, `press`, `street`), because a new way of dressing in the general mix would re-roll strangers in every Crawford night.

**Clothes can be evidence** †: a borrowed suit, a missing ring. Never only that; it's always said in words somewhere too.

### Environment Engine

- **A clock the game can run.** Today it can be real or frozen. Moving it by hand makes the sky jump.
- **The night in 12 seconds:** sun, moon, stars, clouds, shadows, lamps and wet ground all running fast without tearing. It redraws the sky in slices today, which is too slow for this.

### Fine Voxel Engine

- **Six places,** the courtroom and hall far bigger than anything baked so far. The biggest is baked last.
- **Traffic, and people outdoors,** which no game has tried.
- **Paper:** pages that turn, and ink that belongs to the page.
- **A head, not a camera** †: eyes go first and the head follows, turns travel in arcs, it overshoots slightly, breathes, bobs with each step. Reduced motion turns it off.

### Limits it has to respect

- **500,000 triangles in view.** So the courtroom itself gets 200,000, and people get the rest.
- **Two places in memory at a time.** The next one loads while you're busy in this one, and everyone in the case is made while you read.
- **Camera flashes are a safety matter.** Never more than three a second anywhere on screen, small and soft, and none at all with reduced motion.
- **Smoothness can't be measured here.** Somebody has to try it on an ordinary laptop, early.

---

## Holes, and how they're closed

| Hole | Closed by |
|---|---|
| Closing the window to get more reading time | The clock stops and the folder shuts. Coming back is 3-2-1 |
| Closing the folder early, then wanting it back | It asks first, and then it's final. Anybody still due to walk in does, and the requests begin |
| Reopening to try other Actions | Queued is final, and saved at once |
| Nobody can remember it all by the ruling | That's the skill. The few facts that matter are memorable, and each turns up twice |
| Always choosing Not guilty | 60% are guilty, and an acquittal still needs the right referral |
| Always piling on every charge | Scores about 64 when guilty, and close to nothing when not |
| The room's reaction gives it away | Identical in size and split, every time |
| The regulars become an answer key | They break habit one time in five |
| Midnight passes during a case | It finishes as the day it began |
| Slow readers | About half the folder is enough for a good score. *Suggested:* an extra-time setting, when the other timed games get one |

## Length

About 15 minutes: Crawford is 10. Six games are meant to fit in 30. **The answer is rotation, not cutting:** Gavel never shares a day with Crawford, and gets the lightest partners. A player who skips the cutscenes finishes in about 11.

## Building it: one chat, many builders

**Yes, it can be one chat for the owner.** One lead (this chat) keeps the whole design in its head, and hands heavy pieces to builders that each start with a clean memory. It can't be one *sitting*: there are four points where the owner looks and decides.

**Why builders need their own computers.** Baking light uses a whole machine, about half an hour for a room like Crawford's and longer for the hall and courtroom, one at a time. Six builders sharing this one would queue behind each other. On separate cloud machines they really do work side by side.

### The stages

| Stage | Who | Makes | Owner sees |
|---|---|---|---|
| **1. The foundation** | Lead, alone | One picture of the courthouse. The agreement below | **Look 1:** the picture |
| **2. The words** | Lead | The whole case playable as plain pages: read, queue, rule. The case format | **Look 2:** is it gripping with no graphics? |
| **3. The parts** | Six builders at once | See the next table | |
| **4. The office** | Lead | One interruption, finished: door, person, head movement, paper on the desk | **Look 3:** the riskiest scene |
| **5. The rest** | Lead | Every scene joined up, sound, saving, icons, Help, both computers | |
| **6. Fresh eyes** | Three builders who have seen none of it | One plays and complains. One judges every picture against [the look](graphical-style.md). One writes a second case from the guide alone, which proves the tools | |
| **7. Repairs** | Lead | Everything stage 6 found | **Look 4:** the game |

### The six builders

Each owns its own files, so they can't trip over each other. Each works on its own branch; only the lead joins them.

| Builder | Makes | Owns |
|---|---|---|
| **Movement** | Holding things, gestures, passing feelings, barging, embracing, the crowd | `src/people/`: how people move, their faces, the light version |
| **Wardrobe** | Research, then 60 or more pieces and 40 ways of dressing | `src/people/`: clothes, trimmings, words, the stylist |
| **Sky and street** | The clock, the 12-second night, traffic, people outdoors | `src/world/`, traffic |
| **Places, light** | The street, the office, the Glass Room | `tools/gavel/` for those three |
| **Places, dark** | The holding wing, the Great Hall, Courtroom One | `tools/gavel/` for those three |
| **Case tools** | `new`, `check`, `look`, `play`, the writing guide | `tools/case/`, the guide |

### The agreement

Written in stage 1, before any builder starts. **It's what makes parallel work fit together.** It fixes:
- The case format, as types
- Every gesture, feeling and thing that can be held, by name
- Every place: its size, doors, seats, camera names, lamp groups, and its share of the triangle budget
- How a game runs the clock
- The palette and materials, with the courthouse picture as the reference

**Every builder hands over** its branch, pictures it has really looked at, passing checks, and a plain list of what isn't right. The lead looks at the pictures itself before joining anything.

### If one chat turns out not to be enough

The same work cut into four chats, each ending with something finished and pushed:

| Chat | Does | Ends when |
|---|---|---|
| 1 | Stages 1 and 2, and the case tools | The case can be played as plain pages, and the agreement is written |
| 2 | Movement and Wardrobe | A full gallery reacts, on the lineup page |
| 3 | The six places, the clock and the night | Every place passes `npm run voxel` |
| 4 | Stages 4 to 7 | The game is done |

2 and 3 can run at the same time. The agreement and `sessions.md` carry everything across, so changing over costs little. **Switch if** the lead starts forgetting decisions, or builders' work keeps failing to fit.

## Still open

- **The two exclusions,** sexual violence and children as victims, stay as written unless the owner says otherwise.
- **Names of towns and cast** can change until the first case ships.

## The code

`src/games/gavel/`. Each file says at the top what it's for.

| File | Holds |
|---|---|
| `data.ts`, `check.ts`, `pages.ts`, `cast.ts` | The shape of a case, whether it's any good, the folder's pages, the regulars |
| `logic.ts`, `score.ts` | How a case goes, the clocks, saving; what a ruling is worth |
| `GavelView.tsx`, `Folder.tsx`, `Talk.tsx`, `gavel.css` | The window, the folder, people talking |
| `director.ts` | What the window can ask the film set for. The plain one here has no pictures, so everything else can be tested without them |
| `dress.ts` | Everyone in a case, as people |
| `scene/stage.ts`, `scene/set.ts` | The director with pictures; the film set: places, camera, people, folder, wall clock |
| `scene/street.ts`, `office.ts`, `interviews.ts`, `court.ts` | The scenes. Plain async functions that read like a script |
| `scene/eye.ts` | Your own head: it has weight, leans into turns and bobs when you walk |
| `scene/vantage.ts`, `sound.ts`, `materials.json` | The city beyond the windows; every sound; Gavel's own materials |
| `tools/gavel/`, `tools/case/` | What builds the places into `public/gavel/`; the case tools |

**To any moment:** `/gavel.html?case=voss&at=hearing&n=2` (development only). `at` is a step: `info`, `queue`, `acts`, `night`, `hearing`, `ruling`, `gavel`, `done`. `n` is which interruption, Action or part of the hearing. Add `&asked=interview:nadia,evidence:phone` to choose the Actions, `&innocent` for the other verdict, `&plain` for no pictures, `&quality=low` or `high`. `?again` starts over.

**To watch it play itself:** [testing-graphical-games.md](testing-graphical-games.md#gavel-plays-itself). **To make or change a place:** [fine-voxel-engine.md](fine-voxel-engine.md), and the sizes and marks in [the agreement](gavel-agreement.md). **Why Courtroom One is the way it is:** [gavel-court-log.md](gavel-court-log.md).
