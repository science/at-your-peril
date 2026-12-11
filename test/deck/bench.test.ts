import { describe, expect, it } from "vitest";
import { benchCases, compareLines, frameStats, layerCosts, reportLines, LAYERS, type BenchReport, type CaseResult } from "../../tools/deck/src/bench.ts";

const result = (name: string, group: CaseResult["group"], median: number, more: Partial<CaseResult> = {}): CaseResult => ({
  group, name, frames: 100, fps: 1000 / median, median, p95: median * 1.2, p99: median * 1.5, worst: median * 2, slow: 0,
  update: 1, render: 2, gpu: null, calls: 300, triangles: 500_000, ...more,
});

const report = (cases: CaseResult[]): BenchReport => ({
  kind: "deck-bench", v: 1, at: "2026-12-11T10:00:00.000Z", userAgent: "test", gpu: "Test GPU",
  size: { width: 1600, height: 900, devicePixelRatio: 2, pixelRatio: 2 }, game: { scenario: "sham-fight", t: 1500, paused: true, rate: 1, vessels: 1, marks: 3 },
  settle: 1, measure: 3, complete: true, cases,
});

describe("the graphics bench (tools/deck/src/bench.ts)", () => {
  it("reads frame intervals as frames a second, the median and the slow tail", () => {
    const s = frameStats([...Array(90).fill(16), ...Array(9).fill(20), 50]);
    expect(s.frames).toBe(100);
    expect(s.median).toBe(16);
    expect(s.p95).toBe(20);
    expect(s.worst).toBe(50);
    expect(s.fps).toBeCloseTo(1000 / ((90 * 16 + 9 * 20 + 50) / 100), 6);
    // Frames slower than 30 a second.
    expect(s.slow).toBeCloseTo(0.01, 6);
    expect(frameStats([]).frames).toBe(0);
  });

  it("sweeps the views, each place on deck, the glass, looking round, smoke, and each layer taken away", () => {
    const cases = benchCases({ stations: ["larboard", "starboard", "taffrail", "forecastle"] });
    const groups = new Set(cases.map((c) => c.group));
    expect([...groups]).toEqual(["views", "stations", "glass", "motion", "load", "layers"]);
    expect(new Set(cases.map((c) => c.name)).size).toBe(cases.length);
    // Every compass quarter at the horizon, and up into the sails and down at the deck.
    const views = cases.filter((c) => c.group === "views");
    for (const yaw of [0, 45, 90, 135, 180, -135, -90, -45]) expect(views.some((c) => c.view.yaw === yaw && c.view.pitch === "horizon")).toBe(true);
    expect(views.some((c) => typeof c.view.pitch === "number" && c.view.pitch > 20)).toBe(true);
    expect(views.some((c) => typeof c.view.pitch === "number" && c.view.pitch < -20)).toBe(true);
    // Each place on deck.
    for (const s of [0, 1, 2, 3]) expect(cases.some((c) => c.group === "stations" && c.view.station === s)).toBe(true);
    expect(cases.filter((c) => c.group === "glass").every((c) => c.view.glass)).toBe(true);
    expect(cases.some((c) => c.group === "motion" && (c.pan ?? 0) > 0)).toBe(true);
    expect(cases.some((c) => (c.smoke ?? 0) > 0)).toBe(true);
    // The layers: a baseline, then each layer hidden alone, the shadows off, a lower resolution, and all hidden.
    const layers = cases.filter((c) => c.group === "layers");
    expect(layers[0]!.name).toBe("baseline");
    for (const l of LAYERS) expect(layers.some((c) => c.hide?.length === 1 && c.hide[0] === l)).toBe(true);
    expect(layers.some((c) => c.shadows === false)).toBe(true);
    expect(layers.some((c) => c.pixelRatio === 1)).toBe(true);
    expect(layers.some((c) => c.hide?.length === LAYERS.length)).toBe(true);
  });

  it("runs only the groups asked for", () => {
    const cases = benchCases({ stations: ["a", "b"], only: ["glass", "layers"] });
    expect(new Set(cases.map((c) => c.group))).toEqual(new Set(["glass", "layers"]));
  });

  it("says what each layer costs: the baseline's frame time less the frame time without it", () => {
    const costs = layerCosts([
      result("baseline", "layers", 20, { gpu: 15 }),
      result("without the sea", "layers", 12, { gpu: 7 }),
      result("without the shadows", "layers", 18, { gpu: 13 }),
      result("ahead", "views", 30),
    ]);
    expect(costs[0]).toMatchObject({ name: "without the sea", ms: 8, gpu: 8 });
    expect(costs[1]).toMatchObject({ name: "without the shadows", ms: 2, gpu: 2 });
    expect(costs).toHaveLength(2);
  });

  it("writes a report: the machine, the slowest cases first, each group, and the layers' costs", () => {
    const lines = reportLines(report([
      result("ahead", "views", 16.7),
      result("glass on the nearest ship", "glass", 40),
      result("baseline", "layers", 20),
      result("without the sea", "layers", 12),
    ]));
    const text = lines.join("\n");
    expect(text).toMatch(/Test GPU/);
    expect(text).toMatch(/1600 × 900/);
    const slowest = lines.findIndex((l) => /^Slowest/.test(l));
    expect(lines[slowest + 1]).toMatch(/glass on the nearest ship: 25 fps/);
    expect(text).toMatch(/without the sea: saves 8\.0 ms/);
    expect(text).not.toMatch(/\|/); // a list, not a table
  });

  it("warns when the baseline already runs at the ceiling, where frame times cannot show a layer's cost", () => {
    const capped = reportLines(report([result("baseline", "layers", 16.7), result("without the sea", "layers", 16.6), result("everything hidden (the page's ceiling)", "layers", 16.6)])).join("\n");
    expect(capped).toMatch(/already runs at the ceiling/);
    const slow = reportLines(report([result("baseline", "layers", 30), result("everything hidden (the page's ceiling)", "layers", 16.6)])).join("\n");
    expect(slow).not.toMatch(/already runs at the ceiling/);
  });

  it("names the views as a seaman would", () => {
    const names = benchCases({ stations: [] }).filter((c) => c.group === "views").map((c) => c.name);
    expect(names).toContain("on the starboard bow");
    expect(names).toContain("abeam to starboard");
    expect(names.some((n) => n.startsWith("on abeam"))).toBe(false);
  });

  it("compares two runs case by case", () => {
    const a = report([result("ahead", "views", 20), result("glass ahead", "glass", 40)]);
    const b = report([result("ahead", "views", 10), result("only in b", "views", 10)]);
    const text = compareLines(a, b).join("\n");
    expect(text).toMatch(/ahead: 50 → 100 fps \(\+100%\)/);
    expect(text).toMatch(/glass ahead: 25 fps, not in the second run/);
    expect(text).toMatch(/only in b: 100 fps, not in the first run/);
  });
});
