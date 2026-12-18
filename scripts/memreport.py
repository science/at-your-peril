#!/usr/bin/env python3
"""The peaks in a log written by scripts/memsample.sh.

    python3 scripts/memreport.py <log.tsv> [--from HH:MM] [--to HH:MM]

Prints the machine's least available memory and most swap used (and when), then for each worktree
its peak at one sample of all its test processes together (vitest main and workers, tsc, tsx,
Chromium), and the times it ran them; then each kind's largest single process.
"""
import sys
import time
from collections import defaultdict

TESTING = {"vitest-worker", "vitest-main", "tsc", "tsx", "chromium", "esbuild", "vite"}


def short(cwd: str) -> str:
    if "/worktrees/" in cwd:
        return cwd.split("/worktrees/")[1].split("/")[0]
    if cwd.rstrip("/").endswith("at-your-peril"):
        return "(main checkout)"
    return cwd


def hm(t: float) -> str:
    return time.strftime("%H:%M:%S", time.localtime(t))


def main(argv):
    path = argv[0]
    lo = hi = None
    if "--from" in argv:
        lo = argv[argv.index("--from") + 1]
    if "--to" in argv:
        hi = argv[argv.index("--to") + 1]
    least = (10**12, 0)
    most_swap = (0, 0)
    per = defaultdict(lambda: defaultdict(int))  # (worktree) -> t -> kB
    largest = defaultdict(lambda: (0, "", 0))
    seen = defaultdict(list)
    for line in open(path):
        f = line.rstrip("\n").split("\t")
        t = int(f[0])
        clock = time.strftime("%H:%M", time.localtime(t))
        if (lo and clock < lo) or (hi and clock > hi):
            continue
        if f[1] == "M":
            avail, swap = int(f[3]), int(f[4]) - int(f[5])
            least = min(least, (avail, t))
            most_swap = max(most_swap, (swap, t))
        elif f[1] == "P":
            rss, kind, cwd = int(f[4]), f[5], short(f[6])
            if kind not in TESTING:
                continue
            per[cwd][t] += rss
            seen[cwd].append(t)
            if rss > largest[kind][0]:
                largest[kind] = (rss, cwd, t)
    mb = lambda kb: f"{kb / 1024:.0f} MB"
    print(f"least available: {mb(least[0])} at {hm(least[1])}; most swap in use: {mb(most_swap[0])} at {hm(most_swap[1])}")
    print("by worktree, the peak of its test processes together:")
    for cwd, series in sorted(per.items(), key=lambda kv: -max(kv[1].values())):
        peak_t = max(series, key=series.get)
        ts = sorted(series)
        print(f"  {cwd}: {mb(series[peak_t])} at {hm(peak_t)} (testing seen {hm(ts[0])} to {hm(ts[-1])}, {len(ts)} samples)")
    print("largest single process of each kind:")
    for kind, (rss, cwd, t) in sorted(largest.items(), key=lambda kv: -kv[1][0]):
        print(f"  {kind}: {mb(rss)} in {cwd} at {hm(t)}")


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
