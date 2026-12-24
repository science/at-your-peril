#!/bin/bash
# stills.sh <name>...: puts painted pictures (raw/stills/painted, from paint.ts) where the page has them, as large as they were painted. With no names, all that shots.json and the paint jobs list.
cd "$(dirname "$0")" || exit 1
[ $# = 0 ] && set -- $(python3 -c "import json; print(*json.load(open('shots.json')), *[n for f in ('openings', 'memories', 'cabins', 'stoves', 'letters') for n in json.load(open(f + '.json'))['pictures']])")
one() {
  f=raw/stills/painted/$1.png; [ -f "$f" ] || { echo "$1 has not been painted"; return 1; }
  ffmpeg -v error -y -i "$f" -c:v libwebp -quality 86 -compression_level 5 -preset photo "public/stills/$1.webp" || return 1
  [ ! -f "raw/stills/$1.png" ] || [ "$f" -nt "raw/stills/$1.png" ] || { echo "$1 was painted from an older photograph than there is now"; return 1; }
}
export -f one
printf '%s\n' "$@" | xargs -P 4 -I{} bash -c 'one {}' || bad=1
du -ch public/stills/*.webp | tail -1
exit ${bad:-0}
