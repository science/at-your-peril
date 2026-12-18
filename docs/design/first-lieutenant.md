# The First Lieutenant Notices: Objectives, Forecasts and Speaking Up

Status: L0 to L5 built (2026-12-04), with the god-view layers and a REPL demo. L6 waits for
milestone 3. After the user's review the same day, the master speaks of dangers on the course
(see "After review"), and every officer raises a matter again only by a coded rule. The user approved the plan and accepted all six
recommendations below. What changed in the building is under "As built". Builds on
`officers-who-notice.md` (built: findings, grace clocks, inquiries and answers), on the
prediction ghost in `src/inspect/predict.ts`, and on `command-system.md` Part 3 and step C9
(the master's reckoning).

## The captain's reply (2026-12-04)

The captain may answer more than yes or no, in his usual words or his own (Jev reads those,
given the officer's question): "I know it" (noted: the officer waits four times as long, and
only a worsening of two levels lets him speak sooner), "say no more of it" (never again about
this matter while it lasts), and "don't trouble me with such things" (nothing of that kind until
"speak freely"). The officer of the watch's cry is never silenced. Details in decisions.md and
`src/command/replies.ts`.

## After review (2026-12-04, the user's answers in `docs/review/wording-and-roles.txt`)

- **The master speaks of dangers on the course.** The 1808 Regulations (Master, art. XXVI) make it
  his duty to "represent to the Captain every possible danger" on the course. He now voices
  standing into danger, the wrong hand, finishing early, overstanding and losing the station. The
  first lieutenant keeps making no ground and the time allowed: the captain's purpose, not the
  ship's track. Only the speaker changed (`ROLE_OF` in `orders/lieutenant.ts`); the checks did
  not. The reckoning is now labelled the master's in the god view, since he kept the ship's
  reckoning in the period. The code's names (`lieutenant.ts`, `LieutenantState`) are unchanged.
- **The officer of the watch only cries out.** Article XIII lets him alter course to avoid danger
  without orders, but with the captain on deck and giving the helm orders, the captain has the
  deck.
- **Raising a matter again is a coded rule, not a judgement for Jev** (`REASK` in
  `orders/officers.ts`). A matter is a kind of finding plus what it is about: the buoy, the mark
  and the tack, or the sail plan proposed. After a no (or an order of the captain's own instead),
  the officer waits before raising it again. The wait depends on the nature of the threat, doubles
  with each further no, and stops at a cap:
  - danger to the ship: 2 minutes, doubling, at most 8;
  - harm to her sailing or gear (studding sails forward of the beam, headed): 10 minutes, at most 30;
  - strain on the spars: 5 minutes, at most 20;
  - more sail she could carry: 15 minutes, at most an hour;
  - the captain's objectives: once only.

  A matter grown a level worse may be raised again at once, though never twice inside a minute.
  The levels: danger inside 2 minutes of contact; the last 90 seconds before a wrong-hand pass,
  an early finish or a lost station; each point and a half further past the lay line; the time
  allowed exceeded by 10, 20, 40 minutes and so on; spars straining, then near breaking. The
  memory outlives course changes and new orders, so changing course and back does not undo a no.
  A matter gone for a while is forgotten (5 to 30 minutes by nature; the time allowed never, in
  a trial), and if it comes back it is new. A yes closes it at once. Martial threats (milestone
  2) should be once only, escalating only past what the orders contemplate: being in range of
  guns the captain was ordered to engage never escalates.
- **Speech in the period's words** (`docs/references/period-language.md`), chosen line by line by
  the user. A proposal of a ship movement is "Shall we...?"; the first lieutenant proposing that
  the master con her names him ("Shall the master sail the rest of the course, sir?").

## As built (2026-12-04)

The plan held. These are the places where playing it showed something better:

- **Danger is judged on the closest approach, not on a forecast touch.** His reckoning runs on
  its own guessed gusts, so a pass that touches in the true future can clear by a few metres in
  his. He calls danger when his track comes within 12 m of an object's edge
  (`DANGER_CLEARANCE`). The officer of the watch's cry still needs the dead-reckoned course to
  touch.
- **Dead reckoning serves only the officer of the watch's cry.** The first lieutenant uses the
  cloned run-ahead alone. It is made on a new order or a material change (a new sail plan, a
  manoeuvre finished, a contact, a change in the wind's force), then once a game minute. While
  she sails within 50 m of what he reckoned, he keeps the old reckoning for up to three minutes.
  With nothing in the sea within reach of six minutes' sailing, he makes none at all.
- **The wrong hand is read from the geometry of his forecast,** not only from the course's own
  WrongSide event. A ship that passes a mark and sails on never crosses the rounding ray, so the
  event never fires. He finds where his track passes nearest the mark (within 4 cables), and
  which hand the mark is on there. Two bugs were found by playing it. Mixing her true position
  with his forecast track swung her direction the wrong way abeam of the mark. A pass closer than
  24 m is too close to call either side, and is left to the danger check.
- **A mark still to be rounded is answered by rounding it.** When danger comes from a mark of the
  course, he proposes the master take her round it on its proper side, not an alteration of a
  point that might leave it on the wrong hand.
- **He kept his own memory of what he had raised,** cleared by a new order or the next leg.
  Superseded after review by the shared per-matter memory and the re-raise rule above.
- **Overstanding answers "not making ground" for that board.** A captain who said no to going
  about has heard that she is sailing away from the mark; he is not told it again in other words.
- **The estimate of the finish** reads the master's sail table and was calibrated against the
  master's own runs: a beat at 62% of the speed the table gives close-hauled, and 45 seconds plus
  a second per degree turned for each rounding.
- **With nothing to propose, he remarks.** The time allowed under the master's conning, with all
  the sail she can carry already in force, gets a Remark event (significance 1), not a question.
- **The code layout:** `orders/lieutenant.ts` beside `orders/officers.ts`, rather than splitting
  `officers.ts` into a folder; the two are about 300 lines each.
- **Cost:** with the captain conning in a trial, the game runs at about 1,500 game seconds per
  wall second on the dev VM (×100 needs 100), against 5,000 with the officers off. The slowest
  single step, when a reckoning is made, takes about 90 ms.

## The idea (the user's direction)

The master notices how the ship is *sailing*: the sail set, the trim, a course inside the wind.
The first lieutenant should notice something different: whether what the ship is doing will get
the captain what he wants. The user's examples:

- She is on a course that will strike a buoy. A trusting, respectful, competent first lieutenant
  makes a gentle remark about it before it happens.
- Longer-range, strategic problems are pointed out too, and they may stop a running clock.

The game can already do the hard part. It can run a copy of the world ahead (the god view's
ghost). It knows the captain's objectives: the trial's course, its time allowed, the orders in
force. It knows the things nobody wants, such as a collision. So the first lieutenant, as an
agent, can forecast, compare the forecast with the objectives, and speak when they part.

The user also asked whether Jev could help, by being asked "should a competent first lieutenant
care about this?". That has its own section below. The short answer is yes, but first as a tool
for calibrating the coded rules, and only later inside the running game.

## Who notices what

The Royal Navy's first lieutenant was the captain's second in command. He ran the ship's
internal organisation and her people: the watch, quarter and station bills, the state of the
ship, the training of the gun crews, the boats. He was the officer most likely to look at the
whole picture on the captain's behalf. Whether he also kept a watch in a frigate of 1800 varied.
That, and the exact division of duties, are to be checked against Lavery's *Nelson's Navy* and
Rodger's *The Wooden World* before the period wording is written. Two web searches on
2026-12-03 found nothing reliable on it.

So that the three officers do not trip over each other, each has his own question to answer:

- **The master: is she sailing well?** Sail, trim, a course inside the wind. Built.
- **The officer of the watch: what is happening now?** Wind shifts, strain, sails aback,
  touching a mark. Built. He gains one new report: a cry at close quarters (below).
- **The first lieutenant: will this get us what the captain wants?** He compares the forecast
  with the objectives, and later he speaks for his own department, the people and the guns.

### Collisions: the one place two officers speak

A collision has a long-range side and a short-range side:

- **The first lieutenant forecasts it,** minutes ahead, while there is time to alter course
  calmly: "No. 2 is fine on the starboard bow, sir. On this heading I make it we'll pass very
  close aboard her, perhaps touch. Shall I have the master take her round to larboard?"
- **The officer of the watch cries out at close quarters,** under a minute from contact, whatever
  anyone has said before: "Buoy close aboard on the starboard bow, sir!" This is significance 3,
  so it stops the clock at every rate. It is the "hard floor of coded interrupts" from
  `officer-agents.md`: a safety net that no officer's character can remove later.

This follows the user's example and keeps the period's logic: the man on deck shouts about what
is about to happen; the second in command thinks ahead.

## What a first lieutenant should notice

Each item names what he notices, how the code detects it, what he would propose, and how loudly
he says it. "Ask" means an inquiry: significance 2, which stops the clock at every rate, with a
yes-or-no question and a typed proposal, exactly as the master's inquiries work now. "Mention"
means a remark at significance 1, like the officer of the watch's one-point wind shift. It stops
the clock only at ×1 and ×5, and asks nothing.

### Now: sea trials against fixed marks (can be built at once)

1. **Standing into danger.** The forecast shows her hull touching a buoy, mark boat or other
   object. Detection: a contact in his forecast run (see "The reckoning"), or a straight-line
   closest approach inside her half-beam plus a margin. Proposal: if the object is the next mark
   of the course, "round No. 2 to larboard" (the master's route, which keeps clear). Otherwise
   the smallest alteration, one or two points to either side, that his forecast shows clearing
   it. Level: ask.
2. **The next mark on the wrong hand.** The forecast track passes the next mark on the wrong
   side: the trial's own string rule (`core/marks.ts`), run on the forecast. Proposal: "round
   No. 1 to larboard". Level: ask. Today `WrongSide` fires only after the fact.
3. **The finish line, or a gate, with a mark not rounded.** The forecast crosses the finish with
   a leg undone (`FinishEarly` in the forecast). Proposal: make for the missed mark. Level: ask.
4. **Overstanding the lay line.** Beating to the next mark, she has stood on past the point
   where the other tack would fetch it. Every minute more is ground lost. Detection: geometry,
   from the master's own lay-line rule (`crew/master.ts`, the made-good angle from the ship's
   polar), with a margin so that a board ended a little late is not remarked on. Proposal: tack,
   or "make for No. 1" to hand the beat to the master. Level: ask.
5. **Not making ground toward the objective.** With a trial under way, her speed made good
   toward the next mark has been poor or negative for some minutes under the captain's own
   orders. Examples: a course order left standing after the mark was passed; hove to with the
   clock running; reaching away on the wrong leg. A proper board of a beat is excluded, since it
   makes ground to windward even though it points away. Detection: speed made good toward the
   mark, against the best the ship could make toward it (from the sail table: speed at each wind
   angle, times the cosine of the angle to the mark). Proposal: make for the next mark. Level:
   ask.
6. **The time allowed at risk.** His estimate of the finishing time (time so far, plus
   penalties, plus the rest of the course at the best speed made good on each leg) is beyond the
   time allowed. Proposal: "sail the course" (the master's route), or "make all sail she can
   carry" if she is under less sail than the trial allows. Level: ask, once per trial, and again
   only if the estimate gets worse by a clear step (say ten minutes). This is the user's "longer
   range strategic issue that interrupts a running clock".
7. **Losing the station** (the bring-to trial). The forecast shows her drifting out of the
   station circle within a few minutes. Proposal: bring to again by the mark boat. Level: ask.

**What he leaves alone at the baseline.** While the master is conning her on a route order
(`make for`, `round`, `sail the course`, `bring to`), the first lieutenant does not second-guess
his pilotage, since a competent master sails every trial cleanly (that is how par is made).
Checks 1 to 5 apply under the captain's own helm orders: `steer`, `full and by`, `tack`, `wear`
and `heave to`. Check 6, the time allowed, applies under any order, since it is about the
captain's objective and not about anyone's steering. A lesser master, in the crew RPG, can make
mistakes the first lieutenant then catches.

### Milestone 2: other ships and the guns

- **Risk of collision with another ship:** closest approach and the time to it, from the
  *perceived* contact (her estimated course and speed), not the truth. "She'll pass close under
  our bows, sir."
- **A chase that cannot be caught before dark,** or before she reaches a friendly port: the
  speed difference from the contact estimate, against the hours of daylight left.
- **Losing touch with a contact:** the forecast takes her out of sighting range.
- **Giving up the weather gauge** to an enemy, or an order that puts the engaged side to leeward
  in a breeze where the lower-deck ports would be awash.
- **His own department:** guns loaded for hours in wet weather; the people at quarters for a long
  time; the boats.

### Milestone 5: Admiralty orders and a cruise

- **A rendezvous at risk:** his estimate of the arrival time against the date in the orders.
- **Leaving the cruising ground** the orders assign, or standing into neutral waters.
- **An action the orders forbid,** or one they require: "Our orders are to avoid action until
  the convoy is safe, sir."
- **Sea room and a lee shore,** a falling glass, nightfall before a passage is made, the tide
  about to turn against her. These need land, tides and weather in space and time.
- **The people:** the watch on deck for too long, all hands called too often, dinner missed,
  the sick list, water and provisions in days, grievances. These need the crew condition model of
  milestone 3.

## Objectives: what "the captain wants" is in code

The checks above all compare a forecast with something. That something needs a single home,
so that new objectives arrive as data and not as new special cases. Proposed:
`src/orders/objectives.ts`, a pure function from the world to a list of objectives.

Each objective has:

- **a source:** the Admiralty (later), the trial's terms, the captain's orders in force, his
  standing orders, or plain seamanship (the things nobody wants);
- **a kind:** finish the course, round the next mark on its side, finish within the time allowed,
  keep station, reach a point, avoid contact, and later keep the rendezvous, stay on the cruising
  ground, keep the convoy;
- **a measure of progress,** where one makes sense: distance to the next mark, the speed made good
  toward it, the estimated finishing time;
- **the forecast events that mean it fails:** `ContactStarted`, `WrongSide`, `FinishEarly`,
  `TimeExpired`, `StationLost`, and later the milestone 2 events.

Today the sources are the exercise in `world.exercise` (course, sail terms, time allowed, par)
and the orders in force. Seamanship objectives are always present: no contact, no spar carried
away. The captain's *stated purpose* ("I mean to pass close to No. 2 to save time") would be a
further source, once the command system reads purposes (`command-system.md`, worked example).
Until then, his answer "no" to an inquiry is the only way to say "I know, and I mean it".

The god view shows the objectives with a state for each: on track, at risk, or failing.

## The reckoning: the first lieutenant's forecast

### He must not see the true future

The god view's ghost (`predict.ts`) clones the world *with its random stream*. Because the
whole simulation is deterministic, the ghost shows exactly what will happen, every gust
included, if no new order is given. That is right for a development view of the truth. It would
be wrong for an officer. He would always be right, he would know the timing of each gust, and
there would be nothing for a better or worse officer to be better or worse at.

So the officer's forecast, called **the reckoning** here, clones the world but gives the copy
**its own random stream**, seeded from the game time (never drawn from the world's stream). The
copy's gusts are plausible but not the real ones. The rest is as he would know it: his own ship
exactly (position, heading, sail, orders), the marks he can see, the mean wind. When milestone 2
brings other ships, they enter his reckoning from the captain's perceived contacts, not from the
truth, as `command-system.md` Part 3 already requires.

Two consequences, both wanted:

- **His forecast can be wrong.** A buoy he expected to clear by 15 m may be touched after a
  gust. The officer of the watch's close-quarters cry is the safety net for that.
- **It is still exactly reproducible.** The seed comes from the game time, so a replayed command
  log produces the same reckonings, the same remarks and the same moments. The world's own stream
  is never touched, so forecasting cannot change history. A test pins both.

The god view can then show the two side by side: the ghost (the truth) and his reckoning (what
he believes). Where they part is what fog of war means for this officer. That is useful in UAT,
and it is the measure for the crew RPG, where a lesser officer's reckoning is cruder: a shorter
horizon, or only straight-line dead reckoning.

### Two tiers, to keep the cost down

Measured on this VM on 2026-12-03, a ten-minute forecast of a trial world takes about 127 ms
(about 9,500 steps a second; the cloud container measured 18,000). Forecasts must be scheduled
in game time, not wall time, or the game's history would depend on the time compression. At
×100, a full forecast every 30 game seconds would use about 40% of a core. So the reckoning has
two tiers:

- **Dead reckoning, every few seconds of game time, almost free.** The ship's present course and
  speed projected in a straight line, against each object's position: the closest approach and
  the time to it. This is how a real officer judges a risk of collision: the bearing steady and
  the range closing. It covers checks 1 and 4 under course orders, and the officer of the watch's
  close-quarters cry.
- **The run-ahead, about once a game minute, and at each material change.** A cloned world on
  its own seed, officers switched off in the copy (no forecasts within forecasts), six minutes
  ahead: about 76 ms. Its events and track feed checks 1 to 3 and 7, where the course will curve:
  a tack in hand, a wear, a route. To save more, a run-ahead is skipped when she is still within
  about 50 m of where the last one put her and nothing material has changed. That decision reads
  only the world, so it stays deterministic.

At ×100 that is about 13% of a core at worst. At ×20 it is under 3%. The time-allowed estimate
(check 6) needs no run-ahead: it is arithmetic on the course's legs and the sail table.

### By what the watch knows (built 2026-12-17: the rule above, carried out)

The section above says that other ships enter his reckoning "from the captain's perceived contacts,
not from the truth". Until now they did not. Two leaks of truth were found while the suite was being
made quicker (decisions.md, 2026-12-17):

- **Her true orders.** In the copy each other ship stood on under the orders she really had, from her
  true position, course and speed, her crew and helm worked as in the world. Her commander gave no new
  orders in the copy, so the reckoning did not know what she would decide. It did know what she had
  just decided, the moment she decided it.
- **Her orders as his signal to reckon again.** He reckoned again whenever the world's order counter
  moved, and every ship's orders move it. So he re-reckoned the moment the enemy gave an order. In the
  sham fight's demo the *Circe* gave 228 orders in 84 game minutes, and 77 of his 93 reckonings were
  made for an order.

Both are mended (decisions.md, 2026-12-17):

- **Other vessels move as our watch knows them.** In the officer's copy (`reckon`, not the god view's
  ghost) each other vessel stands on in a straight line at the watch's figure for her course and speed
  over the ground, from where the watch reckons she is (`reckonedPlace`). Nothing aboard her is worked:
  no helm, sails, commander or guns.
  - In sight but with no figure yet (the watch needs 45 seconds or more of sightings): she starts where
    she is seen, and stands on at the book's last figure for her if it has one, or lies still.
  - Lost to sight: she starts where she was last seen and **drifts on by the last figure for her**: he
    takes her to have stood on. With no figure, she lies where she was last seen.
  - Never seen by our people: she is not in his reckoning.
- **He reckons again on our own orders only:** each ship counts the orders given to her
  (`Vessel.ordered`), and he watches ours. Her alterations reach him as the watch sees them: when her
  track leaves his reckoning's by more than 50 m (checked after 60 s), or when the reckoning is 180 s
  old.

**What it changed, measured:**

- The golden check moves in one scenario of 21: the sham fight. Only its frames change (the reckoning's
  track, drawn by the god view). Every printed line is the same.
- In the sham fight's demo he reckons 22 times instead of 93. Of those 22, one foresees something
  different: 701 s into the game, the new reckoning foresees that the master cannot match her speed (`SpeedBeyond`).
  The old reckoning, sailing her true helm, did not. Where our ship ends each reckoning differs by 62 m
  at the median and 582 m at most.
- The boat trial: 23 reckonings, none different. The first command: none at all, since he reckons only
  with marks or a hoy in reach.
- His warnings are about marks, the hoy and the course. Another ship changes them only through our own
  track when our orders follow her (keep station, chase, intercept). So a warning comes later, or
  differs, only when she alters course while we follow her near a mark. Then he sees it 45 seconds or
  more later, when the watch's figure catches up, instead of at the moment of her order.
- The lieutenant's tests, his corpus, the REPL fight and boat demos and the matches all pass unchanged.
- The cost: the sham fight's profile case runs in about half the time of the gun-free reckoning
  (13.5 s to 6.5 s, on a loaded machine), and about a third of the time it took before either change.
  Trials with no other ship are unchanged.

## When he speaks

He reuses everything the master's inquiries already have: findings with a nature, grace clocks
from the latest material change, one inquiry at a time, yes, no or a new order as the answer,
and no repeating himself except as the re-raise rule allows ("After review"). What differs is
the timing, because his findings are about the future:

- **Standing into danger:** he speaks when his reckoning puts contact within 3 minutes, provided
  the captain's latest order is at least 20 seconds old, which gives the captain the chance to
  see it himself. Under 90 seconds he does not wait at all. Under about 45 seconds the officer of
  the watch cries out instead, at significance 3.
- **Wrong hand, finishing early, losing the station:** when the forecast failure is within 5
  minutes, and the finding has held for 1 minute since the latest material change.
- **Overstanding, not making ground:** 2 minutes and 3 minutes respectively, from the later of
  the material change and the finding first appearing. A deliberate board sometimes stands on
  past the lay line, and a captain deserves the benefit of the doubt for a minute or two.
- **The time allowed:** once the estimate has stood beyond the time allowed for 5 minutes.

The priority between officers, when two are due together: danger first, then the master's harm,
then the first lieutenant's objectives, then strain, then opportunity. `Officers.inquiry` is
already a single slot shared by all roles, so this is a change to the sort order.

### How he says it

Gentle, respectful, with the facts in words rather than numbers, and with a proposal. The words
as built, after the user's review:

- Master: "No. 2 is two points on the starboard bow, sir. As she lies, I fear we shall pass very
  close aboard of it, and may touch it. Shall we take her round it, leaving it to larboard, sir?"
- Master: "I believe we have stood on a little too far, sir. She would fetch No. 1 on the other
  tack now. Shall we go about, sir?" Then, as she stands on: "We have stood on too far", and "We
  have stood on a great deal too far, sir. She would have fetched No. 1 on the other tack long since."
- Master: "As she lies, sir, we shall leave No. 1 to starboard, and our orders are to leave it to
  larboard. Shall we take her round it, leaving it to larboard, sir?"
- First lieutenant: "Time is against us, sir. At this rate I fear we shall be outside the time
  allowed by a quarter of an hour. Shall the master sail the rest of the course, sir?"
- First lieutenant: "We gain nothing on No. 3, sir: she's hove to, and the clock running."

The prompt names the question, as now: `⚑ Shall we go about? (yes; no; or a new order)`.
"I know", "I mean to" and "very well, I see it" join the no-answers.

## Where Jev fits: "should a competent first lieutenant care about this?"

Jev answers closed questions about a described situation, with probabilities, in about 80 ms
for a fraction of a cent (`docs/references/jev.md`). It cannot do arithmetic and should never see
raw numbers. The coded reckoning does the arithmetic. The question "is this worth the captain's
attention?" is a judgement over facts, and that is Jev's strength. There are three ways to use
it, in the order I recommend.

### 1. A calibration corpus, at design time (recommended first)

This is how the command system was built: a fixture of cases, answered once by the paid tiers,
recorded, and replayed offline.

- **Generate situations** from seeded runs of every trial. Some come from scripted mistakes
  (steering at a buoy, overstanding, heaving to with the clock running), some from random play
  with the god view's orders, and some from moments with no finding at all, so that the corpus
  also holds things a competent officer would leave alone.
- **Write each as Jev would read it:** compact, qualitative, and only what the first lieutenant
  knows. For example:

      Role: first lieutenant of a frigate; a competent officer who trusts and respects his captain.
      Situation: a sea trial, windward and leeward; fourteen minutes in; next mark No. 1, to be
        left to larboard; well inside the time allowed so far.
      Orders in force: the captain ordered full and by on the starboard tack three minutes ago.
      What he has noticed: she has stood on past the lay line for No. 1. Tacking now would
        fetch it; every minute more on this tack loses ground.
      The captain: declined the master's advice once in the last quarter of an hour.

- **Ask atomic questions:** a yes-or-no ("a competent first lieutenant would bring this to the
  captain's attention now"), an urgency scale (leave it; mention it; ask now; urgent), and a
  choice of how to put it, with the option order controlled for Jev's lean toward the first
  option. Ask Claude the same questions for comparison.
- **The user labels a sample** in the same file. Where the user, Jev and Claude disagree, that is
  where the coded thresholds or the list of checks are wrong.
- **The result tunes the coded rules:** the grace periods, the margins, the 3-minute warning,
  which checks exist at all. A test then holds the coded baseline to the labelled answers, offline
  and free, as the commands fixture holds the parser.

Cost: a few hundred situations at about 1,500 tokens each is about two cents of Jev and a few
dollars of Claude Opus. It is a paid live run, so it needs the user's approval before it runs.

### 2. At run time, for character (milestone 3, with the crew RPG)

Whether an officer speaks, how soon and how bluntly is the crew RPG's first lever. Here Jev
decides, at a decision point, with the officer's traits and his history with the captain in the
state, and his answer is sampled with the seeded RNG (rule 1 of the decision specs in
`officer-agents.md`). The coded baseline stays as the fallback and as the reference every trait
is measured against.

This needs the cross-cutting thread "replays with AI in the loop" (`roadmap.md`): each provider
answer is stored in the command log, so that a replay is exact without calling Jev again. It also
needs a rule for time: the decision resolves at a fixed game-time delay after the finding comes
due, and the clock waits for the answer if it is late, so history never depends on network
latency.

### 3. Not as the baseline's gate

Making the competent baseline ask Jev before every remark would make it depend on a paid
service, on keys and on network latency. Offline play and the free test suite would lose it. The
coded checks, tuned by the corpus, are the baseline. Jev's place is in calibrating it and,
later, in giving officers character.

## The god view

- **Objectives,** in the officers panel: each with its source and state (on track, at risk,
  failing), and the estimated finishing time against the time allowed and par.
- **His reckoning on the chart:** a second ghost track in its own colour beside the true ghost,
  with a marker where it forecasts a contact or a wrong-side pass. (Built: the track, and a ring
  where it passes close aboard. A marker for a wrong-side pass is not built.)
- **His findings,** with their clocks and proposals, in the same list as the master's, labelled by
  role.
- **A flag** where each of his inquiries was raised, as the master's are now.

## Where the code goes

Following the layer rule (`test/architecture.test.ts`):

- **`orders/reckoning.ts` (rank 4, new):** clone and run ahead on the officer's own seed;
  dead reckoning against objects. This is `command-system.md` step C9's "run-ahead moved down a
  layer". `inspect/predict.ts` (rank 6) keeps the true ghost, built on the same code with the
  world's stream.
- **`orders/objectives.ts` (rank 4, new):** objectives from the exercise and the orders in force.
  It may read `exercise/` (rank 4) and the sail table in `trials/` (rank 4).
- **`orders/officers.ts`:** grows a role. It is already 270 lines, so it splits into a folder:
  the shared machinery (findings, clocks, inquiries, answers) and one module per officer.
- **`orders/world.ts`:** the officer of the watch's close-quarters cry beside `watchFor`.
- **`present/text.ts`:** "First lieutenant:" joins the role names, with his templates.
- **`inspect/frame.ts`, `tools/viz`:** the objectives and the reckoning.
- **`test/fixtures/` and a corpus script (step L5):** the situations and their recorded answers.

## Work breakdown (test-first, in order)

Each step lands green, with its god-view layer and a REPL demo script, and is pushed.

- **L0, the reckoning.** `orders/reckoning.ts`. Tests: a reckoning never changes the world (the
  same test as the ghost's); the same world at the same time gives the same reckoning; it differs
  from the true future in its gusts; officers are off in the copy; dead reckoning finds the
  closest approach to a buoy dead ahead and to one on the bow. God view: the reckoning track
  beside the ghost.
- **L1, objectives.** `orders/objectives.ts` and the time-allowed estimate. Tests: each trial
  gives its objectives; the next mark advances as marks are rounded; the estimate at the start of
  each trial is near par; hove to, it grows. God view: the objectives list.
- **L2, danger.** The first lieutenant's standing-into-danger check, its proposal, and the officer
  of the watch's close-quarters cry. Tests: steering straight at No. 1 in the out-and-back trial
  brings his inquiry about 3 minutes out, and "yes" rounds the mark with no contact; "no" brings
  the officer of the watch's cry under a minute out, at significance 3; under a route order he
  says nothing. Demo below.
- **L3, the course.** Wrong hand, finishing early, overstanding, not making ground, losing the
  station. Tests: one scripted mistake for each, and the master's own par run of every trial
  raising no finding at all (the guard against nagging).
- **L4, the time allowed.** The once-per-trial inquiry and its repeat on a clear worsening.
  Tests: heaving to for twenty minutes mid-trial raises it; a par-pace run never does.
- **L5, the calibration corpus (paid; needs the user's approval).** The situation generator, the
  qualitative writer, recorded Jev and Claude answers, the user's labels, and the offline test
  that holds the coded baseline to them.
- **L6, character (milestone 3).** Jev at run time with recorded answers in the command log,
  together with the first officer traits.

## Demo (as built; `test/cli/lieutenant-demo.test.ts` plays it)

    npm start narrows
    steer 132                      straight down the line of buoys, at No. 1
    wait 15                        about three minutes out:
        Master: No. 1 is right ahead, sir. As she lies, I fear we shall run on board of it.
        Shall we take her round it, leaving it to larboard, sir?
        ⚑ Shall we round No. 1 to larboard? (yes; no; or a new order)
    no                             Aye aye, sir.
    wait 15                        two minutes out, a level worse, he warns once more
    no                             Aye aye, sir.
    wait 15                        under a minute out, the officer of the watch:
        No. 1 close aboard, right ahead, sir! Her course will touch it.
        ⚑ Your orders, sir?
    round no. 1                    the master takes her round, and nothing is touched

    (Or "yes" at the first question: the master rounds No. 1 clear.)

    npm start windward-leeward
    make sail all plain sail
    full and by on the starboard tack
    wait 15                        she stands on past the lay line for the gate:
        Master: We have stood on too far, sir. She would fetch the gate on the other tack now.
        Shall we go about, sir?
    no                             Aye aye, sir.
    wait 10                        only if she stands on a good deal further does he speak again
    heave to
    wait 15                        hove to, the clock running:
        First lieutenant: We gain nothing on the gate, sir: she's hove to, and the clock
        running. Shall the master sail the rest of the course, sir?
    yes                            Sail the course, aye aye, sir.

The god view shows his reckoning as a dashed violet track ahead of the ship, with a ring and a
label where it passes close aboard something, and his objectives at the top of the officers
panel.

## The calibration corpus (L5, offline part built)

    npx tsx src/cli/lieutenant-corpus.ts generate    free: writes test/fixtures/lieutenant/situations.jsonl
    LIVE_JEV=1 npx tsx src/cli/lieutenant-corpus.ts jev    paid: asks Jev about what is not recorded
    npx tsx src/cli/lieutenant-corpus.ts report      compares the coded rules, Jev and your labels

- **The situations:** eight scripted runs (`SCENARIOS`): mistakes (steering at a buoy, the wrong
  hand, overstanding, hove to with the clock running) and good sailing (a proper pass, the master
  sailing two courses). Each run samples the moment he asks, the moment a finding first enters
  his mind, and every two minutes between. The captain answers no to every question, so the run
  stays on its script. The first generation has 171 situations: 9 where he asked, 82 where he had
  something in mind and was waiting, and 80 where he saw nothing.
- **The words Jev reads** (`src/present/situation.ts`): six short fields (his role, the trial and
  its clock, the orders, how she sails, what he has noticed, how the captain has taken advice
  lately). There are no figures at all: times are "a few minutes" or "about a quarter of an
  hour", and buoy numbers are spelled out.
- **The questions:** two yes-or-no questions, "would a competent first lieutenant bring this to
  the captain's attention now?" and "does this need the captain's attention at once?". Answers
  are filed in `test/fixtures/lieutenant/jev.json` under a hash of the exact request, as the
  command system's recordings are.
- **Labels:** set `"label": "raise"` or `"leave"` on any line of `situations.jsonl`.
  Regenerating keeps them.
- **Run with Jev (2026-12-04):** the corpus now has 88 situations and four verdicts (asks now;
  waiting out his grace; already raised and told no; nothing to raise). Rules and Jev agree on
  76%, and on at least 90% where the rules are clear; `test/cli/lieutenant-jev.test.ts` holds that
  and checks every situation has a recorded answer. The disagreement left is whether to raise a
  matter again after the captain's no. The run also found two bugs, fixed: a no about one buoy
  silenced warnings about the next, and two findings blinked at their thresholds.
- **After review (2026-12-04):** matters already put to the captain are no longer sampled: the
  re-raise rule decides those. The question asks about "a competent officer in his place", since
  the master now speaks of the course. The regenerated corpus has 73 situations (21 asks, 18
  waiting, 34 nothing seen). Rules and Jev agree on all 73. Jev's mean care is 0.76 where he asks,
  0.70 where he is waiting, and 0.20 where there is nothing. The close calls (care 0.51 to 0.57)
  are nearly all the first lieutenant's "no ground made".
- **The user's labels:** `npx tsx src/cli/lieutenant-corpus.ts review` writes
  `docs/review/lieutenant-labels.txt` with only the situations worth the user's time: Jev unsure
  (care 0.3 to 0.7), Jev and the rules at odds, or Jev not asked (16 of 73). `review --all` lists
  every one. `import` reads labels and notes back. The test then holds the rules to the labels
  (80% or more).
- **Period research** (`docs/references/first-lieutenant-duties.md`): the 1808 Regulations give
  warnings of dangers on the course to the master. The user chose to move those checks to the
  master's voice ("After review").

## Hooks for the crew RPG

- **His reckoning's quality:** the horizon of the run-ahead, or dead reckoning only for a green
  officer; a margin that is too wide or too narrow.
- **Noticing:** a seeded roll per check against his seamanship and his attention (fatigue later).
- **Speaking up:** nerve, candour, and how the captain took his last few remarks; the Jev decision
  of step L6.
- **Accountability:** every remark and answer in the decision journal, so a court martial can say
  "the first lieutenant warned you that you would not make the rendezvous".

## Decisions (all six recommendations approved by the user, 2026-12-04)

1. **Who warns of a collision.** Recommended: the first lieutenant forecasts it minutes ahead and
   asks; the officer of the watch cries out under a minute from contact, at significance 3, as a
   safety net no later trait can remove.
2. **The officer forecasts on his own random stream,** so he knows his ship and the mean wind
   but not the real gusts, and can be wrong. Recommended. The god view shows his reckoning beside
   the true ghost.
3. **Jev first as a calibration corpus, not in the running game.** Recommended. Run time Jev
   comes with officer traits in milestone 3, on top of a coded baseline that works offline. The
   corpus run (L5) costs a few dollars and runs only with your approval.
4. **The timings:** a danger 3 minutes out (at once under 90 seconds); wrong hand and finishing
   early 5 minutes out; overstanding after 2 minutes; not making ground after 3; the time allowed
   once it has stood over for 5 minutes. Recommended as a start; the corpus (L5) would retune
   them.
5. **He leaves the master's pilotage alone** under route orders at the baseline, and checks only
   the captain's own helm orders, except for the time allowed. Recommended.
6. **The order of work:** L0 to L4 before sea trials Parts B to D, or after them. Recommended:
   before. Parts B and C add derelicts and a second ship, and the reckoning and objectives are
   what the officers will need to warn about both. Building them now, against fixed marks, is the
   cheaper place to get them right.

## Risks

- **Nagging, again.** A first lieutenant who comments on every board of a beat is worse than none.
  The guard is a test that the master's par run of every trial raises nothing, plus the corpus's
  negative cases.
- **The cost of forecasting at ×100.** Two tiers, a cadence in game time, and skipping when
  nothing has changed. Measure in UAT. If it still stalls, shorten the horizon before reducing
  the cadence.
- **Forecast noise.** On his own seed, a near-miss can flip between "clears" and "touches" from
  one reckoning to the next. Hold the finding with a margin either side (as the master's checks
  do), and judge danger on the closest approach with a clearance, not on contact alone.
