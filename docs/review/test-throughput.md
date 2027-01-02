# Test throughput: where the memory and the time go, and what would land work faster

Measured on dev-1 on the evening of 2026-12-17. dev-1 has 11.9 GB of memory and, until 09:00 on
2026-12-18, 18 cores. Two things are written here. The first is what was measured and changed. The
second is what needs the user, because it changes `coord`, which lives outside this repository.

## Summary for the user (the night of 2026-12-17 to 18)

**Where the memory went.** A test worker holds 45 to 85 MB of live data after a collection, and its process
peaks at 350 to 450 MB. Nothing leaks. The 2 GB workers were two demo tests letting V8's heap grow to its
default limit, 2.2 GB on this machine, before it collected. Each worker's heap is now capped at 1 GB. The real
waste was elsewhere. Over the 48 hours before, 77% of suite time went to suite runs that landed nothing, because
main moved while they ran and coord ran them again.

**What changed, before and after:**

- **The check step** (`./scripts/test.sh check <file>`): 28 s and 1.2 GB before, 7 to 8 s and 0.7 GB after.
  The type check is incremental (kept in `.tsbuildinfo/`), and check starts no more workers than files named.
- **The full suite:**
  - Before: 470 to 570 s on 4 workers, peaking at 2.2 to 2.8 GB.
  - Now it takes its workers from the memory free when it starts: 10 on dev-1. Measured alone: 298 s, peak
    4.3 GB, never less than 3.3 GB left free. On a busy machine its own landing took 416 s.
  - Every full suite and landing runs under `flock /tmp/ayp-suite.lock`. Two suites never share the memory,
    and a landing is not overtaken while its suite runs.
- **Fights:**
  - The first lieutenant's reckoning works no guns. It now moves other ships by what our watch knows, as
    first-lieutenant.md always ruled, and he reckons again on our own orders only.
  - The sham fight's profile case went from 17.4 s to 6.5 s, and the REPL fight test from 16 s to 10 s.
  - Coded matches are fought with the officers off: the match sweeps went from 244 s to 34 s.
- **The coast:**
  - The tide's height is worked out once for each moment, not once for each square of a search.
  - A boat that finds no way round the rocks looks again every 15 s, not every half second.
  - The raid's slow half hour from mission 2's agent UAT went from over six minutes to 10 s. raid-demo, the
    longest test file, went from 125 s to 67 s run alone.
- **Tests that played the same game several times play it once:**
  - the anchorage's stranger, prize signals and the captain's frame;
  - par for each trial and seed;
  - the master's runs, now without par;
  - the speakers' check, now without the frames' hash;
  - test-sh.test.ts, 76 s to 7 s.
- **Golden** was unchanged by all of it but the reckoning by the watch, which moved the sham fight's frames and
  no printed line.
- **The same fault elsewhere:** checked and not found.
  - The master's way among the shoals and the pilot's routes are laid once for each order. With no water, the
    order is refused.
  - A boat's sea route is chosen once, when she hoists her distress signal.
  - The chase's intercept is a closed form.
  - The first lieutenant's search for an alteration is kept for the danger it was made for, even when it
    finds none.
  - A boat held aground stopped looking each step in NB21.

**Waiting on you:**

- **The merge train in coord**: superseded on 2026-12-18 by the staging pipeline, which the user approved
  instead ("For the user: changes to coord", below).
- **The sweep tier** (same section): seed sweeps run once per train or nightly, not in every landing's suite.
- **A coarser step for the reckoning** (1 s instead of 0.5 s): it would halve the first lieutenant's cost
  everywhere, with slightly different tracks. Not done.

## What holds the memory

- **A test worker holds little live data.** After a full garbage collection, a vitest worker holds
  about 60 to 150 MB of live heap. It is 330 to 500 MB resident. The rest is spare heap that V8 has
  not handed back, compiled code, and vitest itself.
- **A worker can grow to 2.2 GB, because V8 lets it.** V8 sets each process's heap ceiling from the
  machine's memory, and on dev-1 that ceiling is 2,240 MB. A worker that reached 2 GB was either a
  runaway test (the demo `until` loop, fixed on 2026-12-17) or slack heap: V8 grows the heap rather
  than collect hard while it has room to grow. A cap (`--max-old-space-size`) bounds both.
- **The type check is the largest single process.** One `tsc --noEmit` of the game is 1.1 GB and
  15 to 23 s. A suite runs it once. Before this change, every `./scripts/test.sh check` step also ran
  it in full (28 s and 1.2 GB for a one-file check), and so did a test inside the suite
  (`test/scripts/test-sh.test.ts`).
- **The rest of the machine is busy too.** About 3 GB is held by eleven Claude Code processes, plus
  0.5 GB by a tmux server, with 3.4 GB already in swap. A suite at 2.2 to 2.8 GB fits beside them.
  What ran the machine out of memory was a suite, plus a second suite in coord's other slot, plus
  several sessions' check steps and a golden run at the same moment.

## What holds the time

- **The suite is CPU-bound and has grown.** It now has 583 files. Their test time adds up to about
  2,100 s on 4 workers, against CLAUDE.md's old "about half a minute" (which held for 160 files on
  2026-12-06). On 4 workers, vitest took 468 to 567 s a suite on the evening of 2026-12-17.
