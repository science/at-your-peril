import { expect, it } from "vitest";

/**
 * A test that passes and logs a line, for test/scripts/test-sh.test.ts: whether the test script prints
 * what a passing test logged. It stands in for the order parser's scorecard, which took a nested
 * vitest run of twenty seconds to print (decisions.md, 2026-12-17).
 */
it("logs a line and passes", () => {
  console.log("A line logged by a passing test");
  expect(true).toBe(true);
});
