# A damaged rig: keeping her balanced, and bending new sails

**Status:** the user's direction and go-ahead to plan and build (2026-12-10, overnight): "write the
plan ... and then implement your best guess for the plan, and you can accumulate questions in a file
that we can review tomorrow." Questions for the user: `docs/review/balance-and-spares-questions.md`.
"As built", at the end, says how each step came out and what differs from the plan.

## The user's direction (2026-12-10)

From the user's play of the first command, in which the *Pelican* had her fore course, main course and
boom mainsail shot through and split:

> This seems to prevent her from sailing into the wind full and by. This is probably accurate physics
> based on the position of the other sails, but I would imagine that it might be possible to adjust
> other sails to get more drive on them to head into the wind more? ... I'm mainly wondering here if
> the master needs strategies for adjusting sails when the typical ones that do a job are gone?

And, after the measurements below:

> 1. yes, write the plan so the master has some strategies to adjust points of sails when certain
> sails are damaged: I'd guess that basically as you say, the master needs to know the balance of
> forces and how they changed: loss of sails in the front of the ship need balancing both with rudder
> and set of sails, and vice versa. But yes, come up with improv solutions and test them against the
> various ships we have on all points of sail to prove that they work. You'll need to build the
> capacity to simply take sails out of action yourself in a test, and then run the simulation to see
> how the ship performs with various configurations following the rules.
>
> 2. Include spare sails replacement both in and out of combat. I would imagine that in combat the
> system should work something like pumps, where men are called off of other duties to repair sails --
> maybe the topmen themselves do this b/c they are most skilled and knowledgeable? But yes, figure out
> how long it takes to repair or replace a sail or rigging, and build repair modeling. From what I've
> read, a new sail has to be pulled from the hold, and then laid onto the mast and rigging. Much harder
> when the ship is under way, so when hove to, presumably it goes twice as fast? ... I could easily
> see a captain breaking contact while they put on a new sail and then resuming contact if they have
> the weather gauge. Also, sail inventory is probably a thing: maybe every sail has replacements: I
> believe there's always "light air" "regular" and "storm" versions of each sail available ... Maybe
> there are two of each of those types of sails stored in the hold for each sail on the ship? You can
> research that inventory issue too.

## What was measured (2026-12-10, before this plan)

A ship's sails turn her as well as drive her. She pivots about a point near the middle of her hull
(the centre of lateral resistance, `hull.clrX` in each class). Sail forward of it pushes her head
away from the wind; sail abaft it pushes her head up into the wind. Balanced, the helmsman carries a
few degrees of rudder. Out of balance he carries more, and at 35 degrees he has no more to give: she
can no longer be held on her course. Too much sail forward gives **lee helm** (the rudder turning her
toward the wind, against her falling off); too much aft gives **weather helm** (the rudder turning
her away, against her flying up). The officers already smooth the helm she carries
(`Officers.weatherHelm`).

A helmsman steered each ship on a fixed course for fifteen minutes, with chosen sails split, and the
last four minutes were averaged: her speed, the helm she carried, whether she held the course, and
her VMG (the ground she made directly toward the wind, in knots, leeway counted).

**The *Pelican*, force 3, as in the user's game:**
- Undamaged: she lies 55 degrees off the wind, VMG 1.80 kn, two degrees of weather helm.
- Both courses and the boom mainsail split, the rest set: she cannot hold a course closer than 70
  degrees, where she carries 25 degrees of lee helm; VMG 1.01 kn.
- The same with the jib and flying jib hauled down: she lies 55 degrees again, VMG 1.30 kn, 20
  degrees of helm.
- Every head sail hauled down: VMG 1.21 kn, 10 degrees of helm.
- In force 4 the jibs down take her from VMG 0.52 to 1.65; in force 5 she loses ground (-0.61) as she
  is, and makes 1.35 with all head sails down.
- The courses barely matter close-hauled: both split and nothing else costs 3 to 5 per cent of VMG.
  The boom mainsail is what she misses: it is her largest sail, two fifths of her canvas under
  topsails, and far aft.
