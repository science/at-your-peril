#!/usr/bin/env bash
# One picture tried: go.sh <shot> <view> <name> [state] [spp] [scale] [preview lights] [exposure] [crop]. Writes raw/tries/<name>.png and deletes the EXR.
set -eu
cd "$(dirname "$0")"
B="${BLENDER:-$HOME/.local/opt/blender-4.5.9/blender}"
T="../raw/work/$3-$$"; mkdir -p "$T" ../raw/tries
L="${7:-candle=4.5:1,.52,.2;lantern1=9:1,.56,.24;stove=1:1,.30,.07;sky=.7:.80,.83,.82;hole=1:.86,.86,.80}"
C=(); [ -n "${9:-}" ] && C=(--crop "$9")
say() { grep -E "RENDERED|PREVIEW|PLATES|Error|Traceback|File \"|error" | grep -v "Color management" || true; }
"$B" -b --factory-startup -t 8 -P render.py -- "$1" "$T/001.exr" --view "$2" --state "${4:-}" --spp "${5:-48}" --scale "${6:-0.35}" "${C[@]}" 2>&1 | say
"$B" -b --factory-startup -t 8 -P develop.py -- "$T" "../raw/tries/$3.png" --preview "$L" --exposure "${8:-1}" ${BEHIND:+--behind "$BEHIND"} ${GREEN:+--green} 2>&1 | say
rm -rf "$T"
