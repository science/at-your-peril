# The Watch on Vessels: Lookouts, and a Figure for Every Vessel in Sight

**Status:** proposed 2026-12-07, not built. It waits for the user's go-ahead and the four
decisions at the end. It follows the user's session of the hoy of that morning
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
