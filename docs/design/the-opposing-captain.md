# The Opposing Captain: a Mind for the *Circe*

**Status:** approved 2026-12-07: the user answered all seven decisions the same day ("Decisions
for the user" below) and gave the go-ahead for the whole of gunnery. This is gunnery's D9
(`gunnery.md`, section 6), planned in detail at the user's request. The steps are P0 to P11. It
depends on D7 (the *Circe*'s class) and on `people-aboard.md` M3 (commanders). D8 (the umpires'
rulings) is needed only for the alarms raised by damage, so P0 to P10 can be built beside it.
Paid runs (the corpus put to Claude, the matches of P10) still need the user's approval, and Jev
fights live only after the user has labelled the corpus's close calls (P7's gate).

## The user's direction (2026-12-07)

- **The *Circe*'s people are raw,** so the fight is very winnable. It is a training exercise.
- **The enemy is one agent, for captain, master and crew.** One mind decides everything aboard her.
- **Jev decides,** from options built out of what her captain knows.
- **Once a plan is chosen, coded routines carry it out.** As the situation changes, the routine
  must know when to stop and ask Jev whether the plan should change.
- **He should be capable.** The fight is winnable because his crew is raw, not because he is a
  fool.

And on the first draft of this plan (2026-12-07):

- **When Jev is not confident in its answer, ask Claude.**
- **Jev may do better with strategic questions put generally,** as a tactics manual would put
  them: "a wooden sailing frigate is approaching another of equal strength, head-on. Should she
  steer to windward for the weather gauge; steer to leeward and keep her distance, so that her
  smoke clears faster and her guns reach farther; or close and board, firing at close range?"
- **The times to think are guesses,** to be measured.
- **Calibrate by setting the AIs against each other,** and by Claude Code playing the Apollo
  against him in simulation. A player should beat him, so Claude Code should. That needs a better
  way for an agent to see the world and what is going on.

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
- A chase that does not gain (T66, 2026-12-15): she running from him beyond his reach, ten minutes
  gaining under a cable in ten, he crowds sail to press home; ten minutes more under it and no
  nearer, he gives it up, hauls his wind and lies to, refitting what he can, until she comes within
  his reach or half an hour has passed. Coded, by the rules' `pressesHome` and `givesUpChase`, as
  hauling off to refit is: not asked of Jev or Claude.

**Alarms: ask now, with a short time to think.**

- She is about to rake him: within range, and his bow or stern will lie across her broadside within
  a minute.
- A chance to rake her: her stern or bow will cross his arc within range.
- She alters course: she tacks, wears, bears up or hauls her wind. The watch on vessels sees it
  (`src/crew/watch.ts`; his own watch, see P1). Not while he rakes her or brings his broadside to
  bear: those follow her round and end by their own test (T57, 2026-12-15).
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

### Two ways to put a question: as doctrine, and as the situation

The user's suggestion: Jev, a quick judge trained on what people write, may answer best when a
question is put the way tactics are written about, in general terms, rather than as a report of
this moment. So the questions are split by what they decide.

- **His strategy, asked as doctrine.** How he means to fight: for the weather gauge, from
  leeward at long range, or to close. It is asked at the start, and again only when something large
  changes (he is badly hurt, the wind shifts across, the Apollo has plainly out-sailed him). The
  question is put as a general case built from the facts, with no names:

      A frigate with lighter guns and a raw crew meets a larger frigate with heavier guns and a
      smart crew, in a moderate breeze. She is to windward, two miles off, and the larger ship is
      crossing ahead of her. Closing within half a cable is forbidden.
      Should she:
      - hold the weather gauge, so that she chooses when and how close to fight;
      - bear down and close quickly, where her carronades bear and her raw crew can hardly miss;
      - stand off at long range and fire at the larger ship's rigging, to cripple her.

  Each option says what the period said for it, as the user's example does (the weather gauge
  chooses the range; to leeward, the smoke clears sooner and the heeled weather guns reach farther;
  close in, poor gunners hit). An option the exercise forbids, such as boarding, is left out.
