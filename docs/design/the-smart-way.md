# The normal way and the smart way

Status: **the mechanism is built, and six trials have a proved smart way** (2026-12-08; following
the cutter 2026-12-14, T43). The hoy's does not yet beat par; what was tried and found is below,
with what it needs. The other three trials have none yet. "For the user to decide", near the end, has the open questions.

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
- **The triangle: the same.** Saves 11 to 17 minutes. Proved at seed 1. Since the master beats by lay lines
  (T64, 2026-12-15) it saves 5 to 12 minutes at seeds 1 to 3.
- **Bring to by the mark boat: the same.** Saves 161 to 216 seconds. Proved at seed 1.
- **Windward and leeward: none yet.** Carrying all she will bear is a candidate: at seeds 1 to 3
  it loses 48 minutes, loses 4 (with a touch), and saves 23. The beat to the weather mark varies
  by more than any idea could save. Owed: the master's beat
  made steady, then a way of the beat itself (the favoured tack, the lay line).
  The master's beat was made steady by T64 (2026-12-15: he beats by lay lines). Carrying all she will
  bear now saves 4 to 34 minutes at seeds 1 to 8 but seed 6, where it loses half a minute, so it is
  still a candidate (34 at seed 4, where the master's par is 116 minutes). Owed: a way of the beat itself (the favoured tack, playing the shifts).
- **The narrows: none yet.** It is sailed under topsails by its orders, and the standing order
  to carry sail changes nothing in it (the same time to the half second). Owed: an idea of
  pilotage in the channel.
- **The hoy: none yet.** The next section.
- **Follow the cutter: clear her away before the order to hoist her out** (T43, the user,
  2026-12-14). The time runs from that order, so the clearing away done first (three minutes from
  the booms, while the ship heaves to) comes off the clock and the hoisting starts from the hook on.
  Saves 234 seconds at seeds 1 to 4. Proved at seeds 1 and 2.
- **The sham fight: none tried.** It is listed in `SMART_WAYS` with what it would need. (The great
  guns at a mark have theirs, judged on hits: `approaches`.)

One idea serves four trials. That proves the mechanism and proves those levels can be beaten,
but it is the same lesson four times. The roadmap's intent, an idea of its own for each level,
is still owed for them.

**The pilot's channel** has one too, and is no trial: the last load of soldiers fetched while the ship goes out (`the-pilots-channel.md`, "The smart way").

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

1. **The hoy: rebuild the master's close work** on his sail table. It was tried eleven ways the
   same day and none was landed: "The close work: tried, and not landed" below says what was
   measured and what it would take.
2. **Running her as hard as she will go counts** as a level's smart way. The user added that
   orders naming a sail would make more sail insubordinate, and that the Admiralty's way was
   vaguer, leaving the blame with the captain whether he was too cautious or too bold. So the
   orders of every trial that names no sail now require "all possible dispatch" with "a due
   regard for the safety of His Majesty's ship, her masts, her sails and her people, for all
   which you will answer" (`src/exercise/orders.ts`).
3. **The player is not told.** "Par can be an undisclosed number for now, and the failure time
   is the one the player should try to beat." Nothing was added; what shows par today was left,
   and whether it should go is asked.

## The close work: tried, and not landed (2026-12-08)

The user's go-ahead was to rebuild the master's close work on his sail table, so that the minute
the intercept gains in the chase is kept to the end. Eleven variants were built and measured over
seeds 1 to 8, both ways, with `./scripts/test.sh stages` (new: `scripts/hoy-stages.ts`). None is
landed. `src/crew/alongside.ts` and `src/crew/speed-keeper.ts` are as they were.

**Why none is landed.** Every variant that made the intercept faster also made the frigate rub
the hoy's side before she was made fast, in a third to nine tenths of the runs, and in some the
grapnels parted. The landed code touches her in none of sixteen runs. A gentle touch costs
nothing by the trial's rules, but these were not chosen: she was sliding onto the hoy with the
helm over the other way.

**The measure as landed** (seconds from the start line, seeds 1 to 8):

- The normal way: 765 to 971 in all (mean 841). Close work, from 200 m off to "Alongside": 272
  to 387. After "Alongside", the grapnels and the boarders: 110 to 185.
- The intercept: 750 to 929 in all. It is within 200 m of her 60 to 110 s sooner. Its close
  work takes 339 to 415.
- The intercept saves −99 to +145 (mean 11). She touched the hoy in no run.

**The variants** (what the intercept saves, seeds 1 to 8; touches are before she is fast):

1. Steering by the course that makes good the speed across he wants; her speed kept by his
   table's ladders; half a knot over her kept to the last few metres. Saves 0 to 148 (mean 90).
   Par 740 to 904. Touches were not yet being counted.
2. As 1, closing the last six metres twice as briskly, "Alongside" only within 2.5 m of his
   place. Saves −108 to 278 (mean 128). At seed 3 she struck the hoy's side, sheered off,
   parted the grapnels and came back onto her with the bow.
3. As 2, with a little helm for her speed across. Saves 8 to 258 (mean 110). Touched in 14 of
   16 runs.
4. As 3 without the brisk closing. Saves 6 to 121 (mean 80), par 769 to 862: the tightest par
   of any. Touched in 9 of 16.
5. As 4, the helm for her speed across as stiff as the landed rule, his aim 3 m off her rail.
   Saves −38 to 182 (mean 73). Touched in 6 of 16.
6. As 4, his aim 4 m off her rail. Saves −16 to 271 (mean 119). Par 747 to 1034. Touched in 6
   of 16.
7. As 4 with that work's own ladder in place of his table's. Saves −104 to 341 (mean 92). Par
   741 to 1244. Touched in 5 of 16.
8. The new steering alone, on the landed ladder and the landed approach. Saves −729 to 532
   (mean −56). The grapnels parted in 4 runs.
9. As 8, closing his place at half the rate. Saves −332 to 595 (mean −3).
10. As 4, going back to the side's own ladder for two minutes whenever she carried helm away
    from the hoy and still set down on her. Saves −103 to 304 (mean 109). Touched in 6 of 16.
11. The landed steering kept, and the new course used only to bring her round onto the hoy's
    course when handed over more than 27° off it. Par unchanged (the golden hashes too). Saves
    −235 to 232 (mean −22): worse than as landed.

**What was found.** Each of these is a fact about the model that the next attempt can start from.

1. **Handed over on her beam with way on, the landed steering throws the helm from side to
   side.** It puts the helm over by how far her speed across falls short of what he wants.
   Measured in a hand-over 60 m astern of the hoy and 110 m out, standing in at 40° with six
   knots on: the helm is hard over for 68 to 205 seconds, and he is alongside in 352 to 707.
   Steering the course that makes the speed across good, the helm is hard over for a second at
   most and he is alongside in 150 to 180. This part is sound, and is the gain.
2. **The landed rule makes good about half the speed across it is written for, and to windward
   it lies three or four metres outside its aim.** It aims 2 m off her rail and lies 5 or 6 off.
   That, and not design, is what keeps her off the hoy's side. A rule that keeps its aim has to
   aim further off, and to be as stiff against a sheer as the landed rule is.
3. **His table's steps hold her speed more steadily than that work's own ladder.** With them
   the time after "Alongside" evened out (110 to 185 became 110 to 155 in the best variants),
   because each step leaves the helm near balance and a change at the braces does not sheer her.
4. **But to windward of the hoy several of his table's steps leave her unable to luff away.**
   The step with the main topsail shivering and the mizzen topsail aback leaves little but her
   forward sails drawing. His table gives it no helm, measured on a steady course. Edging in
   with the way coming off her she carried 28° of helm away from the hoy and still slid onto
   her. That is the reason this work has a ladder of its own for each side (`the-con.md`, K6),
   and it stands.
5. **His number never moves in the close work.** He corrects his table by what she does when
   she is steady (`rho`), and ranging up he is never steady by that rule: a change every twenty
   seconds. So an error of half a knot in the table stays. At one seed he lay 20 m astern of
   his place for five minutes, wanting a quarter of a knot more and believing he had it.
6. **She loses way slowly:** about a knot in a minute and a half with nearly everything
   spilled. Carrying his speed to the last and braking, he ran 15 m past his place. The landed
   approach (a knot and a half over her, eased from 60 m) is already near what she can do, and
   from 200 m it is four minutes and a half by itself. "Three minutes from two cables", which
   this plan gave as the aim, cannot be had without ranging up faster than that.
7. **The grapnels' dice are larger than the intercept's gain.** A grapnel goes over every 15
   seconds and holds six times in ten at best, less across more than four metres. The time
   after "Alongside" is 110 to 185 s by par for that reason alone. The intercept gains 60 to
   110 s in the chase. So a difference of one throw's timing between the two ways decides
   whether it "beats par by a minute" at a seed, whatever the close work does.

**What it would take.** Three ways on, for the user to choose between; none is begun.

1. **Make the chase's gain larger than the dice** (the "different chase" of the section above:
   the hoy running across the bows from further off). In the light of finding 7 this is now my
   recommendation: it is a change to one trial's start, and it makes the intercept win by more
   than the grapnels can take back. It changes the hoy's par, its place on the working-up
   board and its guide page.
