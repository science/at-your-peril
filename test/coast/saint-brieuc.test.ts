import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fromLatLon, type LatLon } from "../../src/core/geo.ts";
import { BOTTOMS, bottomAt, chartedDepth, tideHeight } from "../../src/coast/coast.ts";
import { coefficient, harmonicHeight } from "../../src/coast/tide.ts";
import { streamAt } from "../../src/coast/streams.ts";
import { KNOT } from "../../src/core/units.ts";
import { COAST_DIR, loadCoast } from "../../src/cli/coast-file.ts";

const coast = loadCoast();
const bay = { origin: coast.origin, coast, t: 0 };
const at = (p: LatLon) => fromLatLon(coast.origin, p);
/** The shallowest ground (m below datum; negative above it) within `r` metres of a place. */
function least(p: LatLon, r = 300): number {
  const c = at(p);
  let d = Infinity;
  for (let dx = -r; dx <= r; dx += 10) for (let dy = -r; dy <= r; dy += 10) d = Math.min(d, chartedDepth(bay, { x: c.x + dx, y: c.y + dy }));
  return d;
}
/** The highest astronomical tide above chart datum at Erquy (SHOM-IGN's Limite terre-mer). */
const HAT = 12.7;

describe("the bay of Saint-Brieuc's data (the-coast.md, CS2)", () => {
  it("carries its attribution, naming every source", () => {
    const text = readFileSync(join(COAST_DIR, "ATTRIBUTION.md"), "utf8");
    for (const source of ["EMODnet", "IGN", "Shom-IGN", "Litto3D", "Natures de fond", "AUGRIS", "REFMAR"]) expect(text).toContain(source);
    expect(existsSync(join(COAST_DIR, "README.md"))).toBe(true);
  });

  it("is a grid of 50 m cells over the bay, a few megabytes at most", () => {
    expect(coast.cell).toBe(50);
    expect(coast.cols * coast.cell).toBeGreaterThan(50_000);
    expect(coast.rows * coast.cell).toBeGreaterThan(45_000);
    expect(readFileSync(join(COAST_DIR, "saint-brieuc.bin.gz")).length).toBeLessThan(3e6);
  });

  it("has Cap Fréhel standing about 70 m above the sea", () => {
    const top = -least({ lat: 48.6847, lon: -2.3175 }) - HAT;
    expect(top).toBeGreaterThan(55);
    expect(top).toBeLessThan(75);
  });

  it("has the Grand Léjon drying at low water, in deep water all round", () => {
    expect(least({ lat: 48.7483, lon: -2.665 })).toBeLessThan(0);
    expect(chartedDepth(bay, at({ lat: 48.7483, lon: -2.69 }))).toBeGreaterThan(10);
  });

  it("has the sands of Saint-Brieuc drying, and the open bay deep", () => {
    expect(chartedDepth(bay, at({ lat: 48.54, lon: -2.68 }))).toBeLessThan(0);
    expect(chartedDepth(bay, at({ lat: 48.7, lon: -2.65 }))).toBeGreaterThan(15);
  });

  it("has Erquy's bay shoaling to a drying beach, its modern jetty and quays taken out", () => {
    expect(chartedDepth(bay, at({ lat: 48.6366, lon: -2.4700 }))).toBeLessThan(0);
    for (const p of [{ lat: 48.6354, lon: -2.4802 }, { lat: 48.6373, lon: -2.4812 }, { lat: 48.6364, lon: -2.4787 }, { lat: 48.635, lon: -2.4731 }]) {
      expect(chartedDepth(bay, at(p)), JSON.stringify(p)).toBeGreaterThan(-HAT);
    }
  });

  it("takes the shore round Erquy from Litto3D's 5 m survey", () => {
    const header = JSON.parse(readFileSync(join(COAST_DIR, "saint-brieuc.json"), "utf8")) as { sources?: { litto3d?: { cells: number; within: { lat: number; lon: number; km: number } } } };
    const l = header.sources?.litto3d;
    expect(l?.cells).toBeGreaterThan(1500);
    const erquy = at({ lat: 48.636, lon: -2.4686 }), centre = at(l!.within);
    expect(Math.hypot(centre.x - erquy.x, centre.y - erquy.y)).toBeLessThan(5000); // the five blocks run inland of it
    expect(l!.within.km).toBeLessThan(10);
  });

  it("knows the bottom by its kind where the charts have it", () => {
    // SHOM's fine sand (NFSF): the fine sands of Saint-Brieuc, folded into "sand" before CB1.
    expect(bottomAt(bay, at({ lat: 48.54, lon: -2.68 }))).toBe("fine sand");
    const kinds = new Set<string>();
    for (let k = 0; k < coast.bottom.length; k += 97) kinds.add(String(coast.bottom[k]));
    expect(kinds.size).toBeGreaterThanOrEqual(5);
  });

  it("has the finer kinds the surveys name, weed on the shallow rocks, and no unknown in the sea (the bottom on the chart, CB1)", () => {
    const counts = new Map<string, number>();
    let sea = 0, unknownSea = 0;
    for (let k = 0; k < coast.bottom.length; k++) {
      const kind = BOTTOMS[coast.bottom[k]!]!, d = coast.depth[k]! / 10;
      counts.set(kind, (counts.get(kind) ?? 0) + 1);
      if (d > -HAT) { sea++; if (kind === "unknown") unknownSea++; }
      if (kind === "weed") expect(d, "weed grows on rock covered at low water, under ten metres").toBeGreaterThanOrEqual(0);
    }
    expect(unknownSea / sea).toBe(0);
    for (const kind of ["fine sand", "coarse sand", "stones", "weed"]) expect(counts.get(kind) ?? 0, kind).toBeGreaterThan(100);
  });
});

