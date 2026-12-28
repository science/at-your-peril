import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { inOrder, shareTasks, WORKER_MB } from "../../src/core/workers.ts";

// Tasks shared among worker processes (src/core/workers.ts; T173 parts 3 and 4): the sail tables' trials, the fight
// measure's games and the matches are each a list of tasks that do not depend on one another.
const WORKER = fileURLToPath(new URL("./fixtures/tasks-worker.ts", import.meta.url));
// Workers are TypeScript run by node: under vitest the loader is named, as tsx would give it to a tool's own workers.
const loader = { execArgv: ["--import", "tsx"] };
type Answer = { square: number; with: unknown; pid: number; heapMb: number };

describe("tasks shared among worker processes", () => {
  it("answers every task by its index, whatever order the answers come back in", async () => {
    const tasks = [1, 2, 3, 4, 5, 6, 7, 8], got: number[] = [], order: number[] = [];
    await shareTasks<number, Answer>(WORKER, tasks, 3, (i, r) => { got[i] = r.square; order.push(i); }, loader);
    expect(got).toEqual(tasks.map((n) => n * n));
    // The slow small numbers were not waited for: something later came back before the first.
    expect(order).not.toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  }, 60_000);

  it("gives a worker its next task as it answers, so that no worker is idle while tasks remain", async () => {
    // One worker keeps the first task until all the others are answered, so that the other must have had every one of them, however busy the machine is (by a clock it failed twice under load, 2026-12-28).
    const until = join(mkdtempSync(join(tmpdir(), "workers-")), "answered"), by: number[] = []; let left = 9;
    await shareTasks<number, Answer>(WORKER, [0, 5, 5, 5, 5, 5, 5, 5, 5, 5], 2, (i, r) => { by[i] = r.pid; if (i && !--left) writeFileSync(until, ""); }, { ...loader, init: { until } });
    expect(new Set(by.slice(1)).size).toBe(1); expect(by[0]).not.toBe(by[1]);
  }, 60_000);

  it("starts no more workers than there are tasks, and hands each what all of them need to know", async () => {
    const pids = new Set<number>(), withs: unknown[] = [];
    await shareTasks<number, Answer>(WORKER, [4, 5], 6, (_, r) => { pids.add(r.pid); withs.push(r.with); }, { ...loader, init: { cls: "cutter" } });
    expect(pids.size).toBeLessThanOrEqual(2);
    expect(withs).toEqual([{ cls: "cutter" }, { cls: "cutter" }]);
  }, 60_000);

  it("limits each worker's heap as a test worker's is", async () => {
    // 2,048 MB of old space and three 16 MB semi-spaces (T173 part 6): under 2,048 MB the game runs slower.
    let heap = 0;
    await shareTasks<number, Answer>(WORKER, [4], 1, (_, r) => { heap = r.heapMb; }, loader);
    expect(heap).toBeGreaterThan(2047);
    expect(heap).toBeLessThan(2150);
  }, 60_000);

  it("says what a worker asks of the gate: 350 MB", () => {
    expect(WORKER_MB).toBe(350);
  });

  it("fails when a task fails, and leaves no worker running", async () => {
    const pids = new Set<number>();
    await expect(shareTasks<number, Answer>(WORKER, [1, 1, -1, 1, 1, 1], 2, (_, r) => { pids.add(r.pid); }, { ...loader, silent: true })).rejects.toThrow(/worker/);
    await new Promise((r) => setTimeout(r, 300));
    for (const pid of pids) expect(() => process.kill(pid, 0)).toThrow();
  }, 60_000);

  it("does nothing for no tasks", async () => {
    await shareTasks<number, Answer>(WORKER, [], 4, () => { throw new Error("no task, no answer"); }, loader);
  });

  it("prints results in their order however they arrive, each as soon as all before it are in", () => {
    const out: string[] = [];
    const print = inOrder<string>(4, (i, x) => out.push(`${i}:${x}`));
    print(2, "c");
    print(0, "a");
    expect(out).toEqual(["0:a"]);
    print(1, "b");
    expect(out).toEqual(["0:a", "1:b", "2:c"]);
    print(3, "d");
    expect(out).toEqual(["0:a", "1:b", "2:c", "3:d"]);
  });
});
