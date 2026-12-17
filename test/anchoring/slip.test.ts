import { describe, expect, it } from "vitest";
import { RECOVER_RANGE, SLIP_S, cut, recover, slip, tackleOf } from "../../src/orders/anchors.ts";
import { describeEvent } from "../../src/present/text.ts";
import { rideFor, riding, sloopOnTheAnchorage } from "./support.ts";

describe("slipping and cutting (anchoring.md, A6)", () => {
  it("slipping takes about a minute: a buoy on the cable's end, the clinch cast off, and she is free of it", () => {
    const { w, v, a } = riding({ windKn: 14, scope: 7 });
    rideFor(w, 15);
    const at = { ...a.at! };
    expect(slip(w, v, "best-bower")).toEqual({ ok: true, seconds: SLIP_S });
    rideFor(w, 0.5);
    expect(a.where).toBe("down");
    const events = rideFor(w, 1);
    expect(a.where).toBe("slipped");
    expect(a.at).toEqual(at);
    expect(a.buoy).toBeDefined();
    expect(v.ship.pulls?.some((p) => p.from === "cable") ?? false).toBe(false);
    const said = events.find((e) => e.type === "CableSlipped")!;
    expect(describeEvent(said, w)).toBe("First lieutenant: Cable slipped and buoyed, sir.");
    // Free of it, she drives to leeward and the anchor stays where it lay.
    const x0 = v.ship.x;
    rideFor(w, 5);
    expect(v.ship.x).toBeGreaterThan(x0 + 20);
    expect(a.at).toEqual(at);
  });

  it("cutting is at once: the anchor keeps its own buoy, and the cable outboard is lost", () => {
    const { w, v, a } = riding({ windKn: 14, scope: 7 });
    rideFor(w, 10);
    const out = a.out;
    expect(cut(w, v, "best-bower")).toEqual({ ok: true });
    expect(a.where).toBe("slipped");
    expect(a.cableLost).toBeCloseTo(out, 6);
    expect(a.buoy).toEqual(a.at);
  });

  it("an anchor not down cannot be slipped or cut", () => {
    const w = sloopOnTheAnchorage();
    expect(slip(w, w.ships[0]!, "best-bower")).toEqual({ ok: false, why: "not down" });
    expect(cut(w, w.ships[0]!, "best-bower")).toEqual({ ok: false, why: "not down" });
  });
});

describe("recovering a slipped anchor (anchoring.md, A6)", () => {
  it("near the buoy with her way off, a boat takes the cable's end aboard, and it is weighed", () => {
    const { w, v, a } = riding({ windKn: 3, scope: 5 });
    rideFor(w, 10);
    slip(w, v, "best-bower");
    rideFor(w, 2);
    const answer = recover(w, v, "best-bower");
    expect(answer.ok).toBe(true);
    const events = rideFor(w, 70);
    const types = events.map((e) => e.type);
    expect(types).toContain("CableRecovered");
    expect(types.indexOf("CableRecovered")).toBeLessThan(types.indexOf("AnchorCatted"));
    expect(a).toMatchObject({ where: "stowed", bent: true });
    expect(a.buoy).toBeUndefined();
  });

  it("too far from the buoy he cannot", () => {
    const { w, v, a } = riding({ windKn: 14, scope: 5 });
    rideFor(w, 10);
    slip(w, v, "best-bower");
    rideFor(w, 2);
    v.ship.x = a.buoy!.x + RECOVER_RANGE + 200;
    expect(recover(w, v, "best-bower")).toEqual({ ok: false, why: "too far" });
  });
});
