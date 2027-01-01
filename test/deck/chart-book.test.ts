/**
 * The chart book (docs/design/the-chart-book.md): the wide sheets on Mercator's projection, what is measured on them, their order in the book and its turning.
 */
import { describe, expect, it } from "vitest";
import { PAGES, pagesFor, turned, WIDE } from "../../tools/deck/src/chart-book.ts";
import { advance, fit, fromLocal, local, offset, sailing, toScreen, type PageSheet } from "../../tools/deck/src/chart.ts";

const FIGHT = { lat: 48.45, lon: -6 }, PLYMOUTH = { lat: 50.333, lon: -4.15 }, PORTSMOUTH = { lat: 50.767, lon: -1.1 }, HELIER = { lat: 49.17, lon: -2.117 }, BAY = { lat: 48.66, lon: -2.5 };
const channel = WIDE.find((w) => w.id === "channel")!.sheet;
const close: PageSheet = { south: 48.5, north: 48.8, west: -2.8, east: -2.3 };
/** The great circle between two places, in minutes of arc. */
const great = (a: typeof FIGHT, b: typeof FIGHT) => { const r = Math.PI / 180; return (Math.acos(Math.sin(a.lat * r) * Math.sin(b.lat * r) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.cos((a.lon - b.lon) * r)) / r) * 60; };

describe("a wide sheet is on Mercator's projection", () => {
  it("places come back where they were put", () => {
    for (const p of [FIGHT, PLYMOUTH, PORTSMOUTH, HELIER]) {
      const q = fromLocal(channel, local(channel, p));
      expect(q.lat).toBeCloseTo(p.lat, 9); expect(q.lon).toBeCloseTo(p.lon, 9);
    }
  });

  it("a distance is the globe's, from the far west to Portsmouth, and not the flat sea's", () => {
    for (const [a, b] of [[FIGHT, PLYMOUTH], [FIGHT, PORTSMOUTH], [PLYMOUTH, PORTSMOUTH], [HELIER, PORTSMOUTH]] as const) expect(Math.abs(sailing(channel, a, b).miles - great(a, b))).toBeLessThan(0.3);
  });

  it("a course is the angle the line makes with the meridian on the paper", () => {
    const v = fit(channel, 1400, 900), a = toScreen(v, 1400, 900, local(channel, FIGHT)), b = toScreen(v, 1400, 900, local(channel, PORTSMOUTH));
    const drawn = (Math.atan2(b.px - a.px, a.py - b.py) * 180) / Math.PI;
    expect(sailing(channel, FIGHT, PORTSMOUTH).bearing).toBeCloseTo(drawn, 6);
  });

  it("a run of so many miles ends at the place they measure to, due east too", () => {
    for (const b of [PORTSMOUTH, { lat: FIGHT.lat, lon: -3 }]) {
      const q = advance(channel, FIGHT, offset(channel, FIGHT, b));
      expect(q.lat).toBeCloseTo(b.lat, 6); expect(q.lon).toBeCloseTo(b.lon, 6);
    }
  });
});

it("the close chart measures as it did, on the flat sheet", () => {
  const a = { lat: 48.6, lon: -2.6 }, b = { lat: 48.7, lon: -2.4 }, p = local(close, a), q = local(close, b);
  expect(sailing(close, a, b).miles).toBe(Math.hypot(q.e - p.e, q.n - p.n));
});

describe("the book's pages", () => {
  it("the index, the close chart, then the sheets she is on from the nearest view to the widest, then the rest", () => {
    expect(pagesFor(BAY)).toEqual(["index", "close", "jersey", "channel", "lizard", "ushant"]);
    expect(pagesFor(FIGHT)).toEqual(["index", "close", "ushant", "channel", "jersey", "lizard"]);
  });
  it("every page is in it wherever she is, and when her place is not known", () => {
    for (const p of [BAY, PLYMOUTH, null]) expect([...pagesFor(p)].sort()).toEqual([...PAGES].sort());
  });
  it("turns a page at a time and stops at the covers", () => {
    expect(turned("close", 1, BAY)).toBe("jersey");
    expect(turned("close", -1, BAY)).toBe("index");
    expect(turned("index", -1, BAY)).toBe("index");
    expect(turned("ushant", 1, BAY)).toBe("ushant");
  });
});

describe("the coast on the wide sheets", () => {
  /** The nearest the drawn shore comes to a place (miles). */
  const toShore = (w: (typeof WIDE)[number], p: { lat: number; lon: number }) => {
    let best = Infinity; const at = local(w.sheet, p), xs = w.coast.shore;
    for (let k = 0; k + 3 < xs.length; k += 4) {
      const a = local(w.sheet, { lat: xs[k]!, lon: xs[k + 1]! }), b = local(w.sheet, { lat: xs[k + 2]!, lon: xs[k + 3]! }), dx = b.e - a.e, dy = b.n - a.n, len2 = dx * dx + dy * dy;
      const t = len2 ? Math.max(0, Math.min(1, ((at.e - a.e) * dx + (at.n - a.n) * dy) / len2)) : 0;
      best = Math.min(best, Math.hypot(a.e + t * dx - at.e, a.n + t * dy - at.n));
    }
    return best;
  };
  it("has every place it names within two miles of its shore, and on its paper", () => {
    for (const w of WIDE) for (const n of w.names) {
      expect(n.lat > w.sheet.south && n.lat < w.sheet.north && n.lon > w.sheet.west && n.lon < w.sheet.east, `${n.name} on ${w.id}`).toBe(true);
      if (n.kind !== "water") expect(toShore(w, n), `${n.name} on ${w.id}`).toBeLessThan(2);
    }
  });
  it("prints soundings few enough to read, and none on the land's side of the drying line", () => {
    for (const w of WIDE) {
      expect(w.coast.soundings.length, w.id).toBeGreaterThan(40);
      expect(w.coast.soundings.length, w.id).toBeLessThan(450);
      for (const s of w.coast.soundings) expect(s.fathoms).toBeGreaterThanOrEqual(0);
    }
  });
});
