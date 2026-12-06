/**
 * Orders on deck that run alongside the helm (docs/design/the-hoy.md): shivering a sail to spill
 * its wind and slow her, and filling it again.
 */
import { describe, expect, it } from "vitest";
import { toKnots } from "../../src/core/units.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { shiver } from "../../src/orders/deck.ts";
import { frigateAtSea, sail } from "./support.ts";
import { ours } from "../../src/orders/world.ts";

const reaching = () => {
  const w = frigateAtSea({ heading: 90, speedKn: 5, windKn: 13, windFrom: 0, preset: "topsails" });
  issueOrder(w, { kind: "steer", heading: 90 });
  sail(w, 300);
  return w;
};

describe("shivering a sail", () => {
  it("the main topsail shivered spills its wind, and she loses way; filled, she gathers it again", () => {
    const w = reaching();
    const full = toKnots(ours(w).ship.u);
    expect(shiver(w, "main", true)).toEqual({ ok: true });
    expect(ours(w).ship.trim.main.mode).toBe("luff");
    sail(w, 300);
    const shivered = toKnots(ours(w).ship.u);
    expect(shivered).toBeLessThan(full - 0.4);
    expect(shiver(w, "main", false)).toEqual({ ok: true });
    expect(ours(w).ship.trim.main.mode).toBe("auto");
    sail(w, 300);
    expect(toKnots(ours(w).ship.u)).toBeGreaterThan(shivered + 0.4);
  });

  it("the more sails shivered, the slower she goes", () => {
    const w = reaching();
    const speeds = [toKnots(ours(w).ship.u)];
    for (const g of ["main", "mizzen", "fore"] as const) {
      shiver(w, g, true);
      sail(w, 300);
      speeds.push(toKnots(ours(w).ship.u));
    }
    for (let i = 1; i < speeds.length; i++) expect(speeds[i]!).toBeLessThan(speeds[i - 1]!);
  });

  it("is refused while she is going about or hove to: the yards are the manoeuvre's", () => {
    const w = reaching();
    issueOrder(w, { kind: "heave-to" });
    sail(w, 5);
    expect(shiver(w, "main", true)).toEqual({ ok: false, why: "busy" });
  });

  it("a sail already shivered, or already full, is said so", () => {
    const w = reaching();
    expect(shiver(w, "main", false)).toEqual({ ok: false, why: "already" });
    shiver(w, "main", true);
    expect(shiver(w, "main", true)).toEqual({ ok: false, why: "already" });
  });
});
