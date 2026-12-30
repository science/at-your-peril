#!/usr/bin/env bash
# Four small mends to the week's paintings that cost nothing, where the paint would not do what was asked (week-paintings.py, CHANGE). Each writes a new name and paints over nothing.
#   tools/scene/week-mend.sh <the main checkout's tools/scene/raw/jersey/painted> <lamps|lane|tone|charts>
# lamps: cutting-muskets without the two street lamps that it put on the quay; the wall and the water beside each are laid over it and its streak.
# lane:  battery-lantern.b with the six lights on the lane, for the paint made seven of them, and gave each a post.
# tone:  the night pictures with their darks let down to black and their lights raised, for the paint lays a thin grey veil over a dark picture whatever it is told: <name>.tone
# charts: battery-chart and cutting-chart with the photograph's own coast and figures laid back (chart-back.py): <name>.fig. The ink is the photograph divided by itself with its thin dark lines closed over, so that the paint's creases stay.
set -eu
new() { [ ! -e "$1" ] || { echo "$1 is there already"; exit 1; }; }
case "$2" in
lamps)
  OUT="$1/cutting-muskets.nolamps.png"; new "$OUT"
  # one lamp: its left edge, its breadth, and how far to the left the clean strip is; from just above the wall down to the ship's rail
  strip() { printf '( +clone -roll +%s+0 ( +clone -fill black -colorize 100 -fill white -draw rectangle_%s,874_%s,1622 -blur 0x5 ) -alpha off -compose CopyOpacity -composite ) -compose Over -composite ' "$3" "$1" "$(($1 + $2))"; }
  A=(); for w in $(strip 1372 74 76) $(strip 1496 72 62); do A+=("${w//_/ }"); done
  convert "$1/cutting-muskets.png" "${A[@]}" -alpha off "$OUT" ;;
lane)
  OUT="$1/battery-road.lane.b.png"; new "$OUT"
  G=(); C=(); for p in 92,676,2 226,668,2 371,684,3 500,690,3 655,683,3 836,694,4; do IFS=, read -r x y r <<< "$p"; G+=(-draw "circle $x,$y $((x + 3 * r)),$y"); C+=(-draw "ellipse $x,$y $r,$((r + 1)) 0,360"); done
  convert "$1/battery-lantern.b.png" \( +clone -fill black -colorize 100 -fill '#7a4412' "${G[@]}" -blur 0x13 \) -compose Screen -composite \( +clone -fill black -colorize 100 -fill '#ffc869' "${C[@]}" -blur 0x1.6 \) -compose Screen -composite "$OUT" ;;
tone)      # the name, what becomes black, what becomes white, and the middle tones
  while read -r n b w g; do [ -e "$1/$n.tone.png" ] && { echo "$n.tone is there already"; continue; }; convert "$1/$n.png" -level "$b%,$w%,$g" "$1/$n.tone.png"; done <<'T'
cutting-away.b 5 72 1.1
cutting-light 4 85 1.15
cutting-shore 4 88 1.1
cutting-dark 5 68 1.1
cutting-sails.b 4 80 1.1
cutting-muskets.nolamps 4 100 1.1
cutting-back 3 90 1.15
battery-away 3 80 1.2
battery-lantern.b 6.5 92 1.15
battery-road.lane.b 6.5 92 1.15
battery-muskets 4 100 1.1
battery-dark 4 90 1.1
battery-beach 5.5 95 1.15
T
  ;;
charts)
  P="$1/../stills/w1"; T="$(mktemp -d)"
  for n in battery-chart cutting-chart; do
    [ -e "$1/$n.fig.png" ] && { echo "$n.fig is there already"; continue; }
    convert "$P/$n.png" -colorspace gray \( +clone -morphology Close Disk:14 -blur 0x3 \) -compose Divide_Src -composite "$T/$n.png"
    NEAR=18 INK="$T/$n.png" "${PY:-$HOME/.local/opt/blender-4.5.9/4.5/python/bin/python3.11}" "$(dirname "$0")/chart-back.py" "$P/$n.png" "$1/$n.png" "$1/$n.fig.png"; rm "$T/$n.png"
  done; rmdir "$T" ;;
esac
