#!/usr/bin/env bash
# Unified test entry point. Always use this script to run tests (see CLAUDE.md).
#   ./scripts/test.sh            typecheck + all unit tests
#   ./scripts/test.sh unit       unit tests only
#   ./scripts/test.sh typecheck  TypeScript type check only
#   ./scripts/test.sh trials     sea-trial / calibration tests only
#   ./scripts/test.sh viz        build the god-view page and run its browser smoke test
#   ./scripts/test.sh command    the order parser against the commands fixture (offline, recorded)
#   ./scripts/test.sh live       the same with live Jev and Claude calls, re-recording their
#                                answers, and Jev on the first lieutenant's corpus (costs money;
#                                needs keys in credentials/env.production)
#   ./scripts/test.sh golden [save|check] [scenario...] [-v]
#                                play every scenario through fixed orders and print one hash
#                                each; `save` keeps them as the baseline, `check` fails if any
#                                differs from it (scripts/golden.ts: for changes that must not
#                                alter the game)
#   ./scripts/test.sh bench [case...]
#                                what one step of the world costs, in microseconds, and how long
#                                par takes (scripts/bench.ts: before and after a change to the engine)
#   ./scripts/test.sh slow [pattern...]
#                                run the tests and list the folders, files and tests that take
#                                longest (scripts/slow.ts)
#   ./scripts/test.sh <pattern>  unit tests whose path matches <pattern>
set -euo pipefail
cd "$(dirname "$0")/.."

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
  npx vitest run "$@" 2>&1 | tee "$log"
  status=${PIPESTATUS[0]}
  set -e
  if [ "$status" -ne 0 ] && only_rpc_timeouts "$log"; then
    echo "All tests passed; the only errors were vitest's RPC timeouts on a loaded machine (onTaskUpdate). Treated as a pass."
    status=0
  fi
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

if [ "${1:-}" = "--rpc-check" ]; then only_rpc_timeouts "$2"; exit; fi # for testing the rule on a saved log

mode="${1:-all}"
case "$mode" in
  all)
    npx tsc --noEmit
    npx tsc -p tools/viz
    vitest
    ;;
  unit)
    vitest
    ;;
  typecheck)
    npx tsc --noEmit
    npx tsc -p tools/viz
    ;;
  viz)
    npx vite build --config tools/viz/vite.config.ts --logLevel warn
    VIZ_E2E=1 vitest test/viz/e2e.test.ts
    ;;
  trials)
    vitest test/trials
    ;;
  command)
    vitest test/command
    ;;
  golden)
    npx tsx scripts/golden.ts "${@:2}"
    ;;
  bench)
    npx tsx scripts/bench.ts "${@:2}"
    ;;
  slow)
    report="$(mktemp --suffix=.json)"
    status=0
    npx vitest run --reporter=json --outputFile="$report" "${@:2}" > /dev/null 2>&1 || status=$?
    npx tsx scripts/slow.ts "$report"
    rm -f "$report"
    [ "$status" -eq 0 ] || echo "The run itself failed (exit $status): ./scripts/test.sh unit shows why."
    exit "$status"
    ;;
  live)
    LIVE_JEV=1 LIVE_GM=1 vitest test/command test/cli/lieutenant-jev.test.ts
    ;;
  *)
    vitest "$mode"
    ;;
esac
