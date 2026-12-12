/**
 * The master's words in a chase (the user, 2026-12-11): intercepting with the meeting point dead to windward he says
 * once that we must beat up to her and she will likely have gone about by then, and beats up as before; and in a
 * chase or an intercept, when she draws ahead so that no meeting point remains, he says so once, and again only if
 * it worsens (the range opened by a further half mile). He keeps the chase until the captain changes it.
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { addVessel, ours } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

describe("the master's words in a chase", () => {
  it("the meeting point dead to windward: said once, and he beats up as before", () => {
    // The wind from the north; she four kilometres to windward, crossing west.
    const w = frigateAtSea({ heading: 90, speedKn: 8, preset: "plain sail" });
    const me = ours(w).ship;
    addVessel(w, { id: "chase", cls: APOLLO, name: "Chase", preset: "close-reefed topsails", heading: 270, speedKn: 4, x: me.x + 500, y: me.y + 4000, weatherliness: F5_WEATHERLINESS });
    sail(w, 6);
    issueOrder(w, { kind: "chase", target: "chase", name: "Chase", how: "intercept" });
    const events = sail(w, 20 * 60);
    const said = events.filter((e) => e.type === "ChaseWindward");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toBe("Master: She's dead to windward of where we'd meet, sir: we'll beat up to her, and she'll likely have gone about by then.");
    expect(ours(w).order?.spec.kind).toBe("chase");
  });

  it("not said when the meeting point is off the wind", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 8, preset: "plain sail" });
    const me = ours(w).ship;
    addVessel(w, { id: "chase", cls: APOLLO, name: "Chase", preset: "close-reefed topsails", heading: 90, speedKn: 4, x: me.x + 3000, y: me.y - 3000, weatherliness: F5_WEATHERLINESS });
    sail(w, 6);
    issueOrder(w, { kind: "chase", target: "chase", name: "Chase", how: "intercept" });
    expect(sail(w, 10 * 60).filter((e) => e.type === "ChaseWindward")).toHaveLength(0);
  });

  it("she draws ahead: said once, again only as the range opens by a further half mile, and the chase goes on", () => {
    // Both running south before the wind, she under all sail a mile ahead of us under plain sail.
    const w = frigateAtSea({ heading: 180, speedKn: 8, preset: "plain sail" });
    const me = ours(w).ship;
    addVessel(w, { id: "chase", cls: APOLLO, name: "Chase", preset: "all sail", heading: 180, speedKn: 10, x: me.x, y: me.y - 1500, weatherliness: F5_WEATHERLINESS });
    sail(w, 6);
    issueOrder(w, { kind: "chase", target: "chase", name: "Chase", how: "pursue" });
    const first = sail(w, 10 * 60).filter((e) => e.type === "ChaseDrawingAhead");
    expect(first).toHaveLength(1);
    expect(describeEvent(first[0]!, w)).toBe("Master: She's drawing ahead of us, sir.");
    // About 1.3 knots: half a mile more in some 23 minutes; said again once in the next 35, not each minute.
    const again = sail(w, 35 * 60).filter((e) => e.type === "ChaseDrawingAhead");
    expect(again).toHaveLength(1);
    expect(describeEvent(again[0]!, w)).toMatch(/^Master: She's still drawing ahead of us, sir: [\d.]+ miles off now\.$/);
    expect(ours(w).order?.spec.kind).toBe("chase");
    expect(ours(w).order?.status).toBe("active");
  });
});
