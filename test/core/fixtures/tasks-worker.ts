// A worker for test/core/workers.test.ts: squares the numbers it is sent, slowly for small ones so that answers come
// back out of order, and fails on a negative one.
import { serveTasks } from "../../../src/core/workers.ts";

serveTasks<number, { square: number; with: unknown; pid: number; heapMb: number }>(async (n, init) => {
  if (n < 0) throw new Error("a negative number");
  await new Promise((r) => setTimeout(r, n < 3 ? 150 : 5));
  const { getHeapStatistics } = await import("node:v8");
  return { square: n * n, with: init, pid: process.pid, heapMb: getHeapStatistics().heap_size_limit / 2 ** 20 };
});
