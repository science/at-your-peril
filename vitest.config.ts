import { availableParallelism, totalmem } from "node:os";
import { defineConfig } from "vitest/config";

/**
 * How many test workers, from the machine (decisions.md, 2026-12-17). Half the cores, so the sessions'
 * own work keeps the rest, and no more than the memory allows at WORKER_MB each in a third of it: the
 * sessions themselves, their single-file checks and a type check share the rest. Full suites run one at
 * a time under the machine-wide lock (`flock /tmp/ayp-suite.lock`), so the suite may use the machine.
 * On dev-1 (18 cores, 11.9 GB) that is 8 workers; on 8 cores, 4.
 */
const WORKER_MB = 500;
const WORKER_HEAP_MB = 1024;
const workers = Math.max(2, Math.min(Math.floor(availableParallelism() / 2), Math.floor(totalmem() / 2 ** 20 / 3 / WORKER_MB)));

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // A worker's live heap is about 60 to 150 MB (measured 2026-12-17); V8 would otherwise let each grow
    // toward a ceiling it sets from the machine's memory, 2.2 GB here, before it collects hard. Capped,
    // a runaway test fails at about a gigabyte instead of taking two from the machine.
    pool: "forks",
    poolOptions: { forks: { execArgv: [`--max-old-space-size=${WORKER_HEAP_MB}`] } },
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
