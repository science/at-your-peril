import { describe, expect, it } from "vitest";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { measureSettled, measureSteady } from "../../src/trials/sea-trials.ts";
import {
  cellTasks, classFingerprint, generateSailTable, ladderTasks, measureCellTask, measureLadderTask, measurePlan, quickPlan, shareAmong,
  trialFor, ENGINE_VERSION, LIGHT_SECONDS, TABLE_TWAS,
} from "../../src/trials/sail-table.ts";
import { BEAUFORT } from "../../src/weather/beaufort.ts";

// T173 part 3: quicker sail tables. In forces 1 and 2 a ship settles so slowly that the table's trial is two hours of
// sailing a cell. The quick trial multiplies each step's change of speed while she settles ("fast-forward"), then
// reads her in true time. From force 3 the trial is the table's own, and so are the ladders' trials everywhere.
describe("the quick trial for the light airs' cells", () => {
  const preset = Object.keys(CUTTER.presets)[0]!;
  const light: [number, number][] = [[1, 90], [1, 135], [2, 61.875], [2, 112.5]];

  for (const [force, twa] of light) {
    it(`agrees with the two-hour trial in a twentieth of the steps: the cutter, ${preset}, force ${force}, ${twa}° off the wind`, () => {
      const windKn = BEAUFORT[force]!.maxKn;
      const quick = measureSettled(CUTTER, { preset, twa, windKn, initialKn: trialFor(windKn).initialKn! })!;
      const exact = measureSteady(CUTTER, { preset, twa, windKn, ...trialFor(windKn) });
      expect(quick).not.toBeNull();
      expect(Math.abs(quick.speedKn - exact.speedKn)).toBeLessThan(0.005);
      expect(Math.abs(quick.maxStress - exact.maxStress)).toBeLessThan(0.005);
      expect(quick.steps).toBeLessThan(LIGHT_SECONDS / 0.5 / 20);
      expect(quickPlan(CUTTER, preset, twa, windKn)).toEqual([quick.speedKn, quick.maxStress]);
    });
  }

  it("gives up when she has not come still in the steps allowed, and the cell is then the table's own trial", () => {
    const windKn = BEAUFORT[1]!.maxKn;
    expect(measureSettled(CUTTER, { preset, twa: 90, windKn, initialKn: 0.5, mostSteps: 5 })).toBeNull();
    expect(quickPlan(CUTTER, preset, 90, windKn, { mostSteps: 5 })).toEqual(measurePlan(CUTTER, preset, 90, windKn));
  });

  it("is the table's own trial from force 3 up", () => {
    for (const force of [3, 6]) {
      const windKn = BEAUFORT[force]!.maxKn;
      expect(quickPlan(CUTTER, preset, 90, windKn)).toEqual(measurePlan(CUTTER, preset, 90, windKn));
    }
  });
});

describe("the engine's version in a table's fingerprint", () => {
  it("makes every table stale when it is bumped, as a change to the step should (T172 item 3)", () => {
    expect(classFingerprint(CUTTER)).toBe(classFingerprint(CUTTER, ENGINE_VERSION));
    expect(classFingerprint(CUTTER, ENGINE_VERSION + 1)).not.toBe(classFingerprint(CUTTER));
  });
});

describe("a table's work shared among worker processes", () => {
  // Workers are this repository's TypeScript run by node: under vitest the loader is named, as tsx would give it.
  const loader = ["--import", "tsx"];

  it("measures the same cells as one process does, whatever the order they come back in", async () => {
    const tasks = cellTasks(CUTTER).filter((k) => [1, 4, 9].includes(k.force) && [90, 135].includes(k.twa));
    expect(tasks.length).toBe(6);
    const got = new Map<number, unknown>();
    await shareAmong(CUTTER, "cell", tasks, 2, (i, cells) => got.set(i, cells), { execArgv: loader });
    tasks.forEach((k, i) => expect(got.get(i)).toEqual(measureCellTask(CUTTER, k)));
  }, 120_000);

  it("measures the same ladder states as one process does", async () => {
    // A table of two cells is enough to ask for their ladders.
    const t = generateSailTable(CUTTER, () => {}, { forces: [5], twas: [TABLE_TWAS[8]!, TABLE_TWAS[9]!] });
    const tasks = ladderTasks(CUTTER, t).slice(0, 3);
    expect(tasks.length).toBeGreaterThan(0);
    const got = new Map<number, unknown>();
    await shareAmong(CUTTER, "ladder", tasks, 2, (i, states) => got.set(i, states), { execArgv: loader });
    tasks.forEach((k, i) => expect(got.get(i)).toEqual(measureLadderTask(CUTTER, k)));
  }, 120_000);

  it("fails when a worker fails", async () => {
    await expect(shareAmong(CUTTER, "cell", [{ f: 0, a: 0, force: 99, twa: 90 }], 1, () => {}, { execArgv: loader, silent: true })).rejects.toThrow(/worker/);
  }, 60_000);
});
