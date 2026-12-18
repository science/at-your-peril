#!/usr/bin/env bash
# The machine's memory, sampled: every N seconds (default 5), one line for the machine and one for
# each node, vitest, tsc, tsx, esbuild or Chromium process, with its resident memory and the
# folder it runs in, so that one worktree's suite can be told from another's. It costs almost
# nothing; run it in the background through a night and read the log afterwards.
#
#   scripts/memsample.sh [log file] [seconds]     default: ~/.cache/ayp-memlog/mem-<date>.tsv
#   scripts/memsample.sh --report <log file>      the peaks: by machine, by worktree, by kind
#
# Lines are tab-separated:
#   <epoch> M <MemTotal kB> <MemAvailable kB> <SwapTotal kB> <SwapFree kB> <load1>
#   <epoch> P <pid> <ppid> <rss kB> <kind> <worktree or cwd> <command, cut to 160 characters>
# kind is vitest-worker, vitest-main, tsc, tsx, chromium, vite, esbuild, claude or node.
set -uo pipefail

if [ "${1:-}" = "--report" ]; then
  exec python3 "$(dirname "$0")/memreport.py" "${@:2}"
fi

log="${1:-$HOME/.cache/ayp-memlog/mem-$(date +%Y%m%d-%H%M%S).tsv}"
every="${2:-5}"
mkdir -p "$(dirname "$log")"

kind_of() {
  case "$1" in
    "node (vitest "*) echo vitest-worker ;;
    *vitest*) echo vitest-main ;;
    *bin/tsc*|*typescript/bin*) echo tsc ;;
    *tsx*) echo tsx ;;
    *chrom*|*headless_shell*) echo chromium ;;
    *vite*) echo vite ;;
    *esbuild*) echo esbuild ;;
    claude*) echo claude ;;
    *) echo node ;;
  esac
}

while true; do
  now=$(date +%s)
  read -r load1 _ < /proc/loadavg
  awk -v t="$now" -v l="$load1" '
    /^MemTotal:/ { mt = $2 } /^MemAvailable:/ { ma = $2 } /^SwapTotal:/ { st = $2 } /^SwapFree:/ { sf = $2 }
    END { printf "%s\tM\t%s\t%s\t%s\t%s\t%s\n", t, mt, ma, st, sf, l }' /proc/meminfo >> "$log"
  for dir in /proc/[0-9]*; do
    pid=${dir#/proc/}
    [ -r "$dir/cmdline" ] || continue
    cmd=$(tr '\0' ' ' < "$dir/cmdline" 2>/dev/null) || continue
    case "$cmd" in
      node*|*/node\ *|*vitest*|*tsc*|*tsx*|*chrom*|*headless_shell*|*esbuild*|claude*) ;;
      *) continue ;;
    esac
    rss=$(awk '/^VmRSS:/ { print $2 }' "$dir/status" 2>/dev/null)
    [ -n "$rss" ] || continue
    ppid=$(awk '/^PPid:/ { print $2 }' "$dir/status" 2>/dev/null)
    cwd=$(readlink "$dir/cwd" 2>/dev/null || echo "?")
    printf '%s\tP\t%s\t%s\t%s\t%s\t%s\t%s\n' "$now" "$pid" "$ppid" "$rss" "$(kind_of "$cmd")" "$cwd" "${cmd:0:160}" >> "$log"
  done
  sleep "$every"
done
