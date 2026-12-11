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

(Written as each step lands.)
