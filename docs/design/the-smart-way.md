# The normal way and the smart way

Status: **the mechanism is built, and four trials have a proved smart way** (2026-12-08). The
hoy's does not yet beat par; what was tried and found is below, with what it needs. The other
five trials have none yet. "For the user to decide", near the end, has the open questions.

## The idea (the user, 2026-12-08)

Par is the master's own time for a trial. The user's direction, given for the hoy and as a
pattern for every level:

> Ideally intercept is the faster way to take the hoy. You could build master's runs that take
> both courses to prove that as tests, and then use the stern chase method as par. This could be
> a general concept where there's a "smart way" and a "normal way" in tests and the "normal way"
> is what calculates par, which would ensure that every level has a method available for the
> player to outsmart the course and "win" a good score.

So each trial has two runs by the master:

- **The normal way** is the plain, sure way of sailing it: the trial's own sail plan and the
  obvious orders. Its time is par, as before. Nothing in the game changes.
- **The smart way** is the same trial, from the same start in the same wind, sailed by an idea a
  player could have. A test sails both and fails unless the smart way is a minute or more inside
  par at every seed tried, with no more touches. A level with a smart way is therefore known to
  have a way for the player to beat the master, and the test keeps it true as the game changes.

A trial with no smart way yet says what idea it is owed. A way that was tried and does not beat
par at every seed is kept as a **candidate**, so that it can be measured again after any change
that might make it one.

## What is built

- **`Way`** (`src/exercise/par.ts`): a name, the idea in a sentence, the captain's orders at the
  start (`begin`) and after each step (`step`). `normalWay(exercise)` is par's orders for each
  kind of trial, as they were. `sailBy(world, way)` sails a copy of the world by a way and
  returns the time, touches, hits and the fight's figures. `computePar` is `sailBy` with the
  normal way: no par changed (the golden check: 13 scenarios unchanged).
- **`SMART_WAYS`** (`src/exercise/ways.ts`): every trial, with its smart way or `{ owed }`, a
  sentence on what was tried and what it needs. **`CANDIDATE_WAYS`**: the ways tried that do not
  yet beat par.
- **`test/exercise/ways.test.ts`**: every trial is in the table; each smart way is a minute or
  more inside par at its seeds; par is the normal way to the half second; the hoy's candidate
  finishes the trial.
- **`./scripts/test.sh ways [trial...] [--seeds 1-8]`** (`scripts/ways.ts`): par, the other
  way's time and the saving at each seed, for the smart ways and the candidates.

## Each trial

Measured 2026-12-08. Times are minutes; "saves" is par less the other way's time.

- **Out and back: carry all the sail she will bear.** Par is sailed under plain sail. Under the
  standing order to carry all she will bear ("make all sail she can carry") the master makes
  and shortens sail himself as the wind allows. Saves 106 to 121 seconds at seeds 1 to 3.
  Proved at seeds 1 and 2.
- **Out and back in a tide: the same.** Saves 82 to 113 seconds. Proved at seed 1.
- **The triangle: the same.** Saves 11 to 17 minutes. Proved at seed 1.
- **Bring to by the mark boat: the same.** Saves 161 to 216 seconds. Proved at seed 1.
- **Windward and leeward: none yet.** Carrying all she will bear is a candidate: at seeds 1 to 3
  it loses 48 minutes, loses 4 (with a touch), and saves 23. The beat to the weather mark varies
  by more than any idea could save. Owed: the master's beat
  made steady, then a way of the beat itself (the favoured tack, the lay line).
- **The narrows: none yet.** It is sailed under topsails by its orders, and the standing order
  to carry sail changes nothing in it (the same time to the half second). Owed: an idea of
  pilotage in the channel.
- **The hoy: none yet.** The next section.
- **Follow the cutter, the great guns at a mark, the sham fight: none tried.** Each is listed
  in `SMART_WAYS` with what it would need.

One idea serves four trials. That proves the mechanism and proves those levels can be beaten,
but it is the same lesson four times. The roadmap's intent, an idea of its own for each level,
is still owed for them.

## The hoy: what was tried, and why the intercept does not yet beat the stern chase

Par for the hoy is already the stern chase (`the-con.md`, P1). The intercept was built as a
master's run (`CANDIDATE_WAYS.hoy`): from the start line he steers for where her weather quarter
will be when the frigate gets there, works the course again every half minute, and gives "lay
her aboard" when close on that quarter. Over eight seeds:

- **The whole trial:** from 98 seconds outside par to 145 inside it. It is inside par at four
  seeds of eight, and a minute inside at one.
- **The chase alone:** the intercept is within 200 m of her 58 to 117 seconds sooner, at every
  seed. This part is true and stays tested (`test/exercise/hoy-intercept.test.ts`, which shares
  the working of the triangle, `interceptOf`).

