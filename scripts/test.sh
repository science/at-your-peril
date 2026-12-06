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
#   ./scripts/test.sh <pattern>  unit tests whose path matches <pattern>
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -d node_modules ]; then
  echo "Installing dependencies..."
  npm install --no-audit --no-fund
fi

mode="${1:-all}"
case "$mode" in
  all)
    npx tsc --noEmit
    npx tsc -p tools/viz
    npx vitest run
    ;;
  unit)
    npx vitest run
    ;;
  typecheck)
    npx tsc --noEmit
    npx tsc -p tools/viz
    ;;
  viz)
    npx vite build --config tools/viz/vite.config.ts --logLevel warn
    VIZ_E2E=1 npx vitest run test/viz/e2e.test.ts
    ;;
  trials)
    npx vitest run test/trials
    ;;
  command)
    npx vitest run test/command
    ;;
  golden)
    npx tsx scripts/golden.ts "${@:2}"
    ;;
  live)
    LIVE_JEV=1 LIVE_GM=1 npx vitest run test/command test/cli/lieutenant-jev.test.ts
    ;;
  *)
    npx vitest run "$mode"
    ;;
esac
