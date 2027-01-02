#!/usr/bin/env bash
# The gate: one machine-wide count of memory and cores that every heavy job asks before it starts
# (docs/design/tickets.md, T173 part 1; docs/review/performance-survey.md, option 1).
#
#   scripts/gate.sh [--mb N] [--cores N] [--workers MIN-MAX --mb-each N] [--background | --last | --last-for SECONDS | --first | --quick | --quick-for SECONDS] [--label "words"] -- <command> [args...]
#   scripts/gate.sh status
#
# Why: several sessions work this repository on one machine, and each starts type checks, test runs, browser tests,
# sail tables and fight measures when it likes. Together they have filled the machine's memory and tripled the time
# of the suite on staging. A job run through the gate says what it needs. If that fits beside what is running, it
# starts at once; if not, it waits its turn, and says once what it waits for.
#
# How: the budget is cut into slots, one lock file each under $GATE_DIR: a memory slot is 128 MB, a core slot one
# core. A job takes as many of each as it needs with flock(1), and then this script becomes the command (exec), which
# inherits the locks, and so does every process the command starts. The kernel lets go of a lock when the last
# process holding it ends, however it ends. So a killed job never leaves the count wrong; a signal sent to the gate
# reaches the job itself; and if a job's main process is killed while its workers live on, what they hold stays
# counted until they too are gone (`status` names such processes).
#
#   --mb N, --cores N        what the command needs whatever its workers (default 256 MB, 1 core)
#   --workers MIN-MAX        the command can use from MIN to MAX workers, each needing --mb-each MB and one core. It is
#   --mb-each N              given as many as fit just now, and waits only if MIN do not; the number is in
#                            AYP_GATE_WORKERS for the command to read
#   --background             work that can wait (a sail table, a fight measure): see the rules
#   --last                   work that nobody waits for (the whole run of the tests, a part at a time): see the rules
#   --last-for N             the same for N seconds of waiting, and then a turn in the ordinary line
#   --first                  the job that all the others wait for (the suite on staging): see the rules
#   --quick                  a job of seconds that somebody waits for (a red or green step, the type check): see the rules
#   --label "words"          what to call the job in a waiting line and in `status`
#
# Rules:
# - A job that fits starts at once, beside whatever is running: a check step does not wait behind a sail table.
# - A large job (GATE_LARGE_MB or more) does not overtake a large job that has waited longer. Small jobs pass.
# - Part of the budget is kept for small jobs: GATE_SMALL_MB of the memory, which a large job never takes, and
#   GATE_SMALL_CORES cores more than the machine has, which only a small job may take (a small job is short, and
#   too many jobs for the cores only slows them; too many for the memory stops them). A small job takes what is kept
#   first. So a check step starts beside a suite and a sail table that have taken all they may.
# - The last of what is kept for small jobs, GATE_QUICK_MB and GATE_QUICK_CORES, is a lane for jobs marked --quick, the
#   express lane of a shop: a quick job waits there behind other quick ones and behind nothing else. (Small is not quick.
#   On 2026-12-27 golden runs and played nights, one core each and minutes long, filled all that was kept for small
#   jobs, and a check of two seconds waited over two minutes behind them.)
# - Nobody need know beforehand whether a job is quick: whoever thinks so tries, and the clock says (the user, 2026-12-27).
#   A quick job still running GATE_QUICK_SECONDS after it began gives up the lane. If there is room for it in the ordinary
#   line it goes on where it is, and nothing is lost. If not, it is stopped, waits its turn there, and begins again. The
#   same command from the same folder then goes straight to the ordinary line for two hours, and after that is tried again.
# - A background job takes only as many workers as leave room for a suite on its fewest workers (GATE_SUITE_MB,
#   GATE_SUITE_CORES), so that the suite on staging, which every landing waits for, need not wait for a table. Its
#   fewest workers it takes regardless.
# - A job marked --last is background work, and goes behind everything else: it does not start while any other job waits,
#   large or small, whether or not there is room for both. It starts only if GATE_FREE_CORES of the machine's cores (2) stay free
#   beside it, takes nothing of what is kept for small jobs, and while it waits it holds back nobody. Such work comes in
#   parts of a few minutes, for what has once started is not stopped. (On 2027-01-01 the first whole run in the background took its next
#   part the moment the last was done, and a render and a build waited behind it for an hour.)
#   What gives way to everybody can wait for ever, so --last-for sets a term to it. After that the job stands in the line of the large
#   jobs, whatever its size: those already there go before it, and those that come later do not. It still leaves the two cores free.
# - While a job marked --first waits, no large job starts before it, and a small one has only what is kept for small
#   jobs. (A run of three workers counts as small. On 2026-12-25 such runs, one after another, kept the suite on
#   staging waiting ten minutes at a time, and every landing with it.)
# - Whatever the count says, a job waits while starting it would leave the machine under GATE_MARGIN_MB of available
#   memory (MemAvailable in /proc/meminfo: the sessions themselves and anything run outside the gate are not counted).
#   With nothing else holding the gate there is nothing to wait for, and it starts.
# - A job that asks for more than the whole budget is given the whole budget: it runs alone.
# - A command started by a job that holds the gate (AYP_GATE_HELD is set) passes straight through with its fewest
#   workers: the job that holds the gate has answered for it. AYP_GATE=off passes everything through, with the most.
#
# The environment may set: GATE_DIR (/tmp/ayp-gate), GATE_MB (the machine's memory less 3 GB for the sessions and
# the desktop), GATE_CORES (every core), GATE_MARGIN_MB (1024), GATE_LARGE_MB (1536), GATE_SMALL_MB (1536),
# GATE_SMALL_CORES (4), GATE_QUICK_MB (1408, one check of one file) and GATE_QUICK_CORES (2),
# GATE_QUICK_SECONDS (60), GATE_FREE_CORES (2), GATE_SUITE_MB (2624) and GATE_SUITE_CORES (5), GATE_POLL (seconds between tries, 2), and
# for tests GATE_AVAILABLE_MB (in place of the machine's own figure).
set -uo pipefail

