#!/bin/bash
# Run one Python script in Unreal with no window, by way of the safe starter, and print what it said (lines marked AYP) and its errors.
#   job.sh <script.py> [seconds to wait, 100]      The script's settings go in the environment (FACE=..., OUT=...).
UE=$HOME/.local/opt/unreal; P=${AYP_PROJECT:-$UE/projects/FaceTrial/FaceTrial.uproject}
# unreal.sh refuses to start when less than 16 GB is free, and says so where nobody reads it: so wait here for the memory, up to WAIT_MEM seconds (an hour), and never lower that limit.
free() { awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo; }
w=0; NEED=${NEED:-16600}      # a figure for film says 25000 (../night/plan.py)
while [ "$(free)" -lt "$NEED" ]; do [ $w = 0 ] && echo "waits for memory: $(free) MB free of the $NEED Unreal wants"; [ $w -ge "${WAIT_MEM:-3600}" ] && { echo "NOT STARTED: only $(free) MB free after $w s"; exit 1; }; sleep 5; w=$((w+5)); done
LOG=$(dirname "$P")/Saved/Logs/$(basename "$P" .uproject).log; t=$(date +%s); rm -f "$LOG.done"
systemctl --user is-active -q unreal-editor.scope && { echo "Unreal is already open: close it first."; exit 1; }
systemctl --user is-failed -q unreal-editor.scope && systemctl --user reset-failed unreal-editor.scope      # one that was stopped at its limit of memory leaves its name taken, and the next would never start
mv "$LOG" "$LOG.before" 2>/dev/null      # so that what an older run said is never read as this one's
# FRAMES=1: the script works a frame at a time and closes Unreal itself. Otherwise Unreal closes when the script ends.
if [ -n "${FRAMES:-}" ]; then HOW="-ExecCmds=py $(readlink -f "$1")"; else HOW="-ExecutePythonScript=$(readlink -f "$1")"; fi
setsid -f "$UE/unreal.sh" "$P" -RenderOffScreen -unattended -nosplash "$HOW" >/dev/null 2>&1 </dev/null
sleep 4
while systemctl --user is-active -q unreal-editor.scope && [ $(( $(date +%s)-t )) -lt "${2:-100}" ]; do sleep 1; done
N=$(grep -ac 'Failed to allocate Device Memory' "$LOG"); [ "$N" -gt 0 ] && echo "THE CARD WAS FULL: $N times Unreal could not have the memory it asked for"
grep -aE 'AYP|LogPython: (Error|Warning)|LogMetaHumanAuth.*[Ff]ail|: Error: |Fatal' "$LOG" | cut -c1-260 | tail -${SAY:-40}
systemctl --user is-active -q unreal-editor.scope && echo "STILL RUNNING after ${2:-100} s"
S=$(ls -t "$UE"/logs/unreal-editor-*.log | head -1)
awk '{for(i=1;i<=NF;i++){split($i,a,"=");if(a[1]=="unreal_MB"&&a[2]>m)m=a[2];if(a[1]=="stalled%"&&a[2]>s)s=a[2];if(a[1]=="card_MB"&&a[2]>c)c=a[2]}} /CLOSING/{print} END{print "peak: memory",m,"MB, stalled",s+0"%, card",c,"MB"}' "$S"
echo "took $(( $(date +%s)-t )) s"
