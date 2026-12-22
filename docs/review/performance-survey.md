# Performance survey: why dev-1 runs out of memory, and how to test and regenerate with far less

Measured on dev-1 on 2026-12-21 (11.9 GB of memory, 12 cores, 16 GB of swap), in the `perf-survey` worktree. This is
phase 1: measurements, prototypes and a ranked recommendation. Nothing in the game changed. The scripts that made the
measurements are landed with this note. Phase 2, the building, waits for the user's choices.

It follows `docs/review/test-throughput.md` (2026-12-17), which measured the suite and brought in the staging
pipeline. Read that first for the suite's history.

## The headline

1. **Nothing has been killed for lack of memory.** The kernel has not killed one process for memory since the VM
   booted on 22 November. The "stops" are Claude Code's own guard. It stops the background commands of a session that
   has been idle for 30 minutes or more, when the machine reports critical memory pressure. So the victims are long
   jobs that a session waits on: a landing in the old pipeline, a two-hour fight measure, a wait loop. Twenty were
   stopped in ten days, all in three sessions.
2. **The pressure itself comes from several heavy jobs at once, as the coordinator thought.** At the one stop the
   memory log covers, four different trees were running tests at the same moment: 26 test workers (5.7 GB), 10 vitest
   main processes (1.4 GB), Chromium (0.75 GB), a type check (0.5 GB) and 11 Claude Code sessions (2.6 GB). That is
   11.4 GB on an 11.9 GB machine. Only the full suite is queued. Everything else starts when a session likes.
3. **The same crowding triples the suite's time.** A staging suite takes 333 to 390 s on a quiet machine. Under load
   the same suite took up to 1,629 s, and the summed time of its tests went from about 2,400 s to 8,800 s. The
   machine has 12 cores, the suite takes 7 workers, and each other session's area run takes 7 more.
4. **The fight measure runs its games one after another on one core.** A game takes about 14 s. A measure of 200
   games is 47 minutes on a quiet machine and two hours on a loaded one, with eleven cores idle or busy elsewhere.
   Played eight at a time it is about seven minutes.
5. **A sail table costs less than the notes say, and most of the cost is the ladders.** The Apollo took 522 s on 3
   workers (1.1 GB at its peak), the cutter 29 s. The ladders are 121,520 short steered trials for a frigate. A
   quicker way of settling a trial helps the table of plans a great deal (11 times on the cutter) and the ladders
   not at all: the ladders' answers depend on how the trial was sailed, so any quicker trial changes them.
6. **Faults were found on the way** (the last section): the profiler's `first-command-real` case runs away to
   2.2 GB; the deck's browser test fails one test on `main`; the cutter's committed table is out of date in 91
   ladders outside light airs; and a whole regeneration of the Apollo changes all 550 of its ladders in forces 1
   and 2.

The recommendation, in one line: put one gate in front of every heavy job (memory and cores), play fight measures
many games at a time, and size the sail-table workers from free memory. That removes the cause of the stops and takes
the long jobs under the 30 minutes at which the guard looks at them. No server farm and no engine server are needed
for it.

## What stops the jobs

- **The message.** A stopped job leaves this note in its session: "Claude Code stopped it because the system was
  critically low on memory while the session was idle ... Do not start it again on your own". It names a switch:
  starting Claude Code with `CLAUDE_CODE_DISABLE_BG_SHELL_PRESSURE_REAP=1` in its environment turns the guard off.
- **What the documentation says** (code.claude.com, the environment variables page and the interactive mode page;
  release notes for v2.1.193, which brought it in). The guard acts when the session has been idle for at least 30
  minutes, with no turn and no subagent running, and "the operating system reports critical memory pressure". It
  stops that session's running background tasks. The documents give no threshold and name no other setting.
- **What the transcripts say.** `reaps.py` (kept in this session's scratchpad, not landed: it reads private
  transcripts) lists every stop in the last 14 days from the three sessions that had any. There were 20:
  - 8 at once on 2026-12-12: one landing and seven wait loops, in one session;
  - 2026-12-14: the sail tables on 8 workers, and a landing;
  - 2026-12-17 and 18: five landings, under the old pipeline, where a landing waited for the suite;
  - 2026-12-21: two fight measures, one run of deck, smoke and orders tests in turn, and two wait loops.
- **It stops small things too.** Nine of the twenty were `sleep` loops waiting for something else. The guard does not
  pick the large process. It stops every background command of the idle session.
