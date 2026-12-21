import { getHeapStatistics } from "node:v8";
import { describe, expect, it } from "vitest";
import config from "../../vitest.config.ts";

// T173 part 2: a test worker's heap is capped small. A worker's live heap is 60 to 150 MB, and the most any heap
// grew to in a whole run was 239 MB (docs/review/test-throughput.md). V8 collects lazily while it has room to grow,
// so a worker with a large cap keeps hundreds of megabytes of garbage resident; with a small cap it collects sooner
// and the same tests run in less of the machine.
describe("a test worker's heap", () => {
  const args = (config.test?.poolOptions?.forks?.execArgv ?? []) as string[];

  it("is capped at 384 MB of old space and 16 MB of young space in the config", () => {
    expect(args).toContain("--max-old-space-size=384");
    expect(args).toContain("--max-semi-space-size=16");
  });

  it("is capped in the worker this test runs in", () => {
    // V8's limit is the old space and three semi-spaces of the young: 384 + 3 x 16 MB.
    const limit = getHeapStatistics().heap_size_limit / 2 ** 20;
    expect(limit).toBeGreaterThan(383);
    expect(limit).toBeLessThan(450);
  });
});
