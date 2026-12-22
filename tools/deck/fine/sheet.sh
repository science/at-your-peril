#!/bin/sh
# Lays a folder's views on one sheet: sheet.sh <folder> [names...]
cd "$1" || exit 1; shift
[ $# -gt 0 ] || set -- ahead leeward enemy aloft
args=""; n=0; for f in "$@"; do args="$args -i $f.png"; n=$((n+1)); done
rows=$(( (n+1)/2 )); lay=""; i=0
while [ $i -lt $n ]; do lay="$lay$( [ $i -gt 0 ] && echo '|')$( [ $((i%2)) -eq 0 ] && echo 0 || echo w0)_$( r=$((i/2)); s=0; [ $r -eq 0 ] && echo 0 || { o=h0; k=1; while [ $k -lt $r ]; do o="$o+h0"; k=$((k+1)); done; echo $o; })"; i=$((i+1)); done
ffmpeg -v error -y $args -filter_complex "xstack=inputs=$n:layout=$lay:fill=black,scale=1900:-2" s.png
