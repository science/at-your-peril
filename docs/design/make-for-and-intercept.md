# "Make for" a ship, and "intercept" (ticket T3)

**Changed 2027-01-01** (`level-3-the-fight.md`, "Mended on the way"): the meeting place is reckoned by the speed our ship can make toward that place, and no longer by `interceptTime` at the speed she makes toward where the quarry is now (model 7 below). Until the watch has a course for a ship to windward, the master holds his tack. With no meeting place, he steers for where he would come nearest to her.

**Status:** built 2026-12-11 (see "As built" at the end). The user's go-ahead in the evening run of 2026-12-10 ("this is a very useful command
that is needed both for the ship and to signal to other ships"). Ticket T3 in `roadmap.md` is the
brief. Questions for the user: `docs/review/evening-questions.md`, "Make for and intercept".

## Today

"Make for" works for a mark and for a sea object lying still; for a boat or hoy under way it keeps
station on her, closing. For a ship under way the master refuses (`MAKE_FOR_A_SHIP` in
`compile.ts`). There is no "intercept".

## The model

1. **Two ways of going after a vessel,** both the existing `make-for` order with a `how`:
   - **"Make for her" (`how: "pursue"`):** steer for her bearing as last seen, turning onto it as
     she moves. Simple, and slow against a ship crossing ahead.
   - **"Intercept her" (`how: "intercept"`):** steer for the point where the two would meet, worked
     from her course and speed as the watch has them (`the-watch-on-vessels.md`) and our own speed,
     and worked again as those change. Inside three cables of her he steers for her, as in a chase's
     last minutes.
2. **From what the ship knows, never the truth.** Where she is comes from `sightOf` (her book: the
   truth while she is seen, her last sighting once lost; `fog-for-every-ship.md`). Her course and
   speed come from the watch's figure; until the watch has one, intercept steers as pursuit.
3. **Steering:** the aim is a point, steered for by the pilot's `navigateTo` (`src/crew/pilot.ts`):
   straight for it when she can lie the course, beating up to it when it lies in the wind's eye. The
   point is moved every 5 s (`followChase` in the world step). The watch keeps its reckoning of her
   while the order stands.
4. **Done** when she is within a cable of the aim, which for a chase is up with her: "We're up with
   her, sir."
5. **Out of sight during the chase,** the master says so once and stands on for where she would be
   by her last course and speed.
6. **Too fast to be caught:** "intercept" is answered that she cannot be caught if no meeting point
   exists at our speed: "She's the faster ship, sir: we'll not come up with her so. I can chase her,
   and hope she alters." Our speed is the table's for her present sail plan with the wind where the
   meeting would put it (`tableSpeed`, now shared from `objectives.ts`), and never less than she is
   making now.
7. **The arithmetic** is one function in `src/core/relative.ts`, `interceptTime(rel, vel, speed)`: the
   least time at which a ship at our speed can be where she will be, or null. The convoy, the prize
   crews and the coded captains can use it later.
