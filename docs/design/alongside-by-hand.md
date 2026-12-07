# Alongside by Hand: Match Speed, Laying Aboard, Grapnels and Stops

**Status:** the user answered the questions on 2026-12-06 (their decisions are below) and then
the three left open ("yes to all three; build the rest of the plan"), so the plan is approved as
amended and is being built in its work order. **Built so far: A5, A0, A8, A6** (see
[As built](#as-built)). It follows the user's four sessions of the hoy
(`journal/2026-12-06T07-10-19-hoy.jsonl`, `2026-12-06T23-24-49`, `2026-12-07T02-11-37`,
`2026-12-07T02-16-55`), replayed at their recorded game times with the ship's state printed beside
each line. It mends what keeping station (`keeping-station.md`), the hoy (`the-hoy.md`) and
quarters (`quarters.md`) left wrong when a captain works the ship up to a vessel himself. The
steps are A0 to A11.

## The problem

The user chased the hoy by hand in all four sessions and never boarded her. Their own summary:
the order they wanted, "match speed with the hoy", seemed not to exist, and the game stopped at
every bump. The replays show the faults below. Times are game seconds from the journal.

1. **"Match speed with the hoy" is understood but does not hold her speed.** It was typed once
   (second session, 789 s) and answered "Match the hoy's speed, aye aye, sir." Left to run in a
   replay, it fails in both situations the user was in.
   - *From bare poles* (2.3 knots, the hoy at 4): the master waits 150 seconds, then makes sail
     one step up the class's sail ladder. That step is close-reefed topsails, and from furled the
     first topsail drew 14 minutes later. Ten minutes after the order the frigate was 455 m
     astern and still dropping back. He never said "she has the heels of us".
   - *With "make sail" in hand* (last session, with match speed put in place of "match course"):
     the hands went on setting plain sail, past the topsails the master himself judged the most
     she should carry. She reached 6 knots and ran 80 m ahead of the hoy. He then held 3 to 4
     knots for fifteen minutes with four groups of sail spilled or aback, and never shortened
     sail.
2. **The master lays her aboard without a word, and looks stalled.** In the last session "lay us
   alongside the hoy" was given at 542 s. Left alone he reports "Alongside, sir" at about
   1010 s: 13 minutes after the start line, against a par of 16 minutes 30 seconds. The user took
   the helm back at 773 s. At that moment the frigate lay 44 m dead astern of the hoy at exactly
   her speed, and had done for a minute. `status` said only "Orders: lay the hoy aboard".
3. **He always takes her lee side.** The frigate was 130 m off the hoy's weather quarter. He
   crossed under her stern to the lee side, gaining nothing on her while in her wake. The
   crossing took about four of the eight minutes.
4. **Laying aboard under too little sail fails silently.** In the second session he chased a
   4-knot hoy at 2.3 knots under staysails. In that mode the sail is the captain's, so he made
   none, and said nothing.
5. **There is no order for "match her course".** "Match course with the hoy" was typed in two
   sessions. The lexicon does not know it; Jev was split between keeping station and steering, so
   the answer both times was "Beg pardon, sir: keep station on her, or steer a course?"
6. **The grapnels never stop.** "Grapple the hoy" was accepted at 1035 s with the hoy touching
   the frigate's stern, not abreast of her. Every throw missed. The throwing went on every 15
   seconds with the hoy 80 m away. "Belay" and "belay grappling" did not stop it; only "cast off"
   does, and nothing says so.
7. **Common words go to the paid tiers, or nowhere.** "Set course 285" and its like went to Jev
   more than forty times ("steer 285" is read offline). "Take sails in" was read by Jev as bare
   poles. "Follow the hoy", "come alongside the hoy" and the slip "lay alonside the hoy" are not
   read offline. Jev read "prepare boarders" as laying her aboard, which began the master's
   approach afresh.
8. **The game stopped nineteen times in five minutes alongside.** Six stops were contacts with
   the hoy, five of them gentle (under half a knot between the hulls). Thirteen were grapnel
   misses, one every 15 seconds. The ship was at quarters with the hoy as the vessel engaged.

One more fault was found on the way, and is A9 below:

9. **"Reduce sail" under topsails takes three reefs at once.** Every plan on the Apollo's sail
   ladder between plain sail and close-reefed topsails carries the courses. Topsails alone is
   not on the ladder, so the step down from it is the largest smaller plan that sets nothing new:
   close-reefed topsails. All three topsails go into their gear for minutes and she lies under one
   staysail. Between topsails (about 4.5 to 5 knots here) and bare poles (about 2.5) the captain
   has no plan that gives four knots, which is why matching the hoy by sail plans cannot work.

10. **"Belay" does not stop a sail order.** In the first session "take sails in" was read as bare
    poles and belayed six seconds later. The answer was "Belay that. Steady as she goes", but
    `belay` ends only the helm order: the hands went on taking in sail.
11. **"I make the hoy four knots, sir" stops the game.** The master's first figure for a vessel is
    not on the list of routine reports, so normal auto-pause stops for it.

## The user's decisions (2026-12-06)

1. **The weather side is preferred when there is a choice.** The user's reasons: the frigate keeps
   the weather gauge, the wind sets her down onto the quarry, and if the quarry runs the frigate
   can follow. What the repo's sources say is set out under A3, because they do not all agree,
   and one earlier build on the weather side struck the hoy.
2. **Once "match speed" or "lay her aboard" is running, the master manages the sail himself,**
   with no further asking.
3. **A firm knock on a vessel meant to be close does not stop the game.** Only a hard blow does.
4. **A belay manager.** When more than one thing could be belayed, the game pauses and asks
   which. **The grapnels are thrown again and again without a notice for each throw.** When the
   men must give up (too far, too fast), the captain is told, with the reason.
5. **"Follow the hoy" is a station two cables astern,** the master conning.
6. **One-letter slips are corrected** when only one known word fits.
7. **Match speed keeps the distance it had at the order.** And there are to be **orders for a
   speed relative to hers,** in many phrasings: "give us one knot on the hoy".
8. **"Match course with the hoy" is to work now.** It did not; it is built (A5).

## Proposed behaviour

### A1. Match speed chooses the sail the speed needs

All in `src/crew/speed-keeper.ts` and `src/crew/station.ts`, with one line in
`src/orders/orders.ts`.

- **He picks a plan by his table, not one step at a time.** The master already has a table of
  the speed each sail plan gives at each force and point of sail (`src/trials/sail-tables/`,
  read by his judgement of sail). When the fine ladder (spilling and backing) is at an end, he
  reads off the least plan on the class's ladder that gives the speed wanted and a knot over, no
  more than the plan he judges she can carry. The knot over is what he spills to hold her speed
  exactly. If the table is stale or missing he steps the ladder as now.
- **He chooses at once when far off the speed.** Now he waits 150 seconds at the end of the fine
  ladder before touching the sail plan. When she is more than a knot off the speed with the fine
  ladder at its end, he waits 30 seconds.
- **He takes over sail work in hand.** "Match speed" replaces the sail order; it must replace
  the plan in the hands' charge too. Once he has her figure he orders the plan he chose, and
  `orderSailPlan` already keeps any step under way that the new plan still wants.
- **He does not hold a speed with half his canvas shaking.** When three or more rungs of the fine
  ladder have been in force for three minutes, he shortens sail by the table, whether or not her
  speed happens to be right. (Now the timer that leads to shortening sail is reset each time her
  speed passes through the right figure, so it never runs out.)
- **He says when he cannot.** "She has the heels of us, sir" when the most he will carry gives
  less than the speed wanted by the table, said at once and not after minutes of falling astern.
  When he changes the sail plan he says so, as he does when carrying sail by his own judgement:
  "I must make sail to keep pace with her, sir: topsails." That report is routine (no stop).
- **Unchanged (the user's decision 7):** the distance he holds is the one at the order, and the
  most he adds or takes off to recover it is a knot. A speed relative to hers is A10.

### A2. The master says what he is about, laying her aboard

- **The acknowledgement names the side and the way there.** "Lay the hoy aboard, aye aye, sir.
  Her lee side: I'll pass under her stern and range up on her larboard quarter."
- **A word at each stage** (`AlongsidePhase`, a new crew event, routine, so normal auto-pause
  runs on): "Under her stern, sir, and ranging up on her larboard quarter." "Abreast of her, sir:
  edging in." Then "Alongside, sir", as now.
- **`status` names the stage**, where he lies from her, and the sails he has spilled: "Orders: lay
  the hoy aboard (ranging up on her larboard quarter, 40 yards astern; main topsail shivered)".
  The god view's officers panel says the same.
- **An order that ends his work says so.** A helm order ends laying aboard and any station he
  cons; a sail order ends matching speed. The acknowledgement adds it: "Aye aye, sir. I leave off
  laying her aboard." Now these end without a word.
- The officers' new lines go to the user for their wording first, as the earlier ones did
  (`docs/review/wording-and-roles.txt`).

### A3. He takes her weather side, and crosses her wake faster

**The user's decision: the weather side when there is a choice.** Far off, the master now makes
for her weather quarter, not her lee quarter (`sideToLay` in `src/orders/orders.ts`).

What the sources in the repo say (`docs/references/hulk-drift-and-boarding.md`, section 2, and
`boarding-under-way.md`, section 3), so that the choice is made knowingly:

- **For the weather side.** Steel (1794, p. 340) gives the approach to windward as one of his
  two ways for a ship on a wind: come within half a pistol shot on her weather quarter, then lay
  her aboard "by edging down suddenly upon her", "exactly a-breast or a little abaft". For a ship
  at anchor his best way is to bring to to windward and drift down on her (p. 344). The research
  note's own estimate agrees with the user on the mechanics: the wind presses the windward ship
  onto the other, so the grapnel lines stay slack.
- **For the lee side.** Steel's other way on a wind is the lee quarter, luffing to close her
  (p. 341). With the wind aft or large, he says the boarder "should keep as close as possible on
  the lee quarter ... being careful not to pass a-head of her opponent" (pp. 342 to 343). The hoy
  sails 80 to 150 degrees off the wind, which is mostly that case. Falconer advises the lee side
  in any swell, "as the water is there the smoothest".
- **What was tried here.** The hoy was first built with the weather side whenever she sailed
  within 100 degrees of the wind. The frigate was set down onto her and struck her firmly with
  the wind abeam, which is why the lee side became the rule (`the-hoy.md`, model 4).

So the user's rule is one of the period's two methods, not a misreading. It is not the one Steel
gives for a quarry sailing large, and it is the harder to do gently. The plan follows the user.
What that asks of the build:

- **He edges down under control.** From half a pistol shot (20 m) to windward and abreast, at her
  speed, he closes at no more than half a knot, allowing for the frigate's own leeway, which
  already carries her down. The order of spilling for the weather side exists (`SPILL_WEATHER` in
  `src/crew/alongside.ts`: the fore topsail first, so she luffs away from the quarry and not onto
  her).
- **The sweep must stay clean.** `test/orders/lay-aboard.test.ts` lays her aboard over ten seeds
  and twelve courses with no firm or hard blow. It must pass on the weather side.
- **The captain can still name the side:** by the frigate's own ("lay her aboard, starboard side
  to") as now, and from her ("on her lee side", "on her weather side": new words, A7).
- **When he must cross her wake, he does it briskly.** Now he matches her speed while in her wake
  and works out sideways with a time constant of about 90 seconds. Proposed: he drops back to the
  crossing point and steers across at up to two points off her course.
- **Par moves.** Par is the master's own run, which will now end on her weather side. It is
  measured again, and the decision log says by how much.

One point is still open (question 1 at the end): what he does when the order finds him already
close on her lee side.

### A4. Laying aboard, the master manages the sail himself

**The user's decision: no asking.** Under "lay her aboard", as under "match speed", the sail is
the master's until another order takes it back.

- Laying aboard uses the speed keeper with its limits, as matching speed does (now it is given
  none, so it only spills and fills). He makes or shortens sail by his table (A1), never past what
  he judges she can carry, and says so in a routine report: "Making sail to come up with her, sir:
  topsails."
- When even that will not do, he says so once: "She has the heels of us, sir", or "We shall
  overrun her, sir, with every sail spilled."
- A sail order from the captain while he lays her aboard takes the sail back and ends his work,
  as a helm order does, and the acknowledgement says so (A2).
- The trial's orders name the sail ("You are to sail it under topsails"). That line now describes
  par's sail, not a rule: the orders' wording is changed to match, and par is measured again.

### A5. "Match her course" is an order (built)

- **A helm order, standing until the next helm order:** steer the course the master makes her to
  be steering, and follow her when she alters. It is `steer` with a new kind of course,
  `{ kind: "vessel", target }`. It does not hold a station: sailing her course at another speed,
  the frigate draws ahead or drops astern on a parallel track.
- **It runs alongside "match speed"**, which is a sail order. "Match course and speed with the
  hoy" compiles to the two together. That is the order the user was reaching for: parallel to
  her, at her pace, with the captain free to edge in by a few degrees ("starboard 5").
- **One estimate of her.** The master's reckoning of a vessel (`src/crew/estimate.ts`) moves from
  the station task to the crew, one for each vessel, so the helm order and the sail order share
  it and the captain waits one minute for his figure, not two.
- **Reports:** "Steering her course, sir: west by north." When she alters by a point or more:
  "The hoy bears away, sir. I follow her: west." Both routine. If her course is closer to the wind
  than the frigate will lie: "She lies closer than we can, sir. Full and by."
- **Words, offline:** "match course with the hoy", "match her course", "steer her course", "steer
  the hoy's course", "steer as she steers", "sail parallel to her", "match course and speed with
  the hoy", "match her course and speed". Jev gets one verb, `match_course`, and the model one
  kind; both need a paid re-record (`./scripts/test.sh live`). (Built offline only so far: see
  [As built](#as-built).)

### A6. The grapnels stop by themselves, and a belay manager

**The grapnels** (the user's decision 4):

- **Accepted only when she is abreast.** Her middle must lie between the frigate's forecastle and
  quarterdeck. Otherwise: "She's not abreast of us yet, sir."
- **Thrown again and again, with no notice for each throw.** A miss prints nothing. A grapnel
  that holds is one routine line ("A grapnel holds forward, sir"), and "She's fast, sir" stops
  the game as now, because the next order is the captain's.
- **The men give up when it cannot be done, and say why.** When the gap passes 12 m (where lines
  that hold already part), the speed between the hulls passes a knot, or she is no longer
  abreast, for two throws running: "We've left off heaving the grapnels, sir: she's too far off"
  (or "there's too much way between us", "she's drawn ahead of us", "she's dropped astern").
  This stops the game. Lines that already hold part as now, with their own report.

**The belay manager** (new, `src/orders/belay.ts`):

- **One list of what can be belayed.** Each thing in hand that the captain could stop registers
  itself with a name and a way to stop it: the helm order or manoeuvre (and the master's task
  under it: a route, laying aboard, steering her course), the sail order and the sail work in
  hand, a standing order to carry sail or match speed, the rest of a sequence ("then steer
  south"), the grapnels being thrown, a boat being hoisted, the guns firing as they bear.
- **One thing in hand: "belay" stops it, and says which.** "Belay the grapnels, aye aye, sir."
- **More than one: the game pauses and he asks.** "Belay which, sir: the course, the sail, or the
  grapnels?" The list is in the order given, the last first. The captain answers with the name
  ("the sail"), "the last", or "all"; any other order closes the question and belays nothing.
- **Named outright, no question:** "belay the sail", "belay grappling", "avast heaving", "belay
  the course", "belay everything".
- **It mends finding 10:** belaying a sail order stops the work in hand, and each sail is left as
  it is (a sail half clewed up is sheeted home again, as `orderSailPlan` already does for work no
  longer wanted).
- Lines that hold are still let go only by "cast off", and the refusals name the remedy.

### A7. Words

All offline, in `src/command/lexicon.ts` and the fixture `test/command/fixtures/commands.json`.
Promotions from the journal are reviewed by a person, so this list is the proposal.

- **Courses:** "set course 285", "set course to 285", "steer a course 285", "steer course 285",
  "make course 285" read as "steer 285".
- **Sail:** "take in sail" and "take sails in" mean shorten sail a step (Jev took them for bare
  poles); "reduce sails" in the plural; "shiver the topsails" spills all three.
- **Vessels:** "come alongside the hoy" and "bring us alongside her" mean lay her aboard, and
  the side may be named from her ("on her lee side", "on her weather side"). "Follow the hoy"
  means keep station two cables astern of her, the master conning (the user's decision 5).
- **Boarders:** "prepare boarders", "stand by to board", "muster the boarders" are answered from
  the state of quarters ("The boarders are mustered, sir" once cleared for action; the minutes
  left before; "Shall I beat to quarters, sir?" otherwise). Jev is taught that these are not
  `lay_aboard`.
- **Slips of the pen** (the user's decision 6). A word the lexicon does not know, of five letters or more, that is one
  slip (a letter dropped, added, changed, or two swapped) from exactly one word it does know, is
  read as that word: "alonside" as "alongside", "resme" as "resume". Two candidates, and it is
  left alone ("steet" could be "steer" or "sheet"). The officer's acknowledgement names the order
  as he took it, which is the check, and the journal records the correction.

### A8. Fewer stops alongside a vessel meant to be close

The user asked whether stopping at every bump is right. For a buoy or a stranger it is. For the
vessel the ship is meant to be alongside it is not: touching her is the purpose, and quarters
already treats her so for the officers' warnings (`meantVessels` in `src/orders/world.ts`).

- **A gentle or firm touch of a vessel meant to be close is reported and does not stop the game**
  in normal auto-pause (the user's decision 3). A hard blow (over 1.5 knots between the hulls, the
  one that costs a penalty) stops it, as does any touch of anything else.
- **Touches are told once while she rubs along the side.** Now each bounce is a fresh contact and
  two lines. Proposed: "The hoy is against our starboard quarter, sir", and no more until she has
  been clear for 20 seconds or the blow is harder than the last.
- **A grapnel thrown is routine,** and a miss is not printed at all (A6). Fast, parted and given
  up stop it.
- **The master's first figure for a vessel is routine** ("I make the hoy four knots, sir, steering
  W by N"), as his report of her course already is (A5).
- **Still stopping, deliberately:** the cry before a hard blow ("close aboard... her course will
  touch"), which is already silent for a meant vessel unless she would be struck hard; and the
  master's question about coming up too fast.
- Aggressive auto-pause stops for all of it, as it does for everything.

### A9. Shorten sail under topsails takes one reef

- "Reduce sail", "shorten sail" and "make more sail", when the sails set are not a plan on the
  ladder and the topsails are set, change the topsails' reef by one and nothing else. Under
  topsails, "reduce sail" gives single-reefed topsails with the same headsails and spanker. It is
  ordered sail by sail (`orderSailWork`), as named sails are, so no new plans are needed.
- The speed keeper uses the same step when his table has no plan near the speed wanted.
- Noted and left alone: setting close-reefed topsails from furled took 14 minutes in the replay.
  That belongs to working the sails, and wants its own look.

### A10. A speed relative to hers

**The user's decision 7:** orders like "give us one knot on the hoy", in many phrasings.

- **A sail order, like matching her speed: the helm stays the captain's.** The master holds the
  frigate's speed along her own heading at the vessel's speed along it, plus or minus the amount
  named. He holds no distance: the frigate gains on her or drops back at that rate. It stands
  until another sail order. "Match her speed" after it holds the distance reached.
- **The engine is A1's.** The station task's "match" gains an amount over or under (`gainKn`); the
  speed keeper is told hers plus that. He says when he cannot make it, as now.
- **It differs from "close on her at a knot",** which the master cons along the line of bearing,
  taking the helm. Here the captain steers, and the knot is along his own course.
- **Words, offline first, then Jev and the model in the re-record:**
  - over: "give us a knot on the hoy", "give me half a knot on her", "a knot more than the hoy",
    "a knot faster than her", "gain on the hoy at a knot", "gain a knot on her", "draw ahead of
    her at half a knot", "forereach on her by a knot", "her speed and a knot over";
  - under: "give the hoy a knot on us", "a knot less than the hoy", "half a knot slower than
    her", "let her gain half a knot on us", "drop astern of her at a knot", "her speed less half
    a knot";
  - amounts as keeping station reads them ("a knot", "half a knot", "1.5 knots", "two knots").
- **Acknowledged as understood:** "A knot over the hoy's speed, aye aye, sir." `status` says the
  same.
- **A speed of our own, by the same engine** ("make four knots", "give me five knots", "hold six
  knots"): the keeper with a fixed figure and no vessel. Included, since it costs little once A1
  is done, unless the user would rather leave it out.

## Work breakdown (test-first, in order)

Each step follows the red/green cycle and ends with a green suite. Player-facing steps update
their help topic (`src/cli/help.ts`: `station`, `boarding`, `orders`, `time`, `sails`, `speech`)
and guide page (`docs/player/station-keeping.md`, `boarding.md`, `orders.md`, `time.md`,
`sails.md`, `understanding.md`), then regenerate
`commands.md`. `./scripts/test.sh golden save` before each step and `golden check` after says
which scenarios changed.

1. **A5, match her course. Built** (below).
2. **A0, replaying a journal.** `npx tsx src/cli/journal.ts replay <file> [--every 30]`: the
   journal's lines at their game times, with a line of state between them (heading, speed, sails,
   the order and task in hand, where she lies from each vessel). The stored replies are applied,
   so it calls no service. It is the tool that found every fault above, and the tests below are
   cut from its output.
3. **A8, the stops.** Smallest and most felt. Tests on `interrupts` and on a replay of the last
   session from 890 s: one stop for the first touch, none for the gentle ones after.
4. **A6, the grapnels and the belay manager.** Tests in `test/orders/`; the hoy demo unchanged.
5. **A2, the master's words while laying aboard,** with `status` and the god view's line.
6. **A1, match speed,** then **A10, a speed relative to hers,** on the same engine. Two fixtures
   from the journals (bare poles at 2.3 knots; plain sail in hand at 4.4): within four minutes of
   the order she is within half a knot of the hoy, and within half a cable of where she lay from
   her. The station demo stays green.
7. **A9, one reef at a time.**
8. **A4, the master's sail while laying aboard.** Par measured again.
9. **A3, the weather side and the crossing.** The sweep, par and the golden hashes; the decision
   log says what moved.
10. **A7, the words,** with the slips of the pen, and one live re-record for Jev and the model
    that also teaches them A5's and A10's.
11. **A11, a demo,** `test/cli/alongside-demo.test.ts`: the last session's opening typed as the
    user typed it, then "match course and speed with the hoy", "give us half a knot on her",
    "match her speed", "starboard 5", "grapple her" when she is abreast, "boarders away";
    finished inside par, with no stop for a gentle touch.

## The last three questions (answered 2026-12-06: yes to all three)

The seven questions first asked here are answered (the user's decisions, above). These three
were left, each with a recommendation; the user took all three recommendations.

1. **Already close on her lee side (A3).** If "lay her aboard" finds the frigate within two cables
   of her on her lee side, does the master cross under her stern to the weather side, or take the
   lee side he is on? *Recommended: he takes the side he is on, and says so* ("She's to windward of
   us, sir: I'll take her lee side"). Crossing cost four minutes in the last session. The captain
   who wants the weather side comes up on it, or names it.
2. **Steel's lee quarter (A3).** The sources give the lee quarter for a quarry sailing large, and
   the weather side struck the hoy when it was first built. The plan follows the user's rule all
   the same. *Recommended: keep the user's rule, and let the sweep test decide whether the wind
   abeam needs an exception.* Say if the sources change your mind.
3. **A speed of our own (A10):** "make four knots", with no vessel. *Recommended: include it.*

## As built

**A5, "match her course" (2026-12-06).**

- **The engine:** `src/crew/match-course.ts` (`CrewState.herCourse`), stepped with the crew.
  The order is `match-course` (`src/orders/types.ts`), a helm order that stands until another helm
  order, a manoeuvre, laying aboard, a station the master cons, or a belay. A sail order leaves
  it. If the vessel is made fast alongside or lost, the order is done and the frigate holds her
  head.
- **As a new order, not a kind of course.** The plan proposed `steer` with a course of kind
  "vessel". A course is resolved once, when the order is compiled; this one is followed for as
  long as it stands, so it is its own order.
- **He steers after her at once and names her course when she is steady on it** (his figure within
  3 degrees for 20 seconds). Built first naming it at once, the user's own line, typed as the hoy
  came round from her buoy, got "NW by W" and then "bears away: W by N". Now it gets one line.
- **An alteration is named at a point or more,** "bears away" or "hauls her wind" by the wind.
  The helm follows smaller changes without a word, past a 2 degree dead band.
- **Closer to the wind than she will lie:** the helm goes to full and by on the side her course
  has the wind (the helmsman steering by the wind), said once, until her course is clear of it
  by 2 degrees.
- **One reckoning of her:** with "match her speed" on the same vessel, the two share one
  estimate, whichever was ordered first (`Reckoning` in `src/crew/station.ts`).
- **"Match course and speed with the hoy"** compiles to the two orders, the sail order first, which
  brings the helm order with it. The acknowledgement: "Match the hoy's speed, aye aye, sir. And
  steer the hoy's course."
- **Reports are routine:** "Steering the hoy's course, sir: W by N." does not stop the game.
- **Words: the lexicon only.** Twenty phrasings for her course and eight with her speed
  (`test/command/match-course.test.ts`, and two groups in the commands fixture). The reader for
  "steer ..." and "follow ..." keeps the word "her", which the lexicon otherwise drops, so that
  "steer her course" is told from "steer course east". **Jev and the model are not taught it yet:**
  a phrasing the lexicon does not know still goes to Jev, who may still ask "keep station on her,
  or steer a course?" That waits for the one paid re-record in step 10.
- **The god view:** `ShipFrame.herCourse` (the vessel, his reckoning of her, the course he last
  named, and how the helm stands: judging, her course, or full and by). The officers panel has a
  line for it, and the "station kept" layer draws his reckoning of her as it does for a station.
- **Found by the full suite:** the new frames' stems ("steer", "match", "follow") are other
  orders' words, and at first every line holding one was counted as possibly this order, so
  "steer nowhere" stopped asking "Steer what course, sir?". A frame marked `shared` now counts
  only when its reader takes the words.
- **Tests:** `test/crew/match-course.test.ts` (9), `test/orders/match-course.test.ts` (12),
  `test/command/match-course.test.ts` (33), `test/cli/match-course.test.ts` (the user's line,
  played through the REPL in the hoy's trial), one in `test/inspect/frame.test.ts`. Help topic `station`; `docs/player/station-keeping.md`.

**A0, replaying a journal (2026-12-06).**

- `npx tsx src/cli/journal.ts replay <file> [--every 30] [--from 0] [--extra 0]`
  (`src/cli/journal-replay.ts`, `replayJournal`). It plays the journal's lines into the game as it
  is now, at their recorded game times, and prints what the game says to each.
- **Between the lines, the truth every `--every` seconds:** heading and speed; the helm and sail
  orders; the master's tasks (a manoeuvre, a station and its spill rung, sail work in hand, the
  grapnels); where she lies from each vessel, in that vessel's own frame (metres ahead or astern,
  to starboard or larboard, and the range); and every sail out of its stowed place, with its reefs,
  its stage and how its yards are trimmed.
- **Stops are marked** with a square: every report that would have stopped the game in normal
  auto-pause at the ordinary rate. The last line counts them.
- **The clock's own commands are left out** (x5, pause, resume, next, quit): the journal's times
  are the clock. A line a paid tier understood carries its reply, which is applied, so a replay
  calls no service.
- **It replays the game, not the session.** After a change to the code, what follows the first
  difference is what the same lines get now. That is its use: the last session's five minutes
  alongside went from nineteen stops to four after A8 and A6.

**A8, fewer stops alongside (2026-12-06).**

- **A touch of a vessel meant to be close is marked** (`meantTouches` in `src/orders/world.ts`):
  `meant`, and `how` it fell (gentle, firm, hard, by the closing speed, as the exercise grades it).
  Normal auto-pause runs on for a gentle or firm one (`isRoutine`); a hard blow stops the game.
- **One line, not two.** "The hoy is against our starboard quarter, sir." for a gentle touch;
  "The hoy has come against our starboard quarter, sir: a firm knock, and no harm done." The
  exercise still counts the touch (`Struck`), but says nothing of it.
- **Told once while she rubs** (`world.rubs`): again only for a harder grade of knock than the last
  told, or after she has been clear of the side for 20 s.
- **The master's first figure for a vessel is routine** (`VesselJudged`).
- **"Meant to be close" is `meantVessels`, unchanged:** the vessel he lays aboard or keeps station
  on, the one grappled, our own boat alongside, and the vessel engaged at quarters. The hoy
  before any of those is not meant, and a touch of her stops the game as before.
- **Not built as a test:** the plan's replay of the last session from 890 s. The journals are not
  in the repository, and a replay changes with every later step. The cases are in
  `test/orders/alongside-stops.test.ts`, from a frigate edging down on a hoy.

**A6, the grapnels and the belay manager (2026-12-06).**

- **Abreast** is her middle within 0.45 of the frigate's length of the frigate's own middle
  (`GRAPPLE.abreast`). The plan's "between the forecastle and the quarterdeck" was first built as
  0.35, and the master's own "Alongside, sir" then fell outside it on one seed in five (he holds
  her within about 15 m either way). At 0.45 the user's order with the hoy under the stern is
  still refused: "She's not abreast of us yet, sir."
- **A miss is silent** (no text, no significance). A grapnel that holds is a routine report.
- **Giving up** (`GrapnelsGivenUp`, stops the game): at each throw's time, if she is out of reach,
  no throw is made; after two such running the men leave off. The reason is the first that
  holds of: more than a knot between the hulls ("there's too much way between us"), not abreast
  ("she's drawn ahead of us", "she's dropped astern"), more than 12 m off ("she's too far off").
  Between 8 m and 12 m they go on throwing, to no effect: she may yet come in.
- **With a line holding, out of reach is the lines parting,** as it was for the gap and the speed
  (`GrapnelsParted`), now also when she is no longer abreast.
- **The belay manager** is `src/orders/belay.ts` (`belayables`, `belayThing`) and, for the words
  and the question, `src/cli/belay.ts` (`readBelay`, `readBelayAnswer`, `carryOutBelay`).
- **What can be belayed:** the course (the helm or manoeuvre order with the master's work under
  it, named for what it is: "the tack", "wearing ship", "laying the hoy aboard", "the station on
  the hoy", "steering the hoy's course"); the sail ("the sail", "carrying sail", "matching the
  hoy's speed"); what was to follow; the grapnels while none holds; the firing.
- **"Belay" and "belay that" with several things in hand ask which,** as the user decided, even
  just after an order. "Belay the last order" and the answer "the last" take the last given.
- **Belaying the sail** leaves each sail as it stands. A sail spilled for a clew-up is sheeted
  home; a sail already in its gear stays there.
- **Belaying the course takes what was to follow with it.**
- **With nothing in hand:** "There's nothing in hand to belay, sir." (It used to say "Belay that.
  Steady as she goes." whatever was or was not in hand.)
- **Not in the list: a boat being hoisted.** Nothing in `src/crew/boats.ts` can stop a hoist half
  way, and a boat hanging in the tackles wants its own rules. The plan listed it; it is left out.
- **The question is the session's** (`Session.askedBelay`), like the question about "next": its
  answer is the next line typed, and any other line drops it. A command log replays it.
- **Tests:** `test/orders/grapnels.test.ts` (15), `test/orders/belay.test.ts` (14),
  `test/cli/belay.test.ts` (13). Help topics `orders`, `boarding`, `time`; `docs/player/orders.md`,
  `boarding.md`, `time.md`.
- **Golden:** only the hoy's scenario changes, and only in its printed misses ("Missed forward,
  sir. Haul in and throw again." is gone). It ends at the same second.

**A2, the master's words laying her aboard (2026-12-06).**

- **The stages** are `alongsideStage(task, ship)` in `src/crew/alongside.ts`: chasing, crossing,
  ranging, dropping, closing, alongside. "Dropping" was not in the plan: when he has overrun her
  place he says "We're ahead of her, sir: dropping back on her larboard bow."
- **He speaks of a stage only when it is further on than any he has spoken of,** and never of the
  stage he began at. Built first speaking at every change, a small overshoot after "Abreast of
  her, sir: edging in." produced "We're ahead of her" and then "Abreast" again.
- **The acknowledgement** is `layAboardPlan` in `src/present/view.ts`; `status` and the god view's
  officers panel use `alongsideWords` (`CaptainView.alongside`, `ShipFrame.alongside`, both left
  out when he is not laying a vessel aboard, so no other scenario's frames change).
- **"I leave off ..."** is `leftOff` in `src/cli/session.ts`, from `vesselWork(world)` in
  `src/orders/belay.ts` taken before and after the order. New work on a vessel in place of the
  old does not say it.
- **Found while building: a sail worked by hand did not end a station.** "Shiver the main
  topsail" through the deck command left the master matching her speed, and he later undid the
  captain's trim. Now it ends the station and the sail named stays as ordered (`takeTheSail` in
  `src/cli/deck.ts`).
- **Keeping her alongside after "Alongside, sir" can be belayed** ("keeping the hoy alongside").
- **Tests:** `test/orders/lay-aboard-words.test.ts` (13), `test/cli/lay-aboard-words.test.ts` (17).
  The new lines are in `docs/review/alongside-wording.txt` for the user's wording.
- **Golden:** only the hoy's scenario changes (the acknowledgement line).

**A1, match speed by his table (2026-12-06).**

- **The table** reaches the keeper as `KeepLimits.plans` (`planSpeeds` in
  `src/orders/judgement.ts`): each plan within the trial's sail terms that he judges she can
  carry, with its speed read between the tops of the two Beaufort forces at the present mean
  wind. Against steady trials at 14 knots of wind it is within a tenth of a knot. Null if the
  table is missing or stale, and then he steps the ladder as before.
- **His first choice** (`firstChoice` in `src/crew/speed-keeper.ts`) is made when he first has her
  figure, replacing sail work in hand. He orders the smallest plan giving the speed and a knot
  over if the plan in hand gives less than the speed, or gives more than he can lose with three
  rungs spilled. The report is the crew event `SailForSpeed` (routine).
- **Whole sails before reefs, which the plan did not say.** Built as "the least plan that gives
  the speed", he chose close-reefed topsails from bare poles: about fourteen minutes of reefing
  with the sails spilled, against three minutes for whole topsails. He now takes the smallest
  plan that needs no reefing if one gives the speed, and spills the rest.
- **The station's spill ladder has seven rungs** (`STATION_LADDER`): the staysails' and the
  headsails' sheets were added, so that whole topsails can be held down to about half a knot.
- **"Half his canvas shaking" is a smoothed count,** not a timer: `k.deep` is the number of rungs
  spilled, smoothed so that three rungs held reach the mark in three minutes. A timer never ran
  out, because he hunts between rungs.
- **At the end of the ladder** he waits 30 seconds for a choice by the table when more than a knot
  off, 150 seconds otherwise; a step of the class's ladder (the old way) only after the 150.
  "She has the heels of us" is said at once when the fastest plan in the table gives less than
  the speed.
- **He forgets what each rung gave while sail is being made or taken in,** and tries a rung
  between when the next is remembered as worse. Without this he stayed spilled long after new
  sail was drawing.
- **The distance held is taken at the order** (it was taken at his first figure, 45 seconds on).
- **Against the plan's acceptance** ("within four minutes, within half a knot and half a cable"),
  beside a hoy making four knots in 14 knots of wind (`test/orders/match-speed.test.ts`):
  - From bare poles at 2.3 knots: topsails ordered at his first figure (about 46 seconds), her
    speed reached inside four minutes. She has dropped astern meanwhile, and is back within half
    a cable of where she was between the seventh and the tenth minute. No reef is taken.
  - From plain sail in hand at 4.4 knots and rising: he shortens to topsails at his first figure.
    At four minutes she is within three quarters of a knot, and has overrun by up to a cable. She
    drops back at a knot (decision 7 keeps the correction at one knot) and is in place at about
    fourteen minutes.
  So the speed is met and the distance is not: making or taking in sail takes three minutes, and
  the ground lost in them is regained at a knot. A faster correction would be a change to
  decision 7.
- **Tests:** `test/crew/speed-keeper.test.ts` (18), `test/orders/match-speed.test.ts` (7).
- **Golden:** no further change (the hoy's scenario does not match speed).

**A10, a speed relative to hers and a speed of our own (2026-12-06).**

- **Over or under her speed** is `gainKn` on the `keep-station` order in mode match (intent, order
  and `StationOrder`): the station task asks the keeper for her speed along our heading plus the
  amount, and holds no distance. "Match her speed" afterwards is a new order, which takes the
  distance at that moment.
- **A speed of our own** is a new sail order, `keep-speed`, with its own crew task (`crew.speed`:
  the figure, a keeper, and the limits, which the world refreshes every ten seconds). Any sail
  order ends it, and so do a station, laying aboard and heaving to. A helm order leaves it. While
  it stands the master says nothing of the sail she could carry, as when he keeps station.
- **The words** are read offline by `readGain` and `readOwnSpeed` in `src/command/slots.ts`, as
  whole clauses: the plan's phrasings and more (`test/command/relative-speed.test.ts`, 54). "Her"
  with several vessels in sight asks which. Three groups in the commands fixture. Jev and the
  model do not know them until A7's re-record.
- **Said back:** "A knot over the hoy's speed, aye aye, sir.", "Half a knot under the hoy's
  speed", "Make four knots, aye aye, sir."; `status` the same. Belayed as a sail order ("keeping
  the speed"). "She'll not make 13 knots, sir, under all the sail she'll bear."
- **The god view:** `StationFrame.gainKn` and `ShipFrame.speedKept`, both absent unless in use,
  and a line each in the officers panel.
- **Measured** (`test/orders/relative-speed.test.ts`, 17): a knot over gives 0.7 to 1.3 knots of
  gain on her, held; half a knot under, a quarter to eight tenths; a speed of our own is held
  within four tenths of a knot.
- **Golden:** no change.

**A9, one reef at a time (2026-12-06).**

- **The step** is `reefStep` in `src/ship/plans.ts`: with topsails set and the sails no plan on the
  class's ladder, "shorten sail" is one reef in each topsail and "make more sail" one shaken out,
  every other sail left alone. It is compiled to the named-sail order `handle-sail` on the three
  topsails, with a new kind of work for the reverse, `shake-out`. When the topsails cannot give
  the step (none set, close-reefed, or no reef in them) the step goes by plan as before.
- **The speed keeper uses it one way only, which the plan did not say.** Too slow under sails off
  the ladder, he shakes one reef out. Too fast, he does not take one in. He comes to that step
  only with every sail already spilled, and a reef in a shivering topsail slows her very little:
  built both ways, the station demo's last step (lying by the taken hoy, adrift at half a knot)
  never ended, because she could not be brought slow enough. There he shortens by whole plans.
- **Tests:** `test/orders/one-reef.test.ts` (12). Help topic `sails`, `docs/player/sails.md`.
- **Golden:** no change.

**A4, the sail is the master's while he lays her aboard (2026-12-06).**

- **The engine:** `AlongsideTask.limits` (the world refreshes it every ten seconds, as for a
  station), and `stepAlongside` passes the class and the limits to the speed keeper until he has
  reported her alongside. After the report he only spills and fills.
- **Two regimes, which the plan did not have.** Built first as the plan said (the keeper given
  limits, and sail made for the chase), he made plain sail to come up with the hoy, then
  shortened to topsails as he came abreast, and reported "Alongside" with the hands still furling
  the courses. The grapnels then failed and par rose from 16 to 28 minutes. Now:
  - **Far off** he chooses sail to gain a knot and a half on her, and only ever makes sail
    (`sailForChase` in `src/crew/speed-keeper.ts`).
  - **Nearly up with her** (`nearlyUp`: within four minutes of ranging up at the rate he gains,
    and from then on until she is 1,500 m off again) he chooses the sail for holding her speed,
    and shortens if it gives more than three rungs of spilling can take off.
  - **Ranging up,** the speed he asks of the keeper is still hers and up to a knot and a half
    over, but the sail plan is chosen for her speed alone (`planFor`, a new argument of
    `keepSpeed`). So no sail is made for the last few minutes' sake.
  - **No "Alongside, sir" while sail work is in hand.**
- **The same rule for closing on a vessel** (`close on the hoy`, `chase her`; `StationTask.near`).
  With the trial's topsail limit gone, the station demo showed him making plain sail to close,
  shortening too late and running the hoy down. A station kept (astern, abeam) is left as it was:
  applied there too, the master's own run following the cutter ran foul of her.
- **A sail order ends his work** (`stopAlongside` in `src/orders/orders.ts`): every order for
  which `isSailOrder` is true, and a sail worked by hand (`takeTheSail` in `src/cli/deck.ts`).
  The answer says "I leave off laying the hoy aboard." Laying aboard in turn ends a sail order
  in force, a standing order to carry sail included.
- **The reports** are the keeper's, with the vessel named and their own words when he lays her
  aboard: "Making sail to come up with the hoy, sir: plain sail.", "Shortening sail not to
  overrun the hoy, sir: topsails." (`SailForSpeed` with `laying`), and the two `SpeedBeyond`
  lines. All routine but the last, which is said once.
- **The trial's sail is no longer a rule for a boarding** (`sailTerms` in
  `src/orders/judgement.ts` returns none for it). The orders say "The sail you carry is left to
  your judgement." They do not name the master's time or his sail: the orders say what is to be
  done, never how (`test/exercise/orders.test.ts`). While he lays her aboard the master makes no
  remark on the sail she could carry.
- **Par is unchanged:** 13.0 to 16.6 minutes over seeds 1 to 8, to the tenth of a minute the same
  as before. His own run crosses the start under topsails, and topsails serve.
- **Found and fixed on the way: closing on a vessel as she gets under way.** "Chase the hoy" given
  as she slipped her buoy took the line he closes along in her frame while she lay moored (her
  heading). Under way her frame is her course, and the line swung to her far side: the frigate ran
  up her wake, was warned by her own master of running aboard, and knocked her. It was on main
  before this step. Now the line's direction is taken afresh when her frame changes
  (`StationTask.frame`). He closes to two cables in 13 minutes without touching her, where it
  took 23 with a firm knock. Regression test in `test/orders/station.test.ts`.
- **Tests:** `test/orders/lay-aboard-sail.test.ts` (14). Help topic `boarding`;
  `docs/player/boarding.md`, `station-keeping.md`.
- **Golden:** only the hoy's scenario changes. Its fixed orders cross the start under plain sail;
  he now shortens to topsails as he comes up with her, and it ends at 2474 s (was 2434 s).

**A3, the weather side, and crossing her wake (2026-12-06).**

- **The side** is `sideToLay(o, windFrom, from)` in `src/orders/orders.ts`: her weather side. It
  returns her lee side, marked `close`, when the frigate lies within two cables of her on her lee
  hand and abreast or ahead of her (not more than 60 m astern).
- **The sweep is clean on the weather side, and the wind abeam needs no exception.** Ten seeds by
  twelve courses (80 to 150 degrees off the wind on either hand), from the order at the start
  line to "Alongside":
  - Weather side: no firm or hard blow in 120 runs; 12.1 minutes on average, 18.3 at worst.
  - Lee side, as it was: four firm knocks in 120; 15.9 minutes on average, 58.8 at worst. With
    the hoy 80 or 90 degrees off the wind the lee side took 13 to 59 minutes, because the frigate,
    close-hauled herself, cannot point high enough to close the last yards.
  - With the wind abeam (her course 90 off the wind), the weather side: 10 to 12 minutes, no blow.
  The sweep is a script, not a test in the suite (it takes three minutes).
- **One change to the approved rule, from measurement: on her lee quarter he takes the weather
  side.** The answer to the first of the last three questions was "within two cables on her lee
  side, he takes the side he is on". Measured from four places close under her lee and five
  courses: abreast of her or on her bow, the lee side was the quicker in 12 cases of 15. On her
  quarter, the weather side was as quick or quicker in all five (4 to 11 minutes against 8 to 18,
  and one that never came alongside). He is astern of her there already, so the crossing costs
  little. So the exception is kept for abreast and ahead only.
- **Three things were needed to make the weather side gentle** (`src/crew/alongside.ts`):
  - To windward of her he edges down at no more than half a knot from 20 m off his place
    (`EDGE_DOWN`, `EDGE_FROM`), as the plan said.
  - He comes off his ranging-up speed sooner there (a knot over hers for each 80 m still to
    gain, against 40 m on her lee side), and drops back faster from an overrun (a knot under for
    each 20 m ahead). Without this he arrived a knot and a half over her speed with the wind on
    the quarter, overran her by 30 m, and took four minutes to drop back: par rose to 16 minutes.
  - Ahead of his place to windward he keeps up to 60 m off her track, not 15, since his leeway
    sets him down on it while he drops back.
- **The order of spilling to windward was tried both ways and left as it was** (fore topsail,
  main topsail, spanker, mizzen topsail, then the headsails). With the headsails spilled before
  the after sails she luffed too hard at low speed: the sweep stayed clean but slower (13.7
  minutes), and wake crossings got much worse (one hard blow, one of 41 minutes).
- **Crossing her wake** is new code, not a tuning of the old. On the wrong side of her and not
  yet 60 m astern, he steers two points toward her wake at the speed that brings him to it 60 m
  astern of her; if no speed he can hold would do it, he holds her course and drops back at two
  knots under her speed, edging away if within 50 m of her side. He makes no change to the sail
  plan until he is across (built without that, he made plain sail while crossing slowly and came
  up with her too fast). Wind from the north, the hoy steering east at four knots, the frigate on
  her lee hand and ordered to her weather side, minutes to "Alongside", before and after:
  - 150 m on her lee beam: 22.2 (rubbing along her) to 13.4.
  - 400 m on her lee beam: 24.9 to 19.6.
  - On her lee quarter: 14.4 to 9.9.
  - On her lee bow: 25.2, with firm knocks, to 18.0 with none.
  The plan hoped for a brisker crossing than this. To windward the angle is held to two points or
  less by how close she can lie to the wind, and dropping back takes the time it takes.
- **Not met as written: a named side reached by crossing is not always gentle.** In 15 crossings
  to the weather side from close under her lee, two ended with a firm knock as she came
  alongside, none with a hard blow. The tests of the crossing assert no hard blow.
- **His answer** names the side from her: "Her weather side: I'll range up on her larboard
  quarter.", and under her lee "She's to windward of us: I'll take her lee side, and range up on
  her starboard quarter." (`layAboardPlan` in `src/present/view.ts`).
- **Par:** 12.8 to 15.3 minutes over seeds 1 to 8 (14.2 on average; it was 13.0 to 16.6, 14.6 on
  average).
- **Tests:** `test/orders/lay-aboard-side.test.ts` (11). The stage tests in
  `test/orders/lay-aboard-words.test.ts` now name the side.
- **Golden:** only the hoy's scenario changes (the side; it ends at 2448 s, was 2474 s).

**A7, the words (2026-12-06).**

- **Courses and sail.** "Set course 285", "set course to 285", "steer a course 285", "steer a
  course of 285", "steer course 285" and "make course 285" are "steer 285". "Take in sails",
  "take sails in", "take sail in" and "reduce sails" are one step less sail. "Take in" followed by
  a sail's name is still that sail taken in.
- **Alongside.** "Come alongside the hoy", "bring us alongside her", "put us alongside the hoy",
  "get alongside" and "take us alongside" are "lay her aboard". Her side may be named: "on her
  starboard side" by name, or by the wind with "on her lee side", "on her weather side", "to
  leeward", "to windward of her". The intent carries `of: "lee" | "weather"`, and
  `compileDirective` turns it into a side from the wind at that moment (`weatherSide` in
  `src/orders/tracked.ts`).
- **"Follow the hoy"** (also "follow her", "follow in her wake", "follow astern of the hoy") is
  the master's station two cables astern. A distance changes it ("follow the hoy a cable astern").
  "Follow her motions" is unchanged: the officer of the watch has the helm. This replaces the
  earlier rule that "follow" without "motions" was not read offline.
- **"Shiver the topsails"** spills all three, each that is not shivering already; "fill the
  topsails" fills them (`TOPSAILS` in `src/cli/deck.ts`).
- **The boarders asked after.** "Prepare boarders", "stand by to board", "muster the boarders"
  and ten more phrasings are a deck order of kind `muster`, taken before the order parser, so no
  tier can read them as an order to lay her aboard. Cleared for action: "The boarders are
  mustered, sir." While clearing: "The boarders will be mustered as she clears for action, sir:
  four minutes more." Not at quarters, the first lieutenant asks "We're not at quarters, sir, and
  the boarders are mustered when the drum beats. Shall I beat to quarters?", and "yes" beats to
  quarters. That question is an inquiry marked `offered` (`offerQuarters` in
  `src/orders/officers.ts`): it is not raised from a finding, so the rule that drops a question
  whose finding has gone leaves it alone, and it is dropped once the drum beats.
- **Slips of the pen** (`src/command/slips.ts`, used in `run` in `src/cli/session.ts`). The line
  is corrected only when the game cannot place it as typed and can place it corrected. "Place"
  means a session command, a deck order, an answer to an open question, or an order the lexicon
  reads whole; a question back does not count. The words known are the lexicon's phrases, the
  deck orders', the session commands', a list of value words, and the names in sight. The
  correction is made before any paid tier is asked, so a slip costs nothing. The journal row
  keeps the line as typed and `corrected`, and the journal report lists them under "Slips put
  right".
- **Jev and the model taught.** Jev has two new orders to choose from, `match_course` and
  `keep_speed`. Its `keep_station` description now covers following a vessel and a speed over or
  under hers, `lay_aboard` covers a side of her, and the off-topic question names the boarders.
  Code reads the values once Jev has named the order (`decide.ts`: `looseGain`, `findKnots`, the
  side by the wind, "follow" as the station astern). The model has the kinds `match-course` and
  `keep-speed`.
- **The one paid re-record,** over the whole commands fixture: 452 lexicon lines right; 134 of
  140 held-out Jev lines right and 6 answered with a safe question back; 17 model lines right;
  none wrong. Of the six questions, five are older lines and one is new ("run us in on the hoy's
  lee side": "lay her aboard, or keep station on her?"). The four boarders lines held out for
  Jev ("prepare boarders", "stand by to board" and two more) all come back as no order.
- **Found in the re-record: the model's schema has a limit.** The API refuses an output schema
  with more than 16 fields of a union type, and four new nullable fields took this one to 19. The
  first live run recorded Jev's answers and every request to the model was refused, unanswered.
  The schema was cut back and the model's half recorded in a second run, with Jev's answers
  replayed. So the model's new orders share fields: `rate_kn` holds the knots over her speed and
  a speed of our own, `station_side` her side by the wind, and `with_speed` is a plain boolean. A
  test in `test/command/taught-verbs.test.ts` fails if a nullable field is added.
- **Tests:** `test/cli/alongside-words.test.ts` (22), `test/command/taught-verbs.test.ts` (11),
  five new groups and new lines in the commands fixture.
- **Golden:** unchanged.

**A11, the demo (2026-12-07).**

- **`test/cli/alongside-demo.test.ts`** plays the user's last session (seed 1) as it was typed, at
  its recorded game times, to "set topsails" at 408 s. Where that session began steering for her
  by compass (463 s, "set course 255") the demo gives the orders that session lacked: "match
  course and speed with the hoy"; "give us half a knot on her" and "starboard 6" together; "match
  her speed" when she is abreast; "grapple her" when she is within reach; "boarders away".
- **Result:** the hoy taken 13 minutes 50 seconds after the start line, against a par of 14
  minutes 47 seconds. One gentle touch, told in one line, which did not stop the game. No firm
  knock, no hard blow, no penalty.
- **One stop is left in it, and it is not for a touch.** The master warns once, "We're coming up
  on the hoy too fast, sir", while the frigate is still half a knot over the hoy's speed and
  converging. It is his forecast from that moment, and it is a danger warning, so it stops the
  game in normal auto-pause. The captain's next order ("match her speed") removes the cause, and
  the touch that follows is gentle. The test allows the warning and nothing else: no stop for a
  contact, and after the by-hand orders begin only "Fast", "Boarded" and "Finished".
- **Not as the plan wrote it: "starboard 6", not "starboard 5", and the gain and the edging in are
  given together.** Five degrees finished in 14 minutes 46 seconds, one and a half seconds inside
  par, which is no margin for a test. Given one after the other (gain, then match her speed, then
  edge in) the edging alone would take about eight minutes, by reckoning and not played: five
  degrees at four knots closes the 85 m between them at 0.18 m/s.
- **Found building it, and mended: a change of the speed asked began the master's sail work
  again.** "Match her speed" after "half a knot on her" made a new station task, whose speed
  keeper started with every sail filled. The frigate surged from 4.5 to 5.0 knots, drew 30 m ahead
  of the hoy, and her quarter was struck by the hoy's stem hard enough for a 15 minute penalty.
  Now a match order against the vessel he is already matching changes the speed asked and keeps
  the keeper (`keepStationOrder` in `src/orders/orders.ts`; a test in
  `test/orders/relative-speed.test.ts`). The first "half a knot on her" after "match course and
  speed" no longer gets a surge either, so the gain begins more slowly than it did.
- **Found and left:** by hand the result depends on timing more than is comfortable. Of ten
  variants tried (the edge at five or six degrees; "match her speed" given between 8 m short of
  abreast and 3 m past it) all took the hoy, in 13 minutes 50 seconds to 15 minutes 6 seconds.
  Wider changes did worse: a knot of gain instead of half a knot overran her and took 21 minutes,
  with two firm knocks. The cause is the looseness of the speed keeper, which lets her speed
  wander half a knot or more either side of the four knots it is holding. That is the fault already listed
  under "Found and not yet mended" for the station astern of the cutter.

## Out of scope

The time to set a close-reefed topsail from furled (noted in A9). The hoy's own behaviour. A
vessel that alters course to avoid being boarded. Teaching Jev the grapnel and boat orders, which
stay offline.
