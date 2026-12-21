#!/usr/bin/env bash
# The gate: one machine-wide count of memory and cores that every heavy job asks before it starts
# (docs/design/tickets.md, T173 part 1; docs/review/performance-survey.md, option 1).
#
#   scripts/gate.sh [--mb N] [--cores N] [--workers MIN-MAX --mb-each N] [--label "words"] -- <command> [args...]
#   scripts/gate.sh status
#
# Why: several sessions work this repository on one machine, and each starts type checks, test runs, browser tests,
# sail tables and fight measures when it likes. Together they have filled the machine's memory and tripled the time
# of the suite on staging. A job run through the gate says what it needs. If that fits beside what is running, it
# starts at once; if not, it waits its turn, and says once what it waits for.
#
# How: the budget is cut into slots, one lock file each under $GATE_DIR: a memory slot is 128 MB, a core slot one
# core. A job takes as many of each as it needs with flock(1) and holds them while its command runs. The kernel lets
# go of a lock when the process holding it ends, however it ends, so a killed job never leaves the count wrong.
#
#   --mb N, --cores N        what the command needs whatever its workers (default 256 MB, 1 core)
#   --workers MIN-MAX        the command can use from MIN to MAX workers, each needing --mb-each MB and one core. It is
#   --mb-each N              given as many as fit just now, and waits only if MIN do not; the number is in
#                            AYP_GATE_WORKERS for the command to read
#   --label "words"          what to call the job in a waiting line and in `status`
#
# Rules:
# - A job that fits starts at once, beside whatever is running: a check step does not wait behind a sail table.
# - A large job (GATE_LARGE_MB or more) does not overtake a large job that has waited longer. Small jobs pass.
# - Whatever the count says, a job waits while starting it would leave the machine under GATE_MARGIN_MB of available
#   memory (MemAvailable in /proc/meminfo: the sessions themselves and anything run outside the gate are not counted).
#   With nothing else holding the gate there is nothing to wait for, and it starts.
# - A job that asks for more than the whole budget is given the whole budget: it runs alone.
# - A command started by a job that holds the gate (AYP_GATE_HELD is set) passes straight through with its fewest
#   workers: the job that holds the gate has answered for it. AYP_GATE=off passes everything through, with the most.
#
# The environment may set: GATE_DIR (/tmp/ayp-gate), GATE_MB (the machine's memory less 3 GB for the sessions and
# the desktop), GATE_CORES (every core), GATE_MARGIN_MB (1024), GATE_LARGE_MB (1536), GATE_POLL (seconds between
# tries, 2), and for tests GATE_AVAILABLE_MB (in place of the machine's own figure).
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
    sum_mb=$(( sum_mb + mb )); sum_cores=$(( sum_cores + cores ))
  done
  echo "$sum_mb $sum_cores"
}

if [ "${1:-}" = "status" ]; then
  mkdir -p "$dir/holders"
  read -r mb cores <<< "$(held_totals)"
  echo "gate: $mb of $budget_mb MB and $cores of $budget_cores cores held; the machine has $(available_mb) MB available"
  holders | sed 's/^/  /'
  exit 0
fi

need_mb=256 need_cores=1 workers_min=0 workers_max=0 mb_each=0 label=""
while [ $# -gt 0 ] && [ "$1" != "--" ]; do
  case "$1" in
    --mb) need_mb="$2"; shift 2 ;;
    --cores) need_cores="$2"; shift 2 ;;
    --workers) workers_min="${2%-*}"; workers_max="${2#*-}"; shift 2 ;;
    --mb-each) mb_each="$2"; shift 2 ;;
    --label) label="$2"; shift 2 ;;
    *) echo "gate: no such option: $1" >&2; exit 2 ;;
  esac
