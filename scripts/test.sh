#!/usr/bin/env bash
# Unified test entry point. Always use this script to run tests (see CLAUDE.md).
#   ./scripts/test.sh            typecheck + all unit tests, here and now. For every test on main, see `whole`
#   ./scripts/test.sh loop [--list]
#                                a red or green step of the TDD loop: the type check, and every test added or changed
#                                since this branch left main, those tests alone and not their files (scripts/loop.ts)
#   ./scripts/test.sh check [--whole] <test file>... [-t "words of the test's name"]
#                                the type check and a minute of the test files named, in one call; -t runs only the
#                                tests whose name has these words. What does not fit in the minute is named and left
#                                to staging; --whole runs all, and a file named alone is run whole (scripts/check.ts)
#   ./scripts/test.sh smoke      the type check and the smoke list (test/smoke.txt): the files that most often
#                                caught another session's breakage in the full suite. By hand only: the guard
#                                has taken its place before a landing (docs/review/smoke-set.md). On 2 to 4
#                                workers as the gate has room (SMOKE_WORKERS names another most);
#                                SMOKE_LIST names another list
#   ./scripts/test.sh files <test file>...
#                                the named test files and nothing else, skipping any not in this tree (a file a
#                                later landing adds); no type check. For coord's reruns of a red suite's files
#   ./scripts/test.sh near [seconds] [--list]
#                                the tests nearest to what differs from main, up to so much work (120 s), by the
#                                times vitest keeps: those that import the changed files, the rarest first
#                                (scripts/near.ts); --list says which and runs nothing
#   ./scripts/test.sh guard      the type check, then a minute of those nearest tests: what `coord land` runs
#                                before a landing is staged. GUARD_SECONDS=N for more or less
#   ./scripts/test.sh traffic [days] [--before days] [--jams]
#                                where the time goes: landings, how the agents' time divides between writing, testing and
#                                waiting, whether there is room for more of them, and what found the faults, in the last day
#                                (or so many) against the week before (scripts/traffic.ts); --jams, only what has got worse
#   ./scripts/test.sh unit       unit tests only
#   ./scripts/test.sh staged     what moves main (coord's runs on staging): the type check and, of the tests that what differs
#                                from main can break, the quick ones; then, if those pass, the slower ones nearest the
#                                change, 900 s of work (scripts/quick.ts; STAGED_SECONDS=N). What fails on main too is main's
#                                fault: it is written down, and held against no landing
#   ./scripts/test.sh whole [--now | --due | --status | --wait | --stop]
#                                every test, in the background, at main, behind everything else (scripts/whole.ts). The guard
#                                of a landing starts it when it is due: twelve hours or forty landings after the last.
#                                --now, for a release: ahead of everything else, and only what is not known to pass yet
#   ./scripts/test.sh faults     the faults the whole run found that stand on main, whose they are, and who mends
#                                (scripts/faults.ts). It has them looked at again, in the background, if main has moved
#   ./scripts/test.sh release [commit]
#                                whether main, or a commit of it, may be given out: yes or no, why, how long what is missing would take,
#                                and which browser tests it does not vouch for
#   ./scripts/test.sh typecheck  TypeScript type check only
#   ./scripts/test.sh trials     sea-trial / calibration tests only
#   ./scripts/test.sh viz        build the god-view page and run its browser smoke test
#   ./scripts/test.sh deck [pattern...]
#                                build the captain's view and run its browser tests, or those of them whose names have
#                                the pattern in them (mission2: mission 2 on the pages alone, in parts that DECK_WORKERS=2
#                                runs two at a time)
#                                (DECK_GPU=1: the graphics card draws and not the processor, for viz too;
#                                DECK_WORKERS=N: that many files at once, a browser to each)
#   ./scripts/test.sh site       build the public site (docs/design/the-public-site.md) and play it from a folder of a plain host, in a
#                                browser. SITE_BROWSER=firefox or webkit for another; SITE_URL=<address> plays the one that is up
#   ./scripts/test.sh command    the order parser against the commands fixture (offline, recorded)
#   ./scripts/test.sh live       the same with live Jev calls, re-recording its answers, and Jev
#                                on the first lieutenant's corpus (costs cents; needs keys in
#                                credentials/env.production). The model is frozen (T148): its
#                                recordings are left as they are.
#   ./scripts/test.sh live-model the model's half alone, re-recording its answers (dollars; only
#                                before --model is to be used, and with the user's approval)
#   ./scripts/test.sh golden [save|check] [scenario...] [-v]
#                                play every scenario through fixed orders and print one hash
#                                each; `save` keeps them as the baseline, `check` fails if any
#                                differs from it (scripts/golden.ts: for changes that must not
#                                alter the game)
#   ./scripts/test.sh orders-table [--state words] [--order words] [-v]
#                                every state the cutter, the anchors and the ship can be in, against every order about them: what came
#                                of each, and what nobody spoke of (scripts/order-table.ts; about a minute)
#   ./scripts/test.sh bench [case...]
#                                what one step of the world costs, in microseconds, and how long
#                                par takes (scripts/bench.ts: before and after a change to the engine)
#   ./scripts/test.sh profile [case...] [--top 25] [--interval 100] [--save file.cpuprofile]
#                                the engine under the V8 profiler: the functions that cost most, by
#                                their own time and with what they call (scripts/profile.ts: which
#                                part of the engine to make quicker, and whether a change did)
#   ./scripts/test.sh keeper [course...] [--seeds 1,2] [--turns] [--class id] [--wind kn] [--speeds a,b,c,d,e] [-v]
#                                how the master holds a speed asked in steps: time to it, how far
#                                past, how well held, words to the braces, helm (scripts/keeper-bench.ts:
#                                before and after a change to the speed keeper or his tables)
#   ./scripts/test.sh escorts [plan...] [--seeds 1-20] [--damage umpires,real] [--escorts as-now,coordinated] [--jobs N]
#                                the first command's escorts as now and together under the commodore's orders,
#                                by the sloop's plans, seed by seed (scripts/escorts.ts; T71, the-escorts-together.md)
#   ./scripts/test.sh ways [trial...] [--seeds 1-8]
#                                a trial sailed by the master the normal way (par) and by its
#                                smart way or a candidate, side by side (scripts/ways.ts:
#                                docs/design/the-smart-way.md)
#   ./scripts/test.sh stages [--seeds 1-8] [-v]
#                                the hoy's trial by the normal way and by the intercept, stage by
#                                stage: up with her, the close work, the grapnels; touches counted
#                                (scripts/hoy-stages.ts: before and after a change to
#                                src/crew/alongside.ts)
#   ./scripts/test.sh slow [pattern...]
#                                run the tests and list the folders, files and tests that take
#                                longest (scripts/slow.ts)
#   ./scripts/test.sh counts [pattern...]
#                                how many tests there are, in all and in each folder, from the
#                                list vitest makes without running them (scripts/counts.ts; two
#                                or three seconds: the counts are kept by hand nowhere)
#   ./scripts/test.sh heap [pattern...]
#                                what each test file costs its worker in memory and time: the
#                                longest, the largest heaps, the files that raise a worker's peak,
#                                and whether live heap climbs from file to file (scripts/heapreport.py,
#                                test/support/heap-probe.ts). With no pattern it is a full suite: run
#                                it under the suite lock, `flock /tmp/ayp-suite.lock`
#   ./scripts/test.sh <pattern>...
#                                unit tests whose path matches a pattern
#
# Every run goes through the gate first (scripts/gate.sh): it asks a machine-wide count for the memory and cores
# it needs, starts at once if they fit beside what else is running on the machine, and otherwise waits its turn and
# says in one line what it waits for. `scripts/gate.sh status` shows who holds what. AYP_GATE=off switches it off.
#
# What a run prints is short and whole: every failure in full, the summary, and on the last line
# the verdict, "test.sh: PASSED" or "test.sh: FAILED (exit N)". A run ended before it was done (by the gate, which then
# begins it again, or by a time limit) says "test.sh: STOPPED", which is no verdict. Tests that passed or were skipped
# are not listed. So read it as it comes: piped through tail or grep it loses the failure or the
# verdict, and the run has to be made again. TEST_VERBOSE=1 prints every line.
set -euo pipefail
cd "$(dirname "$0")/.."

