/**
 * Her position near the shore is never quite known (T220; the user's UAT, 2026-12-25): each reading of the log, the wake and
 * a bearing is a little out, and not alike from one to the next; between readings his track is a straight line, laid off a
 * little wrong. In plain sight of two marks he says that he has her, and how closely. In the open sea nothing is changed.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { placeAt } from "../../src/coast/places.ts";
import { plotBrief } from "../../src/orders/chart.ts";
import { doubtOf, knownPoint, reckonedOf, takeFix } from "../../src/orders/dead-reckoning.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { describeEvent } from "../../src/present/text.ts";
import type { GameEvent } from "../../src/orders/types.ts";

const run = (w: World, s: number): GameEvent[] => { const out: GameEvent[] = []; for (const end = w.t + s; w.t < end - 1e-9;) out.push(...stepWorld(w)); return out; };
/** How far his reckoning has run from the truth since `a` (m, east and north). */
const off = (w: World) => { const s = ours(w).ship, r = reckonedOf(w); return { x: r.x - s.x, y: r.y - s.y }; };

describe("the reckoning near the shore", () => {
  it("drifts from the truth by the readings, not alike from game to game, and within what he allows", () => {
    const drifts = [1, 2, 3, 4].map((seed) => {
      const w = landingLevel(seed); ours(w).ship.y += 9000; w.reckoned!.y += 9000; // no land in sight, no fix
      knownPoint(w, 0, { kind: "departure" }); const a = off(w), at = { ...reckonedOf(w) }; run(w, 3600); const b = off(w), r = reckonedOf(w);
      expect(Math.hypot(b.x - a.x, b.y - a.y), `seed ${seed}`).toBeLessThan(doubtOf(w) + 60);
      return (b.x - a.x) / Math.max(1, Math.hypot(r.x - at.x, r.y - at.y));
    });
    expect(new Set(drifts.map((d) => d.toFixed(4))).size).toBe(4);
  });

  it("moves his mark smoothly between one reading and the next: never a jump", () => {
    const w = landingLevel(2); ours(w).ship.y += 9000; w.reckoned!.y += 9000;
    let last = reckonedOf(w); for (let i = 0; i < 3600; i++) { stepWorld(w); const r = reckonedOf(w); expect(Math.hypot(r.x - last.x, r.y - last.y)).toBeLessThan(6); last = r; }
  });

  it("is the same again for the same game", () => {
    const at = () => { const w = landingLevel(5); run(w, 1800); return reckonedOf(w); };
    expect(at()).toEqual(at());
  });
});

describe("a fix by the land", () => {
  it("off the cove by day, within two miles, the two points give it; from farther off a stranger cannot tell them", () => {
    const w = landingLevel(1), s = ours(w).ship; stepWorld(w);
    expect(takeFix(w)).toBeNull();
    s.x = 0; s.y = 2800; stepWorld(w);
    expect(takeFix(w)!.marks.sort()).toEqual(["east-point", "west-point"]);
    expect(Math.hypot(takeFix(w)!.x - s.x, takeFix(w)!.y - s.y)).toBeLessThan(takeFix(w)!.doubt);
  });

  it("he says so when it betters his reckoning much, and names what he has it by", () => {
    const w = landingLevel(1), s = ours(w).ship; s.x = 0; s.y = 2800;
    const said = run(w, 16 * 60).filter((e) => e.type === "FixedByLand");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toMatch(/^Master: I've the (west|east) point and the (west|east) point in plain sight, sir, and good bearings of both: I have her within (a cable or two|half a mile) now(, and I've moved her .* on the chart)?\.$/);
    expect(doubtOf(w)).toBeLessThan(0.5 * NAUTICAL_MILE);
  });

  it("two fixes from one spot are not the same place, by day off the cape", () => {
    const w = SCENARIOS.raid!.create(1), cap = placeAt(w, "cap-erquy"), s = ours(w).ship; s.x = cap.x; s.y = cap.y + 2000; stepWorld(w);
    const a = takeFix(w)!; w.t += 900; const b = takeFix(w)!;
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(1); expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(a.doubt + b.doubt);
  });
});

describe("the chart", () => {
  it("has how far out he may be with each position on a coast, and none in the open sea", () => {
    const w = landingLevel(3); plotBrief(w);
    const at = chartFrame(w).pencil.find((m) => m.kind === "position")!;
    expect(at).toMatchObject({ kind: "position" }); expect((at as { doubt?: number }).doubt).toBeGreaterThan(1.8 * NAUTICAL_MILE);
    const sea = SCENARIOS["sail-drill"]!.create(1); stepWorld(sea); plotBrief(sea);
    expect((chartFrame(sea).pencil.find((m) => m.kind === "position") as { doubt?: number }).doubt).toBeUndefined();
  });
});