- **His plan, asked as the situation.** What to do now, at each tripwire, with the brief above:
  the plan in hand, the reason for asking, and the plans that fit his strategy.
- **Measured, not assumed.** The corpus (P7) puts the same situations both ways, to Jev and to
  Claude, beside the user's labels. Whichever way agrees better with the labels is used for each
  kind of question. Both ways may be kept: the doctrine question to set his strategy, the
  situation to choose his plan.

### When Jev is unsure: ask Claude

- **When:** Jev's confidence in the plan or the strategy falls below a threshold, or its "none of
  these fits" comes back high. Jev's confidence measures how concentrated its answer is, not
  whether it is right (`jev.md`), so the threshold is set from the corpus: where Jev's spread
  answers disagree with the user's labels.
- **What Claude is asked:** the same brief and the same closed list of options, with the
  doctrine question too. It answers with a weight for each option, in a fixed form (structured
  output), and may itself say that none fits, in which case the coded rules decide. The weights
  are drawn from with his dice, as Jev's probabilities are.
- **The model:** the one the order parser already calls (`claude-opus-5-5`, `src/command/model.ts`),
  at low effort, so the answer comes in seconds rather than tens of seconds. The fixed part of the
  prompt (the rules of the exercise, the doctrine, the form of the answer) is cached. About 2,000
  tokens in and 300 out: about one and a half cents a call.
- **Timing:** it fits the think times below. A review allows 30 seconds of game time, and an alarm
  10. At high time compression the clock waits a few seconds of wall time for Claude, as it waits
  for a late Jev, alarms included (decision 6). While the clock waits on Claude the console says
  so: `[System alert: game paused, waiting for advanced AI decision-making]`. How often that
  happens is one of the measurements.
- **Recorded** like every other answer, so replays and tests never call it.

### Answers in time: the game never depends on the network

The rule for time is the first lieutenant's (`first-lieutenant.md`, run time) and the roadmap's
("replays with AI in the loop"):

