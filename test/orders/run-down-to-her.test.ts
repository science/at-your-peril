/**
 * Running down to a boat that cannot come to us (seed 12 of the landing, 2026-12-28): "shall we run down to her?" and "we're not hove to: shall
 * we heave to?", in the same minute, and a yes to each undid the other for two hours.
 */
import { describe, expect, it } from "vitest";
import { awayBoat, obeyRecall, officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { createWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { CABLE } from "../../src/core/units.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { F5_WEATHERLINESS, sail } from "./support.ts";

/** The cutter recalled and coming back, six cables to leeward; the ship under topsails, not hove to. */
function cutterToLeeward(): World {
  const w = createWorld({ cls: APOLLO, name: "Apollo", preset: "topsails", heading: 80, speedKn: 0, wind: { from: 270, kn: 10 }, seed: 1, weatherliness: F5_WEATHERLINESS });
  if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
  issueOrder(w, { kind: "heave-to" });
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  if (!awayBoat(w).ok) throw new Error("the cutter would not go away");
  ours(w).boatRope = null;
  Object.assign(boatVessel(w)!.ship, { x: ours(w).ship.x + 6 * CABLE, y: ours(w).ship.y, heading: 270, u: 0, v: 0, r: 0 });
  obeyRecall(w, boatVessel(w)!, officerOf(w)!, null);
  return w;
}
const off = (w: World) => { const b = boatVessel(w); return b ? Math.hypot(b.ship.x - ours(w).ship.x, b.ship.y - ours(w).ship.y) : 0; };
/** How far off she was each time he asked to heave to for her, the captain answering nothing. */
function asked(w: World, seconds: number): number[] {
  const at: number[] = [];
  for (let i = 0; i < seconds * 2 && boatVessel(w); i++) {
    if (stepWorld(w).some((e) => e.type === "Inquiry" && e.data?.kind === "boat-coming-back")) at.push(off(w));
    w.officers.inquiry = null;
  }
  return at;
}

describe("the cutter coming home to the ship hove to", () => {
  it.each([90, 45, 135, 225])("from half a mile off, bearing %i, she is alongside within twenty-five minutes, pulling where she cannot fetch", (bearing) => {
    const w = cutterToLeeward(), a = (bearing * Math.PI) / 180, b = boatVessel(w)!;
    Object.assign(b.ship, { x: ours(w).ship.x + 5 * CABLE * Math.sin(a), y: ours(w).ship.y + 5 * CABLE * Math.cos(a), heading: (bearing + 180) % 360 });
    w.officers.enabled = false;
    let t = 0;
    for (; t < 3600 && !ours(w).boatRope; t += 0.5) stepWorld(w);
    expect(t / 60).toBeLessThan(25);
  });
});

describe("running down to a boat that cannot come to us", () => {
  it("he does not ask to heave to for her till we are up with her", () => {
    const w = cutterToLeeward();
    issueOrder(w, { kind: "keep-station", target: boatVessel(w)!.id, name: "the cutter", mode: "station", at: { astern: CABLE } });
    const at = asked(w, 600);
    expect(at.every((d) => d <= 2 * CABLE), at.map(Math.round).join(" ")).toBe(true);
  });
  it("standing on, and not running down to her, he asks it as before", () => {
    const w = cutterToLeeward();
    issueOrder(w, { kind: "steer", heading: 0 });
    expect(asked(w, 600)[0]).toBeGreaterThan(2 * CABLE);
  });
});
