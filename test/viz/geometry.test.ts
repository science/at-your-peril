import { describe, expect, it } from "vitest";
import {
  bodyToWorld, worldToScreen, screenToWorld, shipToScreen, hullOutline, shipDrawScale, yardEnds, studdingSailEnds, foreAftSail,
  rudderBlade, compassToScreen, windBarbs, leewayArc, forceLength, scaleBar, deadAngle, layLines, laneEdges, rangeBearing, chartGrid, type Camera,
} from "../../tools/viz/src/geometry.ts";

const cam = (o: Partial<Camera> = {}): Camera => ({ cx: 0, cy: 0, scale: 1, rotation: 0, width: 800, height: 600, ...o });
const close = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  expect(a.x).toBeCloseTo(b.x, 6);
  expect(a.y).toBeCloseTo(b.y, 6);
};

describe("frames of reference", () => {
  it("body axes (x forward, y starboard) to the world (x east, y north)", () => {
    close(bodyToWorld({ x: 0, y: 0, heading: 90 }, 10, 0), { x: 10, y: 0 }); // heading east, ahead is east
    close(bodyToWorld({ x: 0, y: 0, heading: 90 }, 0, 10), { x: 0, y: -10 }); // her starboard side is south
    close(bodyToWorld({ x: 5, y: 5, heading: 0 }, 10, 10), { x: 15, y: 15 });
  });

  it("the world to the screen, north up, and back", () => {
    const c = cam({ cx: 100, cy: 100, scale: 2 });
    close(worldToScreen(c, { x: 100, y: 100 }), { x: 400, y: 300 }); // the centre of the view
    close(worldToScreen(c, { x: 110, y: 100 }), { x: 420, y: 300 }); // east is right
    close(worldToScreen(c, { x: 100, y: 110 }), { x: 400, y: 280 }); // north is up
    close(screenToWorld(c, worldToScreen(c, { x: 123, y: -45 })), { x: 123, y: -45 });
  });

  it("heading up: the screen's up is the camera's bearing", () => {
    const c = cam({ rotation: 90 });
    close(worldToScreen(c, { x: 10, y: 0 }), { x: 400, y: 290 }); // east is up
    close(worldToScreen(c, { x: 0, y: 10 }), { x: 390, y: 300 }); // north is to the left
    close(screenToWorld(c, worldToScreen(c, { x: 7, y: 3 })), { x: 7, y: 3 });
  });

  it("a compass bearing as a screen direction", () => {
    close(compassToScreen(0, 0), { x: 0, y: -1 });
    close(compassToScreen(90, 0), { x: 1, y: 0 });
    close(compassToScreen(90, 90), { x: 0, y: -1 }); // heading up on an easterly course
  });
});

describe("the ship drawn at its true scale or as a symbol", () => {
  it("is drawn to scale when large enough, and as a fixed-size symbol when not", () => {
    expect(shipDrawScale(2, 40, "auto")).toBe(2);
    expect(shipDrawScale(0.01, 40, "auto")).toBeCloseTo(48 / 40); // a 48-pixel symbol
    expect(shipDrawScale(0.01, 40, "true")).toBe(0.01);
    expect(shipDrawScale(2, 40, "symbol")).toBeCloseTo(48 / 40);
  });

  it("places ship-relative points round her true position on screen", () => {
    const c = cam();
    const pose = { x: 0, y: 0, heading: 90 };
    close(shipToScreen(c, pose, 2, 10, 0), { x: 420, y: 300 }); // her bow, east of her, on screen right
  });

  it("has a pointed bow forward and a transom aft", () => {
    const pts = hullOutline(40, 12);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    expect(Math.max(...xs)).toBe(20);
    expect(Math.min(...xs)).toBe(-20);
    expect(Math.max(...ys)).toBeCloseTo(6);
    expect(pts.filter((p) => p[0] === 20)).toHaveLength(1);
  });

});