SLOT_MB=128
dir="${GATE_DIR:-/tmp/ayp-gate}"
poll="${GATE_POLL:-2}"
margin="${GATE_MARGIN_MB:-1024}"
large="${GATE_LARGE_MB:-1536}"

total_mb() { awk '/^MemTotal:/ { print int($2 / 1024) }' /proc/meminfo; }
available_mb() {
  if [ -n "${GATE_AVAILABLE_MB:-}" ]; then echo "$GATE_AVAILABLE_MB"; else awk '/^MemAvailable:/ { print int($2 / 1024) }' /proc/meminfo; fi
}
budget_mb="${GATE_MB:-$(( $(total_mb) - 3072 ))}"
[ "$budget_mb" -ge "$SLOT_MB" ] || budget_mb=$SLOT_MB
budget_cores="${GATE_CORES:-$(nproc)}"
mem_slots=$(( budget_mb / SLOT_MB ))
# What is kept for small jobs: the last of the memory slots, and core slots beyond the machine's own.
small_slots=$(( ${GATE_SMALL_MB:-1536} / SLOT_MB ))
[ "$small_slots" -lt "$mem_slots" ] || small_slots=0
large_slots=$(( mem_slots - small_slots ))
small_cores="${GATE_SMALL_CORES:-4}"
core_slots=$(( budget_cores + small_cores ))
# Of those, the lane for quick jobs: the very last slots, never more than all that is kept.
quick_slots=$(( (${GATE_QUICK_MB:-1408} + SLOT_MB - 1) / SLOT_MB )); [ "$quick_slots" -le "$small_slots" ] || quick_slots=$small_slots
quick_seconds="${GATE_QUICK_SECONDS:-60}"
quick_cores="${GATE_QUICK_CORES:-2}"; [ "$quick_cores" -le "$small_cores" ] || quick_cores=$small_cores
# Room for a suite on its fewest workers, which a background job leaves.
suite_slots=$(( (${GATE_SUITE_MB:-2624} + SLOT_MB - 1) / SLOT_MB ))
suite_cores="${GATE_SUITE_CORES:-5}"
free_cores="${GATE_FREE_CORES:-2}" # left by a job marked --last

plural() { if [ "$1" -eq 1 ]; then echo "$1 $2"; else echo "$1 $2s"; fi; }