- **A decision is raised at a moment in the game** and takes effect a fixed time later, his time
  to think: 10 seconds for an alarm and 30 for a review (ESTIMATES, the user's "worth using as a
  guess"). The request goes out when the decision is raised.
- **Measured in the calibration matches (P10):** how long Jev and Claude take in wall time; how
  often the clock waits at each time compression; and whether the think time changes outcomes (a
  raking chance gone before he acts, or an alarm answered too late to matter). The figures are then
  set from what is found.
- **If the answer is late, the game clock waits for it.** History depends on the game time, never
  on how fast the network was. At high time compression, a 10-second think is a sixth of a second
  of wall time, and Jev answers in about a tenth.
- **The answer is drawn, not taken from the top** (rule 1 of the decision specs), from Jev's
  probabilities with his own dice (`rngOf(world, v)`), so he changes nothing aboard ours.
- **Every answer is recorded in the command log,** filed under a hash of the request, as the
  parser's answers are (`src/command/recorded.ts`). A replay is exact and calls nothing.
- **With no keys, offline, in tests and in par,** the coded rules answer the same questions, at
  once and for free. They are also the fallback when Jev and Claude are both unavailable or both
  say nothing fits.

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
  (P7) shows whether it does so sensibly.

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

## Calibration: the AIs against each other

At the user's direction, the captain is measured by fighting. A match is one sham fight on one
seed, with each ship commanded by one of: the coded rules, Jev (with Claude when Jev is unsure),
or Claude Code playing as the player (next section). A script plays a set of seeds for each
pairing and reports.

The pairings, each over the same eight seeds or more:

- **Coded against coded.** This is par. It must be sensible before anything else is measured.
- **Jev's *Circe* against the coded Apollo.** The par fight with Jev in command of her. He should
  lose most of them, and make the coded Apollo work for it.
- **Jev against Jev.** Both ships by the AI, each with her own crew. The Apollo should nearly
  always win.
- **The crews swapped:** a raw Apollo against a smart *Circe*. The result should turn over. If it
  does not, the crews' skill matters less than it should.
- **Claude Code's Apollo against Jev's *Circe*** (next section).

What each match reports:

- who was ruled beaten, and when; or the time running out;
- the men and guns ruled out of action on each side, and the powder spent;
- fouls (inside half a cable) and touches, which should be none for the AI;
- each plan he took and for how long; how often he changed plan (dithering);
- decisions per hour, how many went to Claude, and how many the coded rules took;
- wall-time latency of each provider, and how long the clock waited;
- the cost in Jev and Claude.

The results are written into this plan's As built and into `docs/review/` for the user. A paid
run needs the user's approval, as every live run does. The coded pairing costs nothing and runs
in the suite as a check (no fouls, par sensible, the result stable on a fixed seed).

## Playing against him: an agent at the helm

The user's test of the whole thing: a player should beat him, and Claude Code should be able to
play the Apollo and do so. Today an agent cannot really play. The REPL is interactive; the god
view is a browser page; a journal can be replayed but not continued. So this plan builds a way to
play from the command line, a move at a time, and a picture of the moment.

### The play harness (`src/cli/play.ts`)

- **A game kept in a file.** `npx tsx src/cli/play.ts new sham-fight --seed 3 --as apollo` starts
  one and saves its command log.
- **One move at a time.** `play.ts move <game> "keep station on her lee beam, three cables off"`
  replays the log (exact, as `--replay` is), gives the orders at the present game time, and runs
  until something the auto-pause would stop for, or a given time (`--for 2m`). It prints what the
  player would have read in that time, and saves the log again. Orders go through the parser, as a
  player's do.
- **The player's view only.** It prints `status`, the reports and the officers' questions, as the
  REPL does. It shows nothing of the *Circe*'s commander: not his plan, his tripwires or his
  decisions. That is the god view's, for afterwards. An agent that saw his mind would not be
  playing as a player plays.
- **Deterministic.** The same log and seed give the same game, so a match can be replayed and
  examined in the god view afterwards.

### A picture of the moment

An agent reading text alone loses the geometry: where she lies, which way each ship heads, where
the arcs fall. Claude Code reads images, so the harness writes one with each move.

- **The god view itself, captured headless.** The god view is the tool the user does UAT with, so
  the agent should see what the user sees. The page gains a mode that loads one frame (and the
  frames before it, for the charts and the tracks) from a file, with no game running. Each move,
  Chromium captures it as a PNG, as the browser smoke test already does (`./scripts/test.sh viz`,
  Playwright).
- **A captain's-eye setting** hides every layer that shows what a player could not know: the
  enemy's mind panel, his aim point, his pending decision, and the ghost of where her orders will
  take her. With it, the picture is fair to play from. Without it, the same picture is for review.
- **Kept with the game:** each move's picture is saved beside the log, so a match can be looked
  through afterwards, by the agent or the user.

### What Claude Code's matches must show

- Following the rumour's advice (keep the range open, don't let him close or rake), Claude Code
  should win most seeds: seven of eight is the mark (ESTIMATE, to be agreed with the user once
  measured).
- Played badly on purpose (close to a cable and stay there), the Apollo should sometimes lose.
  Otherwise the AI is too weak to teach anything.
- Each match is written up: the moves, the pictures at the turning points, what the *Circe* did
  and why (from the god view after), and anything that looked wrong.

The harness is useful well beyond this plan: any trial can be played by an agent this way, for
UAT before the user plays.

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
- **P3, the tripwires and the coded rules.** Reflexes, alarms and reviews; the strategy and the
  plan chosen by rules. Tests: each tripwire fires on its layout and not on near misses; the coded
  captain fights a whole sham fight with the Apollo held on a fixed course, never fouls, rakes when
  offered, and turns when raked.