# The gate (scripts/gate.sh; tickets.md, T173 part 1): every run asks one machine-wide count for the memory and cores
# it needs, and waits its turn if they do not fit beside what the other sessions are running. This is what each kind
# of run asks, one argument to a line: a fixed amount (the type check, vitest's own process, a tool's one process),
# and for a run of tests from the fewest to the most workers it can use. The gate grants as many as fit just now
# (AYP_GATE_WORKERS). The figures are measured peaks (docs/review/performance-survey.md): the type check 0.75 GB warm
# and 1.3 GB cold, a worker 350 MB with its heap limit at 2,048 MB (vitest.config.ts; T173 part 6), vitest's own process
# 0.33 GB, a browser test 2.1 to 2.4 GB.
gate_needs() {
  local mode="${1:-all}" cores most least rest each=350 # megabytes a worker: WORKER_MB in vitest.config.ts
  cores="$(nproc)"
  least=$(( cores / 2 )); [ "$least" -le 4 ] || least=4; [ "$least" -ge 1 ] || least=1
  most=$(( cores * 6 / 10 )); [ "$most" -ge "$least" ] || most=$least
  # What a run is called in a waiting line: its first argument's name, and how many more there are.
  rest() {
    local first="${1:-}"; first="${first%/}"; first="${first##*/}"
    if [ $# -eq 0 ]; then echo ""; elif [ $# -eq 1 ]; then echo " $first"; else echo " $first and $(( $# - 1 )) more"; fi
  }
  case "$mode" in
    all | staged)
      local what="the full suite"; [ "$mode" = "all" ] || what="the staged run"
      printf '%s\n' --first --mb 1024 --cores 1 --workers "$least-$most" --mb-each "$each" --label "$what" ;;
    heap)
      if [ $# -le 1 ]; then printf '%s\n' --mb 384 --cores 1 --workers "$least-$most" --mb-each "$each" --label "the full suite, its heap measured"
      else printf '%s\n' --mb 384 --cores 1 --workers "1-$most" --mb-each "$each" --label "heap$(rest "${@:2}")"; fi ;;
    unit) printf '%s\n' --mb 384 --cores 1 --workers "$least-$most" --mb-each "$each" --label "every test" ;;
    check)
      # The files named, and not the options among them: -t "words" picks tests within the files.
      local named=() skip="" a files
      for a in "${@:2}"; do
        if [ -n "$skip" ]; then skip=""; elif [ "$a" = "-t" ]; then skip=1; elif [ "${a#-}" = "$a" ]; then named+=("$a"); fi
      done
      files=${#named[@]}; [ "$files" -le 4 ] || files=4; [ "$files" -ge 1 ] || files=1
      printf '%s\n' --quick --mb 1024 --cores 1 --workers "1-$files" --mb-each "$each" --label "check$(rest "${named[@]}")" ;;
    loop) printf '%s\n' --quick --mb 1024 --cores 1 --workers 1-4 --mb-each "$each" --label "the loop's tests" ;;
    smoke) printf '%s\n' --mb 1024 --cores 1 --workers "2-${SMOKE_WORKERS:-4}" --mb-each "$each" --label "the smoke set" ;;
    typecheck) printf '%s\n' --quick --mb 768 --cores 1 --label "the type check" ;;
    viz) printf '%s\n' --mb 2304 --cores 3 --label "the god view's browser test" ;;
    deck) # A browser to each worker: one, unless DECK_WORKERS says more (the test worker on the host). The card drawing, 1.5 GB at most (2026-12-25).
      [ "${DECK_GPU:-}" = "1" ] && each=1536 || each=2304
      printf '%s\n' --mb $(( each * ${DECK_WORKERS:-1} )) --cores $(( 3 * ${DECK_WORKERS:-1} )) --label "the deck's browser test" ;;
    site) printf '%s\n' --mb 2304 --cores 3 --label "the public site's browser test" ;;
    traffic | faults | release) ;; # reads a few small files
    whole) ;; # starts a job of its own, which asks the gate for each part of it
    escorts) ;; # asked for nothing here: the tool shares its games among workers and asks the gate itself (T173 part 4)
    golden | bench | profile | keeper | ways | stages | balance) printf '%s\n' --mb 640 --cores 1 --label "$mode$(rest "${@:2}")" ;;
    counts) printf '%s\n' --mb 384 --cores 1 --label "counts" ;;
    files) printf '%s\n' --mb 384 --cores 1 --workers "1-$most" --mb-each "$each" --label "files$(rest "${@:2}")" ;;
    guard) printf '%s\n' --quick-for 240 --mb 1024 --cores 1 --workers 1-4 --mb-each "$each" --label "the guard of a landing" ;;
    near) printf '%s\n' --mb 384 --cores 1 --workers "1-4" --mb-each "$each" --label "the tests near a change" ;;
    slow) printf '%s\n' --mb 384 --cores 1 --workers "1-$most" --mb-each "$each" --label "slow$(rest "${@:2}")" ;;
    trials) printf '%s\n' --mb 384 --cores 1 --workers "1-$most" --mb-each "$each" --label "the trials' tests" ;;
    command) printf '%s\n' --mb 384 --cores 1 --workers "1-$most" --mb-each "$each" --label "the order parser's tests" ;;
    live | live-model) printf '%s\n' --mb 384 --cores 1 --workers "1-$most" --mb-each "$each" --label "the order parser's tests, live" ;;
    *) # The patterns as they were typed: a folder's name alone ("orders") says less than its path.
      # Test files named one by one need no more workers than there are files; a folder may use what there is.
      local named=$# a; for a in "$@"; do [ -f "$a" ] || named=$most; done; [ "$named" -ge "$most" ] || most=$named
      if [ $# -eq 1 ]; then printf '%s\n' --mb 384 --cores 1 --workers "1-$most" --mb-each "$each" --label "tests $1"
      else printf '%s\n' --mb 384 --cores 1 --workers "1-$most" --mb-each "$each" --label "tests $1 and $(( $# - 1 )) more"; fi ;;
  esac
}
# The tree this checkout stands on, when nothing in it is uncommitted; else nothing, and it fails.
clean_tree() {
  [ -z "${SMOKE_LIST:-}" ] && [ -z "$(git status --porcelain 2> /dev/null || echo '?')" ] && git rev-parse 'HEAD^{tree}' 2> /dev/null
}
# The smoke set is run by hand and then again by `coord land`: 600 s of work each time. Passed on this very tree, it is
# not run again. Before the gate, so that nothing waits for it.
if [ "${1:-}" = "smoke" ] && [ $# -eq 1 ] && [ -f .tsbuildinfo/smoke-passed ] && tree="$(clean_tree)" && [ "$tree" = "$(cat .tsbuildinfo/smoke-passed)" ]; then
  echo "The smoke set and the type check have passed on this very tree already ($(date -r .tsbuildinfo/smoke-passed '+%H:%M')): not run again."
  echo "test.sh: PASSED"
  exit 0
fi
if [ "${1:-}" = "--gate-needs" ]; then gate_needs "${@:2}"; exit; fi # for testing what each kind of run asks
if [ "${1:-}" = "--gate-run" ]; then
  # A command run under the gate as a run of that kind would be: ./scripts/test.sh --gate-run <kind and its arguments> -- <command>
  kind=(); shift
  while [ $# -gt 0 ] && [ "$1" != "--" ]; do kind+=("$1"); shift; done
  mapfile -t asked < <(gate_needs "${kind[@]}")
  exec scripts/gate.sh "${asked[@]}" "$@"
fi
if [ "${1:-}" = "--gated" ]; then
  shift
elif [ "${1:-}" != "--rpc-check" ] && [ "${1:-}" != "--quiet" ]; then
  # Through the gate, and then this script again. A run started by a job that holds the gate (a test that runs this
  # script, inside the suite) passes straight through with its fewest workers.
  mapfile -t asked < <(gate_needs "$@")
  # A kind of run that asks for nothing goes on ungated: its tool asks the gate itself.
  if [ "${#asked[@]}" -gt 0 ]; then exec scripts/gate.sh "${asked[@]}" -- "$0" --gated "$@"; fi
fi

if [ ! -d node_modules ]; then
  echo "Installing dependencies..."
  npm install --no-audit --no-fund
fi

# Run vitest. A run whose only fault is vitest's own "Timeout calling onTaskUpdate" counts as a
# pass: every test and file passed, and every unhandled error it reports is that timeout. The
# worker waits a fixed minute (not configurable) for vitest's main process to acknowledge a
# progress message, and a test that computes for over a minute without a break, as the longest do
# when other sessions' suites share the machine, leaves it unanswered. Any other unhandled error
# still fails the run.
vitest() {
  local log status
  log="$(mktemp)"
  set +e
  # What a test logs is printed only if it fails, unless the logs are the point (LOGS=1: the order
  # parser's scorecard in `command` and `live`) or every line is asked for.
  local silent=(--silent=passed-only)
  if [ "${LOGS:-}" = "1" ] || [ "${TEST_VERBOSE:-}" = "1" ]; then silent=(); fi
  # As many workers as the gate granted this run (vitest starts every worker it may use at once).
  local workers=()
  if [ -n "${AYP_GATE_WORKERS:-}" ]; then workers=(--maxWorkers="$AYP_GATE_WORKERS"); fi
  # VITEST_BIN names a stand-in, for test/scripts/test-sh.test.ts.
  "${VITEST_BIN:-node_modules/.bin/vitest}" run "${silent[@]}" "${workers[@]}" "$@" 2>&1 | tee "$log" | quiet
  status=${PIPESTATUS[0]}
  set -e
  if [ "$status" -ne 0 ] && only_rpc_timeouts "$log"; then
    echo "All tests passed; the only errors were vitest's RPC timeouts on a loaded machine (onTaskUpdate). Treated as a pass."
    status=0
  fi
  [ "$status" -eq 0 ] || failed_files="$failed_files $(failures < "$log" | head -20 | tr '\n' ' ')"
  failed_files="${failed_files# }" failed_files="${failed_files% }"
  rm -f "$log"
  return "$status"
}

# True if the vitest output in $1 shows no failed test or file, and its unhandled errors are all onTaskUpdate timeouts.
only_rpc_timeouts() {
  local errors timeouts
  grep -qE '^ *(Tests|Test Files) .*[0-9]+ failed' "$1" && return 1
  grep -qE '^ *Tests +[0-9]+ passed' "$1" || return 1
  errors="$(grep -oE '^ *Errors +[0-9]+' "$1" | grep -oE '[0-9]+$' || echo 0)"
  timeouts="$(grep -c 'Timeout calling "onTaskUpdate"' "$1" || true)"
  [ "$errors" -gt 0 ] && [ "$errors" -eq "$timeouts" ]
}

# Vitest's report on stdin, cut to what is worth reading: no line for a test or a file that passed
# or was skipped, no colour codes, no banner, never two blank lines together. Failures are whole.
quiet() {
  if [ "${TEST_VERBOSE:-}" = "1" ]; then cat; return; fi
  awk '
    BEGIN { blank = 1 }
    { gsub(/\033\[[0-9;]*m/, "") }
    /^[ \t]*(✓|↓) / || /^ RUN / || /^[ \t]*Start at / { next }
    /^[ \t]*$/ { if (!blank) print ""; blank = 1; next }
    { blank = 0; print; fflush() }
  '
}

# The type check, of the game and of its pages (the god view, the deck, the scene): all, whatever the first finds.
# By TypeScript 7, whose checker is a native program (`typescript7` in package.json, beside the old one): 3.4 s cold
# and 1.3 s with nothing changed, against 33 s and 7 s for TypeScript 5.9 on the same loaded machine, in half the memory
# (decisions.md, 2026-12-25). Where it is not installed yet, the old one serves.
# Incremental: each checkout keeps what tsc learnt last time in .tsbuildinfo/ (gitignored); the names end in 7, for the
# two compilers cannot read each other's. tsc is called directly, not through npx, which holds a second node process of
# about 90 MB for each call. TSC names another compiler, for test/scripts/test-sh.test.ts.
typecheck() {
  local status=0 tsc="${TSC:-}" info=.tsbuildinfo of=""
  if [ -z "$tsc" ]; then
    if [ -x node_modules/typescript7/bin/tsc ]; then tsc=node_modules/typescript7/bin/tsc of=7; else tsc=node_modules/.bin/tsc; fi
  fi
  mkdir -p "$info"
  "$tsc" --noEmit --incremental --tsBuildInfoFile "$info/game$of.tsbuildinfo" || status=1
  "$tsc" -p tools/viz --incremental --tsBuildInfoFile "$info/viz$of.tsbuildinfo" || status=1
  "$tsc" -p tools/deck --incremental --tsBuildInfoFile "$info/deck$of.tsbuildinfo" || status=1
  "$tsc" -p tools/scene --noEmit --incremental --tsBuildInfoFile "$info/scene$of.tsbuildinfo" || status=1
  if [ "$status" -eq 0 ]; then echo "Types: no errors"; else echo "Types: errors, above"; fi
  return "$status"
}

# The type check and the tests at once, the type check's report after the tests'. It fails if
# either does; type errors do not stop the tests, so a red step shows both.
together() {
  local types pid tests=0 typed=0
  types="$(mktemp)"
  typecheck > "$types" 2>&1 &
  pid=$!
  vitest "$@" || tests=$?
  wait "$pid" || typed=$?
  cat "$types"
  rm -f "$types"
  [ "$typed" -eq 0 ] || failed_files="${failed_files:+$failed_files }types"
  if [ "$tests" -ne 0 ]; then return "$tests"; fi
  return "$typed"
}

# A part of the staged run, its output held back until it is judged. Main may have a fault that no run has found yet; the first
# batch to run that test would fail by it, and coord would eject a landing that had no part in it. So what fails is run on main
# too, and what fails there is main's: written down as a fault, and not called FAIL here, which is the word coord reads. ON_MAIN
# names a stand-in, for test/scripts/test-sh.test.ts.
judged() {
  local out status=0 red mains=() left f
  out="$(mktemp)"
  "$@" > "$out" 2>&1 || status=$?
  mapfile -t red < <(failures < "$out")
  if [ "$status" -ne 0 ] && [ "${#red[@]}" -gt 0 ] && [ "${#red[@]}" -le 20 ]; then
    mapfile -t mains < <(${ON_MAIN:-node scripts/whole.ts --on-main} "${red[@]}" | grep . || true)
    for f in "${mains[@]}"; do sed -i "s#^ *FAIL  *$f#MAIN'S FAULT, not this batch's: $f#" "$out"; done
    left="$(failures < "$out" | tr '\n' ' ')"
    if [ "${#mains[@]}" -gt 0 ]; then
      if [[ " $failed_files " == *" types "* ]]; then left+="types"; fi
      failed_files="${left% }"
      [ -n "$failed_files" ] || { status=0; echo "What failed, above, fails on main too (./scripts/test.sh faults): it is held against no landing." >> "$out"; }
    fi
  fi
  cat "$out"
  rm -f "$out"
  return "$status"
}

# The smoke list's test files, one per line: each entry a path or a glob, anything after a "#" a comment. An entry
# that matches no file fails the list, named on stderr, so a stale list is mended rather than run short.
smoke_files() {
  local list="$1" line entry matches status=0
  if [ ! -f "$list" ]; then echo "test.sh smoke: no smoke list at $list" >&2; return 2; fi
  while IFS= read -r line || [ -n "$line" ]; do
    entry="${line%%#*}"
    entry="${entry#"${entry%%[![:space:]]*}"}"
    entry="${entry%"${entry##*[![:space:]]}"}"
    [ -n "$entry" ] || continue
    matches="$(compgen -G "$entry" || true)"
    if [ -z "$matches" ]; then
      echo "test.sh smoke: $list names $entry, which matches no file. Mend the list." >&2
      status=2
    else
      printf '%s\n' "$matches"
    fi
  done < "$list"
  return "$status"
}

# The last line of a run of tests: what came of it, in the same words every time.
left_out="" # how many of the files named to a check were not run
failed_files="" # what failed, as far as is known: test files, and "types"
ended() { # for the runs log: a run the gate let through has ended (scripts/gate.sh, `note`)
  local status="$1" log="${RUNS_LOG:-}" load="" u n s i w q r t _
  [ -n "$run_id" ] || return 0
  [ -n "$log" ] || log="$(git rev-parse --path-format=absolute --git-common-dir)/ayp-runs.log"
  # The processors' time, at work and in all, as the gate notes it when a job starts.
  if { read -r _ u n s i w q r t _ < /proc/stat; } 2> /dev/null; then load="$(( u + n + s + q + r + t ))/$(( u + n + s + i + w + q + r + t ))"; fi
  { printf 'end\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$(date +%s%3N)" "$run_id" "${PWD##*/}" "$kind_of_run" "$status" "$(( $(date +%s%3N) - began_at ))" "$failed_files" "$load" >> "$log"; } 2> /dev/null || true
}
# The test files that failed, in vitest's report on stdin.
failures() { sed 's/\x1b\[[0-9;]*m//g' | { grep -oE '^ *FAIL +[^ ]+\.test\.ts' || true; } | awk '{ print $2 }' | sort -u; }
# Bash gives a script ended by a signal the status of the last command that finished, mostly 0. So a run has passed only if it
# came to its end, which sets `finished`; and 130 and 143 are a part of the run ended by such a signal.
finished=""
came_to() { # what came of the run, from its exit status: that status, or "stopped"
  if { [ "$1" -eq 0 ] && [ -z "$finished" ]; } || [ "$1" -eq 130 ] || [ "$1" -eq 143 ]; then echo stopped; else echo "$1"; fi
}
verdict() {
  local status=$?
  status="$(came_to "$status")"
  ended "$status"
  if [ "$status" = "stopped" ]; then echo "test.sh: STOPPED before it was done. It has neither passed nor failed."
  elif [ "$status" -eq 0 ]; then echo "test.sh: PASSED${left_out:+, $left_out of the files named left to staging}"; else echo "test.sh: FAILED (exit $status)"; fi
}

if [ "${1:-}" = "--rpc-check" ]; then only_rpc_timeouts "$2"; exit; fi # for testing the rule on a saved log
if [ "${1:-}" = "--failed-files" ]; then failures; exit; fi # for testing it on a saved report
if [ "${1:-}" = "--quiet" ]; then quiet; exit; fi # for testing the cut on a saved report

mode="${1:-all}"
run_id="${AYP_GATE_RUN:-}" began_at="$(date +%s%3N)" kind_of_run="$mode"
unset AYP_GATE_RUN # a run inside this one is not counted apart
[[ "$mode" != */* ]] || kind_of_run="tests" # files or a folder named
case "$mode" in
  golden | bench | profile | keeper | ways | stages | slow | counts | escorts | heap | traffic | whole | faults | release) trap 'ended "$(came_to "$?")"' EXIT ;;
  check)
    if [ $# -lt 2 ]; then
      echo "usage: ./scripts/test.sh check <test file>...   (the type check and the tests named, in one call)" >&2
      exit 2
    fi
    trap verdict EXIT
    ;;
  files)
    if [ $# -lt 2 ]; then
      echo "usage: ./scripts/test.sh files <test file>...   (the test files named, those in this tree)" >&2
      exit 2
    fi
    trap verdict EXIT
    ;;
  *) trap verdict EXIT ;;
esac
case "$mode" in
  all)
    together
    ;;
  staged)
    # Of the tests that what is staged can break (scripts/affected.ts; all of them, when it cannot tell), the quick ones with the
    # type check, and then the slower ones nearest the change (scripts/quick.ts). The whole run finds what these let through.
    on="${STAGED_ON:-main}"
    picked="$(${AFFECTED:-node scripts/affected.ts} "$on")" || picked="all" # AFFECTED names a stand-in, for the tests
    if [ -z "$picked" ] || [ "$picked" = "all" ]; then picked="$(find test -name '*.test.ts' | sort)"; fi
    echo "$(wc -l <<< "$picked") test files can be broken by what is staged, of $(find test -name '*.test.ts' | wc -l)."
    parts="$(node scripts/quick.ts "$on" <<< "$picked")"
    mapfile -t first < <(sed '/^--$/,$d' <<< "$parts")
    mapfile -t rest < <(sed '1,/^--$/d' <<< "$parts")
    if [ "${#first[@]}" -gt 0 ]; then
      judged together "${first[@]}" || { status=$?; echo "A quick test failed, or the types. The slower ones were not run."; exit "$status"; }
      if [ "${#rest[@]}" -gt 0 ]; then judged vitest "${rest[@]}"; fi
    elif [ "${#rest[@]}" -gt 0 ]; then
      judged together "${rest[@]}"
    else
      typecheck || { failed_files=types; exit 1; }
    fi
    ;;
  part) # of the whole run: scripts/whole.ts
    vitest "${@:2}"
    ;;
  whole) node scripts/whole.ts "${@:2}" ;;
  faults)
    node scripts/faults.ts "${@:2}"
    # If main has moved they are looked at again, in the background: the last mend of a night has no landing after it to do so.
    node scripts/whole.ts --if-due
    ;;
  release) node scripts/whole.ts --release "${@:2}" ;;
  loop)
    export PART_OF_FILES=1
    named="$(node scripts/loop.ts)" || exit 2
    [ -n "$named" ] || exit 2
    mapfile -t files <<< "$named"
    printf '  %s\n' "${files[@]}"
    if [ "${2:-}" = "--list" ]; then trap - EXIT; exit 0; fi
    together "${files[@]}"
    ;;
  check)
    # No more workers than files named (at most 4): the gate is asked for that many (gate_needs).
    if [ "${2:-}" = "--whole" ]; then together "${@:3}"
    else
      # A minute of the files named (scripts/check.ts): what it leaves out is said on stderr, a file to a line.
      said="$(mktemp)"
      picked="$(node scripts/check.ts "${@:2}" 2> "$said")" || { cat "$said" >&2; rm -f "$said"; exit 2; }
      cat "$said" >&2
      left_out="$(sed -n '/left to staging/,$p' "$said" | grep -c '^  ' || true)"; [ "$left_out" != 0 ] || left_out=""
      rm -f "$said"
      mapfile -t files <<< "$picked"
      if [[ " ${files[*]} " =~ \ -t\ |\.test\.ts:[0-9] ]]; then export PART_OF_FILES=1; fi
      together "${files[@]}"
    fi
    ;;
  smoke)
    list="${SMOKE_LIST:-test/smoke.txt}"
    smoke="$(smoke_files "$list")" || exit 2
    mapfile -t files <<< "$smoke"
    # Four workers unless SMOKE_WORKERS says otherwise: sessions run it outside the suite lock, beside the staging
    # suite and each other, and four took the list in about a minute (docs/review/smoke-set.md).
    echo "Smoke: the type check, then ${#files[@]} test files from $list"
    typecheck || exit 1 # a few seconds: with a type wrong there is no use in a minute of tests
    vitest "${@:2}" "${files[@]}"
    if tree="$(clean_tree)" && [ $# -eq 1 ]; then mkdir -p .tsbuildinfo; printf '%s\n' "$tree" > .tsbuildinfo/smoke-passed; fi
    ;;
  files)
    present=()
    for f in "${@:2}"; do
      if [ -e "$f" ]; then present+=("$f"); else echo "Not in this tree, skipped: $f"; fi
    done
    if [ "${#present[@]}" -eq 0 ]; then
      echo "None of the files named is in this tree: nothing to run."
    else
      vitest "${present[@]}"
    fi
    ;;
  near | guard)
    asked=("${@:2}")
    if [ "$mode" = "guard" ]; then
      typecheck || { failed_files=types; exit 1; } # a few seconds: with a type wrong there is no use in a minute of tests
      asked=("${GUARD_SECONDS:-60}" --strict)
    fi
    # The choice is said on stderr as it is made; the files come back on stdout.
    chosen="$(npx tsx scripts/near.ts "${asked[@]}")"
    if [ -z "$chosen" ]; then
      echo "No test is near the change that fits the time: nothing to run."
    elif [[ " ${*:2} " == *" --list "* ]]; then
      printf '%s\n' "$chosen"
    else
      mapfile -t files <<< "$chosen"
      vitest "${files[@]}"
    fi
    # Once in twelve hours at most, and only if something has got worse: where work is held up.
    [ "$mode" != "guard" ] || [ -z "$run_id" ] || node scripts/traffic.ts --jams --seldom 2> /dev/null || true
    # The faults that stand on main, and the whole run started if it is due: nobody need remember it.
    [ "$mode" != "guard" ] || [ -z "$run_id" ] || { node scripts/faults.ts --brief; node scripts/whole.ts --if-due; } || true
    ;;
  traffic) node scripts/traffic.ts "${@:2}" ;;
  unit)
    vitest
    ;;
  typecheck)
    typecheck || { failed_files=types; exit 1; }
    ;;
  viz)
    npx vite build --config tools/viz/vite.config.ts --logLevel warn
    VIZ_E2E=1 vitest --maxWorkers=1 test/viz/e2e.test.ts
    ;;
  deck)
    npx vite build --config tools/deck/vite.config.ts --logLevel warn
    # The scenes too, once and first: each game that a test starts would build pages older than their source, two of them at a time.
    npx vite build --config tools/scene/vite.config.ts --logLevel warn
    named=("${@:2}"); [ ${#named[@]} -gt 0 ] || named=(test/deck/e2e test/deck/fine-e2e.test.ts)
    DECK_E2E=1 vitest --maxWorkers="${DECK_WORKERS:-1}" "${named[@]}"
    ;;
  site)
    # The live site needs no building.
    [ -n "${SITE_URL:-}" ] || npm run --silent site:build
    SITE_E2E=1 vitest --maxWorkers=1 test/site "${@:2}"
    ;;
  trials)
    vitest test/trials
    ;;
  command)
    LOGS=1 vitest test/command
    ;;
  golden)
    npx tsx scripts/golden.ts "${@:2}"
    ;;
  orders-table)
    # Every state against every order (docs/design/orders-as-aims.md, A6), in six parts; what follows goes to each: --state, --order, -v.
    out=$(mktemp -d)
    for k in 1 2 3 4 5 6; do
      scripts/gate.sh --mb 500 --cores 1 --label "orders table $k/6" -- bash -c 'npx tsx scripts/order-table.ts boats "$0/6" "${@}" && for t in anchors sail sweeps guns shore; do npx tsx scripts/order-table.ts $t "$0/6" "${@}"; done' "$k" "${@:2}" > "$out/$k.txt" 2>&1 &
    done
    wait
    sort "$out"/*.txt | grep -v "^count"
    grep -h -v "^count" "$out"/*.txt | cut -d' ' -f1 | sort | uniq -c
    ;;
  bench)
    npx tsx scripts/bench.ts "${@:2}"
    ;;
  profile)
    npx tsx scripts/profile.ts "${@:2}"
    ;;
  keeper)
    npx tsx scripts/keeper-bench.ts "${@:2}"
    ;;
  ways)
    npx tsx scripts/ways.ts "${@:2}"
    ;;
  escorts)
    npx tsx scripts/escorts.ts "${@:2}"
    ;;
  stages)
    npx tsx scripts/hoy-stages.ts "${@:2}"
    ;;
  balance)
    npx tsx scripts/balance.ts "${@:2}"
    ;;
  slow)
    report="$(mktemp --suffix=.json)"
    status=0
    npx vitest run ${AYP_GATE_WORKERS:+--maxWorkers="$AYP_GATE_WORKERS"} --reporter=json --outputFile="$report" "${@:2}" > /dev/null 2>&1 || status=$?
    npx tsx scripts/slow.ts "$report"
    rm -f "$report"
    [ "$status" -eq 0 ] || echo "The run itself failed (exit $status): ./scripts/test.sh unit shows why."
    finished=1
    exit "$status"
    ;;
  heap)
    log="$(mktemp --suffix=.jsonl)"
    status=0
    HEAP_LOG="$log" NODE_OPTIONS="${NODE_OPTIONS:-} --expose-gc" node_modules/.bin/vitest run ${AYP_GATE_WORKERS:+--maxWorkers="$AYP_GATE_WORKERS"} --silent=true "${@:2}" > /dev/null 2>&1 || status=$?
    python3 scripts/heapreport.py "$log"
    echo "The probe's log: $log"
    [ "$status" -eq 0 ] || echo "The run itself failed (exit $status): ./scripts/test.sh unit shows why."
    finished=1
    exit "$status"
    ;;
  counts)
    list="$(mktemp --suffix=.json)"
    status=0
    npx vitest list --json="$list" "${@:2}" > /dev/null || status=$?
    if [ "$status" -eq 0 ]; then npx tsx scripts/counts.ts "$list" || status=$?; fi
    rm -f "$list"
    finished=1
    exit "$status"
    ;;
  live)
    LOGS=1 LIVE_JEV=1 vitest test/command test/cli/lieutenant-jev.test.ts
    ;;
  live-model)
    LOGS=1 LIVE_GM=1 vitest test/command
    ;;
  *)
    vitest "$@"
    ;;
esac
finished=1
