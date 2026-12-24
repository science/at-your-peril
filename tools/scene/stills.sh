#!/bin/bash
# stills.sh <name>...: puts painted stills (raw/stills/painted, from paint.ts) where the page has them, at the size of its screen. With no names, all that shots.json lists.
cd "$(dirname "$0")" || exit 1
[ $# = 0 ] && set -- $(python3 -c "import json; print(*json.load(open('shots.json')))")
for n in "$@"; do
  f=raw/stills/painted/$n.png; [ -f "$f" ] || { echo "$n has not been painted"; bad=1; continue; }
  [ "$f" -nt "raw/stills/$n.png" ] || { echo "$n was painted from an older photograph than there is now"; bad=1; }
  ffmpeg -v error -y -i "$f" -vf scale=1920:1080:flags=lanczos -c:v libwebp -quality 86 -compression_level 5 -preset photo "public/stills/$n.webp" || bad=1
done
du -ch public/stills/*.webp | tail -1
exit ${bad:-0}
