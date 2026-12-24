#!/bin/bash
# lay-pane.sh: lays the flagship, painted by herself into one pane (panes.json; paint.ts), into the paintings of the inn when Mr Ashby has gone out of the way of her.
# Each is laid into a copy kept as it was painted (raw/stills/painted/<name>.bare.png), so that it can be done over again.
cd "$(dirname "$0")/raw/stills" || exit 1
convert -size 620x413 xc:black -fill white -draw 'rectangle 86,78 304,372' -blur 0x5 .mask.png
for n in inn-flag:day inn-hurt:day inn-stay:day inn-step:day inn-hurt-dusk:dusk inn-step-dusk:dusk; do (
  f=painted/${n%:*}; [ -f "$f.bare.png" ] || cp "$f.png" "$f.bare.png"
  convert "panes-painted/pane-${n#*:}.png" -resize 620x413! .mask.png -alpha off -compose CopyOpacity -composite ".lay-${n%:*}.png"
  convert "$f.bare.png" ".lay-${n%:*}.png" -geometry +1740+880 -compose Over -composite "$f.png"; rm ".lay-${n%:*}.png" ) & done; wait; rm .mask.png