2. **The close work rebuilt properly.** Finding 4 says what "on his sail table" has to mean:
   the table must hold, for each sail plan, a ladder for each side of a vessel (to windward of
   her the after sails kept drawing, to leeward the forward sails), measured with her edging
   and losing way, not on a steady course. That is a change to the table's generator
   (`src/trials/spill.ts`, `sail-table.ts`: about twelve minutes a class to regenerate), then
   variant 4 on those ladders, his number allowed to learn in the close work (finding 5), and
   his aim and stiffness set by finding 2. Its test is the hand-over described below, and no
   touch in sixteen runs of `./scripts/test.sh stages`. It is several days' work, and by
   finding 7 it would still not make the intercept beat par at every seed.
3. **Fewer dice in the grapnels** (a design question: for instance the first two thrown
   together when she is steady alongside). It would narrow every boarding's time, par's too.
   **Chosen by the user and built (2026-12-11).** See "Fewer dice in the grapnels" below.

**Fewer dice in the grapnels (built 2026-12-11, the user's choice of the three).** Lying steady
alongside (the gap within half the grapnels' reach, 4 m, and under half a knot between the hulls),
the forecastle and the quarterdeck now throw together, each end until its grapnel holds
(`src/orders/grapnels.ts`). Otherwise one grapnel goes at a time, in turn, as before. Measured with
`./scripts/test.sh stages --seeds 1-8` and `ways hoy --seeds 1-8`, before and after:

- The normal way (par): the time after "Alongside" went from 110 to 185 s (mean 148) to 110 to 170 s
  (mean 133). The whole trial: 765 to 971 s (mean 841) before, 750 to 971 s (mean 826) after.
- The intercept: after "Alongside", 110 to 245 s (mean 159) before, 110 to 230 s (mean 155) after.
- What the intercept saves against par: −99 to 145 s (mean 11) before, −84 to 115 s (mean −1) after.
  It still does not beat par by a minute at every seed (`ways`: −83 to 115 s).
- Two probes were measured and not kept. Pairs thrown whenever she is within reach, steady or not,
  spread the time more (95 to 275 s for the intercept). Two grapnels from each end at once when steady
  changed nearly nothing (110 to 170 and 110 to 245).
- **What is left is the close work, not the dice.** The intercept's long boardings (200 to 230 s at
  seeds 4, 5 and 8) are spent lying more than 4 m off or with way between the hulls. There the throws
  are single, and each has less chance of holding. Steady alongside, the dice now cost a throw or
  two at most. So of the three ways on, the first (a different chase) or the second (the close work
  rebuilt) is still owed before the intercept can be the hoy's smart way.

**The test that was written for it** (not in the suite: the landed code fails it). The hoy's
trial is sailed as par sails it for five minutes from the start line. The frigate is then put
at one of three places by the hoy, with the way she has: 200 m astern and 40 m out, on her
course; 120 m astern and 150 m out, standing in at 30°; 60 m astern and 110 m out, standing in
at 40°. From each: "Alongside" within 330 s, the helm hard over for less than 20 s in all, no
more than 12 m run past his place, and no contact. As landed, at seeds 1, 2, 3 and 5: from
astern 286 to 409 s; from her quarter 327 to 402 s; from her beam 352 to 707 s with the helm
hard over for 68 to 205 s, and 15 m run past his place at two seeds.

**Settled (the user, 2026-12-11): the hoy is left as it is.** It is optional training and par is
hidden everywhere, so the intercept not beating par at every seed costs the player nothing. Neither
a different chase nor the close work rebuilt is planned.

## For the user to decide (as it was put, 2026-12-08)

1. **The hoy:** whether to plan the rebuilding of the master's close work (1 above), change the
   chase (2), or leave the hoy without a smart way for now. *Answered 2026-12-11: left as it is.*
2. **Whether "carry all the sail she will bear" counts as a smart way,** or whether a level's
   smart way should be an idea particular to that level. If it counts, four levels are done. If
   not, they are proved beatable and still owed an idea each.
3. **Whether the player should be told.** Par's sail plan is not enforced on the player, and the
   master already offers more sail when she would bear it. Nothing tells the player that par is
   "the plain way" and can be beaten by a better one.
