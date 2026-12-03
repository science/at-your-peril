#!/usr/bin/env bash
# Unified test entry point. Always use this script to run tests (see CLAUDE.md).
#   ./scripts/test.sh            typecheck + all unit tests
#   ./scripts/test.sh unit       unit tests only
#   ./scripts/test.sh typecheck  TypeScript type check only
#   ./scripts/test.sh trials     sea-trial / calibration tests only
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
    npx vitest run
    ;;
  unit)
    npx vitest run
    ;;
  typecheck)
    npx tsc --noEmit
    ;;
  trials)
    npx vitest run test/trials
    ;;
  *)
    npx vitest run "$mode"
    ;;
esac
