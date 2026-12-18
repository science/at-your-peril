/**
 * What each test file costs its worker in memory, written when HEAP_LOG names a file (one JSON line
 * for each test file; `./scripts/test.sh heap` sets it and reports). Read are the heap when the file
 * starts, when it ends, and after a full collection (what the file left behind for the next file in
 * the same worker, as `isolate: false` keeps modules), the worker's resident memory, and its peak
 * resident memory so far (the file that raises it is the one that set the worker's peak).
 */
import { afterAll, beforeAll } from "vitest";
import { appendFileSync } from "node:fs";

const collect = (): void => (globalThis as { gc?: () => void }).gc?.();
const marks = new WeakMap<object, { heap: number; start: number }>();

beforeAll((suite) => {
  if (!process.env.HEAP_LOG) return;
  collect();
  marks.set(suite, { heap: process.memoryUsage().heapUsed, start: performance.now() });
});

afterAll((suite) => {
  const log = process.env.HEAP_LOG;
  const mark = marks.get(suite);
  if (!log || !mark) return;
  const ended = process.memoryUsage();
  collect();
  const kept = process.memoryUsage();
  const file = (suite as { filepath?: string }).filepath ?? suite.name;
  appendFileSync(log, `${JSON.stringify({
    file, pid: process.pid, ms: Math.round(performance.now() - mark.start),
    heapStart: mark.heap, heapEnd: ended.heapUsed, heapTotal: ended.heapTotal, heapKept: kept.heapUsed,
    rss: kept.rss, maxRss: process.resourceUsage().maxRSS * 1024,
  })}\n`);
});
