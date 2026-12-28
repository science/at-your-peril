# The smoke set: measured against the suite's record

**No longer run by `coord land` since 2026-12-27:** `./scripts/test.sh guard` is (`docs/review/test-throughput.md`, the end). What follows is the record of how the set was chosen.

Written 2026-12-18 for the staging pipeline the user approved that day. Under it, a session runs its own tests and
a small "smoke set" before it lands. `coord land` runs the smoke set again and puts the branch on a `staging` branch
at once. coord runs the full suite on staging in the background. If that suite is red, coord reruns the failing
files once to rule out a flake, then bisects the batch of landings to find the one that broke them, takes that
landing off staging (an "ejection") and tells its session. If it is green, `main` moves up to staging's tip.

The question here: if sessions had run only their own tests plus a smoke set before landing, how many of the
failures that the full suite caught at landing would the smoke set have caught, and what does it cost?

## The answer, short

- **The record.** In the nine and a half days from 2026-12-09 05:38 to 2026-12-18 16:36 UTC, 500 landings went
  to `main`. coord ran the full suite 802 times in that window. 58 of those runs were red because a test failed
  for a real reason. They belonged to 54 landings, about one landing in nine.
- **Almost none of those failures were in the session's own tests.** Of the 119 failing files across the 58
  runs, 116 were files the session's commits had not touched. So "run your own tests" alone would have caught
  almost nothing that the full suite caught.
- **The recommended smoke set is 42 files** (`test/smoke.txt`). `./scripts/test.sh smoke` runs them and the type
  check in about 62 seconds of wall time on four workers, on dev-1 with nothing else running.
- **It would have caught 41 of the 58 red runs (71%).** In 24 of them it would have caught every failing file;
  in the other 17 it would have caught at least one, which is enough to tell the session to look.