/** The held-out month: Saint-Quay's observed heights for March 2024, never seen by the fit. */
const held = JSON.parse(readFileSync(join(import.meta.dirname, "../fixtures/coast/saint-quay-2024-03.json"), "utf8")) as { start: string; stepSeconds: number; z: (number | null)[] };

describe("the bay's tide (the-coast.md, CS3)", () => {
  const tide = coast.tide!;
  const start = Date.parse(held.start), step = held.stepSeconds * 1000;
  const errors: { dz: number; dt: number }[] = [];
  for (let i = 1; i + 1 < held.z.length; i++) {
    const [a, b, c] = [held.z[i - 1], held.z[i], held.z[i + 1]];
    if (a == null || b == null || c == null) continue;
    const high = b > a && b >= c, low = b < a && b <= c;
    if (!high && !low) continue;
    const off = (0.5 * (a - c)) / (a - 2 * b + c);
    const tObs = start + (i + off) * step, zObs = b - 0.25 * (a - c) * off;
    let tBest = tObs, zBest = harmonicHeight(tide.constants, tObs);
    for (let t = tObs - 2 * step; t <= tObs + 2 * step; t += 60_000) {
      const z = harmonicHeight(tide.constants, t);
      if (high ? z > zBest : z < zBest) { zBest = z; tBest = t; }
    }
    errors.push({ dz: Math.abs(zBest - zObs), dt: Math.abs(tBest - tObs) / 60_000 });
  }
  const median = (xs: number[]) => [...xs].sort((p, q) => p - q)[xs.length >> 1]!;

  it("gives a month's high and low waters it never saw within 0.3 m and 15 minutes", () => {
    expect(errors.length).toBeGreaterThan(110);
    expect(median(errors.map((e) => e.dz))).toBeLessThan(0.3);
    expect(median(errors.map((e) => e.dt))).toBeLessThan(15);
  });

  it("rises about ten metres at the springs of March 1796 and half that at the neaps", () => {
    const ranges: number[] = [];
    for (let d = 0; d < 15; d++) {
      const day = Date.UTC(1796, 2, 1 + d);
      let hi = -Infinity, lo = Infinity;
      for (let t = 0; t < 25 * 3600; t += 600) {
        const z = tideHeight({ ...bay, epoch: day }, t, { x: 0, y: 0 });
        hi = Math.max(hi, z); lo = Math.min(lo, z);
      }
      ranges.push(hi - lo);
    }
    expect(Math.max(...ranges)).toBeGreaterThan(9);
    expect(Math.min(...ranges)).toBeLessThan(6);
    const springs = Date.UTC(1796, 2, 1 + ranges.indexOf(Math.max(...ranges)), 12);
    expect(coefficient(tide.constants, springs)).toBeGreaterThan(85);
  });
});

describe("the bay's streams (the-coast.md, CS4)", () => {
  /** The most a stream runs (knots) at a place over the days of March 1796 named (the first fifteen). */
  function strongest(p: LatLon, days = Array.from({ length: 15 }, (_, i) => i + 1)): number {
    let best = 0;
    for (const d of days) {
      const w = { ...bay, epoch: Date.UTC(1796, 2, d, 8), current: { east: 0, north: 0 } };
      for (let t = 0; t < 13 * 3600; t += 600) {
        const s = streamAt(w, at(p), t);
        best = Math.max(best, Math.hypot(s.east, s.north) / KNOT);
      }
    }
    return best;
  }

  it("runs about four knots in the Ferlas at a mean spring tide, more at the equinox's", () => {
    let mean = 0, near = Infinity;
    for (let d = 1; d <= 30; d++) {
      const c = coefficient(coast.tide!.constants, Date.UTC(1796, 2, d, 12));
      if (Math.abs(c - 95) < near) { near = Math.abs(c - 95); mean = d; }
    }
    const kn = strongest({ lat: 48.832, lon: -2.995 }, [mean]);
    expect(kn).toBeGreaterThan(3.5);
    expect(kn).toBeLessThan(4.5);
    expect(strongest({ lat: 48.832, lon: -2.995 })).toBeGreaterThan(kn);
  });

  it("runs about a knot in the open bay", () => {
    const kn = strongest({ lat: 48.75, lon: -2.62 });
    expect(kn).toBeGreaterThan(0.7);
    expect(kn).toBeLessThan(1.5);
  });

  it("names a source for every zone", () => {
    for (const z of coast.streams ?? []) expect(z.source.length, z.name).toBeGreaterThan(10);
    expect(coast.streams?.length).toBeGreaterThanOrEqual(5);
  });
});

describe("the captain's chart of the bay (the-coast.md, section 6; CS9)", () => {
  it("has the captain's chart of it, its sheet about half a mile off and some of its rocks wrong (CS9)", () => {
    const chart = coast.chart!;
    expect(chart).toBeDefined();
    expect(Math.hypot(chart.sheet.dx, chart.sheet.dy)).toBeGreaterThan(800);
    expect(Math.hypot(chart.sheet.dx, chart.sheet.dy)).toBeLessThan(1100);
    expect(chart.rocks).toHaveLength(coast.dangers.length);
    const share = (fate: string) => chart.rocks.filter((r) => r.fate === fate).length / chart.rocks.length;
    expect(share("kept")).toBeGreaterThan(0.25);
    expect(share("left-off")).toBeGreaterThan(0.03);
    expect(share("moved")).toBeGreaterThan(0.1);
  });
});
