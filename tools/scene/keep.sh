#!/usr/bin/env bash
# Keeps a built copy of the scene in evening/ (which git does not see), with nothing in it that depends on the branch checked out:
#   tools/scene/keep.sh        makes it
#   evening/open.sh            serves it and opens the costly day in the browser; evening/open.sh clean, the other day;
#                              evening/open.sh --text [clean], in words
set -eu
cd "$(dirname "$0")/../.."
npx vite build --config tools/scene/vite.config.ts --logLevel warn
rm -rf evening; mkdir -p evening/src/cli evening/tools/scene
npx esbuild src/cli/evening.ts --bundle --platform=node --format=esm --outfile=evening/src/cli/evening.mjs --log-level=warning
# Started from a file of its own: some of the game's modules look whether they are the program being run, and in one bundle all of them would be.
echo 'import { evening } from "./src/cli/evening.mjs"; await evening(process.argv.slice(2));' > evening/start.mjs
cp -r tools/scene/dist tools/scene/days evening/tools/scene/
cat > evening/open.sh <<'S'
#!/usr/bin/env bash
cd "$(dirname "$0")"
[ "${1:-}" = "--text" ] && exec node start.mjs "$@"
[ -n "${QUIET:-}" ] || (sleep 1; xdg-open "http://localhost:${PORT:-5180}/?day=${1:-costly}" > /dev/null 2>&1) &
exec node start.mjs --port "${PORT:-5180}"
S
chmod +x evening/open.sh
du -sh evening