- **What "critically low" was, once.** The memory log of 2026-12-17 covers one stop, at 01:09 on the 18th. Available
  memory fell from 4 GB to 1.1 GB over three minutes (9% of the machine), with 13 GB of swap free and a load of 33 on
  18 cores. So the guard does not count swap as room.
- **Two other killers exist and have not fired.** The kernel's out-of-memory killer has no entry in the journal since
  boot. `systemd-oomd` is running; it kills a whole group of processes when memory pressure on the user's session
  stays over 50% for 20 s. It has no kill on record either. If it ever fired it would take a whole tmux pane with it,
  session and all, so it is worth knowing that it is there.

What follows from this:

- A job that ends inside 30 minutes is never stopped, however short the memory.
- A job that a session does not own is never stopped. coord's staging runner is one such: it runs detached.
- Since 2026-12-18 `coord land` returns at once, so landings are no longer victims. What is left is measures and
  table runs that take over half an hour, and wait loops.
- The switch is the user's to set, at the terminal, for any session. I would set it only on a session that must hold
  a long wait, and only once the gate below exists, because the guard is at present the only thing that relieves a
  machine that is truly short.

## Where the memory goes

Each figure is the peak of the whole process tree, measured with `scripts/suite-mem.py`, one job at a time, with at
least 3 GB available and no suite on staging.

- **The type check alone** (`./scripts/test.sh typecheck`):
  - cold (a fresh checkout): 21 s, 1,267 MB;
  - warm (nothing changed since the last): 6 s, 735 MB.
  - The incremental check saves time, not much memory: `tsc` loads the whole program either way.
- **One check step** (`./scripts/test.sh check <file>`):
  - a small test file: 7 s, 828 MB, of which the type check is 822;
  - a REPL game (`test/cli/demo.test.ts`): 12 s, 1,224 MB: the type check 750, vitest's main process 323, one
    worker 253.
- **The smoke set** (42 files and the type check, 4 workers): 83 s, 2,266 MB.
  - The tests alone, without the type check, peak at the same 2,267 MB, about 30 s later than the type check's peak.
  - The largest worker is 365 MB. vitest's main process is 324 MB.
  - The set holds tests that start their own vitest and `tsx` processes, so up to 11 workers and 4 main processes
    were alive at once, not 4 and 1.
