/**
 * The reckoning at anchor (the deck worker's play of the landing at seed 3, 2026-12-18: anchored in five fathoms off
 * the cove at 16:53, his pencilled positions moved 2.5 miles by 20:00 with the log at nothing, and his doubt grew
 * from 2.3 to 3 miles). At anchor the anchor is the fix: the reckoning holds still and his doubt does not grow; and
 * brought up with charted marks in sight, he takes his fix from them, as any master would on anchoring.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { doubtOf, FIX_DOUBT, reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { letGo, tackleOf } from "../../src/orders/anchors.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { createObject } from "../../src/objects/objects.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const run = (w: World, seconds: number) => { const es: GameEvent[] = []; for (const end = w.t + seconds; w.t < end - 1e-9;) es.push(...stepWorld(w)); return es; };

/** The landing's sloop with her best bower let go where she lies, in the afternoon. */
function anchored(marks = false): World {
  const w = landingLevel(3), v = ours(w);
  run(w, 60);
  if (marks) {
    for (const [id, b] of [["port", -50], ["stbd", 50]] as const) {
      const r = ((v.ship.heading + b) * Math.PI) / 180;
      w.objects.push(createObject("can", { id, name: id, x: v.ship.x + Math.sin(r) * NAUTICAL_MILE * 0.6, y: v.ship.y + Math.cos(r) * NAUTICAL_MILE * 0.6 }));
    }
    run(w, 30);
  }
  tackleOf(v)[0]!.bent = true;
  expect(letGo(w, v, tackleOf(v)[0]!.id, 7 * depthAt(w, v.ship)).ok).toBe(true);
  return w;
}

describe("the reckoning at anchor", () => {
  it("holds still, and his doubt does not grow, while she rides to it", () => {
    const w = anchored();
    run(w, 600);
    const r0 = reckonedOf(w), d0 = doubtOf(w);
    run(w, 3 * 3600);
    const r1 = reckonedOf(w);
    expect(Math.hypot(r1.x - r0.x, r1.y - r0.y)).toBeLessThan(5);
    expect(doubtOf(w)).toBeCloseTo(d0, 0);
  });

  it("anchored with charted marks in sight, takes his fix from them", () => {
    const w = anchored(true), me = ours(w).ship;
    run(w, 1);
    const r = reckonedOf(w);
    expect(Math.hypot(r.x - me.x, r.y - me.y)).toBeLessThan(60);
    expect(w.reckoned!.doubt!.by.kind).toBe("fix");
    expect(doubtOf(w)).toBeCloseTo(FIX_DOUBT, 0);
  });
});