Several variants of the run were measured (aiming 40 to 300 m astern of her and 30 to 60 m out,
handing over at 60 to 400 m, a shifted start line). None was inside par at every seed. Three
causes, each measured:

1. **The intercept arrives sooner and slower.** The hoy runs with the wind 120° on her quarter.
   The stern chase comes round onto that course, a broad reach, and arrives a cable astern of
   her at 6.3 knots. The intercept's course from the start line is nearer a dead run, which is a
   slower point of sail under topsails, and it must then turn onto her course: after the turn
   it has 5.0 to 5.5 knots.
2. **The master's last stretch is slow, and slowest when he arrives slowly.** Ranging up, he
   asks for her speed and a knot more for every 80 m he has still to gain on her weather side
   (`EASE_WEATHER` in `src/crew/alongside.ts`). At 20 m to go that is a quarter of a knot over
   her speed. A ship that arrives fast is carried through this stretch by her own way; one that
   arrives slower obeys it. So the ship that was ahead at a cable is alongside later.
3. **What follows varies by more than the chase saves.** By the normal way the close work takes
   4½ to 6½ minutes, and the grapnels and boarders after it two to three more, by chance.

Two changes to the close work were tried, to see whether it could be made quick enough for the
chase to decide. Both made par worse, and neither was kept:

- **A brake in ranging up** (step L6 of `laying-aback.md`): every sail spilled at once while she
  is three quarters of a knot over the speed wanted. Par rose from a mean of 14.0 minutes to
  15.3 and its spread widened (12.9 to 17.6, from 12.8 to 16.2).
- **A speed that falls as the square root of the distance left**, which is what a steady
  deceleration gives, in place of one that falls in proportion to it. Four settings were tried.
  Par's mean rose to between 15.3 and 17.6 minutes, and to 22.5 minutes at the worst seed.

The close work is a slow loop (a change at the braces, twenty seconds to judge it, then the
next) tuned to one arrival: from astern, in her wake, with way on. It does that well enough and
nothing else well. Bolting more onto it makes it worse.

**Moving the start line does not help either.** A line shifted four or eight cables toward the
side she runs to makes the intercept's gain in the chase larger (150 to 170 seconds) and the
close work after it worse by more. Crossing the present line at either end loses from half a
minute to six and a half minutes.

## What the hoy needs

Either of these would let the intercept decide the hoy's trial. Both are larger than a change of
figures, and neither is begun.

1. **The master's close work rebuilt on his table** (this is K6 of `the-con.md`, left out of
   scope there). He knows from his sail table what each step of spilled sails gives her. With
   that he can plan the last two cables: carry his way to the distance his sails need to take it
   off, then go straight to the step that holds her speed, instead of feeling for it a rung at a
   time. The aim would be a close work of about three minutes from two cables, the same within
   half a minute from astern, from her quarter or from her beam. Then the minute and more the
   intercept gains in the chase is kept to the end. It is the larger piece of work, and it would
   also mend the fault listed under "Found and not yet mended" (his close work varies by minutes
   and keeps its own fixed ladder).
2. **A different chase.** The hoy could run on a reach across the frigate's bows from further
   off, so that steering for her as she is makes a long curve and the intercept a straight line.
   The geometry gives the intercept about a sixth of the chase at these speeds: three minutes
   needs a chase of eighteen. It does nothing for the close work, so the result would still vary
   by minutes; it only makes the gain larger than the variation. `the-con.md` records why the
   present chase is short: she starts four cables to windward of a hoy that starts from rest.

My recommendation is the first. It mends the cause, and the second leaves a trial that is won
or lost in the last two cables by chance.

## Decided (the user, 2026-12-08)

1. **The hoy: rebuild the master's close work** on his sail table. Its plan is the next section.
2. **Running her as hard as she will go counts** as a level's smart way. The user added that
   orders naming a sail would make more sail insubordinate, and that the Admiralty's way was
   vaguer, leaving the blame with the captain whether he was too cautious or too bold. So the
   orders of every trial that names no sail now require "all possible dispatch" with "a due
   regard for the safety of His Majesty's ship, her masts, her sails and her people, for all
   which you will answer" (`src/exercise/orders.ts`).
3. **The player is not told.** "Par can be an undisclosed number for now, and the failure time
   is the one the player should try to beat." Nothing was added; what shows par today was left,
   and whether it should go is asked.

## For the user to decide (as it was put, 2026-12-08)

1. **The hoy:** whether to plan the rebuilding of the master's close work (1 above), change the
   chase (2), or leave the hoy without a smart way for now.
2. **Whether "carry all the sail she will bear" counts as a smart way,** or whether a level's
   smart way should be an idea particular to that level. If it counts, four levels are done. If
   not, they are proved beatable and still owed an idea each.
3. **Whether the player should be told.** Par's sail plan is not enforced on the player, and the
   master already offers more sail when she would bear it. Nothing tells the player that par is
   "the plain way" and can be beaten by a better one.
