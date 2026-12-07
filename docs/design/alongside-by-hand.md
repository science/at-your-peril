# Alongside by Hand: Match Speed, Laying Aboard, Grapnels and Stops

**Status:** proposed 2026-12-06, awaiting the user's go-ahead. Nothing here is built. It follows
the user's four sessions of the hoy (`journal/2026-12-06T07-10-19-hoy.jsonl`,
`2026-12-06T23-24-49`, `2026-12-07T02-11-37`, `2026-12-07T02-16-55`), replayed at their recorded
game times with the ship's state printed beside each line. It mends what keeping station
(`keeping-station.md`), the hoy (`the-hoy.md`) and quarters (`quarters.md`) left wrong when a
captain works the ship up to a vessel himself. The steps are A1 to A9.

## The problem

The user chased the hoy by hand in all four sessions and never boarded her. Their own summary:
the order they wanted, "match speed with the hoy", seemed not to exist, and the game stopped at
every bump. The replays show eight separate faults. Times are game seconds from the journal.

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
- **Unchanged:** the distance he holds is the one at the order, and the most he adds or takes off
  to recover it is a knot.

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

### A3. He takes the side he is on, and crosses her wake faster

- **Within two cables of her and clear of her wake, he takes the side the frigate is already
  on.** Farther off, or dead astern of her, he takes her lee side as now (Falconer: the smoother
  water). The weather side already has its own order of spilling (`SPILL_WEATHER` in
  `src/crew/alongside.ts`: the fore topsail first, so she luffs away from the hoy). The captain
  can still name the side as now, by the frigate's own ("lay her aboard, starboard side to"); "on
  her lee side" and "on her weather side" join the words (A7).
- **When he must cross, he does it briskly.** Now he matches her speed while in her wake and
  works out sideways with a time constant of about 90 seconds. Proposed: he drops back to the
  crossing point and steers across at up to two points off her course. The test is the last
  session's position: from 130 m on the wrong quarter to "Alongside" in under five minutes (now
  7 minutes 45 seconds).
- **Par.** Par is the master's own run from the start line. He begins more than two cables off,
  so he should still choose the lee side and par should not move; the golden-hash check will say.

### A4. Laying aboard, he asks for the sail he needs

- With every sail drawing and the hoy drawing away for a minute, he asks, as an officer who
  notices: "She has the heels of us under this sail, sir. Shall I make sail: topsails?" Yes makes
  the plan his table gives (A1), no more than he judges she can carry.
- With every rung of his ladder spilled and the frigate still overrunning her: "We shall overrun
  her under this sail, sir. Shall I shorten sail?"
- He asks, and does not do it unasked, because the design gives the captain the sail while
  laying aboard, and the trial's orders name the sail ("You are to sail it under topsails").

### A5. "Match her course" is an order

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
  kind; both need a paid re-record (`./scripts/test.sh live`).

### A6. The grapnels stop, and can be stopped

- **Accepted only when she is abreast.** Her middle must lie between the frigate's forecastle and
  quarterdeck. Otherwise: "She's not abreast of us yet, sir."
- **The throwing ceases when she is out of reach.** When the gap passes 12 m (the distance at
  which lines that hold already part) or the speed between the hulls passes a knot, the men stop:
  "She's out of reach, sir. Avast heaving." Said once, and it stops the game, for it wants an
  order.
- **A miss says why**, when it could not have held: "Missed forward, sir: too far off" or "too
  much way between us". (A throw holds with a chance that falls to nothing at 8 m or a knot; now
  the men throw on at no chance.)
- **"Belay" stops it.** "Avast heaving" and "belay grappling" stop the grapnels alone. A bare
  "belay" belays the order in force as now, and the grapnels too if none yet holds. Lines that
  hold are let go only by "cast off", as now. The refusals name the remedy.

### A7. Words

All offline, in `src/command/lexicon.ts` and the fixture `test/command/fixtures/commands.json`.
Promotions from the journal are reviewed by a person, so this list is the proposal.

- **Courses:** "set course 285", "set course to 285", "steer a course 285", "steer course 285",
  "make course 285" read as "steer 285".
- **Sail:** "take in sail" and "take sails in" mean shorten sail a step (Jev took them for bare
  poles); "reduce sails" in the plural; "shiver the topsails" spills all three.
- **Vessels:** "come alongside the hoy" and "bring us alongside her" mean lay her aboard, and
  the side may be named from her ("on her lee side", "on her weather side"). "Follow the hoy"
  means keep station astern of her (question 5 below for the distance).
- **Boarders:** "prepare boarders", "stand by to board", "muster the boarders" are answered from
  the state of quarters ("The boarders are mustered, sir" once cleared for action; the minutes
  left before; "Shall I beat to quarters, sir?" otherwise). Jev is taught that these are not
  `lay_aboard`.
