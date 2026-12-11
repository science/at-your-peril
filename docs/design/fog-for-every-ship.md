# Fog for every ship (ticket T2)

**Status:** the user's go-ahead in the evening run of 2026-12-10 ("go in sequence through these
items"). Ticket T2 in `roadmap.md` is the brief; this plan says how it is met. Questions for the
user are in `docs/review/evening-questions.md`, under "T2".

## The fault

Our ship sees only what `clarity()` allows (`src/orders/clarity.ts`), and keeps what she has seen in
her book (`src/orders/known.ts`). Every other ship keeps a book too: `stepWorld` keeps one for every
vessel. But no commander reads it. The opposing captain, and through `sightOf` the first
lieutenant's facts about the enemy, read the truth: `sightOf(world, observer, target)` in
`src/orders/sight.ts` returns where she is, her heading, her speed and her heel, in any weather.
So in fog the *Circe*, or a French escort under a coded captain, steers for a ship she cannot see.

## The model

1. **`sightOf` reads the observer's book.** It returns the truth only while the observer's people
   have the target in sight, from her deck or her masthead, as her book has it (brought up to date
   every 5 s with the watch). The observer's own ship is always seen. A ship whose book has not yet
   been kept (the first step of a level) sees as before.
2. **A ship lost to sight is remembered, not followed.** The book keeps, besides where she was last
   seen, her heading, her way over the ground and her heel at that moment. Out of sight, `sightOf`
   returns that record, where she was then, and marks it with when she was lost (`lost`, a game
   time). It does not move her on by her last course: the commander can do that himself, and the
   coded one does it only to choose where to look.
3. **Never seen, nothing returned.** A ship his people have never seen (not yet noticed by the
   lookouts) gives `null`. The opposing captain then does nothing new: he holds his course.
4. **The opposing captain with her lost** (`src/orders/captain.ts`):
   - He takes no new decision and his tripwires do not fire. The question in hand, if any, is put
     away; nothing is on the record for it.
   - He **searches**: once, as she is lost, he steers for where she would be now on her last
     course and speed, worked from when she was lost (a dead-reckoned guess, never her truth), and
     cancels the routine that followed her (a station kept on her reads her true place). After that
     he holds the course.
   - He fires at nothing he cannot see.
   - **Sighted again,** he thinks again at once: a plan decision raised as an alarm, "assumption",
     the reason the rules already know for a plan whose grounds have changed.
5. **The first lieutenant's warning of a rake** (`lieutenant.ts`) speaks only of a ship in sight.
6. **The convoy** (`src/orders/convoy.ts`) is not changed here. Its French commanders reason from
   ranges and colours read at short range, mostly through `clearEquivalent`, and its owner, the
   first-command session, has the work in hand. What remains is listed in the questions file.

## What does not change

In clear weather every ship in a level is in sight of every other, so `sightOf` returns the truth
as before. The golden hashes of every level without fog must stay unchanged (`./scripts/test.sh
golden save` on `main` before, `golden check` after). The coded matches and the labels'
agreement (`captain-corpus.ts score`) must not move; both are clear-weather sham fights.

## Steps, test-first

1. `Known` keeps the target's motion at its last sighting; `sightOf` returns the truth in sight,
   the record out of it with `lost`, and `null` for a ship never seen (`test/orders/sight.test.ts`).
2. The opposing captain searches when she is lost, does not turn toward her true position, holds
   his fire, and thinks again when she is sighted (`test/orders/captain-fog.test.ts`).
3. The first lieutenant's rake warning ignores a ship out of sight.
4. Golden check of the clear-weather levels; the labels' score; the handoff log and the ticket
   moved to it.