- **The full suite** (from coord's staging logs; I did not run one, so as not to hold the lock):
  - 750 files. On a quiet machine 333 to 390 s, with 2,280 to 2,650 s of summed test time.
  - Under load, the last twenty suites ran from 404 s to 1,629 s, with up to 8,843 s of summed test time.
  - Memory, logged in passing today with `scripts/memsample.sh`: 3,352 MB at its peak on 7 workers, the largest
    worker 484 MB. That suite took 735 s, because one of my own browser tests and another session's area run
    overlapped it: nothing told either of us that a suite had started.
- **A sail table** (`SAIL_TABLE_JOBS=3 npx tsx src/trials/sail-table.ts <class>`):
  - the cutter: 29 s, 654 MB (workers of 140 MB);
  - the Apollo: 522 s, 1,115 MB (workers that grow to 298 MB each).
  - The work is small in memory. A worker's live data is a ship and a list of results. The 298 MB is V8's spare heap.
- **A fight measure** (`./scripts/test.sh escorts ruse straight --seeds 1-2 --damage real --escorts coordinated`):
  four games in 56 s, 608 MB, one process of 443 MB. It uses one core.
- **The browser tests:**
  - `./scripts/test.sh viz` (the god view): 48 s, 2,425 MB. Chromium is up to 6 processes, the largest 506 MB. The
    test's own worker grows to 840 MB. The run starts 7 workers for its one file, as any run does that names no
    count.
  - `./scripts/test.sh deck` (the captain's view, drawn in software): 496 s, 2,112 MB. Chromium is up to 7
    processes, the largest 326 MB; the test's worker reaches 489 MB. One of its 49 tests fails on `main` (the last
    section).
- **The sessions themselves.** A Claude Code process is 230 to 460 MB. Four are open now (1.4 GB); eleven were open
  on the 18th (2.6 GB). The tmux server holds another 590 MB.

So the heavy things a session starts without any queue are: a type check (0.75 to 1.3 GB), an area run on the
default 7 workers (about 3 GB), a smoke set (2.3 GB), a browser test, a fight measure (0.45 GB a process) and a
table run (0.3 GB a worker). Two sessions that each run an area folder and a type check are 8 GB.

## Where the time goes

- **The world step, still.** The profile of a ladder (`./scripts/test.sh profile ladder`):
  - `stepShip`'s own body: 36%;
  - the search for the best brace (`driveSearch`, made every step for every kind of sail): 16%;
  - the strain on each spar (`sectionStress`): 10%, which a ladder's trial never reads;
  - the apparent wind, worked out once for each sail: 7%.
  - T16's note names the same next steps. I would expect 1.3 to 1.6 times from them, not more.
- **A sail-table trial** costs 7 to 13 microseconds a step. The cost is the number of steps:
  - the Apollo's table of plans is 3,300 cells and 10.3 million steps, of which 8.6 million are the 600 cells of
    forces 1 and 2, sailed for two hours each since T136;
  - her ladders are 121,520 states of the sails. A state's trial ran 393 simulated seconds on average in a sample
    (34% ended at the least allowed, 240 s; 6% ran to the most, 900 s). That is about 95 million steps.
  - `npx tsx scripts/sail-table-cost.ts` prints these counts for every class.
- **The table of plans is measured in the main process, one cell at a time.** Only the ladders are shared among the
  workers. For the Apollo that is about 130 s of the 522 s, by the timing of single cells, and no number of workers
  shortens it.
- **A fight** is 14 s a game for the first command in real damage with the escorts together.

## The prototypes

Two scripts, landed with this note. Neither writes a table.

- `npx tsx scripts/sail-table-proto.ts cells <class> [--truth]` measures every cell four ways.
- `npx tsx scripts/sail-table-proto.ts ladders <class>` measures a sample of ladder states two ways, and reads
  the states' data for what could be pruned.
- `npx tsx scripts/sail-table-diff.ts <a.ts> <b.ts>` compares two tables of one class, cell by cell.

### The table of plans: warm start, and fast-forward

A cell's trial holds the ship's head on a point of sail and steps her until her speed has settled. Her speed ahead
settles slowly, because water resistance is small at low speed. That is why light airs need two hours.

- **Warm start** (idea a): begin each cell from the settled ship of the point of sail beside it, and sail in true
  time until her speed stops changing.
- **Fast-forward** (a cheap form of idea b, the direct solve): begin as the table does. After each step, multiply the
  step's change of speed, ahead and sideways, by a factor. Raise the factor while the change keeps its sign, and halve
  it when the sign turns. The speed at which the change is nothing is the same speed; she reaches it in fewer steps.
  Then read her speed and strain in true time. A cell that is not still after 600 steps is measured by the table's
  own trial instead, and both costs are counted.

The cutter's whole table, 1,650 cells, against the table's own trial:

- **As now:** 5.13 million steps, 22 s.
- **Fast-forward:** 0.42 million steps, 2.0 s: 12 times fewer steps, 11 times quicker.
  - In forces 1 and 2 (300 cells) every cell came still, in about 210 steps against 14,400. 299 cells agree with the
    table to 0.005 kn. One differs by 0.09 kn (both lugs, force 2, the wind at 169 degrees).
  - In force 3 and above (1,350 cells) 207 cells would not come still and fell back to the table's own trial. Of the
    rest, 30 differ by more than 0.005 kn, 5 by more than 0.05 kn and 2 by more than 0.25 kn. The worst is 0.98 kn
    (reefed main lug, force 11, the wind at 163 degrees), and there a four-hour trial agrees with the table, not with
    the fast-forward.
  - No cell changes between "she can carry this plan" and "she cannot".
- **Warm start:** worse on both counts. Sailed in true time it saves less (20 times in light airs against 35), and
  it differs from the table in more cells (12 of 300 in light airs, against 1), by up to 0.39 kn.

Why some cells differ: with the wind nearly aft a lugger's sails can stand goose-winged or not, and she has two
settled speeds. Which one she reaches depends on how she came there. A warm start brings the neighbour's sails with
it, so it crosses to the other speed more often. This is the edge the user's interpolation idea was aimed at, and it
is real: the answers near the run are a matter of history, not of the point alone.

What I take from it:

- Fast-forward is worth having for forces 1 and 2, where 84% of the table of plans' steps are and where it agrees
  in 299 cells of 300. For the Apollo that turns about 115 s of two-hour trials into 2 or 3 s.
- It is not worth having above force 2. The table's trial is only 600 steps there, the saving is small, and the
  bistable cells are there.
- Warm start (a) loses to it and I would drop it.
- A full direct solve (b proper: drive equals drag and the side forces balance, solved as equations) would find the
  same points as fast-forward. It would not be quicker by enough to matter, since a settled cell already costs about
  210 steps, and it would need the engine's forces as a pure function, which `stepShip` is not.
- Interpolation (c) is not needed for the table of plans once its cells cost 210 steps each.

### The ladders: fast-forward does not serve

A ladder state's trial is different. A helmsman steers her in a seaway, the sea knocks her head about, and the trial
ends when two minutes' mean speeds agree to 0.03 kn. Its answer is a mean over noise.

A sample of the Apollo's ladders (3,672 states, forces 4 and 6, three plans), as now against fast-forward:

- Fast-forward used 271 simulated seconds a state against 393: 1.3 times quicker, no more.
- The two agree on which states are usable for 93% of states. Among the states usable by both, the speeds differ by
  0.08 kn on average and by up to 1.75 kn.
- **None of the 16 ladders came out identical, and only 5 spilled the same sails in the same order.**

The cutter's sample says the same more mildly (55 of 60 ladders spill the same sails; 2 are identical).

So a ladder is sensitive to how its trials are sailed. The Apollo's own table shows it: a whole regeneration today
changes all 550 of her ladders in forces 1 and 2, 344 of them in which sails are spilled, only because T136 changed
the speed those trials start from. Any quicker trial gives different ladders. They would be no worse, but they
would not be the same ladders, and every one would have to be accepted by the tests of the keeper and the hoy.

What the states' data says about pruning (idea d):

- **69% of a frigate's states are thrown away** (off her course, more than ten degrees of helm, or under a knot). For
  the cutter it is 35%.
- **Spilling more does sometimes speed her.** Of 3,949 pairs of states that differ by one more group of sails
  spilled, the one with more spilled was faster in 6 (0.2%), by up to 0.97 kn. Luffing an after sail takes weather
  helm off her, and the rudder's drag with it. So "luffing more never speeds her" is nearly true and not a rule.
- **"Under a knot, so every state that spills all that and more is too"** would have skipped 6% of the states, and
  none of those it skipped was usable. It is safe in the sample and saves little.
- A ladder has 5 steps on average, picked from up to 144 states. A search that measured only the states near the
  last step would need far fewer. But the ladder's last step is chosen by proving that no usable state is slower,
  which needs every state. Only the 18% of ladders that end under 1.3 kn can stop early.

What I take from it: the ladders' cost is the number of states times a trial that is already short. No trick I
tried cuts it without changing the ladders. The honest gains are the plain ones: more workers when memory allows,
smaller workers, and a quicker step. A different way of building a ladder (fewer states by design) is a design
question for `the-con.md`, not a speed-up.

### What a sail table would cost with the plain gains

For the Apollo, measured 522 s on 3 workers. These are estimates from the parts measured, not a run:

- the table of plans shared among the workers, with fast-forward in forces 1 and 2: about 130 s becomes about 10 s;
- workers sized from free memory with their heaps capped (a worker needs well under 150 MB): 8 workers in about
  1.2 GB instead of 3 in 1.1 GB: the ladders' 390 s becomes about 150 s;
- together: about 2 minutes 40 seconds for a frigate, and about 8 minutes for all seven classes, against about 30
  now.

## The options, weighed

Each has: the win I expect, the chance it comes off, the cost to build, and the risk to the game's correctness.

### 1. One gate for every heavy job

A machine-wide count of memory and cores. Every heavy command asks it for what it needs and waits its turn: a type
check, an area run, the smoke set, a browser test, a fight measure, a table run, a golden check. The full suite's
lock becomes one more holder of the same count. The simplest form is a small script that `scripts/test.sh` and the
table and measure scripts call, which takes numbered lock files under `/tmp` with `flock`. The fuller form is a
`coord run` command.

- **Win:** the machine stops running short, so the guard stops firing; and the staging suite gets its cores, so it
  takes 6 minutes and not 27. This is the largest single gain in landing throughput on offer.
- **Chance:** high. It is the mechanism the suite lock already proves, widened.
- **Cost:** a day in this repository for the script form. Two to four days in coord for `coord run`, which is
  outside this repository and needs the user's word.
- **Risk to the game:** none. It decides when a job starts, not what it does.
- **What it costs the sessions:** a check step may wait. So the gate must let small jobs through beside large ones
  (a check step is 0.8 GB and 7 s), and hold back only what does not fit.

### 2. Fight measures played many games at a time

`scripts/escorts.ts` and `src/cli/match.ts` play their seeds in a loop. Each game is its own seed and shares nothing.
Share the games among processes, as the sail table does with its ladders, the number taken from free memory.

- **Win:** 6 to 8 times on a quiet machine: a 200-game measure in about 7 minutes instead of 47, and under the
  guard's 30 minutes with room to spare.
- **Chance:** high.
- **Cost:** half a day, with a test that the games' lines are the same as when played in turn.
- **Risk to the game:** none.
- **Memory:** 450 MB a process as it stands, so 8 processes are 3.6 GB. Capping each heap should halve that.

### 3. Sail tables: the table of plans in the workers, fast-forward in light airs, workers from free memory

As set out above.

- **Win:** about 3 times for a frigate (522 s to about 160 s), and all classes inside 10 minutes.
- **Chance:** high for the sharing and the workers. Good for the fast-forward: it is prototyped on the cutter only.
- **Cost:** a day, plus a regeneration of every class and the tests that read the tables.
- **Risk to the game:** small and visible. About one light-airs cell in 300 moves, by up to 0.1 kn, where she has
  two settled speeds. The sharing and the workers change nothing.

### 4. A quicker step (T16, second round)

`stepShip`'s own body, the brace search reused while the apparent wind has not moved, the spar strain skipped where
nobody reads it.

- **Win:** 1.3 to 1.6 times on everything that steps the world: the suite, the fights, the tables.
- **Chance:** fair. T16 took the easy half.
- **Cost:** two or three days, each change checked against the golden hashes.
- **Risk to the game:** none if the hashes hold, and they are the test.

### 5. Smaller test workers

Cap each worker's old heap at 384 MB and its young space at 16 MB, where it is 1 GB now.

- **Measured on the smoke list:** the largest worker fell from 365 MB to 271 MB, the whole tree from 2,267 MB to
  1,929 MB (15% less), the time rose from 87 s to 93 s (inside the noise of a shared machine).
- **Win:** about 0.6 GB on the suite's 7 workers, if each shrinks as the smoke set's did.
- **Chance:** high. The largest heap any file reached on 2026-12-17 was 239 MB.
- **Cost:** one line, and one suite to prove it.
- **Risk:** a test that truly needs more would fail with an out-of-memory error, which is plain to read.

### 6. vitest's threads pool in place of forks

vitest can run its workers as threads of one process (`--pool=threads`) where it runs them as separate processes now.

- **Measured on the smoke list, 4 workers, back to back:** threads 91 s and 2,005 MB (one process of 1,467 MB);
  forks 113 s and 2,300 MB in that pair, and 87 s and 2,267 MB an hour earlier. So the time is the same within the
  noise of a shared machine, and threads hold about 12% less.
- **Win:** about 0.3 GB on 4 workers; perhaps 0.5 GB on the suite's 7.
- **Chance:** fair. All 42 files passed on threads.
- **Cost:** one line to try, and a suite or two to trust.
- **Risk:** a worker that dies takes the whole run with it, where now it takes one file. The heap cap is set another
  way for threads. Tests that change the process's directory or environment would meet each other, though the
  architecture test already forbids the second.
- **Verdict:** option 5 gives the same saving with none of this. Take option 5 first, and try threads on top of it
  only if memory is still short.

### 7. An engine server

One or two long-lived processes on the machine that hold the engine loaded and run the sessions' tests for them.

- **The trouble is that there is no one engine.** Each session's worktree holds different source. A server cannot
  keep one loaded engine for all of them. It would load each worktree's code for each request, which is what a
  vitest run already does. Within one run, the workers already keep the engine loaded from file to file
  (`isolate: false`).
- What a server could save is start-up: vitest's start, transform and collection (3 to 12 s a run) and the type
  check's 6 s. To save those it must stay loaded for each worktree, about 0.3 to 1 GB each. That spends the memory
  this survey is trying to find.
- What the user wanted from it (many agents coding, their tests waiting for a turn, the number tuned by free memory
  and cores) is option 1. The queue is the useful half of the idea; the server is not needed for it.
- **Verdict:** not recommended. Build the gate. If the gate becomes `coord run`, it is the "server" in the sense that
  matters: one place that decides what runs now.

### 8. Fewer Claude Code sessions

- A session is 230 to 460 MB. Closing seven of eleven freed about 1.2 GB.
- That is worth doing and it is free. But at the logged stop the tests were 8.7 GB and the sessions 2.6 GB. The
  sessions are not what runs the machine out; what each of them starts is. With the gate, the number of sessions
  matters less.

### 9. A cloud server farm, or GPUs

- **GPUs do not fit.** The simulation is a small, branching, sequential step on a few dozen numbers. There is no
  large array to hand to a GPU. The work that is parallel (seeds, table cells, test files) is parallel across
  processes, which cores serve.
- **A farm is not needed.** With the gate and options 2 and 3, the heavy work of a day fits this machine: a suite
  in 6 minutes, a measure in 7, all tables in 10.
- **The one thing money would buy is memory**, and the host has none to give. A rented machine of 32 GB and 16 cores
  for the staging suite and the measures would cost about a dollar an hour while it runs. It would also bring a copy
  of the repository to keep in step and a second place for things to go wrong. I would not, until the gate has been
  tried and found wanting.

### 10. The guard's switch

Start the coordinating session, or any session that must hold a long wait, with
`CLAUDE_CODE_DISABLE_BG_SHELL_PRESSURE_REAP=1`.

- **Win:** that session's waits and measures are no longer stopped.
- **Risk:** with the guard off everywhere and no gate, a crowded machine goes into swap and crawls, and
  `systemd-oomd` may then kill a whole tmux pane. So: after the gate, and only where needed.
- It is the user's to set. No session may set it for itself.

## The recommendation, ranked

1. **The gate (option 1), script form first.** It removes the cause. Everything else is a speed-up.
2. **Fight measures in parallel (option 2).** Half a day for the largest cut in any one job.
3. **Smaller workers (option 5).** One line.
4. **Sail tables (option 3).** A day, and it needs the user's word because one cell in 300 moves in light airs.
5. **A quicker step (option 4),** when a session is free for it. It pays everywhere, slowly.
6. **The guard's switch (option 10)** for the coordinator's session, after the gate.
7. Not now: the engine server, the farm, GPUs. Not recommended: warm start, fast-forward for the ladders.

## Decided (the user's interview, 2026-12-21)

Each answer was the recommended one. The coordinator keeps them as tickets in `docs/design/tickets.md`.

- **The gate:** script first. A small script in this repository that `scripts/test.sh` and the measure and table
  scripts call, with lock files under `/tmp`. It moves into coord later if it proves itself.
- **Sail tables:** yes to fast-forward for the light-airs cells of forces 1 and 2, with the table of plans shared
  among the workers and the workers sized from free memory. The ladders' trials stay as they are.
- **The guard's switch:** after the gate. Then only the coordinator's session, and any session holding a long wait,
  is started with it.
- **Ticketed now:** fight measures in parallel; test workers' heaps capped at 384 MB; the faults below (T172); and a
  second round on the world step.

## Built (T173, from 2026-12-21)

Each part's entry in `docs/design/handoff.md` has what was built, where it lives and what was measured.

- **Part 1, the gate** (on `main`, 2026-12-21): `scripts/gate.sh`. The staging suite with two loops of check steps
  beside it took 751 s before and 634 s after; nothing waited, so the gate costs the suite nothing in that case.
  Detail: `test-throughput.md`, "The gate".
- **Part 2, smaller workers** (2026-12-21): 384 MB of old space and 16 MB semi-spaces. The smoke set peaked at
  1,939 MB where it had peaked at 2,266 MB. A worker is reckoned at 300 MB where it was 450.
- **Part 3, quicker sail tables** (2026-12-21): the cutter's whole table in 4 s where it took 29 s, the Apollo's in
  210 s where it took 522 s. Every light cell within 0.1 kn of the exact trial; nine cells of 900 move more than
  0.005 kn, and they are named in the handoff entry. The tables on `main` were not regenerated: recalibrate does
  that once, with the first bump of the engine's version.
- **Part 4, the fight measures in parallel** (2026-12-21): 200 games in 496 s on seven workers where they took
  2,182 s in turn, 2,064 MB at the peak where one process took 669 MB; the lines printed are the same. Forty coded
  matches in 19 s where they took 58 s. Seven games at once each run 40% slower than one alone, so seven workers
  give about five times, and more than seven give nothing.
- **Part 5, a quicker ship's step** (2026-12-21): three changes, each the same to the last bit (the golden check,
  the bench's hashes and the cutter's table unchanged). The bench's step costs 8 to 14% less, a sail table's
  ladder 27% less (679 to 499 ms). Whole fights move 1 to 2%: a ship's own step is now under a tenth of their time,
  and the rest is spread thinly over the orders layer.