- The best rebalancing gives back about 70 per cent of her undamaged VMG. The rest is real damage,
  until a new sail is bent.

**The other ships:**
- The *Apollo* frigate with the same three sails split still lies 55 degrees (VMG 1.35 against 1.49),
  with 24 degrees of helm; with the jib down she is balanced. Her spanker is a small share of her
  canvas and the mizzen topsail still draws aft.
- The *Apollo* with her fore topsail and jib split has the opposite fault, and a worse one: weather
  helm. She flies up into the wind and holds no course closer than 90 degrees. With the spanker
  brailed up she makes VMG 1.30, 87 per cent of undamaged.
- The lugger with her fore lug split carries 21 degrees of weather helm; with the mizzen lug down she
  is balanced, at nearly her undamaged VMG.
- In every case tried she still tacks: the tack itself lets fly the head sheets.

**What the game does now:**
- The master has no rule for balance after damage. Under "carry all the sail she will bear" he sets
  his plan less the split sails, whatever helm that leaves.
- With the sails the captain's, he notices griping (weather helm, the spanker drawing) and offers to
  brail up the spanker (`handlingChecks`, `src/orders/officers.ts`). Lee helm is noticed nowhere.
- Getting her under way he eases weather helm with the spanker and mizzen topsail (`easeHer`,
  `src/crew/under-way.ts`); keeping a speed he spills by his ladders (`byLadder`).
- His close-hauled angle (`estimateWeatherliness`, `src/orders/orders.ts`) is measured for the named
  plan on an undamaged ship with her heading held fixed, so balance never enters it. After damage he
  names "full and by" at an angle she can no longer hold.
- A split sail is never set again (`src/crew/sail-handling.ts`): there are no spare sails.
- Cut braces, sheets and stays are knotted by the boatswain's mates, and the wheel repaired, each in a
  set time (`src/orders/rulings.ts`). Holes in a sail stay until the end of the level.

## Part 1. Keeping her balanced

### B1. Sails out of action, in a test

A trial of a damaged ship, in the trials layer (`src/trials/damaged.ts`), for tests, tools and the
master's own figures:
- `outOfAction(ship, ids)`: the sails named split, as a ball would leave them, without a gun fired.
  A sail carried away with its spar (`lost`) is given the same way.
- `measureDamaged(cls, { preset, out, twa, windKn, balance })`: a helmsman steers the course with
  those sails out of action, the master's balance rule acting or not; her speed, VMG, the helm she
  carries, whether she held the course, and what the master did. A course she cannot hold is
  reported, not averaged.
- `scripts/balance.ts` (`./scripts/test.sh balance [class...]`): for each class, a set of damage
  cases and every point of sail from close-hauled to a broad reach, side by side as she is and under
  the master's rule. The report a change to the rule is judged by.

### B2. The rule: balance by the helm she carries

The master trims for balance as a seaman does: by the helm. Steady on her course, if she carries more
than a set helm for a while, he takes sail off the side that is overpowering her, a step at a time,
waiting for her to settle between steps. He does not compute forces; the ladder of steps comes from
where each sail stands, which he knows.

