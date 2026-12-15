# The Boat Ahead: Hoist Out the Cutter, Follow Her Signals, Hoist Her In

**Orders understood by the parser** (2026-12-07, `every-order-understood.md`): the orders on deck this
plan names by their phrases are `Intent` kinds read by the layered parser (`command-system.md`, "Every
order goes through the parser"). The phrases here are examples the lexicon reads, not a fixed list; Jev
and Claude take other wordings. A new phrase or order goes in `src/command/deck-lexicon.ts` with lines
in every tier of the commands fixture, never in `src/cli/deck.ts`.

Status: **approved 2026-12-06, being built.** The user approved it with every recommended answer
(see "The user's decisions" at the end) and added one requirement: someone aboard tells the
captain when the cutter's flags cannot be read, and why (model 6, "When her flags cannot be
read"). It details steps C3 to C5 and G2 to G5 of `working-up.md` (model 6, "The boat ahead");
where the two differ, this file holds. C1 (many ships in one world) is built. C2, the research,
is done: `docs/references/ships-boats.md` (the boats, the cutter, hoisting out and in) and
`docs/references/signals.md` (signal books, flags, legibility, timings).

## What the research changed

Model 6 was written before the research. These points change it:

- **The course is laid on reaches, in force 3 or 4.** Both notes arrive here separately.
  Close-hauled, the cutter makes about 4 knots in force 4, too slow for a frigate to follow
  under any sensible sail. Running before the wind, her flags stream straight toward a frigate
  in her wake, so they are seen edge-on and cannot be read. On a reach, 70° to 140° off the true
  wind, she makes about 5¼ knots and her flags are seen from the side. Every leg of her course
  keeps within that band, and the station is given a force 3 or 4 wind, the plan's fallback
  ("if she is too slow, give this station a lighter wind").
- **Hoisting out from the booms takes about 8 minutes** for an average crew, in six stages, and
  hoisting in about 4½ once she is alongside. ("The booms" are the spars stowed amidships, on
  which the boats were carried.) Davits at the quarter would take under 2 minutes; this plan
  keeps the booms, as model 6 did (decision 2 below).
- **No "at the dip".** Half-hoisting the answering pendant for "seen, not understood" is a
  convention from about 1900. In 1790 to 1815 a ship hoisted her answer once she had read the
  signal, and a signal not answered was repeated a few minutes later. The plan's G3 used the dip;
  this plan drops it (decision 5).
- **The preparative and the executive.** A signal went up with a preparative flag ("prepare");
  hauling the preparative down, with the signal left flying, meant "do it now". The cutter works
  her alterations this way: the signal and the preparative, a wait for the frigate's answer, then
  the preparative down at the moment she puts her helm over.
- **The recall is the cutter's pendant over a weft.** A weft is a flag tied in a knot at its head
  so it cannot spread. The period recalled a boat with a weft; model 6's "number and recall flag"
  is from the 1860s (decision 6).
- **"Follow her motions" is period-correct.** The 1796 signal book lets ships follow the
  admiral's example without any signal. It stays as the standing order that hands the following
  to the officer of the watch.

## Demo script (the acceptance test, `test/cli/boat-ahead-demo.test.ts`)

1. `npm start working-up -- --station boat`. The frigate lies hove to under topsails by a mark
   boat; wind force 3 to 4. The Port Admiral's orders tell the captain to hoist out his cutter,
   follow her through a course her officer has been given, and hoist her in again.
2. "Hoist out the cutter." The boatswain's mates pipe; the first lieutenant reports each stage
   only if asked (`status` names the stage): clear away, hook on, sway up, sway out, lower. About
   8 minutes later: "The cutter's in the water, sir." Her crew step her masts and make sail.
3. "Away the cutter, lead us." The cutter bears away on her first leg. "Make sail, and keep
   station two cables astern of her": the master sets topsails and spills the mizzen topsail as
   needed to hold her pace.
4. The masthead lookout: "Deck there! The cutter's showing a flag!" Some seconds later the
   signal midshipman: "Cutter's signal, sir: alter course in succession, two points to
   starboard." He has hoisted our answer. The preparative comes down: "She's turning, sir."
   The captain orders "starboard two points" as the frigate reaches the boat's turning point, or
   says "follow her motions" and leaves it to the officer of the watch, a little late.
   On the next leg the frigate lies dead in the cutter's wake. The signal midshipman, before any
   flag goes up: "As we lie, sir, her flags will blow end-on to us: I shan't be able to read
   them. Shall we keep a point to windward of her wake, sir?" If the captain says no, the next
   hoist brings "The cutter's made a signal, sir, but I cannot make it out: her flags blow
   straight toward us."
5. After four legs: "Cutter's signal, sir: course completed." The captain: "Recall the cutter;
   heave to." The cutter comes up under our lee, hooks on, and is hoisted in: "The cutter's
   stowed, sir." The exercise is finished; the master remarks on the time and the station kept.
6. Free play: run down the cutter and it is the gravest fault, with the officer of the watch's cry
   before it; turn at the same moment as her instead of where she turned and it is marked; hoist
   her out with way on and she may be stove.

## The models

### 1. The cutter as a vessel class (C3)

From `ships-boats.md`: 25 ft long and 6 ft 10 in broad (Steel's 1805 table), two lug sails, fore
and main, about 22 m² in all, about 1.6 tonnes with ten men aboard. A lug is a four-sided sail
hung from a yard about a third of the way along it. Model figures, estimates to be calibrated:
waterline length 6.9 m, beam 1.85 m, draught 0.45 m, metacentric height (her stability) about
0.8 m, fore lug 10 m², main lug 12.5 m², two reefs.

A spike (2026-12-06, not committed) put such a class through the existing sea-trials harness
without changing the engine. What it found decides the C3 work:

- **The model sails her.** The class validates. The lugs map onto the existing fore-and-aft sail
  model: the fore lug on the `fore` mast in trim group `head`, the main lug on the `main` mast in
  group `spanker`. She points about 62° off the wind with 11° of leeway, as the research says.
- **She is too slow before calibration.** About 3.8 knots on a beam reach in force 4 in smooth
  water, against the research's 5¼. The calibration harness (`src/trials/calibrate.ts`) refits
  her coefficients against targets from the research, as it did for the Apollo.
- **The sea's added resistance needs her own coefficient.** The model adds resistance in a
  seaway by a factor 1 + c·(H/L)², where H is the wave height, L the hull's length, and c a
  per-class figure (`seawayCoeff`). With the Apollo's c (268) the factor is about 20 for a 7 m
  boat in a force 5 sea: her resistance overshoots in one step, and the step returns NaN. The
  form is sound; only c must be the cutter's own. Scaling the Apollo's c by the textbook form
  for added resistance in waves (proportional to ρgH²B²/L, with B the beam), against each
  hull's still-water resistance, gives about 27 for the cutter. With 27 she stays finite through
  force 6, slowing from 4.1 to 3.8 knots on a beam reach in force 4. No engine change is
  needed; a guard so that resistance can never reverse her way in one step is still worth adding
  for any light vessel.
- **The step size is fine.** Splitting the half-second step into five made no difference, so
  the boat needs no sub-steps.
- **Before the wind she barely moves** (under a knot dead downwind). Lug boats ran with the sails
  goose-winged (one each side). Since the course is laid on reaches, this can wait; it is noted.
  (Built since, T51, 2026-12-15: she sets her lugs one each side running; decisions.md.)

What C3 changes in the engine, each behind the Apollo's unchanged trials:

- a guard in the step: resistance never reverses a vessel's way within one step (it can only
  bring her to rest), so a light hull cannot go unstable;
- sail handling for a boat: there is no going aloft, so each lug is a deck job (lower the yard,
  reef, hoist), with times for a boat's crew;
- tacking and wearing a fore-and-aft boat: the helm over and the sails sheeted across, with none
  of the frigate's yard-bracing stages (standing lugs need no dipping round the mast, decision 3);
- the class itself, `src/ship/classes/cutter.ts`, with targets in `src/trials/targets.ts` and a
  trials test like the Apollo's.

### 2. The boats aboard, and hoisting them out and in (C4)

- **An inventory of boats on the ship**, from the establishment in `ships-boats.md`: for the
  Apollo, a launch, a barge, a pinnace, two cutters and a jolly boat. Only the first cutter is
  used in this exercise. Each boat is `stowed`, `hoisting out`, `afloat` or `hoisting in`. A
  stowed boat is part of the ship and adds nothing to the world.
- **Hoisting out is an evolution**, a timed crew task in `src/crew/` beside tack and wear. Its six
  stages, with the research's times for an average crew: clear away (180 s), hook on (40 s), sway
  up (40 s), sway out (60 s), lower and unhook (45 s), man the boat and make sail (120 s). A smart
  crew takes about two thirds of the time, a poor one twice. Times stretch by 1.3 in force 4, 1.7
  in force 5 and 2.5 in force 6; it is refused in force 7.
- **She must be hove to or nearly stopped:** under a knot of way while hooking on and unhooking.
  With more way, or from force 5, there is a chance (on the world's seeded RNG) that the boat is
  stove against the side: reported, and the boat is lost for the day.
- **Afloat, the boat becomes a vessel** (`addVessel`, C1) on the ship's lee side, and her stage
  goes from `hoisting out` to `afloat`. Hoisting in reverses it: she comes under the lee, masts
  down, hooks on forward first, and is removed from `world.ships` when she is swayed in. Hoisting
  in takes about 4½ minutes once she is alongside and hooked on.
- **The god view draws every vessel.** C1 put every ship in the frame; C4 draws them (the hull
  outline at her scale, her sails, and her name), because this is when a second vessel first
  appears.

### 3. The boat's officer (C5)

A coded commander for the cutter: a midshipman with her crew. No AI.

- **His course** is a list of legs from the Port Admiral's orders, each a bearing and a distance,
  drawn per day from the seed within the reaching band (70° to 140° off the wind). The captain
  is not told it. The god view shows it.
- **He sails it** leg by leg, each a course and a distance (G2: no longer `followRoute`, which
  would tack to fetch a waypoint the wind had put out of reach, back across the bows of the ship
  following him).
- **Before each alteration he makes the signal** (G2): hoist it with the preparative about a
  cable before the turn, wait up to a minute for the frigate's answer, then haul the preparative
  down as he puts the helm over. If no answer comes he turns anyway, and the answer that comes
  late costs grade (decision 7).
- **He watches for the recall** (G3, the same legibility model from his side), answers it, and
  comes alongside the frigate's lee to be hoisted in.

### 4. The master keeps station astern (C5)

(2026-12-06: the station keeping itself is now built by `keeping-station.md`, for any vessel;
C5c wires the cutter in as the vessel kept station on and adds "follow her motions".)

A new task for the master, in `src/crew/`, beside laying her aboard: "keep station two cables
astern of her". He aims at a point astern of the cutter on her track, and controls speed by the
sail plan and by spilling sails, reusing the ladder of spilled sails in `src/crew/alongside.ts`.
When the cutter turns, the point astern runs on to her turning point first, so the frigate turns
where the cutter turned ("in succession"), not when. His run of the whole exercise is par.

"Follow her motions" hands the same work to the officer of the watch, with a reaction delay that
costs grade.

### 5. Ships touching ships (C5)

The hull-against-object contact (`src/contact/contact.ts`) is extended to vessels: our hull
against the cutter's, as the hoy's contact works (`the-hoy.md`, model 2): the lighter hull is
pushed clear along the contact normal, and the blow is graded by the closing speed (gentle to
half a knot, firm to a knot and a half, hard beyond). The frigate is some 800 times the cutter's
mass, so the cutter takes nearly all of the push. The officer of the watch's cry at close quarters (`closeQuarters` in
`src/orders/world.ts`) covers vessels, using the closest approach from `src/core/relative.ts`.
Running down our own boat is the gravest fault of the exercise.

### 6. Signals (G2 to G5)

- **Hoists on every vessel:** the flags, where they fly (a masthead, the peak, a yardarm, or a
  boat's staff), when they went up and when they came down. A small signal book in the period's
  form, from `signals.md` section 7: numeral flags 0 to 9, a substitute, the preparative, the
  answering pendant, a question pendant, an annul flag, the cutter's pendant and the weft; about
  sixteen entries ("alter course in succession, N points to starboard", "course completed",
  "come alongside to be hoisted in", the recall, and the like), marked as the game's own.
- **Seeing and reading,** with the note's figures: a flag is noticed when its height fills 2
  minutes of arc and read at 8; the glass gives a useful gain of 8 on a moving deck. For a boat's
  2 × 3 ft flags that is noticed at about 5 cables by eye and read at about a mile with the glass.
  A flag seen within 20° of edge-on cannot be read; beyond that the reading range falls off with
  the angle. Reading takes 10 to 30 s, plus 10 to 20 s to look it up. Clear weather only, as the
  plan says; haze and smoke come later on the same structure.
- **Two new speakers,** the masthead lookout and the signal midshipman, as model 6 planned. The
  midshipman answers on his own authority, then reports.
- **When her flags cannot be read, the captain is told, and told why** (the user's requirement,
  2026-12-06). The reading model gives a reason with every failure, not only a yes or no:
  `edge-on` (the flag is seen within 20° of end-on), `too-far` (beyond the reading range at this
  angle), and later, on the same structure, `thick-weather` (haze, fog, rain), `smoke` and
  `dark`. The weather has no visibility yet, so only the first two can happen now; the others
  are named so that the day visibility exists, the report already has words for it. The signal
  midshipman speaks through the officers who notice (`src/orders/officers.ts`), so his matters
  follow the same rule for raising a thing again (`REASK`):
  - **A hoist he cannot read** (`signal-unread`). The lookout has reported a flag; the
    midshipman has had his reading time and failed. He says so once for that hoist, with the
    reason: "The cutter's made a signal, sir, but I cannot make it out: her flags blow straight
    toward us" or "...she is too far off for my glass". Where a remedy exists he proposes it as
    a question the captain answers: edge-on, "Shall we haul out to windward of her wake, sir?";
    too far, "Shall we close her, sir?". Yes gives the order (a station a point or two off her
    wake, or closing to the station's distance, through the keeping-station engine). If the
    angle or the range comes right while the hoist still flies, he reads it then and reports it
    as late. No answer goes up for a signal not read, so the cutter repeats it (decision 5).
  - **A hoist he would not be able to read** (`signals-blind`), before any is made. When the
    frigate has lain for a minute where a hoist from the cutter could not be read, he warns the
    captain, with the same reason and the same remedy. Said once for each spell in the blind
    place, and again only by the re-raise rule.
  - Both stop the game under normal auto-pause, as an officer's question does. Neither is a
    fault by itself: the judging marks only how late each signal was answered.
- **Orders,** in the lexicon only: "hoist out the cutter", "away the cutter, lead us", "keep
  station astern of her", "answer it", "repeat", "follow her motions", "recall the cutter",
  "hoist in the cutter". Jev's verbs and the model prompt are left alone, as model 6 decided.
- **The god view:** each vessel's hoist at her mast, the line of sight from our quarterdeck to it,
  and the true signal beside the midshipman's reading.

### 7. The exercise and its judging

As model 6, with the research's numbers: the total time from "hoist out the cutter" to the cutter
stowed; time on station (1.5 to 2.5 cables astern, within the station's width of her wake,
decision 4); turning where she turned; how quickly each signal was answered; the hoisting times;
and running down our own boat as the gravest fault. The station joins the second part of working
up, beside the hoy.

## Work breakdown (test-first, in order)

Each step follows the red/green cycle, ends with a green `./scripts/test.sh` and a push, and
brings its god-view layer, its help topic and its player-guide page.

1. **C3a, light hulls stay stable** (built 2026-12-06; cross-flow drag and yaw damping are
   guarded as well as surge resistance, and the rule is `scaledSeawayCoeff`). The guard against resistance reversing her way in one step,
   and the rule for a class's `seawayCoeff` (scaled from the Apollo's by ρgH²B²/L) written into
   the calibration notes. Tests: the Apollo's trials and golden replays unchanged; a 7 m hull in
   a force 6 sea stays finite.
2. **C3b, a boat's rig worked as a boat's** (built 2026-12-06; times and the storm plan are in
   `decisions.md`). Lug sails as deck jobs; tacking and wearing a
   fore-and-aft boat. Tests on a bare cutter (`test/sailing/support.ts` gains one).
3. **C3c, the cutter class and its calibration** (built 2026-12-06, before C3b; she meets
   every target, and her figures are in `decisions.md`). `src/ship/classes/cutter.ts`, targets from
   `ships-boats.md`, a calibration run, and `test/trials/cutter.test.ts`.
4. **C4a, the boats aboard** (built 2026-12-06: `src/crew/boats.ts`). The inventory, the hoisting evolutions with their stages, times
   and limits, the boat stove. Tests: each stage's time by crew and force; refused in force 7;
   stove with way on (fixed seed).
5. **C4b, the boat afloat** (built 2026-12-06: `src/orders/boats.ts`, the orders and the help;
   she lies on a boat rope until C5b sends her away; the god view draws every vessel and has a
   Boats panel). `addVessel` at the lee side, removal when hoisted in, `status` and
   the god view drawing every vessel.
6. **C5a, ships touching ships** (built 2026-12-06, ahead of approval because it is in the
   approved `working-up.md`): contact between our hull and another ship's, the lighter pushed
   clear, and the officer of the watch's cry for ships, reckoned on both ships' way.
7. **C5b, the boat's officer** (built 2026-12-06: `src/orders/boat-officer.ts`, "away the
   cutter" and "recall the cutter"; the course is on the ship's tack, and how she comes
   alongside is in `decisions.md`). His course in the reaching band, sailed by the pilot code; he
   comes alongside when recalled. (Signals are stubbed until G2: he turns on schedule.)
8. **C5c, the master keeps station astern,** and "follow her motions" for the officer of the
   watch (built 2026-12-06 on keeping station's engine: `test/orders/boat-station.test.ts`, demo
   `test/cli/follow-cutter-demo.test.ts`; the cutter is in the captain's view once away, the
   master heaves to when she lowers her sails, and she lies to on her oars). His run is par
   (measured in G5, with the judging).
9. **G2, hoists and the signal book** (built 2026-12-06: `src/orders/signals.ts`,
   `test/orders/signals.test.ts`, `test/orders/boat-signals.test.ts`). Every vessel's flags; the
   cutter's officer makes his signals; the frigate's recall is a hoist the boat must see and
   answer. The ship can answer (`answerSignal`), but nobody aboard does until G3 and G4, so the
   cutter stands on her minute at every turn. As built, see `decisions.md`.
10. **G3, the lookout and the midshipman** (built 2026-12-06: `src/orders/midshipman.ts`,
    `legible` in `signals.ts`, `test/orders/midshipman.test.ts`, demo
    `test/cli/signals-demo.test.ts`, help topic `signals`, `docs/player/signals.md`). Noticing,
    reading with the reason for each failure, the answer, the late reading, and the midshipman's
    matters for the captain: a hoist he cannot read, lying where he would not be able to read
    one, and (added) our recall unanswered because she cannot read it. The god view's line of
    sight came with it. As built, see `decisions.md`.
11. **G4, the orders** (built 2026-12-06: "answer it" and "repeat" as deck orders in
    `src/cli/deck.ts`, `answerOrder` and `askRepeat` in `signals.ts`, the cutter's repeat in
    `boat-officer.ts`; the other orders of the list were built with their steps). Lexicon only:
    Jev and Claude are not changed.
12. **G5, the station on the board** (built 2026-12-06: the exercise kind `lead` in
    `src/exercise/exercise.ts`, `src/orders/boat-seen.ts`, the trial `boat` and the part 2
    station, par by `leadingOrders` in `par.ts`, the letters, the god view's wake and station
    band, help topic `follow`, `docs/player/boat-ahead.md`, the demo
    `test/cli/boat-ahead-demo.test.ts`). Judged from the order to hoist her out until she is
    stowed, with every second out of station added. The figures chosen are in `decisions.md`.
    **The plan is built.**

## The user's decisions (2026-12-06)

The plan was approved with every recommended answer. The numbers in brackets are the items of
`docs/review/morning-2026-12-06.md`.

1. **The plan is approved**, and building begins at C3 (12).
2. **Booms, not davits,** for hoisting out (5).
3. **Standing lugs, not dipping lugs** (6).
4. **Every leg is laid on a reach, and some hard-to-read signals are part of the exercise** (4).
   The user added: someone aboard tells the captain when the flags cannot be read and why,
   whether she lies astern end-on to them, or for fog or any other cause (model 6).
5. **No "at the dip":** the period's answer, hoisted once the signal is read (7).
6. **The recall is the cutter's pendant over a weft** (8).
7. **The boat waits up to a minute for the answer** before turning (9).
8. **The 1799 numeral flags** as the signals note gives them (10).
9. **The golden-hash check is committed** as `scripts/golden.ts`, run by
   `./scripts/test.sh golden` (14). C3a and every later step that must not alter the Apollo
   proves it with that check.

## Out of scope

Boats under oars, towing boats astern, sounding with the lead, more than one boat afloat at
once, signals in haze, rain, smoke or darkness (the structure allows them later), the frigate's
signals beyond the recall, the other boats of the establishment, and a cutter running before the
wind goose-winged (built since, T51).
