# Working Up: One Training Board, Saved Progress, the Hulk and the Boat Ahead

Status: **approved** (2026-12-04). The user settled the board, the pass rule, the ending and the
signals in conversation, then reshaped the second new task into the ship's own boat sent ahead.
W1 (results and grades), W2 (the board), W3 (saves) and W4 (the day's end) are built. The hulk
was replaced at the user's proposal by a hoy under sail (`the-hoy.md`, built), which became the
first exercise of a **second part** of working up (2026-12-05): each day's board holds the first
part with an exercise still wanting (`src/exercise/parts.ts`). Gunnery will join the second part.
C1 (many ships in one world) is built (2026-12-05). This plan reorganises sea trials (`milestone-1.5-sea-trials.md`): Part A's
trials become stations on one board, Part B becomes the hulk, and Part C becomes the boat ahead.
Part D (gunnery) joins the board later, as planned in `gunnery.md` (proposed 2026-12-06).

"Working up" is the period's term for training a newly commissioned ship's company before she
joins the fleet. The level is called that in the game and the code.

## Why

Today each sea trial is its own scenario. `npm start narrows` builds a small world for one
trial, and nothing is remembered between runs. When she crosses the finish line the officer
says "Finished, sir!" and the world keeps sailing. There is no result, no "did not finish", and
no verdict. The master's remarks that the Part A plan described were never built.

The user wants the training to be one bigger level:

- All the tasks sit on one board, and the player chooses which to attempt and in what order.
- A task once accomplished is remembered, so a later session does not ask for it again. That
  needs saved progress, and a way to show which tasks are done and which remain.
- Two new tasks. The first is to lay her alongside a derelict hulk and grapple it for boarding.
  The second is to hoist out the ship's cutter, send her ahead, follow in her wake obeying her
  flag signals, then recall her and hoist her in. The signals bring a new system: a masthead
  lookout who sees a hoist, and a signal midshipman who reads it from the book.
- The level ends with a judgement from the Port Admiral, and in the end from the Admiralty, on
  what went well and what still wants work.

## What the user settled (2026-12-04)

- **One sea, with stations.** A single world off Plymouth. The buoy courses, the hulk and the
  ground for the boat exercise are laid out miles apart, all placed relative to the day's wind.
  The player sails from one station to the next. A task starts when she crosses its start line,
  or when the captain orders it begun.
- **Pass rule: inside the time allowed, then graded.** A task is accomplished if she finishes
  inside the time allowed with no mark missed. It is also graded in the period's words
  (satisfactory, creditable, highly creditable) from her time against par and the penalties.
  The best grade and the best time are saved, and a passed task can be sailed again to improve
  them.
- **The captain ends the day, and a letter follows.** The first lieutenant notices when every
  task is done and says so. That is a new, strategic kind of noticing: it tells the player he
  may now end the day and stand in for port.
- **Signals: the captain orders the response, or gives a standing order.** The midshipman reads
  the signal. The captain either orders the response himself, or says "follow her motions" and
  leaves it to the officer of the watch. The standing order reacts more slowly, and that costs
  grade.
- **The boat to follow is the frigate's own cutter**, hoisted out, sent ahead and hoisted in
  again, rather than a separate hired vessel.

## Demo script (the acceptance test)

1. `npm start working-up` with a fresh save. The Port Admiral's orders list the exercises:
   five buoy trials at first, then the hulk and the boat ahead as they are built. She lies under
   topsails by the rendezvous.
2. `board` lists them, each with its bearing and distance and none ticked.
3. She sails to the windward and leeward station, crosses the start line (the trial begins on
   its own), sails it, and finishes inside the time allowed. The master remarks on her time
   against his own. The grade is creditable.
4. She sails out and back, but touches No. 1 and finishes outside the time allowed. Not
   accomplished.
5. "That will do for today." The Port Admiral's letter commends the windward and leeward,
   notes the out and back, and names every exercise still wanting.
6. A second run of the game loads the save. The board shows windward and leeward done. She
   completes the rest. The first lieutenant says that is every exercise the Port Admiral set,
   and proposes to stand in for the anchorage. The captain agrees.
7. On arrival the Port Admiral's letter reports her ready, and the Admiralty's letter directs
   her to join the Channel Fleet off Ushant. The save is marked training complete.

## Components

New and changed modules, with their layer rank. A module may import only from its own rank or
lower ones, and `test/architecture.test.ts` enforces this.

- **`exercise/result.ts` (rank 4, new):** `TaskResult` and grades, and the master's remarks.
- **`exercise/board.ts` (rank 4, new):** the stations, laid out from the day's wind; which task
  is active; the day's results.
- **`exercise/progress.ts` (rank 4, new):** the saved progress as plain data, folding a day's
  results in, and migrating old saves.
- **`exercise/letters.ts` (rank 4, new):** the Port Admiral's and the Admiralty's letters,
  generated from the results and the progress, as `exercise/orders.ts` generates the orders.
- **`orders/lieutenant.ts`, `orders/officers.ts`, `orders/objectives.ts` (rank 4):** the first
  lieutenant's notice that every task is done, his suggestion of the next station, and the
  board's tasks as `admiralty` objectives.
- **`cli/saves.ts` (rank 7, new):** reading and writing the save file, behind an interface.
- **`cli/scenarios.ts`, `cli/session.ts`, `cli/main.ts`, `cli/args.ts`, `cli/record.ts`:** the
  `working-up` scenario, the `board` and `letters` commands, the save options, and the progress
  in the command log's header.
- **The hulk:** velocity on sea objects and a `hulk` kind (`objects/`), collisions between two
  bodies with mass (`contact/`), grapnels and lines (`crew/`), and the master's laying alongside
  (`crew/pilot.ts`).
- **The boat ahead:** `world.ships[]`, boats as vessels, hoisting out and in (`crew/`), the
  boat's officer, and signals (a new `signals/` folder at rank 2, beside `contact`, for hoists,
  the signal book and legibility; the speakers live in `orders/`).