describe("rig and rudder", () => {
  it("square yards lie across the mast at their brace angle", () => {
    const [a, b] = yardEnds(-1, 90, 20); // braced square
    expect(a[0]).toBeCloseTo(-1);
    expect(a[1]).toBeCloseTo(-10);
    expect(b[0]).toBeCloseTo(-1);
    expect(b[1]).toBeCloseTo(10);
    const [c, d] = yardEnds(0, 30, 20); // braced sharp up
    expect(Math.abs(c[1] - d[1])).toBeCloseTo(10); // 20·sin 30
  });

  it("studding sails stand out beyond both yardarms, along the yard", () => {
    const [[a0, a1], [b0, b1]] = studdingSailEnds(-1, 90, 20, 8); // square yard 20 long, 8 out each side
    expect(a0).toEqual([expect.closeTo(-1), expect.closeTo(-18)]);
    expect(a1).toEqual([expect.closeTo(-1), expect.closeTo(-10)]);
    expect(b0).toEqual([expect.closeTo(-1), expect.closeTo(10)]);
    expect(b1).toEqual([expect.closeTo(-1), expect.closeTo(18)]);
  });

  it("fore-and-aft sails run aft from the luff, sheeted to the side the brace names", () => {
    const { luff, clew } = foreAftSail(10, 20, 10); // + brace: sheeted to larboard
    expect(luff[0]).toBeGreaterThan(clew[0]);
    expect(clew[1]).toBeLessThan(0); // larboard is −y
    expect(foreAftSail(10, -20, 10).clew[1]).toBeGreaterThan(0);
  });

  it("the rudder's trailing edge goes to starboard for + rudder (turning her to starboard)", () => {
    const { pivot, tip } = rudderBlade(40, 10, 5);
    expect(pivot).toEqual([-20, 0]);
    expect(tip[0]).toBeLessThan(-20);
    expect(tip[1]).toBeGreaterThan(0);
  });
});

describe("vectors and scales", () => {
  it("draws forces on a log scale by default, so small and large both show", () => {
    expect(forceLength(0, "log", 30)).toBe(0);
    const small = forceLength(1_000, "log", 30), big = forceLength(100_000, "log", 30);
    expect(big / small).toBeLessThan(10);
    expect(forceLength(100_000, "linear", 30) / forceLength(1_000, "linear", 30)).toBeCloseTo(100);
  });

  it("picks a round scale bar in yards, cables or miles", () => {
    expect(scaleBar(1, 150)).toMatchObject({ label: "100 yd" });
    expect(scaleBar(0.05, 150)).toMatchObject({ label: "1 mi" });
    const b = scaleBar(0.5, 150);
    expect(b.px).toBeLessThanOrEqual(150);
    expect(b.px).toBeCloseTo(b.metres * 0.5);
  });

  it("measures range and bearing", () => {
    const r = rangeBearing({ x: 0, y: 0 }, { x: 1852, y: 1852 });
    expect(r.bearing).toBeCloseTo(45);
    expect(r.metres).toBeCloseTo(1852 * Math.SQRT2);
    expect(r.label).toMatch(/1\.41 mi/);
  });
});

describe("sailing geometry", () => {
  it("the dead angle: the headings she cannot lie, either side of the wind", () => {
    expect(deadAngle(45, 60)).toEqual({ from: 345, to: 105 });
  });

  it("lay lines run down from the mark at her made-good angle off the wind", () => {
    const [stbd, lbd] = layLines({ x: 0, y: 0 }, 0, 70, 1000); // wind from the north
    expect(stbd.y).toBeLessThan(0); // downwind of the mark
    expect(Math.abs(stbd.x)).toBeCloseTo(1000 * Math.sin(70 * Math.PI / 180));
    expect(Math.sign(stbd.x)).toBe(-Math.sign(lbd.x));
  });

  it("the master's lane is a strip either side of the wind's line through the mark", () => {
    const [left, right] = laneEdges({ x: 0, y: 0 }, 0, 1852, 5000);
    expect(left[0].x).toBeCloseTo(-1852);
    expect(right[0].x).toBeCloseTo(1852);
    expect(left[1].y).toBeCloseTo(-5000);
  });
});

