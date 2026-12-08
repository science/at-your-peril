# The Opposing Captain: a Mind for the *Circe*

**Status:** proposed 2026-12-07, no go-ahead yet, nothing built. This is gunnery's D9
(`gunnery.md`, section 6), planned in detail at the user's request. The steps are P0 to P8. It
depends on D7 (the *Circe*'s class) and on `people-aboard.md` M3 (commanders). D8 (the umpires'
rulings) is needed only for the alarms raised by damage, so P0 to P6 can be built beside it.

## The user's direction (2026-12-07)

- **The *Circe*'s people are raw,** so the fight is very winnable. It is a training exercise.
- **The enemy is one agent, for captain, master and crew.** One mind decides everything aboard her.
- **Jev decides,** from options built out of what her captain knows.
- **Once a plan is chosen, coded routines carry it out.** As the situation changes, the routine
  must know when to stop and ask Jev whether the plan should change.
- **He should be capable.** The fight is winnable because his crew is raw, not because he is a
  fool.

## How this fits what is decided

- **"One agent for all" is the rule already decided for other ships** (`decisions.md`,
  2026-12-07; `people-aboard.md`): hands and a commander, and no officers who notice. The one
  agent is her commander. He makes every decision her captain, her master and her officers of the
  quarters would make: where to go, what sail to carry, what to aim at, when to fire.
- **Below him, nothing decides; things are done.** The helmsman, the sail handling, the
  manoeuvres, keeping station and the gun crews are the same coded crew our ship has. They carry
  out his orders with her raw people's slowness and errors. A raw crew misses stays, clears for
  action in 12 minutes instead of 6, reloads slowly and shoots wide, by the same code that would
  do it to us.
- **The decision stack is `officer-agents.md`'s:** coded rules, then Jev, with recorded answers
  for tests and replays. This is its first use in play. Until now Jev has read the captain's
  orders and calibrated the first lieutenant's coded rules, but has decided nothing in the game.
- **The first lieutenant's precedent holds** (`first-lieutenant.md`, "Where Jev fits"): the coded
  rules are the baseline, so offline play, the free test suite and par never depend on a paid
  service. Jev gives the captain judgement and character when keys are present. The difference
  here is that the user wants Jev to be the normal way the *Circe* is fought, not a later layer.

## The shape: three levels

### 1. The plan (decided by Jev, seldom)

A plan is a choice from a short, closed list. Each one says what he means to do. Code supplies
the figures: which side, what range, what bearing.

The plans for the sham fight:

- **Close her.** Run down to the range his guns serve best, on the side code works out from the
  wind.
- **Engage abeam.** Hold a station on her beam at a chosen range and fight the broadside. This is
  keeping station, which is built (`src/crew/station.ts`: a bearing from her bow and a range).
- **Stand off.** Keep at long range and fire at her rigging, to cripple a bigger ship.
- **Take the weather gauge.** Haul his wind to get to windward of her before engaging.
- **Rake her.** Cross her stern (or her bow) within range, fire as the guns bear, then haul up to
  engage abeam.
- **Bring the broadside to bear.** Turn to put her in his arc, when she lies on his bow or
  quarter, or is raking him.
- **Haul off.** Open the range: to knot and splice, to get out of her raking position, or to keep
  outside the half-cable limit.

Milestone 2 adds shadow, make off and strike by the odds. In the sham fight he strikes only when
the umpires rule him beaten, and that is coded.

### 2. The routine (coded, every few seconds)

Each plan is a small coded routine that turns into orders. It gives the orders through the order
system, `issueOrder(world, spec, v)`, and through the gun orders that take a ship (M2). He gives no
order a player could not give. A plan holds:

- **Its orders:** for example, "keep station on her starboard beam, two cables off", or "steer to
  a point a cable astern of her, renewed every ten seconds".
- **Its standing gun orders:** run out the engaged side, fire as they bear or by broadside, aim at
  her hull or her rigging.
