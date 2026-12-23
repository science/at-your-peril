#!/usr/bin/env bash
# One finished picture for the page: make.sh <view> <name> <state> <spp> [scale] [half lights] [drop lights].
# The shot is cabin.py's unless SHOT names another.
# Renders, develops, and writes ../public/plates/<name>/ as webp with its layout. The EXR goes when it is done.
set -eu
cd "$(dirname "$0")"
B="${BLENDER:-$HOME/.local/opt/blender-4.5.9/blender}"
F=$(df --output=avail -BG / | tail -1 | tr -dc 0-9); [ "$F" -gt 200 ] || { echo "under 200 GB free: stopped"; exit 1; }
# The ensign on the locker is dropped as cloth once and kept.
[ -f ../raw/cache/ensign2.npy ] || { mkdir -p ../raw/cache; "$B" -b --factory-startup -P cloth.py -- cabin ensign > /dev/null 2>&1; }
T="../raw/work/make-$2"; rm -rf "$T"; mkdir -p "$T" "$T/png"
O="../public/plates/$2"; mkdir -p "$O"
say() { grep -E "RENDERED|PLATES|Error|Traceback|File \"" | grep -v "Color management" || true; }
nice -n 10 "$B" -b --factory-startup -t 8 -P render.py -- "${SHOT:-cabin}" "$T/001.exr" --view "$1" --state "$3" --spp "$4" --scale "${5:-1}" 2>&1 | say
[ -s "$T/001.exr" ] || { echo "$2: nothing was rendered; the old picture stays"; exit 1; }
develop() { nice -n 10 "$B" -b --factory-startup -t 8 -P develop.py -- "$T" "$T/png" --plates --half "$1" --drop "$2" 2>&1 | say; }
develop "${6:-}" "${7:-}"
# The card may be too full for it: then on the processor, which is slower.
[ -f "$T/png/meta.json" ] || { rm -f "$T"/png/*; DENOISE=cpu develop "${6:-}" "${7:-}"; }
[ -f "$T/png/meta.json" ] || { echo "$2: not developed; the old picture stays"; exit 1; }
rm -f "$O"/*
for f in "$T"/png/*.png; do
  n=$(basename "$f" .png)
  case $n in depth|ids) cp "$f" "$O/$n.png" ;;
    *) ffmpeg -v error -y -i "$f" -c:v libwebp -quality "${Q:-88}" -compression_level 4 -preset photo "$O/$n.webp" ;; esac
done
cp "$T/001.json" "$O/layout.json"; cp "$T/png/meta.json" "$O/meta.json"
rm -rf "$T"; du -sh "$O"
