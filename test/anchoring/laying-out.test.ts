/**
 * Laying out an anchor by the launch, a boat on the water (anchoring.md, Decided here 23; A8b step 2): she is hoisted
 * out, takes the anchor and its hawser, pulls out at the laden pace paying it out, lets it go where the captain said,
 * and comes back. Swamped on the way, or lost, the anchor goes down where she is.
 */
import { describe, expect, it } from "vitest";
import { LAY_OUT, layOut, tackleOf } from "../../src/orders/anchors.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, removeVessel, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { aground } from "./support.ts";

/** Step until `done`, at most `minutes`; every event, and the launch's most speed through the water while pulling. */
function until(w: World, minutes: number, done: () => boolean): { events: GameEvent[]; fastest: number } {
  const events: GameEvent[] = [];
  let fastest = 0;
  for (let i = 0; i < minutes * 120 && !done(); i++) {
    events.push(...stepWorld(w));
    const b = boatVessel(w, "launch");
    if (b && boatOfficerOf(b)?.duty === "laying-out" && boatOfficerOf(b)?.layingOut?.stage === "pulling") fastest = Math.max(fastest, b.ship.u);
  }
  return { events, fastest };
}

const launchDuty = (w: World) => boatOfficerOf(boatVessel(w, "launch"))?.duty;

describe("the launch lays an anchor out as a boat on the water (Decided here 23)", () => {
  it("hoisted out, she pulls the stream out at the laden pace, lets it go where the captain said, and comes back", () => {
    const { w, v } = aground(0.1);
    const answer = layOut(w, v, "stream", { bearing: 0, distance: 150 });
    expect(answer.ok).toBe(true);
    const a = tackleOf(v).find((x) => x.id === "stream")!;
    expect(a.where).toBe("laying-out");
    expect(ours(w).boats.work?.boat).toBe("launch");
    // She is a vessel in the world while she does it.
    until(w, 30, () => launchDuty(w) === "laying-out");
    expect(launchDuty(w)).toBe("laying-out");
    const { events, fastest } = until(w, 30, () => a.where === "down");
    expect(a.where).toBe("down");
    expect(a.lead).toBe("stern");
    expect(Math.abs(a.at!.x - v.ship.x)).toBeLessThan(15);
    expect(a.at!.y - v.ship.y).toBeGreaterThan(140);
    expect(fastest).toBeGreaterThan(0.5 * LAY_OUT.launch.pull);
    expect(fastest).toBeLessThan(LAY_OUT.launch.pull + 0.05);
    const said = events.find((e) => e.type === "AnchorLaidOut")!;
    expect(describeEvent(said, w)).toMatch(/^First lieutenant: The stream anchor is laid out astern, sir, \d+ yards off\. Ready to heave\.$/);
    // Her work done, she comes back to lie alongside.
    expect(launchDuty(w)).toBe("returning");
    until(w, 30, () => ours(w).boatRope?.vessel === "launch" && !ours(w).boatRope?.to);
    expect(ours(w).boatRope?.vessel).toBe("launch");
  });

  it("a bower slung under her stern goes slower still", () => {
    const { w, v } = aground(0.1);
    expect(layOut(w, v, "best-bower", { bearing: 0, distance: 150 }).ok).toBe(true);
    const a = tackleOf(v).find((x) => x.id === "best-bower")!;
    const { fastest } = until(w, 60, () => a.where === "down");
    expect(a.where).toBe("down");
    expect(fastest).toBeLessThan(LAY_OUT.slung.pull + 0.05);
  });

  it("swamped on the way, her people let the anchor go where she is", () => {
    const { w, v } = aground(0.1);
    layOut(w, v, "stream", { bearing: 0, distance: 150 });
    const a = tackleOf(v).find((x) => x.id === "stream")!;
    until(w, 40, () => {
      const b = boatVessel(w, "launch");
      return !!b && Math.hypot(b.ship.x - v.ship.x, b.ship.y - v.ship.y) > 70 && boatOfficerOf(b)?.layingOut?.stage === "pulling";
    });
    const b = boatVessel(w, "launch")!, at = { x: b.ship.x, y: b.ship.y };
    boatOfficerOf(b)!.bailing = w.t + 600;
    until(w, 1, () => a.where === "down");
    expect(a.where).toBe("down");
    expect(Math.hypot(a.at!.x - at.x, a.at!.y - at.y)).toBeLessThan(10);
    expect(a.at!.y - v.ship.y).toBeLessThan(140);
  });

  it("lost on the way, the anchor goes down where she was last", () => {
    const { w, v } = aground(0.1);
    layOut(w, v, "stream", { bearing: 0, distance: 150 });
    const a = tackleOf(v).find((x) => x.id === "stream")!;
    until(w, 40, () => {
      const b = boatVessel(w, "launch");
      return !!b && Math.hypot(b.ship.x - v.ship.x, b.ship.y - v.ship.y) > 70 && boatOfficerOf(b)?.layingOut?.stage === "pulling";
    });
    const b = boatVessel(w, "launch")!, at = { x: b.ship.x, y: b.ship.y };
    removeVessel(w, "launch");
    until(w, 1, () => a.where === "down");
    expect(a.where).toBe("down");
    expect(Math.hypot(a.at!.x - at.x, a.at!.y - at.y)).toBeLessThan(10);
  });

  it("not while the launch is away on other work", () => {
    const { w, v } = aground(0.1);
    layOut(w, v, "stream", { bearing: 0, distance: 150 });
    until(w, 30, () => launchDuty(w) === "laying-out");
    expect(layOut(w, v, "kedge", { bearing: 180, distance: 100 })).toEqual({ ok: false, why: "boat away" });
  });
});