- **Its sail:** a press of sail to close, fighting sail to engage (topsails, jib and spanker, the
  courses hauled up), or less to bring her upright. What she can carry comes from `judgeSail`, as
  for our master.
- **Its success:** what "done" means (on station at the range; the rake fired; the gauge won).
- **Its assumptions:** what must stay true for the plan to make sense. When one fails, the routine
  stops and asks (the tripwires, below).

### 3. The tripwires (coded): when to stop and ask

The user's "bail out and ask Jev" is a set of coded tests run each step against the plan in hand.
They are of three kinds.

**Reflexes: coded, at once, no Jev.** Safety and the exercise's rules must never wait on a service.

- Closing inside the half-cable limit, or a collision coming: bear away, or haul off.
- Lee ports going under: shorten sail.
- Each reflex is followed by a review, so the plan can be reconsidered.

**Alarms: ask now, with a short time to think.**

- She is about to rake him: within range, and his bow or stern will lie across her broadside within
  a minute.
- A chance to rake her: her stern or bow will cross his arc within range.
- She alters course: she tacks, wears, bears up or hauls her wind. The watch on vessels sees it
  (`src/crew/watch.ts`; his own watch, see P1).
- A heavy ruling against him: a spar, the steering, a large share of his men or guns (after D8).
- An assumption of the plan fails: the range opens while he is closing; she is faster than he is
  and the gauge cannot be won; he has been a long time and is no nearer.
- The plan succeeds. Then he asks what next.

**Reviews: ask at leisure.** Every three minutes of game time (ESTIMATE), if nothing else has asked.

## Asking Jev

### What he knows

His view of the Apollo comes through one function, `sightOf(world, v, other)` (M3, rule 4). It
returns the truth for now. When milestone 2 brings perception, that one function changes. He sees
only what could be seen from her deck: the Apollo's bearing and range, her heading and the sail she
carries, which side's guns are run out, her fire, and her sheets let fly. He never sees our orders
or what our officers foresee.

