/**
 * Her place put right by one bearing (T226; the user, 2026-12-25: "Master correcting from the lights is fine, and also from
 * shore sightings"): the friends' light, or one mark on the land, gives a line she must be on. He moves her to it, square
 * across, and no nearer or farther along it than he had her; how far along it she lies he does not know, and his doubt says so.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { doubtOf, knownPoint, reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import type { GameEvent } from "../../src/orders/types.ts";

const run = (w: World, s: number): GameEvent[] => { const out: GameEvent[] = []; for (const end = w.t + s; w.t < end - 1e-9;) out.push(...stepWorld(w)); return out; };
/** At night off the cove, darkened, a mile and more from the light, the master's mark `east` m wrong. */
function atNight(east: number): World {
  const w = landingLevel(1, 28, "flood", { rough: true }), l = w.lanterns![0]!, s = ours(w).ship;
  ours(w).lights = "darkened"; w.t = l.from - 60; w.sky = undefined; s.x = l.x - 300; s.y = l.y + 2400; stepWorld(w);
  Object.assign(w.reckoned!, { x: s.x + east, y: s.y }); knownPoint(w, NAUTICAL_MILE, { kind: "start" }); w.reckoned!.lineAt = w.t + 1e6; delete ours(w).casts;
  return w;
}
/** How far his mark lies from the line drawn through the light and the ship (m). */
const across = (w: World, m: { x: number; y: number }) => { const s = ours(w).ship, r = reckonedOf(w), dx = m.x - s.x, dy = m.y - s.y; return Math.abs((r.x - s.x) * dy - (r.y - s.y) * dx) / Math.hypot(dx, dy); };

describe("one bearing", () => {
  it("of the friends' light: a mark a mile out is brought on to its line, and he says so once", () => {
    const w = atNight(1800), l = w.lanterns![0]!; expect(across(w, l)).toBeGreaterThan(1500);
    const said = run(w, 120).filter((e) => e.type === "PlacedByBearing");
    expect(said).toHaveLength(1); expect(across(w, l)).toBeLessThan(CABLE);
    expect(describeEvent(said[0]!, w)).toMatch(/^Master: Their light bears [a-z -]+, sir, and there's but one place it can be: that puts her .*west.* of where I had her, and I've moved her on the chart\. How far off it we are, one bearing won't tell me\.$/);
  });

  it("agreeing with his reckoning, it moves nothing and he says nothing", () => {
    const w = atNight(0), said = run(w, 120); expect(said.some((e) => e.type === "ShoreLight")).toBe(true);
    expect(said.filter((e) => e.type === "PlacedByBearing")).toEqual([]);
  });

  it("at anchor, the light seen all night moves her no more than once: a bearing's own error, and her swinging to her cable, are no news (found in T219, 2026-12-26)", () => {
    for (const [seed, night] of [[1, 28], [3, 29]] as const) {
      const w = landingLevel(seed, night), l = w.lanterns![0]!, s = ours(w).ship;
      ours(w).lights = "darkened"; w.t = l.from - 3600; w.sky = undefined; Object.assign(s, { x: l.x - 600, y: l.y + 3400, u: 0, v: 0, r: 0 }); stepWorld(w);
      const a = tackleOf(ours(w)).find((x) => x.id === "best-bower")!; for (const x of tackleOf(ours(w))) x.bent = true;
      Object.assign(a, { where: "down", at: { x: s.x, y: s.y } }); a.out = 7 * depthAt(w, s);
      const night5 = run(w, 5 * 3600);
      expect(night5.filter((e) => e.type === "ShoreLight").length).toBeGreaterThan(4);
      expect(night5.filter((e) => e.type === "PlacedByBearing").length, `seed ${seed}`).toBeLessThanOrEqual(1);
    }
  });

  it("he is no surer of her along the line than he was", () => {
    const w = atNight(1800); run(w, 120); expect(doubtOf(w)).toBeGreaterThan(0.8 * NAUTICAL_MILE);
  });

  it("of one mark on the shore by day, with no second to cross it", () => {
    const w = landingLevel(1), s = ours(w).ship; w.levelOrders!.places = w.levelOrders!.places!.filter((p) => p.id !== "west-point");
    const m = w.levelOrders!.places!.find((p) => p.id === "east-point")!;
    s.x = m.x - 200; s.y = 2800; stepWorld(w); Object.assign(w.reckoned!, { x: s.x + 1500, y: s.y }); knownPoint(w, NAUTICAL_MILE, { kind: "start" }); w.reckoned!.lineAt = w.t + 1e6;
    const said = run(w, 16 * 60).filter((e) => e.type === "PlacedByBearing");
    expect(said).toHaveLength(1); expect(across(w, m)).toBeLessThan(1.5 * CABLE);
    expect(describeEvent(said[0]!, w)).toMatch(/^Master: The east point bears [a-z -]+, sir: that puts her .* where I had her, and I've moved her on the chart\./);
  });
});
