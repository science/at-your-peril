import { availableParallelism, freemem } from "node:os";
import { defineConfig } from "vitest/config";

/**
 * How many test workers when vitest is run directly. (`./scripts/test.sh` asks the gate, `scripts/gate.sh`, and names
 * the number itself: T173 part 1.) From the machine as the run begins (decisions.md, 2026-12-17 and 18): as many as the memory
 * free now holds at WORKER_MB each, leaving MARGIN_MB for the sessions, their checks and the type check that runs
 * beside the suite; and no more than 60% of the cores. Full suites run one at a time under the machine-wide lock
 * (`flock /tmp/ayp-suite.lock`), so the suite may use what is free. Measured on dev-1 (18 cores, 11.9 GB, 5.7 to 6.9 GB
 * free) one suite each: 7 workers 374 s, 10 workers 298 s, 12 workers 438 s with under 1 GB left free. So 10 there;
 * 4 on 8 cores.
 */
// 350 MB a worker since the heap limit was raised to 2,048 MB (T173 part 6): the smoke set's four workers, vitest's
// own process and the type check peaked at 2.2 GB together, the largest worker at 400 to 430 MB for a moment. It was
// 300 MB under a 384 MB cap, and 450 before that.
const WORKER_MB = 350;
const MARGIN_MB = 2048;
// A worker's heap limit: 2,048 MB of old space and a young space of 16 MB semi-spaces (T173 part 6, the user's
// choice, 2026-12-21). In this Node (v24.14) any limit under 2,048 MB makes the game about 12% slower, whatever the
// limit is, and the collector is not doing more work; the cause is not found (docs/review/test-throughput.md, "What
// the cap costs in time"). The smoke set took 69 s under a 384 MB cap and 60 s at this limit, for about a tenth more
// memory. Do not lower it below 2,048 to save memory: the gate (scripts/gate.sh) is what keeps the machine's memory
// now. It is still set, and not left to V8, so that it is the same on every machine. The most any heap grew to in a
// whole run was 239 MB, so no test file comes near it. The tools' workers have the same (src/core/workers.ts).
const WORKER_HEAP_MB = 2048;
const WORKER_YOUNG_MB = 16;
const cores = availableParallelism();
// At least four (two on a small machine): a suite started while memory is short is slow, not stopped.
const workers = Math.max(Math.min(4, Math.floor(cores / 2)), Math.min(Math.floor(cores * 0.6), Math.floor((freemem() / 2 ** 20 - MARGIN_MB) / WORKER_MB)));

export default defineConfig({
  // Vitest keeps here how long each file last took, and overwrites it at every run. The guard and the check choose what fits in
  // a minute by it, so a run of a few tests of a file (PART_OF_FILES, set by test.sh) keeps its times apart.
  cacheDir: process.env.PART_OF_FILES ? "node_modules/.vite-part" : "node_modules/.vite",
  test: {
    include: ["test/**/*.test.ts"],
    // A worker's live heap is about 60 to 150 MB (measured 2026-12-17). The limit is far above that on purpose
    // (WORKER_HEAP_MB, above): a test that runs away fails at two gigabytes, and the gate has counted the rest.
    pool: "forks",
    poolOptions: { forks: { execArgv: [`--max-old-space-size=${WORKER_HEAP_MB}`, `--max-semi-space-size=${WORKER_YOUNG_MB}`] } },
    // Vitest starts all of them at once, at about 60 MB each when idle; `./scripts/test.sh check` asks
    // for no more than the files it names. (minWorkers below maxWorkers would start them as needed,
    // but the pool then stops idle workers at once, and a full run ended with "Terminating worker
    // thread" and two files unreported: 2026-12-17.)
    maxWorkers: workers,
    // A worker keeps its modules from one test file to the next (docs/design/decisions.md,
    // 2026-12-06): the engine is loaded, and the ship's polar measured, once for each worker and not
    // once for each of 160 files. That is sound while nothing at the top of a module in src/ changes
    // after it is loaded but a memo of a pure function, and no test alters a shared constant (a
    // ship class), the environment, or a module by mocking it: test/architecture.test.ts checks.
    isolate: false,
    // Five minutes a test: a guard against a hang rather than a measure (the longest take over a
    // minute on a loaded machine).
    testTimeout: 300_000,
    // No test starts the whole run in the background (scripts/whole.ts), whatever it runs and however it fails.
    env: { AYP_WHOLE: "off" },
    setupFiles: ["test/support/yield.ts", "test/support/heap-probe.ts", ...(process.env.REACH_LOG ? ["test/support/reach-probe.ts"] : [])],
  },
});