- **Found in part 4, not acted on: the heap cap costs time.** A heap limit under 2,048 MB makes the game about 12%
  slower in this Node, and the collector's pauses do not account for it. The smoke set takes 69 s at part 2's cap
  and 60 s with the limit at 2,048 MB, for 9% more memory at the peak (2.2 GB where it was 2.0 GB). The figures are
  in the handoff entry for part 4. The choice between the memory and the time is the user's.
- **Part 6, the heap limit raised** (2026-12-21, the user's choice): a worker's heap limit is 2,048 MB, in the tests
  and in the tools' workers, and a worker asks the gate for 350 MB. The smoke set with its type check took 69 s at
  the cap and 64 s at the new limit, 1,986 MB and 2,142 MB at the peak. Part 2's cap is gone; its other finding,
  that a worker's live heap is 60 to 150 MB, stands.

## Faults found on the way

- **`./scripts/test.sh profile first-command-real` runs away.** With or without the profiler it ends after 70 s with
  "JavaScript heap out of memory" at 2.2 GB. Its copy of the demo script no longer reaches its end, and the game
  plays on. `./scripts/test.sh profile` with no case named runs it too.
  - **Mended the same day (T172 item 1), and the cause is not a leak in the game.** The first command's day ends at
    360 game minutes and its clock stops. The script's waits were bounded by the game's clock, so from then on its
    loop never ended: 5.1 million `wait 1` lines in 46 s, each kept in the session's command history, as every line
    typed is. The world itself did not grow: its heap was 48 MB after two hours of play. The case now plays the
    fight measure's own script (`playGame` in `scripts/escorts.ts`), which ends with the game: 12 s, under 600 MB.
- **The cutter's committed table is out of date.** Regenerated from `main`, 200 of its cells differ (the light airs
  of T136, which is known and open) and so do 93 of its ladders, 91 of them in forces 4 to 11, 18 in which sails are
  spilled. Its cells there are unchanged, so something in the engine or the helmsman has changed a cutter's steered
  trials since her table was made. The fingerprint that marks a table stale covers the class's figures and not the
  engine's code, and the test samples two of her ladders.