describe("wind barbs and the leeway arc", () => {
  it("draws the wind's speed as barbs, rounded to 5 kn: a pennant 50, a full barb 10, a half 5", () => {
    expect(windBarbs(2)).toEqual([]);
    expect(windBarbs(5)).toEqual(["half"]);
    expect(windBarbs(13)).toEqual(["full", "half"]);
    expect(windBarbs(24)).toEqual(["full", "full", "half"]);
    expect(windBarbs(65)).toEqual(["pennant", "full", "half"]);
  });

  it("the leeway arc runs from her heading to her track through the water", () => {
    // Heading north, set 5 degrees to larboard by the wind on her starboard side.
    expect(leewayArc(0, 5, -0.44)).toEqual({ from: 0, to: expect.closeTo(-5, 0) });
    expect(leewayArc(90, 0.2, 0.0)).toBeNull(); // no way on her: no arc
  });
});

describe("the latitude and longitude grid", () => {
  const origin = { lat: 50, lon: -(4 + 20 / 60) };

  it("chooses a round spacing that keeps the lines at least the asked distance apart", () => {
    const c = cam({ scale: 0.1 }); // 1′ of latitude is 185 px
    const g = chartGrid(c, origin, 100);
    expect(g.stepMinutes).toBe(1);
    const ys = g.parallels.map((l) => l.a.y).sort((a, b) => a - b);
    expect(ys[1]! - ys[0]!).toBeCloseTo(185.2, 6);
    // Longitude is narrower by cos 50°: one minute is 119 px, still over 100.
    const xs = g.meridians.map((l) => l.a.x).sort((a, b) => a - b);
    expect(xs[1]! - xs[0]!).toBeCloseTo(185.2 * Math.cos(50 * Math.PI / 180), 6);
  });

  it("widens the spacing as the view zooms out", () => {
    expect(chartGrid(cam({ scale: 0.01 }), origin, 100).stepMinutes).toBe(10);
    expect(chartGrid(cam({ scale: 5 }), origin, 100).stepMinutes).toBe(0.02);
  });

  it("north up: parallels run across the whole view at round latitudes, labelled N", () => {
    const g = chartGrid(cam({ scale: 0.1 }), origin, 100);
    const p = g.parallels.find((l) => Math.abs(l.value - 50) < 1e-9)!;
    expect(p.label).toBe("50°00′N");
    expect(p.a.y).toBeCloseTo(300, 6); // the origin's latitude passes through the view's centre
    expect(Math.min(p.a.x, p.b.x)).toBeCloseTo(0, 6);
    expect(Math.max(p.a.x, p.b.x)).toBeCloseTo(800, 6);
    const m = g.meridians.find((l) => Math.abs(l.value - origin.lon) < 1e-9)!;
    expect(m.label).toBe("4°20′W");
    expect(m.a.x).toBeCloseTo(400, 6);
  });

  it("heading up: the lines turn with the view and stay inside it", () => {
    const g = chartGrid(cam({ scale: 0.1, rotation: 30 }), origin, 100);
    expect(g.parallels.length).toBeGreaterThan(1);
    for (const l of [...g.parallels, ...g.meridians]) {
      for (const q of [l.a, l.b]) {
        expect(q.x).toBeGreaterThanOrEqual(-1e-6);
        expect(q.x).toBeLessThanOrEqual(800 + 1e-6);
        expect(q.y).toBeGreaterThanOrEqual(-1e-6);
        expect(q.y).toBeLessThanOrEqual(600 + 1e-6);
      }
    }
    const p = g.parallels.find((l) => Math.abs(l.value - 50) < 1e-9)!;
    // East is 60° right of the screen's up, so the parallel slopes up to the right at 30°.
    const slope = Math.atan2(p.b.y - p.a.y, p.b.x - p.a.x) * 180 / Math.PI;
    expect(((slope + 270) % 180) - 90).toBeCloseTo(-30, 6);
  });
});