- **P4, the decision in time.** The decision record; its think time; the coded answer when due and
  unanswered; the clock waiting for a live provider; answers in the command log and replayed.
  Tests with a stub provider whose answers arrive late or early: history is the same either way;
  a replay with recorded answers reproduces every frame hash.
- **P5, the play harness.** `play.ts` new and move, the player's view only, the log kept. Tests: a
  game played in three moves gives the same frames as the same orders in one REPL session; nothing
  of the enemy's commander is printed.
  **As built (2026-12-07):** `src/cli/play.ts` (`new`, `move`, `look`; `newGame`, `moveGame`,
  `resumeGame`, `lookGame` for tests). A move runs `next <minutes>` after its orders, then
  `status`, which is kept out of the log. Offline only: the lexicon reads the orders and the coded
  rules answer for the *Circe*'s captain (live play waits on P7's gate). Each move replays the game
  from the start, par included: some five seconds for a sham fight. Test `test/cli/play.test.ts`.
- **P6, the god view: his mind and the picture.** **As built (2026-12-07):** `ShipFrame.mind`
  (`MindFrame`: temperament, belief, plan with its status, the decision pending and the last taken
  with its probabilities and who answered, his dead reckoning of our ship) and `ShipFrame.damage`
  (`DamageFrame`, the umpires' rulings) in `src/inspect/frame.ts`; the page's "Her captain" and
  "Damage" panels and `mind` layer; `tools/viz/src/eye.ts` (the captain's eye, the one-frame mode's
  query: `recording`, `t`, `eye`, `bare`); `src/cli/picture.ts` (frames as a recording, a capture
  in Chromium with our own small server); `play.ts move` saves a picture and the frames each move
  (`--no-picture` to skip). Tests: `test/inspect/mind.test.ts`, `test/viz/eye.test.ts`, the
  browser test's picture. Not built: the raking arcs on the chart, and the parse journal's record
  of each decision (with P7, where the brief and the answers exist). His mind panel and chart layers; the page's
  one-frame mode; the captain's-eye setting; the PNG per move. Tests: the frame carries his plan
  and decisions; the captain's-eye setting leaves out every enemy layer (unit test on the page's
  store); the browser test captures a picture from a saved game.
