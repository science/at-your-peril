/**
 * Tasks shared among worker processes (T173 parts 3 and 4): for a tool whose work is a list of tasks that do not
 * depend on one another. A sail table's trials are such a list, and so are a fight measure's games and a set of
 * matches. Each trial and each game draws its chance from its own seed, so the answers are the same whichever process
 * does the work and in whatever order; only the time changes.
 *
 * A worker is a second node process running a file that calls `serveTasks`. The parent calls `shareTasks`. A worker
 * is given one task and the next when it answers, so none sits idle while another still has a long list: the tasks
 * may differ a hundredfold in what they cost. Nothing in the game calls this: only the tools' own command lines.
 *
 * How many workers is not decided here. A tool asks the gate (`throughGate` in ./gate.ts) and reads what it was
 * granted (`grantedWorkers`).
 */
import { fork } from "node:child_process";

/**
 * A worker's heap limit, the same as a test worker's (vitest.config.ts; T173 part 6): 2,048 MB of old space and 16 MB
 * semi-spaces for the young. In this Node any limit under 2,048 MB makes the game about 12% slower, whatever the
 * limit is (docs/review/test-throughput.md), so it is not set lower to save memory: the gate keeps the machine's
 * memory. A worker holds little live data and comes nowhere near it.
 */
export const WORKER_HEAP = ["--max-old-space-size=2048", "--max-semi-space-size=16"];

/**
 * What one worker asks of the gate, in megabytes (`mbEach`), a test worker's the same (`scripts/test.sh`). A worker
 * playing games was 260 MB at the most under a 384 MB cap; with the limit raised it collects later and holds more.
 */
export const WORKER_MB = 350;

export interface ShareOptions {
  /** How node is told to run TypeScript: the parent's own way by default (tsx); a test under vitest names it. */
  execArgv?: string[];
  /** Keep what the workers print to themselves (a test of a worker that fails). */
  silent?: boolean;
  /** What every task needs to know (a class's id, a measure's options): sent with each task. */
  init?: unknown;
  /** The workers' heap flags, where `WORKER_HEAP` does not suit. */
  heap?: string[];
}

/**
 * Do `tasks` in up to `jobs` worker processes, each `file` run with `--worker`. `done` is called with each task's
 * index and answer as it comes back, in no fixed order. It ends when every task is answered, and fails, stopping
 * every worker, if one fails.
 */
export async function shareTasks<T, R>(file: string, tasks: readonly T[], jobs: number, done: (i: number, result: R) => void, opts: ShareOptions = {}): Promise<void> {
  if (!tasks.length) return;
  let next = 0;
  const children = Array.from({ length: Math.max(1, Math.min(jobs, tasks.length)) }, () =>
    // "advanced": answers travel as structured clones, which keep what JSON would lose (NaN, undefined, a Map).
    fork(file, ["--worker"], { execArgv: [...(opts.execArgv ?? process.execArgv), ...(opts.heap ?? WORKER_HEAP)], silent: opts.silent ?? false, serialization: "advanced" }));
  try {
    await Promise.all(children.map((child) => new Promise<void>((resolve, reject) => {
      const give = () => {
        if (next >= tasks.length) { child.disconnect(); return; }
        const i = next++;
        child.send({ i, task: tasks[i], init: opts.init });
      };
      child.on("message", (m: { i: number; result: R }) => {
        try { done(m.i, m.result); } catch (e) { reject(e as Error); return; }
        give();
      });
      child.on("error", reject);
      child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`a worker ended with code ${code}`))));
      give();
    })));
  } finally {
    // One failed: the others are not left working for a result that will not be used.
    for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill();
  }
}

/** Whether this process was started as a worker (`--worker` is its first argument). */
export const isWorker = (argv: readonly string[] = process.argv): boolean => argv[2] === "--worker";

/**
 * A worker's side: answer each task it is sent with `work`, one at a time, and end when the parent has no more (the
 * channel closes). A task that throws ends the worker with an error, which the parent reports.
 */
export function serveTasks<T, R>(work: (task: T, init: unknown) => R | Promise<R>): void {
  let chain: Promise<void> = Promise.resolve();
  process.on("message", (m: { i: number; task: T; init: unknown }) => {
    chain = chain.then(async () => {
      const result = await work(m.task, m.init);
      process.send!({ i: m.i, result });
    }).catch((e: unknown) => {
      console.error(e);
      process.exit(1);
    });
  });
}

/**
 * Answers that arrive in any order, handed on in their own: `put(i, x)` keeps `x` until every answer before it is in,
 * then calls `emit` for it and for any kept that follow. For a tool that prints a line a task as the tasks finish.
 */
export function inOrder<R>(count: number, emit: (i: number, result: R) => void): (i: number, result: R) => void {
  const kept = new Map<number, R>();
  let next = 0;
  return (i, result) => {
    kept.set(i, result);
    while (next < count && kept.has(next)) {
      emit(next, kept.get(next)!);
      kept.delete(next++);
    }
  };
}