# Every job holding the gate, one line each: "label (N MB, N cores, folder)". A holder's note is $dir/holders/<pid>;
# a note whose process has gone is removed.
holders() {
  local f pid label mb cores cwd
  for f in "$dir"/holders/*; do
    [ -e "$f" ] || continue
    pid="${f##*/}"
    if ! kill -0 "$pid" 2> /dev/null; then rm -f "$f"; continue; fi
    IFS=$'\t' read -r label mb cores cwd < "$f" || continue
    echo "$label ($mb MB, $(plural "$cores" core), ${cwd##*/})"
  done
}
held_totals() {
  local f pid mb cores sum_mb=0 sum_cores=0
  for f in "$dir"/holders/*; do
    [ -e "$f" ] || continue
    pid="${f##*/}"
    kill -0 "$pid" 2> /dev/null || continue
    IFS=$'\t' read -r _ mb cores _ < "$f" || continue
    # In whole slots, as it is held.
    sum_mb=$(( sum_mb + (mb + SLOT_MB - 1) / SLOT_MB * SLOT_MB )); sum_cores=$(( sum_cores + cores ))
  done
  echo "$sum_mb $sum_cores"
}

# How many slots of a kind ("mem" or "core") are locked just now: each is tried, and let go at once if it was free.
locked() {
  local kind="$1" f fd n=0
  for f in "$dir"/slots/"$kind".*; do
    [ -e "$f" ] || continue
    exec {fd}>> "$f"
    flock -n "$fd" || n=$(( n + 1 ))
    exec {fd}>&-
  done
  echo "$n"
}

if [ "${1:-}" = "status" ]; then
  mkdir -p "$dir/holders" "$dir/slots"
  exec {mutex}>> "$dir/mutex"; flock "$mutex"
  mb=$(( $(locked mem) * SLOT_MB )) cores=$(locked core)
  read -r said_mb said_cores <<< "$(held_totals)"
  echo "gate: $mb of $budget_mb MB and $cores of $budget_cores cores held; the machine has $(available_mb) MB available"
  holders | sed 's/^/  /'
  if [ "$mb" -gt "$said_mb" ] || [ "$cores" -gt "$said_cores" ]; then
    # More is locked than the jobs above account for: processes that a job left behind when its main process ended.
    echo "  left behind by jobs that have ended, and still holding their share:"
    find /proc/[0-9]*/fd -lname "$dir/slots/*" 2> /dev/null | cut -d/ -f3 | sort -un | while read -r pid; do
      [ -e "$dir/holders/$pid" ] && continue
      echo "    pid $pid: $(tr '\0' ' ' < "/proc/$pid/cmdline" 2> /dev/null | cut -c1-100)"
    done
  fi
  exit 0
fi

need_mb=256 need_cores=1 workers_min=0 workers_max=0 mb_each=0 label="" background="" last="" last_for="" turn="" first="" quick=""
while [ $# -gt 0 ] && [ "$1" != "--" ]; do
  case "$1" in
    --mb) need_mb="$2"; shift 2 ;;
    --cores) need_cores="$2"; shift 2 ;;
    --workers) workers_min="${2%-*}"; workers_max="${2#*-}"; shift 2 ;;
    --mb-each) mb_each="$2"; shift 2 ;;
    --background) background=1; shift ;;
    --last) background=1 last=1; shift ;;
    --last-for) background=1 last=1 last_for="$2"; shift 2 ;;
    --first) first=1; shift ;;
    --quick) quick=1; shift ;;
    --quick-for) quick=1 quick_seconds="$2"; shift 2 ;; # with longer in the lane than the rest have
    --label) label="${2//[$'\t\n']/ }"; shift 2 ;;
    *) echo "gate: no such option: $1" >&2; exit 2 ;;
  esac
