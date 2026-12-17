import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, type World } from "../../src/orders/world.ts";
import { chartCoast } from "../../src/present/chart-coast.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { periodChart, type ChartSpec } from "../../src/coast/period-chart.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { keepLead } from "../../src/orders/lead.ts";
import type { Coast } from "../../src/coast/coast.ts";
import { F5_WEATHERLINESS, sail } from "../orders/support.ts";
import { PINNACLE, TEST_ORIGIN, testCoast } from "../coast/support.ts";

const MOVED = { x: PINNACLE.x + 300, y: PINNACLE.y };

function bayWith(spec: Partial<ChartSpec> | null): World {
  const base: Coast = { ...testCoast(), tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0: 2 } };
  const coast = spec ? { ...base, chart: periodChart(base, { block: 5, sheet: { dx: 0, dy: 0, rot: 0 }, ...spec }) } : base;
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: 90, speedKn: 0,
    wind: { from: 0, kn: 3 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast,
  });
  Object.assign(w.ships[0]!.ship, { x: 0, y: 200 });
  return w;
}

const near = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => Math.abs(a.lat - b.lat) < 1e-5 && Math.abs(a.lon - b.lon) < 1e-5;

describe("the chart's coast, as the page is sent it (the-coast.md, section 6; CS9)", () => {
  it("prints the rock where the chart's errors put it, and not where it is", () => {
    const c = chartCoast(bayWith({ fates: [{ x: PINNACLE.x, y: PINNACLE.y, fate: "moved", to: MOVED }] }))!;
    expect(c.rocks.some((r) => near(r, toLatLon(TEST_ORIGIN, MOVED)))).toBe(true);
    expect(c.rocks.some((r) => near(r, toLatLon(TEST_ORIGIN, PINNACLE)))).toBe(false);
  });

  it("leaves off a rock the chart leaves off, and marks a doubtful one", () => {
    expect(chartCoast(bayWith({ fates: [{ x: PINNACLE.x, y: PINNACLE.y, fate: "left-off" }] }))!.rocks).toHaveLength(0);
    expect(chartCoast(bayWith({ fates: [{ x: PINNACLE.x, y: PINNACLE.y, fate: "doubtful" }] }))!.rocks[0]!.doubtful).toBe(true);
  });

  it("gives soundings about a mile apart in whole fathoms, with the bottom's letter, and the shore", () => {
    const c = chartCoast(bayWith({}))!;
    expect(c.soundings.length).toBeGreaterThan(0);
    for (const s of c.soundings) expect(Number.isInteger(s.fathoms)).toBe(true);
    expect(c.soundings.every((s) => s.bottom === "s" || s.bottom === "r" || s.bottom === undefined)).toBe(true);
    expect(c.shore.length % 4).toBe(0);
    expect(c.shore.length).toBeGreaterThan(0); // the test bay's land to the south
  });

  it("says how far the sheet's graticule lies from the truth", () => {
    const w = bayWith({ sheet: { dx: -800, dy: 450, rot: 0 } });
    const g = chartCoast(w)!.graticule;
    expect(g.dLat).toBeGreaterThan(0);
    expect(g.dLon).toBeLessThan(0);
  });

  it("is none on the open sea", () => {
    const w = createWorld({ cls: ALBATROSS, name: "A", preset: "plain sail", heading: 90, speedKn: 0, wind: { from: 0, kn: 3 }, seed: 1, weatherliness: F5_WEATHERLINESS });
    expect(chartCoast(w)).toBeNull();
  });
});

describe("the casts pencilled on the chart (CS9)", () => {
  it("pencils each cast where the master reckoned she was, with the depth found", () => {
    const w = bayWith({}), v = w.ships[0]!;
    keepLead(w, v, { by: "captain" });
    sail(w, 200);
    const casts = chartFrame(w).casts!;
    expect(casts.length).toBe(v.casts!.length);
    expect(casts.length).toBeGreaterThan(2);
    const last = v.casts![v.casts!.length - 1]!;
    expect(casts[casts.length - 1]).toMatchObject({ fathoms: last.fathoms, ...toLatLonRounded(w, last.reckoned!) });
  });
});

function toLatLonRounded(w: World, p: { x: number; y: number }) {
  const g = toLatLon(w.origin, p);
  return { lat: Math.round(g.lat * 1e6) / 1e6, lon: Math.round(g.lon * 1e6) / 1e6 };
}
