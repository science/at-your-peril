/**
 * The friends' light, and what its coming in sight and going out of it say of how far off she is (the newcomer's landing at seed 8,
 * 2026-12-26: it was seen once, at two miles and a half, by a master who had her at one and a quarter; he said nothing of the
 * distance, and when she stood out of its reach nobody spoke of it for two hours and a half).
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { knownPoint, reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { answerReminder } from "../../src/orders/lanterns.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const run = (w: World, s: number): GameEvent[] => { const out: GameEvent[] = []; for (const end = w.t + s; w.t < end - 1e-9;) out.push(...stepWorld(w)); return out; };
/** In the dark, `off` nm north of the light, the master having her `reckoned` nm off it; `since` s after its first signal was due. */
function offTheLight(off: number, reckoned: number, since = -60): World {
  const w = landingLevel(1, 28, "flood", { rough: true }), l = w.lanterns![0]!, s = ours(w).ship;
  ours(w).lights = "darkened"; w.officers.enabled = false; w.t = l.from + since; w.sky = undefined;
  s.x = l.x; s.y = l.y + off * NAUTICAL_MILE; stepWorld(w);
  Object.assign(w.reckoned!, { x: l.x, y: l.y + reckoned * NAUTICAL_MILE }); knownPoint(w, 2 * NAUTICAL_MILE, { kind: "start" });
  w.reckoned!.lineAt = w.t + 1e6; w.levelOrders!.places = w.levelOrders!.places!.filter((p) => !p.id.endsWith("-point")); delete ours(w).casts;
  return w;
}
/** She is carried out of its reach; his reckoning does not know of it. */
function carriedOff(w: World): void { const at = { ...reckonedOf(w) }; ours(w).ship.y = w.lanterns![0]!.y + 3.2 * NAUTICAL_MILE; Object.assign(w.reckoned!, at); }
const of = (said: GameEvent[], type: string) => said.filter((e) => e.type === type);

describe("their light come in sight late", () => {
  it("a signal missed, and then seen while he has her well inside its reach: he says that he doubts his distance, and leaves her where he had her", () => {
    const w = offTheLight(2.35, 1.2, 1100), said = run(w, 200), doubt = of(said, "DistanceDoubted");
    expect(of(said, "ShoreLight")).toHaveLength(1); expect(doubt).toHaveLength(1);
    expect(describeEvent(doubt[0]!, w)).toMatch(/^Master: It's only now come in sight, sir, and such a light carries two miles and a half\. I have her but .+ off it, and I doubt we're so near\.$/);
    expect(Math.hypot(reckonedOf(w).x - w.lanterns![0]!.x, reckonedOf(w).y - w.lanterns![0]!.y)).toBeLessThan(1.6 * NAUTICAL_MILE);
  });
  it("seen at its first signal, it says nothing of the distance, and nor does he", () => {
    expect(of(run(offTheLight(2.35, 1.2), 200), "DistanceDoubted")).toEqual([]);
  });
  it("about as far off as he has her, he has nothing to doubt", () => {
    expect(of(run(offTheLight(2.35, 2.2, 1100), 200), "DistanceDoubted")).toEqual([]);
  });
});

describe("their light lost to sight", () => {
  it("two signals gone by unseen, the first lieutenant says so, once, with where it bore and what to do, and the clock stops for it", () => {
    const w = offTheLight(1.5, 1.3); run(w, 200); carriedOff(w);
    const lost = of(run(w, 3600), "LightLost"); expect(lost).toHaveLength(1); expect(lost[0]!.significance).toBe(2);
    expect(describeEvent(lost[0]!, w)).toMatch(/^First lieutenant: We've lost their light, sir: it's not been seen since .+, when it bore south\. By the master's reckoning we're .+ off, and should see it still: we may be farther off than we think\. Shall we stand in closer\? \(take us closer to the land\)$/);
    expect(answerReminder(w)).toMatch(/^We've lost their light, sir/); expect(answerReminder(w)).not.toMatch(/There's their light/);
  });
  it("seen again, it is told at once, and stops the clock", () => {
    const w = offTheLight(1.5, 1.3); run(w, 200); carriedOff(w); run(w, 1500);
    ours(w).ship.y = w.lanterns![0]!.y + 1.5 * NAUTICAL_MILE;
    const again = of(run(w, 700), "ShoreLight"); expect(again).toHaveLength(1); expect(again[0]!.significance).toBe(2);
    expect(answerReminder(w)).toMatch(/^There's their light/);
  });
  it("beyond its reach by his own reckoning, she has only to stand in for it", () => {
    const w = offTheLight(1.5, 1.3); run(w, 200); carriedOff(w); w.reckoned!.y = w.lanterns![0]!.y + 3 * NAUTICAL_MILE;
    const lost = of(run(w, 1500), "LightLost"); expect(lost).toHaveLength(1);
    expect(describeEvent(lost[0]!, w)).toMatch(/and it carries two miles and a half at most\. Shall we stand in for it\? \(take us closer to the land\)$/);
  });
  it("answered, they have left off showing it: nothing is lost", () => {
    const w = offTheLight(1.5, 1.3); run(w, 200); w.lanterns![0]!.answered = w.t; w.lanterns![0]!.answer = 1; carriedOff(w);
    expect(of(run(w, 3600), "LightLost")).toEqual([]);
  });
  it("beating in for the cove, she loses it on the outward tack: it is told, and neither stops the clock nor asks for an order", () => {
    const w = offTheLight(1.5, 1.3); run(w, 200); carriedOff(w); run(w, 900); w.reckoned!.y = w.lanterns![0]!.y + 2.4 * NAUTICAL_MILE; issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    const lost = of(run(w, 500), "LightLost"); expect(lost).toHaveLength(1); expect(lost[0]!.significance).toBe(1);
    expect(describeEvent(lost[0]!, w)).not.toMatch(/Shall we|\(/);
  });
});
