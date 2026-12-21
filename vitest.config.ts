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
// 300 MB a worker since the heap was capped at 384 MB (T173 part 2): the largest worker measured was 251 MB on eight
// heavy files and 275 MB on the smoke set, where it was 359 and 365 MB under a 1 GB cap. It was 450.
const WORKER_MB = 300;
const MARGIN_MB = 2048;
// A worker's heap: 384 MB of old space and a young space of 16 MB semi-spaces (T173 part 2). The most any heap grew
// to in a whole run was 239 MB (docs/review/test-throughput.md), so the cap leaves room; what it removes is slack. V8
// collects lazily while the heap may still grow, and with a gigabyte to grow into a worker kept garbage resident.
// If a test file runs out of heap, raise WORKER_HEAP_MB for the whole pool and name the file here.
const WORKER_HEAP_MB = 384;
const WORKER_YOUNG_MB = 16;
const cores = availableParallelism();
// At least four (two on a small machine): a suite started while memory is short is slow, not stopped.
const workers = Math.max(Math.min(4, Math.floor(cores / 2)), Math.min(Math.floor(cores * 0.6), Math.floor((freemem() / 2 ** 20 - MARGIN_MB) / WORKER_MB)));

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // A worker's live heap is about 60 to 150 MB (measured 2026-12-17); V8 would otherwise let each grow
    // toward a ceiling it sets from the machine's memory, 2.2 GB here, before it collects hard. Capped,
    // a runaway test fails at 384 MB instead of taking two gigabytes from the machine.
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
    setupFiles: ["test/support/yield.ts", "test/support/heap-probe.ts"],
  },
});
