#!/usr/bin/env python3
"""What each test file cost its worker, from the log test/support/heap-probe.ts writes.

    python3 scripts/heapreport.py <heap.jsonl> [--top 20] [--curve]

Prints the files that took longest; the files that left the heap largest at their end (live and
garbage together, before the collection); the files that raised a worker's peak resident memory;
what each worker kept live after collections, first and last (a climb is data carried from file to
file); and with --curve, each worker's files in order with live heap and resident memory.
"""
import json
import sys
from collections import defaultdict


def main(argv):
    path = argv[0]
    top = int(argv[argv.index("--top") + 1]) if "--top" in argv else 20
    rows = [json.loads(line) for line in open(path) if line.strip()]
    for r in rows:
        r["short"] = r["file"].split("/test/", 1)[-1]
    mb = lambda b: f"{b / 2**20:.0f}"
    total = sum(r["ms"] for r in rows)
    print(f"{len(rows)} files, {total / 1000:.0f} s of test time in all")

    print(f"\nlongest {top}, seconds (share of all):")
    for r in sorted(rows, key=lambda r: -r["ms"])[:top]:
        print(f"  {r['ms'] / 1000:6.1f}  {100 * r['ms'] / total:4.1f}%  {r['short']}")

    print(f"\nlargest heap at the file's end, MB used / MB the heap had grown to:")
    for r in sorted(rows, key=lambda r: -r["heapEnd"])[:top]:
        print(f"  {mb(r['heapEnd']):>5} / {mb(r['heapTotal']):>5}  {r['short']}")

    by_pid = defaultdict(list)
    for r in rows:
        by_pid[r["pid"]].append(r)
    print("\nfiles that raised a worker's peak resident memory by 20 MB or more:")
    steps = []
    for pid, rs in by_pid.items():
        last = 0
        for r in rs:
            if last and r["maxRss"] - last >= 20 * 2**20:
                steps.append((r["maxRss"] - last, r))
            last = max(last, r["maxRss"])
    for d, r in sorted(steps, key=lambda x: -x[0])[:top]:
        print(f"  +{mb(d):>4} to {mb(r['maxRss']):>5}  {r['short']}")

    print("\neach worker: files, live heap after collection at its first and last file, most live, peak resident:")
    for pid, rs in by_pid.items():
        kept = [r["heapKept"] for r in rs]
        print(f"  {pid}: {len(rs)} files, live {mb(kept[0])} -> {mb(kept[-1])} MB (most {mb(max(kept))}), "
              f"resident at end {mb(rs[-1]['rss'])} MB, peak {mb(max(r['maxRss'] for r in rs))} MB")

    if "--curve" in argv:
        for pid, rs in by_pid.items():
            print(f"\nworker {pid}:")
            for r in rs:
                print(f"  live {mb(r['heapKept']):>4}  end {mb(r['heapEnd']):>4}  rss {mb(r['rss']):>5}  peak {mb(r['maxRss']):>5}  {r['ms'] / 1000:6.1f}s  {r['short']}")


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