- **`inspect`, `present`, `tools/viz`:** the board, the letters, flags and boats in the frame
  and the god view.

## The models

### 1. The working-up ground (the board)

- **Layout.** A rendezvous (a mark boat where each day starts and ends) plus one station per
  task. Each station is the existing trial layout, turned to the day's wind about its own origin
  and shifted by an offset given in the wind frame (`BOARD_STATIONS` in `exercise/board.ts`), so
  the weather mark is always to windward whatever the day's wind. As built, the stations lie
  across and down the wind from the rendezvous, so the passage out to each is a reach or a run
  (stations laid to windward cost two hours of beating to reach, in the first layout tried); bring
  to, which begins with a beat of its own, lies a little to windward. A test checks that no
  station's buoys come within four cables of another station's course, for eight winds.
  The rendezvous replaced "an anchorage off Cawsand Bay": the board lies in open water, with no
  coastline modelled, and turns with the wind, so it cannot be tied to the shore.
- **Ids are namespaced.** Each trial today uses the ids `1`, `boat` and `pin`. On one board they
  become `narrows/1` and so on, with names like "the narrows' No. 1". When the captain names a
  mark, the active task's marks are tried first, so "round No. 1" still means the obvious buoy.
- **The tidal variant stays off the board.** The current is uniform over the whole sea, so one
  station cannot have a stream while the others have none. `out-and-back-tide` remains a
  practice scenario. Days with a stream over the whole board can come later.