- **Slips of the pen.** A word the lexicon does not know, of five letters or more, that is one
  slip (a letter dropped, added, changed, or two swapped) from exactly one word it does know, is
  read as that word: "alonside" as "alongside", "resme" as "resume". Two candidates, and it is
  left alone ("steet" could be "steer" or "sheet"). The officer's acknowledgement names the order
  as he took it, which is the check, and the journal records the correction.

### A8. Fewer stops alongside a vessel meant to be close

The user asked whether stopping at every bump is right. For a buoy or a stranger it is. For the
vessel the ship is meant to be alongside it is not: touching her is the purpose, and quarters
already treats her so for the officers' warnings (`meantVessels` in `src/orders/world.ts`).

- **A gentle or firm touch of a vessel meant to be close is reported and does not stop the game**
  in normal auto-pause. A hard blow (over 1.5 knots between the hulls, the one that costs a
  penalty) stops it, as does any touch of anything else.
- **Touches are told once while she rubs along the side.** Now each bounce is a fresh contact and
  two lines. Proposed: "The hoy is against our starboard quarter, sir", and no more until she has
  been clear for 20 seconds or the blow is harder than the last.
- **A grapnel thrown is routine.** A miss or a hold is printed and the game runs on. Fast,
  parted, and out of reach (A6) stop it.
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

## Work breakdown (test-first, in order)

Each step follows the red/green cycle and ends with a green suite. Player-facing steps update
their help topic (`src/cli/help.ts`: `station`, `boarding`, `orders`, `time`, `sails`, `speech`)
and guide page (`docs/player/station-keeping.md`, `boarding.md`, `orders.md`, `time.md`,
`sails.md`, `understanding.md`), then regenerate
`commands.md`. `./scripts/test.sh golden save` before each step and `golden check` after says
which scenarios changed.

1. **A0, replaying a journal.** `npx tsx src/cli/journal.ts replay <file> [--every 30]`: the
   journal's lines at their game times, with a line of state between them (heading, speed, sails,
   the order and task in hand, where she lies from each vessel). The stored replies are applied,
   so it calls no service. It is the tool that found every fault above, and the tests below are
   cut from its output.
2. **A8, the stops.** Smallest and most felt. Tests on `interrupts` and on a replay of the last
   session from 890 s: one stop for the first touch, none for the gentle ones after.
3. **A6, the grapnels.** Tests in `test/orders/`; the hoy demo unchanged.
4. **A2, the master's words while laying aboard,** with `status` and the god view's line.
5. **A1, match speed.** Two fixtures from the journals (bare poles at 2.3 knots; plain sail in
   hand at 4.4): within four minutes of the order she is within half a knot of the hoy, and
   within half a cable of where she lay from her. The station demo stays green.
6. **A9, one reef at a time.**
7. **A4, he asks for sail.** Two findings in the officers' re-raise rule.
8. **A3, the side and the crossing.** Par and the golden hashes checked; the decision log says
   what moved.
9. **A5, match her course.** The order, the shared estimate, the words, then one live re-record.
10. **A7, the words.** The lexicon and fixture; Jev's labels ride on A5's re-record.
11. **A demo,** `test/cli/alongside-demo.test.ts`: the last session's opening typed as the user
    typed it, then "match course and speed with the hoy", "starboard 5", "grapple her" when the
    master reports her abreast, "boarders away"; finished inside par, with no stop for a gentle
    touch.

## Questions for the user

Each has a recommendation, built unless the user says otherwise.

1. **The side (A3):** take the side the frigate is on when within two cables, or always the lee
   side as now? *Recommended: the side she is on.* It can change what a player's run looks like,
   though not, I expect, par.
2. **Sail while laying aboard (A4):** does the master ask before making sail, or make it?
   *Recommended: he asks.* The sail is the captain's there, and the trial's orders name it.
3. **Touches (A8):** should a firm knock (half a knot to a knot and a half) on the vessel meant
   stop the game? *Recommended: no; only a hard blow.* It is printed either way.
4. **Bare "belay" while grapnels are being thrown (A6):** stop the throwing as well as the order
   in force? *Recommended: yes, if no line yet holds.*
5. **"Follow the hoy" (A7):** keep station astern of her at what distance? *Recommended: two
   cables, the master conning,* the middle of the station the boat-ahead exercise judges.
6. **Slips of the pen (A7):** correct a one-letter slip when only one known word fits?
   *Recommended: yes.* The alternative is to leave misspellings to Jev, which costs a call each
   and failed on "alonside".
7. **The held distance in match speed (A1):** keep it as the distance at the order, recovered at
   no more than a knot? *Recommended: yes, unchanged.* After a long lapse (the bare-poles case) it
   means a slow crawl back up; "close up a cable" already moves it.

## Out of scope

The time to set a close-reefed topsail from furled (noted in A9). The hoy's own behaviour. A
vessel that alters course to avoid being boarded. Teaching Jev the grapnel and boat orders, which
stay offline.