- **That 71% is flattered,** because the list was chosen by looking at the same record. Tested fairly (a list
  built only from the failures before each day, scored on that day's failures), a list kept this way catches
  about half: 19 of 40. The failures move with the work: the files that broke most in the first command's week
  hardly broke in the coast's week.
- **The rest is what the staging pipeline is for.** A smoke set does not need to catch everything. Each failure
  it catches is one ejection fewer, and one batch that does not need bisecting.

## Where the record is

- **coord's suite logs**, one file per full-suite run, in `~/.cache/coord/logs/` (`at-your-peril-<worktree>-<UTC
  time>.log`). There are 905 of them, from 2026-12-07 03:28 to 2026-12-18 16:26. Each ends with `test.sh: PASSED`
  or `test.sh: FAILED`, and a red one keeps every ` FAIL  test/...` line. 85 are red.
- **coord's landing log**, `.git/coord/landed.log`: one JSON line per landing with the worktree's name, the time,
  the commit range and the files changed. It keeps the last 500 landings, which go back to 2026-12-09 05:38. The
  analysis below is limited to that window, because outside it a red run cannot be matched to what it changed.
- **git** gives each landing's commits with their author dates. Author dates survive coord's rebases. So the
  commits authored before a red run are what the session had changed when the suite failed, and the commits after
  it are the fix.
- **The Claude Code transcripts** under `~/.claude/projects/*at-your-peril*` show what each session ran itself.
  52 of the 58 red runs have a transcript.

The scripts that did the joining were one-off and are not kept. To redo it: list the red logs; match each to the
first landing of the same worktree name within a day after it; split that landing's commits at the red run's
time; and compare the failing files with the files changed before it.

## What the record shows

### The red runs in the window

- 802 suite runs: 730 green, 67 red, and 5 empty logs (runs cut off before they printed anything).
- **3 red runs had no failing test file.** A test worker ran out of memory or crashed (2026-12-17 03:07, 2026-12-18
  03:53 and 04:01). These are the machine, not the code.
- **6 red runs were green on the next run with no commit in between.** Some are flakes on a loaded machine. Some
  were the tree being edited while `coord test` ran on it: the run of 2026-12-10 08:00 failed with `TypeError`s in
  three files, which is what a half-saved edit looks like. Under the staging pipeline, the flake check (rerunning
  the failing files once) handles the first kind, and the second cannot happen, because staging is not a working
  tree.
- **58 red runs were real:** the session committed a change after the run, and the next run passed.

### Whose tests failed

- The 58 real runs had 119 failing files between them, 79 different files.
- 116 of the 119 were files that the session's own commits had not touched before the failure. Only 3 were the
  session's own tests.
- In 39 of the 110 cases with a transcript, the session had run the failing file itself earlier on, with
  `./scripts/test.sh check` or a folder run. It still failed later: either the session changed more code after that
  run, or `main` moved under it and the rebase at landing brought in someone else's change.
- How the 58 were mended: 29 by changing only tests, and 29 by changing the game's code. The first kind is common
  here. A session changes how the game behaves on purpose, and a demo script elsewhere that pins the exact words or
  times of a whole game goes red and has to be brought up to date. That is not a bug, but the full suite is still
  what finds it.

### Which folders and files fail

By folder, counting red runs in which at least one file of the folder failed:

- `test/cli`, the games played through the REPL: 40 of the 58.
- `test/orders`, the officers and the orders in a whole world: 18.
- `test/command` 4, `test/anchoring` 3, `test/exercise` 3, `test/scripts` 3, `test/crew` 2, `test/inspect` 2,
  `test/present` 1, `test/ship` 1. Every other folder: none.

The files that failed most often, with the red runs each was in and its test time in a full suite:

- `test/cli/first-command-demo.test.ts`: 7 runs, 17 s.
- `test/cli/first-command-strategies.test.ts`: 6 runs, 23 s.
- `test/cli/first-command-real.test.ts`: 6 runs, 26 s.
- `test/orders/pumps.test.ts`: 4 runs, 2 s.
- `test/cli/prize-signals.test.ts`: 4 runs, 4 s.
- `test/cli/match-seeds-b.test.ts`: 4 runs, 10 s.
- `test/cli/match-seeds-a.test.ts`, `test/scripts/test-sh.test.ts`, `test/cli/first-command.test.ts`: 3 runs each.
- Nine more files failed in 2 runs each: `boat-ahead-demo`, `deck`, `sham-fight-demo`, `help`,
  `boat-turns-for-prize` and `guns` in `test/cli`; `possession` and `signals` in `test/orders`; and
  `test/anchoring/written-orders.test.ts`.
- The other 61 files failed once each.

The earlier logs (2026-12-07 to 09, 18 red runs that cannot be matched to landings) look the same: `test/cli` demos
(`sham-fight-demo` four times, `help`, `session`, `alongside-demo`, `follow-cutter-demo`), and a few in
`test/orders`.

### What CLAUDE.md's list would have done

CLAUDE.md names the files that most often failed in a file the session had not thought to run: the games played
through the REPL (`test/cli`), the first lieutenant's corpus, the help check and `test/exercise`. Taken whole, with
`test/architecture.test.ts`, that is 195 files and about half the suite's test time. It catches 41 of the 58. Most
of that is `test/cli`: `test/exercise` alone catches 3, and the corpus, the help and the architecture test
together catch 3.

## Candidate sets

"Test time" is the sum of the files' times in one full suite on 10 workers (2,017 s for all 648 files). Wall time is
measured separately below. "Fair" is the day-by-day test: for each day from 2026-12-12, the list is built from the
earlier failures only and scored on that day's 40 red runs.

- **Every file that failed in two or more landings** (18 files, 179 s): catches 38 of 58; fair 14 of 40 (35%).
- **The cheapest cover of the record** (34 files chosen greedily by catches per second, 145 s): catches 52 of 58,
  but fair only 15 of 40 (38%). Built from the first half of the window alone, it catches 9 of the second half's
  27. This is a list fitted to the past.
- **The games** (every `test/cli/*demo*`, the `first-command*` files, the `match-seeds-*` files, help, the corpus,
  architecture: 34 files, 313 s): catches 26 of 58; fair 17 of 40 (42%). Chosen without looking at the record.
- **The games plus every file that failed in two or more landings, less the raid demo** (42 files, 285 s): catches
  41 of 58; fair 19 of 40 (48%). **This is the recommendation.** The raid demo is left out because it is the
  longest file in the suite (75 s) and caught nothing.
- **The games plus every file that ever failed, less the raid demo** (99 files, about 700 s): fair 23 of 40 (58%).
  It would take about two and a half minutes on four workers.
- **All of `test/cli`** (149 files, 816 s): catches 40 of 58; fair 27 of 40 (68%). This is the most robust set,
  because it needs no keeping. It costs two to three minutes.

## Wall time, measured

Each was measured through `./scripts/test.sh` with the type check alongside, under the suite lock so that no suite
ran beside it, on dev-1 (12 cores, about 7.5 GB free, load 6 to 9 from other sessions):

- **The recommended list (42 files):** 49 s on the default workers (7 here), 62 s on 4 workers. Run again as
  `./scripts/test.sh smoke` (4 workers): 62 s.
- **All of `test/cli` (149 files):** 119 s on 7 workers, 165 s on 4.

`./scripts/test.sh smoke` uses 4 workers. Sessions run it outside the suite lock, beside the staging suite (10
workers) and each other's smoke runs, and the default worker count would let each of several sessions starting at
once take 7 workers, as each sees the same free memory. Four workers are about 1.8 GB. `SMOKE_WORKERS=7` overrides.
On a busy machine, expect the smoke to take longer than the minute measured here.

## The recommendation

`test/smoke.txt`, run by `./scripts/test.sh smoke`. Its 42 files, each with a comment saying why it is there:

- **The first command and what it touches:** `first-command-demo`, `-real`, `-strategies`, `first-command`,
  `-faults`, `-day-over`, `prize-signals`, `boat-turns-for-prize` (all in `test/cli`), and `possession`, `pumps`,
  `signals` in `test/orders`.
- **The sham fight and the coded captains:** `match-seeds-a`, `-b`, `-c`, `sham-fight-demo`, `guns`.
- **Every level's demo script:** `demo` (milestone 1's acceptance test), `boat-ahead-demo`, `follow-cutter-demo`,
  `alongside-demo`, `officers-demo`, `lieutenant-demo`, `anchoring-demo`, `landing-demo`, `chart-demo`, `con-demo`,
  `station-demo`, `watch-demo`, `pilotage-demo`, `career-demo`, `signals-demo`, `quarters-demo`,
  `great-guns-demo`, `laying-aback-demo`, `hoy-demo`, `week-demo`, and `test/anchoring/written-orders.test.ts`.
- **Whole-project checks:** `test/cli/deck.test.ts`, `test/cli/help.test.ts`, `test/cli/lieutenant-corpus.test.ts`,
  `test/architecture.test.ts`, `test/scripts/test-sh.test.ts`.

What it costs and catches:

- About a minute of wall time on four workers.
- 41 of the record's 58 red runs, 24 of them with every failing file.
- 11 of the 18 red runs from before the window (2026-12-07 to 09), which played no part in choosing it.
- A fair estimate for the weeks ahead: about half of what the full suite will catch.

What it misses, all 17 runs:

- **About half are in the session's own area,** files named like what the session was building: the anchorage's
  orders for the anchoring session, the coast frame for the bay chart, the chasers' test for the session that built
  the chasers, `ask-guns` for the gun orders, the night frame for the night work, `command/context` for the
  captain's view. A session that runs the tests of the folders and modules it changed, not only the files it wrote,
  catches these. CLAUDE.md's TDD step names "any beside it that the change plainly touches": these are those.
- **The rest are one-offs** in files that failed once in ten days: `thick-weather-known`, `colours`, `prizes`,
  `prize-tow` and `rulings`, the gate line's `trials`, `objectives` and `situation`, `convoy`, `riding`, `con` and
  `thick-weather`, `escorts-together`, `lapsed-question`, `coded-chasers`. No smoke set short of the whole suite
  catches these reliably. The staging suite does.

## Keeping the list

The fair test says a list goes stale as the work moves on. The first command's files dominated the record because
that was the work of those days.

- **When a file is red in two ejections in a week,** add it to `test/smoke.txt`, with a comment saying so.
- **When a file in the list has caught nothing in a month and costs more than a few seconds,** take it out.
- **When a new level gets a demo script** (`test/cli/<level>-demo.test.ts`), add it: the demo scripts play whole
  games and are the files most changes can move.
- `test/scripts/test-sh.test.ts` fails if an entry names no file or has no comment, and `./scripts/test.sh smoke`
  refuses to run a list with a stale entry.
- For a change deep in the engine (the sailing step, the world step, the officers), `./scripts/test.sh test/cli` is
  worth its two or three minutes as well.

## Commands for coord

- **The smoke:** `./scripts/test.sh smoke`. It prints the failing tests in full and ends with `test.sh: PASSED` or
  `test.sh: FAILED (exit N)`. It exits non-zero if a test fails, the type check fails, or the list names a file that
  does not exist (exit 2).
- **Named test files** (the flake check and the bisect): `./scripts/test.sh files <file>...`. It runs exactly the
  files named that exist in the tree, with no type check. A file not in the tree is skipped with the line
  `Not in this tree, skipped: <file>`. If none is in the tree it prints `None of the files named is in this tree:
  nothing to run.` and passes. This matters for the bisect: a test file added by a later landing does not exist at an
  earlier landing's tip, so it cannot have failed there. (The plain `./scripts/test.sh <file>...` also runs named
  files, but vitest fails "No test files found" when a named file is missing.)
- **The failing files in a red suite's output** are the ` FAIL  test/x.test.ts > ...` lines, which
  `./scripts/test.sh` keeps whole. coord's default failure pattern reads them. A suite that is red only because the
  type check failed names no test file: its output has `Types: errors, above` before the verdict, and
  `./scripts/test.sh typecheck` reruns the type check alone.

## Switch-over

Applied 2026-12-18 by the coordinating session, on the user's word ("now, all of it"), as written below. Two changes, made in one commit and landed together.

### `.coord.json`

Add these keys to the object (the existing keys stay as they are; `"test": "./scripts/test.sh"` remains the full
suite that coord runs on staging):

```json
  "pipeline": "staging",
  "staging": "staging",
  "smoke": "./scripts/test.sh smoke",
  "testFiles": "./scripts/test.sh files {files}",
  "suiteLock": "/tmp/ayp-suite.lock"
```

coord's default `failPattern` (vitest's `FAIL  test/x.test.ts` lines) fits `./scripts/test.sh`'s output, so it is not
set. The key names are coord's (`coord/config.js` in the claude-coord repository, its staging pipeline work); if
they change before the switch, follow coord's.

### CLAUDE.md, "Running Tests"

Replace point 3 of "Which tests to run when" with:

> 3. **Before landing:** your own tests and the smoke set, `./scripts/test.sh smoke` (the type check and the 42 files
>    in `test/smoke.txt` that most often caught another session's breakage; about a minute;
>    `docs/review/smoke-set.md`). Run your area's folders too: the tests of the modules you changed, not only the
>    files you wrote. Then `coord land -m "..."`. It runs the smoke set again, puts your branch on the `staging`
>    branch and returns at once. coord runs the whole suite on staging in the background, under the machine-wide
>    lock, for several landings at a time. When it is green, `main` moves up to it and your work has landed. Do not
>    run the whole suite yourself before landing, and do not wrap `coord land` in `flock`: coord takes the lock for
>    the suite it runs.
>
>    **If coord ejects your landing,** a message at your next prompt says so and names the test files that failed.
>    It means: the whole suite on staging went red; the failing files were still red when run again (so not a
>    flake); and running them at each landing of the batch showed yours as the first at which they fail. Your
>    commits were taken off staging and are not on `main`. The landings after yours were kept. To mend it: `coord
>    sync` (it rebases onto `main`, never onto staging); run the named files with `./scripts/test.sh check
>    <files>`, read what fails and fix it; run the smoke set; `coord land` again. If the failure cannot be yours (a
>    file your change cannot reach, failing in a way that has nothing to do with it), say so to the coordinating
>    session rather than landing again unchanged.
>
>    Sync from `main` only. A landing on staging is not landed until `main` has it.

Replace the paragraph "**The whole suite is not a formality.**" with:

> **The whole suite is not a formality.** About one landing in nine broke a test in a file the session had not
> touched (2026-12-09 to 18: 58 red suites, 116 of their 119 failing files not the session's own;
> `docs/review/smoke-set.md`). Mostly they were the games played through the REPL (`test/cli`, 40 of the 58) and the
> officers and orders (`test/orders`, 18). The smoke set catches about half of these before landing; the suite on
> staging catches the rest, and ejects the landing that caused them.

In the paragraph "**Several suites share the machine,**" replace everything from its start up to and including "A
full suite or a landing runs under the machine-wide lock: `flock /tmp/ayp-suite.lock coord land -m "..."`." with:

> **Several sessions share the machine,** and coord runs the whole suite on staging one suite at a time, under
> `flock /tmp/ayp-suite.lock` (`.coord.json`'s `suiteLock`). Vitest takes as many workers as the memory free when it
> starts holds at 450 MB each, leaving 2 GB, at least 4 and at most 60% of the cores (10 on dev-1), each worker's
> heap capped at 1 GB (`vitest.config.ts`; decisions.md, 2026-12-17 and 18); the smoke set takes 4. A test may take
> five minutes before it times out: a guard against a hang, not a measure. A session that wants the whole suite for
> itself (a broad refactor) runs it under the same lock: `flock /tmp/ayp-suite.lock ./scripts/test.sh`.

The rest of the paragraph (where the memory and time go, a new test's timeout, the `onTaskUpdate` rule) stays.

In "Commands", the line for `./scripts/test.sh` ("the type check and every test, the gate for landing") becomes "the
type check and every test (coord runs it on staging)", and add after it:

> - `./scripts/test.sh smoke`: the type check and the smoke set (`test/smoke.txt`), before every landing.
>   `./scripts/test.sh files <file>...`: the named test files that exist in this tree (coord's reruns).

The memory notes that tell sessions to land under `flock` (`suite-flock-lock.md`, `vitest-worker-cap.md`) then
need the same change; they live outside the repository, so the coordinating session edits them.
