#!/usr/bin/env python3
"""Run a command and measure what it and every process under it hold in memory, every half second.

    python3 scripts/suite-mem.py [--every 0.5] [--out samples.tsv] -- <command> [args...]

Prints, when the command ends: its wall time and exit status, the peak of the whole tree's resident
memory (and when), the peak of each kind of process (vitest worker, tsc, ...) and the most of each
kind alive at once, and the machine's lowest available memory over the run. The command's own
output passes through untouched. Linux only: it reads /proc.
"""
import os
import subprocess
import sys
import time


def kind(cmd: str) -> str:
    if cmd.startswith("node (vitest "):
        return "vitest-worker"
    if "vitest" in cmd:
        return "vitest-main"
    if "/tsc" in cmd or "typescript/bin" in cmd:
        return "tsc"
    if "esbuild" in cmd:
        return "esbuild"
    if "chrom" in cmd or "headless_shell" in cmd:
        return "chromium"
    if "tsx" in cmd:
        return "tsx"
    if cmd.startswith("node") or "/node " in cmd:
        return "node"
    return "other"


def tree():
    """Every process as pid -> (ppid, rss kB, command)."""
    out = {}
    for name in os.listdir("/proc"):
        if not name.isdigit():
            continue
        try:
            with open(f"/proc/{name}/status") as f:
                fields = dict(line.split(":", 1) for line in f if ":" in line)
            with open(f"/proc/{name}/cmdline", "rb") as f:
                cmd = f.read().replace(b"\0", b" ").decode(errors="replace").strip()
        except OSError:
            continue
        rss = int(fields.get("VmRSS", "0 kB").split()[0]) if "VmRSS" in fields else 0
        out[int(name)] = (int(fields["PPid"].strip()), rss, cmd)
    return out


def descendants(root, procs):
    children = {}
    for pid, (ppid, _, _) in procs.items():
        children.setdefault(ppid, []).append(pid)
    seen, stack = [], [root]
    while stack:
        pid = stack.pop()
        seen.append(pid)
        stack.extend(children.get(pid, []))
    return seen


def available_kb():
    with open("/proc/meminfo") as f:
        for line in f:
            if line.startswith("MemAvailable:"):
                return int(line.split()[1])
    return 0


def main(argv):
    every, out = 0.5, None
    while argv and argv[0] != "--":
        flag = argv.pop(0)
        if flag == "--every":
            every = float(argv.pop(0))
        elif flag == "--out":
            out = argv.pop(0)
    command = argv[1:]
    if not command:
        print(__doc__, file=sys.stderr)
        return 2
    start = time.time()
    child = subprocess.Popen(command)
    peak_total, peak_at = 0, 0.0
    peak_kind, most_kind = {}, {}
    lowest_avail = available_kb()
    log = open(out, "w") if out else None
    while child.poll() is None:
        procs = tree()
        total, by_kind, count = 0, {}, {}
        for pid in descendants(child.pid, procs):
            if pid not in procs:
                continue
            _, rss, cmd = procs[pid]
            k = kind(cmd)
            total += rss
            by_kind[k] = by_kind.get(k, 0) + rss
            count[k] = count.get(k, 0) + 1
            peak_kind[k] = max(peak_kind.get(k, 0), rss)
        for k, n in count.items():
            most_kind[k] = max(most_kind.get(k, 0), n)
        now = time.time() - start
        if total > peak_total:
            peak_total, peak_at = total, now
        lowest_avail = min(lowest_avail, available_kb())
        if log:
            log.write(f"{now:.1f}\t{total}\t" + "\t".join(f"{k}={v}" for k, v in sorted(by_kind.items())) + "\n")
        time.sleep(every)
    wall = time.time() - start
    mb = lambda kb: f"{kb / 1024:.0f} MB"
    print(f"\nsuite-mem: {' '.join(command)}", file=sys.stderr)
    print(f"suite-mem: exit {child.returncode}, wall {wall:.0f} s", file=sys.stderr)
    print(f"suite-mem: peak of the whole tree {mb(peak_total)} at {peak_at:.0f} s", file=sys.stderr)
    for k in sorted(peak_kind, key=lambda k: -peak_kind[k]):
        print(f"suite-mem:   {k}: largest {mb(peak_kind[k])}, at most {most_kind.get(k, 0)} at once", file=sys.stderr)
    print(f"suite-mem: the machine's least available memory over the run {mb(lowest_avail)}", file=sys.stderr)
    return child.returncode


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
