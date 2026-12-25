import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { measureSettled, measureSteady } from "../../src/trials/sea-trials.ts";
import {
  cellTasks, classFingerprint, generateLadders, generateSailTable, ladderTasks, lightAirsAgain, measureCellTask, measureLadderTask, measurePlan, quickPlan, shareAmong,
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

describe("the tables kept in the game", () => {
  // One written with `--out`, to be compared, names its type by the full path of the sail-table.ts that made it: copied
  // into the game it passes the type check on that machine alone (beaa41ec, T136; T215).
  const folder = new URL("../../src/trials/sail-tables/", import.meta.url);
  for (const file of readdirSync(folder).filter((f) => f !== "index.ts")) {
    it(`import from the game and from nowhere else: ${file}`, () => {
      const from = [...readFileSync(new URL(file, folder), "utf8").matchAll(/^import .* from (.*);$/gm)].map((m) => m[1]);
      expect(from).toEqual(['"../sail-table.ts"']);
    });
  }
});

describe("the light airs of a table made again (`--light`)", () => {
  // The cutter on one point of sail, in a light air and a fresh breeze, each cell and ladder marked so that a kept one shows.
  const only = { forces: [2, 5], twas: [TABLE_TWAS[16]!] };
  const kept = () => {
    const t = generateSailTable(CUTTER, () => {}, only);
    t.cells = t.cells.map((byTwa) => byTwa.map((byPreset) => byPreset.map(([, stress]): [number, number] => [99, stress])));
    t.ladders = t.cells.map((byTwa) => byTwa.map((byPreset) => byPreset.map(() => "kept")));
    return t;
  };

  it("force 1 and 2's plans and their ladders are measured again, and everything from force 3 up is kept (T172 item 4)", () => {
    const t = kept();
    const light = generateSailTable(CUTTER, () => {}, { ...only, forces: [2] });
    light.ladders = generateLadders(CUTTER, light);
    expect(light.ladders[0]![0]!.some((text) => text.split(" ").length > 1)).toBe(true);
    const again = lightAirsAgain(CUTTER, t, light);
    expect(again.cells).toEqual([light.cells[0], t.cells[1]]);
    expect(again.ladders).toEqual([light.ladders[0], t.ladders[1]]);
  });

  it("a stale table is refused: the whole of it wants making again", () => {
    const t = { ...kept(), fingerprint: "old" };
    expect(() => lightAirsAgain(CUTTER, t, t)).toThrow(/stale/);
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
