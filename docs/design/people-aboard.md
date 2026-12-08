# The people aboard: one way to add a duty, a role or a ship

**Status:** approved 2026-12-07, with the recommendation on each of the four decisions below.
**M0, M1 and M2 are built** ([As built](#as-built) at the end); M2 was built before gunnery's D7,
so that the *Circe*'s guns are made on it. M3 and M4 are each built with the work that needs
them, as the order below says; M5 with milestone 3. A refactor: it adds no order,
no report and no rule, and the game must play exactly as it does now. It follows an examination
of how the ship's people are built, made at the user's request.

## Why

The people who are not the player are built in four shapes. That is right, because they do four
different jobs. But in three places a new duty or a new ship means touching several unrelated
lists by hand, and nothing warns when one is missed. Gunnery is about to add both: a second
frigate that fights (`gunnery.md`, D7 to D11) and more things for the officers to notice (its
section 8). After that, milestone 2 adds orders against a moving target, and milestone 3 gives
each officer his own quality (`roadmap.md`). This plan mends the three places before that work
lands on them.

## What was found

### The four shapes

1. **The master and the hands who work the ship** (`src/crew`). The helmsman, the sail handling,
   tacking and wearing, the pilot's routes, keeping station, laying a vessel aboard, holding a
   speed. Their state is `CrewState`, one for each ship, and `stepCrew` takes a ship and the
   wind but no world. The frigate and the cutter already share all of it.
2. **The officers who notice** (`src/orders/officers.ts`, `lieutenant.ts`, `midshipman.ts`). A
   check is a function that looks at the world and returns what an officer sees (a `Seen`). One
   pipeline, `stepOfficers`, then does the same thing for every one of them: it starts a clock,
   waits the grace period, asks whether the captain has already declined this matter (and how
   long ago), and turns the finding into a question or a remark. Twenty-three kinds of finding
   from five check functions go through it. The signal midshipman's three were added without
   changing the pipeline, which is the evidence that it extends.
3. **The gun crews** (`src/crew/gun-drill.ts`, `laying.ts`, `quarter-bill.ts`;
   `src/orders/guns.ts`, `firing.ts`). The crew layer is pure functions that take a skill figure
   (`drillPace(skill)`, `shotSpread(skill)`). The state of each gun is kept on the ship
   (`Vessel.guns`).
4. **The officer who commands another vessel** (`src/orders/boat-officer.ts`). The midshipman in
   the cutter: a set of duties (making sail, leading, lying to, returning) that he moves between
   by rule, with his own dice. He is the model for the opposing captain (`gunnery.md`, section 6).

### What is sound and should not change

- Every ship is a `Vessel` with her own crew, orders, guns, flag hoists, events and dice.
  `issueOrder(world, spec, v)` already takes any ship, and the world step already completes
  orders for every ship.
- The crew layer takes skill as a number and never reads the world.
- The officers reach the captain only through events, and one pipeline decides when.
- Chance is per ship, so adding a ship changes nothing aboard ours. Tests hold this for the
  cutter.

### The three places that will not scale

1. **A kind of finding has its properties in six places.** To add one, a session edits the list
   of kinds, the map of who speaks of it (`ROLE_OF` in `lieutenant.ts`), up to five lists of
   kinds (`COURSE_KINDS`, `BOARD_KINDS`, `QUARTERS_KINDS`, `CANVAS_KINDS`, `SIGNAL_KINDS`), the
   timing overrides (`FORGET_KIND`), the role written again inside each check, and the words in
   `src/present/text.ts`. The worst of it is one line of `stepOfficers`: when the course, the
   wind or the sail changes, an open question is dropped unless its kind is in one of five
   lists. That is a list of exceptions that every new kind must remember to join. A kind left
   off loses its question at the next wind shift, and no test or type check says so. Only four
   kinds (the master's judgement of sail) are meant to be dropped that way.
2. **Fighting belongs to the world, not to a ship.** `world.quarters` is one value. The orders
   to the guns (`castLoose`, `runOut`, `loadWith`, `fireBroadside` and the rest), `stepGuns` and
   `stepFiring` all work on our ship only, and firing draws from the world's dice. Underneath,
   the working functions already take a ship. The header of `firing.ts` says "only our ship
   fires for now".
3. **The master's pieces of work are separate slots, and what ends what is written out by hand.**
   `CrewState` has a slot each for a manoeuvre, a task (a beat or laying aboard), a route, a
   station, steering a vessel's course, and holding a speed. Which of them a new order ends is
   decided in `issueOrder` (three computed conditions and several lines that clear a slot), again
   in `stepCrew`'s chain, in three `follow…` functions in `world.ts` that refresh each task from
   the world, in `removeVessel`, and in `belay.ts`. The question underneath is only two
   questions: who has the helm, and who has the sails. Six kinds of work are kept this way.
   Milestone 2 step 5 (close to a range on her quarter, take the weather gauge, shadow, make off)
   adds four or more.

A fourth thing is true but is not a fault yet: **there is no person in the code.** A role is a
word on a finding. Skill is four figures for the whole ship (`CrewSkill`). All the officers share
one record (`world.officers`). Milestone 3 and `ships-company.md` need a record for each officer.
The pipeline has exactly two points where one would act (whether he sees a thing, and when he
says it), so this can wait for its first consumer (M5 below).

### Measured: what another ship costs

On dev-1, one step of the world (half a second of game time):

- our frigate alone, the master sailing a course: 28 microseconds;
- each further frigate sailed by her own master: 13 to 15 more;
- our officers watching: 20 to 30 more, most of it their forecast, which sails a copy of the
  world six minutes ahead;
- ten frigates with our officers watching: 163 microseconds, still about three thousand times
  faster than the clock.

So the cost of coded people is not what limits a second ship's company.

## The rule for other ships: hands and a commander, no wardroom

Proposed as a decision (decision 2 below).

- **Below her captain, every ship is built like ours.** The same master's work, sail handling,
  gun crews, quarter bill, skill figures and order system, and later the same damage. This is
  what makes her miss stays, lose a spar, and fire slower as her gun crews thin, by the same code
  that does it to us. It is also what lets her become a prize, or a consort, later.
- **Above that line she has one coded commander** and no officers who notice. He gives orders
  through the order system. Where he needs a judgement our officers make (what sail she can
  carry, whether she will stay, what lies on her course), he calls the same function they call.

Why not a full wardroom aboard her:

- **Nobody receives the advice.** A finding exists to become a question to a human, with grace
  periods and a rule for asking again that were tuned by the user's play. An opposing master
  asking an opposing captain is a conversation nobody sees. A delay and a quality on her
  commander's decisions give the same result on the water.
- **Her officers' forecast would cheat.** `runAhead` in `reckoning.ts` sails a copy of the true
  world, with every ship under the orders she has now. An opposing officer using it would know
  our intentions. (Requirement 3 under M3 deals with the same thing in the other direction.)
- **The cost grows in the wrong place.** Each ship's forecast steps every ship. And if officers
  later decide through Jev, her officers double the calls for decisions the player never sees.

Why not one mind that does everything: a ship that bypasses the crew and the guns never misses
stays and does not weaken as she is hit, and the game would have two sets of rules to keep true.

## The steps

Each step lands on its own. None changes what the player sees or what the game does.

### M0. The baseline

Before the first step, on `main` as it then stands:

- `./scripts/test.sh golden save`: one hash for each scenario played through fixed orders at
  seed 1, covering every frame and every printed line.
- `./scripts/test.sh bench`: the three hashes it prints, and the times, on a quiet machine.

After every step: `./scripts/test.sh golden check` passes, the bench hashes are the same, and
the times are no worse. Then the whole suite, by `coord land`.

### M1. One table of the kinds of finding

**When:** now. Gunnery's D10 adds findings (the master's warning of a raking position, the heel
working against the engaged side), and each should be one entry.

- A new module `src/orders/findings.ts` holds one entry for each kind:
  - `role`: who speaks of it;
  - `nature`: danger, harm, objective, strain or opportunity, which sets its grace and its rule
    for asking again;
  - `about`: sail, canvas, course, board, quarters, signals or handling;
  - `closedBy`: `conditions` (a change of course, wind or sail closes an open question of this
    kind) or `cause` (only its cause going, or the captain's answer);
  - `forget`, where it differs from its nature's.
- `FindingKind` becomes the keys of that table, so a kind cannot exist without its entry.
- The five lists and `ROLE_OF` are derived from the table and keep their names, so nothing that
  imports them changes.
- The line in `stepOfficers` reads `closedBy` from the table. The exception lists go.
- Each check builds its findings through one function that takes the role and the nature from
  the table, so they are no longer written twice. What a check returns is unchanged.
- The two questions made outside the pipeline (`questionOrders`, `offerQuarters`) are made by one
  function that takes role and nature from the table too.

Files: `findings.ts` (new), `officers.ts`, `lieutenant.ts`, `midshipman.ts`, and the readers of the lists
in `src/present` and `src/cli/lieutenant-corpus.ts`. Test files expected to change: none.

New tests, written first (`test/orders/findings.test.ts`):

- The derived lists and the role of every kind equal the present ones, which the test holds as
  literals copied from today's code. It fails until the table exists.
- For every kind, an open question survives a two-point wind shift, or does not, as it does
  today. This one is written against the present code and must pass before and after.
- Every kind has words: `inquiryWords` gives a sentence for it. (If an existing test already
  holds this, it is kept and not repeated.)

### M2. Quarters and the guns belong to a ship

**When:** before D8. The umpires' rulings fall on both ships, and D9's captain fights his guns.

- `Quarters` moves from `World` to `Vessel`. `atQuarters`, `clearedForAction`, `clearingLeft`,
  `beatToQuarters`, `beatRetreat` and `engaged` take a ship as a last argument that defaults to
  ours, as `issueOrder` does. Every present call stays as it is written.
- The orders to the guns and the firing orders take a ship the same way: `castLoose`, `runOut`,
  `secureGuns`, `loadWith`, `issuePowder`, `setGunTarget`, `gunTarget`, `fireAsTheyBear`,
  `fireBroadside`, `aimAt`, `ceaseFiring`, `gunnerySeen`.
- `stepQuarters`, `stepGuns` and `stepFiring` work every ship that has guns in hand. What happens
  aboard ours is returned as now. What happens aboard another goes to her own `events`, where her
  commander will read it.
- Firing draws from `rngOf(world, v)`: the world's dice for ours, exactly as now, and her own
  for another ship.
- The crew's skill at a gun is read in one place (`gunPace` in `guns.ts` has the pattern; the two
  reads in `firing.ts` join it). Today it returns the ship's one figure. This is the seam for
  skill by gun crew (`ships-company.md`, KR1), and for D8's men ruled out of action.
- Left on the world: `world.grapple`. Boarding is out of milestone 2.
- The god view's frame does not change. Showing a second ship's guns is D11's work
  (`gunnery.md`, section 9).

Files: `quarters.ts`, `guns.ts`, `firing.ts`, `world.ts`, and the readers of `world.quarters`
(`lieutenant.ts`, `officers.ts`, `src/inspect/frame.ts`). Test files expected to change: four,
which read `world.quarters` directly in five places; each becomes `ours(world).quarters`.

New test, written first (`test/orders/two-ships-guns.test.ts`): a second armed frigate beats to
quarters, casts loose, runs out and fires at a mark while ours is not at quarters.

- Her shot are fired and reported in her events, not to our captain.
- Our ship's state and events, step by step, are the same with her firing as without. This is
  the test that holds for the cutter today, applied to the guns.

Coordination: this is one broad change to `guns.ts`, `firing.ts` and `quarters.ts`, where the
gunnery work is done. Claim the three files exclusively, land it in one go, and say in the
landing summary that the functions gained a ship argument.

### M3. Commanders

**When:** at the start of D9. It is small, and it is where the rule for other ships is written
into the code.

- `Vessel.officer` keeps its name and becomes a `Commander`: a value with a `kind`. Today there
  is one kind, the boat's officer. D9 adds the captain of the *Circe* as the second.
- One function, `command(world, v, env)`, is called by the world step where `commandBoat` is
  called now, and passes to the kind's own code.
- The header of that module states what every commander obeys:
  1. **His own dice** (`rngOf(world, v)`), so that he changes nothing aboard ours.
  2. **Orders through the order system:** `issueOrder(world, spec, v)` and the deck orders that
     take a ship (M2). The boat's officer was written before this rule and steers through the
     pilot's code directly. He is left as he is: forty constants tuned by play, and no gain to
     the player from moving him.
  3. **In a forecast he is not himself.** In a copy of the world sailed ahead, another ship
     stands on under the orders she has, and her commander gives no new ones. Otherwise our
     master's forecast would show what her captain is about to decide. D9 builds this with its
     first test of her captain; M3 records it.
  4. **He reads other ships through one function,** made with D9. Its first version returns the
     truth. When milestone 2 step 4 brings perception, that one function changes.
  5. **No findings pipeline.** `world.officers` and `world.watch` are our ship's. He calls the
     judgement functions directly. `judgeSail` in `judgement.ts` already takes a class and not
     the world, so "what sail can she carry" needs nothing moved.

Files: `world.ts`, `boat-officer.ts`, one new small module. Test files expected to change: none
(the field keeps its name).

New test, written first: a ship with no commander is not commanded; a ship whose commander is
the boat's officer behaves as now (the existing boat tests are that proof, and the golden check
on the `boat` scenario).

### M4. The master's work: who has the helm, who has the sails

**When:** before milestone 2 step 5 adds new kinds of work, as the first step of that plan. Not
now: the area has just been settled by play (`alongside-by-hand.md`), and the table is better
designed once the new orders are known. It is specified here so that step 5's plan can cite it.

The slots on `CrewState` stay, with their names and types. Thirty test files read them, and they
are not the fault. What moves is the rules.

- A table with one entry for each kind of work the master keeps in hand: a route, a beat, laying
  a vessel aboard, a station he cons, matching a vessel's speed, steering a vessel's course,
  holding a speed of our own. Each entry says:
  - what it holds: the helm, the sails, or both;
  - how to tell that it is in hand (it reads its slot);
  - its step (today's `stepRoute`, `stepStation` and the rest, unchanged);
  - how it ends: what he fills, what he lets go, how her head is held.
- A second table, by kind of order: what the order takes (the helm, the sails, both, neither).
- One function ends every piece of work that holds what a new order takes. It replaces the
  hand-written conditions in `issueOrder`.
- The half that needs the world lives in the orders layer, one entry for each kind again:
  refreshing the work from the vessel it is about (the three `follow…` functions, and the
  "every ten seconds" test, written three times), which order it serves and whether that order is
  then belayed or completed, how its reports are named (`stationNamed`), and its name for
  "belay" (`vesselWork` in `belay.ts`). `removeVessel` uses the same ending.
- A manoeuvre (a tack, a wear, heaving to) is not in the table. It borrows the helm and the
  yards for a few minutes under whatever work is in hand, as now.

The special cases found by reading `issueOrder`, which the table must carry by name and not lose:

- a second order to match the speed of the vessel already matched changes the speed asked and
  keeps his work (decisions.md, 2026-12-07);
- steering a vessel's course and then keeping station on the same vessel share his reckoning of
  her;
- a station by a vessel lying still ends in heaving to;
- a station he cons takes over from laying aboard by clearing the task, while matching speed ends
  it through `stopAlongside`, which also fills the sails and holds her head. Whether that
  difference is meant is not recorded. The refactor keeps it and lists it for the user.

Tests, in this order:

1. **Before any code moves,** a test of every pairing: each kind of work in hand, then each kind
   of order given. It records which work is still in hand, the state of the helm order and the
   sail order, what was queued, and how each group of sails is trimmed. The expected values are
   written into the test from the present code. It passes before the refactor and must pass
   after.
2. **Two rules as tests:** after any order, at most one piece of work holds the helm and at most
   one holds the sails. These may fail on the present code. A failure is a real fault: it gets
   its own failing test, its own fix, and a line in the landing summary, because it changes the
   game and the golden check will say so.
3. The golden check, the bench hashes, and `test/cli/alongside-demo.test.ts`, which is sensitive
   to exactly this code.

Files: `src/crew/master.ts`, a new `src/crew/work.ts`, `src/orders/orders.ts`, `world.ts`,
`belay.ts`. Test files expected to change: none. Coordination: claim `src/crew/` and
`src/orders/orders.ts` exclusively and land in one go.

### M5. A record for each officer (specified here, built with milestone 3)

Not part of this go-ahead. `ships-company.md` has the rule "no skill without a consumer", and
at par nothing would read these records. What milestone 3 will find ready after M1:

- **Where a record acts.** Three points, each in one place:
  1. whether he sees it: where `stepOfficers` gathers what the checks return;
  2. when he says it: where it sets each finding's clock, and in `mayRaise`;
  3. reports that are not findings (the officer of the watch in `watchFor`, the gunner's powder,
     ports awash, the midshipman's routine): these need one function they all pass through.
     Making that function is milestone 3's first step.
- **What a record is.** One for each role, in `world.officers`: his skill, and later his rapport
  with the captain (`captains-chart.md`, CR6: "skill spots things, rapport passes them on"). At
  par all three points pass everything through unchanged, and the gate is that the golden check
  does not move.
- **Where the decision providers attach** (`officer-agents.md`): the same three points.

Considered and rejected: one shared helper for "tell the captain once, then be ready to tell him
again". It is written out about seven times (strain aloft, taken aback, close quarters, ports
awash, the powder, cleared for action, the boat standing off). They differ in kind: some re-arm
after a time, some below a level, some once for each object. A helper would save two or three
lines each and risk their timing. The shared function in point 3 is what milestone 3 needs.

## Tests: what "nothing breaks" means here

- **The existing suite is the gate.** No assertion in an existing test changes in M1 to M4.
- **Four test files change mechanically in M2** (`world.quarters` becomes
  `ours(world).quarters`, five places). The state moved; what the tests assert did not.
- **If an existing test is found to assert something wrong,** it is mended in a commit of its
  own, with the reason in the landing summary. A test is not altered to make a refactor pass.
- **New tests are of two sorts,** both written before the code they guard:
  - tests that pin present behaviour where the suite does not already (M1's wind-shift test,
    M4's pairings). They pass before and after;
  - tests of what the step makes possible (M1's table against today's lists, M2's second ship at
    her guns). They fail first.
- **The golden check covers seed 1 under fixed orders.** It proves the scenarios play the same;
  the suite covers the rest. Both are needed.

## Order against the roadmap

1. **M0 and M1:** now.
2. **M2:** before gunnery's D8.
3. **M3:** as the first step of D9.
4. **M4:** as the first step of milestone 2 step 5's plan.
5. **M5:** with milestone 3.

## Requirements this places on D9 (the opposing captain)

Recorded here so that `gunnery.md` can cite them when D9 is planned in detail:

- He is a commander under M3's five rules.
- He does not use `runAhead`. For "what lies on her course" he uses straight-line dead
  reckoning, which tells him nothing of our orders. `closestApproaches` in `reckoning.ts` does
  this for our ship and is nearly free; D9 gives it a ship argument.
- A standing order to carry all the sail she can is ours alone today: the master's state for it
  is kept with our officers' clocks. Her captain orders sail himself from `judgeSail`.
- `stationLimits` in `judgement.ts` gives another ship a fixed ceiling of all plain sail. That
  suits the cutter. D9 decides what suits a frigate, as a change of its own.

## Risks

- **A refactor that quietly changes the game.** Guarded by the golden check and the bench hashes
  at every step, and by M4's test of every pairing.
- **Rebases against the gunnery work.** M2 is in the same files. Guarded by an exclusive claim,
  one landing, and a summary that names the changed signatures.
- **Building for needs that do not come.** M3's commander has one kind until D9, and M4 waits for
  the plan that needs it. M5 is not built. Each step is tied to the work that uses it.

## Decisions for the user

Settled 2026-12-07: the user agreed to the recommendation on all four (`decisions.md`, that date).

1. **How much to build now.** Recommended: M0 and M1 now, M2 before D8, M3 with D9, M4 with
   milestone 2 step 5, M5 with milestone 3. The alternative is to build M1 to M4 together now.
   That costs more rebasing against gunnery, and M4 would be designed without knowing step 5's
   orders.
2. **Other ships have hands and a commander, and no officers who notice.** If agreed it is
   recorded in `decisions.md`, and `gunnery.md` section 6 and `roadmap.md` step 8 cite it.
3. **The boat's officer stays as he is,** steering through the pilot's code and not through
   orders. The alternative is to rewrite him to the rule, which risks his tuned behaviour for no
   visible gain.
4. **Where M4 finds a difference that looks unintended** (the one known is listed under M4): keep
   it and list it, as recommended, or mend it in the same piece of work.

## Out of scope

- The *Circe*'s captain, the umpires' rulings and the sham fight (`gunnery.md`, D8 to D11).
- Perception and fog of war (milestone 2 step 4).
- Skill by group and the treatment ledger (`ships-company.md`, KR1 and KR3), beyond the one place
  M2 makes for reading a gun crew's skill.
- Decision providers and Jev for officers' judgements (milestone 3).
- Moving grappling and boarding from the world to a ship.
- Renaming. `Vessel.crew` (the master's work) and `ShipState.crew` (the skill figures) are two
  things with one name. It is confusing, and changing it would touch most test files for no
  change in behaviour.
- Moving the checks between files by role. `lieutenant.ts` holds checks that are now the
  master's; after M1 who speaks is data in the table, and the file is named for where the check
  came from.

## As built

### M0, the baseline (2026-12-07)

Taken on `main` at the commit that landed this plan.

- The golden check: twelve scenarios (`demo`, `sail-drill`, `working-up`, the six buoy trials,
  `hoy`, `boat`, `great-guns`).
- The bench hashes: `watched` 412357fddd48, `course` 3b58f133ae13, `narrows` b40fd2791e16. A step
  cost 60, 30 and 22 microseconds.

The golden baseline is kept in each checkout (`.golden/`, not in git), so a later step saves its
own before it starts. The bench hashes above are the same on any machine.

### M1, one table of the kinds of finding (2026-12-07)

Built as planned, with these differences.

- **The table** is `FINDINGS` in `src/orders/findings.ts`, with `specOf(kind)` and
  `kindsAbout(about)`. `FindingKind`, `Nature` and `OfficerRole` are defined there;
  `officers.ts` exports them as before.
- **The lists are made in `findings.ts`** and exported again under their old names from where
  they were: `COURSE_KINDS`, `BOARD_KINDS`, `QUARTERS_KINDS` and `ROLE_OF` from `lieutenant.ts`,
  `SIGNAL_KINDS` from `officers.ts`. Nothing that imports them changed. `CANVAS_KINDS` and
  `FORGET_KIND` had one reader each and are gone: the reader asks the table.
- **`ROLE_OF` still holds only the kinds about the course, the board and quarters.** The words in
  `src/present/text.ts` ask it whether a kind is one of those, so widening it to every kind would
  have changed what an officer says. Who speaks of any kind is `specOf(kind).role`.
- **Two functions give a kind its role and nature,** not one. `noticed(kind, rest)` makes what a
  check sees, and the type of `rest` leaves no place to write a role or a nature. `ofKind(kind)`
  is the first three fields of a question made outside the pipeline (`questionOrders`,
  `offerQuarters`). One function for both could not be typed without losing the check that a
  proposal is a real order.
- **The doubt of a tack and lying in irons are closed by their cause** in the table. Before, they
  were in no list, and so by the old line a change of the wind would have closed a question of
  either. It never did: the doubt of a tack is always a question about the captain's own orders,
  which that line passed over, and lying in irons is never a question. The table now says what
  the plan for them says (`out-of-irons.md`).
- **The test that every kind has words was not written.** `inquiryWords` in `text.ts` is a switch
  over every kind with no default, so the type check already fails when a kind has none.

The tests (`test/orders/findings.test.ts`):

- 22 that pin what a change of the wind does to an open question of each kind. They were written
  first and passed on the code as it stood, and pass now.
- 6 that hold the table against what each kind was before, copied into the test as literals:
  every kind present, its role and nature, each list in its order, `ROLE_OF`, the four kinds a
  change of conditions closes, and the one kind never forgotten. They failed until the table
  existed.

No existing test file changed. The golden check passes on all twelve scenarios, and the three
bench hashes are the same.

**To add a kind of finding now:** one entry in `FINDINGS`; a check that returns
`noticed("the-kind", { facts, proposal, ... })`; its words in `inquiryWords` (the type check asks
for them); and its row in the literals of `test/orders/findings.test.ts`, which fails until it is
there.

### M2, quarters and the guns belong to a ship (2026-12-07)

Built before D7 rather than just before D8, by the user's go-ahead: D7 gives the *Circe* her
guns, the first guns aboard a ship other than ours, and they are better made on this than
reworked after it.

What was built:

- **Quarters are a ship's.** `Vessel.quarters` replaces `World.quarters`. `atQuarters`,
  `clearedForAction`, `clearingLeft`, `engaged`, `beatToQuarters`, `beatRetreat` and
  `stepQuarters` take the ship last, defaulting to ours. The readers of the world's quarters
  (`lieutenant.ts`, `officers.ts`, `src/inspect/frame.ts`) read our ship's.
- **The gun and firing orders take a ship the same way:** `castLoose`, `runOut`, `secureGuns`,
  `loadWith`, `issuePowder`, `setGunTarget`, `gunTarget`, `fireAsTheyBear`, `fireBroadside`,
  `aimAt`, `ceaseFiring`, `gunnerySeen`, and the steps `stepGuns` and `stepFiring`. The guns
  themselves were already on each ship (`Vessel.guns`).
- **The world step works every ship.** For each other ship it runs her quarters, guns and firing,
  and puts what happened into her `events`, alongside her crew's. Each shot's fall and strikes
  (`stepShot`) go to the ship that fired it, which each event names (`by`). Our captain hears
  none of another ship's.
- **Each ship draws on her own chance.** Every draw in `firing.ts` goes through `rngOf(world, v)`,
  which is the world's dice for ours, exactly as before.
- **The crew's skill at a gun is read in one function,** `gunSkill(v, g)` in `guns.ts`. It
  returns the ship's one figure today. Skill by gun crew (`ships-company.md`, KR1) and D8's men
  ruled out of action come in there.

Differences from the plan:

- **Each ship numbers her own shot.** The shot in flight were numbered by one count for the whole
  world (`Gunnery.next`). Her firing would then have renumbered our later shot, and those
  numbers are in our `ShotStruck` events and in how the judges count hits at a mark. Now
  `Gunnery.next` keeps a count for each ship. Ours starts at 1 as before, so nothing of ours
  changed. The plan did not foresee this; the new test found it (below).
- **The steps work one ship each,** with the ship as an argument defaulting to ours, and the world
  step calls them for every ship. The plan said they would loop over the ships themselves. The
  per-ship form keeps every existing direct call working unchanged.
- **Another ship engages nothing yet.** `engaged` answers from the exercise in hand, which is
  ours, so for another ship it is null. Her commander will name what she fights (M3, D9).
- **Boarding stays ours.** `beatRetreat` refuses while boarders are across only for our ship;
  `world.grapple` stays on the world, as planned.

The tests (`test/orders/two-ships-guns.test.ts`), written first and red until the change:

- Another frigate beats to quarters, clears, runs out and fires as they bear at a mark of her
  own, by the same orders with her named. Her "cleared for action", her shot fired and their
  falls are in her events; none of them is in ours; our guns stay secured.
- Two worlds, one where she fires and one where she lies idle: our ship, our crew, the wind and
  everything our captain hears are the same, step by step.
- The same with our ship firing at our own mark meanwhile: our events and our guns are the same
  whether or not she fires at hers. With one shared count of shot this test fails (tried), so it
  holds the per-ship count.

Four existing test files changed, as the plan expected: five reads of `world.quarters` became
`ours(world).quarters` (`grapnels.test.ts`, `quarters.test.ts`, `deck.test.ts`,
`alongside-words.test.ts`). Nothing they check changed. The golden check passes on all twelve
scenarios, and the three bench hashes are the same.

**To give another ship's people an order at the guns now:** the same function as for ours, with
the ship last, as `issueOrder` takes it: `beatToQuarters(world, v)`, `runOut(world, "starboard",
v)`, `setGunTarget(world, id, v)`, `fireAsTheyBear(world, v)`. What happens aboard her is in
`v.events` after each step.