- **Starting and stopping a task.**
  - A task begins when she crosses its start line the right way with no task active. This
    matches the rule that the clock starts at the start line. Every task has one: bring to was
    given a start line seven cables to leeward of the mark boat after UAT (2026-12-05), and the
    hulk and the boat ahead will have one too.
  - Any task can also be armed with the session command `begin the narrows`. Plain speech ("we'll
    try the narrows") can join the lexicon later; for now `begin`, `abandon` and `board` are
    session commands, which the command log records, so replays reproduce them.
  - "Abandon the trial" ends the active task as not accomplished. Abandoning never removes
    anything already saved.
- **Par for each station** is worked out when the board loads. For each station the world is
  cloned, the ship is placed at that station's start, and the master sails it with the existing
  `computePar`. Par therefore never depends on where the player happens to be.
- **Touching another station's buoy on passage** is reported by the officer of the watch. It
  carries no time penalty, because no trial is running, but it goes into the day's letter.
- **The day's wind.** Each new day draws its wind from the seed plus the day number. Days
  therefore differ, and `--seed` still pins a day exactly. Par is worked out in that day's wind,
  so a grade, which compares her time with par, is fair from one day to another. Best times are
  saved with the wind they were sailed in.

### 2. Task results and grades

- **`TaskResult`** holds: accomplished or not; the reason when not (a mark missed, outside the
  time allowed, abandoned, the day ended); elapsed time, penalties and total; par and the time
  allowed; the splits; and the grade.
- **Grades** (proposed thresholds, tuned against the master's own runs once W1 is built):
  - highly creditable: at or inside par, with no touches;
  - creditable: within 15% of par;
  - satisfactory: inside the time allowed;
  - not accomplished: anything else.
- **The master's remarks on finishing**: "Round in 52 minutes, 3 inside my own time, sir. One
  touch at No. 2, fifteen minutes added." Par may be named after the finish, though the orders
  still leave it out.
- **A mark missed.** Crossing the finish with a mark still to round stays a warning
  (`FinishEarly`), so she can go back and round it. It becomes "did not finish" only if she then
  abandons the task or the day ends.

### 3. Saved progress

- **`Progress`** (plain data in `exercise/progress.ts`) holds:
  - a version number;
  - the captain's and the ship's names;
  - for each task: its status, best grade, best time with that day's wind, the number of
    attempts, and the day last sailed;
  - the letters received;
  - the day count;
  - whether the training is complete.
- `progressAfter(start, day, wind, results)` (planned as `mergeDay`) folds a day's results into
  the progress the day began with. It is always worked out afresh from the day's start and every
  result so far, so saving after each result gives the same file as saving once at the end. The
  ship's name is kept; the captain's name is the save's name. Upgrading an old save to a new
  version is `migrateProgress`, with a test for each format change. This brings the roadmap's
  saves thread forward, for progress only.
- **When it is saved (as built).** After every result: accomplished, given up or out of time.
  Quitting therefore never loses an exercise. A game in which nothing was saved does not count
  as a day, so the next game sails the same day again.
- **Storage.** `cli/saves.ts` reads and writes `saves/<name>.json` in the repo, gitignored like
  `journal/`, behind a small `ProgressStore` interface so tests use an in-memory store. `~/dev`
  is shared between the host and the VM, so both see the same save. New options: `--save <name>`
  (default `captain`) and `--no-save`.
- **Determinism.** The save is read once, when the session starts. It decides which tasks show
  as done, and the world never reads the file again. The command log's header records the
  progress the game started from, so `--replay` reproduces the game exactly. A replay never
  writes to the save. Only the `working-up` scenario reads or writes a save; the single trials
  stay practice runs.
- **Showing what is done and what remains.**
  - `board` in the REPL lists every task with a tick, its best grade and best time, and its
    bearing and distance from the ship.
  - The Port Admiral's orders mark the tasks already performed to his satisfaction.
  - The god view gains a board layer (each station's area labelled, done or remaining) and a
    Board panel.
- **Whole-world saves stay out of scope.** Each session starts a new day at the anchorage, and
  only progress carries over. Saving a world part-way through a task is milestone 5's work.

### 4. Ending the day, the first lieutenant's notice, and the letters

Built (W4, 2026-12-05). The anchorage became the rendezvous boat, where the day starts (model 1).

- **Ending the day.**
  - "Make for the rendezvous" (also "stand in for the anchorage", "return to the rendezvous"):
    the master sails her back, and arriving within a cable of the rendezvous boat under that
    order ends the day. The rendezvous can be named out of sight, because its place is in the
    orders. Passing close by it without the order ends nothing.
  - "That will do for today" (or "end the day"): the first lieutenant confirms, the passage back
    is skipped, and the day ends at once.
  - A task still running when the day ends is not accomplished.
  - A day with nothing attempted writes no letter and does not count (the user, 2026-12-05).
- **After the letters** the game asks whether to stand out again tomorrow or see her secured
  (the user, 2026-12-05). "Tomorrow" lays the board again in the next day's wind, in the same
  game; "save and quit" ends it. Until then only reports and the letters answer. Once working up
  is complete there are no further orders yet, and "tomorrow" is a day's practice.
- **The first lieutenant's strategic notice.** A new finding with the nature `objective`,
  spoken by the first lieutenant.
  - When today's results complete the list (and working up was not already complete): "That is
    every exercise the Port Admiral set us, sir. Shall we stand in for the rendezvous, sir?" His
    proposal is the order to make for the rendezvous. It follows the usual rule for raising a matter again (`REASK`) and the
    usual replies (yes, no, noted, silence).
  - When a task finishes and others remain, he names the nearest, leaving out the one just
    sailed: "The narrows station lies a mile and a half SW of us, sir, if we mean to try it
    next." Both are rules, not judgement calls, so they stay out of the calibration corpus.
  - The board's tasks become `admiralty` objectives in `objectives()` (the source exists but is
    unused today), so the god view's objectives list shows them.
- **The Port Admiral's letter**, at the end of each day. It covers:
  - each task attempted, with its grade and a remark on her time against the time allowed, the
    touches, and any spars carried away;
  - the tasks still wanting ("you will exercise your ship's company at laying a ship alongside
    before I can report her ready for sea");
  - incidents on passage.
  It is shown when the day ends, kept in the save, re-read with `letters`, and shown in the god
  view's Orders panel.
- **The Admiralty's letter.** When every required task has passed, a letter from the Secretary
  of the Admiralty directs her to join the Channel Fleet off Ushant. The save is marked training
  complete. That letter is the door into milestone 2.
- The letters are coded and work offline. The game master (milestone 4) can rewrite their prose
  later from the same facts.

### 5. The hulk: lay her alongside and grapple

This replaces Part B's "lay her alongside without touching". Boarding needs the two hulls to
touch gently. Only a hard blow is a fault.

- **A drifting hulk.** Sea objects gain a velocity, and a `hulk` kind gains mass and windage. A
  dismasted hulk lies roughly beam-on to the wind and drifts at a few per cent of the wind
  speed, plus the current. The figures come from modern search-and-rescue leeway tables for
  disabled vessels and from period accounts, written up in a research note with sources.
- **Collisions between two bodies with mass.** An impulse exchange with little bounce:
  momentum is conserved and the ship's own motion changes. The impact speed and energy are
  recorded. Above about 1.5 knots a blow counts as hard and is reported as damage done.
- **Grapnels.**
  - The captain orders "grapple her". The grapnels can be thrown only when she lies alongside:
    side to side, within about 8 m, headings within about 30°, and less than about a knot of
    relative speed.
  - Each throw takes time and succeeds by a roll on the seeded random stream.
  - Once fast, the lines act as a spring and a damper holding the two hulls together. If she
    gathers way they part ("the grapnel lines have parted, sir"), so she must be hove to first.
  - "Boarders away" sends a party across, which reports and returns. There is no fighting.
  - "Cast off" frees her.
- **The master's task, "lay her alongside the hulk, larboard side to",** uses the period's
  method from the research (probably: heave to to windward of her and drop down onto her). It is
  tuned until it is clean, and his time becomes par.
- **Judging.** Accomplished when she is grappled and held fast for two minutes and the
  boarders have reported. The time runs from the start order. A hard contact costs grade.
- The rule "no firing at derelicts" stands.

### 6. The boat ahead: hoist out the cutter, follow her signals, hoist her in

**Why this fits the period.**

- A frigate carried five or six boats: a launch, a barge, a pinnace, two cutters and a jolly
  boat. Most were stowed on the booms amidships. By about 1800 a boat or two hung in davits at
  the quarters or the stern.
- Sending a boat ahead to sound and lead a ship through unfamiliar water was ordinary practice.
  The boat signalled depths and dangers back to the ship.
- Boats in combat: before an action, boats on the booms were a splinter hazard. They were often
  hoisted out and towed astern, and sometimes cast adrift. They were not used in the fighting
  between ships itself. In and around action they served for cutting-out raids, for laying out
  an anchor to warp the ship, and for towing her in a calm.

**Which boat.**

- The ship's cutter: a clinker-built boat of about 18 to 25 feet with two lug sails, the best
  sailer among a frigate's boats. The launch is heavy and was mostly rowed. The barge and the
  pinnace were fast under oars but ordinary under sail.
- A cutter under sail in force 4 makes perhaps 5 or 6 knots, to be confirmed by the research.
  The frigate can stay behind her under topsails alone, or with a topsail backed. Choosing her
  sail to hold that pace is part of the exercise.
- If the research shows a cutter too slow to lead in the trial's wind, this station gets a
  lighter wind. The boat stays the same.
- **Naming.** In the period "cutter" meant both this boat and a small class of vessel. In the
  game it is always "the cutter", "our cutter" or "the boat", and never a separate vessel.

**The exercise: one task in three parts.** Its time runs from "hoist out the cutter" to the
cutter stowed again.

1. **Hoist her out.** She must be hove to, or nearly stopped. The boat is lifted off the booms
   with the yard and stay tackles, swung out over the side and lowered. This is a timed
   evolution: clear away, hook on, sway out, lower, man the boat. Its length depends on the
   crew's training and the sea state. Doing it with way on, or in too much sea, risks the boat
   being stove or swamped, and that is reported.
2. **Send her ahead.** A midshipman or a master's mate commands the boat, with her crew. The
   Port Admiral's orders give the boat's officer a course of several legs that the captain is
   not told. The captain orders "away the cutter, lead us". The frigate follows about two cables
   astern, in the boat's wake. The boat signals each alteration with her small boat flags: a
   warning first, then the moment to act. The masthead lookout and the signal midshipman read
   each signal, and the captain orders the response. Or the standing order "follow her motions"
   lets the officer of the watch respond, after a reaction delay that costs grade.
3. **Recall and hoist her in.** At the end of her course the boat signals that the course is
   done, or the captain recalls her early. The recall is the frigate's first signal sent: the
   cutter's number with the recall flag, which the boat's officer must see. The frigate heaves
   to, the boat comes alongside under her lee, hooks on and is hoisted in. The task is
   accomplished when the boat is stowed on the booms.

**Judging:**

- the total time;
- the time on station (1.5 to 2.5 cables astern, within half a cable of the boat's wake);
- turning where the boat turned ("in succession"), rather than at the same moment as her;
- how quickly each signal was answered and acted on;
- the times for hoisting out and hoisting in;
- running down or fouling our own boat is the gravest fault in the task. The officer of the
  watch's cry covers it, as it covers every collision.

**What has to be built for it.**

- `world.ship` becomes `world.ships[]` (roadmap step 2.1, needed for milestone 2 anyway). This
  is done alone, and the existing suite must pass unchanged against a list of one ship.
- **Boats as vessels.**
  - The ship carries an inventory of boats, from the Apollo class's establishment. A stowed
    boat is part of the ship.
  - A boat in the water becomes a vessel in `world.ships[]`, of a small lug-rigged class,
    calibrated with the trials harness against period boat figures.
  - Hoisting out and hoisting in are evolutions with stages and times: coded crew tasks in
    `crew/`, beside tack and wear.
  - This lifecycle (stowed, afloat, stowed) is reused later for cutting-out raids, towing in a
    calm, landing parties, and boats towed astern when clearing for action.
- **The boat's coded officer.** He sails the scripted course with the same pilot code as the
  master, works his flags, watches for the ship's recall, and comes alongside to be hoisted in.
- Shared helpers for range, bearing, aspect, closing rate and closest approach.
- Collisions between two vessels, with the impulse model from the hulk.
- **The master's task "take station two cables astern of the cutter".** He controls speed
  behind a slow leader by choosing the sail plan and backing a topsail. His run of the whole
  exercise is par.

**Signals (a new system).**

- **Research note** `docs/references/signals.md`, covering:
  - Howe's signal book (1790 and 1799) and Popham's telegraphic code (1800 and 1803);
  - how ships and their boats signalled each other: boat flags, wefts (a flag hoisted knotted)
    and recall signals;
  - hoisting boats out and in: the tackles, the times taken and the sea states allowed;
  - cutters' sizes and their speed under sail;
  - the numeral flags, the answering pennant, and the preparative and the executive;
  - who read signals: the signal midshipman with his glass, and the yeoman of signals;
  - the ranges at which flags could be read.
  Historical systems are fair game. The game's small signal book follows the period's form with
  its own entries.
- **Flags in the world.** Every vessel, boats included, carries her current hoists: the flags,
  where they fly (masthead, peak, yardarm, or a boat's staff), when they went up and when they
  came down. The boat's course schedules her hoists. Signals go both ways: the frigate's recall
  is a hoist the boat's officer has to see.
- **Seeing and reading them.** Two new speakers join `OfficerRole` and `ROLE_NAMES`.
  - The **masthead lookout** has a high height of eye and sees that a hoist is flying ("Deck
    there! The cutter's showing a flag!"). A boat's flags are small, so they can be read only at
    much shorter range than a ship's. That gives the legibility model something to do even in
    clear weather.
  - The **signal midshipman** on the quarterdeck reads the flags through his glass and looks them
    up. Whether he can read them depends on the range, the flag's size, and the angle of the flag
    to his line of sight: a flag streaming straight toward or away from him is seen edge-on and
    cannot be read. Reading takes some seconds. He answers with the answering pennant on his own
    authority, then reports: "Cutter's signal, sir: number fourteen, alter course in succession
    two points to starboard."
  - His reading is a structure (the flags seen, how sure he is, and possibly a wrong flag), so
    that fog, rain, haze, gunsmoke and darkness can be added later without a redesign. In this
    milestone the weather is clear, and readings are right but can be late.
- **Orders:** "hoist out the cutter", "away the cutter, lead us", "alter course in succession as
  signalled", "answer it", "repeat" (asking for the signal again), "follow her motions", "recall
  the cutter" and "hoist in the cutter". These go into the lexicon only. Jev's verbs and the
  model prompt are left alone, because changing them forces a paid re-record of every recorded
  answer.
- **God view:** each vessel's hoist drawn at her mast, the line of sight from our quarterdeck to
  it, and the true signal shown beside the midshipman's reading.

### 7. Gunnery joins the board later

Superseded by `gunnery.md` (proposed 2026-12-06): a third part of working up, the great guns at
a mark (Broke's cask), then a sham fight with blank powder against a lesser British frigate, with
umpires ruling damage. Part D adds those stations to the required set. A save that already received the Admiralty's letter keeps its "training complete"
mark when new required tasks are added. The new tasks simply show as available.

## Work breakdown (test-first, in order)

Each step follows the red/green cycle and ends with a green `./scripts/test.sh` and a push.
Every step brings its god-view layer, its REPL commands, its help topic and its player-guide page
(`src/cli/help.ts`, `docs/player/`, then `npx tsx src/cli/help.ts --write`), and the test counts
in `CLAUDE.md` are kept current.

1. **W0, this plan.** This document, and updates to the sea trials plan, the roadmap and the
   decision log.
2. **W1, results (built).** `TaskResult`, grades, did not finish and abandoned, and the master's
   remarks on finishing. Tests: each reason a task fails, the grade boundaries, the remarks.
3. **W2, the board (built).** Stations from the wind frame, namespaced ids, `world.board`, the
   `working-up` scenario, starting by crossing a line or by order, abandoning, par for each
   station, touches on passage, `board`, and the god view's board layer and panel. Tests:
   - each station's par run completes on the board;
   - no station's buoys lie within two cables of another station's course;
   - crossing a start line starts the right task;
   - with several "No. 1"s in sight, the active task's mark is chosen.
4. **W3, saves (built).** Progress, the save file and its interface, the options, the replay header,
   and the migration test. Tests: merging days (the best grade kept, attempts counted); a reload
   marks the right tasks done; a replay reproduces every frame hash and writes nothing.
5. **W4, the day's end (built).** The rendezvous orders, the first lieutenant's notice and his
   suggestion of the next station, both letters, `letters`, and the `admiralty` objectives. The
   acceptance test `test/cli/working-up.test.ts` plays the demo script above.
6. **B1 to B5, the hulk** (superseded: the hoy under sail took its place, `the-hoy.md`, built). B1 is done (`docs/references/hulk-drift-and-boarding.md`); B2 to B5
   are planned in detail in `the-hulk.md`, which holds where it differs from model 5.
   - B1: the research note on drift, laying alongside and grappling;
   - B2: moving objects and drift;
   - B3: collisions between two bodies with mass;
   - B4: grapnels, lines and boarders;
   - B5: the master's laying alongside and par, the orders, the station on the board, and a demo
     test.
7. **C1 to C5, the boat.**
   - C1 (built 2026-12-05): `world.ships[]`, alone, gated on the unchanged suite. Ours is
     `ours(world)`, the first; each other ship has her own crew, orders and chance (decision log);
   - C2: the research note on boats and signals (also G1);
   - C3: the ship's boats, the lug-rigged cutter class and its calibration;
   - C4: hoisting out and in as timed evolutions, and the boat afloat as a vessel;
   - C5: the boat's officer, the relative geometry helpers, collisions between vessels, and the
     master's station keeping astern with "follow her motions".
8. **G2 to G5, signals.**
   - G2: hoists on every vessel, the signal book, the boat's flags;
   - G3: the lookout and the midshipman, legibility and the answering pennant, the frigate's
     recall and the boat's officer seeing it;
   - G4: the orders;
   - G5 (built 2026-12-06): the boat station on the board, judged from hoisting out to hoisting
     in, the god view's flags and boats, and a demo test (`test/cli/boat-ahead-demo.test.ts`).
9. **Part D, gunnery,** as planned in `gunnery.md` (D0 to D12), added to the board as part 3.

## Decisions (taken as recommended unless the user says otherwise)

1. **The tasks required for the Admiralty's letter:** every board task (windward and leeward,
   out and back, triangle, narrows, bring to, the hulk, the boat ahead, and later gunnery). The
   tidal trial stays off the board.
2. **Grade thresholds:** as in model 2, tuned after W1 against the master's runs.
3. **Save location:** `saves/` in the repo, gitignored. The alternative was
   `~/.local/share/at-your-peril/`.
4. **The wind changes each day.** The alternative was a fixed north-east force 4 until weather is
   designed.
5. **The grapnels:** the first lieutenant speaks for the boarding party for now. A boatswain
   becomes a speaker of his own when the crew RPG arrives.
6. **The single-trial scenarios** (`npm start narrows` and the others) stay as practice runs that
   write no progress, and they remain the test fixtures. A dev-only `--station <task>` option
   starts the board at a station's start line, for UAT.
7. **The boat that leads** is the ship's cutter, if the research confirms her speed. If she is
   too slow, the station gets a lighter wind.
8. **Roadmap, milestone 2:** clearing for action puts the boats in tow astern or casts them
   adrift, reusing the boat lifecycle from this level.

## Out of scope

Saving a world part-way through a task, fighting aboard the hulk, boats under oars, sounding
with the lead and shoal water, weather that hides or confuses signals (on the roadmap), and the
frigate making signals beyond the recall.
