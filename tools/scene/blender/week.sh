#!/usr/bin/env bash
# One of the week's pictures photographed (shots/week.py, or another set by SET), on the processor alone, so that it may run beside Unreal: week.sh <name> <folder for the pngs> [spp] [scale] [lights] [exposure]
#   scripts/gate.sh --mb 6000 --cores 6 --label "week bases" -- tools/scene/blender/week.sh cutting-dark raw/jersey/stills/w1 48 0.5
set -eu
[ "${CARD:-0}" = 1 ] || export CUDA_VISIBLE_DEVICES=""      # CARD=1: on the graphics card after all, under /tmp/ayp-unreal.lock and while Unreal is shut (../night/plan.py)
export DENOISE=cpu
cd "$(dirname "$0")"
B="${BLENDER:-$HOME/.local/opt/blender-4.5.9/blender}"; OUT="$(realpath -m "$2")"; T="$(mktemp -d)"; mkdir -p "$OUT"
L="${5:-sky=2.0:.84,.93,1;lantern=9:1,.55,.22;lamp=14:1,.58,.26;fire=1:1,1,1;town=1:1,1,1;sun=1:1,1,1;candle=10:1,.56,.24}"
say() { grep -E "RENDERED|PREVIEW|Error|Traceback|File \"|error" | grep -v "Color management" || true; }
"$B" -b --factory-startup -t "${THREADS:-6}" -P render.py -- "${SET:-week}" "$T/001.exr" --view "$1" --spp "${3:-24}" --scale "${4:-0.25}" 2>&1 | say
"$B" -b --factory-startup -t "${THREADS:-6}" -P develop.py -- "$T" "$OUT/$1.png" --preview "$L" --exposure "${6:-1}" 2>&1 | say
rm "$T/001.exr" "$T/001.json"; rmdir "$T"
