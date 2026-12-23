#!/usr/bin/env bash
# Keeps a built copy of the scene in evening/ (which git does not see), with nothing in it that depends on the branch checked out:
#   tools/scene/keep.sh        makes it
#   evening/open.sh            serves it and opens a page with every evening and every talk on it; PORT=5190 evening/open.sh, elsewhere;
#                              evening/open.sh --text [clean], the evening in words
# The copy is made beside the old one and put in its place whole.
set -eu
cd "$(dirname "$0")/../.."
npx vite build --config tools/scene/vite.config.ts --logLevel warn
N=evening/.new; rm -rf "$N"; mkdir -p "$N/src/cli" "$N/tools/scene"
npx esbuild src/cli/evening.ts --bundle --platform=node --format=esm --outfile="$N"/src/cli/evening.mjs --log-level=warning
# Started from a file of its own: some of the game's modules look whether they are the program being run, and in one bundle all of them would be.
echo 'import { evening } from "./src/cli/evening.mjs"; await evening(process.argv.slice(2));' > "$N/start.mjs"
cp -r tools/scene/dist tools/scene/days "$N/tools/scene/"
cat > "$N/open.sh" <<'S'
#!/usr/bin/env bash
cd "$(dirname "$0")"
[ "${1:-}" = "--text" ] && exec node start.mjs "$@"
[ -n "${QUIET:-}" ] || (sleep 1; xdg-open "http://localhost:${PORT:-5180}/scenes.html" > /dev/null 2>&1) &
# Nothing is sent to Jev, which is paid, unless it is asked for: open.sh --jev, with a key.
[ "${1:-}" = "--jev" ] && exec node start.mjs --port "${PORT:-5180}"
exec node start.mjs --offline --port "${PORT:-5180}"
S
chmod +x "$N/open.sh"
for f in src tools start.mjs open.sh; do rm -rf "evening/.old-$f"; [ ! -e "evening/$f" ] || mv "evening/$f" "evening/.old-$f"; mv "$N/$f" "evening/$f"; rm -rf "evening/.old-$f"; done
rmdir "$N"
du -sh evening