8. **The words:** an `Intent` of kind `intercept` (a target), read by the lexicon ("intercept the
   hoy", "cut her off", "head her off"); "make for" a ship is the existing make-for intent, now
   compiled for a ship. Jev's verb and the model's kind for `intercept` wait in
   `docs/review/rerecord-queue.md` for the paid re-record, as the colours did.

## Steps, test-first

1. `interceptTime` (`test/core/relative.test.ts`).
2. The intent, its lexicon frame and fixture group (`intercept`), the coverage test's queue.
3. Compiling: "make for" a ship is a pursuit; "intercept" a ship is an interception, or the answer
   that she cannot be caught (`test/orders/chase.test.ts`).
4. The chase sailed: from astern, "make for" closes the range; against a ship crossing ahead,
   "intercept" comes up with her sooner than "make for"; lost in fog, the master says so.
5. The help and the player guide; the queue for the re-record.

## As built (2026-12-11)

All five steps are built, test-first. What differs from the plan, and what was found:

- **The order is `chase`, not `make-for` with a `how`.** An `OrderSpec` of its own,
  `{ kind: "chase"; target; name; how: "pursue" | "intercept" }`, so that "make for" a mark is left
  exactly as it was. "Make for" a ship compiles to `chase` with `how: "pursue"`; the `intercept`
  intent compiles to `how: "intercept"`, or to `make-for` for a mark or a boat lying still.
  "Make for" a boat or hoy under way still keeps station on her, closing, as it did.
- **Where she is** comes from her book (`sightOf`) for a ship and from `trackedVessel` for a boat or
  hoy (`quarryOf` in `src/orders/chase.ts`). **How she moves** comes from the watch's figure
  (`crew.watch.on[id].est`) while she is in sight. Until the watch has a figure (about a minute
  for a ship a mile or two off), intercepting steers for her as she lies. Once she is lost, her
  last sighting's course and speed are used to reckon where she would be.
- **Our speed** for the meeting point is the best of the speed she makes now and the sail table's
  best speed made good toward her bearing under plain sail (`bestMadeGoodKn` in
  `objectives.ts`), so the meeting point is worked as if sail were made for it.
- **A meeting point dead to windward is not refused.** The ticket asked for the master to say so.
  The pilot beats up to the point instead, as it does for a mark, and the point moves as she moves.
  See the questions.
- **The names:** the ship is named as her book has her ("Make for the brig, aye aye, sir"), never
  by her own name before it is known. `test/cli/thick-weather.test.ts` checks it, and no longer
  expects the old refusal.
- **Measured** (the test's scenario: our frigate east at 8 knots in force 5 from the north, a
  frigate under close-reefed topsails two miles south steering west at six knots): making for her
  took 20.6 minutes to come up with her, intercepting 17.1. The ideal figures for those speeds
  are about 20.5 and 16.5.
- **The god view** shows the point he steers for as the route's aim, as for any route. Nothing
  new was drawn.
- **The other ships** do not use it yet. `quarryOf`, `meetingPoint` and `chaseLeg` take any
  vessel, but `meetingPoint` reads our ship's sail table. A prize master or an escort told to
  "make for" a ship by signal is the first-command session's work (it holds the signals); its
  executor is `issueOrder(world, { kind: "chase", ... }, vessel)`, once `meetingPoint` takes the
  vessel.
- **Words:** "We're up with the brig, sir: a cable off." "We've lost sight of the brig, sir. I'm
  standing on for where she'd be by her last course." "The brig in sight again, sir."
  `CANNOT_INTERCEPT`: "She's the faster ship on that course, sir: we'll not head her off so. I
  can make for her, and hope she alters."
- **The re-record:** Jev's verb and the model's kind for `intercept` are queued in
  `docs/review/rerecord-queue.md`; until then the lexicon reads it, and Jev and Claude do not.
- **Meeting her on her own course** (2027-01-01, `ontoHerCourse` in `chase.ts`): a ship that runs toward us is met on her own course. Before, the master steered for the
  meeting place to the last, crossed her on the opposite course, said that he was up with her, and in a quarter of an hour she was 27 cables off. Now he begins his turn in time to
  finish it, goes round before the wind and never through it, edges in by fifty degrees at the most, and is not "up with her" till he is within thirty degrees of her course. Once
  turned he keeps to it till he is well astern of her. If the meeting place moves to his other tack and she would be
  up with him before he could go about and gather way, he bears round onto her course at once (`ABOUT`). It does nothing for a ship that he has to catch from abaft her beam, nor for one that hardly moves. No scenario of the golden check gives this order, and the hoy's
  "intercept" (`stages`, `ways`) is that trial's own steering and not this order. So neither says anything of it. What does: `chase.test.ts`, `player-words.test.ts`, `thick-weather.test.ts`, and
  the lesson `learn-strange`, whose tests pass.
