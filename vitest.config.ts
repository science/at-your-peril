import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Several sessions run the suite on one machine, and `coord land` gates on it: half the cores,
    // so two suites at once do not starve each other (or Vitest's own main process), and five
    // minutes a test, a guard against a hang rather than a measure (the longest take over a minute
    // on a quiet machine).
    maxWorkers: "50%",
    testTimeout: 300_000,
    setupFiles: ["test/support/yield.ts"],
  },
});