- **`./scripts/test.sh deck` fails one test on `main`** (at 9352a01, twice, the second time on a quiet machine):
  "shows the wind dial by the binnacle ...", `expected 'master' to be 'captain'`. The browser tests are not part of
  the suite, so staging does not see it.
  - **Mended the same day (T172 item 2): the fault was in the test, not the page.** The test before it orders "make
    for number one", which leaves the master steering for the buoy, and by T165's own rule the mark is then his. The
    test now expects the master's mark there, then orders a compass course and expects the captain's.
- **`./scripts/test.sh viz` and `deck` start 7 workers for one test file,** as does any run that names no count. They
  could ask for one.
- **A whole regeneration of the Apollo changes her 550 ladders of forces 1 and 2.** T136 measured her light cells
  again and kept her ladders. A ladder's trials start from three quarters of the cell's speed, so a whole
  regeneration now makes different ladders there. The next session to regenerate a frigate will see this and should
  expect it.

## How to measure again

- `python3 scripts/suite-mem.py -- <command>`: one command's time and peak memory, by kind of process.
- `scripts/memsample.sh <log> 5` in the background, and `python3 scripts/memreport.py <log>`: the whole machine over
  time, by worktree.
- `npx tsx scripts/sail-table-cost.ts`: the cells, states and simulated hours of each class's table.
- `npx tsx scripts/sail-table-proto.ts cells cutter --truth` and `... ladders apollo`: the prototypes.
- `npx tsx scripts/sail-table-diff.ts <a.ts> <b.ts>`: two tables compared.
- `./scripts/test.sh profile ladder` and `./scripts/test.sh bench`: the step's cost.
- coord's staging logs (`.git/coord/staging/logs/*-suite.log` in the main checkout): every suite's time.