Code works out the tactical facts. Jev reads them as words, never as figures (`jev.md`: "Jev is not
a calculator"):

- the range, as a band: beyond our guns' reach, long range for his guns, long range for hers only,
  close range, pistol shot, near the half-cable limit;
- where she lies: "on our lee bow", "broad on our weather quarter";
- how she heads relative to him: "crossing ahead", "on a parallel course", "closing end on";
- who holds the weather gauge, and whether it can be won;
- which side of each ship bears, and whether heel puts either ship's lee guns out of reach;
- raking: whether either ship is in a position to rake, or soon will be;
- the guns: "her 18-pounders outrange our 12s"; "close in, our carronades narrow the gap";
- his own state: "the people are new to the guns, slow and wild at long range"; his ship's damage
  as ruled; the powder left; the time left in the exercise;
- the rules: "not to close within half a cable";
- the plan in hand, how long it has run, and what made him stop and ask.

### What he believes

Her captain has his rumour too. The *Circe*'s people have heard that the Apollo's are smart at
their guns, and his brief says so, as the Apollo's second lieutenant brings ours word of the
*Circe*'s (`gunnery.md`, D7). Both rumours are true in this exercise.

### The questions: one request, several atomic questions

One request carries one brief and several questions. Jev answers questions in parallel at little
extra cost (`jev.md`), and it does better with atomic questions combined in code than with one
question that needs several steps of reasoning.

- **Choice: the plan.** The plans that make sense here. Code leaves out those that cannot apply
  (no "rake her" when no raking position can be reached). The order of options is shuffled by his
  own dice, because Jev leans toward the first option.
- **Noul: "the plan in hand is still the right one."** Code changes plan only if this falls below a
  threshold *and* the choice differs. This keeps him from changing his mind with every review.
- **Choice: sail.** A press of sail, fighting sail, or shorten to bring her upright.
- **Choice: aim.** Her hull or her rigging.
- **Choice: fire.** As they bear, by broadside, or hold fire until closer.
- **Noul: "none of these fits."** If it is high, the coded rules decide instead, and the journal
  records it for review.

An example brief, as Jev would read it:

    Role: captain of HMS Circe, 32, a capable officer with a new and raw ship's company. A sham
      fight with blank powder against HMS Apollo, 36; umpires rule the damage.
    His temperament: eager; he would rather fight close.
    The Apollo: on our lee bow, at long range for her guns and beyond the reach of ours; on the
      starboard tack, crossing ahead of us; plain sail; her starboard guns run out.
    The wind: we hold the weather gauge. Moderate breeze; neither ship heels too far to fight.
    Our guns: her 18-pounders outrange our 12s. Our people are slow and miss at long range. We
      have heard the Apollo's people are smart at their guns.
    Our state: no damage ruled. Powder: nearly all left. Time: most of the exercise left.
    The plan in hand: close her, for four minutes. Why we ask: she has borne away and the range is
      opening.

### Answers in time: the game never depends on the network

The rule for time is the first lieutenant's (`first-lieutenant.md`, run time) and the roadmap's
("replays with AI in the loop"):

- **A decision is raised at a moment in the game** and takes effect a fixed time later, his time
  to think: 10 seconds for an alarm and 30 for a review (ESTIMATES). The request goes out when the
  decision is raised.
- **If the answer is late, the game clock waits for it.** History depends on the game time, never
  on how fast the network was. At high time compression, a 10-second think is a sixth of a second
  of wall time, and Jev answers in about a tenth.
- **The answer is drawn, not taken from the top** (rule 1 of the decision specs), from Jev's
  probabilities with his own dice (`rngOf(world, v)`), so he changes nothing aboard ours.
- **Every answer is recorded in the command log,** filed under a hash of the request, as the
  parser's answers are (`src/command/recorded.ts`). A replay is exact and calls nothing.
- **With no keys, offline, in tests and in par,** the coded rules answer the same questions, at
  once and for free. They are also the fallback when Jev is down or says nothing fits.

### Where the code lives

`src/orders` (rank 4) may not import Jev (`src/command`, rank 7), so the work splits by layer:

- **In `src/orders`:** the commander (M3), his plans and routines, his tripwires, the decision
  record held on his vessel (what is asked, when it is due, its answer once it has one), and the
  coded rules. If a decision falls due with no answer, the coded rules answer it in the world
  step. So the world steps alone in every test, with no provider attached.
- **The brief's words** are written next to the words Jev reads for the first lieutenant
  (`src/present/situation.ts`, rank 6).
- **In `src/time`:** the clock's `runUntil` treats a decision due and unanswered as a reason to
  wait, when a live provider is attached.
- **In `src/cli` and `src/command`:** the provider. It sees a decision raised, sends the request,
  and puts the answer on the decision record before it falls due.

## Capable, and still beatable

His crew is raw, and the plan makes that count, rather than weakening his judgement:

- **The crew's skill** is in her class's `CrewSkill`. Her captain's seamanship and her master's
  skill are average or better (0.6 and 0.5, ESTIMATES): he chooses well and his ship is sailed
  properly. Her company's training and gunnery are raw (0.15, ESTIMATE). Raw hands work her sails
  slowly, miss stays more often, clear for action in 12 minutes, reload slowly, point wide and
  correct their fall badly. All of that is built (`gun-drill.ts`, `laying.ts`, the sail handling).
- **A capable captain of a raw crew wants to close.** At long range his people miss and the
  Apollo's 18-pounders reach where his 12s do not. Close in, his carronades bear and even raw
  crews hit. So he presses to close, and if he can, takes the weather gauge to choose the range.
- **The rumour tells the player the winning answer:** keep the range open, out-sail him, and
  don't close where his crew can hardly miss. The Apollo is larger and faster with a skilled crew,
  so a captain who does that should win. A captain who lets him close, or lets him rake, can lose.
- **His temperament,** from the day's dice, changes how far he presses (`gunnery.md`, section 6):
  the eager captain closes to a cable and fires at the hull; the careful one would stand off. With
  a raw crew the careful choice is a poor one. Jev weighs it against the brief, and the corpus
  (P5) shows whether it does so sensibly.

## The coded rules (the baseline captain)

The same questions, answered by rules on the same facts. They decide offline, in tests and in par,
and stand in when Jev fails. Roughly, in order:

1. Inside the half-cable limit, or a collision coming: haul off. (This is also a reflex.)
2. Being raked, or about to be: bring the broadside to bear.
3. A raking chance within reach: rake her.
4. His guns weaker at the range he is at: close to his best range, or stand off beyond hers,
   depending on his crew and temperament.
5. His rig badly hurt: haul off to knot and splice.
6. Otherwise: engage abeam at his best range.

**Par uses the same rules.** Par for the fight is the master and first lieutenant's own fight on
the same seed, by the coded tactics (`gunnery.md`, decision 4). So the routines and rules are
written for any ship, with her own guns and crew, not for the *Circe* by name. Commanding the
Apollo with a skilled crew and 18-pounders, the same rules choose to stand off and engage at long
range.

## Fairness

- **He does not use `runAhead`** (`reckoning.ts`), which sails a copy of the true world with every
  ship under her present orders, and so would show him ours. For "where will she be" he uses
  straight-line dead reckoning from what he sees: `closestApproaches`, given a ship argument
  (`people-aboard.md`, requirements on D9).
- **In our master's forecast he is not himself** (M3, rule 3): in the copy of the world sailed
  ahead he gives no new orders, and his pending decisions are dropped.
- **His dice are his own.** A test holds that our ship, our crew and everything our captain hears
  are the same step by step whatever he decides, until the ships interact.

## The god view

The UAT has to show why he did what he did, or a strange choice cannot be judged:

- **His mind panel:** the plan in hand and since when; its success and its assumptions, each
  shown met or failing; the last decision with its reason for asking, the options with Jev's
  probabilities, the one drawn, and whether Jev or the rules answered.
- **On the chart:** the plan's aim point or station, his line of dead reckoning for the Apollo,
  and the raking arcs when one is near.
- **The parse journal** records each decision (brief, answers, draw), so `npx tsx
  src/cli/journal.ts` can report them after a session.

## Work breakdown (test-first, in order)

Each step follows the red/green cycle, ends with a green suite and lands.

- **P0, M3: commanders** (`people-aboard.md`). `Vessel.officer` becomes a `Commander` with a kind,
  `command(world, v, env)` replaces the call to `commandBoat`, and its module states the five
  rules. Test: the boat behaves exactly as now (the golden check on `boat`).
- **P1, his picture.** `sightOf`; his own watch on vessels (the watch is on every crew, but only
  ours is kept up today); `closestApproaches` for any ship; the tactical facts as pure functions:
  the range band against each ship's guns, the gauge, raking geometry, which side bears, heel
  against reach. Tests for each fact on fixed layouts, both ways round.
- **P2, the routines.** Each plan as a coded routine through `issueOrder` and the gun orders, with
  its success and its assumptions. Tests, one or more per plan, on a fixed seed: close her reaches
  her beam at the range; rake her crosses her stern inside the range and fires; bring to bear turns
  her within a minute; haul off opens the range; no routine ever crosses the half-cable limit.
- **P3, the tripwires and the coded rules.** Reflexes, alarms and reviews; the rules above.
  Tests: each tripwire fires on its layout and not on near misses; the coded captain fights a
  whole sham fight with the Apollo held on a fixed course, never fouls, rakes when offered, and
  turns when raked.
- **P4, the decision in time.** The decision record; its think time; the coded answer when due and
  unanswered; the clock waiting for a live provider; answers in the command log and replayed.
  Tests with a stub provider whose answers arrive late or early: history is the same either way;
  a replay with recorded answers reproduces every frame hash.
- **P5, Jev.** The brief (`situation.ts`), the questions, the shuffled options, the draw; recorded
  answers as a fixture. A corpus tool on the first lieutenant's model (`captain-corpus.ts generate
  | jev | report | review`): situations from seeded fights, put to Jev (paid, very cheap) and to
  Claude for comparison; the close calls written for the user to label. **Gate:** Jev plays live
  only after its choices agree with the user's labels well enough, by the user's judgement. The
  corpus also tunes the coded rules.
- **P6, the god view and the journal.** His mind panel, the chart layers, the journal lines.
- **P7, damage alarms** (after D8). The heavy-ruling tripwire, and his own damage in the brief.
- **P8, the documents.** Help for the player where they meet him (nothing to order him, but the
  journal report and the god view's panel), the handoff log, the decision log, As built here.

## Cost

About one decision every one to three minutes of fighting: some 20 to 40 in an hour's exercise, at
about 2,000 tokens each, a third of a cent of Jev in all. The corpus, a few hundred situations, is
a few cents of Jev and a few dollars of Claude for the comparison. Both are paid runs and need the
user's approval before they run.

## Risks

- **Jev is a quick judge, not a planner.** It weighs facts well and reasons over several steps
  poorly. Mitigation: code works out every fact, including the geometry and the reach of the guns;
  Jev only weighs them; the questions are atomic; the plan list is closed.
- **He dithers.** A plan changed at every review would make him look foolish. Mitigation: the
  "still right" Noul and a threshold, and a review interval long enough for a plan to work.
- **A strange choice cannot be judged without seeing why.** Mitigation: the mind panel and the
  journal, from P6.
- **Vendor and network.** Mitigation: the coded rules underneath everything, recorded answers,
  and the clock that waits rather than letting history depend on timing.
- **The keeping-station code he leans on has known faults.** Faults 4 to 7 of the speed keeper are
  planned in `the-con.md`. Holding two cables on a moving frigate's beam uses exactly that code.
  P2's tests will show how much they matter. If `the-con.md` is approved, it is better built first.

## Decisions for the user

1. **Jev's place.** (Recommended) Jev decides when keys are present, and the coded rules decide
   offline, in tests and in par, and stand in when Jev fails. Or: Jev always, and no sham fight
   without keys. Or: coded rules only for now, and Jev with milestone 3.
2. **Reflexes stay coded:** the half-cable limit, collision and ports awash never wait on Jev.
   Recommended.
3. **Time to think:** 10 seconds for an alarm, 30 for a review, a review every 3 minutes, and the
   clock waits for a late answer. Recommended, as ESTIMATES to tune in play.
4. **Build his plans from the orders that exist now,** with his own steering to an aim point where
   no order fits (raking, the weather gauge). Recommended. The alternative brings forward milestone
   2's orders against a target (step 5) and the master's work as a table (`people-aboard.md`, M4),
   which is a much larger piece of work. When step 5 lands, its orders replace his own steering.
5. **The corpus and your labels before Jev fights live** (P5). Recommended: a paid run, a few
   dollars in all.
6. **Claude in the loop:** (Recommended) not in the fight, only as the corpus's comparison. Or: an
   escalation from Jev when "none fits" is high, within the 30-second think.
7. **His crew:** raw at both sails and guns ("all lubbers"), with an average captain and master.
   Recommended, from the user's direction.

## Out of scope

- Perception and fog of war: he sees the truth through `sightOf` until milestone 2 step 4.
- Striking, fleeing or shadowing by the odds (milestone 2).
- More than one opponent, a squadron, and signals between enemy ships.
- His character over a commission, and named officers of hers (milestone 3, `ships-company.md`).
- Boarding.