describe("sea-trial marks", () => {
  it("a rounding arrow goes the way she must go round: anticlockwise when left to larboard", async () => {
    const { roundingArc } = await import("../../tools/viz/src/geometry.ts");
    const brg = (p: { x: number; y: number }) => ((Math.atan2(p.x, p.y) * 180) / Math.PI + 360) % 360;
    const lar = roundingArc({ x: 0, y: 0 }, "larboard", 90, 100);
    expect(brg(lar[0]!)).toBeCloseTo(150, 5);
    expect(brg(lar.at(-1)!)).toBeCloseTo(30, 5);
    expect(Math.hypot(lar[3]!.x, lar[3]!.y)).toBeCloseTo(100, 6);
    const stb = roundingArc({ x: 0, y: 0 }, "starboard", 90, 100);
    expect(brg(stb[0]!)).toBeCloseTo(30, 5);
    expect(brg(stb.at(-1)!)).toBeCloseTo(150, 5);
  });

  it("a buoy is drawn at its true size when the view is close, and never smaller than a few pixels", async () => {
    const { objectRadiusPx } = await import("../../tools/viz/src/geometry.ts");
    expect(objectRadiusPx({ half: 0, radius: 0.75 }, 0.5)).toBe(4);
    expect(objectRadiusPx({ half: 0, radius: 0.75 }, 20)).toBe(15);
    expect(objectRadiusPx({ half: 2.5, radius: 1 }, 10)).toBe(35); // a boat: its whole length
  });
});

describe("fitting the view to a course", () => {
  it("picks the scale that keeps every point on screen round the ship, with a margin", async () => {
    const { fitScale } = await import("../../tools/viz/src/geometry.ts");
    // A mark 3 km north of her in a 1000 × 600 px view: 300 px from the centre to the top edge, less 10%.
    expect(fitScale({ x: 0, y: 0 }, [{ x: 0, y: 3000 }, { x: 200, y: 0 }], 1000, 600)).toBeCloseTo((300 * 0.9) / 3000, 6);
    // Far to the east instead: the width governs.
    expect(fitScale({ x: 0, y: 0 }, [{ x: 4000, y: 0 }], 1000, 600)).toBeCloseTo((500 * 0.9) / 4000, 6);
    // Nothing far off: no closer than the usual close view.
    expect(fitScale({ x: 0, y: 0 }, [{ x: 5, y: 5 }], 1000, 600)).toBe(1.4);
  });
});

describe("other vessels beside ours (the-boat-ahead.md, C4b)", () => {
  it("are drawn at our ship's scale, so a boat keeps her proportion to the frigate", async () => {
    const { vesselDrawScale } = await import("../../tools/viz/src/geometry.ts");
    expect(vesselDrawScale(4, 6.9)).toBe(4); // close in: 28 px of cutter, true to the frigate
  });

  it("but never smaller than a mark the eye can find", async () => {
    const { vesselDrawScale, MIN_VESSEL_PX } = await import("../../tools/viz/src/geometry.ts");
    expect(vesselDrawScale(1.16, 6.9) * 6.9).toBeCloseTo(MIN_VESSEL_PX, 6); // the frigate a 48 px symbol: the cutter would be 8 px
    expect(vesselDrawScale(0.2, 41.5) * 41.5).toBeCloseTo(MIN_VESSEL_PX, 6);
  });

  it("a boat alongside is placed beside the hull as it is drawn: her offset from our ship grows with the ship's exaggeration", async () => {
    const { alongsidePose } = await import("../../tools/viz/src/geometry.ts");
    const ours = { x: 100, y: 200, heading: 90 }, boat = { x: 100, y: 192.4, heading: 90 };
    expect(alongsidePose(ours, boat, 1)).toEqual(boat); // drawn to scale: where she is
    const drawn = alongsidePose(ours, boat, 5);
    expect(drawn.x).toBeCloseTo(100, 9);
    expect(drawn.y).toBeCloseTo(200 - 7.6 * 5, 9);
    expect(drawn.heading).toBe(90);
  });
});
