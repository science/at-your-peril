/**
 * The master's way out from among shoals (seed 30 of the landing, 2026-12-28): "shall we heave to?" and "shall I fill and stand
 * off?" undid each other, a yes to each, till she was on a rock. The captain here says yes to whatever he is asked.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { CABLE, KNOT } from "../../src/core/units.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { leeRoomPoint } from "../../src/orders/pilotage.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { wayOut } from "../../src/orders/way-out.ts";
import { describeEvent } from "../../src/present/text.ts";

/** Among the rocks east of the cove at half past seven, standing in close-hauled, his reckoning right to half a mile. */
function amongTheRocks(x: number, y: number, heading: number): World {
  const w = landingLevel(1, 29), me = ours(w);
  w.t = 11.5 * 3600;
  w.lanterns = [];
  Object.assign(me.ship, { x, y, heading, u: 2 * KNOT, v: 0 });
  Object.assign(w.reckoned!, { x: x - 300, y, doubt: { t: w.t, base: 700, run: 0, by: { kind: "lead" } } });
  delete w.keepOff;
  issueOrder(w, { kind: "steer", heading });
  return w;
}

function sayYes(w: World, seconds: number): { asked: string[]; struck: GameEvent[] } {
  const asked: string[] = [], struck: GameEvent[] = [];
  for (let i = 0; i < seconds * 2; i++) {
    struck.push(...stepWorld(w).filter((e) => /Aground|Struck|TookGround/i.test(e.type)));
    const q = w.officers.inquiry;
    if (q) { asked.push(q.kind); const spec = answerInquiry(w, "yes"); if (spec) issueOrder(w, spec); }
  }
  return { asked, struck };
}

describe("the master's way out from among shoals", () => {
  it.each([[3469, 317, 200], [3016, 236, 202], [2759, 239, 204]])("in among them at %i, %i, a yes to each question brings her out, and not on to a rock", (x, y, heading) => {
    const w = amongTheRocks(x, y, heading), { asked, struck } = sayYes(w, 3600);
    expect(struck).toEqual([]);
    expect(ours(w).ship.aground).toBeFalsy();
    expect(asked.filter((k) => k === "setting-down").length, asked.join(" ")).toBeLessThan(3);
    const s = ours(w).ship, room = leeRoomPoint(w, ours(w), s);
    expect(Math.hypot(room.x - s.x, room.y - s.y)).toBeLessThan(3 * CABLE);
  });
  it("with room under her lee he has nowhere to take her", () => {
    expect(wayOut(amongTheRocks(-2000, 5000, 200))).toBeNull();
  });
  it("he names it from the place in the orders, and says why he does not heave to", () => {
    const w = amongTheRocks(3016, 236, 202), said: string[] = [];
    for (let i = 0; i < 1200 && !said.length; i++) said.push(...stepWorld(w).filter((e) => e.type === "Inquiry" && e.data?.kind === "shoal-water").map((e) => describeEvent(e, w) ?? ""));
    expect(said.join("\n")).toMatch(/Shoal water ahead, sir: .* and there's more of it under our lee if we heave to\. Shall we make for .* of the cove, sir\?/);
  });
});
