import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { SPRING_RIG_S, bearOn, heaveSpring, rigSpring, tackleOf } from "../../src/orders/anchors.ts";
import { describeEvent } from "../../src/present/text.ts";
import { rideFor, riding } from "./support.ts";

/** Her heading's turn from head to the wind (deg; she rides heading 270, the wind from 270). */
const turned = (heading: number): number => norm180(heading - 270);

describe("a spring on the cable (anchoring.md, A7)", () => {
  it("rigged before letting go, at once: she rides head to wind as before, the spring slack", () => {
    const { w, v, a } = riding({ windKn: 12, scope: 5, spring: 1 });
    rideFor(w, 10);
    expect(a.spring).toBeDefined();
    expect(a.spring!.out).toBeGreaterThan(a.out);
    expect(Math.abs(turned(v.ship.heading))).toBeLessThan(15);
  });

  it("rigged afterwards, with a boat: a quarter to half an hour, and the first lieutenant says so", () => {
    const { w, v, a } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 5);
    const answer = rigSpring(w, v, "best-bower", -1);
    expect(answer).toEqual({ ok: true, seconds: SPRING_RIG_S });
    expect(SPRING_RIG_S).toBeGreaterThanOrEqual(15 * 60);
    expect(SPRING_RIG_S).toBeLessThanOrEqual(30 * 60);
    const events = rideFor(w, SPRING_RIG_S / 60 + 1);
    const said = events.find((e) => e.type === "SpringRigged")!;
    expect(describeEvent(said, w)).toBe("First lieutenant: The spring is on the cable, sir, from the larboard quarter.");
    expect(a.spring!.out).toBeGreaterThan(0);
  });

  it("heaving on a spring from the starboard quarter turns her head to larboard, her side to the wind", () => {
    const { w, v, a } = riding({ windKn: 12, scope: 5, spring: 1 });
    rideFor(w, 10);
    expect(heaveSpring(w, v, "best-bower", a.spring!.out! - 30).ok).toBe(true);
    rideFor(w, 20);
    expect(turned(v.ship.heading)).toBeLessThan(-25);
  });

  it("the broadside on a bearing: the master works the spring until it bears, and keeps it there as the wind shifts", () => {
    const { w, v } = riding({ windKn: 12, scope: 5, spring: 1 });
    rideFor(w, 10);
    // The larboard broadside on a mark to the south-east: her head at 225.
    expect(bearOn(w, v, "best-bower", 135)).toEqual({ ok: true, side: "larboard" });
    const events = rideFor(w, 30);
    expect(Math.abs(norm180(v.ship.heading - 225))).toBeLessThan(8);
    const said = events.find((e) => e.type === "SpringBears")!;
    expect(describeEvent(said, w)).toBe("Master: The larboard broadside bears, sir.");
    w.wind.meanDir = 295;
    rideFor(w, 30);
    expect(Math.abs(norm180(v.ship.heading - 225))).toBeLessThan(10);
  });

  it("a bearing the spring cannot bring a broadside to: he says so", () => {
    const { w, v } = riding({ windKn: 12, scope: 5, spring: 1 });
    rideFor(w, 5);
    expect(bearOn(w, v, "best-bower", 45)).toEqual({ ok: false, why: "cannot bear" });
  });

  it("no spring, or the anchor not down: refused", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    expect(bearOn(w, v, "best-bower", 135)).toEqual({ ok: false, why: "no spring" });
    expect(heaveSpring(w, v, "best-bower", 10)).toEqual({ ok: false, why: "no spring" });
    expect(rigSpring(w, v, "small-bower", 1)).toEqual({ ok: false, why: "not down" });
    expect(tackleOf(v)[1]!.spring).toBeUndefined();
  });
});
