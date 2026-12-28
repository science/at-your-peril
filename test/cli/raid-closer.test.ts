/** "Take us in closer" in a raid (the user, 2026-12-28): to the place where the party lands, and not to the battery on the cape, which the orders name first. */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { servicePlace } from "../../src/orders/level-orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const kept = { raid: keptWorld(() => SCENARIOS.raid!.create(1)), "raid-night": keptWorld(() => SCENARIOS["raid-night"]!.create(1)), landing: keptWorld(() => SCENARIOS.landing!.create(1)) };
const say = (w: World, line: string, scenario = "raid") => execute(createSession(w, { scenario, seed: 1, autoPause: "off" }), line).join(" ").replace(/\s+/g, " ");
/** What she is making for, once the order is given. */
const bound = (w: World) => { const s = ours(w).order?.spec; return s?.kind === "make-for" ? s.target : undefined; };
/** The party's plan settled for a landing place, waiting for its hour. */
const settle = (w: World, place: string): World => {
  w.raidDue = { plan: { battery: w.raidLevel!.battery, leader: "first-lieutenant", men: 30, marines: 0, boats: ["cutter"], place, work: "spike" }, at: w.t + 6 * 3600 };
  return w;
};

describe("take us in closer, in a raid", () => {
  it("is to the cove, by day and by night, in any of the ways of saying it", () => {
    for (const level of ["raid", "raid-night"] as const) for (const line of ["take us in closer", "stand in", "can we get closer?", "take us closer to the land", "take us in"]) {
      const w = kept[level](), said = say(w, line, level);
      expect(bound(w), `${level}: ${line}: ${said}`).toBe("cove");
      expect(said).toMatch(/the cove under the cape/);
    }
  });
  it("is to the strand, where the captain has settled that the party lands there", () => {
    const w = settle(kept.raid(), "strand"), said = say(w, "take us in closer");
    expect(bound(w), said).toBe("strand");
  });
  it("near it already, is half as near again, and told from the cove", () => {
    const w = kept.raid(), c = w.shorePlaces!.find((p) => p.id === "cove")!, s = ours(w).ship, to = { x: c.x, y: c.y + 1.8 * NAUTICAL_MILE };
    if (w.reckoned) { w.reckoned.x += to.x - s.x; w.reckoned.y += to.y - s.y; }
    Object.assign(s, to);
    expect(say(w, "take us in closer")).toMatch(/of the cove under the cape/);
  });
  it("the battery by its name is the battery still", () => {
    const w = kept.raid(); say(w, "make for the battery on the cape");
    expect(bound(w)).not.toBe("cove");
  });
  it("without a raid the place is the one it was: the beach the service names", () => {
    const w = kept.landing();
    expect(w.raidGround).toBeUndefined();
    expect(servicePlace(w)!.id).toBe(w.service!.place);
  });
});
