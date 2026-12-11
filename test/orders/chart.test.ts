/**
 * The chart's record and the eraser (docs/design/the-chart-table.md, models 3 and 4, CT4): what is
 * pencilled on the chart, when, and by whom; nothing taken off but by the captain.
 */
import { describe, expect, it } from "vitest";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { chartOf, eraseMark, eraseOlderThan } from "../../src/orders/chart.ts";
import { goTo } from "../../src/orders/cabin.ts";
import { GLASS } from "../../src/orders/dead-reckoning.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { judgedRange } from "../../src/orders/clarity.ts";
import { frigateAtSea } from "./support.ts";

const run = (w: World, seconds: number) => { for (const end = w.t + seconds; w.t < end - 1e-9;) stepWorld(w); return w; };
const below = (w: World) => { goTo(w, "below"); run(w, 20); };
const up = (w: World) => { goTo(w, "deck"); run(w, 20); };
const of = (w: World, id: string) => chartOf(w).marks.filter((m) => m.of === id);

describe("the deck brief: everything the ship knows, plotted as the captain leaves the deck", () => {
  it("plots her position and the vessels she knows, stamped with the moment he left the deck", () => {
    const w = run(thickWeather(1), 1000); // the masthead hails the brig at 920 s
    const t = w.t;
    goTo(w, "below");
    const own = of(w, "apollo");
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ kind: "position", t, by: "brief" });
    const brig = of(w, "sylphe");
    expect(brig).toHaveLength(1);
    expect(brig[0]).toMatchObject({ kind: "bearing", t, by: "brief" }); // the masthead's report: a bearing, no range
  });

  it("a sail the deck sees hull down, too far to judge her distance, is pencilled as a bearing line", () => {
    const w = run(thickWeather(1), 2700);
    const k = ours(w).known!.list.sylphe!;
    expect(k.deck).toBe(true);
    expect(judgedRange(w, ours(w), "sylphe")).toBeNull();
    goTo(w, "below");
    expect(of(w, "sylphe")[0]).toMatchObject({ kind: "bearing", by: "brief" });
  });

  it("plots nothing the ship has not seen", () => {
    const w = thickWeather(1);
    goTo(w, "below");
    expect(of(w, "sylphe")).toEqual([]);
  });

  it("up and straight back down gives a fresh chart; a vessel's earlier marks stay", () => {
    const w = run(thickWeather(1), 1000);
    below(w);
    run(w, 600);
    up(w);
    goTo(w, "below");
    const brig = of(w, "sylphe");
    expect(brig.length).toBe(2);
    expect(brig[1]!.t).toBeGreaterThan(brig[0]!.t);
  });

  it("adds no mark of a thing not seen since it was last plotted", () => {
    const w = frigateAtSea({ seed: 1 });
    below(w);
    const before = chartOf(w).marks.filter((m) => m.kind !== "position").length;
    up(w);
    below(w);
    expect(chartOf(w).marks.filter((m) => m.kind !== "position").length).toBe(before);
  });
});

describe("the master's glass and reports sent below", () => {
  it("the master plots her reckoned position at each turn of the glass, the captain below or not", () => {
    const w = frigateAtSea({ seed: 1 });
    run(w, GLASS + 1);
    const own = of(w, "apollo");
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ kind: "position", by: "glass" });
  });

  it("a sail the masthead hails while the captain is below is plotted as reported: a bearing line", () => {
    const w = thickWeather(1);
    below(w);
    run(w, 1000);
    const brig = of(w, "sylphe");
    expect(brig.length).toBeGreaterThan(0);
    expect(brig[0]).toMatchObject({ kind: "bearing", by: "report" });
  });

  it("on deck, the reports are not plotted: the chart waits for the brief", () => {
    const w = run(thickWeather(1), 1000);
    expect(of(w, "sylphe")).toEqual([]);
  });
});

describe("the eraser (the user, 2026-12-10)", () => {
  it("rubs out one mark, and it is not put back unless the thing is seen since", () => {
    const w = run(thickWeather(1), 1000);
    goTo(w, "below");
    const mark = of(w, "sylphe")[0]!;
    expect(eraseMark(w, mark.id)).toBe(true);
    expect(of(w, "sylphe")).toEqual([]);
    expect(eraseMark(w, mark.id)).toBe(false);
  });

  it("rubs out every pencil mark older than a time", () => {
    const w = run(thickWeather(1), 1000);
    below(w);
    run(w, 1200);
    up(w);
    goTo(w, "below");
    const n = chartOf(w).marks.length;
    const gone = eraseOlderThan(w, 600);
    expect(gone).toBeGreaterThan(0);
    expect(chartOf(w).marks.length).toBe(n - gone);
    expect(chartOf(w).marks.every((m) => w.t - m.t <= 600)).toBe(true);
  });
});