done
if [ "${1:-}" != "--" ] || [ $# -lt 2 ]; then
  echo "usage: scripts/gate.sh [--mb N] [--cores N] [--workers MIN-MAX --mb-each N] [--label words] -- <command>...   |   scripts/gate.sh status" >&2
  exit 2
fi
shift
[ -n "$label" ] || label="$1"

# Already answered for, or switched off: straight through.
if [ -n "${AYP_GATE_HELD:-}" ]; then
  [ "$workers_max" -gt 0 ] && export AYP_GATE_WORKERS="$workers_min"
  exec "$@"
fi
if [ "${AYP_GATE:-}" = "off" ]; then
  [ "$workers_max" -gt 0 ] && export AYP_GATE_WORKERS="$workers_max"
  exec "$@"
fi

mkdir -p "$dir/holders" "$dir/waiting" "$dir/slots"
held=()   # the file descriptors of the slots this job holds
release() { local fd; for fd in "${held[@]}"; do exec {fd}>&-; done; held=(); }

# Take `count` slots of a kind ("mem" or "core", of `of` in all) without waiting; all of them, or none.
take() {
  local kind="$1" count="$2" of="$3" got=0 i fd before=${#held[@]}
  for (( i = 0; i < of && got < count; i++ )); do
    exec {fd}>> "$dir/slots/$kind.$i"
    if flock -n "$fd"; then held+=("$fd"); got=$(( got + 1 )); else exec {fd}>&-; fi
  done
  [ "$got" -eq "$count" ] && return 0
  while [ ${#held[@]} -gt "$before" ]; do fd="${held[-1]}"; exec {fd}>&-; unset 'held[-1]'; done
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

ticket="" waited_since="" said="" why=""
me=$$
cleanup() { rm -f "$dir/holders/$me" ${ticket:+"$ticket"}; }
trap cleanup EXIT

# One try, under the gate's own lock so that two jobs never each take half of what both need.
try() {
  local w mb cores slots others
  exec {mutex}>> "$dir/mutex"
  flock "$mutex"
  others="$(holders)"
  why="held now: ${others//$'\n'/, }"
  for (( w = workers_max; w >= workers_min; w-- )); do
    mb=$(( need_mb + w * mb_each )); cores=$(( need_cores + w ))
    [ "$mb" -le "$budget_mb" ] || mb=$budget_mb
    [ "$cores" -le "$budget_cores" ] || cores=$budget_cores
    slots=$(( (mb + SLOT_MB - 1) / SLOT_MB )); [ "$slots" -le "$mem_slots" ] || slots=$mem_slots
    if [ "$mb" -ge "$large" ] && [ -n "$ticket" ] && older_large_waits; then why="a larger job that came first is waiting; $why"; continue; fi
    if [ "$mb" -ge "$large" ] && [ -z "$ticket" ] && [ -n "$(ls -A "$dir/waiting" 2> /dev/null)" ]; then
      # Not yet in the line: join it before trying, so that it cannot pass those already there.
      ticket="$dir/waiting/$(date +%s%N).$me"; echo "$mb" > "$ticket"
      if older_large_waits; then why="a larger job that came first is waiting; $why"; continue; fi
    fi
    if ! take mem "$slots" "$mem_slots"; then continue; fi
    if ! take core "$cores" "$budget_cores"; then release; continue; fi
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
    granted_workers=$w granted_mb=$mb granted_cores=$cores
    exec {mutex}>&-
    return 0
  done
  # What it waits for is its least: the fewest workers it can use.
  wait_mb=$(( need_mb + workers_min * mb_each )); wait_cores=$(( need_cores + workers_min ))
  if [ -z "$ticket" ] && [ "$wait_mb" -ge "$large" ]; then ticket="$dir/waiting/$(date +%s%N).$me"; echo "$wait_mb" > "$ticket"; fi
  exec {mutex}>&-
  return 1
}

granted_workers=0 granted_mb=0 granted_cores=0 wait_mb=0 wait_cores=0
until try; do
  if [ -z "$said" ]; then
    echo "gate: $label waits for $wait_mb MB and $(plural "$wait_cores" core); $why"
    said=1 waited_since=$(date +%s)
  fi
  sleep "$poll"
done
[ -n "$said" ] && echo "gate: $label starts after waiting $(( $(date +%s) - waited_since )) s"

export AYP_GATE_HELD=1
[ "$workers_max" -gt 0 ] && export AYP_GATE_WORKERS="$granted_workers"
# The command runs without the slots' file descriptors: a process it leaves behind must not hold the gate after it.
(
  for fd in "${held[@]}"; do exec {fd}>&-; done
  exec "$@"
)
status=$?
release
exit "$status"