- **P7, Jev and Claude.** The brief and the doctrine question (`situation.ts`), the questions, the
  shuffled options, the draw; the escalation to Claude with its structured answer; recorded answers
  as a fixture. The corpus tool on the first lieutenant's model (`captain-corpus.ts generate | jev
  | claude | report | review`): situations from seeded fights, put both ways to Jev and to Claude;
  the close calls written for the user to label. **Gate:** Jev plays live only after its choices
  agree with the user's labels well enough, by the user's judgement. The corpus also sets Jev's
  confidence threshold and tunes the coded rules.
  **As built (2026-12-07):** the brief and the doctrine case in `src/present/brief.ts` (its own
  module beside `situation.ts`; no figures, tested); the questions, the shuffle, the reading of
  Jev's and Claude's answers, the live and recorded askers and `LiveCaptainMind` in
  `src/command/captain-mind.ts`; `--live-captain` attaches it to a level (off by default: the
  gate); the corpus tool `src/cli/captain-corpus.ts`, with 372 situations (317 when first made) from nine fights
  (six as par fights them, three with a careful *Circe* and an Apollo that believes her raw), both
  ships' captains, in `test/fixtures/captain/situations.jsonl`. Departures from the plan:
  - **The options are shuffled by a hash of the decision, not by his dice.** Drawing the shuffle
    from the world's chance would make history differ with and without a live mind attached; the
    hash keeps the order fixed for each decision and varied across them. The answer is still drawn
    with his dice.
  - **Only the plan and the strategy are asked.** The plan's sail, aim and fire questions are not:
    his routines set those from the plan, and the decision record holds one choice. Added when the
    corpus shows the routines choosing badly.
  - **Claude is asked one way,** the brief with the doctrine case beside it, not both ways
    separately: it reads a paragraph as easily as a sentence, and one call is half the cost.
  - **Both ships' captains are in the corpus,** since the coded captain commands either ship in
    the matches (P8, P10).
  Not done, waiting on the user: the paid Jev run over the corpus (both ways: 634 requests, a few
  cents), then `review`, which lists the close calls (with no answers it would list all of them), and
  the user's labels. Claude over the situations where Jev is unsure is a few dollars more. The
  thresholds `STILL_RIGHT`, `JEV_SURE` and `NONE_FITS` stay ESTIMATES until then.
- **P8, the coded matches.** The match script; coded against coded in the suite.
  **As built (2026-12-07):** `src/cli/match.ts` (`codedMatch`, `liveMatch` with `onlyFor` to give a
  live mind only the ships named, `matchLines`, `summaryLines`; `--pairing coded|swapped|jev-circe|
  jev-both`, `--seeds`, `--write` to `docs/review/matches-<pairing>.txt`). The live pairings refuse
  without `LIVE_JEV=1`. Test `test/cli/match.test.ts`: the coded pairing on seed 1 ends, with no
  fouls or touches, the same each time; a live mind is asked only for its ships. **Results, eight
  seeds:**
  - **Coded against coded:** the *Circe* ruled beaten in all eight, between 08:36 and 08:58; the
    Apollo loses 22 men on average to her 75. No fouls, no touches. Par is sensible.
  - **Crews swapped** (a raw Apollo, a smart *Circe*): the *Circe* is still ruled beaten in seven
    of eight; the Apollo loses 53 men on average, the *Circe* 65. The result does not turn over, as
    the plan said it should. Two causes are plain in the reports: "ruled beaten" is a share of each
    ship's complement (the Apollo's 264 against the *Circe*'s 215), so equal losses beat the *Circe*
    first (seed 1: 61 Apollo, 72 *Circe*, and she is beaten); and the Apollo's broadside is half as
    heavy again. A third is unexplained: on seed 4 the raw Apollo lost 2 men to the smart *Circe*'s
    77, firing a like number of rounds. For the user: whether the crews' skill should weigh more,
    and seed 4 to be looked at in the god view (P9 or P11).
- **P9, Claude Code plays.** Matches on the harness against the coded captain first, then
  against Jev's once P7's gate is passed; written up for the user.
  **As built (2026-12-07), against the coded captain:** eleven games (one by the session, ten by
  three agents given only the player's guide), written up in `docs/review/claude-code-matches.md`.
  The Apollo won every one, careful or rash, with no fouls. The faults they found were mended,
  each with its test:
  - the beaten rule's "unmanageable" counts only the fore, main and mizzen braces (`BRACED`);
  - our guns cease fire when she strikes;
  - firing as they bear, a gun holds its fire beyond `AT_WILL_REACH` (1.5) times its aimed reach;
  - the lieutenant blames the heel only for shots the heel spoiled;
  - the coded captain takes in two steps of sail for the rest of a plan once, within reach, his heel
    holds his guns off (`fightingSail`, `Plan.shortened`). At close range she had fired over the
    Apollo from her weather side;
  - a yes gives the officer's proposal a minute before he may raise the matter again
    (`Raised.accepted`): he had asked the same question on the next step;
  - the sham fight's start line is crossed away from the ship, toward the *Circe* (`routeFor`
    takes the ship's position): the master had turned back across it;
  - the harness stops at a question the orders raised, and a failed picture is a note;
  - the umpire says "Our" of rulings on us.

  Two faults belong to the con (the master's "has the heels of us" when she is slower, and his
  station-keeping shortening early); they are in its handoff entry. The plan's expectation that
  swapping the crews turns the result over is still not met: after the fixes the *Circe* is ruled
  beaten in eight of eight both ways (`docs/review/matches-*.txt`). Whether the fight should be
  harder is for the user (the write-up lists the ways).
- **P10, the paid matches.** The pairings above with Jev and Claude, the measurements of time and
  cost, the think times set from them. With the user's approval.
- **P11, damage and the documents** (after D8). The heavy-ruling tripwire and his damage in the
  brief; the match reports gain the rulings. The handoff log, the decision log, As built here, and
  the player guide where the player meets him (the journal report, the god view's panel).
  **As built (2026-12-07):** the alarm "ruling" (`alarmsOf`, `heavyRuling`, `harmOf` in
  `src/orders/captain.ts`). A heavy ruling is one of these since his plan began or was last
  reconsidered (`Plan.harm0`): a spar (a mast, the wheel, a set of braces), two guns dismounted,
  or 8% of his company out of action (`HEAVY`, ESTIMATES). It is raised once as it comes on, like
  the other alarms. The coded rules weigh it (`worseHurt` in `captain-rules.ts`): a careful
  captain ruled worse hurt than she is (8% of his people out, and half again her share) stands off;
  an eager one presses on. His damage was already in the brief (P7), and the match reports already
  give each ship's men and guns ruled out. The corpus, regenerated, has 372 situations, 70 of them
  raised by a ruling. The god view's panel and the guides needed nothing new. **Par moves** on the
  days the dice make her captain careful: hurt, she stands off and draws the fight out (seed 3,
  42 minutes to 59; seed 4, 46 to 62, so its time allowed is two hours). On eager days par is
  within a few minutes of what it was. A careful *Circe* can now make the player fail on time.

## Cost

- **In play:** about one decision every one to three minutes of fighting, some 20 to 40 in an
  hour's exercise, at about 2,000 tokens each: a third of a cent of Jev in all. If one decision in
  five goes to Claude, add about ten cents.
- **The corpus:** a few hundred situations, each put two ways: a few cents of Jev and a few dollars
  of Claude.
- **The paid matches:** each pairing over eight seeds is some 300 decisions: a few cents of Jev,
  and up to a dollar or two of Claude depending on how often Jev is unsure.

Every paid run needs the user's approval before it runs.

## Risks

- **Jev is a quick judge, not a planner.** It weighs facts well and reasons over several steps
  poorly. Mitigation: code works out every fact, including the geometry and the reach of the guns;
  Jev only weighs them; the questions are atomic; the plan list is closed; strategy is asked as
  doctrine; Claude is asked when Jev is unsure.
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

Answered by the user, 2026-12-07:

1. **Jev's place:** Jev decides when keys are present, and the coded rules decide offline, in tests
   and in par. Added by the user: Claude is asked when Jev is unsure ("When Jev is unsure", above).
2. **Reflexes stay coded:** the half-cable limit, collision and ports awash never wait on Jev.
3. **Time to think:** 10 seconds for an alarm, 30 for a review, a review every 3 minutes, the clock
   waiting for a late answer, all as guesses to be measured (P10).
4. **His plans are built from the orders that exist now,** with his own steering to an aim point
   where no order fits. Milestone 2's orders against a target replace that steering when they come.
5. **The corpus and the user's labels before Jev fights live,** and calibration matches between
   the AIs, and Claude Code playing against him (P8 to P10).
7. **His crew:** raw at both sails and guns, with an average captain and master.

6. **Claude during the fight, for alarms too:** yes. The clock waits for Claude on an alarm as
   on a review. While it waits, the console prints one line, `[System alert: game paused, waiting
   for advanced AI decision-making]`, so the pause is not taken for a hang. The user: "Later we'll
   upgrade the UX entirely and find another way to show this has happened." P10 measures how often
   it happens.

## Out of scope

- Perception and fog of war: he sees the truth through `sightOf` until milestone 2 step 4.
- Striking, fleeing or shadowing by the odds (milestone 2).
- More than one opponent, a squadron, and signals between enemy ships.
- His character over a commission, and named officers of hers (milestone 3, `ships-company.md`).
- Boarding. It is built since, for one level by name (`boarding-while-fighting.md`, B7), by a coded rule beside these; the live captain is not offered it. What agrees with this plan and what does not is there, under "Beside the plan of the opposing captain".
