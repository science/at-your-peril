/**
 * The master's reckoning of her own position (docs/design/the-chart-table.md, model 2, CT3;
 * docs/references/chart-work.md): dead reckoning from the compass and the log, leeway measured
 * from the wake at each heave, no knowledge of the current, and fixes by cross bearings on charted
 * marks in sight. Nothing is drawn at random.
 */
import { describe, expect, it } from "vitest";
import { beginReckoning, GLASS, keepReckoning, reckonedOf, takeFix } from "../../src/orders/dead-reckoning.ts";
import { createObject } from "../../src/objects/objects.ts";
import { addVessel, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { frigateAtSea } from "./support.ts";

const run = (w: World, seconds: number) => { for (const end = w.t + seconds; w.t < end - 1e-9;) stepWorld(w); return w; };
const error = (w: World) => { const r = reckonedOf(w), s = ours(w).ship; return { east: s.x - r.x, north: s.y - r.y, d: Math.hypot(s.x - r.x, s.y - r.y) }; };

describe("dead reckoning", () => {
  it("starts where she truly is: the master knows his departure", () => {
    const w = frigateAtSea({ seed: 1, heading: 45 });
    expect(reckonedOf(w)).toEqual({ x: ours(w).ship.x, y: ours(w).ship.y });
    run(w, 1);
    expect(error(w).d).toBeLessThan(1);
  });

  it("in still water, holds within a cable or two of the truth over an hour (the leeway read from the wake)", () => {
    const w = frigateAtSea({ seed: 1, heading: 45, windKn: 14 });
    run(w, 3600);
    expect(error(w).d).toBeLessThan(0.3 * NAUTICAL_MILE);
  });

  it("does not know the current: a knot setting east puts the truth about a mile east of the reckoning in an hour", () => {
    const w = frigateAtSea({ seed: 1, heading: 0, windKn: 14 });
    w.current = { east: KNOT, north: 0 };
    run(w, 3600);
    const e = error(w);
    expect(e.east).toBeGreaterThan(0.75 * NAUTICAL_MILE);
    expect(e.east).toBeLessThan(1.25 * NAUTICAL_MILE);
    expect(Math.abs(e.north)).toBeLessThan(0.3 * NAUTICAL_MILE);
  });

  // Under sweeps she passed a knot, the log was hove, and she worked up to two: "more than a knot" it never was, and he counted half her way for an hour (the pilot's channel, 2026-12-28).
  it("counts her way as she gathers it slowly: at a knot, half a knot more is a plain change", () => {
    const w = frigateAtSea({ seed: 1, heading: 0, speedKn: 0, preset: "bare poles" }), s = ours(w).ship, from = s.y;
    beginReckoning(w);
    for (let i = 0; i < 2 * 3000; i++) {
      s.u = Math.min(1.9, (i / 1200) * 1.9) * KNOT; s.v = 0; s.y += s.u * 0.5; w.t += 0.5;
      keepReckoning(w, [], 0.5);
    }
    expect(error(w).d).toBeLessThan(0.12 * (s.y - from));
  });

  it("draws nothing from the world's chance", () => {
    const w = frigateAtSea({ seed: 1 });
    run(w, 10);
    const before = JSON.stringify(w.rng);
    keepReckoning(w, []);
    expect(JSON.stringify(w.rng)).toBe(before);
  });
});

/** Two buoys a mile off, one on each bow of a ship heading north. */
function twoMarks(w: World, spread = 45) {
  const s = ours(w).ship;
  for (const [id, b] of [["port", -spread], ["stbd", spread]] as const) {
    const r = (b * Math.PI) / 180;
    w.objects.push(createObject("can", { id, name: id, x: s.x + Math.sin(r) * NAUTICAL_MILE, y: s.y + Math.cos(r) * NAUTICAL_MILE }));
  }
}

describe("a fix by cross bearings", () => {
  it("puts her within a few tens of metres of the truth, with bearings to the degree", () => {
    const w = frigateAtSea({ seed: 1, heading: 0, preset: "bare poles", speedKn: 0 });
    w.current = { east: KNOT, north: 0 };
    run(w, 600);
    twoMarks(w);
    run(w, 60); // the lookouts have the buoys
    const fix = takeFix(w)!;
    expect(fix.marks.sort()).toEqual(["port", "stbd"]);
    expect(Math.hypot(fix.x - ours(w).ship.x, fix.y - ours(w).ship.y)).toBeLessThan(60);
  });

  it("is taken at the turn of the glass, and the reckoning starts again from it", () => {
    const w = frigateAtSea({ seed: 1, heading: 0, preset: "bare poles", speedKn: 0 });
    w.current = { east: KNOT, north: 0 };
    run(w, GLASS - 120);
    twoMarks(w);
    run(w, 60);
    expect(error(w).d).toBeGreaterThan(0.2 * NAUTICAL_MILE); // half an hour's set and drift unknown
    run(w, 90);
    expect(w.reckoned?.fix?.marks.length).toBe(2);
    expect(error(w).d).toBeLessThan(80);
  });

  it("is not taken when the bearings cross too fine, nor with marks out of sight", () => {
    const w = frigateAtSea({ seed: 1, heading: 0, preset: "bare poles", speedKn: 0 });
    twoMarks(w, 10); // 20° apart: the lines cross too fine to trust
    run(w, 60);
    expect(takeFix(w)).toBeNull();
    const far = frigateAtSea({ seed: 1, heading: 0, preset: "bare poles", speedKn: 0 });
    const s = ours(far).ship;
    far.objects.push(createObject("can", { id: "a", name: "a", x: s.x - 8 * NAUTICAL_MILE, y: s.y + 8 * NAUTICAL_MILE }));
    far.objects.push(createObject("can", { id: "b", name: "b", x: s.x + 8 * NAUTICAL_MILE, y: s.y + 8 * NAUTICAL_MILE }));
    run(far, 60);
    expect(takeFix(far)).toBeNull();
  });
});

describe("one belief: the ship's book reads the reckoning (the-chart-table.md, decision 4)", () => {
  it("a vessel seen is placed at her bearing and range from where the master reckons the ship is, not where she is", () => {
    const w = frigateAtSea({ seed: 1, heading: 0, windKn: 14 });
    w.current = { east: KNOT, north: 0 };
    const s = ours(w).ship;
    addVessel(w, { id: "other", cls: THAMES, name: "Other", preset: "plain sail", heading: 0, speedKn: 6, x: s.x + 1500, y: s.y + 1500, weatherliness: estimateWeatherliness(THAMES, "plain sail", 14) });
    run(w, 3600);
    const k = ours(w).known!.list.other!, me = ours(w).ship, them = w.ships[1]!.ship, r = reckonedOf(w);
    expect(error(w).d).toBeGreaterThan(0.5 * NAUTICAL_MILE);
    // Seen within the last few seconds: where she lies from the reckoned position is where she truly lies from the ship.
    expect(Math.abs(k.last.x - r.x - (them.x - me.x))).toBeLessThan(60);
    expect(Math.abs(k.last.y - r.y - (them.y - me.y))).toBeLessThan(60);
  });

  it("a charted mark is placed where it is charted", () => {
    const w = frigateAtSea({ seed: 1, heading: 0, preset: "bare poles", speedKn: 0 });
    w.current = { east: KNOT, north: 0 };
    twoMarks(w);
    run(w, 600);
    const k = ours(w).known!.list.port!, o = w.objects.find((x) => x.id === "port")!;
    expect({ x: k.last.x, y: k.last.y }).toEqual({ x: o.x, y: o.y });
  });
});

describe("hove to or drifting (J7 4; J6's UAT: hove to two hours, she drifted half a mile and his reckoning stayed put)", () => {
  it("reads her drift from the log line, its rate and its angle off the keel, and reckons it", () => {
    const w = frigateAtSea({ seed: 1, heading: 0, windKn: 20, speedKn: 0, preset: "bare poles" });
    const start = { ...ours(w).ship };
    run(w, 3600);
    const s = ours(w).ship, drifted = Math.hypot(s.x - start.x, s.y - start.y);
    expect(drifted).toBeGreaterThan(0.4 * NAUTICAL_MILE);
    expect(error(w).d).toBeLessThan(0.15 * drifted + 50);
  });
});

describe("the stream by the sailing directions (J7 4)", () => {
  it("off Erquy (J6's raid: the stream set her miles west hove to), his reckoning allows it: in three hours within his doubt and about a third of what it was", async () => {
    // Without the stream he was 3 km out after three hours at every seed tried; what is left is the stream's turn
    // across the flood's line, which the sailing directions do not give him (Decided here).
    const { raidLevel } = await import("../../src/cli/raid-level.ts");
    const { doubtOf } = await import("../../src/orders/dead-reckoning.ts");
    const w = raidLevel(3, { night: true }), s = ours(w).ship, from = { x: s.x, y: s.y };
    run(w, 3 * 3600);
    expect(Math.hypot(s.x - from.x, s.y - from.y)).toBeGreaterThan(NAUTICAL_MILE);
    expect(error(w).d).toBeLessThan(1200);
    expect(error(w).d).toBeLessThan(doubtOf(w));
  });

  it("is his estimate, not the truth: the flood's line to the point and the rate to the half knot, no lag and no turn", async () => {
    const { raidLevel } = await import("../../src/cli/raid-level.ts");
    const { streamAt, streamByDirections } = await import("../../src/coast/streams.ts");
    const w = raidLevel(3, { night: true }), s = ours(w).ship;
    const est = streamByDirections(w, s, w.t + 3 * 3600), truth = streamAt(w, s, w.t + 3 * 3600);
    expect(Math.hypot(est.east, est.north)).toBeGreaterThan(0);
    expect(Math.hypot(est.east - truth.east, est.north - truth.north)).toBeLessThan(0.75 * KNOT);
  });
});