done
if [ "${1:-}" != "--" ] || [ $# -lt 2 ]; then
  echo "usage: scripts/gate.sh [--mb N] [--cores N] [--workers MIN-MAX --mb-each N] [--background | --last | --last-for SECONDS | --first | --quick | --quick-for SECONDS] [--label words] -- <command>...   |   scripts/gate.sh status" >&2
  exit 2
fi
shift
[ -n "$label" ] || label="$1"

# The runs log (scripts/traffic.ts, `./scripts/test.sh traffic`): a line, its fields parted by tabs, for each job as it starts
# and for each quick job that runs over; test.sh adds one as it ends. In the repository's shared .git, for every worktree.
# A gate of a test's own (GATE_DIR) keeps none, unless RUNS_LOG names it. Nothing fails for want of it.
runs_log="${RUNS_LOG:-}"
[ -n "$runs_log" ] || [ -n "${GATE_DIR:-}" ] || runs_log="$(git rev-parse --path-format=absolute --git-common-dir 2> /dev/null || true)"
[ -z "$runs_log" ] || [ -n "${RUNS_LOG:-}" ] || runs_log="$runs_log/ayp-runs.log"
unset AYP_GATE_RUN # a job inside another is not counted apart
note() { # note <kind> <fields after the job's name>...
  [ -n "$runs_log" ] || return 0
  local line="$1" f at; at="$(date +%s%3N)"
  for f in "$at" "$run_id" "${PWD##*/}" "$label" "${@:2}"; do line+=$'\t'"${f//[$'\t\n']/ }"; done
  { printf '%s\n' "$line" >> "$runs_log"; } 2> /dev/null || true
}
# The processors' time since the machine started, at work and in all, in hundredths of a second: from one line to the next, how
# busy the machine was (scripts/agents.ts, `busy`).
processors() {
  local u n s i w q r t _
  { read -r _ u n s i w q r t _ < /proc/stat; } 2> /dev/null && echo "$(( u + n + s + q + r + t ))/$(( u + n + s + i + w + q + r + t ))" || true
}
run_id="$(date +%s%N).$$"

# Already answered for, or switched off: straight through.
if [ -n "${AYP_GATE_HELD:-}" ]; then
  [ "$workers_max" -gt 0 ] && export AYP_GATE_WORKERS="$workers_min"
  exec "$@"
fi
if [ "${AYP_GATE:-}" = "off" ]; then
  [ "$workers_max" -gt 0 ] && export AYP_GATE_WORKERS="$workers_max"
  exec "$@"
fi

mkdir -p "$dir/holders" "$dir/waiting" "$dir/slots" "$dir/first" "$dir/line"
# A quick job that ran over when last tried is not weighed again for two hours: a note under slow/, named by its folder and command.
slow_note="$dir/slow/$(printf '%s\0' "$PWD" "$@" | cksum | tr ' ' -)" slow=""
if [ -n "$quick" ]; then
  mkdir -p "$dir/slow"
  if [ -n "$(find "$slow_note" -mmin -120 2> /dev/null)" ]; then quick="" slow="it ran over $quick_seconds s when last tried; "; fi
fi
held=()   # the file descriptors of the slots this job holds
lane=()   # those of them that are in the quick lane, each as kind:place in `held`
# Let go of the slots taken after the first `keep` (all of them with no argument).
release() {
  local keep="${1:-0}" fd
  while [ ${#held[@]} -gt "$keep" ]; do fd="${held[-1]}"; exec {fd}>&-; unset 'held[-1]'; done
  while [ ${#lane[@]} -gt 0 ] && [ "${lane[-1]#*:}" -ge "$keep" ]; do unset 'lane[-1]'; done
}

# Take `count` slots of a kind ("mem" or "core") without waiting; all of them, or none. A large job takes from the
# first `limit` slots, counting up. A small job ("small") takes from all `total`, counting down from the last, so
# that it uses what is kept for small jobs before anything a large job could have had. While a job marked --first waits,
# a small job ("kept") has no more than that: the last `total - limit` slots. The very last of them, the quick lane, is
# left out for a job not marked --quick.
take() {
  local kind="$1" count="$2" total="$3" limit="$4" who="$5" got=0 n i fd before=${#held[@]} lane_from
  if [ "$kind" = "mem" ]; then lane_from=$(( total - quick_slots )); else lane_from=$(( total - quick_cores )); fi
  if [ "$who" != "large" ] && [ -z "$quick" ]; then
    if [ "$kind" = "mem" ]; then total=$(( total - quick_slots )); else total=$(( total - quick_cores )); fi
  fi
  if [ "$who" = "kept" ]; then limit=$(( total - limit )) who=small; elif [ "$who" = "small" ]; then limit=$total; fi
  for (( n = 0; n < limit && got < count; n++ )); do
    if [ "$who" = "small" ]; then i=$(( total - 1 - n )); else i=$n; fi
    exec {fd}>> "$dir/slots/$kind.$i"
    if flock -n "$fd"; then
      held+=("$fd"); [ "$i" -lt "$lane_from" ] || lane+=("$kind:$(( ${#held[@]} - 1 ))"); got=$(( got + 1 ))
    else exec {fd}>&-; fi
  done
  [ "$got" -eq "$count" ] && return 0
  release "$before"
  return 1
}

# Whether a large job that has waited longer is still waiting: this one may not pass it.
older_large_waits() {
  local f pid
  for f in "$dir"/waiting/*; do
    [ -e "$f" ] || continue
    pid="${f##*.}"
    if ! kill -0 "$pid" 2> /dev/null; then rm -f "$f"; continue; fi
    [ "$f" \< "$ticket" ] && return 0
  done
  return 1
}

# The label of a job marked --first that is waiting, if there is one: a note under first/ holds it, named by its process.
first_waits() {
  local f
  for f in "$dir"/first/*; do
    [ -e "$f" ] || continue
    kill -0 "${f##*/}" 2> /dev/null && { cat "$f"; return 0; }
  done
  return 1
}

# The label of any other job that waits: each that is not marked --last notes itself under line/ as first/ has it. One that runs an older
# copy of this script, from a worktree that has not been brought up to date, is seen by its ticket if it is large.
anybody_waits() {
  local f pid
  first_waits && return 0
  for f in "$dir"/line/* "$dir"/waiting/*; do
    [ -e "$f" ] || continue
    pid="${f##*[/.]}"
    if ! kill -0 "$pid" 2> /dev/null; then rm -f "$f"; continue; fi
    if [[ "$f" == "$dir"/line/* ]]; then cat "$f"; else echo "a larger job"; fi
    return 0
  done
  return 1
}

ticket="" waited_since="" said="" why=""
me=$$
# Ended while still waiting (a signal, an error): its place in the line goes with it. Once it has the gate this
# script becomes the command, and its note under holders/ is removed by the next job to read it.
cleanup() { [ -z "$ticket" ] || rm -f "$ticket"; rm -f "$dir/line/$me"; [ -z "$first" ] || rm -f "$dir/first/$me"; }
trap cleanup EXIT

# One try, under the gate's own lock so that two jobs never each take half of what both need.
try() {
  local w mb cores slots others who most_mb most_cores taken ahead=""
  exec {mutex}>> "$dir/mutex"
  flock "$mutex"
  others="$(holders)"
  why="held now: ${others//$'\n'/, }"
  [ -n "$others" ] || why="held now by processes that jobs left behind (scripts/gate.sh status names them)"
  [ -n "$first" ] || ahead="$(first_waits || true)"
  in_the_way="${ahead:+$ahead$'\n'}$others"
  [ -z "$ahead" ] || why="$ahead waits first; $why"
  local free=0
  if [ -n "$last_for" ] && [ $(( $(date +%s%3N) - asked_at )) -ge $(( last_for * 1000 )) ]; then last="" last_for="" background="" turn=1; fi
  if [ -n "$last" ]; then
    ahead="$(anybody_waits || true)"
    if [ -n "$ahead" ]; then
      why="$ahead waits, and goes before it; $why" wait_mb=$(( need_mb + workers_min * mb_each )) wait_cores=$(( need_cores + workers_min ))
      exec {mutex}>&-
      return 1
    fi
  fi
  if [ -n "$last$turn" ]; then
    free=$(( budget_cores - free_cores - $(locked core) ))
    why="it leaves $free_cores cores free; $why"
  fi
  local quick_or_not=0; [ -z "$quick" ] || quick_or_not=1
  for (( w = workers_max; w >= workers_min; w-- )); do
    mb=$(( need_mb + w * mb_each )); cores=$(( need_cores + w ))
    # A small job may take anything; a large one all but what is kept for small jobs.
    if [ "$mb" -lt "$large" ] && [ -z "$last$turn" ]; then who=small most_mb=$(( quick_or_not ? budget_mb : budget_mb - quick_slots * SLOT_MB )) most_cores=$(( quick_or_not ? core_slots : core_slots - quick_cores ))
    else who=large most_mb=$(( large_slots * SLOT_MB )) most_cores=$budget_cores; fi
    # More than it may ever have: try fewer workers. Only its least is cut down to what it may have, to run alone.
    if [ "$w" -gt "$workers_min" ] && { [ "$mb" -gt "$most_mb" ] || [ "$cores" -gt "$most_cores" ]; }; then continue; fi
    [ "$mb" -le "$most_mb" ] || mb=$most_mb
    [ "$cores" -le "$most_cores" ] || cores=$most_cores
    slots=$(( (mb + SLOT_MB - 1) / SLOT_MB )); [ "$slots" -le "$mem_slots" ] || slots=$mem_slots
    if [ -n "$ahead" ]; then
      [ "$who" = "small" ] || continue
      who=kept
    fi
    if { [ "$mb" -ge "$large" ] || [ -n "$turn" ]; } && [ -z "$first$last" ] && [ -n "$ticket" ] && older_large_waits; then why="a larger job that came first is waiting; $why"; continue; fi
    if { [ "$mb" -ge "$large" ] || [ -n "$turn" ]; } && [ -z "$first$last" ] && [ -z "$ticket" ] && [ -n "$(ls -A "$dir/waiting" 2> /dev/null)" ]; then
      # Not yet in the line: join it before trying, so that it cannot pass those already there.
      ticket="$dir/waiting/$(date +%s%N).$me"; echo "$mb" > "$ticket"
      if older_large_waits; then why="a larger job that came first is waiting; $why"; continue; fi
    fi
    if [ -n "$last$turn" ] && [ "$cores" -gt "$free" ] && [ -n "$others" ]; then continue; fi
    if ! take mem "$slots" "$mem_slots" "$large_slots" "$who"; then continue; fi
    if ! take core "$cores" "$core_slots" "$budget_cores" "$who"; then release; continue; fi
    if [ -n "$background" ] && [ "$w" -gt "$workers_min" ]; then
      # Background work with more than its fewest workers: is there still room for a suite? Take that room to see,
      # and give it back.
      taken=${#held[@]}
      if take mem "$suite_slots" "$mem_slots" "$large_slots" large && take core "$suite_cores" "$core_slots" "$budget_cores" large; then
        release "$taken"
      else
        release; continue
      fi
    fi
    if [ -n "$others" ] && [ $(( $(available_mb) - mb )) -lt "$margin" ]; then
      release
      why="the machine has only $(available_mb) MB available; $why"
      continue
    fi
    if [ -z "$others" ] && [ $(( $(available_mb) - mb )) -lt "$margin" ]; then
      echo "gate: $label starts alone, though the machine has only $(available_mb) MB available"
    fi
    printf '%s\t%s\t%s\t%s\n' "$label" "$mb" "$cores" "$PWD" > "$dir/holders/$me"
    [ -n "$ticket" ] && rm -f "$ticket" && ticket=""
    [ -n "$first" ] && rm -f "$dir/first/$me"
    rm -f "$dir/line/$me"
    granted_workers=$w granted_mb=$mb granted_cores=$cores
    exec {mutex}>&-
    return 0
  done
  # What it waits for is its least: the fewest workers it can use.
  wait_mb=$(( need_mb + workers_min * mb_each )); wait_cores=$(( need_cores + workers_min ))
  if [ -n "$first" ]; then echo "$label" > "$dir/first/$me"
  elif [ -z "$last" ] && [ -z "$ticket" ] && { [ "$wait_mb" -ge "$large" ] || [ -n "$turn" ]; }; then ticket="$dir/waiting/$(date +%s%N).$me"; echo "$wait_mb" > "$ticket"; fi
  [ -n "$last" ] || echo "$label" > "$dir/line/$me"
  exec {mutex}>&-
  return 1
}

asked_at="$(date +%s%3N)" behind=""
granted_workers=0 granted_mb=0 granted_cores=0 wait_mb=0 wait_cores=0
until try; do
  if [ -z "$said" ]; then
    echo "gate: $label waits for $wait_mb MB and $(plural "$wait_cores" core); $slow$why"
    said=1 waited_since=$(date +%s) behind="$(sed -E '/^$/d; s/ \([0-9]+ MB, .*//' <<< "$in_the_way" | paste -sd, | sed 's/,/, /g')"
  fi
  sleep "$poll"
done
if [ -n "$quick" ]; then in_line=quick; elif [ -n "$first" ]; then in_line=first; elif [ -n "$last" ]; then in_line=last; elif [ -n "$background" ]; then in_line=background; else in_line=line; fi
note start "$([ -z "$said" ] && echo 0 || echo $(( $(date +%s%3N) - asked_at )))" "$granted_mb" "$granted_cores" "$in_line" "$behind" "$(processors)"
[ -z "$runs_log" ] || export AYP_GATE_RUN="$run_id"
[ -n "$said" ] && echo "gate: $label starts after waiting $(( $(date +%s) - waited_since )) s"

# A quick job runs under this script's eye until it ends or its time is up. It is a process group of its own, and has none of
# the locks: they are this script's to give up while the job goes on. (Killed outright, this script leaves a quick job
# uncounted until it ends; a signal that can be answered is passed on to all of it.)
watch_quick() {
  local child timer status=0 fd over=""
  [ "$workers_max" -gt 0 ] && export AYP_GATE_WORKERS="$granted_workers"
  set -m
  ( for fd in "${held[@]}"; do exec {fd}>&-; done; export AYP_GATE_HELD=1; exec "$@" ) &
  child=$!
  ( for fd in "${held[@]}"; do exec {fd}>&-; done; exec sleep "$quick_seconds" > /dev/null 2>&1 ) &
  timer=$!
  set +m
  trap 'kill -TERM -- "-$child" 2> /dev/null; kill "$timer" 2> /dev/null; ended=1' TERM INT HUP
  trap 'kill "$timer" 2> /dev/null; rm -f "$dir/holders/$me"; cleanup' EXIT
  local ended=""
  while kill -0 "$child" 2> /dev/null && [ -z "$ended" ]; do
    if [ -z "$over" ]; then wait -n "$child" "$timer" 2> /dev/null; else wait "$child" 2> /dev/null; fi
    if [ -n "$ended" ] || [ -n "$over" ] || ! kill -0 "$child" 2> /dev/null || kill -0 "$timer" 2> /dev/null; then continue; fi
    over=1
    touch "$slow_note"
    if leave_lane; then
      note over moved
      echo "gate: $label has run over $quick_seconds s, and goes on in the ordinary line: the quick lane is for jobs of less"
    else
      kill -TERM -- "-$child" 2> /dev/null
      for _ in {1..50}; do kill -0 -- "-$child" 2> /dev/null || break; sleep 0.1; done
      kill -KILL -- "-$child" 2> /dev/null
      wait "$child" 2> /dev/null
      release; rm -f "$dir/holders/$me"
      note over stopped
      trap - TERM INT HUP; trap cleanup EXIT
      echo "gate: $label has run over $quick_seconds s in the quick lane and is stopped, for the ordinary line has no room for it: it waits its turn there and begins again"
      return 1
    fi
  done
  wait "$child" 2> /dev/null; status=$?
  exit "$status"
}
# Take as much in the ordinary line as this job has in the quick lane, and give the lane up; or fail, holding what it held.
leave_lane() {
  local at place mems=0 cores=0 who=small ok="" before=${#held[@]} mutex was=("${lane[@]}")
  for at in "${was[@]}"; do if [ "${at%%:*}" = "mem" ]; then mems=$(( mems + 1 )); else cores=$(( cores + 1 )); fi; done
  exec {mutex}>> "$dir/mutex"; flock "$mutex"
  quick=""
  first_waits > /dev/null && who=kept
  if take mem "$mems" "$mem_slots" "$large_slots" "$who"; then
    if take core "$cores" "$core_slots" "$budget_cores" "$who"; then ok=1; else release "$before"; fi
  fi
  if [ -n "$ok" ]; then for at in "${was[@]}"; do place="${at#*:}"; exec {held[$place]}>&-; done; fi
  exec {mutex}>&-
  [ -n "$ok" ]
}
if [ -n "$quick" ]; then
  watch_quick "$@"
  # Only a job that was stopped comes back here: into the ordinary line.
  said=""
  until try; do
    if [ -z "$said" ]; then
      echo "gate: $label waits for $wait_mb MB and $(plural "$wait_cores" core); $why"
      said=1 waited_since=$(date +%s)
    fi
    sleep "$poll"
  done
  [ -n "$said" ] && echo "gate: $label begins again after waiting $(( $(date +%s) - waited_since )) s"
fi

export AYP_GATE_HELD=1
[ "$workers_max" -gt 0 ] && export AYP_GATE_WORKERS="$granted_workers"
# This process becomes the command. It keeps the slots' open files, and so do the processes it starts.
trap - EXIT
exec "$@"
