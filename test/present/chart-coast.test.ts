import { knownPoint } from "../../src/orders/dead-reckoning.ts";
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, type World } from "../../src/orders/world.ts";
import { chartCoast } from "../../src/present/chart-coast.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { BOTTOM_LETTERS } from "../../src/coast/coast.ts";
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

  it("gives soundings as close as the chart's spec asks, and closer in the areas it names (ChartSpec.soundings)", () => {
    const centre = toLatLon(TEST_ORIGIN, { x: 0, y: 300 }), mile = 1 / 60;
    const inArea = (c: { soundings: { lat: number; lon: number }[] }) => c.soundings.filter((s) => Math.hypot((s.lat - centre.lat) / mile, (s.lon - centre.lon) * Math.cos((centre.lat * Math.PI) / 180) / mile) < 0.25).length;
    const plain = chartCoast(bayWith({}))!;
    const every = chartCoast(bayWith({ soundings: { every: 400 } }))!;
    const closer = chartCoast(bayWith({ soundings: { every: 1852, closer: [{ x: 0, y: 300, radius: 450, every: 150 }] } }))!;
    expect(every.soundings.length).toBeGreaterThan(plain.soundings.length * 4);
    expect(inArea(closer)).toBeGreaterThan(6);
    expect(inArea(plain)).toBeLessThan(2);
    // Outside the closer area the lattice is the chart's own: the closer area adds, it does not crowd the rest.
    expect(closer.soundings.length - inArea(closer)).toBeLessThanOrEqual(plain.soundings.length);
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
    knownPoint(w, 1000, { kind: "start" }); // unsure of her place: the casts are pencilled, not written in ink (T103)
    keepLead(w, v, { by: "captain" });
    sail(w, 200);
    const casts = chartFrame(w).casts!;
    expect(casts.length).toBe(v.casts!.length);
    expect(casts.length).toBeGreaterThan(2);
    const last = v.casts![v.casts!.length - 1]!;
    expect(casts[casts.length - 1]).toMatchObject({ fathoms: last.fathoms, ...toLatLonRounded(w, last.reckoned!) });
  });

  // The landing at the chart (item 3): the arming's bottom beside the depth, in the period chart's notation (agreed
  // with 21): s sand, m mud, sh shell, g gravel, r rock; none for no bottom or a bottom not made out.
  it("pencils with each cast the bottom the arming brought up, in the chart's notation", () => {
    const w = bayWith({}), v = w.ships[0]!;
    knownPoint(w, 1000, { kind: "start" }); // unsure of her place: the casts are pencilled, not written in ink (T103)
    keepLead(w, v, { by: "captain" });
    sail(w, 200);
    const casts = chartFrame(w).casts!;
    const found = v.casts!.filter((k) => k.fathoms !== null);
    expect(found.length).toBeGreaterThan(0);
    for (const [i, k] of v.casts!.entries()) {
      expect(casts[i]!.bottom).toBe(k.fathoms === null || !k.bottom || k.bottom === "unknown" ? null : BOTTOM_LETTERS[k.bottom]);
    }
    expect(casts.some((c) => c.bottom !== null)).toBe(true);
  });
});

function toLatLonRounded(w: World, p: { x: number; y: number }) {
  const g = toLatLon(w.origin, p);
  return { lat: Math.round(g.lat * 1e6) / 1e6, lon: Math.round(g.lon * 1e6) / 1e6 };
}

describe("the casts at the terminal (the landing at the chart)", () => {
  it("are listed by the chart command below, with the depth and the bottom", async () => {
    const { startLevel } = await import("../../src/cli/game.ts");
    const { execute } = await import("../../src/cli/session.ts");
    const r = startLevel("landing", { seed: 6, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const w = r.session.clock.world;
    w.ships[0]!.ship.y = 2000; // in soundings
    execute(r.session, "keep the lead going");
    execute(r.session, "below");
    execute(r.session, "wait 5");
    expect(execute(r.session, "chart").join("\n")).toMatch(/The lead, the last casts pencilled: (?:\d\d:\d\d (?:\d+ (?:s|m|sh|g|r)|no bottom)(?:; |\.))+$/m);
  });
});

describe("the places the orders name, printed on the sheet (the landing at the chart, found in play)", () => {
  it("prints the cove and the two points in ink, and the sheet reaches them", async () => {
    const { landingLevel, COVE } = await import("../../src/cli/landing-level.ts");
    const w = landingLevel(11), f = chartFrame(w);
    expect(f.printed.filter((p) => p.kind === "place").map((p) => p.name)).toEqual(["the cove", "the west point", "the east point"]);
    const cove = toLatLon(w.origin, COVE);
    expect(cove.lat).toBeGreaterThan(f.sheet!.south);
    expect(cove.lat).toBeLessThan(f.sheet!.north);
  });
});
