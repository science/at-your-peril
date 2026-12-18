/**
 * The god view's coast (the-coast.md, section 7; CS10): in each frame, the tide, the stream at our ship, the water
 * under her keel and the shoals the master believes in; on each ship, aground; and once, beside the coast's grid,
 * the chart's errors over the truth.
 */
import { describe, expect, it } from "vitest";
import { snapshot } from "../../src/inspect/frame.ts";
import { bottomErrors, chartErrors } from "../../src/inspect/coast-grid.ts";
import { BOTTOM_LETTERS, bottomAt, bottomsAt, bottomNotation } from "../../src/coast/coast.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { streamAt } from "../../src/coast/streams.ts";
import { draughtOf } from "../../src/orders/lighten.ts";
import { ours } from "../../src/orders/world.ts";
import { fromLatLon } from "../../src/core/geo.ts";
import { CABLE } from "../../src/core/units.ts";
import { frigateAtSea } from "../orders/support.ts";

describe("the coast in the god view's frame (CS10)", () => {
  it("gives the true water under her keel, and the stream where she is", () => {
    const w = landingLevel(1), v = ours(w), f = snapshot(w);
    const under = depthAt(w, v.ship) - draughtOf(v);
    expect(f.coast!.underKeel).toBeCloseTo(under, 1);
    const s = streamAt(w, v.ship), kn = Math.hypot(s.east, s.north) / 0.514444;
    if (kn < 0.05) expect(f.coast!.stream).toBeUndefined();
    else {
      expect(f.coast!.stream!.kn).toBeCloseTo(kn, 1);
      expect(f.coast!.stream!.dir).toBeCloseTo(((Math.atan2(s.east, s.north) * 180) / Math.PI + 360) % 360, 0);
    }
  });

  it("gives the shoals the master has spoken of, apart from the truth", () => {
    const w = landingLevel(1), v = ours(w);
    expect(snapshot(w).coast!.believed).toBeUndefined();
    v.shoals = [{ x: 120, y: -340 }];
    expect(snapshot(w).coast!.believed).toEqual([{ x: 120, y: -340 }]);
  });

  it("marks a ship aground: where she touched, on what, and whether she has bilged", () => {
    const w = landingLevel(1), v = ours(w);
    expect(snapshot(w).ships[0]!.aground).toBeUndefined();
    v.ship.aground = { since: 0, at: "forefoot", lacking: 0.3, borne: 1e5, bottom: "rock" };
    expect(snapshot(w).ships[0]!.aground).toEqual({ at: "forefoot", bottom: "rock", lacking: 0.3 });
    v.ship.aground.bilged = 12;
    expect(snapshot(w).ships[0]!.aground).toMatchObject({ bilged: true });
  });

  it("has no coast part on the open sea", () => {
    expect(snapshot(frigateAtSea()).coast).toBeUndefined();
  });
});

describe("the chart's wrong bottoms at its soundings, sent once (the bottom on the chart, CB4)", () => {
  it("is none on the open sea, and none where the coast has no period chart", () => {
    expect(bottomErrors(frigateAtSea())).toBeNull();
    expect(bottomErrors(anchorageLevel(1))).toBeNull();
  });

  it("gives each sounding on the raid's chart whose true bottom is none of the kinds it writes, in the world's plane", () => {
    const w = raidLevel(1), errors = bottomErrors(w)!, coast = w.coast!;
    expect(errors.length).toBeGreaterThan(5);
    const shift = fromLatLon(w.origin, coast.origin);
    // Carried back to the coast's plane (to a metre or so), nearly every one reads the same off the truth and the chart.
    let agree = 0;
    for (const e of errors) {
      const p = { x: e.x - shift.x, y: e.y - shift.y };
      expect(e.chart.split(".")).not.toContain(e.truth);
      const real = BOTTOM_LETTERS[bottomAt({ origin: coast.origin, coast, t: 0 }, p)];
      const chart = bottomNotation(bottomsAt({ origin: coast.origin, coast: coast.chart!, t: 0 }, p));
      if (real === e.truth && chart === e.chart) agree++;
    }
    expect(agree / errors.length).toBeGreaterThan(0.9);
  });
});

describe("the chart's errors over the truth, sent once (CS10)", () => {
  it("is none on the open sea, and none where the coast has no period chart (the fixture bay)", () => {
    expect(chartErrors(frigateAtSea())).toBeNull();
    // The anchorage's fixture bay keeps its own soundings; the landing's has a period chart (COVE_CHART).
    expect(chartErrors(anchorageLevel(1))).toBeNull();
  });

  it("gives every rock the old chart does not keep: its true place, its fate, and where the chart puts a moved or doubled one", () => {
    const w = raidLevel(1), errors = chartErrors(w)!;
    const period = w.coast!.chart!;
    expect(errors.length).toBe(period.rocks.filter((r) => r.fate !== "kept").length);
    expect(new Set(errors.map((e) => e.fate))).toEqual(new Set(["moved", "doubled", "doubtful", "left-off"]));
    // In the world's plane: a rock's true place, carried from the coast's plane.
    const shift = fromLatLon(w.origin, w.coast!.origin);
    const first = period.rocks.find((r) => r.fate === "moved")!, e = errors.find((x) => x.fate === "moved")!;
    expect(e.x).toBeCloseTo(first.x + shift.x, -1);
    expect(e.y).toBeCloseTo(first.y + shift.y, -1);
    for (const x of errors.filter((x) => x.fate === "moved" || x.fate === "doubled")) {
      const d = Math.hypot(x.to!.x - x.x, x.to!.y - x.y);
      expect(d).toBeGreaterThan(0.9 * CABLE);
      expect(d).toBeLessThan(2.1 * CABLE);
    }
    for (const x of errors.filter((x) => x.fate === "doubtful" || x.fate === "left-off")) expect(x.to).toBeUndefined();
  });
});
