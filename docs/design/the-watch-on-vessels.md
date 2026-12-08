# The Watch on Vessels: Lookouts, and a Figure for Every Vessel in Sight

**Status:** built 2026-12-07 (V0 to V6), on the user's go-ahead and "yes" to the four
recommendations at the end. [As built](#as-built) says how each step came out, what the user's
session now measures, and what was not met as written. It follows the user's session of the hoy
of that morning
(`journal/2026-12-07T17-25-52-hoy.jsonl`), replayed at its recorded game times with the master's
work printed every few seconds. The steps are V0 to V6.

## Why

The user paused that session with the frigate at 5.93 knots. The orders standing were "match
speed with the hoy" and "match course with the hoy", and the hoy was making 4.0 knots. The speed
shown was the truth: the fault was the ship's handling.

Seven faults were found in the replay. This plan mends the first three, which are one matter: what
the master knows about another vessel, and what he keeps when one order follows another.

1. **His reckoning of a vessel dies with the order that used it.** The next order about her waits
   45 seconds for a new one, and until then he leaves the helm and the sails alone.
2. **A change from one speed order to another begins his sail work again.** Every sail he had
   spilled is filled first.
3. **A new speed order waits out the pause from his last change of sail** (30 seconds) before he
   looks at it.

The other four are listed under [What this plan does not mend](#what-this-plan-does-not-mend).

## The problem, measured

From the replay of the session:

- **813 s, "give me 5 knots from the sails".** A speed of our own replaces matching the hoy. The
  master stops sighting her and his reckoning of her is dropped.
- **821 to 860 s.** Three orders to the helm bring the wind from broad on the quarter to nearly
  abeam, and it rises from 11 to 15 knots. The master's own table gives 6.4 knots for whole
  topsails on that course in that wind.
- **876 s, "match speed with the hoy".** The mizzen topsail he had spilled for the speed of our
  own is filled. He begins sighting the hoy afresh.
- **883 s, "match course with the hoy".** It uses the same reckoning, so the helm waits too.
- **876 to 921 s.** Nothing is done. Every sail draws. 5.05 knots becomes 6.05.
- **921 s.** "I make the hoy four knots." He spills six sails. She peaks at 6.26 knots at 938 s
  and is 70 m ahead of the hoy at 978 s.

Each mend was prototyped, the journal replayed, and the prototype removed. What the frigate would
have been doing:

- **As played:** 5.93 knots at the pause (916 s), a peak of 6.26, 70 m past the hoy and still
  drawing ahead.
- **With a standing watch only (fault 1):** 5.82 knots at the pause, a peak of 5.96, 57 m past.
  He has her speed at once, but his new sail work begins from nothing: he orders two sails
  spilled and then waits his 30 seconds.
- **With the sail work also handed on (fault 2):** about 5.66 knots at the pause, a peak of 5.70,
  35 m past.
- **With the new order also judged at once (fault 3):** 4.85 knots at the pause, a peak of about
  5.2, 11 m past, and abreast of her again at about 1006 s.

So the watch alone is worth a tenth of a knot here. It is the right foundation, and it is not the
mend by itself. That is why V4 is in this plan.

## The user's decisions (2026-12-07)

- **The lookouts keep track of every vessel in the area,** her bearing and her speed, all the
  time, and can call any one of them down. The master is given the figure; he does not begin
  looking when the captain speaks.
- **The first estimate takes time, and how long depends on the range.**
- **If an order needs a figure the watch has not yet got, the captain is told how much longer it
  will take.** (Whether the order is then refused or held is decision 2 below.)
- **Lookouts become one of the ship's company's teams, with skills** (`ships-company.md`,
  `roadmap.md`). For now they are as skilled as is feasible, like the rest of the ship: not
  perfect.

## What the period did, and how the game says it

- **Crosstrees, not a crow's nest.** `first-person-view.md` already settles it: a King's ship of
  1805 has tops and crosstrees, and her lookouts sit there.
- **The lookout sees and hails.** A sail, where away, what she is, how she heads, and when she
  alters: she makes sail, bears up, hauls her wind, heaves to. He has no instrument aloft.
- **The figure is worked on deck.** Her course and speed come from compass bearings and from the
  angle her masthead makes, taken with a quadrant, by the officer of the watch, the master or a
  mate (Glascock, in `docs/references/station-keeping.md`). This is what `src/crew/estimate.ts`
  already models.
- **So the game has one watch with two parts.** The lookouts decide when a vessel is first seen
  and when her alteration is seen. The deck works the figure from then on, all the time she is in
  sight. The master speaks the figure ("I make the hoy four knots, sir"); the lookout speaks the
  hails. Mechanically it is one piece of state, and the two parts are two skills later. This is
  decision 1 below: it keeps the user's mechanism and changes only who is said to hold the
  quadrant.

## Proposed behaviour

### V1. A standing watch

- **Each ship's crew keeps a reckoning of every vessel in sight.** It is the reckoning that
  exists today (`Reckoning` in `src/crew/station.ts`: the sightings, the fitted track, her track
  over the ground), one for each vessel, kept up every step whether or not an order needs it.
- **A vessel is what `trackedVessel()` says it is:** the hoy, the cutter, later another ship. A
  buoy or a mark boat is not.
- **In sight is decided by the rule the captain's view already uses** (`sightRange` in
  `src/present/view.ts`), moved down to a layer the crew may import, so the two cannot disagree.
  There is no fog, night or smoke yet; when there is (`roadmap.md`, step 2.4) this is where it
  goes.
- **The orders borrow it.** Keeping station and steering her course hold no estimate of their
  own. The passing of a reckoning from one order to the next in `keepStationOrder`, and the rule
  that the two orders "share one reckoning", both go: there is only one.
- **Lost, lashed alongside or hoisted in:** her reckoning is dropped.
- **No chance is drawn.** The error stays rounding and lag, as now, so nothing here touches the
  world's random stream.
- **Whose watch.** The state lives with the crew, so another ship can have one (the opposing
  captain of gunnery D9, `people-aboard.md` M3). In this plan only our own ship keeps it.

### V2. The time to a fix depends on the range

- **Today:** a figure after 45 seconds of sightings, whatever the range, fitted through the last
  90 seconds.
- **Proposed:** he gives a figure when his track is good to a quarter of a knot. That is reckoned
  from what is already in the model: a bearing to half a degree, a range to a hundredth of itself
  and never better than 5 m, a sighting every 5 seconds, and the time the sightings span.
- **What that comes to, by reckoning** (to be measured in the step, and the quarter knot adjusted
  so that the hoy's opening range gives the 45 seconds it gives now):
  - close aboard, to a cable: about 20 seconds;
  - 500 m: about 25 seconds;
  - 7 cables (the hoy at the start line): about 45 to 50 seconds;
  - a mile: about a minute;
  - 3 miles: about two and a quarter minutes;
  - 5 miles: about three minutes.
- **The sightings kept grow with the range:** 90 seconds, or the time a fix needs if that is
  longer.
- **"How much longer"** comes from the same reckoning: the sightings still wanted at the range
  she is at, times five seconds.

### V3. What the captain is told

- **The order's reply carries the figure when he has one.** "Match the hoy's speed, aye aye, sir.
  I make her four knots, steering W by N." Today that line comes up to a minute after the order.
- **No fix yet (recommended): the order is taken and held.** "Match the hoy's speed, aye aye,
  sir, as soon as I have her: half a minute more." The helm and the sails stay as they are until
  the fix, and then he says "I make the hoy four knots" and begins.
- **No fix yet (the alternative): the order is refused.** "I have not her speed yet, sir: half a
  minute more." The captain gives the order again when the time is up.
- **How often it will happen:** only in the first 20 to 60 seconds after a vessel comes in sight.
  In today's scenarios every vessel is in sight from the start, so after the first minute of a
  game it does not happen at all.
- **A question to the watch.** "What do you make of the hoy?" is answered with her bearing and
  range, her course and speed, or how much longer the watch needs. It is answered at once, like
  `status` and `marks` (`src/cli/session.ts`): it is not an order and changes nothing.

### V4. One order's sail work passes to the next

- **A speed order that follows another keeps the keeper.** A speed of our own after matching a
  vessel, matching a vessel after a speed of our own, and matching another vessel: the sails stay
  spilled as he has them, and so does his knowledge of how fast her speed is changing. Alongside
  by hand's A11 did this for a change of the speed asked of the same vessel; this is the same
  rule for every such change.
- **The speed newly asked is judged at once.** The 30 second pause after a change of sail is for
  judging that change. A new order is a new question, and he answers it without waiting.
- **Not for the captain's own sail orders.** "Set topsails" or "fill the mizzen topsail" takes
  the sails back, as now, and every sail he spilled is filled.

### V5. The god view and the demo

- **The frame carries the watch:** for each vessel, whether there is a fix, the time still
  wanted, and the estimated position, course and speed. The page draws each estimate beside the
  true vessel, as it draws the station's estimate today.
- **`test/cli/watch-demo.test.ts`** plays the lines of the user's session at their game times and
  checks what the prototype measured:
  - the reply to "match speed with the hoy" at 876 s names her speed;
  - the frigate is under 5.0 knots at 916 s (as played, 5.93);
  - she never passes 5.3 knots after 876 s (as played, 6.26).
- **A second, shorter script from a clean start:** match her speed, a speed of our own, match her
  speed again. The second match changes the sails within 15 seconds.

### V6. Help, the player guide and the roadmap

- **Help and guide:** the topic `station` and `docs/player/station-keeping.md` say that the watch
  follows every vessel in sight, what the first figure costs in time at each range, and what is
  kept from one speed order to the next.
- **`ships-company.md`:** the lookouts' skills gain the watch on vessels beside spotting hoists.
  The numbers a skill would change are named in the code as its hooks: how soon a vessel is first
  seen, how soon her alteration is seen (the lookouts), how coarse a bearing and a range are, and
  so how long a fix takes and how good it is (the deck).
- **`roadmap.md`, milestone 2 step 4 (perception and contacts):** the watch is its first slice.
  That step adds detection by visibility and height of eye, identification in stages, and the
  hails.

## What this plan does not mend

Four faults from the same session need their own plan, the speed keeper's. It is the fault
already listed in `CLAUDE.md` as found and not mended (the station astern of the cutter kept
loosely).

4. **"Match speed" is not her speed when the courses differ.** He matches her speed measured
   along our heading, adjusted by up to a knot to hold the distance as it was when he was told.
   At 458 s, 45° off her course, he wanted 2.1 knots and spilled three sails at 3.6 knots, with
   the hoy making 4.0.
5. **The keeper judges her by her speed plus 90 seconds of her present acceleration.** A turn, a
   gust and the hands making sail all look like the answer to his last change. At 566 s she had
   just reached the speed asked, and he spilled four sails at once.
6. **He carries more sail than close work can bear.** Whole topsails gave 2.4 knots over the
   hoy's speed, and his rule allows 2.5. Holding her speed then keeps four or five sails spilled.
7. **The helm lay 5° past the course ordered** for 25 seconds with 16° of rudder against it. It
   looks like weather helm that the helmsman corrects slowly. Not confirmed.

With V1 to V4 the frigate in that session still takes a firm knock from the hoy at about 905 s.
Faults 4 to 6 are why.

## Effects on what is built

- **The hoy and the boat (and working up, which holds both):** an order about a vessel takes
  effect up to 45 seconds sooner, and the master's "I make her..." moves into the order's reply.
  Their golden hashes change, and their pars (which are played, not written) move a little. To be
  measured in V1 and recorded.
- **Every other scenario:** unchanged. The watch draws no chance and nothing reads it.
- **Tests that wait for the first figure** (`test/crew/station.test.ts` and its neighbours) are
  changed to the new time for their range, in V2, each with the figure measured.
- **`people-aboard.md` M4** (the master's work as a table of who has the helm and the sails, not
  yet built) is not in the way: the watch is the crew's knowledge, apart from who is using it.

## Work breakdown (test-first, in order)

- **V0, the baseline.** `./scripts/test.sh golden save`. The user's session as a replay test that
  fails today on the three figures in V5.
- **V1, the standing watch.** The reckonings on the crew; in sight by the shared rule; station
  and her-course read it. Tests: a vessel in sight has a fix before any order names her; a match
  order given after a speed of our own has her speed in the same step; a vessel lashed alongside
  or out of sight has none; the world's random stream is untouched (a game with and without a
  vessel order draws the same).
- **V2, the fix by range.** Tests: the time to a first figure at 30 m, 7 cables and 3 miles; the
  figure is within a quarter knot of the truth when first given, at each; the time still wanted
  falls to nothing as the sightings come in.
- **V3, the words.** The reply with the figure; the reply without one (as decision 2 settles);
  "what do you make of the hoy". Lexicon lines and the fixture; no change to Jev's or the model's
  descriptions, so no live re-record.
- **V4, the hand-over.** Tests: after a speed of our own with two sails spilled, "match her
  speed" leaves them spilled; the first change of sail under the new order comes within the
  hands' ten seconds, not after 30 more; a sail order of the captain's still fills everything.
- **V5, the god view and the demo.** The frame's watch layer with its unit test; the two scripts.
- **V6, the documents.** Help, the guide, `commands.md` regenerated, `ships-company.md`,
  `roadmap.md`, the decision log, the handoff log, As built here.

## Decisions for the user

**Answered 2026-12-07: yes to all four recommendations.**

1. **Who holds the quadrant.** Recommended: the lookouts see and hail, the deck works the figure,
   and the master speaks it, as in the section on the period above. The mechanism is the user's:
   one standing watch on every vessel. The other choice is that the lookouts themselves call down
   the speed, which the period's practice does not support.
2. **An order before there is a fix.** Recommended: taken and held, with the time said. Refused,
   the captain must type the same order again half a minute later, and under compressed time that
   is a stop and a retyping for nothing. The user's message proposed refusing; either is a few
   lines.
3. **Good to a quarter of a knot** as the mark of a fix, which gives the times listed in V2.
4. **V4 in this plan.** Recommended. Without it the standing watch changes the session's 5.93
   knots to 5.82.

## Out of scope

- **Fog, night, smoke, height of eye, identification in stages, false colours:** `roadmap.md`,
  milestone 2 step 4.
- **The lookout's hails** ("Sail ho", "she's bearing up") and a figure begun afresh when she is
  seen to alter. Today the figure lags an alteration by up to its 90 seconds of sightings. Worth
  doing with step 4 of milestone 2, and to be measured first: the hoy takes about three minutes
  to gather her way, and a figure begun afresh in the middle of that may be worse, not better.
- **Laying aboard** (`src/crew/alongside.ts`) steers by the vessel's true position and way, not
  by a reckoning. It could read the watch; that changes every laying aboard and belongs with the
  speed keeper's plan.
- **The gun captains' estimate of the range** (`gunnery.md`, `fall-of-shot.md`) is a separate
  matter and stays so.
- **Lookouts as people** with skill, condition and willingness: `ships-company.md`.
- **Faults 4 to 7** above.

## As built

Built 2026-12-07, V0 to V6, test-first. What each step came to, and what was not met as written.

**Where it lives.**

- **The watch:** `src/crew/watch.ts`. `CrewState.watch` holds a `Reckoning` for each vessel
  (her `VesselEstimate`, her track for a station astern, and the figure the master last told the
  captain). `stepWatch` runs inside `stepCrew`, on the watch's own clock, and takes a sighting of
  every vessel every five seconds.
- **Which vessels are in sight:** `vesselsInSight` in `src/orders/tracked.ts`. `sightRange`
  moved there from `src/present/view.ts`, so the captain's view and the watch use one rule.
  `keepWatch` in `src/orders/world.ts` refreshes the list when a sighting is due, and drops the
  reckoning of a vessel no longer in sight that no order is about.
- **The orders read it:** `StationTask` and `CourseTask` no longer hold an estimate, a clock or a
  track. `keepStation` and `stepMatchCourse` lost the arguments that passed them.
- **The time to a fix:** `FIX_SPANS`, `fixSpan` and `fixIn` in `src/crew/estimate.ts`.
- **The words:** `watchFigure` and `figureWithOrder` (`tracked.ts`), `figureWords` and
  `waitWords` (`src/present/text.ts`), the reply in `issueAndSay` (`src/cli/session.ts`), the
  question in `src/cli/deck.ts` (`MAKE_OF_FRAMES`, `makeOf`).
- **The hand-over:** `askAnew` in `src/crew/speed-keeper.ts`; `isSpeedOrder` and `takeKeeper` in
  `src/orders/orders.ts`.
- **The god view:** `WatchFrame` and `ShipFrame.watch` in `src/inspect/frame.ts`; the layer
  "watch on vessels" and the "watch:" line of the Officers panel in `tools/viz`.
- **Tests:** `test/orders/watch.test.ts`, `test/crew/estimate.test.ts`,
  `test/cli/watch-words.test.ts`, `test/orders/speed-handover.test.ts`,
  `test/cli/watch-demo.test.ts` (the user's session, and the short script),
  `test/inspect/frame.test.ts`.

**The user's session, replayed through the game as built** (`test/cli/watch-demo.test.ts`):

- **Speed at 916 s, where the user paused:** 4.59 knots. As played, 5.93.
- **Greatest speed after the second "match speed with the hoy" (876.5 s):** 4.95 knots, at
  887 s. As played, 6.26.
- **Overrun:** none. As played she ran 70 m past the hoy. As built, from the order to 1100 s, she
  is never nearer than 35 m astern of the hoy's beam, and does not touch her.
- **The reply at 876.5 s:** "Match the hoy's speed, aye aye, sir. I make her four knots, steering
  W by N." The change of sail is at the braces by 888 s.
- The plan expected a firm knock at about 905 s to remain. It did not happen in this replay. Faults
  4 to 6 are still there, and are why she closes to 35 m astern when the order was to hold the
  55 m she had.

**Not met as written.**

- **V2: close aboard the first figure takes 45 seconds, not about 20.** The rule "good to a
  quarter of a knot, 19 times in 20" does allow about 25 seconds within a cable, and it was built
  that way first. Acting on a figure that rough, the master touched the cutter in his own par run
  of the boat trial, and three station tests ran outside their tolerances. So within seven cables
  he takes the 45 seconds he always took. Beyond that the span grows with the range, as measured
  over 1,620 pairs of courses, speeds and bearings at each range: 60 s at a mile, 105 s at two
  miles, 145 s at three, 205 s at four.
- **V3: the wait is worded differently.** "Match the hoy's speed, aye aye, sir. I shall have her
  course and speed in half a minute." The plan's "as soon as I have her: half a minute more" read
  badly after the longer acknowledgements ("And steer the hoy's course.").
- **V3: he does not say a figure twice.** Not in the plan. A figure he gave within two minutes
  (`SAID_STANDS`), unchanged by a quarter of a knot or a point, is left out of the next reply.
  Without it "give us half a knot on her", "match her speed" in quick succession said the same
  sentence each time.
- **V3: the question is for vessels only.** A buoy or a mark boat has no course and speed;
  `marks` already says where they bear.
- **V4: the hand-over is between speed orders only:** a speed of our own, and matching a vessel
  (with or without an amount over or under). A station the master cons (keep station, close,
  separate, follow her motions) begins with a keeper of its own, as before.
- **V5: the golden hashes of the hoy and the boat did not change** with V1 to V4, against the
  plan's expectation: all twelve scenarios were unchanged. The golden script's hoy is laid aboard,
  which steers by the vessel's true place and reads no reckoning, and its boat scenario is played
  with the common sailing orders, which name no vessel. The frame's new `watch` field then
  changes every hash, so a baseline saved before this landing no longer compares.
- **Effects, pars:** the hoy's par is unchanged at seeds 1 to 8 (765 to 920 s). The boat's par
  moved at seven of the eight, by a few seconds to five minutes either way: 42 to 56 minutes, where
  `main` gave 43 to 61.

**Tests that changed, and why.**

- **`test/cli/alongside-demo.test.ts`** (alongside by hand's demo). "Match course and speed with
  the hoy" at 463 s used to wait 45 seconds for a figure, and the frigate ran on under the hoy's
  stern in that time and came round on her lee quarter. Now he has the figure and turns at once,
  so she ends the turn on the hoy's weather quarter. The script's next line is therefore
  "larboard 4", where it was "starboard 6". It finishes in 9 minutes 3 seconds against a par of
  14 minutes 47.
- **Replies that now carry the figure or the wait** in `test/cli/boat-ahead-demo.test.ts`,
  `test/cli/follow-cutter-demo.test.ts`, `test/cli/match-course.test.ts` and
  `test/orders/relative-speed.test.ts`.
- **`test/cli/help.test.ts`** runs the example commands of the topic `watch` in the hoy
  scenario, because its questions want a vessel.
- **`test/orders/two-ships-guns.test.ts`** (people aboard M2) checks that another ship's firing
  leaves our crew exactly as it would have been. It now compares our crew apart from its watch:
  the watch holds where our people saw her, and firing moves her a little, so that part differs
  as she does. Any later test that compares a whole `CrewState` across two worlds in which
  another vessel moves differently will meet the same thing.

**Found and not mended.**

- **A higher speed asked after a hand-over is gained slowly.** In the short script, "make five
  knots" at 600 s finds the frigate at 3.7 knots with five rungs spilled. With the hand-over he
  fills a rung at a time: 4.1 knots after 90 seconds, 4.8 at the most, after 135. Without it
  (every sail filled, as before V4) she passed 5.0 knots in 50 seconds, ran on to 5.3, and he
  then spilled six rungs and she fell to 4.4. Neither holds five knots. The cause is fault 5: he
  judges her by her speed plus 90 seconds of her present acceleration, which at the moment of the
  order still belongs to the sail change before it. It goes to the speed keeper's plan with
  faults 4 to 7.
- **Only our own ship keeps a standing watch.** Another ship's crew has a `watch` too, and it
  holds only the vessel her own order names.
