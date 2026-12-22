import { getHeapStatistics } from "node:v8";
import { describe, expect, it } from "vitest";
import config from "../../vitest.config.ts";
import { WORKER_HEAP } from "../../src/core/workers.ts";

// A test worker's heap limit is 2,048 MB (T173 part 6, the user's choice, 2026-12-21). In this Node (v24.14) any
// limit under 2,048 MB makes the game about 12% slower, whatever the limit is, and the collector is not doing more
// work: the smoke set took 69 s at a 384 MB cap and 60 s at this limit, for about a tenth more memory
// (docs/review/test-throughput.md). The limit is still set, and not left to V8, so that it is the same on every
// machine and a test that runs away still fails. The young space stays small: its size made no difference to time.
describe("a test worker's heap", () => {
  const args = (config.test?.poolOptions?.forks?.execArgv ?? []) as string[];

  it("is limited to 2,048 MB of old space and 16 MB of young space in the config", () => {
    expect(args).toContain("--max-old-space-size=2048");
    expect(args).toContain("--max-semi-space-size=16");
  });

  it("is limited so in the worker this test runs in", () => {
    // V8's limit is the old space and three semi-spaces of the young: 2,048 + 3 x 16 MB.
    const limit = getHeapStatistics().heap_size_limit / 2 ** 20;
    expect(limit).toBeGreaterThan(2047);
    expect(limit).toBeLessThan(2150);
  });

  it("is the limit of a tool's worker too", () => {
    // The sail tables' trials, the fight measure's games and the matches (src/core/workers.ts).
    expect(WORKER_HEAP).toEqual(args);
  });
});