- **The steps, from the class's sails** (`src/crew/balance.ts`), never written by hand for a class:
  - with lee helm (too much forward): the fore-and-aft sails forward of her pivot, the farthest
    forward first (flying jib, jib, fore topmast staysail); then the light square sails of her
    foremost mast, from the top (royal, topgallant);
  - with weather helm (too much aft): the fore-and-aft sails abaft her pivot, the farthest aft first,
    a reefable one reefed a band before it is handed (a brig's boom mainsail); then the light square
    sails of her aftmost mast, from the top, if she has three masts;
  - never a course or a topsail: they are her drive, and handing them costs more than the helm.
- **When he acts** (ESTIMATES, tuned by B1's report): steady on a course or by the wind, no manoeuvre
  or sail work in hand, the wind forward of 150 degrees (running, the helm's side means nothing), and
  more than 10 degrees of helm one way, smoothed, for 60 seconds. Between steps he waits 60 seconds
  after the work is done.
- **What he undoes:** nothing, while the damage and her point of sail stand. When either changes (a
  sail split or carried away, a new sail bent, the course or wind changed by two points or more) he
  sets again what he took in for balance, and works it out afresh.
- **Only with damage aloft:** a sail split or carried away, or a spar lost. A sound ship is left as
  she is, so every level without damage plays as before (question 1).
- **The proof** (`test/crew/balance.test.ts`): on every class in `SHIP_CLASSES`, for each damage case
  of the matrix below, close-hauled, on the wind, with the wind abeam and on the quarter, in force 3
  and force 5: under the rule she holds the course wherever she holds it undamaged or as she is; her
  helm settles under 15 degrees; and her VMG (close-hauled) or speed (off the wind) is at least what it
  is as she is, or within a margin of it where she was holding the course with her helm hard over.
  The damage cases: her largest after sail split; her head sails split; her foremost topsail and jib
  split; her courses and after sail split (the *Pelican*'s); and, for a lugger, each lug in turn.

### B3. The master acts, or asks

- **His sails:** when the con gives him the sails (`conOf(world).sails === "master"`: "carry all the
  sail she will bear", keeping a speed or a station, getting her under way), he takes each step
  himself and says so: "She's griping up with the jib gone, sir: I've brailed up the boom mainsail."
  "She's carrying a deal of lee helm with the boom mainsail gone, sir: I've hauled down the flying
  jib." His plan afterwards keeps what he took in down (a sail held for balance is left out of every
  plan he orders until he sets it again).
- **The captain's sails:** the master asks, a finding of kind `out-of-balance` (its role the master,
  nature harm, closed by its cause) with the step as its proposal: "She's carrying her helm hard
  a-lee, sir, with the boom mainsail gone. Shall I haul down the flying jib?" It takes in the
  existing `griping` finding, which becomes the weather-helm half of it with the damage named when
  there is damage.
- **Other ships:** every other vessel's crew balances her as our master would with his sails (they
  have hands and a commander, and no officers who notice).
- **The god view** marks a sail held in for balance, and the master's helm against his limit.

### B4. How close she lies, damaged

- `estimateWeatherliness` takes the sails out of action: measured with a helmsman and the balance
  rule (B1), not with her heading held, wherever any sail is out of action. Its cache is keyed by the
  plan, the wind and the damage.
- It is worked out again when a sail splits, is carried away or is bent new, and when the sail plan
  changes, for every ship, not only when the captain gives a windward order.
- So "full and by" steers the angle she can hold, and "She'll not lie SE by S, sir" names the angle
  she can.

## Part 2. Spare sails and repairs

The research is in `docs/references/spare-sails.md` (S0). The figures below are taken from it, and
each one no source gives is marked ESTIMATE there.

### S1. The sail locker

- **The establishment:** each class carries spare sails by a rule from its own sails (the research's
  figures, `src/ship/locker.ts`): for each sail, how many spares are in the sail room. A spare fits
  only the sail it is cut for. Storm staysails count as sails of their own where a class has them.
- **Her locker** (`ShipState.locker`, made from the class's establishment the first time it is
  needed, so that an undamaged game's frames do not change): the spares left, by sail.
- **Asked:** "what spare sails have we?", "have we a spare fore topsail?": the boatswain answers
  from the locker. An order through the parser (S4).
- **The god view** shows the locker.

### S2. Bending a new sail

The work, in the order the research gives it, each a step in the sail-handling lanes so that it waits
for and holds up the other work on that mast, as aloft work does now:
1. **Rouse it up** from the sail room: a deck step, by the waisters and afterguard.
2. **Send down the old one:** the rags cast off the yard (or stay, or gaff and boom) and lowered; a
   step aloft for the topmen of that mast.
3. **Sway up and bend the new one:** hauled aloft, its head bent to the yard or hanked to its stay,
   earings, robands, clews and gear rove; a step aloft.
4. **Set it,** if the plan in force wants it: the ordinary loose and hoist.

- **Times** by kind of sail (course, topsail, topgallant, staysail or jib, a boom mainsail or
  spanker, a lug), for an average company in moderate weather (the research's figures, scaled as
  every other sail step is: by the crew's training and the wind's force).
- **Hove to, or lying still,** the aloft steps take half the time (the user's estimate, which the
  research weighs): with the way off her and the sail not drawing, the men work the yard without
  fighting the wind in the canvas and her motion.
- **The men:** the topmen of the mast do the work aloft, as the user proposed and the research
  confirms. At quarters they come from the sail trimmers, as the pumps' men come from other stations
  (`real-damage.md`, section 4): while the work is aloft, her sails are worked with fewer hands
  (`ShipState.crew.hands` lowered by the party's share), so a tack or a sail change is slower. Out of
  action the watch does it, and nothing else is slowed.
- **A sail holed but whole** can be shifted for a spare in the same way, the holed one going to the
  sailmaker (S3).
- **The old sail** goes to the sailmaker, not over the side.

### S3. The sailmaker

- Sails sent down holed or split are mended by the sailmaker and his crew, one at a time, and go back
  to the locker as spares: a holed sail in a time by its holes, a split one longer (the research's
  figures). A sail carried away with its spar is lost with it.
- Holes in a sail still bent are not patched where it stands (the research: patches were put on
  sails sent down).

### S4. The orders

Each through the parser (`command-system.md`, "Every order goes through the parser"): an `Intent`,
a lexicon frame, fixture lines, and Jev's verb and the model's kind queued for the paid re-record
(`docs/review/rerecord-queue.md`):
- "bend a new fore topsail", "shift the jib", "get a new boom mainsail up": the sail named;
- "bend new sails", "replace the split sails": every split sail with a spare;
- "what spare sails have we?": the question of S1.

**The master proposes:** a sail split with a spare in the locker, he asks: "The fore topsail's
split, sir. We have one spare. Shall I bend a new one? Twenty-five minutes as she goes, half that
hove to." With his own sails (under "carry all the sail she will bear") he bends it of himself out of
action, and asks at quarters, since the topmen come off the sails (question 3).

### S5. The rigging

The existing repairs (braces and sheets knotted, stays knotted, the wheel) keep their mechanism; their
times are checked against the research and, where a cut rope must be rove anew rather than knotted,
lengthened. Hove to, the knotting aloft takes half the time, as bending does.

### S6. Other ships

Other vessels bend new sails from their own lockers, their commanders ordering it as our master
would with his own sails (out of action, or at long range). Hauling off to refit, as a tactic of the
coded opposing captain, is not in this plan (question 6).

### S7. The words, the help and the god view

- The master's lines for balance, the boatswain's for bending ("Fore topsail bent and set, sir.") and
  the locker, the sailmaker's for a sail mended.
- The help topics `damage` and `sails`, the player guide pages, `docs/player/commands.md`
  regenerated.
- The god view: sails held in for balance, the bending in hand, the locker.
- A demo script (`test/cli/balance-demo.test.ts`): the *Pelican* with her courses and boom mainsail
  split, the master balancing her under "carry all the sail she will bear", a new boom mainsail bent
  hove to, and her VMG back.

## Work breakdown (test-first, in order; land after each green step)

1. **B1:** `outOfAction`, `measureDamaged`, the report script. Docs only beyond the trials layer.
2. **B2:** the rule in `src/crew/balance.ts`, proved on the matrix.
3. **B3:** the master acts with his sails, asks with the captain's; other ships' crews; the god view.
4. **B4:** the damaged weatherliness.
5. **S0:** the research note.
6. **S1, S2:** the locker and bending, with the party drawn from the sail trimmers at quarters.
7. **S3:** the sailmaker.
8. **S4:** the orders and the master's proposal.
9. **S5, S6:** the rigging times, other ships bending.
10. **S7:** the words, help, guide, god view, demo script; the handoff entry, decisions, CLAUDE.md.

The golden check (`./scripts/test.sh golden`) must stay unchanged for every scenario in which no sail
is split or spar carried away. Where one is (the sham fight's rulings may split sails), the change is
named in the landing summary.

## Not in this plan

- Fishing a wounded mast or yard, and sending up a new topmast or yard from the spare spars.
- Jury rigs after a mast is lost.
- Wear on sails over a long voyage; light-weather and storm suits shifted with the season (S0 says
  what the period did; question 5).
- The coded opposing captain hauling off to refit (question 6).

## As built

Built overnight 2026-12-10 to 11 on the user's direction to build the best guess and leave the
questions for the morning (`docs/review/balance-and-spares-questions.md`).

**B1 and B2** as planned: `src/trials/damaged.ts` (`outOfAction`, `measureDamaged`, `damageCases`),
`./scripts/test.sh balance`, and the rule in `src/crew/balance.ts`. What the rule does, and how it
came out of the report:
- It reads her helm only when she is steady on a course or the wind, damaged aloft, with way on and
  her head more than 35° off the wind, and not running (|twa| over 150°).
- It acts after a minute over 15° of helm, or five seconds hard over (28°). It was 10° at first, but
  the engine's rudder costs her nothing (no drag, no stall), so less was not worth the sail.
- Its steps, the farthest sail from her pivot first: forward, the flying jib, jib, fore topmast
  staysail, then the fore royal and topgallant; aft, a reef at a time in the spanker or boom mainsail,
  then the sail handed, or brailed up at once when she is flying up.
- First, if she is not flying up and the wind is under force 7, it sets a whole fore-and-aft sail on
  the other side in place of the one lost (Luce: "If the jib splits, set the fore topmast staysail").
- Fore-and-aft sails within a tenth of her length of the pivot are left (a brig's main staysails).
  The courses, the topsails of every mast but the aftmost, and a lugger's fore and main lugs are
  never taken in.
- An overshoot (the next step wanted on the other side) undoes the last step and stops there until
  the damage or her course changes. When the damage changes, or her course moves two points, every
  step is undone and the watch begins again.
- Proved on every decked class in force 3 and force 5 at 62°, 75° and 100° (`test/crew/balance.test.ts`):
  every course held as she is is held balanced, with no more helm and at least 70 per cent of the
  speed made good; each square-rigged class gets back at least one course it could not hold.
  The *Pelican*'s day (courses and boom mainsail split): at 55° in force 3 she makes 1.17 kn to
  windward balanced, and does not hold her course at all as she is.

**B3** as planned (`src/orders/balance.ts`, in the world step for every ship), with one change: with
her damaged aloft, the master's watch on her balance takes over from the griping question (U5); a
sound ship griping is asked about as before. The god view marks a sail he holds for balance.

**B4 is not built.** "Full and by" still steers the undamaged angle. The balance rule holds her there
in nearly every case measured, so it waits on the user (question 2 of the questions file).

**S0** is `docs/references/spare-sails.md`.

**S1 to S3** differ from the plan:
- The locker is in `src/crew/bending.ts`, not a class establishment: one spare of every sail but the
  royals and studding sails (the research's "two suits"). `ShipState.locker` is made when first drawn.
  No storm canvas. The question "what spare sails have we?" is not built.
- Bending is a module of its own, not steps in the sail-handling lanes. The spare is roused up from
  the sail room (on deck) while the old sail is unbent and sent down (aloft), and then the new one is
  bent (aloft). A mast's topmen bend one sail at a time, and other masts work alongside. It does not
  hold up the ordinary sail work on that mast. At quarters it slows that work through the party.
- Times, for an average company in a moderate breeze, scaled by training and wind as all sail work
  is: a topsail 7 minutes to rouse up, 5 to unbend, 10 to bend (about 17 in all); a course 8, 5 and
  15; a topgallant 4, 2 and 3; a staysail or jib 5, 3 and 5; a spanker or boom mainsail 6, 4 and 8.
- Hove to or slower than two knots, the aloft steps go a fifth quicker (the research's estimate), not
  twice as fast (the user's guess). Question 4.
- Only a split sail is shifted, not one holed but whole.
- The party: at quarters `drawParty` (`src/orders/parties.ts`, built with the first-command session)
  takes the topmen and hands from the sail trimmers: 16 for a course, 12 for a topsail, 8 for a
  staysail, jib, spanker or lug, 6 for a topgallant. Not at quarters the watch does it.
- The sailmaker repairs split sails one at a time, back into the locker: a course in 8 hours, a
  topsail 6, a spanker or boom mainsail 5, a lug 4, a topgallant sail or staysail 3.

**S4** as planned, but without the question: `bend a new fore topsail`, `shift the jib`,
`bend new sails` (DeckIntent `bend`, the lexicon, fixtures; Jev and the model queued in
`docs/review/rerecord-queue.md`). The master answers. His proposal (the finding `spare-wanted`): "The
main topsail's split, sir, and there's a spare in the sail room. Shall I have it bent? About fifteen
minutes." At quarters he adds how many men come off the sails. He asks after a minute and a half,
so a question about her balance comes first.

**S5 is not built** (the rigging's repair times are as real damage left them).

**S6:** other ships shift every split sail with a spare at once when not at quarters. At first they did
it in action too. That made the *Circe* change her plan on more of her routine reviews than her
test allows (26 per cent against 25), since her sails came back mid-fight. So at quarters they leave
it, as our master asks first at quarters (question 10).

**S7:** the master says a sail is bent ("The new main topsail is bent, sir, and I'm setting it."),
the sailmaker that one is repaired. The help is in the `sails` topic (no `damage` topic was made),
and the guide in `docs/player/sails.md` ("Spare sails", "Balance when damaged aloft"). The god view
marks the sails being bent, the spares left and the sails held for balance. No separate demo script:
`test/cli/bend.test.ts` plays the orders through the REPL, and `test/orders/balance.test.ts` the
*Pelican*'s balance in a whole world.

**Golden:** every scenario unchanged but the sham fight. At 09:16 the umpires rule the main course
split, and the master, at quarters, asks to bend the spare. The fight ends at 4617 s, not 4633 s.

## Part 3. The user's answers (2026-12-11)

The user answered the questions file through the interviewing session (define-captain-chart-design) and
gave the go-ahead to build them. The answers are in the questions file and in `decisions.md`. Kept as
built: balance only with damage aloft (Q1), the thresholds (Q3), the overshoot lock (Q4), 0.8 of the
time hove to (Q6), who decides (Q8), the master asking at once in a fight (Q11), only split sails
shifted (Q12). The rudder's drag (Q2) is the first-command session's, after its close work, since it
changes the speed keeper's tables; B4 waits on it.

Agreed with the other sessions (2026-12-11): convoy-orders builds repairs by order, the men and the
parties, and will pass a party factor into C3's function; this worktree builds the timing table and
`pressing()`, which its escorts will use too. The coded captains' refit (C7) is convoy-orders' if it
says it has started, otherwise this worktree's. Storm sails (C8) may land when ready; the first-command
session regenerates every table after the rudder's drag anyway.

### C1. Bending times by the crew (Q7)

"Faster for good crews": a crack crew shifts a topsail in about 8 minutes, an average one in about 17.
Bending gets its own scale for training, steeper than the ordinary sail work's (which makes a crack
crew 1.4 times as quick): `2.125 ^ ((training − 0.5) / 0.5)`, so 17 minutes at 0.5, 8 at 1, about 29
for a raw crew (0.15). The wind and the men lost (`crew.hands`) slow it as before.
- **Test:** a topsail's whole shift for training 1, 0.5 and 0.15 in a moderate breeze, under way.

### C2. Lockers by class and by trade (Q9)

Fewer spares in the lugger and chasse-marée, none in the merchants.
- `ShipClass.locker?: "few"` (left out of the sail-table fingerprint): a spare only of the sails no
  larger than a third of her largest, so the lugger and chasse-marée have a spare jib, lug topsails and
  mizzen lug, and none of the fore and main lugs (ESTIMATE: a privateer's or coaster's small locker).
- A merchant (the convoy's role `merchant`) has an empty locker: `keepSpares` fills it with nothing the
  first time it looks.
- **Test:** `sparesOf` for each class; a merchant's split sail is not shifted.

### C3. The rigging's times (Q15, S5)

The research's times replace the flat ones in `rulings.ts`, in `src/orders/rig-work.ts`:
`rigWorkSeconds(v, kind, windKn, factor = 1)`, kind `"brace"` (a brace or sheet rove anew, 5 to 10
minutes), `"stay"` (a stay or shroud knotted to stand, 15 to 30, after its preventer) and
`"preventer"` (a stopper or preventer clapped on, 2 to 5).
- The crew's training places the time in its range: the low end at 1, the middle at 0.5, the high
  end at 0. The wind slows it as all sail work. Hove to or under two knots it takes 0.8 of the time
  (`STILL_FACTOR`). `factor` divides it (convoy-orders' parties).
- The timer is fixed when the work starts, as now.
- **Test:** each kind for each training; hove to; `repair()` uses it (a cut brace knotted in about
  7½ minutes by an average crew).
- **Risk:** braces stay fouled two and a half times as long, stays unknotted four times. The sham fight's
  rulings and "unmanageable" can move; the golden change and any moved test are named on landing.

### C4. Pressing, and the French bend in action by judgement (Q10)

`src/orders/pressing.ts`, `pressing(world, v)`: some armed enemy (`armedEnemy`) is within her long
guns' reach (`reachOf`) of `v` and either closing or within half that reach. Not pressing: out of
gunshot, or opening the range and beyond half her reach.
- Other ships at quarters bend a split sail when no enemy presses them (`keepSpares`); not at
  quarters, at once as now.
- **Test:** `pressing` across range and closing; the Circe bends out of gunshot at quarters and not
  within it; the plan-review bound in the match seeds still holds.

### C5. The spare topsails got up (Q13)

"Get the spare topsails up": the spares of the topsails roused up from the sail room into the tops
before action, so a topsail shifted later starts at unbending.
- `ShipState.roused?: Record<string, true>`; bending skips the rouse step for a roused sail.
- The order: OrderSpec `{kind: "spares-up"}`, DeckIntent `spares-up`, lexicon frame, fixtures, the
  re-record queue (Jev verb `get_spares_up`, model kind `spares-up`), `WAITING_FOR_RERECORD`. Answered by
  the first lieutenant. The work is a rouse for each topsail with a spare, by a party of hands off the
  sail trimmers at quarters, otherwise the watch.
- The first lieutenant offers it when the captain beats to quarters with an enemy in sight and a topsail
  spare below (finding `spares-below`): "Shall I have the spare topsails got up, sir?"
- **Test:** the order rouses them; a roused topsail is shifted the rouse time quicker; the offer on
  beating to quarters, once.

### C6. Hauling off to refit (Q14)

The first lieutenant suggests it when the rig is badly cut and the enemy is not pressing.
- `refitWanted(world, v)` in `pressing.ts`: the work to put her right (each mast's bends one after
  another, the boatswain's knots one after another, the longest of them) is a quarter of an hour or more
  under way. A split sail with no spare does not count.
- Finding `refit-wanted` (the first lieutenant, harm, about the rigging): at quarters, an armed enemy in
  sight, `refitWanted` and not `pressing`. "The rigging's badly cut, sir, and she isn't pressing us.
  Shall we haul off and refit? About forty minutes hove to."
- The order: OrderSpec `{kind: "refit"}`, Intent through the parser (DeckIntent `refit`, "haul off and
  refit", "haul off to repair"; Jev verb `haul_off_refit`, model kind `refit`, queued). The master takes
  the ship: he steers with the enemy astern, never closer to the wind than close-hauled, until out of
  her long reach and a half, then heaves to; every split sail with a spare is bent at once (the hove-to
  times apply when she lies to); when no work is left, "She's refitted, sir", and the order ends with her
  hove to. Any helm, sail or course order ends it.
- **Test:** the offer and its conditions; the order in a whole world: she opens the range, heaves to,
  is refitted and says so.

### C7. The coded captain refits (Q14)

The opposing captain, with `refitWanted` and not `pressing`, hauls off out of gunshot and heaves to
until the work is done, then resumes his plan. It sits in `captain-rules.ts` or `tactics.ts` (the
convoy-orders session's area: built here only if it has not said it started).
- **Test:** a Circe cut aloft with the Apollo far off refits and comes back; the match seeds' bounds.

### C8. Storm sails (Q5)

Storm staysails and a storm mizzen in the ships, a trysail and storm jib in the brig, each with sail
plans for a gale.
- New `SailSpec.storm?: true` sails, set on their own stays or gaff, never in a plan below force 8,
  of heavy canvas (their rating stronger). Frigates: fore storm staysail, main storm staysail, storm
  mizzen (on the mizzen in place of the spanker). The brig and gun-brig: storm jib (two thirds of the
  jib), fore storm staysail, main trysail (in place of the boom mainsail).
- Plans: "storm staysails" (close-reefed main topsail with the storm staysails and storm mizzen or
  trysail), and "lying to" (the storm staysails and the storm mizzen or trysail alone). The master's
  ladder for wind goes on to them in force 9 and above.
- A storm sail and the sail it stands in for are not set together.
- If they can be kept out of the sail-table fingerprint, as `chasers` and `lanes` are, no table
  changes; otherwise the classes that get them are regenerated in one landing.
- **Test:** the plans resolve; in force 10 the master sets them; she lies to under them with no spar
  carried away where close-reefed topsails would.

### C9. Docs

Help (`sails`, and the new orders), the guide, the god view's notes (roused spares, the refit), the
handoff entry, `decisions.md`, CLAUDE.md's line, and this plan's "As built".

### Work order

C1, C2, C3, C4 (land `pressing.ts` and tell convoy-orders), C5, C6, C7 (unless convoy-orders has
started it), C8, C9. Land after each green step.

## As built, part 3 (2026-12-11)

C1 to C8 and ticket T13 are built and landed, each green step on its own; what differs from the steps
above:

- **C4:** an enemy firing on her within her reach presses her too (found in C7: the gun-brig hauled off
  to refit while chased under fire at 600 m, just outside half her reach).
- **C5:** no new kind of order: the `bend` intent and OrderSpec gain `up`. The first lieutenant's offer,
  left unanswered, gives way to any matter of harm or danger come due (the carpenter's call for hands
  waited behind it in the real-damage games).
- **C6:** as planned. The first lieutenant offers it at fifteen minutes' work on the rig, with the time
  hove to (`refitSeconds` × the hove-to saving).
- **C7:** in `captain.ts` (`refitting()` in `commandShip`), not in `captain-rules.ts`, so it is a coded
  reflex beside the haul-off reflex and not one of his plans: no plan kind, no corpus or label changes.
  Refitted, or pressed again, he chooses a plan afresh (why "assumption"). convoy-orders guards a captain
  who is himself pressing a beaten sloop.
- **C8:** storm canvas is bent *in place of* the ordinary sails (`SailState.storm`, `src/ship/storm.ts`),
  not as sails of their own, so no class and no sail table changed; "storm staysails" sets the storm sails
  once they are bent. Not built: the "lying to" plan and a close-reefed main topsail in "storm staysails"
  (they change every table). The master offers the storm canvas at force 10 and the ordinary again at
  force 6. In this game the ordinary staysails strain to splitting only at force 12.
- **T13:** a holed sail named in an order is shifted for its spare; the master's own shifting still
  takes only split sails.
- The choices made for the user's review are questions 16 to 21 in the questions file.
