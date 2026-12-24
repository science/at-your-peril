#!/bin/bash
# Start the Unreal editor so that it cannot take the desktop down with it.
#   unreal.sh [project.uproject] [more editor options]
#
# On 2026-12-23 systemd-oomd killed the whole desktop session: Unreal was stalled against a memory
# cap (MemoryHigh) it could not see, and oomd acts when the user's programs stall for 20 seconds.
# So: no MemoryHigh; Unreal is told how much its asset builds may use; a hard cap (MemoryMax) kills
# Unreal alone; and a watcher closes Unreal within seconds if it stalls, before oomd would act.
set -u
HERE=$(dirname "$(readlink -f "$0")")
EDITOR=${UNREAL_EDITOR:-$HERE/5.9.0/Engine/Binaries/Linux/UnrealEditor}
UNIT=${UNREAL_UNIT:-unreal-editor}
BUILD_GB=${UNREAL_BUILD_GB:-4}        # memory for preparing textures and other assets at one time
STALL=${UNREAL_STALL:-30}             # percent of the last 10 s wholly stalled on memory
LOG=$HERE/logs/$UNIT-$(date +%Y%m%d-%H%M%S).log

avail() { awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo; }
if systemctl --user is-active -q "$UNIT.scope"; then echo "Unreal is already running."; exit 1; fi
MAX=${UNREAL_MAX_MB:-$(( $(avail) - 4096 ))}      # leave the desktop 4 GB
if [ "$MAX" -lt "${UNREAL_LEAST_MB:-12000}" ]; then
  echo "Only $(avail) MB of memory is free. Unreal wants 16 GB: stop dev-1 (incus stop dev-1) or close Firefox."; exit 1
fi
echo "$(date +%T) start: cap ${MAX} MB, asset builds ${BUILD_GB} GB" | tee "$LOG"

systemd-run --user --scope --quiet --unit="$UNIT" -p MemoryMax="${MAX}M" -p MemorySwapMax=2G -p CPUWeight=30 \
  nice -n 5 "$EDITOR" "$@" ${UNREAL_PLAIN:+} \
  $( [ -z "${UNREAL_PLAIN:-}" ] && echo "-ini:Engine:[ConsoleVariables]:Editor.AsyncAssetCompilationMaxMemoryUsage=$BUILD_GB" ) \
  >>"$LOG.out" 2>&1 </dev/null &
sleep 1
CG=/sys/fs/cgroup$(systemctl --user show "$UNIT.scope" -p ControlGroup --value)
n=0
while systemctl --user is-active -q "$UNIT.scope" && [ -r "$CG/memory.pressure" ]; do
  full=$(awk '/^full/{split($2,a,"=");print int(a[2])}' "$CG/memory.pressure" 2>/dev/null); full=${full:-0}
  free=$(avail)
  if [ $((n % 3)) = 0 ] || [ "$full" -gt 5 ]; then
    echo "$(date +%T) unreal_MB=$(( $(cat "$CG/memory.current" 2>/dev/null || echo 0)/1048576 )) stalled%=$full free_MB=$free swap_MB=$(( $(cat "$CG/memory.swap.current" 2>/dev/null || echo 0)/1048576 )) card_MB=$(nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits)" >>"$LOG"
  fi
  if [ "$full" -ge "$STALL" ] || [ "$free" -lt 1500 ]; then
    echo "$(date +%T) CLOSING UNREAL: stalled ${full}% on memory, ${free} MB free" | tee -a "$LOG"
    systemctl --user kill --signal=TERM "$UNIT.scope"; sleep 3
    systemctl --user kill --signal=KILL "$UNIT.scope" 2>/dev/null
    notify-send "Unreal was closed" "It ran short of memory. See $LOG" 2>/dev/null
    exit 2
  fi
  n=$((n+1)); sleep 1
done
echo "$(date +%T) ended" | tee -a "$LOG"