- **More workers help less than their number.** At 7 workers each test runs about 45% slower than at
  4 (3,048 s of test time against about 2,100). Each worker uses a little over one core, and the
  rest of the machine (Claude Code, other sessions' checks) keeps 3 to 5 cores busy. So 7 workers
  took the suite from about 545 s to 452 s, not to 312 s. Workers past 7 would gain less still.
- **The first lieutenant's reckoning is most of a fight's cost.** It copies the world and sails it
  six minutes ahead, every time an order is given and at least every three minutes. In a coded sham
  fight (`codedMatch`) that was 79% of the CPU. With the officers off, the same fight takes 2 s
  instead of 17 to 45 s, and comes out identical. Every game played with the officers on pays
  this, the player's included.
- **The 25 slowest files** are 45% of the test time: the raid demo, the captain's character, the
  coded match sweeps, the first lieutenant, the play harness, the anchorage's stranger, the speakers,
  the lay lines and start line sweeps, the career's level, the landing. A file-by-file plan for them
  is below.

## What changed (landed 2026-12-17)

- **The type check is incremental.** `scripts/test.sh` keeps tsc's record in `.tsbuildinfo/` in
  each checkout (gitignored). A `check` step on one file went from 28 s and 1.2 GB to 7 to 8 s and
  0.7 GB. `test.sh` calls vitest and tsc directly, not through npx, which held a second node process
  of about 90 MB for each call.
- **`check` starts no more workers than files named** (at most 4). Vitest starts every worker it may
  use at once, about 60 MB each even when idle.
- **Workers come from the machine.** `vitest.config.ts` uses half the cores, no more than the memory
  allows at 500 MB a worker in a third of it: 7 on dev-1 now, 4 on an 8-core machine. Each worker's
  heap is capped at 1 GB, so a runaway test fails at about a gigabyte, not at V8's 2.2 GB.
- **No whole runs inside the suite.** `test/scripts/test-sh.test.ts` ran a whole type check and two
  runs of the command parser's tests inside every suite: 76 s and about 1.5 GB at its peak. It now
  uses a stand-in compiler and a one-line test (7 s).
- **Matches are fought with the officers off** (`codedMatch`, `MatchSetup.officers`). The match
  sweeps went from 244 s to 34 s of test time.
- **The first command's two full-day tests are one** (11 s less).
- **Measured, one suite under the flock:**
  - Before: 468 to 567 s of vitest, peak 2.2 to 2.8 GB.
  - After the worker change: 452 s, peak 3.2 GB.
  - After the match change: see the landing's record in `decisions.md`.
- **Tools to measure with:**
  - `scripts/memsample.sh` logs the memory of every node, vitest, tsc and Chromium process, with
    its worktree, every 5 s. `python3 scripts/memreport.py <log>` reports the peaks.
  - `python3 scripts/suite-mem.py -- <command>` gives one command's wall time and peak memory.
  - `./scripts/test.sh heap` gives each test file's heap and time, and whether live heap climbs
    from file to file. With no pattern it is a full suite: run it under the flock.

## The gate (T173 part 1, 2026-12-21)

The survey of 2026-12-21 (`performance-survey.md`) found that no single job is too large for the machine. What fills
it is several sessions each starting a heavy job at the same moment, none of them knowing of the others. The gate
is the remedy the user chose there: one count, for the whole machine, that every heavy job asks before it starts.

**What it is.** `scripts/gate.sh` is a shell script that runs a command once there is room for it. The machine's
budget is cut into slots. A memory slot is 128 MB and a core slot is one core, and each slot is an empty file under
`/tmp/ayp-gate/slots`. A job takes as many slots as it needs by locking those files with `flock`, a kernel lock on
an open file. The script then becomes the command (the shell's `exec`), so the command holds the locks, and so does
every process it starts. The kernel releases a lock when the last process holding it ends, however it ends. Three
things follow. A job that is killed gives its slots back with no cleaning up, so the count cannot drift. A signal
sent to the gate reaches the job itself, because they are one process. And if a job's main process is killed while
its workers live on, their share stays counted until they are gone; `scripts/gate.sh status` names such processes.
The budget is the machine's memory less 3 GB (8,864 MB on dev-1) and every core (12).

**Who asks, and for what.** The figures are the peaks measured in the survey, rounded up.

- The type check alone: 1,024 MB and one core.
- A `check` step: 1,024 MB for the type check and vitest's own process, and 350 MB and a core for each worker, one
  worker for each file named up to four. One file is 1,324 MB and two cores.
- The smoke set: 1,024 MB, and two to four workers at 350 MB (2,424 MB with four).
- The whole suite: 1,024 MB, and four to seven workers at 350 MB (3,474 MB with seven). coord's suite on staging
  is this run, so it holds its share of the budget like any other job.
- An area's tests (`./scripts/test.sh test/orders`): 384 MB, and one to seven workers at 350 MB.
- (A worker was asked at 350 to 400 MB until part 2 capped its heap the same day; see "Smaller workers" below.)
- A browser test (`deck`, `viz`): 2,304 MB and three cores. It now runs its one file on one worker, where it used
  to start seven.
- A tool of one process (`golden`, `bench`, `profile`, `keeper`, `ways`, `stages`, `balance`): 640 MB and one core.
- The fight measure (`escorts`) and the coded matches (`src/cli/match.ts`), since part 4: 400 MB, and one worker for
  each game up to eleven, at 350 MB and a core each, as background work (below). `./scripts/test.sh escorts` asks
  nothing itself: the tool asks, because only it knows how many games it has. With `--jobs 1`, and for the paid
  matches, which are played in turn: 640 MB and one core.
- The sail table script: 400 MB, and one to eleven workers at 350 MB and a core each (`SAIL_TABLE_JOBS` sets a
  lower most). It asks as background work (below), so on dev-1 it is given seven workers at most.

A job that names a range of workers is given as many as fit at the moment it starts, and waits only when its fewest
do not fit. The number reaches the command in `AYP_GATE_WORKERS`; `scripts/test.sh` passes it to vitest as
`--maxWorkers`. The tools written in TypeScript ask through `src/core/gate.ts`: `throughGate()` runs the same
command again under the gate and ends with its exit status, so they are gated however they are started.

**The rules.**

- A job that fits starts at once, beside whatever is running. A check step does not wait behind a sail table.
- A job that does not fit waits, trying again every two seconds, and prints one line: what it waits for and who
  holds the gate. When it starts it prints how long it waited.
- A large job (1,536 MB or more) does not overtake a large job that has waited longer. Small jobs pass both.
  Without this rule a suite could wait for ever behind a stream of large jobs that each happened to fit.
- Part of the budget is kept for small jobs. A large job never takes the last 1,536 MB of memory. A small job may
  take four cores more than the machine has, and takes what is kept before anything a large job could use. Memory is
  counted strictly and cores loosely for a reason: too many jobs for the memory stops them, and too many for the
  cores only slows them, and a small job is short. So a check step starts beside a suite and a sail table that
  have each taken all they may.
- Background work leaves room for the suite. A job that says it is background (`--background`: the sail tables,
  the fight measure, the coded matches) takes only as many workers as leave room for a suite on its fewest workers (2,624 MB and five cores). Every
  landing waits on the staging suite; nothing waits on a table. Its fewest workers it takes regardless.
- The count is not the whole truth, because the Claude Code sessions themselves and anything run outside the gate
  are not in it. So a job also waits while starting it would leave the machine with under 1 GB available
  (`MemAvailable` in `/proc/meminfo`). If nothing else holds the gate there is nothing to wait for, and it starts.
- A job that asks for more than the whole budget is given the whole budget, and so runs alone.
- A command started by a job that holds the gate passes straight through (`AYP_GATE_HELD`). The tests that run
  `scripts/test.sh` from inside the suite are the case.
- `AYP_GATE=off` switches it off for one command. It is there for the tests of the scripts and for a machine with
  no `flock`. It is not a way past a wait.

`scripts/gate.sh status` prints the totals held and one line for each holder, with the worktree it runs in.

**What it does not do.** It does not measure what a job uses: a job that asked for too little still takes what it
takes. It does not stop a job that is running. It does not change a job's workers once the job has started: a table
that started beside a suite keeps its one worker after the suite ends. It knows nothing of coord, and coord was not changed. It does not
count a command run outside it (`npx vitest` typed directly, a dev server, a browser); the 1 GB rule is the only
guard against those.

**Measured: the staging suite with two other jobs running check steps beside it.** The ticket asked for this
before and after. Two loops ran `./scripts/test.sh check` on one file each (`test/cli/demo.test.ts` and
`test/orders/officers.test.ts`), again and again, from the moment coord's suite started on staging until it ended.
Alone, the suite takes 333 to 390 s and such a check step 7 to 12 s.

- Before (2026-12-21, 12:55, no gate anywhere; load average 21 on 12 cores, another session also working): the suite
  took 751 s. The loops made 24 and 29 check steps at 32 s and 26 s each. The least memory available was 2,558 MB.
- After (the same day, 14:03, the suite that tested the gate's own landing; load average 15): the suite took 634 s,
  on the seven workers the gate granted it. The loops made 24 and 30 check steps at 27 s and 21 s each. The least
  memory available was 3,220 MB, though the machine began with 2.7 GB less available than in the run before.
  `scripts/gate.sh status` showed the three jobs holding 6,656 of 8,864 MB and 12 of 12 cores.
- What it shows, and what it does not. Nothing waited at the gate: a suite and two check steps fit the budget
  together, so the gate held nobody back, and the suite was no slower for it. The 117 s between the two runs is
  not the gate's doing; it is within what the other sessions' work varies from one hour to the next. Both runs
  took about twice the time of a suite alone, and that cost is the twelve cores shared among twelve busy processes,
  which the gate allows. The gate earns its keep in the case this measure does not reach: a fourth and fifth heavy
  job (a sail table, a browser test, a second session's smoke set) that would have started regardless and now
  waits, or starts on fewer workers.

## Smaller workers (T173 part 2, 2026-12-21)

A test worker is a node process that vitest starts to run test files. Its memory is mostly V8's heap, in two parts:
the old space, where objects that survive live, and the young space, where new objects are made and most die. V8
collects garbage lazily: while the heap may still grow it prefers growing to collecting. So the limit a process is
given decides how much dead data it keeps resident, as well as how much live data it may hold.

- **The cap is now 384 MB of old space and 16 MB semi-spaces for the young** (`--max-old-space-size=384
  --max-semi-space-size=16`, in `vitest.config.ts`). It was 1 GB of old space with the young space left to V8.
  A worker's live heap is 60 to 150 MB and the most any heap grew to in a whole run was 239 MB (below), so the cap
  leaves room for every test there is.
- **Measured, the same files before and after.** Eight heavy files on seven workers (the first command's demos and
  strategies, working up, a match, the sail tables' test, the profile's, thick weather): the whole tree peaked at
  2,616 MB before and 1,972 MB after; the largest worker 359 MB before and 251 MB after; 43 s and 31 s. The smoke
  set on four workers with the type check: 2,266 MB before and 1,939 MB after; the largest worker 365 MB and 275 MB;
  83 s and 73 s. The times are not a gain to count on: the machine was busier during the runs before.
- **What a worker is reckoned at: 300 MB, where it was 450.** That is the figure the gate is asked for each worker
  (`gate_needs` in `scripts/test.sh`), and the figure `vitest.config.ts` uses when vitest is run directly. A suite
  on seven workers now asks the gate for 3,124 MB where it asked 3,824.
- **If a test file runs out of heap** (the worker ends with "JavaScript heap out of memory"), the ticket's rule is
  to raise the cap for the whole pool, in `vitest.config.ts`, and name the file in the comment there. A cap for one
  file would need a pool of its own.
- `test/scripts/worker-heap.test.ts` reads the limit of the worker it runs in, so a config that stops applying the
  cap fails a test.

## What the cap costs in time (found 2026-12-21 in T173 part 4; the limit raised to 2,048 MB in part 6)

A heap limit under 2,048 MB makes the game run slower in this Node (v24.14), whatever the limit is, and the
collector is not doing more work. The step is sharp: three whole games in one process take 31.5 s with the limit at
2,048 MB or more, or not set, and 35 to 36 s at 1,900 MB or less. The cause is not found; the handoff entry for
part 4 has what was ruled out.

The smoke set's 42 files on four workers, each way twice, on a quiet machine:

- At the cap (384 MB of old space, 16 MB semi-spaces): 69 s, 260 and 263 s of tests, 324 and 328 s of processor
  time, 2,000 and 2,033 MB at the peak, the largest worker 272 MB.
- With the limit at 2,048 MB (16 MB semi-spaces still): 60 s, 223 s of tests both times, 285 s of processor time,
  2,201 and 2,218 MB at the peak, the largest worker 397 and 430 MB.

So the cap costs 13% of the time and saves 9% of the memory. The 1 GB cap of 2026-12-17 was under the step as
well, so the cost is as old as that cap. What the limit at 2,048 MB would lose is the early stop: a test that runs
away would fill 2 GB before it failed, where it failed at 384 MB under the cap.

**The limit was raised to 2,048 MB the same day (T173 part 6, the user's choice), and a worker now asks the gate for
350 MB where it asked 300.** The whole suite on seven workers peaked at 3.2 to 3.5 GB before any cap below 1 GB,
and it now asks 3,474 MB. The smoke set as everyone runs it, with the type check, took 69 s at the cap (1,986 MB at
the peak, the largest worker 276 MB) and 64 s at the new limit (2,142 MB, the largest worker 397 MB), the second
with another session's check step beside it. The figures above in this file that say 300 MB a worker and a 384 MB
cap are as they were measured then. Do not lower the limit below 2,048 MB to save memory: raise what a worker asks.

## The heap, file by file (one full run, 2026-12-17)

- Each worker's live heap after a full collection climbs from 45 to 68 MB at its first file to 81 to
  85 MB at its last. That is modules loading, not a leak. It levels off.
- No file ends with more than 144 MB of heap in use. The most any heap grew to was 239 MB.
- Workers' resident memory peaked at 347 to 408 MB.
- So the 2.1 GB workers seen at 20:05 on 2026-12-17 were not a correct run. They fit the demo
  runaway fixed that evening (first-command-demo and first-command-real looping on a lost game).

## For the user: changes to coord

**Superseded (the user's direction, 2026-12-18): the staging pipeline replaces the merge train below.** A session
runs its own tests and a smoke set (`./scripts/test.sh smoke`) before landing. `coord land` runs the smoke set,
puts the branch on a `staging` branch and returns at once. coord runs the whole suite on staging's tip in the
background, under the suite lock. If it is red, coord reruns the failing files once (a flake check), then bisects
the batch's landings, rerunning only those files, takes the landing at fault off staging and tells its session. If
it is green, `main` fast-forwards to staging. Sessions sync from `main` only. The design is coord's: "The staging
pipeline" in `docs/design/plan.md` of the claude-coord repository. This repository's side (the smoke set measured
against the record of red suites, the `smoke` and `files` modes of `scripts/test.sh`, and the exact switch-over
text for `.coord.json` and CLAUDE.md) is `docs/review/smoke-set.md`. The train's design is kept below as it was
written; its bisect by halves lives on in the pipeline's bisect.

### 1. A merge train: one suite run for several landings (superseded)

**Why.** Over 48 hours (2026-12-16 to 18), coord ran 398 suite rounds for 152 landings. 77% of
the suite time, 40.5 of 52.8 hours, went to rounds that landed nothing. The usual cause: main moved
while the suite ran, so coord rebased and ran the whole suite again (`land.js`, step 4). The
machine-wide flock stops that by letting one landing run at a time. But then the project can land
at most 60 divided by the suite's minutes each hour, about 5 to 7, and at 21:05 six landings were
waiting.

**The design.** It replaces the flock and coord's two test slots with one queue, kept in coord's
folder in the shared `.git`.

1. `coord land -m "..."` puts the branch in the queue and waits. It does not test anything yet.
2. When no train is running, coord takes every branch in the queue, oldest first. It builds a
   temporary branch: main, then each queued branch rebased on top of the one before. A branch whose
   rebase conflicts is left out and told to `coord sync`, as now.
3. coord runs the suite once, on the top of that temporary branch.
4. If it passes, main fast-forwards to the top. Every branch in the train has landed, each with its
   own summary in `landed.log`, in order, and each waiting `coord land` returns success.
5. If it fails, coord splits the train in half and tests the first half. A half that passes lands.
   The failing half is split again, until the failing branch is found. Only that branch's
   `coord land` fails, with the suite's output. With 12 test failures in 213 landings, most trains
   pass whole.
6. A branch that was already green on its own tree, and whose rebase changed only untested paths,
   still counts as tested, as now.

**What it buys.** With trains of 3, the same suite lands three times as much work per hour. A rebase
conflict costs only that branch, not a suite run. Since only one suite runs at a time, two suites
can never run out the machine's memory again.

**What it costs.** A landing waits for the train in front of it to finish. A failing branch makes
the others in its train wait for one more suite run, the split.

### 2. Until then: the flock and coord's slots

- coord's two test slots are now moot. The flock already lets only one suite run at a time.
- `coord test` outside the flock is still possible, and so is running it beside a landing. Sessions
  should run it under the flock too, or not at all, since `coord land` runs the suite anyway.

### 3. A sweep tier (needs the user's decision)

About 20% of the suite's test time goes to seed sweeps: the same behaviour checked at 8 to 16 seeds
(`match-seeds-a/b/c`, `lay-lines`, `lay-lines-b`, `start-line`, `start-line-b`, `escorts-together`,
`first-command-strategies`, `raid-ashore`). One seed of each is a test of the behaviour. The other
seeds are tests of how robust it is. These could run once per train, or nightly, instead of in
every landing's suite. This is not done: a change that breaks seed 12 alone would then land, and be
found later.

## Measured at the landings (2026-12-17, late)

- **The first landing** (the workers, the incremental check, the matches with the officers off): its
  suite took 393 s of wall time and 2,646 s of test time on 7 workers. The whole tree peaked at 3.5 GB,
  and the machine never had less than 2.3 GB available. The suites before it took 468 to 567 s and
  about 2,100 s of test time on 4 workers.
- **The second** (the reckoning works no guns, and the shared plays below): the sham fight's profile
  case went from 17.4 s to 9.5 s. Files, each run alone on a loaded machine:
  - start-line, 30 s to 3 s;
  - the speakers' check, the frames no longer hashed (about 15 s less);
  - the anchorage's stranger: one game to the anchoring, kept, instead of five;
  - par worked out once for a trial and a seed.
- **The third** (the reckoning by what our watch knows, first-lieutenant.md, "By what the watch
  knows"): on top of the second, it halves the sham fight again (13.5 s to 6.5 s on a loaded
  machine), and the REPL fight test went from about 16 s to 10 s. Golden moves in the sham fight's
  frames alone. With it, prize signals (41 s to 14 s) and the captain's frame (9.6 s to 7.8 s) each
  play their game once.

## Next: the slowest files (estimates from reading them, not yet measured)

None of these touches a demo script. Each keeps what the test asserts. Done the same night: the reckoning, lay
lines and start line, the captain's character (with the officers off rather than stopping early), the stranger,
the par memo, prize signals, the captain's frame and the speakers. Left: the career's level, the landing and the
play harness, each worth ten to twenty seconds and harder to share without weakening what it proves.

- **The reckoning made cheaper** (`runAhead`, `src/orders/reckoning.ts`): sail ahead only what the
  reckoning reads. This speeds every fight played with the officers on. The golden hashes must not
  move, since the god view's frames carry the reckoning's track.
- **Lay lines and start line** (183 s): `mastersRun` and `startWarnings` compute par, which nothing
  there asserts (about 72 s). The start-line runs repeat the start of the lay-lines runs (about 20 s).
- **The captain's character** (106 s): four 30-minute sham fights. The two characters already differ
  at the first plan, so the fights can stop at the third plan (about 85 s).
- **The anchorage's stranger** (127 s): ten tests bring the brig to anchor from the start, and five
  of them play the same game with no orders. One play, and a kept session for the rest (about 70 s).
- **A par memo** by trial and seed, kept in a WeakMap by the trial's entry: the first lieutenant's
  tests compute windward-leeward par ten times (about 15 to 30 s across the suite).
- **Shared plays:** prize signals (5 tests replay the same hour, about 20 s); the career's level (two
  370-minute days, about 12 s); the landing (one play twice, 11 seeds played past the point that
  settles them, about 12 s); the captain's frame (each world built twice, about 10 s).
- **The speakers' check** (56 s) builds the golden hash's frames, which it never reads (about 15 s).
- **The play harness** (72 s): shorter moves for two of its three seeds (about 20 s).

## The pilotage, the calm, the parser and the shared openings (2026-12-25)

**The figures.** Eighteen test files, timed on main (a492c6ea) and on the branch at the same time, one worker each, on a
busy machine: **1,015 s of tests before, 525 s after.** Every test and claim is there, 5,963 of them in both. By cause:

- **The master's pilotage and the watch on the land** (`src/coast/coast.ts`, `src/orders/pilotage.ts`, `land-watch.ts`).
  Each check asked the exact depth, with the tide, at every point of every line it looked along. It now asks first for the
  least depth charted in the block of squares round the point, and passes over water that is deep at any tide. Three hours
  hove to off the landing: 7.8 s before, 3.0 after (`./scripts/test.sh profile landing`, the median of three).
- **The calm** (`src/trials/sail-tables/calm.ts`). The sail tables began at force 1. In force 0 the game sailed the trials
  itself, twelve plans of two hours each, whenever her head swung half a point, and stood still for two to six seconds
  while it did, for the player too. Thirty minutes under sweeps: 46.4 s before, 5.2 after. `test/cli/sweeps` 101 s to 26.
- **The order parser** (`src/command/lexicon.ts`, `deck-lexicon.ts`): 17 ms a line before, 3.5 after. It built a pattern for
  every phrase of every order, whatever the line held. The two files that read the whole fixture: 147 s to 25.
- **The openings shared** (`test/support/kept.ts`). `keptWorld` and `keptGame` play an opening once and give each test its
  own exact copy, the dice included. Used in captain-night (91 s to 9, with the pilotage), night-frame (43 to 10),
  lying-off (40 to 8), unsure-master (26 to 12), wrong-ship (56 to 49), stranger (59 to 49), stranger-taken (52 to 47) and
  cli/sweeps. The files not changed but helped by the pilotage: landing-nights 81 to 52, offing 40 to 25, landing 54 to 43.

**That the game is the same.** The golden check agrees over 24 scenarios, three of them new: two whole nights on the coast
played as the officers advise, and the first command in a flat calm. Old and new pilotage agree on 1,200 random worlds,
the calm's judgements on 60, and the parser's replies on 7,667 readings.

**Read and left alone.** These play the game their claims need, and their profiles are flat:

- `raid-demo`'s smart way (eight whole raids, for a sum over four seeds) and `escorts-together` (six to sixteen fights, for a
  sum over seeds). Fewer games would weaken the claim.
- `escorts-shared` and `profile` play whole games because the fault each guards against showed only in one.
- `lieutenant`: par is already worked out once for each trial and seed.
- `career-level`: its two whole days begin from different careers.

Splitting the longest files was considered and not done: the suite takes far longer than its longest file, so splitting would
not end it sooner. A whole game of the first command was profiled again: no function takes a tenth of it.

### `near`, and what to run before landing

`./scripts/test.sh near` picks the tests that import what changed, the rarest first, up to 120 s of work. It was tried on the 21
landings ejected for red tests (29 ejections in all; the other eight only followed another). It would have run a test that
failed in 7 of them at 120 s, 8 at 240 s and 10 at 480 s. About 1.8 would be expected by chance at 120 s. The smoke set
caught 1, which `near` caught too.

About one landing in twenty is ejected for its tests. The folders of the changed modules hold a failing test in 15 of the 21,
but cost 1,500 to 4,600 s of work for each landing. So: **the tests you changed, `near` once, then `coord land`**, which runs
the smoke set itself. Not whole folders, and not smoke by hand.

### Found in coord, and mended on 2026-12-27

- **Landings waited in line to be smoke-tested**, for a smoke check took one of the two places for suites. It has a queue of its own now, one at a time, beside the limit of two suites.
- **A batch was not type-checked before its suite.** Landing 393 failed 226 test files for one constant declared twice in `week-day.ts`, which each side had added cleanly. `precheck` in `.coord.json` is
  the type check, run on the batch first; a batch that fails it runs no tests.

## What the sessions run, and what it costs them (2026-12-27)

Read from the sessions' own transcripts and coord's logs.

- **The red and green steps** were 1,387 calls of `check` in six days. Since the night of the 25th no session ran the whole suite by hand, and two ran the smoke set. But 5 of the 1,387 named the one test being
  written: the rest ran whole files. One file took 18 s at the median and two minutes one time in ten. So `./scripts/test.sh loop`: the tests added or changed on the branch, and nothing else.
- **The wait at the gate.** A check of a pure function waited 183 s behind one-core jobs of several minutes, small enough for what was kept for small jobs. The last of it is now a lane for `--quick` jobs. The first run
  of `loop` on the same loaded machine, 11 tests in three files with the type check, took 3 s.
- **The smoke set** was red 6 times in 392 landings, for 8 to 10 minutes of the processors' work each time.

## Which tests find the faults, and whether fewer can be run (2026-12-27)

Measured on the landings coord ejected from staging since 18 December: 27 of them have failing tests that still exist.

- **Before a landing.** How many of the 27 would a check have stopped? The smoke set (518 s of work): none, for they had all passed it. The nearest tests by imports (`near`): 4 in 30 s of work, 5 in 60 s, 5 in 120 s, 9 in 240 s.
  The changed tests alone: 1. So the guard is `near` with 60 s. No short check finds most faults; the suite on staging does.
- **On staging, by functions.** Every test file was run once with a record of the functions it ran (`REACH_LOG`, `test/support/reach-probe.ts`; 47 minutes on three workers), and each change taken as the functions it alters.
  It is safe: every failing test of the 27 would have been run. But it saves little. Over the last 41 rounds that changed the game, a round needs 70% of the test work in place of 90%, and the median round 96%: most rounds alter
  a function that every step of the game runs. That did not seem worth a record that each run of staging must keep fresh. It would be worth another look if the step were changed less often.
- **What would shorten the suite** is in the tests themselves: 50 files of about 1,000 are half its work.

## Traffic: measured as the work goes on (from 2026-12-27)

`./scripts/test.sh traffic` answers three questions from what is recorded of itself: is the work getting quicker, where is it held up, and what do the agents do with their time?

- **What is recorded.** The gate writes a line as each job starts: how long it waited, and behind whom. `test.sh` writes one as a run ends: how it came out, how long it ran, which files failed. coord writes one for each check before a
  landing and each suite, with waiting apart from running, and one for each landing as it reaches `main` or is ejected.
- **What came before** was read once from coord's old logs (lines with `"from":"logs"` in `timings.log`), back to 18 December. There waiting and running are one figure, and the time of staging is known for 336 of 468 landings.
  Waiting at the gate, the loop and the checks have no figures before 27 December, 22:00.
- **What to be careful of.** Landings a day says as much about how much work there was, and of what size, as about the tools. The time from staged to `main`, the check before a landing, and the waiting are the tools' own.
  A day with a long measure running beside the work is not a fair day: the evening of the 27th had one of 47 minutes.
- **The agents' time (from 2026-12-28)** is read from the transcripts Claude Code keeps of each session and subagent, on this machine only (`scripts/agents.ts`). Between two lines of a transcript an agent was thinking and writing, or at a
  command: testing, playing and measuring, reading and editing, or sleeping until a landing or a run was done. Its waits at the gate are taken out and told apart. An agent whose turn is over is idle and is not counted, unless a job it left
  running calls it back. Sums only are kept, by parcels of ten minutes (`ayp-agents.json`, in the shared .git). Calls sent together are done in turn, so the time goes to the first not yet done.
- **Whether there is room for more agents** goes by three figures: how many were at work at once, against `workers` in `.coord.json`; the part of their time spent in line for the machine (15% is too many agents); and how busy the processors were
  (80% is no room), noted in `ayp-runs.log` as each job starts and ends. It is silent on the last until it has two hours of notes.
- **It measures waste and not worth.** It cannot tell whether the work was the right work, nor whether there was other work to hand out (the user, 2026-12-28: features differ too much in size, and are too few, to be measured by their number or their time).

The first reading, the day to 28 December, 08:50: 24 agents, 50 hours of work added up, 3.4 at work at once.

- Testing 38%, thinking and writing 16%, playing and measuring 17%, in line for the machine 7%. The week before: 39%, 27%, 25%, and the line not recorded.
- **Waiting for a landing to reach `main`: 9.1 hours, 18%,** against 4% in the week before. Workers sleep in loops on `coord staging` until their landing is through, for "Many hands" in CLAUDE.md has them see it there before they report.
- The suite on staging took 19 minutes at the median, and 11 in the week before. The rounds are not backed up: 14 of the last 25 had one landing in them. So its length costs little by itself, and much where an agent waits for it.
  The tests grew by some 950 in that one night, to 17,100. How much of the 8 minutes is that, and how much the other jobs beside it, is not measured.

### What the testing was, and what was changed for it (2026-12-28)

The user asked whether the full suite was run too often, and whether agents waited for it. Read from the same day's transcripts and logs:

- **No agent ran the whole suite.** But they waited for it: that is the 9.1 hours above, 9.8 by mid-morning. So a worker is now done when its work is staged, and whoever started it waits in its place with `coord wait <worktree> --staged`,
  which ends by itself when the work reaches `main`, or is ejected.
- **`check` was the greater part of the testing by hand:** 481 runs and 8.0 hours, against 138 runs of `loop` and 49 minutes. Of those, 148 took over a minute, and they were 6.0 of the 8.0 hours. They named files beside the writer's own, or slow games whole, which staging runs
  anyway. So a check now runs a minute of what it is given (`scripts/check.ts`), and names what it leaves.
- **The suite on staging ran 36 times, 11.9 hours,** on fewer than two landings each time, with up to eight of the cores. The same day's landings played again by the rule of `batch` in `.coord.json`: three landings or 5 minutes, 37 suites and 26 minutes to `main` at the median;
  six or 30 minutes, 20 suites and 38 minutes; eight or 45 minutes, 17 and 44; twelve or 90 minutes, 10 and 78. Six or 30 was taken: nearly half the suites for 12 minutes more, which nobody now waits for.
- **The times the guard chooses by were wrong.** Vitest keeps the last time of each file, and a run of one test of it overwrote the whole file's. So a game of three minutes, once touched by `loop`, passed for one of a second. Such runs keep their times apart now (`cacheDir` in `vitest.config.ts`).
- **What to watch in `traffic`:** the landings ejected for a fault of their own (4 of 63 that day; 16 of 287 in the week before) and the mends that failed. If they climb, the check or the batch was cut too far. The share waiting for a landing should fall to almost nothing, and testing with it.

### The quick tests first (2027-01-01)

The user asked how often a full run fails by one or two faults and is then made again. Read from coord's `events.log` and the times vitest keeps, for the two days to the evening of 1 January:

- **65 rounds: 43 green (24.6 hours), 22 that ended in an ejection (12.5 hours).** Twelve of the 22 failed by one test file. Landings with no fault in them were sent round again 72 times. From staged to `main` took 52 minutes at the median, and 27 in the week before.
- **Each fault was told of when the slowest test was done, and most of them show in a quick one.** In 14 of the 22 a file of three seconds or less was among those that failed; of 52 ejections in seven days, in 23. Files of three seconds or less are six in ten of all, and about a fiftieth of the work.
- **So `staged` runs them first, with the type check, and stops if one fails** (`scripts/quick.ts`). Coord then does as it did: runs the failed files again, and finds the landing by those files alone. Nothing is checked less: each test is run once, in the first part or the second. A file never timed is new, and goes first.
- **A file known to fail may hide others:** a round stopped so has not run the slow tests, and a second fault in the same batch is found a round later. To be watched, as is the share of rounds that stop in the first part.

### What moves main, and the whole run in the background (T323, 2027-01-01)

The user: "set up the development protocol so that we run more quick tests earlier, and only run the full tests when we are landing a major release"; and then, told that faults would reach `main`:
"It's fine to run them periodically, but where possible, full tests should be pipelined -- so agents are working on other stuff while the tests run. If test are finding faults faster than agents are fixing and
developing new ones, then I guess rebalance more workers/cores on fixing until we catch back up."

**What moves `main`.** The quick tests that the batch can have broken, and then the slower ones nearest the change, up to a budget of work. The 226 rounds of the last seven days were chosen for again, from each round's own tree, with the times vitest
keeps today; 53 of them ended in an ejection for a fault of its own. How many of the 53 would have shown, by the budget of slower work (a test file changed itself is always run, beside it):

- none: 27. Ten minutes of work (600 s): 39. **Fifteen (900 s): 41.** Twenty (1,200 s): 42. Thirty (1,800 s): 46.
- So 900 s was taken: under four minutes of the clock on the four workers that this machine grants. A whole round was tried on them, for a change that bears on every test: 5 min 29 s (870 quick files in 1 min 48 s with the types, and 207 slower ones in 3 min 40 s). On two workers it is 10 min 34 s. The first seven rounds on staging, 2027-01-02: 5 min 28 s to 9 min 12 s, 6 min 47 s the middle one, most of them with a whole run going on beside them. The longest had waited 98 s for a part of it to end: two free cores are not the five that a round asks. Twice as much finds five more in a week and adds four minutes to each round. What passes is some two faults a day at the week's pace, and two or three on its busiest days.
- Where no more tests are near, the shortest are taken. By nearness alone, without regard to a test's length, 900 s finds fewer.

**The batch.** The 507 landings of the same week played again with rounds of six minutes: each landing at once, 66 rounds a day and 6 minutes to `main` at the median; **three landings or 5 minutes, 52 and 11**; six or 10 minutes, 42 and 16; six or 30, as it was, 23 and 26.
52 rounds are some 5 hours a day of the machine, where the suites took 12 to 18.

**When the whole run is due: twelve hours or forty landings after the last.** Played on the same week that is two a day, with 0 to 2 faults found by each. Twenty landings would be three a day for the same faults. It goes by the last run that ended, green or red. By the last green one, a red run would be made again
at every landing until its faults were mended; and that is not needed, for the faults are looked at by themselves.

**Who mends.** The rule is in CLAUDE.md ("Faults come before features") and in `follows` (`scripts/faults.ts`). Tried on the same week, with the mends taking as long as that week's did (an hour at the median, three one time in ten), or twice as long:

- A fault is open a tenth to a fifth of the time, and three together never. So three is a sign that mending has stopped, and not a usual day.
- "More opened than closed in the last day" alone would have called out half of the workers nine times in ten that anything was open: a run finds its faults all at once, and nothing is closed yet. So it counts only from two open.

**How it is done** (`scripts/whole.ts`, `scripts/faults.ts`, `scripts/quick.ts`):

- The guard of a landing calls `whole --if-due`. The job is a session of its own and closes every file it was given, so that it holds neither coord's place in its line nor the gate's. A lock in the shared .git, held as long as any process of it lives, lets there be one.
- It runs at low priority in parts of five minutes' work, which are two of the clock and at most four. A start costs some 15 s beside the tests (measured over eight parts), and each test file a second of its own, which its kept time does not show. Every test is some 40 parts, where parts of twice the length were 17: about six minutes more for the whole.
- **What a whole run takes:** the first on `main` (2027-01-02, 03:07) took 107 minutes, in 36 parts: 65 of running, no part longer than 3 min 40 s, and 42 of waiting, 8 min 16 s at the longest. It was green. On the busy evening before, half of one waited 3 h 23 min to run for 28 minutes: 81 minutes for one part, and 55 for its type check.
- **Each part is asked of the gate in a line of its own, behind all others** (`--last-for`, `scripts/gate.sh`). It does not start while any other job waits, however large; and it leaves two of the eight cores free. At first it was asked as background work, like a sail table. A part is a small job, and small jobs pass the large ones that wait: on the
  night it was tried, a render and a build waited behind one part after another for an hour. A small job that waits at a gate from before this change is not seen, until its worktree is brought up to `main`.
- **It gives way for four hours, and then takes its turn** (`patience`, `scripts/faults.ts`). Work that gives way to everybody can wait for ever, and the rule rests on two runs a day that end. After that each part stands in the line of the large jobs, behind those already there and before those that come later, still short and still leaving two cores.
  If none has ended for over a day since something landed that the last did not have, `faults` and the guard say so (`late`).
- **A fault on `main` would have every batch ejected that runs its test,** and coord would blame the first landing in it. So the tests known to fail on `main` are left out of the staged run and of the guard; and what fails on staging is run on `main` too before it is called a failure. If it fails there it is written down as a fault,
  and held against no landing.
- **For a release, `whole --now`** runs only what the last whole run does not answer for, with the workers of a suite and first at the gate. Most changes to the game reach most tests: of the week's rounds the middle one could break 6,000 s of work in 10,700, which is 25 minutes on four workers. With no whole run to go by it is all of them, about 40.
- A fault is closed when its file passes on `main`: looked at when a landing's guard finds that `main` has moved.

**What to watch:** `./scripts/test.sh faults`, and "Faults that reached main" in `traffic`. If more than three a day are opened, raise the budget (`BUDGET` in `quick.ts`). If whole runs take half a day to end, the gate has no room for them by day: start one at night.
Faults in the browser's tests are found by none of this, for no run on staging has ever had them: `./scripts/test.sh deck` and `viz` by hand, as before.
