# The Con: Who Has the Helm and the Sails, and How the Master Keeps a Speed

**Status:** built 2026-12-07 (C1 to C4, K0 to K6, P1), except that P1's test of the whole trial
is not met: ["As built"](#as-built) says why, and what is for the user to decide. The user
answered the five decisions at the end and
added four things: period words ("the helm", "the sails", "the ship"); the question "Master, what
are your intentions?"; a stop of the game when the master hands back what he held because his
task is done; and a new way for the master to run the hoy's par. [The user's
answers](#the-users-answers-2026-12-07) lists them. It follows `the-watch-on-vessels.md`, which
listed four faults of the master's speed keeping it did not mend (faults 4 to 7) and found a
fifth (a higher speed asked after a hand-over is gained slowly). The steps are C1 to C4 (the
con), K0 to K6 (the keeper) and P1 (par for the hoy).

Every figure below was measured on `main` at 83ad9b3. The mends were prototyped together, the
measurements taken, and the prototype removed.

## Why

In the user's hoy session of 2026-12-07 the frigate would not hold the speed she was told to
hold, and would not answer her helm when she was close to the hoy. The watch on vessels mended
what the master *knows* of the other vessel. What is left is what he *does* with the sails once
he knows it, and what the player can tell about who is doing what.

Two matters, and they belong together:

1. **The player cannot see who is working the helm and who is working the sails.** "Match speed
   with the hoy" gives the master the sails and leaves the helm with the captain. "Match course
   with the hoy" gives him the helm. "Larboard 4" a minute later takes the helm back, and nothing
   says so. In that session the user gave twelve helm orders while the master held the sails, and
   could not tell which of the ship's motions were the master's doing.
2. **When the master has the sails, he works them badly in four ways** (the faults below).

## The faults, measured

All in a steady 13-knot wind unless said otherwise, under topsails, which is what the frigate
carried in the session.

### Fault 4: "match speed" is not her speed when the courses differ

Today the master matches the hoy's speed *measured along our own heading*, then adds or takes off
up to a knot to hold the distance between the ships as it was when he was told.

- At 409.5 s the user said "match speed with the hoy". The frigate was heading 242°, the hoy
  steering 281° at four knots.
- From 430 s to 490 s the master wanted between 1.6 and 2.0 knots.
- At 484 s, with the frigate at 4.0 knots, he spilled every sail he could.

The captain meant four knots. With the captain steering, the master cannot know what distance is
worth holding, and "her speed along our heading" is a figure nobody asked for.

### Fault 5: he judges her by her acceleration, whatever caused it

He judges where her speed is going as her speed now plus 90 seconds of her present acceleration.
On a steady course with nothing else happening that is a fair guess. It goes wrong whenever
something else is changing her speed.

- **484 s.** 4.00 knots, gaining half a knot a minute while sail was still being set and a turn
  had just begun. He judged 4.75.
- **658 s.** 4.65 knots with 4.46 wanted, gaining a knot a minute. He judged 6.2 and spilled three
  more sails. She peaked at 4.78, and by 742 s was at 4.33 with 4.8 wanted.
- **813.5 s, "give me 5 knots from the sails".** 4.34 knots, gaining 0.74 knots a minute. He
  judged 5.45 and *spilled* a sail, with her two thirds of a knot under the speed asked. She
  reached 4.5.
- **492 s, "a knot over the hoy".** She took 166 seconds to reach the 4.6 knots he wanted, from
  4.1.

He also takes every step of his ladder of spilled sails to be worth half a knot. Measured, with
the wind on the quarter (127° off the bow):

- all drawing: 6.35 knots
- mizzen topsail shivering: 6.07 (a step of 0.28)
- mizzen topsail aback: 5.82 (0.25)
- main topsail shivering: 4.91 (0.91)
- spanker spilled: 4.39 (0.52)
- fore topsail shivering: 3.06 (1.33)
- staysails let fly: 3.06 (none are set under topsails, so this step does nothing)
- headsails let fly: she loses steerage way and falls 55° off her course

So one step is worth anything from nothing to 1.3 knots, and the last one stops her.

**How long she takes to answer** a change of spilled sail: 63 per cent of the change in 73 to 115
seconds, 90 per cent in 150 to 280. She gains way faster than she loses it.

### Fault 6: no room below the speed he is holding

`the-watch-on-vessels.md` put this as "more sail than close work can bear". Measured, the trouble
is narrower. Under topsails his ladder holds the helm in balance only down to 4.39 knots (next
section). The hoy makes 4.0. So to hold her speed he must go one step further, to a state in which
the frigate barely steers, and he has nothing left to slow her with if she overruns.

The table of sail plans has nothing between topsails (6.4 knots on that course) and close-reefed
topsails (4.7), which takes the topmen a quarter of an hour. So the mend cannot be "carry less
sail". It has to be spilling that leaves her handy.

### Fault 7: the spilled sails take the helm away

The plan before this one guessed at a slow helmsman. That was wrong. The helmsman is doing what
he can: the sails the master has spilled put the ship out of balance, and at four knots the
rudder has not the force to overcome it.

The rudder goes to 35° either way. Measured for each step of today's ladder: the helm she must
carry just to hold her course, and how long a 15° alteration takes.

- **Wind on the quarter (127°).** Down to the spanker spilled: 4° of helm at most, 15° either way
  in 30 to 42 seconds. With the fore topsail also shivering: 23° of helm carried, and 94 seconds
  to bear away 15°. With the headsails let fly: she will not steer.
- **Wind abeam (90°).** With the spanker spilled (the fourth step): 24° of helm carried, and she
  cannot luff 15° at all. One step more: 1.5 knots, and she answers neither way.
- **Wind 60° off the bow.** With the mizzen topsail aback (the second step): 33° of helm carried,
  and she cannot luff.
- **Wind well aft (150°).** Every step is fine.

At the moment the user paused, the master had the fore, main and mizzen topsails, the staysails
and the spanker spilled: the sixth step. With the wind on the quarter that state needs 23° of
helm to hold a steady course.

One fixed order of spilling cannot be right on every point of sail. Trying every combination of
"drawing, shivering or aback" for the six groups of sails (72 combinations under topsails) and
keeping those that need no more than 10° of helm:

- **Wind on the quarter:** 45 of the 72 are in balance. They make a ladder from 6.31 knots down to
  2.48 in steps of 0.3 to 0.7. For example 4.37 knots with the main topsail, spanker and
  headsails spilled (2° of helm), and 3.49 with the mizzen topsail aback as well (8°).
- **Wind abeam:** 16 are in balance, from 5.98 knots down to 1.90.
- **Wind 60° off the bow:** 6 are in balance: 3.84, 3.23, 2.29 and 1.68 knots.
- **Wind well aft:** all 72, from 5.88 down to 2.59.

So on every point of sail there is a way to slow her by steps and keep her handy. It is a
different set of sails on each.

### The fifth: a higher speed after a hand-over is gained slowly

Found while building the watch. "Make five knots" given at 3.7 knots with five sails spilled
reached 4.1 after 90 seconds and 4.8 at most. He fills one or two steps, waits 40 seconds, and
judges again by her acceleration. It is fault 5 seen from the other side.

## The idea: the con

Two things can be held: **the helm** (what course she steers) and **the sails** (what canvas she
carries and how it is trimmed). At any moment each is held by one of two people.

- **The captain has it** when his last order about it stands as he gave it. The master carries it
  out and adds nothing. "Set course 270" and "set topsails" are such orders.
- **The master has it** when the captain has given him an aim and left the means to him. "Match
  her speed" is an aim for the sails. "Match course with the hoy" is an aim for the helm. "Keep
  station two cables astern of the cutter" is an aim for both.

In the period, conning was giving the helmsman his orders, and the master or a quartermaster did
it under the officer in charge of the deck (`docs/references/first-lieutenant-duties.md`, "Who
conned the ship"). The game stretches the word to cover the sails as well, as the user did.

**What each order does** (this is how the game already behaves; nothing here changes it):

- **The helm to the captain:** steer a course, full and by, larboard or starboard so many
  degrees, tack, wear, heave to.
- **The sails to the captain:** make or shorten sail by name, set, furl or reef a sail, fill or
  shiver a sail by hand, heave to.
- **The sails to the master:** a speed of our own ("make five knots"), a vessel's speed ("match
  her speed", "a knot over her"), and "all sail she'll bear".
- **The helm to the master:** a vessel's course, a route round marks, beating to a mark.
- **Both to the master:** a station he keeps on a vessel, closing or opening from her, following
  her motions, laying her aboard.
- **Neither:** quarters, the guns, the boats, questions.

A tack or a wear that the master begins inside his own work (beating to a mark) stays his. One
the captain orders takes the helm for the captain.

### C1. He says so when it changes hands

Whenever the holder of the helm or of the sails changes, the master says who has what. Only on a
change of *holder*: going from one piece of his own sail work to another ("match her speed", then
"make five knots") is already said by "I leave off matching the hoy's speed".

**The words** (the user, 2026-12-07) are the period's: "the helm" for the wheel and rudder
(conning is directing it), "the sails", and "the ship" for both together.

- he takes the sails: "I have the sails, sir."
- he takes the helm: "I have the helm, sir."
- he takes both, or the second when he held the first: "I have the ship now, sir." followed by
  what he means to do with her, in a sentence (C4): "I have the ship now, sir. I intend to come
  up astern of the hoy, range up on her larboard side at her speed and lay her aboard."
- he gives one back and keeps the other: "The helm is yours, sir; I keep the sails."
- he gives back all he held: "You have the ship, sir." Or, if he held one only: "The helm is
  yours, sir."

**Where it is said, and whether the game stops:**

- **Caused by the captain's order:** in the reply to that order, as its last sentence. "Match the
  hoy's speed, aye aye, sir. I make her four knots, steering W by N. I have the sails, sir."
  And: "Aye aye, sir. I leave off steering the hoy's course: the helm is yours, sir; I keep the
  sails." The captain has just spoken, so nothing stops.
- **The master's task is done and he hands back what he held** (the course is sailed, the mark
  is reached, the vessel he kept station on is gone): a report of its own, and **the game stops**
  under normal and aggressive auto-pause alike. Nobody is directing that part of the ship any
  more, and the captain must. "The course is sailed, sir. You have the helm: she steers W by N."
- **A step of a sequence the captain gave takes or gives back** ("wear, then keep station on the
  cutter"): a report of its own, and the game runs on. The captain ordered it.

It is not repeated while nothing changes.

### C2. He can be asked, and the god view shows it

- **The question:** "who has the helm?" (also "who has the con", "who has the sails", "who has
  the ship"). "The helm is yours, sir: W by N. I have the sails, matching the hoy's speed."
- **The status line** the REPL prints gains the same two facts, briefly.
- **The god view:** the Officers panel gains a line, "con: helm the captain (W by N); sails the
  master (the hoy's speed, 4.0 kn)". The frame gains `ShipFrame.con`.

### C3. Where it lives

One function in the crew layer, `conOf(crew)`, reads who holds the helm and who holds the sails
from the work in hand, and names that work. Nothing else decides it. The session compares it
before and after each order, as it already does for "I leave off"; the world step compares it
before and after each step for the report.

`people-aboard.md` has a step M4 that turns the rules of `issueOrder` into two tables: what each
piece of the master's work holds, and what each kind of order takes. M4 is put off until milestone
2 step 5. `conOf` is the first of those tables, read-only. This plan does not move the rules of
`issueOrder`; M4 still does that, at its time, and then `issueOrder` and `conOf` read one table
(the user's answer 1).

### C4. "Master, what are your intentions?"

The captain can ask what the master is about, at any time. The answer is built from the work he
has in hand and the stage it is at, and it is the same sentence he gives when he takes the ship.

- **Laying a vessel aboard:** "Sir, I intend to come up astern of the hoy, range up on her
  larboard side at her speed and lay her aboard." Later stages leave out what is done: "Sir, I
  intend to close her side and lay her aboard."
- **A station:** "Sir, I intend to keep station two cables astern of the cutter, turning where
  she turns." Closing: "Sir, I intend to close the hoy to one cable."
- **A vessel's course, her speed, or both:** "Sir, I intend to steer the hoy's course and hold her
  speed with the sails."
- **A speed of our own:** "Sir, I intend to hold five knots with the sails."
- **A course round marks:** "Sir, I intend to round the windward mark to larboard, then run for
  the finish."
- **Nothing of his own:** "I have no intentions of my own, sir: you have the ship. She steers W
  by N under topsails."

The question is understood by the offline lexicon in its several forms ("what are your
intentions", "what do you intend", "master, what are you about"). It is a question on deck, like
"what do you make of the hoy?": it costs no time and changes nothing.

## The keeper

### K1. "Match her speed" is her speed

The user's answer 3: matching speed sets the ship's speed to the vessel's and nothing more. Her
course is another order ("match course with the hoy"), and a place on her is another again ("keep
station on her beam").

- **Her speed through the water, as the watch has it.** Not her speed along our heading.
- **No distance is held.** Today he adds or takes off up to a knot to hold the distance between
  the ships as it was when he was told. That goes.
- **With an amount over or under** ("a knot over her") it is her speed and the amount, as now.

What follows from it: the watch's figure is good to a quarter of a knot when first given, so
under "match her speed" alone the frigate may slide along her side by up to eight metres a
minute. The captain corrects it with "half a knot over her" or gives the master a station. The
build measures the slide in the demo and says what it found.

### K2. Every ship has her tables before she is put into service

The user's answer 5: each vessel that sails has a full set of tables, built before she is used
and kept in the repository. Nothing is worked out in play.

The master's table of sail (`src/trials/sail-table.ts`) already says what speed each sail plan
gives the frigate on each point of sail in each force of wind. Two things change.

**Every class has one.** The frigate has a table and the cutter has none. The generator makes one
for every sailing class, and a test fails if any class has no table or a stale one. The hoy is
not a sailing class today: she is an object moved along a course at a set speed, with no rig in
the engine. When she or any other vessel becomes a sailed ship, the same test demands her tables.

**Each cell gains a ladder of spilling:** sets of sails shivering or aback, each with the speed it
gives and the helm it costs.

- **How a ladder is made.** Every combination of drawing, shivering or aback for the groups of
  sails the plan sets is sailed for five minutes with a helmsman. Those that need more than 10°
  of helm, or leave her under a knot, are thrown out. From the rest a ladder is picked from the
  fastest down: each step 0.3 to 0.7 knots slower than the last, and among those the one that
  changes the fewest sails from the step before.
- **The whole table:** every force from 1 to 11, every half point of sail, every plan she can
  carry in that force. A trial takes 13 ms and a cell up to 144 trials, so the frigate's table is
  about an hour of one processor's work; the generator spreads it over the machine's processors.
- **Between two forces** he takes the nearer ladder and scales its speeds by what the plan gives
  in the present wind, which the table already works out.
- **A stale table is refused** by the class fingerprint, and a test compares sample cells with
  live trials, both as for the table of plans today.
- **Sails that make no plan** (set by name, or one torn or lost) have no cell. He uses today's
  fixed ladder with one new rule: a step at which he sees more than 15° of helm carried for 20
  seconds is given up, and not used again until the course or the wind has changed by a point.
- **A sail he may not shiver** (the wind past its flogging limit, as now) rules out the states
  that shiver it.

**For the ship's company, later** (`ships-company.md`, the user's direction): the table is what a
perfect master knows. How reliably he reads it becomes one of his skills. A poorer master takes a
neighbouring cell, or a figure some way off the true one.

This is fault 7's mend and most of fault 6's. He never spills her into a state she cannot be
steered in, because no such state is on any ladder.

### K3. He goes to the set of sails the speed needs, and corrects only from what she does when steady

- **He keeps one number of his own: how she compares with his table.** It is the speed she is
  settling to, divided by what the table says for the sails as they are. It starts at one. He
  moves it only while she is steady: no sail being made or taken in, under 15° of helm on, and 25
  seconds since his last change reached the braces. Then, and only then, he uses her speed plus
  90 seconds of her acceleration as "what she is settling to". A turn, a change of sail and the
  first seconds after his own change no longer enter his judgement. That is fault 5's mend.
- **Asked a speed, he goes straight to the set of sails that gives it.** As many sails at once as
  that takes, not a step at a time.
- **Far from the speed he overdoes it and eases back.** Too slow, he fills more than holding the
  speed needs, by up to a knot and a half of the table's speed, and spills again as she comes up
  to it. Too fast, the reverse. He leads her by 40 seconds, using her acceleration only while she
  is steady. That is the fifth fault's mend.
- **He changes when another set would be nearer by 0.15 knots or more,** and not within 30
  seconds of his last change unless she is more than a knot and a half off.
- **A hand-over** from one speed order to the next goes on as built: the sails stay as they are
  and the new speed is judged at once.

### K4. When the sail plan is wrong for the speed

- **The plan suits** while the ladder under it, corrected by his number, reaches from half a knot
  under the speed wanted to the speed itself with all drawing. Then he changes no sail plan.
- **At the slow end of the ladder and still too fast:** less sail, by his table, as now.
- **At the fast end and too slow:** more sail, by his table, as now.
- **The rule "three steps spilled for three minutes, so shorten sail" goes.** It was a guard
  against canvas shaking uselessly. With ladders that keep her handy, spilled canvas is his fine
  control, and the sail plan is right when the speed sits inside the ladder.

### K5. What the player is told

- "I have the sails, sir", by C1.
- When a speed cannot be had with the helm in balance on the present course, he says so once, as
  he does today for "she has the heels of us": "I cannot hold her under four knots on this
  course and keep her handy, sir." It is rare: with the wind before the beam under topsails the
  ladder has four steps.
- The god view's keeper line shows the set of sails spilled, the speed his table gives for it,
  his number, and the helm the table says it costs.

### K6. What does not change

- **Laying a vessel aboard** (`src/crew/alongside.ts`) keeps its own ladder, which spills the lee
  side first for a reason of its own, and its own timing, settled by play in
  `alongside-by-hand.md`. Only its chase changes (P1). It should get the new judgement in a later
  step, measured against the hoy's par.
- **The watch,** the figure, the hand-over between speed orders.
- **The orders themselves.** No order is added or changed in meaning except "match her speed"
  (K1) and the question in C2.

## What the prototype measured

The prototype searched the 72 combinations live (about a second each time the wind or course
moved a notch) in place of a table, and judged as K3 and K4 say. K1 was in it in its first form
(her speed, and the frigate's place along her side held while within two points of her course);
the user has since settled on her speed alone. The con was not in it.

**A bench of speed changes.** The hoy trial's own gusty wind, topsails, one course, and a speed of
our own asked every five minutes: four knots, five, three and a half, four and a half, three.
Eight seeds, forty changes.

- **Time to come within a quarter of a knot:** 105 seconds on average. As built, 127.
- **How far she ran past the speed:** 0.27 knots. As built, 0.21.
- **How well she then held it** (root mean square error from 150 seconds after the order): 0.18
  knots. As built, 0.28.
- **Changes at the braces for each speed asked:** 6.6. As built, 5.3.

**The same bench with the captain altering course 25° two minutes after each order:**

- **Time to come within a quarter of a knot:** 114 seconds. As built, 135, and one change in
  forty never got there.
- **Past the speed:** 0.27 knots. As built, 0.25.
- **Held to:** 0.27 knots. As built, 0.40.
- **Changes at the braces:** 7.6. As built, 5.3.

**A higher speed after a hand-over** (the short script of `test/cli/watch-demo.test.ts`, "make
five knots" at 600 s while matching the hoy): from 4.03 knots she was at 4.78 after 45 seconds,
5.03 after 60, and 5.05 and 5.08 at 75 and 90. As built, from 3.7 knots: 4.1 after 90 seconds.

**The user's session** cannot be compared line for line. With the prototype the frigate did what
the orders said: "match speed" at 409.5 s gave the hoy's speed and not 2 knots, and "a knot over
the hoy" at 492 s was reached in 63 seconds where it took 166. She therefore came up with the hoy
much sooner than in the session, the later helm orders (given for a slower ship) steered her into
the hoy, and she struck her at 703 s. The master did warn at 683 s that she was coming up too
fast. So the session's figures at the pause mean nothing under the new keeper, and the demo for
this plan has to be a script written for it (K0).

**Par.** The hoy's par was in the same range at seeds 1 to 8 (765 to 920 s): the master lays her
aboard, which this plan does not touch. Following the cutter came to 41.7 to 53.5 minutes over
the eight seeds, where it is 42 to 56 as built. The station astern of the cutter, listed in
`CLAUDE.md` as kept loosely, uses this keeper; whether it is kept tighter was not measured.

**What the prototype did not settle.**

- **The overrun past a speed is no better** (0.27 knots against 0.21 to 0.25). The eagerness in
  K3 buys the 20 seconds and costs this. The build should try a longer lead before accepting it.
- **The hands are sent to the braces a quarter more often.** If that reads as fussy in play, the
  0.15 knots in K3 is the number to raise.
- **The helm in transitions.** The ladders are measured steady. While the yards are coming round
  from one set to the next the helm was seen at 30° for a few seconds. Whether that matters in
  play is for UAT.

## Effects on what is built

- **Golden hashes.** `ShipFrame.con` changes every hash, as the watch's field did. Before that
  field is added, K1 to K4 should change none of the twelve scenarios: their scripts ask no speed
  and name no vessel. K0 checks it.
- **Par.** The hoy's rises with the stern chase (P1), and the hoy's golden hash changes with
  it. The boat's moves with the keeper.
- **Tests that will change, and why.** `test/crew/speed-keeper.test.ts` (it tests the judgement
  by acceleration and the fixed steps); `test/orders/speed-handover.test.ts` and
  `test/orders/relative-speed.test.ts` (they read the step he is on); `test/cli/watch-demo.test.ts`
  (its figures); `test/cli/alongside-demo.test.ts` (edging in: the frigate will lie differently
  when the script's helm orders come); `test/orders/station.test.ts` (tolerances, which should
  tighten); every test of a reply to an order that changes who has the helm or the sails, which
  gains a sentence.
- **Help and the player guide.** A topic `con`; the station and speed topics; `station-keeping.md`
  and `god-view.md`; `commands.md` regenerated.
- **Other sessions.** `gunnery` and `gun-orders` are at work. This plan changes `src/crew/` and
  `src/orders/orders.ts` only by adding `conOf` and its calls, and changes the keeper's own files.
  It claims nothing exclusively.

## Work breakdown (test-first, in order)

- **K0, the baseline and the bench.** `./scripts/test.sh golden save`. The bench above as a
  script in `scripts/` beside `bench.ts`, printing the four figures, so every later step is
  measured the same way. A demo script for this plan: come up on the hoy's quarter, "match
  course and speed", edge in by hand, "a knot over her", "match her speed", lie alongside.
- **C1, the con said.** `conOf`. Tests: each order in the lists above leaves the helm and the
  sails with the holder listed; the reply carries the sentence when a holder changes and not
  otherwise; a route that ends gives the report and stops the game under normal auto-pause; a
  step of a sequence gives it and does not.
- **C2, asked and shown.** The question, the status line, `ShipFrame.con` and the Officers
  panel's line, with the frame's unit test and the browser test's line.
- **C4, his intentions.** The question in the lexicon; the sentence for each kind of work and
  each stage of laying aboard; the same sentence after "I have the ship now, sir".
- **K1, her speed.** Tests: 40° off her course he wants her speed; on her course he wants her
  speed and holds no distance; with an amount over, her speed and the amount.
- **K2, the tables.** The generator for every class, the frigate's and the cutter's tables, the
  test that every class has a current one. Tests: every state on every ladder sampled needs no
  more than 10° of helm in a live trial, and a 15° alteration either way is made within 60
  seconds; the steps run from fastest to slowest.
- **K3, the judgement.** Tests: asked a knot more with four sails spilled, he fills to the set
  the table gives in one change; a 25° alteration while he holds a speed causes no change at the
  braces during the turn; sail being set does not move his number; the bench's four figures, each
  no worse than as built and the time and the holding better.
- **K4, the sail plan.** Tests: holding four knots under topsails with the wind on the quarter he
  orders no change of plan; with the ladder at its slow end and her still too fast he shortens.
- **K5, the words and the god view's keeper line.**
- **P1, the stern chase.** Tests: in the chase he steers for the hoy as she is, not ahead of
  her; a script that steers the intercept and then says "lay the hoy aboard" finishes inside par.
- **K6, the documents.** Help, the guide, `commands.md`, the decision log, the handoff log,
  `CLAUDE.md` (the faults leave "Found and not yet mended"), the roadmap and `ships-company.md`,
  As built here.

## Par for the hoy: a stern chase (P1)

The user, 2026-12-07. Par is the master's own time for a trial, and today he sails the hoy's
trial well: in the chase he steers for where the hoy's quarter *will be* when the frigate gets
there, which is the shortest way.

- **He will steer straight for the hoy as she is,** and so come into her wake and catch her from
  astern. It is the simple, sure way, and it is longer.
- **A captain who works out the intercept** (steering for where she will be, the third side of
  the triangle) beats par by seeing it. That is the point: par should leave room for a tactical
  idea of the player's.
- **It is the master's way of laying a vessel aboard, in play and in par alike.** "Lay the hoy
  aboard" given from a mile off chases the same way. The captain who wants the shorter way steers
  it himself and gives the order when he is close.

The hoy's par will rise at every seed. The build measures by how much, and how much the
intercept saves.

**For the roadmap:** other trials should be looked at the same way, each for the idea that lets a
player beat the master. It is listed there under the work on making the game rewarding to play,
well down the list.

## The user's answers (2026-12-07)

1. **`conOf` now, M4's refactor at its own time.** Agreed.
2. **The words are the period's:** "the helm" (con and helm both mean the wheel and rudder), "the
   sails", and "the ship" for both. "I have the ship now, sir", then what he means to do. A new
   question, "Master, what are your intentions?" (C4). When the master hands the ship back
   because his task is done, the game stops, under normal auto-pause too (C1).
3. **"Match her speed" is her speed and nothing more** (K1). The plan had recommended that he
   also hold the frigate's place along her side while nearly on her course. The user's answer is
   the simpler rule: her course and a place on her each have their own order.
4. **A change of hands the captain's own order caused does not stop the game,** under any
   setting.
5. **Tables for every ship, built before she is put into service** (K2). Not worked out in play,
   and not a partial table. Later, the master's skill decides how reliably he reads them.
6. **Par for the hoy is a stern chase** (P1), so that a captain who steers the intercept beats
   it. Finding the like in other trials goes on the roadmap.

## As built

- **C1, C2, C3, C4 (landed 2026-12-07).** As planned, with these differences.
  - `conOf` takes the world and a vessel and lives in `src/orders/con.ts`, not the crew layer:
    "all sail she'll bear" is a standing order held on the vessel, which the crew layer cannot
    see.
  - What he takes is said straight after the order he reads back, before her figure or his plan.
    The sentence of intention follows "I have the ship now, sir" only where it adds something
    (see the decision log, "the con, as C1 to C4 were built").
  - The questions are parser intents read by the offline lexicon. Jev and the language model
    were taught them in the paid re-record of 2026-12-08 (the user's approval that day): Jev's
    verbs `ask_con` and `ask_intentions`, the model's kinds `ask-con` and `ask-intentions`, and
    `jev` and `model` lines in the fixture groups `ask-con` and `ask-intentions`. A question that
    Jev names as one of these with confidence is answered and not sent up the tiers as a question
    (`QUESTION_VERBS` in `src/command/decide.ts`), as "what do you make of her?" already was.
  - The answer to "who has the helm?" is "The helm is yours, sir; I have the sails. I intend to
    hold the hoy's speed with the sails." The plan's example gave the compass course as well;
    the course is in the status line beside it.
  - The captain's own tack, wear or heaving to now ends a course round marks. Before, it did
    not, and the list under "The idea: the con" was wrong about it.
  - Made fast alongside, the master gives back what he held in the same step as "Fast", so the
    game stops once.
  - Each kind of work has one sentence of intention; only laying aboard changes with its stage.
    A course round marks is said as the order was given ("sail the course", "round No. 1 to
    larboard"), not leg by leg as the plan's example had it.

- **K0 (built 2026-12-07).** The bench is `./scripts/test.sh keeper [course...] [--seeds 1,2]
  [--turns] [-v]` (`scripts/keeper-bench.ts`): the hoy's scenario under topsails, five speeds
  asked in turn on each of two courses at four seeds, forty steps in all, and the four figures.
  The demo is `test/cli/con-demo.test.ts`. The golden hashes of every scenario but the hoy's are
  as they were on `main`; the hoy's changed, as expected.

- **K1 (built).** As planned. The slide measured in the demo: under "match her speed" abreast of
  the hoy she moved along her side by under four metres a minute over five minutes.

- **K2 (built).** `src/trials/spill.ts` makes a ladder, `src/trials/sail-table.ts` the tables;
  `npx tsx src/trials/sail-table.ts [class id...]` regenerates them (about twelve minutes for a
  frigate on this machine, nine seconds for the cutter). Differences from the plan:
  - **Three classes have tables: the Apollo, the cutter and the Thames** (the *Circe*'s class,
    added by the gunnery work). `SHIP_CLASSES` in `src/ship/classes/index.ts` is the list a test
    checks; a new class without a current table fails it.
  - **A trial runs until her speed has stopped changing,** not for five minutes: some states take
    longer to settle, and most take less.
  - **A step must be steerable half a point either side of its point of sail.** A state is put
    on a ladder only if, on the points of sail beside it, she kept her course on it with 15° of
    helm or less. Without this rule the bench showed 33° of helm carried on a tabled step: a
    state can be in balance at one angle to the wind and far out of it six degrees away. A point
    of sail beside it on which she cannot sail at all (closer than close-hauled) is not counted.
  - **Handiness is tested for half a point, not for 15°.** A ladder belongs to its point of sail.
    For a larger alteration he reads the ladder of the new course. On every step sampled she is
    on a course half a point off within two minutes.
  - **Close-hauled, ladders are short** (none, one or two steps with the wind forward of six and
    a half points on the bow): there is little she can spill there and still be steered with the
    helm in balance. There the master works by eye, not by his table (K4 below).
  - **A plan's speed is now taken from its ladder's first step,** not from the table of plans.
    Found while building: the table of plans holds her head by force for five minutes from six
    knots, which in force 1 and 2 is not long enough for her to slow down. It reads a knot or more
    high there. It still judges what she can carry. **Not mended:** the table of plans itself.

- **K3 (built).** `byLadder` in `src/crew/speed-keeper.ts`. Differences from the plan:
  - **He allows for the wind he feels.** His number compares her speed with what his table gives
    for the wind of the last half minute, not for the mean wind (her speed goes as the wind to
    the power 0.85). It stands still while her speed is still changing fast. Found in a game: a
    gust of four knots held her three quarters of a knot fast for fifty seconds, his number went
    from 1.0 to 1.22, and he took in sail for it. The first mend stopped his number in every gust
    and lull and for 90 seconds after; the sea's wind is off its mean by an eighth as often as
    not, so that stopped it for good, and it was replaced by this.
  - **A tabled step can still be given up.** If she carries more than 15° of helm on a step for
    20 seconds on a steady course, he fills to the next step up and does not use that step again
    until the wind or the course has changed by a point. Not while the master himself is steering
    (keeping a station he cons): the helm she carries then is his own manoeuvring.
  - **The rule for a turn was not needed.** The plan's test (a 25° alteration causes no change at
    the braces during the turn) is met for a 40° alteration by the rule that his number moves
    only when she is steady.

- **K4 (built).** Differences from the plan:
  - **"The plan suits" is: its ladder has a step within 0.4 knots of the speed, and goes on down
    to half a knot under it.** A big plan's ladder has wide gaps low down (plain sail abeam in
    force 4 goes from 5.0 knots to 3.7 at one step). A speed in such a gap is not one the plan
    suits: after a minute of going from one step to the other he takes the plan his table gives.
  - **While sail is being made he still takes the work over** for the plan the speed needs: he
    has no canvas set to shiver yet.
  - **At the slow end, whole sails come in after 30 seconds,** for the plan whose ladder has a
    step for the speed, not down the plans one at a time.
  - **He does not reef to hold a speed while there is canvas left to spill.** When only a reef
    would go slower, he says how slow he can hold her and keep her handy, and goes **past his
    table**: he spills the sails its last step leaves drawing, in his old fixed order, and bears
    up to 25° of helm for it (15° on his table). He comes back to his table when the speed wanted
    is one its ladder reaches. A reef comes only when all of that is spilled and she has still
    been too fast for two and a half minutes. Found in games: he reefed half a minute after
    closing on the hoy as she got under way, the hands were at it for nineteen minutes, and she
    was left a mile astern; and in the sham fight he close-reefed the topsails as the enemy came
    up.
  - **Where the ladder has fewer than three steps he works by eye:** his fixed ladder, as before
    he had a table, with the same 25° of helm. He keeps to it while her head is within a point of
    where he took to it, because the next half point's ladder may have five steps and the one
    after it one. Found in the sham fight, standing on close-hauled ahead of the enemy: his sails
    were rearranged at each change of ladder, his number never settled, and she ran a quarter of
    a knot fast for forty minutes. Going from a step of his table to his fixed ladder he takes
    the rung that spills about as much canvas (the step's number in its ladder says nothing of
    that: taken for a rung, it spilled every sail at once).
  - **Tried and given up:** spilling past his table for three minutes before taking whole sails
    in, to spare the hands when the speed wanted dips for a moment. It bought nothing that could
    be measured.

- **K5 (built).** The words as planned (`SpeedBeyond` with `why: "handy"`); with a vessel,
  "We'll overrun the hoy, sir: I cannot hold her under three knots on this course and keep her
  handy." The god view's line: "the mizzen topsail shivered, the spanker spilled (step 3 of 9);
  his table: 4.5 kn, 3° of helm; his number 1.03".

- **The bench, as built** (forty steps; before is the fixed ladder on the same script):
  - Time to come within a quarter of a knot: 139 seconds (before, 137). Every step arrives.
  - How far she ran past the speed: 0.15 knots (before, 0.17).
  - How well she held it: 0.21 knots rms (before, 0.27).
  - Changes at the braces for each speed asked: 6.2 (before, 5.1).
  - The most helm seen at any moment: 35° (before, 23°). It is a peak in a change, not carried:
    a step that carries much helm is given up, by the rule above.
  - With a 25° alteration two minutes into each step: 140 seconds, 0.14 knots past, 0.29 knots
    rms, 6.9 changes.
  The prototype's figures were 105 seconds, 0.27, 0.18 and 6.6. The time is not met, and is no
  better than the fixed ladder's: the prototype's ladders were made for the one course it
  sailed. What the table buys is the speed held more closely and the helm in balance while it
  is held.

- **The trials that keep station.** Following the cutter at seed 1, the frigate was out of her
  station a minute and a half of the 18 minutes the boat led. The boat's par over eight seeds is
  42.8 to 54.7 minutes, mean 47.4 (before, 42.2 to 55.9, mean 47.5): still loose.
  - **The master's own run now heaves to when the cutter lies to, and recalls her once hove to**
    (`leadingOrders` in `src/exercise/par.ts`). Before, the recall went up at once and the master
    went on working up to his station on a boat that was coming back to him. How that ended
    turned on a few metres: at one seed in eight, with the keeper as it now is, he passed his
    station wide with too little way on to turn back for it and took two hours; recalled with
    way on, the boat stood off and once ran foul of the bow coming in again.
- **The sham fight** (landed by the gunnery work while this was built). Its demo script, as it
  first landed, kept station on the *Circe*'s beam at three cables from two miles ahead of her.
  That script measured at six seeds against the old keeper: the approach takes the same time (42 to 49 minutes); the fight after it took 21 to
  76 minutes against 10 to 36, and the script ended inside the time allowed at two seeds of six
  against four. The fight's own par (the master and first lieutenant's fight) is unchanged: over
  ten seeds 39.8 minutes on average against 38.1, within the scatter. Two things differ in the
  script's fight. His table's speeds are now honest, so "she has the heels of us" is followed by
  more sail where the old table said no plan was faster, and the hands were at sail work for 0
  to 22 minutes of the fight against 0 to 10 (sail work takes no hands from the guns in the
  engine). And a fight is decided by where each broadside happens to fall. The gunnery work has
  since changed its demo (seed 4, two cables, firing when the guns bear), and that test passes
  with the keeper as built.
  **For the gunnery work to decide:** whether the master may make and shorten sail of himself
  while the ship is in action, or should fight under the sail she has.

- **P1 (built), and what was not met.**
  - The chase steers for her quarter as it is, with no lead, and hands over to ranging up at
    200 m (it was 400 m while he steered to cut her off: from far out on her beam the ranging
    gave firm blows in three of eight cases).
  - **Laying a vessel aboard, he reads his table for her course,** not the course of the moment,
    and allows no more than three quarters of a knot for way that does not lie along her course.
    Found measuring the intercept: given the order from her beam he turned down for her quarter,
    read his table for that dead run, added four knots for the turn, and made all sail.
  - **The hoy's par did not rise.** Over eight seeds it is 12.8 to 16.2 minutes, mean 14.0
    (before, 12.8 to 15.3, mean 14.2). She starts four cables to windward of a hoy that starts
    from rest, so the stern chase is hardly longer than the intercept.
  - **The plan's test is not met: steering the intercept and then "lay the hoy aboard" does not
    reliably finish inside par.** Measured at eight seeds with three ways of handing over: the
    captain is within 150 m of her 75 to 120 seconds before the master's chase would be, at
    every seed (`test/exercise/hoy-intercept.test.ts` checks a minute or more at three seeds).
    The whole trial then finishes from two minutes inside par to three outside. What follows the
    chase (ranging up, closing her side, the grapnels) varies by more than that from run to run:
    a difference of one step in when the order is given moved the master's own time by a minute
    and a half. So par leaves room for the idea in the chase, and the close work takes it away
    again about half the time. Taking her by hand from the quarter does finish inside par
    (`test/cli/alongside-demo.test.ts`). **For the user to decide:** whether the hoy's trial
    should start further off, so that the intercept saves more than the close work varies; and
    whether the close work should be made steadier first (it keeps its own fixed ladder, K6).

- **T160, a sail plan named is the master's to keep (the user's UAT, 2026-12-20).** The user: "set fighting
  sails command or anything similar should not cede sails from the master: he should continue to adjust based
  on points of sail etc." Before, a plan named gave the captain the sails ("The sails are yours, sir.") and the
  master did nothing more with them until a new order.
  - **A plan named is a ceiling.** The master keeps the sails ("I have the sails, sir." when they change hands),
    with a new kind of sail work, `plan` (`conOf`, `src/orders/con.ts`). He judges the sail by point of sail
    and wind as under "all she'll bear" (`shiftSail`, `src/orders/officers.ts`), choosing only among the plans
    that set no square sail or studding sail above the ceiling and none reefed less than it allows
    (`withinCeiling`, `ceilingOf`, `sailCeiling` in `src/orders/judgement.ts`). The fore-and-aft sails, except
    studding sails, are his to set or take in freely. The state is `world.officers.carrying.ceiling`, with
    `plan` (the plan he has set under it) and `held` (sails the captain holds singly), set by `planNamed` and
    `sailsOrdered` in `src/orders/sails-kept.ts`.
  - **Asked his intentions:** "carry what serves her, and no more than topsails" (`src/present/con.ts`).
  - **He still offers more than the plan** (could-carry-more, and studding sails on a run under all plain sail),
    for that is the captain's choice. His other sail advice (studding sails forward of the beam, pressed hard)
    is not asked under a plan, for he acts on it himself.
  - **Station and speed orders take the ceiling** while it stands: `stationLimits` keeps only plans within it,
    and its floor is the ceiling when even the least of the station's plans is above it.
  - **A single sail ordered while he keeps the sails is the captain's:** "The fore course is yours, sir; I keep
    the rest." (`src/cli/session.ts`). `makeSail` (`src/crew/master.ts`) takes a list of sails to leave as they
    are. A course, topgallant, royal or studding sail taken in narrows the ceiling instead, and when the last
    course comes up its name becomes "fighting sail".
  - **With the sails the captain's** (no plan named, at a level's start), a single sail ordered leaves them his,
    as before. Hauling up the courses is a plan named even then: "make fighting sail" (read as the courses
    hauled up and the topgallants taken in) and "up courses" give the master the sails under fighting sail, as
    does his own haul-up under T137.
  - **What names no plan:** the master's own sail work on the ship (`make-sail` with `own`: bringing her to an
    anchor, shortening for a tow), which ends any plan the captain named; and a coded commander of ours in a
    match (`v.officer`), who chooses her sail at each decision as other ships' commanders do. Found by the area's
    tests: weighing after "anchor here" kept a bare-poles ceiling and she got under way under staysails alone,
    and a match fought with the officers on differed from one with them off.
  - **Two faults mended on the way, both found by the sail drill:** the master bent a spare of himself before he
    had reported the sail shot away (now `untold` holds it, as it held his offer, T81); and a spare bent for a
    sail split while drawing was set even when the captain had since named a plan without it (`aboveCeiling`,
    `src/orders/spares.ts`).
  - **Golden:** every scenario changes, for each script opens with "make plain sail", whose reply now ends "I have
    the sails, sir.", and the master shifts sail as she turns. Par, the master's own run, moves with it.
  - **Measured** (the first command, ruse and straight plans, seeds 1 to 20, umpires' damage, escorts
coordinated, `scripts/escorts.ts`, on main at 77d127c and with T160): by the ruse she won 14 of 20 (16 before),
    par 6 (6), our men out a mean of 26.1 (24.9); straight, 6 of 20 (8), par 0 (0), 39.3 (38.5). Of the 40 games 36
    are as before. The four lost (ruse seeds 1 and 8, straight 9 and 16) are the same fault in the scripted plans: they
    name fighting sail and then order her to close an escort. Before, the master made all sail of himself to close
    her; now fighting sail is his ceiling (the user's default 2) and the escort outsails her. A player hears why and
    can raise the sail; the scripts do not.
  - **Found by the measure and mended:** in those games he said "Furet has the heels of us, sir, under all the sail
    she'll bear", which was not so. Held by the captain's plan he now says "Furet has the heels of us, sir, under
    fighting sail, as you ordered. She'd carry all sail." (`heldByPlan`, `src/orders/judgement.ts`, added to his
    `SpeedBeyond` in `src/orders/world.ts`). The games are otherwise unchanged.

## Out of scope

- **Laying aboard on the new judgement** (K6).
- **M4** of `people-aboard.md`.
- **A sail plan between topsails and close-reefed topsails** ("fore and main topsails", topsails
  lowered on the cap). The ladders make it unnecessary for holding a speed. It may still be
  wanted for its own sake.
- **The officer of the watch and the first lieutenant taking the con.** Only the master does in
  the game as it is. `people-aboard.md` M3 and M5.
- **The lookouts as people** (`ships-company.md`), and the constants of K2 and K3 as the hooks of
  the master's skill, which that plan will read.
