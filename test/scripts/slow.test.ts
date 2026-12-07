import { describe, expect, it } from "vitest";
import { slowReport, type VitestJson } from "../../scripts/slow.ts";

const t = (fullName: string, duration: number | null, status = "passed") => ({ fullName, duration, status });
const RUN: VitestJson = {
  numTotalTests: 6, numPassedTests: 4, numPendingTests: 1, numFailedTests: 1,
  testResults: [
    { name: "/repo/test/cli/b.test.ts", assertionResults: [t("b plays the demo", 1500), t("b live Jev", null, "pending")] },
    { name: "/repo/test/orders/a.test.ts", assertionResults: [t("a sails an hour", 3000), t("a quick", 20), t("a broken", 480, "failed")] },
    { name: "/repo/test/architecture.test.ts", assertionResults: [t("the dependency rule", 1)] },
  ],
};

describe("the report of where the suite's time goes", () => {
  const lines = slowReport(RUN, "/repo", 2);
  const text = lines.join("\n");

  it("gives the tests run and the sum of their times", () => {
    expect(lines[0]).toBe("6 tests in 3 files: 4 passed, 1 failed, 1 skipped; 5.0 s of tests in all");
  });

  it("lists the folders, the slowest first, each with its share", () => {
    const orders = lines.findIndex((l) => /^\s+orders\s/.test(l)), cli = lines.findIndex((l) => /^\s+cli\s/.test(l));
    expect(orders).toBeGreaterThan(0);
    expect(cli).toBeGreaterThan(orders);
    expect(lines[orders]).toMatch(/3\.5 s\s+70%\s+3 tests\s+1 file\b/);
    expect(text).toMatch(/\(top level\)\s+0\.0 s/);
  });

  it("lists the slowest files and the slowest tests, as many as asked for, with paths from the checkout", () => {
    expect(text).toMatch(/3\.5 s\s+3 tests\s+test\/orders\/a\.test\.ts/);
    expect(text).toMatch(/1\.5 s\s+2 tests\s+test\/cli\/b\.test\.ts/);
    expect(text).not.toMatch(/test\/architecture\.test\.ts/);
    expect(text).toMatch(/3\.0 s\s+test\/orders\/a\.test\.ts: a sails an hour/);
    expect(text).toMatch(/1\.5 s\s+test\/cli\/b\.test\.ts: b plays the demo/);
    expect(text).not.toMatch(/a quick/);
  });

  it("says how many tests take a second or more, and their share of the time", () => {
    expect(text).toMatch(/2 tests take a second or more: 4\.5 s, 90% of the time/);
  });
});
