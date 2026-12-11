# "Make for" a ship, and "intercept" (ticket T3)

**Status:** the user's go-ahead in the evening run of 2026-12-10 ("this is a very useful command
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
