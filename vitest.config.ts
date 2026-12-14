import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Several sessions run the suite on one machine, and `coord land` gates on it: half the cores,
    // so two suites at once do not starve each other (or Vitest's own main process), and five
    // minutes a test, a guard against a hang rather than a measure (the longest take over a minute
    // on a quiet machine). Capped at 4 for now (the user, 2026-12-14): the VM was given 18 cores but
    // not more memory, and half the cores made 9 workers of about 350 MB each, two suites at once
    // with a sail table running beside them starving the 11 GB machine. Back to "50%" when the
    // extra cores are taken out.
    maxWorkers: 4,
    // A worker keeps its modules from one test file to the next (docs/design/decisions.md,
    // 2026-12-06): the engine is loaded, and the ship's polar measured, once for each worker and not
    // once for each of 160 files. That is sound while nothing at the top of a module in src/ changes
    // after it is loaded but a memo of a pure function, and no test alters a shared constant (a
    // ship class), the environment, or a module by mocking it: test/architecture.test.ts checks.
    isolate: false,
    testTimeout: 300_000,
    setupFiles: ["test/support/yield.ts"],
  },
});
